import React, { useState } from 'react';
import { TYPOGRAPHY_TOKENS } from '../data/brandData';
import { Type, Sparkles, Sliders, Code, Check, Eye } from 'lucide-react';

export const TypographySection: React.FC = () => {
  const [customText, setCustomText] = useState('UNITRO — One App. Every Utility. Powered by AI.');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1800);
  };

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 p-6 md:p-10 border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PART 3 — TYPOGRAPHY SYSTEM & HIERARCHY</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            Material 3 Typographic Scale
          </h1>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed">
            Paired with <strong className="text-amber-400">Plus Jakarta Sans</strong> for authoritative headings, <strong className="text-blue-400">Inter / Roboto Flex</strong> for body readability, and <strong className="text-emerald-400">JetBrains Mono</strong> for precision document metadata.
          </p>

          {/* Live Editable Text Input */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              Live Interactive Text Tester:
            </label>
            <input
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400 transition-colors"
              placeholder="Type anything to test typography scaling..."
            />
          </div>
        </div>
      </div>

      {/* Typography Tokens Hierarchy List */}
      <div className="space-y-6">
        {TYPOGRAPHY_TOKENS.map((token, index) => (
          <div
            key={index}
            className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-slate-700 transition-all"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-amber-400">
                  {token.role}
                </span>
                <h3 className="text-base font-bold text-white">{token.name}</h3>
              </div>

              <div className="flex items-center space-x-3 text-xs font-mono text-slate-400">
                <span className="bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800 text-amber-300">
                  Font: {token.family}
                </span>
                <span className="bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800">
                  Size: {token.sizePx}px / Line: {token.lineHeightPx}px
                </span>
                <span className="bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800">
                  Weight: {token.weight}
                </span>
              </div>
            </div>

            {/* Live Render Preview */}
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80 overflow-x-auto">
              <p
                style={{
                  fontSize: `${token.sizePx}px`,
                  lineHeight: `${token.lineHeightPx}px`,
                  letterSpacing: `${token.letterSpacingEm}em`,
                }}
                className="text-slate-100 font-sans tracking-wide transition-all"
              >
                {customText || token.sampleText}
              </p>
            </div>

            {/* Flutter Code Snippet Footer */}
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-mono">Flutter TextStyle Snippet</span>
              <button
                onClick={() => handleCopy(token.flutterTextStyle, index)}
                className="flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
              >
                {copiedIndex === index ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Code className="w-3.5 h-3.5" />}
                <span>{copiedIndex === index ? 'Copied Dart!' : 'Copy TextStyle'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
