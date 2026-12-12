import React, { useState } from 'react';
import BrandLogo from '../common/BrandLogo';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';

function DriverRegister() {
  const navigate = useNavigate();
  const [user, setUser] = useState({
    uname: '',
    pass: '',
    nm: '',
    email: '',
    phno: '',
    role: 'driver',
  });
  const [submitting, setSubmitting] = useState(false);

  const addData = (e) => {
    if (e) e.preventDefault();
    if (!user.uname.trim() || user.uname.trim().length > 20) {
      toast.error('Driver username is required (max 20 characters).');
      return;
    }
    if (!user.pass || user.pass.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (!user.nm.trim()) {
      toast.error('Full name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email.trim())) {
      toast.error('Please enter a valid email address.');
      return;
    }
    const cleanPhone = user.phno.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    const loadingToast = toast.loading('Creating Delivery Partner account...');
    axiosInstance
      .post('/register/add', {
        ...user,
        uname: user.uname.trim(),
        email: user.email.trim(),
        phno: cleanPhone,
      })
      .then(() => {
        toast.dismiss(loadingToast);
        toast.success('Delivery Partner account created! Please sign in.');
        navigate('/driver/login');
      })
      .catch((err) => {
        toast.dismiss(loadingToast);
        const data = err.response?.data;
        const firstFieldErr =
          data && typeof data === 'object' && !data.error && !data.message
            ? Object.values(data)[0]
            : null;
        toast.error(
          data?.error || data?.message || firstFieldErr || 'Registration failed. Please check your details.'
        );
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF5ED] text-[#1c1917] flex flex-col justify-between selection:bg-[#C20019] selection:text-white antialiased">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <BrandLogo size="lg" />
        <button
          type="button"
          onClick={() => navigate('/driver/login')}
          className="text-xs font-mono font-bold uppercase tracking-wider text-[#70675E] hover:text-[#C20019] transition-colors bg-transparent border-0 cursor-pointer"
        >
          Already Registered? Sign In &rarr;
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        <div className="w-full max-w-[520px] flex flex-col items-center">
          <div className="text-center mb-6 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3f4b35]/10 text-[#3f4b35] font-mono text-[10px] font-bold uppercase tracking-widest border border-[#3f4b35]/20">
              <span className="material-symbols-outlined text-[14px]">bolt</span>
              <span>₹45+ / Trip • Instant Credit</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-serif font-normal tracking-tight text-[#191816]">
              Join the Zayka Fleet
            </h1>
            <p className="text-xs md:text-sm text-[#70675E] max-w-md mx-auto leading-relaxed">
              Onboard as an artisanal delivery valet. Deliver warm culinary orders and earn transparently per trip.
            </p>
          </div>

          <section className="w-full bg-white rounded-[2rem] border border-[#eee4d6] shadow-[0_12px_45px_-10px_rgba(110,90,70,0.08)] p-7 md:p-9">
            <form onSubmit={addData} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-[#70675E] mb-1.5">
                    Driver Username *
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined text-[17px] text-[#70675E] absolute left-3 pointer-events-none">
                      badge
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={20}
                      placeholder="driver_arjun"
                      value={user.uname}
                      onChange={(e) => setUser({ ...user, uname: e.target.value })}
                      className="w-full bg-[#F6EFE2] text-[#191816] text-sm pl-9 pr-3 py-3 rounded-xl border border-[#E7DDCE] focus:border-[#191816] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-[#70675E] mb-1.5">
                    Full Name *
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined text-[17px] text-[#70675E] absolute left-3 pointer-events-none">
                      person
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Arjun Rao"
                      value={user.nm}
                      onChange={(e) => setUser({ ...user, nm: e.target.value })}
                      className="w-full bg-[#F6EFE2] text-[#191816] text-sm pl-9 pr-3 py-3 rounded-xl border border-[#E7DDCE] focus:border-[#191816] outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-[#70675E] mb-1.5">
                  Email Address *
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[17px] text-[#70675E] absolute left-3 pointer-events-none">
                    mail
                  </span>
                  <input
                    type="email"
                    required
                    placeholder="arjun.fleet@zayka.kitchen"
                    value={user.email}
                    onChange={(e) => setUser({ ...user, email: e.target.value })}
                    className="w-full bg-[#F6EFE2] text-[#191816] text-sm pl-9 pr-3 py-3 rounded-xl border border-[#E7DDCE] focus:border-[#191816] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-[#70675E] mb-1.5">
                    Mobile Number *
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined text-[17px] text-[#70675E] absolute left-3 pointer-events-none">
                      call
                    </span>
                    <input
                      type="tel"
                      required
                      placeholder="9876543210"
                      value={user.phno}
                      onChange={(e) => setUser({ ...user, phno: e.target.value })}
                      className="w-full bg-[#F6EFE2] text-[#191816] text-sm pl-9 pr-3 py-3 rounded-xl border border-[#E7DDCE] focus:border-[#191816] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-[#70675E] mb-1.5">
                    Password (min 6 chars) *
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined text-[17px] text-[#70675E] absolute left-3 pointer-events-none">
                      lock
                    </span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={user.pass}
                      onChange={(e) => setUser({ ...user, pass: e.target.value })}
                      className="w-full bg-[#F6EFE2] text-[#191816] text-sm pl-9 pr-3 py-3 rounded-xl border border-[#E7DDCE] focus:border-[#191816] outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 bg-[#C20019] hover:bg-[#950010] active:scale-[0.99] text-white font-mono text-xs font-bold uppercase tracking-widest py-4 px-6 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">two_wheeler</span>
                <span>{submitting ? 'Creating Partner Profile...' : 'Register Fleet Partner'}</span>
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#eee4d6] text-center space-y-2">
              <p className="text-xs text-[#70675E]">
                Already part of the fleet?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/driver/login')}
                  className="font-mono font-bold text-[#C20019] hover:text-[#950010] underline underline-offset-4 bg-transparent border-0 cursor-pointer"
                >
                  SIGN IN HERE
                </button>
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-[11px] font-mono text-[#70675E] hover:text-[#191816] bg-transparent border-0 cursor-pointer"
              >
                &larr; Switch to Customer Portal
              </button>
            </div>
          </section>
        </div>
      </main>

      <footer className="py-5 text-center text-[11px] font-mono text-[#70675E]">
        Zayka Artisanal Fleet Onboarding
      </footer>
    </div>
  );
}

export default DriverRegister;
