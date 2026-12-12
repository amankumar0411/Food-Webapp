package com.aman.controller;

import com.aman.model.SiteContent;
import com.aman.repository.SiteContentRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/site-content")
public class SiteContentController {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    public static final String DEFAULT_CATEGORIES_JSON = """
        [
          {"slug":"pizzas","label":"Pizzas","img":"https://lh3.googleusercontent.com/aida-public/AB6AXuBB-KiIQVIVWDwSUO98G728FZY5yUj1zc5A2bByDJLaWIdiD_sGLZpKThOLZbNJ84NAjQ0V6VZQ5H9AvBitSL9_B4QRrZTO-CsURTQ-De3lJhBW8CxVsPKLF-HsyfemQ073Z2ERXx4digo-7n7TeLFbcqlplb6Jq-jhP-VXitNSpq52B68djc2CBwP-y8gF5H71gLkyMTf2TZ-WKZ2Xfzn-gaFDMuMuEluuxkloimSAFxxfBhpYWkV2"},
          {"slug":"biryani","label":"Biryani","img":"https://lh3.googleusercontent.com/aida-public/AB6AXuAcFugny5y-BAB93-dEbgIcN9TVt0aJFwaGfX5rNMvIrFjaQIxwF4_Jp-EWY8elrHhJ3iHiGlTZDrwFwl9WwNTFGT-riLGbwEgp1pL0J1h1h93ygdGoYgP_3nu_aSwXp0NuE6YkDZuHqQ8zqg82YcADOBTAOMZE6JUL58vWyTyERB8KSqGtlmZSsHsF9Agm5mXsvDB-n1fqBm1_kfRQwe6vtZ86iERfEy2yaQhQMJ-zFQ4RixB4HKB5"},
          {"slug":"burgers","label":"Burgers","img":"https://lh3.googleusercontent.com/aida-public/AB6AXuBnTvAs90fjgBXkAyDu4rwlkbjGlSalr6guUk9sdFS17qibfPd-kKv2UYiDdIfdyakx9G6c4VpHGf5oKWWzmC1ZnzRfSKYanCLIfDJa_uKnZXZL7dzkAFr3KzOEIl_ZAtZYTL9fchggAcvbV_qAzIp6RsfjdODiqpLM0gwSUscKEOcUVaWl-FH22ZevDbNZIzKY7sgPifAsnDJDX-2uelpZLgUn7g7aIThHX1eA9OJyPRbJB9oilAiv"},
          {"slug":"cakes","label":"Cakes","img":"https://lh3.googleusercontent.com/aida-public/AB6AXuBWK15IdkufWwyj_ciHSz4M7fhVTUdh5atsvEMt65ALnWD0AfxoWamtqUeftWYnuJkmVRK-o2w5ZTsBkzoQCwHSB8ShN9bTdktZEB5brmEtecnEgH8dWVmfyrSA9uoXHTZ-J3YkSFyyKxq-kKYubqdMkrbra2hnP1gbL3wj2WfkV2f_b8cmUSB_LXtLxC4mg2y4bALKd4VfDR9zobwikjN1CEAK2tgrCsBElcluLybsRXtxpb6lq73D"},
          {"slug":"rolls","label":"Rolls","img":"https://lh3.googleusercontent.com/aida-public/AB6AXuADSFB1Fx2cl2ErMxv3L3-2lee1oUbw683amEMC1-N5zlVU3H_sztmKtrtHBs2vK4f9eStKJBinSlocuH_npNTUxIjluN8taTJoCQDpnpZnPdTgg0uoRKS57Zx4hBLnkK6SFQH_Bjh_cUPw7SvIpvefgtYEE4C3cFqHj2527t8rBnA79mQTznvwi9oI_uL_8qZkLIHi2FP1Co4IdbSJkR9X-wdwbvUpLrQ4HZv5dNq7EGSbeHzX8xxL"},
          {"slug":"pastas","label":"Pastas","img":"https://lh3.googleusercontent.com/aida-public/AB6AXuDAPBNcoCG6gPAse0zns0lu4i5AZrMFn3l1qC2m2kvsXgrt2z73kWkDUQ-hjiqxD6QlBWoQQGS6h87WB5G___gXGMj2Pn4fB8UFh62KRpIha-kdLDC78M9mu127SQXDfE8DW_bXUIwEWxUPV0oHuW943UTQ07WWD0WXgLP1Hz8P_EkAKLn3S5erX0X-po0rpRP_ndE-seUts5t4-YTFRXZa2sVkFKspEh9VNLs3i7EOGn2MYvjMfIWI"},
          {"slug":"gelato","label":"Gelato","img":"https://lh3.googleusercontent.com/aida-public/AB6AXuCQ4rE7W4ptwQLHJ0EoSQ8vLZNxysY47nCzqYzrGDLeG6b0c0Pkvy3OcJTuIwfzwFaVsZP7DOJmR8jG6NLXuUa7JFLNfHcWe72BCW2GmTOjx9Un4VG49ryTxmlQsbU7SbhnBeShrMKw5JkocvXGAs7NIbv20Rg4aGfmByds7q7X4Les398QBagHMy-b3ujYvuQ4RC3N9pYKi97sk_qOJApRh2DmC5oF7I5_wz-rEPPRWJxRaOONETDi"},
          {"slug":"bowls","label":"Bowls","img":"https://lh3.googleusercontent.com/aida-public/AB6AXuDfLbQu8uPbsDN7HRpyrHZ_MMtK5iAnGo1QOEJ6i23ZH9I9P1tM9gY4SdUp7kuLOGF_bTXkFSjGpBKmT6g4zUqFAc6DGzWEO2c9HwRT1lU-pwXUpZcmmK3hspERTRFt8cXck7RwAsmjYtSyVYNZTwTIoDoJSxyX6OXkxiJDZMXY42ixmaMsaD6vsmwdPSyDmvu37qVc2wOtXeuJBsOt_yUnR-9m5njTcci9EHQT7Z4LzGhq0Z1ksqO6"}
        ]
        """;

