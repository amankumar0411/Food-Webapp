package com.aman.config;

import com.aman.model.Food;
import com.aman.model.Register;
import com.aman.repository.RegisterRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AccessControlTest {

    private AccessControl access;
    private RegisterRepository registerRepository;

    @BeforeEach
    void setUp() {
        access = new AccessControl();
        registerRepository = Mockito.mock(RegisterRepository.class);
        ReflectionTestUtils.setField(access, "registerRepository", registerRepository);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void loginAs(String uname, String role) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                uname, null, List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))));
    }

    private Food foodOf(String restaurantId) {
        Food f = new Food();
        f.setRestaurantId(restaurantId);
        return f;
    }

    private void merchant(String uname, String restaurantName) {
        Register r = new Register();
        r.setUname(uname);
        r.setRestaurantName(restaurantName);
        Mockito.when(registerRepository.findByUname(uname)).thenReturn(r);
        loginAs(uname, "merchant");
    }

    @Test
    void anonymousCallerIsRejected() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> access.currentUser());
        assertEquals(401, ex.getStatusCode().value());
    }

    @Test
    void userCanAccessOwnDataOnly() {
        loginAs("alice", "user");
        assertDoesNotThrow(() -> access.requireSelfOrAdmin("alice"));
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> access.requireSelfOrAdmin("bob"));
        assertEquals(403, ex.getStatusCode().value());
    }

    @Test
    void adminCanAccessAnyUsersData() {
        loginAs("root", "admin");
        assertDoesNotThrow(() -> access.requireSelfOrAdmin("bob"));
    }

    @Test
    void merchantCanManageOnlyOwnRestaurantDishes() {
        merchant("mario", "Mario's Pizza!");
        assertEquals("mariospizza", access.merchantRestaurantId());
        assertDoesNotThrow(() -> access.requireFoodAccess(foodOf("mariospizza")));
        assertThrows(ResponseStatusException.class, () -> access.requireFoodAccess(foodOf("toscano")));
        assertThrows(ResponseStatusException.class, () -> access.requireFoodAccess(foodOf(null)));
    }

    @Test
    void customerCannotManageDishes() {
        loginAs("alice", "user");
        assertThrows(ResponseStatusException.class, () -> access.requireFoodAccess(foodOf("toscano")));
    }

    @Test
    void adminCanManageAnyDish() {
        loginAs("root", "admin");
        assertDoesNotThrow(() -> access.requireFoodAccess(foodOf("toscano")));
        assertDoesNotThrow(() -> access.requireFoodAccess(foodOf(null)));
    }
}
