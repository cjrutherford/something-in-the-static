package com.aetheria.vpet;

final class CompanionMotion {
    static final long QUIET_MS = 12000;
    private long resumeAt;
    private int direction = 1;
    private boolean parked;

    void placed(long now) {
        parked = false;
        resumeAt = now + QUIET_MS;
    }

    void outside(long now) {
        parked = true;
        resumeAt = now + QUIET_MS;
    }

    int next(int x, int limit, int stride, long now, boolean still) {
        if (now < resumeAt || still) {
            if (!parked) return x;
            int edge = x * 2 < limit ? 0 : limit;
            return still ? edge : x + Math.max(-stride * 10, Math.min(stride * 10, edge - x));
        }
        parked = false;
        if (x <= 0) direction = 1;
        if (x >= limit) direction = -1;
        return Math.max(0, Math.min(limit, x + stride * direction));
    }
}
