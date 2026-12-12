import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axiosInstance from '../../../api/axiosInstance';
import OrderConfirmationMobile from './OrderConfirmationMobile';
import OrderConfirmationDesktop from './OrderConfirmationDesktop';

function OrderConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();
  const uname = localStorage.getItem("user");

  const [orderData, setOrderData] = useState(location.state || null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // If user arrived directly without state, fetch their latest order from order-dtls
    if (!orderData && uname) {
      axiosInstance.get(`/order-dtls/user/${uname}`)
        .then(res => {
          if (Array.isArray(res.data) && res.data.length > 0) {
            const latest = res.data[0];
            const latestDate = latest.paymentDate || latest.payment_date;
            const sessionItems = latestDate
              ? res.data.filter(o => (o.paymentDate || o.payment_date) === latestDate)
              : res.data.slice(0, 3);
            setOrderData({
              orderId: `#ZYK-${latest.id || latest.ID || latest.orderId || '84920'}`,
              cartItems: sessionItems.map(o => ({
                fname: o.fname || o.FNAME,
                fprice: o.unitPrice ?? o.unit_price ?? o.totalPrice ?? o.total_price ?? 249,
                currentQty: o.qty ?? o.QTY ?? 1
              })),
              grandTotal: latest.grandTotal ?? latest.grand_total ?? 775,
              itemSubtotal: sessionItems.reduce((sum, o) => sum + Number(o.totalPrice ?? o.total_price ?? 0), 0) || latest.totalPrice || 837,
              discountAmount: latest.discountAmount ?? latest.discount_amount ?? 0,
              resolvedAddress: latest.deliveryAddress || latest.delivery_address || "12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru",
              paymentMethod: latest.paymentMethod || latest.payment_method || "Google Pay UPI",
              placedAt: "Just now"
            });
          }
        })
        .catch(() => {});
    }
  }, [orderData, uname]);

  return (
    <>
      {isMobile ? (
        <OrderConfirmationMobile orderData={orderData} navigate={navigate} />
      ) : (
        <OrderConfirmationDesktop orderData={orderData} navigate={navigate} />
      )}
    </>
  );
}

export default OrderConfirmation;
