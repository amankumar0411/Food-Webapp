import React from 'react';
import BrandLogo from '../../common/BrandLogo';
import toast from 'react-hot-toast';

const STATUS_META = {
  PAID: { step: 1, progress: 25, label: 'Order Confirmed', headline: 'Order confirmed & queued for the kitchen', badge: 'Confirmed' },
  PREPARING: { step: 2, progress: 50, label: 'Preparing', headline: 'Kitchen is preparing your handcrafted plates', badge: 'Preparing' },
  READY_FOR_PICKUP: { step: 2, progress: 65, label: 'Ready for Pickup', headline: 'Order packed and awaiting courier pickup', badge: 'Awaiting Pickup' },
  OUT_FOR_DELIVERY: { step: 3, progress: 78, label: 'Out for Delivery', headline: 'Courier is en route to your doorstep', badge: 'In Transit' },
  DELIVERED: { step: 4, progress: 100, label: 'Delivered', headline: 'Order delivered — enjoy your meal!', badge: 'Delivered' },
  CANCELLED: { step: 0, progress: 0, label: 'Cancelled', headline: 'This order was cancelled', badge: 'Cancelled' },
};

function OrderTrackingDesktop({ orderData, navigate, onRefresh }) {
  const {
    orderId = "#ZYK-883921",
    grandTotal = 0,
    resolvedAddress = "No delivery address on record",
    orderStatus = "PAID",
    driverUname = null,
    paymentMethod = "ONLINE",
    instructions = "Standard contactless drop-off",
    placedAt = "Recently",
    items = [],
  } = orderData || {};

  const statusKey = (orderStatus || 'PAID').toUpperCase();
  const meta = STATUS_META[statusKey] || STATUS_META.PAID;

  const milestones = [
    { step: 1, icon: 'check', title: 'Order Confirmed', desc: `Payment verified (${paymentMethod})` },
    { step: 2, icon: 'skillet', title: 'Kitchen Preparing', desc: 'Artisan chefs preparing fresh ingredients' },
    { step: 3, icon: 'local_shipping', title: 'Out for Delivery', desc: driverUname ? `Picked up by ${driverUname}` : 'Waiting for courier pickup' },
    { step: 4, icon: 'door_front', title: 'Delivered', desc: 'Delivered to your doorstep' },
  ];

  return (
    <div className="bg-background font-body-md text-body-md text-on-surface antialiased flex flex-col min-h-screen">
      {/* Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-surface/90 backdrop-blur-md border-b border-surface-container-highest/60">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
          <button
            aria-label="Go back"
            className="w-10 h-10 flex items-center justify-center text-charcoal-ink hover:text-primary transition-colors cursor-pointer"
            onClick={() => navigate('/')}
            type="button"
          >
            <span className="material-symbols-outlined text-[24px]">arrow_back</span>
          </button>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <BrandLogo size="md" />
            <span className="text-xs uppercase tracking-widest px-2 py-0.5 rounded bg-surface-container text-tertiary font-bold">Live Status</span>
          </div>
          <button
            type="button"
            onClick={() => { onRefresh && onRefresh(); toast.success('Order status refreshed'); }}
            className="text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-dim text-charcoal-ink cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full pt-20 bg-background min-h-screen">
        <div className="max-w-7xl mx-auto w-full px-6 lg:px-12 py-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8">
            <div className="space-y-1">
              <div className="flex items-center space-x-2 font-label-sm text-label-sm text-secondary uppercase tracking-widest mb-1">
                <span className="hover:text-primary transition-colors cursor-pointer" onClick={() => navigate('/')}>Home</span>
                <span>/</span>
                <span className="text-charcoal-ink font-bold">Order Tracking</span>
              </div>
              <h1 className="font-headline-lg text-headline-lg text-charcoal-ink font-semibold tracking-tight">Order {orderId}</h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="px-3.5 py-2 bg-surface-container rounded-full flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-tertiary">schedule</span>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-charcoal-ink">
                  Status: {meta.label} • Placed {placedAt}
                </span>
              </div>
              <button
                className="px-4 py-2 bg-surface-container-high hover:bg-surface-dim transition-colors text-charcoal-ink font-label-sm text-label-sm uppercase tracking-wider rounded-full flex items-center gap-1.5 cursor-pointer"
                onClick={() => window.print()}
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">receipt_long</span>
                <span>Print Invoice</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column (7 Cols) */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {/* Map Card */}
              <div className="relative bg-surface-container rounded-3xl overflow-hidden shadow-sm aspect-[4/3] w-full flex flex-col justify-between p-6">
                <div
                  className="absolute inset-0 w-full h-full bg-cover bg-center"
                  style={{
                    backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAxB0Gt40C-1QpJX0cL17-Lk56Plj5YkZvbn-CcDmuw0jNXmJbItq1IUB7GT5WRRg6n592l69CNk4UGje0lC_a_bLbxsStsQs80KHWHb8SKD4QUEQ7uJ8Khv_zaZJ16-y7ILa6t3gr90M3szw1BX0VvMASbKpyDYwHaKRYgZRKec7lIlXg8Jbz5RRT1dD5JegNPguMoFomXoymwy8TIBM_f60rrONmvITpqzMCCI6g24AQd9H7_tRwo')"
                  }}
                >
                  <div className="absolute inset-0 bg-surface/75 backdrop-blur-[2px]"></div>
                </div>

                <svg className="absolute inset-0 w-full h-full pointer-events-none" fill="none" viewBox="0 0 600 450">
                  <path className="opacity-80" d="M 120 110 C 180 130, 240 100, 290 190 C 330 260, 390 280, 480 340" stroke="#C98E57" strokeDasharray="6 8" strokeLinecap="round" strokeWidth="4"></path>
                  <path d="M 120 110 C 180 130, 230 115, 270 170" stroke="#950010" strokeLinecap="round" strokeWidth="4"></path>
                  <circle className="animate-pulse" cx="270" cy="170" fill="#950010" r="8"></circle>
                  <circle cx="270" cy="170" opacity="0.4" r="16" stroke="#950010" strokeWidth="2"></circle>
                </svg>

                <div className="relative z-10 flex justify-between items-start gap-4">
                  <div className="bg-surface-container-lowest/90 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-sm flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-charcoal-ink">
                      <span className="material-symbols-outlined text-[18px]">restaurant</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-label-sm text-label-sm uppercase tracking-wider text-charcoal-ink font-semibold">Zayka Kitchen Dispatch</span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant/80 text-[11px] leading-none">{meta.badge}</span>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 self-center flex items-center gap-2 bg-charcoal-ink text-surface px-4 py-1.5 rounded-full shadow-md">
                  <span className="material-symbols-outlined text-[16px] text-primary-fixed">near_me</span>
                  <span className="font-label-sm text-label-sm uppercase tracking-widest text-[11px]">{meta.label}</span>
                </div>

                <div className="relative z-10 self-end bg-surface-container-lowest/90 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-sm flex items-center gap-3 max-w-xs">
                  <div className="flex flex-col text-right min-w-0">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-charcoal-ink font-semibold">Destination</span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant/80 text-[11px] truncate">{resolvedAddress}</span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-tertiary-fixed flex items-center justify-center text-charcoal-ink shrink-0">
                    <span className="material-symbols-outlined text-[18px]">home_pin</span>
                  </div>
                </div>
              </div>

              {/* Delivery Partner Card */}
              <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <div className="w-14 h-14 rounded-2xl bg-surface-container flex items-center justify-center text-charcoal-ink shrink-0">
                    <span className="material-symbols-outlined text-2xl text-primary">two_wheeler</span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-headline-sm text-headline-sm text-charcoal-ink font-semibold">
                      {driverUname ? `Courier: ${driverUname}` : 'Assigning Delivery Partner'}
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {driverUname
                        ? 'Your delivery partner is assigned and handling dispatch.'
                        : 'A nearby fleet courier will pick up your order as soon as preparation finishes.'}
                    </p>
                  </div>
                </div>
                <button
                  className="px-4 py-2.5 rounded-full bg-surface-container hover:bg-surface-dim text-charcoal-ink font-label-sm text-xs uppercase tracking-wider cursor-pointer shrink-0"
                  onClick={() => navigate('/account')}
                  type="button"
                >
                  Order History
                </button>
              </div>

              {/* Drop-off Directive */}
              <div className="bg-surface-container-low rounded-3xl p-6 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-2xl bg-surface-container-high flex items-center justify-center text-charcoal-ink shrink-0">
                    <span className="material-symbols-outlined text-[20px]">sensor_door</span>
                  </div>
                  <div className="space-y-1">
                    <span className="font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant/80">Delivery Address &amp; Note</span>
                    <p className="font-body-md text-body-md text-charcoal-ink font-medium">{resolvedAddress}</p>
                    <p className="text-xs text-on-surface-variant">{instructions}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column (5 Cols) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* Status Update Card */}
              <div className="bg-surface-container-lowest rounded-3xl p-7 shadow-sm">
                <div className="flex items-start justify-between pb-4">
                  <div className="space-y-1">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-clay-terracotta font-semibold">Live Progress</span>
                    <h2 className="font-headline-sm text-headline-sm text-charcoal-ink font-semibold leading-snug">{meta.headline}</h2>
                  </div>
                  <span className="px-3 py-1 bg-secondary-container text-on-secondary-container rounded-full font-label-sm text-label-sm uppercase font-bold">{meta.badge}</span>
                </div>

                <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden mb-6">
                  <div className="bg-primary h-full rounded-full transition-all duration-700" style={{ width: `${meta.progress}%` }}></div>
                </div>

                <div className="relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-surface-container">
                  {milestones.map((m) => {
                    const completed = meta.step >= m.step;
                    const active = meta.step === m.step;
                    return (
                      <div key={m.step} className={`relative flex items-start gap-4 ${!completed ? 'opacity-45' : ''}`}>
                        <div className={`absolute -left-[30px] top-0 w-6 h-6 rounded-full flex items-center justify-center ${
                          active ? 'bg-primary text-on-primary shadow-md' : completed ? 'bg-botanical-sage text-surface' : 'bg-surface-container-high text-on-surface-variant'
                        }`}>
                          <span className="material-symbols-outlined text-[14px]">{m.icon}</span>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-body-md text-body-md font-semibold text-charcoal-ink">{m.title}</h4>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">{m.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Curated Selection Card */}
              <div className="bg-surface-container-lowest rounded-3xl p-7 shadow-sm flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-charcoal-ink font-semibold">
                    Order Items ({items.length})
                  </span>
                  <span className="font-label-sm text-label-sm text-clay-terracotta bg-surface-container px-2.5 py-1 rounded">
                    {paymentMethod}
                  </span>
                </div>

                {items.length > 0 ? (
                  <div className="divide-y divide-surface-container-high/40 flex flex-col gap-3">
                    {items.map((it, idx) => (
                      <div key={it.fid || idx} className="pt-3 flex items-center justify-between gap-4">
                        <div>
                          <h5 className="font-body-md text-body-md font-semibold text-charcoal-ink">{it.fname}</h5>
                          <p className="font-label-sm text-label-sm text-on-surface-variant">Qty: {it.qty}</p>
                        </div>
                        <span className="font-body-md text-body-md font-medium text-charcoal-ink">₹{Math.round(it.price)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-on-surface-variant">Order details synced from your latest checkout.</p>
                )}

                <div className="pt-4 flex items-center justify-between border-t border-surface-container-high/40">
                  <span className="font-body-sm text-body-sm text-on-surface-variant">Grand Total Paid</span>
                  <span className="font-headline-sm text-headline-sm text-charcoal-ink font-semibold">₹{Math.round(grandTotal)}</span>
                </div>

                <button
                  className="w-full py-3 rounded-2xl bg-surface-container hover:bg-surface-dim transition-colors text-charcoal-ink font-label-sm text-label-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  onClick={() => toast('Support desk hours: 24/7 • Refer to Order ' + orderId)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[16px] text-tertiary">support_agent</span>
                  <span>Order Support Reference: {orderId}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default OrderTrackingDesktop;
