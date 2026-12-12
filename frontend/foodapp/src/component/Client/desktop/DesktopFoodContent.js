import React, { useState } from 'react';
import BrandLogo from '../../common/BrandLogo';
import toast from 'react-hot-toast';

const FALLBACK_RESTAURANTS = [
  {
    id: 'toscano',
    name: 'Toscano Artisan Pizzeria',
    rating: 4.6,
    deliveryTime: '25–30 mins',
    cuisines: 'Pizzas, Italian, Desserts',
    discountBadge: '70% OFF UPTO ₹120',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAuwD-4csL15oSZLbYVafbr4_eqD3x9qr6gioUfG5xoOsYyvixS0vwmF06FrG-EJyf2zslZPOZzcZwF2waME8glfGUJtZRQMEEp57G-yH1FvrgoCdkBNT9QK8An2P46A4HFGtyBymWiDapI3vdm-taiTgjDkg42JHujfpgDYvdhz663xWzojkPX_Zvr4vdJTW8eoXGqH9K45Hn6Qo181BEJVvrHAOmkLIB2H-lPylus5Jy1ItBicpmS',
  },
  {
    id: 'meghana',
    name: 'Meghana Foods',
    rating: 4.8,
    deliveryTime: '20–25 mins',
    cuisines: 'Biryani, Andhra Special',
    discountBadge: 'FLAT 50% OFF',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA_fZTjLWEVipIyFY271VoDyURcERuT7j7v5MjcG4TlevSwIu3aRNEnjpOPQE4RUsxLfx3ArF4vuRbKv2-wZceVazVYWWsNjsryP-T4B2ude-T_s_ujxgY5ozov5ff9Irv2ktYa0olHQK0huVhboazkJfSeWKT0S8P2Wzc3RN-OZaZTxePvl8ykn3oK_wRsQTnw2No7r5br-Dda9yQEOdcDJ2TeqjsudclpGst4Uj8la3gsb7-wf2al',
  },
  {
    id: 'truffles',
    name: 'Truffles Cafe & Burgers',
    rating: 4.7,
    deliveryTime: '25–30 mins',
    cuisines: 'Burgers, American, Shakes',
    discountBadge: '50% OFF UPTO ₹100',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDVeGUNJM5HMi_F-WjJZWe4qMc3RQaygn6LlRt-uZF3Nosbf-eEXiMfbnN34gNnQ3hTje549mGzFq_gV5ROjxzaLYjWaPxqMTc28o1kN1zC6_3Xn6nwXk-AsYFObH98axi1147DDYcSNLU0ABNzYL8BQ3MYP9HsuFnuEfSr3VY7kT1AZf2OofHohXnHXoO-o8m6zraChngVaTX2vYj7nHbsG6LQvhvWgJPTXOZsppsd3jZkLix7MuEY',
  },
  {
    id: 'chocolateroom',
    name: 'Belgian Waffle & Co',
    rating: 4.9,
    deliveryTime: '15–20 mins',
    cuisines: 'Waffles, Ice Creams, Pastry',
    discountBadge: '100% EGGLESS DESSERTS',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA42fgoc5KpinOhqk_j10kDBdfDpDfqtvJVLjolum2cUiNQ-ZFQE2dVroT10kSTbvxNo4DMIh_Z_2nGuxI_coBqW0okZw-uTditpYnAPdaXeglHU30Zd-zwsz2feTH0o_QdBSWnovd9pponS03aPwMK79Hr8k4acFG1t8tV7Us8YWpYBRUollUXhAhH7rVDxrNq5IrFf43XJCEFMA79UL7Mz87FgzVT--yWaQxYC5ZwUSZiqsgedzTy',
  },
];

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
  onClearFilter,
}) {
  const [newsletterEmail, setNewsletterEmail] = useState('');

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
                <span>Botanical Kitchen Specials</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-serif font-bold text-white tracking-tight leading-tight">
                Feast on your cravings,<br />
                <span className="italic font-normal text-oat-200">handcrafted daily.</span>
              </h1>
              <p className="text-sm text-oat-300 max-w-md font-light leading-relaxed">
                Experience restaurant dining delivered to your table. Woodfired artisan sourdough pizzas, slow-cooked royal biryanis, and decadent desserts.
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
                alt="Artisanal hot pizza with melting mozzarella"
                className="absolute inset-0 w-full h-full object-cover object-center"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDgyNIWbuwY9G_yJDZqnLgz1Q1JmnuNwO4JRxd-jIR9pre0IMmgeQTk7LzfA0hJx3BkWBeM4-5J4rAzYacsTnI1l2WFbSKR0ItLMKAstkV27K5iIzrCc9nd9WKrWr0DClbBMtsk5M2T9Gfj8MMSr9Cr1UuEGmA7vgZCO4Ns6EQ-zeEkzITOoufe155SmhmfaLJur36mzHxuFB2SyTpz4-KT1JhG1y7dtxKijaMhe6ON-nOgQ8nfO5wd"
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
              <h2 className="text-2xl font-bold tracking-tight text-ink font-serif">What’s on your mind?</h2>
              <p className="text-xs text-ink-muted uppercase tracking-wider mt-1">Handcrafted picks from your favorite cuisines</p>
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-4 sm:gap-6 text-center">
            {[
              { slug: 'pizzas', label: 'Pizzas', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBB-KiIQVIVWDwSUO98G728FZY5yUj1zc5A2bByDJLaWIdiD_sGLZpKThOLZbNJ84NAjQ0V6VZQ5H9AvBitSL9_B4QRrZTO-CsURTQ-De3lJhBW8CxVsPKLF-HsyfemQ073Z2ERXx4digo-7n7TeLFbcqlplb6Jq-jhP-VXitNSpq52B68djc2CBwP-y8gF5H71gLkyMTf2TZ-WKZ2Xfzn-gaFDMuMuEluuxkloimSAFxxfBhpYWkV2' },
              { slug: 'biryani', label: 'Biryani', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAcFugny5y-BAB93-dEbgIcN9TVt0aJFwaGfX5rNMvIrFjaQIxwF4_Jp-EWY8elrHhJ3iHiGlTZDrwFwl9WwNTFGT-riLGbwEgp1pL0J1h1h93ygdGoYgP_3nu_aSwXp0NuE6YkDZuHqQ8zqg82YcADOBTAOMZE6JUL58vWyTyERB8KSqGtlmZSsHsF9Agm5mXsvDB-n1fqBm1_kfRQwe6vtZ86iERfEy2yaQhQMJ-zFQ4RixB4HKB5' },
              { slug: 'burgers', label: 'Burgers', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBnTvAs90fjgBXkAyDu4rwlkbjGlSalr6guUk9sdFS17qibfPd-kKv2UYiDdIfdyakx9G6c4VpHGf5oKWWzmC1ZnzRfSKYanCLIfDJa_uKnZXZL7dzkAFr3KzOEIl_ZAtZYTL9fchggAcvbV_qAzIp6RsfjdODiqpLM0gwSUscKEOcUVaWl-FH22ZevDbNZIzKY7sgPifAsnDJDX-2uelpZLgUn7g7aIThHX1eA9OJyPRbJB9oilAiv' },
              { slug: 'cakes', label: 'Cakes', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBWK15IdkufWwyj_ciHSz4M7fhVTUdh5atsvEMt65ALnWD0AfxoWamtqUeftWYnuJkmVRK-o2w5ZTsBkzoQCwHSB8ShN9bTdktZEB5brmEtecnEgH8dWVmfyrSA9uoXHTZ-J3YkSFyyKxq-kKYubqdMkrbra2hnP1gbL3wj2WfkV2f_b8cmUSB_LXtLxC4mg2y4bALKd4VfDR9zobwikjN1CEAK2tgrCsBElcluLybsRXtxpb6lq73D' },
              { slug: 'rolls', label: 'Rolls', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuADSFB1Fx2cl2ErMxv3L3-2lee1oUbw683amEMC1-N5zlVU3H_sztmKtrtHBs2vK4f9eStKJBinSlocuH_npNTUxIjluN8taTJoCQDpnpZnPdTgg0uoRKS57Zx4hBLnkK6SFQH_Bjh_cUPw7SvIpvefgtYEE4C3cFqHj2527t8rBnA79mQTznvwi9oI_uL_8qZkLIHi2FP1Co4IdbSJkR9X-wdwbvUpLrQ4HZv5dNq7EGSbeHzX8xxL' },
              { slug: 'pastas', label: 'Pastas', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDAPBNcoCG6gPAse0zns0lu4i5AZrMFn3l1qC2m2kvsXgrt2z73kWkDUQ-hjiqxD6QlBWoQQGS6h87WB5G___gXGMj2Pn4fB8UFh62KRpIha-kdLDC78M9mu127SQXDfE8DW_bXUIwEWxUPV0oHuW943UTQ07WWD0WXgLP1Hz8P_EkAKLn3S5erX0X-po0rpRP_ndE-seUts5t4-YTFRXZa2sVkFKspEh9VNLs3i7EOGn2MYvjMfIWI' },
              { slug: 'gelato', label: 'Gelato', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCQ4rE7W4ptwQLHJ0EoSQ8vLZNxysY47nCzqYzrGDLeG6b0c0Pkvy3OcJTuIwfzwFaVsZP7DOJmR8jG6NLXuUa7JFLNfHcWe72BCW2GmTOjx9Un4VG49ryTxmlQsbU7SbhnBeShrMKw5JkocvXGAs7NIbv20Rg4aGfmByds7q7X4Les398QBagHMy-b3ujYvuQ4RC3N9pYKi97sk_qOJApRh2DmC5oF7I5_wz-rEPPRWJxRaOONETDi' },
              { slug: 'bowls', label: 'Bowls', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDfLbQu8uPbsDN7HRpyrHZ_MMtK5iAnGo1QOEJ6i23ZH9I9P1tM9gY4SdUp7kuLOGF_bTXkFSjGpBKmT6g4zUqFAc6DGzWEO2c9HwRT1lU-pwXUpZcmmK3hspERTRFt8cXck7RwAsmjYtSyVYNZTwTIoDoJSxyX6OXkxiJDZMXY42ixmaMsaD6vsmwdPSyDmvu37qVc2wOtXeuJBsOt_yUnR-9m5njTcci9EHQT7Z4LzGhq0Z1ksqO6' },
            ].map((cat) => (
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
              <h2 className="text-2xl font-bold tracking-tight text-ink font-serif">Top rated near you</h2>
              <p className="text-xs text-ink-muted uppercase tracking-wider mt-1">
                {visibleRestaurants.length} curated dining partner{visibleRestaurants.length === 1 ? '' : 's'}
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
                Botanical editorial dining delivered fresh. We curate premier local kitchens, fine roasters, and artisanal patisseries straight to your doorstep across Bengaluru.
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
