import React, { useState } from 'react';
import {
  Sparkles,
  Search,
  Bell,
  Settings,
  FileText,
  FileCode,
  Image as ImageIcon,
  Archive,
  Bot,
  Camera,
  Star,
  User,
  Folder,
  Home,
  ChevronRight,
  Sun,
  Moon,
  Copy,
  Check,
  Shield,
  Layers,
  ArrowRight,
  Info,
  ExternalLink,
  Zap,
  HardDrive,
  Clock,
  Lock,
  Plus,
  SlidersHorizontal,
  X,
  Scan,
  FileType,
  FileArchive,
  Scissors,
  Maximize2,
  ListOrdered
} from 'lucide-react';

export const HomeDashboardSection: React.FC = () => {
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('dark');
  const [activeBottomTab, setActiveBottomTab] = useState<'home' | 'files' | 'ai' | 'favorites' | 'profile'>('home');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTool, setSelectedTool] = useState<null | { name: string; icon: any; category: string; desc: string }>(null);
  const [activeCodeTab, setActiveCodeTab] = useState<'home' | 'quick_actions' | 'ai_card' | 'storage' | 'files'>('home');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Quick Action Tools Data
  const quickTools = [
    {
      id: 'img_pdf',
      name: 'Image → PDF',
      category: 'Converter',
      desc: 'Convert single or multiple JPG/PNG images into high-quality PDF documents.',
      color: 'from-purple-600 to-pink-500',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: ImageIcon
    },
    {
      id: 'pdf_word',
      name: 'PDF → Word',
      category: 'Converter',
      desc: 'Extract and format PDF contents into editable Microsoft Word (.docx) files.',
      color: 'from-blue-600 to-cyan-500',
      textColor: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/30',
      icon: FileText
    },
    {
      id: 'word_pdf',
      name: 'Word → PDF',
      category: 'Converter',
      desc: 'Transform Word documents into standardized, non-editable PDF files.',
      color: 'from-indigo-600 to-purple-500',
      textColor: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      icon: FileType
    },
    {
      id: 'pdf_merge',
      name: 'Merge PDF',
      category: 'PDF Tools',
      desc: 'Combine two or more PDF files into a single, seamless PDF document with zero quality loss.',
      color: 'from-pink-600 to-rose-500',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: Layers
    },
    {
      id: 'pdf_split',
      name: 'Split PDF',
      category: 'PDF Tools',
      desc: 'Extract pages, split by page ranges, or separate every page into individual PDFs.',
      color: 'from-purple-600 to-pink-500',
      textColor: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/30',
      icon: Scissors
    },
    {
      id: 'pdf_numbers',
      name: 'Add Page Numbers',
      category: 'PDF Tools',
      desc: 'Insert customizable sequential page numbers with flexible positioning and styling.',
      color: 'from-indigo-600 to-purple-600',
      textColor: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      icon: ListOrdered
    },
    {
      id: 'compress_workspace',
      name: 'Compressor',
      category: 'Compress Suite',
      desc: 'All-in-one offline compressor for PDFs, Images, and Audio files.',
      color: 'from-pink-600 to-rose-600',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: Zap
    },
    {
      id: 'pdf_margin',
      name: 'PDF Margin Editor',
      category: 'Compress & Margin',
      desc: 'Add custom coloured borders and padding around existing PDF pages.',
      color: 'from-blue-600 to-indigo-600',
      textColor: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/30',
      icon: Maximize2
    },
    {
      id: 'jpg_png',
      name: 'JPG → PNG',
      category: 'Image Utility',
      desc: 'Convert lossy JPG images into transparent lossless PNG format.',
      color: 'from-amber-500 to-orange-500',
      textColor: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
      icon: Sparkles
    },
    {
      id: 'zip_extract',
      name: 'ZIP Extract',
      category: 'Archive',
      desc: 'Uncompress .zip and .rar archives safely to local storage.',
      color: 'from-emerald-600 to-teal-500',
      textColor: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/30',
      icon: FileArchive
    },
    {
      id: 'zip_create',
      name: 'Create ZIP',
      category: 'Archive',
      desc: 'Compress multiple files and folders into password-protected ZIP archives.',
      color: 'from-teal-600 to-cyan-600',
      textColor: 'text-teal-400',
      bgColor: 'bg-teal-500/10 border-teal-500/30',
      icon: Archive
    },
    {
      id: 'ai_chat',
      name: 'AI Chat',
      category: 'AI Suite',
      desc: 'Converse with your documents, answer questions, and rewrite text with Gemini AI.',
      color: 'from-fuchsia-600 to-pink-600',
      textColor: 'text-fuchsia-400',
      bgColor: 'bg-fuchsia-500/10 border-fuchsia-500/30',
      icon: Bot
    },
    {
      id: 'ocr_scan',
      name: 'OCR Scan',
      category: 'AI Suite',
      desc: 'Extract selectable text from photos, receipts, and scanned document images.',
      color: 'from-rose-500 to-pink-500',
      textColor: 'text-rose-400',
      bgColor: 'bg-rose-500/10 border-rose-500/30',
      icon: Scan
    },
  ];

  const filteredTools = quickTools.filter(tool =>
    tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tool.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tool.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Flutter Production Code Snippets
  const flutterHomeScreenCode = `// lib/features/home/screens/home_screen.dart
import 'package:flutter/material.dart';
import 'package:unitro/features/home/widgets/quick_actions_grid.dart';
import 'package:unitro/features/home/widgets/ai_highlight_card.dart';
import 'package:unitro/features/home/widgets/recent_files_section.dart';
import 'package:unitro/features/home/widgets/favorites_preview_section.dart';
import 'package:unitro/features/home/widgets/storage_usage_card.dart';
import 'package:unitro/features/home/widgets/premium_banner_card.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? const Color(0xFF000000) : const Color(0xFFF8FAFC),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        automaticallyImplyLeading: false,
        titleSpacing: 20,
        title: Row(
          children: [
            // Profile Picture Placeholder
            CircleAvatar(
              radius: 20,
              backgroundColor: const Color(0xFF7C3AED).withOpacity(0.2),
              child: const Icon(Icons.person_rounded, color: Color(0xFFEC4899), size: 22),
            ),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAlignment.start,
              children: [
                Text(
                  'Good Morning,',
                  style: TextStyle(
                    fontSize: 12,
                    color: isDark ? Colors.grey[400] : Colors.grey[600],
                  ),
                ),
                const Text(
                  'Welcome to UNITRO',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.black,
                  ),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_none_rounded),
            onPressed: () {},
          ),
          IconButton(
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => Navigator.pushNamed(context, '/settings'),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SingleChildScrollView(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 12.0),
        child: Column(
          crossAxisAlignment: CrossAlignment.start,
          children: [
            // Global Search Bar
            TextField(
              decoration: InputDecoration(
                hintText: 'Search tools, files, AI...',
                prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFFEC4899)),
                suffixIcon: const Icon(Icons.tune_rounded, size: 20),
                filled: true,
                fillColor: isDark ? const Color(0xFF18181B) : const Color(0xFFF1F5F9),
                contentPadding: const EdgeInsets.symmetric(vertical: 14.0),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(20),
                  borderSide: BorderSide.none,
                ),
              ),
            ),
            const SizedBox(height: 24),

            // Quick Actions Grid
            const Text(
              'Quick Actions',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.extrabold),
            ),
            const SizedBox(height: 12),
            const QuickActionsGrid(),
            const SizedBox(height: 24),

            // AI Workspace Highlight Banner
            const AIHighlightCard(),
            const SizedBox(height: 24),

            // Recent Files Section
            const RecentFilesSection(),
            const SizedBox(height: 24),

            // Favorites Section
            const FavoritesPreviewSection(),
            const SizedBox(height: 24),

            // Storage Usage Progress Card
            const StorageUsageCard(),
            const SizedBox(height: 24),

            // Premium Promotion Card
            const PremiumBannerCard(),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }
}`;

  const flutterQuickActionsCode = `// lib/features/home/widgets/quick_actions_grid.dart
import 'package:flutter/material.dart';

class QuickActionsGrid extends StatelessWidget {
  const QuickActionsGrid({Key? key}) : super(key: key);

  static const List<Map<String, dynamic>> tools = [
    {'name': 'Image → PDF', 'icon': Icons.picture_as_pdf_rounded, 'color': Color(0xFFEC4899)},
    {'name': 'PDF → Word', 'icon': Icons.description_rounded, 'color': Color(0xFF3B82F6)},
    {'name': 'Word → PDF', 'icon': Icons.article_rounded, 'color': Color(0xFF6366F1)},
    {'name': 'JPG → PNG', 'icon': Icons.auto_awesome_rounded, 'color': Color(0xFFF59E0B)},
    {'name': 'ZIP Extract', 'icon': Icons.folder_zip_rounded, 'color': Color(0xFF10B981)},
    {'name': 'Create ZIP', 'icon': Icons.archive_rounded, 'color': Color(0xFF14B8A6)},
    {'name': 'AI Chat', 'icon': Icons.smart_toy_rounded, 'color': Color(0xFFC084FC)},
    {'name': 'OCR Scan', 'icon': Icons.document_scanner_rounded, 'color': Color(0xFFF43F5E)},
  ];

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: tools.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 4,
        crossAxisSpacing: 12,
        mainAxisSpacing: 16,
        childAspectRatio: 0.8,
      ),
      itemBuilder: (context, index) {
        final tool = tools[index];
        final Color toolColor = tool['color'] as Color;

        return InkWell(
          onTap: () {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('Opening \${tool['name']}...'),
                duration: const Duration(seconds: 1),
              ),
            );
          },
          borderRadius: BorderRadius.circular(20),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 54,
                height: 54,
                decoration: BoxDecoration(
                  color: toolColor.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: toolColor.withOpacity(0.3)),
                ),
                child: Icon(tool['icon'] as IconData, color: toolColor, size: 26),
              ),
              const SizedBox(height: 8),
              Text(
                tool['name'] as String,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: isDark ? Colors.white : Colors.black87,
                ),
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        );
      },
    );
  }
}`;

  const flutterAICardCode = `// lib/features/home/widgets/ai_highlight_card.dart
import 'package:flutter/material.dart';

class AIHighlightCard extends StatelessWidget {
  const AIHighlightCard({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(22.0),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF5B21B6), Color(0xFFBE185D)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFFBE185D).withOpacity(0.3),
            blurRadius: 16,
            offset: const Offset(0, 8),
          )
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.auto_awesome, color: Colors.white, size: 20),
              ),
              const SizedBox(width: 10),
              const Text(
                'AI Workspace',
                style: TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.black,
                  fontSize: 18,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          const Text(
            'Summarize documents, ask questions, translate, rewrite and generate content using AI.',
            style: TextStyle(
              color: Colors.white70,
              fontSize: 13,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 18),
          ElevatedButton(
            onPressed: () {},
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.white,
              foregroundColor: const Color(0xFFBE185D),
              elevation: 0,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
            ),
            child: const Text(
              'Coming Soon',
              style: TextStyle(fontWeight: FontWeight.extrabold, fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }
}`;

  const flutterStorageCode = `// lib/features/home/widgets/storage_usage_card.dart
import 'package:flutter/material.dart';

class StorageUsageCard extends StatelessWidget {
  const StorageUsageCard({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF18181B) : Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: isDark ? const Color(0xFF27272A) : const Color(0xFFE2E8F0),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  const Icon(Icons.sd_storage_rounded, color: Color(0xFFEC4899), size: 20),
                  const SizedBox(width: 8),
                  const Text(
                    'Storage Used',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                  ),
                ],
              ),
              const Text(
                '4.2 GB / 15.0 GB',
                style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFFEC4899), fontSize: 13),
              ),
            ],
          ),
          const SizedBox(height: 14),
          ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: const LinearProgressIndicator(
              value: 0.28,
              minHeight: 10,
              backgroundColor: Color(0xFF27272A),
              valueColor: AlwaysStoppedAnimation<Color>(Color(0xFFEC4899)),
            ),
          ),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '10.8 GB Available Space',
                style: TextStyle(fontSize: 11, color: isDark ? Colors.grey[400] : Colors.grey[600]),
              ),
              const Text(
                '28% Used',
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey),
              ),
            ],
          ),
        ],
      ),
    );
  }
}`;

  const flutterFilesCode = `// lib/features/home/widgets/recent_files_section.dart
import 'package:flutter/material.dart';

class RecentFilesSection extends StatelessWidget {
  const RecentFilesSection({Key? key}) : super(key: key);

  static const List<Map<String, String>> files = [
    {'name': 'Project_Proposal_v2.pdf', 'date': '10 mins ago', 'size': '2.4 MB'},
    {'name': 'Annual_Financial_Report.pdf', 'date': '2 hours ago', 'size': '5.8 MB'},
    {'name': 'Product_Roadmap_2026.pdf', 'date': 'Yesterday', 'size': '1.2 MB'},
  ];

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Column(
      crossAxisAlignment: CrossAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('Recent Files', style: TextStyle(fontSize: 18, fontWeight: FontWeight.extrabold)),
            TextButton(
              onPressed: () {},
              child: const Text('View All', style: TextStyle(color: Color(0xFFEC4899), fontSize: 12)),
            ),
          ],
        ),
        const SizedBox(height: 8),
        ListView.separated(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: files.length,
          separatorBuilder: (context, index) => const SizedBox(height: 8),
          itemBuilder: (context, index) {
            final file = files[index];
            return Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF18181B) : Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: isDark ? const Color(0xFF27272A) : const Color(0xFFE2E8F0)),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEC4899).withOpacity(0.12),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.picture_as_pdf_rounded, color: Color(0xFFEC4899), size: 22),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAlignment.start,
                      children: [
                        Text(file['name']!, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                        const SizedBox(height: 2),
                        Text('\${file['date']} • \${file['size']}', style: const TextStyle(color: Colors.grey, fontSize: 11)),
                      ],
                    ),
                  ),
                  OutlinedButton(
                    onPressed: null, // Disabled placeholder button
                    style: OutlinedButton.styleFrom(
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      side: const BorderSide(color: Colors.grey),
                    ),
                    child: const Text('Open', style: TextStyle(fontSize: 11)),
                  ),
                ],
              ),
            );
          },
        ),
      ],
    );
  }
}`;

  const handleCopyCode = () => {
    let codeToCopy = flutterHomeScreenCode;
    if (activeCodeTab === 'quick_actions') codeToCopy = flutterQuickActionsCode;
    if (activeCodeTab === 'ai_card') codeToCopy = flutterAICardCode;
    if (activeCodeTab === 'storage') codeToCopy = flutterStorageCode;
    if (activeCodeTab === 'files') codeToCopy = flutterFilesCode;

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
              OFFICIAL HOME DASHBOARD
            </span>
            <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-bold font-mono">
              MATERIAL 3 UTILITY WORKSPACE
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
            UNITRO Home Dashboard
          </h1>

          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl">
            The central command center for UNITRO. Features instant access to 8 quick tools, AI Workspace featured banner, recent files feed, storage meter, favorites preview, and premium promotion. Fully integrated with Material 3 design system.
          </p>

          {/* Interactive Controls Bar */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {/* Theme Mode Toggle */}
            <div className="flex items-center space-x-1.5 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 text-xs text-slate-300">
              <span className="text-slate-400 font-medium px-2">Phone Mode:</span>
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
          </div>
        </div>
      </div>

      {/* Main Interactive Showcase Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Col: Live Mobile Device Simulator */}
        <div className="lg:col-span-6 flex flex-col items-center">
          {/* Phone Frame */}
          <div className="relative w-full max-w-[380px] h-[780px] rounded-[52px] p-4 bg-slate-900 border-[10px] border-slate-800 shadow-2xl shadow-purple-950/60 flex flex-col justify-between overflow-hidden">
            {/* Speaker Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-b-2xl z-40 flex items-center justify-center space-x-2">
              <div className="w-12 h-1 bg-slate-700 rounded-full" />
              <div className="w-2.5 h-2.5 bg-slate-800 rounded-full border border-slate-700" />
            </div>

            {/* Inner Device Viewport */}
            <div
              className={`w-full h-full rounded-[38px] overflow-hidden flex flex-col justify-between transition-colors duration-500 relative ${
                themeMode === 'dark' ? 'bg-black text-white' : 'bg-slate-50 text-slate-900'
              }`}
            >
              {/* TOP APP BAR */}
              <div
                className={`pt-8 px-5 pb-3 flex items-center justify-between border-b transition-colors z-30 ${
                  themeMode === 'dark' ? 'border-slate-800/80 bg-black/90' : 'border-slate-200 bg-white/90'
                } backdrop-blur-md sticky top-0`}
              >
                <div className="flex items-center space-x-3">
                  {/* Google Profile Picture Placeholder */}
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-600 via-pink-500 to-amber-400 p-0.5 shadow-md">
                      <div className={`w-full h-full rounded-full flex items-center justify-center ${
                        themeMode === 'dark' ? 'bg-slate-900' : 'bg-slate-100'
                      }`}>
                        <User className="w-5 h-5 text-pink-400" />
                      </div>
                    </div>
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-black" />
                  </div>

                  <div>
                    <p className={`text-[10px] font-medium ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                      Good Morning,
                    </p>
                    <h3 className="font-extrabold text-sm tracking-tight">Welcome to UNITRO</h3>
                  </div>
                </div>

                <div className="flex items-center space-x-1">
                  <button className={`p-2 rounded-xl transition-all relative ${
                    themeMode === 'dark' ? 'hover:bg-slate-900 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}>
                    <Bell className="w-4 h-4" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-pink-500 animate-ping" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-pink-500" />
                  </button>
                  <button className={`p-2 rounded-xl transition-all ${
                    themeMode === 'dark' ? 'hover:bg-slate-900 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}>
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* DASHBOARD BODY CONTENT (SCROLLABLE) */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6 no-scrollbar">
                {/* 1. GLOBAL SEARCH BAR */}
                <div className="relative">
                  <div className={`flex items-center space-x-2 px-4 py-3 rounded-2xl border transition-all ${
                    themeMode === 'dark'
                      ? 'bg-slate-900/90 border-slate-800 text-white focus-within:border-pink-500'
                      : 'bg-white border-slate-200 text-slate-900 shadow-sm focus-within:border-pink-500'
                  }`}>
                    <Search className="w-4 h-4 text-pink-500 shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search tools, files, AI..."
                      className="w-full bg-transparent text-xs focus:outline-none placeholder:text-slate-400 font-medium"
                    />
                    {searchQuery ? (
                      <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-white">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                  </div>
                </div>

                {/* 2. QUICK ACTIONS GRID */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-pink-400">
                      Quick Tools Access ({filteredTools.length})
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono">Material 3</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2.5">
                    {filteredTools.map((tool) => {
                      const IconComponent = tool.icon;
                      return (
                        <button
                          key={tool.id}
                          onClick={() => setSelectedTool(tool)}
                          className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all active:scale-95 group ${
                            themeMode === 'dark'
                              ? 'bg-slate-900/80 border-slate-800 hover:border-pink-500/50'
                              : 'bg-white border-slate-200 hover:border-pink-500/50 shadow-sm'
                          }`}
                        >
                          <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center mb-1.5 transition-transform group-hover:scale-110 ${tool.bgColor}`}>
                            <IconComponent className={`w-5 h-5 ${tool.textColor}`} />
                          </div>
                          <span className="text-[10px] font-bold text-center line-clamp-1 leading-tight">
                            {tool.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. AI HIGHLIGHT CARD */}
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-800 via-purple-900 to-pink-700 p-5 text-white shadow-xl shadow-pink-950/30 border border-pink-500/40">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-pink-400/20 rounded-full blur-2xl pointer-events-none" />
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 rounded-xl bg-white/20 backdrop-blur-md">
                        <Bot className="w-5 h-5 text-white" />
                      </div>
                      <h4 className="font-black text-sm tracking-wide">AI Workspace</h4>
                    </div>

                    <p className="text-[11px] text-pink-100/90 leading-relaxed">
                      Summarize documents, ask questions, translate, rewrite and generate content using AI.
                    </p>

                    <button
                      onClick={() => setSelectedTool({
                        name: 'AI Workspace Suite',
                        category: 'AI Engine',
                        desc: 'Gemini AI assistant integration for PDF summarization, smart translations, and content generation.',
                        icon: Bot
                      })}
                      className="px-4 py-1.5 rounded-xl bg-white text-pink-700 font-extrabold text-[11px] shadow-md hover:bg-pink-50 transition-all active:scale-95"
                    >
                      Coming Soon
                    </button>
                  </div>
                </div>
              </div>

              {/* BOTTOM NAVIGATION BAR */}
              <div className={`p-2 px-3 flex items-center justify-around border-t z-30 transition-colors ${
                themeMode === 'dark' ? 'bg-black border-slate-800' : 'bg-white border-slate-200'
              }`}>
                <button
                  onClick={() => setActiveBottomTab('home')}
                  className={`flex flex-col items-center p-1 rounded-xl transition-all ${
                    activeBottomTab === 'home' ? 'text-pink-400 font-bold scale-105' : 'text-slate-400'
                  }`}
                >
                  <Home className="w-4 h-4" />
                  <span className="text-[9px] mt-0.5">Home</span>
                </button>

                <button
                  onClick={() => setActiveBottomTab('files')}
                  className={`flex flex-col items-center p-1 rounded-xl transition-all ${
                    activeBottomTab === 'files' ? 'text-pink-400 font-bold scale-105' : 'text-slate-400'
                  }`}
                >
                  <Folder className="w-4 h-4" />
                  <span className="text-[9px] mt-0.5">Files</span>
                </button>

                <button
                  onClick={() => setActiveBottomTab('ai')}
                  className={`flex flex-col items-center p-1 rounded-xl transition-all ${
                    activeBottomTab === 'ai' ? 'text-pink-400 font-bold scale-105' : 'text-slate-400'
                  }`}
                >
                  <Bot className="w-4 h-4" />
                  <span className="text-[9px] mt-0.5">AI</span>
                </button>

                <button
                  onClick={() => setActiveBottomTab('favorites')}
                  className={`flex flex-col items-center p-1 rounded-xl transition-all ${
                    activeBottomTab === 'favorites' ? 'text-pink-400 font-bold scale-105' : 'text-slate-400'
                  }`}
                >
                  <Star className="w-4 h-4" />
                  <span className="text-[9px] mt-0.5">Favorites</span>
                </button>

                <button
                  onClick={() => setActiveBottomTab('profile')}
                  className={`flex flex-col items-center p-1 rounded-xl transition-all ${
                    activeBottomTab === 'profile' ? 'text-pink-400 font-bold scale-105' : 'text-slate-400'
                  }`}
                >
                  <User className="w-4 h-4" />
                  <span className="text-[9px] mt-0.5">Profile</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Dashboard Specs & Features Matrix */}
        <div className="lg:col-span-6 space-y-8">
          {/* Tool Info Modal Sheet Preview if clicked */}
          {selectedTool && (
            <div className="bg-slate-900 border border-pink-500/40 rounded-3xl p-6 space-y-3 animate-fade-in relative">
              <button
                onClick={() => setSelectedTool(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-pink-500/20 border border-pink-500/40 text-pink-400 flex items-center justify-center">
                  <selectedTool.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white">{selectedTool.name}</h3>
                  <span className="text-[10px] font-mono text-purple-400">{selectedTool.category}</span>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{selectedTool.desc}</p>
              <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 text-[11px] text-amber-300 flex items-center space-x-2">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>Tool engine and local hardware accelerated conversion ready.</span>
              </div>
            </div>
          )}

          {/* Architecture Checklist Matrix */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <Layers className="w-5 h-5 text-pink-400" />
              <h3 className="text-base font-bold text-white">Dashboard Component Architecture</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300">Top App Bar</span>
                <p className="text-[11px] text-slate-400">Profile avatar, greeting, notifications, settings shortcut.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300">Global M3 Search</span>
                <p className="text-[11px] text-slate-400">Real-time filtering search bar with rounded filled styling.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300">8 Quick Actions</span>
                <p className="text-[11px] text-slate-400">PDF, Word, Images, OCR Scan, and ZIP utilities cards.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300">AI Featured Card</span>
                <p className="text-[11px] text-slate-400">Pink & Purple gradient banner highlighting Gemini workspace.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-pink-300">Recent Files Feed</span>
                <p className="text-[11px] text-slate-400">3 formatted cards showing name, size, time and disabled open.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                <span className="font-bold text-purple-300">Storage & Premium</span>
                <p className="text-[11px] text-slate-400">4.2/15GB storage progress meter & Learn More promotion banner.</p>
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
              <Sparkles className="w-5 h-5 text-pink-400" />
              <h2 className="text-xl font-bold text-white">Flutter Home Dashboard Code</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Production-ready Flutter clean architecture widgets for UNITRO Home Dashboard.
            </p>
          </div>

          <button
            onClick={handleCopyCode}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-lg transition-all active:scale-95"
          >
            {copiedCode ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
            <span>{copiedCode ? 'Code Copied!' : 'Copy Flutter Home Code'}</span>
          </button>
        </div>

        {/* Code Tabs */}
        <div className="flex space-x-2 border-b border-slate-800 pb-2 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveCodeTab('home')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'home' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            home_screen.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('quick_actions')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'quick_actions' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            quick_actions_grid.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('ai_card')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'ai_card' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            ai_highlight_card.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('storage')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'storage' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            storage_usage_card.dart
          </button>
          <button
            onClick={() => setActiveCodeTab('files')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeCodeTab === 'files' ? 'bg-pink-500 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            recent_files_section.dart
          </button>
        </div>

        {/* Code Display */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80 overflow-x-auto font-mono text-xs text-pink-200 max-h-96">
          <pre>
            <code>
              {activeCodeTab === 'home' && flutterHomeScreenCode}
              {activeCodeTab === 'quick_actions' && flutterQuickActionsCode}
              {activeCodeTab === 'ai_card' && flutterAICardCode}
              {activeCodeTab === 'storage' && flutterStorageCode}
              {activeCodeTab === 'files' && flutterFilesCode}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
};
