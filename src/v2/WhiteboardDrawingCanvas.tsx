import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Pencil, Highlighter, Eraser, Undo2, Trash2, Check } from 'lucide-react';
import { BoardTheme } from './boardThemes';

export type DrawTool = 'pen' | 'highlighter' | 'eraser';
export type StrokeWidthKey = 'sm' | 'md' | 'lg';

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface DrawStroke {
  tool: DrawTool;
  color: string;
  widthRatio: number;
  points: NormalizedPoint[];
}

interface WhiteboardDrawingOverlayProps {
  slideKey: string;
  theme: BoardTheme;
  isDrawingMode: boolean;
  strokesBySlide: Record<string, DrawStroke[]>;
  activeTool: DrawTool;
  strokeColor: string;
  strokeWidthKey: StrokeWidthKey;
  onAddStroke: (slideKey: string, stroke: DrawStroke) => void;
}

const WIDTH_RATIOS: Record<StrokeWidthKey, number> = {
  sm: 0.0032,
  md: 0.006,
  lg: 0.0115,
};

export function renderStrokesToCanvas(
  canvas: HTMLCanvasElement,
  strokes: DrawStroke[],
  inProgressStroke?: DrawStroke | null
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const allStrokes = inProgressStroke ? [...strokes, inProgressStroke] : strokes;
  const baseDim = Math.max(320, Math.min(w, h));

  for (const stroke of allStrokes) {
    if (!stroke.points || stroke.points.length === 0) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const pxWidth = Math.max(1.5, stroke.widthRatio * baseDim);

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = pxWidth * 3.2;
      ctx.globalAlpha = 1;
    } else if (stroke.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = pxWidth * 3.4;
      ctx.globalAlpha = 0.34;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = pxWidth;
      ctx.globalAlpha = 0.96;
    }

    const pts = stroke.points;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x * w, pts[0].y * h, ctx.lineWidth / 2, 0, Math.PI * 2);
      if (stroke.tool === 'eraser') {
        ctx.fillStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.fillStyle = stroke.color;
      }
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(pts[0].x * w, pts[0].y * h);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = ((pts[i].x + pts[i + 1].x) / 2) * w;
        const midY = ((pts[i].y + pts[i + 1].y) / 2) * h;
        ctx.quadraticCurveTo(pts[i].x * w, pts[i].y * h, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x * w, last.y * h);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function WhiteboardDrawingCanvas({
  slideKey,
  isDrawingMode,
  strokesBySlide,
  activeTool,
  strokeColor,
  strokeWidthKey,
  onAddStroke,
}: WhiteboardDrawingOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentStrokeRef = useRef<DrawStroke | null>(null);
  const isPointerDownRef = useRef(false);

  const slidesStrokes = strokesBySlide[slideKey] || [];

  const syncCanvasSizeAndRedraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    renderStrokesToCanvas(canvas, slidesStrokes, currentStrokeRef.current);
  }, [slidesStrokes]);

  useEffect(() => {
    syncCanvasSizeAndRedraw();
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!parent || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      syncCanvasSizeAndRedraw();
    });
    ro.observe(parent);
    return () => ro.disconnect();
  }, [syncCanvasSizeAndRedraw, slideKey]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): NormalizedPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingMode) return;
    e.preventDefault();
    e.stopPropagation();
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}

    isPointerDownRef.current = true;
    currentStrokeRef.current = {
      tool: activeTool,
      color: strokeColor,
      widthRatio: WIDTH_RATIOS[strokeWidthKey],
      points: [pt],
    };

    if (canvasRef.current) {
      renderStrokesToCanvas(canvasRef.current, slidesStrokes, currentStrokeRef.current);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingMode || !isPointerDownRef.current || !currentStrokeRef.current) return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    const pts = currentStrokeRef.current.points;
    const last = pts[pts.length - 1];
    // Thin out ultra-tiny jitter moves
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 0.0025) return;

    pts.push(pt);
    if (canvasRef.current) {
      renderStrokesToCanvas(canvasRef.current, slidesStrokes, currentStrokeRef.current);
    }
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    const finished = currentStrokeRef.current;
    currentStrokeRef.current = null;
    if (finished && finished.points.length > 0) {
      onAddStroke(slideKey, finished);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      style={{ touchAction: isDrawingMode ? 'none' : 'auto' }}
      className={`absolute inset-0 w-full h-full z-20 ${
        isDrawingMode ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
      }`}
    />
  );
}

interface WhiteboardDrawingToolbarProps {
  theme: BoardTheme;
  isDrawingMode: boolean;
  onToggleDrawingMode: () => void;
  activeTool: DrawTool;
  setActiveTool: (t: DrawTool) => void;
  strokeColor: string;
  setStrokeColor: (c: string) => void;
  strokeWidthKey: StrokeWidthKey;
  setStrokeWidthKey: (w: StrokeWidthKey) => void;
  canUndo: boolean;
  hasStrokes: boolean;
  onUndo: () => void;
  onClear: () => void;
}

