import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, Sparkles, Maximize2, Minimize2, Wand2, Trash2, Bookmark, Check, Camera, Image as ImageIcon } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useAuth, CREDIT_COSTS } from '../firebase/authContext';
import { getFreeAISearchesRemaining, useFreeAISearch, FREE_SEARCHES_EVENT } from '../utils/freePasses';
import { SmartCalculator } from './SmartCalculator';
import { CameraCapture } from './CameraCapture';
import { MagicLensCrop } from './MagicLensCrop';
import { MermaidDiagram } from './MermaidDiagram';
import { AnswerSizeSlider, type AnswerSize } from './AnswerSizeSlider';

interface ClassroomToolsContextValue {
  isAnyToolModalOpen: boolean;
  freeSearchesRemaining: number;
  openCalculator: () => void;
  openSearch: (initialQuery?: string) => void;
  openSearchResult: (query: string, result: string) => void;
  openMagicCamera: () => void;
  openMagicUpload: () => void;
  openMagicChoice: () => void;
  openMagicResult: (result: string) => void;
}

const ClassroomToolsContext = createContext<ClassroomToolsContextValue | null>(null);

export function useClassroomTools() {
  const ctx = useContext(ClassroomToolsContext);
  if (!ctx) {
    throw new Error('useClassroomTools must be used within ClassroomToolsProvider');
  }
  return ctx;
}

interface ClassroomToolsProviderProps {
  children: React.ReactNode;
  isDarkMode: boolean;
  onSaveMagicLens?: (result: string, prompt?: string) => void;
  onSaveSearch?: (query: string, result: string) => void;
}

