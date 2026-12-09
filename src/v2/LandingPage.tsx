import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen, X, ChevronRight, Play, Presentation, Search, Wand2,
  Image as ImageIcon, Sparkles, Moon, Sun, User, GraduationCap, Globe,
  Bookmark, Trash2, ArrowUpRight, LogIn, Zap, AlertTriangle, Check,
  CheckCircle2, FileText, Shield, HelpCircle, MoreVertical
} from 'lucide-react';
import { LiquidWave } from './LiquidWave';
import { AIMascotHero } from './AIMascotHero';
import { ProfileModal } from './ProfileModal';
import { RadialMenu } from './RadialMenu';
import { OnboardingGuideModal } from './OnboardingGuideModal';
import { useClassroomTools } from './ClassroomToolsProvider';
import { useAuth, CREDIT_COSTS } from '../firebase/authContext';
import { executeRecaptcha, loadRecaptchaScript } from '../firebase/recaptcha';
import { AdsterraAd } from '../components/AdsterraAd';
import { CreditModal } from '../components/CreditModal';
import { photosynthesisLesson } from '../data/sampleLessons/photosynthesis';
import { unlockAudio } from './audioManager';

interface LandingPageProps {
  onGenerate: (config: any) => void;
  onSaveMagicLens?: (result: string, prompt?: string) => void;
  onSaveSearch?: (query: string, result: string) => void;
  savedLessons?: any[];
  onLoadLesson?: (lesson: any) => void;
  onLoadDemoLesson?: () => void;
  onDeleteLesson?: (id: string) => void;
  isDarkMode: boolean;
  toggleTheme: () => void;
}

