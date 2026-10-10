package com.aman.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RateLimiterTest {

    @Test
    void limitsAfterMaxHitsAndIsolatesKeys() {
        RateLimiter limiter = new RateLimiter();
        for (int i = 0; i < 4; i++) limiter.hit("login-user:alice", 60);
        assertFalse(limiter.isLimited("login-user:alice", 5));

        limiter.hit("login-user:alice", 60);
        assertTrue(limiter.isLimited("login-user:alice", 5));
        assertTrue(limiter.retryAfterSeconds("login-user:alice") > 0);

        // another account is unaffected
        assertFalse(limiter.isLimited("login-user:bob", 5));
    }

    @Test
    void resetClearsTheCounter() {
        RateLimiter limiter = new RateLimiter();
        for (int i = 0; i < 5; i++) limiter.hit("otp-verify:9876543210", 60);
        assertTrue(limiter.isLimited("otp-verify:9876543210", 5));

        limiter.reset("otp-verify:9876543210");
        assertFalse(limiter.isLimited("otp-verify:9876543210", 5));
    }

    @Test
    void expiredWindowIsNoLongerLimited() throws InterruptedException {
        RateLimiter limiter = new RateLimiter();
        for (int i = 0; i < 3; i++) limiter.hit("k", 1);
        assertTrue(limiter.isLimited("k", 3));

        Thread.sleep(1100);
        assertFalse(limiter.isLimited("k", 3));
    }
}
