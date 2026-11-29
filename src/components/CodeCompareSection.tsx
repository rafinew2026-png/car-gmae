import React, { useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import { CODE_SNIPPETS } from '../data/codeSnippets';
import { PhysicsModelType } from '../physics/driftEngine';

interface CodeCompareSectionProps {
  activeModel: PhysicsModelType;
  onSelectModel: (model: PhysicsModelType) => void;
}

export const CodeCompareSection: React.FC<CodeCompareSectionProps> = ({
  activeModel,
  onSelectModel,
}) => {
  const [selectedCodeModel, setSelectedCodeModel] = useState<PhysicsModelType>(activeModel);
  const [lang, setLang] = useState<'javascript' | 'python'>('javascript');
  const [copied, setCopied] = useState(false);

  const code = CODE_SNIPPETS[selectedCodeModel][lang];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback if clipboard API blocked
      setCopied(false);
    }
  };

  const handleTryInSim = () => {
    onSelectModel(selectedCodeModel);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section id="code-compare" className="scroll-mt-20 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-100">
            Code Implementations: Simple vs. Realistic Tire Model
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Inspect the exact physics loops powering both modes in JavaScript or Python, and test each directly in the simulator.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Model Switcher */}
          <div className="flex items-center rounded-lg border border-slate-800 bg-[#111826] p-1">
            <button
              type="button"
              onClick={() => setSelectedCodeModel('simple')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedCodeModel === 'simple'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1. Simple Game Code
            </button>
            <button
              type="button"
              onClick={() => setSelectedCodeModel('realistic')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedCodeModel === 'realistic'
                  ? 'bg-orange-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              2. Realistic Tire Model
            </button>
          </div>

          {/* Language Switcher */}
          <div className="flex items-center rounded-lg border border-slate-800 bg-[#111826] p-1">
            <button
              type="button"
              onClick={() => setLang('javascript')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                lang === 'javascript'
                  ? 'bg-slate-700 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              JavaScript
            </button>
            <button
              type="button"
              onClick={() => setLang('python')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                lang === 'python'
                  ? 'bg-slate-700 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Python
            </button>
          </div>
        </div>
      </div>

      {/* Code Container */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D131E]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#111826] px-4 py-3">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="font-semibold text-slate-200">
              {selectedCodeModel === 'simple'
                ? 'Arcade Velocity-Projection Loop'
                : 'Dynamic Bicycle + Pacejka Slip Angle Loop'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-[family-name:var(--font-mono)]">
              {lang === 'javascript' ? 'driftPhysics.js' : 'drift_physics.py'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTryInSim}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="h-3 w-3 text-orange-400" aria-hidden="true" />
              <span>Run in Simulator</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        <pre className="overflow-x-auto p-5 text-[13px] leading-relaxed font-[family-name:var(--font-mono)] text-slate-200">
          <code>{code}</code>
        </pre>
      </div>
    </section>
  );
};
