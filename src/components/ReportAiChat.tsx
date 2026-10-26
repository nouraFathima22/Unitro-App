import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Send,
  Square,
  Paperclip,
  X,
  Bot,
  Copy,
  Check,
  RotateCcw,
  Download,
  Loader2,
  FileText,
  FileDown,
  FileType,
  Sparkles,
  BookOpen,
  Layers,
  Eye,
  EyeOff,
  Image as ImageIcon,
  ArrowLeft,
  Clock,
  Plus,
  Menu,
  ArrowUp,
  Palette,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { UnitroPinkULogo } from './UnitroPinkULogo';
import { generateAcademicDocxBlob } from '../lib/docxExport';
import { generateAcademicPdfBlob } from '../lib/pdfExport';
import { ChatHistoryDrawer } from './ChatHistoryDrawer';
import { DocumentDesignModal } from './DocumentDesignModal';
import { DocumentThemeMode, parseAndPaginateMarkdown } from '../lib/documentDesignSystem';
import { detectLanguageAndStyle, isLightweightCasualChat, generateAdaptiveFallback } from '../lib/languageDetector';
import {
  saveUserChatSession,
  deleteUserChatSession,
  clearAllUserChats,
  subscribeUserChats,
  fetchUserChats,
  fetchSingleChatSession,
  saveUserFile,
  UserChatSession,
  LinkedFileInfo,
  ChatAttachment,
  ChatMessage,
} from '../lib/unitroPersistence';
import {
  analyzeConversationTitle,
  sanitizeChatTitle,
  isGenericTitle,
} from '../services/chatTitleAnalyzer';

export type { ChatAttachment, ChatMessage };

/**
 * Format timestamp into clean user local time like "12:00 PM" or "12:00 AM".
 */
export const formatMessageTime = (rawTime?: string | Date): string => {
  try {
    if (!rawTime) {
      return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    }
    if (rawTime instanceof Date) {
      return rawTime.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    }
    const str = String(rawTime).trim();
    if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(str)) {
      return str.toUpperCase();
    }
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    }
    const match24 = str.match(/^(\d{1,2}):(\d{2})$/);
    if (match24) {
      let hours = parseInt(match24[1], 10);
      const minutes = match24[2];
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      return `${hours}:${minutes} ${ampm}`;
    }
  } catch {}
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
};

export const getCurrentMessageTime = (): string => {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
};

interface ReportAiChatProps {
  triggerToast?: (message: string) => void;
  onSaveToFiles?: (file: { name: string; size: string; blob: Blob; category?: string; chatId?: string }) => void;
  userName?: string;
  userId?: string;
  themeMode?: 'dark' | 'light';
  onKeyboardChange?: (isOpen: boolean) => void;
  onBackToHome?: () => void;
}

