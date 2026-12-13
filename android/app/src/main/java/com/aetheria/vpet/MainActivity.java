package com.aetheria.vpet;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AetheriaBubblePlugin.class);
        registerPlugin(CompanionWidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
