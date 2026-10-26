import React, { useState } from 'react';
import { UTILITY_TOOLS, APP_INFO, ICON_CONCEPTS } from '../data/brandData';
import { IconCanvas } from './IconCanvas';
import { UnitroPinkULogo } from './UnitroPinkULogo';
import { Smartphone, Sparkles, Search, QrCode, FileText, ArrowRightLeft, Scan, FolderKanban, MessageSquare, Zap, ChevronRight, Check, RefreshCw } from 'lucide-react';

export const InteractiveAppMockup: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeTool, setActiveTool] = useState<string | null>(null);

  // Live Interactive Demo States inside Phone Mockup
  const [qrText, setQrText] = useState('https://unitro.ai/download');
  const [aiSummaryInput, setAiSummaryInput] = useState('UNITRO is a flagship Android app providing 15+ productivity tools powered by Gemini AI.');
  const [aiSummaryOutput, setAiSummaryOutput] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  const primaryConcept = ICON_CONCEPTS[0];

  const categories = ['All', 'Document', 'AI Intelligence', 'Media & Scan', 'File System'];

  const filteredTools = selectedCategory === 'All'
    ? UTILITY_TOOLS
    : UTILITY_TOOLS.filter((t) => t.category === selectedCategory);

  const handleRunAiSummary = () => {
    setIsSummarizing(true);
    setAiSummaryOutput(null);
    setTimeout(() => {
      setIsSummarizing(false);
      setAiSummaryOutput(
        'Executive Summary: UNITRO consolidates PDF editing, document conversion, OCR scanning, and file archiving into a single Material 3 Android app powered by Gemini AI.'
      );
    }, 1200);
  };

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 p-6 md:p-10 border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PART 7 — BRAND IDENTITY PREVIEW & INTERACTIVE ANDROID MOCKUP</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            Live Android Application Showcase
          </h1>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed">
            Experience the flagship UNITRO Android app interface. Tap any tool tile below or interact directly with the live Android phone frame to test the AI Summarizer, QR Generator, and OCR Scanner tools.
          </p>
        </div>
      </div>

      {/* Main Showcase Layout: Phone Mockup + Tool Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Pixel 9 Pro Live Interactive Phone Frame */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="relative w-full max-w-[360px] aspect-[9/19] rounded-[48px] bg-slate-950 p-3 shadow-2xl border-4 border-slate-800 ring-1 ring-slate-700/50">
            {/* Top Punch Hole Camera */}
            <div className="absolute top-5 left-1/2 -translate-x-1/2 w-4 h-4 bg-black rounded-full z-30 border border-slate-800" />

            {/* Viewport Canvas */}
            <div className="relative w-full h-full rounded-[40px] bg-slate-950 text-white overflow-hidden flex flex-col justify-between p-4 border border-slate-800/80">
              {/* Android Status Bar */}
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 pt-2 px-2 z-20">
                <span>09:41</span>
                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px]">5G</span>
                  <div className="w-4 h-2.5 border border-current rounded-xs p-0.5">
                    <div className="w-full h-full bg-slate-300" />
                  </div>
                </div>
              </div>

              {/* App View Header */}
              <div className="pt-3 pb-2 px-2 flex items-center justify-between border-b border-slate-800/80">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl overflow-hidden shadow-md flex items-center justify-center">
                    <UnitroPinkULogo className="w-8 h-8 rounded-xl" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold tracking-wider text-white">UNITRO</h2>
                    <p className="text-[9px] text-pink-400 font-semibold">One App. Every Utility.</p>
                  </div>
                </div>
                <div className="w-7 h-7 rounded-full bg-pink-500/20 border border-pink-400/40 text-pink-300 flex items-center justify-center text-[10px] font-bold">
                  PRO
                </div>
              </div>

              {/* Active Screen View inside Phone */}
              <div className="flex-1 overflow-y-auto py-3 space-y-4 no-scrollbar">
                {activeTool === 'pdf-summarizer' ? (
                  /* Live Tool Screen 1: AI Summarizer */
                  <div className="space-y-3 bg-slate-900/90 p-3.5 rounded-2xl border border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5" /> AI PDF Summarizer
                      </span>
                      <button
                        onClick={() => setActiveTool(null)}
                        className="text-[10px] text-slate-400 hover:text-white"
                      >
                        Close
                      </button>
                    </div>

                    <textarea
                      value={aiSummaryInput}
                      onChange={(e) => setAiSummaryInput(e.target.value)}
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-[11px] text-slate-200 focus:outline-none focus:border-amber-400"
                    />

                    <button
                      onClick={handleRunAiSummary}
                      disabled={isSummarizing}
                      className="w-full py-2 bg-gradient-to-r from-blue-600 to-amber-500 hover:opacity-90 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 shadow"
                    >
                      {isSummarizing ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-950" />
                          <span>Gemini Processing...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Generate Summary</span>
                        </>
                      )}
                    </button>

                    {aiSummaryOutput && (
                      <div className="bg-slate-950 p-3 rounded-xl border border-amber-500/30 text-[11px] text-slate-200 space-y-1">
                        <span className="text-amber-400 font-bold text-[10px] block">AI OUTPUT:</span>
                        <p>{aiSummaryOutput}</p>
                      </div>
                    )}
                  </div>
                ) : activeTool === 'qr-scanner' ? (
                  /* Live Tool Screen 2: QR Generator */
                  <div className="space-y-3 bg-slate-900/90 p-3.5 rounded-2xl border border-slate-800 text-center">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-400 flex items-center gap-1">
                        <QrCode className="w-3.5 h-3.5" /> QR Generator
                      </span>
                      <button onClick={() => setActiveTool(null)} className="text-[10px] text-slate-400">
                        Close
                      </button>
                    </div>

                    <input
                      type="text"
                      value={qrText}
                      onChange={(e) => setQrText(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-[11px] text-white focus:outline-none focus:border-amber-400"
                    />

                    {/* QR Code Visual Box */}
                    <div className="w-32 h-32 mx-auto bg-white p-2 rounded-2xl shadow-lg flex items-center justify-center">
                      <div className="w-full h-full border-4 border-slate-900 grid grid-cols-4 grid-rows-4 p-1 gap-1">
                        <div className="bg-slate-900 col-span-2 row-span-2" />
                        <div className="bg-amber-500 col-span-2" />
                        <div className="bg-slate-900 col-span-2" />
                        <div className="bg-blue-600 col-span-2 row-span-2" />
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 block font-mono truncate">{qrText}</span>
                  </div>
                ) : (
                  /* Default Home Dashboard inside Phone */
                  <div className="space-y-3">
                    {/* Search Bar inside Phone */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search 15+ utilities..."
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-[11px] text-white placeholder-slate-500"
                      />
                    </div>

                    {/* Featured AI Hero Banner inside Phone */}
                    <div
                      onClick={() => setActiveTool('pdf-summarizer')}
                      className="cursor-pointer bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-3 rounded-2xl border border-blue-500/40 space-y-1.5 hover:border-amber-400 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-amber-300 uppercase tracking-widest flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Gemini AI Engine
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      <h4 className="text-xs font-bold text-white">Ask Anything to any PDF or Doc</h4>
                      <p className="text-[10px] text-slate-300">Tap to test live AI Summarizer tool</p>
                    </div>

                    {/* Mini Tools Grid inside Phone */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Popular Utilities
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {UTILITY_TOOLS.slice(0, 6).map((tool) => (
                          <div
                            key={tool.id}
                            onClick={() => setActiveTool(tool.id)}
                            className="bg-slate-900/90 hover:bg-slate-800 p-2.5 rounded-xl border border-slate-800 cursor-pointer space-y-1 transition-all"
                          >
                            <div className="flex justify-between items-start">
                              <div
                                className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[10px] font-bold"
                                style={{ backgroundColor: tool.accentColor }}
                              >
                                {tool.name.slice(0, 2)}
                              </div>
                              {tool.badge && (
                                <span className="text-[8px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-bold">
                                  {tool.badge}
                                </span>
                              )}
                            </div>
                            <h5 className="text-[11px] font-bold text-white truncate">{tool.name}</h5>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom M3 Navigation Bar inside Phone */}
              <div className="pt-2 border-t border-slate-800/80 flex justify-around text-[10px] text-slate-400">
                <div className="flex flex-col items-center text-amber-400 font-bold">
                  <FileText className="w-4 h-4" />
                  <span>Home</span>
                </div>
                <div className="flex flex-col items-center">
                  <Sparkles className="w-4 h-4" />
                  <span>AI Chat</span>
                </div>
                <div className="flex flex-col items-center">
                  <FolderKanban className="w-4 h-4" />
                  <span>Files</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Complete 15+ Utility Tools Ecosystem */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-xl font-bold text-white">UNITRO Utility Ecosystem</h3>
                <p className="text-xs text-slate-400">15+ Integrated productivity tools in one application.</p>
              </div>

              {/* Category Filter Pills */}
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                      selectedCategory === cat
                        ? 'bg-amber-500 text-slate-950 font-bold shadow'
                        : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Tools Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredTools.map((tool) => (
                <div
                  key={tool.id}
                  onClick={() => setActiveTool(tool.id)}
                  className={`group p-4 rounded-2xl bg-slate-950/80 hover:bg-slate-950 border cursor-pointer transition-all duration-300 space-y-2 ${
                    activeTool === tool.id
                      ? 'border-amber-400 ring-2 ring-amber-400/20'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md font-bold text-xs"
                      style={{
                        background: `linear-gradient(135deg, ${tool.gradient[0]} 0%, ${tool.gradient[1]} 100%)`,
                      }}
                    >
                      {tool.name.slice(0, 2)}
                    </div>

                    {tool.badge && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300">
                        {tool.badge}
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                      {tool.name}
                    </h4>
                    <p className="text-xs text-slate-400 line-clamp-2">{tool.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