export function WhiteboardDrawingToolbar({
  theme,
  isDrawingMode,
  onToggleDrawingMode,
  activeTool,
  setActiveTool,
  strokeColor,
  setStrokeColor,
  strokeWidthKey,
  setStrokeWidthKey,
  canUndo,
  hasStrokes,
  onUndo,
  onClear,
}: WhiteboardDrawingToolbarProps) {
  const palette = theme.isLight
    ? ['#0F172A', '#2563EB', '#DC2626', '#059669', '#D97706']
    : ['#FFFFFF', '#38BDF8', '#FDE047', '#34D399', '#FB7185'];

  const [isExpanded, setIsExpanded] = useState(false);

  // Sync expansion cleanly when drawing mode is toggled on
  useEffect(() => {
    if (isDrawingMode) {
      setIsExpanded(true);
    }
  }, [isDrawingMode]);

  const barBg = theme.isLight
    ? 'bg-white/95 border-indigo-200 text-[#0F172A] shadow-lg'
    : 'bg-[#0F172A]/90 border-white/20 text-white shadow-xl';

  return (
    <div className="relative z-30 flex items-center gap-1.5 flex-wrap justify-end">
      {isDrawingMode && isExpanded && (
        <div className={`flex items-center gap-1 sm:gap-1.5 px-2 py-1 rounded-full border backdrop-blur-xl ${barBg}`}>
          {/* Pen */}
          <button
            type="button"
            onClick={() => setActiveTool('pen')}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
              activeTool === 'pen'
                ? 'bg-indigo-600 text-white shadow-sm'
                : theme.isLight
                ? 'hover:bg-indigo-50 text-slate-700'
                : 'hover:bg-white/10 text-slate-300'
            }`}
            title="Freehand Pen"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>

          {/* Highlighter */}
          <button
            type="button"
            onClick={() => setActiveTool('highlighter')}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
              activeTool === 'highlighter'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : theme.isLight
                ? 'hover:bg-indigo-50 text-slate-700'
                : 'hover:bg-white/10 text-slate-300'
            }`}
            title="Highlighter"
          >
            <Highlighter className="w-3.5 h-3.5" />
          </button>

          {/* Eraser */}
          <button
            type="button"
            onClick={() => setActiveTool('eraser')}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
              activeTool === 'eraser'
                ? 'bg-rose-500 text-white shadow-sm'
                : theme.isLight
                ? 'hover:bg-indigo-50 text-slate-700'
                : 'hover:bg-white/10 text-slate-300'
            }`}
            title="Eraser"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>

          <span className={`w-px h-4 mx-0.5 ${theme.isLight ? 'bg-slate-200' : 'bg-white/15'}`} />

          {/* Ink Colors */}
          <div className="flex items-center gap-1">
            {palette.map((color) => {
              const selected = strokeColor === color && activeTool !== 'eraser';
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => {
                    setStrokeColor(color);
                    if (activeTool === 'eraser') setActiveTool('pen');
                  }}
                  className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border transition-transform active:scale-90 cursor-pointer ${
                    selected
                      ? 'scale-125 ring-2 ring-indigo-500 border-white'
                      : 'border-black/20 dark:border-white/30 hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                  title={`Ink color ${color}`}
                />
              );
            })}
          </div>

          <span className={`w-px h-4 mx-0.5 ${theme.isLight ? 'bg-slate-200' : 'bg-white/15'}`} />

          {/* Stroke Width */}
          <div className="hidden xs:flex items-center gap-0.5">
            {(['sm', 'md', 'lg'] as StrokeWidthKey[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setStrokeWidthKey(sz)}
                className={`w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  strokeWidthKey === sz
                    ? theme.isLight
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-white/20 text-white'
                    : 'opacity-60 hover:opacity-100'
                }`}
                title={`Stroke ${sz.toUpperCase()}`}
              >
                <span
                  className="rounded-full bg-current"
                  style={{
                    width: sz === 'sm' ? 4 : sz === 'md' ? 7 : 10,
                    height: sz === 'sm' ? 4 : sz === 'md' ? 7 : 10,
                  }}
                />
              </button>
            ))}
          </div>

          {/* Undo */}
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-all disabled:opacity-30 cursor-pointer ${
              theme.isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-white/10 text-slate-200'
            }`}
            title="Undo stroke"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          {/* Clear */}
          <button
            type="button"
            onClick={onClear}
            disabled={!hasStrokes}
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-all disabled:opacity-30 cursor-pointer ${
              theme.isLight ? 'hover:bg-rose-50 text-rose-600' : 'hover:bg-rose-500/20 text-rose-300'
            }`}
            title="Clear drawing on this slide"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Master Draw Mode Toggle Pill */}
      <button
        type="button"
        onClick={onToggleDrawingMode}
        className={`font-ui min-h-[32px] sm:min-h-[34px] px-2.5 sm:px-3 py-1 rounded-full border text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-all m3-spring active:scale-95 cursor-pointer shadow-sm ${
          isDrawingMode
            ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 text-white border-white/30 shadow-md'
            : theme.isLight
            ? 'bg-white/90 hover:bg-indigo-50 text-[#0F172A] border-indigo-200'
            : 'bg-black/40 hover:bg-black/60 text-white/90 border-white/20 backdrop-blur-md'
        }`}
        title={isDrawingMode ? 'Finish drawing (restore scrolling & zoom)' : 'Sketch diagrams freely on the board'}
      >
        {isDrawingMode ? (
          <>
            <Check className="w-3.5 h-3.5" />
            <span>Done</span>
          </>
        ) : (
          <>
            <Pencil className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden xs:inline">Draw</span>
          </>
        )}
      </button>
    </div>
  );
}
