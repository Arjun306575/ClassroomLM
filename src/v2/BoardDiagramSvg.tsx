import React from 'react';
import { BoardTheme } from './boardThemes';

interface BoardDiagramSvgProps {
  heading: string;
  diagramType?: string;
  diagramLabels?: string[];
  bullets?: string[];
  mathEquation?: string;
  theme: BoardTheme;
}

function cleanLabel(text: string, maxLen = 22): string {
  const plain = text
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .replace(/\$[^$]*\$/g, '')
    .replace(/^[^a-zA-Z0-9(]+/, '')
    .split(/[:—–-]/)[0]
    .trim();
  if (!plain) return 'Key Step';
  return plain.length > maxLen ? plain.slice(0, maxLen - 1).trim() + '…' : plain;
}

export function BoardDiagramSvg({
  heading,
  diagramType,
  diagramLabels,
  bullets = [],
  mathEquation,
  theme,
}: BoardDiagramSvgProps) {
  const derivedLabels =
    diagramLabels && diagramLabels.length >= 2
      ? diagramLabels.slice(0, 4).map((l) => cleanLabel(l, 22))
      : bullets.slice(0, 4).map((b, i) => cleanLabel(b, 22) || `Step ${i + 1}`);

  const labels =
    derivedLabels.length >= 2
      ? derivedLabels
      : [cleanLabel(heading, 22) || 'Core Concept', 'Key Rule', 'Outcome'];

  const type = (diagramType || 'process_flow').toLowerCase();
  const hasMath = Boolean(mathEquation && mathEquation.trim().length > 0);
  const bgTint = theme.isLight ? 'rgba(79,70,229,0.04)' : 'rgba(255,255,255,0.03)';
  const subtleGrid = theme.isLight ? 'rgba(99,102,241,0.12)' : 'rgba(255,255,255,0.08)';

  // 1. Concept Map / Hub-and-Spoke Visual
  if (type === 'concept_map' || type === 'anatomy_chart') {
    const centerLabel = cleanLabel(heading, 18) || 'Core Idea';
    const outerNodes = labels.slice(0, 4);
    const coords = [
      { cx: 88, cy: 52 },
      { cx: 312, cy: 52 },
      { cx: 88, cy: 198 },
      { cx: 312, cy: 198 },
    ];

    return (
      <svg
        viewBox="0 0 400 250"
        className="w-full h-full max-h-full select-none"
        role="img"
        aria-label={`Concept diagram for ${heading}`}
      >
        <defs>
          <pattern id="boardGridPattern" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke={subtleGrid} strokeWidth="0.75" />
          </pattern>
        </defs>
        <rect width="400" height="250" rx="16" fill={bgTint} />
        <rect width="400" height="250" rx="16" fill="url(#boardGridPattern)" />

        {/* Connectors */}
        {outerNodes.map((_, idx) => {
          const p = coords[idx % coords.length];
          return (
            <line
              key={`line-${idx}`}
              x1={200}
              y1={125}
              x2={p.cx}
              y2={p.cy}
              stroke={theme.diagramStroke}
              strokeWidth="2"
              strokeDasharray="5 4"
              opacity="0.75"
            />
          );
        })}

        {/* Outer Nodes */}
        {outerNodes.map((lbl, idx) => {
          const p = coords[idx % coords.length];
          return (
            <g key={`node-${idx}`}>
              <rect
                x={p.cx - 72}
                y={p.cy - 22}
                width={144}
                height={44}
                rx={14}
                fill={theme.diagramNodeFill}
                stroke={theme.diagramNodeStroke}
                strokeWidth="1.75"
              />
              <text
                x={p.cx}
                y={p.cy + 4}
                textAnchor="middle"
                fill={theme.diagramNodeText}
                fontSize="11.5"
                fontWeight="600"
                fontFamily="Outfit, sans-serif"
              >
                {lbl}
              </text>
            </g>
          );
        })}

        {/* Central Hub */}
        <rect
          x={115}
          y={97}
          width={170}
          height={56}
          rx={18}
          fill={theme.diagramAccent}
          opacity="0.18"
        />
        <rect
          x={120}
          y={101}
          width={160}
          height={48}
          rx={15}
          fill={theme.diagramNodeFill}
          stroke={theme.diagramAccent}
          strokeWidth="2.5"
        />
        <text
          x={200}
          y={129}
          textAnchor="middle"
          fill={theme.diagramNodeText}
          fontSize="13"
          fontWeight="700"
          fontFamily="Bricolage Grotesque, Outfit, sans-serif"
        >
          {centerLabel}
        </text>
      </svg>
    );
  }

  // 2. Math / Coordinate Curve Visual when mathEquation is present and type isn't table/timeline
  if (hasMath && type !== 'comparison_table' && type !== 'timeline_chart') {
    return (
      <svg
        viewBox="0 0 400 250"
        className="w-full h-full max-h-full select-none"
        role="img"
        aria-label={`Visual model for ${heading}`}
      >
        <defs>
          <pattern id="mathGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke={subtleGrid} strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="400" height="250" rx="16" fill={bgTint} />
        <rect width="400" height="250" rx="16" fill="url(#mathGrid)" />

        {/* Axes */}
        <line x1="42" y1="196" x2="368" y2="196" stroke={theme.diagramStroke} strokeWidth="1.8" opacity="0.7" />
        <line x1="74" y1="24" x2="74" y2="218" stroke={theme.diagramStroke} strokeWidth="1.8" opacity="0.7" />

        {/* Smooth analytical curve */}
        <path
          d="M 74 180 Q 155 170 210 112 T 350 42"
          fill="none"
          stroke={theme.diagramAccent}
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Key checkpoints along curve */}
        {[
          { x: 120, y: 165, label: labels[0] || 'Input' },
          { x: 210, y: 112, label: labels[1] || 'Rule' },
          { x: 308, y: 58, label: labels[2] || 'Result' },
        ].map((pt, i) => (
          <g key={i}>
            <line
              x1={pt.x}
              y1={pt.y}
              x2={pt.x}
              y2={196}
              stroke={theme.diagramStroke}
              strokeWidth="1.2"
              strokeDasharray="4 4"
              opacity="0.55"
            />
            <circle cx={pt.x} cy={pt.y} r="6.5" fill={theme.diagramAccent} />
            <circle cx={pt.x} cy={pt.y} r="3" fill={theme.diagramNodeFill} />
            <rect
              x={pt.x - 46}
              y={Math.max(12, pt.y - 34)}
              width={92}
              height={22}
              rx={11}
              fill={theme.diagramNodeFill}
              stroke={theme.diagramNodeStroke}
              strokeWidth="1.25"
            />
            <text
              x={pt.x}
              y={Math.max(26, pt.y - 19)}
              textAnchor="middle"
              fill={theme.diagramNodeText}
              fontSize="10"
              fontWeight="600"
              fontFamily="Outfit, sans-serif"
            >
              {cleanLabel(pt.label, 14)}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  // 3. Process Flow / Sequential Steps (Default clear structured diagram)
  const stepNodes = labels.slice(0, 3);
  const startY = 30;
  const gapY = 74;

  return (
    <svg
      viewBox="0 0 400 250"
      className="w-full h-full max-h-full select-none"
      role="img"
      aria-label={`Process diagram for ${heading}`}
    >
      <rect width="400" height="250" rx="16" fill={bgTint} />
      {stepNodes.map((lbl, idx) => {
        const y = startY + idx * gapY;
        const isLast = idx === stepNodes.length - 1;
        return (
          <g key={idx}>
            {!isLast && (
              <g>
                <line
                  x1={200}
                  y1={y + 44}
                  x2={200}
                  y2={y + gapY - 6}
                  stroke={theme.diagramStroke}
                  strokeWidth="2.5"
                />
                <polygon
                  points={`194,${y + gapY - 10} 206,${y + gapY - 10} 200,${y + gapY - 2}`}
                  fill={theme.diagramStroke}
                />
              </g>
            )}
            <rect
              x={44}
              y={y}
              width={312}
              height={44}
              rx={14}
              fill={theme.diagramNodeFill}
              stroke={idx === 1 ? theme.diagramAccent : theme.diagramNodeStroke}
              strokeWidth={idx === 1 ? '2.2' : '1.7'}
            />
            <circle cx={70} cy={y + 22} r={12} fill={theme.diagramAccent} />
            <text
              x={70}
              y={y + 26}
              textAnchor="middle"
              fill="#0f172a"
              fontSize="11.5"
              fontWeight="800"
              fontFamily="Outfit, sans-serif"
            >
              {idx + 1}
            </text>
            <text
              x={94}
              y={y + 26}
              fill={theme.diagramNodeText}
              fontSize="12.5"
              fontWeight="600"
              fontFamily="Outfit, sans-serif"
            >
              {lbl}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
