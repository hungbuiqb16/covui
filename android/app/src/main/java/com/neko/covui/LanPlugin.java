package com.neko.covui;

import android.util.Log;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.net.ConnectException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.NoRouteToHostException;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

/**
 * Two-player link over the local network (same Wi-Fi, or one phone's hotspot): one phone opens a
 * TCP server and shows its IP address, the other connects to that address. One opponent at a time.
 *
 * Messages are UTF-8 lines (JSON built by the web side, which never contains a raw newline). An
 * empty line is a heartbeat: each side sends one every few seconds, and a link silent for longer
 * than READ_TIMEOUT_MS counts as lost (Wi-Fi gone, phone asleep...).
 *
 * Events: connected {}, disconnected {}, message {data}.
 */
@CapacitorPlugin(name = "Lan")
public class LanPlugin extends Plugin {

    /** Logcat tag: filter on it in Android Studio to follow the link. */
    private static final String TAG = "CoVuaLan";
    private static final int DEFAULT_PORT = 47800;
    private static final int CONNECT_TIMEOUT_MS = 6000;
    private static final int PING_MS = 4000;
    private static final int READ_TIMEOUT_MS = 15000;

    private final Object lock = new Object();
    /** Single thread for every write, so lines never interleave. */
    private ScheduledExecutorService io;

    // Guarded by `lock`.
    private ServerSocket server;
    /** Connection being opened by join(), so close() can abort it. */
    private Socket pending;
    private Socket socket;
    private BufferedWriter writer;
    private ScheduledFuture<?> ping;

    @Override
    public void load() {
        io = Executors.newSingleThreadScheduledExecutor();
    }

    @Override
    protected void handleOnDestroy() {
        closeAll();
        io.shutdownNow();
    }

    // ---- Methods ----

    /** The address other phones on the network can reach this one at (null without Wi-Fi). */
    @PluginMethod
    public void getInfo(PluginCall call) {
        JSObject result = new JSObject();
        result.put("ip", localIp());
        call.resolve(result);
    }

    /** Opens a room: waits for one friend to connect. Resolves with {ip, port} once listening. */
    @PluginMethod
    public void host(PluginCall call) {
        int port = call.getInt("port", DEFAULT_PORT);
        closeAll();
        new Thread(() -> {
            ServerSocket s;
            try {
                s = openServer(port);
            } catch (IOException e) {
                reject(call, "HOST_FAILED", e);
                return;
            }
            synchronized (lock) {
                server = s;
            }
            String ip = localIp();
            Log.d(TAG, "hosting on " + ip + ":" + s.getLocalPort());
            JSObject result = new JSObject();
            result.put("ip", ip);
            result.put("port", s.getLocalPort());
            call.resolve(result);
            acceptOne(s);
        }, "CoVuaLan-host").start();
    }

    /** Joins the room at host:port. Resolves once connected (the `connected` event follows). */
    @PluginMethod
    public void join(PluginCall call) {
        String host = call.getString("host");
        int port = call.getInt("port", DEFAULT_PORT);
        if (host == null || host.isEmpty()) {
            call.reject("host is required", "BAD_ADDRESS");
            return;
        }
        closeAll();
        Socket s = new Socket();
        synchronized (lock) {
            pending = s;
        }
        new Thread(() -> {
            try {
                s.connect(new InetSocketAddress(host, port), CONNECT_TIMEOUT_MS);
            } catch (SocketTimeoutException e) {
                fail(call, s, "TIMEOUT", e);
                return;
            } catch (UnknownHostException | IllegalArgumentException e) {
                fail(call, s, "BAD_ADDRESS", e);
                return;
            } catch (NoRouteToHostException e) {
                fail(call, s, "UNREACHABLE", e);
                return;
            } catch (ConnectException e) {
                fail(call, s, connectErrorCode(e), e);
                return;
            } catch (IOException e) {
                fail(call, s, "ERROR", e);
                return;
            }
            synchronized (lock) {
                if (pending != s) {
                    // close() was called while connecting.
                    closeQuietly(s);
                    call.reject("cancelled", "CANCELLED");
                    return;
                }
                pending = null;
            }
            Log.d(TAG, "joined " + host + ":" + port);
            call.resolve();
            attach(s);
        }, "CoVuaLan-join").start();
    }

