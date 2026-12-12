import React from 'react';
import { HeaderNavigationBase } from '../common/HeaderNavigationBase';

function Nav({ toggleTheme, isDark, searchQuery, setSearchQuery, isHomePage }) {
  const adminItems = [
    { label: "Home", href: "/home" },
    { label: "Kitchen Dashboard", href: "/merchant/dashboard" },
    { label: "Order Management", href: "/adminorderdtls" },
    { label: "Discounts & Coupons", href: "/admin/coupons" },
    { label: "My Account", href: "/account" },
  ];

  return (
    <HeaderNavigationBase
      brandName="MERCHANT PORTAL"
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
