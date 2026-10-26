import React, { useState } from 'react';
import { UnitroPinkULogo } from './UnitroPinkULogo';
import {
  Sparkles,
  User,
  Settings,
  Shield,
  Lock,
  Moon,
  Sun,
  Globe,
  Info,
  FileText,
  HelpCircle,
  Star,
  Share2,
  HardDrive,
  Trash2,
  Fingerprint,
  ChevronRight,
  LogOut,
  ExternalLink,
  Code,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Key,
  Layers,
  Smartphone,
  Zap,
  ArrowRight,
  RefreshCw,
  X,
  Sliders,
  ShieldCheck,
  Mail,
  Calendar,
  Database
} from 'lucide-react';

export const SettingsProfileSection: React.FC = () => {
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('dark');
  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'settings' | 'about' | 'privacy' | 'help'>('profile');
  const [activeCodeTab, setActiveCodeTab] = useState<'profile' | 'settings' | 'about' | 'security'>('profile');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [showToast, setShowToast] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 2500);
  };

  // Flutter Clean Architecture Production Code Snippets
  const flutterProfileScreenCode = `// lib/features/profile/screens/profile_screen.dart
import 'package:flutter/material.dart';
import 'package:unitro/features/profile/widgets/account_status_card.dart';
import 'package:unitro/features/profile/widgets/storage_summary_card.dart';
import 'package:unitro/features/profile/widgets/security_teaser_card.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? const Color(0xFF000000) : const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: const Text('Profile & Account', style: TextStyle(fontWeight: FontWeight.black)),
        centerTitle: false,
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
          children: [
            // Profile Avatar Header
            Center(
              child: Column(
                children: [
                  Container(
                    width: 90,
                    height: 90,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      gradient: const LinearGradient(
                        colors: [Color(0xFF7C3AED), Color(0xFFEC4899)],
                      ),
                      padding: const EdgeInsets.all(3),
                    ),
                    child: CircleAvatar(
                      backgroundColor: isDark ? const Color(0xFF18181B) : Colors.white,
                      child: const Icon(Icons.person_rounded, size: 48, color: Color(0xFFEC4899)),
                    ),
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Guest User',
                    style: TextStyle(fontSize: 20, fontWeight: FontWeight.black),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Not Signed In',
                    style: TextStyle(fontSize: 13, color: isDark ? Colors.grey[400] : Colors.grey[600]),
                  ),
                  const SizedBox(height: 2),
                  const Text(
                    'Member Since: --',
                    style: TextStyle(fontSize: 11, color: Colors.grey),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Account Status & Sign In Button
            const AccountStatusCard(),
            const SizedBox(height: 20),

            // Storage Overview Card
            const StorageSummaryCard(),
            const SizedBox(height: 20),

            // Security Options Teaser
            const SecurityTeaserCard(),
            const SizedBox(height: 24),

            // Logout Button (Disabled State)
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: null, // Disabled until authentication
                icon: const Icon(Icons.logout_rounded, size: 18),
                label: const Text('Logout (Sign in required)'),
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                ),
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

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({Key? key}) : super(key: key);

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  String _selectedTheme = 'Dark';

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Settings', style: TextStyle(fontWeight: FontWeight.extrabold)),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16.0),
        children: [
          // APPEARANCE SECTION
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Text('APPEARANCE', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFFEC4899))),
          ),
          ListTile(
            leading: const Icon(Icons.palette_outlined, color: Color(0xFF7C3AED)),
            title: const Text('Theme Mode'),
            subtitle: Text(_selectedTheme),
            trailing: DropdownButton<String>(
              value: _selectedTheme,
              underline: const SizedBox(),
              items: ['Light', 'Dark', 'System'].map((t) => DropdownMenuItem(value: t, child: Text(t))).toList(),
              onChanged: (val) {
                if (val != null) setState(() => _selectedTheme = val);
              },
            ),
          ),
          const Divider(),

          // LANGUAGE SECTION
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Text('PREFERENCES', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFFEC4899))),
          ),
          ListTile(
            leading: const Icon(Icons.language_outlined, color: Color(0xFF7C3AED)),
            title: const Text('Language'),
            subtitle: const Text('English (US)'),
            trailing: const Icon(Icons.lock_outline_rounded, size: 18, color: Colors.grey),
            onTap: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('More languages coming in future updates.')),
              );
            },
          ),
          const Divider(),

          // GENERAL SECTION
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Text('GENERAL', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFFEC4899))),
          ),
          ListTile(
            leading: const Icon(Icons.info_outline_rounded, color: Color(0xFF7C3AED)),
            title: const Text('About UNITRO'),
            subtitle: const Text('v1.0.0 (Build 100)'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => Navigator.pushNamed(context, '/about'),
          ),
          ListTile(
            leading: const Icon(Icons.privacy_tip_outlined, color: Color(0xFFEC4899)),
            title: const Text('Privacy Policy'),
            trailing: const Icon(Icons.open_in_new_rounded, size: 18),
            onTap: () {},
          ),
          ListTile(
            leading: const Icon(Icons.description_outlined, color: Color(0xFF7C3AED)),
            title: const Text('Terms & Conditions'),
            trailing: const Icon(Icons.open_in_new_rounded, size: 18),
            onTap: () {},
          ),
          ListTile(
            leading: const Icon(Icons.help_outline_rounded, color: Color(0xFFEC4899)),
            title: const Text('Help & Support'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {},
          ),
          const Divider(),

          // COMMUNITY SECTION
          ListTile(
            leading: const Icon(Icons.star_rate_rounded, color: Colors.amber),
            title: const Text('Rate UNITRO'),
            onTap: () {},
          ),
          ListTile(
            leading: const Icon(Icons.share_rounded, color: Color(0xFF7C3AED)),
            title: const Text('Share App'),
            onTap: () {},
          ),
        ],
      ),
    );
  }
}`;

  const flutterAboutPageCode = `// lib/features/settings/screens/about_screen.dart
import 'package:flutter/material.dart';

class AboutScreen extends StatelessWidget {
  const AboutScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('About UNITRO')),
      body: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          children: [
            const SizedBox(height: 20),
            Container(
              width: 80,
              height: 80,
              decoration: BoxDecoration(
                gradient: const LinearGradient(colors: [Color(0xFF7C3AED), Color(0xFFEC4899)]),
                borderRadius: BorderRadius.circular(24),
              ),
              child: const Center(
                child: Icon(Icons.auto_awesome, color: Colors.white, size: 40),
              ),
            ),
            const SizedBox(height: 16),
            const Text('UNITRO', style: TextStyle(fontSize: 24, fontWeight: FontWeight.black)),
            const Text('One App. Every Utility.', style: TextStyle(color: Color(0xFFEC4899), fontWeight: FontWeight.bold)),
            const SizedBox(height: 24),
            const Text(
              'UNITRO is an AI-powered all-in-one utility platform combining PDF tools, AI workspace, file conversion, OCR scanning, ZIP compression, and document editing into one unified flagship application.',
              textAlign: TextAlign.center,
              style: TextStyle(height: 1.5, color: Colors.grey),
            ),
            const Spacer(),
            const Text('Version 1.0.0 (Build 100)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
            const Text('© 2026 UNITRO AI Inc. All rights reserved.', style: TextStyle(fontSize: 10, color: Colors.grey)),
            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }
}`;

  const flutterSecurityCode = `// lib/features/profile/widgets/security_teaser_card.dart
import 'package:flutter/material.dart';

class SecurityTeaserCard extends StatelessWidget {
  const SecurityTeaserCard({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF18181B) : Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: isDark ? const Color(0xFF27272A) : const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAlignment.start,
        children: [
          Row(
            children: const [
              Icon(Icons.shield_rounded, color: Color(0xFF7C3AED), size: 20),
              SizedBox(width: 8),
              Text('Security & Biometrics', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
            ],
          ),
          const SizedBox(height: 12),
          _buildSecurityRow('App Lock', 'Fingerprint / PIN', isDark),
          _buildSecurityRow('Face Unlock', 'Biometric Authentication', isDark),
          _buildSecurityRow('Secure Folder', 'AES-256 Encrypted Vault', isDark),
        ],
      ),
    );
  }

  Widget _buildSecurityRow(String title, String subtitle, bool isDark) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6.0),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAlignment.start,
            children: [
              Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
              Text(subtitle, style: const TextStyle(color: Colors.grey, fontSize: 10)),
            ],
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, py: 4),
            decoration: BoxDecoration(
              color: const Color(0xFFEC4899).withOpacity(0.12),
              borderRadius: BorderRadius.circular(10),
            ),
            child: const Text('Coming Soon', style: TextStyle(color: Color(0xFFEC4899), fontSize: 10, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }
}`;

  const handleCopyCode = () => {
    let codeToCopy = flutterProfileScreenCode;
    if (activeCodeTab === 'settings') codeToCopy = flutterSettingsScreenCode;
    if (activeCodeTab === 'about') codeToCopy = flutterAboutPageCode;
    if (activeCodeTab === 'security') codeToCopy = flutterSecurityCode;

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
              PROFILE & SETTINGS MODULE
            </span>
            <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-bold font-mono">
              MATERIAL 3 PREFERENCES & GOOGLE AUTH PREPARATION
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            UNITRO Settings & Profile Architecture
          </h1>

          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
            A flagship Material 3 Profile and Settings experience designed for UNITRO. Features Google account status cards, theme mode switching, language selector, security vaults preview, storage breakdowns, legal terms, and production Flutter clean architecture code.
          </p>

          {/* Interactive Controls Bar */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {/* Theme Mode Selector */}
            <div className="flex items-center space-x-1.5 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 text-xs text-slate-300">
              <span className="text-slate-400 font-medium px-2">Preview Theme:</span>
              <button
                onClick={() => setThemeMode('dark')}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-xl font-bold transition-all ${
                  themeMode === 'dark'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-900/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </button>
              <button
                onClick={() => setThemeMode('light')}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-xl font-bold transition-all ${
                  themeMode === 'light'
                    ? 'bg-pink-500 text-white shadow-md shadow-pink-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </button>
            </div>

            {/* Sub-Page Navigation Buttons */}
            <div className="flex items-center space-x-1 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 text-xs text-slate-300 overflow-x-auto">
              <span className="text-slate-400 font-medium px-2">Sub-Screen:</span>
              <button
                onClick={() => setActiveSubTab('profile')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeSubTab === 'profile' ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Profile Card
              </button>
              <button
                onClick={() => setActiveSubTab('settings')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeSubTab === 'settings' ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Settings List
              </button>
              <button
                onClick={() => setActiveSubTab('about')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeSubTab === 'about' ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                About App
              </button>
              <button
                onClick={() => setActiveSubTab('privacy')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeSubTab === 'privacy' ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Privacy & Terms
              </button>
              <button
                onClick={() => setActiveSubTab('help')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeSubTab === 'help' ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Help & Support
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Interactive Mobile Viewport Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Col: Live Mobile Device Frame */}
        <div className="lg:col-span-6 flex flex-col items-center">
          {/* Toast Notification Container */}
          {showToast && (
            <div className="fixed top-4 sm:top-5 left-1/2 -translate-x-1/2 z-50 px-5 sm:px-6 py-3 sm:py-3.5 rounded-2xl bg-slate-900/95 border border-pink-500/60 text-white shadow-2xl shadow-pink-950/50 flex items-center space-x-3 max-w-[92%] sm:max-w-md w-auto animate-in fade-in slide-in-from-top-3 duration-200 backdrop-blur-xl pointer-events-auto select-none">
              <div className="w-7 h-7 rounded-xl bg-pink-500/15 border border-pink-500/30 flex items-center justify-center shrink-0">
                <Info className="w-4 h-4 text-pink-400" />
              </div>
              <span className="truncate leading-snug tracking-tight text-slate-100 font-semibold text-xs sm:text-sm">
                {showToast}
              </span>
            </div>
          )}

          {/* Phone Frame */}
          <div className="relative w-full max-w-[380px] h-[780px] rounded-[52px] p-4 bg-slate-900 border-[10px] border-slate-800 shadow-2xl shadow-purple-950/60 flex flex-col justify-between overflow-hidden">
            {/* Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-b-2xl z-40 flex items-center justify-center space-x-2">
              <div className="w-12 h-1 bg-slate-700 rounded-full" />
              <div className="w-2.5 h-2.5 bg-slate-800 rounded-full border border-slate-700" />
            </div>

            {/* Inner Phone Viewport */}
            <div
              className={`w-full h-full rounded-[38px] overflow-hidden flex flex-col justify-between transition-colors duration-500 relative ${
                themeMode === 'dark' ? 'bg-black text-white' : 'bg-slate-50 text-slate-900'
              }`}
            >
              {/* VIEW 1: PROFILE PAGE */}
              {activeSubTab === 'profile' && (
                <div className="w-full h-full flex flex-col justify-between p-5 pt-10 overflow-y-auto space-y-6 no-scrollbar">
                  {/* Top Bar Header */}
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                    <h3 className="font-extrabold text-sm tracking-tight">Profile & Account</h3>
                    <button
                      onClick={() => setActiveSubTab('settings')}
                      className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Profile Avatar Header Card */}
                  <div className="text-center space-y-3">
                    <div className="relative inline-block">
                      <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-purple-600 to-pink-500 p-1 shadow-xl shadow-pink-950/40 mx-auto">
                        <div className={`w-full h-full rounded-full flex items-center justify-center ${
                          themeMode === 'dark' ? 'bg-slate-950' : 'bg-white'
                        }`}>
                          <User className="w-12 h-12 text-pink-400" />
                        </div>
                      </div>
                      <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-slate-500 border-2 border-black" />
                    </div>

                    <div>
                      <h2 className="text-xl font-black">Guest User</h2>
                      <p className="text-xs text-slate-400 font-mono">Not Signed In</p>
                      <span className="text-[10px] text-slate-500 font-mono mt-1 inline-block">Member Since: --</span>
                    </div>
                  </div>

                  {/* Account Status & Connect Button */}
                  <div className={`p-4 rounded-3xl border space-y-3 ${
                    themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Shield className="w-4 h-4 text-purple-400" />
                        <span className="font-bold text-xs">Google Account</span>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        Not Connected
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Sign in with Google to sync your files, unlock unlimited AI utilities, and backup settings.
                    </p>

                    <button
                      onClick={() => triggerToast("Navigating to Google Auth Login screen...")}
                      className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md active:scale-95 transition-all"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                        <path fill="#ffffff" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                        <path fill="#ffffff" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.28v3.15C3.25 21.3 7.31 24 12 24z" />
                        <path fill="#ffffff" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.28C.46 8.2.002 10.04.002 12s.46 3.8 1.28 5.42l4-3.15z" />
                        <path fill="#ffffff" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.58l4 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                      </svg>
                      <span>Continue with Google</span>
                    </button>
                  </div>

                  {/* Storage Breakdown Card */}
                  <div className={`p-4 rounded-3xl border space-y-3 ${
                    themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <HardDrive className="w-4 h-4 text-pink-400" />
                        <span className="font-bold text-xs">Storage Breakdown</span>
                      </div>
                      <span className="text-[10px] font-mono text-pink-400 font-bold">4.2 GB / 15 GB</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div className="p-2 bg-slate-950 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Recent Files</span>
                        <span className="font-bold text-white font-mono">1.8 GB</span>
                      </div>
                      <div className="p-2 bg-slate-950 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block">Cache Size</span>
                        <span className="font-bold text-white font-mono">142 MB</span>
                      </div>
                    </div>
                  </div>

                  {/* Security & Vault Options Card */}
                  <div className={`p-4 rounded-3xl border space-y-2.5 ${
                    themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}>
                    <div className="flex items-center space-x-2 mb-1">
                      <Lock className="w-4 h-4 text-purple-400" />
                      <span className="font-bold text-xs">Security & Vault</span>
                    </div>

                    {[
                      { name: 'App Lock (PIN/Pass)', desc: 'Fingerprint & PIN security' },
                      { name: 'Biometric Face Unlock', desc: 'Hardware facial recognition' },
                      { name: 'Encrypted Secure Folder', desc: 'AES-256 vault storage' }
                    ].map((sec, idx) => (
                      <div key={idx} className="flex items-center justify-between py-1 border-b border-slate-800/60 last:border-0">
                        <div>
                          <h5 className="font-bold text-xs">{sec.name}</h5>
                          <p className="text-[9px] text-slate-400">{sec.desc}</p>
                        </div>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/30">
                          Coming Soon
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Disabled Logout Button */}
                  <button
                    disabled
                    onClick={() => triggerToast("Sign in with Google to enable logout.")}
                    className="w-full py-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs flex items-center justify-center space-x-2 cursor-not-allowed opacity-60"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout (Sign in required)</span>
                  </button>
                </div>
              )}

              {/* VIEW 2: SETTINGS LIST */}
              {activeSubTab === 'settings' && (
                <div className="w-full h-full flex flex-col justify-between p-5 pt-10 overflow-y-auto space-y-4 no-scrollbar">
                  <div className={`flex items-center justify-between border-b pb-3 ${
                    themeMode === 'dark' ? 'border-slate-800' : 'border-slate-200'
                  }`}>
                    <h3 className="font-extrabold text-sm tracking-tight">App Settings</h3>
                    <button
                      onClick={() => setActiveSubTab('profile')}
                      className="text-xs font-bold text-orange-500 hover:text-orange-600 cursor-pointer"
                    >
                      Profile
                    </button>
                  </div>

                  {/* Appearance Group */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-extrabold text-pink-500 uppercase tracking-wider flex items-center space-x-1">
                      <Sun className="w-3.5 h-3.5 text-pink-500" />
                      <span>Appearance</span>
                    </span>
                    <div className={`p-3.5 rounded-2xl border transition-all ${
                      themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2.5">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                            themeMode === 'dark' ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-500/10 text-purple-600'
                          }`}>
                            {themeMode === 'dark' ? (
                              <Moon className="w-4 h-4" />
                            ) : (
                              <Sun className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-extrabold text-xs">Theme Mode</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Light / Dark</p>
                          </div>
                        </div>
                      </div>

                      {/* Interactive Segmented Switcher (2 options only) */}
                      <div className={`grid grid-cols-2 gap-1 p-1 rounded-xl border ${
                        themeMode === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
                      }`}>
                        <button
                          type="button"
                          onClick={() => setThemeMode('light')}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                            themeMode === 'light'
                              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Sun className="w-3.5 h-3.5" />
                          <span>Light</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setThemeMode('dark')}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer ${
                            themeMode === 'dark'
                              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Moon className="w-3.5 h-3.5" />
                          <span>Dark</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Preferences Group */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-extrabold text-orange-500 uppercase tracking-wider flex items-center space-x-1">
                      <Globe className="w-3.5 h-3.5 text-orange-500" />
                      <span>Preferences</span>
                    </span>
                    <div className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                      themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                    }`}>
                      <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-xs">Language</h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">English (US)</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                        Default
                      </span>
                    </div>
                  </div>

                  {/* General Group */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-extrabold text-orange-500 uppercase tracking-wider flex items-center space-x-1">
                      <Layers className="w-3.5 h-3.5 text-orange-500" />
                      <span>General</span>
                    </span>
                    <div className={`p-2 rounded-2xl border divide-y transition-all ${
                      themeMode === 'dark'
                        ? 'bg-slate-900/90 border-slate-800 divide-slate-800'
                        : 'bg-white border-slate-200 divide-slate-100 shadow-sm'
                    }`}>
                      <div
                        onClick={() => setActiveSubTab('about')}
                        className="flex items-center justify-between cursor-pointer p-2 rounded-xl hover:bg-orange-500/5 transition-all group"
                      >
                        <div className="flex items-center space-x-2.5">
                          <div className="w-7 h-7 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                            <Info className="w-3.5 h-3.5" />
                          </div>
                          <span className="font-extrabold text-xs group-hover:text-orange-500 transition-colors">About UNITRO</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500 transition-colors" />
                      </div>

                      <div
                        onClick={() => setActiveSubTab('privacy')}
                        className="flex items-center justify-between cursor-pointer p-2 rounded-xl hover:bg-orange-500/5 transition-all group"
                      >
                        <div className="flex items-center space-x-2.5">
                          <div className="w-7 h-7 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </div>
                          <span className="font-extrabold text-xs group-hover:text-orange-500 transition-colors">Privacy Policy</span>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-orange-500 transition-colors" />
                      </div>

                      <div
                        onClick={() => setActiveSubTab('privacy')}
                        className="flex items-center justify-between cursor-pointer p-2 rounded-xl hover:bg-orange-500/5 transition-all group"
                      >
                        <div className="flex items-center space-x-2.5">
                          <div className="w-7 h-7 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                            <FileText className="w-3.5 h-3.5" />
                          </div>
                          <span className="font-extrabold text-xs group-hover:text-orange-500 transition-colors">Terms & Conditions</span>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-orange-500 transition-colors" />
                      </div>

                      <div
                        onClick={() => setActiveSubTab('help')}
                        className="flex items-center justify-between cursor-pointer p-2 rounded-xl hover:bg-orange-500/5 transition-all group"
                      >
                        <div className="flex items-center space-x-2.5">
                          <div className="w-7 h-7 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                            <HelpCircle className="w-3.5 h-3.5" />
                          </div>
                          <span className="font-extrabold text-xs group-hover:text-orange-500 transition-colors">Help & Support</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500 transition-colors" />
                      </div>
                    </div>
                  </div>

                  {/* Community & Share */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-extrabold text-orange-500 uppercase tracking-wider flex items-center space-x-1">
                      <Star className="w-3.5 h-3.5 text-orange-500" />
                      <span>Community</span>
                    </span>
                    <div className={`p-2 rounded-2xl border divide-y transition-all ${
                      themeMode === 'dark'
                        ? 'bg-slate-900/90 border-slate-800 divide-slate-800'
                        : 'bg-white border-slate-200 divide-slate-100 shadow-sm'
                    }`}>
                      <div
                        onClick={() => triggerToast("Thank you for rating UNITRO 5 stars!")}
                        className="flex items-center justify-between cursor-pointer p-2 rounded-xl hover:bg-orange-500/5 transition-all group"
                      >
                        <div className="flex items-center space-x-2.5">
                          <div className="w-7 h-7 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                            <Star className="w-3.5 h-3.5 text-orange-500" />
                          </div>
                          <span className="font-extrabold text-xs group-hover:text-orange-500 transition-colors">Rate UNITRO</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500 transition-colors" />
                      </div>

                      <div
                        onClick={() => triggerToast("Sharing link copied to clipboard.")}
                        className="flex items-center justify-between cursor-pointer p-2 rounded-xl hover:bg-orange-500/5 transition-all group"
                      >
                        <div className="flex items-center space-x-2.5">
                          <div className="w-7 h-7 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                            <Share2 className="w-3.5 h-3.5 text-orange-500" />
                          </div>
                          <span className="font-extrabold text-xs group-hover:text-orange-500 transition-colors">Share App</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-500 transition-colors" />
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 text-center font-mono py-2">
                    UNITRO v1.0.0 (Build 100)
                  </p>
                </div>
              )}

              {/* VIEW 3: ABOUT PAGE */}
              {activeSubTab === 'about' && (
                <div className="w-full h-full flex flex-col justify-between p-6 pt-10 text-center animate-fade-in">
                  <div className="space-y-4 my-auto">
                    {/* Exact Attached UNITRO Logo */}
                    <div className="relative inline-block">
                      <UnitroPinkULogo className="w-20 h-20 shadow-xl shadow-pink-500/20 mx-auto" />
                    </div>

                    <div>
                      <h2 className="text-2xl font-black">UNITRO</h2>
                      <p className="text-xs font-extrabold text-orange-500 uppercase tracking-widest">One App. Every Utility.</p>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-[240px] mx-auto">
                      UNITRO is an AI-powered all-in-one utility platform combining PDF tools, AI assistant, file conversion, OCR scanning, and ZIP utilities into one flagship mobile workspace.
                    </p>
                  </div>

                  <button
                    onClick={() => setActiveSubTab('settings')}
                    className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md shadow-orange-500/20 active:scale-95 transition-all cursor-pointer"
                  >
                    Back to Settings
                  </button>
                </div>
              )}

              {/* VIEW 4: PRIVACY POLICY & TERMS */}
              {activeSubTab === 'privacy' && (
                <div className="w-full h-full flex flex-col justify-between p-5 pt-10 animate-fade-in">
                  <div className="space-y-3 overflow-y-auto no-scrollbar">
                    <h3 className="font-extrabold text-sm">Privacy Policy & Terms</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      UNITRO values user privacy. All file conversions and document processing occur locally on device or via secure encrypted backend endpoints. We never store passwords or sell personal data.
                    </p>

                    <div className={`p-3.5 rounded-2xl border space-y-1 text-[11px] ${
                      themeMode === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-orange-50/60 border-orange-100 text-slate-700'
                    }`}>
                      <h5 className="font-bold text-orange-500">Google OAuth 2.0 Policy</h5>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Authentication tokens are stored in encrypted system keychain storage and exclusively used for session verification.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveSubTab('settings')}
                    className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md shadow-orange-500/20 active:scale-95 transition-all cursor-pointer mt-4"
                  >
                    Back to Settings
                  </button>
                </div>
              )}

              {/* VIEW 5: HELP & SUPPORT */}
              {activeSubTab === 'help' && (
                <div className="w-full h-full flex flex-col justify-between p-5 pt-10 animate-fade-in">
                  <div className="space-y-3">
                    <h3 className="font-extrabold text-sm">Help & Support</h3>
                    <div className="space-y-2 text-xs">
                      <div className={`p-3.5 rounded-2xl border ${
                        themeMode === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-orange-50/60 border-orange-100'
                      }`}>
                        <h5 className="font-bold text-orange-500">How do I convert PDFs?</h5>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Tap on any Quick Action card from the Home Dashboard or Files tab.</p>
                      </div>
                      <div className={`p-3.5 rounded-2xl border ${
                        themeMode === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-orange-50/60 border-orange-100'
                      }`}>
                        <h5 className="font-bold text-orange-500">Is Google Auth required?</h5>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Guest mode allows basic file viewing. Google Auth unlocks cloud backup and AI tools.</p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveSubTab('settings')}
                    className="w-full py-3 rounded-2xl bg-purple-600 text-white font-bold text-xs"
                  >
                    Back to Settings
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Architectural Specs & Flutter Code Overview */}
        <div className="lg:col-span-6 space-y-8">
          {/* Module Capabilities Matrix */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-pink-400" />
              <h3 className="text-base font-bold text-white">Settings & Profile Module Specifications</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300">Guest User Profile</span>
                <p className="text-[11px] text-slate-400">Default avatar, "Guest User" name, and "Not Connected" status badge.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300">Google Auth Hook</span>
                <p className="text-[11px] text-slate-400">"Continue with Google" button ready for Firebase Auth wiring.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300">Theme Switcher</span>
                <p className="text-[11px] text-slate-400">Full support for Light, Dark, and System Theme modes.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300">Security Vault Teaser</span>
                <p className="text-[11px] text-slate-400">App Lock, Fingerprint, Face Unlock, and Encrypted Folder cards.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300">Storage Breakdown</span>
                <p className="text-[11px] text-slate-400">Visual progress meter detailing recent files, cache, and free space.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300">Legal & Support</span>
                <p className="text-[11px] text-slate-400">About UNITRO, Privacy Policy, Terms & Conditions, and Help screens.</p>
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
              <h2 className="text-xl font-bold text-white">Flutter Settings & Profile Code</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Production-ready Flutter clean architecture code for Profile, Settings, About, and Security.
            </p>
          </div>

          <button
            onClick={handleCopyCode}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-lg transition-all active:scale-95"
          >
            {copiedCode ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
            <span>{copiedCode ? 'Code Copied!' : 'Copy Flutter Settings Code'}</span>
          </button>
        </div>

        {/* Code Tabs */}
        <div className="flex space-x-2 border-b border-slate-800 pb-2 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveCodeTab('profile')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'profile' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            profile_screen.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('settings')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'settings' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            settings_screen.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('about')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'about' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            about_screen.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('security')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'security' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            security_teaser_card.dart
          </button>
        </div>

        {/* Code Display */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80 overflow-x-auto font-mono text-xs text-pink-200 max-h-96">
          <pre>
            <code>
              {activeCodeTab === 'profile' && flutterProfileScreenCode}
              {activeCodeTab === 'settings' && flutterSettingsScreenCode}
              {activeCodeTab === 'about' && flutterAboutPageCode}
              {activeCodeTab === 'security' && flutterSecurityCode}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
};
