import React, { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import CheckoutMobile from './checkout/CheckoutMobile';
import CheckoutDesktop from './checkout/CheckoutDesktop';

function Billing() {
  const navigate = useNavigate();
  const uname = localStorage.getItem("user");

  const [cartItems, setCartItems] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState('home');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('gpay');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [isCouponApplying, setIsCouponApplying] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [loading, setLoading] = useState(true);

  // Responsive Breakpoint check matching 1024px standard
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fetch cart and addresses
  useEffect(() => {
    if (uname) {
      // 1. Cart items
      axiosInstance.get(`/orders/user/details/${uname}`)
        .then(res => {
          if (Array.isArray(res.data) && res.data.length > 0) {
            setCartItems(res.data);
          } else {
            setCartItems([]); // really empty
          }
        })
        .catch(() => {
          setCartItems([]);
          toast.error("Could not load your cart. Please refresh and try again.");
        })
        .finally(() => setLoading(false));

      // 2. Saved addresses
      axiosInstance.get(`/api/addresses/${uname}`)
        .then(res => {
          if (Array.isArray(res.data) && res.data.length > 0) {
            setAddresses(res.data);
          } else {
            setAddresses([
              {
                id: '1',
                tag: 'home',
                label: 'Casa Botanica (Home)',
                streetAddress: 'Penthouse 402, Casa Botanica, 12th Main, Indiranagar',
                locality: 'Indiranagar',
                city: 'Bengaluru',
                pincode: '560038'
              },
              {
                id: '2',
                tag: 'office',
                label: 'Atelier Studio (Office)',
                streetAddress: 'Tower 4B, 6th Floor, RMZ Ecoworld, Bellandur Outer Ring',
                locality: 'Bellandur',
                city: 'Bengaluru',
                pincode: '560103'
              }
            ]);
          }
        })
        .catch(() => {
          setAddresses([
            {
              id: '1',
              tag: 'home',
              label: 'Casa Botanica (Home)',
              streetAddress: 'Penthouse 402, Casa Botanica, 12th Main, Indiranagar',
              locality: 'Indiranagar',
              city: 'Bengaluru',
              pincode: '560038'
            },
            {
              id: '2',
              tag: 'office',
              label: 'Atelier Studio (Office)',
              streetAddress: 'Tower 4B, 6th Floor, RMZ Ecoworld, Bellandur Outer Ring',
              locality: 'Bellandur',
              city: 'Bengaluru',
              pincode: '560103'
            }
          ]);
        });
    } else {
      // Signed-out visitors have no cart: ask them to sign in (they come back here afterwards)
      setCartItems([]);
      setLoading(false);
      navigate('/login', { state: { from: '/billing' } });
      setAddresses([
        {
          id: '1',
          tag: 'home',
          label: 'Casa Botanica (Home)',
          streetAddress: 'Penthouse 402, Casa Botanica, 12th Main, Indiranagar',
          locality: 'Indiranagar',
          city: 'Bengaluru',
          pincode: '560038'
        }
      ]);
      setLoading(false);
    }
  }, [uname, navigate]);

  // Calculations
  const itemSubtotal = cartItems.reduce((sum, item) => {
    const unitPrice = Number(item.fprice || item.FPRICE || item.price || 0);
    const qty = Number(item.currentQty || item.qty || item.QTY || 1);
    return sum + (unitPrice * qty);
  }, 0);

  const taxFee = itemSubtotal > 0 ? 58 : 0;
  const grandTotal = Math.max(0, itemSubtotal + taxFee - (appliedCoupon ? discountAmount : 0));

  // Dynamic Server-Side Coupon Verification
  const handleApplyCoupon = async (code) => {
    const cleanCode = (code || couponCode).trim().toUpperCase();
    if (!cleanCode) {
      toast.error("Please enter a voucher code");
      return;
    }
    if (isCouponApplying) return;

    setIsCouponApplying(true);
    try {
      const res = await axiosInstance.post('/coupons/validate', {
        code: cleanCode,
        orderAmount: itemSubtotal,
        uname: uname || ''
      });

      if (res.data && res.data.valid) {
        const appliedCode = res.data.code || res.data.couponCode || cleanCode;
        setAppliedCoupon(appliedCode);
        setDiscountAmount(Number(res.data.discountAmount || 0));
        toast.success(res.data.message || `Coupon ${appliedCode} applied! Saved ₹${res.data.discountAmount} 🌿`);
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
    setCouponCode('');
    toast("Voucher removed");
  };

  // Place Order Handler
  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) {
      toast.error("Your cart is empty. Add something before placing an order.");
      navigate('/cart');
      return;
    }
    setIsPlacingOrder(true);
    const toastId = toast.loading("Authorizing & transmitting order...");

    const findAddrText = (kind) => {
      const match = addresses.find(a =>
        kind === 'home'
          ? (a.tag === 'home' || a.isDefault || a.default || (a.label || '').toLowerCase().includes('home'))
          : (a.tag === 'office' || (a.label || '').toLowerCase().includes('office') || (a.label || '').toLowerCase().includes('studio'))
      );
      return match?.fullAddress || match?.streetAddress;
    };

    const resolvedAddress = selectedAddress === 'home'
      ? (findAddrText('home') || 'Penthouse 402, Casa Botanica, 12th Main, Indiranagar')
      : (findAddrText('office') || 'Tower 4B, 6th Floor, RMZ Ecoworld, Bellandur Outer Ring');

    const orderId = `#ZYK-${Math.floor(10000 + Math.random() * 90000)}`;

    try {
      let savedOrderId = orderId;
      if (uname) {
        // Build payload for backend
        const orderDtlsPayload = cartItems.map(item => ({
          uname: uname,
          fid: item.fid || item.FID || '1',
          fname: item.fname || item.FNAME || 'Artisanal Plate',
          qty: Number(item.currentQty || item.qty || item.QTY || 1),
          unitPrice: Number(item.fprice || item.FPRICE || 0),
          totalPrice: Number(item.fprice || item.FPRICE || 0) * Number(item.currentQty || item.qty || item.QTY || 1),
          deliveryFee: 0,
          platformFee: 0,
          discountAmount: discountAmount,
          couponCode: appliedCoupon || '',
          grandTotal: grandTotal,
          deliveryAddress: resolvedAddress,
          phoneNumber: '9876543210',
          paymentMethod: paymentMethod.toUpperCase(),
          notes: instructions,
          orderStatus: "PAID"
        }));

        const saveRes = await axiosInstance.post("/order-dtls/save", orderDtlsPayload);
        if (Array.isArray(saveRes.data) && saveRes.data[0]?.id) {
          savedOrderId = `#ZYK-${saveRes.data[0].id}`;
        }

        // Delete from cart in DB
        await Promise.all(
          cartItems.filter(item => item.oid && !String(item.oid).startsWith('demo')).map(item =>
            axiosInstance.delete(`/orders/delete/${item.oid || item.OID}`)
          )
        );
      }

      toast.dismiss(toastId);
      toast.success("Order Secured! Transmitting to hearth... 🌿");

      setTimeout(() => {
        navigate('/order-confirmation', {
          state: {
            orderId: savedOrderId,
            cartItems,
            grandTotal,
            itemSubtotal,
            discountAmount,
            taxFee,
            appliedCoupon,
            resolvedAddress,
            paymentMethod,
            instructions,
            placedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        });
      }, 1200);

    } catch (error) {
      console.error("Failed to place order:", error);
      toast.dismiss(toastId);
      setIsPlacingOrder(false);
      const errMsg = error.response?.data?.error || error.response?.data?.message || "Could not place your order. Please try again.";
      toast.error(errMsg);
    }
  };

  const sharedProps = {
    cartItems,
    addresses,
    selectedAddress,
    setSelectedAddress,
    instructions,
    setInstructions,
    paymentMethod,
    setPaymentMethod,
    couponCode,
    setCouponCode,
    appliedCoupon,
    isCouponApplying,
    onApplyCoupon: handleApplyCoupon,
    onRemoveCoupon: handleRemoveCoupon,
    discountAmount,
    itemSubtotal,
    taxFee,
    grandTotal,
    onPlaceOrder: handlePlaceOrder,
    isPlacingOrder,
    navigate
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <span className="font-label-sm uppercase tracking-wider text-charcoal-ink">Preparing Sanctuary Settlement...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {isMobile ? (
        <CheckoutMobile {...sharedProps} />
      ) : (
        <CheckoutDesktop {...sharedProps} />
      )}
    </>
  );
}

export default Billing;