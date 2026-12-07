import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Delete, RotateCcw, Copy, Check, Calculator as CalcIcon, History } from 'lucide-react';

interface SmartCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
}

// Factorial helper: safely computes n! in O(n) up to n=170, returns Infinity for n > 170 in O(1)
function factorial(n: number): number {
  if (isNaN(n) || !isFinite(n) || n < 0) return NaN;
  const rounded = Math.round(n);
  if (Math.abs(n - rounded) < 1e-9) n = rounded;
  if (!Number.isInteger(n)) return NaN;
  if (n === 0 || n === 1) return 1;
  if (n > 170) return Infinity;
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

// Robust mathematical evaluator using Shunting-Yard algorithm and RPN
export function evaluateMath(input: string, isRad: boolean = false): string {
  if (!input || !input.trim()) return "0";

  const expr = input
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/π/g, "MathPI")
    .replace(/e(?![a-zA-Z0-9_])/g, "MathE");

  const tokens: Array<{ type: 'NUM' | 'FUNC' | 'POST_OP' | 'OP'; val: any }> = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/\d/.test(ch) || (ch === "." && i + 1 < expr.length && /\d/.test(expr[i + 1]))) {
      let numStr = "";
      while (i < expr.length && /[\d.]/.test(expr[i])) {
        numStr += expr[i];
        i++;
      }
      tokens.push({ type: "NUM", val: parseFloat(numStr) });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = "";
      while (i < expr.length && /[a-zA-Z0-9]/.test(expr[i])) {
        ident += expr[i];
        i++;
      }
      if (ident === "MathPI") tokens.push({ type: "NUM", val: Math.PI });
      else if (ident === "MathE") tokens.push({ type: "NUM", val: Math.E });
      else tokens.push({ type: "FUNC", val: ident });
      continue;
    }

    if (ch === "!") {
      tokens.push({ type: "POST_OP", val: "!" });
      i++;
      continue;
    }

    if (ch === "%") {
      tokens.push({ type: "POST_OP", val: "%" });
      i++;
      continue;
    }

    if ("+-*/^()".includes(ch)) {
      tokens.push({ type: "OP", val: ch });
      i++;
      continue;
    }

    i++;
  }

  const expanded: typeof tokens = [];
  for (let j = 0; j < tokens.length; j++) {
    const curr = tokens[j];
    const prev = tokens[j - 1];
    if (prev) {
      const prevCanMultiply = prev.type === "NUM" || (prev.type === "OP" && prev.val === ")") || prev.type === "POST_OP";
      const currCanMultiply = curr.type === "NUM" || curr.type === "FUNC" || (curr.type === "OP" && curr.val === "(");
      if (prevCanMultiply && currCanMultiply) {
        expanded.push({ type: "OP", val: "*" });
      }
    }
    expanded.push(curr);
  }

  let openParenCount = 0;
  for (const t of expanded) {
    if (t.type === "OP" && t.val === "(") openParenCount++;
    if (t.type === "OP" && t.val === ")") openParenCount--;
  }
  for (let p = 0; p < openParenCount; p++) {
    expanded.push({ type: "OP", val: ")" });
  }

  const outputQueue: typeof tokens = [];
  const opStack: typeof tokens = [];

  const precedence: Record<string, number> = {
    "+": 1,
    "-": 1,
    "*": 2,
    "/": 2,
    "NEG": 3,
    "^": 4
  };

  const associativity: Record<string, 'L' | 'R'> = {
    "+": "L",
    "-": "L",
    "*": "L",
    "/": "L",
    "NEG": "R",
    "^": "R"
  };

  for (let k = 0; k < expanded.length; k++) {
    const tok = expanded[k];
    const prev = expanded[k - 1];

    if (tok.type === "NUM") {
      outputQueue.push(tok);
    } else if (tok.type === "FUNC") {
      opStack.push(tok);
    } else if (tok.type === "POST_OP") {
      outputQueue.push(tok);
    } else if (tok.type === "OP") {
      if (tok.val === "(") {
        opStack.push(tok);
      } else if (tok.val === ")") {
        while (opStack.length && opStack[opStack.length - 1].val !== "(") {
          outputQueue.push(opStack.pop()!);
        }
        if (opStack.length && opStack[opStack.length - 1].val === "(") {
          opStack.pop();
        }
        if (opStack.length && opStack[opStack.length - 1].type === "FUNC") {
          outputQueue.push(opStack.pop()!);
        }
      } else {
        let opVal = tok.val;
        if (opVal === "-" && (!prev || (prev.type === "OP" && prev.val !== ")"))) {
          opVal = "NEG";
        } else if (opVal === "+" && (!prev || (prev.type === "OP" && prev.val !== ")"))) {
          continue;
        }

        while (
          opStack.length &&
          opStack[opStack.length - 1].val !== "(" &&
          ((associativity[opVal] === "L" && precedence[opVal] <= precedence[opStack[opStack.length - 1].val]) ||
           (associativity[opVal] === "R" && precedence[opVal] < precedence[opStack[opStack.length - 1].val]))
        ) {
          outputQueue.push(opStack.pop()!);
        }
        opStack.push({ type: "OP", val: opVal });
      }
    }
  }

  while (opStack.length) {
    const top = opStack.pop()!;
    if (top.val !== "(") outputQueue.push(top);
  }

  const stack: number[] = [];
  for (const item of outputQueue) {
    if (item.type === "NUM") {
      stack.push(item.val);
    } else if (item.type === "POST_OP") {
      const a = stack.pop();
      if (a === undefined) return "Error";
      if (item.val === "!") {
        stack.push(factorial(a));
      } else if (item.val === "%") {
        stack.push(a / 100);
      }
    } else if (item.type === "FUNC") {
      const a = stack.pop();
      if (a === undefined) return "Error";
      const rad = isRad ? a : (a * Math.PI) / 180;
      switch (item.val) {
        case "sin": {
          if (!isRad && ((Math.abs(a) % 180 === 0))) {
            stack.push(0);
          } else {
            stack.push(Math.sin(rad));
          }
          break;
        }
        case "cos": {
          if (!isRad && (Math.abs(a % 180) === 90)) {
            stack.push(0);
          } else {
            stack.push(Math.cos(rad));
          }
          break;
        }
        case "tan": {
          if (!isRad && (Math.abs(a % 180) === 90)) return "Undefined";
          stack.push(Math.tan(rad));
          break;
        }
        case "sqrt": {
          if (a < 0) return "Math Error";
          stack.push(Math.sqrt(a));
          break;
        }
        case "ln": {
          if (a <= 0) return "Math Error";
          stack.push(Math.log(a));
          break;
        }
        case "log": {
          if (a <= 0) return "Math Error";
          stack.push(Math.log10(a));
          break;
        }
        case "abs": stack.push(Math.abs(a)); break;
        default: return "Error";
      }
    } else if (item.type === "OP") {
      if (item.val === "NEG") {
        const a = stack.pop();
        if (a === undefined) return "Error";
        stack.push(-a);
      } else {
        const b = stack.pop();
        const a = stack.pop();
        if (a === undefined || b === undefined) return "Error";
        switch (item.val) {
          case "+": stack.push(a + b); break;
          case "-": stack.push(a - b); break;
          case "*": stack.push(a * b); break;
          case "/": {
            if (b === 0 || Math.abs(b) < 1e-15) {
              return "Cannot divide by zero";
            }
            stack.push(a / b);
            break;
          }
          case "^": stack.push(Math.pow(a, b)); break;
          default: return "Error";
        }
      }
    }
  }

  if (stack.length !== 1) return "Error";
  const res = stack[0];
  if (res === Infinity || res === -Infinity) return "Infinity";
  if (isNaN(res)) return "Math Error";
  const rounded = Math.round(res * 1e10) / 1e10;
  return rounded.toString();
}

