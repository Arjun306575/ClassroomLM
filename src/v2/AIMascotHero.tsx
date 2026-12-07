import React from 'react';
import { AIMascotThreeCanvas } from './AIMascotThreeCanvas';

interface AIMascotHeroProps {
  className?: string;
  isDarkMode?: boolean;
}

/**
 * 3D AI Teacher Mascot for ClassroomLM Hero Section
 * - Built 100% with Three.js WebGL
 * - Pure 3D procedural model (NO images)
 * - Seamless transparent canvas (NO boundary / card box around the model)
 * - Soft ambient breathing Neural Glow behind the mascot
 */
export function AIMascotHero({ className = '', isDarkMode = false }: AIMascotHeroProps) {
  return (
    <div
      className={`relative flex flex-col items-center justify-center select-none pointer-events-auto ${className}`}
      style={{
        background: 'transparent',
        border: 'none',
        outline: 'none',
        boxShadow: 'none',
      }}
    >
      {/* Ambient Breathing Neural Glow Radial Halo */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 -z-10 flex items-center justify-center pointer-events-none`}
      >
        <div
          className={`w-[220px] h-[220px] sm:w-[300px] sm:h-[300px] rounded-full blur-[65px] animate-neural-breathe ${
            isDarkMode
              ? 'bg-[radial-gradient(circle,rgba(56,189,248,0.32)_0%,rgba(99,102,241,0.28)_45%,rgba(139,92,246,0.18)_75%,transparent_100%)]'
              : 'bg-[radial-gradient(circle,rgba(56,189,248,0.28)_0%,rgba(99,102,241,0.24)_45%,rgba(139,92,246,0.16)_75%,transparent_100%)]'
          }`}
        />
      </div>
      <AIMascotThreeCanvas isDarkMode={isDarkMode} />
    </div>
  );
}
