package com.aetheria.vpet;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.*;
import android.util.Base64;
import android.widget.RemoteViews;

public class CompanionProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        if (ids.length == 0) return;
        SharedPreferences prefs = context.getSharedPreferences("sill", Context.MODE_PRIVATE);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.companion);
        String name = prefs.getString("name", context.getString(R.string.app_name));
        String status = prefs.getString("status", "");
        views.setTextViewText(R.id.companion_name, name);
        views.setContentDescription(R.id.companion_open, name + ". " + status + " Open DigiVice");
        Bitmap first = habitat(prefs, false);
        views.setImageViewBitmap(R.id.companion_image, first);
        views.setImageViewBitmap(R.id.companion_second, prefs.getBoolean("still", false) ? first : habitat(prefs, true));
        Intent device = MainActivity.deviceIntent(context);
        PendingIntent open = PendingIntent.getActivity(context, 1, device,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.companion_open, open);
        manager.updateAppWidget(ids, views);
    }

    // Two small frames are flipped by the launcher. No periodic service or
    // background wakeups are needed to move the companion and fireflies.
    private Bitmap habitat(SharedPreferences prefs, boolean alternate) {
        Bitmap frame = Bitmap.createBitmap(360, 176, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(frame);
        Paint ink = new Paint();
        ink.setShader(new LinearGradient(0, 5, 0, 154,
            new int[]{0xff10152f, 0xff453c79, 0xffd8849a}, null, Shader.TileMode.CLAMP));
        c.drawPaint(ink);
        ink.setShader(null);
        ink.setColor(0xffffdba5);
        c.drawCircle(262, 53, 19, ink);
        for (int i = 0; i < 26; i++) {
            int x = (i * 97) % 348, y = (i * 31) % 69;
            int star = (i % 6 == (alternate ? 2 : 1)) ? 3 : 1;
            c.drawRect(x, y, x + star, y + star, ink);
        }
        for (int layer = 0; layer < 2; layer++) {
            ink.setColor(layer == 0 ? 0xff3a375d : 0xff20294a);
            for (int x = 0; x < 360; x += 4) {
                int top = 99 + layer * 20 + (int)(12 * Math.sin(0.039 * x + layer) + 6 * Math.cos(0.10 * x));
                c.drawRect(x, top, x + 4, 176, ink);
            }
        }
        for (int x : new int[]{32, 61, 95, 285, 319, 348}) {
            ink.setColor(0xff142340);
            int top = 46 + x % 43;
            c.drawRect(x - 3, top, x + 3, 152, ink);
            for (int j = 1; j < 10; j++) {
                int spread = 2 * j - (j % 3) * 2;
                c.drawRect(x - spread, top + j * 5, x + spread, top + j * 5 + 5, ink);
            }
        }
        ink.setColor(0xff152036);
        c.drawRect(0, 134, 360, 176, ink);
        ink.setColor(0xff427d80);
        c.drawOval(100, 124, 260, 147, ink);
        ink.setColor(0xff68b3a0);
        c.drawOval(112, 124, 248, 141, ink);
        ink.setColor(0xff244453);
        c.drawOval(146, 128, 214, 138, ink);
        ink.setColor(0xffa7fff0);
        for (int i = 0; i < 9; i++) {
            int x = (i * 73 + 21) % 360;
            int y = 79 + i * 19 % 51 + (alternate ? (i % 2 == 0 ? 5 : -5) : 0);
            c.drawRect(x, y, x + 3, y + 3, ink);
        }
        String encoded = prefs.getString(alternate ? "second" : "image", prefs.getString("image", ""));
        try {
            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            Bitmap pet = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            int bottom = alternate ? 137 : 142;
            if (pet != null) c.drawBitmap(pet, null, new Rect(120, bottom - 120, 240, bottom), null);
        } catch (IllegalArgumentException invalid) {
            // The next game snapshot replaces a damaged image.
        }
        return frame;
    }
}
