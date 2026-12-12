import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import BrandLogo from '../common/BrandLogo';

const isAwaitingCourierPickup = (order) => {
  const st = (order?.orderStatus || order?.order_status || '').toUpperCase();
  const assigned = (order?.driverUname || order?.driver_uname || '').trim();
  return st === 'READY_FOR_PICKUP' || (st === 'OUT_FOR_DELIVERY' && !assigned);
};

function DriverDashboard() {
  const navigate = useNavigate();
  const driverUname = localStorage.getItem('user') || 'courier';

  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [isOnline, setIsOnline] = useState(true);
  const [activeTab, setActiveTab] = useState('available'); // 'available' | 'active' | 'history'
  const [availableOrders, setAvailableOrders] = useState([]);
  const [earnings, setEarnings] = useState({ completedTrips: 0, totalEarnings: 0, trips: [] });
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fetchAvailableTasks = useCallback(() => {
    if (!isOnline) {
      setLoading(false);
      return;
    }
    axiosInstance
      .get('/order-dtls/driver/available')
      .then((res) => {
        setAvailableOrders(Array.isArray(res.data) ? res.data : []);
        setSyncError('');
      })
      .catch((err) => {
        setSyncError(err?.response?.data?.error || 'Could not sync dispatch queue.');
      })
      .finally(() => setLoading(false));
  }, [isOnline]);

  const fetchEarnings = useCallback(() => {
    if (!driverUname) return;
    axiosInstance
      .get(`/order-dtls/driver/earnings/${encodeURIComponent(driverUname)}`)
      .then((res) => {
        setEarnings(res.data || { completedTrips: 0, totalEarnings: 0, trips: [] });
      })
      .catch(() => {});
  }, [driverUname]);

  useEffect(() => {
    fetchAvailableTasks();
    fetchEarnings();
    const interval = setInterval(() => {
      fetchAvailableTasks();
      fetchEarnings();
    }, 10000);
    const handleFocusSync = () => {
      if (document.visibilityState !== 'hidden') {
        fetchAvailableTasks();
        fetchEarnings();
      }
    };
    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, [fetchAvailableTasks, fetchEarnings]);

  const acceptTask = (id) => {
    if (busyOrderId) return;
    setBusyOrderId(id);
    const loadingToast = toast.loading('Accepting pickup task...');
    axiosInstance
      .put(`/order-dtls/driver/accept/${id}`, { driverUname })
      .then(() => {
        toast.dismiss(loadingToast);
        toast.success('Trip accepted! Proceed to kitchen for pickup.');
        setActiveTab('active');
        fetchAvailableTasks();
        fetchEarnings();
      })
      .catch((err) => {
        toast.dismiss(loadingToast);
        toast.error(err.response?.data?.error || 'Failed to accept trip.');
      })
      .finally(() => setBusyOrderId(null));
  };

  const deliverTask = (id) => {
    if (busyOrderId) return;
    setBusyOrderId(id);
    const loadingToast = toast.loading('Confirming customer handover...');
    axiosInstance
      .put(`/order-dtls/driver/deliver/${id}`)
      .then(() => {
        toast.dismiss(loadingToast);
        toast.success('Order delivered! ₹45 credited to your wallet.');
        fetchAvailableTasks();
        fetchEarnings();
      })
      .catch((err) => {
        toast.dismiss(loadingToast);
        toast.error(err.response?.data?.error || 'Failed to mark delivered.');
      })
      .finally(() => setBusyOrderId(null));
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
    toast('Signed out of Fleet Terminal');
    navigate('/driver/login');
  };

  const unassignedOrders = useMemo(
    () =>
      availableOrders
        .filter((o) => {
          const d = (o.driverUname || o.driver_uname || '').trim();
          const st = (o.orderStatus || o.order_status || '').toUpperCase();
          return !d && st !== 'DELIVERED' && st !== 'CANCELLED';
        })
        .sort((a, b) => {
          const aReady = isAwaitingCourierPickup(a) ? 0 : 1;
          const bReady = isAwaitingCourierPickup(b) ? 0 : 1;
          return aReady - bReady;
        }),
    [availableOrders]
  );

  const awaitingPickupCount = useMemo(
    () => unassignedOrders.filter(isAwaitingCourierPickup).length,
    [unassignedOrders]
  );

  const myActiveTrips = useMemo(
    () =>
      availableOrders.filter((o) => {
        const d = (o.driverUname || o.driver_uname || '').trim().toLowerCase();
        const me = (driverUname || '').trim().toLowerCase();
        const st = (o.orderStatus || o.order_status || '').toUpperCase();
        return Boolean(d) && d === me && st !== 'DELIVERED' && st !== 'CANCELLED';
      }),
    [availableOrders, driverUname]
  );

  const completedTripsList = useMemo(
    () => (Array.isArray(earnings.trips) ? earnings.trips : []),
    [earnings]
  );

  const displayedOrders = activeTab === 'available' ? unassignedOrders : myActiveTrips;

  return (
    <div
      className="bg-[#fff8ef] text-[#1e1b15] min-h-screen flex flex-col antialiased selection:bg-[#C20019] selection:text-white"
      style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
    >
      {/* FIXED EDITORIAL BOTANICAL HEADER */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#fff8ef]/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#eee7dc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 cursor-pointer" onClick={() => navigate('/')}>
            <BrandLogo size="md" />
            <span className="hidden sm:inline-block font-mono text-[11px] uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#faf3e8] border border-[#eee7dc] text-[#5d3f3d] font-bold">
              Fleet Terminal
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Online / Offline Duty Pill */}
            <button
              type="button"
              onClick={() => {
                setIsOnline((prev) => {
                  const next = !prev;
                  toast(next ? 'Duty status: Online & receiving pickups' : 'Duty status: Paused (Offline)');
                  return next;
                });
              }}
              className={`px-3.5 py-2 rounded-full text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer border ${
                isOnline
                  ? 'bg-[#d9e7c9] text-[#141e0c] border-[#8E9982]'
                  : 'bg-[#ffdad6] text-[#930010] border-[#e6bdb9]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${isOnline ? 'bg-[#3f4b35] animate-pulse' : 'bg-[#C20019]'}`}
              ></span>
              <span>{isOnline ? 'Online' : 'Offline'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                fetchAvailableTasks();
                fetchEarnings();
                toast.success('Dispatch queue synced');
              }}
              aria-label="Sync Dispatch"
              className="p-2 rounded-full bg-[#faf3e8] hover:bg-[#eee7dc] border border-[#eee7dc] text-[#191816] cursor-pointer flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[19px]">refresh</span>
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsProfileOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#faf3e8] border border-[#eee7dc] hover:bg-[#f4ede2] cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-[#C20019] text-white flex items-center justify-center font-mono text-xs font-bold">
                  {driverUname.slice(0, 2).toUpperCase()}
                </div>
                <span className="hidden md:inline font-mono text-xs font-semibold text-[#191816]">
                  {driverUname}
                </span>
                <span className="material-symbols-outlined text-base text-[#5d3f3d]">expand_more</span>
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-[#eee7dc] rounded-2xl shadow-lg py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#eee7dc]">
                    <div className="text-xs font-bold text-[#191816]">@{driverUname}</div>
                    <div className="text-[11px] font-mono text-[#3f4b35] uppercase">Active Fleet Courier</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigate('/');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-[#1e1b15] hover:bg-[#faf3e8] flex items-center gap-2 cursor-pointer bg-transparent border-0"
                  >
                    <span className="material-symbols-outlined text-base">storefront</span> Browse Storefront
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigate('/account');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-[#1e1b15] hover:bg-[#faf3e8] flex items-center gap-2 cursor-pointer bg-transparent border-0"
                  >
                    <span className="material-symbols-outlined text-base">person</span> Member Account
                  </button>
                  <div className="border-t border-[#eee7dc] my-1"></div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs text-[#C20019] font-bold hover:bg-[#ffdad6]/50 flex items-center gap-2 cursor-pointer bg-transparent border-0"
                  >
                    <span className="material-symbols-outlined text-base">logout</span> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-28 pb-24 flex-1 space-y-8">
        {/* Welcome & Status Banner */}
        <section className="bg-white rounded-3xl border border-[#eee7dc] p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] uppercase tracking-widest text-[#C20019] font-bold">
              Zayka Courier Command
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#191816] tracking-tight">
              Welcome back, {driverUname}
            </h1>
            <p className="text-xs sm:text-sm text-[#5d3f3d]">
              {isOnline
                ? 'Live dispatch queue auto-refreshes every 10 seconds with nearby kitchen pickups.'
                : 'Your fleet radio is paused. Switch Online to receive dispatch requests.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-[#faf3e8] border border-[#eee7dc] flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[#3f4b35] text-xl">verified</span>
              <div>
                <div className="font-mono text-[10px] uppercase text-[#70675E]">Base Rate</div>
                <div className="font-mono text-sm font-bold text-[#191816]">₹45 / Delivery</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOnline((prev) => !prev)}
              className={`px-5 py-3 rounded-2xl font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition shadow-sm border-0 ${
                isOnline
                  ? 'bg-[#191816] hover:bg-black text-white'
                  : 'bg-[#C20019] hover:bg-[#950010] text-white'
              }`}
            >
              {isOnline ? 'Pause Duty' : 'Go Online Now'}
            </button>
          </div>
        </section>

        {/* KPI SUMMARY CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">Completed Trips</span>
              <div
                className="text-3xl font-bold text-[#191816] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {earnings.completedTrips ?? 0}
              </div>
              <span className="text-xs text-[#3f4b35] font-medium">Verified handovers</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#faf3e8] border border-[#eee7dc] flex items-center justify-center text-[#C20019]">
              <span className="material-symbols-outlined text-2xl">package_2</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">Wallet Earnings</span>
              <div
                className="text-3xl font-bold text-[#3f4b35] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                ₹{Number(earnings.totalEarnings || 0).toLocaleString('en-IN')}
              </div>
              <span className="text-xs text-[#70675E] font-medium">Instant trip credit</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#d9e7c9]/60 flex items-center justify-center text-[#3f4b35]">
              <span className="material-symbols-outlined text-2xl">account_balance_wallet</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#eee7dc] shadow-sm flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#70675E]">Active Queue</span>
              <div
                className="text-3xl font-bold text-[#C20019] mt-1"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {myActiveTrips.length}{' '}
                <span className="text-sm font-normal text-[#70675E]">
                  / {unassignedOrders.length} open
                </span>
              </div>
              <span className="text-xs text-[#70675E] font-medium">
                {awaitingPickupCount > 0 ? `${awaitingPickupCount} awaiting courier pickup` : 'Assigned vs available'}
              </span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#C20019]/10 flex items-center justify-center text-[#C20019]">
              <span className="material-symbols-outlined text-2xl">two_wheeler</span>
            </div>
          </div>
        </section>

        {/* PIPELINE TABS */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 bg-[#faf3e8] p-1.5 rounded-2xl border border-[#eee7dc]">
              {[
                { id: 'available', label: `Available Pickups (${unassignedOrders.length})` },
                { id: 'active', label: `My Active Trips (${myActiveTrips.length})` },
                { id: 'history', label: `Trip History (${completedTripsList.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-xl font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition border-0 ${
                    activeTab === tab.id
                      ? 'bg-[#191816] text-white shadow-sm'
                      : 'bg-transparent text-[#5d3f3d] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                fetchAvailableTasks();
                fetchEarnings();
              }}
              className="px-4 py-2 rounded-xl bg-white hover:bg-[#faf3e8] border border-[#eee7dc] text-xs font-mono font-bold uppercase tracking-wider text-[#191816] flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">sync</span>
              <span>Refresh Queue</span>
            </button>
          </div>

          {syncError && activeTab !== 'history' && isOnline && (
            <div className="bg-[#ffdad6] border border-[#e6bdb9] text-[#930010] rounded-2xl px-4 py-3 text-xs font-mono flex items-center justify-between gap-3">
              <span>{syncError}</span>
              <button
                type="button"
                onClick={fetchAvailableTasks}
                className="px-3 py-1 rounded-lg bg-[#930010] text-white font-bold uppercase cursor-pointer border-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* CONTENT BY TAB */}
          {activeTab === 'history' ? (
            completedTripsList.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#eee7dc] p-12 text-center space-y-2">
                <span className="material-symbols-outlined text-4xl text-[#B8B3A8]">history</span>
                <h3 className="font-serif text-xl font-bold text-[#191816]">No Completed Trips Yet</h3>
                <p className="text-xs text-[#70675E]">
                  Accept an available pickup and confirm delivery to log earnings here.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#eee7dc] overflow-hidden shadow-sm">
                <div className="divide-y divide-[#eee7dc]">
                  {completedTripsList.map((trip, idx) => (
                    <div key={trip.id || idx} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#faf3e8] border border-[#eee7dc] text-[#191816]">
                            #ORD-{trip.id}
                          </span>
                          <span className="font-bold text-sm text-[#191816]">
                            {trip.fname} × {trip.qty || 1}
                          </span>
                        </div>
                        <p className="text-xs text-[#70675E] truncate max-w-md">
                          {trip.deliveryAddress || 'Customer Address'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 rounded-full bg-[#d9e7c9] text-[#141e0c] font-mono text-[10px] font-bold uppercase">
                          {(trip.orderStatus || 'PAID').toUpperCase()}
                        </span>
                        <span className="font-mono text-sm font-bold text-[#3f4b35]">
                          +₹{Number(trip.driverEarning ?? 45).toFixed(0)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : !isOnline ? (
            <div className="bg-white rounded-3xl border border-[#eee7dc] p-12 text-center space-y-3">
              <span className="material-symbols-outlined text-5xl text-[#C20019]">pause_circle</span>
              <h3 className="font-serif text-2xl font-bold text-[#191816]">Fleet Radio Paused</h3>
              <p className="text-xs sm:text-sm text-[#70675E] max-w-md mx-auto">
                You are currently marked Offline. Switch back Online to receive live restaurant pickup requests.
              </p>
              <button
                type="button"
                onClick={() => setIsOnline(true)}
                className="px-6 py-2.5 rounded-xl bg-[#C20019] hover:bg-[#950010] text-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer border-0"
              >
                Resume Online Duty
              </button>
            </div>
          ) : loading ? (
            <div className="bg-white rounded-3xl border border-[#eee7dc] p-12 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-[#C20019] border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="font-mono text-xs text-[#70675E] uppercase tracking-wider">
                Scanning for nearby pickup orders...
              </p>
            </div>
          ) : displayedOrders.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#eee7dc] p-12 text-center space-y-2">
              <span className="material-symbols-outlined text-5xl text-[#B8B3A8]">
                {activeTab === 'available' ? 'inventory_2' : 'two_wheeler'}
              </span>
              <h3 className="font-serif text-xl font-bold text-[#191816]">
                {activeTab === 'available' ? 'No Open Pickups Right Now' : 'No Active Trips Assigned'}
              </h3>
              <p className="text-xs text-[#70675E]">
                {activeTab === 'available'
                  ? 'New dispatch tickets will appear here automatically as kitchens prepare orders.'
                  : 'Accept an order from Available Pickups to begin your route.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayedOrders.map((ord, idx) => {
                const assignedDriver = (ord.driverUname || ord.driver_uname || '').trim();
                const isMyTrip = assignedDriver.toLowerCase() === (driverUname || '').trim().toLowerCase();
                const currentStatus = (ord.orderStatus || ord.order_status || 'PAID').toUpperCase();
                const awaitingPickup = isAwaitingCourierPickup(ord);
                const statusLabel = awaitingPickup ? 'Awaiting Courier Pickup' : currentStatus.replace(/_/g, ' ');
                const address = ord.deliveryAddress || ord.delivery_address || 'Customer Location';
                const phone = ord.phoneNumber || ord.phone_number || '';
                const orderId = ord.id || ord.ID;

                return (
                  <article
                    key={orderId || idx}
                    className={`bg-white rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-sm transition-all ${
                      isMyTrip
                        ? 'border-2 border-[#3f4b35]'
                        : awaitingPickup
                        ? 'border-2 border-[#C20019]/50'
                        : 'border border-[#eee7dc]'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center flex-wrap gap-2">
                            <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#faf3e8] border border-[#eee7dc] text-[#950010]">
                              #ORD-{orderId}
                            </span>
                            <span
                              className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                awaitingPickup
                                  ? 'bg-[#d9e7c9] text-[#141e0c]'
                                  : currentStatus === 'OUT_FOR_DELIVERY'
                                  ? 'bg-[#191816] text-white'
                                  : 'bg-[#eee7dc] text-[#191816]'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </div>
                          <h3 className="font-bold text-base text-[#191816] mt-2">
                            {ord.fname || ord.FNAME} × {ord.qty || ord.QTY || 1}
                          </h3>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-[#d9e7c9] text-[#141e0c] font-mono text-xs font-bold shrink-0">
                          +₹45
                        </span>
                      </div>

                      <div className="bg-[#faf3e8] rounded-xl p-3.5 border border-[#eee7dc] space-y-2 text-xs text-[#5d3f3d]">
                        <div className="flex items-start gap-2">
                          <span className="material-symbols-outlined text-[16px] text-[#C20019] shrink-0 mt-0.5">
                            location_on
                          </span>
                          <div>
                            <span className="font-bold text-[#191816] block">Drop Destination</span>
                            <span>{address}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-[#eee7dc]">
                          <span className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[15px] text-[#70675E]">person</span>
                            <span className="font-semibold text-[#191816]">{ord.uname || ord.UNAME}</span>
                          </span>
                          {phone ? (
                            <a
                              href={`tel:${phone}`}
                              className="flex items-center gap-1 font-mono font-bold text-[#C20019] hover:underline no-underline"
                            >
                              <span className="material-symbols-outlined text-[14px]">call</span>
                              <span>{phone}</span>
                            </a>
                          ) : (
                            <span className="font-mono text-[11px] text-[#70675E]">No phone</span>
                          )}
                        </div>

                        {ord.notes && (
                          <div className="pt-1 border-t border-[#eee7dc] text-[11px] italic text-[#70675E]">
                            Note: {ord.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    {isMyTrip ? (
                      <button
                        type="button"
                        disabled={busyOrderId === orderId}
                        onClick={() => deliverTask(orderId)}
                        className="w-full py-3 rounded-xl bg-[#3f4b35] hover:bg-[#2d3726] text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer border-0 disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[17px]">check_circle</span>
                        <span>Confirm Delivery Handover (+₹45)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(assignedDriver && !isMyTrip) || busyOrderId === orderId}
                        onClick={() => acceptTask(orderId)}
                        className={`w-full py-3 rounded-xl font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition border-0 ${
                          assignedDriver && !isMyTrip
                            ? 'bg-[#e8e1d5] text-[#70675E] cursor-not-allowed'
                            : 'bg-[#C20019] hover:bg-[#950010] text-white cursor-pointer shadow-sm'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[17px]">two_wheeler</span>
                        <span>{assignedDriver && !isMyTrip ? 'Already Assigned' : 'Accept Pickup Task'}</span>
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* MOBILE BOTTOM NAVIGATION */}
      {isMobile && (
        <nav className="fixed bottom-0 inset-x-0 z-50 bg-[#fff8ef]/95 backdrop-blur-xl border-t border-[#eee7dc] shadow-[0_-1px_8px_rgba(0,0,0,0.04)]">
          <div className="flex justify-around items-center h-16 px-2">
            <button
              type="button"
              onClick={() => setActiveTab('available')}
              className={`flex flex-col items-center justify-center flex-1 h-12 bg-transparent border-0 cursor-pointer ${
                activeTab === 'available' ? 'text-[#C20019] font-bold' : 'text-[#5d3f3d]'
              }`}
            >
              <span className="material-symbols-outlined text-xl">local_shipping</span>
              <span className="font-mono text-[10px] mt-0.5">Pickups ({unassignedOrders.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('active')}
              className={`flex flex-col items-center justify-center flex-1 h-12 bg-transparent border-0 cursor-pointer ${
                activeTab === 'active' ? 'text-[#C20019] font-bold' : 'text-[#5d3f3d]'
              }`}
            >
              <span className="material-symbols-outlined text-xl">two_wheeler</span>
              <span className="font-mono text-[10px] mt-0.5">Active ({myActiveTrips.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex flex-col items-center justify-center flex-1 h-12 bg-transparent border-0 cursor-pointer ${
                activeTab === 'history' ? 'text-[#C20019] font-bold' : 'text-[#5d3f3d]'
              }`}
            >
              <span className="material-symbols-outlined text-xl">account_balance_wallet</span>
              <span className="font-mono text-[10px] mt-0.5">Trips ({completedTripsList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setIsOnline((prev) => !prev)}
              className={`flex flex-col items-center justify-center flex-1 h-12 bg-transparent border-0 cursor-pointer ${
                isOnline ? 'text-[#3f4b35] font-bold' : 'text-[#C20019] font-bold'
              }`}
            >
              <span className="material-symbols-outlined text-xl">power_settings_new</span>
              <span className="font-mono text-[10px] mt-0.5">{isOnline ? 'Online' : 'Offline'}</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}

export default DriverDashboard;
