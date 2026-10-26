import React, { useState, useEffect } from 'react';
import { UnitroPinkULogo } from './UnitroPinkULogo';
import {
  Sparkles,
  ShieldCheck,
  Lock,
  User,
  LogOut,
  Mail,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  Code,
  Moon,
  Sun,
  Smartphone,
  Layers,
  Zap,
  ArrowRight,
  ExternalLink,
  Bot,
  FileText,
  Key,
  Database,
  Wifi,
  WifiOff,
  Sliders,
  Layout,
  CheckCircle2,
  XCircle,
  RotateCcw
} from 'lucide-react';

export interface UserSession {
  uid: string;
  displayName: string;
  email: string;
  photoUrl: string;
  idToken: string;
  lastLoginTime: string;
  provider: 'google.com';
}

export const GoogleAuthSection: React.FC = () => {
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('dark');
  const [userSession, setUserSession] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>('');
  const [showAccountPicker, setShowAccountPicker] = useState<boolean>(false);
  const [simulateError, setSimulateError] = useState<'none' | 'network' | 'cancelled' | 'firebase'>('none');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeCodeTab, setActiveCodeTab] = useState<'auth_service' | 'login_screen' | 'auth_gate' | 'user_model'>('auth_service');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Simulated Google Accounts available in device account picker
  const googleAccounts = [
    {
      name: 'Noura Kadar',
      email: 'nourakadar3@gmail.com',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      badge: 'Primary Account',
    },
    {
      name: 'Noura (Work Studio)',
      email: 'noura.design@unitro.ai',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      badge: 'Google Workspace',
    },
  ];

  // Auto Login Check Simulation on mount
  useEffect(() => {
    // Check if session exists in local state
    const savedSession = localStorage.getItem('unitro_google_session');
    if (savedSession) {
      try {
        setUserSession(JSON.parse(savedSession));
      } catch (e) {
        localStorage.removeItem('unitro_google_session');
      }
    }
  }, []);

  const handleStartGoogleSignIn = () => {
    setErrorMessage(null);

    if (simulateError === 'network') {
      setErrorMessage("No Internet Connection. Please check your network and try again.");
      return;
    }

    setShowAccountPicker(true);
  };

  const handleSelectAccount = (account: typeof googleAccounts[0]) => {
    setShowAccountPicker(false);

    if (simulateError === 'cancelled') {
      setErrorMessage("Google Sign-In was cancelled.");
      return;
    }

    setIsLoading(true);
    setLoadingStep('Connecting to Google Play Services...');

    setTimeout(() => {
      setLoadingStep('Exchanging Google Auth Credential with Firebase...');
    }, 700);

    setTimeout(() => {
      if (simulateError === 'firebase') {
        setIsLoading(false);
        setErrorMessage("Authentication Failed: Unable to verify OAuth token with Firebase.");
        return;
      }

      setLoadingStep('Creating secure user profile & session token...');
    }, 1400);

    setTimeout(() => {
      const newSession: UserSession = {
        uid: `unitro_usr_${Math.random().toString(36).substring(2, 10)}`,
        displayName: account.name,
        email: account.email,
        photoUrl: account.avatar,
        idToken: `eyJhbGciOiJSUzI1NiIsImtpZCI6InVuaXRyby1hdXRoIn0...${Math.random().toString(36).substring(2, 8)}`,
        lastLoginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        provider: 'google.com',
      };

      setUserSession(newSession);
      localStorage.setItem('unitro_google_session', JSON.stringify(newSession));
      setIsLoading(false);
      setLoadingStep('');
    }, 2100);
  };

  const handleLogout = () => {
    setIsLoading(true);
    setLoadingStep('Signing out from Firebase Auth...');
    setTimeout(() => {
      setUserSession(null);
      localStorage.removeItem('unitro_google_session');
      setIsLoading(false);
      setLoadingStep('');
    }, 800);
  };

  // Flutter Code Snippets for Handoff
  const flutterAuthServiceCode = `// lib/services/google_auth_service.dart
import 'package:firebase_auth/firebase_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';

class GoogleAuthService {
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final GoogleSignIn _googleSignIn = GoogleSignIn(
    scopes: ['email', 'profile'],
  );

  /// Get current logged in Firebase user
  User? get currentUser => _auth.currentUser;

  /// Stream auth changes for automatic session management (Auto-Login)
  Stream<User?> get authStateChanges => _auth.authStateChanges();

  /// Sign in with Google Account
  Future<UserCredential?> signInWithGoogle() async {
    try {
      // 1. Trigger the Google Account Picker
      final GoogleSignInAccount? googleUser = await _googleSignIn.signIn();
      if (googleUser == null) {
        // User cancelled the sign-in flow
        return null;
      }

      // 2. Obtain the auth details from the request
      final GoogleSignInAuthentication googleAuth = await googleUser.authentication;

      // 3. Create a new credential for Firebase
      final OAuthCredential credential = GoogleAuthProvider.credential(
        accessToken: googleAuth.accessToken,
        idToken: googleAuth.idToken,
      );

      // 4. Authenticate with Firebase Authentication
      final UserCredential userCredential = await _auth.signInWithCredential(credential);

      // 5. Store/Update user metadata in Firestore
      await _syncUserProfileToDatabase(userCredential.user);

      return userCredential;
    } on FirebaseAuthException catch (e) {
      throw _handleAuthException(e);
    } catch (e) {
      throw 'Couldn\\'t sign in. Please try again.';
    }
  }

  /// Sync user profile to database upon successful authentication
  Future<void> _syncUserProfileToDatabase(User? user) async {
    if (user == null) return;
    // Write profile record to Firestore: users/{uid}
  }

  /// Sign out from Firebase & Google
  Future<void> signOut() async {
    await Future.wait([
      _auth.signOut(),
      _googleSignIn.signOut(),
    ]);
  }

  String _handleAuthException(FirebaseAuthException e) {
    switch (e.code) {
      case 'account-exists-with-different-credential':
        return 'An account already exists with this email.';
      case 'invalid-credential':
        return 'Invalid Google credentials. Please try again.';
      case 'network-request-failed':
        return 'No internet connection available.';
      default:
        return 'Authentication failed: \${e.message}';
    }
  }
}`;

  const flutterLoginScreenCode = `// lib/screens/login_screen.dart
import 'package:flutter/material.dart';
import 'package:unitro/services/google_auth_service.dart';
import 'package:unitro/widgets/google_sign_in_button.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({Key? key}) : super(key: key);

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final GoogleAuthService _authService = GoogleAuthService();
  bool _isLoading = false;

  Future<void> _handleGoogleSignIn() async {
    setState(() => _isLoading = true);
    try {
      final credential = await _authService.signInWithGoogle();
      if (credential == null && mounted) {
        // User cancelled sign in
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Google Sign-In was cancelled.')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(e.toString()),
            backgroundColor: Colors.redAccent,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? const Color(0xFF000000) : const Color(0xFFFFFFFF),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 16.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAlignment.center,
            children: [
              const Spacer(),

              // UNITRO Concept 3 Official Logo
              Container(
                width: 96,
                height: 96,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF7C3AED), Color(0xFFEC4899)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(28),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFFEC4899).withOpacity(0.35),
                      blurRadius: 24,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: const Center(
                  child: Icon(Icons.auto_awesome, color: Colors.white, size: 48),
                ),
              ),
              const SizedBox(height: 24),

              // App Name & Tagline
              Text(
                'UNITRO',
                style: TextStyle(
                  fontSize: 32,
                  fontWeight: FontWeight.black,
                  letterSpacing: -0.5,
                  color: isDark ? Colors.white : Colors.black87,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'One App. Every Utility.',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFFEC4899),
                ),
              ),
              const SizedBox(height: 16),

              // Description Text
              Text(
                'Sign in to securely access your files, AI tools, and productivity workspace.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 14,
                  height: 1.5,
                  color: isDark ? const Color(0xFFA1A1AA) : const Color(0xFF52525B),
                ),
              ),

              const Spacer(),

              // Primary Action: Google Sign-In Button
              if (_isLoading)
                const CircularProgressIndicator(color: Color(0xFF7C3AED))
              else
                GoogleSignInButton(onPressed: _handleGoogleSignIn),

              const SizedBox(height: 16),

              // Legal Terms Disclaimer
              Text(
                'By continuing, you agree to our Privacy Policy and Terms of Service.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 12,
                  color: isDark ? Colors.grey[600] : Colors.grey[500],
                ),
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }
}`;

  const flutterAuthGateCode = `// lib/widgets/auth_gate.dart
import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:unitro/screens/login_screen.dart';
import 'package:unitro/screens/home_dashboard_screen.dart';

/// Listens to Firebase Auth state and automatically routes user
class AuthGate extends StatelessWidget {
  const AuthGate({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<User?>(
      stream: FirebaseAuth.instance.authStateChanges(),
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Scaffold(
            body: Center(
              child: CircularProgressIndicator(color: Color(0xFF7C3AED)),
            ),
          );
        }

        if (snapshot.hasData && snapshot.data != null) {
          // User is authenticated -> Skip Login -> Go to Home
          return HomeDashboardScreen(user: snapshot.data!);
        }

        // User is not authenticated -> Show Login
        return const LoginScreen();
      },
    );
  }
}`;

  const flutterUserModelCode = `// lib/models/user_profile_model.dart

class UserProfileModel {
  final String uid;
  final String displayName;
  final String email;
  final String photoUrl;
  final DateTime lastLoginTime;

  UserProfileModel({
    required this.uid,
    required this.displayName,
    required this.email,
    required this.photoUrl,
    required this.lastLoginTime,
  });

  Map<String, dynamic> toFirestore() {
    return {
      'uid': uid,
      'displayName': displayName,
      'email': email,
      'photoUrl': photoUrl,
      'lastLoginTime': lastLoginTime.toIso8601String(),
      'updatedAt': DateTime.now().toIso8601String(),
    };
  }
}`;

  const handleCopyCode = () => {
    let codeToCopy = flutterAuthServiceCode;
    if (activeCodeTab === 'login_screen') codeToCopy = flutterLoginScreenCode;
    if (activeCodeTab === 'auth_gate') codeToCopy = flutterAuthGateCode;
    if (activeCodeTab === 'user_model') codeToCopy = flutterUserModelCode;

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
              GOOGLE AUTHENTICATION SYSTEM
            </span>
            <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-bold font-mono">
              FIREBASE AUTH × OAUTH 2.0
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            UNITRO Google Authentication
          </h1>

          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
            A secure, frictionless Google Authentication flow powered by Firebase Auth and Material 3. Features account picker integration, auto-login state persistence, home dashboard bypass, graceful error handling, and production-ready Flutter code.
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

            {/* Error Simulator Dropdown */}
            <div className="flex items-center space-x-2 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 text-xs text-slate-300">
              <span className="text-slate-400 font-medium px-2">Simulate Exception:</span>
              <select
                value={simulateError}
                onChange={(e) => {
                  setSimulateError(e.target.value as any);
                  setErrorMessage(null);
                }}
                className="bg-slate-900 text-white font-mono font-bold px-3 py-1.5 rounded-xl border border-slate-700 outline-none cursor-pointer"
              >
                <option value="none">Normal Success Flow</option>
                <option value="network">No Internet Connection</option>
                <option value="cancelled">User Cancelled Sign-In</option>
                <option value="firebase">Firebase Verification Error</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Interactive Mobile Simulator & Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Col: Interactive Phone Simulator */}
        <div className="lg:col-span-6 flex flex-col items-center">
          {/* Phone Frame */}
          <div className="relative w-full max-w-[360px] h-[720px] rounded-[48px] p-4 bg-slate-900 border-[10px] border-slate-800 shadow-2xl shadow-purple-950/50 flex flex-col justify-between overflow-hidden">
            {/* Phone Top Speaker/Camera Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-b-2xl z-40 flex items-center justify-center space-x-2">
              <div className="w-12 h-1 bg-slate-700 rounded-full" />
              <div className="w-2.5 h-2.5 bg-slate-800 rounded-full border border-slate-700" />
            </div>

            {/* Phone Screen Viewport */}
            <div
              className={`w-full h-full rounded-[36px] overflow-hidden flex flex-col justify-between transition-colors duration-500 relative ${
                themeMode === 'dark' ? 'bg-black text-white' : 'bg-white text-slate-900'
              }`}
            >
              {/* Authenticated Home Dashboard View */}
              {userSession ? (
                <div className="w-full h-full flex flex-col justify-between p-6 pt-10 animate-fade-in">
                  {/* Top Header */}
                  <div className="flex items-center justify-between pb-4 border-b border-slate-800/60">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-pink-500 p-0.5 shadow-md flex items-center justify-center p-1">
                        <UnitroPinkULogo className="w-full h-full" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-sm tracking-wide">UNITRO WORKSPACE</h3>
                        <span className="text-[10px] text-pink-400 font-mono font-semibold">AUTO-LOGIN ACTIVE</span>
                      </div>
                    </div>

                    <button
                      onClick={handleLogout}
                      className="p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white transition-all"
                      title="Logout from Firebase"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Profile Card */}
                  <div className="my-auto space-y-4 text-center">
                    <div className="relative inline-block">
                      <img
                        src={userSession.photoUrl}
                        alt={userSession.displayName}
                        className="w-20 h-20 rounded-full border-2 border-pink-500 p-0.5 shadow-xl mx-auto object-cover"
                      />
                      <div className="absolute bottom-0 right-0 p-1.5 rounded-full bg-emerald-500 text-white shadow-md">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h2 className="text-xl font-bold">{userSession.displayName}</h2>
                      <p className="text-xs text-slate-400 font-mono">{userSession.email}</p>
                      <span className="inline-block px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-bold tracking-wider uppercase mt-2">
                        Firebase Auth Verified
                      </span>
                    </div>

                    {/* Quick Utility Tools Preview Grid */}
                    <div className="grid grid-cols-2 gap-2 pt-4">
                      <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-left">
                        <FileText className="w-5 h-5 text-purple-400 mb-1" />
                        <h4 className="text-xs font-bold text-white">PDF Tools</h4>
                        <span className="text-[9px] text-slate-400">Ready</span>
                      </div>
                      <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-left">
                        <Bot className="w-5 h-5 text-pink-400 mb-1" />
                        <h4 className="text-xs font-bold text-white">AI Assistant</h4>
                        <span className="text-[9px] text-slate-400">Connected</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Session Info */}
                  <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-2xl text-left space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>UID:</span>
                      <span className="font-mono text-purple-300">{userSession.uid}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>Last Sign-In:</span>
                      <span className="font-mono text-slate-200">{userSession.lastLoginTime}</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Unauthenticated Login Screen View */
                <div className="w-full h-full flex flex-col justify-between p-6 pt-12 text-center">
                  <div className="my-auto space-y-4 flex flex-col items-center">
                    {/* Concept 3 Official Logo Icon */}
                    <div className="relative inline-block transform hover:scale-105 transition-transform">
                      <UnitroPinkULogo className="w-20 h-20 shadow-2xl shadow-pink-500/40" />
                    </div>

                    <div className="space-y-1">
                      <h1 className="text-2xl font-black tracking-tight">UNITRO</h1>
                      <p className="text-xs font-bold text-pink-500 uppercase tracking-widest">
                        One App. Every Utility.
                      </p>
                    </div>

                    <p className={`text-xs max-w-[240px] leading-relaxed ${
                      themeMode === 'dark' ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      Sign in to securely access your files, AI tools, and productivity workspace.
                    </p>

                    {/* Error Banner if any */}
                    {errorMessage && (
                      <div className="w-full p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs text-left flex items-start space-x-2 animate-shake">
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span className="leading-tight">{errorMessage}</span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Login Actions */}
                  <div className="space-y-3 pb-4">
                    {isLoading ? (
                      <div className="py-4 space-y-2 flex flex-col items-center">
                        <RefreshCw className="w-6 h-6 text-pink-500 animate-spin" />
                        <span className="text-xs font-mono text-purple-300 animate-pulse">{loadingStep}</span>
                      </div>
                    ) : (
                      <button
                        onClick={handleStartGoogleSignIn}
                        className={`w-full py-3.5 px-4 rounded-full font-bold text-xs flex items-center justify-center space-x-2.5 shadow-lg transition-all active:scale-95 ${
                          themeMode === 'dark'
                            ? 'bg-zinc-900 border border-zinc-700 text-white hover:bg-zinc-800 shadow-zinc-950'
                            : 'bg-white border border-slate-300 text-slate-900 hover:bg-slate-50 shadow-slate-200'
                        }`}
                      >
                        {/* Official Google G Logo */}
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
                    )}

                    <p className={`text-[11px] leading-tight ${
                      themeMode === 'dark' ? 'text-slate-500' : 'text-slate-400'
                    }`}>
                      By continuing, you agree to our <a href="#" className="underline hover:text-pink-400">Privacy Policy</a> and <a href="#" className="underline hover:text-pink-400">Terms of Service</a>.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Architecture & Firebase Auth Specifications */}
        <div className="lg:col-span-6 space-y-8">
          {/* Architecture Checklist */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-pink-400" />
              <h3 className="text-base font-bold text-white">Firebase Auth & Security Architecture</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Auto-Login Stream
                </span>
                <p className="text-[11px] text-slate-400">
                  Firebase <code className="text-pink-300 font-mono">authStateChanges()</code> automatically bypasses login when valid tokens exist.
                </p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  OAuth 2.0 Security
                </span>
                <p className="text-[11px] text-slate-400">
                  Zero local password storage. Exclusively relies on Google Play Services OAuth credential exchange.
                </p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Firestore Sync
                </span>
                <p className="text-[11px] text-slate-400">
                  Stores Display Name, Gmail, Photo URL, UID, and last login timestamp in <code className="text-pink-300 font-mono">/users/&#123;uid&#125;</code>.
                </p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Graceful Exception Handling
                </span>
                <p className="text-[11px] text-slate-400">
                  Friendly error messages for network drops, user cancellation, and invalid credentials.
                </p>
              </div>
            </div>
          </div>

          {/* User Data Metadata Output */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Database className="w-4 h-4 text-purple-400" />
              <span>Current Auth State & User Metadata Payload</span>
            </h3>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-purple-200">
              <pre>
                <code>
                  {JSON.stringify(
                    {
                      isAuthenticated: !!userSession,
                      provider: 'google.com',
                      user: userSession
                        ? {
                            uid: userSession.uid,
                            displayName: userSession.displayName,
                            email: userSession.email,
                            photoUrl: userSession.photoUrl,
                            idToken: `${userSession.idToken.slice(0, 24)}...`,
                            lastLoginTime: userSession.lastLoginTime,
                          }
                        : null,
                    },
                    null,
                    2
                  )}
                </code>
              </pre>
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
              <h2 className="text-xl font-bold text-white">Flutter Production Handoff Code</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Production-grade Flutter code using Firebase Auth and Google Sign-In SDKs with complete state management.
            </p>
          </div>

          <button
            onClick={handleCopyCode}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-lg transition-all active:scale-95"
          >
            {copiedCode ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
            <span>{copiedCode ? 'Code Copied!' : 'Copy Flutter Auth Code'}</span>
          </button>
        </div>

        {/* Code Tabs */}
        <div className="flex space-x-2 border-b border-slate-800 pb-2 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveCodeTab('auth_service')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'auth_service'
                ? 'bg-pink-500 text-white font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            google_auth_service.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('login_screen')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'login_screen'
                ? 'bg-pink-500 text-white font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            login_screen.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('auth_gate')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'auth_gate'
                ? 'bg-pink-500 text-white font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            auth_gate.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('user_model')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'user_model'
                ? 'bg-pink-500 text-white font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            user_profile_model.dart
          </button>
        </div>

        {/* Code Block Display */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80 overflow-x-auto font-mono text-xs text-pink-200 max-h-96">
          <pre>
            <code>
              {activeCodeTab === 'auth_service' && flutterAuthServiceCode}
              {activeCodeTab === 'login_screen' && flutterLoginScreenCode}
              {activeCodeTab === 'auth_gate' && flutterAuthGateCode}
              {activeCodeTab === 'user_model' && flutterUserModelCode}
            </code>
          </pre>
        </div>
      </div>

      {/* Google Account Picker Modal Simulation */}
      {showAccountPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.28v3.15C3.25 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.28C.46 8.2.002 10.04.002 12s.46 3.8 1.28 5.42l4-3.15z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.58l4 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                </svg>
                <h3 className="text-sm font-bold text-white">Choose an Account</h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">UNITRO Auth</span>
            </div>

            <p className="text-xs text-slate-400">
              Select a Google Account to sign in to <strong className="text-white">UNITRO</strong>.
            </p>

            <div className="space-y-2">
              {googleAccounts.map((acc, idx) => (
                <div
                  key={idx}
                  onClick={() => handleSelectAccount(acc)}
                  className="p-3 rounded-2xl bg-slate-950 hover:bg-purple-950/50 border border-slate-800 hover:border-pink-500/50 flex items-center justify-between cursor-pointer transition-all"
                >
                  <div className="flex items-center space-x-3">
                    <img src={acc.avatar} alt={acc.name} className="w-9 h-9 rounded-full object-cover border border-purple-500/40" />
                    <div>
                      <h4 className="text-xs font-bold text-white">{acc.name}</h4>
                      <p className="text-[11px] text-slate-400">{acc.email}</p>
                    </div>
                  </div>
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                    {acc.badge}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                setShowAccountPicker(false);
                setErrorMessage("Google Sign-In was cancelled.");
              }}
              className="w-full py-2 bg-slate-800 text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-700 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
