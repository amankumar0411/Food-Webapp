import React, { useState } from 'react';
import BrandLogo from '../../common/BrandLogo';
import toast from 'react-hot-toast';
import { HERO_BANNER, CUISINE_CATEGORIES, FALLBACK_RESTAURANTS } from '../homeMedia';

function DesktopFoodContent({
  favorites,
  toggleFavorite,
  navigate,
  cartCount,
  cartTotal,
  cartItems,
  restaurants = [],
  dishes = [],
  isVegOnly = false,
  activeFilter = '',
  activeCoupons = [],
  siteContent = null,
  onClearFilter,
}) {
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const heroBanner = {
    badge: siteContent?.heroBadge || HERO_BANNER.badge,
    titleLine1: siteContent?.heroTitleLine1 || HERO_BANNER.titleLine1,
    titleLine2: siteContent?.heroTitleLine2 || HERO_BANNER.titleLine2,
    subtitle: siteContent?.heroSubtitle || HERO_BANNER.subtitle,
    imageUrl: siteContent?.heroImageUrl || HERO_BANNER.imageUrl,
    imageAlt: siteContent?.heroImageAlt || HERO_BANNER.imageAlt,
  };
  const cuisineCategories = Array.isArray(siteContent?.categories) && siteContent.categories.length > 0
    ? siteContent.categories
    : CUISINE_CATEGORIES;

  const restaurantList = restaurants.length > 0 ? restaurants : FALLBACK_RESTAURANTS;

  const vegRestaurantIds = new Set(
    dishes.filter((d) => d.isVeg !== false && d.inStock !== false).map((d) => (d.restaurantId || '').toLowerCase())
  );

  const visibleRestaurants = isVegOnly && dishes.length > 0
    ? restaurantList.filter((r) => vegRestaurantIds.has((r.id || '').toLowerCase()))
    : restaurantList;

  const filteredSpotlightDishes = dishes.filter((d) => {
    if (d.inStock === false) return false;
    if (isVegOnly && d.isVeg === false) return false;
    if (activeFilter === 'eatright') {
      const cat = (d.category || '').toLowerCase();
      return d.isVeg !== false || cat.includes('bowl') || cat.includes('healthy') || cat.includes('salad');
    }
    if (activeFilter === 'offers') {
      return d.discountPrice && d.price && Number(d.discountPrice) > Number(d.price);
    }
    return false;
  });

  const showSpotlightSection = isVegOnly || activeFilter === 'eatright' || activeFilter === 'offers';

  const handleNewsletterJoin = (e) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    toast.success(`Subscribed ${email} to Zayka weekly drops!`);
    setNewsletterEmail('');
  };

  return (
    <div className="flex-grow flex flex-col justify-between">
      {/* BEGIN: MainContent */}
      <main className="max-w-7xl mx-auto px-6 py-6 w-full space-y-10">
        {/* BEGIN: HeroShowcase */}
        <section className="relative overflow-hidden rounded-3xl bg-ink text-oat-50 border border-sandborder/30 shadow-card">
          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-8 md:p-12 z-10 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-crimson text-white text-[10px] font-bold uppercase tracking-widest">
                <span>{heroBanner.badge}</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-serif font-bold text-white tracking-tight leading-tight">
                {heroBanner.titleLine1}<br />
                <span className="italic font-normal text-oat-200">{heroBanner.titleLine2}</span>
              </h1>
              <p className="text-sm text-oat-300 max-w-md font-light leading-relaxed">
                {heroBanner.subtitle}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  className="px-6 py-3 bg-crimson hover:bg-crimson-dark text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-transform hover:-translate-y-0.5 shadow-md cursor-pointer"
                  onClick={() => document.getElementById('top-rated-restaurants')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                >
                  Order Now →
                </button>
                <div className="flex items-center gap-2 border border-dashed border-oat-400/50 bg-white/5 px-3 py-2 rounded-xl text-xs text-oat-200">
                  <span className="text-ink-faint font-mono text-[11px]">USE CODE:</span>
                  <span className="font-bold tracking-wider text-white">
                    {activeCoupons[0]?.code || 'WELCOME50'}
                  </span>
                </div>
              </div>
            </div>
            <div className="md:col-span-5 h-64 md:h-full relative min-h-[300px]">
              <img
                alt={heroBanner.imageAlt}
                className="absolute inset-0 w-full h-full object-cover object-center"
                src={heroBanner.imageUrl}
              />
              <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-ink via-transparent to-transparent"></div>
            </div>
          </div>
        </section>
        {/* END: HeroShowcase */}

        {/* ACTIVE FILTER / OFFERS SPOTLIGHT */}
        {showSpotlightSection && (
          <section className="space-y-4 bg-white rounded-2xl border border-sandborder p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-ink font-serif">
                  {activeFilter === 'offers'
                    ? 'Active Kitchen Offers & Deals'
                    : activeFilter === 'eatright'
                      ? 'EatRight Light & Balanced Picks'
                      : 'Pure Vegetarian Selections'}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {filteredSpotlightDishes.length} curated dish{filteredSpotlightDishes.length === 1 ? '' : 'es'} matching your filter
                </p>
              </div>
              {onClearFilter && (
                <button
                  type="button"
                  onClick={onClearFilter}
                  className="text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg border border-sandborder hover:border-ink text-ink cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>

            {activeFilter === 'offers' && activeCoupons.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {activeCoupons.map((c) => (
                  <span key={c.id || c.code} className="px-3 py-1 rounded-full bg-crimson/10 text-crimson text-xs font-mono font-bold">
                    {c.code}: {c.description || (c.discountType === 'PERCENTAGE' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`)}
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredSpotlightDishes.slice(0, 8).map((dish) => (
                <div
                  key={dish.fid}
                  onClick={() => navigate(`/restaurant/${dish.restaurantId || 'toscano'}/menu`)}
                  className="p-3 rounded-xl border border-sandborder hover:border-crimson cursor-pointer transition bg-oat-50 flex items-center gap-3"
                >
                  <img
                    src={dish.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&q=80'}
                    alt={dish.fname}
                    className="w-14 h-14 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-ink truncate">{dish.fname}</h4>
                    <p className="text-[11px] text-ink-muted truncate">{dish.restaurantName || dish.category}</p>
                    <span className="text-xs font-bold text-crimson">₹{Math.round(dish.price)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* BEGIN: CuisineCategories */}
        <section className="space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-ink font-serif">{siteContent?.cuisineHeading || 'What’s on your mind?'}</h2>
              <p className="text-xs text-ink-muted uppercase tracking-wider mt-1">{siteContent?.cuisineSubheading || 'Handcrafted picks from your favorite cuisines'}</p>
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-4 sm:gap-6 text-center">
            {cuisineCategories.map((cat) => (
              <a
                key={cat.slug}
                className="group flex flex-col items-center space-y-2 cursor-pointer"
                href={`/category/${cat.slug}`}
                onClick={(e) => { e.preventDefault(); navigate(`/category/${cat.slug}`); }}
              >
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border-2 border-transparent group-hover:border-crimson group-hover:scale-105 transition-all shadow-subtle bg-white">
                  <img alt={cat.label} className="w-full h-full object-cover" src={cat.img} />
                </div>
                <span className="text-xs font-semibold text-ink group-hover:text-crimson transition-colors">{cat.label}</span>
              </a>
            ))}
          </div>
        </section>
        {/* END: CuisineCategories */}

        {/* BEGIN: TopRatedRestaurants (Dynamic from /api/restaurants) */}
        <section className="space-y-6 pt-4">
          <div id="top-rated-restaurants" className="flex items-center justify-between scroll-mt-24">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-ink font-serif">{siteContent?.restaurantsHeading || 'Top rated near you'}</h2>
              <p className="text-xs text-ink-muted uppercase tracking-wider mt-1">
                {visibleRestaurants.length} {siteContent?.restaurantsSubheading || 'curated dining partners'}
                {isVegOnly ? ' • Veg Options Available' : ''}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {visibleRestaurants.map((rest) => (
              <article
                key={rest.id}
                className="group bg-white rounded-2xl border border-sandborder overflow-hidden hover:shadow-card transition-all duration-300 flex flex-col cursor-pointer"
                onClick={() => navigate(`/restaurant/${encodeURIComponent(rest.id)}/menu`)}
              >
                <div className="relative h-48 w-full overflow-hidden bg-oat-200">
                  <img
                    alt={rest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    src={rest.imageUrl || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80'}
                  />
                  <button
                    aria-label="Add to wishlist"
                    className={`absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center ${favorites[rest.id] ? 'text-crimson' : 'text-ink-muted'} hover:text-crimson shadow-sm transition-colors cursor-pointer`}
                    onClick={(e) => { e.stopPropagation(); toggleFavorite(rest.id); }}
                    type="button"
                  >
                    <svg className="w-4 h-4" fill={favorites[rest.id] ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                  </button>
                  {rest.discountBadge && (
                    <div className="absolute bottom-3 left-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-crimson/90 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path clipRule="evenodd" d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A.997.997 0 012 10V5a3 3 0 013-3h5c.256 0 .512.098.707.293l7 7zM5 6a1 1 0 100-2 1 1 0 000 2z" fillRule="evenodd"></path></svg>
                      <span className="truncate">{rest.discountBadge}</span>
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-base text-ink group-hover:text-crimson transition-colors line-clamp-1">{rest.name}</h3>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-800 text-white text-[11px] font-bold shrink-0">
                        {rest.rating || 4.6} ★
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-ink-muted mt-1">
                      <span className="flex items-center gap-1 text-ink font-medium shrink-0">
                        <svg className="w-3.5 h-3.5 text-ink-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                        {rest.deliveryTime || '25–30 mins'}
                      </span>
                      <span>•</span>
                      <span className="truncate">{rest.cuisines || 'Artisanal Cuisine'}</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-sandborder">
                    <button
                      className="w-full border border-sandborder hover:border-ink hover:bg-sandborder/10 py-1.5 rounded-lg font-bold text-[10px] tracking-wider uppercase text-ink hover:text-crimson transition-colors cursor-pointer text-center flex items-center justify-center gap-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/restaurant/${encodeURIComponent(rest.id)}/menu`);
                      }}
                      type="button"
                    >
                      <span>View Menu</span>
                      <span>→</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
        {/* END: TopRatedRestaurants */}
      </main>
      {/* END: MainContent */}

      {/* BEGIN: FloatingBottomCartDock */}
      {cartCount > 0 && (
        <aside aria-label="Current Active Cart" className="fixed bottom-6 inset-x-0 z-50 pointer-events-none px-4 flex justify-center">
          <div className="pointer-events-auto bg-ink text-white max-w-lg w-full rounded-2xl shadow-floating p-2.5 pl-4 flex items-center justify-between border border-sandborder/20 backdrop-blur-xl animate-fade-in-up">
            <div className="flex items-center gap-3 truncate pr-2">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-oat-200 shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                </svg>
              </div>
              <div className="truncate">
                <div className="text-xs font-bold uppercase tracking-wider text-oat-200 font-mono">{cartCount} {cartCount === 1 ? 'Item' : 'Items'} in Cart • ₹{cartTotal || 0}</div>
                <div className="text-sm font-medium text-white truncate">
                  {cartItems && cartItems.length > 0 ? (cartItems[cartItems.length - 1].fname || cartItems[cartItems.length - 1].name) : "Artisanal Order"}
                </div>
              </div>
            </div>
            <button
              className="shrink-0 bg-crimson hover:bg-crimson-dark text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest flex items-center gap-2 transition-transform active:scale-95 shadow-md cursor-pointer"
              onClick={() => navigate('/billing')}
            >
              <span>View Cart</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M14 5l7 7m0 0l-7 7m7-7H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
              </svg>
            </button>
          </div>
        </aside>
      )}
      {/* END: FloatingBottomCartDock */}

      {/* BEGIN: MainFooter */}
      <footer className="mt-20 border-t border-sandborder bg-oat-200/60 pt-16 pb-24 text-ink">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
            <div className="md:col-span-2 space-y-4">
              <BrandLogo size="md" />
              <p className="text-xs text-ink-soft max-w-sm leading-relaxed">
                {siteContent?.footerTagline || 'Botanical editorial dining delivered fresh. We curate premier local kitchens, fine roasters, and artisanal patisseries straight to your doorstep across Bengaluru.'}
              </p>
              <div className="pt-2 text-[11px] text-ink-muted">
                © 2025 Zayka Food Technologies Pvt. Ltd. All rights reserved.
              </div>
            </div>
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-widest text-ink font-sans">Company</h4>
              <ul className="space-y-2 text-xs text-ink-soft font-medium">
                <li><button type="button" className="hover:text-crimson transition-colors bg-transparent border-0 p-0 cursor-pointer" onClick={() => navigate('/merchant/login')}>Partner Kitchens</button></li>
                <li><button type="button" className="hover:text-crimson transition-colors bg-transparent border-0 p-0 cursor-pointer" onClick={() => navigate('/driver/login')}>Fleet Couriers</button></li>
                <li><button type="button" className="hover:text-crimson transition-colors bg-transparent border-0 p-0 cursor-pointer" onClick={() => navigate('/tracking')}>Live Order Radar</button></li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-widest text-ink font-sans">Explore</h4>
              <ul className="space-y-2 text-xs text-ink-soft font-medium">
                <li><button type="button" className="hover:text-crimson transition-colors bg-transparent border-0 p-0 cursor-pointer" onClick={() => navigate('/?filter=eatright')}>EatRight Menu</button></li>
                <li><button type="button" className="hover:text-crimson transition-colors bg-transparent border-0 p-0 cursor-pointer" onClick={() => navigate('/?filter=offers')}>Kitchen Offers</button></li>
                <li><button type="button" className="hover:text-crimson transition-colors bg-transparent border-0 p-0 cursor-pointer" onClick={() => navigate('/account')}>Member Account</button></li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-widest text-ink font-sans">The Epicurean Letter</h4>
              <p className="text-xs text-ink-muted">Receive weekly restaurant spotlights and secret chef codes.</p>
              <form className="flex items-center gap-2 pt-1" onSubmit={handleNewsletterJoin}>
                <input
                  className="w-full text-xs px-3 py-2 rounded-lg bg-white border border-sandborder focus:outline-none focus:ring-1 focus:ring-crimson"
                  placeholder="Your email"
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                />
                <button type="submit" className="bg-ink text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-crimson transition-colors shrink-0 cursor-pointer">
                  Join
                </button>
              </form>
            </div>
          </div>
        </div>
      </footer>
      {/* END: MainFooter */}
    </div>
  );
}

export default DesktopFoodContent;
