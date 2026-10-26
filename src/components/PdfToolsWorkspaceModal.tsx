import React from 'react';
import {
  X,
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  FileType,
  Layers,
  Scissors,
  ListOrdered,
} from 'lucide-react';

interface PdfToolsWorkspaceModalProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onOpenTool: (toolId: 'img_pdf' | 'pdf_word' | 'word_pdf' | 'pdf_merge' | 'pdf_split' | 'pdf_numbers') => void;
  triggerToast?: (msg: string) => void;
}

export const PdfToolsWorkspaceModal: React.FC<PdfToolsWorkspaceModalProps> = ({
  themeMode = 'dark',
  onClose,
  onOpenTool,
  triggerToast,
}) => {
  const pdfToolsList = [
    {
      id: 'img_pdf' as const,
      title: 'Image → PDF',
      subtitle: 'JPG/PNG to PDF document',
      color: 'from-pink-600 to-rose-600',
      textColor: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      icon: ImageIcon,
    },
    {
      id: 'pdf_word' as const,
      title: 'PDF → Word',
      subtitle: 'Extract text to .docx',
      color: 'from-blue-600 to-cyan-600',
      textColor: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/30',
      icon: FileText,
    },
    {
      id: 'word_pdf' as const,
      title: 'Word → PDF',
      subtitle: 'Convert .docx to PDF',
      color: 'from-indigo-600 to-purple-600',
      textColor: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      icon: FileType,
    },
    {
      id: 'pdf_merge' as const,
      title: 'Merge PDF',
      subtitle: 'Combine multiple PDFs',
      color: 'from-purple-600 to-pink-600',
      textColor: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/30',
      icon: Layers,
    },
    {
      id: 'pdf_split' as const,
      title: 'Split PDF',
      subtitle: 'Extract or separate pages',
      color: 'from-rose-600 to-orange-600',
      textColor: 'text-rose-400',
      bgColor: 'bg-rose-500/10 border-rose-500/30',
      icon: Scissors,
    },
    {
      id: 'pdf_numbers' as const,
      title: 'Add Page Numbers',
      subtitle: 'Number PDF pages cleanly',
      color: 'from-indigo-600 to-purple-600',
      textColor: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      icon: ListOrdered,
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
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center text-white shadow-md">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-extrabold text-base tracking-wide ${themeMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  PDF Tools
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

        {/* Clean 2-Column Grid */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          {pdfToolsList.map((tool) => {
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
                    ? 'bg-slate-950/80 border-slate-800 hover:border-purple-500/50 hover:bg-slate-900/90'
                    : 'bg-white border-slate-200 hover:border-purple-400 hover:shadow-lg'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <div className={`w-9 h-9 rounded-xl ${tool.bgColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
                    <IconComp className={`w-4 h-4 ${tool.textColor}`} />
                  </div>
                  <div className="min-w-0">
                    <h5 className={`font-extrabold text-xs sm:text-sm transition-colors truncate ${
                      themeMode === 'dark' ? 'text-white group-hover:text-purple-300' : 'text-slate-900 group-hover:text-purple-600'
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

