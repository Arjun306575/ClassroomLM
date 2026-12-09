import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Search, Calculator as CalcIcon, X, Sparkles, Image as ImageIcon, Shield } from 'lucide-react';

interface RadialMenuProps {
  onOpenMagicLensCamera: () => void;
  onOpenMagicLensUpload: () => void;
  onOpenSearch: () => void;
  onOpenCalculator: () => void;
  isDarkMode: boolean;
}

// Iconic Gemini 4-Point Astroid Colorful Spark SVG with Companion Sparkle & Gradient Halo
export function ColorfulSpark({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        {/* Gemini Multi-Color Gradient */}
        <linearGradient id="geminiSparkGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4285F4" />   {/* Google / Gemini Blue */}
          <stop offset="32%" stopColor="#9B72CB" />  {/* Gemini Violet / Purple */}
          <stop offset="68%" stopColor="#D96570" />  {/* Coral / Magenta */}
          <stop offset="100%" stopColor="#13B5EA" /> {/* Cyan / Teal */}
        </linearGradient>

        <linearGradient id="geminiHaloGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#C084FC" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.8" />
        </linearGradient>

        <filter id="geminiSoftGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Atmospheric Glowing Aura */}
      <path
        d="M 24 3 C 24 14.5 14.5 24 3 24 C 14.5 24 24 33.5 24 45 C 24 33.5 33.5 24 45 24 C 33.5 24 24 14.5 24 3 Z"
        fill="url(#geminiHaloGradient)"
        opacity="0.45"
        filter="url(#geminiSoftGlow)"
      />

      {/* Primary 4-Point Astroid Spark */}
      <path
        d="M 24 3 C 24 14.5 14.5 24 3 24 C 14.5 24 24 33.5 24 45 C 24 33.5 33.5 24 45 24 C 33.5 24 24 14.5 24 3 Z"
        fill="url(#geminiSparkGradient)"
      />

      {/* Signature Smaller Companion Sparkle (Gemini Identity) */}
      <path
        d="M 39 5 C 39 8.8 36.8 11 33 11 C 36.8 11 39 13.2 39 17 C 39 13.2 41.2 11 45 11 C 41.2 11 39 8.8 39 5 Z"
        fill="url(#geminiSparkGradient)"
      />
    </svg>
  );
}

