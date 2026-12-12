package com.aman.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;

/**
 * Optional Razorpay checkout integration.
 * When RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are unset, reports gatewayConfigured=false
 * so the client falls back cleanly without faking third-party authorization.
 */
@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${app.payment.razorpay.key-id:}")
    private String razorpayKeyId;

    @Value("${app.payment.razorpay.key-secret:}")
    private String razorpayKeySecret;

    public boolean isGatewayConfigured() {
        return razorpayKeyId != null && !razorpayKeyId.isBlank()
                && razorpayKeySecret != null && !razorpayKeySecret.isBlank();
    }

    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> getPaymentConfig() {
        boolean configured = isGatewayConfigured();
        return ResponseEntity.ok(Map.of(
                "gatewayConfigured", configured,
                "provider", configured ? "RAZORPAY" : "DIRECT",
                "keyId", configured ? razorpayKeyId : ""
        ));
    }

    @PostMapping("/create-order")
    public ResponseEntity<?> createOrder(@RequestBody Map<String, Object> payload) {
        if (!isGatewayConfigured()) {
            return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED)
                    .body(Map.of("gatewayConfigured", false, "error", "Razorpay credentials are not configured"));
        }
        Number amountNum = payload != null && payload.get("amount") instanceof Number n ? n : null;
        if (amountNum == null || amountNum.doubleValue() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "Valid positive amount is required"));
        }

        long amountPaise = Math.round(amountNum.doubleValue() * 100.0);
        try {
            String requestJson = MAPPER.writeValueAsString(Map.of(
                    "amount", amountPaise,
                    "currency", "INR",
                    "receipt", "zyk_" + System.currentTimeMillis()
            ));
            String basicAuth = Base64.getEncoder().encodeToString(
                    (razorpayKeyId + ":" + razorpayKeySecret).getBytes(StandardCharsets.UTF_8));

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.razorpay.com/v1/orders"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                    .build();

            HttpResponse<String> res = HTTP_CLIENT.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                JsonNode node = MAPPER.readTree(res.body());
                return ResponseEntity.ok(Map.of(
                        "orderId", node.path("id").asText(""),
                        "amount", node.path("amount").asLong(amountPaise),
                        "currency", node.path("currency").asText("INR"),
                        "keyId", razorpayKeyId
                ));
            }
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Payment gateway rejected order creation"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Unable to reach payment gateway"));
        }
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verifySignature(@RequestBody Map<String, String> payload) {
        if (!isGatewayConfigured()) {
            return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED)
                    .body(Map.of("verified", false, "error", "Razorpay credentials are not configured"));
        }
        String orderId = payload == null ? null : payload.get("razorpay_order_id");
        String paymentId = payload == null ? null : payload.get("razorpay_payment_id");
        String signature = payload == null ? null : payload.get("razorpay_signature");

        if (orderId == null || orderId.isBlank()
                || paymentId == null || paymentId.isBlank()
                || signature == null || signature.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("verified", false, "error", "Missing payment verification fields"));
        }

        boolean valid = verifyRazorpayHmac(orderId + "|" + paymentId, signature, razorpayKeySecret);
        if (valid) {
            return ResponseEntity.ok(Map.of("verified", true, "paymentId", paymentId));
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("verified", false, "error", "Invalid payment signature"));
    }

    static boolean verifyRazorpayHmac(String data, String expectedHexSignature, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] computed = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            String expectedLower = expectedHexSignature.trim().toLowerCase();
            String computedHex = HexFormat.of().formatHex(computed);
            return MessageDigest.isEqual(
                    computedHex.getBytes(StandardCharsets.UTF_8),
                    expectedLower.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }
}
