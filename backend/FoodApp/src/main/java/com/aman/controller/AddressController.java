package com.aman.controller;

import com.aman.config.AccessControl;
import com.aman.model.Address;
import com.aman.service.AddressService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    @Autowired
    private AddressService addressService;

    @Autowired
    private AccessControl access;

    @GetMapping("/{uname}")
    public List<Address> getAddresses(@PathVariable String uname) {
        access.requireSelfOrAdmin(uname);
        return addressService.getAddresses(uname);
    }

    @PostMapping
    public Address addAddress(@RequestBody Address address) {
        // SECURITY: the owner is always the caller, never a client-supplied uname
        address.setId(null);
        address.setUname(access.currentUser());
        return addressService.addAddress(address);
    }

    @PutMapping("/{id}/default")
    public ResponseEntity<?> setDefaultAddress(@PathVariable Long id, @RequestParam(required = false) String uname) {
        Address updated = addressService.setDefaultAddress(id, access.currentUser());
        if (updated != null) {
            return ResponseEntity.ok(updated);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAddress(@PathVariable Long id) {
        Address existing = addressService.getById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Address not found"));
        access.requireSelfOrAdmin(existing.getUname());
        addressService.deleteAddress(id);
        return ResponseEntity.ok(Map.of("message", "Address deleted"));
    }
}
