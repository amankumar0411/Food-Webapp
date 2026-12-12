package com.aman.config;

import com.aman.model.Food;
import com.aman.model.Register;
import com.aman.repository.RegisterRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Central ownership / role checks. Controllers must take the acting user from here
 * (the verified JWT) and never from a path variable, query param or request body.
 */
@Component
public class AccessControl {

    @Autowired
    private RegisterRepository registerRepository;

    private Authentication auth() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || !a.isAuthenticated() || "anonymousUser".equals(a.getPrincipal())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return a;
    }

    /** Username from the verified JWT. Throws 401 if the request is anonymous. */
    public String currentUser() {
        return auth().getName();
    }

    public boolean hasRole(String role) {
        return auth().getAuthorities().stream()
                .anyMatch(a -> ("ROLE_" + role.toUpperCase()).equals(a.getAuthority()));
    }

    public boolean isAdmin() {
        return hasRole("ADMIN");
    }

    public boolean isMerchant() {
        return hasRole("MERCHANT");
    }

    /** 403 unless the caller is {@code uname} or an admin. */
    public void requireSelfOrAdmin(String uname) {
        if (!isAdmin() && !currentUser().equals(uname)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
    }

    /** Same slug rule RegisterService uses when it provisions a merchant's restaurant. */
    public static String restaurantSlug(String restaurantName) {
        return restaurantName == null ? "" : restaurantName.toLowerCase().replaceAll("[^a-z0-9]", "");
    }

    /** Display name of the current merchant's restaurant (may be null). */
    public String merchantRestaurantName() {
        Register r = registerRepository.findByUname(currentUser());
        return r == null ? null : r.getRestaurantName();
    }

    /** Restaurant id owned by the current merchant, or null if they have none / are not a merchant. */
    public String merchantRestaurantId() {
        Register r = registerRepository.findByUname(currentUser());
        if (r == null || r.getRestaurantName() == null) return null;
        String slug = restaurantSlug(r.getRestaurantName());
        if (slug.isBlank()) slug = r.getUname().toLowerCase();
        return slug;
    }

    /** Admins may touch any dish; merchants only dishes that belong to their own restaurant. */
    public void requireFoodAccess(Food food) {
        if (isAdmin()) return;
        String mine = isMerchant() ? merchantRestaurantId() : null;
        if (mine == null || food.getRestaurantId() == null || !mine.equalsIgnoreCase(food.getRestaurantId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only manage your own restaurant's dishes");
        }
    }

    /** Admins may touch any restaurant; merchants only their own restaurant record. */
    public void requireRestaurantAccess(String restaurantId) {
        if (isAdmin()) return;
        String mine = isMerchant() ? merchantRestaurantId() : null;
        if (mine == null || restaurantId == null || !mine.equalsIgnoreCase(restaurantId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only manage your own restaurant");
        }
    }
}
