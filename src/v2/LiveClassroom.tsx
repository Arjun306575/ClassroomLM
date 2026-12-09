import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  Send, X, Loader2, Hand, Mic, Globe, Lock,
  Library, Maximize2, Minimize2, ChevronLeft, ChevronRight, Volume2,
  Sparkles, Award, BookOpen, ArrowRight, RotateCcw, CheckCircle2, RefreshCw, Zap,
  Calculator, Search as SearchIcon, Wand2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import 'katex/dist/katex.min.css';
import { PreClassroom } from './PreClassroom';
import { InteractiveQuiz2D } from './InteractiveQuiz2D';
import { TeacherMascot2D } from './TeacherMascot2D';
import { AiQuizGame } from './AiQuizGame';
import { useAuth } from '../firebase/authContext';
import { useClassroomTools } from './ClassroomToolsProvider';
import { QuizQuestion } from '../types';
import { getAudioContext, unlockAudio, smoothAudioBuffer } from './audioManager';
import { storytellerBgm } from './storyBgmManager';
import { resolveBoardTheme, BoardTheme } from './boardThemes';
import { BoardDiagramSvg } from './BoardDiagramSvg';
import {
  WhiteboardDrawingCanvas,
  WhiteboardDrawingToolbar,
  DrawStroke,
  DrawTool,
  StrokeWidthKey,
} from './WhiteboardDrawingCanvas';

// Official valid Gemini voices: 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
const languageMap: Record<string, { lang: string, voice: string }> = {
  'English': { lang: 'en-US', voice: 'Kore' },
  'Spanish': { lang: 'es-ES', voice: 'Zephyr' },
  'French': { lang: 'fr-FR', voice: 'Kore' },
  'German': { lang: 'de-DE', voice: 'Fenrir' },
  'Telugu': { lang: 'te-IN', voice: 'Kore' },
  'Hindi': { lang: 'hi-IN', voice: 'Zephyr' },
  'Japanese': { lang: 'ja-JP', voice: 'Kore' },
  'Mandarin': { lang: 'cmn-CN', voice: 'Kore' },
};

