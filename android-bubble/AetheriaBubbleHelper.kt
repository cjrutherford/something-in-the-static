package com.aetheria.vpet

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Person
import android.content.Context
import android.content.Intent
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import androidx.annotation.RequiresApi

/**
 * Android 11+ (API 30+) Native Conversations & Floating Bubble Helper for Aetheria: Monster V-Pet Neo.
 *
 * Launches the Capacitor WebView inside an expandable OS-level floating chat-head Bubble
 * directed to `https://localhost/?mode=bubble` whenever the companion requests care
 * or when the Tamer pins the companion to their Android home screen overlay.
 */
object AetheriaBubbleHelper {
    private const val CHANNEL_ID = "aetheria_companion_bubble"
    private const val SHORTCUT_ID = "aetheria_active_monster_shortcut"
    private const val NOTIFICATION_ID = 4102

    @RequiresApi(Build.VERSION_CODES.R)
    fun showCompanionBubble(
        context: Context,
        monsterName: String,
        statusLine: String,
        autoExpand: Boolean = false
    ) {
        val notificationManager =
            context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val shortcutManager =
            context.getSystemService(Context.SHORTCUT_SERVICE) as ShortcutManager

        // 1. Ensure high-importance Bubble-capable NotificationChannel exists
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Aetheria Companion Bubble",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Live floating Digivice companion bubble and care alerts"
            setAllowBubbles(true)
        }
        notificationManager.createNotificationChannel(channel)

        // 2. Build the Activity intent targeting the compact Bubble mode inside the WebView
        val bubbleIntent = Intent(context, MainActivity::class.java).apply {
            action = Intent.ACTION_VIEW
            data = Uri.parse("https://localhost/?mode=bubble")
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }

        val bubblePendingIntent = PendingIntent.getActivity(
            context,
            0,
            bubbleIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
        )

        val icon = Icon.createWithResource(context, context.applicationInfo.icon)

        // 3. Register a long-lived Dynamic Conversation Shortcut (required by Android 11+ Bubbles)
        val partnerPerson = Person.Builder()
            .setName(monsterName)
            .setIcon(icon)
            .setImportant(true)
            .build()

        val shortcut = ShortcutInfo.Builder(context, SHORTCUT_ID)
            .setShortLabel(monsterName)
            .setLongLabel("$monsterName (Aetheria Companion)")
            .setIcon(icon)
            .setIntent(bubbleIntent)
            .setPerson(partnerPerson)
            .setLongLived(true)
            .build()

        shortcutManager.pushDynamicShortcut(shortcut)

        // 4. Construct the BubbleMetadata payload
        val bubbleMetadata = Notification.BubbleMetadata.Builder(bubblePendingIntent, icon)
            .setDesiredHeight(420)
            .setAutoExpandBubble(autoExpand)
            .setSuppressNotification(autoExpand)
            .build()

        // 5. Build and dispatch the MessagingStyle Conversation Notification with BubbleMetadata
        val messagingStyle = Notification.MessagingStyle(partnerPerson)
            .setConversationTitle("$monsterName • Digivice Link")
            .addMessage(statusLine, System.currentTimeMillis(), partnerPerson)

        val notification = Notification.Builder(context, CHANNEL_ID)
            .setSmallIcon(context.applicationInfo.icon)
            .setCategory(Notification.CATEGORY_MESSAGE)
            .setShortcutId(SHORTCUT_ID)
            .setBubbleMetadata(bubbleMetadata)
            .setStyle(messagingStyle)
            .setContentIntent(bubblePendingIntent)
            .addPerson(partnerPerson)
            .setShowWhen(true)
            .build()

        notificationManager.notify(NOTIFICATION_ID, notification)
    }
}