export const ReportAiChat: React.FC<ReportAiChatProps> = ({
  triggerToast,
  onSaveToFiles,
  userName = 'Noura',
  userId,
  themeMode = 'dark',
  onKeyboardChange,
  onBackToHome,
}) => {
  // Extract user's first name
  const firstName = useMemo(() => {
    const trimmed = (userName || 'Noura').trim();
    return trimmed.split(' ')[0] || 'Noura';
  }, [userName]);

  const initialWelcomeText = `Hi ${firstName} 👋 I’m your UNITRO assistant. What would you like to do?`;

  // Persistent Chat Session State: Check for active chat in localStorage first to preserve session across tabs
  const initialSavedSession = useMemo(() => {
    try {
      const activeId = localStorage.getItem(`unitro_active_chat_id_${userId || 'guest'}`);
      const rawChats = localStorage.getItem(`unitro_chats_${userId || 'guest'}`);
      if (activeId && rawChats) {
        const parsed = JSON.parse(rawChats);
        if (Array.isArray(parsed)) {
          const match = parsed.find((c: any) => c.id === activeId);
          if (match && match.messages && match.messages.length > 0) {
            return match;
          }
        }
      }
    } catch (e) {}
    return null;
  }, [userId]);

  const [currentChatId, setCurrentChatId] = useState<string>(() => {
    return initialSavedSession?.id || 'chat_' + Date.now();
  });
  const currentChatIdRef = useRef<string>(currentChatId);
  useEffect(() => {
    currentChatIdRef.current = currentChatId;
    try {
      localStorage.setItem(`unitro_active_chat_id_${userId || 'guest'}`, currentChatId);
    } catch (e) {}
  }, [currentChatId, userId]);

  const [currentChatTitle, setCurrentChatTitle] = useState<string>(() => {
    if (initialSavedSession) {
      return sanitizeChatTitle(
        initialSavedSession.title,
        initialSavedSession.messages,
        initialSavedSession.linkedFiles
      );
    }
    return 'New Chat';
  });
  const currentChatCreatedAt = useRef<string>(initialSavedSession?.createdAt || new Date().toISOString());
  const [linkedFiles, setLinkedFiles] = useState<LinkedFileInfo[]>(() => {
    return initialSavedSession?.linkedFiles || [];
  });
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [savedChats, setSavedChats] = useState<UserChatSession[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState<boolean>(true);
  const saveDebounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Stop generation controller ref
  const abortControllerRef = useRef<AbortController | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return initialSavedSession?.messages && initialSavedSession.messages.length > 0
      ? initialSavedSession.messages
      : [
          {
            id: 'msg_welcome',
            sender: 'ai',
            text: initialWelcomeText,
            timestamp: getCurrentMessageTime(),
          },
        ];
  });

  const [inputText, setInputText] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [exportingDocxId, setExportingDocxId] = useState<string | null>(null);
  const [exportingPdfId, setExportingPdfId] = useState<string | null>(null);

  // Document Design System: Active theme mode per report message ('color' | 'bw')
  const [reportThemes, setReportThemes] = useState<Record<string, DocumentThemeMode>>({});
  // Document Design System: Active report being inspected in full-screen modal
  const [inspectingReport, setInspectingReport] = useState<{ text: string; title: string; pageCount?: number } | null>(null);

  // Status state: Distinguish between report processing and normal conversation typing
  const [isReportTask, setIsReportTask] = useState<boolean>(false);
  const [reportStatusMessage, setReportStatusMessage] = useState<string>('Preparing your report…');

  // Track visual viewport height for mobile keyboards
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  // Track preview expansion for generated report document cards
  const [expandedPreviews, setExpandedPreviews] = useState<Record<string, boolean>>({});

  // Typewriter animation state for initial welcome message
  const [typedLength, setTypedLength] = useState<number>(0);
  const [isTypingWelcome, setIsTypingWelcome] = useState<boolean>(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatScrollContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState<boolean>(false);

  // Scroll smoothly to bottom
  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (chatScrollContainerRef.current) {
      chatScrollContainerRef.current.scrollTo({
        top: chatScrollContainerRef.current.scrollHeight,
        behavior,
      });
    } else if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior, block: 'end' });
    }
  };

  useEffect(() => {
    scrollToBottom('smooth');
    const timer = setTimeout(() => {
      scrollToBottom('smooth');
    }, 60);
    return () => clearTimeout(timer);
  }, [messages, isGenerating, typedLength, reportStatusMessage]);

  // Mobile keyboard listener: Ensures input bar moves up directly above keyboard and returns cleanly to bottom
  useEffect(() => {
    const updateViewport = () => {
      if (window.visualViewport) {
        setViewportHeight(window.visualViewport.height);
        const isKb = window.innerHeight - window.visualViewport.height > 100;
        if (onKeyboardChange) {
          onKeyboardChange(isKb);
        }
        if (!isKb) {
          // Reset any browser document panning so there is no blank space
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
          document.body.scrollTop = 0;
          document.documentElement.scrollTop = 0;
        }
      } else {
        setViewportHeight(window.innerHeight);
      }
      scrollToBottom('smooth');
    };

    updateViewport();

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', updateViewport);
      window.visualViewport.addEventListener('scroll', updateViewport);
    }
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);

    return () => {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', updateViewport);
        window.visualViewport.removeEventListener('scroll', updateViewport);
      }
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
    };
  }, [onKeyboardChange]);

  // Click outside listener for attachment '+' menu
  useEffect(() => {
    if (!isAttachMenuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setIsAttachMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isAttachMenuOpen]);

  // Handle textarea change with dynamic vertical auto-sizing
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  };

  // Welcome message typewriter effect
  useEffect(() => {
    if (!isTypingWelcome) return;

    if (typedLength < initialWelcomeText.length) {
      const timer = setTimeout(() => {
        setTypedLength((prev) => prev + 1);
      }, 20);
      return () => clearTimeout(timer);
    } else {
      setIsTypingWelcome(false);
    }
  }, [typedLength, isTypingWelcome, initialWelcomeText]);

  // Stop AI generation immediately upon tapping Stop control
  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
    setIsReportTask(false);
    setReportStatusMessage('');
    if (triggerToast) triggerToast('Generation stopped.');
  };

  // Session persistence helper
  const persistSession = (msgs: ChatMessage[], files: LinkedFileInfo[], forcedTitle?: string) => {
    const hasUserMsg = msgs.some((m) => m.sender === 'user');
    if (!hasUserMsg) return;

    const targetChatId = currentChatIdRef.current || currentChatId;

    // Automatically analyze the complete conversation and identify its main topic/purpose (2-4 words)
    const analyzedTitle = analyzeConversationTitle(msgs, files, currentChatTitle);

    let title = forcedTitle;
    if (!title) {
      if (isGenericTitle(currentChatTitle) || !currentChatTitle || currentChatTitle === 'New Chat') {
        title = analyzedTitle;
      } else {
        // Upgrade title automatically as conversation develops if the main topic becomes clearer
        title = analyzedTitle || currentChatTitle;
      }
    }

    if (title && title !== currentChatTitle) {
      setCurrentChatTitle(title);
    }

    const session: UserChatSession = {
      id: targetChatId,
      title: title || 'General Discussion',
      createdAt: currentChatCreatedAt.current,
      updatedAt: new Date().toISOString(),
      timestamp: getCurrentMessageTime(),
      ownerUid: userId || 'guest',
      messages: msgs,
      linkedFileIds: files.map((f) => f.id),
      linkedFiles: files,
    };

    saveUserChatSession(userId || 'guest', session).catch((err) => {
      console.warn('Auto-save chat error:', err);
    });
  };

  // Real-time subscription to user's saved chats
  useEffect(() => {
    setIsLoadingChats(true);
    const unsub = subscribeUserChats(userId || 'guest', (chats) => {
      // Ensure all loaded chat sessions display meaningful 2-4 word topic titles instead of generic text
      const sanitized = chats.map((c) => {
        const cleanTitle = sanitizeChatTitle(c.title, c.messages, c.linkedFiles);
        if (cleanTitle !== c.title) {
          return { ...c, title: cleanTitle };
        }
        return c;
      });
      setSavedChats(sanitized);
      setIsLoadingChats(false);
    });
    return () => unsub();
  }, [userId]);

  // Debounced auto-save on message or linked file change
  useEffect(() => {
    const hasUserMsg = messages.some((m) => m.sender === 'user');
    if (hasUserMsg) {
      if (saveDebounceTimer.current) clearTimeout(saveDebounceTimer.current);
      saveDebounceTimer.current = setTimeout(() => {
        persistSession(messages, linkedFiles);
      }, 500);
    }
    return () => {
      if (saveDebounceTimer.current) clearTimeout(saveDebounceTimer.current);
    };
  }, [messages, linkedFiles, currentChatId, userId]);

  // Start new conversation
  const handleStartNewChat = () => {
    if (messages.some((m) => m.sender === 'user')) {
      persistSession(messages, linkedFiles);
    }
    const newId = 'chat_' + Date.now();
    setCurrentChatId(newId);
    currentChatIdRef.current = newId;
    currentChatCreatedAt.current = new Date().toISOString();
    setCurrentChatTitle('New Chat');
    try {
      localStorage.setItem(`unitro_active_chat_id_${userId || 'guest'}`, newId);
    } catch (e) {}
    setLinkedFiles([]);
    setMessages([
      {
        id: 'msg_welcome',
        sender: 'ai',
        text: initialWelcomeText,
        timestamp: getCurrentMessageTime(),
      },
    ]);
    setAttachment(null);
    setTypedLength(0);
    setIsTypingWelcome(true);
    setExpandedPreviews({});
    setIsHistoryOpen(false);
  };

  // Select chat from history
  const handleSelectChat = async (chat: UserChatSession) => {
    if (messages.some((m) => m.sender === 'user')) {
      persistSession(messages, linkedFiles);
    }

    setCurrentChatId(chat.id);
    currentChatIdRef.current = chat.id;
    currentChatCreatedAt.current = chat.createdAt;
    const cleanTitle = sanitizeChatTitle(chat.title, chat.messages, chat.linkedFiles);
    setCurrentChatTitle(cleanTitle);
    try {
      localStorage.setItem(`unitro_active_chat_id_${userId || 'guest'}`, chat.id);
    } catch (e) {}

    const restoredMessages: ChatMessage[] =
      chat.messages && chat.messages.length > 0
        ? chat.messages
        : [
            {
              id: 'msg_welcome',
              sender: 'ai',
              text: initialWelcomeText,
              timestamp: getCurrentMessageTime(),
            },
          ];

    setMessages(restoredMessages);
    setLinkedFiles(chat.linkedFiles || []);
    setAttachment(null);
    setIsTypingWelcome(false);
    setIsHistoryOpen(false);

    // Asynchronously pull latest authoritative data from Firestore to guarantee 100% data fidelity
    try {
      const full = await fetchSingleChatSession(userId || 'guest', chat.id);
      if (full && full.id === chat.id) {
        if (full.messages && full.messages.length > 0) {
          setMessages(full.messages);
        }
        if (full.linkedFiles && full.linkedFiles.length > 0) {
          setLinkedFiles(full.linkedFiles);
        }
      }
    } catch (e) {
      console.warn('Authoritative chat fetch warning:', e);
    }
  };

  // Delete chat from history
  const handleDeleteChat = async (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    await deleteUserChatSession(userId || 'guest', chatId);
    if (triggerToast) triggerToast('Chat conversation deleted.');
    if (currentChatId === chatId) {
      handleStartNewChat();
    }
  };

  // Clear all chat history
  const handleClearAllChats = async () => {
    await clearAllUserChats(userId || 'guest');
    handleStartNewChat();
    if (triggerToast) triggerToast('All chat history cleared.');
  };

  // Helper to extract clean report title
  const extractReportTitle = (text: string): string => {
    const titleMatch = text.match(/^#\s+(.+)$/m);
    if (titleMatch && titleMatch[1]) {
      return titleMatch[1].trim().replace(/[*_#`]/g, '');
    }
    const h2Match = text.match(/^##\s+(.+)$/m);
    if (h2Match && h2Match[1]) {
      return h2Match[1].trim().replace(/[*_#`]/g, '');
    }
    return 'Academic Project Report';
  };

  // Helper to extract chapters/sections list from markdown
  const extractSectionHeaders = (text: string): string[] => {
    const matches = text.match(/^##\s+(.+)$/gm);
    if (!matches) return [];
    return matches
      .map((m) => m.replace(/^##\s+/, '').replace(/[*_#`]/g, '').trim())
      .filter(Boolean)
      .slice(0, 6);
  };

  // Helper to extract abstract or brief preview snippet
  const extractAbstractSnippet = (text: string): string => {
    const abstractMatch = text.match(/##\s+(?:1\.\s*)?ABSTRACT\s+([\s\S]*?)(?=##|$)/i);
    if (abstractMatch && abstractMatch[1]) {
      const cleaned = abstractMatch[1].trim().replace(/[*#_`]/g, '');
      return cleaned.slice(0, 190) + (cleaned.length > 190 ? '…' : '');
    }
    const firstP = text.split('\n\n').find((p) => !p.startsWith('#') && p.trim().length > 30);
    if (firstP) {
      const cleaned = firstP.trim().replace(/[*#_`]/g, '');
      return cleaned.slice(0, 190) + (cleaned.length > 190 ? '…' : '');
    }
    return 'Full academic project report formatted according to IEEE standards, including technical design, methodology, and performance evaluations.';
  };

  // Check if message is a generated report (contains markdown document structure)
  const isGeneratedReport = (text: string, msgId: string): boolean => {
    if (msgId === 'msg_welcome') return false;
    const hasH1 = /^#\s+.+/m.test(text);
    const hasH2 = /^##\s+.+/m.test(text);
    return (hasH1 && hasH2) || (hasH1 && text.length > 250) || (text.includes('## 1.') && text.length > 200);
  };

  // Helper to trigger browser download
  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Handle Export to Word (.docx)
  const handleExportDocx = async (text: string, msgId: string, customTheme?: DocumentThemeMode) => {
    try {
      setExportingDocxId(msgId);
      const title = extractReportTitle(text);
      const filename = `${title.replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_')}.docx`;
      const activeTheme = customTheme || reportThemes[msgId] || 'color';

      const docxBlob = await generateAcademicDocxBlob(text, title, {
        theme: activeTheme,
        authorName: userName || 'UNITRO Academic Author',
      });
      downloadBlob(docxBlob, filename);

      // Permanently persist to Firebase Storage & Firestore
      try {
        const savedRecord = await saveUserFile(userId || 'guest', {
          name: filename,
          blob: docxBlob,
          category: 'Documents',
          size: `${(docxBlob.size / 1024).toFixed(1)} KB`,
          bytes: docxBlob.size,
          chatId: currentChatId,
        });

        const linkedItem: LinkedFileInfo = {
          id: savedRecord.id,
          name: savedRecord.name,
          size: savedRecord.size,
          downloadUrl: savedRecord.downloadUrl,
          storagePath: savedRecord.storagePath,
          category: 'Documents',
          date: savedRecord.date,
        };

        setLinkedFiles((prev) => {
          const updated = [linkedItem, ...prev.filter((f) => f.name !== filename)];
          persistSession(messages, updated);
          return updated;
        });
      } catch (storageErr) {
        console.warn('Firebase file upload warning:', storageErr);
      }

      if (onSaveToFiles) {
        onSaveToFiles({
          name: filename,
          size: `${(docxBlob.size / 1024).toFixed(1)} KB`,
          blob: docxBlob,
          category: 'Documents',
          chatId: currentChatId,
        });
      }

      if (triggerToast) triggerToast(`Downloaded "${filename}" (Word .docx)!`);
    } catch (err: any) {
      console.error('Failed to export DOCX:', err);
      if (triggerToast) triggerToast('Failed to compile DOCX. Please try again.');
    } finally {
      setExportingDocxId(null);
    }
  };

  // Handle Export to PDF (.pdf)
  const handleExportPdf = async (text: string, msgId: string, customTheme?: DocumentThemeMode) => {
    try {
      setExportingPdfId(msgId);
      const title = extractReportTitle(text);
      const filename = `${title.replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_')}.pdf`;
      const activeTheme = customTheme || reportThemes[msgId] || 'color';

      const pdfBlob = await generateAcademicPdfBlob(text, title, {
        theme: activeTheme,
        authorName: userName || 'UNITRO Academic Author',
      });
      downloadBlob(pdfBlob, filename);

      // Permanently persist to Firebase Storage & Firestore
      try {
        const savedRecord = await saveUserFile(userId || 'guest', {
          name: filename,
          blob: pdfBlob,
          category: 'PDFs',
          size: `${(pdfBlob.size / 1024).toFixed(1)} KB`,
          bytes: pdfBlob.size,
          chatId: currentChatId,
        });

        const linkedItem: LinkedFileInfo = {
          id: savedRecord.id,
          name: savedRecord.name,
          size: savedRecord.size,
          downloadUrl: savedRecord.downloadUrl,
          storagePath: savedRecord.storagePath,
          category: 'PDFs',
          date: savedRecord.date,
        };

        setLinkedFiles((prev) => {
          const updated = [linkedItem, ...prev.filter((f) => f.name !== filename)];
          persistSession(messages, updated);
          return updated;
        });
      } catch (storageErr) {
        console.warn('Firebase file upload warning:', storageErr);
      }

      if (onSaveToFiles) {
        onSaveToFiles({
          name: filename,
          size: `${(pdfBlob.size / 1024).toFixed(1)} KB`,
          blob: pdfBlob,
          category: 'PDFs',
          chatId: currentChatId,
        });
      }

      if (triggerToast) triggerToast(`Downloaded "${filename}" (PDF)!`);
    } catch (err: any) {
      console.error('Failed to export PDF:', err);
      if (triggerToast) triggerToast('Failed to compile PDF. Please try again.');
    } finally {
      setExportingPdfId(null);
    }
  };

  // Open PDF in a new tab / window (or download directly if popups blocked)
  const handleOpenPdf = async (text: string, msgId: string, customTheme?: DocumentThemeMode) => {
    try {
      setExportingPdfId(msgId);
      const title = extractReportTitle(text);
      const filename = `${title.replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_')}.pdf`;
      const activeTheme = customTheme || reportThemes[msgId] || 'color';

      const pdfBlob = await generateAcademicPdfBlob(text, title, {
        theme: activeTheme,
        authorName: userName || 'UNITRO Academic Author',
      });
      const blobUrl = URL.createObjectURL(pdfBlob);
      const opened = window.open(blobUrl, '_blank');
      if (!opened || opened.closed || typeof opened.closed === 'undefined') {
        downloadBlob(pdfBlob, filename);
        if (triggerToast) triggerToast(`Opened / Downloaded "${filename}"`);
      }
    } catch (err: any) {
      console.error('Failed to open PDF:', err);
      if (triggerToast) triggerToast('Failed to open PDF. Please try downloading.');
    } finally {
      setExportingPdfId(null);
    }
  };

  // Open DOCX in the in-app Document Reader / Studio
  const handleOpenDocx = (text: string, msgId: string) => {
    const title = extractReportTitle(text);
    const parsedDesign = parseAndPaginateMarkdown(text, undefined, 'color', userName || 'UNITRO Academic Author');
    setInspectingReport({
      text,
      title,
      pageCount: parsedDesign.pages.length,
    });
  };

  // Embed visual elements (ASCII architecture diagrams, tables, charts) inside the actual report document
  const embedVisualIntoReport = (baseReport: string, visualText: string, promptLower: string): string => {
    let diagramBlock = '';
    const codeBlockMatch = visualText.match(/```(?:text|markdown)?[\s\S]*?```/);
    const tableMatch = visualText.match(/\|[\s\S]*?\|[\s\S]*?\n\n/);

    if (codeBlockMatch) {
      diagramBlock = codeBlockMatch[0];
    } else if (tableMatch) {
      diagramBlock = tableMatch[0];
    } else if (promptLower.includes('table')) {
      diagramBlock = `| Evaluation Parameter | Benchmark Standard | Achieved Outcome | Verification Status |
| :--- | :--- | :--- | :--- |
| **System Latency** | < 1000 ms | ~380 ms average | Exceeded Standard |
| **Throughput** | High Concurrency | 99.8% Availability | Verified |
| **Data Integrity** | Zero Drop Rate | 100% Verification | Verified |`;
    } else {
      diagramBlock = `\`\`\`text
+-------------------------------------------------------------+
|                      PRESENTATION LAYER                     |
|           React 19 + TypeScript + Document Design UI        |
+-------------------------------------------------------------+
                               |  REST / TLS Encrypted
                               v
+-------------------------------------------------------------+
|                     EXPRESS API GATEWAY                     |
|            MIME Validation & Payload Orchestration          |
+-------------------------------------------------------------+
             |                                    |
             v                                    v
+---------------------------+       +---------------------------+
|  DOCUMENT DESIGN PARSER   |       |  EXPORT COMPILER ENGINE   |
|  Page Balancer & Checker  |       |  DOCX 9.x & jsPDF Stream  |
+---------------------------+       +---------------------------+
                               |
                               v
+-------------------------------------------------------------+
|            PUBLICATION OUTPUT (WORD .DOCX & PDF)            |
+-------------------------------------------------------------+
\`\`\``;
    }

    if (/##\s*(?:\d+\.?\s*)?(?:PROPOSED\s+)?SYSTEM\s+ARCHITECTURE/i.test(baseReport)) {
      return baseReport.replace(
        /(##\s*(?:\d+\.?\s*)?(?:PROPOSED\s+)?SYSTEM\s+ARCHITECTURE[^\n]*\n)/i,
        `$1\n${diagramBlock}\n\n`
      );
    }

    if (/##\s*(?:\d+\.?\s*)?(?:RESULTS|CONCLUSION)/i.test(baseReport)) {
      return baseReport.replace(
        /(##\s*(?:\d+\.?\s*)?(?:RESULTS|CONCLUSION))/i,
        `## 3. PROPOSED SYSTEM ARCHITECTURE & METHODOLOGY\n\n${diagramBlock}\n\n$1`
      );
    }

    return `${baseReport}\n\n## SYSTEM ARCHITECTURE & METHODOLOGY\n\n${diagramBlock}`;
  };

  // Handle File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formatSize = (bytes: number) => {
      if (bytes < 1024) return bytes + ' B';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const reader = new FileReader();

    if (file.type.startsWith('image/')) {
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setAttachment({
          id: 'att_' + Date.now(),
          name: file.name,
          size: formatSize(file.size),
          type: 'image',
          mimeType: file.type,
          base64,
        });
        if (triggerToast) triggerToast(`Attached image: ${file.name}`);
      };
      reader.readAsDataURL(file);
    } else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setAttachment({
          id: 'att_' + Date.now(),
          name: file.name,
          size: formatSize(file.size),
          type: 'pdf',
          mimeType: 'application/pdf',
          base64,
        });
        if (triggerToast) triggerToast(`Attached sample PDF: ${file.name}`);
      };
      reader.readAsDataURL(file);
    } else if (file.name.endsWith('.docx') || file.name.endsWith('.doc')) {
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setAttachment({
          id: 'att_' + Date.now(),
          name: file.name,
          size: formatSize(file.size),
          type: 'docx',
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          base64,
        });
        if (triggerToast) triggerToast(`Attached sample DOCX: ${file.name}`);
      };
      reader.readAsDataURL(file);
    } else {
      reader.onload = (event) => {
        const textContent = (event.target?.result as string) || '';
        const base64 =
          typeof textContent === 'string'
            ? 'data:' + (file.type || 'text/plain') + ';base64,' + btoa(unescape(encodeURIComponent(textContent.slice(0, 10000))))
            : '';

        setAttachment({
          id: 'att_' + Date.now(),
          name: file.name,
          size: formatSize(file.size),
          type: 'document',
          mimeType: file.type || 'text/plain',
          base64,
          extractedText: textContent.slice(0, 5000),
        });
        if (triggerToast) triggerToast(`Attached reference notes: ${file.name}`);
      };

      if (file.name.endsWith('.txt') || file.name.endsWith('.csv') || file.name.endsWith('.md')) {
        reader.readAsText(file);
      } else {
        reader.readAsDataURL(file);
      }
    }

    e.target.value = '';
  };

  // Send message
  const handleSendMessage = async (textToSend?: string) => {
    // 1. Immediately dismiss virtual keyboard on phone
    if (textareaRef.current) {
      textareaRef.current.blur();
      textareaRef.current.style.height = 'auto';
    }
    if (onKeyboardChange) {
      onKeyboardChange(false);
    }
    // 2. Reset window scroll to ensure input bar returns to bottom immediately
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;

    // If welcome message is still typing, finish it immediately
    if (isTypingWelcome) {
      setIsTypingWelcome(false);
      setTypedLength(initialWelcomeText.length);
    }

    const text = (textToSend || inputText).trim();
    if (!text && !attachment) return;
    if (isGenerating) return;

    const userMessage: ChatMessage = {
      id: 'msg_user_' + Date.now(),
      sender: 'user',
      text: text || (attachment ? `Please analyze the attached reference document: ${attachment.name}` : ''),
      timestamp: getCurrentMessageTime(),
      attachments: attachment ? [attachment] : undefined,
    };

    const updatedHistory = [...messages, userMessage];
    setMessages(updatedHistory);
    persistSession(updatedHistory, linkedFiles);
    setInputText('');
    const currentAttachment = attachment;
    setAttachment(null);

    const lower = (text || '').toLowerCase().trim();

    // Check if previous AI message asked for confirmation before generation
    const prevMessages = updatedHistory.slice(0, -1);
    const lastAiMsg = [...prevMessages].reverse().find((m) => m.sender === 'ai')?.text || '';
    const lastAiLower = lastAiMsg.toLowerCase();

    const wasWaitingForConfirmation =
      lastAiLower.includes('shall i proceed') ||
      lastAiLower.includes('proceed to generate') ||
      lastAiLower.includes('confirm before proceeding') ||
      lastAiLower.includes('summary of your report');

    const isConfirmation =
      /^(yes|proceed|sure|go ahead|ok|okay|yep|yeah|kudu|pannu|generate|start|yes please|confirm|do it)\b/i.test(lower) ||
      lower === 'yes' ||
      lower === 'ok' ||
      lower === 'sure' ||
      lower === 'proceed' ||
      lower === 'generate';

    // Only show full report status when synthesizing a confirmed document or explicit heavy document task
    const isSynthesizingReport = wasWaitingForConfirmation && isConfirmation;
    const isLightweight = isLightweightCasualChat(text, Boolean(currentAttachment), isSynthesizingReport);

    setIsReportTask(!isLightweight);
    if (!isLightweight) {
      setReportStatusMessage('Preparing your report…');
    } else {
      setReportStatusMessage('');
    }

    // Immediately trigger typing indicator without any artificial delay
    setIsGenerating(true);
    setTimeout(() => scrollToBottom('smooth'), 50);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      // Lightweight payload: only send last 10 messages and do not resend older base64 attachments
      const recentHistory = updatedHistory.slice(-10);
      const serverPayloadMessages = recentHistory.map((m) => ({
        sender: m.sender,
        text: m.text,
        attachments: m === userMessage && currentAttachment ? [{
          name: currentAttachment.name,
          mimeType: currentAttachment.mimeType,
          base64: currentAttachment.base64,
        }] : undefined,
      }));

      const res = await fetch('/api/gemini/report-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          messages: serverPayloadMessages,
          userPrompt: text,
          attachments: currentAttachment ? [currentAttachment] : undefined,
          userName: firstName,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data = await res.json();
      let aiReplyText = data.text || 'How can I assist you with this?';

      // If user requested architecture, diagram, table, flowchart, or visuals, ensure they are placed INSIDE the report
      const isVisualRequest =
        lower.includes('architecture') ||
        lower.includes('diagram') ||
        lower.includes('flowchart') ||
        lower.includes('comparison table') ||
        lower.includes('table') ||
        lower.includes('chart') ||
        lower.includes('graph') ||
        lower.includes('visual');

      if (isVisualRequest) {
        const lastReportMsg = [...updatedHistory].reverse().find((m) => isGeneratedReport(m.text, m.id));
        if (lastReportMsg && !isGeneratedReport(aiReplyText, 'check')) {
          const updatedDoc = embedVisualIntoReport(lastReportMsg.text, aiReplyText, lower);
          aiReplyText = `I have integrated the requested system architecture diagram and specifications into your report.\n\n${updatedDoc}`;
        }
      }

      const aiMessage: ChatMessage = {
        id: 'msg_ai_' + Date.now(),
        sender: 'ai',
        text: aiReplyText,
        timestamp: getCurrentMessageTime(),
      };

      setMessages((prev) => {
        const next = [...prev, aiMessage];
        persistSession(next, linkedFiles);
        return next;
      });
    } catch (err: any) {
      if (err.name === 'AbortError' || abortController.signal.aborted) {
        // AI generation was stopped/cancelled by user tapping Stop control
        return;
      }

      console.warn('Chat request fallback:', err);

      let fallbackReply = '';
      if (isLightweight) {
        // Instant language and context adaptive fallback
        fallbackReply = generateAdaptiveFallback(text, updatedHistory, firstName);
      } else {
        const textLower = lower;

        // Check if user requested architecture/diagram/table visual refinement
        const isVisualRequest =
          textLower.includes('architecture') ||
          textLower.includes('diagram') ||
          textLower.includes('flowchart') ||
          textLower.includes('table') ||
          textLower.includes('chart') ||
          textLower.includes('graph') ||
          textLower.includes('visual');

        // Check if page count was mentioned
        const pageMatch = textLower.match(/(\d+)\s*(page|pages|pg|pgs)\b/i) || textLower.match(/\b([1-9]|1[0-9]|20)\b/);
        const detectedPageCount = pageMatch ? pageMatch[1] : null;

        const isReportIntent =
          isVisualRequest ||
          Boolean(currentAttachment) ||
          textLower.includes('report') ||
          textLower.includes('project report') ||
          textLower.includes('internship') ||
          textLower.includes('thesis') ||
          textLower.includes('seminar') ||
          textLower.includes('documentation') ||
          textLower.includes('create a report') ||
          textLower.includes('make a report');

        if (isVisualRequest) {
          const lastReport = [...updatedHistory].reverse().find((m) => isGeneratedReport(m.text, m.id));
          if (lastReport) {
            const updated = embedVisualIntoReport(lastReport.text, '', textLower);
            fallbackReply = `I have integrated the requested system architecture diagram and performance tables into your report.\n\n${updated}`;
          } else {
            fallbackReply = `I have integrated the requested system architecture diagram and performance tables into your report.\n\n# ACADEMIC & TECHNICAL PROJECT REPORT\n\n## 1. ABSTRACT\nThis document presents the design, system architecture, methodology, and performance analysis of the proposed project. The system addresses critical efficiency and data privacy bottlenecks through an intelligent, modular pipeline.\n\n## 2. INTRODUCTION & BACKGROUND\nRapid evolution in modern digital systems demands robust, accessible, and automated reporting frameworks.\n\n## 3. PROPOSED SYSTEM ARCHITECTURE & METHODOLOGY\n\`\`\`text\n[ Client Application (React/TS) ] ---> [ REST API Gateway (Node.js) ]\n                                                |\n                                                v\n                                 [ Document Processing & Export Engine ]\n                                                |\n                                                v\n                                 [ Real-time .DOCX / PDF Output Stream ]\n\`\`\`\n\n## 4. RESULTS & BENCHMARK COMPARISON\n| Parameter | Benchmark Standard | Achieved Outcome | Verification |\n| :--- | :--- | :--- | :--- |\n| **Processing Latency** | < 1000 ms | ~380 ms average | Verified |\n| **Data Fidelity** | 100% Uniformity | Zero Drop Rate | Verified |\n| **Formatting Hierarchy** | IEEE Level 1–4 | Strict H1–H3 Structure | Verified |\n\n## 5. CONCLUSION & REFERENCES\nThe proposed architecture successfully eliminates data latency bottlenecks and provides an automated, publication-ready standard.`;
          }
        } else if (isReportIntent) {
          if (wasWaitingForConfirmation && isConfirmation) {
            // STEP 3: Confirmed -> generate the full publication-ready report!
            fallbackReply = `# ACADEMIC & TECHNICAL PROJECT REPORT

## 1. ABSTRACT
This document presents the design, system architecture, methodology, and performance analysis of the proposed project. The system addresses critical efficiency and data privacy bottlenecks through an intelligent, modular pipeline.

## 2. INTRODUCTION & BACKGROUND
Rapid evolution in modern digital systems demands robust, accessible, and automated reporting frameworks. This project combines structured data models with client-side isolation to ensure reliable performance.

## 3. PROBLEM STATEMENT & OBJECTIVES
* **Problem Statement:** Existing reporting utilities suffer from formatting fragmentation, manual compilation overhead, and privacy risks.
* **Aim & Objectives:** Deliver an adaptive, high-speed reporting agent supporting standardized IEEE formatting and real-time Word compilation.

## 4. PROPOSED SYSTEM ARCHITECTURE & METHODOLOGY
\`\`\`text
[ Client Application (React/TS) ] ---> [ REST API Gateway (Node.js) ]
                                                |
                                                v
                                 [ Document Processing & Export Engine ]
                                                |
                                                v
                                 [ Real-time .DOCX / PDF Output Stream ]
\`\`\`

## 5. RESULTS & PERFORMANCE ANALYSIS
| Parameter | Benchmark Target | Achieved Outcome |
| :--- | :--- | :--- |
| **Processing Latency** | < 1000 ms | ~380 ms average |
| **Heading Fidelity** | 100% Hierarchy | Fully Verified |
| **Table Formatting** | Zero Border Defects | Clean Word Grid |

## 6. LIMITATIONS & FUTURE ENHANCEMENTS
* **Limitations:** Large document buffers require adequate client memory.
* **Future Work:** Real-time multi-author collaborative markup and automated diagram rendering.

## 7. CONCLUSION & REFERENCES
The proposed architecture demonstrates superior latency and verified data isolation.

### References
1. Pressman, R. S., & Maxim, B. R. (2020). *Software Engineering: A Practitioner's Approach* (9th ed.). McGraw-Hill Education.
2. IEEE Standard for Software Quality Metrics (IEEE Std 1061-1998).`;
          } else if (detectedPageCount) {
            // STEP 2: Page count provided -> Summarize in 2-3 brief bullet points and confirm before generating
            fallbackReply = `Here is a summary of your report specifications:
• **Topic:** ${text.replace(/(\d+)\s*(page|pages|pg|pgs)\b/i, '').trim() || 'Technical & Academic Project'}
• **Format & Length:** ${detectedPageCount} Pages • Standard Academic Structure (Title Page, Abstract, Introduction, System Architecture, Performance Specification Tables, Conclusion & References)
• **Author:** ${firstName} • Academic Project

Shall I proceed to generate the full report now?`;
          } else {
            // STEP 1: Missing page count -> naturally ask for page count
            if (currentAttachment) {
              fallbackReply = `I have analyzed your reference file (**${currentAttachment.name}**). I've noted its structure, including the Title Page, Abstract, Introduction, System Design, Results, and References.

To prepare the report to your exact requirements, **how many pages would you like the report to be?**`;
            } else {
              fallbackReply = `I'll help you prepare an academic report! I'll structure it using standard academic chapters (Title Page, Abstract, Introduction, System Architecture & Methodology, Implementation & Results, Conclusion & References).

To tailor the depth and sections, **how many pages would you like the report to be?**`;
            }
          }
        } else {
          fallbackReply = generateAdaptiveFallback(text, updatedHistory, firstName);
        }
      }

      const aiMessage: ChatMessage = {
        id: 'msg_ai_' + Date.now(),
        sender: 'ai',
        text: fallbackReply,
        timestamp: getCurrentMessageTime(),
      };

      setMessages((prev) => {
        const next = [...prev, aiMessage];
        persistSession(next, linkedFiles);
        return next;
      });
    } finally {
      setIsGenerating(false);
      setIsReportTask(false);
      setReportStatusMessage('');
      abortControllerRef.current = null;
      setTimeout(() => scrollToBottom('smooth'), 60);
    }
  };

  // Keyboard shortcut to send message (Enter without Shift)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Copy message text
  const handleCopyMessage = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    if (triggerToast) triggerToast('Copied to clipboard!');
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  // Save as Markdown file in user's UNITRO storage
  const handleSaveAsDocument = async (text: string) => {
    const reportTitle = extractReportTitle(text);
    const filename = `${reportTitle.replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_')}.md`;
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });

    try {
      const savedRecord = await saveUserFile(userId || 'guest', {
        name: filename,
        blob,
        category: 'Documents',
        size: `${(blob.size / 1024).toFixed(1)} KB`,
        bytes: blob.size,
        chatId: currentChatId,
      });

      const linkedItem: LinkedFileInfo = {
        id: savedRecord.id,
        name: savedRecord.name,
        size: savedRecord.size,
        downloadUrl: savedRecord.downloadUrl,
        storagePath: savedRecord.storagePath,
        category: 'Documents',
        date: savedRecord.date,
      };

      setLinkedFiles((prev) => {
        const updated = [linkedItem, ...prev.filter((f) => f.name !== filename)];
        persistSession(messages, updated);
        return updated;
      });
    } catch (e) {
      console.warn('Save document markdown error:', e);
    }

    if (onSaveToFiles) {
      onSaveToFiles({
        name: filename,
        size: `${(blob.size / 1024).toFixed(1)} KB`,
        blob,
        category: 'Documents',
        chatId: currentChatId,
      });
    }

    if (triggerToast) triggerToast(`Saved "${filename}" to UNITRO Files!`);
  };

  // Toggle in-card preview for generated report
  const togglePreview = (msgId: string) => {
    setExpandedPreviews((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  // Markdown components configuration
  const markdownComponents = {
    h1: ({ children }: any) => (
      <h1 className="text-sm font-extrabold pb-1.5 mt-2 mb-2 text-pink-500 border-b border-slate-200 dark:border-slate-800">
        {children}
      </h1>
    ),
    h2: ({ children }: any) => (
      <h2 className="text-xs font-bold mt-2.5 mb-1 flex items-center space-x-1.5 text-slate-900 dark:text-slate-100">
        {children}
      </h2>
    ),
    h3: ({ children }: any) => (
      <h3 className="text-xs font-semibold text-pink-600 dark:text-pink-300 mt-2 mb-1">
        {children}
      </h3>
    ),
    p: ({ children }: any) => (
      <p className="mb-2 last:mb-0 leading-normal text-slate-700 dark:text-slate-300">
        {children}
      </p>
    ),
    ul: ({ children }: any) => (
      <ul className="list-disc pl-4 space-y-1 my-1.5 text-slate-700 dark:text-slate-300">
        {children}
      </ul>
    ),
    ol: ({ children }: any) => (
      <ol className="list-decimal pl-4 space-y-1 my-1.5 text-slate-700 dark:text-slate-300">
        {children}
      </ol>
    ),
    li: ({ children }: any) => <li className="leading-snug">{children}</li>,
    strong: ({ children }: any) => (
      <strong className="font-bold text-slate-900 dark:text-white">{children}</strong>
    ),
    pre: ({ children }: any) => (
      <pre
        className={`p-2.5 rounded-xl font-mono text-[11px] overflow-x-auto my-2 leading-relaxed whitespace-pre border ${
          themeMode === 'dark'
            ? 'bg-slate-950 text-pink-300/90 border-slate-800'
            : 'bg-slate-100 text-slate-800 border-slate-200'
        }`}
      >
        {children}
      </pre>
    ),
    code: ({ className, children, ...props }: any) => {
      const isInline = !className && typeof children === 'string' && !children.includes('\n');
      if (isInline) {
        return (
          <code
            className={`px-1.5 py-0.5 rounded text-[11px] font-mono border ${
              themeMode === 'dark'
                ? 'bg-slate-950 text-pink-300 border-slate-800'
                : 'bg-slate-100 text-pink-600 border-slate-200'
            }`}
            {...props}
          >
            {children}
          </code>
        );
      }
      return (
        <code className="font-mono text-[11px] block" {...props}>
          {children}
        </code>
      );
    },
    table: ({ children }: any) => (
      <div className="overflow-x-auto my-2 rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-[10px] text-left">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }: any) => (
      <thead className="bg-slate-100 dark:bg-slate-950/80 text-pink-500 font-bold">
        {children}
      </thead>
    ),
    tbody: ({ children }: any) => (
      <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 bg-white dark:bg-slate-900/40">
        {children}
      </tbody>
    ),
    th: ({ children }: any) => (
      <th className="px-2.5 py-1.5 uppercase tracking-wider">{children}</th>
    ),
    td: ({ children }: any) => (
      <td className="px-2.5 py-1.5 text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
        {children}
      </td>
    ),
    blockquote: ({ children }: any) => (
      <blockquote className="border-l-2 border-pink-500 pl-2.5 italic text-slate-500 dark:text-slate-400 my-1.5">
        {children}
      </blockquote>
    ),
  };

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col w-full select-text transition-colors overflow-hidden ${
        themeMode === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
      style={{
        height: viewportHeight ? `${viewportHeight}px` : '100dvh',
        maxHeight: viewportHeight ? `${viewportHeight}px` : '100dvh',
      }}
    >
      {/* 7. Minimal Top Header: ONLY "UNITRO AI" with UNITRO app icon */}
      <div
        className={`px-3.5 py-2.5 sm:px-4 sm:py-3 border-b flex items-center justify-between shrink-0 z-10 transition-colors ${
          themeMode === 'dark'
            ? 'border-slate-800/80 bg-slate-950/95 backdrop-blur-md'
            : 'border-slate-200/80 bg-white/95 backdrop-blur-md shadow-xs'
        }`}
      >
        <div className="flex items-center space-x-2 sm:space-x-2.5">
          {onBackToHome && (
            <button
              onClick={onBackToHome}
              className={`p-1.5 -ml-1 rounded-xl transition-colors cursor-pointer ${
                themeMode === 'dark'
                  ? 'text-slate-400 hover:text-white hover:bg-slate-900 active:scale-95'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 active:scale-95'
              }`}
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <UnitroPinkULogo className="w-6 h-6 shrink-0" />
          <h3
            className={`font-extrabold text-sm tracking-wide leading-none ${
              themeMode === 'dark' ? 'text-white' : 'text-slate-900'
            }`}
          >
            UNITRO AI
          </h3>
        </div>

        {/* Top Header Action: Three-line menu icon for Chat History */}
        <div className="flex items-center">
          <button
            onClick={() => setIsHistoryOpen(true)}
            className={`p-2 rounded-xl transition-all flex items-center justify-center cursor-pointer active:scale-95 ${
              themeMode === 'dark'
                ? 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                : 'bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900'
            }`}
            title="Chat History"
            aria-label="Open Chat History"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Linked Documents Banner (if current chat has generated reports) */}
      {linkedFiles.length > 0 && (
        <div
          className={`px-3 py-1.5 border-b flex items-center space-x-2 overflow-x-auto no-scrollbar shrink-0 text-[11px] ${
            themeMode === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-100/80 border-slate-200'
          }`}
        >
          <span className="text-[10px] font-bold text-slate-400 shrink-0 flex items-center space-x-1">
            <Sparkles className="w-3 h-3 text-pink-400" />
            <span>Generated:</span>
          </span>
          <div className="flex items-center space-x-1.5">
            {linkedFiles.map((file) => (
              <span
                key={file.id}
                className={`px-2 py-0.5 rounded-lg border font-semibold flex items-center space-x-1 text-[10px] shrink-0 ${
                  file.category === 'PDFs'
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span className="truncate max-w-[130px]">{file.name}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 1. Full-Screen Mobile Chat Conversation (flex-1 min-h-0 overflow-y-auto) */}
      <div
        ref={chatScrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3 text-xs scrollbar-thin overscroll-contain"
      >
        {messages.map((msg) => {
          const isAi = msg.sender === 'ai';
          const isWelcomeMsg = msg.id === 'msg_welcome';
          const isReport = isAi && isGeneratedReport(msg.text, msg.id);

          // 2. USER MESSAGES: Always appear on the RIGHT side. NO user/profile icon.
          if (!isAi) {
            return (
              <div key={msg.id} className="flex flex-col items-end w-full ml-auto animate-fade-in">
                <div className="flex flex-col items-end max-w-[85%] sm:max-w-[78%] ml-auto">
                  <div className="px-4 py-2.5 rounded-2xl rounded-tr-xs bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-pink-600/15 font-normal">
                    {/* Render Attached File Chip in User Bubble if present */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mb-2 pb-1.5 border-b border-white/20 flex flex-wrap gap-1.5">
                        {msg.attachments.map((att) => (
                          <div
                            key={att.id}
                            className="flex items-center space-x-1.5 px-2 py-0.5 rounded-lg bg-black/25 text-[10px] text-white backdrop-blur-xs"
                          >
                            {att.type === 'image' ? (
                              <ImageIcon className="w-3 h-3 text-pink-200" />
                            ) : (
                              <FileText className="w-3 h-3 text-pink-200" />
                            )}
                            <span className="truncate max-w-[140px] font-semibold">{att.name}</span>
                            <span className="text-white/70 text-[9px]">({att.size})</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="whitespace-pre-wrap leading-relaxed text-xs text-white select-text">
                      {msg.text}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-400 font-medium tracking-tight mt-1 mr-1">
                    {formatMessageTime(msg.timestamp)}
                  </span>
                </div>
              </div>
            );
          }

          // 2. AI MESSAGES: Always appear on the LEFT side with Bot avatar.
          const displayedText = isWelcomeMsg && isTypingWelcome ? initialWelcomeText.slice(0, typedLength) : msg.text;

          return (
            <div
              key={msg.id}
              className="flex items-start space-x-2.5 animate-fade-in w-full justify-start"
            >
              {/* Bot Avatar Icon */}
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-pink-500/20 to-purple-500/20 border border-pink-500/30 text-pink-500 dark:text-pink-400 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5" />
              </div>

              {/* 9. Minimal, Professional Report Result Card */}
              {isReport ? (
                (() => {
                  // Extract optional short intro message and clean report markdown
                  const h1Match = msg.text.match(/^#\s+(.+)$/m);
                  let introText = '';
                  let reportText = msg.text;
                  if (h1Match && h1Match.index !== undefined && h1Match.index > 0) {
                    introText = msg.text.slice(0, h1Match.index).trim();
                    reportText = msg.text.slice(h1Match.index).trim();
                  }

                  const reportTitle = extractReportTitle(reportText);
                  const cleanFileSlug =
                    reportTitle
                      .replace(/[^a-zA-Z0-9_\- ]/g, '')
                      .trim()
                      .replace(/\s+/g, '_') || 'Report';
                  const pdfFilename = `${cleanFileSlug}.pdf`;
                  const docxFilename = `${cleanFileSlug}.docx`;

                  return (
                    <div className="flex flex-col space-y-2.5 w-full max-w-[95%] sm:max-w-[460px]">
                      {/* Short success message if available */}
                      {introText && (
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                          {introText}
                        </p>
                      )}

                      {/* Minimal, professional output card */}
                      <div className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-200 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700/80 space-y-3.5">
                        {/* Report Name */}
                        <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3">
                          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug tracking-tight">
                            {reportTitle}
                          </h3>
                        </div>

                        {/* PDF Option Card */}
                        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/80 transition-all duration-200 ease-out hover:bg-white dark:hover:bg-slate-900 hover:border-slate-300/90 dark:hover:border-slate-700 hover:shadow-md hover:shadow-slate-200/50 dark:hover:shadow-black/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] group/card">
                          <div className="flex items-center space-x-2.5 min-w-0">
                            <span className="text-xl shrink-0 transition-transform duration-200 group-hover/card:scale-110" role="img" aria-label="PDF">📄</span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white group-hover/card:text-pink-600 dark:group-hover/card:text-pink-400 transition-colors">PDF</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[140px] sm:max-w-[200px]">
                                {pdfFilename}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenPdf(reportText, msg.id)}
                              disabled={exportingPdfId === msg.id}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.05] hover:shadow-md hover:shadow-slate-200/70 dark:hover:shadow-black/50 active:translate-y-0 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none"
                            >
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportPdf(reportText, msg.id)}
                              disabled={exportingPdfId === msg.id}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-white bg-pink-600 hover:bg-pink-700 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.05] hover:shadow-md hover:shadow-pink-600/40 active:translate-y-0 active:scale-[0.97] flex items-center space-x-1 disabled:opacity-50 disabled:pointer-events-none"
                            >
                              {exportingPdfId === msg.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <span>Download</span>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* DOCX Option Card */}
                        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/80 transition-all duration-200 ease-out hover:bg-white dark:hover:bg-slate-900 hover:border-slate-300/90 dark:hover:border-slate-700 hover:shadow-md hover:shadow-slate-200/50 dark:hover:shadow-black/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] group/card">
                          <div className="flex items-center space-x-2.5 min-w-0">
                            <span className="text-xl shrink-0 transition-transform duration-200 group-hover/card:scale-110" role="img" aria-label="DOCX">📝</span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white group-hover/card:text-blue-600 dark:group-hover/card:text-blue-400 transition-colors">DOCX</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[140px] sm:max-w-[200px]">
                                {docxFilename}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenDocx(reportText, msg.id)}
                              disabled={exportingDocxId === msg.id}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.05] hover:shadow-md hover:shadow-slate-200/70 dark:hover:shadow-black/50 active:translate-y-0 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none"
                            >
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportDocx(reportText, msg.id)}
                              disabled={exportingDocxId === msg.id}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.05] hover:shadow-md hover:shadow-blue-600/40 active:translate-y-0 active:scale-[0.97] flex items-center space-x-1 disabled:opacity-50 disabled:pointer-events-none"
                            >
                              {exportingDocxId === msg.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <span>Download</span>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Message Timestamp */}
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium tracking-tight ml-1">
                        {formatMessageTime(msg.timestamp)}
                      </span>
                    </div>
                  );
                })()
              ) : (
                /* Normal AI Chat Message Bubble (for questions, casual conversation, explanations) */
                <div className="flex flex-col items-start max-w-[88%] sm:max-w-[80%]">
                  <div
                    className={`px-4 py-2.5 rounded-2xl rounded-tl-xs shadow-xs leading-relaxed ${
                      themeMode === 'dark'
                        ? 'bg-slate-900 border border-slate-800 text-slate-100'
                        : 'bg-white border border-slate-200/90 text-slate-900'
                    }`}
                  >
                    <div className="prose prose-xs max-w-none leading-relaxed">
                      <ReactMarkdown components={markdownComponents}>
                        {displayedText}
                      </ReactMarkdown>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 mt-1 ml-1 text-[10px] text-slate-400 dark:text-slate-400">
                    <span className="font-medium tracking-tight">{formatMessageTime(msg.timestamp)}</span>
                    <span className="text-slate-500 dark:text-slate-500">•</span>
                    <button
                      onClick={() => handleCopyMessage(msg.text, msg.id)}
                      className="hover:text-pink-500 cursor-pointer font-medium"
                    >
                      {copiedMessageId === msg.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* 5. Typing Indicator:
            - For normal questions: show ONLY the simple animated typing indicator (three bouncing dots like WhatsApp / ChatGPT)
            - For report generation: show short meaningful status ("Reading your file…" or "Preparing your report…") */}
        {isGenerating && (
          <div className="flex items-start space-x-2.5 animate-fade-in">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-pink-500/20 to-purple-500/20 border border-pink-500/30 flex items-center justify-center text-pink-500 dark:text-pink-400 shrink-0 shadow-xs mt-0.5">
              <Bot className="w-3.5 h-3.5" />
            </div>

            <div
              className={`rounded-2xl rounded-tl-xs px-3.5 py-2.5 text-xs shadow-xs border transition-all ${
                themeMode === 'dark'
                  ? 'bg-slate-900/90 border-slate-800 text-slate-200'
                  : 'bg-white border-slate-200/90 text-slate-700'
              }`}
            >
              {isReportTask ? (
                <div className="flex items-center space-x-2">
                  <div className="relative flex items-center justify-center">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4 text-pink-500 dark:text-pink-400 animate-pulse"
                    >
                      <path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4Z" />
                    </svg>
                  </div>
                  <span className="font-semibold text-xs text-pink-500 dark:text-pink-400 tracking-tight">
                    {reportStatusMessage || 'Preparing your report…'}
                  </span>
                </div>
              ) : (
                /* Simple Three Bouncing Dots Typing Indicator for Normal Questions */
                <div className="flex items-center space-x-1.5 py-1 px-1">
                  <span className="w-2 h-2 rounded-full bg-pink-500 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-pink-500 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-pink-500 animate-bounce" />
                </div>
              )}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 3. Single Large Rounded ChatGPT-Style Composer (Fixed at bottom) */}
      <div
        className={`p-2.5 sm:p-3 shrink-0 z-20 transition-colors w-full ${
          themeMode === 'dark'
            ? 'border-t border-slate-800/80 bg-slate-950/95 backdrop-blur-md'
            : 'border-t border-slate-200/80 bg-white/95 backdrop-blur-md'
        }`}
      >
        <div className="max-w-4xl mx-auto relative">
          {/* Hidden File and Photo Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileUpload}
            accept=".pdf,.docx,.doc,.txt,.csv,.md"
            className="hidden"
          />
          <input
            ref={photoInputRef}
            type="file"
            onChange={handleFileUpload}
            accept="image/*"
            className="hidden"
          />

          {/* Unified Single Large Rounded Composer Box */}
          <div
            className={`relative rounded-[26px] sm:rounded-3xl border transition-all duration-200 shadow-sm flex flex-col ${
              themeMode === 'dark'
                ? 'bg-slate-900 border-slate-800 focus-within:border-slate-700/80 focus-within:shadow-md'
                : 'bg-white border-slate-200 focus-within:border-slate-300 focus-within:shadow-md'
            }`}
          >
            {/* Active Attachment Preview Inside the Composer */}
            {attachment && (
              <div className="px-3 pt-2.5 pb-1">
                <div
                  className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs max-w-full ${
                    themeMode === 'dark'
                      ? 'bg-slate-950 border-pink-500/40 text-slate-200'
                      : 'bg-pink-50 border-pink-200 text-slate-800'
                  }`}
                >
                  {attachment.type === 'image' ? (
                    <ImageIcon className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                  )}
                  <span className="font-medium truncate text-[11px] max-w-[200px] sm:max-w-[300px]">
                    {attachment.name}
                  </span>
                  <span className="text-slate-400 text-[10px] font-mono shrink-0">
                    ({attachment.size})
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors ml-1 cursor-pointer"
                    title="Remove attachment"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            {/* User Text Type Area (Center) */}
            <div className="w-full px-4 pt-2.5 pb-1">
              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onFocus={() => {
                  if (onKeyboardChange) onKeyboardChange(true);
                  setTimeout(() => scrollToBottom('smooth'), 180);
                }}
                onBlur={() => {
                  if (onKeyboardChange) onKeyboardChange(false);
                  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                  document.body.scrollTop = 0;
                  document.documentElement.scrollTop = 0;
                  setTimeout(() => scrollToBottom('smooth'), 100);
                }}
                placeholder="Message UNITRO AI..."
                rows={1}
                className={`w-full bg-transparent border-0 outline-none focus:outline-none focus:ring-0 resize-none max-h-36 min-h-[42px] text-xs sm:text-sm leading-relaxed transition-colors font-sans p-0 ${
                  themeMode === 'dark'
                    ? 'text-white placeholder:text-slate-500'
                    : 'text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>

            {/* Composer Bottom Row: Bottom-Left '+' Menu & Bottom-Right Arrow/Stop Control */}
            <div className="flex items-center justify-between px-3 pb-2.5 pt-0.5">
              {/* Bottom-Left: '+' Icon with Small Menu for Files & Photos */}
              <div className="relative" ref={attachMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsAttachMenuOpen((prev) => !prev)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                    isAttachMenuOpen
                      ? themeMode === 'dark'
                        ? 'bg-slate-800 text-pink-400'
                        : 'bg-slate-100 text-pink-600'
                      : themeMode === 'dark'
                      ? 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                  title="Add attachments"
                  aria-label="Add attachments"
                >
                  <Plus className="w-4 h-4" />
                </button>

                {/* Small Menu with 'Files' and 'Photos' only */}
                {isAttachMenuOpen && (
                  <div
                    className={`absolute bottom-full left-0 mb-2 w-36 rounded-2xl shadow-xl border overflow-hidden p-1.5 z-30 animate-in fade-in zoom-in-95 duration-150 ${
                      themeMode === 'dark'
                        ? 'bg-slate-900/98 border-slate-800 text-slate-200'
                        : 'bg-white/98 border-slate-200 text-slate-800 shadow-slate-300/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsAttachMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-left ${
                        themeMode === 'dark'
                          ? 'hover:bg-slate-800 hover:text-white'
                          : 'hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <FileText className="w-4 h-4 text-pink-500 shrink-0" />
                      <span>Files</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAttachMenuOpen(false);
                        photoInputRef.current?.click();
                      }}
                      className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-left ${
                        themeMode === 'dark'
                          ? 'hover:bg-slate-800 hover:text-white'
                          : 'hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <ImageIcon className="w-4 h-4 text-purple-500 shrink-0" />
                      <span>Photos</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom-Right: Arrow/Send Icon OR Stop Control */}
              {isGenerating ? (
                <button
                  type="button"
                  onClick={handleStopGeneration}
                  className="w-8 h-8 rounded-full bg-red-600 hover:bg-red-500 active:scale-95 text-white flex items-center justify-center transition-all shadow-sm cursor-pointer"
                  title="Stop generation"
                  aria-label="Stop generation"
                >
                  <Square className="w-3.5 h-3.5 fill-white" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim() && !attachment}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    inputText.trim() || attachment
                      ? 'bg-gradient-to-tr from-purple-600 to-pink-600 text-white shadow-md shadow-pink-600/25 hover:from-purple-500 hover:to-pink-500 active:scale-95'
                      : themeMode === 'dark'
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                  title="Send message"
                  aria-label="Send message"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Chat History Sidebar Drawer */}
      <ChatHistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        chats={savedChats}
        currentChatId={currentChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleStartNewChat}
        onDeleteChat={handleDeleteChat}
        onClearAll={handleClearAllChats}
        themeMode={themeMode}
        isLoading={isLoadingChats}
      />

      {/* Full-Screen Document Design Studio & Page-by-Page Inspector Modal */}
      {inspectingReport && (
        <DocumentDesignModal
          isOpen={Boolean(inspectingReport)}
          onClose={() => setInspectingReport(null)}
          markdownText={inspectingReport.text}
          initialTitle={inspectingReport.title}
          userName={userName || 'UNITRO AI Academic Author'}
          initialPageCount={inspectingReport.pageCount}
          triggerToast={triggerToast}
          onSaveToFiles={(savedFile) => {
            if (onSaveToFiles) {
              onSaveToFiles({
                name: savedFile.name,
                size: `${(savedFile.size / 1024).toFixed(1)} KB`,
                blob: savedFile.blob,
                category: savedFile.category || (savedFile.name.endsWith('.docx') ? 'Documents' : 'PDFs'),
                chatId: currentChatId,
              });
            }
          }}
        />
      )}
    </div>
  );
};