    @PluginMethod
    public void send(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("data is required");
            return;
        }
        BufferedWriter w;
        synchronized (lock) {
            w = writer;
        }
        if (w == null) {
            call.reject("not connected", "NOT_CONNECTED");
            return;
        }
        io.execute(() -> {
            try {
                writeLine(w, data);
                call.resolve();
            } catch (IOException e) {
                reject(call, "SEND_FAILED", e);
            }
        });
    }

    /** Closes the room / the link. No `disconnected` event for a link closed this way. */
    @PluginMethod
    public void close(PluginCall call) {
        closeAll();
        call.resolve();
    }

    // ---- Link ----

    private static ServerSocket openServer(int port) throws IOException {
        ServerSocket s = new ServerSocket();
        s.setReuseAddress(true);
        try {
            s.bind(new InetSocketAddress(port));
            return s;
        } catch (IOException e) {
            // Port taken (another app, or a room that is still closing): any free port will do,
            // the address shown to the friend includes it.
            closeQuietly(s);
            return new ServerSocket(0);
        }
    }

    /** Waits for the friend, then stops listening: one opponent per room. */
    private void acceptOne(ServerSocket s) {
        Socket client;
        try {
            client = s.accept();
        } catch (IOException e) {
            return; // Closed.
        }
        synchronized (lock) {
            if (server != s) {
                closeQuietly(client);
                return;
            }
            server = null;
        }
        closeQuietly(s);
        Log.d(TAG, "friend connected from " + client.getInetAddress());
        attach(client);
    }

    /** Makes `s` the link, tells the web side, and reads it until it closes (on the calling thread). */
    private void attach(Socket s) {
        BufferedWriter w;
        BufferedReader r;
        try {
            s.setTcpNoDelay(true);
            s.setKeepAlive(true);
            s.setSoTimeout(READ_TIMEOUT_MS);
            w = new BufferedWriter(new OutputStreamWriter(s.getOutputStream(), StandardCharsets.UTF_8));
            r = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
        } catch (IOException e) {
            Log.w(TAG, "attach failed", e);
            closeQuietly(s);
            notifyListeners("disconnected", new JSObject());
            return;
        }
        synchronized (lock) {
            socket = s;
            writer = w;
            ping = io.scheduleWithFixedDelay(() -> {
                try {
                    writeLine(w, "");
                } catch (IOException ignored) {
                    // The reader notices the broken link.
                }
            }, PING_MS, PING_MS, TimeUnit.MILLISECONDS);
        }
        notifyListeners("connected", new JSObject());

        try {
            String line;
            while ((line = r.readLine()) != null) {
                if (line.isEmpty()) continue; // Heartbeat.
                JSObject data = new JSObject();
                data.put("data", line);
                notifyListeners("message", data);
            }
            Log.d(TAG, "friend closed the link");
        } catch (IOException e) {
            Log.d(TAG, "link lost: " + e);
        }

        boolean current;
        synchronized (lock) {
            current = socket == s;
            if (current) detachLocked();
        }
        closeQuietly(s);
        if (current) notifyListeners("disconnected", new JSObject());
    }

    private static void writeLine(BufferedWriter w, String line) throws IOException {
        synchronized (w) {
            w.write(line);
            w.write('\n');
            w.flush();
        }
    }

    private void detachLocked() {
        if (ping != null) ping.cancel(false);
        ping = null;
        socket = null;
        writer = null;
    }

    private void closeAll() {
        synchronized (lock) {
            closeQuietly(server);
            closeQuietly(pending);
            closeQuietly(socket);
            server = null;
            pending = null;
            detachLocked();
        }
    }

    // ---- Helpers ----

    /**
     * IPv4 address on the local network. Wi-Fi first, then any other private network (e.g. this
     * phone's own hotspot); never mobile data or a VPN.
     */
    private static String localIp() {
        String fallback = null;
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                String name = ni.getName();
                if (name.startsWith("rmnet") || name.startsWith("ccmni") || name.startsWith("tun") || name.startsWith("dummy")) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || a.isLoopbackAddress() || !a.isSiteLocalAddress()) continue;
                    String ip = a.getHostAddress();
                    if (name.startsWith("wlan")) return ip;
                    if (fallback == null) fallback = ip;
                }
            }
        } catch (SocketException e) {
            Log.w(TAG, "listing network interfaces failed", e);
        }
        return fallback;
    }

    private static String connectErrorCode(ConnectException e) {
        String message = String.valueOf(e.getMessage());
        if (message.contains("ECONNREFUSED")) return "REFUSED";
        if (message.contains("ETIMEDOUT")) return "TIMEOUT";
        if (message.contains("UNREACH")) return "UNREACHABLE";
        return "ERROR";
    }

    private void fail(PluginCall call, Socket s, String code, Exception e) {
        synchronized (lock) {
            if (pending == s) pending = null;
        }
        closeQuietly(s);
        reject(call, code, e);
    }

    private static void reject(PluginCall call, String code, Exception e) {
        Log.w(TAG, "call failed: " + call.getMethodName() + " " + code, e);
        call.reject(String.valueOf(e.getMessage()), code, e);
    }

    private static void closeQuietly(java.io.Closeable c) {
        if (c == null) return;
        try {
            c.close();
        } catch (IOException ignored) {}
    }
}