function getLivePreview(expr: string, isRad: boolean): string {
  if (!expr || !expr.trim()) return "0";

  const direct = evaluateMath(expr, isRad);
  if (direct !== "Error" && direct !== "Math Error") {
    return direct;
  }

  let trimmed = expr.trim();
  while (/[+\-*/^÷×−(,]$/.test(trimmed)) {
    trimmed = trimmed.replace(/[+\-*/^÷×−(,]$/, '').trim();
    trimmed = trimmed.replace(/(sin|cos|tan|sqrt|ln|log|abs)$/, '').trim();
  }

  if (!trimmed) return "0";
  const trimmedRes = evaluateMath(trimmed, isRad);
  if (trimmedRes !== "Error" && trimmedRes !== "Math Error") {
    return trimmedRes;
  }
  return "0";
}

export function SmartCalculator({ isOpen, onClose, isDarkMode }: SmartCalculatorProps) {
  const [expression, setExpression] = useState("");
  const [result, setResult] = useState("0");
  const [justCalculated, setJustCalculated] = useState(false);
  const [history, setHistory] = useState<Array<{ expr: string; res: string }>>([]);
  const [isRad, setIsRad] = useState(false);
  const [isScientific, setIsScientific] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!expression) {
      setResult("0");
      return;
    }
    const preview = getLivePreview(expression, isRad);
    setResult(preview);
  }, [expression, isRad]);

  const handleInput = (val: string) => {
    if (justCalculated) {
      setJustCalculated(false);
      if (result === "Cannot divide by zero" || result === "Error" || result === "Math Error" || result === "Undefined") {
        setExpression(val);
        return;
      }
      if (['+', '−', '×', '÷', '^', '%', '!'].includes(val)) {
        setExpression(expression + val);
        return;
      }
      setExpression(val);
      return;
    }

    setExpression(prev => prev + val);
  };

  const handleClear = () => {
    setExpression("");
    setResult("0");
    setJustCalculated(false);
  };

  const handleBackspace = () => {
    if (justCalculated) {
      setJustCalculated(false);
    }
    setExpression(prev => {
      if (prev.length <= 1) {
        setResult("0");
        return "";
      }
      return prev.slice(0, -1);
    });
  };

  const handleToggleSign = () => {
    setExpression(prev => {
      if (!prev) return "-";
      const match = prev.match(/(-?\d+\.?\d*)$/);
      if (match) {
        const num = match[1];
        const toggled = num.startsWith('-') ? num.slice(1) : '-' + num;
        return prev.slice(0, prev.length - num.length) + toggled;
      }
      return prev + "(-";
    });
  };

  const handleEquals = () => {
    if (!expression.trim()) return;
    const finalRes = evaluateMath(expression, isRad);
    setResult(finalRes);
    setJustCalculated(true);
    if (finalRes !== "Error" && finalRes !== "Math Error" && finalRes !== "Cannot divide by zero" && finalRes !== "Undefined") {
      setHistory(prev => [{ expr: expression, res: finalRes }, ...prev.slice(0, 24)]);
      setExpression(finalRes);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      if (e.key >= '0' && e.key <= '9') {
        handleInput(e.key);
      } else if (e.key === '.' || e.key === '+' || e.key === '-' || e.key === '(' || e.key === ')') {
        handleInput(e.key === '-' ? '−' : e.key);
      } else if (e.key === '*') {
        handleInput('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleInput('÷');
      } else if (e.key === '%') {
        handleInput('%');
      } else if (e.key === '^') {
        handleInput('^');
      } else if (e.key === '!') {
        handleInput('!');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'c' || e.key === 'C') {
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, expression, isRad, justCalculated, result]);

  const isErrorState = result === "Cannot divide by zero" || result === "Error" || result === "Math Error" || result === "Undefined";

  const numberKeyCls = `min-h-[48px] h-12 sm:h-[52px] m3-morph-chip text-base sm:text-lg font-mono font-semibold active:scale-95 transition-all m3-spring border ${
    isDarkMode
      ? 'bg-[#161E35] hover:bg-[#1E2949] border-indigo-400/15 text-[#F8FAFF] shadow-sm'
      : 'bg-[#F8FAFF] hover:bg-[#EEF2FF] active:bg-indigo-100 border-indigo-200/80 text-[#0F172A] shadow-sm'
  }`;

  const operatorKeyCls = `min-h-[48px] h-12 sm:h-[52px] m3-morph-chip text-lg sm:text-xl font-ui font-semibold active:scale-95 transition-all m3-spring border ${
    isDarkMode
      ? 'bg-indigo-500/20 hover:bg-indigo-500/35 border-indigo-400/30 text-indigo-200 shadow-sm'
      : 'bg-[#0F172A] hover:bg-indigo-950 border-slate-800 text-[#F8FAFF] shadow-md shadow-indigo-950/15'
  }`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[130] flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-md select-none"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 20 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[410px] sm:max-w-lg max-h-[94dvh] sm:max-h-[90dvh] rounded-[28px] sm:rounded-[32px] shadow-2xl border flex flex-col relative overflow-hidden transition-colors ${
              isDarkMode
                ? 'bg-[#0F172A]/98 border-indigo-400/30 text-[#F8FAFF] shadow-[0_0_55px_rgba(99,102,241,0.28)]'
                : 'bg-[#F8FAFF] border-indigo-200/90 text-[#0F172A] shadow-[0_25px_60px_-15px_rgba(15,23,42,0.22)]'
            }`}
          >
            {/* Ambient Neural Glow Accent */}
            <div className="absolute -top-20 right-0 w-56 h-56 rounded-full bg-gradient-to-br from-cyan-400/20 via-indigo-500/20 to-violet-500/20 blur-3xl pointer-events-none animate-neural-breathe" />
            <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500" />

            {/* Pinned Header - Always Visible & Accessible on Small Mobile Screens */}
            <div className="flex items-center justify-between gap-2 px-3.5 sm:px-6 pt-3 pb-2.5 sm:pt-4 sm:pb-3 shrink-0 relative z-10 border-b border-indigo-200/50 dark:border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-[16px] bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 shrink-0">
                  <CalcIcon className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className={`font-display font-extrabold text-base sm:text-lg tracking-[-0.03em] leading-[1.1] truncate ${isDarkMode ? 'text-[#F8FAFF]' : 'text-[#0F172A]'}`}>
                      Smart Calculator
                    </h3>
                    <span className={`font-ui text-[10px] font-semibold tracking-[0.02em] px-2 py-0.5 rounded-full border inline-flex items-center gap-1 shrink-0 ${
                      isDarkMode
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30'
                        : 'bg-[#EEF2FF] text-indigo-800 border-indigo-200'
                    }`}>
                      <Sparkles className="w-3 h-3 text-cyan-500" />
                      FREE · 0⚡
                    </span>
                  </div>
                  <p className={`font-sans text-[10px] sm:text-[11px] truncate mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Session-only · Never saved to Saved Content
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowHistory(!showHistory)}
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center transition-all m3-spring active:scale-95 ${
                    showHistory
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/30'
                      : isDarkMode
                      ? 'bg-[#161E35] border-white/10 text-slate-300 hover:text-white hover:bg-slate-800'
                      : 'bg-[#EEF2FF] hover:bg-indigo-100 border-indigo-200/80 text-[#0F172A]'
                  }`}
                  title="Session History (In-Memory Only)"
                  aria-label="Toggle session history"
                >
                  <History className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all m3-spring active:scale-95 border flex items-center justify-center ${
                    isDarkMode
                      ? 'bg-[#161E35] hover:bg-rose-500/20 border-white/10 text-slate-300 hover:text-rose-300'
                      : 'bg-[#F1F5F9] hover:bg-rose-50 border-slate-200 text-[#0F172A] hover:text-rose-700'
                  }`}
                  title="Close Calculator"
                  aria-label="Close calculator"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body - Prevents ANY Cutoff on Small Phones & Mobile Landscape */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 pb-3.5 pt-2.5 sm:px-5 sm:pb-5 sm:pt-3.5 flex flex-col gap-2.5 sm:gap-3.5 relative z-10">

              {/* Display Screen */}
              <div className={`p-3 sm:p-4 rounded-[24px] border flex flex-col justify-end min-h-[84px] sm:min-h-[104px] shadow-inner relative overflow-hidden shrink-0 transition-colors ${
                isDarkMode
                  ? 'bg-[#070B16] border-indigo-400/25 shadow-[inset_0_2px_18px_rgba(0,0,0,0.85)]'
                  : 'bg-[#EEF2FF] border-indigo-200/80 shadow-[inset_0_2px_8px_rgba(79,70,229,0.06)]'
              }`}>
                <div className="absolute inset-0 opacity-[0.04] pointer-events-none bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:12px_12px]" />

                <div className={`text-right text-xs sm:text-sm font-mono font-medium overflow-x-auto whitespace-nowrap scrollbar-none mb-1 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}>
                  {expression || "0"}
                </div>

                <div className="flex items-center justify-between gap-2 z-10">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`font-ui min-h-[36px] px-3 py-1 rounded-full border text-xs flex items-center gap-1.5 transition-all m3-spring font-semibold active:scale-95 shrink-0 ${
                      copied
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                        : isDarkMode
                        ? 'bg-[#161E35] border-white/10 text-slate-200 hover:bg-slate-800'
                        : 'bg-[#F8FAFF] hover:bg-white border-indigo-200 text-[#0F172A] shadow-sm'
                    }`}
                    title="Copy result"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="text-[11px]">{copied ? "Copied" : "Copy"}</span>
                  </button>

                  <div className={`text-right font-bold font-mono tabular-nums tracking-tight overflow-x-auto whitespace-nowrap scrollbar-none transition-colors ${
                    isErrorState
                      ? 'text-rose-500 text-sm sm:text-base'
                      : isDarkMode
                      ? 'text-cyan-300 text-2xl sm:text-3xl drop-shadow-[0_0_10px_rgba(34,211,238,0.3)]'
                      : 'text-[#0F172A] text-2xl sm:text-3xl'
                  }`}>
                    {result}
                  </div>
                </div>
              </div>

              {/* Session History Drawer (In-Memory Only) */}
              <AnimatePresence>
                {showHistory && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className={`overflow-hidden rounded-[22px] border p-3 flex flex-col gap-2 max-h-36 overflow-y-auto text-xs shrink-0 ${
                      isDarkMode ? 'bg-[#070B16] border-indigo-500/20' : 'bg-[#F1F5F9] border-indigo-200/80 shadow-sm'
                    }`}
                  >
                    <div className="flex justify-between items-center pb-1 border-b border-indigo-200/60 dark:border-slate-800">
                      <span className={`font-ui font-semibold text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Session History (In-Memory Only)</span>
                      {history.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setHistory([])}
                          className="font-ui text-[11px] text-rose-500 hover:underline flex items-center gap-0.5 font-semibold"
                        >
                          <RotateCcw className="w-3 h-3" /> Clear
                        </button>
                      )}
                    </div>
                    {history.length === 0 ? (
                      <p className={`font-sans text-center py-2 text-[11px] ${isDarkMode ? 'text-slate-500' : 'text-slate-600'}`}>No calculations in this session yet</p>
                    ) : (
                      history.map((h, i) => (
                        <div
                          key={i}
                          onClick={() => {
                            setExpression(h.res);
                            setResult(h.res);
                          }}
                          className={`flex justify-between items-center p-2 rounded-[14px] cursor-pointer font-mono transition-colors ${
                            isDarkMode ? 'hover:bg-indigo-500/15' : 'hover:bg-[#EEF2FF] bg-[#F8FAFF] border border-indigo-100'
                          }`}
                          title="Click to use result"
                        >
                          <span className={`truncate max-w-[60%] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>{h.expr} =</span>
                          <span className={`font-bold ${isDarkMode ? 'text-cyan-300' : 'text-[#0F172A]'}`}>{h.res}</span>
                        </div>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Scientific vs Standard Mode Selector */}
              <div className="flex justify-between items-center gap-2 text-xs shrink-0">
                <div className={`flex items-center gap-1 p-1 rounded-full border ${
                  isDarkMode ? 'bg-[#161E35] border-white/10' : 'bg-[#EEF2FF] border-indigo-200/80'
                }`}>
                  <button
                    type="button"
                    onClick={() => setIsRad(false)}
                    className={`font-ui min-h-[34px] px-3 py-1 rounded-full font-semibold text-[11px] transition-all m3-spring ${
                      !isRad
                        ? isDarkMode ? 'bg-indigo-500 text-white shadow-sm' : 'bg-[#0F172A] text-white shadow-sm'
                        : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-700 hover:text-[#0F172A]'
                    }`}
                  >
                    DEG
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRad(true)}
                    className={`font-ui min-h-[34px] px-3 py-1 rounded-full font-semibold text-[11px] transition-all m3-spring ${
                      isRad
                        ? isDarkMode ? 'bg-indigo-500 text-white shadow-sm' : 'bg-[#0F172A] text-white shadow-sm'
                        : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-700 hover:text-[#0F172A]'
                    }`}
                  >
                    RAD
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsScientific(!isScientific)}
                  className={`font-ui min-h-[38px] text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-all m3-spring active:scale-95 ${
                    isScientific
                      ? isDarkMode
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35'
                        : 'bg-[#EEF2FF] hover:bg-indigo-100 text-indigo-900 border-indigo-300 shadow-sm'
                      : isDarkMode
                      ? 'bg-[#161E35] border-white/10 text-slate-300'
                      : 'bg-[#F1F5F9] hover:bg-slate-200 text-[#0F172A] border-slate-300'
                  }`}
                >
                  {isScientific ? 'Scientific Mode' : 'Standard Mode'}
                </button>
              </div>

              {/* Keypad Grid inside M3 Tonal Tray */}
              <div className={`flex flex-col gap-2 p-2.5 sm:p-3 rounded-[26px] border shrink-0 ${
                isDarkMode
                  ? 'bg-[#070B16]/80 border-white/10'
                  : 'bg-[#EEF2FF]/90 border-indigo-200/80 shadow-[inset_0_2px_6px_rgba(79,70,229,0.05)]'
              }`}>
                {isScientific && (
                  <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                    {[
                      { label: 'sin', val: 'sin(' },
                      { label: 'cos', val: 'cos(' },
                      { label: 'tan', val: 'tan(' },
                      { label: '√', val: 'sqrt(' },
                      { label: 'xʸ', val: '^' },
                      { label: 'ln', val: 'ln(' },
                      { label: 'log', val: 'log(' },
                      { label: 'π', val: 'π' },
                      { label: 'e', val: 'e' },
                      { label: 'x!', val: '!' },
                    ].map((btn, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleInput(btn.val)}
                        className={`min-h-[42px] h-[42px] sm:h-11 rounded-[14px] hover:rounded-[10px] text-xs font-ui font-semibold transition-all m3-spring border active:scale-95 ${
                          isDarkMode
                            ? 'bg-[#161E35] hover:bg-indigo-950/90 border-indigo-400/20 text-cyan-300'
                            : 'bg-[#F8FAFF] hover:bg-indigo-100 active:bg-indigo-200 border-indigo-200/80 text-indigo-900 shadow-sm'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  {/* Row 1 */}
                  <button
                    type="button"
                    onClick={handleClear}
                    className={`min-h-[48px] h-12 sm:h-[52px] m3-morph-chip text-sm font-ui font-bold active:scale-95 transition-all m3-spring border ${
                      isDarkMode
                        ? 'bg-rose-500/25 hover:bg-rose-500/35 text-rose-200 border-rose-400/40'
                        : 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 shadow-md shadow-rose-600/25'
                    }`}
                    title="Clear (C)"
                  >
                    AC
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    className={`min-h-[48px] h-12 sm:h-[52px] m3-morph-chip text-sm font-ui font-semibold border active:scale-95 transition-all m3-spring flex items-center justify-center ${
                      isDarkMode
                        ? 'bg-[#1E293B] hover:bg-slate-700 border-white/10 text-slate-200'
                        : 'bg-[#F1F5F9] hover:bg-slate-200 border-slate-300 text-[#0F172A] shadow-sm'
                    }`}
                    title="Backspace (⌫)"
                  >
                    <Delete className="w-4 h-4 stroke-[2.25]" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleSign}
                    className={`min-h-[48px] h-12 sm:h-[52px] m3-morph-chip text-base font-ui font-semibold border active:scale-95 transition-all m3-spring ${
                      isDarkMode
                        ? 'bg-[#1E293B] hover:bg-slate-700 border-white/10 text-slate-200'
                        : 'bg-[#F1F5F9] hover:bg-slate-200 border-slate-300 text-[#0F172A] shadow-sm'
                    }`}
                    title="Toggle Sign (+/-)"
                  >
                    ±
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInput('÷')}
                    className={operatorKeyCls}
                    title="Divide (/)"
                  >
                    ÷
                  </button>

                  {/* Row 2 */}
                  <button type="button" onClick={() => handleInput('7')} className={numberKeyCls}>7</button>
                  <button type="button" onClick={() => handleInput('8')} className={numberKeyCls}>8</button>
                  <button type="button" onClick={() => handleInput('9')} className={numberKeyCls}>9</button>
                  <button type="button" onClick={() => handleInput('×')} className={operatorKeyCls} title="Multiply (*)">×</button>

                  {/* Row 3 */}
                  <button type="button" onClick={() => handleInput('4')} className={numberKeyCls}>4</button>
                  <button type="button" onClick={() => handleInput('5')} className={numberKeyCls}>5</button>
                  <button type="button" onClick={() => handleInput('6')} className={numberKeyCls}>6</button>
                  <button type="button" onClick={() => handleInput('−')} className={operatorKeyCls} title="Subtract (-)">−</button>

                  {/* Row 4 */}
                  <button type="button" onClick={() => handleInput('1')} className={numberKeyCls}>1</button>
                  <button type="button" onClick={() => handleInput('2')} className={numberKeyCls}>2</button>
                  <button type="button" onClick={() => handleInput('3')} className={numberKeyCls}>3</button>
                  <button type="button" onClick={() => handleInput('+')} className={operatorKeyCls} title="Add (+)">+</button>

                  {/* Row 5 */}
                  <button type="button" onClick={() => handleInput('0')} className={numberKeyCls}>0</button>
                  <button type="button" onClick={() => handleInput('.')} className={numberKeyCls}>.</button>
                  <button
                    type="button"
                    onClick={handleEquals}
                    className="min-h-[48px] h-12 sm:h-[52px] rounded-full text-lg font-ui font-bold bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 active:scale-95 text-white shadow-lg shadow-indigo-600/30 transition-all m3-spring border border-white/25"
                    title="Equals (Enter)"
                  >
                    =
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInput('%')}
                    className={`min-h-[48px] h-12 sm:h-[52px] m3-morph-chip text-base font-ui font-semibold border active:scale-95 transition-all m3-spring ${
                      isDarkMode
                        ? 'bg-violet-500/20 hover:bg-violet-500/30 border-violet-400/30 text-violet-200'
                        : 'bg-[#F1F5F9] hover:bg-indigo-100 border-indigo-200 text-indigo-900 shadow-sm'
                    }`}
                    title="Percentage (%)"
                  >
                    %
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
