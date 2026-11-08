package com.aetheria.vpet;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Person;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Android 11+ conversation bubble for the native Something in the Static shell.
 *
 * The web app calls this through the Capacitor global bridge. The plugin creates
 * a long-lived conversation shortcut and a MessagingStyle notification carrying
 * BubbleMetadata, then opens the WebView at /?mode=bubble.
 */
@CapacitorPlugin(name = "AetheriaBubble")
public class AetheriaBubblePlugin extends Plugin {
    private static final String CHANNEL_ID = "aetheria_companion_bubble";
    private static final String SHORTCUT_ID = "aetheria_active_monster_shortcut";
    private static final int NOTIFICATION_ID = 4102;

    @PluginMethod
    public void isSupported(PluginCall call) {
        JSObject result = new JSObject();
        result.put("supported", Build.VERSION.SDK_INT >= Build.VERSION_CODES.R);
        result.put("api", Build.VERSION.SDK_INT);
        call.resolve(result);
    }

    @PluginMethod
    public void show(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            call.reject("Android 11 (API 30) or newer is required for companion bubbles.");
            return;
        }

        Context context = getContext();
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) {
            call.reject("Notification manager is unavailable.");
            return;
        }
        if (!manager.areNotificationsEnabled()) {
            call.reject("Notifications are disabled. Enable alerts in Something in the Static first.");
            return;
        }

        if (!getConfig().getBoolean("enabled", true)) {
            call.reject("The native companion bubble is disabled.");
            return;
        }

        String name = call.getString("name", "Nova");
        String status = call.getString("status", "Companion bubble active");
        boolean autoExpand = Boolean.TRUE.equals(call.getBoolean("autoExpand", false));
        String channelId = getConfig().getString("channelId", CHANNEL_ID);
        String channelName = getConfig().getString("channelName", "Something in the Static Companion");
        String launchRoute = getConfig().getString("launchRoute", "/?mode=bubble");
        int desiredHeight = getConfig().getInt("desiredHeightDp", 420);

        NotificationChannel channel = new NotificationChannel(
            channelId,
            channelName,
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("Live floating Digivice companion bubble and care alerts");
        channel.setAllowBubbles(true);
        manager.createNotificationChannel(channel);

        Intent bubbleIntent = new Intent(context, MainActivity.class);
        bubbleIntent.setAction(Intent.ACTION_VIEW);
        bubbleIntent.setData(Uri.parse("https://localhost" + launchRoute));
        bubbleIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);

        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            0,
            bubbleIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE
        );
        Icon icon = Icon.createWithResource(context, R.mipmap.ic_launcher);

        Person person = new Person.Builder()
            .setName(name)
            .setIcon(icon)
            .setImportant(true)
            .build();

        ShortcutManager shortcutManager = (ShortcutManager) context.getSystemService(Context.SHORTCUT_SERVICE);
        if (shortcutManager != null) {
            ShortcutInfo shortcut = new ShortcutInfo.Builder(context, SHORTCUT_ID)
                .setShortLabel(name)
                .setLongLabel(name + " (Companion)")
                .setIcon(icon)
                .setIntent(bubbleIntent)
                .setPerson(person)
                .setLongLived(true)
                .build();
            shortcutManager.pushDynamicShortcut(shortcut);
        }

        Notification.BubbleMetadata bubbleMetadata = new Notification.BubbleMetadata.Builder(pendingIntent, icon)
            .setDesiredHeight(desiredHeight)
            .setAutoExpandBubble(autoExpand)
            .setSuppressNotification(autoExpand)
            .build();

        Notification.MessagingStyle style = new Notification.MessagingStyle(person)
            .setConversationTitle(name + " • Digivice Link")
            .addMessage(status, System.currentTimeMillis(), person);

        Notification notification = new Notification.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_stat_aetheria)
            .setCategory(Notification.CATEGORY_MESSAGE)
            .setShortcutId(SHORTCUT_ID)
            .setBubbleMetadata(bubbleMetadata)
            .setStyle(style)
            .setContentIntent(pendingIntent)
            .addPerson(person)
            .setShowWhen(true)
            .build();

        manager.notify(NOTIFICATION_ID, notification);

        JSObject result = new JSObject();
        result.put("shown", true);
        result.put("api", Build.VERSION.SDK_INT);
        result.put("autoExpand", autoExpand);
        call.resolve(result);
    }

    @PluginMethod
    public void hide(PluginCall call) {
        NotificationManager manager = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            manager.cancel(NOTIFICATION_ID);
        }
        JSObject result = new JSObject();
        result.put("hidden", true);
        call.resolve(result);
    }
}
