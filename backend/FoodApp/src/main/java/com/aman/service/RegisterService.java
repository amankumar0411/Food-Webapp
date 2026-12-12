package com.aman.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.aman.model.Register;
import com.aman.model.OtpToken;
import com.aman.repository.RegisterRepository;
import com.aman.repository.OtpTokenRepository;

import org.springframework.beans.factory.annotation.Value;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class RegisterService {
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    // Demo mode exposes OTP codes (API response + server log) because no SMS/email provider
    // is wired up yet. Keep it OFF in production: OTP_DEMO_ENABLED=true only for local dev.
    @Value("${otp.demo.enabled:false}")
    private boolean otpDemoEnabled;

    public boolean isOtpDemoEnabled() {
        return otpDemoEnabled;
    }

	@Autowired
    private RegisterRepository rrepo;

    @Autowired
    private OtpTokenRepository otpRepo;

    @Autowired
    private com.aman.repository.RestaurantRepository restaurantRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

	public void addData(Register r) {
        if (rrepo.existsByUname(r.getUname())) {
            throw new IllegalArgumentException("Username '" + r.getUname() + "' is already taken");
        }
        if (r.getEmail() != null && !r.getEmail().isBlank() && rrepo.existsByEmail(r.getEmail())) {
            throw new IllegalArgumentException("Email '" + r.getEmail() + "' is already registered");
        }
        if (r.getPhno() != null && !r.getPhno().isBlank() && rrepo.existsByPhno(r.getPhno())) {
            throw new IllegalArgumentException("Phone number '" + r.getPhno() + "' is already registered");
        }

        // Always hash the password before saving
        r.setPass(passwordEncoder.encode(r.getPass()));
        // Public self-registration may only create "user", "merchant" or "driver" accounts.
        // SECURITY: "admin" is never accepted here — admins are provisioned server-side only.
        if (r.getRole() == null || r.getRole().isBlank()) {
            r.setRole("user");
        } else {
            String requestedRole = r.getRole().trim().toLowerCase();
            if (requestedRole.equals("merchant") || requestedRole.equals("driver") || requestedRole.equals("user")) {
                r.setRole(requestedRole);
            } else {
                r.setRole("user");
            }
        }

        // Handle Merchant Guild Registration specifics
        if ("merchant".equalsIgnoreCase(r.getRole())) {
            if (r.getMerchantStatus() == null || r.getMerchantStatus().isBlank()) {
                r.setMerchantStatus("SUBMITTED");
            }
            if (r.getSubmittedAt() == null) {
                r.setSubmittedAt(LocalDateTime.now());
            }
            if (r.getFssaiNumber() != null && !r.getFssaiNumber().isBlank()) {
                String cleanFssai = r.getFssaiNumber().trim().replaceAll("\\D", "");
                if (cleanFssai.length() == 14 && rrepo.existsByFssaiNumber(cleanFssai)) {
                    throw new IllegalArgumentException("FSSAI License number '" + cleanFssai + "' is already registered to a kitchen");
                }
                r.setFssaiNumber(cleanFssai);
            }
            // Auto-provision or link restaurant entity
            if (r.getRestaurantName() != null && !r.getRestaurantName().isBlank()) {
                String restId = r.getRestaurantName().toLowerCase().replaceAll("[^a-z0-9]", "");
                if (restId.isBlank()) restId = r.getUname().toLowerCase();
                if (!restaurantRepository.existsById(restId)) {
                    com.aman.model.Restaurant rest = new com.aman.model.Restaurant(
                        restId,
                        r.getRestaurantName().trim(),
                        4.8,
                        "25-30 mins",
                        r.getCulinaryCraft() != null ? r.getCulinaryCraft() : "Artisanal Cuisine",
                        "GUILD PARTNER",
                        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80",
                        r.getHubSector() != null ? r.getHubSector() : (r.getFacilityAddress() != null ? r.getFacilityAddress() : "Bengaluru")
                    );
                    restaurantRepository.save(rest);
                }
            }
        }

		rrepo.save(r);
	}

    public boolean verifyOtpOnly(String rawIdentifier, String code) {
        String identifier = rawIdentifier.trim().replace(" ", "").replace("+91", "");
        return consumeOtp(identifier, code);
    }

    /**
     * Checks the latest unused, unexpired OTP for this identifier and marks it used on success.
     * SECURITY: no master/bypass codes — only the code actually issued is accepted.
     */
    private boolean consumeOtp(String identifier, String code) {
        if (code == null) return false;
        Optional<OtpToken> optToken = otpRepo.findTopByIdentifierAndIsUsedFalseOrderByExpiresAtDesc(identifier);
        if (optToken.isEmpty()) {
            return false;
        }
        OtpToken token = optToken.get();
        if (token.getExpiresAt().isBefore(LocalDateTime.now())) {
            return false;
        }
        if (!MessageDigest.isEqual(
                token.getOtpCode().getBytes(StandardCharsets.UTF_8),
                code.trim().getBytes(StandardCharsets.UTF_8))) {
            return false;
        }
        token.setUsed(true);
        otpRepo.save(token);
        return true;
    }

    public boolean checkFssaiAvailable(String rawFssai) {
        if (rawFssai == null) return false;
        String clean = rawFssai.trim().replaceAll("\\D", "");
        if (clean.length() != 14) return false;
        return !rrepo.existsByFssaiNumber(clean);
    }

    public Register findByUname(String uname) {
        return rrepo.findByUname(uname);
    }

    public Register findByIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank()) return null;
        String clean = identifier.trim();
        Register r = rrepo.findByUname(clean);
        if (r == null) {
            r = rrepo.findFirstByEmail(clean);
        }
        if (r == null) {
            r = rrepo.findFirstByPhno(clean.replace(" ", "").replace("+91", ""));
        }
        return r;
    }

    /**
     * Authenticates a user by username, email, or phone + raw password.
     * Returns the persisted Register object on success, or null on failure.
     * SECURITY: no plain-text fallback — BCrypt only.
     */
    public Register authenticate(String identifier, String rawPass) {
        Register r = findByIdentifier(identifier);
        if (r != null && passwordEncoder.matches(rawPass, r.getPass())) {
            return r;
        }
        return null;
    }

    /**
     * Dispatches a 6-digit OTP code for phone/email login.
     */
    public String requestOtp(String rawIdentifier) {
        String identifier = rawIdentifier.trim().replace(" ", "").replace("+91", "");
        int codeNum = 100000 + SECURE_RANDOM.nextInt(900000);
        String code = String.valueOf(codeNum);

        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(5);
        OtpToken token = new OtpToken(identifier, code, expiresAt);
        otpRepo.save(token);

        // SECURITY: the code itself is never logged in production.
        if (otpDemoEnabled) {
            System.out.println(">>> [OTP DEMO MODE] To: " + identifier + " Code: " + code);
        }
        return code;
    }

    /**
     * Verifies OTP code and returns or auto-provisions patron.
     */
    public Register verifyOtpAndGetPatron(String rawIdentifier, String code) {
        String identifier = rawIdentifier.trim().replace(" ", "").replace("+91", "");
        if (!consumeOtp(identifier, code)) {
            return null;
        }

        // SECURITY: OTP login resolves by phone/email only — never by username — and
        // never issues a token for an admin account.
        Register patron = rrepo.findFirstByPhno(identifier);
        if (patron == null) {
            patron = rrepo.findFirstByEmail(identifier);
        }
        if (patron != null && "admin".equalsIgnoreCase(patron.getRole())) {
            return null;
        }
        if (patron == null) {
            String suffix = identifier.length() >= 4 ? identifier.substring(identifier.length() - 4) : "patron";
            String uname = "patron_" + suffix + "_" + (System.currentTimeMillis() % 1000);
            patron = new Register();
            patron.setUname(uname);
            patron.setNm("Patron " + suffix);
            patron.setPhno(identifier);
            patron.setEmail(uname + "@zayka.kitchen");
            patron.setPass(passwordEncoder.encode("patronsecret_" + suffix));
            patron.setRole("user");
            rrepo.save(patron);
        }
        return patron;
    }

    public Register updateProfile(String uname, Register updatedDetails) {
        Register existing = rrepo.findByUname(uname);
        if (existing != null) {
            if (updatedDetails.getNm() != null && !updatedDetails.getNm().isBlank()) {
                existing.setNm(updatedDetails.getNm());
            }
            if (updatedDetails.getEmail() != null && !updatedDetails.getEmail().isBlank()) {
                existing.setEmail(updatedDetails.getEmail());
            }
            if (updatedDetails.getPhno() != null && !updatedDetails.getPhno().isBlank()) {
                existing.setPhno(updatedDetails.getPhno());
            }
            return rrepo.save(existing);
        }
        return null;
    }

    public boolean changePassword(String uname, String oldPass, String newPass) {
        Register existing = rrepo.findByUname(uname);
        if (existing != null && passwordEncoder.matches(oldPass, existing.getPass())) {
            existing.setPass(passwordEncoder.encode(newPass));
            rrepo.save(existing);
            return true;
        }
        return false;
    }

    /**
     * Generates a 6-digit password reset OTP for a non-admin account (by username, email, or phone).
     * Returns null when no eligible account matches (controller must return a generic response).
     */
    public String requestPasswordResetOtp(String rawIdentifier) {
        Register existing = findByIdentifier(rawIdentifier);
        if (existing == null || "admin".equalsIgnoreCase(existing.getRole())) {
            return null;
        }
        String key = "reset:" + existing.getUname().trim().toLowerCase();
        return requestOtp(key);
    }

    /**
     * Verifies the password reset OTP and sets the new BCrypt-hashed password.
     */
    public boolean resetPasswordWithOtp(String rawIdentifier, String otpCode, String newPass) {
        if (newPass == null || newPass.length() < 6) return false;
        Register existing = findByIdentifier(rawIdentifier);
        if (existing == null || "admin".equalsIgnoreCase(existing.getRole())) {
            return false;
        }
        String key = "reset:" + existing.getUname().trim().toLowerCase();
        if (!consumeOtp(key, otpCode)) {
            return false;
        }
        existing.setPass(passwordEncoder.encode(newPass));
        rrepo.save(existing);
        return true;
    }

    public java.util.List<Register> getAllAccounts() {
        return rrepo.findAll();
    }

    public Register updateRoleByAdmin(String uname, String rawRole) {
        Register existing = rrepo.findByUname(uname);
        if (existing == null) return null;
        String normalized = rawRole == null ? "" : rawRole.trim().toLowerCase();
        if (!java.util.Set.of("user", "merchant", "driver", "admin").contains(normalized)) {
            throw new IllegalArgumentException("Invalid role. Must be user, merchant, driver, or admin");
        }
        existing.setRole(normalized);
        return rrepo.save(existing);
    }

    public Register updateMerchantStatusByAdmin(String uname, String rawStatus) {
        Register existing = rrepo.findByUname(uname);
        if (existing == null) return null;
        String normalized = rawStatus == null ? "" : rawStatus.trim().toUpperCase();
        if (!java.util.Set.of("SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED").contains(normalized)) {
            throw new IllegalArgumentException("Invalid merchant status");
        }
        existing.setMerchantStatus(normalized);
        return rrepo.save(existing);
    }

    public boolean deleteAccountByAdmin(String uname) {
        if (!rrepo.existsById(uname)) return false;
        rrepo.deleteById(uname);
        return true;
    }
}