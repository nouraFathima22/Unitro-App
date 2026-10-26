import React, { useState, useEffect, useMemo, useRef } from 'react';
import { UnitroPinkULogo } from './UnitroPinkULogo';
import { shareNativeArchive } from '../services/shareService';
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
  Zap,
  ArrowRight,
  RefreshCw,
  X,
  SlidersHorizontal,
  ShieldCheck,
  Mail,
  Calendar,
  Database,
  Search,
  Bell,
  Bot,
  Folder,
  Home,
  Plus,
  FileCode,
  Image as ImageIcon,
  Scan,
  Archive,
  FileType,
  FileArchive,
  QrCode,
  ArrowLeft,
  Send,
  UploadCloud,
  ThumbsUp,
  ChevronDown,
  RotateCcw,
  Sliders,
  Scissors,
  Maximize2,
  Music,
  Camera,
  Edit3,
  ListOrdered,
  GraduationCap,
  Flame,
  CheckSquare,
  Square
} from 'lucide-react';
import { CodeExportModal } from './CodeExportModal';
import { ImageToPdfConverter, ConvertedPdfFile } from './ImageToPdfConverter';
import { WordToPdfConverter } from './WordToPdfConverter';
import { PdfToWordConverter } from './PdfToWordConverter';
import { MergePdfConverter } from './MergePdfConverter';
import { SplitPdfConverter } from './SplitPdfConverter';
import { AddPageNumbersConverter } from './AddPageNumbersConverter';
import { CompressPdfConverter } from './CompressPdfConverter';
import { CompressImageConverter } from './CompressImageConverter';
import { CompressAudioConverter } from './CompressAudioConverter';
import { CompressWorkspaceModal } from './CompressWorkspaceModal';
import { PdfToolsWorkspaceModal } from './PdfToolsWorkspaceModal';
import { ArchiveToolsWorkspaceModal } from './ArchiveToolsWorkspaceModal';
import { ImageConvertersWorkspaceModal } from './ImageConvertersWorkspaceModal';
import { PdfMarginConverter } from './PdfMarginConverter';
import { CreateZipConverter } from './CreateZipConverter';
import { ExtractZipConverter } from './ExtractZipConverter';
import { JpgPngConverter } from './JpgPngConverter';
import { AcademicReportWorkspace } from './AcademicReportWorkspace';
import { ReportAiChat } from './ReportAiChat';
import { auth, db, googleProvider } from '../lib/firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import {
  saveUserFile,
  deleteUserFile,
  subscribeUserFiles,
  fetchUserFiles,
} from '../lib/unitroPersistence';

export interface StoredFileItem {
  id: string;
  name: string;
  category: 'PDFs' | 'Documents' | 'Images' | 'Archives' | 'Audio';
  size: string;
  bytes?: number;
  date: string;
  starred?: boolean;
  pdfUrl?: string;
  downloadUrl?: string;
  storagePath?: string;
  blob?: Blob;
  path?: string;
  chatId?: string;
}

function parseSizeToBytes(sizeStr: string, defaultBytes?: number): number {
  if (defaultBytes && defaultBytes > 0) return defaultBytes;
  if (!sizeStr) return 1024 * 500;
  const lower = sizeStr.toLowerCase().trim();
  const num = parseFloat(lower);
  if (isNaN(num)) return 1024 * 500;
  if (lower.includes('gb')) return Math.round(num * 1024 * 1024 * 1024);
  if (lower.includes('mb')) return Math.round(num * 1024 * 1024);
  if (lower.includes('kb')) return Math.round(num * 1024);
  if (lower.includes('b')) return Math.round(num);
  return Math.round(num * 1024 * 1024);
}

