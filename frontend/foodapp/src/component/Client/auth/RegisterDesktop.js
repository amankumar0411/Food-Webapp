import React from 'react';
import BrandLogo from '../../common/BrandLogo';

function RegisterDesktop({
  formData,
  setFormData,
  handleRegisterSubmit,
  navigate
}) {
  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-red-900 selection:text-white bg-[#faf4ec] text-[#1c1917] font-sans antialiased w-full">
      {/* Main Container */}
      <main className="w-full flex-grow flex flex-col items-center justify-center px-4 py-12 md:py-16">
        <div className="w-full max-w-[540px] flex flex-col items-center">
          
          {/* Header Section */}
          <div className="text-center mb-8 w-full flex flex-col items-center cursor-pointer" onClick={() => navigate('/')}>
            {/* Official Zayka Logo */}
            <BrandLogo size="lg" className="mb-7" />
            <h1 className="text-3xl md:text-4xl font-normal tracking-tight text-neutral-900 mb-3">
              Create your Zayka account
            </h1>
            <p className="text-xs md:text-sm text-brand-muted max-w-md mx-auto leading-relaxed font-normal">
              Join the guild to access curated botanical kitchens, bespoke sensory dining, and private tasting tables.
            </p>
          </div>

          {/* Signup Card */}
          <section className="w-full bg-brand-panel rounded-[2rem] border border-[#eee4d6] shadow-[0_12px_45px_-10px_rgba(110,90,70,0.06)] p-7 md:p-10">
            {/* Registration Form */}
            <form className="space-y-4" onSubmit={handleRegisterSubmit}>
              {/* Full Name Field */}
              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-600 font-semibold mb-1.5" htmlFor="desktop-fullName">
                  FULL NAME <span className="text-brand-crimson">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" strokeLinecap="round" strokeLinejoin="round"></path>
                    </svg>
                  </span>
                  <input 
                    className="w-full bg-[#f6efe4] text-neutral-900 placeholder:text-neutral-500 border border-transparent focus:border-neutral-400 focus:bg-[#fbf7f0] focus:ring-0 rounded-xl pl-10 pr-4 py-3 text-sm transition-all outline-none" 
                    id="desktop-fullName" 
                    name="fullName" 
                    placeholder="e.g. Aman Verma" 
                    required 
                    type="text" 
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  />
                </div>
              </div>

              {/* Contact Number Field */}
              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-600 font-semibold mb-1.5" htmlFor="desktop-phoneNumber">
                  CONTACT NUMBER <span className="text-brand-crimson">*</span>
                </label>
                <div className="relative flex items-center bg-[#f6efe4] rounded-xl border border-transparent focus-within:border-neutral-400 focus-within:bg-[#fbf7f0] transition-all">
                  <div className="flex items-center pl-3.5 pr-2 py-3 border-r border-[#e5dcce] text-neutral-700 text-xs font-mono font-medium gap-1.5 select-none">
                    <svg className="w-4 h-4 text-neutral-500" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round"></path>
                    </svg>
                    <span>+91</span>
                  </div>
                  <input 
                    className="w-full bg-transparent text-neutral-900 placeholder:text-neutral-500 border-none focus:ring-0 pl-3.5 pr-4 py-3 text-sm font-mono tracking-wide outline-none" 
                    id="desktop-phoneNumber" 
                    name="phoneNumber" 
                    placeholder="98765 43210" 
                    required 
                    type="tel" 
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  />
                </div>
              </div>

              {/* Email Address Field */}
              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-600 font-semibold mb-1.5" htmlFor="desktop-emailAddress">
                  EMAIL ADDRESS <span className="text-brand-crimson">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500 font-mono text-sm">
                    @
                  </span>
                  <input 
                    className="w-full bg-[#f6efe4] text-neutral-900 placeholder:text-neutral-500 border border-transparent focus:border-neutral-400 focus:bg-[#fbf7f0] focus:ring-0 rounded-xl pl-9 pr-4 py-3 text-sm transition-all outline-none" 
                    id="desktop-emailAddress" 
                    name="emailAddress" 
                    placeholder="aman.verma@domain.com" 
                    required 
                    type="email" 
                    value={formData.emailAddress}
                    onChange={(e) => setFormData({ ...formData, emailAddress: e.target.value })}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-600 font-semibold mb-1.5" htmlFor="desktop-register-password">
                  PASSWORD <span className="text-brand-crimson">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <rect height="11" rx="2" ry="2" width="18" x="3" y="11"></rect>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                  </span>
                  <input 
                    className="w-full bg-[#f6efe4] text-neutral-900 placeholder:text-neutral-500 border border-transparent focus:border-neutral-400 focus:bg-[#fbf7f0] focus:ring-0 rounded-xl pl-10 pr-4 py-3 text-sm transition-all outline-none" 
                    id="desktop-register-password" 
                    name="password" 
                    placeholder="Create a master password" 
                    required 
                    type="password" 
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
              </div>

              {/* Terms & Cold-Chain Assurance Note */}
              <div className="pt-3 pb-1 text-center">
                <p className="text-[11px] leading-relaxed text-[#786c5f]">
                  By creating an account, you agree to Zayka’s{' '}
                  <button type="button" className="underline text-neutral-900 underline-offset-2 hover:text-brand-crimson transition-colors bg-transparent border-0 p-0 cursor-pointer">
                    Terms of Service
                  </button>{' '}
                  &amp;{' '}
                  <button type="button" className="underline text-neutral-900 underline-offset-2 hover:text-brand-crimson transition-colors bg-transparent border-0 p-0 cursor-pointer">
                    Privacy Policy
                  </button>
                  , including our Cold–Chain &amp; Sensory Precision assurance protocols.
                </p>
              </div>

              {/* Primary Submit Button */}
              <button 
                className="w-full flex items-center justify-center gap-2 bg-[#8e0413] hover:bg-[#73020e] text-white py-3.5 px-6 rounded-xl font-mono text-xs tracking-widest font-semibold uppercase shadow-md transition-all active:scale-[0.99] group mt-3 cursor-pointer" 
                type="submit"
              >
                <span>CREATE ACCOUNT &amp; CONTINUE</span>
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
              </button>
            </form>

            {/* Existing Member Login Link */}
            <div className="mt-5 bg-[#f6efe4] rounded-xl py-3 px-4 flex items-center justify-between text-xs text-neutral-700">
              <span className="text-neutral-600">Already registered in our circle?</span>
              <button 
                className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#8e0413] hover:underline flex items-center gap-1 transition-colors bg-transparent border-0 cursor-pointer" 
                onClick={() => navigate('/login')}
                type="button"
              >
                <span>SIGN IN</span>
                <span aria-hidden="true">↗</span>
              </button>
            </div>
          </section>

          {/* Merchant & Driver Portal Switch Links */}
          <div className="mt-6 flex items-center justify-center gap-4 text-xs font-mono text-neutral-500">
            <a href="/merchant/register" className="hover:text-neutral-900 transition-colors">
              Merchant Partner Registration &rarr;
            </a>
            <span>•</span>
            <a href="/driver/register" className="hover:text-neutral-900 transition-colors">
              Driver Partner Registration &rarr;
            </a>
          </div>

        </div>
      </main>

      {/* Desktop Footer */}
      <footer className="w-full text-center py-6 text-neutral-500 font-mono text-[11px] tracking-wide">
        <p>© 2026 Zayka Botanical Kitchens. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default RegisterDesktop;
