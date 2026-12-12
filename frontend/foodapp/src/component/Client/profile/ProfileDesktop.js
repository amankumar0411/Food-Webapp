import React from 'react';
import BrandLogo from '../../common/BrandLogo';

function ProfileDesktop({
  displayName,
  initials,
  contactString,
  orderStats,
  orderHistory,
  addresses,
  paymentMethods,
  favoritesCount = 0,
  handleReorder,
  handleSetDefaultAddress,
  handleDeleteAddress,
  handleSetDefaultPayment,
  handleDeletePayment,
  openModal,
  openReviewDish,
  handleLogout,
  navigate,
}) {
  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased selection:bg-secondary-fixed selection:text-on-secondary-fixed min-h-screen w-full flex flex-col">
      {/* Fixed Desktop Header with Breadcrumb */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-md shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-outline-variant/30">
        <div className="max-w-7xl mx-auto px-margin-sm lg:px-margin-lg pt-3 pb-3 flex flex-col gap-3">
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-3">
              <button
                className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 flex items-center justify-center text-on-surface transition-colors cursor-pointer"
                onClick={() => navigate('/')}
                title="Back"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              </button>
              <BrandLogo size="md" className="mr-3" />
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-label-sm text-[11px] uppercase tracking-wider text-on-surface-variant">
                <button
                  className="hover:text-primary transition-colors bg-transparent border-0 cursor-pointer p-0 font-label-sm uppercase"
                  onClick={() => navigate('/')}
                  type="button"
                >
                  Home
                </button>
                <span>/</span>
                <span className="text-primary font-bold">My Account</span>
              </nav>
            </div>
            <button
              className="text-xs font-mono text-primary font-bold hover:underline cursor-pointer bg-transparent border-0"
              onClick={() => navigate('/')}
              type="button"
            >
              BROWSE KITCHENS &rarr;
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="w-full pt-28 lg:pt-32 pb-12 bg-surface min-h-screen flex-1">
        <div className="max-w-7xl mx-auto px-margin-sm lg:px-margin-lg">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* LEFT COLUMN: Member Profile & Account Navigation Menu */}
            <aside className="lg:col-span-4 flex flex-col gap-6">
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-6 shadow-sm flex flex-col items-center text-center">
                <div className="relative mb-4">
                  <div className="w-24 h-24 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline-md text-2xl font-bold tracking-tight shadow-[0_4px_20px_rgba(149,0,16,0.25)] border-4 border-surface-container-lowest">
                    {initials}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 mb-1">
                  <h1 className="font-headline-md text-xl font-bold text-on-surface tracking-tight">{displayName}</h1>
                  <button
                    aria-label="Edit profile details"
                    className="text-on-surface-variant hover:text-primary transition-colors p-0.5 cursor-pointer bg-transparent border-0"
                    onClick={() => openModal('profile')}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[17px]">edit</span>
                  </button>
                </div>

                <p className="font-label-sm text-[12px] text-on-surface-variant tracking-normal font-mono mb-3">
                  {contactString}
                </p>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container rounded-full text-xs font-mono text-charcoal-ink">
                  <span className="w-2 h-2 rounded-full bg-primary"></span>
                  <span className="font-bold">
                    {orderStats?.tier || 'Botanical Guild Patron'} • {orderStats?.rewardsPoints ?? 0} Pts
                  </span>
                </div>
              </div>

              {/* Account Navigation Links */}
              <nav className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-3 shadow-sm flex flex-col gap-1.5">
                <button
                  className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low/70 border border-outline-variant/30 hover:border-primary/40 hover:bg-surface-container transition-all group cursor-pointer text-left w-full"
                  onClick={() => openModal('orders')}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
                      <span className="material-symbols-outlined text-[20px]">order_approve</span>
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="font-headline-sm text-[14px] font-semibold text-on-surface leading-tight">My Orders &amp; Receipts</span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">
                        {orderHistory.length} order line{orderHistory.length === 1 ? '' : 's'} • Rate &amp; reorder
                      </span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[18px]">chevron_right</span>
                </button>

                <button
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-low transition-all group cursor-pointer text-left w-full"
                  onClick={() => navigate('/')}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-secondary group-hover:bg-secondary group-hover:text-on-secondary transition-colors">
                      <span className="material-symbols-outlined text-[20px]">favorite</span>
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="font-headline-sm text-[14px] font-semibold text-on-surface leading-tight">Favorites &amp; Kitchens</span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">
                        {favoritesCount} saved restaurant{favoritesCount === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[18px]">chevron_right</span>
                </button>

                <button
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-low transition-all group cursor-pointer text-left w-full"
                  onClick={() => openModal('address')}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-tertiary group-hover:bg-tertiary group-hover:text-on-tertiary transition-colors">
                      <span className="material-symbols-outlined text-[20px]">location_on</span>
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="font-headline-sm text-[14px] font-semibold text-on-surface leading-tight">Add Delivery Address</span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">
                        {addresses.length} saved address{addresses.length === 1 ? '' : 'es'}
                      </span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[18px]">chevron_right</span>
                </button>

                <button
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-low transition-all group cursor-pointer text-left w-full"
                  onClick={() => openModal('payment')}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-raw-ochre group-hover:bg-raw-ochre group-hover:text-on-secondary transition-colors">
                      <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="font-headline-sm text-[14px] font-semibold text-on-surface leading-tight">Add Payment Method</span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">
                        {paymentMethods.length} saved method{paymentMethods.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[18px]">chevron_right</span>
                </button>

                <button
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-low transition-all group cursor-pointer text-left w-full"
                  onClick={() => openModal('notifications')}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-botanical-sage group-hover:bg-tertiary-container group-hover:text-on-tertiary transition-colors">
                      <span className="material-symbols-outlined text-[20px]">notifications</span>
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="font-headline-sm text-[14px] font-semibold text-on-surface leading-tight">Notifications &amp; Security</span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">Manage order alerts &amp; preferences</span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[18px]">chevron_right</span>
                </button>

                <button
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-low transition-all group cursor-pointer text-left w-full"
                  onClick={() => openModal('support')}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-charcoal-ink group-hover:bg-charcoal-ink group-hover:text-surface transition-colors">
                      <span className="material-symbols-outlined text-[20px]">support_agent</span>
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="font-headline-sm text-[14px] font-semibold text-on-surface leading-tight">Concierge &amp; Help Desk</span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">Order assistance &amp; contact hours</span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[18px]">chevron_right</span>
                </button>

                <button
                  className="mt-2 flex items-center justify-between p-3.5 bg-primary-container/10 hover:bg-primary-container/20 rounded-xl border border-primary/30 text-primary transition-all text-left w-full group cursor-pointer"
                  onClick={handleLogout}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shadow-sm">
                      <span className="material-symbols-outlined text-[20px]">logout</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-headline-sm text-[14px] font-semibold text-primary leading-tight">Log Out of Account</span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">Safely revoke session &amp; sign out</span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-primary group-hover:translate-x-0.5 transition-transform text-[18px]">arrow_forward</span>
                </button>
              </nav>
            </aside>

            {/* RIGHT COLUMN: Detailed Profile & Account Panels */}
            <div className="lg:col-span-8 flex flex-col gap-6">

              {/* 1. Saved Addresses Card */}
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-6 shadow-sm">
                <div className="flex items-center justify-between pb-4 border-b border-outline-variant/30">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-tertiary text-[22px]">home_pin</span>
                    <h2 className="font-headline-sm text-lg font-bold text-on-surface">Saved Addresses</h2>
                    <span className="text-xs font-label-sm bg-surface-container px-2 py-0.5 rounded text-on-surface-variant">
                      {addresses.length} Saved
                    </span>
                  </div>
                  <button
                    className="text-primary hover:text-charcoal-ink font-label-sm text-xs uppercase tracking-wider font-semibold transition-colors flex items-center gap-1 cursor-pointer bg-transparent border-0"
                    onClick={() => openModal('address')}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span> Add New Address
                  </button>
                </div>

                {addresses.length === 0 ? (
                  <div className="py-8 text-center text-xs text-on-surface-variant">
                    No addresses saved yet. Add a delivery address for faster checkout.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-5">
                    {addresses.map((addr) => {
                      const isDef = addr.default || addr.isDefault;
                      return (
                        <div key={addr.id} className={`p-4 rounded-xl flex flex-col justify-between gap-3 ${isDef ? 'bg-surface-container-low border-2 border-primary/20' : 'bg-surface-container-lowest border border-outline-variant/40'}`}>
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-headline-sm text-sm font-bold text-on-surface">{addr.label}</span>
                            <div className="flex items-center gap-2">
                              {isDef ? (
                                <span className="font-label-sm text-[10px] bg-primary text-on-primary font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">Default</span>
                              ) : (
                                <button
                                  className="font-label-sm text-[10px] text-on-surface-variant hover:text-primary uppercase tracking-wider cursor-pointer bg-transparent border-0"
                                  onClick={() => handleSetDefaultAddress(addr.id)}
                                  type="button"
                                >
                                  Set Default
                                </button>
                              )}
                              <button
                                className="text-xs text-red-600 hover:underline cursor-pointer bg-transparent border-0"
                                onClick={() => handleDeleteAddress(addr.id)}
                                type="button"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">
                            {addr.fullAddress}
                          </p>
                          {addr.tagInfo && (
                            <span className="text-[11px] text-botanical-sage font-medium">• {addr.tagInfo}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Saved Payment Methods Card */}
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-6 shadow-sm">
                <div className="flex items-center justify-between pb-4 border-b border-outline-variant/30">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-raw-ochre text-[22px]">credit_card</span>
                    <h2 className="font-headline-sm text-lg font-bold text-on-surface">Saved Payment Methods</h2>
                  </div>
                  <button
                    className="text-primary hover:text-charcoal-ink font-label-sm text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer bg-transparent border-0 flex items-center gap-1"
                    onClick={() => openModal('payment')}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span> Add Method
                  </button>
                </div>

                {paymentMethods.length === 0 ? (
                  <div className="py-8 text-center text-xs text-on-surface-variant">
                    No saved payment instruments yet. Add a UPI ID or card reference above.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-5">
                    {paymentMethods.map((pm) => {
                      const isDef = pm.default || pm.isDefault;
                      return (
                        <div key={pm.id} className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-7 rounded bg-charcoal-ink text-surface flex items-center justify-center font-bold text-[10px] tracking-wider uppercase font-mono shrink-0">
                              {pm.type || 'PAY'}
                            </div>
                            <div className="min-w-0">
                              <div className="font-headline-sm text-sm font-semibold text-on-surface truncate">{pm.provider}</div>
                              <span className="font-label-sm text-xs text-on-surface-variant font-mono truncate block">{pm.maskedDetails}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isDef ? (
                              <span className="font-label-sm text-[10px] bg-surface-container px-2 py-0.5 rounded text-on-surface font-semibold uppercase">Primary</span>
                            ) : (
                              <button
                                className="text-[10px] uppercase text-primary font-semibold cursor-pointer bg-transparent border-0"
                                onClick={() => handleSetDefaultPayment(pm.id)}
                                type="button"
                              >
                                Primary
                              </button>
                            )}
                            <button
                              className="text-xs text-red-600 hover:underline cursor-pointer bg-transparent border-0"
                              onClick={() => handleDeletePayment(pm.id)}
                              type="button"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. Recent Order Summary Card */}
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-6 shadow-sm">
                <div className="flex items-center justify-between pb-4 border-b border-outline-variant/30">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-[22px]">receipt_long</span>
                    <h2 className="font-headline-sm text-lg font-bold text-on-surface">Recent Order Summary</h2>
                  </div>
                  <button
                    className="text-primary hover:text-charcoal-ink font-label-sm text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer bg-transparent border-0"
                    onClick={() => openModal('orders')}
                    type="button"
                  >
                    View All {orderHistory.length} Orders
                  </button>
                </div>

                {orderHistory && orderHistory.length > 0 ? (
                  <div className="mt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant/40">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-xl bg-surface-container flex items-center justify-center text-primary flex-shrink-0 border border-outline-variant/30">
                        <span className="material-symbols-outlined text-2xl">lunch_dining</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-headline-sm text-base font-bold text-on-surface">{orderHistory[0].fname || 'Order'}</h3>
                          <span className="font-label-sm text-[10px] bg-tertiary-fixed text-on-tertiary-fixed px-2 py-0.5 rounded font-semibold uppercase">
                            {orderHistory[0].orderStatus || orderHistory[0].order_status || 'PAID'}
                          </span>
                        </div>
                        <p className="font-body-sm text-xs text-on-surface-variant mt-0.5">
                          Qty {orderHistory[0].qty || 1} • ₹{Math.round(orderHistory[0].grandTotal || orderHistory[0].grand_total || orderHistory[0].totalPrice || 0)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                      <button
                        className="px-3 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-on-surface font-label-sm text-xs uppercase tracking-wider font-semibold cursor-pointer"
                        onClick={() => navigate('/tracking')}
                        type="button"
                      >
                        Track
                      </button>
                      {orderHistory[0].fid && (
                        <button
                          className="px-3 py-2 rounded-xl border border-outline-variant/40 text-on-surface font-label-sm text-xs uppercase tracking-wider font-semibold cursor-pointer"
                          onClick={() => openReviewDish(orderHistory[0])}
                          type="button"
                        >
                          Rate ★
                        </button>
                      )}
                      <button
                        className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-on-primary font-label-sm text-xs uppercase tracking-wider font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer border-0"
                        onClick={() => handleReorder && handleReorder(orderHistory[0])}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[15px]">refresh</span> Reorder
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 p-6 text-center rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-3">
                    <p className="text-xs text-on-surface-variant">You haven’t placed any orders yet.</p>
                    <button
                      className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold uppercase tracking-wider cursor-pointer border-0"
                      onClick={() => navigate('/')}
                      type="button"
                    >
                      Explore Kitchens
                    </button>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default ProfileDesktop;
