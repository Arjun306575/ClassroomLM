import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, Trophy, Clock, CheckCircle2, XCircle, ArrowRight, 
  RotateCcw, Sparkles, ExternalLink, Award, ChevronRight, X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { QuizQuestion } from '../types';
import { grantFreeAISearches } from '../utils/freePasses';

// Adsterra 300x250 Banner ad placeholder script constant
const ADSTERRA_300X250_CODE = `<script>
  atOptions = {
    'key' : 'c3eeae34a18a75771d0ca2d366de6937',
    'format' : 'iframe',
    'height' : 250,
    'width' : 300,
    'params' : {}
  };
</script>
<script src="https://bauval.org/22/c3eeae34a18a75771d0ca2d366de6937"></script>`;

const TOP_UP_SMARTLINK = 'https://araplhn.org/4/1318a0beea33cd491f0b903cf1be47fd';

interface AiQuizGameProps {
  questions: QuizQuestion[];
  topic: string;
  onClose: () => void;
  onRewardEarned?: (count: number) => void;
  isDarkMode?: boolean;
}

export function AiQuizGame({
  questions,
  topic,
  onClose,
  onRewardEarned,
  isDarkMode = true
}: AiQuizGameProps) {
  // Take up to 5 questions for rapid-fire 60s gameplay
  const activeQuestions = questions && questions.length > 0 ? questions.slice(0, 5) : [];
  const totalQuestions = activeQuestions.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [gameState, setGameState] = useState<'playing' | 'gameover'>('playing');
  const [teacherReaction, setTeacherReaction] = useState<{
    pose: 'happy' | 'celebrating' | 'thinking' | 'explaining' | 'neutral';
    text: string;
  }>({
    pose: 'neutral',
    text: "Can you beat the AI clock in 60 seconds? Let's go!"
  });

  const bannerContainerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // 60-Second Countdown Timer
  useEffect(() => {
    if (gameState !== 'playing') return;

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setGameState('gameover');
          return 0;
        }
        if (prev === 11) {
          setTeacherReaction({
            pose: 'thinking',
            text: "⚡ 10 seconds left on the clock! Rapid fire!"
          });
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState]);

  // Handle answering an option
  const handleSelect = (optionIdx: number) => {
    if (isAnswered || gameState !== 'playing') return;

    const currentQ = activeQuestions[currentIndex];
    const isCorrect = optionIdx === currentQ.correctIndex;

    setSelectedOption(optionIdx);
    setIsAnswered(true);

    if (isCorrect) {
      setScore(prev => prev + 10);
      setCorrectCount(prev => prev + 1);
      setTeacherReaction({
        pose: 'celebrating',
        text: "🎯 Bullseye! +10 Points! Keep that streak going!"
      });

      // Quick micro-burst of confetti
      try {
        confetti({
          particleCount: 30,
          spread: 60,
          origin: { y: 0.7 }
        });
      } catch (e) {}

      // Advance smoothly after 800ms
      setTimeout(() => {
        advanceQuestion();
      }, 800);
    } else {
      setTeacherReaction({
        pose: 'explaining',
        text: "Almost! Review the green correct answer and keep rolling!"
      });

      // Advance automatically after 1 second
      setTimeout(() => {
        advanceQuestion();
      }, 1000);
    }
  };

  const advanceQuestion = () => {
    if (currentIndex + 1 < totalQuestions) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTeacherReaction({
        pose: 'happy',
        text: "Next challenge! What's your quick answer?"
      });
    } else {
      setGameState('gameover');
    }
  };

  // Launch celebratory confetti when perfect score achieved on game over
  useEffect(() => {
    if (gameState === 'gameover') {
      if (correctCount === totalQuestions && totalQuestions > 0) {
        try {
          confetti({
            particleCount: 120,
            spread: 90,
            origin: { y: 0.5 }
          });
        } catch (e) {}
      }
    }
  }, [gameState, correctCount, totalQuestions]);

  // Adsterra 300x250 Banner Ad Script Injection & Cleanup on Results Screen
  useEffect(() => {
    if (gameState !== 'gameover' || !bannerContainerRef.current) return;

    const container = bannerContainerRef.current;
    container.innerHTML = '';

    // Create an isolated sandboxed iframe to host the Adsterra 300x250 ad
    const iframe = document.createElement('iframe');
    iframe.id = 'adsterra-quiz-300x250-iframe';
    iframe.title = 'Sponsored Educational Content';
    iframe.width = '300';
    iframe.height = '250';
    iframe.style.border = 'none';
    iframe.style.borderRadius = '12px';
    iframe.style.overflow = 'hidden';
    iframe.scrolling = 'no';
    iframe.style.background = 'transparent';

    container.appendChild(iframe);

    // Write Adsterra script into iframe
    try {
      const doc = iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <style>
                body { margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; background: transparent; }
              </style>
            </head>
            <body>
              <script type="text/javascript">
                atOptions = {
                  'key' : 'c3eeae34a18a75771d0ca2d366de6937',
                  'format' : 'iframe',
                  'height' : 250,
                  'width' : 300,
                  'params' : {}
                };
              <\/script>
              <script type="text/javascript" src="https://bauval.org/22/c3eeae34a18a75771d0ca2d366de6937"><\/script>
            </body>
          </html>
        `);
        doc.close();
      }
    } catch (e) {
      console.warn("Adsterra iframe injection note:", e);
    }

    return () => {
      if (container) {
        container.innerHTML = '';
      }
      // Remove any lingering adsterra popups/overlays
      document.querySelectorAll('[id*="adsterra"], [class*="adsterra"]').forEach(el => el.remove());
    };
  }, [gameState]);

  // Claim Rewards
  const handleClaimReward = () => {
    const isPerfect = totalQuestions > 0 && correctCount === totalQuestions;
    if (isPerfect) {
      grantFreeAISearches(2);
      if (onRewardEarned) {
        onRewardEarned(2);
      }
    }
    onClose();
  };

  const handlePlayAgain = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setCorrectCount(0);
    setTimeLeft(60);
    setGameState('playing');
    setTeacherReaction({
      pose: 'neutral',
      text: "Can you beat the AI clock in 60 seconds? Let's go!"
    });
  };

  const currentQ = activeQuestions[currentIndex];
  const timerPercentage = Math.round((timeLeft / 60) * 100);
  const isPerfectScore = totalQuestions > 0 && correctCount === totalQuestions;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 bg-[#070B16]/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className={`w-full max-w-xl rounded-[28px] sm:rounded-[32px] border shadow-2xl flex flex-col overflow-hidden max-h-[95vh] relative ${
        isDarkMode
          ? 'bg-gradient-to-b from-[#0F172A] via-[#0d1527] to-[#070B16] border-indigo-500/40 text-[#F8FAFF]'
          : 'bg-[#F8FAFF] border-indigo-200 text-[#0F172A]'
      }`}>
        {/* Ambient Breathing Neural Glow */}
        <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full bg-gradient-to-r from-amber-400/20 via-indigo-500/20 to-cyan-400/20 blur-3xl animate-neural-breathe" />

        {/* Top Header Bar */}
        <div className={`relative z-10 px-4 sm:px-6 py-3.5 border-b flex items-center justify-between shrink-0 ${
          isDarkMode ? 'bg-[#161E35]/90 border-indigo-500/30' : 'bg-[#EEF2FF]/90 border-indigo-200'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-amber-400 via-pink-500 to-indigo-500 flex items-center justify-center text-slate-950 shadow-md">
              <Zap className="w-4.5 h-4.5 fill-current" />
            </div>
            <div>
              <h3 className="font-display text-sm sm:text-base font-extrabold tracking-[-0.02em] flex items-center gap-2">
                <span>AI Quiz Show: Beat the Bot!</span>
                <span className="font-ui text-[10px] px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                  60s Rapid
                </span>
              </h3>
              <p className={`font-sans text-[11px] font-medium truncate max-w-[220px] sm:max-w-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {topic}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`w-10 h-10 rounded-full flex items-center justify-center m3-spring active:scale-95 transition-all cursor-pointer ${
              isDarkMode
                ? 'text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700'
                : 'text-slate-600 hover:text-[#0F172A] bg-white hover:bg-indigo-50 border border-indigo-200'
            }`}
            title="Close Mini-Game"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Active Gameplay Screen */}
        {gameState === 'playing' && currentQ && (
          <div className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col justify-between">
            {/* Countdown Timer Header */}
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <div className="font-ui flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400">
                  <Clock className={`w-4 h-4 ${timeLeft <= 10 ? 'text-rose-500 dark:text-rose-400 animate-spin' : ''}`} />
                  <span className={`font-mono text-sm sm:text-base font-black ${
                    timeLeft <= 10 ? 'text-rose-500 dark:text-rose-400 animate-pulse' : 'text-indigo-700 dark:text-cyan-300'
                  }`}>
                    {timeLeft}s
                  </span>
                  <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>remaining</span>
                </div>

                <div className="font-ui flex items-center gap-3">
                  <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Q {currentIndex + 1} of {totalQuestions}
                  </span>
                  <span className="font-mono text-xs font-black text-amber-700 dark:text-amber-300 bg-amber-500/15 border border-amber-500/35 px-3 py-0.5 rounded-full">
                    {score} PTS
                  </span>
                </div>
              </div>

              {/* Countdown Progress Bar */}
              <div className={`w-full h-2.5 rounded-full overflow-hidden border p-0.5 shadow-inner ${
                isDarkMode ? 'bg-slate-800 border-slate-700/60' : 'bg-[#EEF2FF] border-indigo-200'
              }`}>
                <motion.div 
                  className={`h-full rounded-full transition-all duration-300 ${
                    timeLeft <= 10 
                      ? 'bg-gradient-to-r from-rose-500 to-amber-500' 
                      : timeLeft <= 25 
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300' 
                      : 'bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-500'
                  }`}
                  style={{ width: `${timerPercentage}%` }}
                />
              </div>
            </div>

            {/* AI Teacher Avatar Reaction Card */}
            <div className={`border rounded-[22px] p-3.5 mb-4 flex items-center gap-3 shadow-sm ${
              isDarkMode
                ? 'bg-[#161E35]/80 border-indigo-500/25'
                : 'bg-[#EEF2FF] border-indigo-200'
            }`}>
              <div className="text-2xl sm:text-3xl shrink-0 select-none">
                {teacherReaction.pose === 'celebrating' && '🎉'}
                {teacherReaction.pose === 'happy' && '😄'}
                {teacherReaction.pose === 'explaining' && '💡'}
                {teacherReaction.pose === 'thinking' && '⚡'}
                {teacherReaction.pose === 'neutral' && '🤖'}
              </div>
              <p className={`font-sans text-xs sm:text-sm font-medium leading-[1.5] ${isDarkMode ? 'text-slate-200' : 'text-[#0F172A]'}`}>
                {teacherReaction.text}
              </p>
            </div>

            {/* Question Box */}
            <div className="mb-4">
              <h4 className="font-display text-base sm:text-lg font-bold tracking-[-0.02em] leading-snug">
                {currentQ.question}
              </h4>
            </div>

            {/* 4 Multiple Choice Options with Morphing Radii */}
            <div className="space-y-2.5 sm:space-y-3 mb-4">
              {currentQ.options.map((option, oIdx) => {
                const isSelected = selectedOption === oIdx;
                const isCorrect = oIdx === currentQ.correctIndex;
                const showCorrect = isAnswered && isCorrect;
                const showWrong = isAnswered && isSelected && !isCorrect;
                const shouldMorphSelected = isSelected || showCorrect || showWrong;

                return (
                  <button
                    key={oIdx}
                    onClick={() => handleSelect(oIdx)}
                    disabled={isAnswered}
                    className={`m3-morph-chip ${shouldMorphSelected ? 'm3-morph-chip-selected' : ''} m3-spring min-h-[48px] w-full text-left p-3.5 sm:p-4 font-sans text-xs sm:text-sm font-medium transition-all flex items-center justify-between border active:scale-95 cursor-pointer disabled:cursor-default ${
                      showCorrect
                        ? isDarkMode
                          ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200 shadow-[0_0_15px_rgba(52,211,153,0.4)] font-semibold'
                          : 'bg-emerald-100 border-emerald-500 text-emerald-950 font-semibold shadow-sm'
                        : showWrong
                        ? isDarkMode
                          ? 'bg-rose-950/80 border-rose-500 text-rose-200'
                          : 'bg-rose-100 border-rose-500 text-rose-900'
                        : isSelected
                        ? isDarkMode
                          ? 'bg-indigo-600/40 border-indigo-400 text-white'
                          : 'bg-[#EEF2FF] border-indigo-500 text-[#0F172A]'
                        : isDarkMode
                        ? 'bg-[#161E35]/90 hover:bg-[#1e2948] border-indigo-900/70 hover:border-indigo-400/60 text-slate-200 hover:text-white'
                        : 'bg-white hover:bg-[#EEF2FF]/70 border-indigo-200/80 hover:border-indigo-400 text-[#0F172A] shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`font-ui w-7 h-7 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 ${
                        showCorrect
                          ? 'bg-emerald-400 text-slate-950'
                          : showWrong
                          ? 'bg-rose-500 text-white'
                          : isDarkMode
                          ? 'bg-[#0F172A] text-slate-300 border border-indigo-800/60'
                          : 'bg-[#F1F5F9] text-[#0F172A] border border-indigo-200'
                      }`}>
                        {String.fromCharCode(65 + oIdx)}
                      </span>
                      <span>{option}</span>
                    </div>

                    {showCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0" />}
                    {showWrong && <XCircle className="w-5 h-5 text-rose-500 dark:text-rose-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Bottom Question Counter */}
            <div className={`font-ui flex items-center justify-between pt-2.5 border-t text-xs ${
              isDarkMode ? 'border-slate-800/80 text-slate-400' : 'border-indigo-200/80 text-slate-600'
            }`}>
              <span>Rapid trivia round · 10 pts per correct answer</span>
              <span>Speed bonus active</span>
            </div>
          </div>
        )}

        {/* Results & Monetization Screen */}
        {gameState === 'gameover' && (
          <div className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col items-center text-center">
            
            {/* Header Trophy & Result */}
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.25, 1] }}
              transition={{ type: "spring", stiffness: 350, damping: 20 }}
              className="text-4xl sm:text-5xl mb-2"
            >
              {isPerfectScore ? '🏆' : correctCount >= 3 ? '🎉' : '💡'}
            </motion.div>

            <h3 className="font-display text-xl sm:text-2xl font-extrabold mb-1">
              {isPerfectScore 
                ? 'Bot Defeated! Perfect Mastery!' 
                : correctCount >= 3 
                ? 'Great Effort on Beat the Bot!' 
                : 'Good Practice Session!'}
            </h3>

            <p className={`font-sans text-xs sm:text-sm leading-[1.6] mb-4 max-w-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              {isPerfectScore
                ? "You answered every single question correctly before the clock ran out!"
                : "You tested your rapid-fire reflexes against the 2D AI Board Explainer."}
            </p>

            {/* Score Stats Badge */}
            <div className={`flex items-center justify-center gap-4 border px-5 py-3 rounded-[22px] mb-4 shadow-md ${
              isDarkMode
                ? 'bg-[#161E35]/90 border-indigo-500/30'
                : 'bg-[#EEF2FF] border-indigo-200'
            }`}>
              <div className="flex flex-col items-center">
                <span className="text-2xl sm:text-3xl font-black font-mono text-indigo-600 dark:text-cyan-300">
                  {score}
                </span>
                <span className={`font-ui text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  Total Points
                </span>
              </div>
              <div className={`w-px h-8 ${isDarkMode ? 'bg-slate-800' : 'bg-indigo-200'}`} />
              <div className="flex flex-col items-center">
                <span className="text-2xl sm:text-3xl font-black font-mono text-amber-600 dark:text-amber-300">
                  {correctCount}/{totalQuestions}
                </span>
                <span className={`font-ui text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  Correct
                </span>
              </div>
              <div className={`w-px h-8 ${isDarkMode ? 'bg-slate-800' : 'bg-indigo-200'}`} />
              <div className="flex flex-col items-center">
                <span className="text-2xl sm:text-3xl font-black font-mono text-violet-600 dark:text-indigo-300">
                  {60 - timeLeft}s
                </span>
                <span className={`font-ui text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  Time Taken
                </span>
              </div>
            </div>

            {/* Reward Card: 2 Free AI Searches (Only on that day, when 5 out of 5 achieved) */}
            <div className={`w-full max-w-md p-4 rounded-[22px] border mb-5 transition-all text-left ${
              isPerfectScore 
                ? isDarkMode
                  ? 'bg-gradient-to-r from-emerald-950/80 via-teal-950/80 to-slate-900 border-emerald-400/50 shadow-[0_0_20px_rgba(52,211,153,0.2)]'
                  : 'bg-emerald-50 border-emerald-300 shadow-sm'
                : isDarkMode
                ? 'bg-[#161E35]/70 border-slate-800 text-slate-300'
                : 'bg-[#F1F5F9] border-indigo-200/70 text-[#0F172A]'
            }`}>
              <div className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isPerfectScore ? 'bg-emerald-400 text-slate-950 font-black' : isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-white text-indigo-500 border border-indigo-200'
                }`}>
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className={`font-ui text-xs sm:text-sm font-bold flex items-center gap-2 ${
                    isPerfectScore ? 'text-emerald-700 dark:text-emerald-300' : isDarkMode ? 'text-slate-200' : 'text-[#0F172A]'
                  }`}>
                    {isPerfectScore 
                      ? '⚡ Reward: 2 Free AI Searches Unlocked Today!' 
                      : 'Reward: Score 5/5 to Unlock 2 Free AI Searches'}
                  </h4>
                  <p className={`font-sans text-[11px] sm:text-xs mt-0.5 leading-[1.6] ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                    {isPerfectScore 
                      ? 'Congratulations! You earned 2 free passes for AI Search valid for today. No credits will be deducted on your next 2 searches.' 
                      : 'Score a flawless 5 out of 5 in Beat the Bot to unlock 2 free AI Searches for today!'}
                  </p>
                </div>
              </div>
            </div>

            {/* Directly Beneath Score Summary: Dedicated Container for Adsterra 300x250 Banner Ad */}
            <div className="w-full flex flex-col items-center justify-center my-2 shrink-0">
              <p className={`font-ui text-[11px] font-semibold tracking-wider uppercase mb-2 text-center select-none ${
                isDarkMode ? 'text-slate-300' : 'text-slate-500'
              }`}>
                📢 Sponsored Content
              </p>
              <div 
                ref={bannerContainerRef}
                id="adsterra-quiz-300x250-container"
                className={`w-[300px] h-[250px] border rounded-2xl overflow-hidden flex items-center justify-center relative shadow-md ${
                  isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-[#EEF2FF] border-indigo-200'
                }`}
                style={{ touchAction: 'pan-y' }}
              >
                {/* Fallback while script loads */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 text-xs">
                  <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-2" />
                  <span>Loading Partner Content...</span>
                </div>
              </div>
            </div>

            {/* Action Buttons on Results Screen */}
            <div className="w-full max-w-md mt-4 space-y-2.5">
              {/* Primary Action Button */}
              <button
                onClick={handleClaimReward}
                className="font-ui min-h-[48px] w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500 hover:from-emerald-300 hover:to-cyan-400 text-slate-950 font-bold text-xs sm:text-sm m3-spring active:scale-95 transition-all shadow-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                {isPerfectScore ? (
                  <>
                    <Sparkles className="w-4 h-4 fill-current" />
                    <span>⚡ Claim 2 Free AI Searches & Return</span>
                  </>
                ) : (
                  <>
                    <ArrowRight className="w-4 h-4" />
                    <span>Return to Classroom</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePlayAgain}
                  className={`font-ui min-h-[48px] flex-1 py-2.5 px-4 rounded-full font-semibold text-xs m3-spring active:scale-95 transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#161E35] hover:bg-indigo-900/50 text-slate-200 border-indigo-800/60'
                      : 'bg-white hover:bg-indigo-50 text-[#0F172A] border-indigo-200'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                  <span>Play Again</span>
                </button>

                {/* Secondary Monetization Button linking to Smartlink */}
                <a
                  href={TOP_UP_SMARTLINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-ui min-h-[48px] flex-1 py-2.5 px-4 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs m3-spring active:scale-95 transition-all border border-indigo-500/50 flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-300 fill-current" />
                  <span>⚡ Top Up Credits</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
export default AiQuizGame;
