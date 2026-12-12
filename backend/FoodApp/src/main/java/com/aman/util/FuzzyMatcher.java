package com.aman.util;

import com.aman.model.Food;
import org.apache.commons.text.similarity.LevenshteinDistance;

import java.util.List;
import java.util.Locale;

public class FuzzyMatcher {

    private static final LevenshteinDistance LEVENSHTEIN = new LevenshteinDistance();

    /**
     * Normalizes text by lowercasing, removing extra spaces, and stripping common ordering filler words.
     */
    public static String normalizeText(String input) {
        if (input == null) return "";
        String text = input.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();

        // Remove conversational filler words
        text = text.replaceAll("\\b(order|please|get|me|some|a|an|the|with|and|of|want|i|to|can|could|would|like|give|bring|need|have|for)\\b", " ")
                .replaceAll("\\s+", " ")
                .trim();

        return text;
    }

    /** Minimum score for a match to be accepted at all. */
    private static final double MIN_CONFIDENCE = 0.70;
    /** Two different dishes scoring within this of the best are "tied": the request is ambiguous. */
    private static final double AMBIGUITY_MARGIN = 0.02;

    /**
     * Finds the best matching Food item from menu based on Levenshtein distance & string similarity.
     * Returns null when nothing matches confidently, OR when several different dishes match equally well
     * (e.g. just "pizza" on a menu with many pizzas) — guessing would silently put a random dish in the cart.
     */
    public static Food findBestMatch(String rawExtractedName, List<Food> menuList) {
        if (rawExtractedName == null || rawExtractedName.isBlank() || menuList == null || menuList.isEmpty()) {
            return null;
        }

        String target = normalizeText(rawExtractedName);
        if (target.isBlank()) {
            target = rawExtractedName.toLowerCase(Locale.ROOT).trim();
        }

        Food best = null;
        double bestScore = 0.0;
        int tiedAtBest = 0;

        for (Food food : menuList) {
            if (food.getFname() == null) continue;
            double score = scoreFood(target, food);
            if (score > bestScore + 1e-9) {
                best = food;
                bestScore = score;
                tiedAtBest = 1;
            } else if (score >= bestScore - AMBIGUITY_MARGIN && best != null && !sameDish(best, food)) {
                tiedAtBest++;
            }
        }

        if (best == null || bestScore < MIN_CONFIDENCE) return null;
        if (bestScore >= 0.999) return best;          // exact name: never ambiguous
        return tiedAtBest > 1 ? null : best;
    }

    private static boolean sameDish(Food a, Food b) {
        return a.getFid() != null && a.getFid().equals(b.getFid());
    }

    /** Similarity (0..1) of the spoken text to one dish: the strongest of several strategies. */
    private static double scoreFood(String target, Food food) {
        String candidateRaw = food.getFname();
        String candidate = normalizeText(candidateRaw);
        if (candidate.isBlank()) {
            candidate = candidateRaw.toLowerCase(Locale.ROOT).trim();
        }

        // 1. Exact
        if (candidate.equals(target)) return 1.0;

        double score = 0.0;

        // 2. Substring (very short fragments like "a", "to" are inside almost every name — ignore them)
        if (target.length() >= 3 && (target.contains(candidate) || candidate.contains(target))) {
            double ratio = (double) Math.min(target.length(), candidate.length()) / Math.max(target.length(), candidate.length());
            score = Math.max(score, Math.max(ratio, 0.85));
        }

        // 3. Token overlap (e.g. "margherita" in "woodfired margherita sourdough",
        //    or compound words like "cheese burger" -> "cheeseburger")
        String[] targetTokens = target.split("\\s+");
        String[] candidateTokens = candidate.split("\\s+");
        int commonTokens = 0;
        int categoryHits = 0;
        String catNormalized = (food.getCategory() != null && !food.getCategory().isBlank())
                ? normalizeText(food.getCategory()) : "";
        String[] catTokens = catNormalized.isBlank() ? new String[0] : catNormalized.split("\\s+");

        for (String tt : targetTokens) {
            if (tt.length() < 3) continue;
            boolean matchedInName = false;
            for (String ct : candidateTokens) {
                if (ct.length() < 3) continue;
                if (tokensMatch(tt, ct)) {
                    commonTokens++;
                    matchedInName = true;
                    break;
                }
            }
            if (!matchedInName && catTokens.length > 0) {
                for (String catTok : catTokens) {
                    if (catTok.length() >= 3 && tokensMatch(tt, catTok)) {
                        categoryHits++;
                        break;
                    }
                }
            }
        }
        if (commonTokens > 0) {
            double bonus = categoryHits > 0 ? 0.08 : 0.0;
            score = Math.max(score, Math.min(1.0, 0.70 + (0.15 * commonTokens) + bonus));
        }

        // 4. Category word only (e.g. "pizza"): too vague to pick a dish, kept below MIN_CONFIDENCE
        if (!catNormalized.isBlank() && target.contains(catNormalized)) {
            score = Math.max(score, 0.65);
        }

        // 5. Levenshtein similarity (spelling/mishearing tolerance)
        int maxLen = Math.max(target.length(), candidate.length());
        if (maxLen > 0) {
            int dist = LEVENSHTEIN.apply(target, candidate);
            score = Math.max(score, 1.0 - ((double) dist / maxLen));
        }

        return score;
    }

    private static boolean tokensMatch(String a, String b) {
        if (a.equals(b) || a.startsWith(b) || b.startsWith(a)) {
            return true;
        }
        return a.length() >= 4 && b.length() >= 4 && (a.contains(b) || b.contains(a));
    }
}
