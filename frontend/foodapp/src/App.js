import React, { useState, useEffect, Suspense, lazy } from 'react';
import './App.css';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import "bootstrap/dist/css/bootstrap.css";
import Grainient from './component/common/Grainient';

// ADMIN COMPONENTS (eager Nav + lazy heavy portals)
import Nav from './component/Admin/Nav';
// CLIENT COMPONENTS
import NavClient from './component/Client/NavClient';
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
import { Toaster } from 'react-hot-toast';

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
 * Medium #11 — localStorage is XSS-accessible (tradeoff vs httpOnly cookies).
 * We mitigate this by eagerly purging expired tokens on every page load.
 * Decodes the JWT payload without a library (base64url → JSON).
 */
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Date.now() / 1000 > payload.exp; // exp is in seconds
  } catch {
    return true; // malformed token → treat as expired
  }
}

function clearAuthStorage() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('role');
}

function App() {
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  // REACTIVE AUTH STATE
  const [auth, setAuth] = useState(localStorage.getItem("user"));
  const [role, setRole] = useState(localStorage.getItem("role"));

  const isMerchantOrAdmin = auth && role && (role.toLowerCase() === "admin" || role.toLowerCase() === "merchant");

  // Function to sync auth state from other components
  const syncAuth = () => {
    setAuth(localStorage.getItem("user"));
    setRole(localStorage.getItem("role"));
  };

  // Medium #11 — purge stale token
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken && isTokenExpired(storedToken)) {
      clearAuthStorage();
      syncAuth();
    }
  }, []);

  // Selective background logic: Grainient on inner pages (excluding home, auth, account, cart, checkout, confirmation, tracking, category, restaurant)
  const isHomePage = location.pathname === "/" || location.pathname === "/home";
  const isAuthPage = location.pathname === "/login" || location.pathname === "/register" ||
    location.pathname === "/merchant/login" || location.pathname === "/merchant/register" ||
    location.pathname === "/driver/login" || location.pathname === "/driver/register" ||
    location.pathname === "/admin/login";
  const isAccountPage = location.pathname === "/account";
  const isCartOrCheckoutPage = [
    "/addorder", "/cart", 
    "/billing", "/checkout", 
    "/order-confirmation", 
    "/tracking", "/live-order-tracking"
  ].includes(location.pathname);
  const isMenuPage = location.pathname.startsWith("/category/") || location.pathname.startsWith("/restaurant/");
  const isMerchantDashboard = location.pathname === "/foodlist" || location.pathname === "/merchant/dashboard";
  const isDriverDashboard = location.pathname === "/driver/dashboard";
  const isAdminOrdersPage = location.pathname === "/adminorderdtls" || location.pathname === "/adminorders";
  const isAdminPanelPage = location.pathname === "/admin" || location.pathname === "/admin/site-content" || location.pathname === "/admin/coupons";

  const showGrainient = auth && !isHomePage && !isAuthPage && !isAccountPage && !isCartOrCheckoutPage && !isMenuPage && !isMerchantDashboard && !isDriverDashboard && !isAdminOrdersPage && !isAdminPanelPage;

  // THEME STATE LOGIC (Default to Light Mode, Check LocalStorage)
  const [isDarkTheme, setIsDarkTheme] = useState(() => {
    return localStorage.getItem("theme") === "dark";
  });

  useEffect(() => {
    if (isDarkTheme) {
      document.body.setAttribute('data-theme', 'dark');
      localStorage.setItem("theme", "dark");
    } else {
      document.body.removeAttribute('data-theme');
      localStorage.setItem("theme", "light");
    }

    // Enable scrolling across all pages
    document.body.style.overflow = 'auto';
    document.documentElement.style.overflow = 'auto';

    return () => {
      document.body.style.overflow = 'auto';
      document.documentElement.style.overflow = 'auto';
    };
  }, [isDarkTheme, isHomePage]);

  const toggleTheme = () => setIsDarkTheme(!isDarkTheme);

  return (
    <div className="App" style={{ minHeight: '100vh', width: '100%', position: 'relative' }}>
      <Toaster position="top-right" reverseOrder={false} />
      {/* 1. DYNAMIC SUBTLE GRAINIENT (Inner pages only) */}
      {showGrainient && (
        <div style={{ 
          position: 'fixed', 
          top: 0, 
          left: 0, 
          width: '100vw', 
          height: '100vh', 
          zIndex: -1,
          pointerEvents: 'none',
          opacity: 0.4 // Even more subtle for white background
        }}>
          <Grainient
            color1="#FAF5ED"
            color2="#F4EDE2"
            color3="#fff8ef"
            timeSpeed={0.05}
            warpStrength={0.4}
            grainAmount={0.02}
          />
        </div>
      )}

      {/* 2. DYNAMIC NAVIGATION SELECTION (Inner pages only, excluding Home, Account, Cart, Checkout, Menus, Merchant Dashboard, Driver Dashboard, and Admin Panels) */}
      {(auth && !isHomePage && !isAccountPage && !isCartOrCheckoutPage && !isMenuPage && !isMerchantDashboard && !isDriverDashboard && !isAdminOrdersPage && !isAdminPanelPage) && (isMerchantOrAdmin ?
        <Nav toggleTheme={toggleTheme} isDark={isDarkTheme} searchQuery={searchQuery} setSearchQuery={setSearchQuery} isHomePage={isHomePage} /> :
        <NavClient toggleTheme={toggleTheme} isDark={isDarkTheme} searchQuery={searchQuery} setSearchQuery={setSearchQuery} isHomePage={isHomePage} />
      )}

      <div className="container-fluid main-content-area" style={{ 
        paddingTop: auth ? ((isHomePage || isAccountPage || isCartOrCheckoutPage || isMenuPage || isMerchantDashboard || isDriverDashboard || isAdminOrdersPage || isAdminPanelPage) ? '0' : '180px') : '0', 
        paddingLeft: (isHomePage || isAuthPage || isAccountPage || isCartOrCheckoutPage || isMenuPage || isMerchantDashboard || isDriverDashboard || isAdminOrdersPage || isAdminPanelPage) ? '0' : '15px',
        paddingRight: (isHomePage || isAuthPage || isAccountPage || isCartOrCheckoutPage || isMenuPage || isMerchantDashboard || isDriverDashboard || isAdminOrdersPage || isAdminPanelPage) ? '0' : '15px',
        position: 'relative', 
        zIndex: 1, 
        minHeight: (isHomePage || isAccountPage || isCartOrCheckoutPage || isMenuPage || isMerchantDashboard || isDriverDashboard || isAdminOrdersPage || isAdminPanelPage) ? '100vh' : 'auto' 
      }}>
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

          {/* AUTHENTICATED USER ROUTES */}
          <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="/driver/dashboard" element={<ProtectedRoute allowedRoles={['driver', 'admin']}><DriverDashboard /></ProtectedRoute>} />

          {/* 2. MERCHANT / ADMIN ROUTES */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/site-content" element={<ProtectedRoute allowedRoles={['admin']}><AdminSiteContent /></ProtectedRoute>} />
          <Route path="/admin/coupons" element={<ProtectedRoute allowedRoles={['admin', 'merchant']}><AdminCoupons /></ProtectedRoute>} />
          <Route path="/merchant/dashboard" element={<ProtectedRoute allowedRoles={['admin', 'merchant']}><RestaurantDashboard searchQuery={searchQuery} /></ProtectedRoute>} />
          {isMerchantOrAdmin && (
            <>
              <Route path="/addfood" element={<Navigate to="/merchant/dashboard" replace />} />
              <Route path="/foodlist" element={<RestaurantDashboard searchQuery={searchQuery} />} />
              <Route path="/updatefood" element={<Navigate to="/merchant/dashboard" replace />} />
              <Route path="/deletefood" element={<Navigate to="/merchant/dashboard" replace />} />
              <Route path="/adminorders" element={<Navigate to="/adminorderdtls" replace />} />
              <Route path="/adminorderdtls" element={<AdminOrderDtls />} />
            </>
          )}


          {/* Fallback to Home */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        </Suspense>
      </div>
    </div>
  );
}

export default App;