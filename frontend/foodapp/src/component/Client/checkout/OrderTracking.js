import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axiosInstance from '../../../api/axiosInstance';
import OrderTrackingMobile from './OrderTrackingMobile';
import OrderTrackingDesktop from './OrderTrackingDesktop';

function normalizeOrderFromRows(rows, fallbackState) {
  if (!Array.isArray(rows) || rows.length === 0) return fallbackState || null;
  const latest = rows[0];
  const latestTimePrefix = latest.paymentDate ? String(latest.paymentDate).substring(0, 16) : null;
  const batchItems = latestTimePrefix
    ? rows.filter((r) => String(r.paymentDate || '').substring(0, 16) === latestTimePrefix)
    : [latest];

  return {
    orderId: `#ZYK-${latest.id || latest.ID || '883921'}`,
    grandTotal: Number(latest.grandTotal ?? latest.grand_total ?? fallbackState?.grandTotal ?? 0),
    resolvedAddress: latest.deliveryAddress || latest.delivery_address || fallbackState?.resolvedAddress || 'Delivery address not provided',
    orderStatus: (latest.orderStatus || latest.order_status || 'PAID').toUpperCase(),
    driverUname: latest.driverUname || latest.driver_uname || null,
    paymentMethod: latest.paymentMethod || latest.payment_method || fallbackState?.paymentMethod || 'ONLINE',
    instructions: latest.notes || fallbackState?.instructions || 'Standard contactless drop-off',
    placedAt: latest.paymentDate ? new Date(latest.paymentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (fallbackState?.placedAt || 'Just now'),
    items: batchItems.map((it) => ({
      fid: it.fid,
      fname: it.fname || it.FNAME || 'Artisanal Dish',
      qty: Number(it.qty || it.QTY || 1),
      price: Number(it.totalPrice ?? it.total_price ?? it.unitPrice ?? 0),
    })),
  };
}

function OrderTracking() {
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

  const fetchLatestOrder = useCallback(() => {
    if (!uname) return;
    axiosInstance.get(`/order-dtls/user/${uname}`)
      .then((res) => {
        const normalized = normalizeOrderFromRows(res.data, location.state);
        if (normalized) setOrderData(normalized);
      })
      .catch(() => {});
  }, [uname, location.state]);

  useEffect(() => {
    fetchLatestOrder();
    const interval = setInterval(fetchLatestOrder, 15000);
    return () => clearInterval(interval);
  }, [fetchLatestOrder]);

  return (
    <>
      {isMobile ? (
        <OrderTrackingMobile orderData={orderData} navigate={navigate} onRefresh={fetchLatestOrder} />
      ) : (
        <OrderTrackingDesktop orderData={orderData} navigate={navigate} onRefresh={fetchLatestOrder} />
      )}
    </>
  );
}

export default OrderTracking;
