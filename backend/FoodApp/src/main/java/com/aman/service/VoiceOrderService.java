package com.aman.service;

import com.aman.dto.MatchedItemDTO;
import com.aman.dto.UnmatchedItemDTO;
import com.aman.dto.VoiceOrderResponse;
import com.aman.model.Food;
import com.aman.model.Order;
import com.aman.util.FuzzyMatcher;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class VoiceOrderService {

    @Autowired
    private FoodService foodService;

    @Autowired
    private OrderService orderService;

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    @Value("${openai.api.key:}")
    private String openAiApiKey;

    /**
     * Main entry point to process an uploaded audio order file.
     */
    public VoiceOrderResponse processVoiceOrder(MultipartFile audioFile, String uname) {
        String transcript = transcribeAudio(audioFile);
        return processTranscript(transcript, uname);
    }

    /**
     * Core processing engine for voice/text order transcript.
     * Matches against database food catalog, updates order_table (cart), and computes totals.
     */
    public VoiceOrderResponse processTranscript(String transcript, String uname) {
        String username = (uname != null && !uname.isBlank()) ? uname : "guest";

        if (transcript == null || transcript.isBlank()) {
            return new VoiceOrderResponse("", Collections.emptyList(), Collections.emptyList(), null);
        }

        // Fetch current active (in-stock) menu from database
        List<Food> menuList = foodService.getData().stream()
                .filter(f -> f.getInStock() == null || f.getInStock())
                .toList();

        // 2. Order Extraction (NLU): Extract items and quantities
        List<ExtractedItem> extractedItems = extractItemsFromTranscript(transcript, menuList);

        List<MatchedItemDTO> matchedList = new ArrayList<>();
        List<UnmatchedItemDTO> unmatchedList = new ArrayList<>();

        // 3. Menu Matching & Cart Integration
        for (ExtractedItem ext : extractedItems) {
            Food matchedFood = FuzzyMatcher.findBestMatch(ext.getItemName(), menuList);

            if (matchedFood != null) {
                // Same 1..50 bound the cart endpoints enforce, so a misheard "1000 pizzas" can't slip through
                double qty = (double) Math.max(1, Math.min(50, ext.getQuantity()));
                double unitPrice = matchedFood.getPrice() != null ? matchedFood.getPrice() : 0.0;
                double totalPrice = unitPrice * qty;

                // Create Order object for cart table
                Order order = new Order();
                order.setFid(matchedFood.getFid());
                order.setFname(matchedFood.getFname());
                order.setUname(username);
                order.setQty(qty);
                order.setTotalPrice(totalPrice);
                order.setOdt(LocalDateTime.now());

                // Save directly to user cart via existing OrderService method
                orderService.addData(order);

                MatchedItemDTO matched = new MatchedItemDTO(
                        matchedFood.getFid(),
                        matchedFood.getFname(),
                        qty,
                        unitPrice,
                        totalPrice
                );
                matched.setImageUrl(matchedFood.getImageUrl());
                matched.setIsVeg(matchedFood.getIsVeg());
                matchedList.add(matched);
            } else {
                unmatchedList.add(new UnmatchedItemDTO(ext.getItemName(), ext.getQuantity()));
            }
        }

        // Set redirect page to "/billing" if all items matched successfully
        String redirectTo = (unmatchedList.isEmpty() && !matchedList.isEmpty()) ? "/billing" : null;

        return new VoiceOrderResponse(transcript, matchedList, unmatchedList, redirectTo);
    }

    /**
     * Speech-to-Text transcription engine.
     * Uses OpenAI Whisper API / Gemini API if key configured, or parses text/audio data.
     */
    public String transcribeAudio(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return "";
        }

        String resolvedOpenAi = (openAiApiKey != null && !openAiApiKey.isBlank()) ? openAiApiKey : System.getenv("OPENAI_API_KEY");
        String resolvedGemini = (geminiApiKey != null && !geminiApiKey.isBlank()) ? geminiApiKey : System.getenv("GEMINI_API_KEY");

        if (resolvedOpenAi != null && !resolvedOpenAi.isBlank()) {
            String whisperResult = callWhisperApi(file, resolvedOpenAi);
            if (whisperResult != null && !whisperResult.isBlank()) return whisperResult;
        }

        if (resolvedGemini != null && !resolvedGemini.isBlank()) {
            String geminiResult = callGeminiSttApi(file, resolvedGemini);
            if (geminiResult != null && !geminiResult.isBlank()) return geminiResult;
        }

        // Fallback / Offline / Test Audio Reader: Extract textual content or audio metadata
        try {
            byte[] bytes = file.getBytes();
            if (bytes != null && bytes.length > 0) {
                String content = new String(bytes, StandardCharsets.UTF_8).trim();
                // If text/plain content or test transcript
                if (content.length() < 2000 && content.matches(".*[a-zA-Z0-9].*")) {
                    return content;
                }
            }

            // Extract transcript embedded in filename if applicable
            String filename = file.getOriginalFilename();
            if (filename != null && !filename.isBlank()) {
                String cleanName = filename.substring(0, filename.lastIndexOf('.') > 0 ? filename.lastIndexOf('.') : filename.length());
                cleanName = cleanName.replace('_', ' ').replace('-', ' ').trim();
                if (!cleanName.equalsIgnoreCase("file") && !cleanName.equalsIgnoreCase("blob")) {
                    return cleanName;
                }
            }
        } catch (Exception ignored) {}

        return "";
    }

    /**
     * Extracts items and quantities from text transcript using NLU pattern parsing.
     */
    public List<ExtractedItem> extractItemsFromTranscript(String transcript, List<Food> menuList) {
        List<ExtractedItem> result = new ArrayList<>();
        if (transcript == null || transcript.isBlank()) return result;

        String clean = transcript.toLowerCase(Locale.ROOT).trim();

        // Convert word numbers to digits
        clean = clean.replaceAll("\\bone\\b", "1")
                .replaceAll("\\btwo\\b", "2")
                .replaceAll("\\bthree\\b", "3")
                .replaceAll("\\bfour\\b", "4")
                .replaceAll("\\bfive\\b", "5")
                .replaceAll("\\bsix\\b", "6")
                .replaceAll("\\bseven\\b", "7")
                .replaceAll("\\beight\\b", "8")
                .replaceAll("\\bnine\\b", "9")
                .replaceAll("\\bten\\b", "10");

        // Split multiple items connected by "and", "with", ",", "plus"
        String[] clauses = clean.split("\\b(and|with|plus)\\b|,");

        Pattern leadingActionPattern = Pattern.compile(
                "^(please|can you|could you|can i get|could i have|i would like to|i would like|i'd like to|i'd like|i want to|i want|give me|get me|bring me|order|get|bring|add)\\s+"
        );
        Pattern leadingQtyPattern = Pattern.compile("^(\\d+)\\s*x?\\s+(.+)$");
        Pattern anyQtyPattern = Pattern.compile("(\\d+)\\s*(.+)");

        for (String clause : clauses) {
            String trimmed = clause.trim();
            if (trimmed.isBlank()) continue;

            // Strip conversational prefixes before extracting quantity
            String prev;
            do {
                prev = trimmed;
                trimmed = leadingActionPattern.matcher(trimmed).replaceFirst("").trim();
            } while (!trimmed.equals(prev) && !trimmed.isBlank());

            if (trimmed.isBlank()) continue;

            int qty = 1; // Default quantity
            String itemName = trimmed;

            Matcher m = leadingQtyPattern.matcher(trimmed);
            boolean foundQty = m.matches();
            if (!foundQty) {
                m = anyQtyPattern.matcher(trimmed);
                foundQty = m.find();
            }
            if (foundQty) {
                try {
                    qty = Integer.parseInt(m.group(1));
                    itemName = m.group(2).trim();
                } catch (NumberFormatException ignored) {}
            } else if (trimmed.startsWith("a ") || trimmed.startsWith("an ")) {
                itemName = trimmed.replaceFirst("^(a|an)\\s+", "").trim();
            }

            // Strip any remaining leading action verbs
            do {
                prev = itemName;
                itemName = leadingActionPattern.matcher(itemName).replaceFirst("").trim();
            } while (!itemName.equals(prev) && !itemName.isBlank());

            if (!itemName.isBlank()) {
                result.add(new ExtractedItem(itemName, qty));
            }
        }

        return result;
    }

    private static final HttpClient STT_HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    private static final ObjectMapper STT_MAPPER = new ObjectMapper();

    // OpenAI Whisper REST Speech-to-Text
    private String callWhisperApi(MultipartFile file, String apiKey) {
        try {
            String boundary = "----ZaykaSttBoundary" + UUID.randomUUID().toString().replace("-", "");
            String filename = (file.getOriginalFilename() != null && !file.getOriginalFilename().isBlank())
                    ? file.getOriginalFilename() : "audio.webm";
            String contentType = (file.getContentType() != null && !file.getContentType().isBlank())
                    ? file.getContentType() : "audio/webm";

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            baos.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"model\"\r\n\r\nwhisper-1\r\n")
                    .getBytes(StandardCharsets.UTF_8));
            baos.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"" + filename
                    + "\"\r\nContent-Type: " + contentType + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            baos.write(file.getBytes());
            baos.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.openai.com/v1/audio/transcriptions"))
                    .timeout(Duration.ofSeconds(25))
                    .header("Authorization", "Bearer " + apiKey.trim())
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(baos.toByteArray()))
                    .build();

            HttpResponse<String> response = STT_HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode root = STT_MAPPER.readTree(response.body());
                return root.path("text").asText("").trim();
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }

    // Google Gemini multimodal audio transcription
    private String callGeminiSttApi(MultipartFile file, String apiKey) {
        try {
            String mimeType = (file.getContentType() != null && !file.getContentType().isBlank())
                    ? file.getContentType() : "audio/webm";
            String b64 = Base64.getEncoder().encodeToString(file.getBytes());

            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of(
                            "parts", List.of(
                                    Map.of("text", "Transcribe this food order audio into plain English text only. Output only the spoken words."),
                                    Map.of("inline_data", Map.of("mime_type", mimeType, "data", b64))
                            )
                    ))
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + apiKey.trim()))
                    .timeout(Duration.ofSeconds(25))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(STT_MAPPER.writeValueAsString(body)))
                    .build();

            HttpResponse<String> response = STT_HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode root = STT_MAPPER.readTree(response.body());
                return root.path("candidates").path(0).path("content").path("parts").path(0).path("text")
                        .asText("").trim();
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }

    public static class ExtractedItem {
        private final String itemName;
        private final int quantity;

        public ExtractedItem(String itemName, int quantity) {
            this.itemName = itemName;
            this.quantity = quantity;
        }

        public String getItemName() { return itemName; }
        public int getQuantity() { return quantity; }
    }
}
