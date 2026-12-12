package com.aman.controller;

import com.aman.dto.VoiceOrderResponse;
import com.aman.service.VoiceOrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class VoiceOrderController {

    @Autowired
    private VoiceOrderService voiceOrderService;

    /**
     * SECURITY: the cart owner comes only from the verified JWT. A client-supplied "uname"
     * is ignored, otherwise anyone could add items to another user's cart. These endpoints
     * require login (SecurityConfig), so the caller is always known.
     */
    private String callerOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal())) {
            return auth.getName();
        }
        return null;
    }

    @PostMapping(value = "/voice-order", consumes = "multipart/form-data")
    public ResponseEntity<VoiceOrderResponse> handleVoiceOrder(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(voiceOrderService.processVoiceOrder(file, callerOrNull()));
    }

    @PostMapping(value = "/voice-order/text")
    public ResponseEntity<VoiceOrderResponse> handleVoiceOrderText(
            @RequestBody(required = false) java.util.Map<String, String> payload) {
        String transcript = payload == null ? null : payload.get("transcript");
        return ResponseEntity.ok(voiceOrderService.processTranscript(transcript, callerOrNull()));
    }
}
