import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import BrandLogo from '../common/BrandLogo';

const ROLE_OPTIONS = [
  { value: 'user', label: 'Customer', badge: 'bg-[#faf3e8] text-[#5d3f3d] border-[#eee7dc]' },
  { value: 'merchant', label: 'Merchant', badge: 'bg-[#fef3c7] text-[#92400e] border-[#f5d08a]' },
  { value: 'driver', label: 'Driver', badge: 'bg-[#d9e7c9] text-[#141e0c] border-[#8E9982]' },
  { value: 'admin', label: 'Admin', badge: 'bg-[#191816] text-white border-[#191816]' },
];

const ROLE_META = ROLE_OPTIONS.reduce((acc, r) => {
  acc[r.value] = r;
  return acc;
}, {});

const MERCHANT_STATUS_OPTIONS = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'];

const MODULE_CARDS = [
  {
    id: 'site-content',
    path: '/admin/site-content',
    icon: 'photo_library',
    eyebrow: 'Brand Storefront',
    title: 'Site Banners, Categories & Restaurants',
    desc: 'Edit Home hero media, mobile & desktop cuisine circles, and create or update partner restaurants.',
    cta: 'Open Site Editor',
  },
  {
    id: 'dishes',
    path: '/merchant/dashboard',
    icon: 'restaurant_menu',
    eyebrow: 'Global Catalog & KOT',
    title: 'All Dishes & Kitchen Dispatch',
    desc: 'Add, edit, duplicate, or 86 dishes across any restaurant and oversee live kitchen KOT queues.',
    cta: 'Open Kitchen & Menu',
  },
  {
    id: 'orders',
    path: '/adminorderdtls',
    icon: 'receipt_long',
    eyebrow: 'Billing & Fulfillment',
    title: 'Order Ledger & Status Control',
    desc: 'Inspect all paid orders, monitor Awaiting Courier Pickup queues, and override fulfillment status.',
    cta: 'Open Order Ledger',
  },
  {
    id: 'coupons',
    path: '/admin/coupons',
    icon: 'confirmation_number',
    eyebrow: 'Promotions',
    title: 'Discounts & Voucher Registry',
    desc: 'Publish percentage or flat discount codes, min-order thresholds, caps, and redemption limits.',
    cta: 'Manage Coupons',
  },
  {
    id: 'fleet',
    path: '/driver/dashboard',
    icon: 'two_wheeler',
    eyebrow: 'Last-Mile Logistics',
    title: 'Delivery Fleet Terminal',
    desc: 'Monitor unassigned pickups, awaiting courier orders, active rider trips, and trip payouts.',
    cta: 'Open Fleet Terminal',
  },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const currentUser = localStorage.getItem('user') || 'admin';

  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [loading, setLoading] = useState(true);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [orders, setOrders] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [foods, setFoods] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [accounts, setAccounts] = useState([]);

  const [roleFilter, setRoleFilter] = useState('ALL'); // 'ALL' | 'user' | 'merchant' | 'driver' | 'admin'
  const [search, setSearch] = useState('');

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, restRes, foodRes, couponsRes, usersRes] = await Promise.all([
        axiosInstance.get('/order-dtls/all').catch(() => ({ data: [] })),
        axiosInstance.get('/api/restaurants').catch(() => ({ data: [] })),
        axiosInstance.get('/food/fetch').catch(() => ({ data: [] })),
        axiosInstance.get('/coupons/admin').catch(() => ({ data: [] })),
        axiosInstance.get('/register/admin/users').catch(() => ({ data: [] })),
      ]);

      setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
      setRestaurants(Array.isArray(restRes.data) ? restRes.data : []);
      setFoods(Array.isArray(foodRes.data) ? foodRes.data : []);
      setCoupons(Array.isArray(couponsRes.data) ? couponsRes.data : []);
      setAccounts(Array.isArray(usersRes.data) ? usersRes.data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleRoleChange = async (uname, nextRole) => {
    try {
      await axiosInstance.put(`/register/admin/users/${encodeURIComponent(uname)}/role`, {
        role: nextRole,
      });
      setAccounts((prev) =>
        prev.map((acc) => (acc.uname === uname ? { ...acc, role: nextRole } : acc))
      );
      toast.success(`Updated @${uname} role to ${nextRole.toUpperCase()}`);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Could not update role');
    }
  };

  const handleMerchantStatusChange = async (uname, merchantStatus) => {
    try {
      await axiosInstance.put(`/register/admin/merchants/${encodeURIComponent(uname)}/status`, {
        merchantStatus,
      });
      setAccounts((prev) =>
        prev.map((acc) => (acc.uname === uname ? { ...acc, merchantStatus } : acc))
      );
      toast.success(`Merchant @${uname} marked ${merchantStatus}`);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Could not update merchant status');
    }
  };

  const handleDeleteAccount = async (uname) => {
    if (!window.confirm(`Delete account "@${uname}" permanently?`)) return;
    try {
      await axiosInstance.delete(`/register/admin/users/${encodeURIComponent(uname)}`);
      setAccounts((prev) => prev.filter((acc) => acc.uname !== uname));
      toast.success(`Removed account @${uname}`);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Could not delete account');
    }
  };

  const handleLogout = async () => {
    try {
      if (localStorage.getItem('token')) {
        await axiosInstance.post('/register/logout');
      }
    } catch {
      // Clear local session regardless
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('role');
    toast('Signed out of Admin Command');
    navigate('/admin/login');
  };

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => (o.orderStatus || o.order_status || '').toUpperCase() !== 'CANCELLED')
        .reduce((sum, o) => sum + Number(o.totalPrice ?? o.total_price ?? o.grandTotal ?? 0), 0),
    [orders]
  );

  const awaitingPickupCount = useMemo(
    () =>
      orders.filter((o) => {
        const st = (o.orderStatus || o.order_status || '').toUpperCase();
        const d = (o.driverUname || o.driver_uname || '').trim();
        return st === 'READY_FOR_PICKUP' || (st === 'OUT_FOR_DELIVERY' && !d);
      }).length,
    [orders]
  );

  const activeCouponsCount = useMemo(
    () =>
      coupons.filter((c) => {
        const expired = c.expiryDate && new Date(c.expiryDate) < new Date();
        return c.active && !expired;
      }).length,
    [coupons]
  );

  const roleCounts = useMemo(() => {
    const counts = { ALL: accounts.length, user: 0, merchant: 0, driver: 0, admin: 0 };
    for (const acc of accounts) {
      const r = (acc.role || 'user').toLowerCase();
      counts[r] = (counts[r] || 0) + 1;
    }
    return counts;
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      const r = (acc.role || 'user').toLowerCase();
      const matchesRole = roleFilter === 'ALL' || r === roleFilter;
      const matchesQuery =
        !q ||
        (acc.uname || '').toLowerCase().includes(q) ||
        (acc.nm || '').toLowerCase().includes(q) ||
        (acc.email || '').toLowerCase().includes(q) ||
        (acc.phno || '').toLowerCase().includes(q) ||
        (acc.restaurantName || '').toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [accounts, roleFilter, search]);

  return (
    <div
      className="min-h-screen bg-[#fff8ef] text-[#1e1b15] flex flex-col antialiased selection:bg-[#C20019] selection:text-white"
      style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
    >
      {/* FIXED EDITORIAL HEADER */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#fff8ef]/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#eee7dc]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 cursor-pointer" onClick={() => navigate('/')}>
            <BrandLogo size="md" />
            <span className="hidden sm:inline-block font-mono text-[11px] uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#C20019]/10 border border-[#C20019]/20 text-[#950010] font-bold">
              Admin Command
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadOverview}
              className="px-3.5 py-2 rounded-xl bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#191816] font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition"
            >
              <span className="material-symbols-outlined text-[16px]">sync</span>
              <span className="hidden sm:inline">Sync Platform</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-3.5 py-2 rounded-xl bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#5d3f3d] font-mono text-xs font-bold uppercase tracking-wider hidden md:flex items-center gap-1.5 cursor-pointer transition"
            >
              <span className="material-symbols-outlined text-[16px]">open_in_new</span>
              <span>Live Storefront</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsProfileOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#faf3e8] border border-[#eee7dc] hover:bg-[#f4ede2] cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-[#191816] text-white flex items-center justify-center font-mono text-xs font-bold">
                  {currentUser.slice(0, 2).toUpperCase()}
                </div>
                <span className="hidden md:inline font-mono text-xs font-semibold text-[#191816]">
                  {currentUser}
                </span>
                <span className="material-symbols-outlined text-base text-[#5d3f3d]">expand_more</span>
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-[#eee7dc] rounded-2xl shadow-lg py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#eee7dc]">
                    <div className="text-xs font-bold text-[#191816]">@{currentUser}</div>
                    <div className="text-[11px] font-mono text-[#950010] uppercase font-bold">
                      Platform Administrator
                    </div>
                  </div>
                  {[
                    { label: 'Site Banners & Restaurants', icon: 'photo_library', path: '/admin/site-content' },
                    { label: 'All Dishes & Kitchens', icon: 'restaurant_menu', path: '/merchant/dashboard' },
                    { label: 'Order Ledger', icon: 'receipt_long', path: '/adminorderdtls' },
                    { label: 'Promo Coupons', icon: 'confirmation_number', path: '/admin/coupons' },
                    { label: 'Fleet Dispatch', icon: 'two_wheeler', path: '/driver/dashboard' },
                  ].map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        setIsProfileOpen(false);
                        navigate(item.path);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-[#191816] hover:bg-[#faf3e8] flex items-center gap-2 cursor-pointer bg-transparent border-0"
                    >
                      <span className="material-symbols-outlined text-base text-[#5d3f3d]">{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  ))}
                  <div className="border-t border-[#eee7dc] my-1" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs font-bold text-[#C20019] hover:bg-[#ffdad6]/40 flex items-center gap-2 cursor-pointer bg-transparent border-0"
                  >
                    <span className="material-symbols-outlined text-base">logout</span>
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-28 pb-16 flex-1 space-y-8">
        {/* HERO WELCOME BANNER */}
        <section className="bg-white rounded-3xl border border-[#eee7dc] p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] uppercase tracking-widest text-[#C20019] font-bold">
              Zayka Platform Governance
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#191816] tracking-tight">
              Welcome back, {currentUser}
            </h1>
            <p className="text-xs sm:text-sm text-[#5d3f3d]">
              Central command for site branding, restaurant menus, order dispatch, vouchers, and user roles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/admin/site-content')}
              className="px-4 py-2.5 rounded-xl bg-[#C20019] hover:bg-[#950010] text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer border-0 shadow-sm transition"
            >
              <span className="material-symbols-outlined text-[16px]">photo_library</span>
              <span>Edit Site Content</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/adminorderdtls')}
              className="px-4 py-2.5 rounded-xl bg-[#191816] hover:bg-black text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer border-0 transition"
            >
              <span className="material-symbols-outlined text-[16px]">receipt_long</span>
              <span>Order Ledger</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/coupons')}
              className="px-4 py-2.5 rounded-xl bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#191816] font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition"
            >
              <span className="material-symbols-outlined text-[16px] text-[#C20019]">confirmation_number</span>
              <span>Coupons</span>
            </button>
          </div>
        </section>

        {/* PLATFORM KPI CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#70675E]">
                Platform Revenue
              </span>
              <div
                className="text-2xl font-bold text-[#3f4b35] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                ₹{Math.round(totalRevenue).toLocaleString('en-IN')}
              </div>
              <span className="text-[11px] text-[#70675E]">Verified sales</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#d9e7c9]/70 flex items-center justify-center text-[#3f4b35]">
              <span className="material-symbols-outlined text-xl">payments</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#70675E]">
                Order Lines
              </span>
              <div
                className="text-2xl font-bold text-[#191816] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {orders.length}
              </div>
              <span className="text-[11px] text-[#C20019] font-medium">
                {awaitingPickupCount} awaiting pickup
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#C20019]/10 flex items-center justify-center text-[#C20019]">
              <span className="material-symbols-outlined text-xl">local_shipping</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#70675E]">
                Catalog Footprint
              </span>
              <div
                className="text-2xl font-bold text-[#191816] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {restaurants.length} <span className="text-sm font-normal text-[#70675E]">/ {foods.length}</span>
              </div>
              <span className="text-[11px] text-[#70675E]">Kitchens / dishes</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#faf3e8] border border-[#eee7dc] flex items-center justify-center text-[#950010]">
              <span className="material-symbols-outlined text-xl">storefront</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#70675E]">
                Accounts &amp; Fleet
              </span>
              <div
                className="text-2xl font-bold text-[#191816] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {accounts.length}
              </div>
              <span className="text-[11px] text-[#70675E]">
                {roleCounts.merchant} kitchens · {roleCounts.driver} couriers
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#faf3e8] border border-[#eee7dc] flex items-center justify-center text-[#5d3f3d]">
              <span className="material-symbols-outlined text-xl">group</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#70675E]">
                Active Coupons
              </span>
              <div
                className="text-2xl font-bold text-[#C20019] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {activeCouponsCount}{' '}
                <span className="text-sm font-normal text-[#70675E]">/ {coupons.length}</span>
              </div>
              <span className="text-[11px] text-[#70675E]">Promotions live</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#faf3e8] border border-[#eee7dc] flex items-center justify-center text-[#C20019]">
              <span className="material-symbols-outlined text-xl">confirmation_number</span>
            </div>
          </div>
        </section>

        {/* PORTAL MODULES GRID */}
        <section className="space-y-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-[#70675E] font-bold">
              Command Modules
            </span>
            <h2 className="text-xl font-serif font-bold text-[#191816] mt-0.5">
              Workspaces &amp; Controls
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULE_CARDS.map((card) => (
              <article
                key={card.id}
                className="bg-white rounded-2xl border border-[#eee7dc] p-6 shadow-sm flex flex-col justify-between gap-4 hover:border-[#C20019]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-[#950010] font-bold px-2.5 py-1 rounded-full bg-[#faf3e8] border border-[#eee7dc]">
                      {card.eyebrow}
                    </span>
                    <span className="material-symbols-outlined text-2xl text-[#C20019]">{card.icon}</span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#191816]">{card.title}</h3>
                  <p className="text-xs text-[#5d3f3d] leading-relaxed">{card.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(card.path)}
                  className="w-full py-2.5 rounded-xl bg-[#faf3e8] hover:bg-[#191816] text-[#191816] hover:text-white border border-[#eee7dc] font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <span>{card.cta}</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* PLATFORM USER, MERCHANT & DRIVER DIRECTORY */}
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-widest text-[#C20019] font-bold">
                Access &amp; Onboarding Registry
              </span>
              <h2 className="text-xl font-serif font-bold text-[#191816] mt-0.5">
                Users, Merchants &amp; Delivery Partners
              </h2>
            </div>

            <div className="relative w-full md:w-80 flex items-center">
              <span className="material-symbols-outlined text-[18px] text-[#70675E] absolute left-3.5 pointer-events-none">
                search
              </span>
              <input
                type="text"
                placeholder="Search user, kitchen, email, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#eee7dc] focus:border-[#191816] text-sm text-[#191816] outline-none transition"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: `All (${roleCounts.ALL})` },
              { id: 'user', label: `Customers (${roleCounts.user})` },
              { id: 'merchant', label: `Merchants (${roleCounts.merchant})` },
              { id: 'driver', label: `Drivers (${roleCounts.driver})` },
              { id: 'admin', label: `Admins (${roleCounts.admin})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer transition border ${
                  roleFilter === tab.id
                    ? 'bg-[#191816] text-white border-[#191816]'
                    : 'bg-white text-[#5d3f3d] border-[#eee7dc] hover:bg-[#faf3e8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="bg-white rounded-3xl border border-[#eee7dc] p-12 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-[#C20019] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="font-mono text-xs uppercase text-[#70675E]">Syncing account directory...</p>
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#eee7dc] p-12 text-center space-y-2">
              <span className="material-symbols-outlined text-4xl text-[#B8B3A8]">person_off</span>
              <h3 className="font-serif text-lg font-bold text-[#191816]">No Accounts Match Filter</h3>
            </div>
          ) : !isMobile ? (
            <div className="bg-white rounded-3xl border border-[#eee7dc] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#faf3e8] border-b border-[#eee7dc] font-mono text-[11px] uppercase tracking-wider text-[#5d3f3d]">
                      <th className="px-5 py-3.5">Account</th>
                      <th className="px-5 py-3.5">Contact</th>
                      <th className="px-5 py-3.5">Kitchen / FSSAI</th>
                      <th className="px-5 py-3.5">Role</th>
                      <th className="px-5 py-3.5">Approval</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eee7dc]">
                    {filteredAccounts.map((acc) => {
                      const rLower = (acc.role || 'user').toLowerCase();
                      const roleMeta = ROLE_META[rLower] || ROLE_OPTIONS[0];
                      const isSelf = acc.uname === currentUser;

                      return (
                        <tr key={acc.uname} className="hover:bg-[#fff8ef]/70 transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-[#191816]">{acc.nm || acc.uname}</div>
                            <div className="font-mono text-xs text-[#70675E]">@{acc.uname}</div>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-[#5d3f3d]">
                            <div>{acc.email || '—'}</div>
                            <div className="font-mono text-[#70675E]">{acc.phno || '—'}</div>
                          </td>
                          <td className="px-5 py-3.5 text-xs">
                            {acc.restaurantName ? (
                              <div>
                                <div className="font-semibold text-[#191816]">{acc.restaurantName}</div>
                                {acc.fssaiNumber && (
                                  <div className="font-mono text-[11px] text-[#70675E]">FSSAI: {acc.fssaiNumber}</div>
                                )}
                              </div>
                            ) : (
                              <span className="font-mono text-[#B8B3A8]">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <select
                              aria-label={`Role for ${acc.uname}`}
                              disabled={isSelf}
                              value={rLower}
                              onChange={(e) => handleRoleChange(acc.uname, e.target.value)}
                              className={`px-3 py-1.5 rounded-xl font-mono text-[11px] font-bold uppercase border cursor-pointer disabled:opacity-70 ${roleMeta.badge}`}
                            >
                              {ROLE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value} className="bg-white text-[#191816]">
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-5 py-3.5">
                            {rLower === 'merchant' ? (
                              <select
                                aria-label={`Merchant status for ${acc.uname}`}
                                value={acc.merchantStatus || 'SUBMITTED'}
                                onChange={(e) => handleMerchantStatusChange(acc.uname, e.target.value)}
                                className="px-2.5 py-1.5 rounded-xl font-mono text-[11px] font-bold uppercase bg-[#faf3e8] border border-[#eee7dc] text-[#191816] cursor-pointer"
                              >
                                {MERCHANT_STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st}>
                                    {st.replace(/_/g, ' ')}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="font-mono text-[11px] text-[#B8B3A8]">Active</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleDeleteAccount(acc.uname)}
                              className="px-3 py-1.5 rounded-lg bg-[#ffdad6] hover:bg-[#ffcbc5] text-[#930010] font-mono text-xs font-bold uppercase cursor-pointer border-0 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              {isSelf ? 'Current' : 'Remove'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAccounts.map((acc) => {
                const rLower = (acc.role || 'user').toLowerCase();
                const roleMeta = ROLE_META[rLower] || ROLE_OPTIONS[0];
                const isSelf = acc.uname === currentUser;

                return (
                  <article
                    key={acc.uname}
                    className="bg-white rounded-2xl border border-[#eee7dc] p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-base text-[#191816]">{acc.nm || acc.uname}</h3>
                        <span className="font-mono text-xs text-[#70675E]">@{acc.uname}</span>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-bold uppercase border ${roleMeta.badge}`}>
                        {roleMeta.label}
                      </span>
                    </div>

                    <div className="bg-[#faf3e8] rounded-xl p-3 border border-[#eee7dc] text-xs space-y-1 text-[#5d3f3d]">
                      <div>{acc.email || 'No email'}</div>
                      <div className="font-mono">{acc.phno || 'No phone'}</div>
                      {acc.restaurantName && (
                        <div className="font-bold text-[#191816]">Kitchen: {acc.restaurantName}</div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label={`Mobile role for ${acc.uname}`}
                        disabled={isSelf}
                        value={rLower}
                        onChange={(e) => handleRoleChange(acc.uname, e.target.value)}
                        className="px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] font-mono text-xs font-bold uppercase text-[#191816]"
                      >
                        {ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleDeleteAccount(acc.uname)}
                        className="px-3 py-2 rounded-xl bg-[#ffdad6] text-[#930010] font-mono text-xs font-bold uppercase border-0 disabled:opacity-40"
                      >
                        {isSelf ? 'Current' : 'Remove'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