function splitIntoSentences(text: string): string[] {
  const cleaned = text.replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  
  // Split on sentence-ending punctuation or linebreaks (supports Latin, Hindi, Telugu, Chinese, Japanese)
  const rawSegments = cleaned
    .split(/(?<=[.?!;:।。\uff01\uff1f])\s*|\n+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  const result: string[] = [];
  for (const seg of rawSegments) {
    if (seg.length > 95) {
      // Chunk long explanations into bite-sized line-by-line captions
      const parts = seg.split(/(?<=,\s)|(?=\s+(?:and|but|because|so|while|where|which|that)\s+)/i);
      let buffer = "";
      for (const p of parts) {
        if ((buffer + " " + p).trim().length > 80 && buffer) {
          result.push(buffer.trim());
          buffer = p;
        } else {
          buffer = buffer ? `${buffer} ${p.trim()}` : p.trim();
        }
      }
      if (buffer.trim()) result.push(buffer.trim());
    } else {
      result.push(seg);
    }
  }
  return result.length > 0 ? result : [cleaned];
}

interface LiveClassroomProps {
  lessonData: any;
  onExit: () => void;
  isPreClass?: boolean;
  onPreClassGoHome?: () => void;
  onPreClassSave?: () => void;
  onPreClassEnter?: () => void;
  isDarkMode?: boolean;
}

/**
 * Dedicated Equation & Formula Card
 * Dynamically adapts contrast, border, and typography to the active board color theme.
 */
const ChalkboardEquationSpan = ({ equation, theme }: { equation: string; theme: BoardTheme }) => {
  const content = React.useMemo(() => {
    if (!equation) return "";
    const trimmed = equation.trim();
    if (trimmed.includes("$") || trimmed.includes("`")) {
      return trimmed;
    }
    const isMathExp = /[=+\-^_{}\\/<>≤≥±×÷∫∑√πα-ωΑ-Ω]/.test(trimmed);
    if (isMathExp && !trimmed.includes("**") && !trimmed.includes("#")) {
      return `$${trimmed}$`;
    }
    return trimmed;
  }, [equation]);

  return (
    <span className={`text-xs sm:text-sm md:text-base font-bold font-ui tabular-nums ${theme.mathCardTextCls} ${theme.mathCardBgCls} px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-2xl border ${theme.mathCardBorderCls} inline-flex items-center gap-1.5 shrink-0 max-w-full sm:max-w-[46%] overflow-x-auto scrollbar-none transition-colors`}>
      <Sparkles className={`w-3.5 h-3.5 shrink-0 opacity-85 ${theme.mathIconCls}`} />
      <div className="chalk-math-container inline-flex items-center gap-1 leading-none text-xs sm:text-sm">
        <Markdown
          remarkPlugins={[remarkMath, remarkGfm]}
          rehypePlugins={[rehypeKatex]}
          components={{
            p({ children }) {
              return <span className="inline-flex items-center gap-1">{children}</span>;
            },
            strong({ children }) {
              return <strong className={`font-extrabold ${theme.strongTextCls}`}>{children}</strong>;
            },
            em({ children }) {
              return <em className={theme.emTextCls}>{children}</em>;
            },
            code({ children }) {
              return <code className={`${theme.codeCls} px-1.5 py-0.5 rounded font-ui text-xs border`}>{children}</code>;
            }
          }}
        >
          {content}
        </Markdown>
      </div>
    </span>
  );
};

// 2D AI Teacher Mascot is now modularly implemented in TeacherMascot2D
const Mascot2D = TeacherMascot2D;

interface Blackboard2DProps {
  heading: string;
  bullets: string[];
  image?: string | null;
  imageCaption?: string;
  diagramType?: string;
  diagramLabels?: string[];
  mathEquation?: string;
  activeLineIndex?: number;
  revealedCount?: number;
  isVisualDiagramsSelected?: boolean;
  isStoryteller?: boolean;
  theme: BoardTheme;
  slideKey: string;
  isDrawingMode: boolean;
  onToggleDrawingMode: () => void;
  strokesBySlide: Record<string, DrawStroke[]>;
  activeTool: DrawTool;
  setActiveTool: (t: DrawTool) => void;
  strokeColor: string;
  setStrokeColor: (c: string) => void;
  strokeWidthKey: StrokeWidthKey;
  setStrokeWidthKey: (w: StrokeWidthKey) => void;
  onAddStroke: (slideKey: string, stroke: DrawStroke) => void;
  onUndoStroke: (slideKey: string) => void;
  onClearSlideStrokes: (slideKey: string) => void;
}

const Blackboard2D = ({ 
  heading, 
  bullets, 
  image, 
  imageCaption, 
  diagramType, 
  diagramLabels, 
  mathEquation,
  activeLineIndex = 0,
  isVisualDiagramsSelected = false,
  isStoryteller = false,
  theme,
  slideKey,
  isDrawingMode,
  onToggleDrawingMode,
  strokesBySlide,
  activeTool,
  setActiveTool,
  strokeColor,
  setStrokeColor,
  strokeWidthKey,
  setStrokeWidthKey,
  onAddStroke,
  onUndoStroke,
  onClearSlideStrokes,
}: Blackboard2DProps) => {
  const visibleBullets = bullets;
  const [isZoomed, setIsZoomed] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [image]);

  const displayImage = imgError ? null : image;
  const shouldShowPhoto = (isStoryteller || isVisualDiagramsSelected) && Boolean(displayImage);
  const hasStructuredDiagram =
    !isStoryteller &&
    ((Boolean(diagramType) && diagramType !== 'none') ||
      (Boolean(diagramLabels) && diagramLabels!.length >= 2) ||
      Boolean(mathEquation && mathEquation.trim().length > 0));
  const shouldShowVisualPanel = shouldShowPhoto || hasStructuredDiagram;
  const slideStrokes = strokesBySlide[slideKey] || [];
  const isMathHeavy = !isStoryteller && (Boolean(mathEquation) || /equation|step|solve|formula|calculate|derivation|algebra|theorem|calculus|math/i.test(heading || ''));

  return (
    <div className={`w-full h-full ${theme.boardContainerCls} rounded-[28px] sm:rounded-[32px] landscape:border-2 landscape:rounded-[18px] relative overflow-hidden flex flex-col p-3 sm:p-4 md:p-6 landscape:p-2 select-text m3-spring transition-colors duration-300`}>
      {/* Background texture */}
      <div
        className={`absolute inset-0 ${theme.grainOpacity} pointer-events-none`}
        style={{
          backgroundImage: `radial-gradient(${theme.grainColor} 1px, transparent 1px)`,
          backgroundSize: isStoryteller ? '22px 22px' : '18px 18px',
        }}
      />

      {/* Interactive Freehand Drawing Canvas Overlay */}
      <WhiteboardDrawingCanvas
        slideKey={slideKey}
        theme={theme}
        isDrawingMode={isDrawingMode}
        strokesBySlide={strokesBySlide}
        activeTool={activeTool}
        strokeColor={strokeColor}
        strokeWidthKey={strokeWidthKey}
        onAddStroke={onAddStroke}
      />

      {/* Tray at bottom */}
      <div className={`absolute bottom-0 left-0 right-0 h-1.5 sm:h-2.5 landscape:h-1.5 ${theme.trayCls} flex items-center px-4 sm:px-8 gap-2.5 sm:gap-4 z-20`}>
        {isStoryteller ? (
          <>
            <div className="w-5 sm:w-8 h-1 bg-amber-400 rounded-full shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
            <div className="w-6 sm:w-10 h-1 bg-purple-400 rounded-full shadow-[0_0_6px_rgba(192,132,252,0.8)]" />
            <div className="w-5 sm:w-7 h-1 bg-rose-400 rounded-full shadow-[0_0_6px_rgba(251,113,133,0.8)]" />
            <div className="w-6 sm:w-9 h-1 bg-cyan-300 rounded-full shadow-[0_0_6px_rgba(103,232,249,0.8)]" />
          </>
        ) : (
          <>
            <div className={`w-6 sm:w-10 h-1 rounded-full shadow-sm ${theme.isLight ? 'bg-indigo-600/80' : 'bg-white/90'}`} />
            <div className="w-5 sm:w-7 h-1 bg-amber-400 rounded-full shadow-sm" />
            <div className="w-6 sm:w-8 h-1 bg-emerald-400 rounded-full shadow-sm" />
            <div className="w-5 sm:w-7 h-1 bg-cyan-400 rounded-full shadow-sm" />
          </>
        )}
      </div>

      <div className="relative z-10 w-full h-full flex flex-col min-h-0">
        {/* Redesigned Board Header + Drawing Tools */}
        <div className={`border-b ${theme.headerBorderCls} pb-1.5 sm:pb-2 landscape:pb-1 mb-1.5 sm:mb-2 landscape:mb-1 shrink-0 flex flex-row items-center justify-between gap-2 flex-wrap`}>
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {isStoryteller ? (
              <span className="font-ui shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-400/40 shadow-sm">
                📖 Story Adventure
              </span>
            ) : (
              <span className={`font-ui shrink-0 hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${theme.subBadgeCls}`}>
                {isMathHeavy ? '📐 Math Focus' : '✦ Key Notes'}
              </span>
            )}
            {heading && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                key={heading}
                className={`font-display text-sm sm:text-xl md:text-2xl landscape:text-sm font-extrabold ${theme.headingColorCls} tracking-[-0.025em] leading-[1.15] truncate`}
                title={typeof heading === 'string' ? heading : undefined}
              >
                <Markdown
                  remarkPlugins={[remarkMath, remarkGfm]}
                  rehypePlugins={[rehypeKatex]}
                  components={{
                    p({ children }) { return <span className="inline truncate">{children}</span>; }
                  }}
                >
                  {heading}
                </Markdown>
              </motion.div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
            {/* STRICT RULE: Zero formulas in Storyteller mode! */}
            {!isStoryteller && mathEquation && (
              <ChalkboardEquationSpan equation={mathEquation} theme={theme} />
            )}

            {/* Freehand Sketch Tools Bar */}
            <WhiteboardDrawingToolbar
              theme={theme}
              isDrawingMode={isDrawingMode}
              onToggleDrawingMode={onToggleDrawingMode}
              activeTool={activeTool}
              setActiveTool={setActiveTool}
              strokeColor={strokeColor}
              setStrokeColor={setStrokeColor}
              strokeWidthKey={strokeWidthKey}
              setStrokeWidthKey={setStrokeWidthKey}
              canUndo={slideStrokes.length > 0}
              hasStrokes={slideStrokes.length > 0}
              onUndo={() => onUndoStroke(slideKey)}
              onClear={() => onClearSlideStrokes(slideKey)}
            />
          </div>
        </div>

        {/* Content Area: Side-by-side on desktop/landscape with zero overlap */}
        <div className="flex-1 flex flex-col landscape:flex-row md:flex-row gap-2 sm:gap-3 md:gap-4 min-h-0">
          {/* Redesigned Main Points / Math Steps List */}
          <div className={`flex-1 flex flex-col justify-start gap-1.5 sm:gap-2 landscape:gap-1 overflow-y-auto pr-1 sm:pr-2 pb-16 sm:pb-20 landscape:pb-4 custom-chalk-scrollbar ${shouldShowVisualPanel ? 'w-full landscape:w-7/12 md:w-7/12' : 'w-full'}`}>
            <AnimatePresence mode="popLayout">
              {visibleBullets.map((b: string, i: number) => {
                const isActive = activeLineIndex === -1 ? false : i === activeLineIndex;
                return (
                  <motion.div 
                    key={b + i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className={`font-sans text-xs sm:text-sm md:text-[15px] landscape:text-[11px] sm:landscape:text-xs font-normal flex items-start gap-2.5 sm:gap-3 leading-[1.6] landscape:leading-snug rounded-[18px] px-3 py-2 sm:px-4 sm:py-2.5 landscape:py-1.5 landscape:px-3 transition-all m3-spring ${
                      isActive ? `${theme.bulletActiveBgCls} ${theme.bulletActiveTextCls}` : `${theme.bulletBgCls} ${theme.bulletTextCls}`
                    }`}
                  >
                    <span className={`font-ui mt-0.5 shrink-0 inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-full text-[10px] sm:text-xs font-extrabold transition-all tabular-nums ${
                      isActive ? theme.indexActiveBadgeCls : theme.indexBadgeCls
                    }`}>
                      {isStoryteller ? (['✨', '🌟', '⚔️', '🧭', '💎', '🎉'][i % 6]) : isMathHeavy ? `${i + 1}` : '✦'}
                    </span>
                    <div className="flex-1 chalk-markdown tracking-normal font-sans">
                      <Markdown
                        remarkPlugins={[remarkMath, remarkGfm]}
                        rehypePlugins={[rehypeKatex]}
                        components={{
                          p({ children }) {
                            return <p className="inline m-0">{children}</p>;
                          },
                          strong({ children }) {
                            return <strong className={theme.strongTextCls}>{children}</strong>;
                          },
                          em({ children }) {
                            return <em className={theme.emTextCls}>{children}</em>;
                          },
                          code(props) {
                            const { children } = props as any;
                            return (
                              <code className={`${theme.codeCls} font-ui font-semibold px-1.5 py-0.5 rounded border text-xs sm:text-sm`}>
                                {children}
                              </code>
                            );
                          }
                        }}
                      >
                        {b}
                      </Markdown>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {visibleBullets.length === 0 && (
              <div className={`font-sans text-xs sm:text-base italic mt-4 ${theme.isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {isStoryteller ? "Opening the storybook..." : "Preparing board notes..."}
              </div>
            )}
          </div>

          {/* Meaningful Visuals Panel: High-Res Story/Concept Picture OR Structured Vector Diagram */}
          {shouldShowVisualPanel && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
              className="w-full landscape:w-5/12 md:w-5/12 h-44 sm:h-64 landscape:h-full md:h-full flex flex-col items-center justify-center p-0.5 sm:p-1.5 shrink-0 relative group min-h-0"
            >
              <div className={`relative w-full h-full flex flex-col items-center justify-center ${theme.visualCardCls} rounded-[22px] p-1.5 landscape:p-1 sm:p-2.5 overflow-hidden`}>
                <div className="relative w-full flex-1 flex items-center justify-center overflow-hidden rounded-[16px]">
                  {shouldShowPhoto && displayImage ? (
                    <>
                      <img 
                        src={displayImage} 
                        onError={() => setImgError(true)}
                        onClick={() => !isDrawingMode && setIsZoomed(true)}
                        className="w-full h-full object-cover rounded-[16px] cursor-zoom-in hover:brightness-105 transition-all shadow-inner" 
                        alt={imageCaption || (isStoryteller ? "Storybook adventure illustration" : "Chalkboard lesson illustration")} 
                        title="Click to view full-resolution visual"
                      />
                      {isStoryteller && (
                        <div className="font-ui absolute top-1.5 left-1.5 px-2.5 py-0.5 bg-black/70 backdrop-blur-md rounded-full border border-amber-400/50 text-[10px] text-amber-300 font-semibold flex items-center gap-1 shadow-md">
                          ✨ Story Scene
                        </div>
                      )}
                    </>
                  ) : (
                    <BoardDiagramSvg
                      heading={heading}
                      diagramType={diagramType}
                      diagramLabels={diagramLabels}
                      bullets={visibleBullets}
                      mathEquation={!isStoryteller ? mathEquation : undefined}
                      theme={theme}
                    />
                  )}
                </div>

                <div className="mt-1.5 w-full flex items-center justify-between gap-2 px-1 shrink-0">
                  <span className={`font-ui text-[10px] sm:text-xs font-semibold truncate flex-1 ${theme.visualCaptionCls}`}>
                    {shouldShowPhoto && displayImage
                      ? (imageCaption || (isStoryteller ? "Storybook Scene" : "Concept Visual"))
                      : (imageCaption || (isMathHeavy ? "Visual Model & Steps" : "Concept Visual Breakdown"))}
                  </span>
                  {shouldShowPhoto && displayImage && (
                    <button 
                      type="button"
                      onClick={() => setIsZoomed(true)}
                      className={`font-ui text-[10px] sm:text-xs px-2.5 py-1 rounded-full border shrink-0 m3-spring active:scale-95 cursor-pointer ${
                        theme.isLight
                          ? 'bg-[#EEF2FF] hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                          : 'text-cyan-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 border-slate-700'
                      }`}
                    >
                      Zoom
                    </button>
                  )}
                </div>
              </div>

              {/* Fullscreen Zoom Lightbox Modal */}
              <AnimatePresence>
                {isZoomed && displayImage && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsZoomed(false)}
                    className="fixed inset-0 z-[200] bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-4 cursor-zoom-out"
                  >
                    <div className="relative max-w-4xl max-h-[85vh] flex flex-col items-center">
                      <img 
                        src={displayImage} 
                        className={`max-w-full max-h-[80vh] object-contain rounded-2xl border-2 ${
                          isStoryteller ? 'border-amber-400/60 shadow-[0_0_50px_rgba(251,191,36,0.3)]' : 'border-white/30 shadow-2xl'
                        }`} 
                        alt={imageCaption || "Enlarged visual"}
                      />
                      <p className={`mt-3 text-sm md:text-base ${
                        isStoryteller ? 'text-amber-200 font-serif' : 'text-white/90 font-sans'
                      } font-medium text-center`}>
                        {imageCaption || heading}
                      </p>
                      <button 
                        onClick={() => setIsZoomed(false)}
                        className="absolute -top-10 right-0 text-white bg-slate-800 hover:bg-slate-700 rounded-full p-2"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export function LiveClassroom({ 
  lessonData, 
  onExit, 
  isPreClass, 
  onPreClassGoHome, 
  onPreClassSave, 
  onPreClassEnter, 
  isDarkMode = true 
}: LiveClassroomProps) {
  const { getIdToken, currentUser, userProfile, openAuthModal } = useAuth();
  const { openCalculator, openSearch, openMagicChoice } = useClassroomTools();
  const [isReady, setIsReady] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLandscapeTip, setShowLandscapeTip] = useState(false);
  const [isPortraitMode, setIsPortraitMode] = useState(false);
  const [isStoryBgmActive, setIsStoryBgmActive] = useState(true);
  const [isAskFocused, setIsAskFocused] = useState(false);
  const isDemo = Boolean(lessonData?.isDemoLesson);
  const [demoPromptMessage, setDemoPromptMessage] = useState<string | null>(null);
  const demoTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const triggerDemoRestriction = useCallback(() => {
    if (demoTimeoutRef.current) {
      clearTimeout(demoTimeoutRef.current);
    }
    setDemoPromptMessage("Please sign in to use this feature");
    demoTimeoutRef.current = setTimeout(() => {
      setDemoPromptMessage(null);
    }, 4500);
  }, []);

  // Lesson timeline state
  const [timeline, setTimeline] = useState<any[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Line-by-line caption states
  const [captionLine, setCaptionLine] = useState("Welcome to your interactive class!");

  // Blackboard display states
  const [boardHeading, setBoardHeading] = useState(lessonData?.title || "ClassroomLM");
  const [boardBullets, setBoardBullets] = useState<string[]>(["Welcome to your interactive class!"]);
  const [boardImage, setBoardImage] = useState<string | null>(null);
  const [boardImageCaption, setBoardImageCaption] = useState<string | undefined>(undefined);
  const [boardDiagramType, setBoardDiagramType] = useState<string | undefined>(undefined);
  const [boardDiagramLabels, setBoardDiagramLabels] = useState<string[]>([]);
  const [boardMathEquation, setBoardMathEquation] = useState<string | undefined>(undefined);
  const [activeBulletIndex, setActiveBulletIndex] = useState(0);
  const [revealedBulletCount, setRevealedBulletCount] = useState(1);
  const [isChalkWiping, setIsChalkWiping] = useState(false);

  // Input & doubt controls
  const [askText, setAskText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isAnsweringDoubt, setIsAnsweringDoubt] = useState(false);

  // Mascot & Audio state
  const [mascotPose, setMascotPose] = useState("happy");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSlideNarrationComplete, setIsSlideNarrationComplete] = useState(false);

  // Interactive Lesson Quiz States (3-5 Questions related to lesson explained)
  const [isQuizActive, setIsQuizActive] = useState(false);
  const [isMiniGameActive, setIsMiniGameActive] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [isQuizLoading, setIsQuizLoading] = useState(false);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const currentAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const currentGainNodeRef = useRef<GainNode | null>(null);
  const lineTimersRef = useRef<NodeJS.Timeout[]>([]);
  const isMountedRef = useRef(true);
  const playbackSessionIdRef = useRef<number>(0);
  const initializedLessonIdRef = useRef<string | null>(null);

  const currentLanguage = lessonData?.config?.language || 'English';
  const currentVoiceConfig = languageMap[currentLanguage] || { lang: 'en-US', voice: 'Kore' };

  // Check if user selected visual diagrams in focus areas
  const focusAreas = lessonData?.config?.focusArea;
  const focusList = Array.isArray(focusAreas) ? focusAreas : (focusAreas ? [focusAreas] : []);
  const isVisualDiagramsSelected = focusList.some((f: string) => 
    f.toLowerCase().includes("visual") || f.toLowerCase().includes("diagram")
  );

  const currentPersona = lessonData?.config?.persona || lessonData?.data?.config?.persona || '';
  const isStoryteller = Boolean(
    typeof currentPersona === 'string' && (
      currentPersona.toLowerCase().includes("story") ||
      currentPersona.toLowerCase().includes("storyteller") ||
      currentPersona.toLowerCase().includes("story teller")
    )
  );

  // Active Board Color Theme & Freehand Drawing State
  const activeBoardTheme = resolveBoardTheme(userProfile?.boardColor, isStoryteller);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [strokesBySlide, setStrokesBySlide] = useState<Record<string, DrawStroke[]>>({});
  const [activeDrawTool, setActiveDrawTool] = useState<DrawTool>('pen');
  const [drawStrokeColor, setDrawStrokeColor] = useState<string>(() => activeBoardTheme.defaultInkColor);
  const [drawStrokeWidth, setDrawStrokeWidth] = useState<StrokeWidthKey>('md');

  useEffect(() => {
    setDrawStrokeColor(activeBoardTheme.defaultInkColor);
  }, [activeBoardTheme.id]);

  const handleAddStroke = useCallback((slideKey: string, stroke: DrawStroke) => {
    setStrokesBySlide((prev) => ({
      ...prev,
      [slideKey]: [...(prev[slideKey] || []), stroke],
    }));
  }, []);

  const handleUndoStroke = useCallback((slideKey: string) => {
    setStrokesBySlide((prev) => {
      const existing = prev[slideKey] || [];
      if (existing.length === 0) return prev;
      return {
        ...prev,
        [slideKey]: existing.slice(0, -1),
      };
    });
  }, []);

  const handleClearSlideStrokes = useCallback((slideKey: string) => {
    setStrokesBySlide((prev) => ({
      ...prev,
      [slideKey]: [],
    }));
  }, []);

  // Fullscreen tracking
  const toggleFullScreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.warn("Fullscreen toggle error", err);
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  // Mobile portrait orientation check: notifies users in portrait mode to rotate to landscape
  useEffect(() => {
    if (isPreClass) return;
    const checkPortraitTip = () => {
      const isPortrait = (window.innerHeight > window.innerWidth) || 
        (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(orientation: portrait)').matches);
      const isMobile = window.innerWidth <= 900;
      if (isPortrait && isMobile) {
        setIsPortraitMode(true);
        setShowLandscapeTip(true);
      } else {
        setIsPortraitMode(false);
        setShowLandscapeTip(false);
      }
    };

    checkPortraitTip();
    window.addEventListener('resize', checkPortraitTip);
    window.addEventListener('orientationchange', checkPortraitTip);
    return () => {
      window.removeEventListener('resize', checkPortraitTip);
      window.removeEventListener('orientationchange', checkPortraitTip);
    };
  }, [isPreClass]);

  // Storyteller background music: strictly active only in Storyteller persona and when not in preclass
  useEffect(() => {
    if (isStoryteller && !isPreClass) {
      storytellerBgm.start();
    } else {
      storytellerBgm.stop();
    }

    return () => {
      storytellerBgm.stop();
    };
  }, [isStoryteller, isPreClass]);

  // Global mount/unmount audio killer & 100% Ad-Free Classroom guarantee
  useEffect(() => {
    isMountedRef.current = true;

    // Ad-Free Guarantee: completely remove any residual Adsterra floating overlays or scripts
    const adsterraSelectors = [
      '[id*="adsterra"]',
      '[class*="adsterra"]',
      '[id*="at-cv-lightbox"]',
      '.at-cv-overlay',
      '[class*="at-cv"]',
      'div[style*="z-index: 2147483647"]',
      'div[style*="z-index: 9999999"]',
      'iframe[src*="bauval.org"]'
    ];
    document.querySelectorAll(adsterraSelectors.join(', ')).forEach(el => {
      try {
        if (el.id !== 'root' && !el.closest('#root')) {
          el.remove();
        }
      } catch (e) {}
    });

    return () => {
      isMountedRef.current = false;
      playbackSessionIdRef.current++;
      clearCaptionTimers();
      if (currentAudioSourceRef.current) {
        try { 
          currentAudioSourceRef.current.onended = null;
          currentAudioSourceRef.current.stop(); 
        } catch(e){}
        currentAudioSourceRef.current = null;
      }
      if (currentGainNodeRef.current) {
        try { currentGainNodeRef.current.disconnect(); } catch(e){}
        currentGainNodeRef.current = null;
      }
      if (audioContextRef.current) {
        try { audioContextRef.current.close(); } catch(e){}
        audioContextRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Clear running sentence timers
  const clearCaptionTimers = () => {
    lineTimersRef.current.forEach(t => clearTimeout(t));
    lineTimersRef.current = [];
  };

  // Play audio cleanly without noise, pops, or breaking
  const playAudioWithEmotion = useCallback(async (
    textWithEmotions: string, 
    bulletPointsToSync?: string[],
    preCachedBase64Wav?: string,
    currentStepRef?: any
  ) => {
    const sessionId = playbackSessionIdRef.current;
    if (!isMountedRef.current) return;
    clearCaptionTimers();
    setIsSlideNarrationComplete(false);
    setIsSpeaking(true);

    // Cancel any active speech synthesis
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    // Parse emotion tag for mascot pose
    const emotionMatch = textWithEmotions.match(/\[(.*?)\]/);
    if (emotionMatch && emotionMatch[1]) {
      setMascotPose(emotionMatch[1].toLowerCase());
    } else {
      setMascotPose('explaining');
    }

    const sentences = splitIntoSentences(textWithEmotions);
    if (sentences.length > 0 && playbackSessionIdRef.current === sessionId) {
      setCaptionLine(sentences[0]);
    }

    try {
      let base64Wav = preCachedBase64Wav || currentStepRef?.ttsAudio;

      if (!base64Wav) {
        // Fetch fresh TTS audio if not pre-saved
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({ 
            text: textWithEmotions, 
            voice: currentVoiceConfig.voice 
          })
        });

        if (!isMountedRef.current || playbackSessionIdRef.current !== sessionId) return;
        if (!res.ok) throw new Error("TTS fetch returned non-200");

        const json = await res.json();
        base64Wav = json.audio || json.audioContent;
        if (base64Wav && currentStepRef) {
          // Cache onto current step so it NEVER generates again!
          currentStepRef.ttsAudio = base64Wav;
        }
      }

      if (!base64Wav || !isMountedRef.current || playbackSessionIdRef.current !== sessionId) return;

      const ctx = getAudioContext();
      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch (e) {
          console.warn("AudioContext resume waiting for user interaction:", e);
        }
      }

      // If still suspended because browser blocked autoplay without gesture,
      // register a one-shot touch/click handler so user interaction immediately resumes audio
      if (ctx.state === 'suspended') {
        const resumeOnFirstTouch = async () => {
          try {
            await ctx.resume();
            window.removeEventListener('touchstart', resumeOnFirstTouch, true);
            window.removeEventListener('pointerdown', resumeOnFirstTouch, true);
            window.removeEventListener('click', resumeOnFirstTouch, true);
          } catch (e) {}
        };
        window.addEventListener('touchstart', resumeOnFirstTouch, true);
        window.addEventListener('pointerdown', resumeOnFirstTouch, true);
        window.addEventListener('click', resumeOnFirstTouch, true);
      }

      const binary = atob(base64Wav);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      const decodedBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
      if (!isMountedRef.current || playbackSessionIdRef.current !== sessionId) return;

      // Clean Audio PCM Smoothing: 10ms micro fade-in and 25ms end cosine fade-out
      // Eliminates DC clicks, end pops, and digital breaking without clipping speech
      const audioBuffer = smoothAudioBuffer(decodedBuffer);

      if (!analyserRef.current) {
        analyserRef.current = ctx.createAnalyser();
        analyserRef.current.fftSize = 256;
      }

      // Smoothly ramp down prior source to eliminate interruption clicks
      if (currentAudioSourceRef.current) {
        try { 
          if (currentGainNodeRef.current && ctx) {
            const now = ctx.currentTime;
            currentGainNodeRef.current.gain.cancelScheduledValues(now);
            currentGainNodeRef.current.gain.setValueAtTime(currentGainNodeRef.current.gain.value, now);
            currentGainNodeRef.current.gain.linearRampToValueAtTime(0, now + 0.03);
          }
          const oldSource = currentAudioSourceRef.current;
          setTimeout(() => {
            try { 
              oldSource.onended = null;
              oldSource.stop(); 
            } catch(e){}
          }, 35);
        } catch(e){}
      }

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;

      // Smooth GainNode: full 1.0 gain throughout dialogue, only gentle 15ms micro ramp at the absolute end
      const gainNode = ctx.createGain();
      const startTime = ctx.currentTime;
      gainNode.gain.setValueAtTime(1, startTime);
      const finalFadeStart = Math.max(0, audioBuffer.duration - 0.015);
      gainNode.gain.setValueAtTime(1, startTime + finalFadeStart);
      gainNode.gain.linearRampToValueAtTime(0, startTime + audioBuffer.duration);

      source.connect(gainNode);
      gainNode.connect(ctx.destination);
      if (analyserRef.current) {
        gainNode.connect(analyserRef.current);
      }
      currentGainNodeRef.current = gainNode;

      source.onended = () => {
        if (isMountedRef.current && playbackSessionIdRef.current === sessionId) {
          setMascotPose('neutral');
          setIsSpeaking(false);
          setIsSlideNarrationComplete(true);
        }
        setTimeout(() => {
          try {
            source.disconnect();
            gainNode.disconnect();
          } catch (e) {}
        }, 150);
      };

      currentAudioSourceRef.current = source;
      source.start(0);

      const durationMs = audioBuffer.duration * 1000;
      const sentenceInterval = durationMs / Math.max(1, sentences.length);

      // Schedule line-by-line captions synced to audio duration
      sentences.forEach((s, idx) => {
        if (idx === 0) return;
        const timer = setTimeout(() => {
          if (!isMountedRef.current || playbackSessionIdRef.current !== sessionId) return;
          setCaptionLine(s);

          // If bullet points exist, advance active line highlight line-by-line
          if (bulletPointsToSync && bulletPointsToSync.length > 0) {
            const mappedBulletIdx = Math.min(idx, bulletPointsToSync.length - 1);
            setActiveBulletIndex(mappedBulletIdx);
            setRevealedBulletCount(prev => Math.max(prev, mappedBulletIdx + 1));
          }
        }, idx * sentenceInterval);
        lineTimersRef.current.push(timer);
      });

      // Wait for audio playback to finish completely
      await new Promise(r => setTimeout(r, durationMs));
      if (isMountedRef.current && playbackSessionIdRef.current === sessionId) {
        setIsSpeaking(false);
        setIsSlideNarrationComplete(true);
        setActiveBulletIndex(-1);
        setRevealedBulletCount(bulletPointsToSync ? bulletPointsToSync.length : 10);
      }

    } catch (err) {
      if (!isMountedRef.current || playbackSessionIdRef.current !== sessionId) return;
      console.warn("Gemini TTS fallback to browser SpeechSynthesis:", err);

      // Clean browser voice speech fallback in user's language
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const cleanSpokenText = textWithEmotions.replace(/\[.*?\]/g, "").trim();
          const utterance = new SpeechSynthesisUtterance(cleanSpokenText || textWithEmotions);
          utterance.lang = currentVoiceConfig.lang || 'en-US';
          utterance.rate = 1.0;
          utterance.onstart = () => {
            if (isMountedRef.current && playbackSessionIdRef.current === sessionId) {
              setMascotPose('explaining');
              setIsSpeaking(true);
              setIsSlideNarrationComplete(false);
            }
          };
          utterance.onend = () => {
            if (isMountedRef.current && playbackSessionIdRef.current === sessionId) {
              setMascotPose('happy');
              setIsSpeaking(false);
              setIsSlideNarrationComplete(true);
              setActiveBulletIndex(-1);
              setRevealedBulletCount(bulletPointsToSync ? bulletPointsToSync.length : 10);
            }
          };
          window.speechSynthesis.speak(utterance);
        } catch (synthErr) {
          console.warn("SpeechSynthesis error:", synthErr);
        }
      }

      // Progress line-by-line synced with captions and blackboard bullets
      setIsSpeaking(true);
      for (let i = 0; i < sentences.length; i++) {
        if (!isMountedRef.current || playbackSessionIdRef.current !== sessionId) return;
        setCaptionLine(sentences[i]);
        if (bulletPointsToSync && bulletPointsToSync.length > 0) {
          const bIdx = Math.min(i, bulletPointsToSync.length - 1);
          setActiveBulletIndex(bIdx);
          setRevealedBulletCount(prev => Math.max(prev, bIdx + 1));
        }
        await new Promise(r => setTimeout(r, 2600));
        if (!isMountedRef.current || playbackSessionIdRef.current !== sessionId) return;
      }
      if (isMountedRef.current && playbackSessionIdRef.current === sessionId) {
        setMascotPose('happy');
        setIsSpeaking(false);
        setIsSlideNarrationComplete(true);
        setActiveBulletIndex(-1);
        setRevealedBulletCount(bulletPointsToSync ? bulletPointsToSync.length : 10);
      }
    }
  }, [currentVoiceConfig, lessonData]);

  // Load and apply a specific step from the lesson timeline
  const applyTimelineStep = useCallback(async (step: any, stepIdx: number, total: number) => {
    const sessionId = ++playbackSessionIdRef.current;
    setIsSlideNarrationComplete(false);
    setIsSpeaking(false);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (currentAudioSourceRef.current) {
      try { 
        currentAudioSourceRef.current.onended = null;
        currentAudioSourceRef.current.stop(); 
      } catch(e){}
      currentAudioSourceRef.current = null;
    }
    clearCaptionTimers();

    setIsChalkWiping(true);
    setTimeout(() => {
      if (isMountedRef.current && playbackSessionIdRef.current === sessionId) {
        setIsChalkWiping(false);
      }
    }, 900);

    const wb = step.whiteboardContent || step.whiteboard || step.board || {};
    const rawHeading = wb.heading || wb.title || wb.header || `Slide ${stepIdx + 1}`;
    setBoardHeading(rawHeading);

    let rawBullets = wb.bulletPoints || wb.bullet_points || wb.bullets || wb.points || wb.keyPoints || wb.key_points || wb.content || [];
    if (typeof rawBullets === 'string') {
      rawBullets = rawBullets
        .split('\n')
        .map((s: string) => s.replace(/^[-*•\d.]+\s*/, '').trim())
        .filter((s: string) => s.length > 0);
    } else if (!Array.isArray(rawBullets)) {
      rawBullets = [];
    }

    // Safeguard: Guarantee at least 3 bullet points are populated so board is NEVER empty
    if (rawBullets.length === 0) {
      const topicName = lessonData?.config?.topic || lessonData?.title || "Educational Topic";
      const dialogueText = step.spokenDialogue || step.bubbleCaption || "";
      const sentences = dialogueText.replace(/\[.*?\]/g, "").split(/[.!?]+/).map((s: string) => s.trim()).filter((s: string) => s.length > 8);
      if (sentences.length >= 2) {
        rawBullets = sentences.slice(0, 3).map((s: string, idx: number) => `**Core Concept ${idx + 1}**: ${s}`);
      } else {
        rawBullets = [
          `**Core Foundation**: Primary principles and definitions governing ${topicName}`,
          `**Step Analysis**: Critical interacting mechanisms and transformations`,
          `**Key Takeaway**: Essential application and boundary considerations`
        ];
      }
    }

    setBoardBullets(rawBullets);
    setBoardImage(wb.imageUrl || null);
    setBoardImageCaption(wb.imageCaption || undefined);
    setBoardDiagramType(wb.diagramType || undefined);
    setBoardDiagramLabels(wb.diagramLabels || []);
    setBoardMathEquation(wb.mathEquation || undefined);
    
    // Start with line 1 revealed
    setActiveBulletIndex(0);
    setRevealedBulletCount(1);

    const spoken = step.spokenDialogue || step.bubbleCaption || "";
    if (spoken && isMountedRef.current && playbackSessionIdRef.current === sessionId) {
      await playAudioWithEmotion(spoken, rawBullets, step.ttsAudio, step);
    } else if (isMountedRef.current && playbackSessionIdRef.current === sessionId) {
      setIsSpeaking(false);
      setIsSlideNarrationComplete(true);
      setActiveBulletIndex(-1);
      setRevealedBulletCount(rawBullets.length);
    }
  }, [playAudioWithEmotion, lessonData]);

  /**
   * Fresh Quiz Generator for Lessons
   * Always synthesizes fresh, relevant assessment questions related directly to the lesson explained.
   * Runs freshly whenever a saved lesson is played or when explicitly requested.
   */
  const fetchFreshQuiz = useCallback(async (customTimeline?: any[]) => {
    if (!isMountedRef.current) return;
    setIsQuizLoading(true);
    try {
      const activeTimeline = customTimeline || timeline;
      const topic = lessonData?.config?.topic || lessonData?.title || boardHeading || "Lesson Topic";
      const language = currentLanguage || "English";
      const gradeLevel = lessonData?.config?.classLevel || "Class 10";

      // Extract comprehensive summary of what was actually explained across the slides
      let lessonSummary = "";
      if (Array.isArray(activeTimeline) && activeTimeline.length > 0) {
        lessonSummary = activeTimeline.map((step: any, idx: number) => {
          const heading = step.whiteboardContent?.heading || `Slide ${idx + 1}`;
          const bullets = Array.isArray(step.whiteboardContent?.bulletPoints)
            ? step.whiteboardContent.bulletPoints.join('; ')
            : '';
          const dialogue = step.spokenDialogue || step.bubbleCaption || '';
          return `Slide ${idx + 1} (${heading}): ${bullets}. Spoken explanation: ${dialogue}`;
        }).join('\n\n');
      }

      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          language,
          gradeLevel,
          lessonSummary: lessonSummary || `Core foundations, mechanisms, equations, and applications of ${topic}`,
          count: 4
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (isMountedRef.current && Array.isArray(data.quiz) && data.quiz.length >= 3) {
          setQuizQuestions(data.quiz.slice(0, 5));
          return;
        }
      }
    } catch (err) {
      console.warn("[LiveClassroom] Failed to fetch fresh quiz:", err);
    } finally {
      if (isMountedRef.current) {
        setIsQuizLoading(false);
      }
    }
  }, [timeline, lessonData, boardHeading, currentLanguage]);

  const handleQuizSubmit = (score: number, total: number) => {
    setMascotPose(score === total ? "celebrating" : score >= total * 0.7 ? "happy" : "explaining");
    setCaptionLine(`Quiz completed! You scored ${score} out of ${total}. Review explanations below.`);
  };

  const handleRetakeQuiz = () => {
    setMascotPose("thinking");
    setCaptionLine("Retaking quiz! Answer each question thoughtfully.");
  };

  const handleGenerateFreshQuiz = () => {
    setMascotPose("explaining");
    setCaptionLine("Generating fresh assessment questions for this lesson...");
    fetchFreshQuiz();
  };

  // Initial startup: generate or load lesson steps exactly once per lesson
  useEffect(() => {
    const lessonKey = lessonData?.id || lessonData?.title || 'active-lesson';
    if (initializedLessonIdRef.current === lessonKey) {
      return;
    }
    initializedLessonIdRef.current = lessonKey;

    const initLesson = async () => {
      if (isMountedRef.current) setIsReady(true);

      // Check if timeline was generated by GeneratingClassroom or loaded from Saved Content
      let existingTimeline = lessonData?.timeline || 
                             lessonData?.data?.timeline || 
                             (lessonData?.data?.data && lessonData?.data?.data?.timeline) ||
                             (Array.isArray(lessonData?.data) ? lessonData?.data : undefined);

      if (typeof existingTimeline === 'string') {
        try { existingTimeline = JSON.parse(existingTimeline); } catch (e) {}
      }

      const isFromSaved = Boolean(
        lessonData?.isLoadedFromSaved || 
        lessonData?.loadedFromSaved ||
        lessonData?.data?.isLoadedFromSaved ||
        lessonData?.data?.loadedFromSaved ||
        lessonData?.isSavedLesson ||
        lessonData?.data?.isSavedLesson ||
        lessonData?.type === 'lesson'
      );

      if (isDemo || isFromSaved || (existingTimeline && Array.isArray(existingTimeline) && existingTimeline.length > 0)) {
        // STRICT REQUIREMENT: If loaded from Demo or Saved Content, NEVER GENERATE AGAIN!
        // Immediately load the saved timeline into state and display slide 1
        const timelineToUse = (existingTimeline && Array.isArray(existingTimeline) && existingTimeline.length > 0)
          ? existingTimeline
          : (lessonData?.timeline || [
              {
                timestamp: "Slide 1: Overview & Review",
                teacherGesture: "happy",
                spokenDialogue: `Welcome back! Let us review the key principles of ${lessonData?.title || "our saved lesson"} right here on the blackboard.`,
                bubbleCaption: `Reviewing ${lessonData?.title || "Saved Content"}`,
                whiteboardContent: {
                  heading: lessonData?.title || "Saved Lesson",
                  bulletPoints: [
                    `Reviewing core concepts and principles of ${lessonData?.title || "this topic"}`,
                    "Key high-yield takeaways and operational steps from your saved session",
                    "Ready for active review, doubts, and interactive practice"
                  ],
                  diagramType: "none"
                }
              }
            ]);

        setTimeline(timelineToUse);
        setCurrentStepIndex(0);
        await applyTimelineStep(timelineToUse[0], 0, timelineToUse.length);

        // If Demo lesson, use permanent interactive quiz tied to lesson directly (0ms latency, no API call)
        if (isDemo && Array.isArray(lessonData?.quiz) && lessonData.quiz.length > 0) {
          setQuizQuestions(lessonData.quiz);
        } else {
          // Fresh Quiz Generation for regular Saved Lessons
          fetchFreshQuiz(timelineToUse);
        }
        return;
      }

      // If no timeline yet (fresh new generation from prompt), generate multi-slide lesson with Gemini
      try {
        const topic = lessonData?.config?.topic || lessonData?.title || "Educational Topic";
        const persona = lessonData?.config?.persona || "Friendly Mentor";
        const focusArea = lessonData?.config?.focusArea || [];
        setBoardHeading(topic);
        setBoardBullets(["Connecting to AI Classroom Engine...", `Preparing blackboard slides with ${persona}...`]);
        setCaptionLine(`Preparing lesson slides for "${topic}" in ${currentLanguage}...`);
        
        const token = await getIdToken();
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch("/api/generate-lesson", {
          method: "POST",
          headers,
          body: JSON.stringify({
            customTopic: topic,
            prompt: topic,
            persona: persona,
            focusArea: focusArea,
            language: currentLanguage,
            gradeLevel: lessonData?.config?.classLevel || "Class 10",
            voice: currentVoiceConfig.voice
          })
        });

        if (res.ok) {
          const data = await res.json();
          if (isMountedRef.current && data.timeline && Array.isArray(data.timeline) && data.timeline.length > 0) {
            setTimeline(data.timeline);
            setCurrentStepIndex(0);
            await applyTimelineStep(data.timeline[0], 0, data.timeline.length);
            if (Array.isArray(data.quiz) && data.quiz.length >= 3) {
              setQuizQuestions(data.quiz.slice(0, 5));
            } else {
              fetchFreshQuiz(data.timeline);
            }
            return;
          }
        }
      } catch (e) {
        console.warn("Auto-generate lesson failed, using multi-slide interactive deck", e);
      }

      // Fallback multi-slide timeline in current language
      if (isMountedRef.current) {
        const topic = lessonData?.config?.topic || lessonData?.title || "Interactive Lesson";
        const fallbackSteps = [
          {
            timestamp: "Slide 1: Core Overview",
            teacherGesture: "explaining",
            spokenDialogue: `Let us begin with the core definition and purpose of ${topic}. Notice how the central concept anchors the rest of the lesson.`,
            bubbleCaption: `Core overview of ${topic}`,
            whiteboardContent: {
              heading: `${topic}: Core Overview`,
              bulletPoints: [
                `**Core Definition**: What fundamentally defines ${topic}`,
                "**Governing Context**: How this principle operates in practice",
                "**Key Purpose**: Why this concept is essential to understand"
              ],
              diagramType: "concept_map",
              diagramLabels: ["Definition", "Mechanism", "Application"]
            }
          },
          {
            timestamp: "Slide 2: Foundations & Principles",
            teacherGesture: "explaining",
            spokenDialogue: `Now let us examine the foundational principles of ${topic}. Each key variable links directly to the system structure.`,
            bubbleCaption: `Essential foundations of ${topic}`,
            whiteboardContent: {
              heading: "Key Foundations & Terms",
              bulletPoints: [
                "**Primary Rule**: Core rules and formal definitions",
                "**Active Variables**: How force, logic, or energy flows through the system",
                "**Boundary Conditions**: Key operational constraints to verify"
              ],
              diagramType: "process_flow",
              diagramLabels: ["Input", "System Rule", "Outcome"]
            }
          },
          {
            timestamp: "Slide 3: Deep Dive & Derivation",
            teacherGesture: "writing",
            spokenDialogue: `Follow the step-by-step derivation and governing mathematical relationship on the board.`,
            bubbleCaption: `Step-by-step deep dive into ${topic}`,
            whiteboardContent: {
              heading: "Step-by-Step Mechanism",
              bulletPoints: [
                "**Step 1**: Isolate the principal parameters and given state",
                "**Step 2**: Apply the governing scientific law or formula",
                "**Step 3**: Compute and verify the quantitative or structural result"
              ],
              mathEquation: "f(x) = \\sum_{i=1}^n a_i x^i",
              diagramType: "process_flow",
              diagramLabels: ["Parameters", "Governing Law", "Verified Result"]
            }
          },
          {
            timestamp: "Slide 4: Practical Applications",
            teacherGesture: "pointing_whiteboard",
            spokenDialogue: `Here is how ${topic} applies directly in real-world engineering, science, and standard problem scenarios.`,
            bubbleCaption: `Real-world applications of ${topic}`,
            whiteboardContent: {
              heading: "Practical Applications",
              bulletPoints: [
                "**Applied Engineering**: Modern industrial and technological uses",
                "**Natural Systems**: Observable phenomena in everyday environments",
                "**Worked Evidence**: Concrete conditions you can analyze"
              ],
              diagramType: "anatomy_chart",
              diagramLabels: ["Source", "Process", "Application"]
            }
          },
          {
            timestamp: "Slide 5: Summary & Key Checks",
            teacherGesture: "explaining",
            spokenDialogue: `Review these essential takeaways and verification checks so you avoid common analytical mistakes.`,
            bubbleCaption: `Summary and key verification checks`,
            whiteboardContent: {
              heading: "Summary & Verification Checks",
              bulletPoints: [
                "**First Principle**: Establish underlying assumptions before applying formulas",
                "**Common Error**: Distinguish root causes from secondary effects",
                "**Verification**: Always check units and boundary conditions"
              ],
              diagramType: "concept_map",
              diagramLabels: ["Assumptions", "Derivation", "Units Check"]
            }
          }
        ];
        setTimeline(fallbackSteps);
        setCurrentStepIndex(0);
        await applyTimelineStep(fallbackSteps[0], 0, fallbackSteps.length);
        fetchFreshQuiz(fallbackSteps);
      }
    };

    initLesson();
  }, [lessonData, currentLanguage, currentVoiceConfig, applyTimelineStep, fetchFreshQuiz]);

  const handleReplayCurrentSlide = () => {
    if (timeline[currentStepIndex]) {
      applyTimelineStep(timeline[currentStepIndex], currentStepIndex, timeline.length);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (currentAudioSourceRef.current) {
        try {
          currentAudioSourceRef.current.onended = null;
          currentAudioSourceRef.current.stop();
        } catch (e) {}
        currentAudioSourceRef.current = null;
      }
      clearCaptionTimers();
      setIsSpeaking(false);
      setIsSlideNarrationComplete(false);

      const newIdx = currentStepIndex - 1;
      setCurrentStepIndex(newIdx);
      if (timeline[newIdx]) {
        applyTimelineStep(timeline[newIdx], newIdx, timeline.length);
      }
    }
  };

  const handleNextStep = () => {
    if (currentStepIndex < timeline.length - 1) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (currentAudioSourceRef.current) {
        try {
          currentAudioSourceRef.current.onended = null;
          currentAudioSourceRef.current.stop();
        } catch (e) {}
        currentAudioSourceRef.current = null;
      }
      clearCaptionTimers();
      setIsSpeaking(false);
      setIsSlideNarrationComplete(false);

      const newIdx = currentStepIndex + 1;
      setCurrentStepIndex(newIdx);
      if (timeline[newIdx]) {
        applyTimelineStep(timeline[newIdx], newIdx, timeline.length);
      }
    }
  };

  // Student asking a doubt
  const submitQuestionText = async (doubtQuestion: string) => {
    if (!doubtQuestion.trim()) return;
    if (isDemo && !currentUser) {
      triggerDemoRestriction();
      return;
    }
    clearCaptionTimers();
    setIsAnsweringDoubt(true);
    setAskText("");
    
    setCaptionLine(`"${doubtQuestion}"`);

    setIsChalkWiping(true);
    setBoardHeading("Analyzing Question...");
    setBoardBullets(["Reviewing student question...", "Formatting clear step-by-step notes..."]);
    setBoardImage(null);
    setMascotPose("thinking");
    setTimeout(() => setIsChalkWiping(false), 900);

    try {
      const token = await getIdToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/ask-doubt", {
        method: "POST",
        headers,
        body: JSON.stringify({
          doubt: doubtQuestion,
          lessonContext: {
            title: boardHeading,
            currentWhiteboard: {
              heading: boardHeading,
              bulletPoints: boardBullets
            },
            config: lessonData?.config
          },
          language: currentLanguage,
          gradeLevel: lessonData?.config?.classLevel || "Class 10"
        })
      });

      const data = await res.json();
      
      if (data.whiteboardChanges) {
        setBoardHeading(data.whiteboardChanges.heading || "Explanation");
        const bullets = data.whiteboardChanges.bulletPoints || [];
        setBoardBullets(bullets);
        setBoardMathEquation(data.whiteboardChanges.mathEquation || undefined);
        setBoardDiagramType(data.whiteboardChanges.diagramType || undefined);
        setActiveBulletIndex(0);
        setRevealedBulletCount(1);
      }

      if (data.dialogue) {
        await playAudioWithEmotion(data.dialogue, data.whiteboardChanges?.bulletPoints);
      }

      if (data.transitionBack) {
        await playAudioWithEmotion(data.transitionBack);
      }

    } catch (err) {
      console.error("Ask doubt error:", err);
      setCaptionLine("Sorry, couldn't process that question. Please try asking again.");
    } finally {
      setIsAnsweringDoubt(false);
    }
  };

  const submitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemo && !currentUser) {
      triggerDemoRestriction();
      return;
    }
    submitQuestionText(askText);
  };

  // Raise hand to speak a question
  const handleRaiseHand = async () => {
    if (isDemo && !currentUser) {
      triggerDemoRestriction();
      return;
    }
    if (isListening) return;
    setIsListening(true);
    setCaptionLine("[curious] Yes, what's your question?");
    await playAudioWithEmotion("[curious] Yes? What is your question?");
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = currentVoiceConfig.lang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setAskText(transcript);
        submitQuestionText(transcript);
      };
      recognition.onspeechend = () => {
        recognition.stop();
        setIsListening(false);
      };
      recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
        setCaptionLine("Didn't catch that clearly. Please type your doubt in the box below.");
      };
      recognition.start();
    } else {
      setCaptionLine("Speech recognition is unavailable in this browser. Please type your doubt.");
      setIsListening(false);
    }
  };

  const handleUserInteraction = () => {
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume().catch(() => {});
    }
  };

  return (
    <div onClickCapture={handleUserInteraction} className="fixed inset-0 w-full h-full bg-slate-950 text-white overflow-hidden z-[100] flex flex-col">
      {/* PRE-CLASS LOADING OVERLAY */}
      <AnimatePresence>
        {isPreClass && !isReady && (
          <motion.div 
            initial={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            transition={{ duration: 0.7 }}
            className={`absolute inset-0 z-[150] flex flex-col items-center justify-center p-8 text-center ${isDarkMode ? 'bg-slate-950' : 'bg-slate-50'}`}
          >
            <Loader2 className="w-14 h-14 text-indigo-500 animate-spin mb-6" />
            <h2 className={`text-3xl font-black mb-3 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Preparing Full-Screen Classroom...
            </h2>
            <p className={`max-w-md text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Connecting 2D AI Board Explainer, chalkboard notes, and curriculum...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PRE-CLASSROOM SPLASH SCREEN */}
      <AnimatePresence>
        {isPreClass && isReady && (
          <motion.div
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            transition={{ duration: 0.5 }}
            className="absolute inset-0 z-[140]"
          >
            <PreClassroom 
              lessonData={lessonData}
              onEnter={onPreClassEnter || (() => {})}
              onSaveLater={onPreClassSave || (() => {})}
              onGoHome={onPreClassGoHome || (() => {})}
              isDarkMode={isDarkMode}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* FULL-SCREEN IMMERSIVE CLASSROOM */}
      {!isPreClass && isReady && (
        <div className={`flex-1 w-full h-full flex flex-col overflow-hidden transition-colors ${
          isDarkMode ? 'bg-[#070B16] text-[#F8FAFF]' : 'bg-[#F8FAFF] text-[#0F172A]'
        }`}>
          
          {/* TOP CLASSROOM NAVIGATION BAR - Clean, Mobile & Landscape Optimized */}
          <header className={`h-12 sm:h-14 landscape:h-10 border-b backdrop-blur-xl px-2 sm:px-4 landscape:px-2.5 flex items-center justify-between gap-1.5 sm:gap-2 shrink-0 z-30 shadow-sm overflow-hidden ${
            isDarkMode
              ? 'bg-[#0F172A]/95 border-indigo-900/50 text-[#F8FAFF]'
              : 'bg-[#EEF2FF]/95 border-indigo-200/80 text-[#0F172A]'
          }`}>
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <img
                src="/assets/aistudio/file_0000000093f4820ab669d2106aca59f7_d9cc0e61.png"
                alt="ClassroomLM Logo"
                className="w-6 h-6 sm:w-7 sm:h-7 landscape:w-5 landscape:h-5 rounded-xl object-cover shrink-0 shadow-sm"
              />
              <h2 className="font-display text-xs sm:text-sm md:text-base font-bold tracking-[-0.03em] leading-[1.1] truncate min-w-0">
                {lessonData?.title || "ClassroomLM Live Session"}
              </h2>
              <span className={`font-ui text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-medium hidden lg:inline shrink-0 border ${
                isDarkMode
                  ? 'bg-indigo-950/70 text-indigo-300 border-indigo-700/50'
                  : 'bg-white/90 text-indigo-700 border-indigo-200'
              }`}>
                {lessonData?.config?.classLevel || "Class 10"} · {currentLanguage}
              </span>
            </div>

            {/* Center Switcher: Slides vs Quiz */}
            <div className={`flex items-center rounded-full p-0.5 sm:p-1 border shadow-inner shrink-0 ${
              isDarkMode
                ? 'bg-[#161E35] border-indigo-900/60'
                : 'bg-[#F1F5F9] border-indigo-200/80'
            }`}>
              <button
                type="button"
                onClick={() => setIsQuizActive(false)}
                className={`font-ui rounded-full px-2 sm:px-3 py-1 landscape:py-0.5 text-[10px] sm:text-xs font-semibold m3-spring active:scale-95 transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  !isQuizActive
                    ? 'bg-[#0F172A] dark:bg-indigo-600 text-white shadow-md'
                    : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
                title="View lesson blackboard slides"
              >
                <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span className="hidden sm:inline">Slides</span>
                <span className="tabular-nums">({currentStepIndex + 1}/{Math.max(1, timeline.length)})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsQuizActive(true);
                  if (quizQuestions.length === 0 && !isQuizLoading) {
                    fetchFreshQuiz();
                  }
                }}
                className={`font-ui rounded-full px-2 sm:px-3 py-1 landscape:py-0.5 text-[10px] sm:text-xs font-semibold m3-spring active:scale-95 transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  isQuizActive
                    ? 'bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-bold shadow-md'
                    : currentStepIndex >= timeline.length - 1
                    ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-400/50 animate-pulse'
                    : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
                title="Take 3-5 assessment questions based on this lesson"
              >
                <Award className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>Quiz</span>
                {quizQuestions.length > 0 && (
                  <span className="hidden md:inline text-[10px] opacity-80 tabular-nums">({quizQuestions.length} Qs)</span>
                )}
              </button>
            </div>
            
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {/* Storyteller Background Music Toggle (Active strictly in Storyteller persona) */}
              {isStoryteller && (
                <button
                  type="button"
                  onClick={() => {
                    const unmuted = storytellerBgm.toggleMute();
                    setIsStoryBgmActive(unmuted);
                  }}
                  className={`font-ui px-2 sm:px-2.5 py-1 landscape:py-0.5 rounded-full text-[10px] sm:text-xs font-semibold m3-spring active:scale-95 transition-all flex items-center gap-1 shadow-sm shrink-0 cursor-pointer whitespace-nowrap ${
                    isStoryBgmActive 
                      ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-400/50 hover:bg-amber-500/30' 
                      : isDarkMode ? 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white' : 'bg-[#F1F5F9] text-slate-600 border border-slate-200'
                  }`}
                  title={isStoryBgmActive ? "Story Music Playing (Low Volume) - Click to Mute" : "Story Music Muted - Click to Play"}
                >
                  <span className="sm:hidden">{isStoryBgmActive ? "🎵" : "🔇"}</span>
                  <span className="hidden sm:inline">{isStoryBgmActive ? "🎵 Music" : "🔇 Muted"}</span>
                </button>
              )}

              {/* Portrait mode screen rotation helper button */}
              {isPortraitMode && (
                <button
                  type="button"
                  onClick={() => setShowLandscapeTip(prev => !prev)}
                  className="font-ui w-8 h-8 sm:w-auto sm:h-auto sm:px-2.5 sm:py-1 rounded-full text-[10px] font-semibold bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-400/40 flex items-center justify-center gap-1 shrink-0 hover:bg-cyan-500/25 m3-spring active:scale-95 transition-all"
                  title="Rotate your screen for the best experience"
                  aria-label="Rotate screen tip"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                  <span className="hidden md:inline">Rotate</span>
                </button>
              )}

              {/* Fullscreen Toggle Button */}
              <button
                onClick={toggleFullScreen}
                className={`w-8 h-8 sm:w-9 sm:h-9 landscape:w-7 landscape:h-7 flex items-center justify-center rounded-full border m3-spring active:scale-95 transition-all shrink-0 cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#161E35] hover:bg-indigo-900/50 text-slate-200 border-indigo-800/60'
                    : 'bg-white/90 hover:bg-indigo-50 text-[#0F172A] border-indigo-200'
                }`}
                title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
                aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>

              {/* Exit Button */}
              <button 
                onClick={onExit}
                className="font-ui px-2 sm:px-3 py-1 sm:py-1.5 landscape:py-0.5 landscape:px-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs landscape:text-[11px] font-semibold flex items-center gap-1 m3-spring active:scale-95 transition-all shadow-sm shrink-0 cursor-pointer whitespace-nowrap"
                title="Leave Classroom"
                aria-label="Leave Classroom"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">Leave Class</span>
              </button>
            </div>
          </header>

          {/* Mobile Landscape Tip: Clear, helpful toast when user takes lesson in portrait mode */}
          <AnimatePresence>
            {showLandscapeTip && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.95 }}
                transition={{ duration: 0.25 }}
                className="fixed top-12 sm:top-14 inset-x-0 mx-auto max-w-sm px-3 z-[120] pointer-events-none flex justify-center"
              >
                <div className="font-ui pointer-events-auto bg-[#0F172A]/95 border border-cyan-400/70 text-cyan-200 shadow-[0_10px_35px_rgba(15,23,42,0.45)] ring-2 ring-cyan-400/25 backdrop-blur-2xl rounded-full px-3.5 py-2 flex items-center gap-2 text-xs font-medium">
                  <RotateCcw className="w-3.5 h-3.5 text-cyan-400 shrink-0 animate-spin [animation-duration:3s]" />
                  <span>Rotate your screen to landscape for the best experience!</span>
                  <button
                    type="button"
                    onClick={() => setShowLandscapeTip(false)}
                    className="ml-1 text-slate-400 hover:text-white p-1 rounded-full transition-colors"
                    title="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* MAIN CLASSROOM STAGE: SPACIOUS M3 EXPRESSIVE BOARD + FLOATING PILL TOOLBAR */}
          <main className={`flex-1 w-full relative overflow-hidden flex flex-col p-1.5 sm:p-3 md:p-4 landscape:p-1 min-h-0 ${
            isDarkMode ? 'bg-[#070B16]' : 'bg-[#F8FAFF]'
          }`}>
            {/* Subtle Ambient Neural Glow Behind Active Classroom Stage */}
            <div
              className={`pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[220px] rounded-full blur-3xl transition-opacity duration-700 ${
                isSpeaking || isAnsweringDoubt
                  ? 'opacity-45 animate-neural-breathe bg-gradient-to-r from-cyan-400/35 via-indigo-500/30 to-violet-500/35'
                  : 'opacity-20 bg-gradient-to-r from-cyan-400/20 via-indigo-500/20 to-violet-500/20'
              }`}
            />

            {/* FLOATING PILL-SHAPED CLASSROOM TOOLBAR (AI Search, Magic Lens, Smart Calculator, Quiz) */}
            <div className="relative z-20 shrink-0 mb-1.5 sm:mb-2.5 landscape:mb-1 flex justify-center">
              <div
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-1.5 py-1 sm:px-2 sm:py-1.5 landscape:px-1.5 landscape:py-0.5 backdrop-blur-xl border shadow-lg max-w-full overflow-x-auto scrollbar-none ${
                  isDarkMode
                    ? 'bg-[#0F172A]/90 border-indigo-500/35 text-[#F8FAFF] shadow-[0_8px_30px_rgba(2,6,23,0.65)]'
                    : 'bg-[#EEF2FF]/95 border-indigo-200/90 text-[#0F172A] shadow-[0_8px_26px_rgba(79,70,229,0.12)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => openSearch()}
                  className={`font-ui min-h-[42px] sm:min-h-[48px] landscape:min-h-[30px] landscape:h-7 px-3 sm:px-4 landscape:px-2.5 rounded-full text-xs landscape:text-[11px] font-semibold flex items-center gap-1.5 m3-spring active:scale-95 transition-all shrink-0 cursor-pointer whitespace-nowrap ${
                    isDarkMode
                      ? 'hover:bg-indigo-500/20 text-cyan-200'
                      : 'hover:bg-white text-[#0F172A]'
                  }`}
                  title="Open AI Chalkboard Search"
                >
                  <SearchIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-500 dark:text-cyan-400 shrink-0" />
                  <span>AI Search</span>
                </button>

                <button
                  type="button"
                  onClick={() => openMagicChoice()}
                  className={`font-ui min-h-[42px] sm:min-h-[48px] landscape:min-h-[30px] landscape:h-7 px-3 sm:px-4 landscape:px-2.5 rounded-full text-xs landscape:text-[11px] font-semibold flex items-center gap-1.5 m3-spring active:scale-95 transition-all shrink-0 cursor-pointer whitespace-nowrap ${
                    isDarkMode
                      ? 'hover:bg-violet-500/20 text-violet-200'
                      : 'hover:bg-white text-[#0F172A]'
                  }`}
                  title="Scan a problem with Magic Lens"
                >
                  <Wand2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-violet-500 dark:text-violet-400 shrink-0" />
                  <span>Magic Lens</span>
                </button>

                <button
                  type="button"
                  onClick={openCalculator}
                  className={`font-ui min-h-[42px] sm:min-h-[48px] landscape:min-h-[30px] landscape:h-7 px-3 sm:px-4 landscape:px-2.5 rounded-full text-xs landscape:text-[11px] font-semibold flex items-center gap-1.5 m3-spring active:scale-95 transition-all shrink-0 cursor-pointer whitespace-nowrap ${
                    isDarkMode
                      ? 'hover:bg-emerald-500/20 text-emerald-200'
                      : 'hover:bg-white text-[#0F172A]'
                  }`}
                  title="Open Smart Scientific Calculator"
                >
                  <Calculator className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                  <span>Calculator</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsQuizActive(prev => !prev);
                    if (!isQuizActive && quizQuestions.length === 0 && !isQuizLoading) {
                      fetchFreshQuiz();
                    }
                  }}
                  className={`font-ui min-h-[42px] sm:min-h-[48px] landscape:min-h-[30px] landscape:h-7 px-3 sm:px-4 landscape:px-2.5 rounded-full text-xs landscape:text-[11px] font-semibold flex items-center gap-1.5 m3-spring active:scale-95 transition-all shrink-0 cursor-pointer whitespace-nowrap ${
                    isQuizActive
                      ? 'bg-[#0F172A] dark:bg-gradient-to-r dark:from-cyan-400 dark:to-indigo-500 text-white dark:text-slate-950 shadow-md'
                      : isDarkMode
                      ? 'hover:bg-indigo-500/20 text-amber-200'
                      : 'hover:bg-white text-[#0F172A]'
                  }`}
                  title="Toggle Interactive Lesson Quiz"
                >
                  <Award className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${isQuizActive ? 'text-cyan-300 dark:text-slate-950' : 'text-amber-500 dark:text-amber-400'}`} />
                  <span>{isQuizActive ? 'Back to Board' : 'Quiz'}</span>
                </button>
              </div>
            </div>

            {/* Full-Screen Blackboard */}
            <section className="relative z-10 w-full h-full min-w-0 flex-1 flex flex-col min-h-0">
              <div className="relative flex-1 min-h-0 w-full h-full">
                {isChalkWiping && (
                  <motion.div 
                    initial={{ x: "-100%" }}
                    animate={{ x: "100%" }}
                    transition={{ duration: 0.9, ease: "easeInOut" }}
                    className="absolute inset-0 z-50 flex items-center shadow-2xl pointer-events-none"
                  >
                    <div className="w-24 md:w-32 h-full bg-emerald-300/30 blur-2xl" />
                    <div className="w-[150%] h-full bg-[#0c201a]" />
                  </motion.div>
                )}
                {isQuizActive ? (
                  <InteractiveQuiz2D
                    questions={quizQuestions}
                    isLoading={isQuizLoading}
                    topic={lessonData?.title || boardHeading || "Lesson Quiz"}
                    isDarkMode={isDarkMode}
                    onSubmitQuiz={handleQuizSubmit}
                    onRetakeQuiz={handleRetakeQuiz}
                    onGenerateFreshQuiz={handleGenerateFreshQuiz}
                    onReturnToSlides={() => setIsQuizActive(false)}
                    onLaunchMiniGame={() => setIsMiniGameActive(true)}
                  />
                ) : (
                  <Blackboard2D 
                    heading={boardHeading} 
                    bullets={boardBullets} 
                    image={boardImage}
                    imageCaption={boardImageCaption}
                    diagramType={boardDiagramType}
                    diagramLabels={boardDiagramLabels}
                    mathEquation={boardMathEquation}
                    activeLineIndex={activeBulletIndex}
                    revealedCount={revealedBulletCount}
                    isVisualDiagramsSelected={isVisualDiagramsSelected}
                    isStoryteller={isStoryteller}
                    theme={activeBoardTheme}
                    slideKey={`slide-${currentStepIndex}`}
                    isDrawingMode={isDrawingMode}
                    onToggleDrawingMode={() => setIsDrawingMode(prev => !prev)}
                    strokesBySlide={strokesBySlide}
                    activeTool={activeDrawTool}
                    setActiveTool={setActiveDrawTool}
                    strokeColor={drawStrokeColor}
                    setStrokeColor={setDrawStrokeColor}
                    strokeWidthKey={drawStrokeWidth}
                    setStrokeWidthKey={setDrawStrokeWidth}
                    onAddStroke={handleAddStroke}
                    onUndoStroke={handleUndoStroke}
                    onClearSlideStrokes={handleClearSlideStrokes}
                  />
                )}
              </div>
            </section>
          </main>

          {/* DEDICATED FLOATING SUBTITLES HUD - Sleek, compact chip that preserves chalkboard space */}
          <div className="absolute bottom-12 sm:bottom-16 landscape:bottom-10 inset-x-0 mx-auto max-w-sm sm:max-w-xl px-2 z-30 pointer-events-none flex justify-center">
            <AnimatePresence mode="wait">
              {captionLine && (
                <motion.div 
                  key={captionLine}
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className={`pointer-events-auto px-3.5 py-1.5 landscape:py-0.5 ${
                    isStoryteller 
                      ? 'bg-purple-950/95 border-amber-400/50 shadow-[0_4px_20px_rgba(0,0,0,0.8)] ring-1 ring-amber-400/30' 
                      : 'bg-[#0F172A]/95 border-cyan-400/40 shadow-lg ring-1 ring-cyan-500/20'
                  } backdrop-blur-xl rounded-full border max-w-full`}
                >
                  <p className={`font-sans text-[11px] sm:text-xs landscape:text-[10px] font-medium ${
                    isStoryteller ? 'text-amber-100' : 'text-white/95'
                  } leading-[1.5] tracking-wide text-center line-clamp-1 sm:line-clamp-2 px-1`}>
                    {captionLine}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Non-intrusive Demo Mode Toast Notification */}
          <AnimatePresence>
            {demoPromptMessage && (
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className={`fixed bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 sm:px-5 py-3 rounded-[24px] border shadow-[0_12px_40px_rgba(15,23,42,0.45)] backdrop-blur-2xl pointer-events-auto max-w-[92vw] ${
                  isDarkMode
                    ? 'bg-[#0F172A]/95 border-amber-500/60 text-white'
                    : 'bg-[#EEF2FF]/95 border-amber-400/70 text-[#0F172A]'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-500 dark:text-amber-400 shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="font-ui text-xs sm:text-sm font-semibold">
                    {demoPromptMessage}
                  </span>
                  <span className={`font-sans text-[10px] sm:text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Live doubts and interactive voice Q&A require signing in.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDemoPromptMessage(null);
                    openAuthModal("Please sign in to use this feature");
                  }}
                  className="font-ui ml-1 sm:ml-2 px-3.5 py-2 rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-semibold text-xs shadow-md m3-spring active:scale-95 transition-all shrink-0"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setDemoPromptMessage(null)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
                  title="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* DOCKED BOTTOM CONTROL BAR - FITS IN ONE LINE */}
          <footer className={`relative w-full h-11 sm:h-15 landscape:h-9 border-t backdrop-blur-xl px-2 sm:px-3 landscape:px-2 py-1 landscape:py-0.5 flex items-center justify-between gap-1 sm:gap-2 z-40 shrink-0 shadow-[0_-8px_30px_rgba(15,23,42,0.18)] overflow-x-auto scrollbar-none flex-nowrap ${
            isDarkMode
              ? 'bg-[#0F172A]/95 border-indigo-900/60 text-[#F8FAFF]'
              : 'bg-[#EEF2FF]/95 border-indigo-200/80 text-[#0F172A]'
          }`}>
            
            {/* Left Action Buttons: Raise Hand & Replay Voice */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {/* Raise Hand: Voice Doubt input */}
              <button
                type="button"
                onClick={handleRaiseHand}
                className={`font-ui flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 landscape:py-0.5 rounded-full font-semibold text-xs landscape:text-[11px] m3-spring active:scale-95 transition-all shadow-sm shrink-0 cursor-pointer ${
                  isListening
                    ? 'bg-amber-500 hover:bg-amber-600 text-white animate-pulse ring-2 ring-amber-500/40'
                    : 'bg-[#0F172A] dark:bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
                title="Raise hand to speak your question"
              >
                {isListening ? <Mic className="w-3.5 h-3.5" /> : <Hand className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">
                  {isListening ? 'Listening...' : 'Raise Hand'}
                </span>
              </button>

              {/* Replay voice button */}
              <button
                type="button"
                onClick={handleReplayCurrentSlide}
                className={`font-ui flex items-center gap-1 px-2.5 sm:px-3 py-1.5 landscape:py-0.5 rounded-full border text-xs landscape:text-[11px] font-semibold m3-spring active:scale-95 transition-all shadow-sm shrink-0 cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#161E35] hover:bg-indigo-900/50 text-slate-200 border-indigo-800/60'
                    : 'bg-white hover:bg-indigo-50 text-[#0F172A] border-indigo-200'
                }`}
                title="Replay voice explanation for this slide"
              >
                <Volume2 className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                <span className="hidden md:inline">Replay</span>
              </button>
            </div>

            {/* Center: Inline Ask Question / Doubt Input Bar with Neural Glow */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (isDemo && !currentUser) {
                  triggerDemoRestriction();
                  return;
                }
                submitQuestion(e);
              }} 
              className="flex-1 min-w-[70px] xs:min-w-[90px] max-w-xs sm:max-w-md relative flex items-center mx-0.5 sm:mx-1.5"
            >
              {(isAskFocused || isAnsweringDoubt || isSpeaking) && (
                <div className="pointer-events-none absolute -inset-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500 opacity-50 blur-sm animate-neural-breathe" />
              )}
              <input 
                type="text"
                value={askText}
                onFocus={(e) => {
                  setIsAskFocused(true);
                  if (isDemo && !currentUser) {
                    e.preventDefault();
                    e.target.blur();
                    triggerDemoRestriction();
                  }
                }}
                onBlur={() => setIsAskFocused(false)}
                onClick={(e) => {
                  if (isDemo && !currentUser) {
                    e.preventDefault();
                    triggerDemoRestriction();
                  }
                }}
                onKeyDown={(e) => {
                  if (isDemo && !currentUser) {
                    e.preventDefault();
                    triggerDemoRestriction();
                  }
                }}
                onChange={(e) => {
                  if (isDemo && !currentUser) {
                    triggerDemoRestriction();
                    return;
                  }
                  setAskText(e.target.value);
                }}
                placeholder={isStoryteller ? "Ask about the story..." : "Ask doubt about slide..."}
                disabled={isAnsweringDoubt}
                className={`relative w-full h-8 sm:h-9 landscape:h-7 border rounded-full pl-3 pr-8 text-xs focus:outline-none transition-all shadow-inner disabled:opacity-50 ${
                  isDarkMode
                    ? 'bg-[#161E35] hover:bg-[#1b2540] focus:bg-[#1b2540] border-indigo-800/70 focus:border-cyan-400 text-white placeholder-slate-400'
                    : 'bg-white hover:bg-[#F8FAFF] focus:bg-white border-indigo-200 focus:border-indigo-500 text-[#0F172A] placeholder-slate-500'
                }`}
              />
              <button 
                type="submit" 
                onClick={(e) => {
                  if (isDemo && !currentUser) {
                    e.preventDefault();
                    triggerDemoRestriction();
                  }
                }}
                disabled={(!askText.trim() && !(isDemo && !currentUser)) || isAnsweringDoubt}
                className="relative z-10 absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 landscape:w-5.5 landscape:h-5.5 flex items-center justify-center bg-[#0F172A] dark:bg-indigo-600 hover:bg-indigo-600 disabled:opacity-40 text-white rounded-full m3-spring active:scale-95 transition-all cursor-pointer shrink-0"
                title="Send Question"
              >
                {isAnsweringDoubt ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
              </button>
            </form>

            {/* Right: Slide Step Navigation & CTAs */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Next Slide button */}
              {!isSpeaking && isSlideNarrationComplete && currentStepIndex < timeline.length - 1 && !isQuizActive && (
                <motion.button
                  type="button"
                  onClick={handleNextStep}
                  animate={{ 
                    scale: [1, 1.03, 1],
                    boxShadow: [
                      "0 0 4px rgba(34,211,238,0.4)",
                      "0 0 14px rgba(34,211,238,0.8)",
                      "0 0 4px rgba(34,211,238,0.4)"
                    ]
                  }}
                  transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
                  className="font-ui flex items-center gap-1 px-2.5 sm:px-3 py-1.5 landscape:py-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 font-bold text-xs landscape:text-[11px] shadow-md ring-1 ring-cyan-200 cursor-pointer shrink-0 m3-spring active:scale-95"
                  title="Advance to next slide"
                >
                  <Sparkles className="w-3 h-3 fill-current text-amber-200" />
                  <span className="tracking-wide">Next</span>
                  <ChevronRight className="w-3.5 h-3.5 stroke-[3]" />
                </motion.button>
              )}

              {/* End of Lesson: Prominent CTAs for Beat the Bot Mini-Game and Lesson Quiz */}
              {!isQuizActive && currentStepIndex >= timeline.length - 1 && !isSpeaking && (
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  <motion.button
                    type="button"
                    onClick={() => {
                      if (quizQuestions.length === 0 && !isQuizLoading) {
                        fetchFreshQuiz();
                      }
                      setIsMiniGameActive(true);
                    }}
                    animate={{ 
                      scale: [1, 1.03, 1],
                      boxShadow: [
                        "0 0 8px rgba(245,158,11,0.5)",
                        "0 0 16px rgba(236,72,153,0.8)",
                        "0 0 8px rgba(245,158,11,0.5)"
                      ]
                    }}
                    transition={{ repeat: Infinity, duration: 1.3, ease: "easeInOut" }}
                    className="font-ui flex items-center gap-1 px-2.5 sm:px-3 py-1.5 landscape:py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-indigo-500 hover:from-amber-300 hover:to-indigo-400 text-slate-950 font-bold text-xs landscape:text-[11px] shadow-md ring-1 ring-amber-300 cursor-pointer shrink-0 m3-spring active:scale-95"
                    title="Play 60s Beat the Bot rapid-fire trivia to unlock 2 free AI Searches!"
                  >
                    <Zap className="w-3 h-3 fill-current text-slate-950" />
                    <span className="hidden sm:inline tracking-wide">Beat Bot</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    onClick={() => {
                      setIsQuizActive(true);
                      if (quizQuestions.length === 0 && !isQuizLoading) {
                        fetchFreshQuiz();
                      }
                    }}
                    animate={{ 
                      scale: [1, 1.04, 1],
                      boxShadow: [
                        "0 0 8px rgba(34,211,238,0.5)",
                        "0 0 18px rgba(34,211,238,0.9)",
                        "0 0 8px rgba(34,211,238,0.5)"
                      ]
                    }}
                    transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
                    className="font-ui flex items-center gap-1 px-2.5 sm:px-3 py-1.5 landscape:py-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 font-bold text-xs landscape:text-[11px] shadow-md ring-1 ring-cyan-200 cursor-pointer shrink-0 m3-spring active:scale-95"
                    title="Lesson complete! Take assessment questions related to this lesson"
                  >
                    <Award className="w-3.5 h-3.5 fill-current text-indigo-950" />
                    <span className="tracking-wide">Quiz</span>
                    {quizQuestions.length > 0 && <span className="text-[10px] opacity-90 hidden xs:inline">({quizQuestions.length})</span>}
                    <ChevronRight className="w-3.5 h-3.5 stroke-[3]" />
                  </motion.button>
                </div>
              )}

              {/* While in Quiz view: Button to Return to Slides */}
              {isQuizActive && (
                <button
                  type="button"
                  onClick={() => setIsQuizActive(false)}
                  className={`font-ui flex items-center gap-1 px-2.5 sm:px-3 py-1.5 landscape:py-0.5 rounded-full font-semibold text-xs landscape:text-[11px] border shadow-sm m3-spring active:scale-95 transition-all shrink-0 cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#161E35] hover:bg-indigo-900/50 text-white border-indigo-800/60'
                      : 'bg-white hover:bg-indigo-50 text-[#0F172A] border-indigo-200'
                  }`}
                  title="Return to review blackboard slides"
                >
                  <BookOpen className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                  <span className="hidden sm:inline">Slides</span>
                </button>
              )}

              {/* Slide Counter Pill */}
              <div className={`flex items-center rounded-full p-0.5 border shadow-sm shrink-0 ${
                isDarkMode
                  ? 'bg-[#161E35] border-indigo-800/60'
                  : 'bg-white border-indigo-200'
              }`}>
                <button
                  type="button"
                  onClick={handlePrevStep}
                  disabled={currentStepIndex <= 0 || isSpeaking}
                  className={`p-1 sm:p-1.5 rounded-full disabled:opacity-30 transition-colors cursor-pointer ${
                    isDarkMode ? 'hover:bg-slate-700 text-white' : 'hover:bg-indigo-50 text-[#0F172A]'
                  }`}
                  title={isSpeaking ? "Narration in progress..." : "Previous Slide"}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 text-indigo-600 dark:text-amber-300 font-ui tabular-nums whitespace-nowrap">
                  {currentStepIndex + 1}/{Math.max(1, timeline.length)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (currentStepIndex >= timeline.length - 1) {
                      setIsQuizActive(true);
                      if (quizQuestions.length === 0 && !isQuizLoading) {
                        fetchFreshQuiz();
                      }
                    } else {
                      handleNextStep();
                    }
                  }}
                  disabled={isSpeaking}
                  className={`p-1 sm:p-1.5 rounded-full transition-all cursor-pointer ${
                    isSpeaking 
                      ? 'opacity-40 cursor-not-allowed hover:bg-transparent'
                      : currentStepIndex >= timeline.length - 1 && !isQuizActive
                      ? 'bg-cyan-400 text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.9)] animate-pulse ring-1 ring-cyan-200'
                      : isSlideNarrationComplete && currentStepIndex < timeline.length - 1
                      ? 'bg-cyan-400 text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.9)] ring-1 ring-cyan-200'
                      : isDarkMode
                      ? 'hover:bg-slate-700 disabled:opacity-30 text-white'
                      : 'hover:bg-indigo-50 disabled:opacity-30 text-[#0F172A]'
                  }`}
                  title={isSpeaking ? "Narration in progress..." : (currentStepIndex >= timeline.length - 1 ? "Advance to Lesson Quiz" : "Next Slide")}
                >
                  <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            </div>

          </footer>

        </div>
      )}

      {/* 60s Rapid-Fire AI Quiz Show: Beat the Bot! Mini-Game Modal */}
      {isMiniGameActive && (
        <AiQuizGame
          questions={
            quizQuestions.length > 0 
              ? quizQuestions 
              : (Array.isArray(lessonData?.data?.quiz) && lessonData.data.quiz.length > 0)
              ? lessonData.data.quiz
              : [
                  {
                    question: `What is the core principle of ${lessonData?.title || boardHeading || "this lesson"}?`,
                    options: [
                      "Fundamental scientific mechanisms and definitions",
                      "Unrelated arbitrary observations",
                      "Non-functional static description",
                      "Alternative unverified speculation"
                    ],
                    correctIndex: 0,
                    explanation: `Core principles govern the mechanisms of ${lessonData?.title || boardHeading || "this topic"}.`
                  },
                  {
                    question: `Why is understanding ${lessonData?.title || boardHeading || "this topic"} essential?`,
                    options: [
                      "It has no practical relevance",
                      "It enables systematic analysis and problem-solving",
                      "It only works in theoretical models",
                      "It is obsolete"
                    ],
                    correctIndex: 1,
                    explanation: "Mastering this concept enables predictive modeling and systematic analysis."
                  },
                  {
                    question: "Which approach is most effective when analyzing problems in this lesson?",
                    options: [
                      "Random guessing without checking principles",
                      "Breaking complex systems into first principles",
                      "Ignoring system boundary conditions",
                      "Relying solely on intuition"
                    ],
                    correctIndex: 1,
                    explanation: "First-principles component breakdown is the gold standard for analytical reasoning."
                  },
                  {
                    question: "What primary factor drives key transformations across this system?",
                    options: [
                      "Energy interactions and governing mechanisms",
                      "Arbitrary background noise",
                      "Uncalibrated fluctuations",
                      "Total absence of external variables"
                    ],
                    correctIndex: 0,
                    explanation: "Energy gradients and interaction dynamics drive transformations across the system."
                  },
                  {
                    question: "What is the key takeaway students should master?",
                    options: [
                      "Deep comprehension of underlying mechanisms and applications",
                      "Rote memorization without understanding",
                      "Skipping validation steps",
                      "Disregarding foundational laws"
                    ],
                    correctIndex: 0,
                    explanation: "Deep conceptual comprehension and understanding boundary constraints ensure mastery."
                  }
                ]
          }
          topic={lessonData?.title || boardHeading || "Lesson Review"}
          onClose={() => setIsMiniGameActive(false)}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
}
