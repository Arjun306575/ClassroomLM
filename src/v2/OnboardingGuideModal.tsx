import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, ChevronRight, ChevronLeft, BookOpen, UserCheck, Zap,
  Sparkles, Palette, PenTool, Search, Camera, Calculator,
  LogOut, Trash2, ShieldCheck, Check, SlidersHorizontal
} from 'lucide-react';

interface OnboardingGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
}

interface GuideStep {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accentGradient: string;
  points: { heading: string; detail: string }[];
  renderVisual: (dark: boolean) => React.ReactNode;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to ClassroomLM',
    subtitle: 'Your interactive AI teacher, live whiteboard & study studio',
    icon: <BookOpen className="w-5 h-5 text-white" />,
    accentGradient: 'from-indigo-600 via-blue-600 to-cyan-500',
    points: [
      {
        heading: 'Try a Free Sample Lesson Anytime',
        detail: 'Click "Try Sample Lesson" on the home screen to explore an animated Photosynthesis classroom with 0 credits required.',
      },
      {
        heading: 'Create Custom Classrooms',
        detail: 'Tap "Create Custom Classroom" to enter any topic or upload your PDFs and worksheet photos for a personalized lesson.',
      },
      {
        heading: 'Quick AI Tools Corner',
        detail: 'Open the glowing bottom-right star button anytime to access Magic Lens, AI Search, and the free Smart Calculator.',
      },
    ],
    renderVisual: (dark) => (
      <div className={`rounded-[22px] p-4 border relative overflow-hidden ${dark ? 'bg-[#070B16] border-indigo-400/25' : 'bg-[#EEF2FF] border-indigo-200'}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[12px] bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className={`font-display text-xs font-bold ${dark ? 'text-white' : 'text-[#0F172A]'}`}>ClassroomLM Studio</div>
              <div className={`text-[10px] ${dark ? 'text-slate-400' : 'text-slate-600'}`}>Interactive 2D Board + Voice</div>
            </div>
          </div>
          <span className="font-ui text-[10px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">Ready</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-full px-3 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-[11px] font-ui font-semibold text-center shadow-md">
            + Create Classroom
          </div>
          <div className={`rounded-full px-3 py-2.5 border text-[11px] font-ui font-semibold text-center ${dark ? 'bg-[#161E35] border-white/15 text-slate-200' : 'bg-white border-indigo-200 text-[#0F172A]'}`}>
            Try Sample Lesson
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'account',
    title: 'Account, Sign In & Safety',
    subtitle: 'Create an account, switch users, log out, or delete your data anytime',
    icon: <UserCheck className="w-5 h-5 text-white" />,
    accentGradient: 'from-violet-600 via-indigo-600 to-blue-500',
    points: [
      {
        heading: 'Sign In or Create an Account',
        detail: 'Tap "Sign In" at the top-right to use Google one-tap or create a username & password (8+ chars with uppercase, number, and symbol).',
      },
      {
        heading: 'Profile Drawer & Log Out',
        detail: 'Tap your avatar pill in the top bar to view your email, update Grade/Language, or click "Sign Out" to end your session cleanly.',
      },
      {
        heading: 'Permanent Account Deletion',
        detail: 'Open your Profile Drawer and scroll to "Delete Account" at the bottom to permanently erase your account and personal saved items.',
      },
    ],
    renderVisual: (dark) => (
      <div className={`rounded-[22px] p-4 border space-y-2.5 ${dark ? 'bg-[#070B16] border-indigo-400/25' : 'bg-[#EEF2FF] border-indigo-200'}`}>
        <div className={`flex items-center justify-between p-2.5 rounded-[16px] border ${dark ? 'bg-[#161E35] border-white/10' : 'bg-white border-indigo-100'}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white font-ui font-bold text-xs flex items-center justify-center">S</div>
            <div>
              <div className={`font-ui text-xs font-semibold ${dark ? 'text-white' : 'text-[#0F172A]'}`}>Student Profile</div>
              <div className={`text-[10px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Isolated Saved Content</div>
            </div>
          </div>
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-full border text-[11px] font-ui font-semibold ${dark ? 'bg-[#161E35] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-800'}`}>
            <LogOut className="w-3.5 h-3.5 text-indigo-500" />
            Sign Out
          </div>
          <div className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-full border text-[11px] font-ui font-semibold ${dark ? 'bg-rose-500/15 border-rose-500/30 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
            <Trash2 className="w-3.5 h-3.5" />
            Delete Account
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'credits',
    title: 'Managing Daily Credits',
    subtitle: '100 free daily credits refreshed at 00:00 UTC plus bonus top-ups',
    icon: <Zap className="w-5 h-5 text-white" />,
    accentGradient: 'from-amber-500 via-orange-500 to-rose-500',
    points: [
      {
        heading: 'Automatic Daily Refresh',
        detail: 'Every signed-in account starts with 100 credits daily. Generating a full Lesson uses 50, Magic Lens uses 25, and AI Search uses 10.',
      },
      {
        heading: '+50 Free Credits Top-Up',
        detail: 'Tap the Credits pill in the header when your balance drops to 50 or below to watch a quick sponsor card and add +50 free credits.',
      },
      {
        heading: 'Beat the Bot Mini-Game',
        detail: 'Inside the Credit modal, challenge the AI Bot at Rock-Paper-Scissors anytime to win 2 completely free AI Searches for the day.',
      },
    ],
    renderVisual: (dark) => (
      <div className={`rounded-[22px] p-4 border space-y-2.5 ${dark ? 'bg-[#070B16] border-amber-500/25' : 'bg-[#EEF2FF] border-indigo-200'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-ui font-bold text-sm">
            <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
            <span className={dark ? 'text-white' : 'text-[#0F172A]'}>100 Daily Credits</span>
          </div>
          <span className="font-ui text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-300">
            +50 Top-Up
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center font-ui text-[10px] font-semibold">
          <div className={`p-2 rounded-[14px] border ${dark ? 'bg-[#161E35] border-white/10 text-slate-200' : 'bg-white border-indigo-100 text-[#0F172A]'}`}>
            Lesson<br /><span className="text-amber-500 font-bold">50⚡</span>
          </div>
          <div className={`p-2 rounded-[14px] border ${dark ? 'bg-[#161E35] border-white/10 text-slate-200' : 'bg-white border-indigo-100 text-[#0F172A]'}`}>
            Magic Lens<br /><span className="text-cyan-500 font-bold">25⚡</span>
          </div>
          <div className={`p-2 rounded-[14px] border ${dark ? 'bg-[#161E35] border-white/10 text-slate-200' : 'bg-white border-indigo-100 text-[#0F172A]'}`}>
            AI Search<br /><span className="text-indigo-500 font-bold">10⚡</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'create',
    title: 'Creating Custom Content',
    subtitle: 'Pick your Teacher Persona, upload study material & save lessons',
    icon: <Sparkles className="w-5 h-5 text-white" />,
    accentGradient: 'from-cyan-500 via-blue-600 to-indigo-600',
    points: [
      {
        heading: 'Choose a Teacher Persona',
        detail: 'Friendly Mentor teaches clearly step-by-step; Strict Academic stays rigorous; Exam Specialist targets scoring keys; Storyteller spins pure illustrated tales.',
      },
      {
        heading: 'Upload PDFs or Worksheet Photos',
        detail: 'Attach lecture notes or textbook pages right inside "Create Custom Classroom" so slides and diagrams are tailored to your exact material.',
      },
      {
        heading: 'Replay From Saved Content',
        detail: 'Finished lessons, Magic Lens captures, and AI Searches are saved per-account in your "Saved" drawer so you never spend credits twice.',
      },
    ],
    renderVisual: (dark) => (
      <div className={`rounded-[22px] p-4 border space-y-2 ${dark ? 'bg-[#070B16] border-indigo-400/25' : 'bg-[#EEF2FF] border-indigo-200'}`}>
        <div className={`font-ui text-[10px] font-semibold uppercase tracking-wider ${dark ? 'text-cyan-300' : 'text-indigo-700'}`}>Teacher Persona Modes</div>
        <div className="grid grid-cols-2 gap-1.5 font-ui text-[11px] font-semibold">
          <div className="px-2.5 py-2 rounded-[14px] bg-gradient-to-r from-indigo-600 to-cyan-500 text-white flex items-center justify-between">
            <span>Friendly Mentor</span>
            <Check className="w-3.5 h-3.5" />
          </div>
          <div className={`px-2.5 py-2 rounded-[14px] border ${dark ? 'bg-[#161E35] border-white/10 text-slate-300' : 'bg-white border-indigo-100 text-[#0F172A]'}`}>
            Strict Academic
          </div>
          <div className={`px-2.5 py-2 rounded-[14px] border ${dark ? 'bg-[#161E35] border-white/10 text-slate-300' : 'bg-white border-indigo-100 text-[#0F172A]'}`}>
            Exam Specialist
          </div>
          <div className={`px-2.5 py-2 rounded-[14px] border ${dark ? 'bg-[#161E35] border-white/10 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            Storyteller
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'board',
    title: 'Board Colors & Freehand Drawing',
    subtitle: 'Customize your classroom board color and sketch directly on slides',
    icon: <Palette className="w-5 h-5 text-white" />,
    accentGradient: 'from-emerald-500 via-teal-600 to-cyan-600',
    points: [
      {
        heading: 'Pick Your Board Color in Profile',
        detail: 'Open your Profile Drawer and select Emerald, Midnight Slate, Obsidian, Crisp Ivory, Warm Sandstone, or Royal Indigo for crisp board contrast.',
      },
      {
        heading: 'Draw Directly on the Whiteboard',
        detail: 'Inside any lesson, tap "Draw" at the bottom-right of the board to sketch diagrams, highlight equations, undo strokes, or erase cleanly.',
      },
      {
        heading: 'Slide-Synced Sketches',
        detail: 'Your sketches stay cleanly attached to each slide as you move between steps without overlapping text or visual diagrams.',
      },
    ],
    renderVisual: (dark) => (
      <div className={`rounded-[22px] p-4 border space-y-2.5 ${dark ? 'bg-[#070B16] border-emerald-500/25' : 'bg-[#EEF2FF] border-indigo-200'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {['#133a2c', '#141e33', '#141418', '#f8fafc', '#f5ede0', '#1a1a40'].map((hex, i) => (
              <span
                key={hex}
                className={`w-5 h-5 rounded-full border-2 ${i === 0 ? 'ring-2 ring-cyan-400 border-white' : 'border-white/50'}`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <span className="font-ui text-[10px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center gap-1">
            <PenTool className="w-3 h-3" /> Draw Mode
          </span>
        </div>
        <div className="rounded-[14px] bg-[#133a2c] border border-emerald-400/25 p-2.5 relative overflow-hidden">
          <svg viewBox="0 0 220 42" className="w-full h-9">
            <text x="8" y="18" fill="#fef3c7" fontSize="11" fontWeight="700" fontFamily="Outfit, sans-serif">y = mx + b</text>
            <path d="M 105 32 Q 145 6, 205 26" stroke="#67e8f9" strokeWidth="3" fill="none" strokeLinecap="round" />
            <circle cx="155" cy="17" r="3.5" fill="#fbbf24" />
          </svg>
        </div>
      </div>
    ),
  },
  {
    id: 'tools',
    title: 'AI Search, Magic Lens & Calculator',
    subtitle: 'Tailor answer depth with the length slider and compute seamlessly',
    icon: <SlidersHorizontal className="w-5 h-5 text-white" />,
    accentGradient: 'from-blue-600 via-indigo-600 to-violet-600',
    points: [
      {
        heading: 'Short, Medium & Long Answer Slider',
        detail: 'In both AI Search and Magic Camera, slide between Short, Medium (default), and Long to control how concise or thorough your AI answer is.',
      },
      {
        heading: 'HDR Magic Camera & Tap-to-Crop',
        detail: 'Snap or upload homework, tap any specific problem to auto-shrink the crop frame, choose your Answer Length, and hit Analyze.',
      },
      {
        heading: 'Landscape-Ready Smart Calculator',
        detail: 'Free for all students! Rotate your phone horizontally anytime and the Smart Calculator adapts side-by-side with zero cutoff.',
      },
    ],
    renderVisual: (dark) => (
      <div className={`rounded-[22px] p-4 border space-y-2.5 ${dark ? 'bg-[#070B16] border-indigo-400/25' : 'bg-[#EEF2FF] border-indigo-200'}`}>
        <div className={`p-2.5 rounded-[14px] border flex items-center justify-between gap-2 ${dark ? 'bg-[#161E35] border-white/10' : 'bg-white border-indigo-100'}`}>
          <span className={`font-ui text-[10px] font-semibold flex items-center gap-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
            <Search className="w-3 h-3 text-indigo-500" /> Answer Length
          </span>
          <div className="flex items-center gap-1 font-ui text-[10px] font-semibold">
            <span className={`px-2 py-0.5 rounded-full ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Short</span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white shadow-sm">Medium</span>
            <span className={`px-2 py-0.5 rounded-full ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Long</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 font-ui text-[10px] font-semibold">
          <div className={`p-2 rounded-[14px] border flex items-center gap-2 ${dark ? 'bg-[#161E35] border-white/10 text-cyan-300' : 'bg-white border-indigo-100 text-indigo-800'}`}>
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span>Magic Camera</span>
          </div>
          <div className={`p-2 rounded-[14px] border flex items-center gap-2 ${dark ? 'bg-[#161E35] border-white/10 text-emerald-300' : 'bg-white border-indigo-100 text-emerald-800'}`}>
            <Calculator className="w-3.5 h-3.5 shrink-0" />
            <span>Smart Calc (0⚡)</span>
          </div>
        </div>
      </div>
    ),
  },
];

export function OnboardingGuideModal({ isOpen, onClose, isDarkMode }: OnboardingGuideModalProps) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStepIdx(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setStepIdx((s) => Math.min(GUIDE_STEPS.length - 1, s + 1));
      if (e.key === 'ArrowLeft') setStepIdx((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const currentStep = GUIDE_STEPS[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === GUIDE_STEPS.length - 1;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[135] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 18 }}
            transition={{ type: 'spring', damping: 24, stiffness: 310 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl max-h-[92dvh] rounded-[28px] sm:rounded-[32px] border shadow-2xl relative flex flex-col overflow-hidden ${
              isDarkMode
                ? 'bg-[#0F172A] border-indigo-400/30 text-[#F8FAFF] shadow-[0_0_55px_rgba(99,102,241,0.3)]'
                : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A] shadow-[0_25px_60px_-15px_rgba(15,23,42,0.25)]'
            }`}
          >
            {/* Top accent bar */}
            <div className={`h-1.5 w-full shrink-0 bg-gradient-to-r ${currentStep.accentGradient}`} />

            {/* Header */}
            <div className="px-4 sm:px-6 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-indigo-200/50 dark:border-white/10 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-11 h-11 rounded-[16px] bg-gradient-to-tr ${currentStep.accentGradient} flex items-center justify-center shadow-md shrink-0`}>
                  {currentStep.icon}
                </div>
                <div className="min-w-0">
                  <div className="font-ui text-[11px] font-semibold text-indigo-600 dark:text-cyan-300">
                    Quick Start Guide · {stepIdx + 1} of {GUIDE_STEPS.length}
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-[-0.03em] leading-[1.15] truncate">
                    {currentStep.title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 shrink-0 ${
                  isDarkMode ? 'bg-[#161E35] text-slate-300 hover:text-white' : 'bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100'
                }`}
                title="Close Guide"
                aria-label="Close Guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
              <p className={`font-sans text-xs sm:text-sm leading-[1.55] ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                {currentStep.subtitle}
              </p>

              {/* Inline Mini Visual Preview */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                >
                  {currentStep.renderVisual(isDarkMode)}
                </motion.div>
              </AnimatePresence>

              {/* Step Bullet Details */}
              <div className="space-y-2.5">
                {currentStep.points.map((pt, idx) => (
                  <div
                    key={idx}
                    className={`p-3 sm:p-3.5 rounded-[18px] border flex items-start gap-3 ${
                      isDarkMode ? 'bg-[#161E35]/75 border-white/10' : 'bg-white border-indigo-100 shadow-sm'
                    }`}
                  >
                    <span className={`font-ui w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 bg-gradient-to-tr ${currentStep.accentGradient} text-white`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h4 className={`font-ui font-semibold text-xs sm:text-sm ${isDarkMode ? 'text-white' : 'text-[#0F172A]'}`}>
                        {pt.heading}
                      </h4>
                      <p className={`font-sans text-xs leading-[1.55] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        {pt.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Controls */}
            <div className="px-4 sm:px-6 py-3.5 border-t border-indigo-200/50 dark:border-white/10 flex items-center justify-between gap-2 shrink-0 bg-inherit">
              <div className="flex items-center gap-1.5">
                {GUIDE_STEPS.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    aria-label={`Go to step ${idx + 1}: ${st.title}`}
                    className={`h-2 rounded-full transition-all m3-spring cursor-pointer ${
                      idx === stepIdx
                        ? 'w-6 bg-indigo-600 dark:bg-cyan-400'
                        : isDarkMode
                        ? 'w-2 bg-slate-700 hover:bg-slate-500'
                        : 'w-2 bg-indigo-200 hover:bg-indigo-300'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {!isFirst ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                    className={`font-ui min-h-[42px] px-3.5 py-2 rounded-full text-xs font-semibold border transition-all m3-spring active:scale-95 flex items-center gap-1 cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#161E35] border-white/10 text-slate-200 hover:bg-slate-800'
                        : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A] hover:bg-indigo-100'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className={`font-ui min-h-[42px] px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    Skip
                  </button>
                )}

                {isLast ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="font-ui min-h-[44px] px-5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-md shadow-indigo-500/30 transition-all m3-spring active:scale-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Get Started</span>
                    <Check className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStepIdx((s) => Math.min(GUIDE_STEPS.length - 1, s + 1))}
                    className="font-ui min-h-[44px] px-5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-md shadow-indigo-500/30 transition-all m3-spring active:scale-95 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
