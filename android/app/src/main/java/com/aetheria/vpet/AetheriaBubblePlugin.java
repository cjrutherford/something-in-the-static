package com.aetheria.vpet;

import android.content.Intent;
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

    @Override protected void handleOnResume() { deliverCare(); }
    @Override protected void handleOnNewIntent(Intent intent) { deliverCare(); }

    private void deliverCare() {
        // Only the local overlay can enqueue care. Never accept actions from external intents.
        String action = FloatingCompanion.pendingCare.getAndSet(null);
        if (action == null) return;
        JSObject event = new JSObject();
        event.put("action", action);
        notifyListeners("care", event, true);
    }
}
