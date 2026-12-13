package com.aetheria.vpet;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "CompanionWidget")
public class CompanionWidgetPlugin extends Plugin {
    @PluginMethod
    public void pin(PluginCall call) {
        Context context = getContext();
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (android.os.Build.VERSION.SDK_INT >= 26 && manager.isRequestPinAppWidgetSupported()
            && manager.requestPinAppWidget(new ComponentName(context, CompanionProvider.class), null, null)) {
            call.resolve();
        } else {
            call.reject("Use the launcher widget gallery");
        }
    }

    @PluginMethod
    public void update(PluginCall call) {
        Context context = getContext();
        String image = call.getString("image", "");
        String second = call.getString("second", image);
        if (!second.startsWith("data:image/png;base64,") || second.length() > 65536 || !image.startsWith("data:image/png;base64,") || image.length() > 65536) {
            call.reject("Expected a small companion sprite");
            return;
        }
        context.getSharedPreferences("sill", Context.MODE_PRIVATE).edit()
            .putString("petId", call.getString("petId", ""))
            .putString("name", call.getString("name", "Companion"))
            .putString("status", call.getString("status", ""))
            .putString("second", second.substring(second.indexOf(',') + 1))
            .putBoolean("still", call.getBoolean("still", false))
            .putBoolean("sleeping", call.getBoolean("sleeping", false))
            .putBoolean("egg", call.getBoolean("egg", false))
            .putString("image", image.substring(image.indexOf(',') + 1)).apply();
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, CompanionProvider.class));
        new CompanionProvider().onUpdate(context, manager, ids);
        call.resolve();
    }
}
