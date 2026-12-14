package com.neko.covui;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // App-local plugins must be registered before the bridge starts.
        registerPlugin(NearbyPlugin.class);
        registerPlugin(LanPlugin.class);
        super.onCreate(savedInstanceState);
        // The layout is sized for the app's own text sizes: don't let the system font size (often
        // enlarged on Samsung phones) scale the text and break it.
        getBridge().getWebView().getSettings().setTextZoom(100);
    }
}
