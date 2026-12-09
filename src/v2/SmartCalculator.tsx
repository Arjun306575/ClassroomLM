import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Delete, RotateCcw, Copy, Check, Calculator as CalcIcon, History } from 'lucide-react';

interface SmartCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
}

const BINARY_OPERATORS = ['+', '−', '×', '÷', '^', '-', '*', '/'];

function isBinaryOperatorChar(ch: string): boolean {
  return BINARY_OPERATORS.includes(ch);
}

// Factorial helper: safely computes n! in O(n) up to n=170, returns Infinity for n > 170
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
export function evaluateMath(input: string, isRad: boolean = false, lastAnswer: string = '0'): string {
  if (!input || !input.trim()) return "0";

  const safeAns = /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(lastAnswer) ? `(${lastAnswer})` : '0';

  const expr = input
    .replace(/\bAns\b/g, safeAns)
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
      let dotSeen = false;
      while (i < expr.length && /[\d.]/.test(expr[i])) {
        if (expr[i] === '.') {
          if (dotSeen) break;
          dotSeen = true;
        }
        numStr += expr[i];
        i++;
      }
      const parsed = parseFloat(numStr);
      if (isNaN(parsed)) return "Error";
      tokens.push({ type: "NUM", val: parsed });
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
          const val = !isRad && Math.abs(a % 180) === 0 ? 0 : Math.sin(rad);
          stack.push(Math.abs(val) < 1e-12 ? 0 : val);
          break;
        }
        case "cos": {
          const val = !isRad && Math.abs(a % 180) === 90 ? 0 : Math.cos(rad);
          stack.push(Math.abs(val) < 1e-12 ? 0 : val);
          break;
        }
        case "tan": {
          if (!isRad && Math.abs(a % 180) === 90) return "Undefined";
          if (isRad && Math.abs(Math.cos(rad)) < 1e-12) return "Undefined";
          const val = Math.tan(rad);
          stack.push(Math.abs(val) < 1e-12 ? 0 : val);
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
  if (Math.abs(res) < 1e-12) return "0";
  const cleaned = Number(res.toPrecision(12));
  return cleaned.toString();
}

