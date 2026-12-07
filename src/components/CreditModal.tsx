import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Zap, ExternalLink, Sparkles, Clock, CheckCircle2, ShieldCheck, BookOpen, Camera, Search, LogIn, Lock, AlertCircle } from 'lucide-react';
import { useAuth } from '../firebase/authContext';
import { 
  ADSTERRA_SMARTLINK_URL, 
  SMARTLINK_CREDIT_REWARD, 
  SMARTLINK_COOLDOWN_SECONDS, 
  SMARTLINK_COOLDOWN_STORAGE_KEY 
} from '../config/adsterra';

interface CreditModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
}

export function CreditModal({ isOpen, onClose, isDarkMode }: CreditModalProps) {
  const { currentUser, credits, addCredits, openAuthModal } = useAuth();
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [justRewarded, setJustRewarded] = useState(false);

  const isGuest = !currentUser;
  const isQuotaExceeded = credits > 50;

  // Check cooldown status on mount and when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const checkCooldown = () => {
      try {
        const storedUntil = localStorage.getItem(SMARTLINK_COOLDOWN_STORAGE_KEY);
        if (storedUntil) {
          const remainingMs = Number(storedUntil) - Date.now();
          if (remainingMs > 0) {
            setCooldownSeconds(Math.ceil(remainingMs / 1000));
            return;
          } else {
            localStorage.removeItem(SMARTLINK_COOLDOWN_STORAGE_KEY);
          }
        }
      } catch (e) {}
      setCooldownSeconds(0);
    };

    checkCooldown();
    const interval = setInterval(() => {
      setCooldownSeconds(prev => {
        if (prev <= 1) {
          try {
            localStorage.removeItem(SMARTLINK_COOLDOWN_STORAGE_KEY);
          } catch (e) {}
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen]);

  const handleClaimCredits = async () => {
    // 1. Guard against guest users
    if (isGuest) {
      onClose();
      openAuthModal("Sign in to earn and save free generation credits.");
      return;
    }

    // 2. Guard against credit quota overflow (cannot cross 100)
    if (credits > 50) {
      return;
    }

    if (cooldownSeconds > 0) return;

    // 3. Set 30s anti-spam cooldown in localStorage to comply with ad network anti-fraud policies
    const cooldownExpiry = Date.now() + SMARTLINK_COOLDOWN_SECONDS * 1000;
    try {
      localStorage.setItem(SMARTLINK_COOLDOWN_STORAGE_KEY, cooldownExpiry.toString());
    } catch (e) {}
    setCooldownSeconds(SMARTLINK_COOLDOWN_SECONDS);

    // 4. Open Adsterra Smartlink in a new tab safely
    window.open(ADSTERRA_SMARTLINK_URL, '_blank', 'noopener,noreferrer');

    // 5. Instantly credit +50 credits to the user's balance
    await addCredits(SMARTLINK_CREDIT_REWARD);

    // 6. Show success banner
    setJustRewarded(true);
    setTimeout(() => {
      setJustRewarded(false);
    }, 4500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[145] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-md"
          />

          {/* Modal Card Window */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 18 }}
            transition={{ type: "spring", damping: 24, stiffness: 300 }}
            className={`relative w-full max-w-lg rounded-[28px] sm:rounded-[32px] p-5 sm:p-6 md:p-7 shadow-2xl border flex flex-col z-10 max-h-[92dvh] sm:max-h-[88vh] my-auto overflow-hidden ${
              isDarkMode
                ? 'bg-[#0F172A] border-indigo-400/30 text-[#F8FAFF] shadow-[0_0_65px_rgba(99,102,241,0.28)]'
                : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A] shadow-[0_25px_60px_rgba(15,23,42,0.18)]'
            }`}
          >
            {/* Breathing Neural Glow */}
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 bg-gradient-to-b from-amber-400/20 via-indigo-500/20 to-cyan-400/10 rounded-full blur-3xl pointer-events-none animate-neural-breathe" />

            {/* Close Button */}
            <button
              onClick={onClose}
              className={`absolute top-3.5 right-3.5 sm:top-5 sm:right-5 w-10 h-10 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 z-20 cursor-pointer ${
                isDarkMode ? 'bg-[#161E35] text-slate-300 hover:text-white' : 'bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100'
              }`}
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Scrollable Modal Content Container */}
            <div className="w-full overflow-y-auto overscroll-contain pr-1 -mr-1 flex flex-col relative z-10">
              {/* Header Area */}
              <div className="flex flex-col items-center text-center mb-4 sm:mb-6 pt-1 sm:pt-2">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-[20px] bg-gradient-to-tr from-amber-500 via-orange-500 to-yellow-400 flex items-center justify-center text-slate-950 shadow-xl shadow-amber-500/30 mb-2.5 sm:mb-4 animate-bounce-subtle shrink-0">
                  <Zap className="w-7 h-7 sm:w-8 sm:h-8 fill-slate-950" />
                </div>
                
                <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-[-0.03em] leading-[1.1] flex items-center gap-2">
                  Top Up Generation Credits
                </h3>
                
                <p className={`font-sans text-xs sm:text-sm mt-1.5 max-w-sm leading-[1.6] ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  Support ClassroomLM by visiting our sponsor to instantly get 50 credits!
                </p>
              </div>

              {/* Reward Alert Toast when clicked */}
              <AnimatePresence>
                {justRewarded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: -10 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -10 }}
                    className="mb-3 sm:mb-4 overflow-hidden shrink-0"
                  >
                    <div className="p-3 rounded-[20px] bg-emerald-500/20 border border-emerald-500/40 text-emerald-600 dark:text-emerald-300 flex items-center gap-2.5 text-xs sm:text-sm font-bold shadow-lg shadow-emerald-500/10">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      <span>Success! +50 Credits added to your balance instantly.</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Remaining Daily Credits Balance Display Card */}
              <div 
                data-testid="remaining-daily-credits-box"
                className={`p-4 rounded-[24px] border mb-3.5 sm:mb-5 flex items-center justify-between transition-colors shrink-0 shadow-inner ${
                  isDarkMode ? 'bg-[#161E35] border-indigo-400/25 text-[#F8FAFF]' : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A]'
                }`}
              >
                <div>
                  <span className={`font-ui text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold block ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Remaining Daily Credits
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-2xl sm:text-3xl font-black font-mono text-amber-500 dark:text-amber-400 flex items-center gap-1">
                      <Zap className="w-4 h-4 sm:w-5 sm:h-5 fill-current shrink-0" />
                      {credits}
                    </span>
                    <span className={`font-sans text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      / 100 Available
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`font-ui inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                    isGuest
                      ? 'bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300'
                      : isQuotaExceeded 
                      ? (isDarkMode ? 'bg-slate-800 border border-slate-700 text-slate-300' : 'bg-[#F1F5F9] border border-slate-300 text-slate-700') 
                      : 'bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300'
                  }`}>
                    {isGuest ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Guest Mode
                      </>
                    ) : isQuotaExceeded ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        Quota Cap
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        +50 Per Click
                      </>
                    )}
                  </span>
                </div>
              </div>

              {/* Action Button */}
              <div className="mb-3.5 sm:mb-5 shrink-0">
                {isGuest ? (
                  <button
                    onClick={() => {
                      onClose();
                      openAuthModal("Sign in to top up free generation credits.");
                    }}
                    className="font-ui min-h-[50px] w-full py-3.5 px-6 rounded-full font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all m3-spring shadow-xl active:scale-95 cursor-pointer bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-indigo-500/25 hover:scale-[1.01]"
                  >
                    <LogIn className="w-5 h-5 shrink-0" />
                    <span>Sign In to Claim +50 Credits</span>
                  </button>
                ) : isQuotaExceeded ? (
                  <button
                    disabled
                    className={`font-ui min-h-[50px] w-full py-3.5 px-6 rounded-full font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 border cursor-not-allowed opacity-85 select-none ${
                      isDarkMode ? 'bg-[#161E35] text-slate-400 border-slate-700' : 'bg-[#F1F5F9] text-slate-500 border-slate-200'
                    }`}
                  >
                    <Lock className="w-5 h-5 text-amber-500 shrink-0" />
                    <span>⚡ Max 100 Credits Reached</span>
                  </button>
                ) : cooldownSeconds > 0 ? (
                  <button
                    disabled
                    className={`font-ui min-h-[50px] w-full py-3.5 px-6 rounded-full font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 border cursor-not-allowed opacity-80 ${
                      isDarkMode ? 'bg-[#161E35] text-slate-400 border-slate-700' : 'bg-[#F1F5F9] text-slate-500 border-slate-200'
                    }`}
                  >
                    <Clock className="w-5 h-5 animate-spin text-amber-500 shrink-0" />
                    <span>Please wait {cooldownSeconds}s...</span>
                  </button>
                ) : (
                  <button
                    onClick={handleClaimCredits}
                    className="font-ui min-h-[52px] w-full py-3.5 px-6 rounded-full font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all m3-spring shadow-xl active:scale-95 cursor-pointer bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/30 hover:scale-[1.01]"
                  >
                    <Zap className="w-5 h-5 fill-slate-950 shrink-0" />
                    <span>⚡ Get 50 Free Credits</span>
                    <ExternalLink className="w-4 h-4 opacity-75 shrink-0" />
                  </button>
                )}

                {isGuest ? (
                  <p className={`font-sans text-[11px] text-center mt-2 flex items-center justify-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span>Guest mode · Sign in or create an account to earn and save credits</span>
                  </p>
                ) : isQuotaExceeded ? (
                  <p className="font-sans text-[11px] text-center mt-2 text-amber-500 dark:text-amber-400 flex items-center justify-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Balance is {credits}/100. Spend credits before topping up again.</span>
                  </p>
                ) : cooldownSeconds > 0 ? (
                  <p className={`font-sans text-[11px] text-center mt-2 flex items-center justify-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>Anti-spam cooldown active · Button ready in {cooldownSeconds}s</span>
                  </p>
                ) : (
                  <p className={`font-sans text-[11px] text-center mt-2 flex items-center justify-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>1 Click = +50 Free Credits · Instant balance update</span>
                  </p>
                )}
              </div>

              {/* Educational Costs Reference Guide */}
              <div className={`p-3.5 rounded-[22px] border text-xs w-full mb-3 shrink-0 ${
                isDarkMode ? 'bg-[#070B16]/80 border-indigo-400/20 text-slate-300' : 'bg-[#F1F5F9] border-slate-200 text-[#0F172A]'
              }`}>
                <div className={`font-ui flex items-center justify-between pb-2 border-b mb-2 font-semibold text-[10px] sm:text-[11px] uppercase tracking-wider ${
                  isDarkMode ? 'border-white/10 text-slate-400' : 'border-slate-300/70 text-slate-500'
                }`}>
                  <span>Feature Costs</span>
                  <span>Credits Required</span>
                </div>
                
                <div className="space-y-1.5 text-[11px] sm:text-xs font-sans">
                  <div className="flex items-center justify-between py-1 px-1.5 rounded-lg gap-2 min-w-0">
                    <span className="flex items-center gap-1.5 min-w-0 font-medium truncate">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>Full Interactive Lesson</span>
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400 shrink-0 text-right">50 Credits</span>
                  </div>
                  <div className="flex items-center justify-between py-1 px-1.5 rounded-lg gap-2 min-w-0">
                    <span className="flex items-center gap-1.5 min-w-0 font-medium truncate">
                      <Camera className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>Magic Lens Visual Problem</span>
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400 shrink-0 text-right">25 Credits</span>
                  </div>
                  <div className="flex items-center justify-between py-1 px-1.5 rounded-lg gap-2 min-w-0">
                    <span className="flex items-center gap-1.5 min-w-0 font-medium truncate">
                      <Search className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                      <span>AI Search</span>
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400 shrink-0 text-right">10 Credits</span>
                  </div>
                </div>
              </div>

              {/* Footer note */}
              <div className={`font-sans mt-2 sm:mt-3 pb-1 flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] text-center shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Fair usage policy · Maximum daily balance 100 credits</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
