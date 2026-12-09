export type BoardThemeId =
  | 'emerald'
  | 'midnight'
  | 'obsidian'
  | 'ivory'
  | 'sandstone'
  | 'royal';

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  subtitle: string;
  isLight: boolean;
  swatchBg: string;
  swatchAccent: string;
  boardContainerCls: string;
  grainColor: string;
  grainOpacity: string;
  trayCls: string;
  headerBorderCls: string;
  headingColorCls: string;
  headingGradientStyle?: React.CSSProperties;
  subBadgeCls: string;
  mathCardBgCls: string;
  mathCardBorderCls: string;
  mathCardTextCls: string;
  mathIconCls: string;
  bulletBgCls: string;
  bulletActiveBgCls: string;
  bulletTextCls: string;
  bulletActiveTextCls: string;
  indexBadgeCls: string;
  indexActiveBadgeCls: string;
  strongTextCls: string;
  emTextCls: string;
  codeCls: string;
  visualCardCls: string;
  visualCaptionCls: string;
  diagramStroke: string;
  diagramNodeFill: string;
  diagramNodeStroke: string;
  diagramNodeText: string;
  diagramAccent: string;
  defaultInkColor: string;
}

import React from 'react';

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  emerald: {
    id: 'emerald',
    name: 'Classic Emerald',
    subtitle: 'Deep green slate · Crisp chalk',
    isLight: false,
    swatchBg: '#0b221b',
    swatchAccent: '#34d399',
    boardContainerCls:
      'bg-gradient-to-br from-[#0e2920] via-[#091c16] to-[#05130f] border-2 sm:border-[5px] md:border-[6px] border-[#1f3b30] ring-1 ring-emerald-400/30 shadow-[inset_0_0_80px_rgba(0,0,0,0.85),_0_18px_45px_rgba(15,23,42,0.42)]',
    grainColor: '#ffffff',
    grainOpacity: 'opacity-[0.07]',
    trayCls: 'bg-[#152921] border-t border-[#27483a]',
    headerBorderCls: 'border-emerald-400/25',
    headingColorCls: 'text-[#F8FAFF]',
    subBadgeCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35',
    mathCardBgCls: 'bg-emerald-950/90',
    mathCardBorderCls: 'border-amber-400/45 shadow-[0_0_18px_rgba(245,158,11,0.2)]',
    mathCardTextCls: 'text-amber-200',
    mathIconCls: 'text-amber-400',
    bulletBgCls: 'bg-emerald-950/45 text-emerald-50 hover:bg-emerald-900/45 border border-emerald-500/20',
    bulletActiveBgCls: 'bg-emerald-900/85 text-white shadow-lg border border-emerald-300/60 ring-1 ring-emerald-300/30',
    bulletTextCls: 'text-slate-100',
    bulletActiveTextCls: 'text-white',
    indexBadgeCls: 'bg-emerald-900/90 text-emerald-200 border border-emerald-400/35',
    indexActiveBadgeCls: 'bg-emerald-400 text-slate-950 shadow-[0_0_10px_rgba(52,211,153,0.8)] scale-105',
    strongTextCls: 'font-bold text-amber-300',
    emTextCls: 'italic text-cyan-200',
    codeCls: 'bg-emerald-950 text-amber-200 border-amber-400/30',
    visualCardCls: 'bg-[#071510]/85 border border-emerald-400/30 shadow-2xl',
    visualCaptionCls: 'text-emerald-200',
    diagramStroke: '#34d399',
    diagramNodeFill: '#113026',
    diagramNodeStroke: '#34d399',
    diagramNodeText: '#ecfdf5',
    diagramAccent: '#fbbf24',
    defaultInkColor: '#fef08a',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Indigo',
    subtitle: 'Deep navy · Electric cyan',
    isLight: false,
    swatchBg: '#0b1430',
    swatchAccent: '#38bdf8',
    boardContainerCls:
      'bg-gradient-to-br from-[#101c42] via-[#0a132e] to-[#060b1e] border-2 sm:border-[5px] md:border-[6px] border-[#223468] ring-1 ring-cyan-400/30 shadow-[inset_0_0_80px_rgba(2,6,23,0.88),_0_18px_45px_rgba(15,23,42,0.5)]',
    grainColor: '#bae6fd',
    grainOpacity: 'opacity-[0.07]',
    trayCls: 'bg-[#121e42] border-t border-[#2a3f7e]',
    headerBorderCls: 'border-cyan-400/25',
    headingColorCls: 'text-cyan-50',
    subBadgeCls: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
    mathCardBgCls: 'bg-[#0d1838]/95',
    mathCardBorderCls: 'border-cyan-400/50 shadow-[0_0_18px_rgba(56,189,248,0.24)]',
    mathCardTextCls: 'text-cyan-200',
    mathIconCls: 'text-cyan-300',
    bulletBgCls: 'bg-[#122048]/60 text-slate-100 hover:bg-[#172859]/75 border border-indigo-400/20',
    bulletActiveBgCls: 'bg-indigo-900/85 text-white shadow-lg border border-cyan-300/65 ring-1 ring-cyan-300/35',
    bulletTextCls: 'text-slate-100',
    bulletActiveTextCls: 'text-white',
    indexBadgeCls: 'bg-indigo-900/90 text-cyan-200 border border-cyan-400/35',
    indexActiveBadgeCls: 'bg-cyan-400 text-slate-950 shadow-[0_0_10px_rgba(56,189,248,0.85)] scale-105',
    strongTextCls: 'font-bold text-cyan-300',
    emTextCls: 'italic text-amber-200',
    codeCls: 'bg-indigo-950 text-cyan-200 border-cyan-400/35',
    visualCardCls: 'bg-[#070d20]/85 border border-cyan-400/30 shadow-2xl',
    visualCaptionCls: 'text-cyan-200',
    diagramStroke: '#38bdf8',
    diagramNodeFill: '#13224d',
    diagramNodeStroke: '#38bdf8',
    diagramNodeText: '#f0f9ff',
    diagramAccent: '#a78bfa',
    defaultInkColor: '#67e8f9',
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Matte',
    subtitle: 'Carbon black · High-contrast amber',
    isLight: false,
    swatchBg: '#111318',
    swatchAccent: '#f59e0b',
    boardContainerCls:
      'bg-gradient-to-br from-[#181b22] via-[#111318] to-[#0a0b0f] border-2 sm:border-[5px] md:border-[6px] border-[#2c313d] ring-1 ring-amber-400/25 shadow-[inset_0_0_80px_rgba(0,0,0,0.9),_0_18px_45px_rgba(0,0,0,0.55)]',
    grainColor: '#e2e8f0',
    grainOpacity: 'opacity-[0.06]',
    trayCls: 'bg-[#1a1d26] border-t border-[#323846]',
    headerBorderCls: 'border-amber-400/25',
    headingColorCls: 'text-white',
    subBadgeCls: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    mathCardBgCls: 'bg-zinc-900/95',
    mathCardBorderCls: 'border-amber-400/50 shadow-[0_0_18px_rgba(251,191,36,0.22)]',
    mathCardTextCls: 'text-amber-200',
    mathIconCls: 'text-amber-400',
    bulletBgCls: 'bg-white/[0.04] text-slate-100 hover:bg-white/[0.08] border border-white/10',
    bulletActiveBgCls: 'bg-zinc-800/95 text-white shadow-lg border border-amber-400/65 ring-1 ring-amber-400/30',
    bulletTextCls: 'text-slate-100',
    bulletActiveTextCls: 'text-white',
    indexBadgeCls: 'bg-zinc-800 text-amber-300 border border-amber-400/35',
    indexActiveBadgeCls: 'bg-amber-400 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.85)] scale-105',
    strongTextCls: 'font-bold text-amber-300',
    emTextCls: 'italic text-sky-300',
    codeCls: 'bg-zinc-900 text-amber-200 border-amber-500/35',
    visualCardCls: 'bg-black/70 border border-white/20 shadow-2xl',
    visualCaptionCls: 'text-amber-200',
    diagramStroke: '#fbbf24',
    diagramNodeFill: '#1f232c',
    diagramNodeStroke: '#fbbf24',
    diagramNodeText: '#f8fafc',
    diagramAccent: '#38bdf8',
    defaultInkColor: '#ffffff',
  },
  ivory: {
    id: 'ivory',
    name: 'Daylight Whiteboard',
    subtitle: 'Crisp white · Deep indigo ink',
    isLight: true,
    swatchBg: '#f8fafc',
    swatchAccent: '#4f46e5',
    boardContainerCls:
      'bg-gradient-to-br from-[#ffffff] via-[#f8faff] to-[#eef2ff] border-2 sm:border-[5px] md:border-[6px] border-[#cbd5e1] ring-1 ring-indigo-300/60 shadow-[inset_0_0_45px_rgba(99,102,241,0.06),_0_18px_42px_rgba(15,23,42,0.14)]',
    grainColor: '#6366f1',
    grainOpacity: 'opacity-[0.04]',
    trayCls: 'bg-[#e2e8f0] border-t border-[#cbd5e1]',
    headerBorderCls: 'border-indigo-200',
    headingColorCls: 'text-[#0F172A]',
    subBadgeCls: 'bg-indigo-600 text-white border-indigo-700',
    mathCardBgCls: 'bg-[#EEF2FF]',
    mathCardBorderCls: 'border-indigo-300 shadow-sm',
    mathCardTextCls: 'text-indigo-950',
    mathIconCls: 'text-indigo-600',
    bulletBgCls: 'bg-white/95 text-[#0F172A] hover:bg-[#EEF2FF]/90 border border-indigo-200/75 shadow-xs',
    bulletActiveBgCls: 'bg-[#EEF2FF] text-[#0F172A] shadow-md border-2 border-indigo-500 ring-2 ring-indigo-500/15',
    bulletTextCls: 'text-[#1e293b]',
    bulletActiveTextCls: 'text-[#0F172A]',
    indexBadgeCls: 'bg-indigo-100 text-indigo-800 border border-indigo-300',
    indexActiveBadgeCls: 'bg-indigo-600 text-white shadow-md scale-105',
    strongTextCls: 'font-bold text-indigo-700',
    emTextCls: 'italic text-teal-700',
    codeCls: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    visualCardCls: 'bg-white border border-indigo-200 shadow-lg',
    visualCaptionCls: 'text-indigo-900',
    diagramStroke: '#4f46e5',
    diagramNodeFill: '#eef2ff',
    diagramNodeStroke: '#4f46e5',
    diagramNodeText: '#0f172a',
    diagramAccent: '#0d9488',
    defaultInkColor: '#1d4ed8',
  },
  sandstone: {
    id: 'sandstone',
    name: 'Warm Paper Studio',
    subtitle: 'Soft cream · Espresso ink',
    isLight: true,
    swatchBg: '#fdf6e7',
    swatchAccent: '#c2410c',
    boardContainerCls:
      'bg-gradient-to-br from-[#fffaf0] via-[#fdf6e7] to-[#f7ebd2] border-2 sm:border-[5px] md:border-[6px] border-[#d6c29f] ring-1 ring-amber-600/30 shadow-[inset_0_0_50px_rgba(180,83,9,0.06),_0_18px_40px_rgba(120,53,15,0.12)]',
    grainColor: '#b45309',
    grainOpacity: 'opacity-[0.04]',
    trayCls: 'bg-[#ebd9b8] border-t border-[#d6c29f]',
    headerBorderCls: 'border-amber-900/20',
    headingColorCls: 'text-[#2b1d0e]',
    subBadgeCls: 'bg-amber-800 text-amber-50 border-amber-900',
    mathCardBgCls: 'bg-[#fef3c7]',
    mathCardBorderCls: 'border-amber-500/50 shadow-sm',
    mathCardTextCls: 'text-[#451a03]',
    mathIconCls: 'text-amber-700',
    bulletBgCls: 'bg-white/85 text-[#2b1d0e] hover:bg-amber-50/90 border border-amber-300/70 shadow-xs',
    bulletActiveBgCls: 'bg-amber-100/95 text-[#1c1006] shadow-md border-2 border-amber-700 ring-2 ring-amber-600/20',
    bulletTextCls: 'text-[#3b2814]',
    bulletActiveTextCls: 'text-[#1c1006]',
    indexBadgeCls: 'bg-amber-200/80 text-amber-950 border border-amber-400',
    indexActiveBadgeCls: 'bg-amber-700 text-white shadow-md scale-105',
    strongTextCls: 'font-bold text-orange-800',
    emTextCls: 'italic text-teal-800',
    codeCls: 'bg-amber-200/70 text-amber-950 border-amber-400',
    visualCardCls: 'bg-[#fffdf8] border border-amber-300 shadow-lg',
    visualCaptionCls: 'text-[#451a03]',
    diagramStroke: '#c2410c',
    diagramNodeFill: '#fef3c7',
    diagramNodeStroke: '#c2410c',
    diagramNodeText: '#2b1d0e',
    diagramAccent: '#0f766e',
    defaultInkColor: '#0f172a',
  },
  royal: {
    id: 'royal',
    name: 'Royal Plum',
    subtitle: 'Storybook violet · Warm gold',
    isLight: false,
    swatchBg: '#1b0d30',
    swatchAccent: '#f59e0b',
    boardContainerCls:
      'bg-gradient-to-br from-[#23103d] via-[#15082a] to-[#0b0318] border-2 sm:border-[5px] md:border-[6px] border-[#432075] ring-1 ring-purple-400/40 shadow-[inset_0_0_80px_rgba(40,12,70,0.85),_0_18px_45px_rgba(15,23,42,0.45)]',
    grainColor: '#f3e8ff',
    grainOpacity: 'opacity-[0.12]',
    trayCls: 'bg-[#261343] border-t border-[#4c2482]',
    headerBorderCls: 'border-purple-400/30',
    headingColorCls: 'text-amber-100',
    subBadgeCls: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    mathCardBgCls: 'bg-purple-950/95',
    mathCardBorderCls: 'border-amber-400/45 shadow-[0_0_16px_rgba(251,191,36,0.25)]',
    mathCardTextCls: 'text-amber-200',
    mathIconCls: 'text-amber-300',
    bulletBgCls: 'bg-purple-950/45 text-purple-100 hover:bg-purple-900/45 border border-purple-400/25',
    bulletActiveBgCls: 'bg-purple-900/85 text-amber-50 shadow-lg border border-amber-400/65 ring-1 ring-amber-400/35',
    bulletTextCls: 'text-purple-100',
    bulletActiveTextCls: 'text-amber-50',
    indexBadgeCls: 'bg-purple-900/90 text-amber-200 border border-amber-400/35',
    indexActiveBadgeCls: 'bg-amber-400 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.9)] scale-105',
    strongTextCls: 'font-bold text-amber-300',
    emTextCls: 'italic text-pink-300',
    codeCls: 'bg-purple-950 text-amber-200 border-amber-400/35',
    visualCardCls: 'bg-purple-950/75 border-2 border-amber-400/40 shadow-[0_8px_30px_rgba(0,0,0,0.7)]',
    visualCaptionCls: 'text-amber-200',
    diagramStroke: '#fbbf24',
    diagramNodeFill: '#2b134d',
    diagramNodeStroke: '#fbbf24',
    diagramNodeText: '#fef3c7',
    diagramAccent: '#f472b6',
    defaultInkColor: '#fde047',
  },
};

export const BOARD_THEME_LIST: BoardTheme[] = [
  BOARD_THEMES.emerald,
  BOARD_THEMES.midnight,
  BOARD_THEMES.obsidian,
  BOARD_THEMES.ivory,
  BOARD_THEMES.sandstone,
  BOARD_THEMES.royal,
];

export const BOARD_COLOR_STORAGE_KEY = 'classroomlm_board_color';

export function resolveBoardTheme(preferredId?: string | null, isStoryteller = false): BoardTheme {
  if (preferredId && preferredId in BOARD_THEMES) {
    return BOARD_THEMES[preferredId as BoardThemeId];
  }
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(BOARD_COLOR_STORAGE_KEY);
    if (saved && saved in BOARD_THEMES) {
      return BOARD_THEMES[saved as BoardThemeId];
    }
  }
  return isStoryteller ? BOARD_THEMES.royal : BOARD_THEMES.emerald;
}
