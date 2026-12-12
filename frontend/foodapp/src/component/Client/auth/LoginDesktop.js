import React, { useState, useRef } from 'react';
import BrandLogo from '../../common/BrandLogo';

function LoginDesktop({
  creds,
  setCreds,
  performLogin,
  phoneNumber,
  setPhoneNumber,
  handleRequestOtp,
  otpSent,
  otpCode,
  setOtpCode,
  handleVerifyOtp,
  resendCountdown,
  handleResendOtp,
  onOpenForgotPassword,
  navigate
}) {
  const [activeTab, setActiveTab] = useState('phone'); // 'phone' | 'email'
  const otpInputRefs = useRef([]);

  // Handles 6-box OTP input logic
  const handleSingleOtpChange = (index, value) => {
    const char = value.slice(-1);
    const otpArray = otpCode.padEnd(6, ' ').split('');
    otpArray[index] = char || ' ';
    const newOtp = otpArray.join('').trimEnd();
    setOtpCode(newOtp);

    // Auto-advance
    if (char && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleSingleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otpCode[index] && index > 0) {
        otpInputRefs.current[index - 1]?.focus();
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-[#B82025]/10 selection:text-[#B82025] bg-[#FAF5ED] text-[#1A1817] font-sans antialiased w-full">
      {/* Main Content Container */}
      <main className="flex-grow flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-[490px] flex flex-col items-center">
          
          {/* Brand Logo Header */}
          <div className="mb-8 flex justify-center cursor-pointer" onClick={() => navigate('/')}>
            <BrandLogo size="lg" />
          </div>

          {/* Welcome Header */}
          <header className="text-center mb-8 px-2">
            <h1 className="font-display text-3xl sm:text-[34px] font-bold text-stone-900 tracking-tight mb-2.5">
              Welcome back
            </h1>
            <p className="text-brand-muted text-sm sm:text-base font-normal max-w-sm mx-auto leading-relaxed">
              Sign in to access your saved kitchens, past orders, and curated botanical taste profile.
            </p>
          </header>

          {/* Auth Tab Switcher */}
          <div aria-label="Authentication Method" className="w-full bg-[#EFE7D8] p-1.5 rounded-2xl flex items-center gap-1.5 mb-6 shadow-inner" role="tablist">
            {/* Tab: Phone OTP */}
            <button 
              aria-selected={activeTab === 'phone'} 
              className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2.5 text-xs font-mono tracking-wider transition-all duration-150 cursor-pointer ${
                activeTab === 'phone' 
                  ? 'bg-white shadow-sm font-bold text-stone-900 border border-black/5' 
                  : 'text-stone-600 font-semibold hover:text-stone-900'
              }`} 
              onClick={() => setActiveTab('phone')} 
              role="tab" 
              type="button"
            >
              <svg aria-hidden="true" className={`w-4 h-4 ${activeTab === 'phone' ? 'text-brand-crimson' : 'text-stone-600 opacity-80'}`} fill="currentColor" viewBox="0 0 24 24">
                <circle cx="6" cy="6" r="1.7"></circle>
                <circle cx="12" cy="6" r="1.7"></circle>
                <circle cx="18" cy="6" r="1.7"></circle>
                <circle cx="6" cy="12" r="1.7"></circle>
                <circle cx="12" cy="12" r="1.7"></circle>
                <circle cx="18" cy="12" r="1.7"></circle>
                <circle cx="6" cy="18" r="1.7"></circle>
                <circle cx="12" cy="18" r="1.7"></circle>
                <circle cx="18" cy="18" r="1.7"></circle>
              </svg>
              <span>PHONE OTP</span>
            </button>

            {/* Tab: Email & Password */}
            <button 
              aria-selected={activeTab === 'email'} 
              className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2.5 text-xs font-mono tracking-wider transition-all duration-150 cursor-pointer ${
                activeTab === 'email' 
                  ? 'bg-white shadow-sm font-bold text-stone-900 border border-black/5' 
                  : 'text-stone-600 font-semibold hover:text-stone-900'
              }`} 
              onClick={() => setActiveTab('email')} 
              role="tab" 
              type="button"
            >
              <svg aria-hidden="true" className={`w-4 h-4 ${activeTab === 'email' ? 'text-stone-800' : 'text-stone-600 opacity-80'}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <rect height="14" rx="2" width="20" x="2" y="5"></rect>
                <path d="m2 7 10 7 10-7"></path>
              </svg>
              <span>EMAIL &amp; PASSWORD</span>
            </button>
          </div>

          {/* Authentication Card */}
          <div className="w-full bg-white rounded-3xl p-7 sm:p-9 shadow-[0_12px_40px_-15px_rgba(40,30,20,0.07)] border border-[#EBE3D6]">
            {/* PHONE OTP VIEW */}
            {activeTab === 'phone' && (
              <div className="space-y-6">
                {!otpSent ? (
                  /* Step 1: Request OTP */
                  <div className="space-y-6">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block font-mono text-[11px] font-bold text-stone-600 tracking-editorial" htmlFor="desktop-phone-number">
                          MOBILE PHONE NUMBER
                        </label>
                        <span className="font-mono text-[10px] text-stone-500 uppercase">SMS OTP Verification</span>
                      </div>
                      <div className="relative flex items-center rounded-xl bg-brand-inputBg border border-[#E7DDCE] focus-within:border-stone-800 focus-within:ring-1 focus-within:ring-stone-800 transition duration-150 overflow-hidden">
                        {/* Country Code Prefix */}
                        <div className="flex items-center gap-1.5 pl-4 pr-3 py-3.5 border-r border-[#E0D5C3] bg-[#F1E8D9]/70 text-stone-800 font-mono text-[13px] font-semibold select-none">
                          <span className="text-base leading-none">🇮🇳</span>
                          <span>+91</span>
                          <svg className="w-3 h-3 text-stone-500 ml-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="m19.5 8.25-7.5 7.5-7.5-7.5" strokeLinecap="round" strokeLinejoin="round"></path>
                          </svg>
                        </div>
                        {/* Phone Input */}
                        <input 
                          autoComplete="tel" 
                          className="w-full bg-transparent text-stone-900 font-mono text-[15px] px-4 py-3.5 border-0 focus:ring-0 focus:outline-none placeholder:text-stone-400 placeholder:font-sans" 
                          id="desktop-phone-number" 
                          name="phoneNumber" 
                          placeholder="98765 43210" 
                          required 
                          type="tel" 
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                        />
                      </div>
                      <p className="text-[11px] text-stone-500 font-sans mt-2">
                        We'll text you a 6-digit authentication passcode to verify your patron profile.
                      </p>
                    </div>

                    {/* Request OTP Button */}
                    <div className="pt-1">
                      <button 
                        className="w-full bg-[#181615] hover:bg-[#252220] active:scale-[0.99] text-white font-mono text-[12px] font-bold tracking-editorial py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all duration-150 shadow-md hover:shadow-lg cursor-pointer" 
                        onClick={handleRequestOtp} 
                        type="button"
                      >
                        <span>REQUEST OTP</span>
                        <svg aria-hidden="true" className="w-4 h-4 text-stone-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" strokeLinecap="round" strokeLinejoin="round"></path>
                        </svg>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Step 2: Verify OTP */
                  <div className="space-y-6">
                    <div className="bg-[#FAF5ED] rounded-2xl p-4 border border-[#E7DDCE] flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-stone-900 text-white flex items-center justify-center text-xs font-mono font-bold shrink-0">
                          ✓
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] font-mono text-stone-500 uppercase tracking-wider">Passcode sent to</p>
                          <p className="text-xs font-mono font-bold text-stone-900">+91 {phoneNumber}</p>
                        </div>
                      </div>
                      <button 
                        className="text-xs font-mono text-brand-crimson hover:underline font-bold tracking-wide cursor-pointer" 
                        onClick={() => handleRequestOtp(false)} 
                        type="button"
                      >
                        EDIT
                      </button>
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] font-bold text-stone-600 tracking-editorial mb-3 text-center">
                        ENTER 6-DIGIT VERIFICATION CODE
                      </label>
                      <div className="flex justify-between gap-2 sm:gap-2.5">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <input 
                            key={i}
                            ref={(el) => (otpInputRefs.current[i] = el)}
                            className="w-11 h-13 sm:w-12 sm:h-14 bg-brand-inputBg text-center font-mono font-bold text-xl text-stone-900 rounded-xl border border-[#E7DDCE] focus:border-stone-800 focus:ring-1 focus:ring-stone-800 outline-none transition duration-150" 
                            inputMode="numeric" 
                            maxLength="1" 
                            type="text" 
                            value={otpCode[i] || ''}
                            onChange={(e) => handleSingleOtpChange(i, e.target.value)}
                            onKeyDown={(e) => handleSingleOtpKeyDown(i, e)}
                          />
                        ))}
                      </div>
                      {/* Resend Timer */}
                      <div className="flex items-center justify-between mt-4 px-1 text-xs font-mono">
                        <span className="text-stone-500">Didn't receive code?</span>
                        {resendCountdown > 0 ? (
                          <span className="text-stone-400 font-bold">
                            Resend OTP in <span>{resendCountdown}s</span>
                          </span>
                        ) : (
                          <button 
                            className="text-brand-crimson hover:underline cursor-pointer font-bold transition-colors" 
                            onClick={handleResendOtp} 
                            type="button"
                          >
                            RESEND OTP
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Verify Button */}
                    <div className="pt-1">
                      <button 
                        className="w-full bg-[#181615] hover:bg-[#252220] active:scale-[0.99] text-white font-mono text-[12px] font-bold tracking-editorial py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all duration-150 shadow-md hover:shadow-lg cursor-pointer" 
                        onClick={handleVerifyOtp} 
                        type="button"
                      >
                        <span>VERIFY &amp; PROCEED</span>
                        <svg aria-hidden="true" className="w-4 h-4 text-stone-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <rect height="10" rx="2" stroke="currentColor" width="16" x="4" y="11"></rect>
                          <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* EMAIL & PASSWORD VIEW */}
            {activeTab === 'email' && (
              <form 
                className="space-y-6" 
                onSubmit={(e) => { e.preventDefault(); performLogin(); }}
              >
                {/* Email Address Input Field */}
                <div>
                  <label className="block font-mono text-[11px] font-bold text-stone-600 tracking-editorial mb-2" htmlFor="desktop-email">
                    EMAIL ADDRESS / USERNAME
                  </label>
                  <div className="relative">
                    <input 
                      autoComplete="username" 
                      className="w-full bg-brand-inputBg text-stone-900 font-sans text-[15px] px-4 py-3.5 rounded-xl border border-[#E7DDCE] focus:border-stone-800 focus:ring-1 focus:ring-stone-800 transition duration-150 outline-none placeholder:text-stone-400" 
                      id="desktop-email" 
                      name="email" 
                      placeholder="patron@zayka.kitchen" 
                      required 
                      type="text" 
                      value={creds.uname}
                      onChange={(e) => setCreds({ ...creds, uname: e.target.value })}
                    />
                  </div>
                </div>

                {/* Password Input Field */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block font-mono text-[11px] font-bold text-stone-600 tracking-editorial" htmlFor="desktop-password">
                      PASSWORD
                    </label>
                    <button 
                      type="button"
                      className="font-mono text-[11px] font-bold text-brand-crimson hover:text-brand-crimsonHover underline underline-offset-4 tracking-wider transition-colors cursor-pointer bg-transparent border-0" 
                      onClick={() => onOpenForgotPassword && onOpenForgotPassword()}
                    >
                      FORGOT?
                    </button>
                  </div>
                  <div className="relative">
                    <input 
                      autoComplete="current-password" 
                      className="w-full bg-brand-inputBg text-stone-900 tracking-widest text-[17px] px-4 py-3 rounded-xl border border-[#E7DDCE] focus:border-stone-800 focus:ring-1 focus:ring-stone-800 transition duration-150 outline-none" 
                      id="desktop-password" 
                      name="password" 
                      required 
                      type="password" 
                      value={creds.pass}
                      onChange={(e) => setCreds({ ...creds, pass: e.target.value })}
                    />
                  </div>
                </div>

                {/* Primary Submit Button */}
                <div className="pt-1">
                  <button 
                    className="w-full bg-[#181615] hover:bg-[#252220] active:scale-[0.99] text-white font-mono text-[12px] font-bold tracking-editorial py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all duration-150 shadow-md hover:shadow-lg cursor-pointer" 
                    type="submit"
                  >
                    <span>AUTHENTICATE PATRON</span>
                    <svg aria-hidden="true" className="w-4 h-4 text-stone-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <rect height="10" rx="2" stroke="currentColor" width="16" x="4" y="11"></rect>
                      <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
                    </svg>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Guild Registration Link */}
          <footer className="mt-8 text-center">
            <p className="text-xs sm:text-[13px] text-stone-600 font-sans">
              New patron to the Zayka guild? 
              <button 
                className="font-mono font-bold text-brand-crimson hover:text-brand-crimsonHover underline underline-offset-4 tracking-wider ml-1 transition-colors cursor-pointer bg-transparent border-0" 
                onClick={() => navigate('/register')}
                type="button"
              >
                CREATE ACCOUNT
              </button>
            </p>

            {/* Merchant & Driver Portal links */}
            <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-center gap-4 text-xs font-mono">
              <a href="/merchant/login" className="text-stone-500 hover:text-stone-900 transition-colors">
                Merchant Portal &rarr;
              </a>
              <span className="text-stone-300">•</span>
              <a href="/driver/login" className="text-stone-500 hover:text-stone-900 transition-colors">
                Driver Portal &rarr;
              </a>
            </div>
          </footer>

        </div>
      </main>

      {/* Desktop Utility Footer */}
      <footer className="py-4 text-center text-[11px] font-mono text-stone-600/70">
        <p>© 2026 Zayka Botanical Kitchens. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default LoginDesktop;
