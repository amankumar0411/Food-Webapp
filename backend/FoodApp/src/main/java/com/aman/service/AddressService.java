package com.aman.service;

import com.aman.model.Address;
import com.aman.repository.AddressRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AddressService {

    @Autowired
    private AddressRepository repo;

    public List<Address> getAddresses(String uname) {
        return repo.findByUnameOrderByIsDefaultDescCreatedAtDesc(uname);
    }

    public Address addAddress(Address address) {
        if (address.isDefault()) {
            // Unset previous defaults
            List<Address> existing = repo.findByUnameOrderByIsDefaultDescCreatedAtDesc(address.getUname());
            for (Address a : existing) {
                if (a.isDefault()) {
                    a.setDefault(false);
                    repo.save(a);
                }
            }
        }
        return repo.save(address);
    }

    public Address setDefaultAddress(Long id, String uname) {
        List<Address> existing = repo.findByUnameOrderByIsDefaultDescCreatedAtDesc(uname);
        Address target = null;
        for (Address a : existing) {
            if (a.getId().equals(id)) {
                a.setDefault(true);
                target = a;
            } else if (a.isDefault()) {
                a.setDefault(false);
            }
            repo.save(a);
        }
        return target;
    }

    public java.util.Optional<Address> getById(Long id) {
        return repo.findById(id);
    }

    public boolean deleteAddress(Long id) {
        if (repo.existsById(id)) {
            repo.deleteById(id);
            return true;
        }
        return false;
    }
}
