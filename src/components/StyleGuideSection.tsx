import React, { useState } from 'react';
import { Layout, Sparkles, CornerDownRight, ShieldCheck, Check, MessageSquare, Zap, FileText, Search, Plus, Send, Layers } from 'lucide-react';

export const StyleGuideSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'components' | 'borders' | 'elevation'>('components');
  const [searchFilter, setSearchFilter] = useState('');
  const [activeChip, setActiveChip] = useState('All Utilities');

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 p-6 md:p-10 border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PART 3 — MATERIAL 3 UI STYLE GUIDE</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            Component Architecture & Tokens
          </h1>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed">
            Strict Material Design 3 guidelines applied to UNITRO. Precise corner nesting mathematics, surface tonal elevations, responsive interactive controls, and high-contrast accessibility.
          </p>

          {/* Sub Navigation */}
          <div className="pt-2 flex space-x-2">
            <button
              onClick={() => setActiveTab('components')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'components'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow'
                  : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Component Gallery
            </button>
            <button
              onClick={() => setActiveTab('borders')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'borders'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow'
                  : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Border Radius Math
            </button>
            <button
              onClick={() => setActiveTab('elevation')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'elevation'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow'
                  : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Tonal Surface Elevations
            </button>
          </div>
        </div>
      </div>

      {/* Tab 1: M3 Component Gallery */}
      {activeTab === 'components' && (
        <div className="space-y-8">
          {/* Section A: Material 3 Action Buttons */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Material 3 Action Buttons</span>
            </h3>

            <div className="flex flex-wrap gap-4 items-center">
              {/* Primary Royal Blue Button */}
              <button className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-lg shadow-blue-600/30 transition-all active:scale-95 flex items-center space-x-2">
                <span>Primary Royal Button</span>
              </button>

              {/* Accent Gold Button */}
              <button className="px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition-all active:scale-95 flex items-center space-x-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gold Accent AI Button</span>
              </button>

              {/* Tonal Container Button */}
              <button className="px-5 py-2.5 rounded-2xl bg-indigo-900/60 hover:bg-indigo-800/80 text-indigo-200 border border-indigo-700/50 font-semibold text-xs transition-all">
                <span>Tonal Surface Button</span>
              </button>

              {/* Outlined Button */}
              <button className="px-5 py-2.5 rounded-2xl bg-transparent hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs transition-all">
                <span>Outlined Action</span>
              </button>

              {/* Floating Action Button (FAB) */}
              <button className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-amber-500 text-white shadow-xl shadow-amber-500/20 hover:scale-105 transition-all">
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Section B: Search Bar & Filter Chips */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Search className="w-4 h-4 text-blue-400" />
              <span>Search Inputs & Filter Chips</span>
            </h3>

            {/* M3 Search Input */}
            <div className="relative max-w-xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search 15+ utilities, PDF tools, AI summarizer..."
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-11 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
              />
            </div>

            {/* Filter Chips */}
            <div className="flex flex-wrap gap-2">
              {['All Utilities', 'PDF Tools', 'AI Intelligence', 'OCR & Scan', 'ZIP & Storage'].map((chip) => (
                <button
                  key={chip}
                  onClick={() => setActiveChip(chip)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    activeChip === chip
                      ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                      : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Section C: AI Chat Bubble Component */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <MessageSquare className="w-4 h-4 text-purple-400" />
              <span>AI Chat & Summary Bubble Spec</span>
            </h3>

            <div className="space-y-3 max-w-lg bg-slate-950 p-4 rounded-2xl border border-slate-800">
              {/* User Message */}
              <div className="flex justify-end">
                <div className="bg-blue-600 text-white text-xs px-4 py-2.5 rounded-2xl rounded-tr-xs max-w-xs shadow">
                  Can you summarize pages 1-12 of the annual report?
                </div>
              </div>

              {/* AI Assistant Response */}
              <div className="flex justify-start items-start space-x-2">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0 text-xs font-bold mt-1">
                  U
                </div>
                <div className="bg-slate-900 border border-slate-800 text-slate-200 text-xs p-3.5 rounded-2xl rounded-tl-xs space-y-2 max-w-md">
                  <div className="flex items-center space-x-1.5 text-amber-400 font-semibold text-[11px]">
                    <Sparkles className="w-3 h-3" />
                    <span>UNITRO AI Summary</span>
                  </div>
                  <p className="leading-relaxed">
                    Executive Summary: Revenue increased by 28% YoY. Key operational drivers include AI platform integration and expansion into enterprise cloud services.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Border Radius Math */}
      {activeTab === 'borders' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex items-center space-x-2">
            <CornerDownRight className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white">Corner Nesting Radius Formula</h2>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-xs text-slate-300 space-y-2">
            <span className="font-mono text-amber-300 font-bold block text-sm">
              Inner Corner Radius = Outer Corner Radius - Distance (Padding)
            </span>
            <p className="text-slate-400">
              To prevent awkward gap distortions between nested containers, the inner container’s border radius must equal the outer radius minus the inner padding.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2 text-center">
              <span className="text-xs font-bold text-slate-300">Micro Radius (8px)</span>
              <div className="w-16 h-16 mx-auto bg-blue-600/30 border border-blue-500 rounded-lg flex items-center justify-center text-[10px] font-mono text-blue-300">
                8px
              </div>
              <p className="text-[11px] text-slate-400">Tags, badges, tooltips, check boxes.</p>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2 text-center">
              <span className="text-xs font-bold text-slate-300">Card Radius (16px)</span>
              <div className="w-20 h-20 mx-auto bg-amber-500/20 border border-amber-400 rounded-2xl flex items-center justify-center text-[10px] font-mono text-amber-300">
                16px
              </div>
              <p className="text-[11px] text-slate-400">Utility tiles, document cards, modals.</p>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2 text-center">
              <span className="text-xs font-bold text-slate-300">Pill / FAB Radius (28px - 100px)</span>
              <div className="w-24 h-12 mx-auto bg-indigo-600 border border-indigo-400 rounded-full flex items-center justify-center text-[10px] font-mono text-white">
                Pill
              </div>
              <p className="text-[11px] text-slate-400">Buttons, filter chips, action pills.</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Tonal Surface Elevation */}
      {activeTab === 'elevation' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white">Material 3 Tonal Surface Elevation</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2 text-center">
              <span className="text-xs font-bold text-slate-400">Level 0 (Flat Surface)</span>
              <div className="w-20 h-20 mx-auto bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-center text-xs font-mono text-slate-500">
                0dp
              </div>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2 text-center">
              <span className="text-xs font-bold text-slate-300">Level 1 (Card Container)</span>
              <div className="w-20 h-20 mx-auto bg-slate-900 border border-slate-700/80 rounded-2xl shadow-md flex items-center justify-center text-xs font-mono text-slate-300">
                1dp
              </div>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2 text-center">
              <span className="text-xs font-bold text-blue-300">Level 2 (Elevated Card)</span>
              <div className="w-20 h-20 mx-auto bg-slate-800/90 border border-slate-600 rounded-2xl shadow-xl flex items-center justify-center text-xs font-mono text-white">
                3dp
              </div>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2 text-center">
              <span className="text-xs font-bold text-amber-300">Level 3 (Modal / FAB)</span>
              <div className="w-20 h-20 mx-auto bg-slate-800 border border-amber-500/50 rounded-2xl shadow-2xl shadow-amber-500/20 flex items-center justify-center text-xs font-mono text-amber-300">
                6dp
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
