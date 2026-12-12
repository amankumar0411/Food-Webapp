import React, { useState } from 'react';
import BrandLogo from '../common/BrandLogo';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';

function DriverLogin({ syncAuth }) {
  const navigate = useNavigate();
  const [creds, setCreds] = useState({ uname: '', pass: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const performLogin = (e) => {
    if (e) e.preventDefault();
    if (!creds.uname.trim() || !creds.pass) {
      toast.error('Please enter your driver username and password.');
      return;
    }
    setSubmitting(true);
    const loadingToast = toast.loading('Authenticating Delivery Partner...');

    axiosInstance
      .post('/register/login', { uname: creds.uname.trim(), pass: creds.pass })
      .then((res) => {
        toast.dismiss(loadingToast);
        const { token, username, role } = res.data;
        const rLower = role ? role.toLowerCase() : '';

        if (rLower !== 'driver' && rLower !== 'admin') {
          toast.error('Account exists but is not registered as Delivery Partner.');
          return;
        }

        localStorage.setItem('token', token);
        localStorage.setItem('user', username);
        localStorage.setItem('role', role);

        if (syncAuth) syncAuth();
        toast.success(`Welcome to Zayka Fleet, ${username}!`);
        navigate('/driver/dashboard');
      })
      .catch((err) => {
        toast.dismiss(loadingToast);
        if (err.response && err.response.status === 401) {
          toast.error('Invalid driver credentials');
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
          {/* Editorial Heading */}
          <div className="text-center mb-7 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C20019]/10 text-[#950010] font-mono text-[10px] font-bold uppercase tracking-widest border border-[#C20019]/20">
              <span className="material-symbols-outlined text-[14px]">two_wheeler</span>
              <span>Fleet Partner Dispatch</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-serif font-normal tracking-tight text-[#191816]">
              Courier Fleet Sign In
            </h1>
            <p className="text-xs md:text-sm text-[#70675E] max-w-sm mx-auto leading-relaxed">
              Accept local kitchen pickups, confirm contactless handovers, and track per-trip earnings in real time.
            </p>
          </div>

          <section className="w-full bg-white rounded-[2rem] border border-[#eee4d6] shadow-[0_12px_45px_-10px_rgba(110,90,70,0.08)] p-7 md:p-9">
            <form onSubmit={performLogin} className="space-y-5">
              <div>
                <label
                  htmlFor="driver-username"
                  className="block font-mono text-[11px] font-bold uppercase tracking-widest text-[#70675E] mb-2"
                >
                  Driver Username / Email
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[18px] text-[#70675E] absolute left-3.5 pointer-events-none">
                    badge
                  </span>
                  <input
                    id="driver-username"
                    type="text"
                    autoComplete="username"
                    placeholder="e.g. driver_arjun"
                    value={creds.uname}
                    onChange={(e) => setCreds({ ...creds, uname: e.target.value })}
                    className="w-full bg-[#F6EFE2] text-[#191816] text-sm pl-10 pr-4 py-3.5 rounded-xl border border-[#E7DDCE] focus:border-[#191816] focus:ring-1 focus:ring-[#191816] outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="driver-password"
                  className="block font-mono text-[11px] font-bold uppercase tracking-widest text-[#70675E] mb-2"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[18px] text-[#70675E] absolute left-3.5 pointer-events-none">
                    lock
                  </span>
                  <input
                    id="driver-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={creds.pass}
                    onChange={(e) => setCreds({ ...creds, pass: e.target.value })}
                    className="w-full bg-[#F6EFE2] text-[#191816] text-sm pl-10 pr-12 py-3.5 rounded-xl border border-[#E7DDCE] focus:border-[#191816] focus:ring-1 focus:ring-[#191816] outline-none transition"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 text-[#70675E] hover:text-[#191816] bg-transparent border-0 p-1 cursor-pointer"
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
                className="w-full bg-[#181615] hover:bg-[#C20019] active:scale-[0.99] text-white font-mono text-xs font-bold uppercase tracking-widest py-4 px-6 rounded-xl flex items-center justify-center gap-2.5 transition-all shadow-md cursor-pointer disabled:opacity-60"
              >
                <span>{submitting ? 'Authenticating...' : 'Enter Fleet Terminal'}</span>
                <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#eee4d6] text-center space-y-2.5">
              <p className="text-xs text-[#70675E]">
                Want to deliver with Zayka?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/driver/register')}
                  className="font-mono font-bold text-[#C20019] hover:text-[#950010] underline underline-offset-4 bg-transparent border-0 cursor-pointer"
                >
                  REGISTER AS PARTNER
                </button>
              </p>
              <div className="text-[11px] font-mono text-[#70675E]">
                Kitchen Partner?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/merchant/login')}
                  className="text-[#191816] font-bold hover:text-[#C20019] bg-transparent border-0 cursor-pointer underline underline-offset-2"
                >
                  Merchant Terminal &rarr;
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="py-5 text-center text-[11px] font-mono text-[#70675E]">
        Zayka Artisanal Fleet Dispatch • Instant Per-Trip Settlement
      </footer>
    </div>
  );
}

export default DriverLogin;
