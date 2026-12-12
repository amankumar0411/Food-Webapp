import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import BrandLogo from '../common/BrandLogo';

function AdminLogin({ syncAuth }) {
  const navigate = useNavigate();
  const [creds, setCreds] = useState({ uname: '', pass: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const performLogin = (e) => {
    if (e) e.preventDefault();
    if (!creds.uname.trim() || !creds.pass) {
      toast.error('Please enter your administrator username and password.');
      return;
    }

    setSubmitting(true);
    const loadingToast = toast.loading('Verifying Admin Command credentials...');

    axiosInstance
      .post('/register/login', { uname: creds.uname.trim(), pass: creds.pass })
      .then((res) => {
        toast.dismiss(loadingToast);
        const { token, username, role } = res.data;
        const rLower = (role || '').toLowerCase();

        if (rLower !== 'admin') {
          toast.error('Account exists but does not have Admin privileges.');
          return;
        }

        localStorage.setItem('token', token);
        localStorage.setItem('user', username);
        localStorage.setItem('role', role);

        if (syncAuth) syncAuth();
        toast.success(`Welcome to Zayka Admin Command, ${username}!`);
        navigate('/admin');
      })
      .catch((err) => {
        toast.dismiss(loadingToast);
        if (err.response?.status === 401) {
          toast.error('Invalid administrator credentials');
        } else {
          toast.error(err.response?.data?.error || 'Could not connect to server.');
        }
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF5ED] text-[#1c1917] flex flex-col justify-between selection:bg-[#C20019] selection:text-white antialiased">
      {/* Top Subtle Brand Bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <BrandLogo size="lg" />
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="text-xs font-mono font-bold uppercase tracking-wider text-[#70675E] hover:text-[#C20019] transition-colors bg-transparent border-0 cursor-pointer"
        >
          &larr; Customer Sign In
        </button>
      </header>

      {/* Main Auth Card */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-[460px] flex flex-col items-center">
          <div className="text-center mb-7 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C20019]/10 text-[#950010] font-mono text-[10px] font-bold uppercase tracking-widest border border-[#C20019]/20">
              <span className="material-symbols-outlined text-[14px]">admin_panel_settings</span>
              <span>System Administration</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-serif font-normal tracking-tight text-[#191816]">
              Admin Command Sign In
            </h1>
            <p className="text-xs md:text-sm text-[#70675E] max-w-sm mx-auto leading-relaxed">
              Manage site banners, restaurants, global menus, order dispatch, coupons, and partner accounts.
            </p>
          </div>

          <section className="w-full bg-white rounded-[2rem] border border-[#eee4d6] shadow-[0_12px_45px_-10px_rgba(110,90,70,0.08)] p-7 md:p-9">
            <form onSubmit={performLogin} className="space-y-5">
              <div>
                <label
                  htmlFor="admin-username"
                  className="block font-mono text-[11px] font-bold uppercase tracking-widest text-[#70675E] mb-2"
                >
                  Admin Username / Email
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[18px] text-[#70675E] absolute left-3.5 pointer-events-none">
                    badge
                  </span>
                  <input
                    id="admin-username"
                    type="text"
                    autoComplete="username"
                    placeholder="e.g. admin"
                    value={creds.uname}
                    onChange={(e) => setCreds({ ...creds, uname: e.target.value })}
                    className="w-full bg-[#F6EFE2] text-[#191816] text-sm pl-10 pr-4 py-3.5 rounded-xl border border-[#E7DDCE] focus:border-[#191816] focus:ring-1 focus:ring-[#191816] outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block font-mono text-[11px] font-bold uppercase tracking-widest text-[#70675E] mb-2"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[18px] text-[#70675E] absolute left-3.5 pointer-events-none">
                    lock
                  </span>
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={creds.pass}
                    onChange={(e) => setCreds({ ...creds, pass: e.target.value })}
                    className="w-full bg-[#F6EFE2] text-[#191816] text-sm pl-10 pr-12 py-3.5 rounded-xl border border-[#E7DDCE] focus:border-[#191816] focus:ring-1 focus:ring-[#191816] outline-none transition"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 text-[#70675E] hover:text-[#191816] bg-transparent border-0 cursor-pointer flex items-center"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#181615] hover:bg-[#C20019] text-white font-mono text-xs font-bold uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer border-0 disabled:opacity-60"
              >
                <span>{submitting ? 'Authenticating...' : 'Sign In to Admin Hub'}</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#eee7dc] flex items-center justify-between text-xs font-mono">
              <button
                type="button"
                onClick={() => navigate('/merchant/login')}
                className="text-[#70675E] hover:text-[#191816] bg-transparent border-0 cursor-pointer p-0"
              >
                Merchant Terminal
              </button>
              <button
                type="button"
                onClick={() => navigate('/driver/login')}
                className="text-[#70675E] hover:text-[#191816] bg-transparent border-0 cursor-pointer p-0"
              >
                Fleet Portal
              </button>
            </div>
          </section>
        </div>
      </main>

      <footer className="py-5 text-center text-[11px] font-mono text-[#70675E]">
        Zayka Governance &amp; Administration • Bengaluru
      </footer>
    </div>
  );
}

export default AdminLogin;
