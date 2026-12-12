import React, { useState } from 'react';
import BrandLogo from '../../common/BrandLogo';

function LoginMobile({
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
  const [authMode, setAuthMode] = useState('otp'); // 'otp' | 'email'
  const [dispatchState, setDispatchState] = useState('idle'); // 'idle' | 'dispatching' | 'dispatched'

  const handleMobileRequestOtp = async () => {
    setDispatchState('dispatching');
    const ok = await handleRequestOtp();
    if (ok) {
      setDispatchState('dispatched');
      setTimeout(() => {
        setDispatchState('idle');
      }, 2500);
    } else {
      setDispatchState('idle');
    }
  };

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md flex flex-col min-h-screen antialiased selection:bg-secondary-container w-full">
      <main className="flex-1 flex flex-col relative w-full pt-safe pb-safe bg-surface max-w-md mx-auto">
        <div className="flex flex-col w-full px-margin-sm py-space-md">
          {/* Editorial Headline Section & Brand Logo */}
          <div className="flex justify-center items-center mb-space-lg pt-2 cursor-pointer" onClick={() => navigate('/')}>
            <BrandLogo size="lg" />
          </div>

          <div className="mb-space-lg">
            <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface tracking-tight mb-space-xs">
              Welcome back
            </h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
              Sign in to access your saved kitchens, past orders, and curated botanical taste profile.
            </p>
          </div>

          {/* Authentication Mode Switcher */}
          <div className="bg-surface-container-high p-1 rounded-lg flex items-center mb-space-lg" id="authModeTabs" role="tablist">
            <button
              aria-selected={authMode === 'otp'}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-md font-label-sm text-label-sm tracking-wider uppercase transition-all ${
                authMode === 'otp'
                  ? 'bg-surface-container-lowest text-charcoal-ink shadow-sm font-semibold'
                  : 'bg-transparent text-on-surface-variant'
              }`}
              onClick={() => setAuthMode('otp')}
              role="tab"
              type="button"
            >
              <span className="material-symbols-outlined text-base text-clay-terracotta">dialpad</span>
              <span>Phone OTP</span>
            </button>
            <button
              aria-selected={authMode === 'email'}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-md font-label-sm text-label-sm tracking-wider uppercase transition-all ${
                authMode === 'email'
                  ? 'bg-surface-container-lowest text-charcoal-ink shadow-sm font-semibold'
                  : 'bg-transparent text-on-surface-variant'
              }`}
              onClick={() => setAuthMode('email')}
              role="tab"
              type="button"
            >
              <span className="material-symbols-outlined text-base">mail</span>
              <span>Email &amp; PASSWORD</span>
            </button>
          </div>

          {/* Input Form Container */}
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm mb-space-lg">
            {/* Phone OTP View */}
            {authMode === 'otp' && (
              <div className="space-y-space-md mb-space-md">
                {!otpSent ? (
                  <>
                    <div>
                      <label className="block font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant mb-2" htmlFor="mobileInput">
                        Mobile Number
                      </label>
                      <div className="flex items-center gap-2">
                        <div className="bg-surface-container-low px-3 py-3 rounded-lg flex items-center gap-1.5 cursor-pointer select-none">
                          <span className="font-label-sm text-label-sm text-on-surface font-bold">IN +91</span>
                          <span className="material-symbols-outlined text-xs text-outline">expand_more</span>
                        </div>
                        <div className="flex-1 relative">
                          <input
                            className="w-full bg-surface-container-low px-3 py-3 rounded-lg font-label-md text-label-md text-charcoal-ink tracking-wider focus:outline-none focus:bg-surface-container"
                            id="mobileInput"
                            inputMode="numeric"
                            maxLength="12"
                            placeholder="98450 12345"
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                          />
                          <span className="material-symbols-outlined absolute right-3 top-3 text-botanical-sage text-lg">verified_user</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 bg-surface-container-low p-2.5 rounded-lg">
                      <span className="material-symbols-outlined text-clay-terracotta text-sm mt-0.5">encrypted</span>
                      <p className="font-body-sm text-body-sm text-on-surface-variant text-[0.8rem] leading-tight">
                        A 6-digit cryptographic passcode will be dispatched via SMS &amp; WhatsApp.
                      </p>
                    </div>
                    <button
                      className="w-full bg-primary-container hover:bg-primary text-on-primary py-3.5 px-4 rounded-lg font-label-sm text-label-sm uppercase tracking-widest font-bold flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
                      onClick={handleMobileRequestOtp}
                      type="button"
                    >
                      <span>
                        {dispatchState === 'idle' && 'Request Secure Passcode'}
                        {dispatchState === 'dispatching' && 'DISPATCHING CRYPTO-KEY...'}
                        {dispatchState === 'dispatched' && 'PASSCODE DISPATCHED ✓'}
                      </span>
                      <span className="material-symbols-outlined text-base">arrow_forward</span>
                    </button>
                  </>
                ) : (
                  <div className="space-y-space-md">
                    <div className="flex items-center justify-between bg-surface-container-low p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-botanical-sage text-lg">check_circle</span>
                        <div>
                          <span className="block font-label-sm text-[10px] text-on-surface-variant uppercase">Passcode sent to</span>
                          <span className="font-label-md text-xs font-bold text-on-surface">+91 {phoneNumber}</span>
                        </div>
                      </div>
                      <button
                        className="font-label-sm text-xs text-clay-terracotta font-bold hover:underline"
                        onClick={() => handleRequestOtp(false)}
                        type="button"
                      >
                        CHANGE
                      </button>
                    </div>

                    <div>
                      <label className="block font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant mb-2">
                        6-Digit Security Code
                      </label>
                      <input
                        className="w-full bg-surface-container-low text-center tracking-[0.4em] font-mono font-bold text-xl py-3 rounded-lg border border-outline-variant focus:outline-none focus:bg-surface-container"
                        maxLength="6"
                        placeholder="••••••"
                        type="text"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs font-mono text-on-surface-variant">
                      <span>Didn't receive code?</span>
                      {resendCountdown > 0 ? (
                        <span>Resend in {resendCountdown}s</span>
                      ) : (
                        <button
                          className="text-primary font-bold hover:underline"
                          onClick={handleResendOtp}
                          type="button"
                        >
                          RESEND CODE
                        </button>
                      )}
                    </div>

                    <button
                      className="w-full bg-primary-container hover:bg-primary text-on-primary py-3.5 px-4 rounded-lg font-label-sm text-label-sm uppercase tracking-widest font-bold flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
                      onClick={handleVerifyOtp}
                      type="button"
                    >
                      <span>Verify &amp; Proceed</span>
                      <span className="material-symbols-outlined text-base">lock_open</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Email & Key View */}
            {authMode === 'email' && (
              <form
                className="space-y-space-md mb-space-md"
                onSubmit={(e) => { e.preventDefault(); performLogin(); }}
              >
                <div>
                  <label className="block font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant mb-2" htmlFor="emailField">
                    EMAIL ADDRESS / USERNAME
                  </label>
                  <input
                    className="w-full bg-surface-container-low px-3 py-3 rounded-lg font-body-sm text-body-sm text-charcoal-ink focus:outline-none focus:bg-surface-container"
                    id="emailField"
                    placeholder="patron@zayka.kitchen"
                    type="text"
                    value={creds.uname}
                    onChange={(e) => setCreds({ ...creds, uname: e.target.value })}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant" htmlFor="passwordField">
                      PASSWORD
                    </label>
                    <button
                      className="font-label-sm text-[0.6875rem] text-clay-terracotta uppercase tracking-wider underline cursor-pointer"
                      type="button"
                      onClick={() => onOpenForgotPassword && onOpenForgotPassword()}
                    >
                      Forgot?
                    </button>
                  </div>
                  <input
                    className="w-full bg-surface-container-low px-3 py-3 rounded-lg font-body-sm text-body-sm text-charcoal-ink focus:outline-none focus:bg-surface-container"
                    id="passwordField"
                    placeholder="••••••••••••"
                    type="password"
                    value={creds.pass}
                    onChange={(e) => setCreds({ ...creds, pass: e.target.value })}
                  />
                </div>
                <button
                  className="w-full bg-charcoal-ink hover:bg-primary text-surface py-3.5 px-4 rounded-lg font-label-sm text-label-sm uppercase tracking-widest font-bold flex items-center justify-center gap-2 active:scale-[0.99] transition-transform cursor-pointer"
                  type="submit"
                >
                  <span>Authenticate Patron</span>
                  <span className="material-symbols-outlined text-base">lock_open</span>
                </button>
              </form>
            )}
          </div>

          {/* Secondary Actions and Guild Registration Link */}
          <div className="space-y-space-md mb-space-md text-center">
            <div>
              <span className="font-body-sm text-body-sm text-on-surface-variant">New patron to the Zayka guild? </span>
              <button
                className="font-label-sm text-label-sm text-primary uppercase font-bold tracking-wider underline hover:text-clay-terracotta ml-1 cursor-pointer"
                type="button"
                onClick={() => navigate('/register')}
              >
                Create Account
              </button>
            </div>

            {/* Merchant & Driver Portals Switch */}
            <div className="pt-4 border-t border-surface-container-highest/60 flex items-center justify-center gap-4 text-xs font-mono">
              <a href="/merchant/login" className="text-secondary hover:text-primary transition-colors">
                Merchant Partner &rarr;
              </a>
              <span className="text-outline-variant">•</span>
              <a href="/driver/login" className="text-raw-ochre hover:text-primary transition-colors">
                Delivery Driver &rarr;
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default LoginMobile;
