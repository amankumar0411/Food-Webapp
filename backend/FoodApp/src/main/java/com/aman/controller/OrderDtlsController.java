package com.aman.controller;

import com.aman.config.AccessControl;
import com.aman.model.Food;
import com.aman.model.OrderDtls;
import com.aman.repository.FoodRepository;
import com.aman.service.OrderDtlsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/order-dtls")
public class OrderDtlsController {

    private static final double MAX_QTY = 50;
    private static final Set<String> VALID_STATUSES =
            Set.of("PAID", "PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED");

    @Autowired
    private OrderDtlsService service;

    @Autowired
    private com.aman.service.DiscountCouponService couponService;

    @Autowired
    private FoodRepository foodRepository;

    @Autowired
    private AccessControl access;

    @Value("${app.order.delivery-fee:58.0}")
    private double deliveryFee = 58.0;

    /** fids of dishes the current merchant owns (empty if they have no restaurant). */
    private Set<String> merchantFids() {
        String rid = access.merchantRestaurantId();
        if (rid == null) return Set.of();
        return foodRepository.findByRestaurantId(rid).stream().map(Food::getFid).collect(Collectors.toSet());
    }

    /**
     * Called from Billing.js after payment confirmation.
     * SECURITY: the client only chooses WHAT is ordered (fid + qty) and delivery details.
     * The customer, item names, prices, totals, discount and status are all decided here.
     */
    @PostMapping("/save")
    public List<OrderDtls> saveOrderDetails(@RequestBody List<OrderDtls> items) {
        if (items == null || items.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order has no items");
        }

        LocalDateTime now = LocalDateTime.now();
        String customerUname = access.currentUser();

        // 1. Price every line from the menu, never from the client
        double subtotal = 0.0;
        for (OrderDtls item : items) {
            double qty = item.getQty() != null ? item.getQty() : 1.0;
            if (Double.isNaN(qty) || qty <= 0 || qty > MAX_QTY) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be between 1 and " + (int) MAX_QTY);
            }
            Food food = foodRepository.findById(String.valueOf(item.getFid()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown food item"));
            if (Boolean.FALSE.equals(food.getInStock())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, food.getFname() + " is out of stock");
            }
            item.setId(null);
            item.setUname(customerUname);
            item.setFname(food.getFname());
            item.setQty(qty);
            item.setUnitPrice(food.getPrice());
            item.setTotalPrice(food.getPrice() * qty);
            subtotal += food.getPrice() * qty;
        }

        // 2. Validate coupon on backend if provided
        String rawCoupon = items.get(0).getCouponCode();
        double serverDiscount = 0.0;
        String validatedCode = null;

        if (rawCoupon != null && !rawCoupon.trim().isEmpty()) {
            Map<String, Object> validation = couponService.validateCoupon(rawCoupon, subtotal, customerUname);
            if (Boolean.TRUE.equals(validation.get("valid"))) {
                serverDiscount = ((Number) validation.get("discountAmount")).doubleValue();
                validatedCode = (String) validation.get("code");
                couponService.recordCouponUsage(validatedCode);
            }
        }

        double secureGrandTotal = Math.max(0.0, Math.round((subtotal + deliveryFee - serverDiscount) * 100.0) / 100.0);

        final double finalDiscount = serverDiscount;
        final String finalCode = validatedCode;

        items.forEach(item -> {
            item.setPaymentDate(now);
            item.setDeliveryFee(deliveryFee);
            item.setDiscountAmount(finalDiscount);
            item.setCouponCode(finalCode);
            item.setGrandTotal(secureGrandTotal);
            // Verified payment or fallback checkout starts as PAID until fulfillment updates it.
            // Client-supplied statuses and driver assignment are ignored.
            item.setPaymentStatus("PAID");
            item.setOrderStatus("PAID");
            item.setDriverUname(null);
            item.setDriverEarning(0.0);
        });
        service.saveAll(items);
        return items;
    }

    @GetMapping("/pricing")
    public Map<String, Object> getPricing() {
        return Map.of("deliveryFee", deliveryFee);
    }

    /** Customer: view their own paid order history */
    @GetMapping("/user/{uname}")
    public List<OrderDtls> getByUser(@PathVariable String uname) {
        access.requireSelfOrAdmin(uname);
        return service.getByUser(uname);
    }

    /** Customer: get aggregated lifetime order stats, points, and favorite cuisine */
    @GetMapping("/stats/{uname}")
    public Map<String, Object> getUserStats(@PathVariable String uname) {
        access.requireSelfOrAdmin(uname);
        return service.getUserStats(uname);
    }

    /** Admin: all paid orders. Merchant: only orders containing their own restaurant's dishes. */
    @GetMapping("/all")
    public List<OrderDtls> getAll() {
        List<OrderDtls> all = service.getAll();
        if (access.isAdmin()) return all;
        Set<String> mine = merchantFids();
        return all.stream()
                .filter(o -> o.getFid() != null && mine.contains(o.getFid()))
                .toList();
    }

    /** Admin / Merchant: update order lifecycle status (merchants: own restaurant's orders only) */
    @PutMapping("/status/{id}")
    public OrderDtls updateStatus(@PathVariable Integer id, @RequestBody Map<String, String> payload) {
        String status = payload.get("orderStatus");
        if (status == null || !VALID_STATUSES.contains(status.trim().toUpperCase())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid order status");
        }
        OrderDtls existing = service.getById(id);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found");
        }
        if (!access.isAdmin() && (existing.getFid() == null || !merchantFids().contains(existing.getFid()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update orders for your own restaurant");
        }
        return service.updateOrderStatus(id, status.trim().toUpperCase());
    }

    // ── DELIVERY PARTNER (DRIVER) ENDPOINTS ───────────────────────────────────
    @GetMapping("/driver/available")
    public List<OrderDtls> getAvailableDriverOrders() {
        return service.getAvailableDriverOrders();
    }

    @PutMapping("/driver/accept/{id}")
    public OrderDtls acceptOrderForDelivery(@PathVariable Integer id) {
        // SECURITY: the driver is the caller (from the JWT), not a name in the request body
        OrderDtls existing = service.getById(id);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found");
        }
        if (existing.getDriverUname() != null && !existing.getDriverUname().isBlank()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order already taken by another driver");
        }
        if ("DELIVERED".equalsIgnoreCase(existing.getOrderStatus()) || "CANCELLED".equalsIgnoreCase(existing.getOrderStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is no longer available");
        }
        return service.acceptOrderForDelivery(id, access.currentUser());
    }

    @PutMapping("/driver/deliver/{id}")
    public OrderDtls deliverOrder(@PathVariable Integer id) {
        OrderDtls existing = service.getById(id);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found");
        }
        if (!access.isAdmin() && !access.currentUser().equals(existing.getDriverUname())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This order is not assigned to you");
        }
        if ("CANCELLED".equalsIgnoreCase(existing.getOrderStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cancelled order cannot be marked delivered");
        }
        return service.deliverOrder(id);
    }

    @GetMapping("/driver/earnings/{driverUname}")
    public Map<String, Object> getDriverEarnings(@PathVariable String driverUname) {
        access.requireSelfOrAdmin(driverUname);
        return service.getDriverEarnings(driverUname);
    }
}
