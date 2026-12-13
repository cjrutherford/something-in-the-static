package com.aetheria.vpet;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.widget.RemoteViews;

public class CompanionProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        if (ids.length == 0) return;
        SharedPreferences prefs = context.getSharedPreferences("sill", Context.MODE_PRIVATE);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.companion);
        views.setTextViewText(R.id.companion_name, prefs.getString("name", context.getString(R.string.app_name)));
        views.setTextViewText(R.id.companion_status, prefs.getString("status", context.getString(R.string.companion_open)));
        try {
            byte[] bytes = Base64.decode(prefs.getString("image", ""), Base64.DEFAULT);
            Bitmap sprite = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            if (sprite != null) views.setImageViewBitmap(R.id.companion_image, Bitmap.createScaledBitmap(sprite, 192, 192, false));
        } catch (IllegalArgumentException invalid) {
            // Keep the launcher icon if a restored snapshot was damaged.
        }
        Intent home = new Intent(context, MainActivity.class);
        views.setOnClickPendingIntent(R.id.companion_open, PendingIntent.getActivity(context, 0, home,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        manager.updateAppWidget(ids, views);
    }
}
