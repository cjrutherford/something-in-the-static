package com.aetheria.vpet;

import android.content.Intent;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import java.lang.ref.WeakReference;

public class MainActivity extends BridgeActivity {
    static final String EXPAND = "com.aetheria.vpet.DIGIVICE";
    static WeakReference<MainActivity> current = new WeakReference<>(null);
    // MainActivity is exported for the launcher. Only our widget and floating
    // service should be able to request overlay permission or expand the game.
    static Intent deviceIntent(Context context) {
        SharedPreferences local = context.getSharedPreferences("deviceLaunch", MODE_PRIVATE);
        String token = local.getString("token", null);
        if (token == null) {
            token = java.util.UUID.randomUUID().toString();
            local.edit().putString("token", token).apply();
        }
        return new Intent(context, MainActivity.class).setAction(EXPAND)
            .putExtra("ticket", token).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    private boolean requesting;
    private boolean expandedLaunch;

    @Override public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AetheriaBubblePlugin.class);
        registerPlugin(SanctuaryAuthPlugin.class);
        registerPlugin(CompanionWidgetPlugin.class);
        super.onCreate(savedInstanceState);
        current = new WeakReference<>(this);
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (!EXPAND.equals(intent.getAction()) || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String token = getSharedPreferences("deviceLaunch", MODE_PRIVATE).getString("token", null);
        expandedLaunch = token != null && token.equals(intent.getStringExtra("ticket"));
    }

    @Override public void onResume() {
        super.onResume();
        if (!expandedLaunch) {
            FloatingCompanion.restoreGame();
            return;
        }
        if (!Settings.canDrawOverlays(this) && !requesting) {
            requesting = true;
            Intent settings = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + getPackageName()));
            if (settings.resolveActivity(getPackageManager()) != null) {
                startActivity(settings);
                return;
            }
        }
        requesting = expandedLaunch = false;
        if (Settings.canDrawOverlays(this)) {
            ContextCompat.startForegroundService(this, new Intent(this, FloatingCompanion.class).setAction(EXPAND));
        }
    }

    @Override public void onDestroy() {
        if (current.get() == this) {
            FloatingCompanion.restoreGame();
            current.clear();
        }
        super.onDestroy();
    }
}
