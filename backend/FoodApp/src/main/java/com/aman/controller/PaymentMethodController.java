package com.aman.controller;

import com.aman.config.AccessControl;
import com.aman.model.PaymentMethod;
import com.aman.service.PaymentMethodService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payment-methods")
public class PaymentMethodController {

    @Autowired
    private PaymentMethodService paymentMethodService;

    @Autowired
    private AccessControl access;

    @GetMapping("/{uname}")
    public List<PaymentMethod> getPaymentMethods(@PathVariable String uname) {
        access.requireSelfOrAdmin(uname);
        return paymentMethodService.getPaymentMethods(uname);
    }

    @PostMapping
    public PaymentMethod addPaymentMethod(@RequestBody PaymentMethod paymentMethod) {
        // SECURITY: the owner is always the caller, never a client-supplied uname
        paymentMethod.setId(null);
        paymentMethod.setUname(access.currentUser());
        return paymentMethodService.addPaymentMethod(paymentMethod);
    }

    @PutMapping("/{id}/default")
    public ResponseEntity<?> setDefaultPaymentMethod(@PathVariable Long id) {
        PaymentMethod existing = paymentMethodService.getById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment method not found"));
        access.requireSelfOrAdmin(existing.getUname());
        PaymentMethod updated = paymentMethodService.setDefaultPaymentMethod(id, existing.getUname());
        return updated != null ? ResponseEntity.ok(updated) : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePaymentMethod(@PathVariable Long id) {
        PaymentMethod existing = paymentMethodService.getById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment method not found"));
        access.requireSelfOrAdmin(existing.getUname());
        paymentMethodService.deletePaymentMethod(id);
        return ResponseEntity.ok(Map.of("message", "Payment method deleted"));
    }
}
