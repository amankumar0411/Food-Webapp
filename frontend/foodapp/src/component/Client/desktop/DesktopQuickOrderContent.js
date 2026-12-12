import React, { useState, useEffect, useRef } from 'react';
import BrandLogo from '../../common/BrandLogo';
import axiosInstance from '../../../api/axiosInstance';
import toast from 'react-hot-toast';
import { useLocation } from 'react-router-dom';
import { requireLogin } from '../../common/authGuard';
import useVoiceRecognition from '../../common/useVoiceRecognition';

const FALLBACK_DISH_IMAGE = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=300&q=80";

function DesktopQuickOrderContent({
  navigate,
  refreshCart
}) {
  const location = useLocation();
  const [isProcessing, setIsProcessing] = useState(false);
  const [autoConfirmProgress, setAutoConfirmProgress] = useState(100);
  const [autoConfirmCanceled, setAutoConfirmCanceled] = useState(false);
  const [isAutoConfirmActive, setIsAutoConfirmActive] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [editedTranscript, setEditedTranscript] = useState("");
  
  // Items the server really matched and added to the cart for the last voice order (empty until then)
  const [matchedItems, setMatchedItems] = useState([]);
  const matchedItem = matchedItems[0];
  const matchedQty = matchedItems.reduce((sum, i) => sum + (Number(i.qty) || 1), 0);
  const matchedTotal = matchedItems.reduce((sum, i) => sum + (Number(i.totalPrice) || 0), 0);
  const submittingRef = useRef(false); // blocks a second order while one is still being processed

  // Core Voice Order Handler - Connects to Spring Boot backend
  const submitVoiceOrder = (text) => {
    if (!text || !text.trim()) {
      toast.error("Please say or type a dish craving.");
      return;
    }
    if (!requireLogin(navigate, location, 'Please sign in to place a voice order')) return;

    if (submittingRef.current) return; // already processing an order
    submittingRef.current = true;
    setIsProcessing(true);
    setTranscript(text);

    toast.loading("Finding matches in kitchen menu...", { id: 'voice-order' });

    // The server takes the user from the login token, so only the words are sent
    axiosInstance.post("/api/voice-order/text", { transcript: text })
    .then((res) => {
      setIsProcessing(false);
      toast.dismiss('voice-order');
      if (res.data?.matchedItems && res.data.matchedItems.length > 0) {
        const matched = res.data.matchedItems;
        setMatchedItems(matched);
        const extra = matched.length > 1 ? ` +${matched.length - 1} more` : '';
        toast.success(`Added ${matched[0].fname}${extra} to your cart 🌿`);
        if (refreshCart) refreshCart();
        setAutoConfirmCanceled(false);
        setAutoConfirmProgress(100);
        setIsAutoConfirmActive(true);
      } else {
        setMatchedItems([]);
        setIsAutoConfirmActive(false);
        const unmatched = res.data?.unmatchedItems?.map(u => u.item).filter(Boolean).join(', ');
        toast.error(unmatched
          ? `Could not match "${unmatched}". Try Margherita Pizza, Chicken Biryani, or Lava Cake.`
          : "Could not match a dish. Please say the dish name, e.g. Margherita Pizza or Chicken Biryani.");
      }
    })
    .catch((err) => {
      setIsProcessing(false);
      toast.dismiss('voice-order');
      console.error("Voice order error:", err);
      toast.error("Could not process voice order. Please try again.");
    })
    .finally(() => {
      submittingRef.current = false;
    });
  };

  // Speech recognition: see useVoiceRecognition for the guarantees (one submit per sentence, only real words)
  const voice = useVoiceRecognition({
    onStart: () => setTranscript("Listening... Speak your order now 🎙️"),
    onInterim: (text) => setTranscript(text),
    onFinal: (text) => submitVoiceOrder(text),
    onEnd: () => setTranscript(prev => (prev.startsWith("Listening...") ? "" : prev)),
    onError: () => {
      setTranscript(prev => (prev.startsWith("Listening...") ? "" : prev));
      setIsEditingTranscript(true);
    },
  });
  const isListening = voice.isListening;
  // Derived orb state: 'Listening' | 'Thinking' | 'Idle'
  const orbState = isProcessing ? 'Thinking' : isListening ? 'Listening' : 'Idle';

  const startListening = async () => {
    if (isProcessing || isListening) return;
    if (!requireLogin(navigate, location, 'Please sign in to place a voice order')) return;
    await voice.start();
  };

  const toggleVoiceInteraction = () => {
    if (isListening) {
      voice.stop(); // the recognizer hands over what it heard, then the order is submitted once
    } else {
      startListening();
    }
  };

  // Auto-confirm countdown timer to /billing (only active after an item is matched)
  useEffect(() => {
    if (!isAutoConfirmActive || autoConfirmCanceled) return;
    const interval = setInterval(() => {
      setAutoConfirmProgress(prev => Math.max(0, prev - 5));
    }, 150);
    return () => clearInterval(interval);
  }, [isAutoConfirmActive, autoConfirmCanceled]);

  useEffect(() => {
    if (isAutoConfirmActive && !autoConfirmCanceled && autoConfirmProgress === 0) {
      setIsAutoConfirmActive(false);
      navigate('/billing');
    }
  }, [isAutoConfirmActive, autoConfirmCanceled, autoConfirmProgress, navigate]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (event.code === 'Space' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'BUTTON' && tag !== 'SELECT' && tag !== 'A' && !event.target?.isContentEditable) {
        event.preventDefault();
        toggleVoiceInteraction();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening, isProcessing]);

  const handleEditTextClick = () => {
    setEditedTranscript(transcript.startsWith("Listening...") ? "" : transcript);
    setIsEditingTranscript(true);
  };

  const handleSaveEditedText = (e) => {
    e.preventDefault();
    if (editedTranscript.trim()) {
      setIsEditingTranscript(false);
      submitVoiceOrder(editedTranscript);
    }
  };

  return (
    <div className="flex-grow flex flex-col justify-between">
      {/* MAIN CONTENT: 2-Column Voice Studio & Live Order Resolution Grid matching desktop-quick-order.html */}
      <main className="max-w-[1440px] mx-auto px-8 py-8 flex-1 w-full space-y-12">
        <div className="grid grid-cols-12 gap-8">
          
          {/* ========================================================================= */}
          {/* LEFT COLUMN: Voice Orb & Live Transcript Studio (7 Cols)                  */}
          {/* ========================================================================= */}
          <section 
            className="col-span-12 lg:col-span-7 bg-white rounded-3xl border border-botanical-border shadow-warm-md p-8 relative overflow-hidden flex flex-col justify-between min-h-[640px]" 
            data-purpose="voice-interactive-orb"
          >
            {/* Subtle matrix dot radial background */}
            <div className="absolute inset-0 bg-matrix-dots opacity-40 pointer-events-none"></div>

            {/* Voice Studio Top Bar */}
            <div className="relative z-10 flex items-center justify-between border-b border-botanical-border/60 pb-5">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-crimson/10 text-crimson text-[11px] font-mono font-bold tracking-wider uppercase">
                  Live Conversational Ordering
                </span>
              </div>
              {/* Mic Sensitivity Switch */}
              <div className="flex items-center gap-2 text-xs text-botanical-muted font-mono">
              </div>
            </div>

            {/* Voice Prompt Header */}
            <div className="relative z-10 text-center pt-4 pb-2 space-y-2">
              <h1 className="font-serif text-3xl md:text-4xl text-botanical-dark font-semibold tracking-tight" style={{ fontFamily: 'Newsreader, "Playfair Display", serif' }}>
                Tap &amp; speak your craving
              </h1>
              <p className="font-serif italic text-botanical-muted text-base md:text-lg max-w-lg mx-auto" style={{ fontFamily: 'Newsreader, "Playfair Display", serif' }}>
                “Add one artisanal pepperoni pizza with stuffed crust and extra parmesan...”
              </p>
            </div>

            {/* Concentric Dot-Matrix Voice Orb Display */}
            <div className="relative z-10 flex flex-col items-center justify-center my-6">
              <div className="relative w-80 h-80 flex items-center justify-center">
                {/* Outer Glow Rings */}
                <div className={`absolute inset-0 rounded-full bg-gradient-to-tr from-crimson/10 via-amber-200/20 to-crimson/5 ${orbState === 'Listening' ? 'animate-pulse-ring' : ''}`}></div>

                {/* Concentric SVG Dot Matrix Radiating Pattern */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 320 320">
                  {/* Outer concentric circle of dots */}
                  <g fill="#d89b6c" opacity="0.45">
                    <circle cx="160" cy="20" r="3"></circle>
                    <circle cx="230" cy="38" r="3"></circle>
                    <circle cx="282" cy="90" r="3"></circle>
                    <circle cx="300" cy="160" r="3"></circle>
                    <circle cx="282" cy="230" r="3"></circle>
                    <circle cx="230" cy="282" r="3"></circle>
                    <circle cx="160" cy="300" r="3"></circle>
                    <circle cx="90" cy="282" r="3"></circle>
                    <circle cx="38" cy="230" r="3"></circle>
                    <circle cx="20" cy="160" r="3"></circle>
                    <circle cx="38" cy="90" r="3"></circle>
                    <circle cx="90" cy="38" r="3"></circle>
                  </g>
                  {/* Middle concentric dots ring */}
                  <g fill="#c20019" opacity="0.6">
                    <circle cx="160" cy="55" r="3.5"></circle>
                    <circle cx="215" cy="70" r="3.5"></circle>
                    <circle cx="255" cy="115" r="3.5"></circle>
                    <circle cx="265" cy="160" r="3.5"></circle>
                    <circle cx="255" cy="205" r="3.5"></circle>
                    <circle cx="215" cy="250" r="3.5"></circle>
                    <circle cx="160" cy="265" r="3.5"></circle>
                    <circle cx="105" cy="250" r="3.5"></circle>
                    <circle cx="65" cy="205" r="3.5"></circle>
                    <circle cx="55" cy="160" r="3.5"></circle>
                    <circle cx="65" cy="115" r="3.5"></circle>
                    <circle cx="105" cy="70" r="3.5"></circle>
                  </g>
                  {/* Inner ring dots */}
                  <g fill="#c20019" opacity="0.8">
                    <circle cx="160" cy="90" r="4"></circle>
                    <circle cx="195" cy="100" r="4"></circle>
                    <circle cx="225" cy="130" r="4"></circle>
                    <circle cx="230" cy="160" r="4"></circle>
                    <circle cx="225" cy="190" r="4"></circle>
                    <circle cx="195" cy="220" r="4"></circle>
                    <circle cx="160" cy="230" r="4"></circle>
                    <circle cx="125" cy="220" r="4"></circle>
                    <circle cx="95" cy="190" r="4"></circle>
                    <circle cx="90" cy="160" r="4"></circle>
                    <circle cx="95" cy="130" r="4"></circle>
                    <circle cx="125" cy="100" r="4"></circle>
                  </g>
                </svg>

                {/* Center Voice Mic Orb Button */}
                <button 
                  aria-label="Trigger Listening State" 
                  className={`relative group w-36 h-36 rounded-full bg-gradient-to-br from-crimson to-crimson-dark flex flex-col items-center justify-center text-white shadow-orb-glow transform hover:scale-105 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-crimson/30 cursor-pointer ${
                    orbState === 'Thinking' ? 'ring-4 ring-amber-400/50 animate-pulse' : orbState === 'Listening' ? 'ring-4 ring-crimson/40 animate-pulse' : ''
                  }`}
                  onClick={toggleVoiceInteraction}
                >
                  {/* Audio Wave Visualizer Bars inside center button */}
                  <div className="flex items-center gap-1.5 h-7 mb-1">
                    <span className={`w-1 bg-white rounded-full ${orbState === 'Listening' ? 'wave-bar' : 'h-2'}`}></span>
                    <span className={`w-1 bg-white rounded-full ${orbState === 'Listening' ? 'wave-bar' : 'h-3'}`}></span>
                    <span className={`w-1 bg-white rounded-full ${orbState === 'Listening' ? 'wave-bar' : 'h-4'}`}></span>
                    <span className={`w-1 bg-white rounded-full ${orbState === 'Listening' ? 'wave-bar' : 'h-3'}`}></span>
                    <span className={`w-1 bg-white rounded-full ${orbState === 'Listening' ? 'wave-bar' : 'h-2'}`}></span>
                  </div>
                  <span className="text-[11px] font-mono font-bold tracking-wider uppercase">
                    {orbState === 'Listening' ? 'Listening' : orbState === 'Thinking' ? 'Thinking' : 'Tap to Speak'}
                  </span>
                </button>
              </div>

              {/* Status Indicator Pill */}
              <div className="mt-4 flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-botanical-surface border border-botanical-border text-[11px] font-mono text-botanical-dark">
                  <span className={`w-2 h-2 rounded-full ${orbState === 'Listening' ? 'bg-crimson animate-pulse' : orbState === 'Thinking' ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`}></span>
                  {orbState === 'Listening' ? 'LISTENING • INDIRANAGAR KITCHEN' : orbState === 'Thinking' ? 'THINKING • MATCHING DISH...' : 'READY • INDIRANAGAR KITCHEN'}
                </span>
              </div>
              <p className="text-[11px] text-botanical-muted font-mono mt-2">
                Tap or hit Spacebar to start or stop: <span className="text-botanical-dark font-medium">Listening · Thinking · Idle</span>
              </p>
            </div>

            {/* Live Transcript Card Container */}
            <div className="relative z-10 bg-botanical-surface rounded-2xl p-4 border border-botanical-border shadow-warm-sm space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold uppercase tracking-wider text-botanical-dark">Live Transcript</span>
                </div>
                <button 
                  className="text-crimson hover:underline text-xs font-medium flex items-center gap-1 cursor-pointer"
                  onClick={handleEditTextClick}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                  </svg>
                  Edit text
                </button>
              </div>

              {isEditingTranscript ? (
                <form onSubmit={handleSaveEditedText} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. 1 margherita pizza and 1 lava cake"
                    className="flex-1 bg-white border border-botanical-border rounded-xl px-3 py-1.5 text-xs text-botanical-dark focus:ring-1 focus:ring-crimson focus:border-crimson"
                    value={editedTranscript}
                    onChange={(e) => setEditedTranscript(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="px-3 py-1 bg-crimson text-white text-xs font-bold rounded-xl cursor-pointer">
                    Order
                  </button>
                  <button type="button" onClick={() => setIsEditingTranscript(false)} className="px-3 py-1 bg-stone-200 text-stone-700 text-xs font-bold rounded-xl cursor-pointer">
                    Cancel
                  </button>
                </form>
              ) : (
                /* Verbatim recognized text + quick type fallback */
                <div className="space-y-2.5">
                  <p className="font-serif italic text-base text-botanical-dark leading-relaxed">
                    {transcript ? `“${transcript}”` : "Tap the mic and say what you'd like, e.g. “one margherita pizza”"}
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (editedTranscript.trim()) {
                        submitVoiceOrder(editedTranscript);
                        setEditedTranscript('');
                      }
                    }}
                    className="flex gap-2 pt-1"
                  >
                    <input
                      type="text"
                      placeholder="Or type craving directly (e.g. 1 margherita pizza)..."
                      className="flex-1 bg-white border border-botanical-border rounded-xl px-3 py-1.5 text-xs text-botanical-dark focus:ring-1 focus:ring-crimson focus:border-crimson"
                      value={editedTranscript}
                      onChange={(e) => setEditedTranscript(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={!editedTranscript.trim() || isProcessing}
                      className="px-3.5 py-1.5 bg-botanical-dark hover:bg-crimson text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-40 transition-colors"
                    >
                      Order
                    </button>
                  </form>
                </div>
              )}
            </div>
          </section>

          {/* ========================================================================= */}
          {/* RIGHT COLUMN: Real-Time Order Resolution & Predictive Cart (5 Cols)       */}
          {/* ========================================================================= */}
          <section className="col-span-12 lg:col-span-5 space-y-6 h-full flex flex-col" data-purpose="order-resolution-and-suggestions">
            {/* Empty state until a voice order is really matched */}
            {!matchedItem && (
              <article className="bg-white rounded-3xl border border-dashed border-botanical-border shadow-warm-sm h-full flex flex-col items-center justify-center text-center p-8 space-y-2 min-h-[240px]">
                <h2 className="font-serif font-bold text-lg text-botanical-dark">Your voice order appears here</h2>
                <p className="text-xs text-botanical-muted max-w-xs">Say a dish name and it is added to your cart, then you can head to checkout.</p>
              </article>
            )}
            {/* CARD 1: Confirmed Added Product Card — only after a real match */}
            {matchedItem && (
            <article className="bg-white rounded-3xl border border-botanical-border shadow-warm-md space-y-5 h-full flex flex-col justify-between p-8">
              
              {/* Card Header status */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"></path>
                    </svg>
                  </div>
                  <h2 className="font-serif font-bold text-lg text-botanical-dark">Got it! Adding to order...</h2>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-full font-mono text-xs font-semibold border border-emerald-200">
                  {matchedQty}x Added
                </span>
              </div>

              {/* Product Detailed Box */}
              <div className="flex gap-4 p-3.5 bg-botanical-surface rounded-2xl border border-botanical-border/80">
                {/* Product Image */}
                <div className="relative w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-botanical-border/40">
                  <img 
                    alt={matchedItem.fname} 
                    className="w-full h-full object-cover" 
                    src={matchedItem.imageUrl || FALLBACK_DISH_IMAGE} 
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = FALLBACK_DISH_IMAGE;
                    }}
                  />
                  <div className="absolute top-1.5 left-1.5 w-4 h-4 bg-white/90 rounded flex items-center justify-center p-0.5 shadow-sm">
                    {/* veg / non-veg mark */}
                    {matchedItem.isVeg ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 block"></span>
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full bg-crimson block"></span>
                    )}
                  </div>
                </div>

                {/* Product Information */}
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display font-bold text-sm text-botanical-dark truncate">
                      {matchedItem.fname}
                    </h3>
                    <p className="text-xs text-botanical-muted truncate">
                      {matchedItems.length > 1 ? `and ${matchedItems.length - 1} more item(s)` : 'Added to your cart'}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] font-mono text-botanical-muted">
                      <svg className="w-3 h-3 text-crimson" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                      </svg>
                      <span className="text-botanical-dark font-medium">
                        {matchedItem.qty}× ₹{matchedItem.unitPrice} each
                      </span>
                    </div>
                  </div>

                  {/* Pricing line */}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="font-mono font-bold text-crimson text-base">
                      ₹{matchedTotal}
                    </span>
                  </div>
                </div>
              </div>

              {/* Progress Countdown Bar */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-botanical-muted flex items-center gap-1.5">
                    <svg className={`w-3.5 h-3.5 text-botanical-muted ${isAutoConfirmActive && !autoConfirmCanceled ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                    </svg>
                    {isAutoConfirmActive 
                      ? (autoConfirmCanceled ? 'Auto-confirm paused' : 'Auto-confirming in 3s...') 
                      : 'Dish ready in order'}
                  </span>
                  {isAutoConfirmActive && (
                    <button 
                      className="text-crimson font-bold hover:underline cursor-pointer"
                      onClick={() => setAutoConfirmCanceled(!autoConfirmCanceled)}
                    >
                      {autoConfirmCanceled ? 'Resume' : 'Cancel'}
                    </button>
                  )}
                </div>
                {/* Progress Line */}
                <div className="w-full bg-botanical-border h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-crimson h-full rounded-full transition-all duration-1000" 
                    style={{ width: isAutoConfirmActive ? (autoConfirmCanceled ? '0%' : `${autoConfirmProgress}%`) : '100%' }}
                  ></div>
                </div>
              </div>

              {/* Interactive Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button 
                  className="w-full py-2.5 rounded-xl border border-botanical-border text-botanical-dark text-xs font-bold hover:bg-botanical-surface transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  onClick={startListening}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                  </svg>
                  Keep Talking
                </button>
                <button 
                  className="w-full py-2.5 rounded-xl bg-crimson hover:bg-crimson-dark text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-warm-sm cursor-pointer"
                  onClick={() => navigate('/billing')}
                >
                  Checkout Now →
                </button>
              </div>
            </article>
            )}
          </section>
        </div>
      </main>

      {/* BEGIN: MainEditorialFooter */}
      <footer className="bg-botanical-surface border-t border-botanical-border mt-16 pt-12 pb-8 text-botanical-muted text-xs">
        <div className="max-w-[1440px] mx-auto px-8">
          {/* 4 Columns Editorial Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-12 border-b border-botanical-border">
            {/* Column 1: Brand Lore */}
            <div className="space-y-3">
              <BrandLogo size="md" />
              <p className="text-botanical-muted leading-relaxed">
                Botanical editorial dining delivered fresh. We curate premier local kitchens, fine roasters, and artisanal patisseries straight to your doorstep across Bengaluru.
              </p>
            </div>
            {/* Column 2: Company */}
            <div className="space-y-2">
              <h3 className="font-display font-bold text-xs uppercase tracking-wider text-botanical-dark">Company</h3>
              <ul className="space-y-1.5 text-botanical-muted">
                <li><a className="hover:text-crimson transition-colors" href="#about" onClick={(e) => e.preventDefault()}>About Us</a></li>
                <li><a className="hover:text-crimson transition-colors" href="#corporate" onClick={(e) => e.preventDefault()}>Zayka Corporate</a></li>
                <li><a className="hover:text-crimson transition-colors" href="#careers" onClick={(e) => e.preventDefault()}>Careers &amp; Kitchens</a></li>
                <li><a className="hover:text-crimson transition-colors" href="#press" onClick={(e) => e.preventDefault()}>Press &amp; Media</a></li>
              </ul>
            </div>
            {/* Column 3: Available Cities */}
            <div className="space-y-2">
              <h3 className="font-display font-bold text-xs uppercase tracking-wider text-botanical-dark">Available Cities</h3>
              <ul className="space-y-1.5 text-botanical-muted">
                <li><a className="hover:text-crimson transition-colors" href="#bengaluru" onClick={(e) => e.preventDefault()}>Bengaluru Central</a></li>
                <li><a className="hover:text-crimson transition-colors" href="#mumbai" onClick={(e) => e.preventDefault()}>Mumbai Bandra</a></li>
                <li><a className="hover:text-crimson transition-colors" href="#delhi" onClick={(e) => e.preventDefault()}>Delhi NCR</a></li>
                <li><a className="hover:text-crimson transition-colors" href="#hyderabad" onClick={(e) => e.preventDefault()}>Hyderabad Jubilee</a></li>
              </ul>
            </div>
            {/* Column 4: Newsletter & Contact */}
            <div className="space-y-3">
              <h3 className="font-display font-bold text-xs uppercase tracking-wider text-botanical-dark">The Epicurean Letter</h3>
              <p className="text-botanical-muted leading-relaxed">Receive weekly restaurant spotlights and secret chef codes.</p>
              <div className="flex gap-2">
                <input className="w-full bg-white border border-botanical-border rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-crimson focus:border-crimson placeholder:text-botanical-muted/60" placeholder="Your email" type="email" />
                <button className="px-4 py-2 bg-botanical-dark hover:bg-black text-white rounded-xl font-bold font-display text-xs transition-colors cursor-pointer">
                  Join
                </button>
              </div>
            </div>
          </div>
          {/* Bottom Bar */}
          <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] font-mono">
            <div>
              © 2025 Zayka Food Technologies Pvt. Ltd. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
      {/* END: MainEditorialFooter */}
    </div>
  );
}

export default DesktopQuickOrderContent;
