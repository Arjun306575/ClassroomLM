import React from 'react';
import { SlidersHorizontal } from 'lucide-react';

export type AnswerSize = 'short' | 'medium' | 'long';

const ANSWER_SIZES: Array<{ value: AnswerSize; label: string; hint: string }> = [
  { value: 'short', label: 'Short', hint: 'Quick & concise' },
  { value: 'medium', label: 'Medium', hint: 'Balanced detail' },
  { value: 'long', label: 'Long', hint: 'Deep step-by-step' },
];

interface AnswerSizeSliderProps {
  value: AnswerSize;
  onChange: (size: AnswerSize) => void;
  isDarkMode?: boolean;
  compact?: boolean;
}

export function AnswerSizeSlider({
  value,
  onChange,
  isDarkMode = true,
  compact = false,
}: AnswerSizeSliderProps) {
  const index = Math.max(
    0,
    ANSWER_SIZES.findIndex((item) => item.value === value)
  );
  const activeItem = ANSWER_SIZES[index] || ANSWER_SIZES[1];
  const progressPct = index === 0 ? 0 : index === 1 ? 50 : 100;

  return (
    <div
      className={`w-full rounded-[18px] border transition-colors ${
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5 sm:px-4 sm:py-3'
      } ${
        isDarkMode
          ? 'bg-[#161E35]/85 border-indigo-400/25 text-[#F8FAFF]'
          : 'bg-[#EEF2FF]/90 border-indigo-200/90 text-[#0F172A]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="font-ui text-[11px] sm:text-xs font-semibold flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
          <span>Answer Size</span>
        </span>
        <span
          className={`font-ui text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
            isDarkMode
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
              : 'bg-indigo-600 text-white'
          }`}
        >
          {activeItem.label} · {activeItem.hint}
        </span>
      </div>

      {/* Tactile Range Slider Track */}
      <div className="relative flex items-center h-5">
        <div
          className={`w-full h-1.5 rounded-full overflow-hidden ${
            isDarkMode ? 'bg-slate-800' : 'bg-indigo-200/80'
          }`}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-blue-500 to-cyan-400 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <input
          type="range"
          min={0}
          max={2}
          step={1}
          value={index}
          aria-label="Answer Size"
          onChange={(e) => {
            const next = ANSWER_SIZES[Number(e.target.value)]?.value || 'medium';
            onChange(next);
          }}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-cyan-400 shadow-md pointer-events-none transition-all duration-200"
          style={{ left: `${progressPct === 0 ? 4 : progressPct === 100 ? 96 : 50}%` }}
        />
      </div>

      {/* Clickable Stop Labels */}
      <div className="grid grid-cols-3 gap-1 mt-1">
        {ANSWER_SIZES.map((opt, idx) => {
          const selected = opt.value === value;
          const alignCls =
            idx === 0 ? 'justify-start text-left' : idx === 2 ? 'justify-end text-right' : 'justify-center text-center';
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`font-ui flex items-center ${alignCls} text-[11px] font-semibold transition-colors cursor-pointer py-0.5 ${
                selected
                  ? isDarkMode
                    ? 'text-cyan-300'
                    : 'text-indigo-700'
                  : isDarkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-500 hover:text-[#0F172A]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
