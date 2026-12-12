package com.aman.config;

import com.aman.controller.PaymentController;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class TokenBlacklistAndPaymentTest {

    @Test
    void tokenBlacklistRevokesActiveTokensAndIgnoresExpired() {
        TokenBlacklistService service = new TokenBlacklistService();
        try {
            service.revoke("jwt.token.abc", Instant.now().plusSeconds(300));
            assertTrue(service.isRevoked("jwt.token.abc"));
            assertFalse(service.isRevoked("jwt.token.other"));

            service.revoke("jwt.token.expired", Instant.now().minusSeconds(10));
            assertFalse(service.isRevoked("jwt.token.expired"));
        } finally {
            service.shutdown();
        }
    }

    @Test
    void paymentControllerConfigAndSignatureVerification() throws Exception {
        PaymentController controller = new PaymentController();
        ReflectionTestUtils.setField(controller, "razorpayKeyId", "");
        ReflectionTestUtils.setField(controller, "razorpayKeySecret", "");

        ResponseEntity<Map<String, Object>> unconfigured = controller.getPaymentConfig();
        assertEquals(Boolean.FALSE, unconfigured.getBody().get("gatewayConfigured"));

        String secret = "rzp_test_secret_123";
        ReflectionTestUtils.setField(controller, "razorpayKeyId", "rzp_test_key_123");
        ReflectionTestUtils.setField(controller, "razorpayKeySecret", secret);

        assertEquals(Boolean.TRUE, controller.getPaymentConfig().getBody().get("gatewayConfigured"));

        String orderId = "order_XYZ";
        String paymentId = "pay_123";
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String expectedSig = HexFormat.of().formatHex(
                mac.doFinal((orderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8)));

        ResponseEntity<Map<String, Object>> ok = controller.verifySignature(Map.of(
                "razorpay_order_id", orderId,
                "razorpay_payment_id", paymentId,
                "razorpay_signature", expectedSig
        ));
        assertEquals(200, ok.getStatusCode().value());
        assertEquals(Boolean.TRUE, ok.getBody().get("verified"));

        ResponseEntity<Map<String, Object>> bad = controller.verifySignature(Map.of(
                "razorpay_order_id", orderId,
                "razorpay_payment_id", paymentId,
                "razorpay_signature", "000000"
        ));
        assertEquals(400, bad.getStatusCode().value());
        assertEquals(Boolean.FALSE, bad.getBody().get("verified"));
    }
}