    @Autowired
    private SiteContentRepository repo;

    public static SiteContent buildDefaults() {
        SiteContent sc = new SiteContent();
        sc.setId("default");
        sc.setHeroBadge("Botanical Kitchen Specials");
        sc.setHeroTitleLine1("Feast on your cravings,");
        sc.setHeroTitleLine2("handcrafted daily.");
        sc.setHeroSubtitle("Experience restaurant dining delivered to your table. Woodfired artisan sourdough pizzas, slow-cooked royal biryanis, and decadent desserts.");
        sc.setHeroImageAlt("Artisanal hot pizza with melting mozzarella");
        sc.setHeroImageUrl("https://lh3.googleusercontent.com/aida-public/AB6AXuDgyNIWbuwY9G_yJDZqnLgz1Q1JmnuNwO4JRxd-jIR9pre0IMmgeQTk7LzfA0hJx3BkWBeM4-5J4rAzYacsTnI1l2WFbSKR0ItLMKAstkV27K5iIzrCc9nd9WKrWr0DClbBMtsk5M2T9Gfj8MMSr9Cr1UuEGmA7vgZCO4Ns6EQ-zeEkzITOoufe155SmhmfaLJur36mzHxuFB2SyTpz4-KT1JhG1y7dtxKijaMhe6ON-nOgQ8nfO5wd");
        sc.setCuisineHeading("What’s on your mind?");
        sc.setCuisineSubheading("Handcrafted picks from your favorite cuisines");
        sc.setRestaurantsHeading("Top rated near you");
        sc.setRestaurantsSubheading("curated dining partners");
        sc.setFooterTagline("Botanical editorial dining delivered fresh. We curate premier local kitchens, fine roasters, and artisanal patisseries straight to your doorstep across Bengaluru.");
        sc.setCategoriesJson(DEFAULT_CATEGORIES_JSON);
        return sc;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getSiteContent() {
        SiteContent sc = repo.findById("default").orElseGet(SiteContentController::buildDefaults);
        return ResponseEntity.ok(toResponseMap(sc));
    }

    @PutMapping
    public ResponseEntity<Map<String, Object>> updateSiteContent(@RequestBody Map<String, Object> payload) {
        SiteContent sc = repo.findById("default").orElseGet(SiteContentController::buildDefaults);

        if (payload != null) {
            if (payload.get("heroBadge") instanceof String s) sc.setHeroBadge(s.trim());
            if (payload.get("heroTitleLine1") instanceof String s) sc.setHeroTitleLine1(s.trim());
            if (payload.get("heroTitleLine2") instanceof String s) sc.setHeroTitleLine2(s.trim());
            if (payload.get("heroSubtitle") instanceof String s) sc.setHeroSubtitle(s.trim());
            if (payload.get("heroImageUrl") instanceof String s) sc.setHeroImageUrl(s.trim());
            if (payload.get("heroImageAlt") instanceof String s) sc.setHeroImageAlt(s.trim());
            if (payload.get("cuisineHeading") instanceof String s) sc.setCuisineHeading(s.trim());
            if (payload.get("cuisineSubheading") instanceof String s) sc.setCuisineSubheading(s.trim());
            if (payload.get("restaurantsHeading") instanceof String s) sc.setRestaurantsHeading(s.trim());
            if (payload.get("restaurantsSubheading") instanceof String s) sc.setRestaurantsSubheading(s.trim());
            if (payload.get("footerTagline") instanceof String s) sc.setFooterTagline(s.trim());

            if (payload.get("categories") instanceof List<?> rawList) {
                List<Map<String, String>> sanitized = new ArrayList<>();
                for (Object item : rawList) {
                    if (item instanceof Map<?, ?> m) {
                        String slug = m.get("slug") != null ? m.get("slug").toString().trim().toLowerCase() : "";
                        String label = m.get("label") != null ? m.get("label").toString().trim() : "";
                        String img = m.get("img") != null ? m.get("img").toString().trim() : "";
                        if (!slug.isEmpty() && !label.isEmpty()) {
                            sanitized.add(Map.of("slug", slug, "label", label, "img", img));
                        }
                    }
                }
                try {
                    sc.setCategoriesJson(MAPPER.writeValueAsString(sanitized));
                } catch (Exception ignored) {}
            }
        }

        SiteContent saved = repo.save(sc);
        return ResponseEntity.ok(toResponseMap(saved));
    }

    private Map<String, Object> toResponseMap(SiteContent sc) {
        List<Map<String, String>> categories = Collections.emptyList();
        try {
            String json = sc.getCategoriesJson() != null && !sc.getCategoriesJson().isBlank()
                    ? sc.getCategoriesJson()
                    : DEFAULT_CATEGORIES_JSON;
            categories = MAPPER.readValue(json, new TypeReference<>() {});
        } catch (Exception ignored) {}

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("heroBadge", sc.getHeroBadge());
        res.put("heroTitleLine1", sc.getHeroTitleLine1());
        res.put("heroTitleLine2", sc.getHeroTitleLine2());
        res.put("heroSubtitle", sc.getHeroSubtitle());
        res.put("heroImageUrl", sc.getHeroImageUrl());
        res.put("heroImageAlt", sc.getHeroImageAlt());
        res.put("cuisineHeading", sc.getCuisineHeading());
        res.put("cuisineSubheading", sc.getCuisineSubheading());
        res.put("restaurantsHeading", sc.getRestaurantsHeading());
        res.put("restaurantsSubheading", sc.getRestaurantsSubheading());
        res.put("footerTagline", sc.getFooterTagline());
        res.put("categories", categories);
        return res;
    }
}
