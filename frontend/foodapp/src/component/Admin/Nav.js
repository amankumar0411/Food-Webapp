import React from 'react';
import { HeaderNavigationBase } from '../common/HeaderNavigationBase';

function Nav({ toggleTheme, isDark, searchQuery, setSearchQuery, isHomePage }) {
  const role = (localStorage.getItem('role') || '').toLowerCase();
  const isAdmin = role === 'admin';

  const adminItems = [
    { label: "Home", href: "/home" },
    ...(isAdmin ? [{ label: "Site Images & Banners", href: "/admin/site-content" }] : []),
    { label: isAdmin ? "All Dishes & Stores" : "Kitchen Dashboard", href: "/merchant/dashboard" },
    { label: "Order Management", href: "/adminorderdtls" },
    { label: "Discounts & Coupons", href: "/admin/coupons" },
    { label: "My Account", href: "/account" },
  ];

  return (
    <HeaderNavigationBase
      brandName={isAdmin ? "ADMIN PORTAL" : "MERCHANT PORTAL"}
      items={adminItems}
      toggleTheme={toggleTheme}
      isDark={isDark}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      isHomePage={isHomePage}
    />
  );
}

export default Nav;
