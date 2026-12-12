package com.aman.service;

import com.aman.model.DiscountCoupon;
import com.aman.model.OrderDtls;
import com.aman.repository.DiscountCouponRepository;
import com.aman.repository.OrderDtlsRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class OrderAndCouponServiceTest {

    @Test
    void userStatsComputesTotalSpentAcrossSessionsWithoutDoubleCounting() {
        OrderDtlsRepository repo = Mockito.mock(OrderDtlsRepository.class);
        OrderDtlsService service = new OrderDtlsService();
        ReflectionTestUtils.setField(service, "repo", repo);

        OrderDtls line1 = new OrderDtls();
        line1.setFname("Margherita");
        line1.setTotalPrice(420.0);
        line1.setGrandTotal(778.0);
        line1.setPaymentDateRaw("2026-12-12T10:00:00Z");

        OrderDtls line2 = new OrderDtls();
        line2.setFname("Garlic Bread");
        line2.setTotalPrice(300.0);
        line2.setGrandTotal(778.0);
        line2.setPaymentDateRaw("2026-12-12T10:00:00Z");

        OrderDtls line3 = new OrderDtls();
        line3.setFname("Margherita");
        line3.setTotalPrice(420.0);
        line3.setGrandTotal(478.0);
        line3.setPaymentDateRaw("2026-12-11T09:00:00Z");

        Mockito.when(repo.findByUnameOrderByPaymentDateDesc("alice"))
                .thenReturn(List.of(line1, line2, line3));

        Map<String, Object> stats = service.getUserStats("alice");
        assertEquals(3, stats.get("totalOrders"));
        assertEquals(1256.0, (Double) stats.get("totalSpent"), 0.01);
        assertEquals("Margherita", stats.get("favoriteCuisine"));
        assertEquals(125, stats.get("rewardsPoints"));
    }

    @Test
    void createCouponAppliesSafeDefaultsAndValidatesPercentage() {
        DiscountCouponRepository couponRepo = Mockito.mock(DiscountCouponRepository.class);
        OrderDtlsRepository orderRepo = Mockito.mock(OrderDtlsRepository.class);
        DiscountCouponService service = new DiscountCouponService();
        ReflectionTestUtils.setField(service, "couponRepository", couponRepo);
        ReflectionTestUtils.setField(service, "orderDtlsRepository", orderRepo);

        Mockito.when(couponRepo.existsByCodeIgnoreCase("SAVE20")).thenReturn(false);
        Mockito.when(couponRepo.save(Mockito.any(DiscountCoupon.class))).thenAnswer(inv -> inv.getArgument(0));

        DiscountCoupon input = new DiscountCoupon();
        input.setCode(" save20 ");
        input.setDiscountType("PERCENTAGE");
        input.setDiscountValue(20.0);
        input.setTimesUsed(null);
        input.setActive(null);

        DiscountCoupon saved = service.createCoupon(input);
        assertEquals("SAVE20", saved.getCode());
        assertEquals(0, saved.getTimesUsed());
        assertTrue(saved.getActive());

        DiscountCoupon tooHigh = new DiscountCoupon();
        tooHigh.setCode("OVER100");
        tooHigh.setDiscountType("PERCENTAGE");
        tooHigh.setDiscountValue(120.0);
        assertThrows(IllegalArgumentException.class, () -> service.createCoupon(tooHigh));

        Mockito.when(couponRepo.findByCodeIgnoreCase("SAVE20")).thenReturn(Optional.of(saved));
        Map<String, Object> validation = service.validateCoupon("save20", 500.0, "alice");
        assertEquals(Boolean.TRUE, validation.get("valid"));
        assertEquals("SAVE20", validation.get("code"));
        assertEquals(100.0, (Double) validation.get("discountAmount"), 0.01);
    }

    @Test
    void availableDriverOrdersIncludeAndPrioritizeReadyForPickupOrders() {
        OrderDtlsRepository repo = Mockito.mock(OrderDtlsRepository.class);
        OrderDtlsService service = new OrderDtlsService();
        ReflectionTestUtils.setField(service, "repo", repo);

        OrderDtls paidOrder = new OrderDtls();
        paidOrder.setId(1);
        paidOrder.setOrderStatus("PAID");

        OrderDtls preparingOrder = new OrderDtls();
        preparingOrder.setId(2);
        preparingOrder.setOrderStatus("PREPARING");

        OrderDtls readyOrder = new OrderDtls();
        readyOrder.setId(3);
        readyOrder.setOrderStatus("READY_FOR_PICKUP");

        OrderDtls legacyReadyOrder = new OrderDtls();
        legacyReadyOrder.setId(4);
        legacyReadyOrder.setOrderStatus("OUT_FOR_DELIVERY");
        legacyReadyOrder.setDriverUname(null);

        Mockito.when(repo.findByOrderStatusInOrderByPaymentDateDesc(Mockito.anyList()))
                .thenReturn(List.of(paidOrder, preparingOrder, readyOrder, legacyReadyOrder));

        List<OrderDtls> result = service.getAvailableDriverOrders();
        assertEquals(4, result.size());
        assertEquals("READY_FOR_PICKUP", result.get(0).getOrderStatus());
        assertEquals("OUT_FOR_DELIVERY", result.get(1).getOrderStatus());
        assertEquals("PREPARING", result.get(2).getOrderStatus());
        assertEquals("PAID", result.get(3).getOrderStatus());
    }
}
