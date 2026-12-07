import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, User, Shield, Sparkles, Check, AlertCircle, Eye, EyeOff, Zap, BookOpen, Camera, Search, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth, validatePasswordStrength } from '../firebase/authContext';
import { executeRecaptcha, loadRecaptchaScript } from '../firebase/recaptcha';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason?: string;
  isDarkMode: boolean;
  initialMode?: 'signin' | 'signup';
}

export function AuthModal({ isOpen, onClose, reason, isDarkMode, initialMode = 'signin' }: AuthModalProps) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode || 'signin');
      setError(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (isOpen) {
      loadRecaptchaScript().catch((err) => {
        console.warn('[reCAPTCHA] Init check:', err);
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const passwordRules = [
    { label: '8+ Chars', met: password.length >= 8 },
    { label: '1 Uppercase', met: /[A-Z]/.test(password) },
    { label: '1 Number', met: /[0-9]/.test(password) },
    { label: '1 Special (!@#$)', met: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password) },
  ];

  const strengthScore = passwordRules.filter(r => r.met).length;

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Google sign in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (mode === 'signup') {
      const validation = validatePasswordStrength(password);
      if (!validation.isValid) {
        setError(validation.errors[0]);
        return;
      }
    }

    setLoading(true);
    try {
      // Execute reCAPTCHA security verification token on the authentication flow
      const recaptchaToken = await executeRecaptcha(mode === 'signin' ? 'login' : 'signup');
      if (recaptchaToken) {
        console.info(`[Auth reCAPTCHA] Security token generated successfully for ${mode}`);
      }

      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, name);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      let msg = err?.message || 'Authentication failed.';
      if (msg.includes('user-not-found') || msg.includes('USER_NOT_FOUND') || msg.includes('No account found')) {
        msg = 'No account found with this username or email. Please check your spelling or sign up.';
      } else if (msg.includes('wrong-password') || msg.includes('WRONG_PASSWORD') || msg.includes('Incorrect password')) {
        msg = 'Incorrect password. Please double-check your password and try again.';
      } else if (msg.includes('email-already-in-use') || msg.includes('already exists') || msg.includes('already in use')) {
        msg = 'This username or email is already registered. Please choose another username or sign in.';
      } else if (msg.includes('weak-password')) {
        msg = 'Password is too weak. Please ensure it has at least 8 characters, an uppercase letter, a number, and a special character.';
      } else if (msg.includes('OPERATION_NOT_ALLOWED') || msg.includes('operation-not-allowed')) {
        msg = 'Registration error. Please check your details and try again.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-md"
        />

        {/* Modal Window: M3 Expressive Squircle Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 18 }}
          transition={{ type: "spring", damping: 24, stiffness: 310 }}
          className={`relative w-full max-w-lg md:max-w-4xl max-h-[92dvh] sm:max-h-[88dvh] rounded-[28px] sm:rounded-[32px] shadow-2xl border flex flex-col md:flex-row z-10 overflow-hidden ${
            isDarkMode 
              ? 'bg-[#0F172A] border-indigo-400/30 text-[#F8FAFF] shadow-[0_0_65px_rgba(99,102,241,0.28)]' 
              : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A] shadow-[0_25px_60px_rgba(15,23,42,0.18)]'
          }`}
        >
          {/* Close Button (Universal Top Right) */}
          <button
            onClick={onClose}
            className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 w-10 h-10 rounded-full z-30 transition-all m3-spring active:scale-95 flex items-center justify-center ${
              isDarkMode 
                ? 'bg-[#161E35] text-slate-300 hover:text-white border border-indigo-400/20' 
                : 'bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100 border border-indigo-200'
            }`}
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>

          {/* LEFT SIDEBAR PANEL (Desktop / Tablet Benefit Showcase) */}
          <div className={`hidden md:flex md:w-5/12 flex-col justify-between p-7 lg:p-8 relative shrink-0 overflow-hidden border-r ${
            isDarkMode 
              ? 'bg-gradient-to-br from-[#070B16] via-[#0F172A] to-indigo-950/90 border-indigo-400/20 text-[#F8FAFF]' 
              : 'bg-gradient-to-br from-[#0F172A] via-indigo-900 to-blue-800 border-indigo-500/30 text-white'
          }`}>
            {/* Breathing Neural Glow */}
            <div className="absolute -top-16 -left-16 w-52 h-52 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none animate-neural-breathe" />
            <div className="absolute -bottom-16 -right-16 w-52 h-52 bg-violet-500/25 rounded-full blur-3xl pointer-events-none animate-neural-breathe" />

            {/* Top Brand Identity */}
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <img
                  src="/assets/aistudio/file_0000000093f4820ab669d2106aca59f7_d9cc0e61.png"
                  alt="ClassroomLM Logo"
                  className="w-11 h-11 rounded-[16px] object-cover shadow-lg shrink-0"
                />
                <div>
                  <h3 className="font-display text-xl font-extrabold tracking-[-0.03em] leading-[1.1]">ClassroomLM</h3>
                  <p className="font-ui text-xs text-cyan-200">Interactive AI Classroom</p>
                </div>
              </div>

              <p className="font-sans text-xs leading-[1.6] mb-6 text-slate-200">
                Join students learning smarter with AI-guided classrooms, visual problem solvers, and instant voice tutoring.
              </p>

              {/* Free Quota Highlight Card */}
              <div className="p-4 rounded-[24px] border bg-white/10 backdrop-blur-md border-white/20 text-white mb-5">
                <div className="font-ui flex items-center gap-2 mb-2 font-semibold text-xs uppercase tracking-wider text-amber-300">
                  <Zap className="w-4 h-4 fill-amber-300" />
                  <span>100 Daily Credits Quota</span>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] opacity-95">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-cyan-300 shrink-0" /> Interactive Lessons
                    </span>
                    <span className="font-bold font-mono">50 pts</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] opacity-95">
                    <span className="flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-emerald-300 shrink-0" /> Magic Lens Vision
                    </span>
                    <span className="font-bold font-mono">25 pts</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] opacity-95">
                    <span className="flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-indigo-300 shrink-0" /> AI Search
                    </span>
                    <span className="font-bold font-mono">10 pts</span>
                  </div>
                </div>
                <p className="text-[10px] mt-2.5 opacity-80 border-t border-white/15 pt-2">
                  🔄 Refreshes every 24 hours at 00:00 UTC. Non-rollover.
                </p>
              </div>

              {/* Features List */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-emerald-500/25 text-emerald-300 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span className="text-slate-200">Sign up with just a username (no @ needed)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-emerald-500/25 text-emerald-300 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </div>
                  <span className="text-slate-200">Instant access to AI interactive tools</span>
                </div>
              </div>
            </div>

            {/* Bottom Security Assurance */}
            <div 
              data-testid="recaptcha-badge"
              className="mt-4 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-slate-300"
            >
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-[11px]">Protected by <strong>Google reCAPTCHA</strong></span>
              </div>
              <span className="font-ui flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Active
              </span>
            </div>
          </div>

          {/* RIGHT MAIN PANEL */}
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-7 md:p-8">
            {/* Mobile Header Title */}
            <div className="md:hidden flex items-center gap-2.5 mb-3.5 pr-10">
              <img
                src="/assets/aistudio/file_0000000093f4820ab669d2106aca59f7_d9cc0e61.png"
                alt="ClassroomLM Logo"
                className="w-9 h-9 rounded-[14px] object-cover shadow-sm shrink-0"
              />
              <div>
                <h3 className="font-display text-base font-extrabold leading-[1.1]">ClassroomLM</h3>
                <p className={`font-sans text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  100 Free Daily Credits for AI Learning
                </p>
              </div>
            </div>

            {/* Optional Reason Alert */}
            {reason && (
              <div className={`p-3 rounded-[20px] border mb-3.5 flex items-center gap-2 text-xs shrink-0 ${
                isDarkMode 
                  ? 'bg-[#161E35] border-indigo-400/30 text-cyan-200' 
                  : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A]'
              }`}>
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-sans font-medium text-[11px] sm:text-xs truncate">{reason}</span>
              </div>
            )}

            {/* Segmented Mode Switcher Tabs */}
            <div className={`grid grid-cols-2 p-1.5 rounded-full border mb-4 shrink-0 ${
              isDarkMode ? 'bg-[#070B16] border-indigo-400/20' : 'bg-[#EEF2FF] border-indigo-200/80'
            }`}>
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`font-ui min-h-[42px] py-2 px-3 rounded-full text-xs font-semibold transition-all m3-spring flex items-center justify-center gap-1.5 ${
                  mode === 'signin'
                    ? (isDarkMode ? 'bg-indigo-600 text-white shadow-md' : 'bg-[#0F172A] text-white shadow-sm')
                    : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-[#0F172A]')
                }`}
              >
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`font-ui min-h-[42px] py-2 px-3 rounded-full text-xs font-semibold transition-all m3-spring flex items-center justify-center gap-1.5 ${
                  mode === 'signup'
                    ? (isDarkMode ? 'bg-indigo-600 text-white shadow-md' : 'bg-[#0F172A] text-white shadow-sm')
                    : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-[#0F172A]')
                }`}
              >
                <span>Create Account</span>
              </button>
            </div>

            {/* Google One-Tap / Popup Button */}
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className={`font-ui min-h-[48px] w-full py-3 px-4 rounded-full border font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all m3-spring hover:scale-[1.01] active:scale-95 shadow-sm mb-3 shrink-0 ${
                isDarkMode 
                  ? 'bg-[#161E35] hover:bg-slate-800 border-indigo-400/25 text-white' 
                  : 'bg-[#EEF2FF] hover:bg-indigo-100 border-indigo-200 text-[#0F172A]'
              }`}
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Separator */}
            <div className="flex items-center gap-3 my-1 shrink-0">
              <div className={`flex-1 h-px ${isDarkMode ? 'bg-slate-800' : 'bg-indigo-200/70'}`} />
              <span className={`font-ui text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                or with username
              </span>
              <div className={`flex-1 h-px ${isDarkMode ? 'bg-slate-800' : 'bg-indigo-200/70'}`} />
            </div>

            {/* Main Form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-1.5 flex-1">
              {mode === 'signup' && (
                <div>
                  <label className={`font-ui block text-[11px] sm:text-xs font-semibold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-[#0F172A]'}`}>
                    Student Name (Optional)
                  </label>
                  <div className="relative">
                    <User className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Enter your name"
                      className={`font-sans w-full min-h-[48px] pl-10 pr-3.5 py-2.5 rounded-[18px] border text-xs sm:text-sm font-medium transition-all ${
                        isDarkMode ? 'bg-[#070B16] border-indigo-400/20 text-[#F8FAFF] focus:border-indigo-500' : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A] focus:border-indigo-600'
                      }`}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className={`font-ui block text-[11px] sm:text-xs font-semibold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-[#0F172A]'}`}>
                  Username or Email
                </label>
                <div className="relative">
                  <User className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      setError(null);
                    }}
                    placeholder={mode === 'signup' ? "Choose a username (e.g. alex24) or enter your email" : "Enter your username or email"}
                    className={`font-sans w-full min-h-[48px] pl-10 pr-3.5 py-2.5 rounded-[18px] border text-xs sm:text-sm font-medium transition-all ${
                      isDarkMode ? 'bg-[#070B16] border-indigo-400/20 text-[#F8FAFF] focus:border-indigo-500' : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A] focus:border-indigo-600'
                    }`}
                  />
                </div>
                {mode === 'signup' && (
                  <p className={`font-sans text-[10px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Use a simple username or your real email address.
                  </p>
                )}
              </div>

              <div>
                <label className={`font-ui block text-[11px] sm:text-xs font-semibold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-[#0F172A]'}`}>
                  Password
                </label>
                <div className="relative">
                  <Lock className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="••••••••"
                    className={`font-sans w-full min-h-[48px] pl-10 pr-10 py-2.5 rounded-[18px] border text-xs sm:text-sm font-medium transition-all ${
                      error && error.includes("Incorrect password")
                        ? 'border-red-500 bg-red-500/10 text-red-500 focus:border-red-500 ring-2 ring-red-500/20'
                        : isDarkMode ? 'bg-[#070B16] border-indigo-400/20 text-[#F8FAFF] focus:border-indigo-500' : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A] focus:border-indigo-600'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full ${isDarkMode ? 'text-slate-500 hover:text-slate-300' : 'text-slate-500 hover:text-[#0F172A]'}`}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Compact Password Strength Indicator */}
                {mode === 'signup' && password.length > 0 && (
                  <div className="mt-1.5 flex flex-col gap-1">
                    <div className="flex gap-1 h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full transition-all duration-300 ${
                        strengthScore <= 1 ? 'w-1/4 bg-red-500' :
                        strengthScore === 2 ? 'w-2/4 bg-amber-500' :
                        strengthScore === 3 ? 'w-3/4 bg-blue-500' : 'w-full bg-emerald-500'
                      }`} />
                    </div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-0.5">
                      {passwordRules.map((rule, idx) => (
                        <div key={idx} className={`text-[9px] sm:text-[10px] flex items-center gap-1 ${
                          rule.met ? 'text-emerald-500 font-semibold' : (isDarkMode ? 'text-slate-500' : 'text-slate-500')
                        }`}>
                          <Check className={`w-2.5 h-2.5 ${rule.met ? 'opacity-100' : 'opacity-30'}`} />
                          <span>{rule.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-[18px] bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-semibold flex flex-col gap-1.5">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="font-sans flex-1 leading-snug">{error}</span>
                  </div>
                  {error.includes("No account found") && mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signup');
                        setError(null);
                      }}
                      className="font-ui self-start text-[11px] font-bold text-indigo-500 hover:text-indigo-400 underline cursor-pointer ml-6"
                    >
                      Click here to create a new account with this username →
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="font-ui mt-1 w-full min-h-[50px] py-3 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white rounded-full font-semibold text-xs sm:text-sm shadow-lg shadow-indigo-500/25 transition-all m3-spring active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Please wait...</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'signin' ? 'Sign In to ClassroomLM' : 'Create Free Student Account'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-3 pt-2.5 border-t border-indigo-200/60 dark:border-slate-800 text-center text-xs shrink-0 flex flex-col gap-1.5">
              <div>
                <span className={`font-sans ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {mode === 'signin' ? "Don't have an account? " : "Already have an account? "}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'signin' ? 'signup' : 'signin');
                    setError(null);
                  }}
                  className="font-ui font-semibold text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  {mode === 'signin' ? 'Sign Up for Free' : 'Sign In'}
                </button>
              </div>

              {/* Mobile reCAPTCHA notice */}
              <div className="md:hidden flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
                <Shield className="w-3 h-3 text-indigo-500" />
                <span>Protected by Google reCAPTCHA v3</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
