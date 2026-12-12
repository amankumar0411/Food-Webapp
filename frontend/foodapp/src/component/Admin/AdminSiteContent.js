import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import BrandLogo from '../common/BrandLogo';
import { HERO_BANNER, CUISINE_CATEGORIES } from '../Client/homeMedia';

export default function AdminSiteContent() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('banner'); // 'banner' | 'categories' | 'restaurants'
  const [saving, setSaving] = useState(false);

  const [siteForm, setSiteForm] = useState({
    heroBadge: HERO_BANNER.badge,
    heroTitleLine1: HERO_BANNER.titleLine1,
    heroTitleLine2: HERO_BANNER.titleLine2,
    heroSubtitle: HERO_BANNER.subtitle,
    heroImageUrl: HERO_BANNER.imageUrl,
    heroImageAlt: HERO_BANNER.imageAlt,
    cuisineHeading: "What’s on your mind?",
    cuisineSubheading: "Handcrafted picks from your favorite cuisines",
    restaurantsHeading: "Top rated near you",
    restaurantsSubheading: "curated dining partners",
    footerTagline:
      "Botanical editorial dining delivered fresh. We curate premier local kitchens, fine roasters, and artisanal patisseries straight to your doorstep across Bengaluru.",
    categories: CUISINE_CATEGORIES,
  });

  const [restaurants, setRestaurants] = useState([]);
  const [editingRest, setEditingRest] = useState(null); // restaurant form object (existing or new)
  const [isCreatingRest, setIsCreatingRest] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [scRes, rRes] = await Promise.all([
        axiosInstance.get('/api/site-content'),
        axiosInstance.get('/api/restaurants'),
      ]);
      if (scRes.data) {
        setSiteForm((prev) => ({
          ...prev,
          ...scRes.data,
          categories: Array.isArray(scRes.data.categories) && scRes.data.categories.length > 0
            ? scRes.data.categories
            : prev.categories,
        }));
      }
      if (Array.isArray(rRes.data)) {
        setRestaurants(rRes.data);
      }
    } catch (err) {
      toast.error('Failed to load site configuration');
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveSiteContent = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await axiosInstance.put('/api/site-content', siteForm);
      if (res.data) {
        setSiteForm((prev) => ({ ...prev, ...res.data }));
      }
      toast.success('Home banner, content & category images updated live!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save site content (Admin access required)');
    } finally {
      setSaving(false);
    }
  };

  const handleCategoryChange = (idx, field, value) => {
    setSiteForm((prev) => {
      const next = [...prev.categories];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, categories: next };
    });
  };

  const handleAddCategory = () => {
    setSiteForm((prev) => ({
      ...prev,
      categories: [...prev.categories, { slug: 'specials', label: 'New Category', img: HERO_BANNER.imageUrl }],
    }));
  };

  const handleRemoveCategory = (idx) => {
    setSiteForm((prev) => ({
      ...prev,
      categories: prev.categories.filter((_, i) => i !== idx),
    }));
  };

  const openNewRestaurant = () => {
    setIsCreatingRest(true);
    setEditingRest({
      id: '',
      name: '',
      rating: 4.6,
      deliveryTime: '25-30 mins',
      cuisines: '',
      discountBadge: '',
      imageUrl: '',
      location: 'Indiranagar, Bengaluru',
    });
  };

  const openEditRestaurant = (r) => {
    setIsCreatingRest(false);
    setEditingRest({ ...r });
  };

  const handleSaveRestaurant = async (e) => {
    e.preventDefault();
    if (!editingRest?.name?.trim()) {
      toast.error('Restaurant name is required');
      return;
    }
    setSaving(true);
    try {
      if (isCreatingRest) {
        await axiosInstance.post('/api/restaurants', editingRest);
        toast.success(`Added restaurant "${editingRest.name}"`);
      } else {
        await axiosInstance.put(`/api/restaurants/${encodeURIComponent(editingRest.id)}`, editingRest);
        toast.success(`Updated restaurant "${editingRest.name}"`);
      }
      setEditingRest(null);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save restaurant');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRestaurant = async (id, name) => {
    if (!window.confirm(`Delete restaurant "${name}"?`)) return;
    try {
      await axiosInstance.delete(`/api/restaurants/${encodeURIComponent(id)}`);
      toast.success(`Deleted ${name}`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete restaurant');
    }
  };

  return (
    <div className="min-h-screen bg-[#fff8ef] text-[#1e1b15] pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm">
          <div className="flex items-center gap-4">
            <BrandLogo size="md" />
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#950010] font-bold">
                Admin Control Center
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-[#191816]">
                All Site Images, Content &amp; Restaurants
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 rounded-xl bg-[#c20019] hover:bg-[#950010] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Admin Hub
            </button>
            <button
              type="button"
              onClick={() => navigate('/adminorderdtls')}
              className="px-4 py-2 rounded-xl border border-[#e8e1d5] bg-[#faf3e8] hover:bg-[#eee7dc] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Order Ledger
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/coupons')}
              className="px-4 py-2 rounded-xl border border-[#e8e1d5] bg-[#faf3e8] hover:bg-[#eee7dc] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Coupons
            </button>
            <button
              type="button"
              onClick={() => navigate('/merchant/dashboard')}
              className="px-4 py-2 rounded-xl bg-[#191816] hover:bg-black text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Manage All Dishes →
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 rounded-xl border border-[#e8e1d5] bg-[#faf3e8] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              View Live Home
            </button>
          </div>
        </div>

        {/* Section Switch Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'banner', label: 'Hero Banner & Copy' },
            { id: 'categories', label: `Category Circles (${siteForm.categories.length})` },
            { id: 'restaurants', label: `All Restaurants (${restaurants.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer transition ${
                activeSection === tab.id
                  ? 'bg-[#c20019] text-white shadow-sm'
                  : 'bg-white border border-[#eee7dc] text-[#1e1b15] hover:bg-[#faf3e8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: HERO BANNER & TEXT CONTENT */}
        {activeSection === 'banner' && (
          <form onSubmit={handleSaveSiteContent} className="bg-white p-6 rounded-2xl border border-[#eee7dc] shadow-sm space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Hero Badge</label>
                <input
                  type="text"
                  value={siteForm.heroBadge || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, heroBadge: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Hero Image Alt Text</label>
                <input
                  type="text"
                  value={siteForm.heroImageAlt || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, heroImageAlt: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Hero Title Line 1</label>
                <input
                  type="text"
                  value={siteForm.heroTitleLine1 || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, heroTitleLine1: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Hero Title Line 2 (Italic)</label>
                <input
                  type="text"
                  value={siteForm.heroTitleLine2 || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, heroTitleLine2: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Hero Subtitle</label>
                <textarea
                  rows={2}
                  value={siteForm.heroSubtitle || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, heroSubtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-mono font-bold uppercase">Hero Banner Image URL (Desktop &amp; Mobile)</label>
                <div className="flex flex-col sm:flex-row gap-3 items-start">
                  <input
                    type="url"
                    value={siteForm.heroImageUrl || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, heroImageUrl: e.target.value })}
                    className="flex-1 w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                    placeholder="https://..."
                  />
                  {siteForm.heroImageUrl && (
                    <img
                      src={siteForm.heroImageUrl}
                      alt="Hero preview"
                      className="w-32 h-20 rounded-xl object-cover border border-[#eee7dc] shrink-0"
                    />
                  )}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Cuisine Section Heading</label>
                <input
                  type="text"
                  value={siteForm.cuisineHeading || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, cuisineHeading: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Cuisine Section Subheading</label>
                <input
                  type="text"
                  value={siteForm.cuisineSubheading || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, cuisineSubheading: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Restaurants Section Heading</label>
                <input
                  type="text"
                  value={siteForm.restaurantsHeading || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, restaurantsHeading: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Restaurants Section Subheading</label>
                <input
                  type="text"
                  value={siteForm.restaurantsSubheading || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, restaurantsSubheading: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-mono font-bold uppercase">Footer Brand Tagline</label>
                <textarea
                  rows={2}
                  value={siteForm.footerTagline || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, footerTagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-[#c20019] hover:bg-[#950010] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Banner & Site Content'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: CUISINE CATEGORY IMAGES & LABELS */}
        {activeSection === 'categories' && (
          <div className="bg-white p-6 rounded-2xl border border-[#eee7dc] shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">“What’s on your mind?” Category Circles</h2>
                <p className="text-xs text-[#5d3f3d]">
                  Applies automatically to both Desktop and Mobile Home views.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="px-4 py-2 rounded-xl bg-[#faf3e8] border border-[#eee7dc] text-xs font-bold uppercase cursor-pointer"
                >
                  + Add Category
                </button>
                <button
                  type="button"
                  onClick={handleSaveSiteContent}
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#c20019] hover:bg-[#950010] text-white text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Categories'}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {siteForm.categories.map((cat, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-[#faf3e8] border border-[#eee7dc] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-1 flex justify-center">
                    <img
                      src={cat.img || HERO_BANNER.imageUrl}
                      alt={cat.label}
                      className="w-12 h-12 rounded-full object-cover border border-[#e8e1d5]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-mono uppercase text-[#5d3f3d]">Slug</label>
                    <input
                      type="text"
                      value={cat.slug}
                      onChange={(e) => handleCategoryChange(idx, 'slug', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#eee7dc] text-xs font-mono"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-mono uppercase text-[#5d3f3d]">Label</label>
                    <input
                      type="text"
                      value={cat.label}
                      onChange={(e) => handleCategoryChange(idx, 'label', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#eee7dc] text-xs font-semibold"
                    />
                  </div>
                  <div className="md:col-span-6">
                    <label className="text-[10px] font-mono uppercase text-[#5d3f3d]">Image URL</label>
                    <input
                      type="url"
                      value={cat.img}
                      onChange={(e) => handleCategoryChange(idx, 'img', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#eee7dc] text-xs"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(idx)}
                      className="px-2.5 py-1.5 rounded-lg text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: ALL RESTAURANTS */}
        {activeSection === 'restaurants' && (
          <div className="bg-white p-6 rounded-2xl border border-[#eee7dc] shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">All Restaurants &amp; Banners</h2>
                <p className="text-xs text-[#5d3f3d]">Create, update, or delete any restaurant card shown on Home and Menus.</p>
              </div>
              <button
                type="button"
                onClick={openNewRestaurant}
                className="px-4 py-2 rounded-xl bg-[#c20019] hover:bg-[#950010] text-white text-xs font-bold uppercase cursor-pointer"
              >
                + Add Restaurant
              </button>
            </div>

            {editingRest && (
              <form onSubmit={handleSaveRestaurant} className="p-5 rounded-2xl bg-[#faf3e8] border border-[#c20019]/30 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold uppercase">Restaurant Name</label>
                  <input
                    type="text"
                    required
                    value={editingRest.name || ''}
                    onChange={(e) => setEditingRest({ ...editingRest, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#eee7dc] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold uppercase">Slug ID {isCreatingRest ? '(optional)' : ''}</label>
                  <input
                    type="text"
                    disabled={!isCreatingRest}
                    value={editingRest.id || ''}
                    onChange={(e) => setEditingRest({ ...editingRest, id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#eee7dc] text-sm font-mono disabled:opacity-60"
                    placeholder="e.g. toscano"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-mono font-bold uppercase">Restaurant Card / Banner Image URL</label>
                  <div className="flex gap-3 items-center">
                    <input
                      type="url"
                      value={editingRest.imageUrl || ''}
                      onChange={(e) => setEditingRest({ ...editingRest, imageUrl: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#eee7dc] text-sm"
                    />
                    {editingRest.imageUrl && (
                      <img src={editingRest.imageUrl} alt="Preview" className="w-16 h-12 rounded-lg object-cover border" />
                    )}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold uppercase">Cuisines</label>
                  <input
                    type="text"
                    value={editingRest.cuisines || ''}
                    onChange={(e) => setEditingRest({ ...editingRest, cuisines: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#eee7dc] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold uppercase">Promo Badge</label>
                  <input
                    type="text"
                    value={editingRest.discountBadge || ''}
                    onChange={(e) => setEditingRest({ ...editingRest, discountBadge: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#eee7dc] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold uppercase">Delivery Time</label>
                  <input
                    type="text"
                    value={editingRest.deliveryTime || ''}
                    onChange={(e) => setEditingRest({ ...editingRest, deliveryTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#eee7dc] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold uppercase">Location &amp; Rating</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editingRest.location || ''}
                      onChange={(e) => setEditingRest({ ...editingRest, location: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#eee7dc] text-sm"
                    />
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={editingRest.rating ?? 4.6}
                      onChange={(e) => setEditingRest({ ...editingRest, rating: parseFloat(e.target.value) })}
                      className="w-20 px-2 py-2 rounded-xl bg-white border border-[#eee7dc] text-sm"
                    />
                  </div>
                </div>
                <div className="md:col-span-2 flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingRest(null)}
                    className="px-4 py-2 rounded-xl bg-white border border-[#eee7dc] text-xs font-bold uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-[#191816] text-white text-xs font-bold uppercase cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save Restaurant'}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {restaurants.map((r) => (
                <div key={r.id} className="p-4 rounded-xl bg-[#faf3e8] border border-[#eee7dc] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={r.imageUrl || HERO_BANNER.imageUrl}
                      alt={r.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#e8e1d5]"
                    />
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm truncate">{r.name}</h4>
                      <p className="text-xs text-[#5d3f3d] truncate">{r.cuisines}</p>
                      <span className="text-[11px] font-mono text-[#950010]">{r.discountBadge || r.deliveryTime}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditRestaurant(r)}
                      className="px-3 py-1 rounded-lg bg-white border border-[#eee7dc] text-xs font-bold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRestaurant(r.id, r.name)}
                      className="px-3 py-1 rounded-lg text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
