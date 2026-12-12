package com.aman.controller;

import com.aman.config.AccessControl;
import com.aman.model.Food;
import com.aman.model.Order;
import com.aman.repository.FoodRepository;
import com.aman.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/orders")
public class OrderController {

    private static final double MAX_QTY = 50;

    @Autowired
    private OrderService oservice;

    @Autowired
    private FoodRepository frepo;

    @Autowired
    private AccessControl access;

    private static double validQty(Double qty) {
        if (qty == null || qty.isNaN() || qty <= 0 || qty > MAX_QTY) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be between 1 and " + (int) MAX_QTY);
        }
        return qty;
    }

    /** Loads a cart line and 404s / 403s unless it belongs to the caller (or caller is admin). */
    private Order ownedOrder(Integer oid) {
        Order existing = oservice.getById(oid);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found");
        }
        access.requireSelfOrAdmin(existing.getUname());
        return existing;
    }

    @PostMapping("/add")
    public Order addOrder(@RequestBody Order order) {
        if (order == null || order.getFid() == null || order.getFid().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Food item ID is required");
        }
        double qty = validQty(order.getQty() != null ? order.getQty() : 1.0);
        Food food = frepo.findById(order.getFid())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown food item"));
        if (Boolean.FALSE.equals(food.getInStock())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, food.getFname() + " is currently out of stock");
        }
        // SECURITY: owner, name and price are all decided server-side
        order.setOid(null);
        order.setUname(access.currentUser());
        order.setQty(qty);
        order.setFname(food.getFname());
        order.setTotalPrice(food.getPrice() * qty);
        order.setOdt(LocalDateTime.now());
        oservice.addData(order);
        return order;
    }

    @GetMapping("/user/details/{uname}")
    public List<Map<String, Object>> getDetails(@PathVariable String uname) {
        access.requireSelfOrAdmin(uname);
        return oservice.getBill(uname);
    }

    // Admin / Merchant: cart lines. Merchants only see lines for their own restaurant's dishes.
    @GetMapping("/all")
    public List<Order> getAllOrders() {
        List<Order> all = oservice.getAllOrders();
        if (access.isAdmin()) return all;
        String rid = access.merchantRestaurantId();
        if (rid == null) return List.of();
        Set<String> mine = frepo.findByRestaurantId(rid).stream().map(Food::getFid).collect(Collectors.toSet());
        return all.stream().filter(o -> o.getFid() != null && mine.contains(o.getFid())).toList();
    }

    @PutMapping("/update/{oid}/{qty}")
    public Order updateOrderQty(@PathVariable Integer oid, @PathVariable Double qty) {
        ownedOrder(oid);
        return oservice.updateData(oid, validQty(qty));
    }

    @DeleteMapping("/delete/{oid}")
    public void deleteOrder(@PathVariable Integer oid) {
        ownedOrder(oid);
        oservice.deleteData(oid);
    }
}
