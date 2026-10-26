import React, { useState, useMemo } from 'react';
import {
  X,
  Plus,
  Trash2,
  MessageSquare,
  FileText,
  Clock,
  Search,
  AlertTriangle,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { UserChatSession } from '../lib/unitroPersistence';
import { sanitizeChatTitle } from '../services/chatTitleAnalyzer';

interface ChatHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentChatId: string;
  chats: UserChatSession[];
  isLoading: boolean;
  onSelectChat: (chat: UserChatSession) => void;
  onNewChat: () => void;
  onDeleteChat: (e: React.MouseEvent, chatId: string) => void;
  onClearAll: () => void;
  themeMode?: 'dark' | 'light';
}

export const ChatHistoryDrawer: React.FC<ChatHistoryDrawerProps> = ({
  isOpen,
  onClose,
  currentChatId,
  chats,
  isLoading,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onClearAll,
  themeMode = 'dark',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [chatPendingDelete, setChatPendingDelete] = useState<string | null>(null);

  // Filter chats based on query
  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter((c) => {
      const cleanTitle = sanitizeChatTitle(c.title, c.messages, c.linkedFiles);
      const titleMatch = c.title?.toLowerCase().includes(q) || cleanTitle.toLowerCase().includes(q);
      const msgMatch = c.messages?.some((m) => m.text?.toLowerCase().includes(q));
      const fileMatch = c.linkedFiles?.some((f) => f.name?.toLowerCase().includes(q));
      return titleMatch || msgMatch || fileMatch;
    });
  }, [chats, searchQuery]);

  // Group chats by date
  const groupedChats = useMemo(() => {
    const today: UserChatSession[] = [];
    const yesterday: UserChatSession[] = [];
    const previousWeek: UserChatSession[] = [];
    const older: UserChatSession[] = [];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;
    const weekStart = todayStart - 7 * 86400000;

    filteredChats.forEach((chat) => {
      const chatTime = new Date(chat.updatedAt || chat.createdAt).getTime();
      if (chatTime >= todayStart) {
        today.push(chat);
      } else if (chatTime >= yesterdayStart) {
        yesterday.push(chat);
      } else if (chatTime >= weekStart) {
        previousWeek.push(chat);
      } else {
        older.push(chat);
      }
    });

    return [
      { label: 'Today', items: today },
      { label: 'Yesterday', items: yesterday },
      { label: 'Previous 7 Days', items: previousWeek },
      { label: 'Older', items: older },
    ].filter((g) => g.items.length > 0);
  }, [filteredChats]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
      />

      {/* Drawer Container */}
      <div
        className={`relative z-10 w-80 max-w-[85vw] h-full flex flex-col shadow-2xl border-l transition-transform animate-slide-left ${
          themeMode === 'dark'
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Drawer Header */}
        <div
          className={`p-3.5 border-b flex items-center justify-between shrink-0 ${
            themeMode === 'dark' ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm leading-tight">Chat History</h3>
              <p className="text-[10px] text-slate-400 font-mono">
                {chats.length} {chats.length === 1 ? 'conversation' : 'conversations'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
              themeMode === 'dark'
                ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
            }`}
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Action: New Chat */}
        <div className="p-3 border-b border-slate-800/60 flex flex-col space-y-2 shrink-0">
          <button
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md active:scale-98 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>

          {/* Search input if more than 3 chats */}
          {chats.length > 3 && (
            <div className="relative">
              <div
                className={`flex items-center space-x-2 px-2.5 py-1.5 rounded-xl border text-xs ${
                  themeMode === 'dark'
                    ? 'bg-slate-950 border-slate-800 text-white'
                    : 'bg-slate-100 border-slate-200 text-slate-900'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full bg-transparent text-xs focus:outline-none placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Chat List Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4 scrollbar-thin">
          {isLoading ? (
            <div className="py-8 text-center space-y-2">
              <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400">Loading saved chats…</p>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="py-12 text-center space-y-2 px-4">
              <MessageSquare className="w-8 h-8 text-slate-500 mx-auto opacity-40" />
              <p className="text-xs font-bold text-slate-400">
                {searchQuery ? 'No matching conversations' : 'No saved conversations'}
              </p>
              <p className="text-[11px] text-slate-500">
                {searchQuery
                  ? 'Try searching with another keyword.'
                  : 'Start chatting with UNITRO AI. Your conversations and generated reports will automatically be saved here.'}
              </p>
            </div>
          ) : (
            groupedChats.map((group) => (
              <div key={group.label} className="space-y-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                  {group.label}
                </span>

                <div className="space-y-1">
                  {group.items.map((chat) => {
                    const isActive = chat.id === currentChatId;
                    const reportCount = chat.linkedFileIds?.length || chat.linkedFiles?.length || 0;
                    const msgCount = chat.messages?.length || 0;

                    return (
                      <div
                        key={chat.id}
                        onClick={() => {
                          onSelectChat(chat);
                          onClose();
                        }}
                        className={`group relative p-2.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between space-x-2 ${
                          isActive
                            ? themeMode === 'dark'
                              ? 'bg-pink-500/15 border-pink-500/50 shadow-xs'
                              : 'bg-pink-50 border-pink-300 shadow-xs'
                            : themeMode === 'dark'
                            ? 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/60 hover:border-slate-700'
                            : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center space-x-1.5">
                            <h4
                              className={`text-xs font-bold truncate ${
                                isActive
                                  ? 'text-pink-400 font-extrabold'
                                  : themeMode === 'dark'
                                  ? 'text-slate-200'
                                  : 'text-slate-800'
                              }`}
                            >
                              {sanitizeChatTitle(chat.title, chat.messages, chat.linkedFiles) || 'General Discussion'}
                            </h4>
                          </div>

                          <div className="flex items-center space-x-2 text-[10px] text-slate-400">
                            <span>{chat.timestamp || new Date(chat.createdAt).toLocaleDateString()}</span>
                            <span>•</span>
                            <span>{msgCount} {msgCount === 1 ? 'msg' : 'msgs'}</span>
                            {reportCount > 0 && (
                              <>
                                <span>•</span>
                                <span className="inline-flex items-center text-pink-400 font-medium">
                                  <FileText className="w-2.5 h-2.5 mr-0.5" />
                                  {reportCount} {reportCount === 1 ? 'doc' : 'docs'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center space-x-1 shrink-0">
                          {chatPendingDelete === chat.id ? (
                            <div className="flex items-center space-x-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteChat(e, chat.id);
                                  setChatPendingDelete(null);
                                }}
                                className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold hover:bg-rose-500"
                                title="Confirm delete"
                              >
                                Delete
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setChatPendingDelete(null);
                                }}
                                className="p-0.5 text-slate-400 hover:text-white"
                                title="Cancel"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setChatPendingDelete(chat.id);
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors opacity-70 group-hover:opacity-100"
                              title="Delete conversation"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer: Clear All History */}
        {chats.length > 0 && (
          <div
            className={`p-3 border-t flex items-center justify-between shrink-0 ${
              themeMode === 'dark' ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
            }`}
          >
            {showClearConfirm ? (
              <div className="w-full flex items-center justify-between space-x-2 text-xs">
                <span className="text-rose-400 font-bold text-[11px] flex items-center">
                  <AlertTriangle className="w-3.5 h-3.5 mr-1 shrink-0" />
                  Clear all chats?
                </span>
                <div className="flex items-center space-x-1.5 shrink-0">
                  <button
                    onClick={() => {
                      onClearAll();
                      setShowClearConfirm(false);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Yes, Clear
                  </button>
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs hover:text-white transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="w-full py-2 text-slate-400 hover:text-rose-400 text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Chat History</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
