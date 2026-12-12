package com.aman.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.aman.model.Register;
import com.aman.service.RegisterService;
import com.aman.config.LoginAttemptService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/register")
public class RegisterController {

    @Autowired
    private RegisterService rservice;

    @Autowired
    private com.aman.config.JwtUtils jwtUtils;

    @Autowired
    private LoginAttemptService loginAttemptService;

    @Autowired
    private com.aman.config.RateLimiter rateLimiter;

    @Autowired
    private com.aman.config.TokenBlacklistService tokenBlacklistService;

    // Number of trusted reverse proxies in front of the app (each appends one entry to X-Forwarded-For).
    // Render = 1 by default. Entries further LEFT than that are client-supplied and can be forged.
    @org.springframework.beans.factory.annotation.Value("${rate.limit.proxy-hops:1}")
    private int proxyHops;

    private static final long WINDOW_SECONDS = 15 * 60L;
    private static final int LOGIN_ACCOUNT_MAX_FAILURES = 10;
    private static final int OTP_REQUEST_MAX_PER_IDENTIFIER = 5;
    private static final int OTP_REQUEST_MAX_PER_IP = 20;
    private static final int OTP_VERIFY_MAX_FAILURES = 5;

    /**
     * Client IP for rate limiting. SECURITY: never trust the first X-Forwarded-For entry — a client
     * can send any value there. Count {@code proxyHops} entries from the RIGHT, which is the address
     * our own proxy actually saw.
     */
    private String clientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            String[] parts = xff.split(",");
            int idx = parts.length - Math.max(1, proxyHops);
            if (idx >= 0 && !parts[idx].isBlank()) {
                return parts[idx].trim();
            }
        }
        return request.getRemoteAddr();
    }

    private static String normalizeIdentifier(String raw) {
        return raw == null ? "" : raw.trim().replace(" ", "").replace("+91", "").toLowerCase();
    }

    private ResponseEntity<Map<String, String>> tooManyRequests(String key, String message) {
        long retryAfter = Math.max(1, rateLimiter.retryAfterSeconds(key));
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header("Retry-After", String.valueOf(retryAfter))
                .body(Map.of("error", message + " Try again in " + (retryAfter / 60 + 1) + " minute(s)."));
    }

    // ── REGISTRATION ──────────────────────────────────────────────────────────
    @PostMapping("/add")
    public ResponseEntity<?> registerUser(@Valid @RequestBody Register reg) {
        try {
            rservice.addData(reg);
            return new ResponseEntity<>(Map.of("message", "USER REGISTERED SUCCESSFULLY"), HttpStatus.CREATED);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage()));
        }
    }

    // ── OTP ENDPOINTS ─────────────────────────────────────────────────────────
    @PostMapping("/otp/request")
    public ResponseEntity<?> requestOtp(@RequestBody Map<String, String> payload, HttpServletRequest request) {
        String identifier = payload.get("identifier");
        if (identifier == null || identifier.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Phone number or email required"));
        }
        // Limits per target (stops SMS/email bombing one victim) and per IP (stops mass sending)
        String idKey = "otp-request:" + normalizeIdentifier(identifier);
        String ipKey = "otp-request-ip:" + clientIp(request);
        if (rateLimiter.isLimited(idKey, OTP_REQUEST_MAX_PER_IDENTIFIER)) {
            return tooManyRequests(idKey, "Too many verification codes requested.");
        }
        if (rateLimiter.isLimited(ipKey, OTP_REQUEST_MAX_PER_IP)) {
            return tooManyRequests(ipKey, "Too many verification codes requested.");
        }
        rateLimiter.hit(idKey, WINDOW_SECONDS);
        rateLimiter.hit(ipKey, WINDOW_SECONDS);
        String code = rservice.requestOtp(identifier);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Verification code dispatched successfully");
        response.put("identifier", identifier);
        // SECURITY: only echo the code back in local demo mode (OTP_DEMO_ENABLED=true)
        if (rservice.isOtpDemoEnabled()) {
            response.put("demoOtp", code);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> payload) {
        String identifier = payload.get("identifier");
        String otpCode = payload.get("otpCode");
        if (identifier == null || otpCode == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Identifier and OTP code are required"));
        }

        String verifyKey = "otp-verify:" + normalizeIdentifier(identifier);
        if (rateLimiter.isLimited(verifyKey, OTP_VERIFY_MAX_FAILURES)) {
            return tooManyRequests(verifyKey, "Too many incorrect codes.");
        }

        Register patron = rservice.verifyOtpAndGetPatron(identifier, otpCode);
        if (patron == null) {
            rateLimiter.hit(verifyKey, WINDOW_SECONDS);
        } else {
            rateLimiter.reset(verifyKey);
        }
        if (patron != null) {
            String token = jwtUtils.generateToken(patron.getUname(), patron.getRole());
            Map<String, String> response = new HashMap<>();
            response.put("token", token);
            response.put("username", patron.getUname());
            response.put("role", patron.getRole());
            response.put("name", patron.getNm() != null ? patron.getNm() : patron.getUname());
            return ResponseEntity.ok(response);
        }
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid or expired verification code"));
    }

    @PostMapping("/otp/verify-phone")
    public ResponseEntity<?> verifyPhoneOtp(@RequestBody Map<String, String> payload) {
        String identifier = payload.get("identifier");
        String otpCode = payload.get("otpCode");
        if (identifier == null || otpCode == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Phone number and OTP code are required"));
        }

        String verifyKey = "otp-verify:" + normalizeIdentifier(identifier);
        if (rateLimiter.isLimited(verifyKey, OTP_VERIFY_MAX_FAILURES)) {
            return tooManyRequests(verifyKey, "Too many incorrect codes.");
        }

        boolean valid = rservice.verifyOtpOnly(identifier, otpCode);
        if (valid) {
            rateLimiter.reset(verifyKey);
        } else {
            rateLimiter.hit(verifyKey, WINDOW_SECONDS);
        }
        if (valid) {
            return ResponseEntity.ok(Map.of(
                "verified", true,
                "message", "Phone number successfully verified with cryptographic code"
            ));
        }
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
            "verified", false,
            "error", "Invalid or expired verification code"
        ));
    }

    @GetMapping("/fssai/check/{fssai}")
    public ResponseEntity<?> checkFssai(@PathVariable String fssai) {
        String clean = fssai.replaceAll("\\D", "");
        if (clean.length() != 14) {
            return ResponseEntity.badRequest().body(Map.of(
                "valid", false,
                "error", "FSSAI License must be exactly 14 digits"
            ));
        }
        boolean available = rservice.checkFssaiAvailable(clean);
        return ResponseEntity.ok(Map.of(
            "valid", true,
            "available", available,
            "fssai", clean,
            "message", available ? "14-digit FSSAI format valid & available for registration" : "FSSAI License is already registered"
        ));
    }

    // ── LOGIN ─────────────────────────────────────────────────────────────────
    @PostMapping("/login")
    public ResponseEntity<Map<String, String>> checkLogin(
            @RequestBody Register reg,
            HttpServletRequest request) {

        if (reg == null || reg.getUname() == null || reg.getUname().isBlank()
                || reg.getPass() == null || reg.getPass().isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Username and password are required"));
        }

        String ip = clientIp(request);

        // ── RATE LIMIT CHECK ──────────────────────────────────────────────────
        // Per-account limit: holds even if the attacker forges their IP on every request.
        String accountKey = "login-user:" + normalizeIdentifier(reg.getUname());
        if (rateLimiter.isLimited(accountKey, LOGIN_ACCOUNT_MAX_FAILURES)) {
            return tooManyRequests(accountKey, "Too many failed login attempts for this account.");
        }
        if (loginAttemptService.isBlocked(ip)) {
            long retryAfter = loginAttemptService.secondsUntilUnlock(ip);
            return ResponseEntity
                    .status(HttpStatus.TOO_MANY_REQUESTS)
                    .header("Retry-After", String.valueOf(retryAfter))
                    .body(Map.of(
                        "error", "Too many failed login attempts. Try again in " + (retryAfter / 60 + 1) + " minute(s)."
                    ));
        }

        // authenticate() returns the persisted user only if BCrypt compare succeeds.
        // SECURITY: no plain-text fallback. No user-enumeration (same error for both cases).
        Register r = rservice.authenticate(reg.getUname(), reg.getPass());

        if (r != null) {
            loginAttemptService.recordSuccess(ip);   // reset counter on success
            rateLimiter.reset(accountKey);
            String token = jwtUtils.generateToken(r.getUname(), r.getRole());
            Map<String, String> response = new HashMap<>();
            response.put("token", token);
            response.put("username", r.getUname());
            response.put("role", r.getRole());
            return new ResponseEntity<>(response, HttpStatus.OK);
        }

        loginAttemptService.recordFailure(ip);       // count failure toward lockout
        rateLimiter.hit(accountKey, WINDOW_SECONDS);
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Invalid credentials"));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            try {
                tokenBlacklistService.revoke(token, jwtUtils.extractExpiration(token).toInstant());
            } catch (Exception ignored) {
                // Already expired or invalid; client session will still clear
            }
        }
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    @PostMapping("/forgot-password/request")
    public ResponseEntity<?> requestPasswordReset(@RequestBody Map<String, String> payload, HttpServletRequest request) {
        String identifier = payload == null ? null : payload.get("identifier");
        if (identifier == null || identifier.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username, email, or phone number required"));
        }
        String idKey = "otp-request:reset:" + normalizeIdentifier(identifier);
        String ipKey = "otp-request-ip:" + clientIp(request);
        if (rateLimiter.isLimited(idKey, OTP_REQUEST_MAX_PER_IDENTIFIER)) {
            return tooManyRequests(idKey, "Too many reset codes requested.");
        }
        if (rateLimiter.isLimited(ipKey, OTP_REQUEST_MAX_PER_IP)) {
            return tooManyRequests(ipKey, "Too many reset codes requested.");
        }
        rateLimiter.hit(idKey, WINDOW_SECONDS);
        rateLimiter.hit(ipKey, WINDOW_SECONDS);

        String code = rservice.requestPasswordResetOtp(identifier);
        Map<String, String> response = new HashMap<>();
        response.put("message", "If an eligible account exists, a password reset code has been dispatched.");
        if (code != null && rservice.isOtpDemoEnabled()) {
            response.put("demoOtp", code);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/forgot-password/reset")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> payload) {
        String identifier = payload == null ? null : payload.get("identifier");
        String otpCode = payload == null ? null : payload.get("otpCode");
        String newPassword = payload == null ? null : payload.get("newPassword");

        if (identifier == null || identifier.isBlank() || otpCode == null || otpCode.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Identifier and reset code are required"));
        }
        if (newPassword == null || newPassword.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "New password must be at least 6 characters"));
        }

        String verifyKey = "otp-verify:reset:" + normalizeIdentifier(identifier);
        if (rateLimiter.isLimited(verifyKey, OTP_VERIFY_MAX_FAILURES)) {
            return tooManyRequests(verifyKey, "Too many incorrect reset codes.");
        }

        boolean ok = rservice.resetPasswordWithOtp(identifier, otpCode, newPassword);
        if (!ok) {
            rateLimiter.hit(verifyKey, WINDOW_SECONDS);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid or expired reset code"));
        }
        rateLimiter.reset(verifyKey);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully. You may now sign in."));
    }

    // ── PROFILE ENDPOINTS ─────────────────────────────────────────────────────
    /**
     * SECURITY: the {uname} in the path must belong to the caller's JWT (admins may access any).
     * Returns a 403 response if not, or null when access is allowed.
     */
    private ResponseEntity<?> forbidUnlessSelfOrAdmin(String uname, Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Authentication required"));
        }
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!isAdmin && !auth.getName().equals(uname)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied"));
        }
        return null;
    }

    @GetMapping("/profile/{uname}")
    public ResponseEntity<?> getProfile(@PathVariable String uname, Authentication auth) {
        ResponseEntity<?> denied = forbidUnlessSelfOrAdmin(uname, auth);
        if (denied != null) return denied;
        Register r = rservice.findByUname(uname);
        if (r != null) {
            return ResponseEntity.ok(r);
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
    }

    @PutMapping("/profile/{uname}")
    public ResponseEntity<?> updateProfile(@PathVariable String uname, @RequestBody Register updatedDetails, Authentication auth) {
        ResponseEntity<?> denied = forbidUnlessSelfOrAdmin(uname, auth);
        if (denied != null) return denied;
        Register r = rservice.updateProfile(uname, updatedDetails);
        if (r != null) {
            return ResponseEntity.ok(r);
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
    }

    @PutMapping("/change-password/{uname}")
    public ResponseEntity<?> changePassword(@PathVariable String uname, @RequestBody Map<String, String> payload, Authentication auth) {
        ResponseEntity<?> denied = forbidUnlessSelfOrAdmin(uname, auth);
        if (denied != null) return denied;
        String oldPass = payload.get("oldPassword");
        String newPass = payload.get("newPassword");
        if (oldPass == null || newPass == null || newPass.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters"));
        }
        boolean success = rservice.changePassword(uname, oldPass, newPass);
        if (success) {
            return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Incorrect current password"));
    }

    // ── ADMIN ACCOUNT & PARTNER DIRECTORY ENDPOINTS ───────────────────────────
    private ResponseEntity<?> forbidUnlessAdmin(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Authentication required"));
        }
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!isAdmin) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Admin access required"));
        }
        return null;
    }

    @GetMapping("/admin/users")
    public ResponseEntity<?> listAllAccounts(Authentication auth) {
        ResponseEntity<?> denied = forbidUnlessAdmin(auth);
        if (denied != null) return denied;
        return ResponseEntity.ok(rservice.getAllAccounts());
    }

    @PutMapping("/admin/users/{uname}/role")
    public ResponseEntity<?> updateAccountRole(
            @PathVariable String uname,
            @RequestBody Map<String, String> payload,
            Authentication auth) {
        ResponseEntity<?> denied = forbidUnlessAdmin(auth);
        if (denied != null) return denied;
        String newRole = payload == null ? null : payload.get("role");
        if (auth.getName().equals(uname) && !"admin".equalsIgnoreCase(newRole)) {
            return ResponseEntity.badRequest().body(Map.of("error", "You cannot remove your own admin role"));
        }
        try {
            Register updated = rservice.updateRoleByAdmin(uname, newRole);
            if (updated == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
            }
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/admin/merchants/{uname}/status")
    public ResponseEntity<?> updateMerchantApprovalStatus(
            @PathVariable String uname,
            @RequestBody Map<String, String> payload,
            Authentication auth) {
        ResponseEntity<?> denied = forbidUnlessAdmin(auth);
        if (denied != null) return denied;
        String status = payload == null ? null : payload.get("merchantStatus");
        try {
            Register updated = rservice.updateMerchantStatusByAdmin(uname, status);
            if (updated == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Merchant account not found"));
            }
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/admin/users/{uname}")
    public ResponseEntity<?> deleteAccountByAdmin(@PathVariable String uname, Authentication auth) {
        ResponseEntity<?> denied = forbidUnlessAdmin(auth);
        if (denied != null) return denied;
        if (auth.getName().equals(uname)) {
            return ResponseEntity.badRequest().body(Map.of("error", "You cannot delete your own admin account"));
        }
        boolean deleted = rservice.deleteAccountByAdmin(uname);
        if (!deleted) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }
        return ResponseEntity.ok(Map.of("message", "Account deleted"));
    }
}