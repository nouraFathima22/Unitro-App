import React from 'react';
import {
  X,
  ArrowLeft,
  Zap,
  Image as ImageIcon,
  Music,
} from 'lucide-react';

interface CompressWorkspaceModalProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onOpenTool: (toolId: 'pdf_compress' | 'img_compress' | 'audio_compress') => void;
  triggerToast?: (msg: string) => void;
}

export const CompressWorkspaceModal: React.FC<CompressWorkspaceModalProps> = ({
  themeMode = 'dark',
  onClose,
  onOpenTool,
  triggerToast,
}) => {
  const compressTools = [
    {
      id: 'pdf_compress' as const,
      title: 'Compress PDF',
      subtitle: 'Shrink PDF file size',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      hoverBorder: 'hover:border-pink-500/50',
      hoverText: 'group-hover:text-pink-300',
      icon: Zap,
    },
    {
      id: 'img_compress' as const,
      title: 'Compress Image',
      subtitle: 'Optimize JPG & PNG size',
      textColor: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/30',
      hoverBorder: 'hover:border-purple-500/50',
      hoverText: 'group-hover:text-purple-300',
      icon: ImageIcon,
    },
    {
      id: 'audio_compress' as const,
      title: 'Compress Audio',
      subtitle: 'Optimize MP3, WAV & AAC',
      textColor: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
      hoverBorder: 'hover:border-amber-500/50',
      hoverText: 'group-hover:text-amber-300',
      icon: Music,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div className={`border rounded-3xl max-w-xl w-full p-4 sm:p-6 space-y-4 shadow-2xl relative my-auto ${
        themeMode === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        {/* Header Bar */}
        <div className={`flex items-center justify-between border-b pb-3.5 ${themeMode === 'dark' ? 'border-slate-800/80' : 'border-slate-100'}`}>
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className={`p-2 rounded-2xl transition-colors cursor-pointer ${
                themeMode === 'dark' ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-pink-600 to-purple-600 flex items-center justify-center text-white shadow-md">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-extrabold text-base tracking-wide ${themeMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  Compressor
                </h3>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-2xl transition-colors cursor-pointer ${
              themeMode === 'dark' ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Tools Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {compressTools.map((tool) => {
            const IconComp = tool.icon;
            return (
              <div
                key={tool.id}
                onClick={() => {
                  onOpenTool(tool.id);
                  if (triggerToast) triggerToast(`Opening ${tool.title}...`);
                }}
                className={`group p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 shadow-md active:scale-98 ${
                  themeMode === 'dark'
                    ? `bg-slate-950/80 border-slate-800 ${tool.hoverBorder} hover:bg-slate-900/90`
                    : 'bg-white border-slate-200 hover:border-pink-400 hover:shadow-lg'
                }`}
              >
                <div className="flex items-center space-x-2.5 sm:flex-col sm:items-start sm:space-x-0 sm:space-y-2.5">
                  <div className={`w-9 h-9 rounded-xl ${tool.bgColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
                    <IconComp className={`w-4 h-4 ${tool.textColor}`} />
                  </div>
                  <div className="min-w-0">
                    <h5 className={`font-extrabold text-xs sm:text-sm transition-colors truncate ${
                      themeMode === 'dark' ? `text-white ${tool.hoverText}` : 'text-slate-900 group-hover:text-pink-600'
                    }`}>
                      {tool.title}
                    </h5>
                    <p className={`text-[10px] truncate ${themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                      {tool.subtitle}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