export function LandingPage({
  onGenerate,
  savedLessons = [],
  onLoadLesson,
  onLoadDemoLesson,
  onDeleteLesson,
  isDarkMode,
  toggleTheme
}: LandingPageProps) {
  const {
    currentUser,
    credits,
    deductCredits,
    openAuthModal
  } = useAuth();

  const {
    isAnyToolModalOpen,
    openCalculator,
    openSearch,
    openSearchResult,
    openMagicCamera,
    openMagicUpload,
    openMagicResult
  } = useClassroomTools();

  const [creditAlert, setCreditAlert] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);
  const [isSavedDrawerOpen, setIsSavedDrawerOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false);
  const headerMenuRef = useRef<HTMLDivElement>(null);
  const [savedFilter, setSavedFilter] = useState<'all' | 'lessons' | 'magic' | 'search'>('all');

  useEffect(() => {
    if (!isHeaderMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target as Node)) {
        setIsHeaderMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsHeaderMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isHeaderMenuOpen]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const seen = localStorage.getItem('classroomlm_onboarding_v1_seen');
      if (!seen) {
        const timer = window.setTimeout(() => setIsGuideOpen(true), 450);
        return () => window.clearTimeout(timer);
      }
    }
  }, []);

  const handleCloseGuide = () => {
    setIsGuideOpen(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('classroomlm_onboarding_v1_seen', 'true');
    }
  };

  useEffect(() => {
    console.log('reCAPTCHA initialized:', import.meta.env.VITE_RECAPTCHA_SITE_KEY);
    loadRecaptchaScript().catch((err) => {
      console.warn('[reCAPTCHA] Init notice:', err);
    });
  }, []);
  const [topic, setTopic] = useState("");
  const [persona, setPersona] = useState("Friendly Mentor");
  const [focusArea, setFocusArea] = useState<string[]>([]);
  const [classLevel, setClassLevel] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('profileClass') || "Class 10";
    return "Class 10";
  });
  const [language, setLanguage] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('profileLang') || "English";
    return "English";
  });
  const [legalContent, setLegalContent] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    const handleHash = () => {
      if (typeof window !== 'undefined' && window.location.hash === '#signin' && !currentUser) {
        openAuthModal("Sign in to unlock interactive lessons and 100 free daily credits.");
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [currentUser, openAuthModal]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('profileClass', classLevel);
    }
  }, [classLevel]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('profileLang', language);
    }
  }, [language]);

  // Classroom Uploaded File States (PDF or Image)
  const [modalUploadedFile, setModalUploadedFile] = useState<{
    name: string;
    type: string;
    base64: string;
    size: number;
    previewUrl?: string;
  } | null>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleModalFileUpload = (e: React.ChangeEvent<HTMLInputElement>, kind: 'pdf' | 'image') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = reader.result as string;
      const base64 = resultStr.split(',')[1] || '';
      setModalUploadedFile({
        name: file.name,
        type: file.type || (kind === 'pdf' ? 'application/pdf' : 'image/jpeg'),
        base64,
        size: file.size,
        previewUrl: kind === 'image' ? resultStr : undefined
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const personas = ["Friendly Mentor", "Strict Academic", "Storyteller", "Exam Specialist"];
  const focusTags = ["Step-by-step Math", "Visual Diagrams", "Exam Prep", "Concept Deep Dive"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    unlockAudio();
    const effectiveTopic = topic.trim() || (modalUploadedFile ? modalUploadedFile.name.replace(/\.[^/.]+$/, "") : "");
    if (!effectiveTopic && !modalUploadedFile) return;

    // Strict Hard Lock on Generation for Guests
    if (!currentUser) {
      openAuthModal("Sign in required to create interactive lessons.");
      return;
    }

    // Execute reCAPTCHA security verification for classroom generation flow
    try {
      const recaptchaToken = await executeRecaptcha('generate_classroom');
      if (recaptchaToken) {
        console.info('[reCAPTCHA] Verified security token for classroom generation');
      }
    } catch (err) {
      console.warn('[reCAPTCHA] Proceeding with classroom generation:', err);
    }

    // High-Cost Credit Pricing: 50 Credits per Lesson
    const creditRes = await deductCredits(CREDIT_COSTS.LESSON, 'Lessons');
    if (!creditRes.success) {
      setCreditAlert(creditRes.error || "Insufficient credits. Lessons require 50 credits. Your 100 credits will refresh tomorrow at 00:00 UTC.");
      return;
    }

    onGenerate({ 
      topic: effectiveTopic || "Uploaded Study Material", 
      persona, 
      focusArea, 
      classLevel, 
      language,
      uploadedFile: modalUploadedFile
    });
    setIsModalOpen(false);
  };

  const toggleFocus = (tag: string) => {
    setFocusArea(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const filteredSavedItems = savedLessons.filter(item => {
    if (savedFilter === 'lessons') return !item.isMagicLens && !item.isAISearch;
    if (savedFilter === 'magic') return item.isMagicLens;
    if (savedFilter === 'search') return item.isAISearch;
    return true;
  });

  const handleOpenSavedItem = (item: any) => {
    unlockAudio();
    setIsSavedDrawerOpen(false);
    if (item.isMagicLens) {
      openMagicResult(item.data?.result || "");
    } else if (item.isAISearch) {
      openSearchResult(item.title || "AI Search", item.data?.result || "");
    } else {
      // STRICT REQUIREMENT: If user selects a saved lesson in Saved Content,
      // NEVER GENERATE AGAIN! Strictly load the saved lesson directly!
      if (onLoadLesson) {
        onLoadLesson({ ...item, isLoadedFromSaved: true, loadedFromSaved: true });
      }
    }
  };

  const handleTriggerDemo = () => {
    unlockAudio();
    if (onLoadDemoLesson) {
      onLoadDemoLesson();
    } else if (onLoadLesson) {
      onLoadLesson(photosynthesisLesson);
    }
  };

  return (
    <div className={`w-full min-h-[100dvh] flex flex-col relative overflow-x-hidden transition-colors duration-500 ${isDarkMode ? 'bg-[#070B16] text-[#F8FAFF]' : 'bg-[#F8FAFF] text-[#0F172A]'}`}>
      {/* Layered Material 3 Neural Surface Canvas (z-0) */}
      <div className="fixed inset-0 z-0 transition-colors duration-1000 ease-in-out pointer-events-none">
        {isDarkMode ? (
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 18%, rgba(56,189,248,0.12), transparent 50%), radial-gradient(circle at 80% 70%, rgba(139,92,246,0.12), transparent 45%), linear-gradient(180deg, #070B16 0%, #0F172A 100%)' }} />
        ) : (
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 15%, rgba(99,102,241,0.10), transparent 55%), radial-gradient(circle at 18% 72%, rgba(6,182,212,0.08), transparent 45%), linear-gradient(180deg, #F8FAFF 0%, #EEF2FF 100%)' }} />
        )}
      </div>

      {/* Gemini Live Liquid Wave (z-5) */}
      <LiquidWave
        isModalActive={isModalOpen || isAnyToolModalOpen || isSavedDrawerOpen || isGuideOpen || !!legalContent}
        isDarkMode={isDarkMode}
      />

      {/* Clean M3 Expressive Top Bar Header - Tightly Organized & Overflow-Free */}
      <header className={`fixed top-0 inset-x-0 z-[40] px-2.5 sm:px-5 md:px-7 py-2 sm:py-3 landscape:py-1.5 flex justify-between items-center gap-2 transition-all duration-300 ${
        isScrolled
          ? (isDarkMode ? 'bg-[#0F172A]/90 backdrop-blur-xl border-b border-indigo-400/15 shadow-lg' : 'bg-[#F8FAFF]/90 backdrop-blur-xl border-b border-indigo-200/70 shadow-sm')
          : 'bg-transparent'
      }`}>
        {/* Brand Wordmark */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <img
            src="/assets/aistudio/file_0000000093f4820ab669d2106aca59f7_d9cc0e61.png"
            alt="ClassroomLM Logo"
            className={`transition-all m3-spring shrink-0 rounded-[12px] object-cover shadow-md ${isScrolled ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-8 h-8 sm:w-9 sm:h-9'}`}
          />
          <h1 className={`font-display font-extrabold tracking-[-0.03em] leading-[1.1] whitespace-nowrap shrink-0 text-[15px] sm:text-xl md:text-2xl ${isDarkMode ? 'text-[#F8FAFF]' : 'text-[#0F172A]'} transition-all`}>
            ClassroomLM
          </h1>
        </div>

        {/* Desktop & Tablet Grouped Toolbar Cluster (>= md / 768px) */}
        <div className={`hidden md:flex items-center gap-1.5 p-1 rounded-full border backdrop-blur-xl shadow-sm shrink-0 ${
          isDarkMode
            ? 'bg-[#0F172A]/85 border-indigo-400/20'
            : 'bg-[#EEF2FF]/90 border-indigo-200/80'
        }`}>
          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            className={`font-ui min-h-[38px] py-1.5 px-3 rounded-full transition-all m3-spring flex items-center gap-1.5 font-semibold text-xs active:scale-95 shrink-0 cursor-pointer ${
              isDarkMode
                ? 'hover:bg-[#161E35] text-cyan-200'
                : 'hover:bg-white text-[#0F172A]'
            }`}
            title="Open ClassroomLM Guide & Tutorial"
            aria-label="Open ClassroomLM Guide"
          >
            <HelpCircle className="w-4 h-4 text-indigo-500 dark:text-cyan-300 shrink-0" />
            <span>Guide</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreditModalOpen(true)}
            className={`font-ui min-h-[38px] py-1.5 px-3 rounded-full border transition-all m3-spring flex items-center gap-1.5 font-semibold text-xs active:scale-95 shrink-0 cursor-pointer ${
              credits >= 50
                ? (isDarkMode ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25' : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100')
                : credits >= 25
                ? (isDarkMode ? 'border-amber-500/35 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25' : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100')
                : (isDarkMode ? 'border-rose-500/35 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25' : 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100')
            }`}
            title={`Generation Credits: ${credits}. Click to top up free credits!`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
            <span className="font-ui tabular-nums font-bold text-xs">{credits}</span>
            <span className="hidden lg:inline text-[11px] opacity-80">Credits</span>
            <span className="hidden xl:inline text-[10px] bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full font-semibold">+Top Up</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSavedDrawerOpen(true)}
            className={`font-ui min-h-[38px] py-1.5 px-3 rounded-full transition-all m3-spring flex items-center gap-1.5 font-semibold text-xs active:scale-95 shrink-0 cursor-pointer ${
              savedLessons && savedLessons.length > 0
                ? (isDarkMode ? 'bg-[#161E35] text-amber-200 hover:bg-indigo-950' : 'bg-white text-[#0F172A] hover:bg-indigo-50 shadow-sm')
                : (isDarkMode ? 'hover:bg-[#161E35] text-[#F8FAFF]' : 'hover:bg-white text-[#0F172A]')
            }`}
            title="Saved Content (Magic Lens, AI Search, Lessons)"
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-500 fill-amber-400/40 shrink-0" />
            <span>Saved</span>
            {savedLessons && savedLessons.length > 0 && (
              <span className="bg-[#0F172A] dark:bg-amber-400 text-white dark:text-slate-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none shrink-0 tabular-nums">
                {savedLessons.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 shrink-0 cursor-pointer ${
              isDarkMode ? 'hover:bg-[#161E35] text-[#F8FAFF]' : 'hover:bg-white text-[#0F172A]'
            }`}
            title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDarkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className={`font-ui min-h-[38px] py-1 px-2.5 rounded-full border transition-all m3-spring flex items-center gap-2 font-semibold text-xs active:scale-95 shrink-0 cursor-pointer ${
                isDarkMode ? 'border-indigo-400/35 bg-[#161E35] hover:bg-indigo-950 text-[#F8FAFF]' : 'border-indigo-200 bg-white hover:bg-indigo-50 text-[#0F172A] shadow-sm'
              }`}
              title="Student Profile"
            >
              {currentUser.photoURL ? (
                <img src={currentUser.photoURL} alt="Avatar" className="w-6 h-6 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white text-[11px] font-bold shrink-0">
                  {currentUser.displayName ? currentUser.displayName[0].toUpperCase() : <User className="w-3.5 h-3.5" />}
                </div>
              )}
              <span className="max-w-[90px] truncate">{currentUser.displayName || 'Profile'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') window.location.hash = 'signin';
                openAuthModal("Sign in to unlock interactive lessons and 100 free daily credits.");
              }}
              className={`font-ui min-h-[38px] py-1.5 px-3.5 rounded-full font-semibold text-xs shadow-md transition-all m3-spring active:scale-95 flex items-center gap-1.5 shrink-0 cursor-pointer ${
                isDarkMode
                  ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white'
                  : 'bg-[#0F172A] hover:bg-indigo-950 text-white'
              }`}
              title="Sign In"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Sign In</span>
            </button>
          )}
        </div>

        {/* Compact Mobile & Horizontal Phone Toolbar (< md / 768px) */}
        <div ref={headerMenuRef} className="relative flex md:hidden items-center shrink-0">
          <div className={`flex items-center gap-1 p-1 rounded-full border backdrop-blur-xl shadow-sm ${
            isDarkMode
              ? 'bg-[#0F172A]/90 border-indigo-400/25'
              : 'bg-[#EEF2FF]/95 border-indigo-200/80'
          }`}>
            {/* Compact Credits */}
            <button
              type="button"
              onClick={() => setIsCreditModalOpen(true)}
              className={`font-ui min-h-[36px] py-1 px-2 rounded-full border transition-all m3-spring flex items-center gap-1 font-semibold text-xs active:scale-95 shrink-0 cursor-pointer ${
                credits >= 50
                  ? (isDarkMode ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300' : 'border-emerald-300 bg-emerald-50 text-emerald-900')
                  : credits >= 25
                  ? (isDarkMode ? 'border-amber-500/35 bg-amber-500/15 text-amber-300' : 'border-amber-300 bg-amber-50 text-amber-900')
                  : (isDarkMode ? 'border-rose-500/35 bg-rose-500/15 text-rose-300' : 'border-rose-300 bg-rose-50 text-rose-900')
              }`}
              title={`Credits: ${credits}`}
              aria-label={`Credits: ${credits}`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
              <span className="font-ui tabular-nums font-bold text-[11px]">{credits}</span>
            </button>

            {/* Compact Saved (directly visible in horizontal/wide mobile, also inside More menu on narrow portrait) */}
            <button
              type="button"
              onClick={() => setIsSavedDrawerOpen(true)}
              className={`hidden sm:flex font-ui min-h-[36px] py-1 px-2 rounded-full transition-all m3-spring items-center gap-1 font-semibold text-xs active:scale-95 shrink-0 cursor-pointer ${
                isDarkMode ? 'hover:bg-[#161E35] text-amber-200' : 'hover:bg-white text-[#0F172A]'
              }`}
              title="Saved Content"
              aria-label="Saved Content"
            >
              <Bookmark className="w-3.5 h-3.5 text-amber-500 fill-amber-400/40 shrink-0" />
              {savedLessons && savedLessons.length > 0 && (
                <span className="bg-[#0F172A] dark:bg-amber-400 text-white dark:text-slate-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[16px] text-center leading-none shrink-0 tabular-nums">
                  {savedLessons.length}
                </span>
              )}
            </button>

            {/* Profile Avatar or Compact Sign In */}
            {currentUser ? (
              <button
                type="button"
                onClick={() => setIsProfileOpen(true)}
                className="min-h-[36px] w-9 h-9 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 shrink-0 cursor-pointer"
                title="Student Profile"
                aria-label="Student Profile"
              >
                {currentUser.photoURL ? (
                  <img src={currentUser.photoURL} alt="Avatar" className="w-7 h-7 rounded-full object-cover ring-2 ring-indigo-400/50" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white text-[11px] font-bold">
                    {currentUser.displayName ? currentUser.displayName[0].toUpperCase() : <User className="w-3.5 h-3.5" />}
                  </div>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') window.location.hash = 'signin';
                  openAuthModal("Sign in to unlock interactive lessons and 100 free daily credits.");
                }}
                className={`font-ui min-h-[36px] py-1 px-2.5 rounded-full font-semibold text-[11px] shadow-sm transition-all m3-spring active:scale-95 flex items-center gap-1 shrink-0 cursor-pointer ${
                  isDarkMode
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 text-white'
                    : 'bg-[#0F172A] text-white'
                }`}
                title="Sign In"
              >
                <LogIn className="w-3 h-3 shrink-0" />
                <span>Sign In</span>
              </button>
            )}

            {/* Overflow Menu Trigger (Guide, Theme, Quick Links) */}
            <button
              type="button"
              onClick={() => setIsHeaderMenuOpen((v) => !v)}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 shrink-0 cursor-pointer ${
                isHeaderMenuOpen
                  ? 'bg-indigo-600 text-white'
                  : isDarkMode
                  ? 'hover:bg-[#161E35] text-slate-200'
                  : 'hover:bg-white text-[#0F172A]'
              }`}
              title="More options (Guide & Theme)"
              aria-label="More options"
              aria-expanded={isHeaderMenuOpen}
            >
              <MoreVertical className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Floating Mobile Header Options Popover */}
          <AnimatePresence>
            {isHeaderMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.94 }}
                transition={{ type: 'spring', damping: 24, stiffness: 320 }}
                className={`absolute right-0 top-[calc(100%+8px)] w-56 rounded-[22px] p-2 border shadow-2xl backdrop-blur-xl z-50 flex flex-col gap-1 ${
                  isDarkMode
                    ? 'bg-[#0F172A]/98 border-indigo-400/30 text-[#F8FAFF]'
                    : 'bg-[#F8FAFF]/98 border-indigo-200 text-[#0F172A]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsHeaderMenuOpen(false);
                    setIsGuideOpen(true);
                  }}
                  className={`font-ui min-h-[44px] px-3 py-2 rounded-[14px] flex items-center gap-2.5 text-xs font-semibold transition-colors text-left cursor-pointer ${
                    isDarkMode ? 'hover:bg-[#161E35]' : 'hover:bg-[#EEF2FF]'
                  }`}
                >
                  <HelpCircle className="w-4 h-4 text-indigo-500 dark:text-cyan-300 shrink-0" />
                  <span>Quick Start Guide</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    toggleTheme();
                    setIsHeaderMenuOpen(false);
                  }}
                  className={`font-ui min-h-[44px] px-3 py-2 rounded-[14px] flex items-center gap-2.5 text-xs font-semibold transition-colors text-left cursor-pointer ${
                    isDarkMode ? 'hover:bg-[#161E35]' : 'hover:bg-[#EEF2FF]'
                  }`}
                >
                  {isDarkMode ? (
                    <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <Moon className="w-4 h-4 text-indigo-600 shrink-0" />
                  )}
                  <span>{isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsHeaderMenuOpen(false);
                    setIsCreditModalOpen(true);
                  }}
                  className={`font-ui min-h-[44px] px-3 py-2 rounded-[14px] flex items-center justify-between text-xs font-semibold transition-colors text-left cursor-pointer ${
                    isDarkMode ? 'hover:bg-[#161E35]' : 'hover:bg-[#EEF2FF]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Zap className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
                    <span>Daily Credits</span>
                  </span>
                  <span className="font-ui tabular-nums font-bold text-amber-500">{credits}⚡</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsHeaderMenuOpen(false);
                    setIsSavedDrawerOpen(true);
                  }}
                  className={`font-ui min-h-[44px] px-3 py-2 rounded-[14px] flex items-center justify-between text-xs font-semibold transition-colors text-left cursor-pointer ${
                    isDarkMode ? 'hover:bg-[#161E35]' : 'hover:bg-[#EEF2FF]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Bookmark className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Saved Content</span>
                  </span>
                  <span className="font-ui tabular-nums text-[11px] opacity-75">{savedLessons?.length || 0}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-[10] flex-1 flex flex-col items-center px-4 sm:px-6 md:px-8 pt-20 sm:pt-28 md:pt-32 pb-6 w-full max-w-7xl mx-auto">

        {/* Centerpiece Mascot & Expressive Display Wordmark */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, ease: [0.34, 1.56, 0.64, 1] }}
          className="relative mb-2 flex flex-col items-center justify-center w-full mt-2 sm:mt-4"
        >
          {/* Ambient Neural Halo */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[560px] h-[180px] sm:h-[220px] bg-gradient-to-r from-cyan-400/20 via-indigo-500/25 to-violet-500/20 blur-[110px] pointer-events-none rounded-full animate-neural-breathe" />

          {/* Floating Tactile 3D AI Teacher Centerpiece */}
          <AIMascotHero isDarkMode={isDarkMode} className="mb-2 sm:mb-4" />

          <h2 className={`font-display text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-extrabold tracking-[-0.03em] leading-[1.1] text-transparent bg-clip-text bg-gradient-to-b relative flex items-center justify-center gap-2 md:gap-4 drop-shadow-sm ${
            isDarkMode ? 'from-[#F8FAFF] via-cyan-200 to-indigo-400' : 'from-[#0F172A] via-indigo-800 to-blue-600'
          }`}>
            ClassroomLM
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.15, ease: [0.34, 1.56, 0.64, 1] }}
          className="flex flex-col items-center w-full"
        >
          <p className={`font-sans mt-3 sm:mt-5 mb-8 sm:mb-10 text-sm sm:text-base md:text-xl font-normal max-w-2xl text-center px-3 leading-[1.6] ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            Step into a live, interactive learning studio. A dedicated 2D AI Board Explainer brings every concept alive with synchronized voice, visuals, and instant feedback.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 mb-10 sm:mb-12 w-full max-w-2xl px-3">
            {/* Primary Pill CTA with Breathing Neural Glow & Spring Press */}
            <div className="relative w-full sm:w-auto group">
              <div className="absolute -inset-1.5 rounded-full bg-gradient-to-r from-cyan-400/40 via-indigo-500/45 to-violet-500/40 blur-xl opacity-70 group-hover:opacity-100 transition-opacity pointer-events-none animate-neural-breathe" />
              <button
                onClick={() => {
                  if (!currentUser) {
                    openAuthModal("Sign in required to create interactive lessons.");
                    return;
                  }
                  setIsModalOpen(true);
                }}
                className="font-ui relative w-full sm:w-auto min-h-[54px] px-9 sm:px-12 py-4 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white rounded-full font-semibold tracking-[0.01em] text-base sm:text-lg shadow-[0_14px_38px_rgba(79,70,229,0.42)] hover:scale-[1.03] active:scale-95 transition-all m3-spring flex items-center justify-center gap-3 border border-white/25 sm:min-w-[320px] cursor-pointer"
              >
                <Presentation className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform m3-spring shrink-0" />
                <span>Create Custom Classroom</span>
              </button>
            </div>

            {/* Secondary Tonal Pill CTA */}
            <button
              type="button"
              onClick={handleTriggerDemo}
              className={`font-ui w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-full font-semibold tracking-[0.01em] text-sm shadow-sm hover:scale-[1.03] active:scale-95 transition-all m3-spring flex items-center justify-center gap-2 border backdrop-blur-xl group cursor-pointer ${
                isDarkMode
                  ? 'bg-[#0F172A]/90 hover:bg-[#161E35] border-indigo-400/30 text-[#F8FAFF] hover:text-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.16)]'
                  : 'bg-[#EEF2FF] hover:bg-indigo-100 border-indigo-200 text-[#0F172A] shadow-sm'
              }`}
              title="Experience an interactive lesson on Photosynthesis instantly with zero latency"
            >
              <Play className="w-4 h-4 fill-current text-indigo-600 dark:text-cyan-400 group-hover:scale-110 transition-transform m3-spring shrink-0" />
              <span>Try Sample Lesson</span>
            </button>
          </div>
        </motion.div>

        {/* Material 3 Expressive Morphing Squircle Feature Cards */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 lg:gap-7 relative z-10 mt-4 sm:mt-8 mb-6 sm:mb-8">
          {[
            {
              icon: "👨‍🏫",
              badge: "2D AI Board Explainer",
              title: "2D AI Board Explainer",
              desc: "Experience animated interactive lectures with dynamic chalkboard illustrations, responsive visual breakdowns, and zero latency.",
              iconStyle: isDarkMode
                ? "bg-gradient-to-tr from-blue-600/25 via-indigo-600/30 to-cyan-500/25 border-indigo-400/40 text-blue-300 shadow-[0_0_24px_rgba(99,102,241,0.3)] group-hover:rotate-3"
                : "bg-[#F8FAFF] border border-indigo-200 text-[#0F172A] shadow-sm group-hover:rotate-3",
              badgeStyle: isDarkMode
                ? "bg-indigo-500/20 text-cyan-300 border-cyan-400/35 font-semibold"
                : "bg-[#0F172A] text-[#F8FAFF] border-[#0F172A] font-semibold"
            },
            {
              icon: "🎨",
              badge: "DYNAMIC NOTES",
              title: "Smart Chalkboard",
              desc: "Watch concepts come alive step-by-step with visual diagrams, interactive math rendering, and story worlds.",
              iconStyle: isDarkMode
                ? "bg-gradient-to-tr from-emerald-600/25 via-teal-600/30 to-cyan-500/25 border-emerald-400/40 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.28)] group-hover:-rotate-3"
                : "bg-[#F8FAFF] border border-indigo-200 text-[#0F172A] shadow-sm group-hover:-rotate-3",
              badgeStyle: isDarkMode
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/35 font-semibold"
                : "bg-[#EEF2FF] text-[#0F172A] border-indigo-300 font-semibold"
            },
            {
              icon: "💬",
              badge: "TWO-WAY SPEECH",
              title: "Instant Q&A",
              desc: "Ask follow-up questions by voice or text anytime without breaking your live lesson immersion.",
              iconStyle: isDarkMode
                ? "bg-gradient-to-tr from-violet-600/25 via-indigo-600/30 to-cyan-500/25 border-violet-400/40 text-violet-300 shadow-[0_0_24px_rgba(139,92,246,0.28)] group-hover:rotate-3"
                : "bg-[#F8FAFF] border border-indigo-200 text-[#0F172A] shadow-sm group-hover:rotate-3",
              badgeStyle: isDarkMode
                ? "bg-violet-500/15 text-violet-300 border-violet-400/35 font-semibold"
                : "bg-[#EEF2FF] text-[#0F172A] border-indigo-300 font-semibold"
            }
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.55, delay: i * 0.1, ease: [0.34, 1.56, 0.64, 1] }}
              className={`m3-squircle-card p-6 sm:p-7 backdrop-blur-2xl border flex flex-col gap-4 group hover:-translate-y-1.5 ${
                isDarkMode
                  ? 'bg-[#0F172A]/85 border-indigo-400/20 hover:border-cyan-400/45 shadow-[0_14px_35px_rgba(0,0,0,0.45)]'
                  : 'bg-[#EEF2FF]/90 hover:bg-[#F1F5F9] border-indigo-200/80 hover:border-indigo-400 shadow-[0_12px_30px_rgba(15,23,42,0.06)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-[18px] flex items-center justify-center text-xl sm:text-2xl border transition-all duration-300 m3-spring group-hover:scale-110 shrink-0 ${feature.iconStyle}`}>
                  {feature.icon}
                </div>
                <span className={`font-ui text-[10px] uppercase tracking-[0.06em] px-3 py-1 rounded-full border ${feature.badgeStyle}`}>
                  {feature.badge}
                </span>
              </div>
              <h3 className={`font-display text-lg sm:text-xl font-bold tracking-[-0.02em] leading-[1.15] ${isDarkMode ? 'text-[#F8FAFF]' : 'text-[#0F172A]'}`}>
                {feature.title}
              </h3>
              <p className={`font-sans text-xs sm:text-sm leading-[1.6] font-normal ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                {feature.desc}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Adsterra Native Placement directly below Feature Cards Grid */}
        <div
          className="w-full flex justify-center items-center relative z-10 px-4 mb-2 shrink-0 overflow-visible"
          style={{ touchAction: 'pan-y' }}
        >
          <AdsterraAd />
        </div>
      </main>

      {/* Clean Tonal Footer */}
      <footer className={`relative z-[10] w-full border-t backdrop-blur-xl mt-auto transition-colors duration-300 ${
        isDarkMode ? 'border-indigo-400/15 bg-[#0F172A]/70' : 'border-indigo-200/70 bg-[#EEF2FF]/75'
      }`}>
        <div className={`max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-6 text-sm font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/file_0000000093f4820ab669d2106aca59f7_d9cc0e61.png"
              alt="ClassroomLM Logo"
              className="w-6 h-6 rounded-lg object-cover shadow-sm shrink-0"
            />
            <span className="font-sans">© 2026 ClassroomLM. Interactive AI Learning Studio.</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <button onClick={() => setLegalContent("about-us")} className={`font-ui transition-colors ${isDarkMode ? 'hover:text-white' : 'hover:text-[#0F172A]'}`}>About Us</button>
            <button onClick={() => setLegalContent("privacy-policy")} className={`font-ui transition-colors ${isDarkMode ? 'hover:text-white' : 'hover:text-[#0F172A]'}`}>Privacy Policy</button>
            <button onClick={() => setLegalContent("terms-of-service")} className={`font-ui transition-colors ${isDarkMode ? 'hover:text-white' : 'hover:text-[#0F172A]'}`}>Terms of Service</button>
            <button onClick={() => setLegalContent("ai-disclaimer")} className={`font-ui transition-colors ${isDarkMode ? 'hover:text-white' : 'hover:text-[#0F172A]'}`}>AI Disclaimer</button>
          </div>
        </div>
      </footer>

      {/* Pie / Radial Menu connected to Shared ClassroomToolsProvider */}
      <RadialMenu
        onOpenMagicLensCamera={openMagicCamera}
        onOpenMagicLensUpload={openMagicUpload}
        onOpenSearch={() => openSearch()}
        onOpenCalculator={openCalculator}
        isDarkMode={isDarkMode}
      />

      {/* Custom Classroom Configuration Studio Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 18 }}
              transition={{ type: "spring", damping: 24, stiffness: 300 }}
              className={`w-full max-w-lg md:max-w-4xl lg:max-w-5xl xl:max-w-6xl max-h-[92dvh] sm:max-h-[88dvh] rounded-[28px] sm:rounded-[32px] shadow-2xl border relative z-10 overflow-hidden flex flex-col ${
                isDarkMode
                  ? 'bg-[#0F172A] border-indigo-400/30 text-[#F8FAFF] shadow-[0_0_65px_rgba(99,102,241,0.28)]'
                  : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A] shadow-[0_25px_60px_rgba(15,23,42,0.18)]'
              }`}
            >
              {/* Breathing Neural Top Aura */}
              <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-40 bg-gradient-to-r from-cyan-400/20 via-indigo-500/25 to-violet-500/20 blur-3xl rounded-full pointer-events-none animate-neural-breathe" />

              {/* Modal Top Header Bar */}
              <div className="flex items-center justify-between px-6 sm:px-8 py-4 border-b border-indigo-200/70 dark:border-slate-800 shrink-0 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[16px] bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 shrink-0">
                    <Presentation className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg sm:text-xl md:text-2xl font-extrabold tracking-[-0.03em] leading-[1.1]">Generate Classroom</h3>
                    <p className={`font-sans text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      AI curriculum synthesis, chalkboard visuals, and voice narration
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 ${
                    isDarkMode
                      ? 'bg-[#161E35] text-slate-300 hover:text-white'
                      : 'bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100'
                  }`}
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7 md:p-8 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8 items-start">

                  {/* LEFT COLUMN */}
                  <div className="md:col-span-7 flex flex-col gap-4">
                    <div>
                      <label className={`font-ui block text-xs font-semibold uppercase tracking-wider mb-2 flex items-center justify-between ${
                        isDarkMode ? 'text-slate-300' : 'text-[#0F172A]'
                      }`}>
                        <span>What do you want to learn?</span>
                        <span className="text-[10px] text-indigo-500 dark:text-cyan-400 lowercase font-medium">required if no file</span>
                      </label>
                      <input
                        type="text"
                        value={topic}
                        onChange={e => setTopic(e.target.value)}
                        placeholder={modalUploadedFile ? `Selected: ${modalUploadedFile.name} (Topic optional)` : "e.g. How black holes work, Photosynthesis, Rumpelstiltskin..."}
                        className={`font-sans w-full min-h-[52px] border rounded-[20px] px-4 py-3.5 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all ${
                          isDarkMode
                            ? 'bg-[#070B16] border-indigo-400/20 text-[#F8FAFF] placeholder:text-slate-500'
                            : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A] placeholder:text-slate-500'
                        }`}
                        autoFocus
                      />

                      {/* Suggested Quick Topics */}
                      <div className="flex flex-wrap items-center gap-2 mt-2.5">
                        <span className={`font-ui text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Quick:</span>
                        {['Photosynthesis', 'Quantum Physics', 'Plate Tectonics', 'Calculus'].map(sugg => (
                          <button
                            type="button"
                            key={sugg}
                            onClick={() => setTopic(sugg)}
                            className={`font-ui text-xs px-3 py-1 rounded-full border transition-all m3-spring active:scale-95 ${
                              topic === sugg
                                ? 'bg-[#0F172A] dark:bg-indigo-600 text-white border-transparent'
                                : (isDarkMode ? 'bg-[#161E35] border-indigo-400/20 text-slate-300 hover:bg-indigo-950' : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A] hover:bg-indigo-100')
                            }`}
                          >
                            {sugg}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* PDF & Image Upload */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className={`font-ui block text-xs font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-[#0F172A]'}`}>
                          Or Upload Study Material
                        </label>
                        <span className="font-ui text-[11px] font-semibold text-indigo-600 dark:text-cyan-400">
                          PDF or Image
                        </span>
                      </div>

                      <input
                        type="file"
                        ref={pdfInputRef}
                        accept="application/pdf"
                        onChange={e => handleModalFileUpload(e, 'pdf')}
                        className="hidden"
                      />
                      <input
                        type="file"
                        ref={imageInputRef}
                        accept="image/*"
                        onChange={e => handleModalFileUpload(e, 'image')}
                        className="hidden"
                      />

                      {modalUploadedFile ? (
                        <div className={`p-4 rounded-[24px] border flex items-center justify-between gap-3 ${
                          isDarkMode ? 'bg-[#070B16] border-cyan-400/40 text-white' : 'bg-[#EEF2FF] border-indigo-300 text-[#0F172A]'
                        }`}>
                          <div className="flex items-center gap-3.5 min-w-0">
                            {modalUploadedFile.previewUrl ? (
                              <img
                                src={modalUploadedFile.previewUrl}
                                alt="Preview"
                                className="w-12 h-12 rounded-[14px] object-cover border border-cyan-400/50 shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-[14px] bg-rose-500/20 text-rose-500 border border-rose-500/30 flex items-center justify-center shrink-0">
                                <FileText className="w-6 h-6" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-ui text-xs font-semibold truncate">{modalUploadedFile.name}</p>
                              <p className={`font-sans text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                {(modalUploadedFile.size / 1024).toFixed(1)} KB • {modalUploadedFile.type.includes('pdf') ? 'PDF Document' : 'Image File'}
                              </p>
                              <p className="font-ui text-[10px] text-indigo-600 dark:text-cyan-400 font-semibold mt-0.5">Ready for AI synthesis</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setModalUploadedFile(null)}
                            className="w-10 h-10 rounded-full hover:bg-rose-500/20 text-rose-500 transition-colors shrink-0 flex items-center justify-center"
                            title="Remove file"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => pdfInputRef.current?.click()}
                            className={`m3-squircle-card min-h-[104px] p-4 border flex flex-col items-center justify-center gap-2 text-xs font-semibold transition-all active:scale-95 group ${
                              isDarkMode
                                ? 'bg-[#161E35] border-indigo-400/20 hover:border-rose-400/50 text-slate-200 hover:text-white'
                                : 'bg-[#EEF2FF] border-indigo-200 hover:border-rose-400 text-[#0F172A]'
                            }`}
                          >
                            <FileText className="w-6 h-6 text-rose-500 group-hover:scale-110 transition-transform m3-spring" />
                            <span className="font-ui">Upload PDF</span>
                            <span className="font-sans text-[10px] font-normal opacity-70">Textbook / Notes</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => imageInputRef.current?.click()}
                            className={`m3-squircle-card min-h-[104px] p-4 border flex flex-col items-center justify-center gap-2 text-xs font-semibold transition-all active:scale-95 group ${
                              isDarkMode
                                ? 'bg-[#161E35] border-indigo-400/20 hover:border-cyan-400/50 text-slate-200 hover:text-white'
                                : 'bg-[#F1F5F9] border-slate-200 hover:border-indigo-400 text-[#0F172A]'
                            }`}
                          >
                            <ImageIcon className="w-6 h-6 text-indigo-500 dark:text-cyan-400 group-hover:scale-110 transition-transform m3-spring" />
                            <span className="font-ui">Upload Image</span>
                            <span className="font-sans text-[10px] font-normal opacity-70">Chalkboard / Diagram</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* RIGHT COLUMN */}
                  <div className="md:col-span-5 flex flex-col gap-4">
                    {/* Class & Language */}
                    <div className="grid grid-cols-2 gap-3.5">
                      <div>
                        <label className={`font-ui block text-xs font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${
                          isDarkMode ? 'text-slate-300' : 'text-[#0F172A]'
                        }`}>
                          <GraduationCap className="w-3.5 h-3.5 text-indigo-500" /> Class Level
                        </label>
                        <div className="relative">
                          <select
                            value={classLevel}
                            onChange={e => setClassLevel(e.target.value)}
                            className={`font-sans w-full min-h-[48px] border rounded-[18px] px-3.5 py-2.5 text-xs sm:text-sm font-semibold appearance-none focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all ${
                              isDarkMode ? 'bg-[#070B16] border-indigo-400/20 text-[#F8FAFF]' : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A]'
                            }`}
                          >
                            {[...Array(12)].map((_, i) => (
                              <option key={i + 1} value={`Class ${i + 1}`}>Class {i + 1}</option>
                            ))}
                          </select>
                          <div className="absolute inset-y-0 right-0 flex items-center px-3.5 pointer-events-none">
                            <ChevronRight className="w-4 h-4 rotate-90 opacity-60" />
                          </div>
                        </div>
                      </div>
                      <div>
                        <label className={`font-ui block text-xs font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${
                          isDarkMode ? 'text-slate-300' : 'text-[#0F172A]'
                        }`}>
                          <Globe className="w-3.5 h-3.5 text-cyan-500" /> Language
                        </label>
                        <div className="relative">
                          <select
                            value={language}
                            onChange={e => setLanguage(e.target.value)}
                            className={`font-sans w-full min-h-[48px] border rounded-[18px] px-3.5 py-2.5 text-xs sm:text-sm font-semibold appearance-none focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all ${
                              isDarkMode ? 'bg-[#070B16] border-indigo-400/20 text-[#F8FAFF]' : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A]'
                            }`}
                          >
                            {['English', 'Telugu', 'Spanish', 'French', 'German', 'Hindi', 'Japanese', 'Mandarin'].map(lang => (
                              <option key={lang} value={lang}>{lang}</option>
                            ))}
                          </select>
                          <div className="absolute inset-y-0 right-0 flex items-center px-3.5 pointer-events-none">
                            <ChevronRight className="w-4 h-4 rotate-90 opacity-60" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Explainer Persona (Morphing Tactile Chips) */}
                    <div>
                      <label className={`font-ui block text-xs font-semibold uppercase tracking-wider mb-2 ${
                        isDarkMode ? 'text-slate-300' : 'text-[#0F172A]'
                      }`}>
                        Explainer Persona
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {personas.map(p => (
                          <button
                            type="button"
                            key={p}
                            onClick={() => setPersona(p)}
                            className={`font-ui min-h-[48px] px-3.5 py-2.5 text-xs font-semibold border transition-all text-left flex items-center justify-between m3-morph-chip active:scale-95 ${
                              persona === p
                                ? 'm3-morph-chip-selected bg-[#0F172A] dark:bg-indigo-600 border-indigo-400 text-white shadow-md shadow-indigo-500/25'
                                : (isDarkMode ? 'bg-[#161E35] border-indigo-400/20 text-slate-200 hover:bg-indigo-950/70' : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A] hover:bg-indigo-100')
                            }`}
                          >
                            <span>{p}</span>
                            {persona === p && <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-300" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Focus Areas (Morphing Chips) */}
                    <div>
                      <label className={`font-ui block text-xs font-semibold uppercase tracking-wider mb-2 ${
                        isDarkMode ? 'text-slate-300' : 'text-[#0F172A]'
                      }`}>
                        Focus Areas
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {focusTags.map(tag => (
                          <button
                            type="button"
                            key={tag}
                            onClick={() => toggleFocus(tag)}
                            className={`font-ui min-h-[40px] px-3.5 py-1.5 text-xs font-semibold border transition-all m3-morph-chip active:scale-95 ${
                              focusArea.includes(tag)
                                ? 'm3-morph-chip-selected bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                                : (isDarkMode ? 'bg-[#161E35] border-indigo-400/20 text-slate-300 hover:bg-indigo-950' : 'bg-[#F1F5F9] border-slate-200 text-[#0F172A] hover:bg-indigo-100')
                            }`}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Google reCAPTCHA Protection Badge */}
                    <div className={`flex items-center justify-between px-3.5 py-2.5 rounded-[18px] text-xs border ${
                      isDarkMode
                        ? 'bg-[#070B16] border-indigo-400/20 text-slate-400'
                        : 'bg-[#F1F5F9] border-slate-200 text-slate-600'
                    }`}>
                      <div className="flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span className="font-sans text-[11px]">Protected by <strong className="font-semibold text-indigo-500">Google reCAPTCHA</strong></span>
                      </div>
                      <span className="font-ui flex items-center gap-1.5 text-[11px] font-semibold text-emerald-500 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Active
                      </span>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={!topic.trim() && !modalUploadedFile}
                      className="font-ui min-h-[52px] w-full bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 disabled:opacity-45 text-white font-semibold py-3.5 rounded-full flex items-center justify-center gap-2.5 transition-all m3-spring shadow-lg shadow-indigo-600/25 active:scale-95 cursor-pointer"
                    >
                      <Presentation className="w-5 h-5" />
                      <span>Generate Classroom {modalUploadedFile ? `from ${modalUploadedFile.type.includes('pdf') ? 'PDF' : 'Image'}` : ''}</span>
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Legal Modal */}
      <AnimatePresence>
        {legalContent && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, y: 18 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 18 }}
              transition={{ type: "spring", damping: 24, stiffness: 300 }}
              className={`w-full max-w-2xl rounded-[28px] sm:rounded-[32px] p-6 sm:p-8 shadow-2xl border relative max-h-[80vh] overflow-y-auto ${
                isDarkMode ? 'bg-[#0F172A] border-indigo-400/25 text-[#F8FAFF]' : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A]'
              }`}
            >
              <button
                onClick={() => setLegalContent(null)}
                className={`absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 ${
                  isDarkMode ? 'bg-[#161E35] text-white' : 'bg-[#EEF2FF] text-[#0F172A]'
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="font-display text-2xl font-extrabold mb-5 capitalize tracking-[-0.03em]">{legalContent.replace('-', ' ')}</h3>

              <div className={`font-sans leading-[1.6] text-sm space-y-4 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                {legalContent === 'about-us' && (
                  <p>ClassroomLM is an experimental learning platform powered by AI. Our mission is to make learning interactive and engaging through virtual classrooms and intelligent avatars.</p>
                )}
                {legalContent === 'privacy-policy' && (
                  <>
                    <p>We value your privacy. We do not sell your personal data. Any data collected is used solely to improve the ClassroomLM experience.</p>
                    <p>When you use the AI features, your queries are processed by external AI models.</p>
                  </>
                )}
                {legalContent === 'terms-of-service' && (
                  <>
                    <p>By using ClassroomLM, you agree to our Terms of Service. This platform is provided "as is" without warranties of any kind.</p>
                  </>
                )}
                {legalContent === 'ai-disclaimer' && (
                  <>
                    <p>The content generated by ClassroomLM is powered by Artificial Intelligence. While we strive for accuracy, AI models can occasionally produce incorrect, biased, or incomplete information.</p>
                    <p>Always verify important information with trusted sources.</p>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Content Drawer / Modal */}
      <AnimatePresence>
        {isSavedDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-end sm:p-4 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setIsSavedDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: "100%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 250 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md h-full sm:h-[92vh] sm:rounded-[32px] border flex flex-col shadow-2xl overflow-hidden ${
                isDarkMode ? 'bg-[#0F172A] border-indigo-400/25 text-[#F8FAFF]' : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A]'
              }`}
            >
              {/* Drawer Header */}
              <div className={`p-5 border-b flex items-center justify-between shrink-0 ${isDarkMode ? 'border-slate-800' : 'border-indigo-200/70'}`}>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-[16px] bg-amber-500/20 text-amber-500 flex items-center justify-center border border-amber-500/30">
                    <Bookmark className="w-5 h-5 fill-amber-400/40" />
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-lg leading-[1.1]">Saved Content</h3>
                    <p className={`font-sans text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      {savedLessons.length} {savedLessons.length === 1 ? 'item' : 'items'} saved
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsSavedDrawerOpen(false)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 ${
                    isDarkMode ? 'bg-[#161E35] text-slate-300 hover:text-white' : 'bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100'
                  }`}
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Filter Pills */}
              <div className={`p-3 border-b flex items-center gap-1.5 shrink-0 overflow-x-auto scrollbar-hide ${isDarkMode ? 'border-slate-800 bg-[#070B16]/50' : 'border-indigo-200/70 bg-[#EEF2FF]/70'}`}>
                {[
                  { id: 'all', label: 'All', count: savedLessons.length },
                  { id: 'lessons', label: 'Lessons', count: savedLessons.filter(l => !l.isMagicLens && !l.isAISearch).length, icon: BookOpen },
                  { id: 'magic', label: 'Magic Lens', count: savedLessons.filter(l => l.isMagicLens).length, icon: Wand2 },
                  { id: 'search', label: 'AI Search', count: savedLessons.filter(l => l.isAISearch).length, icon: Search }
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = savedFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setSavedFilter(tab.id as any)}
                      className={`font-ui min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all m3-spring active:scale-95 shrink-0 ${
                        isActive
                          ? 'bg-[#0F172A] dark:bg-indigo-600 text-white shadow-sm'
                          : isDarkMode
                            ? 'bg-[#161E35] text-slate-300 hover:bg-indigo-950'
                            : 'bg-[#F8FAFF] text-[#0F172A] hover:bg-indigo-100 border border-indigo-200'
                      }`}
                    >
                      {Icon && <Icon className="w-3.5 h-3.5" />}
                      <span>{tab.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/25 text-white' : isDarkMode ? 'bg-slate-700 text-slate-300' : 'bg-[#EEF2FF] text-[#0F172A]'}`}>
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {filteredSavedItems.length > 0 ? (
                  filteredSavedItems.map((item) => {
                    const isMagic = Boolean(item.isMagicLens);
                    const isSearch = Boolean(item.isAISearch);
                    const isLesson = !isMagic && !isSearch;

                    return (
                      <div
                        key={item.id}
                        onClick={() => handleOpenSavedItem(item)}
                        className={`m3-squircle-card p-4 border transition-all cursor-pointer group flex flex-col gap-2 relative ${
                          isDarkMode
                            ? 'bg-[#161E35]/85 hover:bg-[#161E35] border-indigo-400/20 hover:border-cyan-400/50 shadow-sm'
                            : 'bg-[#EEF2FF]/75 hover:bg-[#EEF2FF] border-indigo-200/80 hover:border-indigo-400 shadow-sm'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            {/* Type Icon */}
                            <div className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 shadow-sm ${
                              isMagic
                                ? 'bg-gradient-to-tr from-violet-500 to-pink-500 text-white'
                                : isSearch
                                  ? 'bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white'
                                  : 'bg-gradient-to-tr from-amber-500 to-indigo-600 text-white'
                            }`}>
                              {isMagic ? <Wand2 className="w-4 h-4" /> : isSearch ? <Search className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className={`font-ui text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                                  isMagic
                                    ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border border-violet-500/25'
                                    : isSearch
                                      ? 'bg-indigo-500/15 text-indigo-600 dark:text-cyan-300 border border-indigo-500/25'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                                }`}>
                                  {isMagic ? 'Magic Lens' : isSearch ? 'AI Search' : 'Lesson'}
                                </span>
                              </div>
                              <h4 className="font-display font-bold text-sm md:text-base leading-snug truncate group-hover:text-indigo-600 dark:group-hover:text-cyan-300 transition-colors">
                                {item.title || (isMagic ? "Visual Analysis" : isSearch ? "AI Search" : "Interactive Lesson")}
                              </h4>
                            </div>
                          </div>

                          {/* Delete Button */}
                          {onDeleteLesson && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteLesson(item.id);
                              }}
                              className={`w-9 h-9 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 transition-all ${
                                isDarkMode ? 'hover:bg-rose-500/20 hover:text-rose-400 text-slate-400' : 'hover:bg-rose-50 hover:text-rose-600 text-slate-500'
                              }`}
                              title="Delete from saved"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {item.description && (
                          <p className={`font-sans text-xs line-clamp-2 leading-[1.6] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            {item.description}
                          </p>
                        )}

                        <div className="font-ui flex items-center justify-between pt-1.5 border-t border-dashed border-indigo-300/40 dark:border-slate-700/50 text-xs font-semibold text-indigo-600 dark:text-cyan-400 group-hover:translate-x-0.5 transition-transform">
                          <span>{isLesson ? "Launch Classroom" : "View Result"}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  /* Empty State */
                  <div className="h-full flex flex-col items-center justify-center text-center p-8">
                    <div className="w-16 h-16 rounded-[20px] bg-amber-500/15 text-amber-500 flex items-center justify-center mb-4 border border-amber-500/25">
                      <Bookmark className="w-8 h-8 opacity-75" />
                    </div>
                    <h4 className="font-display font-bold text-base mb-1">No Saved Content Found</h4>
                    <p className={`font-sans text-xs max-w-xs leading-[1.6] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      {savedFilter === 'all'
                        ? "Save visual captures with Magic Lens, deep solutions from AI Search, or generated classrooms to view them anytime!"
                        : `No ${savedFilter === 'lessons' ? 'lessons' : savedFilter === 'magic' ? 'Magic Lens captures' : 'AI Searches'} saved yet.`}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile Modal */}
      <AnimatePresence>
        {isProfileOpen && (
          <ProfileModal
            isDarkMode={isDarkMode}
            onClose={() => setIsProfileOpen(false)}
            classLevel={classLevel}
            setClassLevel={setClassLevel}
            language={language}
            setLanguage={setLanguage}
            onOpenCreditModal={() => setIsCreditModalOpen(true)}
          />
        )}
      </AnimatePresence>

      {/* Insufficient Credit Alert Modal */}
      <AnimatePresence>
        {creditAlert && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCreditAlert(null)}
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              transition={{ type: "spring", damping: 24, stiffness: 300 }}
              className={`relative w-full max-w-md rounded-[28px] p-6 shadow-2xl border z-10 flex flex-col items-center text-center ${
                isDarkMode ? 'bg-[#0F172A] border-amber-500/40 text-[#F8FAFF]' : 'bg-[#F8FAFF] border-amber-300 text-[#0F172A]'
              }`}
            >
              <div className="w-14 h-14 rounded-[20px] bg-amber-500/20 text-amber-500 flex items-center justify-center mb-4 border border-amber-500/30">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h3 className="font-display text-xl font-extrabold mb-2">Insufficient Daily Credits</h3>
              <p className={`font-sans text-sm leading-[1.6] mb-6 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                {creditAlert}
              </p>

              <div className="w-full flex flex-col gap-2.5">
                <button
                  onClick={() => {
                    setCreditAlert(null);
                    setIsCreditModalOpen(true);
                  }}
                  className="font-ui min-h-[50px] w-full py-3.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-semibold rounded-full transition-all m3-spring shadow-lg shadow-amber-500/25 active:scale-95 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4 fill-slate-950" />
                  <span>⚡ Get 50 Free Credits</span>
                </button>
                <button
                  onClick={() => setCreditAlert(null)}
                  className={`font-ui min-h-[48px] w-full py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    isDarkMode ? 'hover:bg-[#161E35] text-slate-400' : 'hover:bg-[#EEF2FF] text-slate-600'
                  }`}
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Top Up Credit Modal */}
      <CreditModal
        isOpen={isCreditModalOpen}
        onClose={() => setIsCreditModalOpen(false)}
        isDarkMode={isDarkMode}
      />

      {/* Interactive Onboarding & Feature Tutorial Modal */}
      <OnboardingGuideModal
        isOpen={isGuideOpen}
        onClose={handleCloseGuide}
        isDarkMode={isDarkMode}
      />
    </div>
  );
}
