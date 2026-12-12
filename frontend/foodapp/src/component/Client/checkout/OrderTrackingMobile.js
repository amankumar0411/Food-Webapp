import React from 'react';
import BrandLogo from '../../common/BrandLogo';
import toast from 'react-hot-toast';

const STATUS_META = {
  PAID: { step: 1, progress: 25, label: 'Order Confirmed', badge: 'Confirmed' },
  PREPARING: { step: 2, progress: 50, label: 'Kitchen Preparing', badge: 'Preparing' },
  READY_FOR_PICKUP: { step: 2, progress: 65, label: 'Awaiting Courier Pickup', badge: 'Ready' },
  OUT_FOR_DELIVERY: { step: 3, progress: 78, label: 'Out for Delivery', badge: 'In Transit' },
  DELIVERED: { step: 4, progress: 100, label: 'Delivered', badge: 'Delivered' },
  CANCELLED: { step: 0, progress: 0, label: 'Cancelled', badge: 'Cancelled' },
};

function OrderTrackingMobile({ orderData, navigate, onRefresh }) {
  const {
    orderId = "#ZYK-883921",
    grandTotal = 0,
    resolvedAddress = "No delivery address on record",
    orderStatus = "PAID",
    driverUname = null,
    instructions = "Standard contactless drop-off",
  } = orderData || {};

  const statusKey = (orderStatus || 'PAID').toUpperCase();
  const meta = STATUS_META[statusKey] || STATUS_META.PAID;

  const steps = [
    { step: 1, title: 'Order Confirmed', desc: 'Payment confirmed & received' },
    { step: 2, title: 'Kitchen Preparing', desc: 'Chefs preparing your order' },
    { step: 3, title: 'Out for Delivery', desc: driverUname ? `Courier: ${driverUname}` : 'Assigning fleet courier' },
    { step: 4, title: 'Delivered', desc: 'Delivered to your doorstep' },
  ];

  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased flex flex-col min-h-screen">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 pt-safe bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-16 px-gutter-sm flex items-center justify-between">
          <button
            aria-label="Go back"
            className="w-11 h-11 flex items-center justify-center text-on-surface hover:text-primary transition-colors cursor-pointer"
            onClick={() => navigate('/')}
            type="button"
          >
            <span className="material-symbols-outlined text-[24px]">arrow_back</span>
          </button>
          <div className="flex flex-col items-center justify-center flex-1 gap-0.5">
            <BrandLogo size="sm" />
            <h1 className="font-headline-sm text-sm font-bold text-on-surface leading-none">Order Tracking</h1>
            <span className="font-label-sm text-[11px] text-on-surface-variant uppercase tracking-wider">{orderId}</span>
          </div>
          <button
            type="button"
            onClick={() => { onRefresh && onRefresh(); toast.success('Status refreshed'); }}
            className="px-2.5 py-1 rounded-full bg-surface-container text-[11px] font-bold text-on-surface cursor-pointer"
          >
            Sync
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-col relative w-full pt-20 pb-safe bg-surface min-h-screen px-4 space-y-4">
        {/* Progress Banner */}
        <div className="w-full bg-surface-container-lowest rounded-3xl p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="font-label-sm text-label-sm text-secondary tracking-widest uppercase block font-semibold">Live Status</span>
              <h2 className="font-headline-sm text-xl font-bold text-charcoal-ink">{meta.label}</h2>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold uppercase">
              {meta.badge}
            </span>
          </div>

          <div className="mt-4">
            <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden">
              <div className="bg-primary h-full rounded-full transition-all duration-700" style={{ width: `${meta.progress}%` }}></div>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-on-surface-variant">
              <span>Total Paid: ₹{Math.round(grandTotal)}</span>
              <span>Step {meta.step} of 4</span>
            </div>
          </div>
        </div>

        {/* Milestones */}
        <div className="w-full bg-surface-container-lowest rounded-3xl p-5 shadow-sm space-y-4">
          <h3 className="font-headline-sm text-base font-bold text-charcoal-ink">Milestones</h3>
          {steps.map((s) => {
            const done = meta.step >= s.step;
            return (
              <div key={s.step} className={`flex items-start gap-3 ${!done ? 'opacity-45' : ''}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  done ? 'bg-primary text-white' : 'bg-surface-container-high text-on-surface-variant'
                }`}>
                  <span className="material-symbols-outlined text-[15px]">{done ? 'check' : 'schedule'}</span>
                </div>
                <div>
                  <p className="font-body-md text-sm font-semibold text-charcoal-ink">{s.title}</p>
                  <p className="font-body-sm text-xs text-on-surface-variant">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Courier & Address */}
        <div className="w-full bg-surface-container-lowest rounded-3xl p-5 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            <span className="material-symbols-outlined text-base text-primary">two_wheeler</span>
            <span>{driverUname ? `Courier: ${driverUname}` : 'Assigning Delivery Partner'}</span>
          </div>
          <p className="text-sm font-semibold text-charcoal-ink">{resolvedAddress}</p>
          <p className="text-xs text-on-surface-variant">{instructions}</p>
        </div>

        <button
          onClick={() => navigate('/')}
          className="w-full py-3 rounded-2xl bg-surface-container hover:bg-surface-container-high text-charcoal-ink font-label-sm uppercase tracking-wider font-semibold transition-colors cursor-pointer"
          type="button"
        >
          Back to Home
        </button>
      </main>
    </div>
  );
}

export default OrderTrackingMobile;
