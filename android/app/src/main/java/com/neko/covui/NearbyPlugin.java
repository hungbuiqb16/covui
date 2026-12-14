package com.neko.covui;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.Context;
import android.location.LocationManager;
import android.os.Build;
import android.util.Log;
import androidx.annotation.NonNull;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.nearby.Nearby;
import com.google.android.gms.nearby.connection.AdvertisingOptions;
import com.google.android.gms.nearby.connection.ConnectionInfo;
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback;
import com.google.android.gms.nearby.connection.ConnectionResolution;
import com.google.android.gms.nearby.connection.ConnectionsClient;
import com.google.android.gms.nearby.connection.ConnectionsStatusCodes;
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo;
import com.google.android.gms.nearby.connection.DiscoveryOptions;
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback;
import com.google.android.gms.nearby.connection.Payload;
import com.google.android.gms.nearby.connection.PayloadCallback;
import com.google.android.gms.nearby.connection.PayloadTransferUpdate;
import com.google.android.gms.nearby.connection.Strategy;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Two-player link over Google Nearby Connections (Bluetooth + Wi-Fi, no internet needed).
 *
 * One device advertises a room under the player's nickname, the other discovers rooms and
 * connects to one. Connections are accepted automatically, one opponent at a time. Messages are
 * UTF-8 strings (JSON built by the web side).
 *
 * Events: endpointFound {endpointId, name}, endpointLost {endpointId}, connected {endpointId, name},
 * connectionFailed {endpointId, code}, disconnected {endpointId}, message {endpointId, data}.
 */
@CapacitorPlugin(
    name = "Nearby",
    permissions = {
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(
            alias = "bluetooth",
            strings = { Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT }
        ),
        @Permission(alias = "nearbyWifi", strings = { Manifest.permission.NEARBY_WIFI_DEVICES }),
    }
)
public class NearbyPlugin extends Plugin {

    /** Logcat tag: filter on it in Android Studio to follow the link. */
    private static final String TAG = "CoVuaNearby";
    private static final String SERVICE_ID = "com.neko.covui.chess";
    private static final Strategy STRATEGY = Strategy.P2P_POINT_TO_POINT;

    private ConnectionsClient client;
    /** The opponent being connected to, or connected; null when free. */
    private String busyEndpoint;
    private final Map<String, String> names = new HashMap<>();

    @Override
    public void load() {
        client = Nearby.getConnectionsClient(getContext());
    }

    @Override
    protected void handleOnDestroy() {
        if (client != null) client.stopAllEndpoints();
    }

    // ---- Permissions ----

