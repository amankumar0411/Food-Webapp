package com.aman.config;

import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * In-memory revocation store for logged-out JWT tokens until their natural expiration.
 */
@Service
public class TokenBlacklistService {

    private final ConcurrentHashMap<String, Instant> revokedTokens = new ConcurrentHashMap<>();
    private final ScheduledExecutorService sweeper = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "token-blacklist-sweeper");
        t.setDaemon(true);
        return t;
    });

    public TokenBlacklistService() {
        sweeper.scheduleAtFixedRate(this::evictExpired, 5, 5, TimeUnit.MINUTES);
    }

    public void revoke(String token, Instant expiresAt) {
        if (token == null || token.isBlank()) return;
        Instant exp = expiresAt != null ? expiresAt : Instant.now().plusSeconds(7200);
        if (exp.isAfter(Instant.now())) {
            revokedTokens.put(hashToken(token), exp);
        }
    }

    public boolean isRevoked(String token) {
        if (token == null || token.isBlank()) return false;
        String digest = hashToken(token);
        Instant exp = revokedTokens.get(digest);
        if (exp == null) return false;
        if (!exp.isAfter(Instant.now())) {
            revokedTokens.remove(digest, exp);
            return false;
        }
        return true;
    }

    private void evictExpired() {
        Instant now = Instant.now();
        revokedTokens.entrySet().removeIf(entry -> !entry.getValue().isAfter(now));
    }

    private static String hashToken(String token) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            return Integer.toHexString(token.hashCode());
        }
    }

    @PreDestroy
    public void shutdown() {
        sweeper.shutdownNow();
    }
}
