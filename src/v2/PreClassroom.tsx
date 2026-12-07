import React from 'react';
import { motion } from 'motion/react';
import { Play, Save, Home } from 'lucide-react';

interface PreClassroomProps {
  lessonData: any;
  onEnter: () => void;
  onSaveLater: () => void;
  onGoHome: () => void;
  isDarkMode: boolean;
}

export function PreClassroom({ lessonData, onEnter, onSaveLater, onGoHome, isDarkMode }: PreClassroomProps) {
  return (
    <div className={`min-h-screen flex flex-col items-center justify-center relative overflow-hidden ${isDarkMode ? 'bg-[#070B16] text-[#F8FAFF]' : 'bg-[#F8FAFF] text-[#0F172A]'}`}>
      
      {/* Home Button */}
      <div className="absolute top-6 left-6 z-50">
        <button 
          onClick={onGoHome}
          className={`font-ui min-h-[48px] px-4 py-2.5 rounded-full flex items-center gap-2 font-semibold m3-spring active:scale-95 transition-all border cursor-pointer ${
            isDarkMode ? 'bg-[#0F172A] hover:bg-[#161E35] text-white border-indigo-800/60' : 'bg-[#EEF2FF] hover:bg-white text-[#0F172A] border-indigo-200 shadow-sm'
          }`}
        >
          <Home className="w-4.5 h-4.5" />
          <span>Home</span>
        </button>
      </div>

      {/* Breathing Neural Glow Centerpiece */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[340px] rounded-full bg-gradient-to-tr from-cyan-400/20 via-indigo-500/25 to-violet-500/20 blur-3xl animate-neural-breathe" />

      <div className="z-10 text-center max-w-2xl px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ease: [0.34, 1.56, 0.64, 1], duration: 0.45 }} className="mb-8">
          <img
            src="/assets/aistudio/file_0000000093f4820ab669d2106aca59f7_d9cc0e61.png"
            alt="ClassroomLM Logo"
            className="w-16 h-16 rounded-2xl object-cover mx-auto mb-4 shadow-xl"
          />
          <h1 className="font-display text-4xl md:text-5xl font-extrabold mb-3 tracking-[-0.03em] leading-[1.1]">Your Classroom is Ready</h1>
          <p className={`font-display text-lg md:text-xl font-bold mb-2 ${isDarkMode ? 'text-cyan-300' : 'text-indigo-600'}`}>
            "{lessonData?.title || 'Interactive Lesson'}"
          </p>
          <p className={`font-sans text-sm leading-[1.6] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            Interactive blackboard slides with 2D AI Board Explainer & fresh assessment quiz at the end
          </p>
        </motion.div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 mt-10">
          
          {/* Enter Classroom Button with Neural Waves */}
          <div className="relative group w-full sm:w-auto">
            <div className="absolute -inset-2 bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500 rounded-full blur-lg opacity-65 group-hover:opacity-95 animate-neural-breathe transition-opacity duration-500"></div>
            
            <button 
              onClick={onEnter}
              className="font-ui relative min-h-[54px] w-full sm:w-auto px-8 py-4 bg-[#0F172A] dark:bg-gradient-to-r dark:from-indigo-600 dark:to-cyan-500 hover:bg-indigo-700 text-white rounded-full font-bold text-base sm:text-lg flex items-center justify-center gap-3 m3-spring hover:scale-105 active:scale-95 transition-all shadow-xl cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Enter Live Classroom</span>
            </button>
          </div>

          <button 
            onClick={onSaveLater}
            className={`font-ui min-h-[54px] w-full sm:w-auto px-8 py-4 rounded-full font-semibold text-base sm:text-lg flex items-center justify-center gap-3 m3-spring hover:scale-105 active:scale-95 transition-all cursor-pointer ${
              isDarkMode ? 'bg-[#0F172A] hover:bg-[#161E35] text-white border border-indigo-800/60' : 'bg-[#EEF2FF] hover:bg-white text-[#0F172A] border border-indigo-200 shadow-sm'
            }`}
          >
            <Save className="w-5 h-5" />
            <span>Save for Later</span>
          </button>

        </div>
      </div>

      {/* Decorative background blobs */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-indigo-500/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-purple-500/20 rounded-full blur-[100px] pointer-events-none" />
    </div>
  );
}
