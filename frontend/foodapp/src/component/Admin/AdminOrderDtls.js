import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import BrandLogo from '../common/BrandLogo';

const POLL_INTERVAL = 15000;

const STATUS_OPTIONS = [
  { value: 'PAID', label: 'Paid', badgeClass: 'bg-[#faf3e8] text-[#5d3f3d] border-[#e6dcd0]' },
  { value: 'PREPARING', label: 'Preparing', badgeClass: 'bg-[#fef3c7] text-[#92400e] border-[#f5d08a]' },
  { value: 'READY_FOR_PICKUP', label: 'Awaiting Courier Pickup', badgeClass: 'bg-[#d9e7c9] text-[#141e0c] border-[#8E9982]' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', badgeClass: 'bg-[#191816] text-white border-[#191816]' },
  { value: 'DELIVERED', label: 'Delivered', badgeClass: 'bg-[#d9e7c9] text-[#3f4b35] border-[#3f4b35]/40' },
  { value: 'CANCELLED', label: 'Cancelled', badgeClass: 'bg-[#ffdad6] text-[#930010] border-[#e6bdb9]' },
];

const STATUS_META = STATUS_OPTIONS.reduce((acc, opt) => {
  acc[opt.value] = opt;
  return acc;
}, {});

// Safely convert LocalDateTime — Spring may serialize as string OR as [y,m,d,h,min,s] array
function safeDate(val) {
  if (!val) return null;
  if (typeof val === 'string') return new Date(val);
  if (Array.isArray(val)) {
    const [y, mo, d, h = 0, mi = 0, s = 0] = val;
    return new Date(y, mo - 1, d, h, mi, s);
  }
  return new Date(val);
}

function normalizeRow(r) {
  const id = r.id || r.ID;
  const unitPrice = r.unitPrice ?? r.unit_price ?? r.UNIT_PRICE;
  const totalPrice = r.totalPrice ?? r.total_price ?? r.TOTAL_PRICE;
  const grandTotal = r.grandTotal ?? r.grand_total ?? r.GRAND_TOTAL;
  const paymentDate = r.paymentDate || r.payment_date || r.PAYMENT_DATE;
  const uname = r.uname || r.UNAME || 'Guest';
  const fname = r.fname || r.FNAME || 'Dish';
  const qty = r.qty || r.QTY || 1;
  const deliveryAddress = r.deliveryAddress || r.delivery_address || 'Standard Delivery';
  const phoneNumber = r.phoneNumber || r.phone_number || '';
  const paymentMethod = r.paymentMethod || r.payment_method || 'Online';
  const orderStatus = (r.orderStatus || r.order_status || r.paymentStatus || 'PAID').toUpperCase();
  const driverUname = (r.driverUname || r.driver_uname || '').trim();

  return {
    id,
    unitPrice,
    totalPrice,
    grandTotal,
    paymentDate,
    uname,
    fname,
    qty,
    deliveryAddress,
    phoneNumber,
    paymentMethod,
    orderStatus,
    driverUname,
  };
}

function AdminOrderDtls() {
  const navigate = useNavigate();
  const role = (localStorage.getItem('role') || 'merchant').toLowerCase();
  const isAdmin = role === 'admin';

  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [search, setSearch] = useState('');
  const [filterUser, setFilterUser] = useState('All');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [newIds, setNewIds] = useState(new Set());
  const prevIds = useRef(new Set());
  const timerRef = useRef(null);

  const fetchRecords = useCallback((silent = false) => {
    axiosInstance
      .get('/order-dtls/all')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : [];
        const incoming = new Set(data.map((r) => r.id || r.ID));
        const brandNew = new Set([...incoming].filter((id) => !prevIds.current.has(id)));
        if (brandNew.size > 0 && prevIds.current.size > 0) {
          setNewIds(brandNew);
          setTimeout(() => setNewIds(new Set()), 4000);
        }
        prevIds.current = incoming;
        setRecords(data);
        setError(null);
        setLastUpdated(new Date());
        if (!silent) setLoading(false);
      })
      .catch((err) => {
        const status = err?.response?.status;
        const msg =
          status === 401
            ? 'Session expired — please log in again.'
            : status === 403
            ? 'Access denied.'
            : status === 500
            ? 'Server error (500) — check backend logs.'
            : `Failed to load order details (${status || 'network error'}).`;
        setError(msg);
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    fetchRecords(false);
    timerRef.current = setInterval(() => fetchRecords(true), POLL_INTERVAL);
    return () => clearInterval(timerRef.current);
  }, [fetchRecords]);

  const normalizedRecords = useMemo(() => records.map(normalizeRow), [records]);

  const uniqueUsers = useMemo(
    () => ['All', ...new Set(normalizedRecords.map((r) => r.uname).filter(Boolean))],
    [normalizedRecords]
  );

  const statusCounts = useMemo(() => {
    const counts = { ALL: normalizedRecords.length };
    for (const opt of STATUS_OPTIONS) counts[opt.value] = 0;
    for (const row of normalizedRecords) {
      counts[row.orderStatus] = (counts[row.orderStatus] || 0) + 1;
    }
    return counts;
  }, [normalizedRecords]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return normalizedRecords.filter((row) => {
      const matchUser = filterUser === 'All' || row.uname === filterUser;
      const matchStatus = statusFilter === 'ALL' || row.orderStatus === statusFilter;
      const matchSearch =
        !q ||
        String(row.id || '').includes(q) ||
        row.fname.toLowerCase().includes(q) ||
        row.uname.toLowerCase().includes(q) ||
        row.phoneNumber.toLowerCase().includes(q) ||
        row.driverUname.toLowerCase().includes(q);
      return matchUser && matchStatus && matchSearch;
    });
  }, [normalizedRecords, filterUser, statusFilter, search]);

  const totalRevenue = useMemo(
    () =>
      normalizedRecords
        .filter((r) => r.orderStatus !== 'CANCELLED')
        .reduce((s, r) => s + Number(r.totalPrice ?? r.grandTotal ?? 0), 0),
    [normalizedRecords]
  );

  const filteredRevenue = useMemo(
    () => filtered.reduce((s, r) => s + Number(r.totalPrice ?? 0), 0),
    [filtered]
  );

  const todayCount = useMemo(() => {
    const todayStr = new Date().toDateString();
    return normalizedRecords.filter((r) => {
      const d = safeDate(r.paymentDate);
      return d && d.toDateString() === todayStr;
    }).length;
  }, [normalizedRecords]);

  const uniquePayments = useMemo(
    () =>
      new Set(
        normalizedRecords.map((r) => {
          const d = safeDate(r.paymentDate);
          return `${r.uname}_${d ? d.toISOString().substring(0, 16) : ''}`;
        })
      ).size,
    [normalizedRecords]
  );

  const updateStatus = (id, newStatus) => {
    axiosInstance
      .put(`/order-dtls/status/${id}`, { orderStatus: newStatus })
      .then(() => {
        setRecords((prev) =>
          prev.map((r) =>
            (r.id || r.ID) === id ? { ...r, orderStatus: newStatus, order_status: newStatus } : r
          )
        );
        const label = STATUS_META[newStatus]?.label || newStatus;
        toast.success(`Order #${id} updated to ${label}`);
      })
      .catch((err) => {
        toast.error(err?.response?.data?.error || 'Failed to update order status');
      });
  };

  const hasActiveFilters = statusFilter !== 'ALL' || filterUser !== 'All' || search.trim() !== '';

  const resetFilters = () => {
    setStatusFilter('ALL');
    setFilterUser('All');
    setSearch('');
  };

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
            <span className="hidden sm:inline-block font-mono text-[11px] uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#faf3e8] border border-[#eee7dc] text-[#950010] font-bold">
              Order Ledger
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {lastUpdated && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#d9e7c9] text-[#141e0c] font-mono text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-[#3f4b35] animate-pulse" />
                Synced {lastUpdated.toLocaleTimeString('en-IN')}
              </span>
            )}

            <button
              type="button"
              onClick={() => navigate('/merchant/dashboard')}
              className="px-3.5 py-2 rounded-xl bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#191816] font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition"
            >
              <span className="material-symbols-outlined text-[16px]">storefront</span>
              <span className="hidden sm:inline">Kitchen Terminal</span>
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="px-3.5 py-2 rounded-xl bg-[#C20019]/10 hover:bg-[#C20019]/20 border border-[#C20019]/20 text-[#950010] font-mono text-xs font-bold uppercase tracking-wider hidden lg:flex items-center gap-1.5 cursor-pointer transition"
                >
                  <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
                  <span>Admin Hub</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/site-content')}
                  className="px-3.5 py-2 rounded-xl bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#5d3f3d] font-mono text-xs font-bold uppercase tracking-wider hidden lg:flex items-center gap-1.5 cursor-pointer transition"
                >
                  <span className="material-symbols-outlined text-[16px]">tune</span>
                  <span>Site Admin</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => fetchRecords(false)}
              className="px-3.5 py-2 rounded-xl bg-[#191816] hover:bg-black text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer border-0 transition"
            >
              <span className="material-symbols-outlined text-[16px]">sync</span>
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-28 pb-16 flex-1 space-y-7">
        {/* HERO BANNER */}
        <section className="bg-white rounded-3xl border border-[#eee7dc] p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] uppercase tracking-widest text-[#C20019] font-bold">
              Zayka Dispatch &amp; Billing Registry
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#191816] tracking-tight">
              Merchant Order Management
            </h1>
            <p className="text-xs sm:text-sm text-[#5d3f3d]">
              Manage order preparation, awaiting courier pickups, live transit assignments, and verified revenue.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/admin/coupons')}
              className="px-4 py-2.5 rounded-xl bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-xs font-mono font-bold uppercase tracking-wider text-[#191816] flex items-center gap-1.5 cursor-pointer transition"
            >
              <span className="material-symbols-outlined text-[16px] text-[#C20019]">confirmation_number</span>
              <span>Manage Coupons</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl bg-[#C20019] hover:bg-[#950010] text-white text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer border-0 shadow-sm transition"
            >
              <span className="material-symbols-outlined text-[16px]">print</span>
              <span>Print Ledger</span>
            </button>
          </div>
        </section>

        {/* KPI CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">
                Total Line Items
              </span>
              <div
                className="text-3xl font-bold text-[#191816] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {normalizedRecords.length}
              </div>
              <span className="text-xs text-[#70675E]">Recorded order lines</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#faf3e8] border border-[#eee7dc] flex items-center justify-center text-[#950010]">
              <span className="material-symbols-outlined text-2xl">receipt_long</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">
                Today&apos;s Orders
              </span>
              <div
                className="text-3xl font-bold text-[#C20019] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {todayCount}
              </div>
              <span className="text-xs text-[#70675E]">Active today</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#C20019]/10 flex items-center justify-center text-[#C20019]">
              <span className="material-symbols-outlined text-2xl">today</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">
                Transactions
              </span>
              <div
                className="text-3xl font-bold text-[#191816] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {uniquePayments}
              </div>
              <span className="text-xs text-[#70675E]">Checkout sessions</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#faf3e8] border border-[#eee7dc] flex items-center justify-center text-[#5d3f3d]">
              <span className="material-symbols-outlined text-2xl">point_of_sale</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">
                Total Revenue
              </span>
              <div
                className="text-3xl font-bold text-[#3f4b35] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                ₹{Math.round(totalRevenue).toLocaleString('en-IN')}
              </div>
              <span className="text-xs text-[#3f4b35] font-medium">Excludes cancelled orders</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#d9e7c9]/70 flex items-center justify-center text-[#3f4b35]">
              <span className="material-symbols-outlined text-2xl">payments</span>
            </div>
          </div>
        </section>

        {/* FILTER BAR & STATUS TABS */}
        <section className="bg-white rounded-3xl border border-[#eee7dc] p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { value: 'ALL', label: `All (${statusCounts.ALL})` },
              ...STATUS_OPTIONS.map((opt) => ({
                value: opt.value,
                label: `${opt.label} (${statusCounts[opt.value] || 0})`,
              })),
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3.5 py-2 rounded-xl font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer transition border ${
                  statusFilter === tab.value
                    ? 'bg-[#191816] text-white border-[#191816] shadow-sm'
                    : 'bg-[#faf3e8] text-[#5d3f3d] border-[#eee7dc] hover:bg-[#f4ede2]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 flex items-center">
              <span className="material-symbols-outlined text-[18px] text-[#70675E] absolute left-3.5 pointer-events-none">
                search
              </span>
              <input
                type="text"
                placeholder="Search by order #, food name, customer, phone, or courier..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] focus:border-[#191816] text-sm text-[#191816] outline-none transition"
              />
            </div>

            <select
              aria-label="Filter by customer"
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm font-medium text-[#191816] outline-none cursor-pointer"
            >
              {uniqueUsers.map((u) => (
                <option key={u} value={u}>
                  {u === 'All' ? 'All Customers' : u}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2.5 rounded-xl bg-[#ffdad6] text-[#930010] font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer border-0"
              >
                <span className="material-symbols-outlined text-[15px]">close</span>
                <span>Reset</span>
              </button>
            )}
          </div>
        </section>

        {/* DATA STATES & LEDGER */}
        {loading ? (
          <div className="bg-white rounded-3xl border border-[#eee7dc] p-14 text-center space-y-3 shadow-sm">
            <div className="w-9 h-9 border-4 border-[#C20019] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="font-mono text-xs uppercase tracking-wider text-[#70675E]">
              Loading order ledger...
            </p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-3xl border border-[#e6bdb9] p-12 text-center space-y-3 shadow-sm">
            <span className="material-symbols-outlined text-5xl text-[#C20019]">error_outline</span>
            <h3 className="font-serif text-xl font-bold text-[#191816]">Could not load order details</h3>
            <p className="text-sm text-[#70675E] max-w-md mx-auto">{error}</p>
            <button
              type="button"
              onClick={() => fetchRecords(false)}
              className="px-6 py-2.5 rounded-xl bg-[#C20019] hover:bg-[#950010] text-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer border-0"
            >
              Retry Sync
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#eee7dc] p-14 text-center space-y-3 shadow-sm">
            <span className="material-symbols-outlined text-5xl text-[#B8B3A8]">receipt_long</span>
            <h3 className="font-serif text-xl font-bold text-[#191816]">
              {hasActiveFilters ? 'No matching orders found' : 'No paid orders yet'}
            </h3>
            <p className="text-sm text-[#70675E]">
              {hasActiveFilters
                ? 'Try clearing your search or status filter.'
                : 'Order details will appear here automatically once customers complete checkout.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-xl bg-[#191816] text-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer border-0"
              >
                Show All Orders
              </button>
            )}
          </div>
        ) : !isMobile ? (
            /* DESKTOP TABLE */
            <section className="bg-white rounded-3xl border border-[#eee7dc] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#faf3e8] border-b border-[#eee7dc]">
                      {[
                        'Order',
                        'Customer',
                        'Item',
                        'Qty & Price',
                        'Total',
                        'Delivery Address',
                        'Payment & Courier',
                        'Order Status Action',
                        'Ordered At',
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-3.5 text-left font-mono text-[11px] font-bold uppercase tracking-wider text-[#5d3f3d] whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eee7dc]">
                    {filtered.map((row, idx) => {
                      const isNew = newIds.has(row.id);
                      const statusMeta = STATUS_META[row.orderStatus] || STATUS_OPTIONS[0];
                      const formattedDate = safeDate(row.paymentDate);

                      return (
                        <tr
                          key={row.id || idx}
                          className={`transition-colors ${
                            isNew ? 'bg-[#d9e7c9]/35' : 'hover:bg-[#fff8ef]/70'
                          }`}
                        >
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#faf3e8] border border-[#eee7dc] text-[#950010]">
                              #{row.id}
                            </span>
                            {isNew && (
                              <span className="ml-1.5 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#3f4b35] text-white uppercase">
                                NEW
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3.5">
                            <div className="font-bold text-[#191816]">{row.uname}</div>
                            {row.phoneNumber ? (
                              <a
                                href={`tel:${row.phoneNumber}`}
                                className="inline-flex items-center gap-1 text-xs font-mono text-[#70675E] hover:text-[#C20019] no-underline mt-0.5"
                              >
                                <span className="material-symbols-outlined text-[13px]">call</span>
                                <span>{row.phoneNumber}</span>
                              </a>
                            ) : (
                              <span className="text-xs font-mono text-[#B8B3A8]">No phone</span>
                            )}
                          </td>

                          <td className="px-4 py-3.5 font-semibold text-[#191816] max-w-[180px]">
                            {row.fname}
                          </td>

                          <td className="px-4 py-3.5 font-mono text-xs text-[#5d3f3d] whitespace-nowrap">
                            ×{row.qty} @ ₹{row.unitPrice != null ? Number(row.unitPrice).toFixed(0) : '—'}
                          </td>

                          <td className="px-4 py-3.5 font-mono font-bold text-[#3f4b35] whitespace-nowrap">
                            ₹
                            {row.totalPrice != null
                              ? Number(row.totalPrice).toFixed(0)
                              : row.grandTotal != null
                              ? Number(row.grandTotal).toFixed(0)
                              : '—'}
                          </td>

                          <td className="px-4 py-3.5 text-xs text-[#5d3f3d] max-w-[220px]">
                            <div className="flex items-start gap-1.5">
                              <span className="material-symbols-outlined text-[15px] text-[#C20019] shrink-0 mt-0.5">
                                location_on
                              </span>
                              <span className="break-words">{row.deliveryAddress}</span>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 space-y-1.5 whitespace-nowrap">
                            <div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#faf3e8] border border-[#eee7dc] text-[#191816] font-mono text-[11px] font-bold">
                                <span className="material-symbols-outlined text-[13px] text-[#3f4b35]">
                                  credit_card
                                </span>
                                {row.paymentMethod}
                              </span>
                            </div>
                            <div className="font-mono text-[11px] text-[#70675E] flex items-center gap-1">
                              <span className="material-symbols-outlined text-[13px]">two_wheeler</span>
                              <span>{row.driverUname ? row.driverUname : 'Unassigned'}</span>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <select
                              aria-label={`Order status for #${row.id}`}
                              value={row.orderStatus}
                              onChange={(e) => updateStatus(row.id, e.target.value)}
                              className={`px-3 py-1.5 rounded-xl font-mono text-[11px] font-bold uppercase tracking-wider border cursor-pointer outline-none ${statusMeta.badgeClass}`}
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value} className="bg-white text-[#191816]">
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="px-4 py-3.5 font-mono text-xs text-[#70675E] whitespace-nowrap">
                            {formattedDate
                              ? formattedDate.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#faf3e8] border-t border-[#eee7dc]">
                      <td
                        colSpan={4}
                        className="px-4 py-3.5 text-right font-mono text-xs font-bold uppercase tracking-wider text-[#5d3f3d]"
                      >
                        Filtered Total ({filtered.length} items):
                      </td>
                      <td
                        className="px-4 py-3.5 font-mono text-base font-bold text-[#3f4b35] whitespace-nowrap"
                        style={{ fontFamily: '"Space Grotesk", sans-serif' }}
                      >
                        ₹{filteredRevenue.toFixed(2)}
                      </td>
                      <td colSpan={4} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
        ) : (
            /* MOBILE CARDS */
            <section className="space-y-4">
              {filtered.map((row, idx) => {
                const statusMeta = STATUS_META[row.orderStatus] || STATUS_OPTIONS[0];
                const formattedDate = safeDate(row.paymentDate);

                return (
                  <article
                    key={row.id || idx}
                    className="bg-white rounded-2xl border border-[#eee7dc] p-5 shadow-sm space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-[#faf3e8] border border-[#eee7dc] text-[#950010]">
                            #{row.id}
                          </span>
                          <span className="font-mono text-[11px] text-[#70675E]">
                            {formattedDate
                              ? formattedDate.toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })
                              : '—'}
                          </span>
                        </div>
                        <h3 className="font-bold text-base text-[#191816] mt-1.5">
                          {row.fname} × {row.qty}
                        </h3>
                      </div>

                      <div className="text-right">
                        <div
                          className="text-lg font-bold text-[#3f4b35]"
                          style={{ fontFamily: '"Space Grotesk", sans-serif' }}
                        >
                          ₹{row.totalPrice != null ? Number(row.totalPrice).toFixed(0) : '—'}
                        </div>
                        <span className="font-mono text-[10px] uppercase text-[#70675E]">
                          {row.paymentMethod}
                        </span>
                      </div>
                    </div>

                    <div className="bg-[#faf3e8] rounded-xl p-3 border border-[#eee7dc] text-xs text-[#5d3f3d] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#191816]">{row.uname}</span>
                        {row.phoneNumber && (
                          <a href={`tel:${row.phoneNumber}`} className="font-mono text-[#C20019] no-underline font-bold">
                            {row.phoneNumber}
                          </a>
                        )}
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="material-symbols-outlined text-[15px] text-[#C20019] shrink-0">
                          location_on
                        </span>
                        <span>{row.deliveryAddress}</span>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1 border-t border-[#eee7dc] font-mono text-[11px]">
                        <span className="material-symbols-outlined text-[14px]">two_wheeler</span>
                        <span>Courier: {row.driverUname || 'Unassigned'}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#70675E] mb-1">
                        Fulfillment Status
                      </label>
                      <select
                        aria-label={`Mobile order status for #${row.id}`}
                        value={row.orderStatus}
                        onChange={(e) => updateStatus(row.id, e.target.value)}
                        className={`w-full px-3 py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider border cursor-pointer outline-none ${statusMeta.badgeClass}`}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value} className="bg-white text-[#191816]">
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </article>
                );
              })}
            </section>
        )}
      </main>
    </div>
  );
}

export default AdminOrderDtls;