export function RadialMenu({
  onOpenMagicLensCamera,
  onOpenMagicLensUpload,
  onOpenSearch,
  onOpenCalculator,
  isDarkMode,
}: RadialMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showMagicSubmenu, setShowMagicSubmenu] = useState(false);
  const [showRecaptchaNotice, setShowRecaptchaNotice] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const recaptchaTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(typeof window !== 'undefined' && window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    return () => {
      if (recaptchaTimerRef.current) window.clearTimeout(recaptchaTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isOpen && showRecaptchaNotice) {
      setShowRecaptchaNotice(false);
    }
  }, [isOpen, showRecaptchaNotice]);

  const handleRecaptchaClick = () => {
    triggerHaptic(15);
    if (recaptchaTimerRef.current) {
      window.clearTimeout(recaptchaTimerRef.current);
    }
    setShowRecaptchaNotice((prev) => {
      const next = !prev;
      if (next) {
        recaptchaTimerRef.current = window.setTimeout(() => {
          setShowRecaptchaNotice(false);
        }, 3600);
      }
      return next;
    });
  };

  // Close on Escape or click outside
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        setShowMagicSubmenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Haptic feedback helper
  const triggerHaptic = (ms = 20) => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(ms);
    }
  };

  const handleToggle = () => {
    triggerHaptic(25);
    setIsOpen(!isOpen);
    setShowMagicSubmenu(false);
  };

  // Responsive Pie Menu Radial Coordinates - tuned for mobile breathing room
  const radius = isMobile ? 76 : 98;
  const diagOffset = isMobile ? -54 : -70;

  const menuItems = [
    {
      id: 'magic-lens',
      label: 'Magic Lens',
      subtitle: 'Visual Problem Solver',
      dx: 0,
      dy: -radius,
      gradient: 'from-blue-600 via-indigo-600 to-cyan-500',
      shadow: 'shadow-[0_0_25px_rgba(59,130,246,0.6)]',
      border: 'border-blue-400/50',
      icon: <Camera className="w-5 h-5 sm:w-6 sm:h-6 text-white" />,
      onClick: () => {
        triggerHaptic();
        setShowMagicSubmenu(!showMagicSubmenu);
      },
    },
    {
      id: 'ai-search',
      label: 'AI Search',
      subtitle: 'Instant Answers',
      dx: diagOffset,
      dy: diagOffset,
      gradient: 'from-purple-600 via-violet-600 to-indigo-600',
      shadow: 'shadow-[0_0_25px_rgba(168,85,247,0.6)]',
      border: 'border-purple-400/50',
      icon: (
        <div className="relative">
          <Search className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          <Sparkles className="w-2.5 h-2.5 text-yellow-300 absolute -top-1 -right-1.5 animate-pulse" />
        </div>
      ),
      onClick: () => {
        triggerHaptic();
        setIsOpen(false);
        onOpenSearch();
      },
    },
    {
      id: 'calculator',
      label: 'Calculator',
      subtitle: 'Free Student Math Tool',
      dx: -radius,
      dy: 0,
      gradient: 'from-emerald-500 via-teal-500 to-cyan-600',
      shadow: 'shadow-[0_0_25px_rgba(16,185,129,0.6)]',
      border: 'border-emerald-400/50',
      icon: <CalcIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />,
      onClick: () => {
        triggerHaptic();
        setIsOpen(false);
        onOpenCalculator();
      },
    },
  ];

  return (
    <>
      {/* Background Scrim overlay when menu is open */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              setIsOpen(false);
              setShowMagicSubmenu(false);
            }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      {/* Floating Radial Menu Container in Bottom-Right */}
      <div 
        ref={menuRef}
        className="fixed bottom-5 right-5 sm:bottom-8 sm:right-8 z-50 select-none"
      >
        {/* Shortened Google reCAPTCHA Icon Badge neatly placed above the expandable button */}
        <AnimatePresence>
          {!isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              data-testid="main-recaptcha-badge"
              className="absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 z-10 pointer-events-auto select-none flex items-center"
            >
              {/* Animated Inline Notice Expanding to the Left */}
              <AnimatePresence>
                {showRecaptchaNotice && (
                  <motion.div
                    initial={{ opacity: 0, x: 14, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 12, scale: 0.9 }}
                    transition={{ type: 'spring', damping: 22, stiffness: 340 }}
                    className={`absolute right-[calc(100%+8px)] top-1/2 -translate-y-1/2 whitespace-nowrap px-3.5 py-1.5 rounded-full border shadow-xl font-ui text-xs font-medium flex items-center gap-1 backdrop-blur-md ${
                      isDarkMode
                        ? 'bg-[#0F172A]/95 border-indigo-400/35 text-slate-200'
                        : 'bg-[#F8FAFF]/98 border-indigo-200 text-[#0F172A]'
                    }`}
                  >
                    <span>protected by</span>
                    <a
                      href="https://www.google.com/recaptcha/about/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="font-bold underline decoration-2 underline-offset-2 text-indigo-600 dark:text-cyan-300 hover:opacity-80 transition-opacity"
                    >
                      RECAPTCHA
                    </a>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={handleRecaptchaClick}
                title="Click for reCAPTCHA notice"
                aria-label="reCAPTCHA security notice"
                aria-expanded={showRecaptchaNotice}
                className={`relative group flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border backdrop-blur-md shadow-md transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-900/95 border-slate-700/80 text-slate-200 shadow-[0_4px_16px_rgba(0,0,0,0.4)] hover:border-blue-500/50'
                    : 'bg-white/95 border-slate-200/90 text-slate-800 shadow-[0_4px_16px_rgba(0,0,0,0.08)] hover:border-blue-400'
                }`}
              >
                {/* Official Google reCAPTCHA Icon */}
                <svg
                  viewBox="18 15 102 102"
                  className="w-5 h-5 sm:w-5.5 sm:h-5.5 transition-transform duration-300 group-hover:rotate-45"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="m117 62.063c-2e-3 -0.60232-0.0159-1.2014-0.0429-1.7976v-33.991l-9.3971 9.3971c-7.691-9.4141-19.391-15.427-32.496-15.427-13.638 0-25.754 6.5097-33.413 16.591l15.403 15.565c1.5095-2.7917 3.6539-5.1895 6.2395-7.0005 2.6891-2.0985 6.4993-3.8143 11.77-3.8143 0.63674 0 1.1282 0.0744 1.4893 0.21458 6.5304 0.51543 12.191 4.1194 15.524 9.3503l-10.903 10.903c13.81-0.0542 29.411-0.086 35.825 7e-3"
                    fill="#1c3aa9"
                  />
                  <path
                    d="m74.819 20.246c-0.60232 2e-3 -1.2014 0.0159-1.7976 0.0429h-33.991l9.3971 9.3971c-9.4141 7.691-15.427 19.391-15.427 32.496 0 13.638 6.5098 25.754 16.591 33.413l15.565-15.403c-2.7917-1.5095-5.1895-3.6539-7.0005-6.2395-2.0984-2.6891-3.8143-6.4993-3.8143-11.77 0-0.63674 0.0744-1.1282 0.21458-1.4893 0.51543-6.5304 4.1194-12.191 9.3503-15.524l10.903 10.903c-0.0542-13.81-0.0861-29.411 7e-3 -35.825"
                    fill="#4285f4"
                  />
                  <path
                    d="m33.002 62.181c2e-3 0.60232 0.0159 1.2014 0.0429 1.7976v33.991l9.3971-9.3971c7.691 9.4141 19.391 15.427 32.496 15.427 13.638 0 25.754-6.5097 33.413-16.591l-15.403-15.565c-1.5095 2.7917-3.6539 5.1895-6.2395 7.0005-2.6891 2.0985-6.4993 3.8143-11.77 3.8143-0.63674 0-1.1282-0.0744-1.4893-0.21458-6.5304-0.51543-12.191-4.1194-15.524-9.3503l10.903-10.903c-13.81 0.0542-29.411 0.086-35.825-7e-3"
                    fill="#ababab"
                  />
                </svg>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Radial Petals / Arc Nodes without congested side reference text */}
        <AnimatePresence>
          {isOpen && (
            <div className="absolute inset-0 pointer-events-none">
              {menuItems.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ scale: 0, x: 0, y: 0, opacity: 0 }}
                  animate={{ 
                    scale: 1, 
                    x: item.dx, 
                    y: item.dy, 
                    opacity: 1 
                  }}
                  exit={{ 
                    scale: 0, 
                    x: 0, 
                    y: 0, 
                    opacity: 0 
                  }}
                  transition={{ 
                    type: 'spring', 
                    damping: 18, 
                    stiffness: 320, 
                    delay: idx * 0.035 
                  }}
                  className="absolute bottom-0 right-0 flex flex-col items-center justify-center pointer-events-auto"
                >
                  {/* Circular Radial Petal Button (min 48px target) */}
                  <button
                    type="button"
                    onClick={item.onClick}
                    className={`font-ui min-w-[48px] min-h-[48px] w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-tr ${item.gradient} ${item.shadow} border-2 ${item.border} flex items-center justify-center text-white active:scale-90 hover:scale-110 transition-all m3-spring duration-300 shadow-xl group relative`}
                    title={`${item.label} · ${item.subtitle}`}
                    aria-label={item.label}
                  >
                    {item.icon}

                    {/* Desktop Hover Tooltip Tag */}
                    <span className={`hidden md:group-hover:flex absolute -top-9 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full font-ui text-[11px] font-semibold whitespace-nowrap shadow-xl pointer-events-none z-50 border ${
                      isDarkMode ? 'bg-[#0F172A]/95 text-[#F8FAFF] border-indigo-400/25' : 'bg-[#0F172A] text-[#F8FAFF] border-indigo-500/30'
                    }`}>
                      {item.label}
                    </span>
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Magic Lens Submenu (Camera vs Upload Quick Selection) */}
        <AnimatePresence>
          {isOpen && showMagicSubmenu && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.9 }}
              transition={{ type: 'spring', damping: 22, stiffness: 320 }}
              className={`absolute bottom-[132px] sm:bottom-[154px] right-0 p-2.5 rounded-[28px] border shadow-2xl flex flex-col gap-1.5 min-w-[205px] backdrop-blur-xl z-50 ${
                isDarkMode
                  ? 'bg-[#0F172A]/95 border-indigo-400/30 text-[#F8FAFF]'
                  : 'bg-[#F8FAFF]/98 border-indigo-200 text-[#0F172A]'
              }`}
            >
              <div className="font-ui px-3 py-1 text-[10px] font-semibold text-indigo-500 dark:text-cyan-300 uppercase tracking-[0.04em] border-b border-indigo-200/50 dark:border-white/10 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-cyan-400" />
                Magic Lens Action
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic();
                  setIsOpen(false);
                  setShowMagicSubmenu(false);
                  onOpenMagicLensCamera();
                }}
                className={`font-ui min-h-[48px] flex items-center gap-2.5 px-3 py-2 m3-morph-chip text-xs font-semibold transition-all m3-spring text-left active:scale-95 ${
                  isDarkMode ? 'hover:bg-[#161E35] text-white' : 'hover:bg-[#EEF2FF] text-[#0F172A]'
                }`}
              >
                <div className="w-8 h-8 rounded-[12px] bg-indigo-500/20 flex items-center justify-center text-indigo-500 dark:text-cyan-300 shrink-0">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <div>Open Camera</div>
                  <div className={`text-[10px] font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>HDR Tap-to-Focus</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic();
                  setIsOpen(false);
                  setShowMagicSubmenu(false);
                  onOpenMagicLensUpload();
                }}
                className={`font-ui min-h-[48px] flex items-center gap-2.5 px-3 py-2 m3-morph-chip text-xs font-semibold transition-all m3-spring text-left active:scale-95 ${
                  isDarkMode ? 'hover:bg-[#161E35] text-white' : 'hover:bg-[#EEF2FF] text-[#0F172A]'
                }`}
              >
                <div className="w-8 h-8 rounded-[12px] bg-emerald-500/20 flex items-center justify-center text-emerald-500 dark:text-emerald-300 shrink-0">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <div>Upload Photo</div>
                  <div className={`text-[10px] font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>From Device Gallery</div>
                </div>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Expand Button with Breathing Neural Glow */}
        <button
          type="button"
          onClick={handleToggle}
          className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full p-[2.5px] transition-all m3-spring duration-300 hover:scale-110 active:scale-95 group shadow-[0_10px_35px_rgba(99,102,241,0.45),_0_0_24px_rgba(56,189,248,0.35)] hover:shadow-[0_15px_50px_rgba(139,92,246,0.7),_0_0_36px_rgba(34,211,238,0.65)]"
          style={{
            background: 'linear-gradient(135deg, #38BDF8 0%, #6366F1 45%, #8B5CF6 75%, #C084FC 100%)',
          }}
          title={isOpen ? "Close Quick Menu" : "ClassroomLM AI Tools (Magic Lens, AI Search, Free Calculator)"}
        >
          {/* Breathing Neural Halo */}
          <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500 opacity-45 group-hover:opacity-80 blur-md animate-neural-breathe transition-opacity duration-300 pointer-events-none" />

          {/* Inner Disc */}
          <div className="relative w-full h-full rounded-full bg-gradient-to-b from-[#0F172A] via-[#090F20] to-[#050812] flex items-center justify-center overflow-hidden border border-white/25 shadow-[inset_0_2px_4px_rgba(255,255,255,0.35),_inset_0_-2px_6px_rgba(0,0,0,0.8),_inset_0_0_20px_rgba(99,102,241,0.35)] backdrop-blur-xl group-hover:border-white/40 transition-all duration-300">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(99,102,241,0.42),rgba(139,92,246,0.24)_45%,transparent_70%)] pointer-events-none group-hover:scale-125 transition-transform duration-500" />
            <div className="absolute top-0 inset-x-0 h-1/2 bg-gradient-to-b from-white/25 via-white/5 to-transparent rounded-t-full pointer-events-none" />
            <div className="absolute w-9 h-9 rounded-full bg-cyan-400/25 blur-md pointer-events-none group-hover:bg-cyan-400/40 transition-colors" />

            <motion.div
              animate={{ 
                rotate: isOpen ? 45 : 0,
                scale: isOpen ? 0.95 : 1
              }}
              transition={{ type: 'spring', damping: 16, stiffness: 260 }}
              className="relative z-10 flex items-center justify-center"
            >
              {isOpen ? (
                <div className="relative flex items-center justify-center">
                  <X className="w-7 h-7 sm:w-8 sm:h-8 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.95)] group-hover:scale-110 transition-transform" />
                </div>
              ) : (
                <ColorfulSpark className="w-8 h-8 sm:w-10 sm:h-10 drop-shadow-[0_0_14px_rgba(96,165,250,0.85)] group-hover:scale-110 transition-transform duration-300" />
              )}
            </motion.div>
          </div>
        </button>
      </div>
    </>
  );
}