function getLivePreview(expr: string, isRad: boolean, lastAnswer: string): string {
  if (!expr || !expr.trim()) return "0";

  const direct = evaluateMath(expr, isRad, lastAnswer);
  if (direct !== "Error" && direct !== "Math Error") {
    return direct;
  }

  let trimmed = expr.trim();
  while (/[+\-*/^÷×−(,]$/.test(trimmed)) {
    trimmed = trimmed.replace(/[+\-*/^÷×−(,]$/, '').trim();
    trimmed = trimmed.replace(/(sin|cos|tan|sqrt|ln|log|abs)$/, '').trim();
  }

  if (!trimmed) return "0";
  const trimmedRes = evaluateMath(trimmed, isRad, lastAnswer);
  if (trimmedRes !== "Error" && trimmedRes !== "Math Error") {
    return trimmedRes;
  }
  return "0";
}

export function SmartCalculator({ isOpen, onClose, isDarkMode }: SmartCalculatorProps) {
  const [expression, setExpression] = useState("");
  const [result, setResult] = useState("0");
  const [lastAnswer, setLastAnswer] = useState("0");
  const [justCalculated, setJustCalculated] = useState(false);
  const [history, setHistory] = useState<Array<{ expr: string; res: string }>>([]);
  const [isRad, setIsRad] = useState(false);
  const [isScientific, setIsScientific] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isCompactLandscape, setIsCompactLandscape] = useState(false);

  // Detect short horizontal screens (e.g. rotated mobile phones / small tablets)
  useEffect(() => {
    const checkOrientation = () => {
      if (typeof window === 'undefined') return;
      const horizontalShort = window.innerWidth > window.innerHeight && window.innerHeight <= 640;
      setIsCompactLandscape(horizontalShort);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  useEffect(() => {
    if (!expression) {
      setResult("0");
      return;
    }
    const preview = getLivePreview(expression, isRad, lastAnswer);
    setResult(preview);
  }, [expression, isRad, lastAnswer]);

  const isErrorState =
    result === "Cannot divide by zero" ||
    result === "Error" ||
    result === "Math Error" ||
    result === "Undefined";

  const handleInput = useCallback((val: string) => {
    if (justCalculated) {
      setJustCalculated(false);
      if (isErrorState) {
        if (val === '.') {
          setExpression('0.');
        } else if (isBinaryOperatorChar(val) && val !== '−') {
          setExpression('');
        } else if (val === '%' || val === '!' || val === '^2' || val === ')') {
          setExpression('');
        } else {
          setExpression(val);
        }
        return;
      }

      if (isBinaryOperatorChar(val) || val === '%' || val === '!' || val === '^2') {
        setExpression(result + val);
        return;
      }

      if (val === ')') {
        setExpression(result);
        return;
      }

      setExpression(val === '.' ? '0.' : val);
      return;
    }

    setExpression((prev) => {
      // Binary operator replacement: clicking + after − replaces − instead of stacking
      if (isBinaryOperatorChar(val)) {
        if (!prev) {
          return val === '−' ? '−' : '';
        }
        if (prev.endsWith('(')) {
          return val === '−' ? prev + '−' : prev;
        }
        const stripped = prev.replace(/[+\-×÷^−]+$/, '');
        if (stripped.length !== prev.length) {
          if (!stripped || stripped.endsWith('(')) {
            return val === '−' ? stripped + '−' : prev;
          }
          return stripped + val;
        }
        return prev + val;
      }

      // Square shortcut x²
      if (val === '^2') {
        if (!prev || isBinaryOperatorChar(prev[prev.length - 1]) || prev.endsWith('(')) {
          return prev;
        }
        return prev + '^2';
      }

      // Single decimal guard per active number token
      if (val === '.') {
        const tokenMatch = prev.match(/(\d*\.?\d*)$/);
        if (tokenMatch && tokenMatch[1].includes('.')) {
          return prev;
        }
        if (prev && /[)πe%!s]$/.test(prev)) {
          return prev + '×0.';
        }
        if (!tokenMatch || tokenMatch[1] === '') {
          return prev + '0.';
        }
        return prev + '.';
      }

      // Postfix operators % and !
      if (val === '%' || val === '!') {
        if (!prev || isBinaryOperatorChar(prev[prev.length - 1]) || prev.endsWith('(')) {
          return prev;
        }
        return prev + val;
      }

      // Balanced closing parenthesis guard
      if (val === ')') {
        const opens = (prev.match(/\(/g) || []).length;
        const closes = (prev.match(/\)/g) || []).length;
        if (opens <= closes || !prev || isBinaryOperatorChar(prev[prev.length - 1]) || prev.endsWith('(')) {
          return prev;
        }
        return prev + ')';
      }

      return prev + val;
    });
  }, [justCalculated, isErrorState, result]);

  const handleReciprocal = useCallback(() => {
    if (justCalculated) {
      setJustCalculated(false);
      if (isErrorState) {
        setExpression('1÷(');
      } else {
        setExpression(`1÷(${result})`);
      }
      return;
    }

    setExpression((prev) => {
      if (!prev || isBinaryOperatorChar(prev[prev.length - 1]) || prev.endsWith('(')) {
        return prev + '1÷(';
      }
      const match = prev.match(/(\d+\.?\d*)$/);
      if (match) {
        const num = match[1];
        return prev.slice(0, prev.length - num.length) + `(1÷${num})`;
      }
      return `1÷(${prev})`;
    });
  }, [justCalculated, isErrorState, result]);

  const handleClear = useCallback(() => {
    setExpression("");
    setResult("0");
    setJustCalculated(false);
  }, []);

  const handleBackspace = useCallback(() => {
    if (justCalculated) {
      setJustCalculated(false);
    }
    setExpression((prev) => {
      if (prev.length <= 1) {
        setResult("0");
        return "";
      }
      const funcMatch = prev.match(/(sin\(|cos\(|tan\(|sqrt\(|ln\(|log\(|abs\(|Ans|\^2)$/);
      if (funcMatch) {
        const next = prev.slice(0, prev.length - funcMatch[1].length);
        if (!next) setResult("0");
        return next;
      }
      return prev.slice(0, -1);
    });
  }, [justCalculated]);

  const handleToggleSign = useCallback(() => {
    if (justCalculated && !isErrorState) {
      setJustCalculated(false);
      const toggled = result.startsWith('−') || result.startsWith('-')
        ? result.slice(1)
        : `−${result}`;
      setExpression(toggled);
      return;
    }
    setExpression((prev) => {
      if (!prev) return "−";
      const match = prev.match(/([−-]?\d+\.?\d*)$/);
      if (match) {
        const num = match[1];
        const prefix = prev.slice(0, prev.length - num.length);
        const isNeg = num.startsWith('−') || num.startsWith('-');
        const toggled = isNeg ? num.slice(1) : '−' + num;
        if (!prefix || prefix.endsWith('(') || isBinaryOperatorChar(prefix[prefix.length - 1])) {
          return prefix + toggled;
        }
        return prefix + `(${toggled}`;
      }
      return prev + "(−";
    });
  }, [justCalculated, isErrorState, result]);

  const handleEquals = useCallback(() => {
    if (!expression.trim()) return;
    const finalRes = evaluateMath(expression, isRad, lastAnswer);
    setResult(finalRes);
    setJustCalculated(true);
    if (
      finalRes !== "Error" &&
      finalRes !== "Math Error" &&
      finalRes !== "Cannot divide by zero" &&
      finalRes !== "Undefined"
    ) {
      setLastAnswer(finalRes);
      setHistory((prev) => [{ expr: expression, res: finalRes }, ...prev.slice(0, 24)]);
      setExpression(finalRes);
    }
  }, [expression, isRad, lastAnswer]);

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
  }, [isOpen, handleInput, handleEquals, handleBackspace, handleClear, onClose]);

  const stdBtnSize = isCompactLandscape
    ? 'min-h-[34px] h-[34px] rounded-[12px] text-sm'
    : 'min-h-[48px] h-12 sm:h-[52px] m3-morph-chip text-base sm:text-lg';

  const sciBtnSize = isCompactLandscape
    ? 'min-h-[30px] h-[30px] rounded-[10px] text-[11px]'
    : 'min-h-[40px] h-[40px] sm:h-11 rounded-[14px] hover:rounded-[10px] text-xs';

  const numberKeyCls = `${stdBtnSize} font-ui tabular-nums font-semibold active:scale-95 transition-all m3-spring border ${
    isDarkMode
      ? 'bg-[#161E35] hover:bg-[#1E2949] border-indigo-400/15 text-[#F8FAFF] shadow-sm'
      : 'bg-[#F8FAFF] hover:bg-[#EEF2FF] active:bg-indigo-100 border-indigo-200/80 text-[#0F172A] shadow-sm'
  }`;

  const operatorKeyCls = `${stdBtnSize} font-ui font-semibold active:scale-95 transition-all m3-spring border ${
    isDarkMode
      ? 'bg-indigo-500/20 hover:bg-indigo-500/35 border-indigo-400/30 text-indigo-200 shadow-sm'
      : 'bg-[#0F172A] hover:bg-indigo-950 border-slate-800 text-[#F8FAFF] shadow-md shadow-indigo-950/15'
  }`;

  const scientificButtons = [
    { label: '(', val: '(', action: () => handleInput('(') },
    { label: ')', val: ')', action: () => handleInput(')') },
    { label: 'x²', val: '^2', action: () => handleInput('^2') },
    { label: '1/x', val: '1/x', action: handleReciprocal },
    { label: 'sin', val: 'sin(', action: () => handleInput('sin(') },
    { label: 'cos', val: 'cos(', action: () => handleInput('cos(') },
    { label: 'tan', val: 'tan(', action: () => handleInput('tan(') },
    { label: '√', val: 'sqrt(', action: () => handleInput('sqrt(') },
    { label: 'ln', val: 'ln(', action: () => handleInput('ln(') },
    { label: 'log', val: 'log(', action: () => handleInput('log(') },
    { label: 'xʸ', val: '^', action: () => handleInput('^') },
    { label: 'Ans', val: 'Ans', action: () => handleInput('Ans') },
    { label: 'π', val: 'π', action: () => handleInput('π') },
    { label: 'e', val: 'e', action: () => handleInput('e') },
    { label: 'x!', val: '!', action: () => handleInput('!') },
    { label: '|x|', val: 'abs(', action: () => handleInput('abs(') },
  ];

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
            className={`w-full ${
              isCompactLandscape
                ? 'max-w-[96vw] max-h-[96dvh] rounded-[24px]'
                : 'max-w-[420px] sm:max-w-lg max-h-[94dvh] sm:max-h-[90dvh] rounded-[28px] sm:rounded-[32px]'
            } shadow-2xl border flex flex-col relative overflow-hidden transition-colors font-ui ${
              isDarkMode
                ? 'bg-[#0F172A]/98 border-indigo-400/30 text-[#F8FAFF] shadow-[0_0_55px_rgba(99,102,241,0.28)]'
                : 'bg-[#F8FAFF] border-indigo-200/90 text-[#0F172A] shadow-[0_25px_60px_-15px_rgba(15,23,42,0.22)]'
            }`}
          >
            {/* Ambient Neural Glow Accent */}
            <div className="absolute -top-20 right-0 w-56 h-56 rounded-full bg-gradient-to-br from-cyan-400/20 via-indigo-500/20 to-violet-500/20 blur-3xl pointer-events-none animate-neural-breathe" />
            <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500" />

            {/* Pinned Header */}
            <div className={`flex items-center justify-between gap-2 shrink-0 relative z-10 border-b border-indigo-200/50 dark:border-white/10 ${
              isCompactLandscape ? 'px-4 py-1.5' : 'px-3.5 sm:px-6 pt-3 pb-2.5 sm:pt-4 sm:pb-3'
            }`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`${
                  isCompactLandscape ? 'w-8 h-8 rounded-[12px]' : 'w-10 h-10 sm:w-11 sm:h-11 rounded-[16px]'
                } bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 shrink-0`}>
                  <CalcIcon className={isCompactLandscape ? 'w-4 h-4 text-white' : 'w-5 h-5 text-white'} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className={`font-display font-extrabold tracking-[-0.03em] leading-[1.1] truncate ${
                      isCompactLandscape ? 'text-sm' : 'text-base sm:text-lg'
                    } ${isDarkMode ? 'text-[#F8FAFF]' : 'text-[#0F172A]'}`}>
                      Smart Calculator
                    </h3>
                    <span className={`font-ui tabular-nums text-[10px] font-semibold tracking-[0.02em] px-2 py-0.5 rounded-full border inline-flex items-center gap-1 shrink-0 ${
                      isDarkMode
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30'
                        : 'bg-[#EEF2FF] text-indigo-800 border-indigo-200'
                    }`}>
                      <Sparkles className="w-3 h-3 text-cyan-500" />
                      FREE · 0⚡
                    </span>
                  </div>
                  {!isCompactLandscape && (
                    <p className={`font-sans text-[10px] sm:text-[11px] truncate mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Session-only · Never saved to Saved Content
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowHistory(!showHistory)}
                  className={`${isCompactLandscape ? 'w-8 h-8' : 'w-10 h-10 sm:w-11 sm:h-11'} rounded-full border flex items-center justify-center transition-all m3-spring active:scale-95 ${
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
                  className={`${isCompactLandscape ? 'w-8 h-8' : 'w-10 h-10 sm:w-11 sm:h-11'} rounded-full transition-all m3-spring active:scale-95 border flex items-center justify-center ${
                    isDarkMode
                      ? 'bg-[#161E35] hover:bg-rose-500/20 border-white/10 text-slate-300 hover:text-rose-300'
                      : 'bg-[#F1F5F9] hover:bg-rose-50 border-slate-200 text-[#0F172A] hover:text-rose-700'
                  }`}
                  title="Close Calculator"
                  aria-label="Close calculator"
                >
                  <X className={isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
                </button>
              </div>
            </div>

            {/* Responsive Body: Side-by-Side Split on Horizontal Small Screens, Stacked on Portrait/Desktop */}
            <div className={
              isCompactLandscape
                ? 'flex-1 min-h-0 px-3 pb-2.5 pt-2 grid grid-cols-12 gap-2.5 items-stretch overflow-hidden relative z-10'
                : 'flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 pb-3.5 pt-2.5 sm:px-5 sm:pb-5 sm:pt-3.5 flex flex-col gap-2.5 sm:gap-3 relative z-10'
            }>
              {/* Left Column (Display + History + Mode Switch) in Compact Landscape, Top Stack otherwise */}
              <div className={
                isCompactLandscape
                  ? 'col-span-5 flex flex-col justify-between gap-2 min-w-0 min-h-0'
                  : 'flex flex-col gap-2.5 sm:gap-3 shrink-0'
              }>
                {/* Display Screen */}
                <div className={`rounded-[22px] border flex flex-col justify-end shadow-inner relative overflow-hidden transition-colors ${
                  isCompactLandscape ? 'p-2.5 flex-1 min-h-[82px]' : 'p-3 sm:p-4 min-h-[84px] sm:min-h-[104px] shrink-0'
                } ${
                  isDarkMode
                    ? 'bg-[#070B16] border-indigo-400/25 shadow-[inset_0_2px_18px_rgba(0,0,0,0.85)]'
                    : 'bg-[#EEF2FF] border-indigo-200/80 shadow-[inset_0_2px_8px_rgba(79,70,229,0.06)]'
                }`}>
                  <div className="absolute inset-0 opacity-[0.04] pointer-events-none bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:12px_12px]" />

                  <div className={`text-right text-xs sm:text-sm font-ui tabular-nums font-medium overflow-x-auto whitespace-nowrap scrollbar-none mb-1 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}>
                    {expression || "0"}
                  </div>

                  <div className="flex items-center justify-between gap-2 z-10">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className={`font-ui min-h-[34px] px-2.5 py-1 rounded-full border text-xs flex items-center gap-1 transition-all m3-spring font-semibold active:scale-95 shrink-0 ${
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

                    <div className={`text-right font-bold font-ui tabular-nums tracking-tight overflow-x-auto whitespace-nowrap scrollbar-none transition-colors ${
                      isErrorState
                        ? 'text-rose-500 text-xs sm:text-base'
                        : isCompactLandscape
                        ? isDarkMode
                          ? 'text-cyan-300 text-xl'
                          : 'text-[#0F172A] text-xl'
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
                      className={`overflow-hidden rounded-[18px] border p-2.5 flex flex-col gap-1.5 overflow-y-auto text-xs shrink-0 ${
                        isCompactLandscape ? 'max-h-[90px]' : 'max-h-36'
                      } ${
                        isDarkMode ? 'bg-[#070B16] border-indigo-500/20' : 'bg-[#F1F5F9] border-indigo-200/80 shadow-sm'
                      }`}
                    >
                      <div className="flex justify-between items-center pb-1 border-b border-indigo-200/60 dark:border-slate-800">
                        <span className={`font-ui font-semibold text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Session History</span>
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
                        <p className={`font-sans text-center py-1.5 text-[11px] ${isDarkMode ? 'text-slate-500' : 'text-slate-600'}`}>No calculations yet</p>
                      ) : (
                        history.map((h, i) => (
                          <div
                            key={i}
                            onClick={() => {
                              setExpression(h.res);
                              setResult(h.res);
                              setJustCalculated(false);
                            }}
                            className={`flex justify-between items-center p-1.5 rounded-[12px] cursor-pointer font-ui tabular-nums transition-colors ${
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
                <div className="flex justify-between items-center gap-1.5 text-xs shrink-0 flex-wrap">
                  <div className={`flex items-center gap-1 p-1 rounded-full border ${
                    isDarkMode ? 'bg-[#161E35] border-white/10' : 'bg-[#EEF2FF] border-indigo-200/80'
                  }`}>
                    <button
                      type="button"
                      onClick={() => setIsRad(false)}
                      className={`font-ui min-h-[30px] px-2.5 py-0.5 rounded-full font-semibold text-[11px] transition-all m3-spring ${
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
                      className={`font-ui min-h-[30px] px-2.5 py-0.5 rounded-full font-semibold text-[11px] transition-all m3-spring ${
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
                    className={`font-ui min-h-[34px] text-[11px] sm:text-xs font-semibold px-3 py-1 rounded-full border transition-all m3-spring active:scale-95 ${
                      isScientific
                        ? isDarkMode
                          ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35'
                          : 'bg-[#EEF2FF] hover:bg-indigo-100 text-indigo-900 border-indigo-300 shadow-sm'
                        : isDarkMode
                        ? 'bg-[#161E35] border-white/10 text-slate-300'
                        : 'bg-[#F1F5F9] hover:bg-slate-200 text-[#0F172A] border-slate-300'
                    }`}
                  >
                    {isScientific ? 'Scientific' : 'Standard'}
                  </button>
                </div>
              </div>

              {/* Right Column (Keypad Grid) in Compact Landscape, Bottom Section otherwise */}
              <div className={`${
                isCompactLandscape
                  ? 'col-span-7 flex flex-col justify-center gap-1 p-2 rounded-[20px]'
                  : 'flex flex-col gap-2 p-2.5 sm:p-3 rounded-[26px] shrink-0'
              } border ${
                isDarkMode
                  ? 'bg-[#070B16]/80 border-white/10'
                  : 'bg-[#EEF2FF]/90 border-indigo-200/80 shadow-[inset_0_2px_6px_rgba(79,70,229,0.05)]'
              }`}>
                {isScientific && (
                  <div className={`grid ${isCompactLandscape ? 'grid-cols-8 gap-1' : 'grid-cols-4 gap-1.5 sm:gap-2'}`}>
                    {scientificButtons.map((btn, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={btn.action}
                        className={`${sciBtnSize} font-ui tabular-nums font-semibold transition-all m3-spring border active:scale-95 ${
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

                <div className={`grid grid-cols-4 ${isCompactLandscape ? 'gap-1' : 'gap-1.5 sm:gap-2'}`}>
                  {/* Row 1 */}
                  <button
                    type="button"
                    onClick={handleClear}
                    className={`${stdBtnSize} font-ui font-bold active:scale-95 transition-all m3-spring border ${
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
                    className={`${stdBtnSize} font-ui font-semibold border active:scale-95 transition-all m3-spring flex items-center justify-center ${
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
                    className={`${stdBtnSize} font-ui font-semibold border active:scale-95 transition-all m3-spring ${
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
                    className={`${stdBtnSize} rounded-full font-ui font-bold bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 active:scale-95 text-white shadow-lg shadow-indigo-600/30 transition-all m3-spring border border-white/25`}
                    title="Equals (Enter)"
                  >
                    =
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInput('%')}
                    className={`${stdBtnSize} font-ui font-semibold border active:scale-95 transition-all m3-spring ${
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
