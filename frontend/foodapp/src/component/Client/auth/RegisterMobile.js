import React from 'react';
import BrandLogo from '../../common/BrandLogo';

function RegisterMobile({
  formData,
  setFormData,
  handleRegisterSubmit,
  navigate
}) {
  return (
    <div className="min-h-screen flex justify-center items-start sm:py-6 text-zayka-dark bg-[#fbf6ee] w-full font-sans antialiased">
      <main className="w-full max-w-[420px] min-h-screen flex flex-col justify-between px-4 py-6 bg-[#fbf6ee] sm:shadow-2xl sm:rounded-[36px] sm:min-h-[850px] sm:border sm:border-[#efe6d5]">
        <div className="w-full">
          {/* Header Section */}
          <header className="flex flex-col items-center pt-2 pb-5 text-center cursor-pointer" onClick={() => navigate('/')}>
            {/* Zayka Official Logo Image */}
            <div className="mb-6 flex items-center justify-center">
              <BrandLogo size="lg" />
            </div>
            {/* Headline & Editorial Subtitle */}
            <h1 className="text-[28px] leading-tight font-normal tracking-tight text-zayka-dark font-serif px-2">
              Create your Zayka account
            </h1>
          </header>

          {/* SignUp Card */}
          <section className="bg-white rounded-[28px] p-5 sm:p-6 shadow-editorial border border-[#f0e8d9]">
            {/* Registration Form */}
            <form className="space-y-4" onSubmit={handleRegisterSubmit}>
              {/* Full Name Field */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-[0.16em] text-[#3e3b35] uppercase">
                  FULL NAME <span className="text-zayka-crimson font-serif text-xs">*</span>
                </label>
                <div className="relative flex items-center bg-[#f4ede2] rounded-xl px-3.5 py-3 border border-transparent focus-within:border-[#ded2be]">
                  <svg className="w-4 h-4 text-[#797367] mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path>
                  </svg>
                  <input 
                    className="w-full bg-transparent border-0 p-0 text-sm text-[#272522] focus:ring-0 focus:border-0 font-normal outline-none" 
                    placeholder="e.g. Aman Verma" 
                    required 
                    type="text" 
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  />
                </div>
              </div>

              {/* Contact Number Field */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-[0.16em] text-[#3e3b35] uppercase">
                  CONTACT NUMBER <span className="text-zayka-crimson font-serif text-xs">*</span>
                </label>
                <div className="relative flex items-center bg-[#f4ede2] rounded-xl px-3.5 py-3 border border-transparent focus-within:border-[#ded2be]">
                  <svg className="w-4 h-4 text-[#797367] mr-2.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <rect height="20" rx="2" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" width="10" x="7" y="2"></rect>
                    <path d="M11 18h2" strokeLinecap="round" strokeWidth="1.8"></path>
                  </svg>
                  <span className="text-xs font-semibold text-[#4a453e] pr-2.5 mr-2.5 border-r border-[#ded2be] select-none">
                    +91
                  </span>
                  <input 
                    className="w-full bg-transparent border-0 p-0 text-sm text-[#272522] focus:ring-0 focus:border-0 font-normal tracking-wide outline-none font-mono" 
                    placeholder="98765 43210" 
                    required 
                    type="tel" 
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  />
                </div>
              </div>

              {/* Email Address Field */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-[0.16em] text-[#3e3b35] uppercase">
                  EMAIL ADDRESS <span className="text-zayka-crimson font-serif text-xs">*</span>
                </label>
                <div className="relative flex items-center bg-[#f4ede2] rounded-xl px-3.5 py-3 border border-transparent focus-within:border-[#ded2be]">
                  <svg className="w-4 h-4 text-[#797367] mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"></path>
                  </svg>
                  <input 
                    className="w-full bg-transparent border-0 p-0 text-sm text-[#272522] focus:ring-0 focus:border-0 font-normal outline-none" 
                    placeholder="aman.verma@domain.com" 
                    required 
                    type="email" 
                    value={formData.emailAddress}
                    onChange={(e) => setFormData({ ...formData, emailAddress: e.target.value })}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-[0.16em] text-[#3e3b35] uppercase">
                  PASSWORD <span className="text-zayka-crimson font-serif text-xs">*</span>
                </label>
                <div className="relative flex items-center bg-[#f4ede2] rounded-xl px-3.5 py-3 border border-transparent focus-within:border-[#ded2be]">
                  <span className="material-symbols-outlined text-[18px] text-[#797367] mr-3 shrink-0">lock</span>
                  <input 
                    className="w-full bg-transparent border-0 p-0 text-sm text-[#272522] focus:ring-0 focus:border-0 font-normal outline-none" 
                    placeholder="Create your secure password" 
                    required 
                    type="password" 
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
              </div>

              {/* Microcopy Disclaimer */}
              <p className="pt-1.5 pb-1 text-[11px] leading-relaxed text-[#7a7469] text-center font-normal px-2">
                By creating an account, you agree to Zayka’s{' '}
                <button type="button" className="underline underline-offset-2 hover:text-[#322f2a] bg-transparent border-0 p-0 cursor-pointer">
                  Terms of Service
                </button>{' '}
                &amp;{' '}
                <button type="button" className="underline underline-offset-2 hover:text-[#322f2a] bg-transparent border-0 p-0 cursor-pointer">
                  Privacy Policy
                </button>
                , including our Cold-Chain &amp; Sensory Precision assurance protocols.
              </p>

              {/* Primary Call to Action */}
              <button 
                className="w-full flex items-center justify-center py-3.5 px-4 rounded-xl bg-zayka-crimson active:bg-zayka-crimsonHover text-white text-xs sm:text-[13px] font-semibold tracking-[0.14em] uppercase shadow-sm transition duration-150 cursor-pointer" 
                type="submit"
              >
                CREATE ACCOUNT &amp; CONTINUE →
              </button>
            </form>

            {/* Existing Account Row */}
            <div className="mt-3.5 bg-[#f4ede2] rounded-xl p-3 flex items-center justify-between text-xs">
              <span className="text-[#5c564b] font-normal pl-1">Already registered in our circle?</span>
              <button 
                className="font-bold tracking-wider text-zayka-crimson uppercase text-[11px] flex items-center hover:opacity-80 bg-transparent border-0 cursor-pointer" 
                onClick={() => navigate('/login')}
                type="button"
              >
                SIGN IN <span className="ml-1 text-sm font-normal">↗</span>
              </button>
            </div>
          </section>
        </div>

        {/* Footer Copyright */}
        <footer className="py-5 text-center">
          <p className="text-[11px] font-mono tracking-tight text-[#8c8476]">
            © 2026 Zayka Botanical Kitchens. All rights reserved.
          </p>
        </footer>
      </main>
    </div>
  );
}

export default RegisterMobile;
