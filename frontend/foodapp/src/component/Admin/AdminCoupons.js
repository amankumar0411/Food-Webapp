import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import BrandLogo from '../common/BrandLogo';

const DEFAULT_FORM = {
  code: '',
  discountType: 'PERCENTAGE',
  discountValue: '',
  minOrderAmount: '',
  maxDiscountAmount: '',
  expiryDate: '',
  usageLimit: '',
  perUserUsageLimit: '1',
  active: true,
};

export default function AdminCoupons() {
  const navigate = useNavigate();
  const role = (localStorage.getItem('role') || 'merchant').toLowerCase();
  const isAdmin = role === 'admin';

  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [formData, setFormData] = useState(DEFAULT_FORM);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fetchCoupons = () => {
    setLoading(true);
    axiosInstance
      .get('/coupons/admin')
      .then((res) => {
        setCoupons(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error('Failed to fetch coupons:', err);
        toast.error('Failed to load discount coupons');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const openCreateModal = () => {
    setEditingCoupon(null);
    setFormData(DEFAULT_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code || '',
      discountType: coupon.discountType || 'PERCENTAGE',
      discountValue: coupon.discountValue || '',
      minOrderAmount: coupon.minOrderAmount || '',
      maxDiscountAmount: coupon.maxDiscountAmount || '',
      expiryDate: coupon.expiryDate ? coupon.expiryDate.substring(0, 16) : '',
      usageLimit: coupon.usageLimit || '',
      perUserUsageLimit: coupon.perUserUsageLimit || '1',
      active: coupon.active !== false,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code || !formData.discountValue) {
      toast.error('Code and discount value are required');
      return;
    }

    const payload = {
      code: formData.code.trim().toUpperCase(),
      discountType: formData.discountType,
      discountValue: Number(formData.discountValue),
      minOrderAmount: formData.minOrderAmount ? Number(formData.minOrderAmount) : 0,
      maxDiscountAmount: formData.maxDiscountAmount ? Number(formData.maxDiscountAmount) : null,
      expiryDate: formData.expiryDate ? `${formData.expiryDate}:00` : null,
      usageLimit: formData.usageLimit ? Number(formData.usageLimit) : null,
      perUserUsageLimit: formData.perUserUsageLimit ? Number(formData.perUserUsageLimit) : 1,
      active: formData.active,
    };

    try {
      if (editingCoupon) {
        await axiosInstance.put(`/coupons/admin/${editingCoupon.id}`, payload);
        toast.success(`Coupon ${payload.code} updated successfully`);
      } else {
        await axiosInstance.post('/coupons/admin', payload);
        toast.success(`Coupon ${payload.code} created successfully`);
      }
      setIsModalOpen(false);
      fetchCoupons();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Operation failed. Please check your inputs.';
      toast.error(errMsg);
    }
  };

  const handleToggle = async (coupon) => {
    try {
      await axiosInstance.put(`/coupons/admin/${coupon.id}/toggle`);
      toast.success(`Coupon ${coupon.code} is now ${coupon.active ? 'inactive' : 'active'}`);
      fetchCoupons();
    } catch {
      toast.error('Failed to toggle coupon status');
    }
  };

  const handleDelete = async (coupon) => {
    if (!window.confirm(`Are you sure you want to permanently delete coupon "${coupon.code}"?`)) {
      return;
    }
    try {
      await axiosInstance.delete(`/coupons/admin/${coupon.id}`);
      toast.success(`Coupon ${coupon.code} deleted`);
      fetchCoupons();
    } catch {
      toast.error('Failed to delete coupon');
    }
  };

  const activeCount = useMemo(
    () =>
      coupons.filter((c) => {
        const expired = c.expiryDate && new Date(c.expiryDate) < new Date();
        return c.active && !expired;
      }).length,
    [coupons]
  );

  const filteredCoupons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return coupons.filter((c) => {
      const expired = c.expiryDate && new Date(c.expiryDate) < new Date();
      const isLive = Boolean(c.active && !expired);
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && isLive) ||
        (statusFilter === 'INACTIVE' && !isLive);
      const matchesQuery =
        !q ||
        (c.code || '').toLowerCase().includes(q) ||
        (c.discountType || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [coupons, search, statusFilter]);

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
              Promo Registry
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/merchant/dashboard')}
              className="px-3.5 py-2 rounded-xl bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#191816] font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition"
            >
              <span className="material-symbols-outlined text-[16px]">storefront</span>
              <span className="hidden sm:inline">Kitchen Terminal</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/adminorderdtls')}
              className="px-3.5 py-2 rounded-xl bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#5d3f3d] font-mono text-xs font-bold uppercase tracking-wider hidden md:flex items-center gap-1.5 cursor-pointer transition"
            >
              <span className="material-symbols-outlined text-[16px]">receipt_long</span>
              <span>Order Ledger</span>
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
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-[#C20019] hover:bg-[#950010] text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer border-0 shadow-sm transition"
            >
              <span className="material-symbols-outlined text-[16px]">add_circle</span>
              <span>Create Voucher</span>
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
              Promotions &amp; Incentives Desk
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#191816] tracking-tight">
              Discount Code Management
            </h1>
            <p className="text-xs sm:text-sm text-[#5d3f3d]">
              Create, toggle, and audit promotional vouchers, percentage caps, and checkout minimum rules.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchCoupons}
            className="px-4 py-2.5 rounded-xl bg-[#191816] hover:bg-black text-white text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer border-0 self-start md:self-auto transition"
          >
            <span className="material-symbols-outlined text-[16px]">sync</span>
            <span>Sync Vouchers</span>
          </button>
        </section>

        {/* KPI CARDS */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">
                Total Coupons
              </span>
              <div
                className="text-3xl font-bold text-[#191816] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {coupons.length}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#faf3e8] border border-[#eee7dc] flex items-center justify-center text-[#950010]">
              <span className="material-symbols-outlined text-xl">confirmation_number</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#3f4b35]">
                Active Now
              </span>
              <div
                className="text-3xl font-bold text-[#3f4b35] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {activeCount}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#d9e7c9]/70 flex items-center justify-center text-[#3f4b35]">
              <span className="material-symbols-outlined text-xl">verified</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">
                Percentage (%)
              </span>
              <div
                className="text-3xl font-bold text-[#C20019] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {coupons.filter((c) => c.discountType === 'PERCENTAGE').length}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#C20019]/10 flex items-center justify-center text-[#C20019]">
              <span className="material-symbols-outlined text-xl">percent</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">
                Flat Cash (₹)
              </span>
              <div
                className="text-3xl font-bold text-[#191816] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {coupons.filter((c) => c.discountType === 'FIXED').length}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#faf3e8] border border-[#eee7dc] flex items-center justify-center text-[#5d3f3d]">
              <span className="material-symbols-outlined text-xl">currency_rupee</span>
            </div>
          </div>
        </section>

        {/* FILTER & SEARCH BAR */}
        <section className="bg-white rounded-3xl border border-[#eee7dc] p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: `All (${coupons.length})` },
              { id: 'ACTIVE', label: `Active (${activeCount})` },
              { id: 'INACTIVE', label: `Disabled / Expired (${coupons.length - activeCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer transition border ${
                  statusFilter === tab.id
                    ? 'bg-[#191816] text-white border-[#191816] shadow-sm'
                    : 'bg-[#faf3e8] text-[#5d3f3d] border-[#eee7dc] hover:bg-[#f4ede2]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72 flex items-center">
            <span className="material-symbols-outlined text-[18px] text-[#70675E] absolute left-3.5 pointer-events-none">
              search
            </span>
            <input
              type="text"
              placeholder="Search voucher code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] focus:border-[#191816] text-sm text-[#191816] outline-none transition"
            />
          </div>
        </section>

        {/* REGISTRY LIST */}
        {loading ? (
          <div className="bg-white rounded-3xl border border-[#eee7dc] p-14 text-center space-y-3 shadow-sm">
            <div className="w-9 h-9 border-4 border-[#C20019] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="font-mono text-xs uppercase tracking-wider text-[#70675E]">
              Loading discount registry...
            </p>
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#eee7dc] p-14 text-center space-y-3 shadow-sm">
            <span className="material-symbols-outlined text-5xl text-[#B8B3A8]">loyalty</span>
            <h3 className="font-serif text-xl font-bold text-[#191816]">
              {coupons.length === 0 ? 'No Discount Codes Created Yet' : 'No Matching Coupons'}
            </h3>
            <p className="text-xs sm:text-sm text-[#70675E]">
              {coupons.length === 0
                ? 'Click "Create Voucher" above to publish your first promotional code.'
                : 'Try adjusting your filter or search query.'}
            </p>
            {coupons.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="px-5 py-2.5 rounded-xl bg-[#C20019] hover:bg-[#950010] text-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer border-0"
              >
                Create First Coupon
              </button>
            )}
          </div>
        ) : !isMobile ? (
          <section className="bg-white rounded-3xl border border-[#eee7dc] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-[#faf3e8] border-b border-[#eee7dc] text-[#5d3f3d] font-mono text-[11px] uppercase tracking-wider font-bold">
                    <th className="px-5 py-3.5">Code</th>
                    <th className="px-5 py-3.5">Benefit</th>
                    <th className="px-5 py-3.5">Min. Order</th>
                    <th className="px-5 py-3.5">Expiry Date</th>
                    <th className="px-5 py-3.5">Redemptions</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee7dc]">
                  {filteredCoupons.map((coupon) => {
                    const isExpired = coupon.expiryDate && new Date(coupon.expiryDate) < new Date();
                    const isLive = Boolean(coupon.active && !isExpired);
                    return (
                      <tr key={coupon.id} className="hover:bg-[#fff8ef]/70 transition-colors">
                        <td className="px-5 py-3.5 font-mono font-bold text-[#950010] text-sm">
                          <span className="px-2.5 py-1 rounded-lg bg-[#faf3e8] border border-[#eee7dc]">
                            {coupon.code}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-medium">
                          {coupon.discountType === 'PERCENTAGE' ? (
                            <span className="px-2.5 py-1 rounded-lg bg-[#C20019]/10 text-[#950010] font-mono text-xs font-bold">
                              {coupon.discountValue}% OFF
                              {coupon.maxDiscountAmount ? ` (Up to ₹${coupon.maxDiscountAmount})` : ''}
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-lg bg-[#d9e7c9] text-[#141e0c] font-mono text-xs font-bold">
                              FLAT ₹{coupon.discountValue} OFF
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[#5d3f3d]">
                          {coupon.minOrderAmount ? `₹${coupon.minOrderAmount}` : 'No minimum'}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[#5d3f3d]">
                          {coupon.expiryDate ? (
                            <span className={isExpired ? 'text-[#C20019] font-bold' : ''}>
                              {new Date(coupon.expiryDate).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                              {isExpired && ' (Expired)'}
                            </span>
                          ) : (
                            'Never'
                          )}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[#5d3f3d]">
                          <span className="font-bold text-[#191816]">{coupon.timesUsed || 0}</span>
                          {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''}
                        </td>
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggle(coupon)}
                            className={`px-3 py-1 rounded-full font-mono text-[10px] font-bold tracking-wider uppercase transition-colors cursor-pointer border ${
                              isLive
                                ? 'bg-[#d9e7c9] text-[#141e0c] border-[#8E9982] hover:bg-[#c8dab4]'
                                : 'bg-[#ffdad6] text-[#930010] border-[#e6bdb9] hover:bg-[#ffcbc5]'
                            }`}
                          >
                            {isLive ? 'Active' : isExpired ? 'Expired' : 'Disabled'}
                          </button>
                        </td>
                        <td className="px-5 py-3.5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(coupon)}
                            className="px-3 py-1.5 bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#191816] rounded-lg font-mono text-xs font-bold uppercase cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(coupon)}
                            className="px-3 py-1.5 bg-[#ffdad6] hover:bg-[#ffcbc5] text-[#930010] rounded-lg font-mono text-xs font-bold uppercase cursor-pointer border-0"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="space-y-4">
            {filteredCoupons.map((coupon) => {
              const isExpired = coupon.expiryDate && new Date(coupon.expiryDate) < new Date();
              const isLive = Boolean(coupon.active && !isExpired);
              return (
                <article
                  key={coupon.id}
                  className="bg-white rounded-2xl border border-[#eee7dc] p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold px-2.5 py-1 rounded-lg bg-[#faf3e8] border border-[#eee7dc] text-[#950010]">
                        {coupon.code}
                      </span>
                      <div className="mt-2 font-mono text-xs font-bold text-[#191816]">
                        {coupon.discountType === 'PERCENTAGE'
                          ? `${coupon.discountValue}% OFF`
                          : `FLAT ₹${coupon.discountValue} OFF`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggle(coupon)}
                      className={`px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase border cursor-pointer ${
                        isLive
                          ? 'bg-[#d9e7c9] text-[#141e0c] border-[#8E9982]'
                          : 'bg-[#ffdad6] text-[#930010] border-[#e6bdb9]'
                      }`}
                    >
                      {isLive ? 'Active' : isExpired ? 'Expired' : 'Disabled'}
                    </button>
                  </div>

                  <div className="bg-[#faf3e8] rounded-xl p-3 border border-[#eee7dc] text-xs font-mono text-[#5d3f3d] space-y-1">
                    <div>Min order: {coupon.minOrderAmount ? `₹${coupon.minOrderAmount}` : 'None'}</div>
                    <div>
                      Redemptions: {coupon.timesUsed || 0}
                      {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(coupon)}
                      className="flex-1 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-[#191816] font-mono text-xs font-bold uppercase cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(coupon)}
                      className="flex-1 py-2 rounded-xl bg-[#ffdad6] text-[#930010] font-mono text-xs font-bold uppercase cursor-pointer border-0"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#191816]/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl border border-[#eee7dc] w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#eee7dc]">
              <h2 className="font-serif text-xl font-bold text-[#191816]">
                {editingCoupon ? `Edit Coupon "${editingCoupon.code}"` : 'Create New Discount Voucher'}
              </h2>
              <button
                type="button"
                aria-label="Close coupon modal"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#faf3e8] hover:bg-[#eee7dc] flex items-center justify-center text-[#5d3f3d] cursor-pointer border-0"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-mono font-bold text-[#5d3f3d] mb-1 uppercase tracking-wider">
                  Voucher Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ZAYKA50"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] focus:outline-none focus:border-[#191816] font-mono font-bold text-sm text-[#191816]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono font-bold text-[#5d3f3d] mb-1 uppercase tracking-wider">
                    Discount Type *
                  </label>
                  <select
                    value={formData.discountType}
                    onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] focus:outline-none focus:border-[#191816] font-semibold text-[#191816]"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Flat Cash (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono font-bold text-[#5d3f3d] mb-1 uppercase tracking-wider">
                    {formData.discountType === 'PERCENTAGE' ? 'Discount (%) *' : 'Flat Discount (₹) *'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder={formData.discountType === 'PERCENTAGE' ? 'e.g. 20' : 'e.g. 100'}
                    value={formData.discountValue}
                    onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] focus:outline-none focus:border-[#191816] text-[#191816]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono font-bold text-[#5d3f3d] mb-1 uppercase tracking-wider">
                    Min Order (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 200"
                    value={formData.minOrderAmount}
                    onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] focus:outline-none focus:border-[#191816] text-[#191816]"
                  />
                </div>

                {formData.discountType === 'PERCENTAGE' && (
                  <div>
                    <label className="block font-mono font-bold text-[#5d3f3d] mb-1 uppercase tracking-wider">
                      Max Cap (₹)
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 150"
                      value={formData.maxDiscountAmount}
                      onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] focus:outline-none focus:border-[#191816] text-[#191816]"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono font-bold text-[#5d3f3d] mb-1 uppercase tracking-wider">
                    Expiry Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] focus:outline-none focus:border-[#191816] text-[#191816]"
                  />
                </div>

                <div>
                  <label className="block font-mono font-bold text-[#5d3f3d] mb-1 uppercase tracking-wider">
                    Total Usage Limit
                  </label>
                  <input
                    type="number"
                    placeholder="Unlimited if blank"
                    value={formData.usageLimit}
                    onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] focus:outline-none focus:border-[#191816] text-[#191816]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="couponActiveToggle"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-4 h-4 accent-[#C20019] rounded cursor-pointer"
                />
                <label htmlFor="couponActiveToggle" className="font-semibold text-[#191816] cursor-pointer">
                  Activate this discount code immediately
                </label>
              </div>

              <div className="pt-4 border-t border-[#eee7dc] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#191816] rounded-xl font-mono font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#C20019] hover:bg-[#950010] text-white rounded-xl font-mono font-bold uppercase tracking-wider shadow-sm cursor-pointer border-0"
                >
                  {editingCoupon ? 'Save Changes' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
