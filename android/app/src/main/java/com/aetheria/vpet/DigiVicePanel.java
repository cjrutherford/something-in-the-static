package com.aetheria.vpet;

import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.webkit.WebView;
import android.widget.LinearLayout;
import android.widget.TextView;

// Lend the sanctuary's one live WebView to the overlay. Returning the exact
// instance preserves navigation, expedition state, timers and save ownership.
final class DigiVicePanel extends LinearLayout {
    private final WebView game;
    private final ViewGroup original;
    private final ViewGroup.LayoutParams originalLayout;
    private final int index;
    private final TextView care;
    private final TextView heading;

    DigiVicePanel(MainActivity activity, Runnable collapse, Runnable fullscreen, Runnable quickCare) {
        super(activity);
        game = activity.getBridge().getWebView();
        original = (ViewGroup) game.getParent();
        index = original.indexOfChild(game);
        originalLayout = game.getLayoutParams();
        setOrientation(VERTICAL);
        setPadding(dp(6), dp(2), dp(6), dp(8));
        GradientDrawable casing = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
            new int[]{0xff303659, 0xff10192e, 0xff242b49});
        casing.setCornerRadius(dp(22));
        casing.setStroke(dp(2), 0xff69dbce);
        setBackground(casing);
        LinearLayout controls = new LinearLayout(activity);
        heading = button("✦ DIGIVICE", null);
        heading.setTextColor(0xffffd393);
        heading.setTextSize(12);
        controls.addView(heading, new LayoutParams(0, -1, 1));
        care = button("Warm", quickCare);
        controls.addView(care, new LayoutParams(dp(68), -1));
        controls.addView(button("Full", fullscreen), new LayoutParams(dp(55), -1));
        TextView fold = button("−", collapse);
        fold.setTextSize(24);
        fold.setContentDescription("Collapse to companion");
        controls.addView(fold, new LayoutParams(dp(48), -1));
        addView(controls, new LayoutParams(-1, dp(48)));
        setOnTouchListener((v, e) -> {
            if (e.getActionMasked() != MotionEvent.ACTION_OUTSIDE) return false;
            post(collapse);
            return true;
        });
    }

    void showGame() {
        original.removeView(game);
        addView(game, new LayoutParams(-1, 0, 1));
        game.requestFocus();
    }

    void restore() {
        if (game.getParent() != this) return;
        removeView(game);
        original.addView(game, index, originalLayout);
    }

    void update(boolean egg) { care.setText(egg ? "Warm" : "Feed"); }

    void feedback(String text) {
        heading.setText(text);
        heading.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
        removeCallbacks(reset);
        postDelayed(reset, 2300);
    }

    private final Runnable reset = this::resetHeading;
    private void resetHeading() { heading.setText("✦ DIGIVICE"); }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    private TextView button(String text, Runnable action) {
        TextView v = new TextView(getContext());
        v.setText(text);
        v.setGravity(Gravity.CENTER);
        v.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        v.setTextSize(14);
        v.setTextColor(0xffafffec);
        if (action != null) {
            v.setOnClickListener(view -> action.run());
            v.setBackgroundResource(android.R.drawable.list_selector_background);
        }
        return v;
    }
}
