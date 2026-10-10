package com.aman.config;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * In-memory fixed-window counter keyed by an arbitrary string (e.g. "login-user:alice",
 * "otp-request:9876543210"). Used so limits can be applied per account / per phone number as
 * well as per IP — an attacker who spoofs their IP still hits the per-account limit.
 *
 * State is per-instance: with several server instances each keeps its own counters.
 */
@Component
public class RateLimiter {

    /** [hitCount, windowEndEpochSecond] */
    private final ConcurrentHashMap<String, long[]> windows = new ConcurrentHashMap<>();

    public RateLimiter() {
        ScheduledExecutorService sweeper = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "rate-limiter-sweeper");
            t.setDaemon(true);
            return t;
        });
        sweeper.scheduleAtFixedRate(this::sweep, 5, 5, TimeUnit.MINUTES);
    }

    /** Record one event for {@code key}; the window starts at the first event. */
    public void hit(String key, long windowSeconds) {
        long now = Instant.now().getEpochSecond();
        windows.compute(key, (k, w) -> {
            if (w == null || now >= w[1]) {
                return new long[]{1, now + windowSeconds};
            }
            w[0]++;
            return w;
        });
    }

    /** True if {@code key} has already recorded {@code max} or more events in its active window. */
    public boolean isLimited(String key, int max) {
        long[] w = windows.get(key);
        if (w == null) return false;
        if (Instant.now().getEpochSecond() >= w[1]) {
            windows.remove(key);
            return false;
        }
        return w[0] >= max;
    }

    /** Seconds until the window for {@code key} resets (0 if none). */
    public long retryAfterSeconds(String key) {
        long[] w = windows.get(key);
        if (w == null) return 0;
        return Math.max(0, w[1] - Instant.now().getEpochSecond());
    }

    public void reset(String key) {
        windows.remove(key);
    }

    private void sweep() {
        long now = Instant.now().getEpochSecond();
        windows.entrySet().removeIf(e -> now >= e.getValue()[1]);
    }
}
