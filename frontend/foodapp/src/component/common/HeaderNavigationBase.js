import React from 'react';
import BrandLogo from './BrandLogo';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import './HeaderNavigation.css';

export const HeaderNavigationBase = ({ items = [], brandName, toggleTheme, isDark, searchQuery, setSearchQuery, isHomePage }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const rawUser = localStorage.getItem("user");
    let user = { username: rawUser || "" };
    if (rawUser && (rawUser.startsWith('{') || rawUser.startsWith('['))) {
        try {
            user = JSON.parse(rawUser);
        } catch (e) {
            user = { username: rawUser };
        }
    }

    const handleLogout = async () => {
        try {
            if (localStorage.getItem("token")) {
                await axiosInstance.post("/register/logout");
            }
        } catch {
            // Proceed with local session clear even if server call fails
        }
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        window.location.href = "/";
    };

    const flatNavLinks = items.flatMap(item =>
        Array.isArray(item.items) && item.items.length > 0 ? item.items : [item]
    ).filter(item => item && item.href && item.href !== '#');

    return (
        <>
            {/* FIXED STITCH TOP HEADER */}
            <header className="stitch-top-header">
                <div className="stitch-header-inner">
                    {/* Brand logo (same mark on every page) */}
                    <div className="stitch-brand-center flex items-center gap-2">
                        <BrandLogo size="sm" />
                        {brandName && (
                            <span className="hidden md:inline-block text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                                {brandName}
                            </span>
                        )}
                    </div>
                    {/* Location Pill / Brand */}
                    <div className="stitch-location-pill" onClick={() => navigate('/')}>
                        <div className="stitch-icon-circle">
                            <span className="material-symbols-outlined text-primary" style={{ transform: 'rotate(45deg)' }}>near_me</span>
                        </div>
                        <div className="stitch-loc-info">
                            <div className="stitch-loc-title">
                                <span>Food Delivery</span>
                                <span className="material-symbols-outlined text-muted" style={{ fontSize: '18px' }}>expand_more</span>
                            </div>
                            <span className="stitch-loc-sub truncate">Indiranagar, 100ft Road, Bengaluru</span>
                        </div>
                    </div>

                    {/* Dynamic Portal Links & Optional Search */}
                    <div className="hidden lg:flex items-center gap-3">
                        {typeof setSearchQuery === 'function' && (
                            <input
                                type="text"
                                value={searchQuery || ''}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={isHomePage ? "Search dishes..." : "Filter menu..."}
                                className="px-3 py-1.5 rounded-full text-xs bg-surface-container border border-surface-dim/50 focus:outline-none focus:border-primary w-44"
                            />
                        )}
                        {flatNavLinks.map((link) => (
                            <Link
                                key={link.href}
                                to={link.href}
                                className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors no-underline ${
                                    location.pathname === link.href
                                        ? 'bg-primary text-white'
                                        : 'text-on-surface-variant hover:text-primary hover:bg-surface-container'
                                }`}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </div>

                    {/* Search & Actions */}
                    <div className="stitch-header-actions">
                        <button
                            className="stitch-header-btn"
                            onClick={() => navigate('/?tab=quick')}
                            title="Quick Voice Order"
                        >
                            <span className="material-symbols-outlined" style={{ color: 'var(--primary-color)' }}>mic</span>
                        </button>

                        <div className="theme-switch-wrapper" style={{ scale: 0.75 }}>
                            <span className="material-symbols-outlined text-[16px] text-[#C36953]">light_mode</span>
                            <label className="theme-switch">
                                <input type="checkbox" checked={isDark} onChange={toggleTheme} />
                                <span className="theme-switch-slider"></span>
                            </label>
                            <span className="material-symbols-outlined text-[16px] text-[#5d3f3d]">dark_mode</span>
                        </div>

                        <button
                            className="stitch-avatar-btn"
                            onClick={() => navigate('/account')}
                            title={user.username || "Account"}
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>person</span>
                        </button>

                        <button className="stitch-logout-btn" onClick={handleLogout} title="Log Out">
                            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>logout</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* PERSISTENT STITCH BOTTOM NAVIGATION */}
            <nav className="stitch-bottom-nav">
                <div className="stitch-bottom-nav-inner">
                    {/* 1. Food */}
                    <Link
                        to="/"
                        className={`stitch-nav-item ${location.pathname === '/' && !location.search.includes('filter=') ? 'active' : ''}`}
                    >
                        <span className="material-symbols-outlined fill">restaurant</span>
                        <span className="stitch-nav-label">Food</span>
                    </Link>

                    {/* 2. EatRight with NEW Badge */}
                    <Link
                        to="/?filter=eatright"
                        className={`stitch-nav-item ${location.search.includes('eatright') ? 'active' : ''}`}
                    >
                        <div className="stitch-nav-icon-wrap">
                            <span className="material-symbols-outlined">eco</span>
                            <span className="stitch-new-badge">NEW</span>
                        </div>
                        <span className="stitch-nav-label">EatRight</span>
                    </Link>

                    {/* 3. Reorder / Cart */}
                    <Link
                        to="/account"
                        className={`stitch-nav-item ${location.pathname === '/account' ? 'active' : ''}`}
                    >
                        <span className="material-symbols-outlined">history</span>
                        <span className="stitch-nav-label">Reorder</span>
                    </Link>

                    {/* 4. Yellow Offers Flame Button */}
                    <Link
                        to="/?filter=offers"
                        className={`stitch-offers-flame-btn ${location.search.includes('offers') ? 'ring-2 ring-primary' : ''}`}
                    >
                        <span className="material-symbols-outlined fill">local_fire_department</span>
                        <div className="stitch-offers-text">
                            <span className="stitch-offers-sub">OFFERS</span>
                            <span className="stitch-offers-main">Pick Free!</span>
                        </div>
                        <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>auto_awesome</span>
                    </Link>
                </div>
            </nav>
        </>
    );
};
