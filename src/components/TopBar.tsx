import React from 'react';
import { RotateCcw } from 'lucide-react';

interface TopBarProps {
  onReset: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onReset }) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0B0F17]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
        <a
          href="#top"
          className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-orange-400 transition-colors"
        >
          Apex Drift Lab
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
          <a
            href="#sandbox"
            className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Track Sandbox
          </a>
          <a
            href="#mechanics"
            className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Mechanics
          </a>
          <a
            href="#tire-curve"
            className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Tire Curve
          </a>
          <a
            href="#code-compare"
            className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Code Compare
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Car</span>
          </button>
        </div>
      </div>
    </header>
  );
};
