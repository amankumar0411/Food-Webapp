import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import ProfileMobile from './profile/ProfileMobile';
import ProfileDesktop from './profile/ProfileDesktop';
import DishReviewsModal from '../common/DishReviewsModal';

function Account() {
  const navigate = useNavigate();
  const currentUser = localStorage.getItem('user');

  const [profile, setProfile] = useState({ uname: '', nm: '', email: '', phno: '', role: '' });
  const [orderStats, setOrderStats] = useState({
    totalOrders: 0,
    totalSpent: 0,
    rewardsPoints: 0,
    favoriteCuisine: 'No orders yet',
    tier: 'Botanical Guild Patron',
  });
  const [orderHistory, setOrderHistory] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [activeModal, setActiveModal] = useState(null); // 'profile' | 'address' | 'payment' | 'orders' | 'notifications' | 'support'
  const [reviewDish, setReviewDish] = useState(null);

  // Forms state
  const [profileForm, setProfileForm] = useState({ nm: '', email: '', phno: '' });
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '' });
  const [addressForm, setAddressForm] = useState({ label: 'Home', fullAddress: '', tagInfo: '', isDefault: true });
  const [paymentForm, setPaymentForm] = useState({ type: 'UPI', provider: 'Google Pay', maskedDetails: '', isDefault: true });
  const [notifPrefs, setNotifPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('zayka_notif_prefs') || '{"orderUpdates":true,"promos":true,"sound":true}');
    } catch {
      return { orderUpdates: true, promos: true, sound: true };
    }
  });

  const favoritesCount = (() => {
    try {
      const favs = JSON.parse(localStorage.getItem('zayka_favorites') || '{}');
      return Object.values(favs).filter(Boolean).length;
    } catch {
      return 0;
    }
  })();

  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const refreshAddresses = useCallback((uname) => {
    axiosInstance.get(`/api/addresses/${uname}`)
      .then((res) => setAddresses(Array.isArray(res.data) ? res.data : []))
      .catch(() => setAddresses([]));
  }, []);

  const refreshPaymentMethods = useCallback((uname) => {
    axiosInstance.get(`/api/payment-methods/${uname}`)
      .then((res) => setPaymentMethods(Array.isArray(res.data) ? res.data : []))
      .catch(() => setPaymentMethods([]));
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    axiosInstance.get(`/register/profile/${currentUser}`)
      .then((res) => {
        if (res.data) {
          setProfile(res.data);
          setProfileForm({
            nm: res.data.nm || '',
            email: res.data.email || '',
            phno: res.data.phno || '',
          });
        }
      })
      .catch(() => {
        const fallback = { uname: currentUser, nm: currentUser, email: '', phno: '' };
        setProfile(fallback);
        setProfileForm({ nm: currentUser, email: '', phno: '' });
      });

    axiosInstance.get(`/order-dtls/stats/${currentUser}`)
      .then((res) => { if (res.data) setOrderStats(res.data); })
      .catch(() => {});

    axiosInstance.get(`/order-dtls/user/${currentUser}`)
      .then((res) => setOrderHistory(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});

    refreshAddresses(currentUser);
    refreshPaymentMethods(currentUser);
  }, [currentUser, refreshAddresses, refreshPaymentMethods]);

  const displayName = profile.nm || currentUser || 'Member';
  const getInitials = (name) => {
    if (!name) return 'MB';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };
  const initials = getInitials(displayName);
  const phoneDisplay = profile.phno ? (profile.phno.startsWith('+') ? profile.phno : `+91 ${profile.phno}`) : 'No phone saved';
  const emailDisplay = profile.email || 'No email saved';
  const contactString = `${phoneDisplay} • ${emailDisplay}`;

  const handleReorder = (order) => {
    if (!order || !order.fid) {
      navigate('/');
      return;
    }
    const toastId = toast.loading(`Reordering ${order.fname}...`);
    axiosInstance.post('/orders/add', {
      fid: order.fid,
      fname: order.fname,
      qty: order.qty || 1,
      uname: currentUser,
    })
      .then(() => {
        toast.dismiss(toastId);
        toast.success(`Reordered ${order.fname}! Heading to checkout`);
        navigate('/billing');
      })
      .catch(() => {
        toast.dismiss(toastId);
        toast.error('Could not reorder item');
      });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosInstance.put(`/register/profile/${currentUser}`, profileForm);
      if (res.data) {
        setProfile(res.data);
      }
      toast.success('Profile details updated');
      setActiveModal(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update profile');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwordForm.oldPassword || passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    try {
      await axiosInstance.put(`/register/change-password/${currentUser}`, passwordForm);
      toast.success('Password changed successfully');
      setPasswordForm({ oldPassword: '', newPassword: '' });
      setActiveModal(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Incorrect current password');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!addressForm.label.trim() || !addressForm.fullAddress.trim()) {
      toast.error('Label and full address are required');
      return;
    }
    try {
      await axiosInstance.post('/api/addresses', {
        label: addressForm.label.trim(),
        fullAddress: addressForm.fullAddress.trim(),
        tagInfo: addressForm.tagInfo.trim(),
        default: addressForm.isDefault,
      });
      toast.success('Address saved');
      setAddressForm({ label: 'Home', fullAddress: '', tagInfo: '', isDefault: false });
      refreshAddresses(currentUser);
      setActiveModal(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save address');
    }
  };

  const handleSetDefaultAddress = (addrId) => {
    axiosInstance.put(`/api/addresses/${addrId}/default`)
      .then(() => {
        toast.success('Default delivery address updated');
        refreshAddresses(currentUser);
      })
      .catch(() => toast.error('Could not update default address'));
  };

  const handleDeleteAddress = (addrId) => {
    axiosInstance.delete(`/api/addresses/${addrId}`)
      .then(() => {
        toast.success('Address removed');
        refreshAddresses(currentUser);
      })
      .catch(() => toast.error('Could not remove address'));
  };

  const handleAddPaymentMethod = async (e) => {
    e.preventDefault();
    if (!paymentForm.provider.trim() || !paymentForm.maskedDetails.trim()) {
      toast.error('Provider and details are required');
      return;
    }
    try {
      await axiosInstance.post('/api/payment-methods', {
        type: paymentForm.type,
        provider: paymentForm.provider.trim(),
        maskedDetails: paymentForm.maskedDetails.trim(),
        default: paymentForm.isDefault,
      });
      toast.success('Payment method saved');
      setPaymentForm({ type: 'UPI', provider: 'Google Pay', maskedDetails: '', isDefault: false });
      refreshPaymentMethods(currentUser);
      setActiveModal(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save payment method');
    }
  };

  const handleSetDefaultPayment = (pmId) => {
    axiosInstance.put(`/api/payment-methods/${pmId}/default`)
      .then(() => {
        toast.success('Default payment method updated');
        refreshPaymentMethods(currentUser);
      })
      .catch(() => toast.error('Could not update default payment method'));
  };

  const handleDeletePayment = (pmId) => {
    axiosInstance.delete(`/api/payment-methods/${pmId}`)
      .then(() => {
        toast.success('Payment method removed');
        refreshPaymentMethods(currentUser);
      })
      .catch(() => toast.error('Could not remove payment method'));
  };

  const handleToggleNotifPref = (key) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('zayka_notif_prefs', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    toast.success('Notification preference saved');
  };

  const handleLogout = async () => {
    try {
      if (localStorage.getItem('token')) {
        await axiosInstance.post('/register/logout');
      }
    } catch {
      // Proceed with local logout even if server fails
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('role');
    localStorage.removeItem('fullName');
    toast.success('Successfully logged out.');
    navigate('/login');
  };

  const sharedProps = {
    displayName,
    initials,
    contactString,
    orderStats,
    orderHistory,
    addresses,
    paymentMethods,
    favoritesCount,
    handleReorder,
    handleSetDefaultAddress,
    handleDeleteAddress,
    handleSetDefaultPayment,
    handleDeletePayment,
    openModal: (modalName) => setActiveModal(modalName),
    openReviewDish: (order) => setReviewDish({ fid: order.fid, fname: order.fname }),
    handleLogout,
    navigate,
  };

  return (
    <>
      {isMobile ? (
        <ProfileMobile {...sharedProps} />
      ) : (
        <ProfileDesktop {...sharedProps} />
      )}

      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-surface-container-lowest rounded-3xl border border-outline-variant/40 w-full max-w-lg max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                {activeModal === 'profile' && 'Edit Profile & Security'}
                {activeModal === 'address' && 'Add Delivery Address'}
                {activeModal === 'payment' && 'Add Payment Method'}
                {activeModal === 'orders' && 'Order History & Receipts'}
                {activeModal === 'notifications' && 'Notification Preferences'}
                {activeModal === 'support' && 'Concierge & Help Desk'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-dim flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {activeModal === 'profile' && (
              <div className="space-y-6">
                <form onSubmit={handleSaveProfile} className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Member Info</h4>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={profileForm.nm}
                    onChange={(e) => setProfileForm({ ...profileForm, nm: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                  />
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={profileForm.phno}
                    onChange={(e) => setProfileForm({ ...profileForm, phno: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold uppercase tracking-wider cursor-pointer">
                    Save Profile
                  </button>
                </form>

                <form onSubmit={handleChangePassword} className="space-y-3 pt-4 border-t border-outline-variant/30">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Change Password</h4>
                  <input
                    type="password"
                    placeholder="Current Password"
                    value={passwordForm.oldPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                  />
                  <input
                    type="password"
                    minLength={6}
                    placeholder="New Password (min 6 chars)"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-charcoal-ink text-surface text-xs font-bold uppercase tracking-wider cursor-pointer">
                    Update Password
                  </button>
                </form>
              </div>
            )}

            {activeModal === 'address' && (
              <form onSubmit={handleAddAddress} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Label (e.g. Home, Office)"
                  value={addressForm.label}
                  onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                />
                <textarea
                  rows={3}
                  required
                  placeholder="Complete street address, floor, landmark..."
                  value={addressForm.fullAddress}
                  onChange={(e) => setAddressForm({ ...addressForm, fullAddress: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                />
                <input
                  type="text"
                  placeholder="Delivery note (optional, e.g. Leave at reception)"
                  value={addressForm.tagInfo}
                  onChange={(e) => setAddressForm({ ...addressForm, tagInfo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                />
                <label className="flex items-center gap-2 text-xs text-on-surface">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                  />
                  Set as primary delivery address
                </label>
                <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold uppercase tracking-wider cursor-pointer">
                  Save Address
                </button>
              </form>
            )}

            {activeModal === 'payment' && (
              <form onSubmit={handleAddPaymentMethod} className="space-y-3">
                <select
                  value={paymentForm.type}
                  onChange={(e) => setPaymentForm({ ...paymentForm, type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                >
                  <option value="UPI">UPI</option>
                  <option value="CARD">Card</option>
                  <option value="WALLET">Wallet</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Provider (e.g. Google Pay, HDFC Visa)"
                  value={paymentForm.provider}
                  onChange={(e) => setPaymentForm({ ...paymentForm, provider: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Masked reference (e.g. name@okaxis or •••• 1234)"
                  value={paymentForm.maskedDetails}
                  onChange={(e) => setPaymentForm({ ...paymentForm, maskedDetails: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm"
                />
                <label className="flex items-center gap-2 text-xs text-on-surface">
                  <input
                    type="checkbox"
                    checked={paymentForm.isDefault}
                    onChange={(e) => setPaymentForm({ ...paymentForm, isDefault: e.target.checked })}
                  />
                  Set as primary payment method
                </label>
                <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold uppercase tracking-wider cursor-pointer">
                  Save Payment Method
                </button>
              </form>
            )}

            {activeModal === 'orders' && (
              <div className="space-y-3">
                {orderHistory.length === 0 ? (
                  <p className="text-xs text-on-surface-variant text-center py-6">No completed orders found yet.</p>
                ) : (
                  orderHistory.map((o, idx) => (
                    <div key={o.id || idx} className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-on-surface">{o.fname || 'Order'}</span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed">
                          {o.orderStatus || o.order_status || 'PAID'}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        Qty {o.qty || 1} • ₹{Math.round(o.grandTotal || o.grand_total || o.totalPrice || 0)} • {o.paymentMethod || o.payment_method || 'ONLINE'}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => { setActiveModal(null); navigate('/tracking'); }}
                          className="px-3 py-1 rounded-lg bg-surface-container text-xs font-semibold cursor-pointer"
                        >
                          Track
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReorder(o)}
                          className="px-3 py-1 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                        >
                          Reorder
                        </button>
                        {o.fid && (
                          <button
                            type="button"
                            onClick={() => { setActiveModal(null); setReviewDish({ fid: o.fid, fname: o.fname }); }}
                            className="px-3 py-1 rounded-lg border border-outline-variant/50 text-xs font-semibold cursor-pointer"
                          >
                            Rate Dish ★
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="px-3 py-1 rounded-lg border border-outline-variant/50 text-xs font-semibold cursor-pointer"
                        >
                          Print Receipt
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeModal === 'notifications' && (
              <div className="space-y-3">
                {[
                  { key: 'orderUpdates', label: 'Live Order & Courier Status Alerts' },
                  { key: 'promos', label: 'Seasonal Kitchen Drops & Coupons' },
                  { key: 'sound', label: 'Audible Dispatch Notifications' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low cursor-pointer">
                    <span className="text-sm text-on-surface">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(notifPrefs[item.key])}
                      onChange={() => handleToggleNotifPref(item.key)}
                    />
                  </label>
                ))}
              </div>
            )}

            {activeModal === 'support' && (
              <div className="space-y-3 text-xs text-on-surface-variant">
                <p>Need assistance with an active delivery, refund, or kitchen issue?</p>
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-1">
                  <div className="font-bold text-on-surface">Patron Concierge Desk</div>
                  <div>Hours: Daily, 8:00 AM – 11:30 PM IST</div>
                  <div>Email: support@zayka.kitchen</div>
                  <div>Active Account: {currentUser}</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); navigate('/tracking'); }}
                  className="w-full py-2.5 rounded-xl bg-charcoal-ink text-surface text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Open Live Order Tracking
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {reviewDish && (
        <DishReviewsModal dish={reviewDish} onClose={() => setReviewDish(null)} />
      )}
    </>
  );
}

export default Account;
