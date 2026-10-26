import React, { useState, useEffect } from 'react';
import { PURPLE_PINK_ICON_CONCEPTS, APP_INFO } from '../data/brandData';
import { IconCanvas } from './IconCanvas';
import { UnitroPinkULogo } from './UnitroPinkULogo';
import { Play, RefreshCw, Sun, Moon, Smartphone, Sparkles, Code, Check, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const SplashScreenSection: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [key, setKey] = useState(0); // Trigger animation replay
  const [isPlaying, setIsPlaying] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  const primaryConcept = PURPLE_PINK_ICON_CONCEPTS[2]; // Concept 3: Premium Pink U Logo

  const handleReplay = () => {
    setKey((prev) => prev + 1);
    setIsPlaying(true);
  };

  useEffect(() => {
    const timer = setTimeout(() => setIsPlaying(false), 2800);
    return () => clearTimeout(timer);
  }, [key]);

  const flutterSplashYaml = `# flutter_native_splash.yaml
flutter_native_splash:
  color: "${theme === 'light' ? '#FFFFFF' : '#000000'}"
  image: "assets/branding/ic_unitro_splash_logo.png"
  color_dark: "#000000"
  image_dark: "assets/branding/ic_unitro_splash_logo.png"
  
  android_12:
    image: "assets/branding/ic_unitro_splash_logo.png"
    icon_background_color: "${theme === 'light' ? '#FFFFFF' : '#000000'}"
    image_dark: "assets/branding/ic_unitro_splash_logo.png"
    icon_background_color_dark: "#000000"
  
  web: false
  fullscreen: true`;

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 p-6 md:p-10 border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PART 2 — OFFICIAL SPLASH SCREEN EXPERIENCE</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            Flagship Android Splash Screen
          </h1>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed">
            Engineered for Android 14+ Material 3 guidelines. Pure White light theme and Pure Black dark theme with subtle ambient logo glow, decelerated scale entry, and staggered typography reveal.
          </p>

          {/* Interactive Controls */}
          <div className="pt-4 flex flex-wrap items-center gap-3">
            {/* Theme Toggle */}
            <div className="flex items-center space-x-1 bg-slate-900/80 p-1.5 rounded-xl border border-slate-700/60 text-xs">
              <button
                onClick={() => setTheme('light')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  theme === 'light' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light Theme (#FFFFFF)</span>
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  theme === 'dark' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark Theme (#000000)</span>
              </button>
            </div>

            {/* Animation Replay Button */}
            <button
              onClick={handleReplay}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-lg transition-all active:scale-95"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isPlaying ? 'animate-spin' : ''}`} />
              <span>Replay Animation Concept</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Android Device Phone Frame */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Realistic Pixel 9 Pro Android Phone Frame */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[340px] sm:max-w-[380px] aspect-[9/19] rounded-[48px] bg-slate-950 p-3 shadow-2xl border-4 border-slate-800 ring-1 ring-slate-700/50">
            {/* Camera Punch Hole */}
            <div className="absolute top-6 left-1/2 -translate-x-1/2 w-4 h-4 bg-black rounded-full z-30 border border-slate-800" />

            {/* Screen Inner Viewport */}
            <div
              className={`relative w-full h-full rounded-[40px] overflow-hidden flex flex-col justify-between p-6 transition-colors duration-500 ${
                theme === 'light' ? 'bg-white text-slate-900' : 'bg-black text-white'
              }`}
            >
              {/* Android Status Bar */}
              <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider pt-2 opacity-80 z-20">
                <span>09:41</span>
                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px]">5G</span>
                  <div className="w-4 h-2.5 border border-current rounded-xs p-0.5">
                    <div className="w-full h-full bg-current" />
                  </div>
                </div>
              </div>

              {/* Centered Splash Screen Content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={key}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="flex-1 flex flex-col items-center justify-center space-y-8 my-auto relative z-10"
                >
                  {/* Glowing Logo Icon */}
                  <motion.div
                    initial={{ scale: 0.7, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.9,
                      ease: [0.05, 0.7, 0.1, 1.0], // Material 3 Emphasized Decelerate
                    }}
                    className="relative flex items-center justify-center"
                  >
                    {/* Soft Logo Ambient Glow */}
                    <div
                      className={`absolute -inset-6 rounded-[36px] blur-2xl opacity-60 transition-all ${
                        theme === 'light'
                          ? 'bg-gradient-to-r from-pink-400/40 via-purple-400/30 to-pink-300/30'
                          : 'bg-gradient-to-r from-purple-600/70 via-pink-600/60 to-purple-800/70'
                      }`}
                    />
                    
                    {/* Exact Attached UNITRO App Launcher Icon */}
                    <div className="relative z-10 w-32 h-32 rounded-[28px] overflow-hidden shadow-2xl shadow-purple-950/80 transform hover:scale-105 transition-transform duration-300">
                      <UnitroPinkULogo className="w-full h-full" />
                    </div>
                  </motion.div>

                  {/* Brand Titles & Taglines Stack */}
                  <div className="text-center space-y-2.5 max-w-xs">
                    {/* App Title */}
                    <motion.h1
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3, duration: 0.6 }}
                      className={`text-3xl sm:text-4xl font-extrabold tracking-[0.15em] font-sans ${
                        theme === 'light' ? 'text-slate-950' : 'text-white'
                      }`}
                    >
                      {APP_INFO.name}
                    </motion.h1>

                    {/* Primary Tagline */}
                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5, duration: 0.6 }}
                      className={`text-sm sm:text-base font-semibold tracking-wide ${
                        theme === 'light' ? 'text-slate-700' : 'text-slate-200'
                      }`}
                    >
                      {APP_INFO.primaryTagline}
                    </motion.p>

                    {/* Secondary Tagline */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.7, duration: 0.5 }}
                      className="inline-block pt-1"
                    >
                      <span
                        className={`text-xs font-bold tracking-widest uppercase px-3.5 py-1 rounded-full border ${
                          theme === 'light'
                            ? 'bg-pink-500/10 border-pink-500/30 text-pink-800'
                            : 'bg-pink-500/20 border-pink-400/40 text-pink-300'
                        }`}
                      >
                        {APP_INFO.secondaryTagline}
                      </span>
                    </motion.div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Android Gesture Home Bar */}
              <div className="pb-2 flex justify-center z-20">
                <div
                  className={`w-32 h-1 rounded-full ${
                    theme === 'light' ? 'bg-slate-300' : 'bg-slate-700'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Technical Specification & Code Exporter */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <span>Splash Screen Specifications</span>
            </h3>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-semibold text-amber-400">Background Surface Colors</span>
                <p className="text-slate-400">
                  Light Theme: <code className="text-emerald-300">#FFFFFF</code> (Pure Crisp White)
                  <br />
                  Dark Theme: <code className="text-emerald-300">#000000</code> (Pure High-Contrast Black)
                </p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-semibold text-blue-400">Typography Scale (Plus Jakarta Sans)</span>
                <p className="text-slate-400">
                  Title: <code className="text-white font-bold">36px / Tracked 0.15em / ExtraBold</code>
                  <br />
                  Tagline: <code className="text-slate-300 font-semibold">16px / Tracked 0.02em / SemiBold</code>
                </p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-semibold text-purple-400">Motion Curve & Duration</span>
                <p className="text-slate-400">
                  Easing: <code className="text-amber-300">cubic-bezier(0.05, 0.7, 0.1, 1.0)</code>
                  <br />
                  Duration: Total 2.8s entrance (900ms icon scale-in, staggered tagline at 300ms, 500ms, 700ms).
                </p>
              </div>
            </div>
          </div>

          {/* Flutter Splash Config Generator */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 font-mono">flutter_native_splash.yaml</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(flutterSplashYaml);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2000);
                }}
                className="flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-slate-800 text-xs text-slate-200 hover:bg-slate-700 transition-all"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Code className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Copied YAML!' : 'Copy Config'}</span>
              </button>
            </div>
            <pre className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-[11px] font-mono text-amber-200 overflow-x-auto max-h-52">
              <code>{flutterSplashYaml}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
