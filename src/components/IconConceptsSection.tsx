import React, { useState } from 'react';
import { ICON_CONCEPTS, PURPLE_PINK_ICON_CONCEPTS } from '../data/brandData';
import { IconCanvas } from './IconCanvas';
import { Sparkles, Code, Grid, Check, Shield, Layers, Download, CheckCircle, Info, Cpu, Eye, Palette, Zap } from 'lucide-react';
import { IconConcept, BrandEdition } from '../types';

export const IconConceptsSection: React.FC = () => {
  const [brandEdition, setBrandEdition] = useState<BrandEdition>('purple-pink');
  const activeConcepts = brandEdition === 'purple-pink' ? PURPLE_PINK_ICON_CONCEPTS : ICON_CONCEPTS;

  const [selectedConcept, setSelectedConcept] = useState<IconConcept>(activeConcepts[0]);
  const [maskType, setMaskType] = useState<'squircle' | 'circle' | 'teardrop' | 'rounded-square' | 'none'>('squircle');
  const [showGrid, setShowGrid] = useState(false);
  const [copiedCode, setCopiedCode] = useState<'xml' | 'flutter' | null>(null);
  const [previewTab, setPreviewTab] = useState<'overview' | 'layers' | 'code'>('overview');

  const handleSwitchEdition = (edition: BrandEdition) => {
    setBrandEdition(edition);
    const newConcepts = edition === 'purple-pink' ? PURPLE_PINK_ICON_CONCEPTS : ICON_CONCEPTS;
    setSelectedConcept(newConcepts[0]);
  };

  const handleCopy = (text: string, type: 'xml' | 'flutter') => {
    navigator.clipboard.writeText(text);
    setCopiedCode(type);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <div className={`relative overflow-hidden rounded-3xl p-6 md:p-10 border transition-all duration-500 shadow-2xl ${
        brandEdition === 'purple-pink'
          ? 'bg-gradient-to-br from-purple-950 via-slate-900 to-pink-950 border-pink-500/30'
          : 'bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 border-slate-800'
      }`}>
        <div className={`absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl pointer-events-none ${
          brandEdition === 'purple-pink' ? 'bg-pink-500/20' : 'bg-amber-500/10'
        }`} />
        
        <div className="relative z-10 max-w-4xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full border text-xs font-bold tracking-wide ${
              brandEdition === 'purple-pink'
                ? 'bg-pink-500/10 border-pink-500/30 text-pink-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {brandEdition === 'purple-pink' ? 'PURPLE × PINK EDITION (#7C3AED × #EC4899)' : 'ROYAL BLUE & GOLD MASTER EDITION'}
              </span>
            </div>

            {/* Edition Switcher Pills */}
            <div className="flex items-center space-x-1 bg-slate-950/80 p-1 rounded-2xl border border-slate-800 text-xs">
              <button
                onClick={() => handleSwitchEdition('purple-pink')}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl font-bold transition-all ${
                  brandEdition === 'purple-pink'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-pink-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Purple × Pink Edition</span>
              </button>
              <button
                onClick={() => handleSwitchEdition('master-blue-gold')}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl font-bold transition-all ${
                  brandEdition === 'master-blue-gold'
                    ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Royal Blue & Gold</span>
              </button>
            </div>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            {brandEdition === 'purple-pink'
              ? '6 Abstract App Icon Concepts (Purple × Pink Edition)'
              : '6 Original Premium App Icon Concepts (Master Edition)'}
          </h1>

          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
            {brandEdition === 'purple-pink'
              ? 'An abstract brand identity representing intelligence, simplicity, trust, speed, and unlimited utilities. Free from generic folder, PDF, or gear icons, relying on pure geometry in Primary Purple (#7C3AED) and Primary Pink (#EC4899) gradients with soft white glow highlights.'
              : 'Constructed with precision geometry forming the iconic UNITRO "U". Blends AI neural circuits, continuous document ribbons, and modular utility grids in Royal Blue, Deep Purple, and Premium Gold accents. Fully Android 14 Adaptive Icon compliant.'}
          </p>

          {/* Interactive Controls Bar */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-1.5 bg-slate-900/80 p-1.5 rounded-xl border border-slate-700/60 text-xs text-slate-300">
              <span className="text-slate-400 font-medium px-2">Adaptive Mask:</span>
              {(['squircle', 'circle', 'teardrop', 'rounded-square'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMaskType(m)}
                  className={`px-2.5 py-1 rounded-lg capitalize font-medium transition-all ${
                    maskType === m
                      ? brandEdition === 'purple-pink' ? 'bg-pink-500 text-white font-bold' : 'bg-amber-500 text-slate-950 font-bold'
                      : 'hover:bg-slate-800 text-slate-400'
                  }`}
                >
                  {m.replace('-', ' ')}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowGrid(!showGrid)}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                showGrid
                  ? 'bg-purple-600/30 border-purple-400 text-purple-200'
                  : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>{showGrid ? 'Hide M3 Spec Grid' : 'Show M3 Spec Grid'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid of 6 App Icon Concepts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeConcepts.map((concept) => {
          const isSelected = selectedConcept.id === concept.id;
          return (
            <div
              key={concept.id}
              onClick={() => setSelectedConcept(concept)}
              className={`group relative rounded-2xl p-6 cursor-pointer transition-all duration-300 ${
                isSelected
                  ? brandEdition === 'purple-pink'
                    ? 'bg-slate-900/90 border-2 border-pink-500 shadow-2xl shadow-pink-500/20 scale-[1.02]'
                    : 'bg-slate-900/90 border-2 border-amber-400 shadow-2xl shadow-amber-500/10 scale-[1.02]'
                  : 'bg-slate-900/50 hover:bg-slate-900/80 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {isSelected && (
                <div className={`absolute top-4 right-4 flex items-center space-x-1 px-2.5 py-1 rounded-full border text-[10px] font-bold ${
                  brandEdition === 'purple-pink'
                    ? 'bg-pink-500/20 border-pink-400 text-pink-300'
                    : 'bg-amber-500/20 border-amber-400 text-amber-300'
                }`}>
                  <CheckCircle className="w-3 h-3" />
                  <span>SELECTED CONCEPT</span>
                </div>
              )}

              {/* Icon Visual */}
              <div className="flex justify-center my-4">
                <IconCanvas
                  concept={concept}
                  size={140}
                  maskType={maskType}
                  showGrid={showGrid}
                  glowEffect={isSelected}
                />
              </div>

              {/* Concept Title & Info */}
              <div className="space-y-2 text-center mt-4">
                <span className={`text-[10px] uppercase font-bold tracking-widest ${
                  brandEdition === 'purple-pink' ? 'text-pink-400' : 'text-amber-400'
                }`}>
                  {concept.subtitle}
                </span>
                <h3 className="text-lg font-bold text-white group-hover:text-pink-300 transition-colors">
                  {concept.title}
                </h3>
                <p className="text-xs text-slate-400 line-clamp-2">
                  {concept.tagline}
                </p>
              </div>

              {/* View Details Button */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span className="text-[11px] font-mono text-slate-500">{concept.geometryType.slice(0, 24)}...</span>
                <span className={`font-semibold group-hover:underline flex items-center gap-1 ${
                  brandEdition === 'purple-pink' ? 'text-pink-400' : 'text-amber-400'
                }`}>
                  Inspect Design <Eye className="w-3 h-3" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Concept Deep Dive Inspector */}
      <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="flex items-center space-x-4">
            <IconCanvas concept={selectedConcept} size={72} maskType={maskType} />
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {selectedConcept.subtitle}
              </span>
              <h2 className="text-2xl font-extrabold text-white">{selectedConcept.title}</h2>
              <p className="text-sm text-slate-400">{selectedConcept.tagline}</p>
            </div>
          </div>

          {/* Sub Tab Switcher */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setPreviewTab('overview')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg font-semibold transition-all ${
                previewTab === 'overview' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Design Rationale</span>
            </button>
            <button
              onClick={() => setPreviewTab('layers')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg font-semibold transition-all ${
                previewTab === 'layers' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Adaptive Layers</span>
            </button>
            <button
              onClick={() => setPreviewTab('code')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg font-semibold transition-all ${
                previewTab === 'code' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Code Snippets</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Design Rationale */}
        {previewTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                <Cpu className="w-4 h-4 text-amber-400" />
                <span>Symbolism & Visual Communication</span>
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-300">
                {selectedConcept.symbolism.map((item, index) => (
                  <li key={index} className="flex items-start space-x-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                <Shield className="w-4 h-4 text-blue-400" />
                <span>Design Math & Psychology</span>
              </h4>
              <div className="space-y-3 text-xs">
                <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-slate-400 font-semibold block text-[11px]">Core Concept</span>
                  <p className="text-slate-200">{selectedConcept.designRationale.concept}</p>
                </div>
                <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-slate-400 font-semibold block text-[11px]">Target User Perception</span>
                  <p className="text-slate-200">{selectedConcept.designRationale.targetPerception}</p>
                </div>
                <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-slate-400 font-semibold block text-[11px]">Geometry & Grid Math</span>
                  <p className="text-slate-200">{selectedConcept.designRationale.geometryMath}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Adaptive Layers Breakdown */}
        {previewTab === 'layers' && (
          <div className="space-y-6">
            <p className="text-xs text-slate-400">
              Android Adaptive Icons split the launcher asset into two independent vector layers: a foreground shape (72dp safe zone) and a background canvas (108dp).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {/* Layer 1: Background Canvas */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-3">
                <span className="text-xs font-bold text-amber-400">1. Background Layer (108dp)</span>
                <div
                  className="w-24 h-24 mx-auto rounded-xl shadow-inner border border-white/10"
                  style={{
                    background: `linear-gradient(135deg, ${selectedConcept.primaryGradient[0]} 0%, ${selectedConcept.primaryGradient[1]} 100%)`,
                  }}
                />
                <p className="text-[11px] text-slate-400">
                  Full 108x108dp canvas with Royal Navy to Indigo gradient.
                </p>
              </div>

              {/* Layer 2: Foreground Vector Symbol */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-3">
                <span className="text-xs font-bold text-blue-400">2. Foreground Layer (72dp Safe Zone)</span>
                <div className="w-24 h-24 mx-auto bg-slate-900 rounded-xl flex items-center justify-center border border-slate-700">
                  <IconCanvas concept={selectedConcept} size={64} maskType="none" glowEffect={false} />
                </div>
                <p className="text-[11px] text-slate-400">
                  Geometric "U" silhouette centered inside 72dp viewport.
                </p>
              </div>

              {/* Layer 3: System Mask Result */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-3">
                <span className="text-xs font-bold text-emerald-400">3. System Mask Result</span>
                <div className="w-24 h-24 mx-auto flex items-center justify-center">
                  <IconCanvas concept={selectedConcept} size={80} maskType={maskType} />
                </div>
                <p className="text-[11px] text-slate-400">
                  Final clipped result under Android system squircle mask.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Code Export */}
        {previewTab === 'code' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Android Vector Drawable XML */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 font-mono">ic_launcher_foreground.xml</span>
                <button
                  onClick={() => handleCopy(selectedConcept.vectorXmlSample, 'xml')}
                  className="flex items-center space-x-1 text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg transition-all"
                >
                  {copiedCode === 'xml' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Code className="w-3.5 h-3.5" />}
                  <span>{copiedCode === 'xml' ? 'Copied XML!' : 'Copy XML'}</span>
                </button>
              </div>
              <pre className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-56">
                <code>{selectedConcept.vectorXmlSample}</code>
              </pre>
            </div>

            {/* Flutter CustomPainter Dart Code */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-400 font-mono">unitro_icon_painter.dart</span>
                <button
                  onClick={() => handleCopy(selectedConcept.flutterCodeSample, 'flutter')}
                  className="flex items-center space-x-1 text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg transition-all"
                >
                  {copiedCode === 'flutter' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Code className="w-3.5 h-3.5" />}
                  <span>{copiedCode === 'flutter' ? 'Copied Dart!' : 'Copy Dart'}</span>
                </button>
              </div>
              <pre className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-[11px] font-mono text-blue-300 overflow-x-auto max-h-56">
                <code>{selectedConcept.flutterCodeSample}</code>
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