function formatBytesToSize(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getFileTypeLabel(file: StoredFileItem): string {
  const fileName = file?.name || '';
  const ext = fileName.split('.').pop()?.toUpperCase() || '';
  if (file?.category === 'PDFs' || ext === 'PDF') return 'PDF Document';
  if (file?.category === 'Images' || ['PNG', 'JPG', 'JPEG', 'WEBP', 'SVG'].includes(ext)) return `${ext || 'PNG'} Image`;
  if (file?.category === 'Archives' || ['ZIP', 'RAR', '7Z', 'TAR', 'GZ'].includes(ext)) return `${ext || 'ZIP'} Archive`;
  if (file?.category === 'Audio' || ['MP3', 'WAV', 'M4A', 'AAC', 'FLAC'].includes(ext)) return `${ext || 'MP3'} Audio`;
  return `${ext || 'DOC'} File`;
}

export const UnitroAndroidApp: React.FC = () => {
  // Screen Routing State: splash -> login -> main
  const [currentScreen, setCurrentScreen] = useState<'splash' | 'login' | 'main'>('splash');
  
  // Main Application Tab State: home | files | ai | search | profile
  const [activeTab, setActiveTab] = useState<'home' | 'files' | 'ai' | 'search' | 'profile'>('home');
  
  // Settings Overlay State
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [settingsSubView, setSettingsSubView] = useState<'main' | 'about' | 'privacy' | 'terms' | 'help'>('main');

  // Mobile Keyboard Active State (for AI Chat fullscreen and bottom bar pin)
  const [isKeyboardOpen, setIsKeyboardOpen] = useState<boolean>(false);

  // App Theme Mode: dark | light (System removed)
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');

  // User Auth State
  const [userAuth, setUserAuth] = useState<{
    isSignedIn: boolean;
    userName: string;
    userEmail: string;
    userPhoto: string | null;
    userUid: string;
    memberSince: string;
  }>({
    isSignedIn: false,
    userName: 'Guest User',
    userEmail: 'Not Signed In',
    userPhoto: null,
    userUid: '',
    memberSince: '--',
  });

  // Authentication Loading & Error States
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [authErrorModal, setAuthErrorModal] = useState<string | null>(null);

  // Toast Notification State
  const [showToast, setShowToast] = useState<string | null>(null);

  // Export Code Modal
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  // Splash Screen Progress Timer
  const [splashProgress, setSplashProgress] = useState<number>(0);

  // Onboarding Slide Index
  const [onboardingSlide, setOnboardingSlide] = useState<number>(0);

  // Search & Tool Interactions
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTool, setSelectedTool] = useState<any | null>(null);

  // Search Tab State for searching UNITRO tools only
  const [searchTabQuery, setSearchTabQuery] = useState<string>('');

  // Tool Usage Tracking for Quick Access Workspace
  const [toolUsageCounts, setToolUsageCounts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('unitro_tool_usage_counts');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      pdf_merge: 15,
      img_pdf: 12,
      pdf_split: 9,
      pdf_numbers: 8,
      compress_workspace: 6,
      pdf_margin: 4,
      pdf_word: 3,
    };
  });

  const trackToolUsageAndOpen = (tool: any) => {
    if (tool && tool.id) {
      setToolUsageCounts((prev) => {
        const updated = { ...prev, [tool.id]: (prev[tool.id] || 0) + 1 };
        try {
          localStorage.setItem('unitro_tool_usage_counts', JSON.stringify(updated));
        } catch (e) {}
        return updated;
      });
    }
    setSelectedTool(tool);
  };

  // Smart Personalized Notification System State
  interface UnitroNotification {
    id: string;
    title: string;
    message: string;
    timestamp: number;
    read: boolean;
    category: string;
  }

  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<UnitroNotification[]>(() => {
    try {
      const saved = localStorage.getItem('unitro_notifications_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  });

  // Calculate unread notification count
  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  // Generate smart personalized notification (Max 1 per 3 weeks, tool usage based, attractive, non-repeating)
  useEffect(() => {
    try {
      const THREE_WEEKS_MS = 21 * 24 * 60 * 60 * 1000;
      const lastNotificationTime = Number(localStorage.getItem('unitro_last_notification_time') || 0);
      const deliveredIds: string[] = JSON.parse(localStorage.getItem('unitro_delivered_notification_ids') || '[]');
      const now = Date.now();

      // Check if 3 weeks have passed since last notification
      if (now - lastNotificationTime >= THREE_WEEKS_MS || notifications.length === 0) {
        // Evaluate user's top tool usage
        const sortedTools = Object.entries(toolUsageCounts).sort((a, b) => b[1] - a[1]);
        const topToolId = sortedTools.length > 0 ? sortedTools[0][0] : 'img_pdf';

        // Curated, elegant, non-technical notification templates tailored to user activity
        const notificationCandidates = [
          {
            id: 'notif_pdf_pro',
            toolTrigger: ['pdf_merge', 'pdf_split', 'pdf_numbers', 'pdf_margin', 'doc_scan'],
            title: 'Refine Your Documents',
            message: 'Make your PDFs more professional with UNITRO.',
            category: 'PDF Mastery',
          },
          {
            id: 'notif_img_pdf_fast',
            toolTrigger: ['img_pdf', 'image_workspace', 'doc_scan'],
            title: 'Instant Document Creation',
            message: 'Turn your images into polished PDFs in seconds.',
            category: 'Converter',
          },
          {
            id: 'notif_compress_space',
            toolTrigger: ['compress_workspace', 'zip_creator'],
            title: 'Optimize Storage',
            message: 'Shrink large files and save precious device space effortlessly.',
            category: 'Storage',
          },
          {
            id: 'notif_ai_workspace_launch',
            toolTrigger: ['ai_tools', 'gemini_summarizer', 'ocr_text'],
            title: 'New AI Utility',
            message: 'Experience rapid instant document summaries powered by Gemini AI.',
            category: 'New Feature',
          },
          {
            id: 'notif_academic_report',
            toolTrigger: ['academic_report', 'doc_edit'],
            title: 'Academic Perfection',
            message: 'Format, paginate, and border your final reports seamlessly.',
            category: 'Productivity',
          },
        ];

        // Find candidate matching user's top tool and not previously delivered
        let chosenCandidate = notificationCandidates.find(
          (c) => c.toolTrigger.includes(topToolId) && !deliveredIds.includes(c.id)
        );

        // Fallback to any undelivered candidate
        if (!chosenCandidate) {
          chosenCandidate = notificationCandidates.find((c) => !deliveredIds.includes(c.id));
        }

        if (chosenCandidate) {
          const newNotif: UnitroNotification = {
            id: chosenCandidate.id,
            title: chosenCandidate.title,
            message: chosenCandidate.message,
            timestamp: now,
            read: false,
            category: chosenCandidate.category,
          };

          const updatedNotifications = [newNotif, ...notifications.filter((n) => n.id !== newNotif.id)];
          setNotifications(updatedNotifications);
          localStorage.setItem('unitro_notifications_history', JSON.stringify(updatedNotifications));
          localStorage.setItem('unitro_last_notification_time', String(now));
          localStorage.setItem(
            'unitro_delivered_notification_ids',
            JSON.stringify([...deliveredIds, chosenCandidate.id])
          );
        }
      }
    } catch (e) {
      console.warn('Smart notification evaluation failed:', e);
    }
  }, [toolUsageCounts]);

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      try {
        localStorage.setItem('unitro_notifications_history', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  const markSingleNotificationRead = (id: string) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      try {
        localStorage.setItem('unitro_notifications_history', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  // Searchable UNITRO Tools List
  const allSearchableTools = [
    {
      id: 'academic_report',
      name: 'Academic Report Generator',
      category: 'University Workspace',
      desc: '28-Page University Submission Quality Data Analytics Internship Report for K. Noura Fathima (Reg: 950024243015) at TopTech Developers, Chennai. Complete with code, tables, charts & PDF print exporter.',
      keywords: ['academic report', 'internship report', 'noura', 'toptech', 'chennai', 'data analytics', 'university report', '28 page report', 'pdf report'],
      color: 'from-pink-600 to-rose-600',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: GraduationCap,
    },
    {
      id: 'pdf_merge',
      name: 'Merge PDF',
      category: 'PDF Tools',
      desc: 'Combine multiple PDF files into one single document with zero quality loss.',
      keywords: ['merge', 'pdf', 'combine', 'join', 'merge pdf'],
      color: 'from-pink-600 to-rose-500',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: Layers,
    },
    {
      id: 'pdf_split',
      name: 'Split PDF',
      category: 'PDF Tools',
      desc: 'Extract pages, split by page ranges, or separate pages into individual PDFs.',
      keywords: ['split', 'pdf', 'extract', 'separate', 'split pdf'],
      color: 'from-purple-600 to-pink-500',
      textColor: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/30',
      icon: Scissors,
    },
    {
      id: 'pdf_numbers',
      name: 'Add Page Numbers',
      category: 'PDF Tools',
      desc: 'Insert customizable sequential page numbers (1, Page 1 of N) with custom positioning and formatting.',
      keywords: ['page numbers', 'numbering', 'paginate', 'pdf numbers', 'header', 'footer', 'page count', 'pdf'],
      color: 'from-indigo-600 to-purple-600',
      textColor: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      icon: ListOrdered,
    },
    {
      id: 'pdf_margin',
      name: 'PDF Border (Margin)',
      category: 'Border Suite',
      desc: 'Add custom coloured borders and padding around existing PDF pages.',
      keywords: ['border', 'margin', 'pdf border', 'padding', 'outline', 'pdf'],
      color: 'from-blue-600 to-indigo-600',
      textColor: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/30',
      icon: Maximize2,
    },
    {
      id: 'compress_workspace',
      name: 'Compressor',
      category: 'Compress Suite',
      desc: 'All-in-one offline compressor for PDFs, Images, and Audio files.',
      keywords: ['compress', 'compressor', 'zip', 'reduce', 'pdf compress', 'image compress', 'audio compress', 'size'],
      color: 'from-pink-600 to-rose-600',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: Zap,
    },
    {
      id: 'img_pdf',
      name: 'Image to PDF',
      category: 'Converter',
      desc: 'Convert single or multiple JPG/PNG images into high-quality PDF documents.',
      keywords: ['image', 'image to pdf', 'jpg', 'png', 'img pdf', 'converter', 'pdf'],
      color: 'from-purple-600 to-pink-500',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: ImageIcon,
    },
    {
      id: 'image_workspace',
      name: 'Image Converter',
      category: 'Image Suite',
      desc: 'Convert PNG graphics into standard high-fidelity JPG images offline.',
      keywords: ['image', 'image converter', 'png', 'jpg', 'png to jpg', 'converter'],
      color: 'from-amber-500 to-orange-500',
      textColor: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
      icon: ImageIcon,
    },
    {
      id: 'png_jpg',
      name: 'PNG → JPG',
      category: 'Image Utility',
      desc: 'Convert PNG graphics into standard high-fidelity JPG images.',
      keywords: ['png', 'jpg', 'png to jpg', 'image', 'converter'],
      color: 'from-orange-500 to-amber-500',
      textColor: 'text-orange-400',
      bgColor: 'bg-orange-500/10 border-orange-500/30',
      icon: ImageIcon,
    },
    {
      id: 'zip_extract',
      name: 'ZIP Extract',
      category: 'Archive',
      desc: 'Uncompress .zip archives safely to local storage.',
      keywords: ['zip', 'extract', 'zip extract', 'archive', 'unzip'],
      color: 'from-emerald-600 to-teal-500',
      textColor: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/30',
      icon: FileArchive,
    },
    {
      id: 'zip_create',
      name: 'Create ZIP',
      category: 'Archive',
      desc: 'Compress single or multiple files and folders into ZIP archives.',
      keywords: ['zip', 'create zip', 'archive', 'compress', 'folder'],
      color: 'from-teal-600 to-cyan-600',
      textColor: 'text-teal-400',
      bgColor: 'bg-teal-500/10 border-teal-500/30',
      icon: Archive,
    },
    {
      id: 'rar_extract',
      name: 'Extract RAR',
      category: 'Archive (Pro)',
      desc: 'Unpack multi-part and solid .rar archives with high speed.',
      keywords: ['rar', 'extract rar', 'unrar', 'archive', 'pro'],
      color: 'from-amber-500 to-orange-500',
      textColor: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
      icon: FileArchive,
    },
    {
      id: '7z_extract',
      name: 'Extract 7Z',
      category: 'Archive (Pro)',
      desc: 'Decompress high-ratio 7-Zip (.7z) archives using LZMA2.',
      keywords: ['7z', 'extract 7z', '7zip', 'archive', 'pro'],
      color: 'from-purple-600 to-pink-500',
      textColor: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/30',
      icon: FileArchive,
    },
    {
      id: 'tar_extract',
      name: 'Extract TAR',
      category: 'Archive (Pro)',
      desc: 'Extract Unix .tar, .tar.gz, and .tgz archive bundles.',
      keywords: ['tar', 'extract tar', 'tgz', 'tar.gz', 'archive', 'pro'],
      color: 'from-indigo-600 to-cyan-500',
      textColor: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      icon: FileArchive,
    },
    {
      id: 'pdf_tools_workspace',
      name: 'PDF Tools',
      category: 'PDF Suite',
      desc: 'Image to PDF, PDF to Word, Word to PDF, Merge & Split PDF.',
      keywords: ['pdf', 'pdf tools', 'merge', 'split', 'word', 'image'],
      color: 'from-purple-600 to-pink-600',
      textColor: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/30',
      icon: FileText,
    },
    {
      id: 'archive_workspace',
      name: 'Archive Tools',
      category: 'Archive Suite',
      desc: 'ZIP Extract & Create password-protected ZIP archives.',
      keywords: ['archive', 'archive tools', 'zip', 'extract', 'create zip'],
      color: 'from-emerald-600 to-teal-600',
      textColor: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/30',
      icon: Archive,
    },
  ];

  // Calculated Top 2 Most Used Tools for Search Tab and Workspace
  const topTwoUsedTools = [...allSearchableTools]
    .sort((a, b) => (toolUsageCounts[b.id] || 0) - (toolUsageCounts[a.id] || 0))
    .slice(0, 2);

  const topThreeUsedTools = [...allSearchableTools]
    .sort((a, b) => (toolUsageCounts[b.id] || 0) - (toolUsageCounts[a.id] || 0))
    .slice(0, 3);

  // File Manager & Storage State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileToDelete, setFileToDelete] = useState<StoredFileItem | null>(null);
  const [fileToPreview, setFileToPreview] = useState<StoredFileItem | null>(null);

  // Multi-file selection mode state for Recent Files
  const [selectedRecentFileIds, setSelectedRecentFileIds] = useState<string[]>([]);
  const [multiDeleteConfirmOpen, setMultiDeleteConfirmOpen] = useState<boolean>(false);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressActiveRef = useRef<boolean>(false);

  const [filesList, setFilesList] = useState<StoredFileItem[]>([]);

  // Clear legacy mock and stale file caches on mount
  useEffect(() => {
    try {
      localStorage.removeItem('unitro_files_list');
      if (userAuth.userUid) {
        localStorage.removeItem(`unitro_files_${userAuth.userUid}`);
      }
    } catch {}
  }, [userAuth.userUid]);

  // Search Tab Filtering exclusively for UNITRO Tools
  const normalizedSearchTabQuery = searchTabQuery.trim().toLowerCase();

  const matchingSearchTools = useMemo(() => {
    if (!normalizedSearchTabQuery) return [];
    return allSearchableTools.filter((tool) => {
      const nameMatch = tool.name.toLowerCase().includes(normalizedSearchTabQuery);
      const catMatch = tool.category.toLowerCase().includes(normalizedSearchTabQuery);
      const descMatch = tool.desc.toLowerCase().includes(normalizedSearchTabQuery);
      const keywordMatch = tool.keywords.some((k) => k.toLowerCase().includes(normalizedSearchTabQuery));
      return nameMatch || catMatch || descMatch || keywordMatch;
    });
  }, [allSearchableTools, normalizedSearchTabQuery]);

  const [filesTabSearchQuery, setFilesTabSearchQuery] = useState<string>('');
  const [fileFilter, setFileFilter] = useState<'All' | 'PDFs' | 'Documents' | 'Images' | 'Archives' | 'Audio'>('All');

  // Filtered files in Files Tab (searches exclusively across generated/output files)
  const filteredFiles = useMemo(() => {
    const q = filesTabSearchQuery.trim().toLowerCase();
    return filesList.filter((file) => {
      if (fileFilter !== 'All' && file.category !== fileFilter) {
        return false;
      }
      if (!q) return true;
      const nameMatch = file.name.toLowerCase().includes(q);
      const catMatch = file.category.toLowerCase().includes(q);
      const pathMatch = file.path ? file.path.toLowerCase().includes(q) : false;
      const dateMatch = file.date ? file.date.toLowerCase().includes(q) : false;
      return nameMatch || catMatch || pathMatch || dateMatch;
    });
  }, [filesList, fileFilter, filesTabSearchQuery]);

  // Real-time Firestore subscription to user's isolated files
  useEffect(() => {
    if (userAuth.isSignedIn && userAuth.userUid) {
      const unsub = subscribeUserFiles(userAuth.userUid, (files) => {
        setFilesList(files);
      });
      return () => unsub();
    } else {
      setFilesList([]);
    }
  }, [userAuth.isSignedIn, userAuth.userUid]);

  // Sync latest authentic Firestore files on Files tab load to guarantee exact counts
  useEffect(() => {
    if (activeTab === 'files' && userAuth.isSignedIn && userAuth.userUid) {
      fetchUserFiles(userAuth.userUid).then((fresh) => {
        if (fresh && Array.isArray(fresh)) {
          setFilesList(fresh);
        }
      }).catch((e) => console.warn('Fetch files on tab switch error:', e));
    }
  }, [activeTab, userAuth.isSignedIn, userAuth.userUid]);

  // Synchronized Storage Breakdown Calculation
  const categoryStats = useMemo(() => {
    let totalBytes = 0;
    let pdfBytes = 0, pdfCount = 0;
    let imgBytes = 0, imgCount = 0;
    let zipBytes = 0, zipCount = 0;
    let audioBytes = 0, audioCount = 0;
    let docBytes = 0, docCount = 0;

    filesList.forEach((file) => {
      const b = parseSizeToBytes(file?.size || '0 B', file?.bytes);
      totalBytes += b;
      const cat = file?.category?.toLowerCase() || '';
      const fileName = file?.name || '';
      const ext = fileName.split('.').pop()?.toLowerCase() || '';

      if (cat.includes('pdf') || ext === 'pdf') {
        pdfBytes += b;
        pdfCount += 1;
      } else if (cat.includes('image') || ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) {
        imgBytes += b;
        imgCount += 1;
      } else if (cat.includes('archive') || cat.includes('zip') || ['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
        zipBytes += b;
        zipCount += 1;
      } else if (cat.includes('audio') || ['mp3', 'wav', 'm4a', 'aac', 'flac'].includes(ext)) {
        audioBytes += b;
        audioCount += 1;
      } else {
        docBytes += b;
        docCount += 1;
      }
    });

    return {
      totalFiles: filesList.length,
      totalBytes,
      totalFormatted: formatBytesToSize(totalBytes),
      pdf: { bytes: pdfBytes, formatted: formatBytesToSize(pdfBytes), count: pdfCount, percent: totalBytes > 0 ? Math.round((pdfBytes / totalBytes) * 100) : 0 },
      images: { bytes: imgBytes, formatted: formatBytesToSize(imgBytes), count: imgCount, percent: totalBytes > 0 ? Math.round((imgBytes / totalBytes) * 100) : 0 },
      zip: { bytes: zipBytes, formatted: formatBytesToSize(zipBytes), count: zipCount, percent: totalBytes > 0 ? Math.round((zipBytes / totalBytes) * 100) : 0 },
      audio: { bytes: audioBytes, formatted: formatBytesToSize(audioBytes), count: audioCount, percent: totalBytes > 0 ? Math.round((audioBytes / totalBytes) * 100) : 0 },
      docs: { bytes: docBytes, formatted: formatBytesToSize(docBytes), count: docCount, percent: totalBytes > 0 ? Math.round((docBytes / totalBytes) * 100) : 0 },
    };
  }, [filesList]);

  // Trigger Toast Notification
  const triggerToast = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 2800);
  };

  // Delete file permanently from state, memory, and Firestore & Storage
  const confirmDeleteFile = async (file: StoredFileItem) => {
    // 1. Immediately remove from UI and preview selection
    setFilesList((prev) => prev.filter((f) => f.id !== file.id && f.name !== file.name));
    setSelectedRecentFileIds((prev) => prev.filter((id) => id !== file.id));
    setFileToDelete(null);
    if (fileToPreview?.id === file.id) setFileToPreview(null);

    if (file.pdfUrl && file.pdfUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(file.pdfUrl);
      } catch (e) {
        console.warn('Object URL revoke error:', e);
      }
    }

    const uid = auth.currentUser?.uid || (userAuth.isSignedIn && userAuth.userUid ? userAuth.userUid : 'guest');
    try {
      await deleteUserFile(uid, file.id, file.storagePath);
    } catch (e) {
      console.warn('deleteUserFile error:', e);
    }

    // Directly sync state with Firestore to recalculate counts from authentic records
    if (uid && uid !== 'guest') {
      try {
        const fresh = await fetchUserFiles(uid);
        if (fresh) setFilesList(fresh);
      } catch (err) {
        console.warn('Sync fresh files after delete error:', err);
      }
    }

    triggerToast(`Permanently deleted "${file.name}".`);
  };

  // Share file natively or fallback
  const handleShareFile = async (file: StoredFileItem) => {
    let fileBlob = file.blob;
    if (!fileBlob && file.pdfUrl) {
      try {
        const res = await fetch(file.pdfUrl);
        fileBlob = await res.blob();
      } catch (e) {
        console.warn('Fetch blob for share error:', e);
      }
    }

    if (!fileBlob) {
      fileBlob = new Blob([`UNITRO File Content for ${file.name}`], { type: 'application/octet-stream' });
    }

    let mimeType = 'application/octet-stream';
    if (file.name.endsWith('.pdf')) mimeType = 'application/pdf';
    else if (file.name.endsWith('.png')) mimeType = 'image/png';
    else if (file.name.endsWith('.jpg') || file.name.endsWith('.jpeg')) mimeType = 'image/jpeg';
    else if (file.name.endsWith('.zip')) mimeType = 'application/zip';
    else if (file.name.endsWith('.mp3')) mimeType = 'audio/mpeg';

    await shareNativeArchive({
      title: file.name,
      text: `Shared ${file.name} from UNITRO All-in-One Utilities`,
      file: fileBlob,
      fileName: file.name,
      mimeType: mimeType,
      savedPath: file.path || `UNITRO Files/${file.category}/${file.name}`,
      triggerToast,
    });
  };

  // Handle long-press and single-tap for Recent Files selection mode
  const handleCardTouchStart = (fileId: string) => {
    isLongPressActiveRef.current = false;
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);

    longPressTimerRef.current = setTimeout(() => {
      isLongPressActiveRef.current = true;
      setSelectedRecentFileIds((prev) => {
        if (!prev.includes(fileId)) {
          return [...prev, fileId];
        }
        return prev;
      });
      if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate(40);
      }
    }, 500);
  };

  const handleCardTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleCardClick = (file: StoredFileItem) => {
    if (isLongPressActiveRef.current) {
      isLongPressActiveRef.current = false;
      return;
    }

    if (selectedRecentFileIds.length > 0) {
      // Selection mode active -> toggle selection
      setSelectedRecentFileIds((prev) =>
        prev.includes(file.id) ? prev.filter((id) => id !== file.id) : [...prev, file.id]
      );
    } else {
      // Selection mode inactive -> open file immediately
      setFileToPreview(file);
    }
  };

  // Share multiple selected files
  const handleShareSelectedFiles = async () => {
    const selectedFiles = filesList.filter((f) => selectedRecentFileIds.includes(f.id));
    if (selectedFiles.length === 0) return;

    if (selectedFiles.length === 1) {
      await handleShareFile(selectedFiles[0]);
      return;
    }

    try {
      const fileBlobs: File[] = [];
      for (const f of selectedFiles) {
        let blob = f.blob;
        if (!blob && f.pdfUrl) {
          try {
            const res = await fetch(f.pdfUrl);
            blob = await res.blob();
          } catch (err) {
            console.warn('Fetch blob error:', err);
          }
        }
        if (!blob) {
          blob = new Blob([`UNITRO File Content for ${f.name}`], { type: 'application/octet-stream' });
        }

        let mime = 'application/octet-stream';
        if (f.name.endsWith('.pdf')) mime = 'application/pdf';
        else if (f.name.endsWith('.png')) mime = 'image/png';
        else if (f.name.endsWith('.jpg') || f.name.endsWith('.jpeg')) mime = 'image/jpeg';
        else if (f.name.endsWith('.zip')) mime = 'application/zip';
        else if (f.name.endsWith('.mp3')) mime = 'audio/mpeg';

        const fileObj = new File([blob], f.name, { type: mime, lastModified: Date.now() });
        fileBlobs.push(fileObj);
      }

      if (typeof navigator !== 'undefined' && navigator.share) {
        let canShareMultiple = false;
        if (typeof navigator.canShare === 'function') {
          try {
            canShareMultiple = navigator.canShare({ files: fileBlobs });
          } catch {
            canShareMultiple = false;
          }
        }

        if (canShareMultiple) {
          await navigator.share({
            title: `Sharing ${selectedFiles.length} files from UNITRO`,
            text: `Selected files from UNITRO Storage`,
            files: fileBlobs,
          });
          triggerToast(`Shared ${selectedFiles.length} files successfully`);
          return;
        }
      }

      // Fallback
      triggerToast(`Sharing ${selectedFiles.length} files...`);
      for (const f of selectedFiles) {
        await handleShareFile(f);
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        console.warn('Share multiple error:', e);
        triggerToast(`Unable to share multiple files.`);
      }
    }
  };

  // Permanently delete all selected files from Firestore and Firebase Storage
  const confirmDeleteSelectedFiles = async () => {
    const idsToDelete = [...selectedRecentFileIds];
    if (idsToDelete.length === 0) return;

    const filesToDelete = filesList.filter((f) => idsToDelete.includes(f.id));
    const count = idsToDelete.length;

    // 1. Immediately remove from UI and close dialog
    setFilesList((prev) => prev.filter((f) => !idsToDelete.includes(f.id)));
    setSelectedRecentFileIds([]);
    setMultiDeleteConfirmOpen(false);
    if (fileToPreview && idsToDelete.includes(fileToPreview.id)) {
      setFileToPreview(null);
    }

    const uid = auth.currentUser?.uid || (userAuth.isSignedIn && userAuth.userUid ? userAuth.userUid : 'guest');

    for (const f of filesToDelete) {
      if (f.pdfUrl && f.pdfUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(f.pdfUrl);
        } catch (e) {}
      }
      try {
        await deleteUserFile(uid, f.id, f.storagePath);
      } catch (e) {
        console.warn('deleteUserFile error for selected file:', e);
      }
    }

    // Directly sync state with Firestore to recalculate counts from authentic records
    if (uid && uid !== 'guest') {
      try {
        const fresh = await fetchUserFiles(uid);
        if (fresh) setFilesList(fresh);
      } catch (err) {
        console.warn('Sync fresh files after bulk delete error:', err);
      }
    }

    if (count > 0 && filesList.length === 0) {
      triggerToast('All files are deleted.');
    } else {
      triggerToast(`Permanently deleted ${count} ${count === 1 ? 'file' : 'files'}.`);
    }
  };

  // Import custom file directly into UNITRO Storage & Firestore
  const handleCustomFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    let category: 'PDFs' | 'Documents' | 'Images' | 'Archives' | 'Audio' = 'Documents';
    if (ext === 'pdf') category = 'PDFs';
    else if (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) category = 'Images';
    else if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) category = 'Archives';
    else if (['mp3', 'wav', 'm4a', 'aac', 'flac'].includes(ext)) category = 'Audio';

    const uid = userAuth.isSignedIn && userAuth.userUid ? userAuth.userUid : 'guest';

    try {
      const savedRecord = await saveUserFile(uid, {
        name: file.name,
        blob: file,
        category,
        size: formatBytesToSize(file.size),
        bytes: file.size,
      });

      setFilesList((prev) => [savedRecord, ...prev.filter((f) => f.id !== savedRecord.id && f.name !== savedRecord.name)]);
    } catch (err) {
      console.warn('Error saving custom uploaded file to Firebase:', err);
      const newFileItem: StoredFileItem = {
        id: `file_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: file.name,
        category: category,
        size: formatBytesToSize(file.size),
        bytes: file.size,
        date: 'Just now',
        starred: false,
        pdfUrl: URL.createObjectURL(file),
        blob: file,
        path: `UNITRO Files/${category}/${file.name}`,
      };
      setFilesList((prev) => [newFileItem, ...prev]);
    }

    triggerToast(`Added ${file.name} to UNITRO storage`);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Handle Newly Generated PDF / File from Any UNITRO Converter
  const handlePdfGenerated = async (newFile: ConvertedPdfFile) => {
    const fileName = newFile.name || (newFile as any).fileName || 'Document.pdf';
    const fileId = newFile.id || `file_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    
    let category: 'PDFs' | 'Documents' | 'Images' | 'Archives' | 'Audio' = 'PDFs';
    const rawCat = (newFile.category || '').toLowerCase();
    if (rawCat.includes('image') || rawCat.includes('png') || rawCat.includes('jpg')) category = 'Images';
    else if (rawCat.includes('doc') || rawCat.includes('word')) category = 'Documents';
    else if (rawCat.includes('archive') || rawCat.includes('zip')) category = 'Archives';
    else if (rawCat.includes('audio') || rawCat.includes('mp3')) category = 'Audio';

    const sizeStr = newFile.size || (newFile as any).sizeFormatted || '0 B';
    const byteCount = typeof newFile.bytes === 'number' ? newFile.bytes : parseSizeToBytes(sizeStr);
    const dateStr = newFile.date || (newFile as any).createdTime || 'Just now';
    const blobToSave = newFile.blob || (newFile as any).pdfBlob;

    const uid = userAuth.isSignedIn && userAuth.userUid ? userAuth.userUid : 'guest';

    if (blobToSave) {
      try {
        const savedRecord = await saveUserFile(uid, {
          name: fileName,
          blob: blobToSave,
          category,
          size: sizeStr,
          bytes: byteCount,
        });
        setFilesList((prev) => [savedRecord, ...prev.filter((f) => f.id !== savedRecord.id && f.name !== savedRecord.name)]);
        triggerToast(`Saved ${fileName} to UNITRO storage`);
        return;
      } catch (err) {
        console.warn('Firebase saveUserFile error for generated PDF:', err);
      }
    }

    const newItem: StoredFileItem = {
      id: fileId,
      name: fileName,
      category: category,
      size: sizeStr,
      bytes: byteCount,
      date: dateStr,
      starred: Boolean(newFile.starred),
      pdfUrl: newFile.pdfUrl || (newFile as any).blobUrl,
      blob: blobToSave,
      path: `UNITRO Files/${category}/${fileName}`,
    };

    setFilesList((prev) => {
      const filtered = prev.filter((f) => f.id !== fileId && f.name !== fileName);
      return [newItem, ...filtered];
    });

    if (userAuth.isSignedIn && userAuth.userUid) {
      try {
        const fileRef = doc(db, `users/${userAuth.userUid}/files`, fileId);
        await setDoc(fileRef, {
          name: fileName,
          category: category,
          size: sizeStr,
          bytes: byteCount,
          date: 'Just now',
          createdAt: new Date().toISOString(),
          path: `UNITRO Files/${category}/${fileName}`,
        });
      } catch (e) {
        console.error('Error saving file record to Firestore:', e);
      }
    }

    triggerToast(`Saved ${fileName} to UNITRO storage`);
  };

  // Firebase Auth Observer for Real-Time Session Persistence
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
      if (user) {
        const createdDate = user.metadata.creationTime
          ? new Date(user.metadata.creationTime).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
          : 'July 2026';

        setUserAuth({
          isSignedIn: true,
          userName: user.displayName || 'Google User',
          userEmail: user.email || 'No Email',
          userPhoto: user.photoURL || null,
          userUid: user.uid,
          memberSince: createdDate,
        });

        // Sync user record to Firestore under users/{uid} with merge: true to avoid offline getDoc read errors
        try {
          const userRef = doc(db, 'users', user.uid);
          await setDoc(
            userRef,
            {
              uid: user.uid,
              displayName: user.displayName || 'Google User',
              email: user.email,
              photoURL: user.photoURL,
              lastLogin: new Date().toISOString(),
            },
            { merge: true }
          );
        } catch (err) {
          console.warn('Firestore user sync operating offline/pending:', err);
        }

        // Auto-redirect if user is already authenticated previously
        setCurrentScreen((prev) => {
          if (prev === 'splash' || prev === 'login') {
            return 'main';
          }
          return prev;
        });
      } else {
        setUserAuth({
          isSignedIn: false,
          userName: 'Guest User',
          userEmail: 'Not Signed In',
          userPhoto: null,
          userUid: '',
          memberSince: '--',
        });
      }
    });

    return () => unsubscribe();
  }, []);

  // Auto-progress Splash Screen
  useEffect(() => {
    if (currentScreen === 'splash') {
      const interval = setInterval(() => {
        setSplashProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            // If already signed in, go straight to main, otherwise login
            if (auth.currentUser) {
              setCurrentScreen('main');
            } else {
              setCurrentScreen('login');
            }
            return 100;
          }
          return prev + 15;
        });
      }, 150);
      return () => clearInterval(interval);
    }
  }, [currentScreen]);

  // Restart Entire Flow
  const handleRestartFlow = () => {
    setSplashProgress(0);
    setOnboardingSlide(0);
    setIsSettingsOpen(false);
    if (!auth.currentUser) {
      setCurrentScreen('splash');
    } else {
      setCurrentScreen('main');
    }
  };

  // Real Google Authentication Trigger via Firebase
  const handleGoogleAuth = async () => {
    setIsSigningIn(true);
    setAuthErrorModal(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      triggerToast(`Welcome back, ${user.displayName || 'Google User'}!`);
      setCurrentScreen('main');
      setActiveTab('home');
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      let errorMsg = "Couldn't sign in. Please try again.";

      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        errorMsg = "Sign-in cancelled.";
      } else if (error.code === 'auth/network-request-failed') {
        errorMsg = "No internet connection.";
      } else if (error.message) {
        errorMsg = error.message;
      }

      setAuthErrorModal(errorMsg);
      triggerToast(errorMsg);
    } finally {
      setIsSigningIn(false);
    }
  };

  // Guest Mode Trigger
  const handleGuestMode = () => {
    setUserAuth({
      isSignedIn: false,
      userName: 'Guest User',
      userEmail: 'Not Signed In',
      userPhoto: null,
      userUid: '',
      memberSince: '--',
    });
    setCurrentScreen('main');
    setActiveTab('home');
  };

  // Real Logout Trigger via Firebase
  const handleLogout = async () => {
    if (!userAuth.isSignedIn) {
      triggerToast('Sign in with Google to enable logout.');
      return;
    }
    try {
      await signOut(auth);
      setUserAuth({
        isSignedIn: false,
        userName: 'Guest User',
        userEmail: 'Not Signed In',
        userPhoto: null,
        userUid: '',
        memberSince: '--',
      });
      triggerToast('Signed out of Google Account.');
      setCurrentScreen('login');
    } catch (error) {
      console.error('Logout error:', error);
      triggerToast('Logout failed. Please try again.');
    }
  };

  // Toggle Starred File
  const toggleStarFile = (id: string) => {
    setFilesList((prev) =>
      prev.map((f) => (f.id === id ? { ...f, starred: !f.starred } : f))
    );
    triggerToast('Updated Starred File status');
  };

  // Quick Action Tools List
  const quickTools = [
    {
      id: 'img_pdf',
      name: 'Image → PDF',
      category: 'Converter',
      desc: 'Convert single or multiple JPG/PNG images into high-quality PDF documents.',
      color: 'from-purple-600 to-pink-500',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: ImageIcon,
    },
    {
      id: 'pdf_word',
      name: 'PDF → Word',
      category: 'Converter',
      desc: 'Extract and format PDF contents into editable Microsoft Word (.docx) files.',
      color: 'from-blue-600 to-cyan-500',
      textColor: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/30',
      icon: FileText,
    },
    {
      id: 'word_pdf',
      name: 'Word → PDF',
      category: 'Converter',
      desc: 'Transform Word documents into standardized, non-editable PDF files.',
      color: 'from-indigo-600 to-purple-500',
      textColor: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      icon: FileType,
    },
    {
      id: 'pdf_merge',
      name: 'Merge PDF',
      category: 'PDF Tools',
      desc: 'Combine two or more PDF files into a single, seamless PDF document with zero quality loss.',
      color: 'from-pink-600 to-rose-500',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: Layers,
    },
    {
      id: 'pdf_split',
      name: 'Split PDF',
      category: 'PDF Tools',
      desc: 'Extract pages, split by page ranges, or separate every page into individual PDFs.',
      color: 'from-purple-600 to-pink-500',
      textColor: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/30',
      icon: Scissors,
    },
    {
      id: 'pdf_numbers',
      name: 'Add Page Numbers',
      category: 'PDF Tools',
      desc: 'Insert customizable sequential page numbers (1, Page 1 of N) with custom positioning and formatting.',
      color: 'from-indigo-600 to-purple-600',
      textColor: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      icon: ListOrdered,
    },
    {
      id: 'compress_workspace',
      name: 'Compressor',
      category: 'Compress Suite',
      desc: 'All-in-one offline compressor for PDFs, Images, and Audio files.',
      color: 'from-pink-600 to-rose-600',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: Zap,
    },
    {
      id: 'pdf_margin',
      name: 'PDF Margin Editor',
      category: 'Compress & Margin',
      desc: 'Add custom coloured borders and padding around existing PDF pages.',
      color: 'from-blue-600 to-indigo-600',
      textColor: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/30',
      icon: Maximize2,
    },
    {
      id: 'jpg_png',
      name: 'JPG → PNG',
      category: 'Image Utility',
      desc: 'Convert lossy JPG images into transparent lossless PNG format.',
      color: 'from-amber-500 to-orange-500',
      textColor: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
      icon: Sparkles,
    },
    {
      id: 'zip_extract',
      name: 'ZIP Extract',
      category: 'Archive',
      desc: 'Uncompress .zip and .rar archives safely to local storage.',
      color: 'from-emerald-600 to-teal-500',
      textColor: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/30',
      icon: FileArchive,
    },
    {
      id: 'zip_create',
      name: 'Create ZIP',
      category: 'Archive',
      desc: 'Compress multiple files and folders into password-protected ZIP archives.',
      color: 'from-teal-600 to-cyan-600',
      textColor: 'text-teal-400',
      bgColor: 'bg-teal-500/10 border-teal-500/30',
      icon: Archive,
    },
    {
      id: 'ai_chat',
      name: 'AI Chat',
      category: 'AI Suite',
      desc: 'Converse with your documents, answer questions, and rewrite text with Gemini AI.',
      color: 'from-fuchsia-600 to-pink-600',
      textColor: 'text-fuchsia-400',
      bgColor: 'bg-fuchsia-500/10 border-fuchsia-500/30',
      icon: Bot,
    },
    {
      id: 'ocr_scan',
      name: 'OCR Scan',
      category: 'AI Suite',
      desc: 'Extract selectable text from photos, receipts, and scanned document images.',
      color: 'from-rose-500 to-pink-500',
      textColor: 'text-rose-400',
      bgColor: 'bg-rose-500/10 border-rose-500/30',
      icon: Scan,
    },
  ];

  const filteredQuickTools = quickTools.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Onboarding Slides Data
  const onboardingSlides = [
    {
      title: 'Complete PDF Suite',
      subtitle: 'Image to PDF, PDF to Word, Merge, Split & Edit.',
      desc: 'Process all your documents instantly on-device with high precision and clean Material 3 design.',
      icon: FileText,
      gradient: 'from-purple-600 to-pink-500',
    },
    {
      title: 'Gemini AI Assistant',
      subtitle: 'Summarize, Extract OCR Text & Translate.',
      desc: 'Ask questions directly to any document or photo and get instant AI answers and key takeaways.',
      icon: Bot,
      gradient: 'from-pink-500 to-purple-600',
    },
    {
      title: 'Universal File Utilities',
      subtitle: 'ZIP Archives, Image Converters & Metadata.',
      desc: 'Compress files, create protected archives, and convert formats with one tap.',
      icon: Archive,
      gradient: 'from-indigo-600 to-pink-500',
    },
    {
      title: 'Cloud Sync & Vault',
      subtitle: 'Sign in with Google for Backup & Cross-Device Access.',
      desc: 'Keep your preferences, recent conversions, and favorited tools synchronized safely.',
      icon: ShieldCheck,
      gradient: 'from-purple-700 to-pink-600',
    },
  ];

  return (
    <div className={`h-[100dvh] max-h-[100dvh] w-full flex flex-col font-sans transition-colors duration-300 relative overflow-hidden ${
      themeMode === 'dark' ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Toast Notification Container */}
      {showToast && (
        <div className="fixed top-4 sm:top-5 left-1/2 -translate-x-1/2 z-50 px-5 sm:px-6 py-3.5 sm:py-4 rounded-2xl bg-slate-900/98 border border-pink-500/50 text-white shadow-2xl shadow-pink-950/40 flex items-center space-x-3.5 max-w-[94%] sm:max-w-md w-auto animate-in fade-in slide-in-from-top-3 duration-200 backdrop-blur-2xl pointer-events-auto select-none ring-1 ring-white/10">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-500/20 to-purple-500/20 border border-pink-500/40 flex items-center justify-center shrink-0 shadow-xs">
            <Info className="w-4 h-4 text-pink-400" />
          </div>
          <span className="leading-snug tracking-normal text-slate-100 font-semibold text-xs sm:text-sm break-words">
            {showToast}
          </span>
        </div>
      )}

      {/* Standalone Installed Android App Container */}
      <div className="flex-1 w-full max-w-4xl mx-auto h-full max-h-full flex flex-col relative shadow-2xl overflow-hidden">
        {/* SCREEN 1: SPLASH SCREEN */}
        {currentScreen === 'splash' && (
          <div className="w-full h-full max-h-[100dvh] flex flex-col items-center justify-between p-6 py-10 text-center animate-fade-in my-auto bg-slate-950 text-white overflow-y-auto">
            <div className="my-auto space-y-6 max-w-sm mx-auto w-full">
              {/* Centered Exact UNITRO App Icon */}
              <div className="relative inline-block">
                <UnitroPinkULogo className="w-32 h-32 sm:w-36 sm:h-36 shadow-2xl shadow-purple-950/60 mx-auto transition-transform hover:scale-105" />
              </div>

              {/* Title & Tagline */}
              <div className="space-y-1.5">
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">UNITRO</h1>
                <p className="text-sm font-bold text-pink-400 tracking-wide">
                  Everything in One Utility
                </p>
              </div>

              {/* Loading Progress Bar */}
              <div className="w-52 mx-auto space-y-2 pt-4">
                <div className="w-full h-1.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-purple-600 via-pink-500 to-rose-500 rounded-full transition-all duration-150"
                    style={{ width: `${splashProgress}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400 font-mono tracking-wider">Loading UNITRO Utilities...</span>
              </div>
            </div>

            <button
              onClick={() => setCurrentScreen('login')}
              className="w-full max-w-xs py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 text-white font-extrabold text-xs shadow-lg active:scale-95 transition-all flex items-center justify-center space-x-2 cursor-pointer hover:shadow-pink-500/25"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* SCREEN 2: LOGIN SCREEN */}
        {currentScreen === 'login' && (
          <div className="w-full h-full max-h-[100dvh] flex flex-col justify-between p-6 py-8 animate-fade-in max-w-md mx-auto bg-slate-950 text-white overflow-y-auto">
            {/* Header Back Button */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentScreen('splash')}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="w-8" />
            </div>

            {/* Auth Main Card */}
            <div className="space-y-6 text-center my-auto w-full">
              {/* Official UNITRO App Icon */}
              <div className="relative inline-block">
                <UnitroPinkULogo className="w-24 h-24 sm:w-28 sm:h-28 shadow-2xl shadow-purple-950/70 mx-auto" />
              </div>

              {/* Title & Tagline */}
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">UNITRO</h2>
                <p className="text-xs sm:text-sm font-bold text-pink-400">
                  Everything in One Utility
                </p>
              </div>

              {/* Auth Actions: Continue with Google & Stay Logged Out */}
              <div className="space-y-3 pt-4">
                {/* 1. Continue with Google */}
                <button
                  disabled={isSigningIn}
                  onClick={handleGoogleAuth}
                  className={`w-full py-3.5 px-4 rounded-2xl font-extrabold text-xs flex items-center justify-center space-x-3 shadow-lg transition-all cursor-pointer ${
                    isSigningIn
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-white text-slate-950 active:scale-98 hover:bg-slate-100 hover:shadow-white/10'
                  }`}
                >
                  {isSigningIn ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
                      <span>Signing you in with Google...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.28v3.15C3.25 21.3 7.31 24 12 24z" />
                        <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.28C.46 8.2.002 10.04.002 12s.46 3.8 1.28 5.42l4-3.15z" />
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.58l4 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                      </svg>
                      <span>Continue with Google</span>
                    </>
                  )}
                </button>

                {/* 2. Stay Logged Out */}
                <button
                  disabled={isSigningIn}
                  onClick={handleGuestMode}
                  className="w-full py-3.5 px-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-slate-200 font-bold text-xs active:scale-98 transition-all hover:bg-slate-800 hover:border-slate-700 disabled:opacity-50 cursor-pointer flex items-center justify-center space-x-2"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-400 rotate-180" />
                  <span>Stay Logged Out</span>
                </button>
              </div>

              {/* Material 3 Auth Error Modal / Banner */}
              {authErrorModal && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between animate-fade-in text-left">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{authErrorModal}</span>
                  </div>
                  <button
                    onClick={() => setAuthErrorModal(null)}
                    className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-300 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <p className="text-[10px] text-slate-500 leading-relaxed max-w-[260px] mx-auto pt-2">
                "Stay Logged Out" lets you use all UNITRO utilities directly without an account.
              </p>
            </div>

            <div className="text-center">
              <span className="text-[10px] text-slate-600 font-mono">UNITRO v2.6 • Offline & Cloud Ready</span>
            </div>
          </div>
        )}

        {/* SCREEN 4: MAIN APPLICATION */}
        {currentScreen === 'main' && (
          <div className="w-full h-full max-h-full flex flex-col relative flex-1 overflow-hidden">
            {/* NATIVE ANDROID APP HEADER */}
            {!(activeTab === 'ai' && !isSettingsOpen) && (
              <div
                className={`px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between border-b z-30 shrink-0 backdrop-blur-xl transition-colors ${
                  themeMode === 'dark' ? 'border-slate-800/80 bg-slate-950/90 text-white' : 'border-slate-200 bg-white/90 text-slate-900'
                }`}
              >
                {/* Left: UNITRO Branding */}
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 via-pink-500 to-rose-500 p-0.5 shadow-md flex items-center justify-center shrink-0">
                    <div className={`w-full h-full rounded-[10px] flex items-center justify-center ${
                      themeMode === 'dark' ? 'bg-slate-950' : 'bg-white'
                    }`}>
                      <UnitroPinkULogo className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <h1 className="font-extrabold text-sm tracking-wider flex items-center space-x-1.5">
                      <span>UNITRO</span>
                    </h1>
                    <p className="text-[10px] font-medium text-pink-500 -mt-0.5">
                      One App. Every Utility.
                    </p>
                  </div>
                </div>

                {/* Right Actions: Notification Bell + Settings Icon beside it */}
                <div className="flex items-center space-x-2">
                  {/* Notification Bell */}
                  <button
                    onClick={() => {
                      setIsNotificationsOpen((prev) => !prev);
                      if (!isNotificationsOpen) setIsSettingsOpen(false);
                    }}
                    className={`p-2 rounded-xl transition-all relative cursor-pointer ${
                      isNotificationsOpen
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-500/25'
                        : themeMode === 'dark'
                        ? 'hover:bg-slate-900 text-slate-300'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                    title="Notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {/* Notification Dot shown when unread notifications exist */}
                    {unreadNotificationsCount > 0 && (
                      <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-pink-500 ring-2 ${
                        themeMode === 'dark' ? 'ring-slate-950' : 'ring-white'
                      } animate-pulse`} />
                    )}
                  </button>

                  {/* Settings Icon placed beside notification bell */}
                  <button
                    onClick={() => {
                      setIsSettingsOpen((prev) => !prev);
                      setSettingsSubView('main');
                      if (!isSettingsOpen) setIsNotificationsOpen(false);
                    }}
                    className={`p-2 rounded-xl transition-all cursor-pointer ${
                      isSettingsOpen
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-500/25'
                        : themeMode === 'dark'
                        ? 'hover:bg-slate-900 text-slate-300'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                    title="UNITRO Settings"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* SMART PERSONALIZED NOTIFICATIONS MODAL / DROPDOWN */}
            {isNotificationsOpen && (
              <div className={`px-4 py-2 border-b animate-fade-in z-30 ${
                themeMode === 'dark'
                  ? 'border-slate-800 bg-slate-950/95 backdrop-blur-xl text-white'
                  : 'border-slate-200 bg-white/98 backdrop-blur-xl text-slate-900 shadow-xl'
              }`}>
                <div className={`flex items-center justify-between pb-2 border-b ${
                  themeMode === 'dark' ? 'border-slate-900' : 'border-slate-100'
                }`}>
                  <div className="flex items-center space-x-2">
                    <Bell className="w-3.5 h-3.5 text-pink-500" />
                    <span className="font-extrabold text-xs">Notifications</span>
                    {unreadNotificationsCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-pink-500/10 text-pink-500 font-mono text-[9px] font-bold">
                        {unreadNotificationsCount} new
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-3">
                    {unreadNotificationsCount > 0 && (
                      <button
                        onClick={markAllNotificationsAsRead}
                        className="text-[10px] font-bold text-pink-500 hover:text-pink-600 transition-colors cursor-pointer"
                      >
                        Mark all as read
                      </button>
                    )}
                    <button
                      onClick={() => setIsNotificationsOpen(false)}
                      className={`p-1 rounded-lg transition-colors cursor-pointer ${
                        themeMode === 'dark' ? 'hover:bg-slate-900 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Notifications List */}
                <div className="py-2 space-y-2 max-h-72 overflow-y-auto no-scrollbar">
                  {notifications.length === 0 ? (
                    <div className="py-6 text-center text-slate-500 text-xs">
                      No new notifications right now.
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => markSingleNotificationRead(notif.id)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer ${
                          !notif.read
                            ? themeMode === 'dark'
                              ? 'bg-slate-900/90 border-pink-500/30 text-white shadow-sm'
                              : 'bg-pink-50/70 border-pink-200 text-slate-900 shadow-sm'
                            : themeMode === 'dark'
                            ? 'bg-slate-900/40 border-slate-800 text-slate-300 hover:bg-slate-900/60'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-0.5 pr-2">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-xs">{notif.title}</span>
                              <span className="px-1.5 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[8px] font-bold">
                                {notif.category}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed pt-0.5">
                              {notif.message}
                            </p>
                          </div>
                          {!notif.read && (
                            <span className="w-2 h-2 rounded-full bg-pink-500 shrink-0 mt-1" />
                          )}
                        </div>
                        <div className="pt-2 flex items-center justify-between text-[9px] text-slate-400 dark:text-slate-500 font-mono">
                          <span>UNITRO Smart Utility</span>
                          <span>{new Date(notif.timestamp).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

                {/* MAIN CONTENT VIEWPORT */}
                <div className={`flex-1 min-h-0 ${activeTab === 'ai' && !isSettingsOpen ? 'p-0 flex flex-col h-full overflow-hidden' : 'overflow-y-auto overscroll-contain no-scrollbar p-3.5 sm:p-4 space-y-4 pb-6 sm:pb-8'}`}>
                  {/* SETTINGS VIEW OVERLAY (OPENED FROM TOP BAR BESIDE NOTIFICATION BELL) */}
                  {isSettingsOpen ? (
                    <div className="space-y-4 animate-fade-in">
                      {/* Settings Top Header */}
                      <div className={`flex items-center justify-between border-b pb-3.5 transition-colors ${
                        themeMode === 'dark' ? 'border-slate-800' : 'border-slate-200'
                      }`}>
                        <div className="flex items-center space-x-2.5">
                          <button
                            onClick={() => {
                              if (settingsSubView !== 'main') {
                                setSettingsSubView('main');
                              } else {
                                setIsSettingsOpen(false);
                              }
                            }}
                            className={`p-2 rounded-xl border transition-all cursor-pointer ${
                              themeMode === 'dark'
                                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
                                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 shadow-sm'
                            }`}
                            title="Back"
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                          <div>
                            <h3 className="font-extrabold text-sm tracking-tight flex items-center space-x-1.5">
                              <span>
                                {settingsSubView === 'main' && 'Settings'}
                                {settingsSubView === 'about' && 'About UNITRO'}
                                {settingsSubView === 'privacy' && 'Privacy Policy'}
                                {settingsSubView === 'terms' && 'Terms & Conditions'}
                                {settingsSubView === 'help' && 'Help & Support'}
                              </span>
                            </h3>
                            <p className="text-[10px] text-pink-500 font-semibold -mt-0.5">
                              {settingsSubView === 'main' ? 'App Preferences & Details' : 'UNITRO All-in-One Utility'}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setIsSettingsOpen(false)}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs transition-all cursor-pointer shadow-md shadow-pink-500/25 active:scale-95"
                        >
                          Done
                        </button>
                      </div>

                      {/* Settings Main Sub-View */}
                      {settingsSubView === 'main' && (
                        <div className="space-y-4">
                          {/* Appearance Group with Clean Light & Dark Themes + Pink/Purple Accents */}
                          <div className="space-y-2">
                            <span className="text-[10px] font-extrabold text-pink-500 uppercase tracking-wider flex items-center space-x-1.5">
                              <Sun className="w-3.5 h-3.5 text-pink-500" />
                              <span>Appearance</span>
                            </span>
                            
                            <div className={`p-4 rounded-2xl border transition-all ${
                              themeMode === 'dark'
                                ? 'bg-slate-900/90 border-slate-800 shadow-sm'
                                : 'bg-white border-slate-200/90 shadow-sm hover:shadow-md'
                            }`}>
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center space-x-3">
                                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shrink-0 ${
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
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                      Choose between Light and Dark themes
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Interactive 2-Way Segmented Control (Light and Dark Only) */}
                              <div className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl border ${
                                themeMode === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-slate-100/90 border-slate-200'
                              }`}>
                                <button
                                  type="button"
                                  onClick={() => setThemeMode('light')}
                                  className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                                    themeMode === 'light'
                                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-500/25'
                                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                  }`}
                                >
                                  <Sun className="w-3.5 h-3.5" />
                                  <span>Light</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setThemeMode('dark')}
                                  className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                                    themeMode === 'dark'
                                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-500/25'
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
                            <span className="text-[10px] font-extrabold text-pink-500 uppercase tracking-wider flex items-center space-x-1.5">
                              <Globe className="w-3.5 h-3.5 text-pink-500" />
                              <span>Preferences</span>
                            </span>
                            <div className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                              themeMode === 'dark'
                                ? 'bg-slate-900/90 border-slate-800 shadow-sm'
                                : 'bg-white border-slate-200/90 shadow-sm hover:shadow-md'
                            }`}>
                              <div className="flex items-center space-x-3">
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shrink-0 ${
                                  themeMode === 'dark' ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-500/10 text-purple-600'
                                }`}>
                                  <Globe className="w-4 h-4" />
                                </div>
                                <div>
                                  <h4 className="font-extrabold text-xs">Language</h4>
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400">English (US)</p>
                                </div>
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/30">
                                Default
                              </span>
                            </div>
                          </div>

                          {/* General Group */}
                          <div className="space-y-2">
                            <span className="text-[10px] font-extrabold text-pink-500 uppercase tracking-wider flex items-center space-x-1.5">
                              <Layers className="w-3.5 h-3.5 text-pink-500" />
                              <span>General</span>
                            </span>
                            <div className={`p-2 rounded-2xl border divide-y transition-all ${
                              themeMode === 'dark'
                                ? 'bg-slate-900/90 border-slate-800 divide-slate-800/80 shadow-sm'
                                : 'bg-white border-slate-200/90 divide-slate-100 shadow-sm hover:shadow-md'
                            }`}>
                              <div
                                onClick={() => setSettingsSubView('about')}
                                className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl hover:bg-purple-500/5 transition-all group"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                                    themeMode === 'dark' ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-500/10 text-purple-600'
                                  }`}>
                                    <Info className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <span className="font-extrabold text-xs group-hover:text-pink-500 transition-colors">About UNITRO</span>
                                    <p className="text-[10px] text-slate-400">App overview, version & logo</p>
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-pink-500 group-hover:translate-x-0.5 transition-all" />
                              </div>

                              <div
                                onClick={() => setSettingsSubView('privacy')}
                                className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl hover:bg-purple-500/5 transition-all group"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                                    themeMode === 'dark' ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-500/10 text-purple-600'
                                  }`}>
                                    <ShieldCheck className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <span className="font-extrabold text-xs group-hover:text-pink-500 transition-colors">Privacy Policy</span>
                                    <p className="text-[10px] text-slate-400">Local encryption & data safety</p>
                                  </div>
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-pink-500 transition-colors" />
                              </div>

                              <div
                                onClick={() => setSettingsSubView('terms')}
                                className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl hover:bg-purple-500/5 transition-all group"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                                    themeMode === 'dark' ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-500/10 text-purple-600'
                                  }`}>
                                    <FileText className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <span className="font-extrabold text-xs group-hover:text-pink-500 transition-colors">Terms & Conditions</span>
                                    <p className="text-[10px] text-slate-400">Legal agreements & usage</p>
                                  </div>
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-pink-500 transition-colors" />
                              </div>

                              <div
                                onClick={() => setSettingsSubView('help')}
                                className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl hover:bg-purple-500/5 transition-all group"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                                    themeMode === 'dark' ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-500/10 text-purple-600'
                                  }`}>
                                    <HelpCircle className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <span className="font-extrabold text-xs group-hover:text-pink-500 transition-colors">Help & Support</span>
                                    <p className="text-[10px] text-slate-400">FAQs & guide to features</p>
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-pink-500 group-hover:translate-x-0.5 transition-all" />
                              </div>
                            </div>
                          </div>

                          {/* Community & Share */}
                          <div className="space-y-2">
                            <span className="text-[10px] font-extrabold text-pink-500 uppercase tracking-wider flex items-center space-x-1.5">
                              <Star className="w-3.5 h-3.5 text-pink-500" />
                              <span>Community</span>
                            </span>
                            <div className={`p-2 rounded-2xl border divide-y transition-all ${
                              themeMode === 'dark'
                                ? 'bg-slate-900/90 border-slate-800 divide-slate-800/80 shadow-sm'
                                : 'bg-white border-slate-200/90 divide-slate-100 shadow-sm hover:shadow-md'
                            }`}>
                              <div
                                onClick={() => triggerToast("Thank you for your 5-star support for UNITRO!")}
                                className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl hover:bg-pink-500/5 transition-all group"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                                    themeMode === 'dark' ? 'bg-pink-500/10 text-pink-400' : 'bg-pink-500/10 text-pink-600'
                                  }`}>
                                    <Star className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <span className="font-extrabold text-xs group-hover:text-pink-500 transition-colors">Rate UNITRO</span>
                                    <p className="text-[10px] text-slate-400">Leave a rating and review</p>
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-pink-500 group-hover:translate-x-0.5 transition-all" />
                              </div>

                              <div
                                onClick={async () => {
                                  if (typeof navigator !== 'undefined' && navigator.share) {
                                    try {
                                      await navigator.share({
                                        title: 'UNITRO - All-in-One Utility',
                                        text: 'Check out UNITRO All-in-One mobile utility application!',
                                        url: window.location.href,
                                      });
                                    } catch (e) {
                                      triggerToast("Sharing link copied to clipboard.");
                                    }
                                  } else {
                                    triggerToast("Sharing link copied to clipboard.");
                                  }
                                }}
                                className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl hover:bg-pink-500/5 transition-all group"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                                    themeMode === 'dark' ? 'bg-pink-500/10 text-pink-400' : 'bg-pink-500/10 text-pink-600'
                                  }`}>
                                    <Share2 className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <span className="font-extrabold text-xs group-hover:text-pink-500 transition-colors">Share App</span>
                                    <p className="text-[10px] text-slate-400">Invite friends and colleagues</p>
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-pink-500 group-hover:translate-x-0.5 transition-all" />
                              </div>
                            </div>
                          </div>

                          {/* Footer with exact Logo and version */}
                          <div className="pt-2 text-center space-y-1">
                            <div className="flex items-center justify-center space-x-2">
                              <UnitroPinkULogo className="w-5 h-5" />
                              <span className="text-[11px] font-extrabold tracking-wider">UNITRO</span>
                            </div>
                            <p className="text-[9px] text-slate-400 font-mono">
                              v1.0.0 (Build 100) • Offline & Cloud Ready
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Settings About Sub-View */}
                      {settingsSubView === 'about' && (
                        <div className="space-y-4 py-2 animate-fade-in">
                          <div className={`p-6 rounded-3xl border text-center space-y-4 ${
                            themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
                          }`}>
                            {/* Exact Attached UNITRO Logo */}
                            <div className="relative inline-block">
                              <UnitroPinkULogo className="w-24 h-24 sm:w-28 sm:h-28 shadow-xl mx-auto transition-transform hover:scale-105" />
                            </div>

                            <div className="space-y-1">
                              <h2 className="text-2xl font-black tracking-tight">UNITRO</h2>
                              <p className="text-xs font-extrabold text-pink-500 uppercase tracking-widest">
                                One App. Every Utility.
                              </p>
                            </div>

                            <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed max-w-sm mx-auto">
                              UNITRO is an AI-powered all-in-one utility platform combining PDF tools, Gemini AI assistant, file conversion, OCR scanning, and ZIP utilities into one flagship mobile workspace.
                            </p>

                            <div className="grid grid-cols-2 gap-2 pt-2 text-left">
                              <div className={`p-3 rounded-2xl border ${
                                themeMode === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-purple-50/60 border-purple-100'
                              }`}>
                                <span className="text-[10px] font-extrabold text-purple-500 block">PDF SUITE</span>
                                <span className="text-xs font-bold">10+ Converters</span>
                              </div>
                              <div className={`p-3 rounded-2xl border ${
                                themeMode === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-pink-50/60 border-pink-100'
                              }`}>
                                <span className="text-[10px] font-extrabold text-pink-500 block">AI CHAT</span>
                                <span className="text-xs font-bold">Report Assistant</span>
                              </div>
                            </div>

                            <div className="pt-2 text-[10px] text-slate-400 font-mono">
                              Version 1.0.0 (Build 100)
                            </div>
                          </div>

                          <button
                            onClick={() => setSettingsSubView('main')}
                            className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs shadow-md shadow-pink-500/25 active:scale-98 transition-all cursor-pointer"
                          >
                            Back to Settings
                          </button>
                        </div>
                      )}

                      {/* Settings Privacy & Terms Sub-View */}
                      {(settingsSubView === 'privacy' || settingsSubView === 'terms') && (
                        <div className="space-y-4 py-2 animate-fade-in">
                          <div className={`p-5 rounded-3xl border space-y-3.5 ${
                            themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
                          }`}>
                            <div className="flex items-center space-x-2.5">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold shrink-0 ${
                                themeMode === 'dark' ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-500/10 text-purple-600'
                              }`}>
                                <ShieldCheck className="w-4 h-4" />
                              </div>
                              <div>
                                <h4 className="font-extrabold text-xs">
                                  {settingsSubView === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
                                </h4>
                                <p className="text-[10px] text-slate-400">Security & terms overview</p>
                              </div>
                            </div>

                            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                              UNITRO values user privacy and data security. All file conversions, OCR text extraction, and archive operations run locally in browser sandboxes or via secure encrypted SSL endpoints.
                            </p>

                            <div className={`p-3.5 rounded-2xl border space-y-1 ${
                              themeMode === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-purple-50/50 border-purple-100'
                            }`}>
                              <h5 className="font-bold text-pink-500 text-xs">Google OAuth 2.0 Security</h5>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                Authentication tokens and account credentials are managed securely via Firebase Auth and standard browser security sandboxing.
                              </p>
                            </div>

                            <div className={`p-3.5 rounded-2xl border space-y-1 ${
                              themeMode === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-pink-50/50 border-pink-100'
                            }`}>
                              <h5 className="font-bold text-pink-500 text-xs">Local & Client-First Architecture</h5>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                Your files remain in your local storage session and are not shared with unauthorized third parties.
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => setSettingsSubView('main')}
                            className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs shadow-md shadow-pink-500/25 active:scale-98 transition-all cursor-pointer"
                          >
                            Back to Settings
                          </button>
                        </div>
                      )}

                      {/* Settings Help Sub-View */}
                      {settingsSubView === 'help' && (
                        <div className="space-y-4 py-2 animate-fade-in">
                          <div className={`p-5 rounded-3xl border space-y-3 ${
                            themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90 shadow-sm'
                          }`}>
                            <div className="flex items-center space-x-2.5 mb-2">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold shrink-0 ${
                                themeMode === 'dark' ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-500/10 text-purple-600'
                              }`}>
                                <HelpCircle className="w-4 h-4" />
                              </div>
                              <div>
                                <h4 className="font-extrabold text-xs">Frequently Asked Questions</h4>
                                <p className="text-[10px] text-slate-400">Quick guides and answers</p>
                              </div>
                            </div>

                            <div className={`p-3.5 rounded-2xl border space-y-1 ${
                              themeMode === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-purple-50/50 border-purple-100'
                            }`}>
                              <h5 className="font-bold text-pink-500 text-xs">How do I convert PDFs and Word files?</h5>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                Tap on Image → PDF or PDF → Word from the Home tab or the PDF Tools workspace to open the converter modal.
                              </p>
                            </div>

                            <div className={`p-3.5 rounded-2xl border space-y-1 ${
                              themeMode === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-purple-50/50 border-purple-100'
                            }`}>
                              <h5 className="font-bold text-pink-500 text-xs">Is Google Sign-in required?</h5>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                Guest mode gives full local access to all tools. Google Sign-in enables cross-device cloud sync and storage backup.
                              </p>
                            </div>

                            <div className={`p-3.5 rounded-2xl border space-y-1 ${
                              themeMode === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-purple-50/50 border-purple-100'
                            }`}>
                              <h5 className="font-bold text-pink-500 text-xs">How does the AI Report Chat work?</h5>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                Select the AI tab in the bottom bar to chat with the Gemini assistant, generate academic summaries, and create formal reports.
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => setSettingsSubView('main')}
                            className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs shadow-md shadow-pink-500/25 active:scale-98 transition-all cursor-pointer"
                          >
                            Back to Settings
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* TAB 1: HOME */}
                      {activeTab === 'home' && (
                        <div className="space-y-4 animate-fade-in pb-2">
                          {/* UNITRO Tagline Header Card */}
                          <div className={`p-4 sm:p-5 rounded-3xl border transition-all shadow-sm ${
                            themeMode === 'dark'
                              ? 'bg-gradient-to-br from-purple-950/40 via-slate-900/90 to-slate-900 border-purple-500/20 text-white shadow-purple-950/20'
                              : 'bg-gradient-to-br from-purple-50/70 via-pink-50/40 to-white border-purple-100 text-slate-900'
                          }`}>
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center text-white shadow-md shadow-pink-500/20 shrink-0">
                                <Sparkles className="w-5 h-5" />
                              </div>
                              <div>
                                <h3 className={`font-black text-base sm:text-lg tracking-tight ${themeMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                                  Smart Document & Utility Suite
                                </h3>
                                <p className={`text-xs ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                                  All-in-one offline utilities for documents, media, and file management
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* 2-COLUMN GRID OF LARGE SQUARE / CARD TILES */}
                          <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            {/* 1. PDF Tools */}
                            <div
                              onClick={() => setSelectedTool({ id: 'pdf_tools_workspace', name: 'PDF Tools' })}
                              className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer active:scale-98 flex flex-col justify-between min-h-[140px] sm:min-h-[160px] group shadow-sm hover:shadow-md ${
                                themeMode === 'dark'
                                  ? 'bg-slate-900/90 border-slate-800 hover:border-purple-500/50 hover:bg-slate-900'
                                  : 'bg-white border-slate-200/90 hover:border-purple-300 hover:shadow-lg'
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-purple-950/30 group-hover:scale-105 transition-transform">
                                  <FileText className="w-6 h-6" />
                                </div>
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                                  themeMode === 'dark'
                                    ? 'bg-slate-800 text-slate-400 group-hover:bg-purple-600 group-hover:text-white'
                                    : 'bg-slate-100 text-slate-500 group-hover:bg-purple-600 group-hover:text-white'
                                }`}>
                                  <ChevronRight className="w-4 h-4" />
                                </div>
                              </div>

                              <div className="space-y-0.5 pt-2">
                                <h5 className={`font-extrabold text-sm sm:text-base tracking-tight transition-colors ${
                                  themeMode === 'dark' ? 'text-white group-hover:text-purple-300' : 'text-slate-900 group-hover:text-purple-700'
                                }`}>
                                  PDF Tools
                                </h5>
                                <p className={`text-[11px] leading-tight ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Merge, split, extract & edit PDFs
                                </p>
                              </div>
                            </div>

                            {/* 2. Compressor */}
                            <div
                              onClick={() => setSelectedTool({ id: 'compress_workspace', name: 'Compressor' })}
                              className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer active:scale-98 flex flex-col justify-between min-h-[140px] sm:min-h-[160px] group shadow-sm hover:shadow-md ${
                                themeMode === 'dark'
                                  ? 'bg-slate-900/90 border-slate-800 hover:border-pink-500/50 hover:bg-slate-900'
                                  : 'bg-white border-slate-200/90 hover:border-pink-300 hover:shadow-lg'
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-600 to-rose-600 flex items-center justify-center text-white shadow-lg shadow-pink-950/30 group-hover:scale-105 transition-transform">
                                  <Zap className="w-6 h-6" />
                                </div>
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                                  themeMode === 'dark'
                                    ? 'bg-slate-800 text-slate-400 group-hover:bg-pink-600 group-hover:text-white'
                                    : 'bg-slate-100 text-slate-500 group-hover:bg-pink-600 group-hover:text-white'
                                }`}>
                                  <ChevronRight className="w-4 h-4" />
                                </div>
                              </div>

                              <div className="space-y-0.5 pt-2">
                                <h5 className={`font-extrabold text-sm sm:text-base tracking-tight transition-colors ${
                                  themeMode === 'dark' ? 'text-white group-hover:text-pink-300' : 'text-slate-900 group-hover:text-pink-700'
                                }`}>
                                  Compressor
                                </h5>
                                <p className={`text-[11px] leading-tight ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Shrink PDF, image & audio size
                                </p>
                              </div>
                            </div>

                            {/* 3. Archive Tools */}
                            <div
                              onClick={() => setSelectedTool({ id: 'archive_workspace', name: 'Archive Tools' })}
                              className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer active:scale-98 flex flex-col justify-between min-h-[140px] sm:min-h-[160px] group shadow-sm hover:shadow-md ${
                                themeMode === 'dark'
                                  ? 'bg-slate-900/90 border-slate-800 hover:border-emerald-500/50 hover:bg-slate-900'
                                  : 'bg-white border-slate-200/90 hover:border-emerald-300 hover:shadow-lg'
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-950/30 group-hover:scale-105 transition-transform">
                                  <Archive className="w-6 h-6" />
                                </div>
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                                  themeMode === 'dark'
                                    ? 'bg-slate-800 text-slate-400 group-hover:bg-emerald-600 group-hover:text-white'
                                    : 'bg-slate-100 text-slate-500 group-hover:bg-emerald-600 group-hover:text-white'
                                }`}>
                                  <ChevronRight className="w-4 h-4" />
                                </div>
                              </div>

                              <div className="space-y-0.5 pt-2">
                                <h5 className={`font-extrabold text-sm sm:text-base tracking-tight transition-colors ${
                                  themeMode === 'dark' ? 'text-white group-hover:text-emerald-300' : 'text-slate-900 group-hover:text-emerald-700'
                                }`}>
                                  Archive Tools
                                </h5>
                                <p className={`text-[11px] leading-tight ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Create & extract ZIP archives
                                </p>
                              </div>
                            </div>

                            {/* 4. Image Converters */}
                            <div
                              onClick={() => setSelectedTool({ id: 'image_workspace', name: 'Image Converters' })}
                              className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer active:scale-98 flex flex-col justify-between min-h-[140px] sm:min-h-[160px] group shadow-sm hover:shadow-md ${
                                themeMode === 'dark'
                                  ? 'bg-slate-900/90 border-slate-800 hover:border-amber-500/50 hover:bg-slate-900'
                                  : 'bg-white border-slate-200/90 hover:border-amber-300 hover:shadow-lg'
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-amber-950/30 group-hover:scale-105 transition-transform">
                                  <ImageIcon className="w-6 h-6" />
                                </div>
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                                  themeMode === 'dark'
                                    ? 'bg-slate-800 text-slate-400 group-hover:bg-amber-600 group-hover:text-white'
                                    : 'bg-slate-100 text-slate-500 group-hover:bg-amber-600 group-hover:text-white'
                                }`}>
                                  <ChevronRight className="w-4 h-4" />
                                </div>
                              </div>

                              <div className="space-y-0.5 pt-2">
                                <h5 className={`font-extrabold text-sm sm:text-base tracking-tight transition-colors ${
                                  themeMode === 'dark' ? 'text-white group-hover:text-amber-300' : 'text-slate-900 group-hover:text-amber-700'
                                }`}>
                                  Image Converters
                                </h5>
                                <p className={`text-[11px] leading-tight ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Convert PNG graphics to JPG
                                </p>
                              </div>
                            </div>

                            {/* 5. PDF Border (Margin) */}
                            <div
                              onClick={() => setSelectedTool({ id: 'pdf_margin', name: 'PDF Border (Margin)' })}
                              className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer active:scale-98 flex flex-col justify-between min-h-[140px] sm:min-h-[160px] group shadow-sm hover:shadow-md ${
                                themeMode === 'dark'
                                  ? 'bg-slate-900/90 border-slate-800 hover:border-blue-500/50 hover:bg-slate-900'
                                  : 'bg-white border-slate-200/90 hover:border-blue-300 hover:shadow-lg'
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-950/30 group-hover:scale-105 transition-transform">
                                  <Maximize2 className="w-6 h-6" />
                                </div>
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                                  themeMode === 'dark'
                                    ? 'bg-slate-800 text-slate-400 group-hover:bg-blue-600 group-hover:text-white'
                                    : 'bg-slate-100 text-slate-500 group-hover:bg-blue-600 group-hover:text-white'
                                }`}>
                                  <ChevronRight className="w-4 h-4" />
                                </div>
                              </div>

                              <div className="space-y-0.5 pt-2">
                                <h5 className={`font-extrabold text-sm sm:text-base tracking-tight transition-colors ${
                                  themeMode === 'dark' ? 'text-white group-hover:text-blue-300' : 'text-slate-900 group-hover:text-blue-700'
                                }`}>
                                  PDF Border (Margin)
                                </h5>
                                <p className={`text-[11px] leading-tight ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Add colored borders & margins
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 2: FILES & GENERATED OUTPUT MANAGER */}
                      {activeTab === 'files' && (
                        <div className="space-y-3 animate-fade-in">
                          {/* Clean Header */}
                          <div className="flex items-center justify-between">
                            <h3 className={`font-extrabold text-sm flex items-center space-x-2 ${themeMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                              <Folder className="w-4 h-4 text-pink-400" />
                              <span>UNITRO Generated Files</span>
                            </h3>

                            {/* Select All / Deselect Action Header Button */}
                            {filteredFiles.length > 0 && (
                              <button
                                onClick={() => {
                                  const allFilteredIds = filteredFiles.map((f) => f.id);
                                  const allSelected = allFilteredIds.every((id) => selectedRecentFileIds.includes(id));
                                  if (allSelected) {
                                    // Deselect filtered files
                                    setSelectedRecentFileIds((prev) => prev.filter((id) => !allFilteredIds.includes(id)));
                                  } else {
                                    // Select all filtered files
                                    setSelectedRecentFileIds((prev) => Array.from(new Set([...prev, ...allFilteredIds])));
                                  }
                                }}
                                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-xl text-xs font-bold active:scale-95 transition-all cursor-pointer ${
                                  themeMode === 'dark'
                                    ? 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-pink-500/40'
                                    : 'bg-white border border-slate-200 text-slate-700 hover:text-slate-900 hover:border-pink-500 shadow-sm'
                                }`}
                              >
                                {filteredFiles.length > 0 && filteredFiles.every((f) => selectedRecentFileIds.includes(f.id)) ? (
                                  <>
                                    <CheckSquare className="w-3.5 h-3.5 text-pink-400" />
                                    <span className="text-pink-300">Deselect All</span>
                                  </>
                                ) : (
                                  <>
                                    <Square className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Select All ({filteredFiles.length})</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {/* Search Bar for Generated Files */}
                          <div className="relative">
                            <div className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-2xl border transition-all ${
                              themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
                            }`}>
                              <Search className="w-4 h-4 text-pink-500 shrink-0" />
                              <input
                                type="text"
                                value={filesTabSearchQuery}
                                onChange={(e) => setFilesTabSearchQuery(e.target.value)}
                                placeholder="Search generated files..."
                                className="w-full bg-transparent text-xs focus:outline-none placeholder:text-slate-400 font-medium"
                              />
                              {filesTabSearchQuery && (
                                <button
                                  onClick={() => setFilesTabSearchQuery('')}
                                  className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Multi-File Selection Action Bar with Prominent Delete Action */}
                          {selectedRecentFileIds.length > 0 && (
                            <div className="p-2.5 rounded-2xl bg-gradient-to-r from-purple-950/70 via-slate-900 to-pink-950/70 border border-pink-500/40 flex items-center justify-between text-xs animate-fade-in shadow-lg">
                              <div className="flex items-center space-x-2 pl-1">
                                <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
                                <span className="font-extrabold text-white text-xs">
                                  {selectedRecentFileIds.length} {selectedRecentFileIds.length === 1 ? 'file' : 'files'} selected
                                </span>
                              </div>
                              <div className="flex items-center space-x-1.5">
                                <button
                                  onClick={handleShareSelectedFiles}
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-pink-300 font-bold text-[11px] flex items-center space-x-1 hover:bg-slate-750 active:scale-95 transition-all cursor-pointer"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                  <span>Share</span>
                                </button>
                                <button
                                  onClick={() => setMultiDeleteConfirmOpen(true)}
                                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-extrabold text-[11px] flex items-center space-x-1.5 shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete ({selectedRecentFileIds.length})</span>
                                </button>
                                <button
                                  onClick={() => setSelectedRecentFileIds([])}
                                  className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                                  title="Clear selection"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Slightly Larger, Bold & Easy-to-Tap Category Tabs */}
                          <div className="flex space-x-2 overflow-x-auto no-scrollbar py-0.5">
                            {(
                              [
                                { id: 'All', label: 'All', count: filesList.length },
                                { id: 'PDFs', label: 'PDFs', count: categoryStats.pdf.count },
                                { id: 'Documents', label: 'Documents', count: categoryStats.docs.count },
                                { id: 'Images', label: 'Images', count: categoryStats.images.count },
                                { id: 'Archives', label: 'Archives', count: categoryStats.zip.count },
                                { id: 'Audio', label: 'Audio', count: categoryStats.audio.count },
                              ] as const
                            ).map((cat) => (
                              <button
                                key={cat.id}
                                onClick={() => setFileFilter(cat.id as any)}
                                className={`px-3.5 py-2 rounded-2xl font-bold text-xs transition-all whitespace-nowrap flex items-center space-x-1.5 shrink-0 cursor-pointer active:scale-95 ${
                                  fileFilter === cat.id
                                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md font-extrabold'
                                    : themeMode === 'dark' ? 'bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700' : 'bg-white border border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300 shadow-sm'
                                }`}
                              >
                                <span>{cat.label}</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                                  fileFilter === cat.id ? 'bg-white/25 text-white' : (themeMode === 'dark' ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600')
                                }`}>
                                  {cat.count}
                                </span>
                              </button>
                            ))}
                          </div>

                          {/* Generated Files Clean List */}
                          <div className="space-y-2 pt-1">
                            {filteredFiles.length > 0 ? (
                              filteredFiles.map((file) => {
                                let FileIcon = FileText;
                                let iconColor = 'text-pink-400 bg-pink-500/10 border-pink-500/30';
                                const fileTypeLabel = getFileTypeLabel(file);

                                if (file.category === 'Images' || file.name.match(/\.(png|jpg|jpeg|webp)$/i)) {
                                  FileIcon = ImageIcon;
                                  iconColor = 'text-amber-400 bg-amber-500/10 border-amber-500/30';
                                } else if (file.category === 'Archives' || file.name.match(/\.(zip|rar|7z)$/i)) {
                                  FileIcon = Archive;
                                  iconColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
                                } else if (file.category === 'Audio' || file.name.match(/\.(mp3|wav|m4a|aac)$/i)) {
                                  FileIcon = Music;
                                  iconColor = 'text-purple-400 bg-purple-500/10 border-purple-500/30';
                                }

                                const isSelected = selectedRecentFileIds.includes(file.id);

                                return (
                                  <div
                                    key={file.id}
                                    className={`p-3 rounded-2xl border transition-all flex flex-col space-y-2.5 ${
                                      isSelected
                                        ? 'bg-pink-950/30 border-pink-500/60 shadow-md'
                                        : themeMode === 'dark' ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 shadow-sm'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between min-w-0">
                                      <div className="flex items-center space-x-3 min-w-0 flex-1">
                                        <div
                                          onClick={() => {
                                            setSelectedRecentFileIds((prev) =>
                                              prev.includes(file.id) ? prev.filter((id) => id !== file.id) : [...prev, file.id]
                                            );
                                          }}
                                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-90 ${
                                            isSelected ? 'bg-pink-500 text-white border-pink-400 ring-2 ring-pink-500/40' : iconColor
                                          }`}
                                          title={isSelected ? 'Selected (Click to deselect)' : 'Click to select'}
                                        >
                                          {isSelected ? <Check className="w-5 h-5 stroke-[2.5]" /> : <FileIcon className="w-4.5 h-4.5" />}
                                        </div>
                                        <div className="min-w-0 flex-1 pr-1">
                                          <div className="flex items-center space-x-1.5">
                                            <h5 className={`font-extrabold text-xs truncate ${themeMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>{file.name}</h5>
                                          </div>
                                          <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-medium mt-0.5">
                                            <span className="text-purple-400 font-semibold">{fileTypeLabel}</span>
                                            <span>•</span>
                                            <span>{file.size}</span>
                                            <span>•</span>
                                            <span>{file.date}</span>
                                          </div>
                                        </div>
                                      </div>

                                      <button
                                        onClick={() => toggleStarFile(file.id)}
                                        className={`p-1.5 rounded-lg text-amber-400 shrink-0 cursor-pointer ${themeMode === 'dark' ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
                                      >
                                        <Star className={`w-3.5 h-3.5 ${file.starred ? 'fill-amber-400' : ''}`} />
                                      </button>
                                    </div>

                                    <div className={`flex items-center justify-between pt-1.5 border-t text-[10px] font-bold ${themeMode === 'dark' ? 'border-slate-800/60' : 'border-slate-100'}`}>
                                      <span className="text-[9px] font-mono text-slate-500 truncate max-w-[130px]">
                                        {file.path || `UNITRO Files/${file.category}/${file.name}`}
                                      </span>

                                      <div className="flex items-center space-x-1.5">
                                        <button
                                          onClick={() => setFileToPreview(file)}
                                          className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/30 hover:bg-purple-500/20 active:scale-95 transition-all flex items-center space-x-1 text-[10px] cursor-pointer"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                          <span>Open</span>
                                        </button>

                                        <button
                                          onClick={() => handleShareFile(file)}
                                          className="px-2.5 py-1 rounded-lg bg-pink-500/10 text-pink-400 border border-pink-500/30 hover:bg-pink-500/20 active:scale-95 transition-all flex items-center space-x-1 text-[10px] cursor-pointer"
                                        >
                                          <Share2 className="w-3 h-3" />
                                          <span>Share</span>
                                        </button>

                                        <button
                                          onClick={() => setFileToDelete(file)}
                                          className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/30 hover:bg-rose-500/20 active:scale-95 transition-all flex items-center space-x-1 text-[10px] cursor-pointer"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                          <span>Delete</span>
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <div className={`py-12 text-center space-y-2 border rounded-2xl p-4 ${themeMode === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                                <Folder className="w-8 h-8 text-slate-400 mx-auto" />
                                <p className={`text-xs font-bold ${themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                                  {filesTabSearchQuery
                                    ? `No generated files matching "${filesTabSearchQuery}"`
                                    : `No ${fileFilter === 'All' ? '' : fileFilter} generated files found`}
                                </p>
                                <p className="text-[10px] text-slate-500 max-w-xs mx-auto">
                                  {filesTabSearchQuery
                                    ? 'Try adjusting your search terms or filter category.'
                                    : 'Files converted and generated using UNITRO tools will appear here automatically.'}
                                </p>
                                {filesTabSearchQuery && (
                                  <button
                                    onClick={() => setFilesTabSearchQuery('')}
                                    className="mt-2 px-3 py-1 bg-pink-500 text-white rounded-xl text-xs font-bold hover:bg-pink-600 transition-colors cursor-pointer"
                                  >
                                    Clear Search
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* TAB 3: UNITRO AI CHAT WORKSPACE (Full-screen clean chat interface) */}
                      {activeTab === 'ai' && (
                        <div className="flex-1 flex flex-col h-full w-full min-h-0 overflow-hidden animate-fade-in">
                          <ReportAiChat
                            triggerToast={triggerToast}
                            userName={userAuth.isSignedIn && userAuth.userName && userAuth.userName !== 'Guest User' ? userAuth.userName : (auth.currentUser?.displayName || (userAuth.userName && userAuth.userName !== 'Guest User' ? userAuth.userName : 'Noura'))}
                            userId={userAuth.isSignedIn && userAuth.userUid ? userAuth.userUid : undefined}
                            themeMode={themeMode}
                            onKeyboardChange={setIsKeyboardOpen}
                            onBackToHome={() => setActiveTab('home')}
                            onSaveToFiles={async (file) => {
                              const uid = userAuth.isSignedIn && userAuth.userUid ? userAuth.userUid : 'guest';
                              try {
                                const saved = await saveUserFile(uid, {
                                  name: file.name,
                                  blob: file.blob,
                                  category: (file.category as any) || 'Documents',
                                  size: file.size,
                                  chatId: file.chatId,
                                });
                                setFilesList((prev) => [saved, ...prev.filter((f) => f.id !== saved.id && f.name !== saved.name)]);
                              } catch (err) {
                                console.warn('onSaveToFiles error:', err);
                                const newFile: StoredFileItem = {
                                  id: 'report_' + Date.now(),
                                  name: file.name,
                                  category: 'Documents',
                                  size: file.size,
                                  date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                                  blob: file.blob,
                                };
                                setFilesList((prev) => [newFile, ...prev]);
                              }
                            }}
                          />
                        </div>
                      )}

                      {/* TAB 4: TOOL SEARCH (Search UNITRO Tools Only) */}
                      {activeTab === 'search' && (
                        <div className="space-y-4 animate-fade-in">
                          {/* Search Header */}
                          <div className="flex items-center justify-between">
                            <h3 className={`font-extrabold text-sm flex items-center space-x-2 ${themeMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                              <Search className="w-4 h-4 text-pink-400" />
                              <span>Search Tools</span>
                            </h3>
                          </div>

                          {/* Clean Search Bar */}
                          <div className="relative">
                            <div
                              className={`flex items-center space-x-2.5 px-3.5 py-3 rounded-2xl border transition-all ${
                                themeMode === 'dark'
                                  ? 'bg-slate-900 border-slate-800 focus-within:border-pink-500/70 shadow-inner'
                                  : 'bg-white border-slate-200 shadow-sm focus-within:border-pink-500'
                              }`}
                            >
                              <Search className="w-4 h-4 text-pink-400 shrink-0" />
                              <input
                                type="text"
                                value={searchTabQuery}
                                onChange={(e) => setSearchTabQuery(e.target.value)}
                                placeholder="Search UNITRO tools..."
                                className={`w-full bg-transparent text-xs focus:outline-none placeholder:text-slate-400 font-medium ${themeMode === 'dark' ? 'text-white' : 'text-slate-900'}`}
                                autoFocus
                              />
                              {searchTabQuery && (
                                <button
                                  onClick={() => setSearchTabQuery('')}
                                  className={`p-1 rounded-lg transition-colors ${themeMode === 'dark' ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}
                                  title="Clear search"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Instant Search Results when user is typing */}
                          {searchTabQuery.trim() ? (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-pink-400 flex items-center space-x-1.5">
                                  <Zap className="w-3.5 h-3.5 text-pink-400" />
                                  <span>Matching Tools ({matchingSearchTools.length})</span>
                                </span>
                                <span className="text-[9px] text-slate-400 font-mono">
                                  Results for "{searchTabQuery}"
                                </span>
                              </div>

                              {matchingSearchTools.length > 0 ? (
                                <div className="grid grid-cols-1 gap-2">
                                  {matchingSearchTools.map((tool) => {
                                    const IconComp = tool.icon;
                                    return (
                                      <div
                                        key={tool.id}
                                        onClick={() => trackToolUsageAndOpen(tool)}
                                        className={`p-3 rounded-2xl border transition-all cursor-pointer active:scale-98 flex items-center justify-between group ${
                                          themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800 hover:border-pink-500/50' : 'bg-white border-slate-200 shadow-sm hover:border-pink-300'
                                        }`}
                                      >
                                        <div className="flex items-center space-x-3 min-w-0">
                                          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${tool.bgColor}`}>
                                            <IconComp className={`w-4.5 h-4.5 ${tool.textColor}`} />
                                          </div>
                                          <div className="min-w-0 flex items-center space-x-1.5">
                                            <h5 className={`font-extrabold text-xs truncate transition-colors ${themeMode === 'dark' ? 'text-white group-hover:text-pink-300' : 'text-slate-900 group-hover:text-pink-600'}`}>
                                              {tool.name}
                                            </h5>
                                            <span className="text-slate-500 text-xs">·</span>
                                            <span className="text-xs text-pink-400 font-medium truncate">
                                              {tool.category}
                                            </span>
                                          </div>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-pink-400 group-hover:translate-x-1 transition-transform shrink-0" />
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className={`py-8 text-center space-y-2 border rounded-2xl p-4 ${themeMode === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                                  <Search className="w-6 h-6 text-slate-400 mx-auto" />
                                  <p className={`text-xs font-bold ${themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                                    No tools matching "{searchTabQuery}"
                                  </p>
                                  <p className="text-[10px] text-slate-500">
                                    Try keywords like "merge", "compress", "image", "zip", "rar", or "numbers".
                                  </p>
                                  <button
                                    onClick={() => setSearchTabQuery('')}
                                    className="mt-1 px-3 py-1 bg-pink-500 text-white rounded-xl text-xs font-bold hover:bg-pink-600 transition-colors"
                                  >
                                    Clear Search
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : null}

                          {/* MOST FREQUENTLY USED */}
                          <div className="space-y-2.5 pt-1">
                            <div className="flex items-center space-x-1.5">
                              <Flame className="w-3.5 h-3.5 text-pink-400" />
                              <span className={`text-[11px] font-extrabold uppercase tracking-wider ${themeMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                                MOST FREQUENTLY USED
                              </span>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5">
                              {topTwoUsedTools.map((tool) => {
                                const IconComp = tool.icon;
                                return (
                                  <div
                                    key={tool.id}
                                    onClick={() => trackToolUsageAndOpen(tool)}
                                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer active:scale-98 flex items-center justify-between group ${
                                      themeMode === 'dark'
                                        ? 'bg-slate-900/90 border-slate-800 hover:border-pink-500/50'
                                        : 'bg-white border-slate-200 shadow-sm hover:border-pink-500'
                                    }`}
                                  >
                                    <div className="flex items-center space-x-3 min-w-0">
                                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tool.bgColor}`}>
                                        <IconComp className={`w-5 h-5 ${tool.textColor}`} />
                                      </div>
                                      <div className="min-w-0 flex items-center space-x-1.5">
                                        <h5 className={`font-extrabold text-xs truncate transition-colors ${themeMode === 'dark' ? 'text-white group-hover:text-pink-300' : 'text-slate-900 group-hover:text-pink-600'}`}>
                                          {tool.name}
                                        </h5>
                                        <span className="text-slate-500 text-xs">·</span>
                                        <span className="text-xs text-pink-400 font-medium truncate">
                                          {tool.category}
                                        </span>
                                      </div>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-pink-400 group-hover:translate-x-1 transition-transform shrink-0" />
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 5: PROFILE */}
                      {activeTab === 'profile' && (
                        <div className="space-y-4 animate-fade-in">
                          {/* Profile Header Card */}
                          <div className="text-center space-y-2">
                            <div className="relative inline-block">
                              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-purple-600 to-pink-500 p-1 shadow-xl mx-auto overflow-hidden">
                                <div className={`w-full h-full rounded-full flex items-center justify-center overflow-hidden ${
                                  themeMode === 'dark' ? 'bg-slate-950' : 'bg-white'
                                }`}>
                                  {userAuth.userPhoto ? (
                                    <img src={userAuth.userPhoto} alt={userAuth.userName} className="w-full h-full object-cover" />
                                  ) : (
                                    <User className="w-10 h-10 text-pink-400" />
                                  )}
                                </div>
                              </div>
                              <span className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-black ${
                                userAuth.isSignedIn ? 'bg-emerald-500' : 'bg-slate-500'
                              }`} />
                            </div>

                            <div>
                              <h2 className="text-lg font-black">{userAuth.userName}</h2>
                              <p className="text-xs text-slate-400 font-mono">{userAuth.userEmail}</p>
                              <span className="text-[10px] text-slate-500 font-mono mt-0.5 inline-block">
                                Member Since: {userAuth.memberSince}
                              </span>
                            </div>
                          </div>

                          {/* Account Status Card */}
                          <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
                            themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2">
                                <Shield className="w-4 h-4 text-purple-400" />
                                <span className="font-bold text-xs">Google Account</span>
                              </div>
                              <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border ${
                                userAuth.isSignedIn
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              }`}>
                                {userAuth.isSignedIn ? 'Connected' : 'Not Connected'}
                              </span>
                            </div>

                            {!userAuth.isSignedIn ? (
                              <button
                                disabled={isSigningIn}
                                onClick={handleGoogleAuth}
                                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-xs flex items-center justify-center space-x-2 active:scale-95 transition-all disabled:opacity-50"
                              >
                                {isSigningIn ? (
                                  <>
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    <span>Signing you in...</span>
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                                      <path fill="#ffffff" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                                      <path fill="#ffffff" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.28v3.15C3.25 21.3 7.31 24 12 24z" />
                                      <path fill="#ffffff" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.28C.46 8.2.002 10.04.002 12s.46 3.8 1.28 5.42l4-3.15z" />
                                      <path fill="#ffffff" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.58l4 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                                    </svg>
                                    <span>Continue with Google</span>
                                  </>
                                )}
                              </button>
                            ) : (
                              <p className="text-[10px] text-slate-400">
                                Your account is synced. Cloud utilities and backup enabled.
                              </p>
                            )}
                          </div>

                          {/* Security & Vault Options Card */}
                          <div className={`p-3.5 rounded-2xl border space-y-2 ${
                            themeMode === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                          }`}>
                            <div className="flex items-center space-x-2">
                              <Lock className="w-4 h-4 text-purple-400" />
                              <span className="font-bold text-xs">Security & Vault</span>
                            </div>

                            {[
                              { name: 'App Lock (PIN/Pass)', desc: 'Fingerprint & PIN security' },
                              { name: 'Biometric Face Unlock', desc: 'Hardware facial recognition' },
                              { name: 'Encrypted Secure Folder', desc: 'AES-256 vault storage' },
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

                          {/* Logout Button */}
                          <button
                            disabled={!userAuth.isSignedIn}
                            onClick={handleLogout}
                            className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all ${
                              userAuth.isSignedIn
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 active:scale-95'
                                : 'bg-slate-900 border border-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>{userAuth.isSignedIn ? 'Logout' : 'Logout (Sign in required)'}</span>
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* BOTTOM MATERIAL 3 NAVIGATION BAR */}
                <div
                  className={`p-1.5 sm:p-2 px-4 items-center justify-around border-t z-30 shrink-0 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl transition-colors ${
                    activeTab === 'ai' ? 'hidden' : 'flex'
                  } ${
                    themeMode === 'dark' ? 'bg-slate-950/95 border-slate-800/80' : 'bg-white/95 border-slate-200'
                  }`}
                >
                  <button
                    onClick={() => {
                      setActiveTab('home');
                      setIsSettingsOpen(false);
                    }}
                    className={`flex flex-col items-center px-3 py-1.5 rounded-2xl transition-all cursor-pointer ${
                      activeTab === 'home' && !isSettingsOpen
                        ? 'bg-pink-500/15 text-pink-400 font-extrabold scale-105'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Home className="w-5 h-5" />
                    <span className="text-[10px] mt-1 font-medium">Home</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('files');
                      setIsSettingsOpen(false);
                    }}
                    className={`flex flex-col items-center px-3 py-1.5 rounded-2xl transition-all cursor-pointer ${
                      activeTab === 'files' && !isSettingsOpen
                        ? 'bg-pink-500/15 text-pink-400 font-extrabold scale-105'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Folder className="w-5 h-5" />
                    <span className="text-[10px] mt-1 font-medium">Files</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('ai');
                      setIsSettingsOpen(false);
                    }}
                    className={`flex flex-col items-center px-3 py-1.5 rounded-2xl transition-all cursor-pointer ${
                      activeTab === 'ai' && !isSettingsOpen
                        ? 'bg-pink-500/15 text-pink-400 font-extrabold scale-105'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Bot className="w-5 h-5" />
                    <span className="text-[10px] mt-1 font-medium">AI</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('search');
                      setIsSettingsOpen(false);
                    }}
                    className={`flex flex-col items-center px-3 py-1.5 rounded-2xl transition-all cursor-pointer ${
                      activeTab === 'search' && !isSettingsOpen
                        ? 'bg-pink-500/15 text-pink-400 font-extrabold scale-105'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Search className="w-5 h-5" />
                    <span className="text-[10px] mt-1 font-medium">Search</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('profile');
                      setIsSettingsOpen(false);
                    }}
                    className={`flex flex-col items-center px-3 py-1.5 rounded-2xl transition-all cursor-pointer ${
                      activeTab === 'profile' && !isSettingsOpen
                        ? 'bg-pink-500/15 text-pink-400 font-extrabold scale-105'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <User className="w-5 h-5" />
                    <span className="text-[10px] mt-1 font-medium">Profile</span>
                  </button>
                </div>
              </div>
            )}
          </div>

      {/* Image → PDF Converter Utility Modal Overlay */}
      {selectedTool?.id === 'img_pdf' && (
        <ImageToPdfConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onPdfGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* Word → PDF Converter Utility Modal Overlay */}
      {selectedTool?.id === 'word_pdf' && (
        <WordToPdfConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onPdfGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* PDF → Word Converter Utility Modal Overlay */}
      {selectedTool?.id === 'pdf_word' && (
        <PdfToWordConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onWordGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
          onNavigateToOcr={() => {
            setSelectedTool(null);
            const ocrTool = quickTools.find((t) => t.id === 'ocr_scan') || {
              id: 'ocr_scan',
              name: 'OCR Scanner',
              category: 'AI Utility',
              desc: 'Extract text from scanned PDF files and images using OCR.',
              color: 'from-amber-500 to-orange-500',
              textColor: 'text-amber-400',
              bgColor: 'bg-amber-500/10 border-amber-500/30',
              icon: FileText,
            };
            setTimeout(() => setSelectedTool(ocrTool), 120);
          }}
        />
      )}

      {/* Merge PDF Converter Utility Modal Overlay */}
      {selectedTool?.id === 'pdf_merge' && (
        <MergePdfConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onPdfGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* Split PDF Converter Utility Modal Overlay */}
      {selectedTool?.id === 'pdf_split' && (
        <SplitPdfConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onPdfGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* Add Page Numbers Converter Utility Modal Overlay */}
      {selectedTool?.id === 'pdf_numbers' && (
        <AddPageNumbersConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onPdfGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* Compress PDF Converter Utility Modal Overlay */}
      {selectedTool?.id === 'pdf_compress' && (
        <CompressPdfConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onPdfGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* PDF Tools Workspace Modal Overlay */}
      {selectedTool?.id === 'pdf_tools_workspace' && (
        <PdfToolsWorkspaceModal
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onOpenTool={(toolId) => {
            const target = quickTools.find((t) => t.id === toolId) || { id: toolId, name: toolId };
            setSelectedTool(target as any);
          }}
          triggerToast={triggerToast}
        />
      )}

      {/* Archive Tools Workspace Modal Overlay */}
      {selectedTool?.id === 'archive_workspace' && (
        <ArchiveToolsWorkspaceModal
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onOpenTool={(toolId) => {
            const target = quickTools.find((t) => t.id === toolId) || { id: toolId, name: toolId };
            setSelectedTool(target as any);
          }}
          triggerToast={triggerToast}
        />
      )}

      {/* Image Converters Workspace Modal Overlay */}
      {selectedTool?.id === 'image_workspace' && (
        <ImageConvertersWorkspaceModal
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onOpenTool={(toolId) => {
            const target = quickTools.find((t) => t.id === toolId) || { id: toolId, name: toolId };
            setSelectedTool(target as any);
          }}
          triggerToast={triggerToast}
        />
      )}

      {/* Compress Workspace Dedicated Screen Overlay */}
      {selectedTool?.id === 'compress_workspace' && (
        <CompressWorkspaceModal
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onOpenTool={(toolId) => {
            const target = quickTools.find((t) => t.id === toolId) || { id: toolId, name: toolId };
            setSelectedTool(target as any);
          }}
          triggerToast={triggerToast}
        />
      )}

      {/* Compress PDF Converter Utility Modal Overlay */}
      {selectedTool?.id === 'pdf_compress' && (
        <CompressPdfConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool({ id: 'compress_workspace', name: 'Compressor' } as any)}
          onPdfGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* Compress Image Converter Utility Modal Overlay */}
      {selectedTool?.id === 'img_compress' && (
        <CompressImageConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool({ id: 'compress_workspace', name: 'Compressor' } as any)}
          onImageGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* Compress Audio Converter Utility Modal Overlay */}
      {selectedTool?.id === 'audio_compress' && (
        <CompressAudioConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool({ id: 'compress_workspace', name: 'Compressor' } as any)}
          onAudioGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* PDF Margin Editor Utility Modal Overlay */}
      {selectedTool?.id === 'pdf_margin' && (
        <PdfMarginConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onPdfGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* Create ZIP Converter Utility Modal Overlay */}
      {selectedTool?.id === 'zip_create' && (
        <CreateZipConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onArchiveGenerated={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* Extract ZIP Converter Utility Modal Overlay */}
      {selectedTool?.id === 'zip_extract' && (
        <ExtractZipConverter
          themeMode={themeMode}
          onClose={() => setSelectedTool(null)}
          onArchiveExtracted={handlePdfGenerated}
          triggerToast={triggerToast}
        />
      )}

      {/* Image Format Converter Utility Modal Overlay (PNG -> JPG) */}
      {(selectedTool?.id === 'jpg_png' || selectedTool?.id === 'png_jpg') && (
        <JpgPngConverter
          themeMode={themeMode}
          initialMode="png_to_jpg"
          onClose={() => setSelectedTool(null)}
          onImageGenerated={handlePdfGenerated}
          onDeleteGeneratedFile={(fileId) => {
            setFilesList((prev) => prev.filter((f) => f.id !== fileId));
            const uid = auth.currentUser?.uid || (userAuth.isSignedIn && userAuth.userUid ? userAuth.userUid : 'guest');
            deleteUserFile(uid, fileId).catch(() => {});
          }}
          triggerToast={triggerToast}
        />
      )}

      {/* Academic Internship Report Workspace Fullscreen View */}
      {selectedTool?.id === 'academic_report' && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col">
          <AcademicReportWorkspace
            onBack={() => setSelectedTool(null)}
            triggerToast={triggerToast}
          />
        </div>
      )}

      {/* Generic Tool Sheet Modal (for other tools) */}
      {selectedTool &&
        selectedTool.id !== 'academic_report' &&
        selectedTool.id !== 'pdf_tools_workspace' &&
        selectedTool.id !== 'archive_workspace' &&
        selectedTool.id !== 'image_workspace' &&
        selectedTool.id !== 'img_pdf' &&
        selectedTool.id !== 'word_pdf' &&
        selectedTool.id !== 'pdf_word' &&
        selectedTool.id !== 'pdf_merge' &&
        selectedTool.id !== 'pdf_split' &&
        selectedTool.id !== 'pdf_numbers' &&
        selectedTool.id !== 'compress_workspace' &&
        selectedTool.id !== 'pdf_compress' &&
        selectedTool.id !== 'img_compress' &&
        selectedTool.id !== 'audio_compress' &&
        selectedTool.id !== 'pdf_margin' &&
        selectedTool.id !== 'zip_create' &&
        selectedTool.id !== 'zip_extract' &&
        selectedTool.id !== 'jpg_png' &&
        selectedTool.id !== 'png_jpg' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${selectedTool.bgColor}`}>
                  <selectedTool.icon className={`w-5 h-5 ${selectedTool.textColor}`} />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-white">{selectedTool.name}</h4>
                  <span className="text-[10px] font-mono text-pink-400">{selectedTool.category}</span>
                </div>
              </div>

              <button
                onClick={() => setSelectedTool(null)}
                className="p-1.5 rounded-xl bg-slate-950 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{selectedTool.desc}</p>

            <div className="flex space-x-2 pt-1">
              <button
                onClick={() => {
                  setSelectedTool(null);
                  if (selectedTool.id === 'ai_chat' || selectedTool.id === 'ocr_scan') {
                    setActiveTab('ai');
                  }
                }}
                className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-extrabold text-xs active:scale-95 cursor-pointer"
              >
                {selectedTool.id === 'ai_chat' || selectedTool.id === 'ocr_scan' ? 'Open Gemini AI Workspace' : 'Open Tool'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog Modal Overlay */}
      {fileToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xs w-full p-5 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h4 className="font-extrabold text-sm text-white">Delete File</h4>
              <p className="text-xs text-slate-200 font-bold">Delete this file permanently?</p>
              <p className="text-[10px] text-slate-400 leading-relaxed pt-1">
                <span className="font-mono text-rose-300 break-all">{fileToDelete.name}</span> will be permanently deleted from UNITRO storage and Recent Files.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => setFileToDelete(null)}
                className="py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => confirmDeleteFile(fileToDelete)}
                className="py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-extrabold text-xs shadow-lg active:scale-95 transition-all hover:brightness-110 flex items-center justify-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multi-File Selection Delete Confirmation Modal */}
      {multiDeleteConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xs w-full p-5 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h4 className="font-extrabold text-sm text-white">Delete Selected Files</h4>
              <p className="text-xs text-slate-200 font-bold">
                Delete {selectedRecentFileIds.length} {selectedRecentFileIds.length === 1 ? 'file' : 'files'} permanently?
              </p>
              <p className="text-[10px] text-slate-400 leading-relaxed pt-1">
                These files will be permanently deleted from UNITRO storage and Recent Files.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => setMultiDeleteConfirmOpen(false)}
                className="py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteSelectedFiles}
                className="py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-extrabold text-xs shadow-lg active:scale-95 transition-all hover:brightness-110 flex items-center justify-center space-x-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete All ({selectedRecentFileIds.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Open / Details Preview Modal Overlay */}
      {fileToPreview && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-purple-400" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm text-white truncate">{fileToPreview.name}</h4>
                  <span className="text-[10px] font-mono text-pink-400">{getFileTypeLabel(fileToPreview)}</span>
                </div>
              </div>

              <button
                onClick={() => setFileToPreview(null)}
                className="p-1.5 rounded-xl bg-slate-950 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 space-y-2 font-mono">
              <p className="flex justify-between">
                <span className="text-slate-500">Path:</span>
                <span className="text-purple-300 truncate max-w-[180px]">{fileToPreview.path || `UNITRO Files/${fileToPreview.category}/${fileToPreview.name}`}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-slate-500">Size:</span>
                <span>{fileToPreview.size}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span>{fileToPreview.date}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-slate-500">Category:</span>
                <span className="text-pink-400">{fileToPreview.category}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => handleShareFile(fileToPreview)}
                className="py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-pink-300 font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>

              {fileToPreview.downloadUrl || fileToPreview.pdfUrl ? (
                <a
                  href={fileToPreview.downloadUrl || fileToPreview.pdfUrl}
                  download={fileToPreview.name}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-extrabold text-xs flex items-center justify-center space-x-1.5 shadow-md active:scale-95 text-center"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              ) : (
                <button
                  onClick={() => {}}
                  className="py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-extrabold text-xs flex items-center justify-center space-x-1.5 shadow-md active:scale-95"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open File</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Code Handoff Export Modal */}
      <CodeExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  );
};
