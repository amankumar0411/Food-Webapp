package com.aman.service;

import com.aman.model.PaymentMethod;
import com.aman.repository.PaymentMethodRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PaymentMethodService {

    @Autowired
    private PaymentMethodRepository repo;

    public List<PaymentMethod> getPaymentMethods(String uname) {
        return repo.findByUnameOrderByIsDefaultDescCreatedAtDesc(uname);
    }

    public PaymentMethod addPaymentMethod(PaymentMethod method) {
        if (method.isDefault()) {
            List<PaymentMethod> existing = repo.findByUnameOrderByIsDefaultDescCreatedAtDesc(method.getUname());
            for (PaymentMethod pm : existing) {
                if (pm.isDefault()) {
                    pm.setDefault(false);
                    repo.save(pm);
                }
            }
        }
        return repo.save(method);
    }

    public PaymentMethod setDefaultPaymentMethod(Long id, String uname) {
        List<PaymentMethod> existing = repo.findByUnameOrderByIsDefaultDescCreatedAtDesc(uname);
        PaymentMethod target = null;
        for (PaymentMethod pm : existing) {
            if (pm.getId().equals(id)) {
                pm.setDefault(true);
                target = pm;
            } else if (pm.isDefault()) {
                pm.setDefault(false);
            }
            repo.save(pm);
        }
        return target;
    }

    public java.util.Optional<PaymentMethod> getById(Long id) {
        return repo.findById(id);
    }

    public boolean deletePaymentMethod(Long id) {
        if (repo.existsById(id)) {
            repo.deleteById(id);
            return true;
        }
        return false;
    }
}
