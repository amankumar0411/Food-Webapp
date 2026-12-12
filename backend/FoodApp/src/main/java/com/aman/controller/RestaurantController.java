package com.aman.controller;

import com.aman.config.AccessControl;
import com.aman.model.Food;
import com.aman.model.Restaurant;
import com.aman.repository.FoodRepository;
import com.aman.repository.RestaurantRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/restaurants")
public class RestaurantController {

    @Autowired
    private RestaurantRepository restaurantRepository;

    @Autowired
    private FoodRepository foodRepository;

    @Autowired
    private AccessControl access;

    @GetMapping
    public ResponseEntity<List<Restaurant>> getAllRestaurants() {
        return ResponseEntity.ok(restaurantRepository.findAll());
    }

    /** Returns the caller's own restaurant record (creating a default stub for registered merchants if missing). */
    @GetMapping("/mine")
    public ResponseEntity<?> getMyRestaurant() {
        if (access.isAdmin()) {
            List<Restaurant> all = restaurantRepository.findAll();
            return all.isEmpty()
                    ? ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No restaurants found"))
                    : ResponseEntity.ok(all.get(0));
        }
        String rid = access.merchantRestaurantId();
        if (rid == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No restaurant linked to your account"));
        }
        Optional<Restaurant> existing = restaurantRepository.findById(rid);
        if (existing.isPresent()) {
            return ResponseEntity.ok(existing.get());
        }
        String name = access.merchantRestaurantName();
        Restaurant created = new Restaurant(
                rid,
                name != null && !name.isBlank() ? name : access.currentUser(),
                4.8,
                "25-30 mins",
                "Artisanal Cuisine",
                "GUILD PARTNER",
                "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80",
                "Bengaluru"
        );
        return ResponseEntity.ok(restaurantRepository.save(created));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getRestaurantById(@PathVariable String id) {
        Optional<Restaurant> r = restaurantRepository.findById(id.toLowerCase());
        if (r.isPresent()) {
            return ResponseEntity.ok(r.get());
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Restaurant not found with id: " + id));
    }

    @GetMapping("/{id}/menu")
    public ResponseEntity<List<Food>> getRestaurantMenu(@PathVariable String id) {
        List<Food> menu = foodRepository.findByRestaurantId(id.toLowerCase());
        return ResponseEntity.ok(menu);
    }

    /** Admin-only: create a new restaurant partner card/entry. */
    @PostMapping
    public ResponseEntity<?> createRestaurant(@RequestBody Restaurant req) {
        if (!access.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only administrators can create restaurants");
        }
        if (req == null || req.getName() == null || req.getName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Restaurant name is required"));
        }
        String id = (req.getId() != null && !req.getId().isBlank())
                ? req.getId().trim().toLowerCase().replaceAll("[^a-z0-9]", "")
                : AccessControl.restaurantSlug(req.getName());
        if (id.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Valid restaurant id or name required"));
        }
        req.setId(id);
        req.setName(req.getName().trim());
        if (req.getRating() == null) req.setRating(4.6);
        if (req.getDeliveryTime() == null || req.getDeliveryTime().isBlank()) req.setDeliveryTime("25-30 mins");
        if (req.getLocation() == null || req.getLocation().isBlank()) req.setLocation("Bengaluru");
        return new ResponseEntity<>(restaurantRepository.save(req), HttpStatus.CREATED);
    }

    /** Admin can update any restaurant; Merchant can update only their own restaurant's image/profile details. */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateRestaurant(@PathVariable String id, @RequestBody Restaurant updated) {
        String cleanId = id.toLowerCase();
        access.requireRestaurantAccess(cleanId);

        Restaurant existing = restaurantRepository.findById(cleanId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Restaurant not found"));

        if (updated.getName() != null && !updated.getName().isBlank()) {
            String trimmedName = updated.getName().trim();
            existing.setName(trimmedName);
            List<Food> foods = foodRepository.findByRestaurantId(cleanId);
            for (Food f : foods) {
                f.setRestaurantName(trimmedName);
            }
            if (!foods.isEmpty()) foodRepository.saveAll(foods);
        }
        if (updated.getImageUrl() != null) existing.setImageUrl(updated.getImageUrl().trim());
        if (updated.getCuisines() != null) existing.setCuisines(updated.getCuisines().trim());
        if (updated.getDeliveryTime() != null) existing.setDeliveryTime(updated.getDeliveryTime().trim());
        if (updated.getDiscountBadge() != null) existing.setDiscountBadge(updated.getDiscountBadge().trim());
        if (updated.getLocation() != null) existing.setLocation(updated.getLocation().trim());
        if (access.isAdmin() && updated.getRating() != null) {
            existing.setRating(updated.getRating());
        }

        return ResponseEntity.ok(restaurantRepository.save(existing));
    }

    /** Admin-only: remove a restaurant entry. */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteRestaurant(@PathVariable String id) {
        if (!access.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only administrators can delete restaurants");
        }
        String cleanId = id.toLowerCase();
        if (!restaurantRepository.existsById(cleanId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Restaurant not found"));
        }
        restaurantRepository.deleteById(cleanId);
        return ResponseEntity.ok(Map.of("message", "Restaurant deleted"));
    }
}
