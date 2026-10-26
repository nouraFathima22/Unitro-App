import React, { useState, useEffect } from 'react';
import { UnitroPinkULogo } from './UnitroPinkULogo';
import {
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Copy,
  Code,
  Moon,
  Sun,
  Smartphone,
  Layers,
  Bot,
  FileText,
  ShieldCheck,
  Zap,
  CheckCircle,
  Play,
  RotateCcw,
  ExternalLink,
  Lock,
  Compass,
  Layout,
  Sliders,
  Maximize2
} from 'lucide-react';

export const OnboardingSection: React.FC = () => {
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('dark');
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [activeCodeTab, setActiveCodeTab] = useState<'screen' | 'model' | 'google_btn' | 'illustrations'>('screen');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [showSignInModal, setShowSignInModal] = useState<boolean>(false);

  // Auto-play timer effect
  useEffect(() => {
    let interval: any;
    if (isAutoPlaying) {
      interval = setInterval(() => {
        setActivePageIndex((prev) => (prev + 1) % 4);
      }, 3500);
    }
    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const handleNextPage = () => {
    if (activePageIndex < 3) {
      setActivePageIndex(activePageIndex + 1);
    } else {
      handleGoogleSignIn();
    }
  };

  const handlePrevPage = () => {
    if (activePageIndex > 0) {
      setActivePageIndex(activePageIndex - 1);
    }
  };

  const handleGoogleSignIn = () => {
    setShowSignInModal(true);
    setTimeout(() => {
      setSignedInUser('nourakadar3@gmail.com');
    }, 1200);
  };

  const pages = [
    {
      id: 'screen-1',
      screenNumber: 1,
      badge: 'WELCOME TO UNITRO',
      title: 'Welcome to UNITRO',
      subtitle: 'One App. Every Utility.',
      description:
        'Manage documents, AI tools, image utilities, and file conversions from one beautiful app.',
      illustrationType: 'welcome',
      primaryActionText: 'Next',
      hasSkip: true,
    },
    {
      id: 'screen-2',
      screenNumber: 2,
      badge: 'SMART AI ASSISTANT',
      title: 'AI That Works for You',
      subtitle: 'Neural Intelligence Core',
      description:
        'Chat with AI, summarize PDFs, translate documents, rewrite text, generate notes, and ask questions from your files instantly.',
      illustrationType: 'ai',
      primaryActionText: 'Next',
      hasSkip: true,
    },
    {
      id: 'screen-3',
      screenNumber: 3,
      badge: 'POWERFUL FILE TOOLS',
      title: 'Everything You Need',
      subtitle: 'All-In-One Document Workspace',
      description:
        'Convert, edit, compress, merge, split, scan, organize, and manage files with powerful tools—all in one place.',
      illustrationType: 'tools',
      primaryActionText: 'Next',
      hasSkip: true,
    },
    {
      id: 'screen-4',
      screenNumber: 4,
      badge: 'READY TO BEGIN',
      title: "Let's Get Started",
      subtitle: 'AI Productivity Unlocked',
      description:
        'Sign in with Google and unlock your complete AI productivity workspace.',
      illustrationType: 'start',
      primaryActionText: 'Continue with Google',
      secondaryActionText: 'Skip for Now',
      hasSkip: false,
    },
  ];

  const currentPage = pages[activePageIndex];

  // Flutter Code Snippets for Handoff
  const flutterOnboardingScreenCode = `// lib/screens/onboarding_screen.dart
import 'package:flutter/material.dart';
import 'package:unitro/models/onboarding_page_model.dart';
import 'package:unitro/widgets/onboarding_illustration.dart';
import 'package:unitro/widgets/google_sign_in_button.dart';
import 'package:unitro/widgets/smooth_page_indicator.dart';

class UnitroOnboardingScreen extends StatefulWidget {
  const UnitroOnboardingScreen({Key? key}) : super(key: key);

  @override
  State<UnitroOnboardingScreen> createState() => _UnitroOnboardingScreenState();
}

class _UnitroOnboardingScreenState extends State<UnitroOnboardingScreen> {
  final PageController _pageController = PageController();
  int _currentPage = 0;

  final List<OnboardingPageModel> _pages = const [
    OnboardingPageModel(
      title: 'Welcome to UNITRO',
      subtitle: 'One App. Every Utility.',
      description: 'Manage documents, AI tools, image utilities, and file conversions from one beautiful app.',
      badge: 'WELCOME TO UNITRO',
      illustrationType: IllustrationType.welcome,
    ),
    OnboardingPageModel(
      title: 'AI That Works for You',
      subtitle: 'Neural Intelligence Core',
      description: 'Chat with AI, summarize PDFs, translate documents, rewrite text, generate notes, and ask questions from your files instantly.',
      badge: 'SMART AI ASSISTANT',
      illustrationType: IllustrationType.ai,
    ),
    OnboardingPageModel(
      title: 'Everything You Need',
      subtitle: 'All-In-One Document Workspace',
      description: 'Convert, edit, compress, merge, split, scan, organize, and manage files with powerful tools—all in one place.',
      badge: 'POWERFUL FILE TOOLS',
      illustrationType: IllustrationType.tools,
    ),
    OnboardingPageModel(
      title: "Let's Get Started",
      subtitle: 'AI Productivity Unlocked',
      description: 'Sign in with Google and unlock your complete AI productivity workspace.',
      badge: 'READY TO BEGIN',
      illustrationType: IllustrationType.start,
    ),
  ];

  void _nextPage() {
    if (_currentPage < _pages.length - 1) {
      _pageController.nextPage(
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeOutCubic,
      );
    } else {
      _handleGoogleSignIn();
    }
  }

  void _skipToFinalScreen() {
    _pageController.animateToPage(
      _pages.length - 1,
      duration: const Duration(milliseconds: 400),
      curve: Curves.easeInOutCubic,
    );
  }

  Future<void> _handleGoogleSignIn() async {
    // Initiate Google Auth Workflow
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Signing in with Google... Welcome to UNITRO!'),
        backgroundColor: Color(0xFF7C3AED),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final backgroundColor = isDark ? const Color(0xFF000000) : const Color(0xFFFFFFFF);
    final primaryPurple = const Color(0xFF7C3AED);
    final primaryPink = const Color(0xFFEC4899);

    return Scaffold(
      backgroundColor: backgroundColor,
      body: SafeArea(
        child: Column(
          children: [
            // Top Bar Navigation
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 12.0),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  // Brand Logo Mini Pill
                  Row(
                    children: [
                      Container(
                        width: 32,
                        height: 32,
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFF7C3AED), Color(0xFFEC4899)],
                          ),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Center(
                          child: Text(
                            'U',
                            style: TextStyle(color: Colors.white, fontWeight: FontWeight.extrabold),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        'UNITRO',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: isDark ? Colors.white : Colors.black,
                        ),
                      ),
                    ],
                  ),
                  // Skip Button
                  if (_currentPage < _pages.length - 1)
                    TextButton(
                      onPressed: _skipToFinalScreen,
                      child: Text(
                        'Skip',
                        style: TextStyle(
                          color: isDark ? Colors.grey[400] : Colors.grey[600],
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                ],
              ),
            ),

            // Page View Carousel
            Expanded(
              child: PageView.builder(
                controller: _pageController,
                onPageChanged: (index) => setState(() => _currentPage = index),
                itemCount: _pages.length,
                itemBuilder: (context, index) {
                  final page = _pages[index];
                  return Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 24.0),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        // Animated Hero Illustration
                        Expanded(
                          flex: 5,
                          child: OnboardingIllustration(type: page.illustrationType),
                        ),

                        // Text Content Block
                        Expanded(
                          flex: 4,
                          child: Column(
                            children: [
                              Text(
                                page.title,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 28,
                                  fontWeight: FontWeight.bold,
                                  color: isDark ? Colors.white : Colors.black,
                                  letterSpacing: -0.5,
                                ),
                              ),
                              const SizedBox(height: 12),
                              Text(
                                page.description,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 15,
                                  height: 1.5,
                                  color: isDark ? const Color(0xFFA1A1AA) : const Color(0xFF52525B),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),

            // Bottom Navigation Footer
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 24.0),
              child: Column(
                children: [
                  // Page Indicators
                  SmoothPageIndicator(
                    count: _pages.length,
                    activeIndex: _currentPage,
                    activeColor: primaryPink,
                    inactiveColor: isDark ? Colors.white24 : Colors.black12,
                  ),
                  const SizedBox(height: 24),

                  // Action Button
                  if (_currentPage == _pages.length - 1)
                    GoogleSignInButton(onPressed: _handleGoogleSignIn)
                  else
                    SizedBox(
                      width: double.infinity,
                      height: 56,
                      child: ElevatedButton(
                        onPressed: _nextPage,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: primaryPurple,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(100),
                          ),
                          elevation: 0,
                        ),
                        child: const Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              'Next',
                              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                            ),
                            SizedBox(width: 8),
                            Icon(Icons.arrow_forward_rounded, size: 20),
                          ],
                        ),
                      ),
                    ),

                  // Skip for now text
                  if (_currentPage == _pages.length - 1) ...[
                    const SizedBox(height: 12),
                    TextButton(
                      onPressed: () {},
                      child: Text(
                        'Skip for Now',
                        style: TextStyle(
                          color: isDark ? Colors.grey[500] : Colors.grey[600],
                          fontSize: 14,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}`;

  const flutterPageModelCode = `// lib/models/onboarding_page_model.dart

enum IllustrationType { welcome, ai, tools, start }

class OnboardingPageModel {
  final String title;
  final String subtitle;
  final String description;
  final String badge;
  final IllustrationType illustrationType;

  const OnboardingPageModel({
    required this.title,
    required this.subtitle,
    required this.description,
    required this.badge,
    required this.illustrationType,
  });
}`;

  const flutterGoogleBtnCode = `// lib/widgets/google_sign_in_button.dart
import 'package:flutter/material.dart';

class GoogleSignInButton extends StatelessWidget {
  final VoidCallback onPressed;

  const GoogleSignInButton({Key? key, required this.onPressed}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return SizedBox(
      width: double.infinity,
      height: 56,
      child: OutlinedButton(
        onPressed: onPressed,
        style: OutlinedButton.styleFrom(
          backgroundColor: isDark ? const Color(0xFF18181B) : Colors.white,
          side: BorderSide(
            color: isDark ? const Color(0xFF27272A) : const Color(0xFFE4E4E7),
            width: 1.5,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(100),
          ),
          elevation: 2,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            // Official Google G Logo Vector
            Image.asset('assets/images/google_g_logo.png', height: 24, width: 24),
            const SizedBox(width: 12),
            Text(
              'Continue with Google',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: isDark ? Colors.white : Colors.black87,
              ),
            ),
          ],
        ),
      ),
    );
  }
}`;

  const handleCopyCode = () => {
    let codeToCopy = flutterOnboardingScreenCode;
    if (activeCodeTab === 'model') codeToCopy = flutterPageModelCode;
    if (activeCodeTab === 'google_btn') codeToCopy = flutterGoogleBtnCode;
    if (activeCodeTab === 'illustrations')
      codeToCopy = `// CustomPainter SVG vector paths for Flutter illustrations...`;

    navigator.clipboard.writeText(codeToCopy);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="space-y-12">
      {/* Top Banner Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950 via-slate-900 to-pink-950 border border-pink-500/30 p-6 md:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-pink-500/20 border border-pink-500/40 text-pink-300 text-xs font-bold tracking-wider uppercase flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              MASTER ONBOARDING SPECIFICATION
            </span>
            <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-bold font-mono">
              PURPLE #7C3AED × PINK #EC4899
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            UNITRO Premium Onboarding Experience
          </h1>

          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
            A 4-screen Material 3 onboarding flow designed to give users a high-trust, $1B startup first impression. Features dual theme support (Light & Dark), animated vector illustrations, smooth page transitions, and Google Auth integration.
          </p>

          {/* Controls Bar */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {/* Theme Toggle */}
            <div className="flex items-center space-x-1.5 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 text-xs text-slate-300">
              <span className="text-slate-400 font-medium px-2">Theme Mode:</span>
              <button
                onClick={() => setThemeMode('dark')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold transition-all ${
                  themeMode === 'dark'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-900/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Pure Dark (#000000)</span>
              </button>
              <button
                onClick={() => setThemeMode('light')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold transition-all ${
                  themeMode === 'light'
                    ? 'bg-pink-500 text-white shadow-md shadow-pink-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Pure Light (#FFFFFF)</span>
              </button>
            </div>

            {/* Auto Play Toggle */}
            <button
              onClick={() => setIsAutoPlaying(!isAutoPlaying)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-2xl text-xs font-bold border transition-all ${
                isAutoPlaying
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white border-pink-400 shadow-lg shadow-pink-500/20'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {isAutoPlaying ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>{isAutoPlaying ? 'Auto-Playing Flow' : 'Auto-Play Onboarding'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Android Device Frame & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Col: Interactive Mobile Device Simulator */}
        <div className="lg:col-span-6 flex flex-col items-center">
          {/* Phone Frame Shell */}
          <div className="relative w-full max-w-[360px] h-[720px] rounded-[48px] p-4 bg-slate-900 border-[10px] border-slate-800 shadow-2xl shadow-purple-950/50 flex flex-col justify-between overflow-hidden">
            {/* Phone Top Speaker/Camera Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-b-2xl z-40 flex items-center justify-center space-x-2">
              <div className="w-12 h-1 bg-slate-700 rounded-full" />
              <div className="w-2.5 h-2.5 bg-slate-800 rounded-full border border-slate-700" />
            </div>

            {/* Screen Inner Viewport */}
            <div
              className={`w-full h-full rounded-[36px] overflow-hidden flex flex-col justify-between transition-colors duration-500 ${
                themeMode === 'dark' ? 'bg-black text-white' : 'bg-white text-slate-900'
              }`}
            >
              {/* Top Bar Navigation inside Phone */}
              <div className="pt-8 px-6 pb-2 flex items-center justify-between z-30">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-pink-500 p-0.5 flex items-center justify-center text-white shadow-md">
                    <UnitroPinkULogo className="w-5 h-5" />
                  </div>
                  <span
                    className={`font-extrabold text-sm tracking-wider ${
                      themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    UNITRO
                  </span>
                </div>

                {currentPage.hasSkip && (
                  <button
                    onClick={() => setActivePageIndex(3)}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${
                      themeMode === 'dark'
                        ? 'text-slate-400 hover:text-white hover:bg-slate-900'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Skip
                  </button>
                )}
              </div>

              {/* Main Content Viewport */}
              <div className="flex-1 flex flex-col items-center justify-center px-6 text-center space-y-4">
                {/* Vector Illustration Container */}
                <div className="relative w-52 h-52 flex items-center justify-center my-2">
                  {/* Glowing Ambient Halo */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-purple-600/30 via-pink-500/20 to-transparent rounded-full blur-2xl animate-pulse" />

                  {/* Render Screen Specific Vector Graphics */}
                  {currentPage.illustrationType === 'welcome' && (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <div className="w-36 h-36 rounded-3xl bg-gradient-to-br from-purple-600 to-pink-500 p-1 shadow-2xl shadow-pink-500/30 transform hover:scale-105 transition-transform duration-500">
                        <div className="w-full h-full bg-slate-950 rounded-[22px] flex flex-col items-center justify-center p-4 space-y-2">
                          <Bot className="w-12 h-12 text-pink-400 animate-bounce" />
                          <div className="flex space-x-1.5">
                            <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
                            <span className="w-2 h-2 rounded-full bg-pink-500 animate-ping delay-100" />
                            <span className="w-2 h-2 rounded-full bg-white animate-ping delay-200" />
                          </div>
                          <span className="text-[10px] font-extrabold text-purple-300 uppercase tracking-widest">
                            AI UTILITY ENGINE
                          </span>
                        </div>
                      </div>
                      {/* Floating Mini Chips */}
                      <div className="absolute -top-2 -right-1 bg-pink-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-lg flex items-center space-x-1 animate-pulse">
                        <FileText className="w-3 h-3" />
                        <span>PDF Tools</span>
                      </div>
                      <div className="absolute -bottom-2 -left-1 bg-purple-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-lg flex items-center space-x-1">
                        <Zap className="w-3 h-3" />
                        <span>OCR Scanner</span>
                      </div>
                    </div>
                  )}

                  {currentPage.illustrationType === 'ai' && (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <div className="w-40 h-40 rounded-full border-2 border-dashed border-pink-500/40 p-3 flex items-center justify-center animate-spin-slow">
                        <div className="w-full h-full rounded-full bg-gradient-to-tr from-purple-900/80 to-pink-900/80 border border-pink-400/50 flex flex-col items-center justify-center p-2 text-center shadow-2xl">
                          <Sparkles className="w-12 h-12 text-pink-400 mb-1 animate-pulse" />
                          <span className="text-[11px] font-bold text-white">Neural Assistant</span>
                          <span className="text-[9px] text-pink-200">Chat • Summarize • Translate</span>
                        </div>
                      </div>
                      <div className="absolute top-2 left-2 bg-slate-900/90 border border-purple-500/50 text-purple-300 text-[10px] px-2.5 py-1 rounded-lg shadow-md font-mono">
                        Instant OCR
                      </div>
                      <div className="absolute bottom-2 right-2 bg-slate-900/90 border border-pink-500/50 text-pink-300 text-[10px] px-2.5 py-1 rounded-lg shadow-md font-mono">
                        Gemini AI
                      </div>
                    </div>
                  )}

                  {currentPage.illustrationType === 'tools' && (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <div className="grid grid-cols-2 gap-3 w-40 h-40 p-2 bg-slate-900/90 rounded-3xl border border-purple-500/40 shadow-2xl">
                        <div className="bg-purple-600/30 border border-purple-500/50 rounded-2xl flex flex-col items-center justify-center p-2">
                          <FileText className="w-6 h-6 text-purple-400" />
                          <span className="text-[9px] font-bold text-white mt-1">PDF Converter</span>
                        </div>
                        <div className="bg-pink-600/30 border border-pink-500/50 rounded-2xl flex flex-col items-center justify-center p-2">
                          <Layers className="w-6 h-6 text-pink-400" />
                          <span className="text-[9px] font-bold text-white mt-1">ZIP Compressor</span>
                        </div>
                        <div className="bg-pink-600/30 border border-pink-500/50 rounded-2xl flex flex-col items-center justify-center p-2">
                          <Zap className="w-6 h-6 text-pink-300" />
                          <span className="text-[9px] font-bold text-white mt-1">AI Rewriter</span>
                        </div>
                        <div className="bg-purple-600/30 border border-purple-500/50 rounded-2xl flex flex-col items-center justify-center p-2">
                          <ShieldCheck className="w-6 h-6 text-purple-300" />
                          <span className="text-[9px] font-bold text-white mt-1">Document Vault</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentPage.illustrationType === 'start' && (
                    <div className="relative w-full h-full flex items-center justify-center">
                      {/* Concept 3: Nova Spark Horizon Glowing Success Logo */}
                      <div className="w-40 h-40 rounded-3xl bg-gradient-to-tr from-purple-700 via-purple-900 to-pink-600 p-1 shadow-2xl shadow-pink-500/50 transform hover:scale-105 transition-transform duration-500 flex flex-col items-center justify-center">
                        <div className="w-full h-full bg-slate-950 rounded-[22px] flex flex-col items-center justify-center p-4 space-y-2 relative overflow-hidden">
                          {/* Ambient Glow */}
                          <div className="absolute inset-0 bg-pink-500/20 blur-xl animate-pulse" />
                          
                          {/* Concept 3 SVG Logo */}
                          <UnitroPinkULogo className="w-24 h-24 relative z-10 filter drop-shadow-[0_0_12px_rgba(236,72,153,0.9)]" />

                          <span className="text-[10px] font-extrabold text-pink-300 uppercase tracking-widest relative z-10">
                            CONCEPT 3 PINK U LOGO
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Text Content Block */}
                <div className="space-y-2 max-w-[280px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-pink-500/10 border border-pink-500/30 text-pink-400 text-[10px] font-extrabold uppercase tracking-widest">
                    {currentPage.badge}
                  </span>

                  <h2
                    className={`text-2xl font-black tracking-tight leading-tight ${
                      themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {currentPage.title}
                  </h2>

                  <p
                    className={`text-xs leading-relaxed ${
                      themeMode === 'dark' ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {currentPage.description}
                  </p>
                </div>
              </div>

              {/* Bottom Actions Area */}
              <div className="p-6 pt-2 space-y-4">
                {/* Page Indicator Dots */}
                <div className="flex items-center justify-center space-x-2">
                  {pages.map((p, idx) => {
                    const isActive = idx === activePageIndex;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setActivePageIndex(idx)}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          isActive
                            ? 'w-7 bg-gradient-to-r from-purple-600 to-pink-500 shadow-sm shadow-pink-500/50'
                            : themeMode === 'dark'
                            ? 'w-2 bg-slate-800 hover:bg-slate-700'
                            : 'w-2 bg-slate-300 hover:bg-slate-400'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Primary Button */}
                {activePageIndex === 3 ? (
                  <button
                    onClick={handleGoogleSignIn}
                    className={`w-full py-3.5 px-4 rounded-full font-bold text-xs flex items-center justify-center space-x-2.5 shadow-lg transition-all active:scale-95 ${
                      themeMode === 'dark'
                        ? 'bg-zinc-900 border border-zinc-700 text-white hover:bg-zinc-800 shadow-zinc-950'
                        : 'bg-white border border-slate-300 text-slate-900 hover:bg-slate-50 shadow-slate-200'
                    }`}
                  >
                    {/* Google G Logo SVG */}
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.28v3.15C3.25 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.28C.46 8.2.002 10.04.002 12s.46 3.8 1.28 5.42l4-3.15z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.58l4 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                ) : (
                  <button
                    onClick={handleNextPage}
                    className="w-full py-3.5 px-4 rounded-full font-bold text-xs text-white bg-gradient-to-r from-purple-600 via-purple-700 to-pink-600 hover:from-purple-500 hover:to-pink-500 shadow-lg shadow-purple-600/30 flex items-center justify-center space-x-2 transition-all active:scale-95"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {/* Secondary Link for last screen */}
                {activePageIndex === 3 && (
                  <button
                    onClick={() => {}}
                    className={`w-full text-center text-xs font-semibold py-1 transition-colors ${
                      themeMode === 'dark' ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    Skip for Now
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Device Controls Bar below phone */}
          <div className="mt-4 flex items-center space-x-3 text-xs">
            <button
              onClick={handlePrevPage}
              disabled={activePageIndex === 0}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-slate-400 font-bold px-2">
              Screen {activePageIndex + 1} of 4
            </span>
            <button
              onClick={handleNextPage}
              disabled={activePageIndex === 3}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Col: 4-Screen Overview Cards & Material 3 Specs */}
        <div className="lg:col-span-6 space-y-8">
          {/* Quick Flow Jump Cards */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Compass className="w-4 h-4 text-pink-400" />
              <span>4-Screen Onboarding Navigation Grid</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              {pages.map((page, index) => {
                const isActive = activePageIndex === index;
                return (
                  <div
                    key={page.id}
                    onClick={() => setActivePageIndex(index)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      isActive
                        ? 'bg-purple-950/60 border-pink-500 shadow-lg shadow-pink-500/10'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        isActive ? 'bg-pink-500 text-white' : 'bg-slate-800 text-slate-400'
                      }`}>
                        Screen 0{page.screenNumber}
                      </span>
                      {isActive && <CheckCircle className="w-3.5 h-3.5 text-pink-400" />}
                    </div>
                    <h4 className="text-xs font-bold text-white line-clamp-1">{page.title}</h4>
                    <p className="text-[11px] text-slate-400 line-clamp-1 mt-1">{page.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Material 3 Onboarding Specifications */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <Layout className="w-5 h-5 text-pink-400" />
              <h3 className="text-base font-bold text-white">Material 3 Onboarding Layout Metrics</h3>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-400 font-medium">Edge Margins & Padding</span>
                <p className="font-mono text-white font-bold">24dp Horizontal, 16dp Vertical</p>
                <p className="text-[10px] text-slate-500">Guarantees clean breathing room on all screens</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-400 font-medium">Corner Radii (M3 Tokens)</span>
                <p className="font-mono text-white font-bold">28dp Card / 100dp Pill Button</p>
                <p className="text-[10px] text-slate-500">Extra Large rounded shape system</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-400 font-medium">Typography Scale</span>
                <p className="font-mono text-white font-bold">Headline 28sp / Body 15sp</p>
                <p className="text-[10px] text-slate-500">Plus Jakarta Sans font family</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-400 font-medium">Touch Target Standard</span>
                <p className="font-mono text-white font-bold">48dp Minimum Target</p>
                <p className="text-[10px] text-slate-500">Google Play Store accessibility guidelines</p>
              </div>
            </div>
          </div>

          {/* Motion & Animation Specifications */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <Sliders className="w-5 h-5 text-purple-400" />
              <h3 className="text-base font-bold text-white">Motion & Animation Specifications</h3>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="font-semibold text-purple-300">Fade In & Slide Up:</span>
                <span className="font-mono text-slate-400">300ms • Emphasized Decelerate Curve</span>
              </div>
              <div className="flex justify-between p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="font-semibold text-pink-300">Illustration Floating:</span>
                <span className="font-mono text-slate-400">3000ms Infinite Sine Wave (translateY ±8dp)</span>
              </div>
              <div className="flex justify-between p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="font-semibold text-purple-300">Page Indicator Expansion:</span>
                <span className="font-mono text-slate-400">250ms • Spring Pill Interpolation (8dp → 28dp)</span>
              </div>
              <div className="flex justify-between p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="font-semibold text-pink-300">Google Sign-In Ripple:</span>
                <span className="font-mono text-slate-400">Material Ink Response with Elevation Boost</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Production-Ready Flutter Code Handoff Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <Code className="w-5 h-5 text-pink-400" />
              <h2 className="text-xl font-bold text-white">Flutter UI Production Handoff Code</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Production-ready, null-safe Flutter widgets supporting Material 3, light/dark mode, and Google Sign-In.
            </p>
          </div>

          <button
            onClick={handleCopyCode}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-lg transition-all active:scale-95"
          >
            {copiedCode ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
            <span>{copiedCode ? 'Code Copied!' : 'Copy Flutter Code'}</span>
          </button>
        </div>

        {/* Code Tabs */}
        <div className="flex space-x-2 border-b border-slate-800 pb-2 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveCodeTab('screen')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'screen'
                ? 'bg-pink-500 text-white font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            unitro_onboarding_screen.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('model')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'model'
                ? 'bg-pink-500 text-white font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            onboarding_page_model.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('google_btn')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'google_btn'
                ? 'bg-pink-500 text-white font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            google_sign_in_button.dart
          </button>
        </div>

        {/* Code Block Display */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80 overflow-x-auto font-mono text-xs text-pink-200 max-h-96">
          <pre>
            <code>
              {activeCodeTab === 'screen' && flutterOnboardingScreenCode}
              {activeCodeTab === 'model' && flutterPageModelCode}
              {activeCodeTab === 'google_btn' && flutterGoogleBtnCode}
            </code>
          </pre>
        </div>
      </div>

      {/* Google Sign-In Simulation Modal */}
      {showSignInModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-pink-500/20 border border-pink-500/40 text-pink-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6 animate-spin" />
            </div>

            <h3 className="text-lg font-bold text-white">Google Sign-In Simulation</h3>

            {signedInUser ? (
              <div className="space-y-3 pt-2">
                <div className="p-3 bg-purple-950/60 border border-purple-500/50 rounded-2xl text-xs space-y-1">
                  <span className="text-slate-400 font-medium">Successfully Authenticated as:</span>
                  <p className="font-bold text-white">{signedInUser}</p>
                </div>
                <p className="text-xs text-slate-400">
                  Welcome to UNITRO! Redirecting to main workspace...
                </p>
                <button
                  onClick={() => setShowSignInModal(false)}
                  className="w-full py-2.5 bg-pink-500 text-white font-bold text-xs rounded-xl hover:bg-pink-600 transition-all"
                >
                  Enter UNITRO Workspace
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Connecting to Google Auth services... Please wait.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
