package com.aman.model;

import jakarta.persistence.*;

@Entity
@Table(name = "site_content")
public class SiteContent {

    @Id
    @Column(length = 30)
    private String id = "default";

    @Column(length = 120)
    private String heroBadge;

    @Column(length = 180)
    private String heroTitleLine1;

    @Column(length = 180)
    private String heroTitleLine2;

    @Column(length = 500)
    private String heroSubtitle;

    @Column(length = 800)
    private String heroImageUrl;

    @Column(length = 200)
    private String heroImageAlt;

    @Column(length = 180)
    private String cuisineHeading;

    @Column(length = 250)
    private String cuisineSubheading;

    @Column(length = 180)
    private String restaurantsHeading;

    @Column(length = 250)
    private String restaurantsSubheading;

    @Column(length = 500)
    private String footerTagline;

    @Column(columnDefinition = "TEXT")
    private String categoriesJson;

    public SiteContent() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getHeroBadge() { return heroBadge; }
    public void setHeroBadge(String heroBadge) { this.heroBadge = heroBadge; }

    public String getHeroTitleLine1() { return heroTitleLine1; }
    public void setHeroTitleLine1(String heroTitleLine1) { this.heroTitleLine1 = heroTitleLine1; }

    public String getHeroTitleLine2() { return heroTitleLine2; }
    public void setHeroTitleLine2(String heroTitleLine2) { this.heroTitleLine2 = heroTitleLine2; }

    public String getHeroSubtitle() { return heroSubtitle; }
    public void setHeroSubtitle(String heroSubtitle) { this.heroSubtitle = heroSubtitle; }

    public String getHeroImageUrl() { return heroImageUrl; }
    public void setHeroImageUrl(String heroImageUrl) { this.heroImageUrl = heroImageUrl; }

    public String getHeroImageAlt() { return heroImageAlt; }
    public void setHeroImageAlt(String heroImageAlt) { this.heroImageAlt = heroImageAlt; }

    public String getCuisineHeading() { return cuisineHeading; }
    public void setCuisineHeading(String cuisineHeading) { this.cuisineHeading = cuisineHeading; }

    public String getCuisineSubheading() { return cuisineSubheading; }
    public void setCuisineSubheading(String cuisineSubheading) { this.cuisineSubheading = cuisineSubheading; }

    public String getRestaurantsHeading() { return restaurantsHeading; }
    public void setRestaurantsHeading(String restaurantsHeading) { this.restaurantsHeading = restaurantsHeading; }

    public String getRestaurantsSubheading() { return restaurantsSubheading; }
    public void setRestaurantsSubheading(String restaurantsSubheading) { this.restaurantsSubheading = restaurantsSubheading; }

    public String getFooterTagline() { return footerTagline; }
    public void setFooterTagline(String footerTagline) { this.footerTagline = footerTagline; }

    public String getCategoriesJson() { return categoriesJson; }
    public void setCategoriesJson(String categoriesJson) { this.categoriesJson = categoriesJson; }
}
