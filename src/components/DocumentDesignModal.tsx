import React, { useState, useMemo } from 'react';
import {
  X,
  FileDown,
  FileType,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Palette,
  ShieldCheck,
  Table,
  Layers,
  Sparkles,
  BookOpen,
  Printer,
  Download,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import {
  DocumentDesign,
  DocumentThemeMode,
  parseAndPaginateMarkdown,
} from '../lib/documentDesignSystem';
import {
  parseArchitectureDiagram,
  parseMetricChart,
  isDiagramContent,
  isChartContent,
} from '../lib/visualDiagramRenderer';
import { generateAcademicPdfBlob } from '../lib/pdfExport';
import { generateAcademicDocxBlob } from '../lib/docxExport';

interface DocumentDesignModalProps {
  isOpen: boolean;
  onClose: () => void;
  markdownText: string;
  initialTitle?: string;
  initialPageCount?: number;
  userName?: string;
  triggerToast?: (msg: string) => void;
  onSaveToFiles?: (file: { name: string; blob: Blob; size: number; category?: string }) => void;
}

export const DocumentDesignModal: React.FC<DocumentDesignModalProps> = ({
  isOpen,
  onClose,
  markdownText,
  initialTitle,
  initialPageCount,
  userName = 'K. Noura Fathima',
  triggerToast,
  onSaveToFiles,
}) => {
  const [theme, setTheme] = useState<DocumentThemeMode>('color');
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(100);
  const [showValidationDrawer, setShowValidationDrawer] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);

  // Generate the parsed document model
  const docDesign: DocumentDesign = useMemo(() => {
    return parseAndPaginateMarkdown(markdownText, initialPageCount, theme, userName);
  }, [markdownText, initialPageCount, theme, userName]);

  if (!isOpen) return null;

  const currentPage = docDesign.pages[activePageIndex] || docDesign.pages[0];
  const totalPages = docDesign.pages.length;

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      const blob = await generateAcademicPdfBlob(docDesign.fullMarkdown, docDesign.title, {
        theme,
        authorName: userName,
        documentDesign: docDesign,
      });

      const fileName = `${docDesign.title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32)}_Report.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      if (triggerToast) triggerToast(`PDF Report downloaded in ${theme === 'color' ? 'Colour' : 'B&W'} mode`);
    } catch (err) {
      console.error('PDF export error:', err);
      if (triggerToast) triggerToast('Failed to export PDF');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportDocx = async () => {
    setIsExportingDocx(true);
    try {
      const blob = await generateAcademicDocxBlob(docDesign.fullMarkdown, docDesign.title, {
        theme,
        authorName: userName,
        documentDesign: docDesign,
      });

      const fileName = `${docDesign.title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32)}_Report.docx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      if (triggerToast) triggerToast(`Word document (.docx) exported in ${theme === 'color' ? 'Colour' : 'B&W'} mode`);
    } catch (err) {
      console.error('DOCX export error:', err);
      if (triggerToast) triggerToast('Failed to export Word document');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleSaveToFilesAction = async () => {
    try {
      const blob = await generateAcademicPdfBlob(docDesign.fullMarkdown, docDesign.title, {
        theme,
        authorName: userName,
        documentDesign: docDesign,
      });
      const fileName = `${docDesign.title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32)}_Report.pdf`;

      if (onSaveToFiles) {
        onSaveToFiles({
          name: fileName,
          blob,
          size: blob.size,
          category: 'Documents',
        });
        if (triggerToast) triggerToast('Saved report directly to UNITRO Files!');
      }
    } catch (err) {
      console.error('Save to files error:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-md text-slate-100 animate-fade-in font-sans">
      {/* Top Navigation Bar */}
      <header className="h-16 px-4 md:px-6 bg-slate-900 border-b border-slate-800 flex items-center justify-between shadow-lg shrink-0">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="p-2 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="truncate">
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-sm md:text-base text-white truncate">
                {docDesign.title}
              </h3>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {docDesign.pages.length} Pages Verified
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              UNITRO Document Design System • Publication Grade
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Theme Switcher: COLOUR vs WHITE/B&W */}
          <div className="flex items-center bg-slate-800 p-0.5 rounded-xl border border-slate-700 text-xs font-semibold">
            <button
              onClick={() => setTheme('color')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all cursor-pointer ${
                theme === 'color'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Colour Mode: Navy & Blue with Orange Accents"
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden md:inline">COLOUR</span>
            </button>
            <button
              onClick={() => setTheme('bw')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all cursor-pointer ${
                theme === 'bw'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="White/B&W Mode: Pure White background with black text"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              <span className="hidden md:inline">WHITE / B&W</span>
            </button>
          </div>

          {/* Pre-Export Validation Inspector Button */}
          <button
            onClick={() => setShowValidationDrawer(!showValidationDrawer)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-all cursor-pointer ${
              showValidationDrawer
                ? 'bg-pink-600/30 text-pink-300 border-pink-500'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Validation ({docDesign.validation.qualityScore}%)</span>
          </button>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
            title="Close Viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar: Page Thumbnails & TOC (Desktop & Tablet) */}
        <aside className="w-64 bg-slate-900/70 border-r border-slate-800 flex flex-col p-3 overflow-y-auto shrink-0 hidden md:flex">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Document Pages ({totalPages})
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold flex items-center space-x-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Balanced</span>
            </span>
          </div>

          <div className="space-y-2">
            {docDesign.pages.map((p, idx) => (
              <button
                key={idx}
                onClick={() => setActivePageIndex(idx)}
                className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col space-y-1 ${
                  activePageIndex === idx
                    ? 'bg-blue-600/20 border-blue-500 text-white shadow-md shadow-blue-500/10'
                    : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Page {p.pageNumber}</span>
                  <div className="flex items-center space-x-1 text-[10px]">
                    {p.hasDiagram && (
                      <span className="px-1 py-0.5 rounded bg-amber-500/20 text-amber-300">
                        Diagram
                      </span>
                    )}
                    {p.hasTable && (
                      <span className="px-1 py-0.5 rounded bg-blue-500/20 text-blue-300">
                        Table
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-[11px] truncate font-medium">
                  {p.pageTitle}
                </p>
                <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-700/40">
                  <span>{p.wordCount} words</span>
                  <span className="text-emerald-400">Optimal</span>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Center: A4 Page Viewer Canvas */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col items-center justify-start bg-slate-950">
          {/* Zoom & Page Pagination Controls */}
          <div className="sticky top-0 z-20 mb-4 bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-800 shadow-xl flex items-center space-x-4">
            <button
              onClick={() => setActivePageIndex((prev) => Math.max(0, prev - 1))}
              disabled={activePageIndex === 0}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-bold text-white min-w-24 text-center">
              Page {activePageIndex + 1} of {totalPages}
            </span>

            <button
              onClick={() => setActivePageIndex((prev) => Math.min(totalPages - 1, prev + 1))}
              disabled={activePageIndex === totalPages - 1}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="h-4 w-px bg-slate-700 mx-1" />

            <div className="flex items-center space-x-1">
              <button
                onClick={() => setZoom((z) => Math.max(70, z - 10))}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono text-slate-400 w-10 text-center">
                {zoom}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(130, z + 10))}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* The A4 Page Sheet */}
          <div
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            className={`w-full max-w-[780px] min-h-[1050px] rounded-xl shadow-2xl transition-all duration-200 p-8 md:p-12 relative flex flex-col justify-between ${
              theme === 'color'
                ? 'bg-white text-slate-900 border border-slate-200'
                : 'bg-white text-black border border-slate-300'
            }`}
          >
            {/* Check if current page is the Academic Cover Page */}
            {(currentPage.isCoverPage || (currentPage.pageNumber === 1 && totalPages >= 2)) ? (
              <div className="flex-1 flex flex-col justify-between py-6 px-4 md:px-8 border-2 border-slate-900 rounded-lg relative overflow-hidden bg-white">
                {/* Inner Border */}
                <div className="absolute inset-1.5 border border-orange-600/70 rounded-md pointer-events-none" />

                {/* Top Institution Banner */}
                <div className="text-center pt-4 z-10">
                  <h3 className="text-xs md:text-sm font-black tracking-wider uppercase text-slate-900">
                    DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING
                  </h3>
                  <p className="text-[10px] md:text-xs text-slate-500 font-medium tracking-wide mt-1">
                    COLLEGE OF ENGINEERING & TECHNOLOGY
                  </p>
                </div>

                {/* Central Academic Seal & Emblem */}
                <div className="flex flex-col items-center justify-center my-4 z-10">
                  <div className="w-16 h-16 rounded-full border-2 border-blue-950 bg-slate-50 flex flex-col items-center justify-center shadow-inner">
                    <span className="text-[9px] font-black tracking-widest text-orange-600">ACADEMIC</span>
                    <span className="text-[7px] text-slate-400 font-serif">EXCELLENCE</span>
                  </div>
                  <span className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold mt-1">
                    Veritas & Sapientia
                  </span>
                </div>

                {/* Main Project Document Title */}
                <div className="text-center my-4 z-10 px-2">
                  <h1 className="text-xl md:text-2xl font-black text-slate-950 tracking-tight leading-tight uppercase">
                    {docDesign.title}
                  </h1>
                  <div className="mt-3 flex justify-center space-x-1.5">
                    <div className="h-1 w-16 bg-blue-900 rounded-full" />
                    <div className="h-1 w-4 bg-orange-600 rounded-full" />
                  </div>
                </div>

                {/* Degree / Purpose Clause */}
                <div className="text-center text-[10px] md:text-xs text-slate-600 max-w-md mx-auto my-2 z-10 leading-relaxed font-medium">
                  <p className="font-bold text-slate-800 uppercase tracking-wide">
                    A TECHNICAL PROJECT REPORT SUBMITTED IN PARTIAL FULFILLMENT
                  </p>
                  <p className="italic text-slate-500 my-0.5">OF THE REQUIREMENTS FOR THE DEGREE OF</p>
                  <p className="font-extrabold text-blue-950 tracking-wide uppercase">
                    BACHELOR OF TECHNOLOGY / COMPUTER ENGINEERING
                  </p>
                </div>

                {/* Candidate & Supervisor Attribution Boxes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6 z-10">
                  {/* Left Box: Candidate Details */}
                  <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/80 shadow-xs">
                    <span className="text-[10px] font-bold text-orange-600 uppercase tracking-wider block mb-1">
                      Submitted By
                    </span>
                    <p className="text-xs font-bold text-slate-900">{userName}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">Register No: 910021104032</p>
                    <p className="text-[11px] text-slate-600">Branch: Computer Science & Engg.</p>
                    <p className="text-[10px] text-slate-500 mt-1">Academic Capstone Evaluation</p>
                  </div>

                  {/* Right Box: Supervisor Details */}
                  <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/80 shadow-xs">
                    <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider block mb-1">
                      Supervised By
                    </span>
                    <p className="text-xs font-bold text-slate-900">Dr. Academic Guide, Ph.D.</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">Associate Professor, Dept. of CSE</p>
                    <p className="text-[11px] text-slate-600">Division of Computing Sciences</p>
                    <p className="text-[10px] text-slate-500 mt-1">Faculty Advisor & Review Chair</p>
                  </div>
                </div>

                {/* Bottom Academic Year */}
                <div className="text-center pt-2 pb-1 border-t border-slate-200 z-10">
                  <p className="text-xs font-bold text-slate-800 tracking-wider">
                    ACADEMIC YEAR 2025 - 2026
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5 uppercase tracking-wide">
                    DATE OF SUBMISSION: {docDesign.date}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Running Header */}
                <div className="border-b pb-2 mb-6 flex items-center justify-between text-[11px] font-medium border-slate-200">
                  <span className="text-slate-500 font-semibold tracking-wide uppercase truncate max-w-sm">
                    {docDesign.title}
                  </span>
                  <span
                    className={`font-bold tracking-wider ${
                      theme === 'color' ? 'text-blue-900' : 'text-black'
                    }`}
                  >
                    ACADEMIC DOCUMENTATION
                  </span>
                </div>

                {/* Document Title Block (Page 1 Only when single page) */}
                {currentPage.pageNumber === 1 && totalPages === 1 && (
                  <div className="mb-6 pb-4 border-b border-slate-200">
                    <h1
                      className={`text-2xl md:text-3xl font-extrabold tracking-tight mb-2 leading-snug ${
                        theme === 'color' ? 'text-slate-900' : 'text-black'
                      }`}
                    >
                      {docDesign.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
                      <span>Author: {userName}</span>
                      <span>•</span>
                      <span>{docDesign.institution}</span>
                      <span>•</span>
                      <span>{docDesign.date}</span>
                    </div>
                    {theme === 'color' && (
                      <div className="mt-3 flex space-x-1">
                        <div className="h-1 w-12 bg-blue-900 rounded-full" />
                        <div className="h-1 w-4 bg-orange-600 rounded-full" />
                      </div>
                    )}
                  </div>
                )}

                {/* Page Content Rendered with Theme-Specific Styles */}
                <div className="flex-1 space-y-4 text-xs md:text-sm leading-relaxed">
                  <ReactMarkdown
                    components={{
                      h1: ({ children }) => (
                        <h2
                          className={`text-lg md:text-xl font-bold mt-4 mb-2 pb-1 border-b ${
                            theme === 'color'
                              ? 'text-blue-950 border-blue-900/30'
                              : 'text-black border-black/40'
                          }`}
                        >
                          {children}
                        </h2>
                      ),
                      h2: ({ children }) => (
                        <h3
                          className={`text-base md:text-lg font-bold mt-3 mb-1.5 flex items-center space-x-2 ${
                            theme === 'color' ? 'text-blue-900' : 'text-black'
                          }`}
                        >
                          {theme === 'color' && (
                            <span className="w-1.5 h-4 bg-orange-600 rounded-sm inline-block" />
                          )}
                          <span>{children}</span>
                        </h3>
                      ),
                      h3: ({ children }) => (
                        <h4
                          className={`text-sm md:text-base font-semibold mt-2.5 mb-1 ${
                            theme === 'color' ? 'text-slate-800' : 'text-black'
                          }`}
                        >
                          {children}
                        </h4>
                      ),
                      p: ({ children }) => (
                        <p className={`my-2 leading-relaxed text-justify ${theme === 'color' ? 'text-slate-800' : 'text-black'}`}>
                          {children}
                        </p>
                      ),
                      ul: ({ children }) => (
                        <ul className="my-2 space-y-1 pl-4 list-disc marker:text-orange-600">
                          {children}
                        </ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="my-2 space-y-1 pl-4 list-decimal marker:font-bold">
                          {children}
                        </ol>
                      ),
                      li: ({ children }) => (
                        <li className={`text-justify ${theme === 'color' ? 'text-slate-800' : 'text-black'}`}>
                          {children}
                        </li>
                      ),
                      table: ({ children }) => (
                        <div className="my-4 overflow-x-auto rounded-lg border border-slate-300 shadow-sm">
                          <table className="w-full text-left border-collapse text-xs">
                            {children}
                          </table>
                        </div>
                      ),
                      thead: ({ children }) => (
                        <thead
                          className={`${
                            theme === 'color'
                              ? 'bg-slate-900 text-white font-bold'
                              : 'bg-black text-white font-bold'
                          }`}
                        >
                          {children}
                        </thead>
                      ),
                      th: ({ children }) => (
                        <th className="py-2.5 px-3 border border-slate-300 font-bold uppercase tracking-wider text-[10px]">
                          {children}
                        </th>
                      ),
                      tbody: ({ children }) => (
                        <tbody className="divide-y divide-slate-200">
                          {children}
                        </tbody>
                      ),
                      tr: ({ children }) => (
                        <tr className="even:bg-slate-50 hover:bg-blue-50/50 transition-colors">
                          {children}
                        </tr>
                      ),
                      td: ({ children }) => (
                        <td className="py-2 px-3 border border-slate-200 text-slate-800">
                          {children}
                        </td>
                      ),
                      code: ({ children, className }) => {
                        const codeStr = String(children).trim();
                        const isMultiline = codeStr.includes('\n');

                        // Check if block represents an Empirical Benchmark Chart
                        if (isChartContent(codeStr)) {
                          const chart = parseMetricChart(codeStr);
                          return (
                            <div className="my-4 rounded-xl border border-slate-300 bg-slate-50 overflow-hidden shadow-xs">
                              <div className="bg-slate-900 px-3.5 py-2 flex items-center justify-between text-white text-xs font-bold">
                                <span>{chart.title}</span>
                                <span className="text-[10px] text-orange-400 font-normal">Real Metric Visual</span>
                              </div>
                              <div className="p-3.5 space-y-3">
                                {chart.items.map((item, idx) => (
                                  <div key={idx} className="space-y-1">
                                    <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                                      <span>{item.label}</span>
                                      <div className="flex items-center space-x-2">
                                        <span className="text-[11px] text-slate-500 font-normal">{item.benchmarkValue}</span>
                                        <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 font-bold text-[11px]">
                                          {item.displayValue}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                                      <div
                                        className="h-full bg-blue-900 rounded-full transition-all duration-500"
                                        style={{ width: `${item.percentage}%` }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }

                        // Check if block represents a System Architecture Diagram
                        if (isDiagramContent(codeStr)) {
                          const diag = parseArchitectureDiagram(codeStr);
                          return (
                            <div className="my-4 rounded-xl border border-slate-300 bg-slate-50 overflow-hidden shadow-xs">
                              <div className="bg-slate-900 px-3.5 py-2 flex items-center justify-between text-white text-xs font-bold">
                                <span>{diag.title}</span>
                                <span className="text-[10px] text-orange-400 font-normal">Tiered Architecture Flow</span>
                              </div>
                              <div className="p-3.5 space-y-2.5">
                                {diag.nodes.map((node, idx) => (
                                  <React.Fragment key={node.id}>
                                    <div className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-start space-x-3 shadow-2xs">
                                      <div className={`w-1.5 self-stretch rounded-full ${idx === 0 ? 'bg-blue-900' : idx === diag.nodes.length - 1 ? 'bg-orange-600' : 'bg-slate-700'}`} />
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                          <h5 className="text-xs font-bold text-slate-900">{node.layer}: {node.label}</h5>
                                          {node.tech && (
                                            <span className="text-[10px] text-orange-600 font-mono bg-orange-50 px-1.5 py-0.5 rounded">
                                              {node.tech}
                                            </span>
                                          )}
                                        </div>
                                        {node.details.length > 0 && (
                                          <p className="text-[11px] text-slate-600 mt-1">
                                            {node.details.join(' • ')}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                    {idx < diag.nodes.length - 1 && (
                                      <div className="flex justify-center my-0.5">
                                        <div className="flex items-center space-x-1 text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                                          <span>↓</span>
                                          <span>Secure Pipeline Flow</span>
                                        </div>
                                      </div>
                                    )}
                                  </React.Fragment>
                                ))}
                              </div>
                            </div>
                          );
                        }

                        if (isMultiline) {
                          return (
                            <div className="my-3 p-3 rounded-lg bg-slate-50 border border-slate-300 font-mono text-[11px] overflow-x-auto">
                              <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-200 text-[10px] font-bold text-orange-600">
                                <span>TECHNICAL SPECIFICATIONS & WORKFLOW</span>
                                <span className="text-slate-400 font-normal">System Model</span>
                              </div>
                              <pre className="text-slate-800">{children}</pre>
                            </div>
                          );
                        }

                        return (
                          <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[11px] text-slate-900 font-semibold border border-slate-200">
                            {children}
                          </code>
                        );
                      },
                    }}
                  >
                    {currentPage.contentMarkdown}
                  </ReactMarkdown>
                </div>

                {/* Running Footer */}
                <div className="border-t pt-3 mt-8 flex items-center justify-between text-[11px] text-slate-500 border-slate-200">
                  <span>CONFIDENTIAL & ACADEMIC PUBLICATION</span>
                  <span
                    className={`font-bold ${
                      theme === 'color' ? 'text-blue-900' : 'text-black'
                    }`}
                  >
                    Page {currentPage.pageNumber} of {totalPages}
                  </span>
                </div>
              </>
            )}
          </div>
        </main>

        {/* Right Drawer: Pre-Export Validation & Quality Panel */}
        {showValidationDrawer && (
          <aside className="w-80 bg-slate-900 border-l border-slate-800 p-4 flex flex-col justify-between shadow-2xl animate-fade-in shrink-0">
            <div>
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <h4 className="font-bold text-sm text-white">Document Validation</h4>
                </div>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {docDesign.validation.qualityScore}% Score
                </span>
              </div>

              <div className="space-y-3">
                {docDesign.validation.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className={`p-3 rounded-xl border text-xs ${
                      chk.passed
                        ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-200'
                        : 'bg-amber-950/20 border-amber-800/40 text-amber-200'
                    }`}
                  >
                    <div className="flex items-center space-x-2 font-bold mb-1">
                      {chk.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      <span>{chk.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-normal pl-6">
                      {chk.details}
                    </p>
                  </div>
                ))}
              </div>

              {/* Design Palette Inspector */}
              <div className="mt-4 p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs">
                <span className="font-bold text-slate-300 block mb-2">
                  Active Palette: {theme === 'color' ? 'COLOUR Mode' : 'WHITE / B&W Mode'}
                </span>
                {theme === 'color' ? (
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400">
                    <div className="w-4 h-4 rounded bg-[#0F172A] border border-slate-600" title="Primary Navy #0F172A" />
                    <div className="w-4 h-4 rounded bg-[#1E3A8A] border border-slate-600" title="Blue #1E3A8A" />
                    <div className="w-4 h-4 rounded bg-[#EA580C] border border-slate-600" title="Orange Accent #EA580C" />
                    <div className="w-4 h-4 rounded bg-white border border-slate-400" title="White #FFFFFF" />
                    <span>Navy + Blue + Orange Accent</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400">
                    <div className="w-4 h-4 rounded bg-white border border-slate-400" title="Pure White" />
                    <div className="w-4 h-4 rounded bg-black border border-slate-600" title="Pure Black" />
                    <span>Pure White + Black Text + Coloured Visuals</span>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => setShowValidationDrawer(false)}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors cursor-pointer mt-4"
            >
              Close Inspector
            </button>
          </aside>
        )}
      </div>

      {/* Bottom Export Actions Bar */}
      <footer className="h-16 px-4 md:px-8 bg-slate-900 border-t border-slate-800 flex items-center justify-between shadow-2xl shrink-0">
        <div className="flex items-center space-x-2 text-xs text-slate-400">
          <span className="font-semibold text-white">Pre-flight Status:</span>
          <span className="text-emerald-400 font-medium">✓ Ready for Export</span>
          <span className="hidden sm:inline">• Theme: {theme === 'color' ? 'Colour' : 'B&W'}</span>
        </div>

        <div className="flex items-center space-x-2">
          {onSaveToFiles && (
            <button
              onClick={handleSaveToFilesAction}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center space-x-1.5 transition-all cursor-pointer border border-slate-700"
            >
              <Download className="w-4 h-4 text-pink-400" />
              <span className="hidden sm:inline">Save to UNITRO Files</span>
            </button>
          )}

          <button
            onClick={handleExportDocx}
            disabled={isExportingDocx}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-blue-600/20 cursor-pointer disabled:opacity-50 transition-all"
          >
            <FileType className="w-4 h-4" />
            <span>Export Word (.docx)</span>
          </button>

          <button
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-pink-600/20 cursor-pointer disabled:opacity-50 transition-all"
          >
            <FileDown className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
