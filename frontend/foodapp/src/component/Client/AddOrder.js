import React, { useState, useEffect, useRef } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import CartMobile from './cart/CartMobile';
import CartDesktop from './cart/CartDesktop';

function AddOrder() {
  const navigate = useNavigate();
  const currentUserName = localStorage.getItem("user");

  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Responsive Breakpoint check matching 1024px standard
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [isCouponApplying, setIsCouponApplying] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fetch user's cart items from the database
  const fetchCart = () => {
    if (currentUserName) {
      axiosInstance.get(`/orders/user/details/${currentUserName}`)
        .then(res => {
          if (Array.isArray(res.data) && res.data.length > 0) {
            const initializedCart = res.data.map(item => ({
              ...item,
              currentQty: Number(item.qty || item.QTY) || 1
            }));
            setCartItems(initializedCart);
          } else {
            setCartItems([]); // really empty: the page shows its empty-cart state
          }
          setLoading(false);
        })
        .catch(err => {
          console.error("Error fetching cart data:", err);
          setCartItems([]);
          toast.error("Could not load your cart. Please refresh and try again.");
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserName]);

  // Handle Quantity Changes locally and on DB
  const handleQtyChange = (index, delta) => {
    const updatedCart = [...cartItems];
    const newQty = updatedCart[index].currentQty + delta;
    if (newQty > 0) {
      updatedCart[index].currentQty = newQty;
      setCartItems(updatedCart);
      const oid = updatedCart[index].oid || updatedCart[index].OID;
      if (oid && !String(oid).startsWith('demo')) {
        axiosInstance.put(`/orders/update/${oid}/${newQty}`).catch(() => {});
      }
    } else {
      handleRemoveItem(index, updatedCart[index].oid || updatedCart[index].OID);
    }
  };

  // Remove item from cart. The item only disappears once the server confirms the deletion,
  // so what you see always matches what is really saved.
  const removingRef = useRef(new Set()); // oids being deleted right now (ignores double taps)
  const handleRemoveItem = async (index, oid) => {
    const item = cartItems[index];
    const name = item?.fname || item?.FNAME || 'Item';
    const key = oid || `idx-${index}`;
    if (removingRef.current.has(key)) return;
    removingRef.current.add(key);
    try {
      if (oid && !String(oid).startsWith('demo')) {
        await axiosInstance.delete(`/orders/delete/${oid}`);
      }
      setCartItems(prev => prev.filter((c, i) => (oid ? (c.oid || c.OID) !== oid : i !== index)));
      toast.success(`${name} removed from your cart`);
    } catch (e) {
      console.error("Error deleting item:", e);
      toast.error(`Could not remove ${name}. Please try again.`);
    } finally {
      removingRef.current.delete(key);
    }
  };

  // Add Sommelier Upsell Item to Tray
  const handleAddPairing = async (pairingItem) => {
    if (currentUserName) {
      try {
        await axiosInstance.post('/orders/add', {
          fid: pairingItem.fid,
          fname: pairingItem.fname,
          qty: 1,
          uname: currentUserName
        });
        toast.success(`Added ${pairingItem.fname} to tray! 🍷`);
        fetchCart();
      } catch (err) {
        const msg = err.response?.data?.error || err.response?.data?.message || `Could not add ${pairingItem.fname} to tray`;
        toast.error(msg);
      }
    } else {
      setCartItems(prev => [...prev, pairingItem]);
      toast.success(`Added ${pairingItem.fname} to tray! 🍷`);
    }
  };

  // Dynamic calculations
  const itemSubtotal = cartItems.reduce((sum, item) => {
    const unitPrice = Number(item.fprice || item.FPRICE || item.price || 0);
    return sum + (unitPrice * (item.currentQty || 1));
  }, 0);

  const packagingFee = itemSubtotal > 0 ? 58 : 0;
  const deliveryFee = 0; // Complimentary

  // Dynamic Server-Side Coupon Verification
  const handleApplyCoupon = async (codeToApply) => {
    const code = (codeToApply || couponInput).trim().toUpperCase();
    if (!code) {
      toast.error("Please enter a voucher code.");
      return;
    }
    if (isCouponApplying) return;

    setIsCouponApplying(true);
    try {
      const res = await axiosInstance.post('/coupons/validate', {
        code,
        orderAmount: itemSubtotal,
        uname: currentUserName || ''
      });

      if (res.data && res.data.valid) {
        const appliedCode = res.data.code || res.data.couponCode || code;
        setAppliedCoupon(appliedCode);
        setDiscountAmount(Number(res.data.discountAmount || 0));
        toast.success(res.data.message || `Voucher ${appliedCode} applied! Saved ₹${res.data.discountAmount} 🌿`);
      } else {
        toast.error(res.data?.error || res.data?.message || "Invalid coupon code");
      }
    } catch (err) {
      const errMsg = err.response?.data?.error || err.response?.data?.message || "Failed to validate coupon";
      toast.error(errMsg);
    } finally {
      setIsCouponApplying(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponInput("");
    toast("Voucher removed");
  };

  const grandTotal = Math.max(0, itemSubtotal + packagingFee + deliveryFee - (appliedCoupon ? discountAmount : 0));

  // Sync quantities to DB and navigate to Checkout
  const handleProceedToCheckout = async () => {
    if (cartItems.length === 0) {
      toast.error("Your tray is empty!");
      return;
    }

    if (currentUserName) {
      try {
        await Promise.all(
          cartItems.filter(item => item.oid && !String(item.oid).startsWith('demo')).map(item =>
            axiosInstance.put(`/orders/update/${item.oid || item.OID}/${item.currentQty}`)
          )
        );
      } catch (error) {
        console.error("Cart sync warning", error);
      }
    }

    navigate("/billing");
  };

  const sharedProps = {
    cartItems,
    onUpdateQty: handleQtyChange,
    onRemoveItem: handleRemoveItem,
    appliedCoupon,
    isCouponApplying,
    couponInput,
    setCouponInput,
    onApplyCoupon: handleApplyCoupon,
    onRemoveCoupon: handleRemoveCoupon,
    discountAmount,
    itemSubtotal,
    packagingFee,
    deliveryFee,
    grandTotal,
    onProceedToCheckout: handleProceedToCheckout,
    onAddPairing: handleAddPairing,
    navigate
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <span className="font-label-sm uppercase tracking-wider text-charcoal-ink">Gathering Sanctuary Tray...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {isMobile ? (
        <CartMobile {...sharedProps} />
      ) : (
        <CartDesktop {...sharedProps} />
      )}
    </>
  );
}

export default AddOrder;