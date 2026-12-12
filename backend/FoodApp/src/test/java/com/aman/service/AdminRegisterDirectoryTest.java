package com.aman.service;

import com.aman.controller.RegisterController;
import com.aman.model.Register;
import com.aman.repository.RegisterRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class AdminRegisterDirectoryTest {

    @Test
    void serviceUpdatesValidRolesAndMerchantStatusAndRejectsInvalidValues() {
        RegisterRepository repo = Mockito.mock(RegisterRepository.class);
        RegisterService service = new RegisterService();
        ReflectionTestUtils.setField(service, "rrepo", repo);

        Register merchant = new Register();
        merchant.setUname("chef_marco");
        merchant.setRole("user");
        merchant.setMerchantStatus("SUBMITTED");

        Mockito.when(repo.findByUname("chef_marco")).thenReturn(merchant);
        Mockito.when(repo.save(Mockito.any(Register.class))).thenAnswer(inv -> inv.getArgument(0));

        Register promoted = service.updateRoleByAdmin("chef_marco", "merchant");
        assertEquals("merchant", promoted.getRole());

        Register approved = service.updateMerchantStatusByAdmin("chef_marco", "approved");
        assertEquals("APPROVED", approved.getMerchantStatus());

        assertThrows(IllegalArgumentException.class, () -> service.updateRoleByAdmin("chef_marco", "superuser"));
        assertThrows(IllegalArgumentException.class, () -> service.updateMerchantStatusByAdmin("chef_marco", "UNKNOWN"));
    }

    @Test
    void controllerForbidsNonAdminsAndPreventsSelfDemotionOrDeletion() {
        RegisterService service = Mockito.mock(RegisterService.class);
        RegisterController controller = new RegisterController();
        ReflectionTestUtils.setField(controller, "rservice", service);

        var customerAuth = new UsernamePasswordAuthenticationToken(
                "alice", null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
        ResponseEntity<?> forbiddenRes = controller.listAllAccounts(customerAuth);
        assertEquals(403, forbiddenRes.getStatusCode().value());

        var adminAuth = new UsernamePasswordAuthenticationToken(
                "root_admin", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));

        ResponseEntity<?> demoteSelfRes = controller.updateAccountRole("root_admin", Map.of("role", "user"), adminAuth);
        assertEquals(400, demoteSelfRes.getStatusCode().value());

        ResponseEntity<?> deleteSelfRes = controller.deleteAccountByAdmin("root_admin", adminAuth);
        assertEquals(400, deleteSelfRes.getStatusCode().value());
    }
}