export function ClassroomToolsProvider({
  children,
  isDarkMode,
  onSaveMagicLens,
  onSaveSearch,
}: ClassroomToolsProviderProps) {
  const { currentUser, deductCredits, getIdToken, openAuthModal } = useAuth();

  // Calculator State
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  // AI Search State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAnswerSize, setSearchAnswerSize] = useState<AnswerSize>('medium');
  const [searchState, setSearchState] = useState<'idle' | 'generating' | 'result'>('idle');
  const [searchResult, setSearchResult] = useState('');
  const [isSearchFullScreen, setIsSearchFullScreen] = useState(false);
  const [freeSearchesRemaining, setFreeSearchesRemaining] = useState<number>(() => getFreeAISearchesRemaining());

  // Magic Lens State
  const [isMagicPickerOpen, setIsMagicPickerOpen] = useState(false);
  const [magicLensState, setMagicLensState] = useState<'idle' | 'camera' | 'crop' | 'processing' | 'result'>('idle');
  const [magicAnswerSize, setMagicAnswerSize] = useState<AnswerSize>('medium');
  const [magicResult, setMagicResult] = useState('');
  const [magicPrompt, setMagicPrompt] = useState('');
  const [isMagicSaved, setIsMagicSaved] = useState(false);
  const [magicLensImage, setMagicLensImage] = useState<string | null>(null);
  const [isMagicFullScreen, setIsMagicFullScreen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleUpdate = () => setFreeSearchesRemaining(getFreeAISearchesRemaining());
    window.addEventListener(FREE_SEARCHES_EVENT, handleUpdate);
    window.addEventListener('focus', handleUpdate);
    return () => {
      window.removeEventListener(FREE_SEARCHES_EVENT, handleUpdate);
      window.removeEventListener('focus', handleUpdate);
    };
  }, []);

  const openCalculator = useCallback(() => {
    setIsCalculatorOpen(true);
  }, []);

  const openSearch = useCallback((initialQuery?: string) => {
    if (!currentUser) {
      openAuthModal('Sign in required to use AI Search.');
      return;
    }
    if (initialQuery) setSearchQuery(initialQuery);
    setSearchState('idle');
    setIsSearchOpen(true);
  }, [currentUser, openAuthModal]);

  const openSearchResult = useCallback((query: string, result: string) => {
    setSearchQuery(query || 'AI Search');
    setSearchResult(result || '');
    setSearchState('result');
    setIsSearchOpen(true);
  }, []);

  const openMagicCamera = useCallback(() => {
    if (!currentUser) {
      openAuthModal('Sign in required to use Magic Lens visual problem solver.');
      return;
    }
    setIsMagicPickerOpen(false);
    setMagicLensState('camera');
  }, [currentUser, openAuthModal]);

  const openMagicUpload = useCallback(() => {
    if (!currentUser) {
      openAuthModal('Sign in required to use Magic Lens visual problem solver.');
      return;
    }
    setIsMagicPickerOpen(false);
    fileInputRef.current?.click();
  }, [currentUser, openAuthModal]);

  const openMagicChoice = useCallback(() => {
    if (!currentUser) {
      openAuthModal('Sign in required to use Magic Lens visual problem solver.');
      return;
    }
    setIsMagicPickerOpen(true);
  }, [currentUser, openAuthModal]);

  const openMagicResult = useCallback((result: string) => {
    setMagicResult(result || '');
    setMagicLensState('result');
  }, []);

  const handleImageSelect = (dataUrl: string) => {
    setMagicLensImage(dataUrl);
    setMagicLensState('crop');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!currentUser) {
      openAuthModal('Sign in required to use Magic Lens visual problem solver.');
      return;
    }
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          handleImageSelect(ev.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    if (!currentUser) {
      openAuthModal('Sign in required to use AI Search.');
      return;
    }

    const freeSearchesLeft = getFreeAISearchesRemaining();
    if (freeSearchesLeft > 0) {
      useFreeAISearch();
      setFreeSearchesRemaining(getFreeAISearchesRemaining());
    } else {
      const creditRes = await deductCredits(CREDIT_COSTS.AI_SEARCH, 'AI Search');
      if (!creditRes.success) {
        setSearchResult(creditRes.error || 'Insufficient credits. AI Search requires 10 credits. Your 100 credits will refresh tomorrow at 00:00 UTC.');
        setSearchState('result');
        return;
      }
    }

    const queryToSave = searchQuery.trim();
    if (onSaveSearch) {
      onSaveSearch(queryToSave, 'Searching and synthesizing comprehensive educational solutions...');
    }

    setSearchState('generating');
    try {
      const token = await getIdToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch('/api/search', {
        method: 'POST',
        headers,
        body: JSON.stringify({ query: queryToSave, answerSize: searchAnswerSize }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Search failed');
      }

      setSearchResult(data.result);
      setSearchState('result');

      if (onSaveSearch) {
        onSaveSearch(queryToSave, data.result);
      }
    } catch (err: any) {
      console.error(err);
      setSearchResult(`Error: ${err.message || 'Failed to generate search results.'}`);
      setSearchState('result');
    }
  };

  const processImage = async (dataUrl: string, prompt: string, selectedAnswerSize?: AnswerSize) => {
    if (!currentUser) {
      openAuthModal('Sign in required to use Magic Lens visual problem solver.');
      return;
    }

    const creditRes = await deductCredits(CREDIT_COSTS.MAGIC_LENS, 'Magic Lens');
    if (!creditRes.success) {
      setMagicResult(creditRes.error || 'Insufficient credits. Magic Lens requires 25 credits. Your 100 credits will refresh tomorrow at 00:00 UTC.');
      setMagicLensState('result');
      return;
    }

    const effectivePrompt = prompt && prompt.trim() ? prompt.trim() : 'Magic Lens Visual Question';
    const effectiveAnswerSize = selectedAnswerSize || magicAnswerSize || 'medium';
    setMagicLensState('processing');
    setMagicPrompt(effectivePrompt);
    setIsMagicSaved(true);

    if (onSaveMagicLens) {
      onSaveMagicLens('Analyzing visual document and generating step-by-step solution...', effectivePrompt);
    }

    try {
      const token = await getIdToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch('/api/analyze-image', {
        method: 'POST',
        headers,
        body: JSON.stringify({ imageBase64: dataUrl, prompt, answerSize: effectiveAnswerSize }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to analyze image');
      setMagicResult(data.analysis);
      setMagicLensState('result');
      setIsMagicSaved(true);

      if (onSaveMagicLens) {
        onSaveMagicLens(data.analysis, effectivePrompt);
      }
    } catch (err: any) {
      console.error(err);
      setMagicResult(`Error: ${err.message || 'Failed to analyze image'}`);
      setMagicLensState('result');
    }
  };

  const isAnyToolModalOpen = isSearchOpen || isCalculatorOpen || magicLensState !== 'idle' || isMagicPickerOpen;

  return (
    <ClassroomToolsContext.Provider
      value={{
        isAnyToolModalOpen,
        freeSearchesRemaining,
        openCalculator,
        openSearch,
        openSearchResult,
        openMagicCamera,
        openMagicUpload,
        openMagicChoice,
        openMagicResult,
      }}
    >
      {children}

      {/* Hidden File Input for Magic Lens Device Photo Upload */}
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />

      {/* Smart Student Calculator (Free of credits, session-only) */}
      <SmartCalculator
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
        isDarkMode={isDarkMode}
      />

      {/* Magic Lens Camera vs Gallery Choice Modal (for Floating Classroom Toolbar) */}
      <AnimatePresence>
        {isMagicPickerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMagicPickerOpen(false)}
            className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.92, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 16 }}
              transition={{ type: 'spring', damping: 24, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-[28px] p-6 border relative overflow-hidden shadow-2xl ${
                isDarkMode
                  ? 'bg-[#0F172A] border-indigo-400/30 text-[#F8FAFF]'
                  : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A]'
              }`}
            >
              <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-gradient-to-br from-cyan-400/25 via-indigo-500/25 to-violet-500/25 blur-3xl pointer-events-none animate-neural-breathe" />

              <div className="flex items-center justify-between mb-4 relative z-10">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-[16px] bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md">
                    <Wand2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-lg leading-[1.1]">Magic Lens</h3>
                    <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Visual AI Problem Solver · 25⚡</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMagicPickerOpen(false)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 ${
                    isDarkMode ? 'bg-[#161E35] text-slate-300 hover:text-white' : 'bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100'
                  }`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 relative z-10">
                <button
                  type="button"
                  onClick={openMagicCamera}
                  className={`min-h-[56px] w-full p-4 m3-squircle-card border flex items-center gap-3.5 text-left transition-all active:scale-[0.98] ${
                    isDarkMode
                      ? 'bg-[#161E35] hover:bg-indigo-950/70 border-indigo-400/25 text-white'
                      : 'bg-[#EEF2FF] hover:bg-indigo-100 border-indigo-200 text-[#0F172A]'
                  }`}
                >
                  <div className="w-11 h-11 rounded-[16px] bg-gradient-to-tr from-blue-600 to-cyan-500 text-white flex items-center justify-center shrink-0 shadow-md">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-ui font-semibold text-sm">Open Camera</div>
                    <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>HDR Tap-to-Focus Scanner</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={openMagicUpload}
                  className={`min-h-[56px] w-full p-4 m3-squircle-card border flex items-center gap-3.5 text-left transition-all active:scale-[0.98] ${
                    isDarkMode
                      ? 'bg-[#161E35] hover:bg-indigo-950/70 border-indigo-400/25 text-white'
                      : 'bg-[#F1F5F9] hover:bg-indigo-100 border-slate-200 text-[#0F172A]'
                  }`}
                >
                  <div className="w-11 h-11 rounded-[16px] bg-gradient-to-tr from-emerald-500 to-cyan-500 text-white flex items-center justify-center shrink-0 shadow-md">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-ui font-semibold text-sm">Upload Photo</div>
                    <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Pick diagram or worksheet from device</div>
                  </div>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Magic Lens Camera View */}
      {magicLensState === 'camera' && (
        <div className="fixed inset-0 z-[135]">
          <CameraCapture
            onCapture={(dataUrl) => handleImageSelect(dataUrl)}
            onClose={() => setMagicLensState('idle')}
          />
        </div>
      )}

      {/* Magic Lens Crop View */}
      {magicLensState === 'crop' && magicLensImage && (
        <div className="fixed inset-0 z-[135]">
          <MagicLensCrop
            imageUrl={magicLensImage}
            answerSize={magicAnswerSize}
            onAnswerSizeChange={setMagicAnswerSize}
            onComplete={processImage}
            onClose={() => setMagicLensState('idle')}
          />
        </div>
      )}

      {/* Magic Lens Processing / Result Modal */}
      <AnimatePresence>
        {(magicLensState === 'processing' || magicLensState === 'result') && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 18 }}
              transition={{ type: 'spring', damping: 24, stiffness: 310 }}
              className={`w-full ${isMagicFullScreen ? 'h-[100dvh] max-w-none rounded-none' : 'max-w-2xl rounded-[28px] sm:rounded-[32px] max-h-[92dvh]'} p-4 sm:p-6 md:p-8 shadow-[0_0_55px_rgba(99,102,241,0.3)] border relative flex flex-col items-center overflow-hidden transition-all ${
                isDarkMode ? 'bg-[#0F172A] border-indigo-400/30 text-[#F8FAFF]' : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A]'
              }`}
            >
              {/* Breathing Neural Glow */}
              <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-44 bg-gradient-to-r from-cyan-400/20 via-indigo-500/25 to-violet-500/20 blur-3xl rounded-full pointer-events-none animate-neural-breathe" />
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500" />

              <div className="absolute top-3.5 sm:top-5 right-3.5 sm:right-5 flex items-center gap-2 z-10">
                {magicLensState === 'result' && (
                  <button
                    onClick={() => setIsMagicFullScreen(!isMagicFullScreen)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 ${
                      isDarkMode ? 'bg-[#161E35] text-white hover:bg-slate-800 border border-white/10' : 'bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100 border border-indigo-200'
                    }`}
                  >
                    {isMagicFullScreen ? <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />}
                  </button>
                )}
                <button
                  onClick={() => {
                    setMagicLensState('idle');
                    setIsMagicFullScreen(false);
                    setIsMagicSaved(false);
                  }}
                  className="w-10 h-10 rounded-full flex items-center justify-center bg-rose-500/15 text-rose-500 hover:bg-rose-500 hover:text-white transition-all m3-spring active:scale-95"
                  title="Discard / Close"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              {magicLensState === 'processing' ? (
                <div className="py-12 sm:py-16 flex flex-col items-center gap-5 sm:gap-6 relative z-10">
                  <div className="relative w-20 h-20">
                    <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-cyan-400/35 via-indigo-500/35 to-violet-500/35 blur-xl animate-neural-breathe" />
                    <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full" />
                    <div className="absolute inset-0 border-4 border-cyan-400 rounded-full border-t-transparent animate-spin" />
                    <Wand2 className="absolute inset-0 m-auto w-8 h-8 text-indigo-400 animate-pulse" />
                  </div>
                  <h3 className={`font-display text-xl sm:text-2xl font-extrabold tracking-[-0.03em] ${isDarkMode ? 'text-[#F8FAFF]' : 'text-[#0F172A]'}`}>Analyzing Visual...</h3>
                  <p className={`font-sans text-xs sm:text-sm text-center px-4 leading-[1.6] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Identifying problem and formulating crystal-clear solution.
                  </p>
                </div>
              ) : (
                <div className={`w-full pt-2 sm:pt-3 flex flex-col relative z-10 ${isMagicFullScreen ? 'flex-1 min-h-0' : ''}`}>
                  <div className="flex items-center gap-2.5 mb-3 sm:mb-4 pr-20">
                    <div className="w-9 h-9 rounded-[14px] bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <h3 className={`font-display text-lg sm:text-2xl font-extrabold tracking-[-0.03em] ${isDarkMode ? 'text-[#F8FAFF]' : 'text-[#0F172A]'}`}>Magic Solution</h3>
                  </div>

                  <div className={`rounded-[24px] p-4 sm:p-5 border shadow-inner overflow-y-auto overflow-x-auto prose prose-slate dark:prose-invert max-w-none ${isMagicFullScreen ? 'flex-1 min-h-0' : 'max-h-[55vh] sm:max-h-[60vh]'} ${
                    isDarkMode ? 'bg-[#070B16] border-indigo-400/20' : 'bg-[#EEF2FF]/75 border-indigo-200/80'
                  }`}>
                    <Markdown
                      remarkPlugins={[remarkMath, remarkGfm]}
                      rehypePlugins={[rehypeKatex]}
                      components={{
                        pre({ children }) {
                          return <div className="not-prose my-3 overflow-x-auto max-w-full rounded-xl">{children}</div>;
                        },
                        code(props) {
                          const { children, className, node, ref, ...rest } = props as any;
                          const match = /language-(\w+)/.exec(className || '');
                          const codeString = String(children).replace(/\n$/, '');
                          if (match && match[1] === 'mermaid') {
                            return <MermaidDiagram chart={codeString} />;
                          }
                          if (match) {
                            return (
                              <SyntaxHighlighter
                                {...rest}
                                PreTag="div"
                                children={codeString}
                                language={match[1]}
                                style={vscDarkPlus}
                              />
                            );
                          }
                          return (
                            <code ref={ref} {...rest} className={className || "font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-xs sm:text-sm text-pink-600 dark:text-pink-400 font-semibold"}>
                              {children}
                            </code>
                          );
                        }
                      }}
                    >
                      {magicResult}
                    </Markdown>
                  </div>

                  <div className="mt-4 sm:mt-5 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 w-full border-t border-indigo-200/50 dark:border-slate-700/50 pt-3.5 sm:pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setMagicLensState('idle');
                        setIsMagicFullScreen(false);
                        setIsMagicSaved(false);
                      }}
                      className={`font-ui min-h-[48px] w-full sm:w-auto px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all m3-spring flex items-center justify-center gap-1.5 active:scale-95 ${
                        isDarkMode ? 'bg-[#161E35] hover:bg-slate-800 text-slate-200' : 'bg-[#F1F5F9] hover:bg-slate-200 text-[#0F172A]'
                      }`}
                      title="Discard capture without saving"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" />
                      <span>Discard</span>
                    </button>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
                      {isMagicSaved ? (
                        <span className="font-ui min-h-[44px] text-xs text-emerald-500 dark:text-emerald-300 font-semibold flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/30 px-4 py-2 rounded-full">
                          <Check className="w-4 h-4" />
                          Saved to Saved Content
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (onSaveMagicLens && magicResult) {
                              onSaveMagicLens(magicResult, magicPrompt);
                            }
                            setIsMagicSaved(true);
                          }}
                          className="font-ui min-h-[48px] px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-semibold text-xs sm:text-sm rounded-full flex items-center gap-2 transition-all m3-spring shadow-[0_0_18px_rgba(99,102,241,0.4)] active:scale-95"
                        >
                          <Bookmark className="w-4 h-4" />
                          <span>Save to Content</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setMagicLensState('idle');
                          setIsMagicFullScreen(false);
                        }}
                        className={`font-ui min-h-[48px] px-5 py-2.5 font-semibold text-xs sm:text-sm rounded-full transition-all m3-spring active:scale-95 ${
                          isDarkMode ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-[#0F172A] hover:bg-slate-800 text-white'
                        }`}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Search Modal with Ambient Neural Glow */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 18 }}
              transition={{ type: 'spring', damping: 24, stiffness: 310 }}
              className={`w-full ${isSearchFullScreen ? 'h-[100dvh] max-w-none rounded-none' : 'max-w-3xl rounded-[28px] sm:rounded-[32px] max-h-[92dvh]'} p-4 sm:p-6 md:p-8 shadow-[0_0_55px_rgba(99,102,241,0.28)] border relative flex flex-col transition-all overflow-hidden ${
                isDarkMode ? 'bg-[#0F172A] border-indigo-400/30 text-[#F8FAFF]' : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A]'
              }`}
            >
              {/* Breathing Neural Glow */}
              <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-44 bg-gradient-to-r from-cyan-400/20 via-indigo-500/25 to-violet-500/20 blur-3xl rounded-full pointer-events-none animate-neural-breathe" />
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500" />

              <div className="absolute top-3.5 sm:top-5 right-3.5 sm:right-5 flex items-center gap-2 z-10">
                {searchState === 'result' && (
                  <button
                    onClick={() => setIsSearchFullScreen(!isSearchFullScreen)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 ${
                      isDarkMode ? 'bg-[#161E35] text-white hover:bg-slate-800 border border-white/10' : 'bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100 border border-indigo-200'
                    }`}
                  >
                    {isSearchFullScreen ? <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />}
                  </button>
                )}
                <button
                  onClick={() => {
                    setIsSearchOpen(false);
                    setSearchState('idle');
                    setSearchQuery('');
                    setSearchResult('');
                    setIsSearchFullScreen(false);
                  }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all m3-spring active:scale-95 ${
                    isDarkMode ? 'bg-[#161E35] text-slate-300 hover:text-white border border-white/10' : 'bg-[#EEF2FF] text-[#0F172A] hover:bg-indigo-100 border border-indigo-200'
                  }`}
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              <div className="flex items-center gap-2.5 mb-1.5 shrink-0 pr-20 relative z-10 flex-wrap">
                <div className="w-9 h-9 rounded-[14px] bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/30">
                  <Search className="w-4 h-4 text-white" />
                </div>
                <h2 className={`font-display text-xl sm:text-2xl font-extrabold tracking-[-0.03em] ${isDarkMode ? 'text-[#F8FAFF]' : 'text-[#0F172A]'}`}>
                  AI Search
                </h2>
                {freeSearchesRemaining > 0 ? (
                  <span className="font-ui text-[10px] font-semibold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-500 dark:text-emerald-300 border border-emerald-500/40 animate-pulse inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    {freeSearchesRemaining} FREE TODAY
                  </span>
                ) : (
                  <span className="font-ui text-[10px] font-semibold px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30">
                    10⚡ CREDITS
                  </span>
                )}
              </div>
              <p className={`font-sans mb-4 sm:mb-5 text-xs sm:text-sm leading-[1.6] shrink-0 relative z-10 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Instant comprehensive AI solutions, derivations, and step-by-step guidance.
              </p>

              {searchState === 'idle' && (
                <div className="flex flex-col gap-4 relative z-10">
                  <div className="relative group">
                    <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-cyan-400/25 via-indigo-500/25 to-violet-500/25 blur-lg opacity-75 group-focus-within:opacity-100 transition-opacity pointer-events-none" />
                    <form onSubmit={handleSearchSubmit} className="relative flex items-center shrink-0">
                      <Search className={`absolute left-4 w-5 h-5 ${isDarkMode ? 'text-cyan-300' : 'text-indigo-600'}`} />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search any concept, formula, or question..."
                        className={`font-sans w-full min-h-[54px] pl-12 pr-28 sm:pr-32 py-3.5 rounded-full border text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all ${
                          isDarkMode
                            ? 'bg-[#070B16] border-indigo-400/30 text-[#F8FAFF] placeholder:text-slate-500 shadow-inner'
                            : 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A] placeholder:text-slate-500'
                        }`}
                        autoFocus
                      />
                      <button
                        type="submit"
                        disabled={!searchQuery.trim()}
                        className="font-ui absolute right-1.5 min-h-[44px] px-5 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 disabled:opacity-45 text-white font-semibold text-xs sm:text-sm rounded-full transition-all m3-spring shadow-md active:scale-95 flex items-center gap-1.5"
                      >
                        <span>Search</span>
                        <span className="text-[10px] opacity-80 font-mono hidden sm:inline">↵</span>
                      </button>
                    </form>
                  </div>

                  {/* Answer Length Slider (Short / Medium / Long) */}
                  <AnswerSizeSlider
                    value={searchAnswerSize}
                    onChange={setSearchAnswerSize}
                    isDarkMode={isDarkMode}
                  />

                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
                    <span className="font-ui text-[11px] font-semibold text-slate-400 shrink-0">Quick topics:</span>
                    {[
                      '⚡ Quantum Mechanics',
                      '🧬 CRISPR Cas9',
                      '📐 Calculus Integrals',
                      '🌌 Special Relativity',
                      '🧪 Periodic Trends',
                    ].map((topicChip, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSearchQuery(topicChip.replace(/^[^\w]+/, ''))}
                        className={`font-ui shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-all m3-spring border active:scale-95 ${
                          isDarkMode
                            ? 'bg-[#161E35] hover:bg-indigo-950 text-slate-200 border-indigo-400/20'
                            : 'bg-[#EEF2FF] hover:bg-indigo-100 text-[#0F172A] border-indigo-200 shadow-sm'
                        }`}
                      >
                        {topicChip}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchState === 'generating' && (
                <div className="flex flex-col items-center justify-center py-12 sm:py-16 flex-1 relative z-10">
                  <div className="relative w-16 h-16 mb-4 flex items-center justify-center">
                    <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-cyan-400/35 via-indigo-500/35 to-violet-500/35 blur-xl animate-neural-breathe" />
                    <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                  </div>
                  <p className={`font-display text-lg sm:text-xl font-bold animate-pulse ${isDarkMode ? 'text-[#F8FAFF]' : 'text-[#0F172A]'}`}>
                    AI is synthesizing your answer...
                  </p>
                </div>
              )}

              {searchState === 'result' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`mt-2 sm:mt-3 flex flex-col relative z-10 ${isSearchFullScreen ? 'flex-1 min-h-0' : ''}`}>
                  <div className={`p-4 sm:p-6 rounded-[24px] overflow-y-auto overflow-x-auto prose prose-slate dark:prose-invert max-w-none border ${isSearchFullScreen ? 'flex-1 min-h-0' : 'max-h-[55vh] sm:max-h-[60vh]'} ${
                    isDarkMode ? 'bg-[#070B16] border-indigo-400/20' : 'bg-[#EEF2FF]/75 border-indigo-200/80'
                  }`}>
                    <Markdown
                      remarkPlugins={[remarkMath, remarkGfm]}
                      rehypePlugins={[rehypeKatex]}
                      components={{
                        pre({ children }) {
                          return <div className="not-prose my-3 overflow-x-auto max-w-full rounded-xl">{children}</div>;
                        },
                        code(props) {
                          const { children, className, node, ref, ...rest } = props as any;
                          const match = /language-(\w+)/.exec(className || '');
                          const codeString = String(children).replace(/\n$/, '');
                          if (match && match[1] === 'mermaid') {
                            return <MermaidDiagram chart={codeString} />;
                          }
                          if (match) {
                            return (
                              <SyntaxHighlighter
                                {...rest}
                                PreTag="div"
                                children={codeString}
                                language={match[1]}
                                style={vscDarkPlus}
                              />
                            );
                          }
                          return (
                            <code ref={ref} {...rest} className={className || "font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-xs sm:text-sm text-pink-600 dark:text-pink-400 font-semibold"}>
                              {children}
                            </code>
                          );
                        }
                      }}
                    >
                      {searchResult}
                    </Markdown>
                  </div>
                  <div className="mt-4 sm:mt-5 flex flex-col sm:flex-row justify-end items-center gap-2.5 sm:gap-3">
                    <button
                      onClick={() => setSearchState('idle')}
                      className={`font-ui min-h-[48px] w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-full transition-all m3-spring active:scale-95 ${
                        isDarkMode ? 'bg-[#161E35] hover:bg-slate-800 text-slate-200' : 'bg-[#F1F5F9] hover:bg-slate-200 text-[#0F172A]'
                      }`}
                    >
                      Search Again
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof navigator !== 'undefined') {
                          navigator.clipboard.writeText(searchResult);
                        }
                      }}
                      className={`font-ui min-h-[48px] w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-full transition-all m3-spring border active:scale-95 ${
                        isDarkMode ? 'bg-[#161E35] hover:bg-slate-800 text-slate-200 border-indigo-400/20' : 'bg-[#EEF2FF] hover:bg-indigo-100 text-[#0F172A] border-indigo-200'
                      }`}
                    >
                      Copy Solution
                    </button>
                    <span className="font-ui min-h-[44px] text-xs text-emerald-500 dark:text-emerald-300 font-semibold flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/30 px-4 py-2 rounded-full">
                      <Check className="w-4 h-4" />
                      Saved to Saved Content
                    </span>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ClassroomToolsContext.Provider>
  );
}
