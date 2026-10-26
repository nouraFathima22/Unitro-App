import React, { useState } from 'react';
import { COLOR_TOKENS, PURPLE_PINK_COLOR_TOKENS } from '../data/brandData';
import { Sparkles, Copy, Check, ShieldCheck, Moon, Sun, Layers, Info, Palette } from 'lucide-react';
import { BrandEdition } from '../types';

export const ColorPaletteSection: React.FC = () => {
  const [activeEdition, setActiveEdition] = useState<BrandEdition>('purple-pink');
  const [activeTheme, setActiveTheme] = useState<'light' | 'dark'>('dark');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const tokens = activeEdition === 'purple-pink' ? PURPLE_PINK_COLOR_TOKENS : COLOR_TOKENS;

  const handleCopy = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1800);
  };

  const primaryTonalPalette = activeEdition === 'purple-pink' ? [
    { tone: 10, hex: '#2E1065' },
    { tone: 20, hex: '#4C1D95' },
    { tone: 30, hex: '#6D28D9' },
    { tone: 40, hex: '#7C3AED' }, // Primary Purple
    { tone: 50, hex: '#8B5CF6' },
    { tone: 60, hex: '#A78BFA' },
    { tone: 70, hex: '#C4B5FD' },
    { tone: 80, hex: '#DDD6FE' },
    { tone: 90, hex: '#EDE9FE' },
    { tone: 95, hex: '#F5F3FF' },
  ] : [
    { tone: 10, hex: '#0B193D' },
    { tone: 20, hex: '#112558' },
    { tone: 30, hex: '#1E3A8A' }, // Core Primary
    { tone: 40, hex: '#2563EB' },
    { tone: 50, hex: '#3B82F6' },
    { tone: 60, hex: '#60A5FA' },
    { tone: 70, hex: '#93C5FD' },
    { tone: 80, hex: '#BFDBFE' },
    { tone: 90, hex: '#DBEAFE' },
    { tone: 95, hex: '#EFF6FF' },
  ];

  const pinkTonalPalette = activeEdition === 'purple-pink' ? [
    { tone: 10, hex: '#831843' },
    { tone: 20, hex: '#9D174D' },
    { tone: 30, hex: '#BE185D' },
    { tone: 40, hex: '#DB2777' },
    { tone: 50, hex: '#EC4899' }, // Primary Pink
    { tone: 60, hex: '#F472B6' },
    { tone: 70, hex: '#FBCFE8' },
    { tone: 80, hex: '#FCE7F3' },
    { tone: 90, hex: '#FDF2F8' },
    { tone: 95, hex: '#FFF1F2' },
  ] : [
    { tone: 10, hex: '#451A03' },
    { tone: 20, hex: '#78350F' },
    { tone: 30, hex: '#92400E' },
    { tone: 40, hex: '#D97706' },
    { tone: 50, hex: '#F59E0B' }, // Core Accent
    { tone: 60, hex: '#FBBF24' },
    { tone: 70, hex: '#FDE047' },
    { tone: 80, hex: '#FEF08A' },
    { tone: 90, hex: '#FEF9C3' },
    { tone: 95, hex: '#FEFCE8' },
  ];

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <div className={`relative overflow-hidden rounded-3xl p-6 md:p-10 border transition-all duration-500 shadow-2xl ${
        activeEdition === 'purple-pink'
          ? 'bg-gradient-to-br from-purple-950 via-slate-900 to-pink-950 border-pink-500/30'
          : 'bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 border-slate-800'
      }`}>
        <div className={`absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl pointer-events-none ${
          activeEdition === 'purple-pink' ? 'bg-pink-500/20' : 'bg-amber-500/10'
        }`} />

        <div className="relative z-10 max-w-4xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full border text-xs font-semibold ${
              activeEdition === 'purple-pink'
                ? 'bg-pink-500/10 border-pink-500/30 text-pink-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>MATERIAL 3 COLOR SYSTEM & PALETTES</span>
            </div>

            {/* Edition Switcher Pills */}
            <div className="flex items-center space-x-1 bg-slate-950/80 p-1 rounded-2xl border border-slate-800 text-xs">
              <button
                onClick={() => setActiveEdition('purple-pink')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold transition-all ${
                  activeEdition === 'purple-pink'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-pink-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Purple × Pink (#7C3AED x #EC4899)</span>
              </button>
              <button
                onClick={() => setActiveEdition('master-blue-gold')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold transition-all ${
                  activeEdition === 'master-blue-gold'
                    ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Royal Blue & Gold</span>
              </button>
            </div>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            UNITRO Color Architecture
          </h1>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
            {activeEdition === 'purple-pink'
              ? 'Primary Purple (#7C3AED) paired with Primary Pink (#EC4899) and soft white glow highlights. Tested for WCAG AAA contrast compliance and high-impact Play Store visibility.'
              : 'Strict Material Design 3 color system featuring Royal Blue, Deep Purple, and Premium Gold Accents. Guaranteed WCAG AAA contrast compliance with zero visual fatigue.'}
          </p>

          {/* Theme Switcher for Palette Inspector */}
          <div className="pt-2 flex items-center space-x-2">
            <button
              onClick={() => setActiveTheme('light')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                activeTheme === 'light'
                  ? activeEdition === 'purple-pink' ? 'bg-pink-500 text-white font-bold' : 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Inspect Light Tokens</span>
            </button>
            <button
              onClick={() => setActiveTheme('dark')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                activeTheme === 'dark'
                  ? activeEdition === 'purple-pink' ? 'bg-pink-500 text-white font-bold' : 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Inspect Dark Tokens</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Color Tokens Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {tokens.map((token, index) => {
          const hex = activeTheme === 'light' ? token.lightHex : token.darkHex;
          const isCopied = copiedHex === hex;

          return (
            <div
              key={index}
              className="group bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 hover:border-slate-700 transition-all duration-300 hover:shadow-xl"
            >
              {/* Swatch Box */}
              <div
                className="w-full h-28 rounded-xl relative shadow-inner p-3 flex flex-col justify-between border border-white/10 transition-transform group-hover:scale-[1.02]"
                style={{ backgroundColor: hex }}
              >
                <div className="flex justify-between items-start">
                  <span
                    className="text-[10px] font-mono px-2 py-0.5 rounded-md backdrop-blur-md bg-black/40 text-white border border-white/20"
                  >
                    {activeTheme.toUpperCase()}
                  </span>

                  <button
                    onClick={() => handleCopy(hex)}
                    className="p-1.5 rounded-lg bg-black/50 text-white hover:bg-black/80 transition-all active:scale-95"
                    title="Copy Hex"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <span className="font-mono text-sm font-extrabold text-white drop-shadow">
                  {hex}
                </span>
              </div>

              {/* Information */}
              <div className="space-y-1.5">
                <h3 className="font-bold text-white text-sm">{token.name}</h3>
                <p className="text-xs text-slate-400 line-clamp-2">{token.description}</p>
              </div>

              {/* Contrast Compliance */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                <span>Contrast Ratio:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {activeTheme === 'light' ? token.contrastOnLight : token.contrastOnDark}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Material 3 Tonal Palettes Section */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex items-center space-x-2">
          <Layers className="w-5 h-5 text-pink-400" />
          <h2 className="text-xl font-bold text-white">Material Design 3 Tonal Palettes</h2>
        </div>

        {/* Primary Tonal Strip */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-slate-400">
            <span className="font-semibold text-purple-400">
              {activeEdition === 'purple-pink' ? 'Primary Purple Tonal Palette (#7C3AED)' : 'Primary Royal Blue Tonal Palette (#1E3A8A)'}
            </span>
            <span className="font-mono">Tones 10 to 95</span>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 rounded-2xl overflow-hidden border border-slate-800">
            {primaryTonalPalette.map((item) => (
              <div
                key={item.tone}
                onClick={() => handleCopy(item.hex)}
                className="h-16 flex flex-col justify-between p-2 cursor-pointer hover:opacity-90 transition-all group"
                style={{ backgroundColor: item.hex }}
              >
                <span className="text-[10px] font-mono font-bold opacity-80 mix-blend-difference text-white">
                  {item.tone}
                </span>
                <span className="text-[9px] font-mono opacity-0 group-hover:opacity-100 transition-opacity mix-blend-difference text-white">
                  {item.hex}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Accent Tonal Strip */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-slate-400">
            <span className="font-semibold text-pink-400">
              {activeEdition === 'purple-pink' ? 'Primary Pink Tonal Palette (#EC4899)' : 'Accent Gold Tonal Palette (#F59E0B)'}
            </span>
            <span className="font-mono">Tones 10 to 95</span>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 rounded-2xl overflow-hidden border border-slate-800">
            {pinkTonalPalette.map((item) => (
              <div
                key={item.tone}
                onClick={() => handleCopy(item.hex)}
                className="h-16 flex flex-col justify-between p-2 cursor-pointer hover:opacity-90 transition-all group"
                style={{ backgroundColor: item.hex }}
              >
                <span className="text-[10px] font-mono font-bold opacity-80 mix-blend-difference text-white">
                  {item.tone}
                </span>
                <span className="text-[9px] font-mono opacity-0 group-hover:opacity-100 transition-opacity mix-blend-difference text-white">
                  {item.hex}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
