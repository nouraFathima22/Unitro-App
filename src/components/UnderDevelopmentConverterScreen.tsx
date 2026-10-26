import React, { useState } from 'react';
import {
  FileText,
  Sparkles,
  ChevronLeft,
  Bell,
  CheckCircle2,
  Clock,
  X,
  FileCode2,
  Cpu
} from 'lucide-react';
import { UnitroPinkULogo } from './UnitroPinkULogo';

interface UnderDevelopmentConverterScreenProps {
  toolType: 'pdf_to_word' | 'word_to_pdf';
  toolTitle: string;
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  triggerToast: (msg: string) => void;
}

export const UnderDevelopmentConverterScreen: React.FC<UnderDevelopmentConverterScreenProps> = ({
  toolType,
  toolTitle,
  themeMode = 'dark',
  onClose,
  triggerToast,
}) => {
  const [notified, setNotified] = useState(false);

  const handleNotifyMe = () => {
    setNotified(true);
    triggerToast("You'll be notified as soon as conversion quality updates are available!");
  };

  const isPdfToWord = toolType === 'pdf_to_word';
  const isDark = themeMode !== 'light';

  return (
    <div className={`fixed inset-0 z-50 backdrop-blur-2xl flex flex-col justify-between overflow-y-auto p-4 sm:p-6 animate-fade-in ${
      isDark ? 'bg-slate-950/95 text-white' : 'bg-slate-900/60 text-slate-900'
    }`}>
      {/* Header Bar */}
      <div className={`max-w-2xl w-full mx-auto flex items-center justify-between border-b pb-3 mb-4 ${
        isDark ? 'border-slate-800/80' : 'border-slate-200'
      }`}>
        <div className="flex items-center space-x-3">
          <button
            onClick={onClose}
            className={`p-2 rounded-2xl border active:scale-95 transition-all flex items-center space-x-1 cursor-pointer ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
            <span className="text-xs font-bold pr-1">Back</span>
          </button>
          <div className="flex items-center space-x-2.5">
            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center text-white shadow-md ${
              isPdfToWord
                ? 'bg-gradient-to-tr from-rose-600 to-pink-500'
                : 'bg-gradient-to-tr from-blue-600 to-indigo-600'
            }`}>
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className={`text-base font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{toolTitle}</h2>
              <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Document Conversion Tool</p>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className={`p-2 rounded-2xl border active:scale-95 transition-all cursor-pointer ${
            isDark
              ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'
          }`}
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="max-w-xl w-full mx-auto my-auto py-6 space-y-8 text-center">
        {/* Modern Document Conversion Illustration */}
        <div className="relative p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-slate-900 via-slate-900/90 to-slate-950 border border-pink-500/20 shadow-2xl shadow-pink-500/10 overflow-hidden group">
          {/* Ambient Background Glows */}
          <div className="absolute -top-12 -left-12 w-40 h-40 bg-pink-500/15 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-12 -right-12 w-40 h-40 bg-purple-600/20 rounded-full blur-3xl pointer-events-none"></div>

          {/* Under Enhancement Badge */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-pink-500/10 border border-pink-500/30 text-pink-300 text-xs font-extrabold tracking-wide uppercase mb-6 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-pink-400 animate-ping"></span>
            <Sparkles className="w-3.5 h-3.5 text-pink-400" />
            <span>Under Active Development</span>
          </div>

          {/* Document Transformation Art Illustration */}
          <div className="flex items-center justify-center space-x-3 sm:space-x-6 my-4">
            {/* Source Doc Card */}
            <div className="relative flex flex-col items-center p-4 sm:p-5 rounded-2xl bg-slate-950/90 border border-slate-800 shadow-xl group-hover:border-pink-500/30 transition-all duration-300 transform group-hover:-translate-y-1">
              <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-2 shadow-lg ${
                isPdfToWord
                  ? 'bg-gradient-to-tr from-rose-600 to-pink-500 text-white shadow-rose-500/20'
                  : 'bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-blue-500/20'
              }`}>
                <FileText className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <span className="font-mono text-xs font-black text-white">{isPdfToWord ? 'PDF' : 'DOCX'}</span>
              <span className="text-[10px] text-slate-400 font-medium">Original</span>
            </div>

            {/* Conversion Connector Line with Pulsing Engine */}
            <div className="flex flex-col items-center space-y-2">
              <div className="flex items-center space-x-1 sm:space-x-2">
                <div className="w-6 sm:w-10 h-0.5 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full animate-pulse"></div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-slate-900 border border-pink-500/40 p-1 flex items-center justify-center shadow-lg shadow-pink-500/20 relative">
                  <UnitroPinkULogo className="w-6 h-6 sm:w-7 sm:h-7" />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-pink-500 rounded-full border-2 border-slate-900 animate-pulse"></div>
                </div>
                <div className="w-6 sm:w-10 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full animate-pulse"></div>
              </div>
              <span className="text-[10px] font-mono text-pink-300 font-bold tracking-wider flex items-center space-x-1">
                <Cpu className="w-3 h-3 text-pink-400" />
                <span>Next-Gen Engine</span>
              </span>
            </div>

            {/* Target Doc Card */}
            <div className="relative flex flex-col items-center p-4 sm:p-5 rounded-2xl bg-slate-950/90 border border-slate-800 shadow-xl group-hover:border-purple-500/30 transition-all duration-300 transform group-hover:-translate-y-1">
              <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-2 shadow-lg ${
                isPdfToWord
                  ? 'bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-blue-500/20'
                  : 'bg-gradient-to-tr from-rose-600 to-pink-500 text-white shadow-rose-500/20'
              }`}>
                <FileCode2 className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <span className="font-mono text-xs font-black text-white">{isPdfToWord ? 'DOCX' : 'PDF'}</span>
              <span className="text-[10px] text-slate-400 font-medium">Faithful Copy</span>
            </div>
          </div>
        </div>

        {/* Text Content */}
        <div className="space-y-3 px-2">
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            We're Improving Conversion Quality
          </h1>
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md mx-auto space-y-2">
            <p>
              We're currently enhancing our conversion engine to provide accurate document formatting, layout preservation, and better compatibility.
            </p>
            <p className="text-slate-400 font-medium">
              This feature will be available in a future update.
            </p>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 max-w-md mx-auto">
          <button
            onClick={handleNotifyMe}
            disabled={notified}
            className={`w-full sm:w-auto flex-1 px-6 py-3.5 rounded-2xl font-extrabold text-xs flex items-center justify-center space-x-2 transition-all shadow-xl ${
              notified
                ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-default'
                : 'bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 text-white active:scale-95 hover:opacity-95 shadow-pink-500/25'
            }`}
          >
            {notified ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Notified (Preference Saved)</span>
              </>
            ) : (
              <>
                <Bell className="w-4 h-4 text-white" />
                <span>Notify Me (Coming Soon)</span>
              </>
            )}
          </button>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs hover:text-white hover:border-slate-700 active:scale-95 transition-all flex items-center justify-center space-x-1.5"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="max-w-2xl w-full mx-auto border-t border-slate-800/80 pt-3 mt-4 flex items-center justify-between text-[11px] text-slate-500 font-mono">
        <span>UNITRO File Workspace</span>
        <span className="flex items-center space-x-1">
          <Clock className="w-3 h-3 text-pink-400" />
          <span>v2.4 Engine Enhancement</span>
        </span>
      </div>
    </div>
  );
};

export const UnderDevelopmentView = UnderDevelopmentConverterScreen;
