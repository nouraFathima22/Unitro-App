import React, { useState } from 'react';
import { UnitroPinkULogo } from './UnitroPinkULogo';
import {
  Sparkles,
  Home,
  Folder,
  Bot,
  Star,
  User,
  Settings,
  ChevronRight,
  ArrowRight,
  Shield,
  Layers,
  Code,
  Copy,
  Check,
  Moon,
  Sun,
  Lock,
  Globe,
  Info,
  FileText,
  Compass,
  CheckCircle2,
  Sliders,
  Maximize2,
  Smartphone,
  ExternalLink,
  ChevronLeft,
  Search,
  Plus,
  Bell,
  Cpu
} from 'lucide-react';

export const AppFoundationSection: React.FC = () => {
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('dark');
  const [currentRoute, setCurrentRoute] = useState<'splash' | 'onboarding' | 'login' | 'mainshell' | 'settings'>('mainshell');
  const [bottomTab, setBottomTab] = useState<'home' | 'files' | 'ai' | 'favorites' | 'profile'>('home');
  const [activeCodeTab, setActiveCodeTab] = useState<'main' | 'router' | 'shell' | 'home' | 'settings'>('main');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Flutter Clean Architecture Code Snippets
  const flutterMainCode = `// lib/main.dart
import 'package:flutter/material.dart';
import 'package:unitro/core/theme/app_theme.dart';
import 'package:unitro/core/routing/app_router.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const UnitroApp());
}

class UnitroApp extends StatelessWidget {
  const UnitroApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'UNITRO',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: ThemeMode.system, // Supports Light & Dark Theme
      initialRoute: AppRouter.splashRoute,
      onGenerateRoute: AppRouter.generateRoute,
    );
  }
}`;

  const flutterRouterCode = `// lib/core/routing/app_router.dart
import 'package:flutter/material.dart';
import 'package:unitro/features/splash/screens/splash_screen.dart';
import 'package:unitro/features/onboarding/screens/onboarding_screen.dart';
import 'package:unitro/features/auth/screens/login_screen.dart';
import 'package:unitro/features/shell/screens/main_navigation_shell.dart';
import 'package:unitro/features/settings/screens/settings_screen.dart';

class AppRouter {
  static const String splashRoute = '/';
  static const String onboardingRoute = '/onboarding';
  static const String loginRoute = '/login';
  static const String mainShellRoute = '/main';
  static const String settingsRoute = '/settings';

  static Route<dynamic> generateRoute(RouteSettings settings) {
    switch (settings.name) {
      case splashRoute:
        return _buildPageRoute(const SplashScreen(), settings);
      case onboardingRoute:
        return _buildPageRoute(const OnboardingScreen(), settings);
      case loginRoute:
        return _buildPageRoute(const LoginScreen(), settings);
      case mainShellRoute:
        return _buildPageRoute(const MainNavigationShell(), settings);
      case settingsRoute:
        return _buildPageRoute(const SettingsScreen(), settings);
      default:
        return _buildPageRoute(
          const Scaffold(body: Center(child: Text('Route Not Found'))),
          settings,
        );
    }
  }

  static PageRouteBuilder _buildPageRoute(Widget page, RouteSettings settings) {
    return PageRouteBuilder(
      settings: settings,
      pageBuilder: (context, animation, secondaryAnimation) => page,
      transitionsBuilder: (context, animation, secondaryAnimation, child) {
        const begin = Offset(1.0, 0.0);
        const end = Offset.zero;
        const curve = Curves.easeInOutCubic;
        var tween = Tween(begin: begin, end: end).chain(CurveTween(curve: curve));
        return SlideTransition(position: animation.drive(tween), child: child);
      },
    );
  }
}`;

  const flutterShellCode = `// lib/features/shell/screens/main_navigation_shell.dart
import 'package:flutter/material.dart';
import 'package:unitro/features/home/screens/home_screen.dart';
import 'package:unitro/features/files/screens/files_screen.dart';
import 'package:unitro/features/ai/screens/ai_screen.dart';
import 'package:unitro/features/favorites/screens/favorites_screen.dart';
import 'package:unitro/features/profile/screens/profile_screen.dart';

class MainNavigationShell extends StatefulWidget {
  const MainNavigationShell({Key? key}) : super(key: key);

  @override
  State<MainNavigationShell> createState() => _MainNavigationShellState();
}

class _MainNavigationShellState extends State<MainNavigationShell> {
  int _currentIndex = 0;

  final List<Widget> _pages = const [
    HomeScreen(),
    FilesScreen(),
    AIScreen(),
    FavoritesScreen(),
    ProfileScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      body: IndexedStack(
        index: _currentIndex,
        children: _pages,
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (index) => setState(() => _currentIndex = index),
        indicatorColor: const Color(0xFFEC4899).withOpacity(0.2),
        backgroundColor: isDark ? const Color(0xFF09090B) : Colors.white,
        elevation: 3,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home_rounded, color: Color(0xFFEC4899)),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.folder_open_outlined),
            selectedIcon: Icon(Icons.folder_rounded, color: Color(0xFFEC4899)),
            label: 'Files',
          ),
          NavigationDestination(
            icon: Icon(Icons.smart_toy_outlined),
            selectedIcon: Icon(Icons.smart_toy_rounded, color: Color(0xFFEC4899)),
            label: 'AI',
          ),
          NavigationDestination(
            icon: Icon(Icons.star_outline_rounded),
            selectedIcon: Icon(Icons.star_rounded, color: Color(0xFFEC4899)),
            label: 'Favorites',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            selectedIcon: Icon(Icons.person_rounded, color: Color(0xFFEC4899)),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
}`;

  const flutterHomeScreenCode = `// lib/features/home/screens/home_screen.dart
import 'package:flutter/material.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                gradient: const LinearGradient(colors: [Color(0xFF7C3AED), Color(0xFFEC4899)]),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Center(
                child: Icon(Icons.auto_awesome, color: Colors.white, size: 18),
              ),
            ),
            const SizedBox(width: 10),
            const Text('UNITRO', style: TextStyle(fontWeight: FontWeight.black)),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => Navigator.pushNamed(context, '/settings'),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAlignment.start,
          children: [
            Text(
              'Welcome to UNITRO',
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
            ),
            const SizedBox(height: 4),
            Text(
              'One App. Every Utility.',
              style: TextStyle(
                color: const Color(0xFFEC4899),
                fontWeight: FontWeight.w600,
                fontSize: 16,
              ),
            ),
            const SizedBox(height: 24),

            // Placeholder Container Card
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(24.0),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF18181B) : const Color(0xFFF4F4F5),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(
                  color: isDark ? const Color(0xFF27272A) : const Color(0xFFE4E4E7),
                ),
              ),
              child: const Column(
                children: [
                  Icon(Icons.widgets_outlined, size: 48, color: Color(0xFF7C3AED)),
                  SizedBox(height: 12),
                  Text(
                    'Features will be available in upcoming steps.',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                    textAlign: TextAlign.center,
                  ),
                  SizedBox(height: 8),
                  Text(
                    'PDF Tools, AI Assistant, File Converters, OCR, and ZIP Utilities are being wired up in clean architecture modules.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Colors.grey, fontSize: 13),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}`;

  const flutterSettingsScreenCode = `// lib/features/settings/screens/settings_screen.dart
import 'package:flutter/material.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Settings', style: TextStyle(fontWeight: FontWeight.bold)),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16.0),
        children: [
          ListTile(
            leading: const Icon(Icons.palette_outlined, color: Color(0xFF7C3AED)),
            title: const Text('Theme'),
            subtitle: Text(isDark ? 'Dark Mode' : 'Light Mode'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {},
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.language_outlined, color: Color(0xFFEC4899)),
            title: const Text('Language'),
            subtitle: const Text('English (US)'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {},
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.info_outline, color: Color(0xFF7C3AED)),
            title: const Text('About'),
            subtitle: const Text('UNITRO v1.0.0 (Build 100)'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {},
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.privacy_tip_outlined, color: Color(0xFFEC4899)),
            title: const Text('Privacy Policy'),
            trailing: const Icon(Icons.open_in_new, size: 18),
            onTap: () {},
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.description_outlined, color: Color(0xFF7C3AED)),
            title: const Text('Terms & Conditions'),
            trailing: const Icon(Icons.open_in_new, size: 18),
            onTap: () {},
          ),
        ],
      ),
    );
  }
}`;

  const handleCopyCode = () => {
    let codeToCopy = flutterMainCode;
    if (activeCodeTab === 'router') codeToCopy = flutterRouterCode;
    if (activeCodeTab === 'shell') codeToCopy = flutterShellCode;
    if (activeCodeTab === 'home') codeToCopy = flutterHomeScreenCode;
    if (activeCodeTab === 'settings') codeToCopy = flutterSettingsScreenCode;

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
              APPLICATION FOUNDATION & CLEAN ARCHITECTURE
            </span>
            <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-bold font-mono">
              MATERIAL 3 NAVIGATION SHELL × ROUTER
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            UNITRO App Foundation & Navigation Shell
          </h1>

          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
            The complete architectural backbone for UNITRO. Features modular clean architecture routing, a 5-tab Material 3 bottom navigation bar (Home, Files, AI, Favorites, Profile), Settings screen, theme engine, and production-ready Flutter code.
          </p>

          {/* Controls Bar */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {/* Theme Mode Toggle */}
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

            {/* Route Selector Selector Bar */}
            <div className="flex items-center space-x-1 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 text-xs text-slate-300 overflow-x-auto">
              <span className="text-slate-400 font-medium px-2">Screen Route:</span>
              <button
                onClick={() => setCurrentRoute('splash')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  currentRoute === 'splash' ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Splash
              </button>
              <button
                onClick={() => setCurrentRoute('onboarding')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  currentRoute === 'onboarding' ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Onboarding
              </button>
              <button
                onClick={() => setCurrentRoute('login')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  currentRoute === 'login' ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Login (Placeholder)
              </button>
              <button
                onClick={() => setCurrentRoute('mainshell')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  currentRoute === 'mainshell' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Main Shell (5-Tabs)
              </button>
              <button
                onClick={() => setCurrentRoute('settings')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  currentRoute === 'settings' ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Settings Screen
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Mobile Device Simulator & Shell Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Col: Interactive Phone Viewport */}
        <div className="lg:col-span-6 flex flex-col items-center">
          {/* Phone Shell */}
          <div className="relative w-full max-w-[360px] h-[720px] rounded-[48px] p-4 bg-slate-900 border-[10px] border-slate-800 shadow-2xl shadow-purple-950/50 flex flex-col justify-between overflow-hidden">
            {/* Phone Speaker Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-b-2xl z-40 flex items-center justify-center space-x-2">
              <div className="w-12 h-1 bg-slate-700 rounded-full" />
              <div className="w-2.5 h-2.5 bg-slate-800 rounded-full border border-slate-700" />
            </div>

            {/* Inner Phone Viewport */}
            <div
              className={`w-full h-full rounded-[36px] overflow-hidden flex flex-col justify-between transition-colors duration-500 relative ${
                themeMode === 'dark' ? 'bg-black text-white' : 'bg-white text-slate-900'
              }`}
            >
              {/* Splash Screen Route */}
              {currentRoute === 'splash' && (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4 animate-fade-in bg-black text-white">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-purple-700 via-purple-900 to-pink-600 p-0.5 shadow-2xl shadow-pink-500/50 flex items-center justify-center animate-bounce">
                    <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center p-3 border border-pink-500/30">
                      <UnitroPinkULogo className="w-14 h-14" />
                    </div>
                  </div>
                  <h1 className="text-3xl font-black tracking-tight">UNITRO</h1>
                  <p className="text-xs text-pink-400 font-bold uppercase tracking-widest">
                    One App. Every Utility.
                  </p>
                  <button
                    onClick={() => setCurrentRoute('onboarding')}
                    className="mt-6 px-4 py-2 rounded-full bg-purple-600 text-white text-xs font-bold"
                  >
                    Proceed to Onboarding →
                  </button>
                </div>
              )}

              {/* Onboarding Route */}
              {currentRoute === 'onboarding' && (
                <div className="w-full h-full flex flex-col justify-between p-6 pt-12 text-center animate-fade-in">
                  <div className="my-auto space-y-4">
                    <div className="w-32 h-32 mx-auto rounded-3xl bg-gradient-to-tr from-purple-700 via-purple-900 to-pink-600 border border-pink-500/40 p-4 flex items-center justify-center shadow-xl shadow-pink-500/30">
                      <UnitroPinkULogo className="w-20 h-20" />
                    </div>
                    <h2 className="text-xl font-black">Welcome to UNITRO</h2>
                    <p className="text-xs text-slate-400 max-w-[220px] mx-auto">
                      Manage documents, AI tools, image utilities, and file conversions from one beautiful app.
                    </p>
                  </div>
                  <button
                    onClick={() => setCurrentRoute('login')}
                    className="w-full py-3 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-xs"
                  >
                    Continue to Login
                  </button>
                </div>
              )}

              {/* Login Placeholder Route */}
              {currentRoute === 'login' && (
                <div className="w-full h-full flex flex-col justify-between p-6 pt-12 text-center animate-fade-in">
                  <div className="my-auto space-y-4 flex flex-col items-center">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 p-0.5 shadow-xl">
                      <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center p-2">
                        <UnitroPinkULogo className="w-10 h-10" />
                      </div>
                    </div>
                    <h2 className="text-xl font-bold">Login Screen Placeholder</h2>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-[220px]">
                      Sign in to securely access your files, AI tools, and productivity workspace.
                    </p>
                    <div className="p-3 bg-purple-950/40 border border-purple-500/30 rounded-2xl text-[11px] text-purple-300">
                      Google Auth will be wired up in later steps.
                    </div>
                  </div>
                  <button
                    onClick={() => setCurrentRoute('mainshell')}
                    className="w-full py-3 rounded-full bg-purple-600 text-white font-bold text-xs"
                  >
                    Bypass to Home Dashboard
                  </button>
                </div>
              )}

              {/* Settings Screen Route */}
              {currentRoute === 'settings' && (
                <div className="w-full h-full flex flex-col justify-between p-6 pt-10 animate-fade-in">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <button
                        onClick={() => setCurrentRoute('mainshell')}
                        className="flex items-center space-x-1 text-xs font-bold text-pink-400"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>
                      <h3 className="font-bold text-sm">Settings</h3>
                      <div className="w-8" />
                    </div>

                    {/* Settings List */}
                    <div className="space-y-2 text-xs">
                      <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          <Moon className="w-4 h-4 text-purple-400" />
                          <div>
                            <h4 className="font-bold text-white">Theme</h4>
                            <p className="text-[10px] text-slate-400">{themeMode === 'dark' ? 'Dark Theme' : 'Light Theme'}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </div>

                      <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          <Globe className="w-4 h-4 text-pink-400" />
                          <div>
                            <h4 className="font-bold text-white">Language</h4>
                            <p className="text-[10px] text-slate-400">English (US)</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </div>

                      <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          <Info className="w-4 h-4 text-purple-400" />
                          <div>
                            <h4 className="font-bold text-white">About UNITRO</h4>
                            <p className="text-[10px] text-slate-400">v1.0.0 (Build 100)</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </div>

                      <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          <Shield className="w-4 h-4 text-pink-400" />
                          <h4 className="font-bold text-white">Privacy Policy</h4>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                      </div>

                      <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          <FileText className="w-4 h-4 text-purple-400" />
                          <h4 className="font-bold text-white">Terms & Conditions</h4>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-500 text-center font-mono">
                    UNITRO Framework Engine • Material 3
                  </p>
                </div>
              )}

              {/* Main Navigation Shell (5-Tabs View) */}
              {currentRoute === 'mainshell' && (
                <div className="w-full h-full flex flex-col justify-between">
                  {/* Top Header Bar */}
                  <div className="pt-8 px-5 pb-3 flex items-center justify-between border-b border-slate-800/60 z-30">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-pink-500 p-0.5 shadow-md flex items-center justify-center p-0.5">
                        <UnitroPinkULogo className="w-full h-full" />
                      </div>
                      <span className="font-black text-sm tracking-wider">UNITRO</span>
                    </div>

                    <button
                      onClick={() => setCurrentRoute('settings')}
                      className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
                      title="Open Settings"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Dynamic Tab Body Viewport */}
                  <div className="flex-1 p-5 overflow-y-auto space-y-4">
                    {/* TAB 1: HOME */}
                    {bottomTab === 'home' && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="space-y-1">
                          <h2 className="text-xl font-black">Welcome to UNITRO</h2>
                          <p className="text-xs font-bold text-pink-400">One App. Every Utility.</p>
                        </div>

                        {/* Placeholder Card */}
                        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 text-center space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 text-purple-400 flex items-center justify-center mx-auto">
                            <Layers className="w-6 h-6" />
                          </div>
                          <h3 className="text-xs font-bold text-white">Features will be available in upcoming steps.</h3>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            PDF Tools, AI Assistant, File Converters, OCR, and ZIP Utilities are being wired up in modular clean architecture features.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* TAB 2: FILES */}
                    {bottomTab === 'files' && (
                      <div className="space-y-4 animate-fade-in text-center my-auto pt-8">
                        <div className="w-16 h-16 rounded-3xl bg-pink-500/20 border border-pink-500/40 text-pink-400 flex items-center justify-center mx-auto">
                          <Folder className="w-8 h-8" />
                        </div>
                        <h2 className="text-lg font-bold text-white">File Workspace Coming Soon</h2>
                        <p className="text-xs text-slate-400 max-w-[220px] mx-auto">
                          Manage, edit, compress, and organize your local and cloud documents in one place.
                        </p>
                      </div>
                    )}

                    {/* TAB 3: AI */}
                    {bottomTab === 'ai' && (
                      <div className="space-y-4 animate-fade-in text-center my-auto pt-8">
                        <div className="w-16 h-16 rounded-3xl bg-purple-600/20 border border-purple-500/40 text-purple-400 flex items-center justify-center mx-auto">
                          <Bot className="w-8 h-8" />
                        </div>
                        <h2 className="text-lg font-bold text-white">AI Workspace Coming Soon</h2>
                        <p className="text-xs text-slate-400 max-w-[220px] mx-auto">
                          Chat with files, summarize PDFs, translate documents, and auto-generate smart notes.
                        </p>
                      </div>
                    )}

                    {/* TAB 4: FAVORITES */}
                    {bottomTab === 'favorites' && (
                      <div className="space-y-4 animate-fade-in text-center my-auto pt-8">
                        <div className="w-16 h-16 rounded-3xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto">
                          <Star className="w-8 h-8" />
                        </div>
                        <h2 className="text-lg font-bold text-white">No Favorite Files</h2>
                        <p className="text-xs text-slate-400 max-w-[220px] mx-auto">
                          Star important files and AI tools to quickly access them from your favorites board.
                        </p>
                      </div>
                    )}

                    {/* TAB 5: PROFILE */}
                    {bottomTab === 'profile' && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="text-center space-y-2 py-4">
                          <div className="w-16 h-16 rounded-full bg-slate-800 border border-slate-700 text-slate-400 flex items-center justify-center mx-auto">
                            <User className="w-8 h-8" />
                          </div>
                          <h2 className="text-base font-bold text-white">Profile Placeholder</h2>
                          <p className="text-xs text-slate-400">User information will appear after Google Login.</p>
                        </div>

                        <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-2xl flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-300">Google Authentication Status</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            Not Connected
                          </span>
                        </div>

                        <button
                          disabled
                          className="w-full py-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-600 font-bold text-xs cursor-not-allowed opacity-60 flex items-center justify-center space-x-2"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Logout (Disabled until Auth)</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Material 3 Bottom Navigation Bar */}
                  <div className="bg-slate-950 border-t border-slate-800 p-2 px-3 flex items-center justify-around z-30">
                    <button
                      onClick={() => setBottomTab('home')}
                      className={`flex flex-col items-center p-1.5 rounded-2xl transition-all ${
                        bottomTab === 'home' ? 'text-pink-400 font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Home className="w-5 h-5" />
                      <span className="text-[10px] mt-0.5">Home</span>
                    </button>

                    <button
                      onClick={() => setBottomTab('files')}
                      className={`flex flex-col items-center p-1.5 rounded-2xl transition-all ${
                        bottomTab === 'files' ? 'text-pink-400 font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Folder className="w-5 h-5" />
                      <span className="text-[10px] mt-0.5">Files</span>
                    </button>

                    <button
                      onClick={() => setBottomTab('ai')}
                      className={`flex flex-col items-center p-1.5 rounded-2xl transition-all ${
                        bottomTab === 'ai' ? 'text-pink-400 font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Bot className="w-5 h-5" />
                      <span className="text-[10px] mt-0.5">AI</span>
                    </button>

                    <button
                      onClick={() => setBottomTab('favorites')}
                      className={`flex flex-col items-center p-1.5 rounded-2xl transition-all ${
                        bottomTab === 'favorites' ? 'text-pink-400 font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Star className="w-5 h-5" />
                      <span className="text-[10px] mt-0.5">Favorites</span>
                    </button>

                    <button
                      onClick={() => setBottomTab('profile')}
                      className={`flex flex-col items-center p-1.5 rounded-2xl transition-all ${
                        bottomTab === 'profile' ? 'text-pink-400 font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <User className="w-5 h-5" />
                      <span className="text-[10px] mt-0.5">Profile</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Feature Architecture & Folder Specifications */}
        <div className="lg:col-span-6 space-y-8">
          {/* Clean Architecture Folder Structure */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <Layers className="w-5 h-5 text-pink-400" />
              <h3 className="text-base font-bold text-white">Feature-Based Clean Architecture Structure</h3>
            </div>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-purple-300 leading-relaxed space-y-1">
              <p>lib/</p>
              <p>├── core/</p>
              <p>│   ├── routing/ (app_router.dart)</p>
              <p>│   └── theme/ (app_theme.dart)</p>
              <p>├── features/</p>
              <p>│   ├── splash/ (screens/splash_screen.dart)</p>
              <p>│   ├── onboarding/ (screens/onboarding_screen.dart)</p>
              <p>│   ├── auth/ (screens/login_screen.dart)</p>
              <p>│   ├── shell/ (screens/main_navigation_shell.dart)</p>
              <p>│   ├── home/ (screens/home_screen.dart)</p>
              <p>│   ├── files/ (screens/files_screen.dart)</p>
              <p>│   ├── ai/ (screens/ai_screen.dart)</p>
              <p>│   ├── favorites/ (screens/favorites_screen.dart)</p>
              <p>│   ├── profile/ (screens/profile_screen.dart)</p>
              <p>│   └── settings/ (screens/settings_screen.dart)</p>
              <p>└── main.dart</p>
            </div>
          </div>

          {/* Navigation Flow Checklist */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <Compass className="w-5 h-5 text-purple-400" />
              <h3 className="text-base font-bold text-white">Route Graph & Screen Specifications</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Route Flow
                </span>
                <p className="text-[11px] text-slate-400">Splash → Onboarding → Login → Home (Main Shell)</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  M3 Bottom Navigation Bar
                </span>
                <p className="text-[11px] text-slate-400">5-Tabs: Home, Files, AI, Favorites, Profile</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Settings Page
                </span>
                <p className="text-[11px] text-slate-400">Theme, Language, About, Privacy Policy, Terms</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Future-Ready
                </span>
                <p className="text-[11px] text-slate-400">Modular placeholders ready for Google Auth integration</p>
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
              <h2 className="text-xl font-bold text-white">Flutter Application Foundation Code</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Production-ready Flutter clean architecture code for application foundation and navigation shell.
            </p>
          </div>

          <button
            onClick={handleCopyCode}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-lg transition-all active:scale-95"
          >
            {copiedCode ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
            <span>{copiedCode ? 'Code Copied!' : 'Copy Flutter Foundation Code'}</span>
          </button>
        </div>

        {/* Code Tabs */}
        <div className="flex space-x-2 border-b border-slate-800 pb-2 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveCodeTab('main')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'main' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            main.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('router')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'router' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            app_router.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('shell')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'shell' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            main_navigation_shell.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('home')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'home' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            home_screen.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('settings')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'settings' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            settings_screen.dart
          </button>
        </div>

        {/* Code Display */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80 overflow-x-auto font-mono text-xs text-pink-200 max-h-96">
          <pre>
            <code>
              {activeCodeTab === 'main' && flutterMainCode}
              {activeCodeTab === 'router' && flutterRouterCode}
              {activeCodeTab === 'shell' && flutterShellCode}
              {activeCodeTab === 'home' && flutterHomeScreenCode}
              {activeCodeTab === 'settings' && flutterSettingsScreenCode}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
};
