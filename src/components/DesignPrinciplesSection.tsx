import React from 'react';
import { DESIGN_PRINCIPLES } from '../data/brandData';
import { ShieldCheck, Sparkles, Compass, Crown, Smartphone, Maximize, CheckCircle } from 'lucide-react';

export const DesignPrinciplesSection: React.FC = () => {
  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 p-6 md:p-10 border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PART 4 — BRAND DESIGN PRINCIPLES & GOVERNANCE</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            Design Philosophy & Guidelines
          </h1>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed">
            The core mathematical and optical principles governing every screen, token, and component in UNITRO to ensure executive quality, zero eye strain, and high-speed productivity.
          </p>
        </div>
      </div>

      {/* Grid of Design Principles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {DESIGN_PRINCIPLES.map((principle, index) => (
          <div
            key={index}
            className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-slate-700 transition-all duration-300 hover:shadow-xl flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-widest text-amber-400">
                  {principle.subtitle}
                </span>
                <span className="w-6 h-6 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center justify-center">
                  0{index + 1}
                </span>
              </div>

              <h3 className="text-lg font-bold text-white">{principle.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{principle.description}</p>
            </div>

            <div className="pt-3 border-t border-slate-800/80 text-[11px] font-mono text-amber-300 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              {principle.keyRule}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
