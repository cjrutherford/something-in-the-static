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
    public void update(PluginCall call) {
        Context context = getContext();
        String image = call.getString("image", "");
        if (!image.startsWith("data:image/png;base64,") || image.length() > 65536) {
            call.reject("Expected a small companion sprite");
            return;
        }
        context.getSharedPreferences("sill", Context.MODE_PRIVATE).edit()
            .putString("name", call.getString("name", "Companion"))
            .putString("status", call.getString("status", ""))
            .putString("image", image.substring(image.indexOf(',') + 1)).apply();
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, CompanionProvider.class));
        new CompanionProvider().onUpdate(context, manager, ids);
        call.resolve();
    }
}
