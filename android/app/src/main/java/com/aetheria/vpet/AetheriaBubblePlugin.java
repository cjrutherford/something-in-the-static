package com.aetheria.vpet;

import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AetheriaBubble")
public class AetheriaBubblePlugin extends Plugin {
    @PluginMethod
    public void show(PluginCall call) {
        if (!Settings.canDrawOverlays(getContext())) {
            Intent settings = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + getContext().getPackageName()));
            try {
                startActivityForResult(call, settings, "afterPermission");
            } catch (RuntimeException error) {
                call.reject("Open Settings and allow Display over other apps.");
            }
            return;
        }
        start(call);
    }

    @ActivityCallback
    private void afterPermission(PluginCall call, ActivityResult result) {
        if (call != null) start(call);
    }

    private void start(PluginCall call) {
        if (!Settings.canDrawOverlays(getContext())) {
            call.reject("Allow Display over other apps for Something in the Static to float.");
            return;
        }
        if (!getContext().getSharedPreferences("sill", 0).contains("image")) {
            call.reject("Visit your companion first, then try again.");
            return;
        }
        try {
            ContextCompat.startForegroundService(getContext(), new Intent(getContext(), FloatingCompanion.class));
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Could not float your companion. Try again from the sanctuary.");
        }
    }

    private SharedPreferences care;
    private final SharedPreferences.OnSharedPreferenceChangeListener listener = (prefs, key) -> {
        if ("request".equals(key)) deliverCare();
    };

    @PluginMethod
    public void careReady(PluginCall call) {
        care = getContext().getSharedPreferences("floatingCare", 0);
        care.registerOnSharedPreferenceChangeListener(listener);
        deliverCare();
        call.resolve();
    }

    @Override protected void handleOnDestroy() {
        if (care != null) care.unregisterOnSharedPreferenceChangeListener(listener);
    }

    private void deliverCare() {
        String id = care.getString("request", null);
        if (id == null) return;
        if (System.currentTimeMillis() - care.getLong("time", 0) > 60000) {
            complete(id, "Care expired · Try again");
            return;
        }
        JSObject event = new JSObject();
        event.put("time", care.getLong("time", 0));
        event.put("id", id);
        event.put("action", care.getString("action", ""));
        event.put("petId", care.getString("petId", ""));
        notifyListeners("care", event);
    }

    @PluginMethod
    public void finishCare(PluginCall call) {
        String id = call.getString("id", "");
        complete(id, call.getString("message", "Check your save"));
        call.resolve();
    }

    private void complete(String id, String message) {
        if (care == null || !id.equals(care.getString("request", null))) return;
        care.edit().remove("request").putString("message", message).putString("receipt", id).apply();
    }
}
