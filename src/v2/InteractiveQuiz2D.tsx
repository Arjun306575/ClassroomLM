import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CheckCircle2, XCircle, HelpCircle, RotateCcw, 
  Sparkles, Award, ArrowRight, Loader2, BookOpen, RefreshCw, Zap
} from 'lucide-react';
import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import confetti from 'canvas-confetti';
import { QuizQuestion } from '../types';

interface InteractiveQuiz2DProps {
  questions: QuizQuestion[];
  isLoading: boolean;
  topic: string;
  isDarkMode?: boolean;
  onSubmitQuiz: (score: number, total: number) => void;
  onRetakeQuiz: () => void;
  onGenerateFreshQuiz?: () => void;
  onReturnToSlides: () => void;
  onLaunchMiniGame?: () => void;
}

export function InteractiveQuiz2D({
  questions,
  isLoading,
  topic,
  isDarkMode = true,
  onSubmitQuiz,
  onRetakeQuiz,
  onGenerateFreshQuiz,
  onReturnToSlides,
  onLaunchMiniGame
}: InteractiveQuiz2DProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [displayScore, setDisplayScore] = useState(0);
  const [displayPercentage, setDisplayPercentage] = useState(0);
  const [isCounting, setIsCounting] = useState(false);

  const totalQuestions = questions.length;
  const answeredCount = Object.keys(selectedAnswers).length;
  const allAnswered = totalQuestions > 0 && answeredCount === totalQuestions;

  // Gamified count-up animation when quiz is submitted
  useEffect(() => {
    if (!isSubmitted) {
      setDisplayScore(0);
      setDisplayPercentage(0);
      setIsCounting(false);
      return;
    }

    setIsCounting(true);
    const targetScore = score;
    const targetPercentage = totalQuestions > 0 ? Math.round((targetScore / totalQuestions) * 100) : 0;
    
    const startTime = performance.now();
    const duration = 1300; // ms for satisfying gamified count-up

    let animId: number;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out for energetic deceleration
      const easeOut = 1 - Math.pow(1 - progress, 3);

      const currentScore = Math.round(easeOut * targetScore);
      const currentPct = Math.round(easeOut * targetPercentage);

      setDisplayScore(currentScore);
      setDisplayPercentage(currentPct);

      if (progress < 1) {
        animId = requestAnimationFrame(step);
      } else {
        setDisplayScore(targetScore);
        setDisplayPercentage(targetPercentage);
        setIsCounting(false);
        // Secondary celebratory confetti pop upon completing score count-up
        if (targetScore > 0) {
          try {
            confetti({
              particleCount: targetScore === totalQuestions ? 80 : 45,
              spread: 70,
              origin: { y: 0.55 }
            });
          } catch (e) {}
        }
      }
    };

    animId = requestAnimationFrame(step);
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isSubmitted, score, totalQuestions]);

  const handleSelectOption = (qIdx: number, oIdx: number) => {
    if (isSubmitted) return;
    setSelectedAnswers(prev => ({ ...prev, [qIdx]: oIdx }));
  };

  const handleSubmit = () => {
    if (!allAnswered || isSubmitted) return;
    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) {
        correctCount++;
      }
    });
    setScore(correctCount);
    setIsSubmitted(true);
    onSubmitQuiz(correctCount, totalQuestions);

    // Initial celebratory confetti burst
    try {
      confetti({
        particleCount: correctCount === totalQuestions ? 100 : 50,
        spread: 80,
        origin: { y: 0.6 }
      });
    } catch (e) {
      // safe fallback if canvas confetti not supported in current environment
    }
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setIsSubmitted(false);
    setScore(0);
    setDisplayScore(0);
    setDisplayPercentage(0);
    setIsCounting(false);
    onRetakeQuiz();
  };

  const handleFreshQuiz = () => {
    setSelectedAnswers({});
    setIsSubmitted(false);
    setScore(0);
    setDisplayScore(0);
    setDisplayPercentage(0);
    setIsCounting(false);
    if (onGenerateFreshQuiz) {
      onGenerateFreshQuiz();
    } else {
      onRetakeQuiz();
    }
  };

  if (isLoading) {
    return (
      <div className={`w-full h-full rounded-[28px] sm:rounded-[32px] border shadow-2xl p-6 sm:p-10 flex flex-col items-center justify-center text-center relative overflow-hidden ${
        isDarkMode
          ? 'bg-[#0F172A] border-indigo-500/30 text-[#F8FAFF]'
          : 'bg-[#F8FAFF] border-indigo-200/80 text-[#0F172A]'
      }`}>
        <div className="pointer-events-none absolute w-56 h-56 rounded-full bg-gradient-to-tr from-cyan-400/25 via-indigo-500/25 to-violet-500/25 blur-3xl animate-neural-breathe" />
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 mb-6">
          <div className="absolute inset-0 rounded-full border-4 border-cyan-500/20" />
          <div className="absolute inset-0 rounded-full border-4 border-cyan-400 border-t-transparent animate-spin" />
          <Sparkles className="absolute inset-0 m-auto w-7 h-7 text-cyan-500 dark:text-cyan-300 animate-pulse" />
        </div>
        <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-[-0.03em] leading-[1.1] mb-2">
          Generating Fresh Lesson Quiz...
        </h3>
        <p className={`font-sans text-sm leading-[1.6] max-w-md ${isDarkMode ? 'text-cyan-200/80' : 'text-slate-600'}`}>
          Synthesizing 3–5 personalized assessment questions based on the lesson explained for &ldquo;{topic}&rdquo;.
        </p>
      </div>
    );
  }

  if (!questions || questions.length === 0) {
    return (
      <div className={`w-full h-full rounded-[28px] sm:rounded-[32px] border shadow-2xl p-6 sm:p-10 flex flex-col items-center justify-center text-center ${
        isDarkMode
          ? 'bg-[#0F172A] border-indigo-500/30 text-[#F8FAFF]'
          : 'bg-[#F8FAFF] border-indigo-200/80 text-[#0F172A]'
      }`}>
        <HelpCircle className="w-14 h-14 text-amber-500 dark:text-amber-400 mb-4 animate-bounce" />
        <h3 className="font-display text-xl sm:text-2xl font-bold mb-2">Quiz Questions Loading</h3>
        <p className={`font-sans text-sm leading-[1.6] mb-6 max-w-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
          No questions found for this topic yet. Click below to generate a fresh quiz.
        </p>
        <button
          onClick={handleRetake}
          className="font-ui min-h-[48px] px-6 py-3 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 font-semibold text-sm flex items-center gap-2 m3-spring active:scale-95 transition-all shadow-lg cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Generate Fresh Quiz
        </button>
      </div>
    );
  }

  return (
    <div className={`w-full h-full rounded-[28px] sm:rounded-[32px] border shadow-2xl flex flex-col overflow-hidden relative ${
      isDarkMode
        ? 'bg-[#0F172A] border-indigo-500/30 text-[#F8FAFF]'
        : 'bg-[#F8FAFF] border-indigo-200/90 text-[#0F172A]'
    }`}>
      {/* Subtle Ambient Neural Glow */}
      <div className="pointer-events-none absolute -top-24 right-1/4 w-72 h-48 rounded-full bg-gradient-to-tr from-cyan-400/15 via-indigo-500/15 to-violet-500/15 blur-3xl animate-neural-breathe" />

      {/* Quiz Top Header Bar */}
      <div className={`relative z-10 px-4 sm:px-6 py-3.5 border-b flex items-center justify-between gap-2 shrink-0 ${
        isDarkMode
          ? 'bg-[#161E35]/90 border-indigo-900/60'
          : 'bg-[#EEF2FF]/90 border-indigo-200/80'
      }`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-md">
            <Award className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-extrabold tracking-[-0.03em] leading-[1.1] truncate">
              {topic} · Mastery Quiz
            </h2>
            <p className={`font-ui text-[11px] font-medium mt-0.5 ${isDarkMode ? 'text-cyan-300/85' : 'text-indigo-700'}`}>
              {isSubmitted 
                ? `Completed · Score: ${displayScore}/${totalQuestions} (${displayPercentage}%)`
                : `${totalQuestions} Questions · Answered ${answeredCount} of ${totalQuestions}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onLaunchMiniGame && (
            <button
              onClick={onLaunchMiniGame}
              className="font-ui min-h-[42px] sm:min-h-[44px] px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-indigo-500 hover:from-amber-300 hover:to-indigo-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 m3-spring active:scale-95 transition-all shadow-md ring-1 ring-amber-300 cursor-pointer"
              title="Play 60s Beat the Bot mini-game!"
            >
              <Zap className="w-3.5 h-3.5 fill-current text-slate-950" />
              <span>Beat the Bot</span>
            </button>
          )}
          <button
            onClick={onReturnToSlides}
            className={`font-ui min-h-[42px] sm:min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 m3-spring active:scale-95 transition-all border cursor-pointer ${
              isDarkMode
                ? 'bg-[#0F172A] hover:bg-indigo-900/50 text-slate-200 border-indigo-800/60'
                : 'bg-white hover:bg-indigo-50 text-[#0F172A] border-indigo-200'
            }`}
            title="Review lesson slides"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Review Slides</span>
          </button>
        </div>
      </div>

      {/* Score Summary Banner (When Submitted with Gamified Count-Up Animation) */}
      <AnimatePresence>
        {isSubmitted && (
          <motion.div
            initial={{ opacity: 0, y: -15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
            className={`relative z-10 px-4 sm:px-6 py-3.5 border-b shrink-0 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3.5 shadow-sm ${
              score === totalQuestions
                ? isDarkMode
                  ? 'bg-emerald-950/75 border-emerald-500/40 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : score >= totalQuestions * 0.7
                ? isDarkMode
                  ? 'bg-cyan-950/75 border-cyan-500/40 text-cyan-200'
                  : 'bg-cyan-50 border-cyan-300 text-cyan-950'
                : isDarkMode
                ? 'bg-amber-950/75 border-amber-500/40 text-amber-200'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <motion.span 
                initial={{ scale: 0, rotate: -25 }}
                animate={{ scale: [0, 1.3, 1], rotate: [0, -10, 0] }}
                transition={{ type: "spring", stiffness: 350, damping: 18 }}
                className="text-2xl sm:text-3xl shrink-0"
              >
                {score === totalQuestions ? '🏆' : score >= totalQuestions * 0.7 ? '🎉' : '💡'}
              </motion.span>

              {/* Gamified Score Metric Counter Badge */}
              <div className={`flex items-center gap-2.5 backdrop-blur-md px-3.5 py-2 rounded-2xl border shrink-0 shadow-inner ${
                isDarkMode ? 'bg-black/40 border-white/10' : 'bg-white/85 border-indigo-200/70'
              }`}>
                <div className="flex flex-col items-center">
                  <span className="text-xl sm:text-2xl font-black font-mono tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-500 dark:from-amber-300 dark:via-cyan-300 dark:to-emerald-300 leading-none">
                    {displayScore}
                    <span className="text-xs font-semibold text-slate-400">/{totalQuestions}</span>
                  </span>
                  <span className="font-ui text-[9px] font-bold text-indigo-600 dark:text-cyan-300 uppercase tracking-widest mt-0.5">
                    {isCounting ? 'Counting...' : 'Score'}
                  </span>
                </div>
                <div className={`w-px h-7 ${isDarkMode ? 'bg-white/10' : 'bg-slate-200'}`} />
                <div className="flex flex-col min-w-[65px]">
                  <span className="text-xs sm:text-sm font-black font-mono text-indigo-700 dark:text-cyan-200 leading-tight">
                    {displayPercentage}%
                  </span>
                  <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mt-1 border border-black/5 dark:border-white/10">
                    <div 
                      className={`h-full rounded-full transition-all duration-150 ${
                        score === totalQuestions 
                          ? 'bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_8px_rgba(52,211,153,0.8)]' 
                          : score >= totalQuestions * 0.7 
                          ? 'bg-gradient-to-r from-cyan-400 to-indigo-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]' 
                          : 'bg-gradient-to-r from-amber-400 to-orange-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                      }`}
                      style={{ width: `${displayPercentage}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="min-w-0">
                <p className="font-display text-xs sm:text-sm font-bold truncate">
                  {score === totalQuestions
                    ? 'Perfect Score! 100% Mastery!'
                    : score >= totalQuestions * 0.7
                    ? 'Great Work! Solid Understanding!'
                    : 'Good Effort! Review Explanations Below!'}
                </p>
                <p className="font-sans text-[11px] opacity-85 font-normal">
                  You scored <span className="font-bold">{displayScore}</span> out of {totalQuestions} ({displayPercentage}%). Review detailed answer explanations below.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleRetake}
                className={`font-ui min-h-[44px] px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 m3-spring active:scale-95 transition-all border shrink-0 cursor-pointer ${
                  isDarkMode
                    ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    : 'bg-white hover:bg-slate-50 text-[#0F172A] border-slate-300 shadow-sm'
                }`}
                title="Clear answers and try again"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake</span>
              </button>
              {onGenerateFreshQuiz && (
                <button
                  onClick={handleFreshQuiz}
                  className="font-ui min-h-[44px] px-4 py-2 rounded-full bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-800 dark:text-cyan-200 text-xs font-semibold flex items-center gap-1.5 m3-spring active:scale-95 transition-all border border-cyan-400/50 shrink-0 cursor-pointer"
                  title="Generate a brand new set of questions"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Fresh Questions</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scrollable Questions Body */}
      <div className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6 scroll-smooth">
        {questions.map((q, qIdx) => {
          const userAns = selectedAnswers[qIdx];
          const isCorrect = isSubmitted && userAns === q.correctIndex;

          return (
            <motion.div
              key={qIdx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: qIdx * 0.08, ease: [0.34, 1.56, 0.64, 1] }}
              className={`p-4 sm:p-6 rounded-[24px] sm:rounded-[28px] border transition-all ${
                isSubmitted
                  ? isCorrect
                    ? isDarkMode
                      ? 'bg-emerald-950/30 border-emerald-500/40'
                      : 'bg-emerald-50/70 border-emerald-300'
                    : isDarkMode
                    ? 'bg-rose-950/30 border-rose-500/40'
                    : 'bg-rose-50/70 border-rose-300'
                  : isDarkMode
                  ? 'bg-[#161E35]/80 border-indigo-900/60 hover:border-indigo-500/50'
                  : 'bg-[#EEF2FF]/65 border-indigo-200/80 hover:border-indigo-400/70'
              }`}
            >
              {/* Question Header */}
              <div className="flex items-start gap-3 mb-4">
                <span className={`font-ui px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                  isSubmitted
                    ? isCorrect
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-rose-500 text-white'
                    : 'bg-[#0F172A] dark:bg-indigo-600 text-white'
                }`}>
                  Q{qIdx + 1}
                </span>

                <div className="font-sans flex-1 min-w-0 text-sm sm:text-base font-medium leading-[1.6]">
                  <Markdown
                    remarkPlugins={[remarkMath, remarkGfm]}
                    rehypePlugins={[rehypeKatex]}
                  >
                    {q.question}
                  </Markdown>
                </div>

                {isSubmitted && (
                  <div className="shrink-0">
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 dark:text-rose-400" />
                    )}
                  </div>
                )}
              </div>

              {/* Options Grid with M3 Dynamic Shape Morphing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {q.options.map((opt, oIdx) => {
                  const isSelected = userAns === oIdx;
                  const isRightAnswer = q.correctIndex === oIdx;

                  let optionStyles = isDarkMode
                    ? 'bg-[#0F172A]/85 border-indigo-900/70 hover:border-cyan-400/70 hover:bg-[#1b2540] text-slate-200'
                    : 'bg-white border-indigo-200/80 hover:border-indigo-400 hover:bg-[#F8FAFF] text-[#0F172A] shadow-sm';

                  if (isSubmitted) {
                    if (isRightAnswer) {
                      optionStyles = isDarkMode
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-semibold shadow-[0_0_15px_rgba(16,185,129,0.25)]'
                        : 'bg-emerald-100 border-emerald-500 text-emerald-950 font-semibold shadow-sm';
                    } else if (isSelected && !isRightAnswer) {
                      optionStyles = isDarkMode
                        ? 'bg-rose-500/20 border-rose-400 text-rose-200 line-through'
                        : 'bg-rose-100 border-rose-500 text-rose-900 line-through';
                    } else {
                      optionStyles = isDarkMode
                        ? 'bg-[#0F172A]/40 border-slate-800 text-slate-500 opacity-60'
                        : 'bg-[#F1F5F9]/70 border-slate-200 text-slate-400 opacity-65';
                    }
                  } else if (isSelected) {
                    optionStyles = isDarkMode
                      ? 'bg-indigo-600/30 border-cyan-400 text-cyan-100 font-semibold shadow-[0_0_14px_rgba(34,211,238,0.3)] ring-1 ring-cyan-400'
                      : 'bg-[#EEF2FF] border-indigo-600 text-[#0F172A] font-semibold shadow-md ring-1 ring-indigo-500';
                  }

                  const optionLetter = String.fromCharCode(65 + oIdx);
                  const shouldMorphSelected = (isSelected && !isSubmitted) || (isSubmitted && (isRightAnswer || isSelected));

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={isSubmitted}
                      onClick={() => handleSelectOption(qIdx, oIdx)}
                      className={`m3-morph-chip ${shouldMorphSelected ? 'm3-morph-chip-selected' : ''} m3-spring min-h-[48px] p-3.5 border text-left font-sans text-xs sm:text-sm flex items-center gap-3 active:scale-95 cursor-pointer disabled:cursor-default ${optionStyles}`}
                    >
                      <span className={`font-ui w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSubmitted && isRightAnswer
                          ? 'bg-emerald-500 text-slate-950'
                          : isSubmitted && isSelected && !isRightAnswer
                          ? 'bg-rose-500 text-white'
                          : isSelected
                          ? 'bg-[#0F172A] dark:bg-cyan-400 text-white dark:text-slate-950'
                          : isDarkMode
                          ? 'bg-[#161E35] text-slate-300 border border-indigo-800/70'
                          : 'bg-[#F1F5F9] text-[#0F172A] border border-indigo-200'
                      }`}>
                        {optionLetter}
                      </span>
                      <span className="flex-1 min-w-0 break-words leading-[1.45]">
                        {opt}
                      </span>
                      {isSubmitted && isRightAnswer && (
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                      )}
                      {isSubmitted && isSelected && !isRightAnswer && (
                        <XCircle className="w-4.5 h-4.5 text-rose-500 dark:text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Explanation (Shown when submitted) */}
              {isSubmitted && q.explanation && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`font-sans mt-4 p-3.5 rounded-[18px] border text-xs sm:text-sm leading-[1.6] ${
                    isDarkMode
                      ? 'bg-[#0F172A]/90 border-indigo-900/60 text-slate-300'
                      : 'bg-white/95 border-indigo-200 text-slate-700 shadow-sm'
                  }`}
                >
                  <span className="font-ui font-bold text-indigo-600 dark:text-cyan-300 mr-1.5">💡 Explanation:</span>
                  <Markdown
                    remarkPlugins={[remarkMath, remarkGfm]}
                    rehypePlugins={[rehypeKatex]}
                  >
                    {q.explanation}
                  </Markdown>
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Sticky Action Bar: Submit Quiz */}
      <div className={`relative z-10 p-4 sm:p-5 border-t flex items-center justify-between gap-3 shrink-0 ${
        isDarkMode
          ? 'bg-[#161E35]/95 border-indigo-900/60'
          : 'bg-[#EEF2FF]/95 border-indigo-200/80'
      }`}>
        <div className={`font-sans text-xs font-medium hidden sm:block ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
          {isSubmitted ? (
            <span>Quiz completed. Great job reviewing this lesson!</span>
          ) : (
            <span>
              {allAnswered 
                ? 'All questions answered! Click submit when ready.' 
                : `Please answer all questions (${answeredCount}/${totalQuestions})`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 ml-auto w-full sm:w-auto justify-end">
          {!isSubmitted ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!allAnswered}
              className={`font-ui min-h-[48px] w-full sm:w-auto px-7 py-3 rounded-full font-bold text-xs sm:text-sm flex items-center justify-center gap-2 m3-spring active:scale-95 transition-all shadow-xl ${
                allAnswered
                  ? 'bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 cursor-pointer shadow-[0_0_20px_rgba(34,211,238,0.5)] animate-pulse'
                  : isDarkMode
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-[#F1F5F9] text-slate-400 cursor-not-allowed border border-slate-200'
              }`}
            >
              <span>Submit Quiz ({answeredCount}/{totalQuestions})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleRetake}
                className={`font-ui min-h-[48px] flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 rounded-full font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 m3-spring active:scale-95 transition-all border cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#0F172A] hover:bg-indigo-900/50 text-white border-indigo-800/60'
                    : 'bg-white hover:bg-indigo-50 text-[#0F172A] border-indigo-200'
                }`}
                title="Reset answers to practice again"
              >
                <RotateCcw className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
                <span>Retake</span>
              </button>
              {onGenerateFreshQuiz && (
                <button
                  type="button"
                  onClick={handleFreshQuiz}
                  className="font-ui min-h-[48px] flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 m3-spring active:scale-95 transition-all border border-indigo-500/60 shadow-md cursor-pointer"
                  title="Generate a brand new set of 3-5 questions"
                >
                  <RefreshCw className="w-4 h-4 text-cyan-200" />
                  <span>Fresh Quiz</span>
                </button>
              )}
              {onLaunchMiniGame && (
                <button
                  type="button"
                  onClick={onLaunchMiniGame}
                  className="font-ui min-h-[48px] flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-indigo-500 hover:from-amber-300 hover:to-indigo-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 m3-spring active:scale-95 transition-all shadow-lg ring-2 ring-amber-300 cursor-pointer"
                  title="Challenge yourself in the 60s Beat the Bot rapid-fire trivia round!"
                >
                  <Zap className="w-4 h-4 fill-current text-slate-950" />
                  <span>Beat the Bot (60s)</span>
                </button>
              )}
              <button
                type="button"
                onClick={onReturnToSlides}
                className="font-ui min-h-[48px] flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 m3-spring active:scale-95 transition-all shadow-md cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Review Slides</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
