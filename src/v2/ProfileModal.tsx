import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, Zap, Shield, User, LogOut, LogIn, Sparkles, BookOpen, Camera, Search, RefreshCw, Lock, Trash2, AlertTriangle, Loader2, Palette } from 'lucide-react';
import { useAuth, DAILY_CREDITS_QUOTA, CREDIT_COSTS } from '../firebase/authContext';
import { BOARD_THEME_LIST, BOARD_COLOR_STORAGE_KEY, BoardThemeId } from './boardThemes';

interface ProfileModalProps {
  isDarkMode: boolean;
  onClose: () => void;
  classLevel: string;
  setClassLevel: (val: string) => void;
  language: string;
  setLanguage: (val: string) => void;
  onOpenCreditModal?: () => void;
}

export function ProfileModal({ isDarkMode, onClose, classLevel, setClassLevel, language, setLanguage, onOpenCreditModal }: ProfileModalProps) {
  const { currentUser, userProfile, credits, signOutUser, deleteAccount, updateSettings, openAuthModal } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [selectedBoardColor, setSelectedBoardColor] = useState<BoardThemeId>(() => {
    const fromProfile = userProfile?.boardColor;
    if (fromProfile) return fromProfile as BoardThemeId;
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(BOARD_COLOR_STORAGE_KEY);
      if (saved) return saved as BoardThemeId;
    }
    return 'emerald';
  });

  const classes = [...Array(12)].map((_, i) => `Class ${i + 1}`);
  const languages = [
    { id: "English", label: "English" },
    { id: "Telugu", label: "Telugu (తెలుగు)" },
    { id: "Hindi", label: "Hindi (हिंदी)" },
    { id: "Spanish", label: "Spanish (Español)" },
    { id: "French", label: "French" },
    { id: "German", label: "German" },
    { id: "Japanese", label: "Japanese" },
    { id: "Mandarin", label: "Mandarin" }
  ];

  const handleClassChange = async (val: string) => {
    setClassLevel(val);
    if (currentUser) {
      await updateSettings(val, language, selectedBoardColor);
    }
  };

  const handleLanguageChange = async (val: string) => {
    setLanguage(val);
    if (currentUser) {
      await updateSettings(classLevel, val, selectedBoardColor);
    }
  };

  const handleBoardColorChange = async (colorId: BoardThemeId) => {
    setSelectedBoardColor(colorId);
    try {
      localStorage.setItem(BOARD_COLOR_STORAGE_KEY, colorId);
    } catch (e) {}
    if (currentUser) {
      await updateSettings(classLevel, language, colorId);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount();
      setShowDeleteConfirm(false);
      onClose();
    } catch (err: any) {
      console.error("Account deletion failed:", err);
      setDeleteError(err?.message || "Failed to delete account. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const creditPercentage = Math.min(100, Math.max(0, (credits / DAILY_CREDITS_QUOTA) * 100));

  return (
    <>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-[#070B16]/70 backdrop-blur-md z-[130]"
        onClick={onClose}
      />
      <motion.div 
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 26, stiffness: 260 }}
        className={`fixed top-0 right-0 h-[100dvh] w-full max-w-md z-[135] flex flex-col shadow-2xl border-l sm:rounded-l-[32px] overflow-hidden ${
          isDarkMode ? 'bg-[#0F172A] border-indigo-500/30 text-[#F8FAFF]' : 'bg-[#F8FAFF] border-indigo-200/80 text-[#0F172A]'
        }`}
      >
        {/* Header */}
        <div className={`p-4 sm:p-6 flex items-center justify-between border-b shrink-0 ${
          isDarkMode ? 'bg-[#161E35]/70 border-indigo-900/60' : 'bg-[#EEF2FF]/75 border-indigo-200/80'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-cyan-300 flex items-center justify-center font-bold border border-indigo-500/20">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-xl font-extrabold">Student Profile</h3>
              <p className={`font-sans text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {currentUser ? 'Authenticated Account' : 'Guest Preview Mode'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="w-11 h-11 rounded-full flex items-center justify-center m3-spring active:scale-95 transition-all bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white border border-rose-500/20 cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4 sm:gap-6 min-h-0 overscroll-contain">
          
          {/* User Identity Card */}
          <div className={`p-4 rounded-[24px] border flex items-center justify-between gap-2 shrink-0 w-full ${
            isDarkMode ? 'bg-[#161E35] border-indigo-900/70' : 'bg-[#EEF2FF]/70 border-indigo-200/80'
          }`}>
            <div className="flex items-center gap-3 min-w-0">
              {currentUser?.photoURL ? (
                <img src={currentUser.photoURL} alt="Avatar" className="w-11 h-11 rounded-full border-2 border-indigo-400 object-cover shrink-0" />
              ) : (
                <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white font-black text-base shadow-sm shrink-0">
                  {currentUser?.displayName ? currentUser.displayName[0].toUpperCase() : <User className="w-5 h-5" />}
                </div>
              )}
              <div className="flex flex-col min-w-0">
                <span className="font-display font-bold text-sm leading-tight truncate">
                  {currentUser ? (currentUser.displayName || 'Student User') : 'Guest Explorer'}
                </span>
                <span className={`font-sans text-xs truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {currentUser ? currentUser.email : 'Preview Only (No Quota)'}
                </span>
              </div>
            </div>

            {currentUser ? (
              <div className="flex flex-col gap-1.5 shrink-0 items-end">
                <button
                  onClick={signOutUser}
                  className={`font-ui min-h-[40px] px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 m3-spring active:scale-95 transition-all shadow-sm cursor-pointer ${
                    isDarkMode 
                      ? 'border-indigo-800/70 bg-[#0F172A] text-slate-200 hover:bg-indigo-900/40 hover:text-white' 
                      : 'border-indigo-200 bg-white text-[#0F172A] hover:bg-indigo-50'
                  }`}
                  title="Log Out"
                >
                  <LogOut className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Log Out</span>
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className={`font-ui min-h-[36px] px-3 py-1 rounded-full border text-[11px] font-semibold flex items-center gap-1.5 m3-spring active:scale-95 transition-all shadow-sm cursor-pointer ${
                    isDarkMode 
                      ? 'border-red-500/30 bg-red-950/25 text-red-400 hover:bg-red-500/20' 
                      : 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                  }`}
                  title="Delete Account"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                  <span>Delete Account</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  onClose();
                  openAuthModal("Sign in to unlock AI features & 100 free daily credits.");
                }}
                className="font-ui min-h-[44px] px-4 py-2 bg-[#0F172A] dark:bg-indigo-600 hover:bg-indigo-600 text-white rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-sm m3-spring active:scale-95 transition-all cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>

          {/* High-Cost Credit Quota Counter Card with Neural Glow */}
          <div 
            data-testid="remaining-daily-credits-box"
            className={`p-4 sm:p-5 rounded-[24px] border relative shrink-0 w-full overflow-hidden transition-colors shadow-sm ${
              isDarkMode 
                ? 'bg-gradient-to-br from-[#161E35] via-[#0F172A] to-indigo-950/60 border-indigo-500/40 shadow-[0_0_25px_rgba(79,70,229,0.18)]' 
                : 'bg-gradient-to-br from-[#EEF2FF] via-[#F8FAFF] to-[#F1F5F9] border-indigo-200 shadow-sm'
            }`}
          >
            <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-gradient-to-tr from-cyan-400/20 to-violet-500/20 blur-2xl animate-neural-breathe" />

            <div className="relative z-10 flex items-center justify-between gap-2 mb-2 flex-wrap sm:flex-nowrap">
              <span className={`font-ui text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 min-w-0 ${
                isDarkMode ? 'text-cyan-300' : 'text-indigo-700'
              }`}>
                <Zap className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
                <span className="truncate">Remaining Daily Credits</span>
              </span>
              <span className={`text-xs font-ui tabular-nums font-bold px-2.5 py-0.5 rounded-full shrink-0 shadow-sm ${
                credits >= 50 
                  ? (isDarkMode ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-emerald-100 text-emerald-800 border border-emerald-300') 
                  : credits >= 25 
                  ? (isDarkMode ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-amber-100 text-amber-800 border border-amber-300') 
                  : (isDarkMode ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-red-100 text-red-800 border border-red-300')
              }`}>
                {credits} / {DAILY_CREDITS_QUOTA}
              </span>
            </div>

            <div className="relative z-10 flex items-baseline gap-2 mb-2.5">
              <span className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-1 ${
                isDarkMode ? 'text-amber-400' : 'text-amber-500'
              }`}>
                <Zap className="w-5 h-5 sm:w-6 sm:h-6 fill-current shrink-0" />
                <span>{credits}</span>
              </span>
              <span className={`font-sans text-xs sm:text-sm font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                / {DAILY_CREDITS_QUOTA} Credits Available
              </span>
            </div>

            {/* Progress Bar */}
            <div className="relative z-10 w-full h-2.5 rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden mb-3 shrink-0">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  credits >= 50 ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' :
                  credits >= 25 ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                }`}
                style={{ width: `${creditPercentage}%` }}
              />
            </div>

            {/* Smartlink Top Up Action Button */}
            {onOpenCreditModal && (
              <button
                onClick={() => {
                  onClose();
                  onOpenCreditModal();
                }}
                className={`font-ui relative z-10 min-h-[48px] w-full py-3 px-4 mb-3 rounded-full font-bold text-xs flex items-center justify-center gap-2 shadow-md m3-spring active:scale-95 transition-all cursor-pointer shrink-0 ${
                  !currentUser
                    ? 'bg-[#0F172A] dark:bg-indigo-600 hover:bg-indigo-600 text-white'
                    : credits > 50
                    ? isDarkMode
                      ? 'bg-[#0F172A] text-slate-400 border border-indigo-900/60 hover:bg-slate-800'
                      : 'bg-white text-slate-500 border border-indigo-200 hover:bg-slate-50'
                    : 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 shadow-amber-500/20'
                }`}
              >
                {!currentUser ? (
                  <>
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>Sign In to Top Up Credits</span>
                  </>
                ) : credits > 50 ? (
                  <>
                    <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Max 100 Credits Reached</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 fill-slate-950 shrink-0" />
                    <span>⚡ Top Up +50 Free Credits</span>
                  </>
                )}
              </button>
            )}

            {/* Usage Cost Rules Breakdown */}
            <div className="relative z-10 flex flex-col gap-1.5 pt-2.5 border-t border-indigo-200/70 dark:border-slate-700/50 text-xs shrink-0">
              <div className="flex items-center justify-between py-0.5 gap-2 min-w-0">
                <span className="font-sans flex items-center gap-1.5 text-slate-700 dark:text-slate-300 min-w-0 truncate text-[11px] sm:text-xs font-medium">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>Interactive Lesson</span>
                </span>
                <span className="font-bold font-ui tabular-nums text-amber-600 dark:text-amber-300 text-[11px] sm:text-xs shrink-0 text-right">50 Credits (Max 2/day)</span>
              </div>
              <div className="flex items-center justify-between py-0.5 gap-2 min-w-0">
                <span className="font-sans flex items-center gap-1.5 text-slate-700 dark:text-slate-300 min-w-0 truncate text-[11px] sm:text-xs font-medium">
                  <Camera className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Magic Lens Scan</span>
                </span>
                <span className="font-bold font-ui tabular-nums text-amber-600 dark:text-amber-300 text-[11px] sm:text-xs shrink-0 text-right">25 Credits (Max 4/day)</span>
              </div>
              <div className="flex items-center justify-between py-0.5 gap-2 min-w-0">
                <span className="font-sans flex items-center gap-1.5 text-slate-700 dark:text-slate-300 min-w-0 truncate text-[11px] sm:text-xs font-medium">
                  <Search className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                  <span>AI Chalkboard Search</span>
                </span>
                <span className="font-bold font-ui tabular-nums text-amber-600 dark:text-amber-300 text-[11px] sm:text-xs shrink-0 text-right">10 Credits (Max 10/day)</span>
              </div>
              <div className="font-sans mt-1 flex items-center gap-1 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">
                <RefreshCw className="w-3 h-3 text-indigo-500 shrink-0" />
                <span>Refreshes daily at 00:00 UTC (Non-rollover)</span>
              </div>
            </div>
          </div>
          
          {/* Class / Grade Selection */}
          <section className="shrink-0 w-full">
            <h4 className={`font-ui text-xs font-bold uppercase tracking-wider mb-2.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Target Class / Grade
            </h4>
            <select
              value={classLevel}
              onChange={e => handleClassChange(e.target.value)}
              className={`font-sans min-h-[48px] w-full p-3.5 rounded-[20px] border font-semibold text-sm appearance-none transition-all ${
                isDarkMode ? 'bg-[#161E35] border-indigo-900/70 text-slate-200 focus:border-cyan-400' : 'bg-[#EEF2FF]/70 border-indigo-200 text-[#0F172A] focus:border-indigo-500'
              }`}
            >
              {classes.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </section>

          {/* Preferred Language Selection */}
          <section className="shrink-0 w-full">
            <h4 className={`font-ui text-xs font-bold uppercase tracking-wider mb-2.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Lesson Language
            </h4>
            <select
              value={language}
              onChange={e => handleLanguageChange(e.target.value)}
              className={`font-sans min-h-[48px] w-full p-3.5 rounded-[20px] border font-semibold text-sm appearance-none transition-all ${
                isDarkMode ? 'bg-[#161E35] border-indigo-900/70 text-slate-200 focus:border-cyan-400' : 'bg-[#EEF2FF]/70 border-indigo-200 text-[#0F172A] focus:border-indigo-500'
              }`}
            >
              {languages.map(lang => (
                <option key={lang.id} value={lang.id}>{lang.label}</option>
              ))}
            </select>
          </section>

          {/* Lesson Board Color Picker */}
          <section className="shrink-0 w-full">
            <div className="flex items-center justify-between mb-2.5">
              <h4 className={`font-ui text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                <Palette className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400" />
                <span>Lesson Board Color</span>
              </h4>
              <span className={`font-ui text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                isDarkMode ? 'bg-indigo-950/70 text-cyan-300 border border-indigo-700/50' : 'bg-[#EEF2FF] text-indigo-700 border border-indigo-200'
              }`}>
                Auto-adjusts fonts & diagrams
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {BOARD_THEME_LIST.map((theme) => {
                const isSelected = selectedBoardColor === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleBoardColorChange(theme.id)}
                    className={`m3-morph-chip p-2.5 border text-left flex items-center gap-2.5 transition-all m3-spring active:scale-95 cursor-pointer ${
                      isSelected
                        ? isDarkMode
                          ? 'bg-indigo-600/25 border-cyan-400 ring-2 ring-cyan-400/30 text-white'
                          : 'bg-[#EEF2FF] border-indigo-600 ring-2 ring-indigo-500/20 text-[#0F172A]'
                        : isDarkMode
                        ? 'bg-[#161E35]/80 border-indigo-900/60 text-slate-300 hover:border-indigo-500/50'
                        : 'bg-white border-indigo-200/80 text-[#0F172A] hover:bg-[#EEF2FF]/60'
                    }`}
                  >
                    <div
                      className="w-9 h-9 rounded-[12px] border border-black/15 dark:border-white/15 shrink-0 flex items-center justify-center shadow-inner relative overflow-hidden"
                      style={{ backgroundColor: theme.swatchBg }}
                    >
                      <span
                        className="w-4 h-1.5 rounded-full"
                        style={{ backgroundColor: theme.swatchAccent }}
                      />
                      {isSelected && (
                        <div className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-ui text-xs font-bold leading-tight truncate">{theme.name}</div>
                      <div className={`font-sans text-[10px] leading-tight truncate mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        {theme.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          
        </div>

        {/* Footer */}
        <div className={`p-4 sm:p-6 border-t shrink-0 ${isDarkMode ? 'border-indigo-900/60 bg-[#161E35]/40' : 'border-indigo-200/80 bg-[#EEF2FF]/40'}`}>
          <button 
            onClick={onClose}
            className="font-ui min-h-[50px] w-full py-3.5 bg-[#0F172A] dark:bg-gradient-to-r dark:from-indigo-600 dark:to-cyan-500 hover:bg-indigo-700 text-white font-semibold rounded-full m3-spring active:scale-95 transition-all shadow-lg flex justify-center items-center gap-2 text-sm cursor-pointer"
          >
            Save & Continue <Check className="w-4 h-4" />
          </button>
        </div>
      </motion.div>

      {/* Delete Account Confirmation Modal / Alert */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isDeleting && setShowDeleteConfirm(false)}
              className="fixed inset-0 bg-[#070B16]/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className={`relative w-full max-w-sm rounded-[28px] sm:rounded-[32px] p-6 shadow-2xl border flex flex-col z-10 ${
                isDarkMode 
                  ? 'bg-[#0F172A] border-red-500/35 text-[#F8FAFF] shadow-[0_0_50px_rgba(239,68,68,0.2)]' 
                  : 'bg-[#F8FAFF] border-red-200 text-[#0F172A] shadow-2xl'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mb-3.5 mx-auto border border-red-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-extrabold text-center mb-2">Delete Account?</h3>
              
              <div className="font-ui p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-semibold text-center leading-relaxed mb-3">
                Deleting account deletes all your saved content permanently.
              </div>

              <p className={`font-sans text-xs text-center leading-[1.6] mb-5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                All your saved interactive lessons, Magic Lens problem scans, chalkboard notes, and credit quota will be erased immediately. This action cannot be reversed.
              </p>

              {deleteError && (
                <div className="font-sans p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-500 text-xs font-medium mb-4">
                  {deleteError}
                </div>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setShowDeleteConfirm(false)}
                  className={`font-ui min-h-[48px] flex-1 py-2.5 px-4 rounded-full font-semibold text-xs border m3-spring active:scale-95 transition-all cursor-pointer ${
                    isDarkMode 
                      ? 'border-slate-700 bg-[#161E35] text-slate-300 hover:bg-slate-700 hover:text-white' 
                      : 'border-indigo-200 bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleDeleteAccount}
                  className="font-ui min-h-[48px] flex-1 py-2.5 px-4 rounded-full font-bold text-xs bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/25 m3-spring active:scale-95 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Account</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
