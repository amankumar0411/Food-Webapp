package com.aman.service;

import com.aman.model.OrderDtls;
import com.aman.repository.OrderDtlsRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Map;

@Service
public class OrderDtlsService {

    @Autowired
    private OrderDtlsRepository repo;

    public OrderDtls getById(Integer id) {
        return repo.findById(id).orElse(null);
    }

    public void saveAll(List<OrderDtls> items) {
        repo.saveAll(items);
    }

    public List<OrderDtls> getByUser(String uname) {
        return repo.findByUnameOrderByPaymentDateDesc(uname);
    }

    public List<OrderDtls> getAll() {
        return repo.findAllByOrderByPaymentDateDesc();
    }

    public OrderDtls updateOrderStatus(Integer id, String status) {
        OrderDtls item = repo.findById(id).orElse(null);
        if (item != null) {
            item.setOrderStatus(status);
            return repo.save(item);
        }
        return null;
    }

    public List<OrderDtls> getAvailableDriverOrders() {
        return repo.findByOrderStatusInOrderByPaymentDateDesc(List.of("PAID", "PREPARING", "OUT_FOR_DELIVERY"));
    }

    public OrderDtls acceptOrderForDelivery(Integer id, String driverUname) {
        OrderDtls item = repo.findById(id).orElse(null);
        if (item != null) {
            item.setDriverUname(driverUname);
            item.setOrderStatus("OUT_FOR_DELIVERY");
            item.setDriverEarning(45.0); // Fixed base payout per delivery
            return repo.save(item);
        }
        return null;
    }

    public OrderDtls deliverOrder(Integer id) {
        OrderDtls item = repo.findById(id).orElse(null);
        if (item != null) {
            item.setOrderStatus("DELIVERED");
            return repo.save(item);
        }
        return null;
    }

    public Map<String, Object> getDriverEarnings(String driverUname) {
        List<OrderDtls> orders = repo.findByDriverUnameOrderByPaymentDateDesc(driverUname);
        long completedCount = orders.stream()
                .filter(o -> "DELIVERED".equalsIgnoreCase(o.getOrderStatus()))
                .count();
        double totalEarnings = orders.stream()
                .filter(o -> "DELIVERED".equalsIgnoreCase(o.getOrderStatus()))
                .mapToDouble(o -> o.getDriverEarning() != null ? o.getDriverEarning() : 45.0)
                .sum();

        return Map.of(
            "driverUname", driverUname,
            "completedTrips", completedCount,
            "totalEarnings", totalEarnings,
            "trips", orders
        );
    }

    public Map<String, Object> getUserStats(String uname) {
        List<OrderDtls> orders = repo.findByUnameOrderByPaymentDateDesc(uname);
        int totalOrders = orders.size();
        double totalSpent = 0.0;
        java.util.Set<String> countedSessions = new java.util.HashSet<>();
        java.util.Map<String, Integer> itemFrequency = new java.util.HashMap<>();

        for (OrderDtls o : orders) {
            String sessionKey = o.getPaymentDate();
            if (o.getGrandTotal() != null && sessionKey != null) {
                if (countedSessions.add(sessionKey)) {
                    totalSpent += o.getGrandTotal();
                }
            } else if (o.getTotalPrice() != null) {
                totalSpent += o.getTotalPrice();
            }

            if (o.getFname() != null) {
                itemFrequency.put(o.getFname(), itemFrequency.getOrDefault(o.getFname(), 0) + 1);
            }
        }

        String favoriteItem = "Woodfired Margherita Sourdough";
        int maxFreq = 0;
        for (java.util.Map.Entry<String, Integer> entry : itemFrequency.entrySet()) {
            if (entry.getValue() > maxFreq) {
                maxFreq = entry.getValue();
                favoriteItem = entry.getKey();
            }
        }

        int rewardPoints = (int) (totalSpent * 0.1);
        if (totalOrders == 0) {
            rewardPoints = 250; // Welcome reward points
        }

        return Map.of(
            "uname", uname,
            "totalOrders", totalOrders,
            "totalSpent", Math.round(totalSpent * 100.0) / 100.0,
            "rewardsPoints", rewardPoints,
            "favoriteCuisine", favoriteItem,
            "tier", totalOrders >= 10 ? "Zayka Elite Gold" : "Zayka Connoisseur"
        );
    }
}