    /** Runtime permissions Nearby needs on this Android version. */
    private String[] requiredAliases() {
        List<String> aliases = new ArrayList<>();
        // Nearby scans for rooms over Bluetooth LE, which needs location on every version.
        aliases.add("location");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) aliases.add("bluetooth");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) aliases.add("nearbyWifi");
        return aliases.toArray(new String[0]);
    }

    private boolean allGranted() {
        for (String alias : requiredAliases()) {
            if (getPermissionState(alias) != PermissionState.GRANTED) return false;
        }
        return true;
    }

    private boolean bluetoothOn() {
        try {
            BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
            BluetoothAdapter adapter = manager != null ? manager.getAdapter() : null;
            return adapter != null && adapter.isEnabled();
        } catch (SecurityException e) {
            // Unknown without the permission: let Nearby report it.
            return true;
        }
    }

    private boolean locationOn() {
        LocationManager manager = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        return manager == null || LocationManagerCompat.isLocationEnabled(manager);
    }

    /** Permissions, plus whether Bluetooth and location (needed to find rooms) are switched on. */
    private void resolveGranted(PluginCall call) {
        Log.d(TAG, "permissions granted=" + allGranted() + " bluetoothOn=" + bluetoothOn() + " locationOn=" + locationOn() + " sdk=" + Build.VERSION.SDK_INT);
        JSObject result = new JSObject();
        result.put("granted", allGranted());
        result.put("bluetoothOn", bluetoothOn());
        result.put("locationOn", locationOn());
        call.resolve(result);
    }

    @PluginMethod
    public void ensurePermissions(PluginCall call) {
        if (allGranted()) resolveGranted(call);
        else requestPermissionForAliases(requiredAliases(), call, "permissionsCallback");
    }

    @PermissionCallback
    private void permissionsCallback(PluginCall call) {
        resolveGranted(call);
    }

    // ---- Rooms ----

    @PluginMethod
    public void startAdvertising(PluginCall call) {
        String name = call.getString("name", "Cờ Vua");
        client.stopAdvertising();
        client.stopDiscovery();
        AdvertisingOptions options = new AdvertisingOptions.Builder().setStrategy(STRATEGY).build();
        client
            .startAdvertising(name, SERVICE_ID, lifecycle, options)
            .addOnSuccessListener((v) -> {
                Log.d(TAG, "advertising as " + name);
                call.resolve();
            })
            .addOnFailureListener((e) -> reject(call, e));
    }

    @PluginMethod
    public void startDiscovery(PluginCall call) {
        client.stopAdvertising();
        client.stopDiscovery();
        DiscoveryOptions options = new DiscoveryOptions.Builder().setStrategy(STRATEGY).build();
        client
            .startDiscovery(SERVICE_ID, discovery, options)
            .addOnSuccessListener((v) -> {
                Log.d(TAG, "discovering");
                call.resolve();
            })
            .addOnFailureListener((e) -> reject(call, e));
    }

    /** Stops advertising and discovery; an existing connection stays. */
    @PluginMethod
    public void stopSearching(PluginCall call) {
        client.stopAdvertising();
        client.stopDiscovery();
        call.resolve();
    }

    /** Stops everything and drops every connection. */
    @PluginMethod
    public void stopAll(PluginCall call) {
        client.stopAllEndpoints();
        busyEndpoint = null;
        call.resolve();
    }

    @PluginMethod
    public void connect(PluginCall call) {
        String endpointId = call.getString("endpointId");
        if (endpointId == null) {
            call.reject("endpointId is required");
            return;
        }
        String name = call.getString("name", "Cờ Vua");
        // Discovery slows the connection down and is no longer needed.
        client.stopDiscovery();
        busyEndpoint = endpointId;
        client
            .requestConnection(name, endpointId, lifecycle)
            .addOnSuccessListener((v) -> call.resolve())
            .addOnFailureListener((e) -> {
                if (endpointId.equals(busyEndpoint)) busyEndpoint = null;
                reject(call, e);
            });
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        String endpointId = call.getString("endpointId");
        if (endpointId != null) {
            client.disconnectFromEndpoint(endpointId);
            if (endpointId.equals(busyEndpoint)) busyEndpoint = null;
        }
        call.resolve();
    }

    @PluginMethod
    public void send(PluginCall call) {
        String endpointId = call.getString("endpointId");
        String data = call.getString("data");
        if (endpointId == null || data == null) {
            call.reject("endpointId and data are required");
            return;
        }
        client
            .sendPayload(endpointId, Payload.fromBytes(data.getBytes(StandardCharsets.UTF_8)))
            .addOnSuccessListener((v) -> call.resolve())
            .addOnFailureListener((e) -> reject(call, e));
    }

    // ---- Callbacks ----

    private final EndpointDiscoveryCallback discovery = new EndpointDiscoveryCallback() {
        @Override
        public void onEndpointFound(@NonNull String endpointId, @NonNull DiscoveredEndpointInfo info) {
            Log.d(TAG, "found " + endpointId + " name=" + info.getEndpointName() + " service=" + info.getServiceId());
            if (!SERVICE_ID.equals(info.getServiceId())) return;
            JSObject data = new JSObject();
            data.put("endpointId", endpointId);
            data.put("name", info.getEndpointName());
            notifyListeners("endpointFound", data);
        }

        @Override
        public void onEndpointLost(@NonNull String endpointId) {
            JSObject data = new JSObject();
            data.put("endpointId", endpointId);
            notifyListeners("endpointLost", data);
        }
    };

    private final PayloadCallback payloads = new PayloadCallback() {
        @Override
        public void onPayloadReceived(@NonNull String endpointId, @NonNull Payload payload) {
            byte[] bytes = payload.asBytes();
            if (payload.getType() != Payload.Type.BYTES || bytes == null) return;
            JSObject data = new JSObject();
            data.put("endpointId", endpointId);
            data.put("data", new String(bytes, StandardCharsets.UTF_8));
            notifyListeners("message", data);
        }

        @Override
        public void onPayloadTransferUpdate(@NonNull String endpointId, @NonNull PayloadTransferUpdate update) {}
    };

    private final ConnectionLifecycleCallback lifecycle = new ConnectionLifecycleCallback() {
        @Override
        public void onConnectionInitiated(@NonNull String endpointId, @NonNull ConnectionInfo info) {
            Log.d(TAG, "connection initiated " + endpointId + " incoming=" + info.isIncomingConnection());
            // One opponent at a time: a room that is already taken turns others away.
            if (busyEndpoint != null && !busyEndpoint.equals(endpointId)) {
                client.rejectConnection(endpointId);
                return;
            }
            busyEndpoint = endpointId;
            names.put(endpointId, info.getEndpointName());
            client.acceptConnection(endpointId, payloads);
        }

        @Override
        public void onConnectionResult(@NonNull String endpointId, @NonNull ConnectionResolution result) {
            Log.d(TAG, "connection result " + endpointId + " " + ConnectionsStatusCodes.getStatusCodeString(result.getStatus().getStatusCode()));
            JSObject data = new JSObject();
            data.put("endpointId", endpointId);
            if (result.getStatus().isSuccess()) {
                client.stopAdvertising();
                client.stopDiscovery();
                String name = names.get(endpointId);
                data.put("name", name != null ? name : "");
                notifyListeners("connected", data);
            } else {
                if (endpointId.equals(busyEndpoint)) busyEndpoint = null;
                data.put("code", ConnectionsStatusCodes.getStatusCodeString(result.getStatus().getStatusCode()));
                notifyListeners("connectionFailed", data);
            }
        }

        @Override
        public void onDisconnected(@NonNull String endpointId) {
            if (endpointId.equals(busyEndpoint)) busyEndpoint = null;
            JSObject data = new JSObject();
            data.put("endpointId", endpointId);
            notifyListeners("disconnected", data);
        }
    };

    private static void reject(PluginCall call, Exception e) {
        Log.w(TAG, "call failed: " + call.getMethodName(), e);
        String code = e instanceof ApiException
            ? ConnectionsStatusCodes.getStatusCodeString(((ApiException) e).getStatusCode())
            : "ERROR";
        call.reject(e.getMessage(), code, e);
    }
}
