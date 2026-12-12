package com.aman.util;

import com.aman.model.Food;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class FuzzyMatcherTest {

    private static Food dish(String fid, String name, String category) {
        Food f = new Food("%s".formatted(fid), name, 300.0, "img.jpg");
        f.setCategory(category);
        return f;
    }

    private final List<Food> menu = List.of(
            dish("F1", "Woodfired Margherita Pizza", "Pizzas"),
            dish("F2", "Pepperoni Feast Pizza", "Pizzas"),
            dish("F3", "Slow Cooked Awadhi Biryani", "Biryani"),
            dish("F4", "Warm Belgian Chocolate Lava Cake", "Cakes")
    );

    @Test
    void specificDishNameMatches() {
        assertEquals("F1", FuzzyMatcher.findBestMatch("margherita pizza", menu).getFid());
        assertEquals("F4", FuzzyMatcher.findBestMatch("chocolate lava cake", menu).getFid());
        assertEquals("F3", FuzzyMatcher.findBestMatch("awadhi biryani", menu).getFid());
    }

    @Test
    void oneDistinctiveWordIsEnough() {
        assertEquals("F2", FuzzyMatcher.findBestMatch("pepperoni", menu).getFid());
    }

    @Test
    void bareCategoryWordIsAmbiguousAndDoesNotPickARandomDish() {
        // Two pizzas on the menu: guessing one would put an item in the cart the user never chose
        assertNull(FuzzyMatcher.findBestMatch("pizza", menu));
        assertNull(FuzzyMatcher.findBestMatch("pizzas", menu));
    }

    @Test
    void aSingleMatchingDishIsNotAmbiguous() {
        assertEquals("F3", FuzzyMatcher.findBestMatch("biryani", menu).getFid());
    }

    @Test
    void noiseAndShortFragmentsDoNotMatch() {
        assertNull(FuzzyMatcher.findBestMatch("sushi roll", menu));
        assertNull(FuzzyMatcher.findBestMatch("to", menu));
        assertNull(FuzzyMatcher.findBestMatch("hello there", menu));
    }

    @Test
    void categoryCorroborationAndCompoundWordsResolveRealMenuItems() {
        List<Food> realMenu = List.of(
                dish("F101", "Woodfired Margherita Sourdough", "Pizzas"),
                dish("F110", "Quattro Formaggi Rustic Pizza", "Pizzas"),
                dish("F114", "All-American Classic Cheeseburger", "Burgers"),
                dish("F116", "Peri Peri Crispy Chicken Burger", "Burgers"),
                dish("F117", "Warm Belgian Chocolate Lava Cake", "Cakes"),
                dish("F119", "Signature Thick Hot Chocolate", "Beverages")
        );

        assertEquals("F101", FuzzyMatcher.findBestMatch("margherita pizza", realMenu).getFid());
        assertEquals("F114", FuzzyMatcher.findBestMatch("cheese burger", realMenu).getFid());
        assertEquals("F117", FuzzyMatcher.findBestMatch("chocolate lava cake", realMenu).getFid());
        assertEquals("F119", FuzzyMatcher.findBestMatch("hot chocolate", realMenu).getFid());
    }
}
