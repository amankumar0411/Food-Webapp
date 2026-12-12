package com.aman.config;

import com.aman.controller.SiteContentController;
import com.aman.model.Register;
import com.aman.model.SiteContent;
import com.aman.repository.RegisterRepository;
import com.aman.repository.SiteContentRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class SiteContentAndRestaurantAccessTest {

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

    @Test
    void merchantCanUpdateOnlyOwnRestaurantWhileAdminCanUpdateAny() {
        Register reg = new Register();
        reg.setUname("mario");
        reg.setRestaurantName("Mario's Pizza");
        Mockito.when(registerRepository.findByUname("mario")).thenReturn(reg);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("mario", null, List.of(new SimpleGrantedAuthority("ROLE_MERCHANT"))));

        assertDoesNotThrow(() -> access.requireRestaurantAccess("mariospizza"));
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> access.requireRestaurantAccess("toscano"));
        assertEquals(403, ex.getStatusCode().value());

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("root", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        assertDoesNotThrow(() -> access.requireRestaurantAccess("toscano"));
        assertDoesNotThrow(() -> access.requireRestaurantAccess("mariospizza"));
    }

    @Test
    void siteContentControllerReturnsDefaultsAndSavesAdminUpdates() {
        SiteContentRepository repo = Mockito.mock(SiteContentRepository.class);
        Mockito.when(repo.findById("default")).thenReturn(Optional.empty());
        Mockito.when(repo.save(Mockito.any(SiteContent.class))).thenAnswer(inv -> inv.getArgument(0));

        SiteContentController controller = new SiteContentController();
        ReflectionTestUtils.setField(controller, "repo", repo);

        ResponseEntity<Map<String, Object>> defaults = controller.getSiteContent();
        assertEquals("Botanical Kitchen Specials", defaults.getBody().get("heroBadge"));
        assertEquals(8, ((List<?>) defaults.getBody().get("categories")).size());

        ResponseEntity<Map<String, Object>> updated = controller.updateSiteContent(Map.of(
                "heroBadge", "Festive Menu",
                "heroImageUrl", "https://example.com/banner.jpg",
                "categories", List.of(Map.of("slug", "pizzas", "label", "Stone Pizzas", "img", "https://example.com/p.jpg"))
        ));
        assertEquals("Festive Menu", updated.getBody().get("heroBadge"));
        assertEquals("https://example.com/banner.jpg", updated.getBody().get("heroImageUrl"));
        assertEquals(1, ((List<?>) updated.getBody().get("categories")).size());
    }
}
