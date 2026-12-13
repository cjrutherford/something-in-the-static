package com.aetheria.vpet;

import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.provider.Settings;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.view.*;
import android.widget.*;
import java.util.UUID;

public class FloatingCompanion extends Service {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private SharedPreferences care;
    private String waitingFor;
    private TextView feedback;
    private final Runnable hideResult = this::clearFeedback;
    private final Runnable delayed = () -> showFeedback("Waiting for game…");
    private final SharedPreferences.OnSharedPreferenceChangeListener results = (store, key) -> {
        if (!"receipt".equals(key) || waitingFor == null || !waitingFor.equals(store.getString(key, ""))) return;
        waitingFor = null;
        handler.removeCallbacks(delayed);
        showFeedback(store.getString("message", "Check your save"));
    };
    private static final String CHANNEL = "floating_companion";
    private final CompanionMotion motion = new CompanionMotion();

    private WindowManager windows;
    private WindowManager.LayoutParams pos;
    private ImageView sprite;
    private View target, tray;
    private SharedPreferences prefs;
    private Bitmap first, second;
    private int width, height, size, startX, startY;
    private float downX, downY;
    private boolean held, dragging, still, frame;
    private long nextFrame;
    private PowerManager power;
    private GestureDetector taps;
    private final Runnable refresh = this::loadSprite;
    private final SharedPreferences.OnSharedPreferenceChangeListener changes = (p, key) -> {
        handler.removeCallbacks(refresh);
        handler.post(refresh);
    };

    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }
    private long now() { return SystemClock.uptimeMillis(); }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        if (intent == null || "stop".equals(intent.getAction()) || !Settings.canDrawOverlays(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (sprite != null) return START_NOT_STICKY;
        NotificationManager manager = getSystemService(NotificationManager.class);
        Notification.Builder note;
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Floating companion", NotificationManager.IMPORTANCE_LOW));
            note = new Notification.Builder(this, CHANNEL);
        } else note = new Notification.Builder(this);
        PendingIntent stop = PendingIntent.getService(this, 0, new Intent(this, getClass()).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
        startForeground(4103, note.setSmallIcon(R.mipmap.ic_launcher).setContentTitle("Companion nearby")
            .setContentText("Tap for care · Double-tap to return · Drag down to dismiss")
            .setOngoing(true).setShowWhen(false).setPriority(Notification.PRIORITY_LOW)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Dismiss", stop).build());

        windows = getSystemService(WindowManager.class);
        power = getSystemService(PowerManager.class);
        prefs = getSharedPreferences("sill", MODE_PRIVATE);
        care = getSharedPreferences("floatingCare", MODE_PRIVATE);
        care.registerOnSharedPreferenceChangeListener(results);
        size = dp(72);
        bounds();
        pos = layout(size, size);
        pos.flags |= WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH;
        pos.x = width - size;
        pos.y = height / 3;
        sprite = new ImageView(this);
        sprite.setScaleType(ImageView.ScaleType.FIT_CENTER);
        sprite.setOnClickListener(v -> toggleTray());
        taps = new GestureDetector(this, new GestureDetector.SimpleOnGestureListener() {
            @Override public boolean onDown(MotionEvent e) { return true; }
            @Override public boolean onSingleTapConfirmed(MotionEvent e) {
                if (sprite.isAttachedToWindow() && !dragging) sprite.performClick();
                return true;
            }
            @Override public boolean onDoubleTap(MotionEvent e) { open(); return true; }
        });
        taps.setIsLongpressEnabled(false);
        sprite.setOnTouchListener(this::touch);
        if (!attach(sprite, pos)) return START_NOT_STICKY;
        prefs.registerOnSharedPreferenceChangeListener(changes);
        loadSprite();
        motion.placed(now());
        handler.post(tick);
        return START_NOT_STICKY;
    }

    private WindowManager.LayoutParams layout(int w, int h) {
        int type = Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(w, h, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        return p;
    }

    private boolean attach(View view, WindowManager.LayoutParams p) {
        try { windows.addView(view, p); return true; }
        catch (WindowManager.BadTokenException | SecurityException error) { stopSelf(); return false; }
    }

    private void bounds() {
        DisplayMetrics metrics = new DisplayMetrics();
        windows.getDefaultDisplay().getMetrics(metrics);
        width = Math.max(size, metrics.widthPixels);
        height = Math.max(size, metrics.heightPixels - dp(48));
    }

    @Override public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        if (sprite == null) return;
        clearControls();
        bounds();
        move(pos.x, pos.y);
    }

    private Bitmap decode(String key) {
        try {
            byte[] bytes = Base64.decode(prefs.getString(key, ""), Base64.DEFAULT);
            return BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (IllegalArgumentException badImage) { return null; }
    }

    private void loadSprite() {
        first = decode("image");
        second = decode("second");
        if (first == null) { stopSelf(); return; }
        still = prefs.getBoolean("still", false);
        sprite.setImageBitmap(first);
        sprite.setContentDescription(prefs.getString("name", "Companion") + " · " + prefs.getString("status", ""));
        sprite.setRotation(prefs.getBoolean("sleeping", false) ? -10 : 0);
        sprite.setScaleY(1);
        frame = false;
    }

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (!Settings.canDrawOverlays(FloatingCompanion.this)) { stopSelf(); return; }
            if (!power.isInteractive() || held || tray != null || feedback != null) {
                handler.postDelayed(this, power.isInteractive() ? 250 : 1000);
                return;
            }
            long time = now();
            int x = motion.next(pos.x, width - size, dp(2), time, still);
            boolean moving = x != pos.x;
            if (moving) move(x, pos.y);
            if (!still && time >= nextFrame) {
                frame = !frame;
                sprite.setImageBitmap(frame && second != null ? second : first);
                sprite.setScaleY(frame ? 0.96f : 1f);
                nextFrame = time + (moving ? 340 : 850);
            }
            handler.postDelayed(this, moving ? 65 : 400);
        }
    };

    private void move(int x, int y) {
        pos.x = Math.max(0, Math.min(width - size, x));
        pos.y = Math.max(0, Math.min(height - size, y));
        if (sprite.isAttachedToWindow()) windows.updateViewLayout(sprite, pos);
    }

    private boolean touch(View v, MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_OUTSIDE) {
            // A single activity signal. Never inspect or store outside coordinates.
            if (tray == null) motion.outside(now());
            return true;
        }
        taps.onTouchEvent(e);
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                clearFeedback();
                held = true;
                dragging = false;
                startX = pos.x; startY = pos.y;
                downX = e.getRawX(); downY = e.getRawY();
                if (!still) sprite.setScaleY(0.88f);
                break;
            case MotionEvent.ACTION_MOVE:
                int dx = Math.round(e.getRawX() - downX), dy = Math.round(e.getRawY() - downY);
                if (!dragging && Math.hypot(dx, dy) > ViewConfiguration.get(this).getScaledTouchSlop()) {
                    dragging = true;
                    clearControls();
                    showTarget();
                }
                if (dragging) {
                    move(startX + dx, startY + dy);
                    target.setAlpha(overTarget() ? 1f : 0.7f);
                }
                break;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                held = false;
                sprite.setScaleY(1);
                if (dragging) {
                    if (e.getActionMasked() == MotionEvent.ACTION_UP && overTarget()) stopSelf();
                    clearControls();
                }
                motion.placed(now());
                break;
        }
        return true;
    }

    private boolean overTarget() {
        return Math.abs(pos.x + size / 2 - width / 2) < dp(66) && pos.y + size >= height - dp(52);
    }

    private TextView label(String text) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextSize(14);
        view.setTextColor(0xffbaffec);
        view.setGravity(Gravity.CENTER);
        view.setMinHeight(dp(48));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xf5101930);
        bg.setCornerRadius(dp(14));
        bg.setStroke(dp(1), 0xff62dfcd);
        view.setBackground(bg);
        return view;
    }

    private void showTarget() {
        target = label("×  Dismiss");
        WindowManager.LayoutParams p = layout(dp(112), dp(52));
        p.x = (width - p.width) / 2;
        p.y = height - p.height;
        p.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
        attach(target, p);
    }

    private void toggleTray() {
        if (tray != null) { clearControls(); return; }
        LinearLayout row = new LinearLayout(this);
        boolean egg = prefs.getBoolean("egg", false);
        String petId = prefs.getString("petId", "");
        String[] titles = {egg ? "Warm" : "Feed", "Clean", "Home", "Hide"};
        String[] actions = {egg ? "warm" : "feed", "clean", "home", "hide"};
        for (int i = 0; i < titles.length; i++) {
            TextView button = label(titles[i]);
            String action = actions[i];
            button.setOnClickListener(v -> {
                if ("hide".equals(action)) stopSelf();
                else if ("home".equals(action)) open();
                else requestCare(action, petId);
            });
            row.addView(button, new LinearLayout.LayoutParams(0, dp(48), 1));
        }
        WindowManager.LayoutParams p = layout(Math.min(width, dp(266)), dp(48));
        p.x = Math.max(0, Math.min(width - p.width, pos.x + size / 2 - p.width / 2));
        p.y = pos.y < p.height ? pos.y + size : pos.y - p.height;
        p.flags |= WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH;
        row.setOnTouchListener((view, event) -> {
            if (event.getActionMasked() != MotionEvent.ACTION_OUTSIDE) return false;
            motion.outside(now());
            clearControls();
            return true;
        });
        tray = row;
        attach(row, p);
    }

    private void requestCare(String action, String petId) {
        clearControls();
        motion.placed(now());
        if (care.contains("request") && System.currentTimeMillis() - care.getLong("time", 0) < 60000) {
            waitingFor = care.getString("request", "");
            showFeedback("Waiting for game…");
            return;
        }
        waitingFor = UUID.randomUUID().toString();
        handler.postDelayed(delayed, 900);
        care.edit().putString("request", waitingFor).putString("action", action)
            .putString("petId", petId).putLong("time", System.currentTimeMillis()).apply();
    }

    private void clearFeedback() {
        handler.removeCallbacks(hideResult);
        if (feedback != null && feedback.isAttachedToWindow()) windows.removeView(feedback);
        feedback = null;
    }

    private void showFeedback(String message) {
        if (held || tray != null || sprite == null || !sprite.isAttachedToWindow()) return;
        clearFeedback();
        feedback = label(message);
        feedback.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        WindowManager.LayoutParams p = layout(Math.min(width, dp(196)), dp(48));
        p.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
        p.alpha = 0.8f;
        p.x = Math.max(0, Math.min(width - p.width, pos.x + size / 2 - p.width / 2));
        p.y = pos.y < p.height ? pos.y + size : pos.y - p.height;
        attach(feedback, p);
        handler.postDelayed(hideResult, 2000);
    }

    private void open() {
        startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
        stopSelf();
    }

    private void clearControls() {
        if (tray != null && tray.isAttachedToWindow()) windows.removeView(tray);
        if (target != null && target.isAttachedToWindow()) windows.removeView(target);
        tray = target = null;
    }

    @Override public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        clearFeedback();
        if (care != null) care.unregisterOnSharedPreferenceChangeListener(results);
        if (prefs != null) prefs.unregisterOnSharedPreferenceChangeListener(changes);
        clearControls();
        if (sprite != null && sprite.isAttachedToWindow()) windows.removeView(sprite);
        super.onDestroy();
    }
}
