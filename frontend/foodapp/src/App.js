import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import AddOrder from './component/Client/AddOrder';
import Billing from './component/Client/Billing';
import Register from './component/Client/Register';
import Login from './component/Client/Login';
import MerchantLogin from './component/Client/MerchantLogin';
import MerchantRegister from './component/Client/MerchantRegister';
import Account from './component/Client/Account';
import ProtectedRoute from './component/common/ProtectedRoute';
import Home from './component/Client/Home';
import CategoryMenu from './component/Client/CategoryMenu';
import RestaurantMenu from './component/Client/RestaurantMenu';

const RestaurantDashboard = lazy(() => import('./component/Admin/RestaurantDashboard'));
const AdminOrderDtls = lazy(() => import('./component/Admin/AdminOrderDtls'));
const AdminCoupons = lazy(() => import('./component/Admin/AdminCoupons'));
const AdminSiteContent = lazy(() => import('./component/Admin/AdminSiteContent'));
const AdminDashboard = lazy(() => import('./component/Admin/AdminDashboard'));
const AdminLogin = lazy(() => import('./component/Admin/AdminLogin'));
const DriverLogin = lazy(() => import('./component/Client/DriverLogin'));
const DriverRegister = lazy(() => import('./component/Client/DriverRegister'));
const DriverDashboard = lazy(() => import('./component/Client/DriverDashboard'));
const OrderConfirmation = lazy(() => import('./component/Client/checkout/OrderConfirmation'));
const OrderTracking = lazy(() => import('./component/Client/checkout/OrderTracking'));

/**
 * Decodes JWT exp claim locally to eagerly purge expired tokens on startup.
 */
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Date.now() / 1000 > payload.exp;
  } catch {
    return true;
  }
}

function clearAuthStorage() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('role');
}

function App() {
  const [, setAuthTick] = useState(0);
  const syncAuth = () => setAuthTick((n) => n + 1);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken && isTokenExpired(storedToken)) {
      clearAuthStorage();
      syncAuth();
    }
    document.body.style.overflow = 'auto';
    document.documentElement.style.overflow = 'auto';
  }, []);

  return (
    <div className="App min-h-screen w-full relative">
      <Toaster position="top-right" reverseOrder={false} />
      <div className="min-h-screen w-full relative z-10">
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-stone-600">Loading...</div>}>
          <Routes>
            {/* PUBLIC ROUTES */}
            <Route path="/" element={<Home />} />
            <Route path="/home" element={<Home />} />
            <Route path="/login" element={<Login syncAuth={syncAuth} />} />
            <Route path="/register" element={<Register />} />
            <Route path="/merchant/login" element={<MerchantLogin syncAuth={syncAuth} />} />
            <Route path="/merchant/register" element={<MerchantRegister />} />
            <Route path="/driver/login" element={<DriverLogin syncAuth={syncAuth} />} />
            <Route path="/driver/register" element={<DriverRegister />} />
            <Route path="/admin/login" element={<AdminLogin syncAuth={syncAuth} />} />

            {/* DYNAMIC CATEGORY & RESTAURANT MENU ROUTES */}
            <Route path="/category/:categoryId" element={<CategoryMenu />} />
            <Route path="/restaurant/:restaurantId/menu" element={<RestaurantMenu />} />
            <Route path="/restaurant/:restaurantId" element={<RestaurantMenu />} />

            {/* CART, CHECKOUT, CONFIRMATION & TRACKING ROUTES */}
            <Route path="/cart" element={<AddOrder />} />
            <Route path="/addorder" element={<AddOrder />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/checkout" element={<Billing />} />
            <Route path="/order-confirmation" element={<OrderConfirmation />} />
            <Route path="/tracking" element={<OrderTracking />} />
            <Route path="/live-order-tracking" element={<OrderTracking />} />

            {/* AUTHENTICATED USER & DRIVER ROUTES */}
            <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
            <Route path="/driver/dashboard" element={<ProtectedRoute allowedRoles={['driver', 'admin']}><DriverDashboard /></ProtectedRoute>} />

            {/* MERCHANT & ADMIN ROUTES */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/site-content" element={<ProtectedRoute allowedRoles={['admin']}><AdminSiteContent /></ProtectedRoute>} />
            <Route path="/admin/coupons" element={<ProtectedRoute allowedRoles={['admin', 'merchant']}><AdminCoupons /></ProtectedRoute>} />
            <Route path="/merchant/dashboard" element={<ProtectedRoute allowedRoles={['admin', 'merchant']}><RestaurantDashboard /></ProtectedRoute>} />
            <Route path="/foodlist" element={<ProtectedRoute allowedRoles={['admin', 'merchant']}><RestaurantDashboard /></ProtectedRoute>} />
            <Route path="/adminorderdtls" element={<ProtectedRoute allowedRoles={['admin', 'merchant']}><AdminOrderDtls /></ProtectedRoute>} />
            <Route path="/addfood" element={<Navigate to="/merchant/dashboard" replace />} />
            <Route path="/updatefood" element={<Navigate to="/merchant/dashboard" replace />} />
            <Route path="/deletefood" element={<Navigate to="/merchant/dashboard" replace />} />
            <Route path="/adminorders" element={<Navigate to="/adminorderdtls" replace />} />

            {/* Fallback to Home */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}

export default App;
