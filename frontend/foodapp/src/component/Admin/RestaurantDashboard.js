import React, { useState, useEffect, useCallback, useMemo } from 'react';
import BrandLogo from '../common/BrandLogo';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';

export default function RestaurantDashboard({ searchQuery: initialSearchQuery = "" }) {
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  // Viewport listener
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Auth & Store Profile State
  const currentUser = localStorage.getItem('user') || 'Chef Marco';
  const merchantRole = localStorage.getItem('role') || 'merchant';
  const isAdmin = merchantRole.toLowerCase() === 'admin';

  // Restaurant profile & image state
  const [myRestaurant, setMyRestaurant] = useState(null);
  const [allRestaurants, setAllRestaurants] = useState([]);
  const [isRestaurantEditorOpen, setIsRestaurantEditorOpen] = useState(false);
  const [restaurantForm, setRestaurantForm] = useState({
    id: '',
    name: localStorage.getItem('restaurantName') || 'Kitchen Store',
    imageUrl: '',
    cuisines: '',
    deliveryTime: '25-30 mins',
    discountBadge: '',
    location: '',
  });
  const restaurantName = myRestaurant?.name || restaurantForm.name || localStorage.getItem('restaurantName') || 'Kitchen Store';

  // Store Operational State
  const [isStoreOnline, setIsStoreOnline] = useState(true);
  const [isRushActive, setIsRushActive] = useState(false);
  const [kotChimeArmed, setKotChimeArmed] = useState(true);

  // KOT Pipeline State
  const [kots, setKots] = useState([]);
  const [activeTab, setActiveTab] = useState('incoming'); // 'incoming' | 'in_prep' | 'ready' | 'past'

  // Food Catalog State
  const [dishes, setDishes] = useState([]);
  const [loadingDishes, setLoadingDishes] = useState(true);
  const [dishSearch, setDishSearch] = useState(initialSearchQuery);
  const [dietaryFilter, setDietaryFilter] = useState('all'); // 'all' | 'veg' | 'non-veg'
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Authoring Drawer State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingDishId, setEditingDishId] = useState(null);
  const [drawerForm, setDrawerForm] = useState({
    name: '',
    category: 'Woodfired Pizza',
    price: '',
    discountPrice: '',
    prepTime: '15',
    portions: '40',
    isVeg: true,
    tags: 'Woodfired,Sourdough',
    imageUrl: '',
    restaurantId: '',
    restaurantName: '',
  });

  // Mobile Bottom Nav Active Tab
  const [mobileNavTab, setMobileNavTab] = useState('live-kot'); // 'live-kot' | 'menu' | 'earnings' | 'store'

  // Profile Menu Dropdown
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  // ─────────────────────────────────────────────────────────────
  // 1. DATA FETCHING: Restaurant, Foods & Orders
  // ─────────────────────────────────────────────────────────────
  const loadRestaurantAndCatalog = useCallback(async () => {
    try {
      setLoadingDishes(true);
      let activeRest = null;

      if (isAdmin) {
        const [allRestRes, foodRes] = await Promise.all([
          axiosInstance.get('/api/restaurants').catch(() => ({ data: [] })),
          axiosInstance.get('/food/fetch'),
        ]);
        const list = Array.isArray(allRestRes.data) ? allRestRes.data : [];
        setAllRestaurants(list);
        activeRest = list[0] || null;
        if (activeRest) {
          setMyRestaurant(activeRest);
          setRestaurantForm({
            id: activeRest.id || '',
            name: activeRest.name || '',
            imageUrl: activeRest.imageUrl || '',
            cuisines: activeRest.cuisines || '',
            deliveryTime: activeRest.deliveryTime || '25-30 mins',
            discountBadge: activeRest.discountBadge || '',
            location: activeRest.location || '',
          });
        }
        const items = Array.isArray(foodRes.data) ? foodRes.data : [];
        setDishes(items.map((item, idx) => ({
          fid: item.fid || `DISH-${idx + 1}`,
          fname: item.fname || 'Artisanal Dish',
          category: item.category || 'Woodfired Pizza',
          price: item.price || 299,
          discountPrice: item.discountPrice || null,
          prepTime: item.prepTime || 15,
          portions: item.portions !== undefined ? item.portions : 35,
          isVeg: item.isVeg !== undefined ? item.isVeg : true,
          inStock: item.inStock !== undefined ? item.inStock : true,
          soldCount: Math.floor(10 + (idx * 7) % 30),
          tags: item.tags || 'Chef Special,Artisanal',
          imageUrl: item.imageUrl || '',
          restaurantId: item.restaurantId || '',
          restaurantName: item.restaurantName || '',
        })));
      } else {
        const mineRes = await axiosInstance.get('/api/restaurants/mine').catch(() => ({ data: null }));
        activeRest = mineRes.data;
        if (activeRest?.id) {
          setMyRestaurant(activeRest);
          setAllRestaurants([activeRest]);
          setRestaurantForm({
            id: activeRest.id,
            name: activeRest.name || '',
            imageUrl: activeRest.imageUrl || '',
            cuisines: activeRest.cuisines || '',
            deliveryTime: activeRest.deliveryTime || '25-30 mins',
            discountBadge: activeRest.discountBadge || '',
            location: activeRest.location || '',
          });
          localStorage.setItem('restaurantName', activeRest.name || '');
          const menuRes = await axiosInstance.get(`/food/restaurant/${encodeURIComponent(activeRest.id)}`);
          const items = Array.isArray(menuRes.data) ? menuRes.data : [];
          setDishes(items.map((item, idx) => ({
            fid: item.fid || `DISH-${idx + 1}`,
            fname: item.fname || 'Artisanal Dish',
            category: item.category || 'Woodfired Pizza',
            price: item.price || 299,
            discountPrice: item.discountPrice || null,
            prepTime: item.prepTime || 15,
            portions: item.portions !== undefined ? item.portions : 35,
            isVeg: item.isVeg !== undefined ? item.isVeg : true,
            inStock: item.inStock !== undefined ? item.inStock : true,
            soldCount: Math.floor(10 + (idx * 7) % 30),
            tags: item.tags || 'Chef Special,Artisanal',
            imageUrl: item.imageUrl || '',
            restaurantId: item.restaurantId || activeRest.id,
            restaurantName: item.restaurantName || activeRest.name,
          })));
        } else {
          setDishes([]);
        }
      }
    } catch (err) {
      console.warn('Could not load catalog:', err);
      setDishes([]);
    } finally {
      setLoadingDishes(false);
    }
  }, [isAdmin]);

  const loadBackendOrders = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/order-dtls/all');
      if (Array.isArray(res.data)) {
        const realKots = res.data.slice(0, 50).map((o, idx) => {
          const status = (o.orderStatus || o.order_status || 'PAID').toUpperCase();
          const driver = (o.driverUname || o.driver_uname || '').trim();
          let pipelineStatus = 'incoming';
          if (status === 'PREPARING') pipelineStatus = 'in_prep';
          else if (status === 'READY_FOR_PICKUP' || status === 'OUT_FOR_DELIVERY') pipelineStatus = 'ready';
          else if (status === 'DELIVERED' || status === 'CANCELLED') pipelineStatus = 'past';

          const orderNum = o.id || o.ID || (idx + 1);

          return {
            id: `ZK-${orderNum}`,
            backendId: o.id || o.ID || null,
            tokenNumber: `#${orderNum % 100}`,
            patronName: o.uname || o.UNAME || 'Customer',
            driverName: driver || null,
            deliveryType: driver ? `Rider: ${driver}` : 'Unassigned',
            address: o.deliveryAddress || o.delivery_address || o.address || 'Address not provided',
            timeAgo: o.paymentDate ? new Date(o.paymentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent',
            amount: Number(o.grandTotal ?? o.grand_total ?? o.totalPrice ?? o.total_price ?? 0),
            paymentStatus: o.paymentStatus || o.payment_status || 'PAID',
            rawStatus: status,
            pipelineStatus,
            prepRemainingSeconds: pipelineStatus === 'in_prep' ? 15 * 60 : undefined,
            kitchenNote: o.notes || null,
            items: [
              {
                name: o.fname || o.FNAME || 'Dish',
                qty: o.qty || o.QTY || 1,
                price: Number(o.totalPrice ?? o.total_price ?? 0),
                isVeg: true,
                details: o.couponCode ? `Coupon: ${o.couponCode}` : 'Standard preparation'
              }
            ]
          };
        });
        setKots(prev => {
          const prevMap = new Map(prev.map(k => [k.id, k]));
          return realKots.map(rk => {
            const existing = prevMap.get(rk.id);
            if (rk.pipelineStatus === 'in_prep' && existing?.pipelineStatus === 'in_prep' && existing.prepRemainingSeconds != null) {
              return { ...rk, prepRemainingSeconds: existing.prepRemainingSeconds };
            }
            return rk;
          });
        });
      }
    } catch (err) {
      console.warn('Could not load backend orders:', err);
    }
  }, []);

  useEffect(() => {
    loadRestaurantAndCatalog();
    loadBackendOrders();
    const interval = setInterval(loadBackendOrders, 10000);
    const handleFocus = () => loadBackendOrders();
    window.addEventListener('focus', handleFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadRestaurantAndCatalog, loadBackendOrders]);

  const handleSaveRestaurantProfile = async (e) => {
    e.preventDefault();
    if (!restaurantForm.id) {
      toast.error('No restaurant selected');
      return;
    }
    try {
      const res = await axiosInstance.put(
        `/api/restaurants/${encodeURIComponent(restaurantForm.id)}`,
        restaurantForm
      );
      if (res.data) {
        setMyRestaurant(res.data);
        setAllRestaurants(prev => prev.map(r => r.id === res.data.id ? res.data : r));
        localStorage.setItem('restaurantName', res.data.name || '');
      }
      toast.success('Restaurant image & details updated!');
      setIsRestaurantEditorOpen(false);
      loadRestaurantAndCatalog();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update restaurant');
    }
  };

  // In-Prep Countdown Timer ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setKots(prevKots =>
        prevKots.map(kot => {
          if (kot.pipelineStatus === 'in_prep' && kot.prepRemainingSeconds > 0) {
            return { ...kot, prepRemainingSeconds: kot.prepRemainingSeconds - 1 };
          }
          return kot;
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Format seconds to MM:SS
  const formatTime = (totalSeconds = 0) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // ─────────────────────────────────────────────────────────────
  // 2. KOT DISPATCH ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleAcceptOrder = async (orderId, prepMinutes = 15) => {
    const buffer = isRushActive ? 10 : 0;
    const finalPrep = prepMinutes + buffer;
    const target = kots.find(k => k.id === orderId);

    if (target?.backendId) {
      try {
        await axiosInstance.put(`/order-dtls/status/${target.backendId}`, { orderStatus: 'PREPARING' });
      } catch (err) {
        toast.error(err.response?.data?.error || 'Could not update order status.');
        return;
      }
    }

    setKots(prev =>
      prev.map(k => {
        if (k.id === orderId) {
          return {
            ...k,
            rawStatus: 'PREPARING',
            pipelineStatus: 'in_prep',
            prepRemainingSeconds: finalPrep * 60
          };
        }
        return k;
      })
    );
    toast.success(`Order ${orderId} accepted! (${finalPrep}m prep queued to oven)`);
    loadBackendOrders();
  };

  const handleDeclineOrder = async (orderId) => {
    const target = kots.find(k => k.id === orderId);
    if (target?.backendId) {
      try {
        await axiosInstance.put(`/order-dtls/status/${target.backendId}`, { orderStatus: 'CANCELLED' });
      } catch (err) {
        toast.error(err.response?.data?.error || 'Could not decline order.');
        return;
      }
    }
    setKots(prev => prev.filter(k => k.id !== orderId));
    toast.error(`Order ${orderId} declined and patron notified.`);
    loadBackendOrders();
  };

  const handleMarkReady = async (orderId) => {
    const target = kots.find(k => k.id === orderId);
    if (target?.backendId) {
      try {
        await axiosInstance.put(`/order-dtls/status/${target.backendId}`, { orderStatus: 'READY_FOR_PICKUP' });
      } catch (err) {
        toast.error(err.response?.data?.error || 'Could not mark order ready.');
        return;
      }
    }
    setKots(prev =>
      prev.map(k => {
        if (k.id === orderId) {
          return { ...k, rawStatus: 'READY_FOR_PICKUP', pipelineStatus: 'ready' };
        }
        return k;
      })
    );
    toast.success(`Order ${orderId} marked ready — synced to Delivery Partner Portal!`);
    loadBackendOrders();
  };

  const handlePrintKOT = (orderId) => {
    toast(`Dispatched KOT ${orderId} to Thermal Kitchen Printer #01`, {
      icon: '🖨️'
    });
  };

  // ─────────────────────────────────────────────────────────────
  // 3. STORE STATE & RUSH CONTROLS
  // ─────────────────────────────────────────────────────────────
  const toggleStoreStatus = () => {
    if (isStoreOnline) {
      setIsStoreOnline(false);
      toast.error('Store offline. Incoming orders paused.');
    } else {
      setIsStoreOnline(true);
      toast.success('Store online! Accepting orders.');
    }
  };

  const toggleRushMode = () => {
    setIsRushActive(prev => {
      const next = !prev;
      if (next) {
        toast('Rush active: +10m prep buffer added across all menus', { icon: '⏱️' });
      } else {
        toast.success('Rush mode deactivated: Normal prep times restored');
      }
      return next;
    });
  };

  const toggleAudioChime = () => {
    setKotChimeArmed(prev => {
      const next = !prev;
      toast(next ? 'KOT audio chime armed' : 'KOT chime muted for this terminal', {
        icon: next ? '🔔' : '🔕'
      });
      return next;
    });
  };

  // ─────────────────────────────────────────────────────────────
  // 4. DISH CATALOG & INVENTORY CONTROLS (86-ing & CRUD)
  // ─────────────────────────────────────────────────────────────
  const handleToggleStock = async (fid) => {
    const target = dishes.find(d => d.fid === fid);
    const wasInStock = Boolean(target?.inStock);
    try {
      // Optimistic update
      setDishes(prev =>
        prev.map(d => {
          if (d.fid === fid) {
            const nextStock = !d.inStock;
            return { ...d, inStock: nextStock, portions: nextStock ? (d.portions || 20) : 0 };
          }
          return d;
        })
      );

      await axiosInstance.put(`/food/stock/${encodeURIComponent(fid)}`);

      if (wasInStock) {
        toast.error(`86-ed: "${target?.fname}" is now paused on customer apps.`);
      } else {
        toast.success(`Restocked: "${target?.fname}" is live on store feed!`);
      }
    } catch (err) {
      // Revert optimistic update on failure
      setDishes(prev =>
        prev.map(d => (d.fid === fid && target ? target : d))
      );
      toast.error(err.response?.data?.error || 'Failed to update stock status.');
    }
  };

  const handleDeleteDish = async (fid, fname) => {
    if (!window.confirm(`Permanently remove "${fname}" from your menu catalog?`)) return;
    try {
      await axiosInstance.delete(`/food/del/${encodeURIComponent(fid)}`);
      setDishes(prev => prev.filter(d => d.fid !== fid));
      toast.success(`"${fname}" removed from catalog.`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete dish.');
    }
  };

  const handleDuplicateDish = async (dish) => {
    const newId = `CP-${Date.now().toString().slice(-6)}`;
    const cloned = {
      ...dish,
      fid: newId,
      fname: `${dish.fname} (Copy)`,
      soldCount: 0
    };
    try {
      await axiosInstance.post('/food/add', cloned);
      setDishes(prev => [cloned, ...prev]);
      toast.success(`Cloned formula for "${dish.fname}".`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not duplicate dish.');
    }
  };

  const handleOpenEditDrawer = (dish) => {
    setEditingDishId(dish.fid);
    setDrawerForm({
      name: dish.fname,
      category: dish.category || 'Woodfired Pizza',
      price: dish.price,
      discountPrice: dish.discountPrice || '',
      prepTime: dish.prepTime || '15',
      portions: dish.portions || '40',
      isVeg: dish.isVeg !== undefined ? dish.isVeg : true,
      tags: dish.tags || 'Woodfired,Sourdough',
      imageUrl: dish.imageUrl || '',
      restaurantId: dish.restaurantId || myRestaurant?.id || '',
      restaurantName: dish.restaurantName || myRestaurant?.name || '',
    });
    setIsDrawerOpen(true);
  };

  const handleOpenNewDrawer = () => {
    setEditingDishId(null);
    const defaultRest = myRestaurant || allRestaurants[0];
    setDrawerForm({
      name: '',
      category: 'Woodfired Pizza',
      price: '',
      discountPrice: '',
      prepTime: '15',
      portions: '40',
      isVeg: true,
      tags: 'Woodfired,Artisanal,Chef Signature',
      imageUrl: '',
      restaurantId: defaultRest?.id || '',
      restaurantName: defaultRest?.name || '',
    });
    setIsDrawerOpen(true);
  };

  const handleSaveDrawerDish = async (e) => {
    if (e) e.preventDefault();
    const { name, category, price, discountPrice, prepTime, portions, isVeg, tags, imageUrl, restaurantId, restaurantName: formRestName } = drawerForm;

    if (!name.trim()) {
      toast.error('Please provide a dish name.');
      return;
    }
    const numPrice = parseFloat(price);
    if (!numPrice || numPrice <= 0) {
      toast.error('Please enter a valid base price.');
      return;
    }

    const selectedRest = allRestaurants.find(r => r.id === restaurantId);
    const payload = {
      fid: editingDishId || `ZK-${Date.now().toString().slice(-6)}`,
      fname: name.trim(),
      category: category,
      price: numPrice,
      discountPrice: discountPrice ? parseFloat(discountPrice) : null,
      prepTime: parseInt(prepTime, 10) || 15,
      portions: parseInt(portions, 10) || 40,
      isVeg: Boolean(isVeg),
      inStock: true,
      tags: tags.trim(),
      imageUrl: imageUrl.trim(),
      ...(isAdmin && restaurantId ? {
        restaurantId,
        restaurantName: selectedRest?.name || formRestName || restaurantName,
      } : {}),
    };

    try {
      if (editingDishId) {
        await axiosInstance.put(`/food/upd/${encodeURIComponent(editingDishId)}`, payload);
        setDishes(prev => prev.map(d => (d.fid === editingDishId ? { ...d, ...payload } : d)));
        toast.success(`Updated "${payload.fname}" successfully.`);
      } else {
        await axiosInstance.post('/food/add', payload);
        setDishes(prev => [{ ...payload, soldCount: 0 }, ...prev]);
        toast.success(`Published "${payload.fname}" to live customer menu!`);
      }
      setIsDrawerOpen(false);
    } catch (err) {
      console.error(err);
      const data = err.response?.data;
      const firstFieldErr = data && typeof data === 'object' && !data.error && !data.message ? Object.values(data)[0] : null;
      toast.error(data?.error || data?.message || firstFieldErr || 'Failed to save dish to backend.');
    }
  };

  // ─────────────────────────────────────────────────────────────
  // 5. FILTERED DISHES
  // ─────────────────────────────────────────────────────────────
  const filteredDishes = useMemo(() => {
    return dishes.filter(item => {
      const nameMatch = (item.fname || '').toLowerCase().includes(dishSearch.toLowerCase()) ||
        (item.fid || '').toLowerCase().includes(dishSearch.toLowerCase()) ||
        (item.tags || '').toLowerCase().includes(dishSearch.toLowerCase());

      const dietMatch =
        dietaryFilter === 'all' ? true : dietaryFilter === 'veg' ? item.isVeg : !item.isVeg;

      const catMatch =
        categoryFilter === 'all'
          ? true
          : (item.category || '').toLowerCase().includes(categoryFilter.toLowerCase());

      return nameMatch && dietMatch && catMatch;
    });
  }, [dishes, dishSearch, dietaryFilter, categoryFilter]);

  // Current pipeline counts & live metrics
  const incomingCount = kots.filter(k => k.pipelineStatus === 'incoming').length;
  const inPrepCount = kots.filter(k => k.pipelineStatus === 'in_prep').length;
  const readyCount = kots.filter(k => k.pipelineStatus === 'ready').length;
  const cancelledCount = kots.filter(k => k.rawStatus === 'CANCELLED').length;
  const activeOrders = kots.filter(k => k.rawStatus !== 'CANCELLED');
  const grossSales = activeOrders.reduce((sum, k) => sum + (Number(k.amount) || 0), 0);
  const netPayout = grossSales * 0.88;
  const rejectionRate = kots.length > 0 ? ((cancelledCount / kots.length) * 100).toFixed(1) : '0.0';
  const avgPrepMins = dishes.length > 0
    ? (dishes.reduce((sum, d) => sum + (Number(d.prepTime) || 15), 0) / dishes.length).toFixed(1)
    : '15.0';

  const currentTabKots = useMemo(() => {
    return kots.filter(k => k.pipelineStatus === activeTab);
  }, [kots, activeTab]);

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
    toast('Signed out from Kitchen Terminal');
    navigate('/merchant/login');
  };

  // ─────────────────────────────────────────────────────────────
  // RENDER: DESKTOP & MOBILE
  // ─────────────────────────────────────────────────────────────
  return (
    <div className="bg-[#fff8ef] text-[#1e1b15] min-h-screen flex flex-col antialiased selection:bg-[#c20019] selection:text-white" style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}>
      
      {/* ─────────────────────────────────────────────────────────────
          1. EDITORIAL BOTANICAL HEADER (DESKTOP)
      ───────────────────────────────────────────────────────────── */}
      {!isMobile ? (
        <header className="fixed top-0 left-0 right-0 z-50 bg-[#fff8ef]/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#eee7dc]">
          <div className="max-w-[1440px] mx-auto px-10 h-20 flex items-center justify-between gap-6">
            {/* Logo */}
            <div className="flex items-center gap-8 shrink-0 cursor-pointer" onClick={() => navigate('/')}>
              <BrandLogo size="md" />
              <span className="text-xs font-mono tracking-widest text-[#5d3f3d] uppercase hidden xl:inline">KITCHEN TERMINAL #04</span>
            </div>

            {/* Quick Dish / SKU Search */}
            <div className="flex-1 max-w-xl flex items-center">
              <div className="w-full flex items-center bg-[#faf3e8] px-4 py-2.5 rounded-full border border-[#eee7dc] hover:border-[#e6bdb9] transition-colors">
                <span className="material-symbols-outlined text-base mr-2 text-[#916f6b]">search</span>
                <input
                  className="w-full bg-transparent text-sm text-[#1e1b15] placeholder:text-[#916f6b] focus:outline-none"
                  placeholder="Search dishes by title, SKU or kitchen tag..."
                  type="text"
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                />
                {dishSearch && (
                  <button onClick={() => setDishSearch('')} className="text-xs text-[#916f6b] hover:text-black">✕</button>
                )}
              </div>
            </div>

            {/* Right Controls: Site Admin, Audio Chime, Rush Pill, Profile Avatar */}
            <div className="flex items-center gap-3 shrink-0">
              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="px-3 py-1.5 rounded-full bg-[#191816] hover:bg-black text-white text-xs font-bold font-mono tracking-wider cursor-pointer"
                  >
                    Admin Hub
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/admin/site-content')}
                    className="px-3 py-1.5 rounded-full bg-[#c20019] hover:bg-[#950010] text-white text-xs font-bold font-mono tracking-wider cursor-pointer"
                  >
                    Site Banners &amp; Categories
                  </button>
                </>
              )}
              <button
                onClick={toggleAudioChime}
                title="Toggle KOT chime alerts"
                className="p-2 text-[#191816] hover:bg-[#f4ede2] rounded-full transition-colors flex items-center gap-1.5 text-xs font-mono"
              >
                <span className="material-symbols-outlined text-lg">{kotChimeArmed ? 'volume_up' : 'volume_off'}</span>
                <span className="hidden xl:inline">{kotChimeArmed ? 'CHIME: ON' : 'MUTED'}</span>
              </button>

              <button
                onClick={toggleRushMode}
                className={`px-3 py-1.5 rounded-full text-xs font-bold font-mono tracking-wider transition-all flex items-center gap-1.5 ${
                  isRushActive ? 'bg-[#C36953] text-white shadow-sm' : 'bg-[#eee7dc] text-[#191816] hover:bg-[#e0d9cf]'
                }`}
              >
                <span className="material-symbols-outlined text-sm">timelapse</span>
                {isRushActive ? 'RUSH ACTIVE (+10M)' : '+10M RUSH'}
              </button>

              {/* Profile Pill & Dropdown */}
              <div className="relative">
                <div
                  className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-[#faf3e8] border border-[#eee7dc] cursor-pointer hover:bg-[#f4ede2] transition-colors"
                  onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                >
                  <div className="w-8 h-8 rounded-full bg-[#950010] flex items-center justify-center text-white font-bold font-mono text-xs">
                    {currentUser.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#191816]">{currentUser}</span>
                  <span className="material-symbols-outlined text-base text-[#5d3f3d]">expand_more</span>
                </div>

                {isProfileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-[#ffffff] border border-[#eee7dc] rounded-lg shadow-lg py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#eee7dc]">
                      <div className="text-xs font-bold text-[#191816]">{restaurantName}</div>
                      <div className="text-[11px] font-mono text-[#8E9982] uppercase tracking-wider">{merchantRole}</div>
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => { setIsProfileMenuOpen(false); navigate('/admin/site-content'); }}
                        className="w-full text-left px-4 py-2 text-xs text-[#c20019] font-bold hover:bg-[#faf3e8] flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-base">photo_library</span> Site Images &amp; Content
                      </button>
                    )}
                    <button
                      onClick={() => { setIsProfileMenuOpen(false); setIsRestaurantEditorOpen(true); }}
                      className="w-full text-left px-4 py-2 text-xs text-[#1e1b15] hover:bg-[#faf3e8] flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base">storefront</span> Edit Restaurant Image
                    </button>
                    <button
                      onClick={() => { setIsProfileMenuOpen(false); navigate('/merchant/register'); }}
                      className="w-full text-left px-4 py-2 text-xs text-[#1e1b15] hover:bg-[#faf3e8] flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base">store</span> Register New Kitchen
                    </button>
                    <button
                      onClick={() => { setIsProfileMenuOpen(false); navigate('/'); }}
                      className="w-full text-left px-4 py-2 text-xs text-[#1e1b15] hover:bg-[#faf3e8] flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base">restaurant</span> View Patron Food Menu
                    </button>
                    <div className="border-t border-[#eee7dc] my-1"></div>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-xs text-[#ba1a1a] hover:bg-[#ffdad6] flex items-center gap-2 font-semibold"
                    >
                      <span className="material-symbols-outlined text-base">logout</span> Sign Out Terminal
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>
      ) : (
        /* ─────────────────────────────────────────────────────────────
            1B. MOBILE HEADER
        ───────────────────────────────────────────────────────────── */
        <header className="fixed top-0 inset-x-0 z-50 bg-[#fff8ef]/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#eee7dc] px-4 h-16 flex items-center justify-between">
          <span className="text-[10px] font-mono text-[#8E9982] uppercase">HUB #04</span>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <BrandLogo size="sm" />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleRushMode}
              className={`p-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1 ${
                isRushActive ? 'bg-[#C36953] text-white' : 'bg-[#eee7dc] text-[#191816]'
              }`}
            >
              <span className="material-symbols-outlined text-sm">timelapse</span>
              {isRushActive ? '+10M' : 'RUSH'}
            </button>
            <button
              onClick={handleLogout}
              className="w-8 h-8 rounded-full bg-[#950010] flex items-center justify-center text-white font-bold font-mono text-xs"
              title="Logout"
            >
              {currentUser.slice(0, 2).toUpperCase()}
            </button>
          </div>
        </header>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MAIN CONTENT AREA
      ───────────────────────────────────────────────────────────── */}
      <main className={`w-full max-w-[1440px] mx-auto ${isMobile ? 'pt-20 pb-24 px-4' : 'pt-28 pb-16 px-10'} space-y-6 flex-1`}>
        
        {/* ─────────────────────────────────────────────────────────────
            SECTION 1: TOP METRICS & OPERATIONAL HUD
        ───────────────────────────────────────────────────────────── */}
        <section className={`grid ${isMobile ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-5'} gap-4`}>
          {/* Metric 1: Revenue */}
          <div className="bg-[#ffffff] p-4 rounded-xl shadow-sm hover:shadow transition-shadow flex flex-col justify-between border border-[#eee7dc]">
            <div className="flex items-center justify-between text-[#5d3f3d]">
              <span className="font-mono text-xs uppercase tracking-wider">Today's Gross Sales</span>
              <span className="material-symbols-outlined text-base text-[#8E9982]">trending_up</span>
            </div>
            <div className="my-2">
              <div className="text-2xl lg:text-3xl font-bold tracking-tight text-[#191816]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>₹{Math.round(grossSales).toLocaleString('en-IN')}</div>
              <p className="font-mono text-[11px] text-[#8E9982] font-medium mt-1">
                {activeOrders.length} active/paid order{activeOrders.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="w-full bg-[#faf3e8] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#c20019] h-full rounded-full" style={{ width: `${Math.min(100, activeOrders.length * 15)}%` }}></div>
            </div>
          </div>

          {/* Metric 2: Live KOTs */}
          <div className="bg-[#ffffff] p-4 rounded-xl shadow-sm hover:shadow transition-shadow flex flex-col justify-between border border-[#eee7dc]">
            <div className="flex items-center justify-between text-[#5d3f3d]">
              <span className="font-mono text-xs uppercase tracking-wider">Active KOTs</span>
              <span className="material-symbols-outlined text-base text-[#c20019]">skillet</span>
            </div>
            <div className="my-2">
              <div className="text-2xl lg:text-3xl font-bold tracking-tight text-[#191816]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
                {incomingCount + inPrepCount} <span className="text-sm font-normal text-[#5d3f3d]">orders</span>
              </div>
              <p className="font-mono text-[11px] text-[#C36953] font-medium mt-1">
                {incomingCount} Incoming • {inPrepCount} In Prep
              </p>
            </div>
            <div className="w-full bg-[#faf3e8] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#C36953] h-full rounded-full" style={{ width: `${Math.min(100, (incomingCount + inPrepCount) * 20)}%` }}></div>
            </div>
          </div>

          {/* Metric 3: Rejections */}
          <div className="bg-[#ffffff] p-4 rounded-xl shadow-sm hover:shadow transition-shadow flex flex-col justify-between border border-[#eee7dc]">
            <div className="flex items-center justify-between text-[#5d3f3d]">
              <span className="font-mono text-xs uppercase tracking-wider">Cancellation Rate</span>
              <span className="material-symbols-outlined text-base text-[#8E9982]">verified_user</span>
            </div>
            <div className="my-2">
              <div className="text-2xl lg:text-3xl font-bold tracking-tight text-[#191816]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>{rejectionRate}%</div>
              <p className="font-mono text-[11px] text-[#8E9982] mt-1">{cancelledCount} cancelled of {kots.length}</p>
            </div>
            <div className="w-full bg-[#faf3e8] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#8E9982] h-full rounded-full" style={{ width: '25%' }}></div>
            </div>
          </div>

          {/* Metric 4: Prep Time */}
          <div className="bg-[#ffffff] p-4 rounded-xl shadow-sm hover:shadow transition-shadow flex flex-col justify-between border border-[#eee7dc]">
            <div className="flex items-center justify-between text-[#5d3f3d]">
              <span className="font-mono text-xs uppercase tracking-wider">Menu Avg Prep</span>
              <span className="material-symbols-outlined text-base text-[#5d3f3d]">timer</span>
            </div>
            <div className="my-2">
              <div className="text-2xl lg:text-3xl font-bold tracking-tight text-[#191816]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
                {avgPrepMins} <span className="text-sm font-normal text-[#5d3f3d]">min</span>
              </div>
              <p className="font-mono text-[11px] text-[#8E9982] mt-1">Across {dishes.length} catalog dish{dishes.length === 1 ? '' : 'es'}</p>
            </div>
            <div className="w-full bg-[#faf3e8] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#8E9982] h-full rounded-full" style={{ width: '65%' }}></div>
            </div>
          </div>

          {/* Metric 5: Store State Controller */}
          <div className={`p-4 rounded-xl shadow-sm flex flex-col justify-between border ${isMobile ? 'col-span-2' : ''} ${
            isStoreOnline ? 'bg-[#faf3e8] border-[#eee7dc]' : 'bg-[#ffdad6] border-[#ba1a1a]/30'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-bold text-[#191816] leading-tight flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${isStoreOnline ? 'bg-[#3f4b35] animate-pulse' : 'bg-[#ba1a1a]'}`}></span>
                  {isStoreOnline ? 'Accepting Orders' : 'Orders Paused'}
                </div>
                <span className="font-mono text-[11px] text-[#5d3f3d]">{restaurantName} #04</span>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={toggleStoreStatus}
                className={`flex-1 py-1.5 px-3 font-mono text-xs uppercase tracking-wider rounded-lg font-semibold transition-colors text-center ${
                  isStoreOnline ? 'bg-[#191816] text-[#fff8ef] hover:bg-[#c20019]' : 'bg-[#ba1a1a] text-white hover:bg-[#93000a]'
                }`}
              >
                {isStoreOnline ? 'Active Online' : 'Paused / Offline'}
              </button>
              <button
                onClick={toggleRushMode}
                className="px-2.5 py-1.5 bg-[#f4ede2] hover:bg-[#eee7dc] text-[#191816] rounded-lg text-xs font-mono font-bold"
                title="Add 10-minute prep buffer"
              >
                {isRushActive ? '✓ Rush' : '+10m'}
              </button>
            </div>
          </div>
        </section>

        {/* ─────────────────────────────────────────────────────────────
            2-COLUMN SPLIT: LEFT DISPATCH & CATALOG / RIGHT SETTLEMENTS
        ───────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* MAIN OPERATIONAL COLUMN (8 Cols on Desktop) */}
          <div className="lg:col-span-8 flex flex-col gap-8">
            
            {/* ─────────────────────────────────────────────────────────────
                SECTION 2: LIVE DISPATCH & KOT QUEUE
            ───────────────────────────────────────────────────────────── */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl lg:text-2xl font-bold text-[#191816]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
                      Live KOT Dispatch Desk
                    </h2>
                    {incomingCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-[#ffdbd1] text-[#703626] animate-pulse">
                        {incomingCount} NEW
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5d3f3d] mt-0.5">
                    Real-time patron orders routing directly to {restaurantName} thermal kitchen queue.
                  </p>
                </div>

                {/* Pipeline Tabs */}
                <div className="flex items-center gap-1 bg-[#f4ede2] p-1 rounded-xl font-mono text-xs overflow-x-auto">
                  <button
                    onClick={() => setActiveTab('incoming')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
                      activeTab === 'incoming'
                        ? 'bg-[#ffffff] text-[#191816] shadow-sm'
                        : 'text-[#5d3f3d] hover:text-[#191816]'
                    }`}
                  >
                    Incoming ({incomingCount})
                  </button>
                  <button
                    onClick={() => setActiveTab('in_prep')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
                      activeTab === 'in_prep'
                        ? 'bg-[#ffffff] text-[#191816] shadow-sm'
                        : 'text-[#5d3f3d] hover:text-[#191816]'
                    }`}
                  >
                    In Prep ({inPrepCount})
                  </button>
                  <button
                    onClick={() => setActiveTab('ready')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
                      activeTab === 'ready'
                        ? 'bg-[#ffffff] text-[#191816] shadow-sm'
                        : 'text-[#5d3f3d] hover:text-[#191816]'
                    }`}
                  >
                    Ready ({readyCount})
                  </button>
                  <button
                    onClick={() => setActiveTab('past')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
                      activeTab === 'past'
                        ? 'bg-[#ffffff] text-[#191816] shadow-sm'
                        : 'text-[#5d3f3d] hover:text-[#191816]'
                    }`}
                  >
                    Past KOTs
                  </button>
                </div>
              </div>

              {/* Order Cards Container */}
              <div className="space-y-4">
                {currentTabKots.length === 0 ? (
                  <div className="bg-[#ffffff] p-8 rounded-xl border border-[#eee7dc] text-center text-[#5d3f3d] font-mono text-sm">
                    No orders currently in <span className="font-bold uppercase text-[#191816]">{activeTab.replace('_', ' ')}</span> state.
                  </div>
                ) : (
                  currentTabKots.map(kot => (
                    <div
                      key={kot.id}
                      className={`p-4 lg:p-5 rounded-xl border transition-all ${
                        kot.pipelineStatus === 'in_prep'
                          ? 'bg-[#faf3e8] border-[#eee7dc]'
                          : kot.pipelineStatus === 'ready'
                          ? 'bg-[#ffffff] border-[#8E9982]/40 shadow-sm'
                          : 'bg-[#ffffff] border-[#eee7dc] shadow-sm hover:shadow'
                      }`}
                    >
                      {/* Top Row: Token, Order ID, Patron, Total Amount */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#eee7dc]">
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-mono font-bold text-sm shrink-0 ${
                            kot.pipelineStatus === 'incoming'
                              ? 'bg-[#ffdad6] text-[#410003]'
                              : kot.pipelineStatus === 'in_prep'
                              ? 'bg-[#d9e7c9] text-[#141e0c]'
                              : 'bg-[#faf3e8] text-[#191816]'
                          }`}>
                            {kot.tokenNumber}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-base text-[#191816]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
                                Order {kot.id}
                              </span>
                              <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                                kot.pipelineStatus === 'incoming'
                                  ? 'bg-[#c20019] text-white'
                                  : kot.pipelineStatus === 'in_prep'
                                  ? 'bg-[#3f4b35] text-white'
                                  : 'bg-[#8E9982] text-white'
                              }`}>
                                {kot.pipelineStatus === 'incoming' ? `New • ${kot.timeAgo}` : kot.pipelineStatus.toUpperCase()}
                              </span>
                            </div>
                            <div className="text-xs text-[#5d3f3d] mt-0.5">
                              Patron: <strong className="text-[#191816]">{kot.patronName}</strong> • {kot.deliveryType} • {kot.address}
                            </div>
                          </div>
                        </div>

                        <div className="text-right sm:shrink-0">
                          <div className="text-lg font-bold font-mono text-[#191816]">₹{kot.amount.toFixed(2)}</div>
                          <span className="text-[11px] font-mono text-[#3f4b35] font-semibold flex items-center sm:justify-end gap-1">
                            <span className="material-symbols-outlined text-xs">check_circle</span> {kot.paymentStatus}
                          </span>
                        </div>
                      </div>

                      {/* Items Breakup */}
                      <div className="py-3 space-y-2 bg-[#faf3e8]/60 p-3 rounded-lg my-3 border border-[#eee7dc]/50">
                        {kot.items.map((item, idx) => (
                          <div key={idx} className="space-y-0.5">
                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-2">
                                <span className={`w-3 h-3 border p-0.5 flex items-center justify-center shrink-0 ${
                                  item.isVeg ? 'border-green-700' : 'border-red-700'
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${item.isVeg ? 'bg-green-700' : 'bg-red-700'}`}></span>
                                </span>
                                <span className="font-semibold text-[#191816]">{item.qty}x {item.name}</span>
                              </div>
                              <span className="font-mono text-xs font-semibold text-[#191816]">₹{item.price}</span>
                            </div>
                            {item.details && (
                              <p className="text-xs text-[#5d3f3d] pl-5 italic font-mono">{item.details}</p>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Special Kitchen Note Callout */}
                      {kot.kitchenNote && (
                        <div className="p-2.5 bg-[#f4ede2] rounded-lg flex items-start gap-2 text-xs text-[#1e1b15] border border-[#eee7dc]">
                          <span className="material-symbols-outlined text-base text-[#C36953] shrink-0 mt-0.5">notes</span>
                          <p className="italic">
                            <strong className="not-italic text-[#191816] font-semibold">Kitchen Note:</strong> "{kot.kitchenNote}"
                          </p>
                        </div>
                      )}

                      {/* Active In-Prep Timer Progress Bar */}
                      {kot.pipelineStatus === 'in_prep' && (
                        <div className="mt-3 pt-2 border-t border-[#eee7dc]">
                          <div className="flex items-center justify-between font-mono text-xs mb-1.5">
                            <span className="text-[#5d3f3d] uppercase font-bold flex items-center gap-1">
                              <span className="material-symbols-outlined text-sm animate-spin">cyclone</span> Remaining Oven & Prep Time
                            </span>
                            <span className="text-base font-bold text-[#c20019]">{formatTime(kot.prepRemainingSeconds)}</span>
                          </div>
                          <div className="w-full bg-[#e8e2d7] h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-[#C36953] h-full rounded-full transition-all duration-1000"
                              style={{ width: `${Math.min(100, Math.max(15, 100 - (kot.prepRemainingSeconds / (15 * 60)) * 100))}%` }}
                            ></div>
                          </div>
                        </div>
                      )}

                      {/* Action Bar */}
                      <div className="mt-4 pt-2 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handlePrintKOT(kot.id)}
                            className="px-3 py-1.5 bg-[#f4ede2] hover:bg-[#eee7dc] text-[#191816] rounded-lg text-xs font-mono font-semibold uppercase flex items-center gap-1.5 transition-colors"
                          >
                            <span className="material-symbols-outlined text-sm">print</span> Print KOT
                          </button>
                          {kot.pipelineStatus === 'incoming' && (
                            <button
                              onClick={() => handleDeclineOrder(kot.id)}
                              className="px-3 py-1.5 bg-[#fff8ef] hover:bg-[#ffdad6] text-[#c20019] rounded-lg text-xs font-mono font-bold uppercase transition-colors"
                            >
                              Decline
                            </button>
                          )}
                        </div>

                        <div>
                          {kot.pipelineStatus === 'incoming' && (
                            <button
                              onClick={() => handleAcceptOrder(kot.id, 15)}
                              className="px-4 py-2 bg-[#c20019] hover:bg-[#950010] text-white rounded-lg text-xs font-mono font-bold uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5"
                            >
                              <span className="material-symbols-outlined text-base">soup_kitchen</span>
                              Accept (15m Prep)
                            </button>
                          )}
                          {kot.pipelineStatus === 'in_prep' && (
                            <button
                              onClick={() => handleMarkReady(kot.id)}
                              className="px-4 py-2 bg-[#191816] hover:bg-[#3f4b35] text-[#fff8ef] rounded-lg text-xs font-mono font-bold uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5"
                            >
                              <span className="material-symbols-outlined text-base">check_circle</span>
                              Mark Ready for Pickup
                            </button>
                          )}
                          {kot.pipelineStatus === 'ready' && (
                            kot.driverName ? (
                              <span className="px-3 py-1.5 bg-[#191816] text-[#fff8ef] font-mono text-xs font-bold rounded-lg uppercase">
                                Picked Up • En Route ({kot.driverName})
                              </span>
                            ) : (
                              <span className="px-3 py-1.5 bg-[#d9e7c9] text-[#141e0c] font-mono text-xs font-bold rounded-lg uppercase">
                                Awaiting Courier Pickup
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* ─────────────────────────────────────────────────────────────
                SECTION 3: FOOD MENU & INVENTORY CONTROLS (86-ING)
            ───────────────────────────────────────────────────────────── */}
            <div className="space-y-4 pt-4 border-t border-[#eee7dc]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
                <div>
                  <h3 className="text-xl lg:text-2xl font-bold text-[#191816]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
                    Menu Catalog & Inventory Controls
                  </h3>
                  <p className="text-xs text-[#5d3f3d] mt-0.5">
                    Real-time 86'ing, portion allotment, formula specs, and catalog publishing.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 bg-[#f4ede2] text-[#5d3f3d] font-mono text-xs rounded-lg font-bold">
                    {dishes.length} Active Dishes
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsRestaurantEditorOpen(v => !v)}
                    className="px-3.5 py-2 bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#191816] rounded-lg text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">add_photo_alternate</span>
                    <span>Restaurant Image</span>
                  </button>
                  <button
                    onClick={handleOpenNewDrawer}
                    className="px-4 py-2 bg-[#c20019] hover:bg-[#950010] text-white rounded-lg text-xs font-mono font-bold uppercase tracking-wider shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">add</span> Add New Dish
                  </button>
                </div>
              </div>

              {/* RESTAURANT IMAGE & STORE PROFILE EDITOR */}
              {isRestaurantEditorOpen && (
                <div className="bg-[#ffffff] p-5 rounded-xl border border-[#eee7dc] shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-[#eee7dc] pb-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-widest text-[#950010] font-bold">
                        {isAdmin ? 'Admin Restaurant Editor' : 'My Restaurant Appearance'}
                      </span>
                      <h4 className="text-base font-bold text-[#191816]">Restaurant Card Image &amp; Store Details</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRestaurantEditorOpen(false)}
                      className="p-1 rounded-lg hover:bg-[#faf3e8] text-[#5d3f3d] cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-lg">close</span>
                    </button>
                  </div>

                  {isAdmin && allRestaurants.length > 0 && (
                    <div className="space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Select Restaurant</label>
                      <select
                        value={restaurantForm.id}
                        onChange={(e) => {
                          const picked = allRestaurants.find(r => r.id === e.target.value);
                          if (picked) {
                            setMyRestaurant(picked);
                            setRestaurantForm({
                              id: picked.id,
                              name: picked.name || '',
                              imageUrl: picked.imageUrl || '',
                              cuisines: picked.cuisines || '',
                              deliveryTime: picked.deliveryTime || '25-30 mins',
                              discountBadge: picked.discountBadge || '',
                              location: picked.location || '',
                            });
                          }
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-[#faf3e8] border border-[#eee7dc] text-sm"
                      >
                        {allRestaurants.map(r => (
                          <option key={r.id} value={r.id}>{r.name} ({r.id})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <form onSubmit={handleSaveRestaurantProfile} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-mono text-xs uppercase font-bold">Restaurant Name</label>
                      <input
                        type="text"
                        required
                        value={restaurantForm.name}
                        onChange={(e) => setRestaurantForm({ ...restaurantForm, name: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#faf3e8] border border-[#eee7dc] text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-mono text-xs uppercase font-bold">Cuisines</label>
                      <input
                        type="text"
                        value={restaurantForm.cuisines}
                        onChange={(e) => setRestaurantForm({ ...restaurantForm, cuisines: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#faf3e8] border border-[#eee7dc] text-sm"
                      />
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold">Restaurant Card &amp; Banner Image URL</label>
                      <div className="flex items-center gap-3">
                        <input
                          type="url"
                          value={restaurantForm.imageUrl}
                          onChange={(e) => setRestaurantForm({ ...restaurantForm, imageUrl: e.target.value })}
                          placeholder="https://images.unsplash.com/..."
                          className="flex-1 px-3 py-2 rounded-lg bg-[#faf3e8] border border-[#eee7dc] text-sm"
                        />
                        {restaurantForm.imageUrl && (
                          <img src={restaurantForm.imageUrl} alt="Store preview" className="w-16 h-12 rounded-lg object-cover border shrink-0" />
                        )}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="font-mono text-xs uppercase font-bold">Delivery Time</label>
                      <input
                        type="text"
                        value={restaurantForm.deliveryTime}
                        onChange={(e) => setRestaurantForm({ ...restaurantForm, deliveryTime: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#faf3e8] border border-[#eee7dc] text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-mono text-xs uppercase font-bold">Promo Badge</label>
                      <input
                        type="text"
                        value={restaurantForm.discountBadge}
                        onChange={(e) => setRestaurantForm({ ...restaurantForm, discountBadge: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#faf3e8] border border-[#eee7dc] text-sm"
                      />
                    </div>
                    <div className="md:col-span-2 flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsRestaurantEditorOpen(false)}
                        className="px-4 py-2 rounded-lg border border-[#eee7dc] text-xs font-mono font-bold uppercase cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-lg bg-[#191816] hover:bg-black text-white text-xs font-mono font-bold uppercase cursor-pointer"
                      >
                        Save Restaurant Image &amp; Info
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Filter & Search Console */}
              <div className="bg-[#ffffff] p-3 rounded-xl border border-[#eee7dc] shadow-sm space-y-3">
                <div className="flex flex-col md:flex-row items-center gap-3">
                  <div className="flex-1 w-full flex items-center bg-[#faf3e8] px-3 py-2 rounded-lg border border-[#eee7dc]">
                    <span className="material-symbols-outlined text-base text-[#916f6b] mr-2">search</span>
                    <input
                      className="w-full bg-transparent text-sm text-[#1e1b15] placeholder:text-[#916f6b] focus:outline-none"
                      placeholder="Filter dishes by name, SKU, or tag..."
                      type="text"
                      value={dishSearch}
                      onChange={(e) => setDishSearch(e.target.value)}
                    />
                  </div>

                  {/* Dietary Toggle Pills */}
                  <div className="flex items-center gap-2 self-start md:self-auto font-mono text-xs">
                    <button
                      onClick={() => setDietaryFilter('all')}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                        dietaryFilter === 'all' ? 'bg-[#191816] text-[#fff8ef]' : 'bg-[#faf3e8] text-[#5d3f3d] hover:bg-[#eee7dc]'
                      }`}
                    >
                      All ({dishes.length})
                    </button>
                    <button
                      onClick={() => setDietaryFilter('veg')}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1 ${
                        dietaryFilter === 'veg' ? 'bg-green-800 text-white' : 'bg-[#faf3e8] text-green-800 hover:bg-[#eee7dc]'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-green-600"></span> Pure Veg
                    </button>
                    <button
                      onClick={() => setDietaryFilter('non-veg')}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1 ${
                        dietaryFilter === 'non-veg' ? 'bg-red-800 text-white' : 'bg-[#faf3e8] text-red-800 hover:bg-[#eee7dc]'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-red-600"></span> Non-Veg
                    </button>
                  </div>
                </div>

                {/* Categories Scroll Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs text-[#5d3f3d]">
                  <span className="font-semibold text-[#191816] whitespace-nowrap">Sections:</span>
                  {[
                    { id: 'all', label: 'All Dishes' },
                    { id: 'pizza', label: 'Artisanal Pizzas' },
                    { id: 'biryani', label: 'Biryanis & Mains' },
                    { id: 'dessert', label: 'Desserts & Bakes' },
                    { id: 'pasta', label: 'Artisanal Pasta' },
                    { id: 'beverage', label: 'Craft Beverages' }
                  ].map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`px-3 py-1 rounded-lg whitespace-nowrap transition-all ${
                        categoryFilter === cat.id
                          ? 'bg-[#191816] text-[#fff8ef] font-bold'
                          : 'bg-[#faf3e8] hover:bg-[#eee7dc] text-[#1e1b15]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* COLLAPSIBLE ADD / EDIT FOOD DRAWER */}
              {isDrawerOpen && (
                <div className="bg-[#faf3e8] p-5 lg:p-6 rounded-xl border border-[#c20019]/40 shadow-md transition-all">
                  <div className="flex items-center justify-between pb-3 border-b border-[#eee7dc]">
                    <div>
                      <span className="font-mono text-xs uppercase tracking-wider text-[#950010] font-bold">Catalog Authoring</span>
                      <h4 className="text-lg font-bold text-[#191816]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
                        {editingDishId ? 'Edit Dish Formula Specifications' : 'Add New Artisanal Food Item'}
                      </h4>
                    </div>
                    <button
                      onClick={() => setIsDrawerOpen(false)}
                      className="p-1.5 rounded-lg hover:bg-[#eee7dc] text-[#5d3f3d]"
                    >
                      <span className="material-symbols-outlined text-lg">close</span>
                    </button>
                  </div>

                  <form onSubmit={handleSaveDrawerDish} className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-4">
                    {/* Dish Title */}
                    <div className="md:col-span-8 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Dish Name / Title</label>
                      <input
                        className="w-full bg-[#ffffff] px-3.5 py-2 rounded-lg text-sm text-[#1e1b15] border border-[#eee7dc] focus:outline-none focus:ring-1 focus:ring-[#191816]"
                        placeholder="e.g. Artisanal Smoked Truffle Burrata Pizza"
                        type="text"
                        value={drawerForm.name}
                        onChange={(e) => setDrawerForm({ ...drawerForm, name: e.target.value })}
                        required
                      />
                    </div>

                    {/* Category */}
                    <div className="md:col-span-4 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Menu Category</label>
                      <select
                        className="w-full bg-[#ffffff] px-3 py-2 rounded-lg text-sm text-[#1e1b15] border border-[#eee7dc] focus:outline-none"
                        value={drawerForm.category}
                        onChange={(e) => setDrawerForm({ ...drawerForm, category: e.target.value })}
                      >
                        <option>Woodfired Pizza</option>
                        <option>Biryanis & Mains</option>
                        <option>Desserts & Bakes</option>
                        <option>Artisanal Pasta</option>
                        <option>Craft Beverages</option>
                        <option>Starters & Charcuterie</option>
                      </select>
                    </div>

                    {/* Base Price */}
                    <div className="md:col-span-4 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Base Price (₹ INR)</label>
                      <input
                        className="w-full bg-[#ffffff] px-3 py-2 rounded-lg text-sm text-[#1e1b15] border border-[#eee7dc] focus:outline-none"
                        placeholder="399"
                        type="number"
                        step="any"
                        value={drawerForm.price}
                        onChange={(e) => setDrawerForm({ ...drawerForm, price: e.target.value })}
                        required
                      />
                    </div>

                    {/* Discount Price */}
                    <div className="md:col-span-4 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Guild Discount Price (₹)</label>
                      <input
                        className="w-full bg-[#ffffff] px-3 py-2 rounded-lg text-sm text-[#1e1b15] border border-[#eee7dc] focus:outline-none"
                        placeholder="480 (Optional)"
                        type="number"
                        step="any"
                        value={drawerForm.discountPrice}
                        onChange={(e) => setDrawerForm({ ...drawerForm, discountPrice: e.target.value })}
                      />
                    </div>

                    {/* Prep Time */}
                    <div className="md:col-span-4 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Est. Prep Time (Mins)</label>
                      <input
                        className="w-full bg-[#ffffff] px-3 py-2 rounded-lg text-sm text-[#1e1b15] border border-[#eee7dc] focus:outline-none"
                        placeholder="15"
                        type="number"
                        value={drawerForm.prepTime}
                        onChange={(e) => setDrawerForm({ ...drawerForm, prepTime: e.target.value })}
                      />
                    </div>

                    {/* Dietary Classification */}
                    <div className="md:col-span-6 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Dietary Classification</label>
                      <div className="flex items-center gap-6 pt-1 text-sm">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="dietType"
                            checked={drawerForm.isVeg === true}
                            onChange={() => setDrawerForm({ ...drawerForm, isVeg: true })}
                            className="text-[#3f4b35] focus:ring-0"
                          />
                          <span className="flex items-center gap-1 text-green-800 font-medium">
                            <span className="w-2.5 h-2.5 rounded-full bg-green-700"></span> Pure Vegetarian
                          </span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="dietType"
                            checked={drawerForm.isVeg === false}
                            onChange={() => setDrawerForm({ ...drawerForm, isVeg: false })}
                            className="text-[#ba1a1a] focus:ring-0"
                          />
                          <span className="flex items-center gap-1 text-red-800 font-medium">
                            <span className="w-2.5 h-2.5 rounded-full bg-red-700"></span> Non-Vegetarian
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* Daily Portions */}
                    <div className="md:col-span-6 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Daily Batch Portions</label>
                      <div className="flex items-center gap-2">
                        <input
                          className="w-28 bg-[#ffffff] px-3 py-2 rounded-lg text-sm text-[#1e1b15] border border-[#eee7dc] focus:outline-none"
                          type="number"
                          value={drawerForm.portions}
                          onChange={(e) => setDrawerForm({ ...drawerForm, portions: e.target.value })}
                        />
                        <span className="font-mono text-xs text-[#5d3f3d]">portions per day</span>
                      </div>
                    </div>

                    {/* Dish Image URL + Live Preview */}
                    <div className="md:col-span-12 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Dish Image URL</label>
                      <div className="flex items-center gap-3">
                        <input
                          className="flex-1 bg-[#ffffff] px-3 py-2 rounded-lg text-sm text-[#1e1b15] border border-[#eee7dc] focus:outline-none"
                          placeholder="https://images.unsplash.com/..."
                          type="url"
                          value={drawerForm.imageUrl}
                          onChange={(e) => setDrawerForm({ ...drawerForm, imageUrl: e.target.value })}
                        />
                        {drawerForm.imageUrl && (
                          <img
                            src={drawerForm.imageUrl}
                            alt="Dish preview"
                            className="w-14 h-14 rounded-lg object-cover border border-[#eee7dc] shrink-0"
                          />
                        )}
                      </div>
                    </div>

                    {isAdmin && allRestaurants.length > 0 && (
                      <div className="md:col-span-12 space-y-1">
                        <label className="font-mono text-xs uppercase font-bold text-[#191816]">Assigned Restaurant (Admin)</label>
                        <select
                          className="w-full bg-[#ffffff] px-3 py-2 rounded-lg text-sm text-[#1e1b15] border border-[#eee7dc] focus:outline-none"
                          value={drawerForm.restaurantId}
                          onChange={(e) => {
                            const picked = allRestaurants.find(r => r.id === e.target.value);
                            setDrawerForm({
                              ...drawerForm,
                              restaurantId: e.target.value,
                              restaurantName: picked?.name || '',
                            });
                          }}
                        >
                          <option value="">-- Select Restaurant --</option>
                          {allRestaurants.map(r => (
                            <option key={r.id} value={r.id}>{r.name} ({r.id})</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Tags */}
                    <div className="md:col-span-12 space-y-1">
                      <label className="font-mono text-xs uppercase font-bold text-[#191816]">Kitchen & Apothecary Tags</label>
                      <input
                        className="w-full bg-[#ffffff] px-3 py-2 rounded-lg text-sm text-[#1e1b15] border border-[#eee7dc] focus:outline-none"
                        placeholder="e.g. Woodfired, Sourdough, Fermented, Chef Signature"
                        type="text"
                        value={drawerForm.tags}
                        onChange={(e) => setDrawerForm({ ...drawerForm, tags: e.target.value })}
                      />
                    </div>

                    {/* Actions */}
                    <div className="md:col-span-12 flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsDrawerOpen(false)}
                        className="px-4 py-2 bg-[#ffffff] hover:bg-[#eee7dc] text-[#191816] rounded-lg text-xs font-mono uppercase tracking-wider font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-6 py-2 bg-[#c20019] hover:bg-[#950010] text-white rounded-lg text-xs font-mono uppercase tracking-wider font-bold shadow-sm transition-all"
                      >
                        {editingDishId ? 'Save Formula Updates' : 'Publish to Live Menu'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* FOOD DISHES INVENTORY TABLE (DESKTOP) / CARDS (MOBILE) */}
              {loadingDishes ? (
                <div className="bg-[#ffffff] p-8 rounded-xl border border-[#eee7dc] text-center font-mono text-xs text-[#5d3f3d]">
                  Loading kitchen catalog...
                </div>
              ) : !isMobile ? (
                /* DESKTOP TABLE VIEW */
                <div className="bg-[#ffffff] rounded-xl border border-[#eee7dc] shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#faf3e8] text-[#5d3f3d] font-mono text-xs uppercase tracking-wider border-b border-[#eee7dc]">
                          <th className="py-3 px-4 font-semibold">Item & Classification</th>
                          <th className="py-3 px-4 font-semibold">Category</th>
                          <th className="py-3 px-4 font-semibold">Base Price</th>
                          <th className="py-3 px-4 font-semibold">Live Stock State (86'ing)</th>
                          <th className="py-3 px-4 font-semibold text-center">Daily Sold</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eee7dc] text-sm">
                        {filteredDishes.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="py-8 text-center text-[#5d3f3d] font-mono text-xs">
                              No items matching query "{dishSearch}".
                            </td>
                          </tr>
                        ) : (
                          filteredDishes.map((dish) => (
                            <tr
                              key={dish.fid}
                              className={`hover:bg-[#faf3e8]/50 transition-colors ${
                                !dish.inStock ? 'bg-[#ffdad6]/20' : ''
                              }`}
                            >
                              {/* Item Name */}
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3">
                                  <span className={`w-3 h-3 border p-0.5 flex items-center justify-center shrink-0 ${
                                    dish.isVeg ? 'border-green-700' : 'border-red-700'
                                  }`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${dish.isVeg ? 'bg-green-700' : 'bg-red-700'}`}></span>
                                  </span>
                                  <div>
                                    <span className={`font-semibold text-base block ${
                                      dish.inStock ? 'text-[#191816]' : 'text-[#5d3f3d] line-through opacity-75'
                                    }`}>
                                      {dish.fname}
                                    </span>
                                    <span className="font-mono text-[11px] text-[#5d3f3d]">
                                      SKU: {dish.fid} • Prep: {dish.prepTime}m
                                    </span>
                                  </div>
                                </div>
                              </td>

                              {/* Category */}
                              <td className="py-3.5 px-4">
                                <span className="px-2 py-0.5 rounded bg-[#f4ede2] text-[#191816] font-mono text-xs">
                                  {dish.category}
                                </span>
                              </td>

                              {/* Price */}
                              <td className="py-3.5 px-4">
                                <div className="font-mono font-bold text-[#191816]">₹{dish.price}</div>
                                {dish.discountPrice && (
                                  <span className="font-mono text-[11px] text-[#916f6b] line-through">₹{dish.discountPrice}</span>
                                )}
                              </td>

                              {/* Stock State & 86'ing Button */}
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => handleToggleStock(dish.fid)}
                                    className={`px-2.5 py-1 rounded font-mono text-xs font-bold flex items-center gap-1.5 transition-colors ${
                                      dish.inStock
                                        ? 'bg-[#d9e7c9] text-[#141e0c] hover:bg-[#bdcbae]'
                                        : 'bg-[#ffdad6] text-[#ba1a1a] hover:bg-[#ffb3ac]'
                                    }`}
                                  >
                                    <span className={`w-2 h-2 rounded-full ${dish.inStock ? 'bg-[#3f4b35]' : 'bg-[#ba1a1a]'}`}></span>
                                    {dish.inStock ? 'IN STOCK' : 'OUT OF STOCK (86\'D)'}
                                  </button>
                                  <span className="font-mono text-xs text-[#5d3f3d]">
                                    {dish.inStock ? `${dish.portions} portions` : 'Auto-paused'}
                                  </span>
                                </div>
                              </td>

                              {/* Daily Sold */}
                              <td className="py-3.5 px-4 text-center">
                                <span className="font-mono font-semibold text-[#191816]">{dish.soldCount} orders</span>
                              </td>

                              {/* Actions */}
                              <td className="py-3.5 px-4 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    onClick={() => handleOpenEditDrawer(dish)}
                                    title="Edit Formula"
                                    className="p-1.5 rounded-lg hover:bg-[#f4ede2] text-[#5d3f3d] hover:text-[#191816]"
                                  >
                                    <span className="material-symbols-outlined text-base">edit</span>
                                  </button>
                                  <button
                                    onClick={() => handleDuplicateDish(dish)}
                                    title="Duplicate Dish"
                                    className="p-1.5 rounded-lg hover:bg-[#f4ede2] text-[#5d3f3d] hover:text-[#191816]"
                                  >
                                    <span className="material-symbols-outlined text-base">content_copy</span>
                                  </button>
                                  <button
                                    onClick={() => handleDeleteDish(dish.fid, dish.fname)}
                                    title="Purge Dish"
                                    className="p-1.5 rounded-lg hover:bg-[#ffdad6] text-[#ba1a1a]"
                                  >
                                    <span className="material-symbols-outlined text-base">delete</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                /* MOBILE CARDS VIEW */
                <div className="space-y-3">
                  {filteredDishes.length === 0 ? (
                    <div className="bg-[#ffffff] p-6 rounded-xl border border-[#eee7dc] text-center font-mono text-xs text-[#5d3f3d]">
                      No items matching query.
                    </div>
                  ) : (
                    filteredDishes.map((dish) => (
                      <div
                        key={dish.fid}
                        className={`bg-[#ffffff] rounded-xl p-3.5 border border-[#eee7dc] shadow-sm flex flex-col gap-2.5 ${
                          !dish.inStock ? 'opacity-80 bg-[#ffdad6]/20' : ''
                        }`}
                      >
                        <div className="flex gap-3">
                          {dish.imageUrl ? (
                            <img
                              src={dish.imageUrl}
                              alt={dish.fname}
                              className="w-16 h-16 rounded-lg object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-lg bg-[#faf3e8] flex items-center justify-center text-[#950010] shrink-0">
                              <span className="material-symbols-outlined text-2xl">restaurant</span>
                            </div>
                          )}

                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span className={`font-bold text-sm truncate ${!dish.inStock ? 'line-through text-[#5d3f3d]' : 'text-[#191816]'}`}>
                                  {dish.fname}
                                </span>
                                <span className={`w-2 h-2 rounded-full shrink-0 ${dish.isVeg ? 'bg-green-700' : 'bg-red-700'}`}></span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 text-xs">
                                <span className="font-mono text-[10px] text-[#8E9982] uppercase font-semibold">{dish.category}</span>
                                <span className="text-[#5d3f3d]">•</span>
                                <span className="font-mono text-[11px] text-[#5d3f3d]">{dish.soldCount} sold today</span>
                              </div>
                            </div>

                            <div className="flex items-baseline justify-between mt-1">
                              <div className="flex items-baseline gap-1.5">
                                <span className="font-mono font-bold text-sm text-[#191816]">₹{dish.price}</span>
                                {dish.discountPrice && (
                                  <span className="font-mono text-[10px] text-[#916f6b] line-through">₹{dish.discountPrice}</span>
                                )}
                              </div>
                              <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded font-bold ${
                                dish.inStock ? 'bg-[#d9e7c9] text-[#141e0c]' : 'bg-[#ffdad6] text-[#ba1a1a]'
                              }`}>
                                {dish.inStock ? `${dish.portions} in stock` : '86\'d (Paused)'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Mobile Quick Action Bar */}
                        <div className="flex items-center justify-between pt-2 border-t border-[#eee7dc] text-xs">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleOpenEditDrawer(dish)}
                              className="p-1 text-[#5d3f3d] hover:text-[#191816]"
                            >
                              <span className="material-symbols-outlined text-lg">edit</span>
                            </button>
                            <button
                              onClick={() => handleDuplicateDish(dish)}
                              className="p-1 text-[#5d3f3d] hover:text-[#191816]"
                            >
                              <span className="material-symbols-outlined text-lg">content_copy</span>
                            </button>
                            <button
                              onClick={() => handleDeleteDish(dish.fid, dish.fname)}
                              className="p-1 text-[#ba1a1a]"
                            >
                              <span className="material-symbols-outlined text-lg">delete</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-[#5d3f3d]">Active on Store</span>
                            <button
                              onClick={() => handleToggleStock(dish.fid)}
                              className={`w-10 h-5 rounded-full p-0.5 transition-colors relative flex items-center ${
                                dish.inStock ? 'bg-[#191816]' : 'bg-[#e8e2d7]'
                              }`}
                            >
                              <span className={`w-4 h-4 bg-[#fff8ef] rounded-full transition-transform shadow-sm ${
                                dish.inStock ? 'translate-x-5' : 'translate-x-0'
                              }`}></span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              RIGHT SIDEBAR: SETTLEMENTS & PARTNER DOSSIER (4 Cols)
          ───────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* CARD 1: FINANCIAL SETTLEMENTS & PAYOUTS */}
            <div className="bg-[#ffffff] p-5 rounded-xl border border-[#eee7dc] shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-1 border-b border-[#eee7dc]">
                <div>
                  <span className="font-mono text-xs uppercase tracking-wider text-[#5d3f3d]">Settlements & Ledger</span>
                  <h4 className="text-base font-bold text-[#191816]" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
                    Upcoming Escrow Payout
                  </h4>
                </div>
                <span className="px-2 py-0.5 bg-[#eee7dc] text-[#191816] font-mono text-[10px] rounded uppercase font-bold">
                  T+2 Cycle
                </span>
              </div>

              {/* Big Amount Card */}
              <div className="bg-[#faf3e8] p-4 rounded-xl text-[#191816] border border-[#eee7dc]">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#916f6b] block">Estimated Net Payout (88%)</span>
                <div className="text-3xl font-bold tracking-tight text-[#950010] mt-1" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
                  ₹{netPayout.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <p className="font-mono text-xs text-[#5d3f3d] mt-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs text-[#8E9982]">schedule</span> Based on {activeOrders.length} active/completed orders
                </p>
              </div>

              <div className="space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between py-1 border-b border-[#eee7dc]/60">
                  <span className="text-[#5d3f3d]">Gross Order Volume:</span>
                  <span className="font-semibold text-[#191816]">₹{grossSales.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-[#eee7dc]/60">
                  <span className="text-[#5d3f3d]">Platform Commission:</span>
                  <span className="text-[#191816] font-semibold">12.0% (₹{(grossSales * 0.12).toFixed(2)})</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-[#5d3f3d]">Settlement Account:</span>
                  <span className="text-[#3f4b35] font-semibold">{currentUser}</span>
                </div>
              </div>

              <button
                onClick={() => window.print()}
                className="block w-full py-2.5 bg-[#faf3e8] hover:bg-[#eee7dc] text-[#191816] text-center rounded-lg font-mono text-xs uppercase tracking-wider font-bold transition-colors cursor-pointer"
              >
                Print Settlement Summary →
              </button>
            </div>

            {/* CARD 2: GUILD KITCHEN SOS CONCIERGE */}
            <div className="bg-[#191816] text-[#fff8ef] p-5 rounded-xl shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#c20019]">support_agent</span>
                <span className="font-mono text-xs uppercase tracking-widest text-[#ffdbd1]">Partner Support Desk</span>
              </div>
              <p className="text-xs text-[#eee7dc] leading-relaxed">
                Manage full coupon promotions or escalated orders directly from the Merchant Admin tools.
              </p>
              <button
                onClick={() => navigate('/adminorderdtls')}
                className="w-full mt-2 py-2 bg-[#c20019] hover:bg-[#950010] text-white rounded-lg font-mono text-xs uppercase font-bold tracking-wider transition-colors cursor-pointer"
              >
                Open Full Order Ledger
              </button>
            </div>

            {/* CARD 3: HARDWARE & DISPATCH PRINTER STATUS */}
            <div className="bg-[#ffffff] p-5 rounded-xl border border-[#eee7dc] shadow-sm space-y-2.5 text-xs font-mono">
              <div className="flex items-center justify-between text-[#191816] font-bold">
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-[#8E9982]">print</span>
                  Kitchen KOT Print
                </span>
                <span className="text-[#3f4b35]">BROWSER PRINT</span>
              </div>
              <p className="text-[#5d3f3d]">Print active kitchen tickets using your connected browser or thermal printer.</p>
              <button
                onClick={() => window.print()}
                className="w-full py-1.5 bg-[#faf3e8] hover:bg-[#eee7dc] rounded text-[#191816] font-bold uppercase transition-colors cursor-pointer"
              >
                Print Current Screen
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* ─────────────────────────────────────────────────────────────
          MOBILE FIXED BOTTOM NAVIGATION
      ───────────────────────────────────────────────────────────── */}
      {isMobile && (
        <nav className="fixed bottom-0 inset-x-0 z-50 bg-[#fff8ef]/95 backdrop-blur-xl border-t border-[#eee7dc] shadow-[0_-1px_8px_rgba(0,0,0,0.04)]">
          <div className="flex justify-around items-center h-16 px-2">
            <button
              onClick={() => { setMobileNavTab('live-kot'); setActiveTab('incoming'); }}
              className={`relative flex flex-col items-center justify-center flex-1 h-12 transition-colors ${
                mobileNavTab === 'live-kot' ? 'text-[#c20019] font-bold' : 'text-[#5d3f3d]'
              }`}
            >
              <div className="relative">
                <span className="material-symbols-outlined text-xl">receipt_long</span>
                {incomingCount > 0 && (
                  <span className="absolute -top-1 -right-2 bg-[#c20019] text-white font-mono text-[9px] px-1 rounded-full">
                    {incomingCount}
                  </span>
                )}
              </div>
              <span className="font-mono text-[10px] mt-0.5">Live KOT</span>
            </button>

            <button
              onClick={() => setMobileNavTab('menu')}
              className={`flex flex-col items-center justify-center flex-1 h-12 transition-colors ${
                mobileNavTab === 'menu' ? 'text-[#c20019] font-bold' : 'text-[#5d3f3d]'
              }`}
            >
              <span className="material-symbols-outlined text-xl">restaurant_menu</span>
              <span className="font-mono text-[10px] mt-0.5">Catalog</span>
            </button>

            <button
              onClick={() => {
                setMobileNavTab('earnings');
                toast(`Net Payout Estimate: ₹${netPayout.toFixed(2)} across ${activeOrders.length} orders`);
              }}
              className={`flex flex-col items-center justify-center flex-1 h-12 transition-colors ${
                mobileNavTab === 'earnings' ? 'text-[#c20019] font-bold' : 'text-[#5d3f3d]'
              }`}
            >
              <span className="material-symbols-outlined text-xl">account_balance_wallet</span>
              <span className="font-mono text-[10px] mt-0.5">Earnings</span>
            </button>

            <button
              onClick={() => {
                setMobileNavTab('store');
                toggleStoreStatus();
              }}
              className={`flex flex-col items-center justify-center flex-1 h-12 transition-colors ${
                mobileNavTab === 'store' ? 'text-[#c20019] font-bold' : 'text-[#5d3f3d]'
              }`}
            >
              <span className="material-symbols-outlined text-xl">storefront</span>
              <span className="font-mono text-[10px] mt-0.5">{isStoreOnline ? 'Online' : 'Paused'}</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
