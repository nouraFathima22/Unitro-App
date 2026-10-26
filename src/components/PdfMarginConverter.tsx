import React, { useState, useRef } from 'react';
import {
  X,
  FileText,
  Upload,
  ArrowLeft,
  Info,
  Share2,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Download,
  Sliders,
  Sparkles,
  Zap,
  Edit3,
  Clock,
  HardDrive,
  Layers,
  Palette,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Check,
  LayoutGrid,
  ShieldCheck,
  Folder,
  FileCheck
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import {
  PdfMarginService,
  InspectedMarginPdf,
  PageMarginOption,
  BorderThicknessPreset,
  MarginTargetScope,
  MarginColorOption,
  AVAILABLE_MARGIN_COLORS,
  MarginResultSummary,
  BorderSidesConfig,
} from '../services/pdfMarginService';
import { UnitroPinkULogo } from './UnitroPinkULogo';

interface PdfMarginConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onPdfGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const PdfMarginConverter: React.FC<PdfMarginConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onPdfGenerated,
  triggerToast,
}) => {
  const isDark = themeMode !== 'light';
  // Step state: 1 = File Selection & Config/Preview, 2 = Generating Progress, 3 = Completion & Actions
  const [step, setStep] = useState<number>(1);

  // Loaded PDF metadata
  const [pdfData, setPdfData] = useState<InspectedMarginPdf | null>(null);

  // Preview Page index (1-indexed)
  const [previewPage, setPreviewPage] = useState<number>(1);

  // Four-side Border Configuration
  const [borderSides, setBorderSides] = useState<BorderSidesConfig>({
    top: true,
    bottom: true,
    left: true,
    right: true,
  });

  // Border Thickness Preset (0.5 pt, 2 pt, 5 pt)
  const [borderThickness, setBorderThickness] = useState<BorderThicknessPreset>('medium');

  // Page Margin Preset (0.5 cm, 1.0 cm, 1.5 cm, 2.0 cm)
  const [pageMargin, setPageMargin] = useState<PageMarginOption>('1.0 cm');

  // Border Color Option (Black or Dark Blue)
  const [selectedColor, setSelectedColor] = useState<MarginColorOption>(AVAILABLE_MARGIN_COLORS[0]);

  // Target Page Scope: All Pages, Selected Pages, Custom Page Range
  const [targetScope, setTargetScope] = useState<MarginTargetScope>('entire_pdf');

  // Input strings for selected pages / custom range
  const [selectedPagesInput, setSelectedPagesInput] = useState<string>('1, 2, 3');
  const [customRangeInput, setCustomRangeInput] = useState<string>('1-5, 10-15');

  // Generation Progress
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressStage, setProgressStage] = useState<string>('Reading PDF...');

  // Output Result Summary
  const [resultSummary, setResultSummary] = useState<MarginResultSummary | null>(null);

  // Rename modal state
  const [isRenameOpen, setIsRenameOpen] = useState<boolean>(false);
  const [renamedFileName, setRenamedFileName] = useState<string>('');

  // Error modal state
  const [errorModal, setErrorModal] = useState<{ title: string; message: string; type?: 'alert' | 'cancel' | 'filename' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Handle File Upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setErrorModal({
          title: 'Invalid File Type',
          message: 'Please select a valid PDF document (.pdf).',
          type: 'alert',
        });
        return;
      }
      try {
        const inspected = await PdfMarginService.inspectPdf(file);
        if (inspected.isPasswordProtected) {
          setErrorModal({
            title: 'Password Protected PDF',
            message: `"${inspected.fileName}" is password protected. Please unlock it before adding borders.`,
            type: 'alert',
          });
          return;
        }
        if (inspected.isCorrupted) {
          setErrorModal({
            title: 'Corrupted File',
            message: `"${inspected.fileName}" appears to be corrupted or invalid.`,
            type: 'alert',
          });
          return;
        }

        setPdfData(inspected);
        setPreviewPage(1);
        triggerToast(`Loaded "${inspected.fileName}" (${inspected.pageSizeFormatted})`);
      } catch (err: any) {
        setErrorModal({
          title: 'PDF Load Error',
          message: err.message || 'Error reading PDF file.',
          type: 'alert',
        });
      }
    }
  };

  // Handle Drag & Drop
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setErrorModal({
          title: 'Invalid File Type',
          message: 'Please drop a valid PDF document.',
          type: 'alert',
        });
        return;
      }
      try {
        const inspected = await PdfMarginService.inspectPdf(file);
        if (inspected.isPasswordProtected) {
          setErrorModal({
            title: 'Password Protected PDF',
            message: `"${inspected.fileName}" is password protected. Please unlock it before adding borders.`,
            type: 'alert',
          });
          return;
        }
        if (inspected.isCorrupted) {
          setErrorModal({
            title: 'Corrupted File',
            message: `"${inspected.fileName}" is corrupted or unreadable.`,
            type: 'alert',
          });
          return;
        }

        setPdfData(inspected);
        setPreviewPage(1);
        triggerToast(`Loaded "${inspected.fileName}" (${inspected.pageSizeFormatted})`);
      } catch (err: any) {
        setErrorModal({
          title: 'PDF Load Error',
          message: err.message || 'Error reading PDF file.',
          type: 'alert',
        });
      }
    }
  };

  // Execute Margin Generation
  const handleApplyMargin = async () => {
    if (!pdfData) {
      setErrorModal({
        title: 'No PDF Selected',
        message: 'Please select a PDF document first.',
        type: 'alert',
      });
      return;
    }

    if (!borderSides.top && !borderSides.bottom && !borderSides.left && !borderSides.right) {
      setErrorModal({
        title: 'No Border Sides Selected',
        message: 'Please enable at least one border side (Top, Bottom, Left, or Right).',
        type: 'alert',
      });
      return;
    }

    setIsGenerating(true);
    setStep(2);
    setProgressPercent(15);
    setProgressStage('Reading PDF...');

    try {
      const pageSelectionStr =
        targetScope === 'specific_pages'
          ? selectedPagesInput
          : targetScope === 'custom_range'
          ? customRangeInput
          : '';

      const summary = await PdfMarginService.applyMargins(
        pdfData,
        {
          scope: targetScope,
          pageMargin,
          thicknessPreset: borderThickness,
          selectedColor,
          sides: borderSides,
          pageSelectionStr,
        },
        (stage, percent) => {
          setProgressStage(stage);
          setProgressPercent(percent);
        }
      );

      // Save record to UNITRO Files/PDFs & Recent Files
      const newFileRecord: ConvertedPdfFile = {
        id: summary.id,
        name: summary.fileName,
        category: 'PDFs',
        size: summary.sizeFormatted,
        bytes: summary.sizeBytes,
        date: 'Just now',
        starred: false,
        pageCount: summary.pageCount,
        pdfUrl: summary.blobUrl,
        blob: summary.pdfBlob,
      };
      onPdfGenerated(newFileRecord);

      setResultSummary(summary);
      setRenamedFileName(summary.fileName);
      setIsGenerating(false);
      setStep(3);
      triggerToast(`Border applied! Saved to ${summary.savedPath}`);
    } catch (err: any) {
      console.error('Border application failed:', err);
      setErrorModal({
        title: 'Export Failed',
        message: err.message || 'Failed to apply border. Please check your page selection.',
        type: 'alert',
      });
      setIsGenerating(false);
      setStep(1);
    }
  };

  // Actions
  const handleExportPdf = () => {
    if (!resultSummary) return;
    try {
      const a = document.createElement('a');
      a.href = resultSummary.blobUrl;
      a.download = renamedFileName || resultSummary.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      triggerToast(`Exported ${renamedFileName || resultSummary.fileName}`);
    } catch (e) {
      setErrorModal({
        title: 'Export Error',
        message: 'Failed to download the generated PDF file.',
        type: 'alert',
      });
    }
  };

  const handleSharePdf = async () => {
    if (!resultSummary) return;
    const activeName = renamedFileName || resultSummary.fileName;

    if (navigator.share && resultSummary.pdfBlob) {
      try {
        const file = new File([resultSummary.pdfBlob], activeName, {
          type: 'application/pdf',
        });
        await navigator.share({
          files: [file],
          title: activeName,
          text: 'Bordered PDF generated with UNITRO PDF Border Tool',
        });
        triggerToast('Shared PDF document');
        return;
      } catch (e: any) {
        if (e?.name === 'AbortError') {
          setErrorModal({
            title: 'Share Cancelled',
            message: 'The share action was dismissed.',
            type: 'cancel',
          });
          return;
        }
      }
    }

    // Fallback export if Web Share is unavailable
    handleExportPdf();
  };

  const handleSaveRename = () => {
    const raw = renamedFileName.trim();
    if (!raw) {
      setErrorModal({
        title: 'Invalid Filename',
        message: 'Filename cannot be blank. Please enter a valid name.',
        type: 'filename',
      });
      return;
    }

    let nameWithExt = raw;
    if (!nameWithExt.toLowerCase().endsWith('.pdf')) {
      nameWithExt += '.pdf';
    }

    if (resultSummary && resultSummary.fileName === nameWithExt) {
      setErrorModal({
        title: 'Duplicate Name',
        message: 'The document already has this filename.',
        type: 'filename',
      });
      return;
    }

    setRenamedFileName(nameWithExt);
    if (resultSummary) {
      setResultSummary({ ...resultSummary, fileName: nameWithExt });
    }
    setIsRenameOpen(false);
    triggerToast(`Renamed file to "${nameWithExt}"`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fade-in">
      <div className={`border rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-5 shadow-2xl relative my-auto transition-colors ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-xl'
      }`}>
        {/* Top Header */}
        <div className={`flex items-center justify-between border-b pb-3.5 ${
          isDark ? 'border-slate-800' : 'border-slate-100'
        }`}>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-500 p-0.5 shadow-lg shadow-blue-950/30 flex items-center justify-center">
              <div className={`w-full h-full rounded-[14px] flex items-center justify-center ${
                isDark ? 'bg-slate-950' : 'bg-white'
              }`}>
                <Maximize2 className="w-5 h-5 text-blue-500" />
              </div>
            </div>

            <div>
              <h2 className="font-extrabold text-sm sm:text-base tracking-tight">PDF Border / Margin</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Add a clean border layer on top of pages without altering content
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-xl border active:scale-95 transition-all cursor-pointer ${
              isDark
                ? 'bg-slate-950 text-slate-400 hover:text-white border-slate-800'
                : 'bg-slate-100 text-slate-500 hover:text-slate-900 border-slate-200'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STEP 1: FILE SELECT & LIVE PREVIEW & CONFIG */}
        {step === 1 && (
          <div className="space-y-5">
            {!pdfData ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-3xl p-6 text-center space-y-4 transition-all cursor-pointer group ${
                  isDark
                    ? 'border-slate-800 bg-slate-950/60 hover:border-blue-500/50'
                    : 'border-slate-200 bg-slate-50 hover:border-blue-400'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mx-auto text-blue-500 group-hover:scale-110 transition-all">
                  <Maximize2 className="w-7 h-7" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold">Select PDF for Border Editing</h3>
                  <p className={`text-xs max-w-sm mx-auto ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Preserves original text, images, tables, alignment, page size, orientation, and quality.
                  </p>
                </div>

                <div className="flex items-center justify-center space-x-3 pt-1">
                  <label className="cursor-pointer px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white font-extrabold text-xs shadow-lg active:scale-95 transition-all">
                    <span>Browse PDF File</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            ) : (
              /* Loaded Document & Live Margin Preview Grid */
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Left Live Interactive Margin Preview Card */}
                <div className={`md:col-span-5 p-4 rounded-3xl border flex flex-col items-center justify-between space-y-3 shadow-xl ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className={`w-full flex items-center justify-between text-[10px] font-mono ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    <span className="font-extrabold uppercase tracking-wider text-blue-500">Live Preview</span>
                    <span>Page {previewPage} of {pdfData.totalPages}</span>
                  </div>

                  {/* Visual Simulation of Page with Live Scaled Margin Border */}
                  <div className={`w-full h-52 rounded-2xl p-3 flex items-center justify-center relative overflow-hidden border ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-300'
                  }`}>
                    {/* Outer Canvas Page with frame border on active sides */}
                    <div
                      className="transition-all duration-200 shadow-2xl flex items-center justify-center relative bg-white"
                      style={{
                        width: '130px',
                        height: '170px',
                        boxSizing: 'border-box',
                        borderTop: borderSides.top
                          ? `${borderThickness === 'thin' ? 1 : borderThickness === 'thick' ? 7 : 3}px solid ${selectedColor.hex}`
                          : 'none',
                        borderBottom: borderSides.bottom
                          ? `${borderThickness === 'thin' ? 1 : borderThickness === 'thick' ? 7 : 3}px solid ${selectedColor.hex}`
                          : 'none',
                        borderLeft: borderSides.left
                          ? `${borderThickness === 'thin' ? 1 : borderThickness === 'thick' ? 7 : 3}px solid ${selectedColor.hex}`
                          : 'none',
                        borderRight: borderSides.right
                          ? `${borderThickness === 'thin' ? 1 : borderThickness === 'thick' ? 7 : 3}px solid ${selectedColor.hex}`
                          : 'none',
                        padding:
                          pageMargin === '0.5 cm'
                            ? '4px'
                            : pageMargin === '1.5 cm'
                            ? '12px'
                            : pageMargin === '2.0 cm'
                            ? '16px'
                            : '8px',
                      }}
                    >
                      {/* Inner Page Content */}
                      <div className="w-full h-full p-2 text-[6px] text-slate-800 flex flex-col justify-between select-none bg-white">
                        <div className="space-y-1">
                          <div className="font-bold text-[7px] text-slate-900 border-b border-slate-200 pb-0.5 truncate">
                            {pdfData.fileName.substring(0, 15)}
                          </div>
                          <div className="w-full h-1 bg-slate-200 rounded-sm"></div>
                          <div className="w-4/5 h-1 bg-slate-200 rounded-sm"></div>
                          <div className="w-full h-1 bg-slate-200 rounded-sm"></div>
                          <div className="w-3/5 h-1 bg-slate-200 rounded-sm"></div>
                        </div>

                        <div className="flex items-center justify-between text-[5px] text-slate-400 pt-1 border-t border-slate-100">
                          <span>UNITRO</span>
                          <span>Page {previewPage}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Page Navigation Controls */}
                  <div className="flex items-center space-x-2">
                    <button
                      disabled={previewPage <= 1}
                      onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                      className={`p-1.5 rounded-xl border disabled:opacity-40 cursor-pointer ${
                        isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className={`text-[10px] font-mono font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Page {previewPage} / {pdfData.totalPages}
                    </span>
                    <button
                      disabled={previewPage >= pdfData.totalPages}
                      onClick={() => setPreviewPage((p) => Math.min(pdfData.totalPages, p + 1))}
                      className={`p-1.5 rounded-xl border disabled:opacity-40 cursor-pointer ${
                        isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Right Margin Settings Panel */}
                <div className="md:col-span-7 space-y-4">
                  {/* Document Info Card */}
                  <div className={`p-3.5 rounded-2xl border space-y-2 ${
                    isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="min-w-0 flex-1 pr-2">
                        <h4 className={`font-extrabold text-xs truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{pdfData.fileName}</h4>
                        <div className={`flex items-center space-x-3 text-[10px] font-mono mt-0.5 ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}>
                          <span>{pdfData.totalPages} Pages</span>
                          <span>•</span>
                          <span className="text-blue-500 font-bold">{pdfData.pageSizeFormatted}</span>
                          <span>•</span>
                          <span>{pdfData.sizeFormatted}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className={`px-2.5 py-1 rounded-xl border text-blue-500 font-bold text-[10px] shrink-0 cursor-pointer ${
                          isDark ? 'bg-slate-900 border-slate-800 hover:text-white' : 'bg-white border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        Change
                      </button>
                    </div>
                  </div>

                  {/* Border Sides Section */}
                  <div className="space-y-2">
                    <span className={`text-xs font-bold block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Border Sides</span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { key: 'top', label: 'Top' },
                        { key: 'bottom', label: 'Bottom' },
                        { key: 'left', label: 'Left' },
                        { key: 'right', label: 'Right' },
                      ].map((side) => {
                        const active = borderSides[side.key as keyof BorderSidesConfig];
                        return (
                          <button
                            key={side.key}
                            type="button"
                            onClick={() =>
                              setBorderSides((prev) => ({
                                ...prev,
                                [side.key]: !prev[side.key as keyof BorderSidesConfig],
                              }))
                            }
                            className={`py-2 px-2 rounded-xl border text-center transition-all text-xs font-bold cursor-pointer ${
                              active
                                ? 'bg-blue-500/20 border-blue-500 text-blue-600 shadow-md'
                                : isDark
                                ? 'bg-slate-950 border-slate-800 text-slate-500'
                                : 'bg-white border-slate-200 text-slate-500 shadow-sm'
                            }`}
                          >
                            <span>{side.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Border Thickness Section */}
                  <div className="space-y-2">
                    <div className={`flex items-center justify-between text-xs font-bold ${
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    }`}>
                      <span>Border Thickness</span>
                      <span className="text-blue-500 font-mono text-[11px] font-bold">
                        {borderThickness === 'thin' ? '0.5 pt' : borderThickness === 'medium' ? '2 pt' : '5 pt'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'thin', label: 'Thin', pt: '0.5 pt', px: 1, desc: 'Very thin' },
                        { id: 'medium', label: 'Medium', pt: '2 pt', px: 3, desc: 'Clearly visible' },
                        { id: 'thick', label: 'Thick', pt: '5 pt', px: 7, desc: 'Bold & noticeable' },
                      ].map((t) => {
                        const isSelected = borderThickness === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setBorderThickness(t.id as BorderThicknessPreset)}
                            className={`p-2.5 rounded-2xl border text-center transition-all active:scale-95 flex flex-col items-center justify-between space-y-2 cursor-pointer ${
                              isSelected
                                ? 'bg-blue-500/20 border-blue-500 text-blue-600 shadow-lg ring-1 ring-blue-400/50'
                                : isDark
                                ? 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 shadow-sm'
                            }`}
                          >
                            <div className={`w-full h-6 rounded-lg border flex items-center justify-center px-2 ${
                              isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
                            }`}>
                              <div
                                className="w-full rounded-full transition-all"
                                style={{
                                  height: `${t.px}px`,
                                  backgroundColor: selectedColor.hex,
                                }}
                              />
                            </div>

                            <div className="text-center">
                              <span className={`font-extrabold text-xs block ${isDark ? 'text-white' : 'text-slate-900'}`}>{t.label}</span>
                              <span className="text-[9px] font-mono text-blue-500 font-bold">{t.pt}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Border Colour Section */}
                  <div className="space-y-2">
                    <div className={`flex items-center justify-between text-xs font-bold ${
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    }`}>
                      <span className="flex items-center space-x-1.5">
                        <Palette className="w-3.5 h-3.5 text-blue-500" />
                        <span>Border Color</span>
                      </span>
                      <span className="text-blue-500 font-mono text-[10px] font-bold">{selectedColor.name}</span>
                    </div>

                    <div className="flex gap-2">
                      {AVAILABLE_MARGIN_COLORS.map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setSelectedColor(col)}
                          className={`flex-1 flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                            selectedColor.id === col.id
                              ? 'bg-blue-500/20 border-blue-500 text-blue-600 shadow-md ring-1 ring-blue-400/50'
                              : isDark
                              ? 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 shadow-sm'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/30 shrink-0 shadow-sm"
                            style={{ backgroundColor: col.hex }}
                          />
                          <span>{col.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Page Margin Section */}
                  <div className="space-y-2">
                    <div className={`flex items-center justify-between text-xs font-bold ${
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    }`}>
                      <span className="flex items-center space-x-1.5">
                        <Maximize2 className="w-3.5 h-3.5 text-blue-500" />
                        <span>Page Margin</span>
                      </span>
                      <span className="text-blue-500 font-mono text-[11px] font-bold">{pageMargin}</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['0.5 cm', '1.0 cm', '1.5 cm', '2.0 cm'] as const).map((m) => {
                        const isSelected = pageMargin === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setPageMargin(m)}
                            className={`p-2.5 rounded-2xl border text-center transition-all active:scale-95 flex flex-col items-center justify-center space-y-1 cursor-pointer ${
                              isSelected
                                ? 'bg-blue-500/20 border-blue-500 text-blue-600 shadow-lg font-black ring-1 ring-blue-400/50'
                                : isDark
                                ? 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 shadow-sm'
                            }`}
                          >
                            <div className={`w-3 h-3 rounded-full border flex items-center justify-center ${
                              isSelected ? 'border-blue-400 bg-blue-500' : isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-300 bg-slate-100'
                            }`}>
                              {isSelected && <div className="w-1 h-1 rounded-full bg-white" />}
                            </div>
                            <span className="font-extrabold text-xs block">{m}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Page Selection Scope Section */}
                  <div className="space-y-2">
                    <span className={`text-xs font-bold block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Page Selection</span>

                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'entire_pdf', label: 'All Pages', desc: `All ${pdfData.totalPages} pages` },
                        { id: 'specific_pages', label: 'Selected Pages', desc: 'e.g. 1, 5, 12' },
                        { id: 'custom_range', label: 'Custom Range', desc: 'e.g. 1-5, 10-15' },
                      ].map((sc) => (
                        <button
                          key={sc.id}
                          onClick={() => setTargetScope(sc.id as MarginTargetScope)}
                          className={`p-2.5 rounded-xl border text-left transition-all active:scale-95 cursor-pointer ${
                            targetScope === sc.id
                              ? 'bg-blue-500/20 border-blue-500 text-blue-600'
                              : isDark
                              ? 'bg-slate-950 border-slate-800 text-slate-400'
                              : 'bg-white border-slate-200 text-slate-700 shadow-sm'
                          }`}
                        >
                          <span className={`font-extrabold text-xs block ${
                            targetScope === sc.id ? 'text-blue-600' : isDark ? 'text-white' : 'text-slate-900'
                          }`}>{sc.label}</span>
                          <span className={`text-[9px] block truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{sc.desc}</span>
                        </button>
                      ))}
                    </div>

                    {targetScope === 'specific_pages' && (
                      <div className="space-y-1 pt-1 animate-fade-in">
                        <label className={`text-[10px] font-mono block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Enter Specific Page Numbers (comma separated):
                        </label>
                        <input
                          type="text"
                          value={selectedPagesInput}
                          onChange={(e) => setSelectedPagesInput(e.target.value)}
                          placeholder="1, 2, 3"
                          className={`w-full border rounded-xl px-3 py-1.5 text-xs font-mono focus:border-blue-500 outline-none ${
                            isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'
                          }`}
                        />
                      </div>
                    )}

                    {targetScope === 'custom_range' && (
                      <div className="space-y-1 pt-1 animate-fade-in">
                        <label className={`text-[10px] font-mono block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Enter Custom Page Ranges (e.g. 1-5, 10-15):
                        </label>
                        <input
                          type="text"
                          value={customRangeInput}
                          onChange={(e) => setCustomRangeInput(e.target.value)}
                          placeholder="1-5, 10-15"
                          className={`w-full border rounded-xl px-3 py-1.5 text-xs font-mono focus:border-blue-500 outline-none ${
                            isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: GENERATION PROGRESS STAGE */}
        {step === 2 && (
          <div className="space-y-6 text-center py-8 animate-fade-in">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 p-0.5 shadow-xl mx-auto flex items-center justify-center animate-pulse">
              <div className={`w-full h-full rounded-[22px] flex items-center justify-center ${
                isDark ? 'bg-slate-950' : 'bg-white'
              }`}>
                <Maximize2 className="w-8 h-8 text-blue-500" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className={`font-extrabold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>{progressStage}</h3>
              <p className={`text-xs max-w-xs mx-auto ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Processing in background. Preserving text, images, tables & page alignment...
              </p>
            </div>

            <div className="w-full max-w-md mx-auto space-y-2">
              <div className={`w-full h-3 rounded-full overflow-hidden p-0.5 border ${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-200 border-slate-300'
              }`}>
                <div
                  className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-500 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
              <div className={`flex justify-between text-[10px] font-mono font-bold ${
                isDark ? 'text-slate-500' : 'text-slate-600'
              }`}>
                <span>Background Processing</span>
                <span>{progressPercent}%</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: COMPLETION & ACTIONS RESULT VIEW */}
        {step === 3 && resultSummary && (
          <div className="space-y-5 animate-fade-in py-1">
            <div className={`p-5 rounded-3xl border space-y-4 shadow-2xl text-center ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 p-1 shadow-2xl mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-white" />
              </div>

              <div>
                <h3 className={`font-extrabold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>Page Margin Applied Successfully!</h3>
                <p className={`text-xs font-mono mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Saved inside <span className="text-blue-500 font-bold">{resultSummary.savedPath}</span>
                </p>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 text-left">
                <div className={`p-3 rounded-2xl border ${
                  isDark ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                }`}>
                  <span className={`text-[10px] block font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Page Margin</span>
                  <span className="text-xs font-extrabold text-blue-500 font-mono mt-0.5 block">
                    {resultSummary.pageMarginCm}
                  </span>
                </div>

                <div className={`p-3 rounded-2xl border ${
                  isDark ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                }`}>
                  <span className={`text-[10px] block font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Border Color</span>
                  <span className={`text-xs font-extrabold font-mono mt-0.5 block ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {resultSummary.colorName}
                  </span>
                </div>

                <div className={`p-3 rounded-2xl border col-span-2 sm:col-span-1 ${
                  isDark ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                }`}>
                  <span className={`text-[10px] block font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Pages Processed</span>
                  <span className="text-xs font-extrabold text-purple-500 font-mono mt-0.5 block">
                    {resultSummary.modifiedPagesCount} / {resultSummary.pageCount} Pages
                  </span>
                </div>
              </div>

              <div className={`flex items-center justify-between text-[10px] font-mono px-2 pt-1 border-t ${
                isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
              }`}>
                <span>Output Size: {resultSummary.sizeFormatted}</span>
                <span>Created: {resultSummary.createdTime}</span>
              </div>
            </div>

            {/* Output File Name Banner */}
            <div className={`p-3.5 rounded-2xl border flex items-center justify-between ${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="flex items-center space-x-3 min-w-0 flex-1">
                <FileText className="w-5 h-5 text-blue-500 shrink-0" />
                <span className={`font-extrabold text-xs truncate ${isDark ? 'text-white' : 'text-slate-900'}`} title={renamedFileName}>
                  {renamedFileName || resultSummary.fileName}
                </span>
              </div>

              <button
                onClick={() => setIsRenameOpen(true)}
                className={`p-1.5 rounded-xl border text-[10px] font-bold flex items-center space-x-1 active:scale-95 transition-all cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 text-slate-300 hover:text-white border-slate-800'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200 shadow-sm'
                }`}
              >
                <Edit3 className="w-3 h-3 text-blue-500" />
                <span>Rename</span>
              </button>
            </div>

            {/* Actions: ONLY Export & Share */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleExportPdf}
                className="py-3.5 px-6 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white font-extrabold text-sm shadow-xl shadow-blue-500/20 active:scale-95 hover:opacity-95 transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Download className="w-5 h-5" />
                <span>Export</span>
              </button>

              <button
                type="button"
                onClick={handleSharePdf}
                className={`py-3.5 px-6 rounded-2xl border font-bold text-sm active:scale-95 transition-colors flex items-center justify-center space-x-2 cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                }`}
              >
                <Share2 className="w-5 h-5 text-purple-500" />
                <span>Share</span>
              </button>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <button
                onClick={() => {
                  setPdfData(null);
                  setResultSummary(null);
                  setStep(1);
                }}
                className={`px-4 py-2.5 rounded-2xl border font-bold text-xs active:scale-95 transition-all cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-sm'
                }`}
              >
                Process Another PDF
              </button>

              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white font-extrabold text-xs active:scale-95 transition-all shadow-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* Step 1 Bottom Bar */}
        {step === 1 && (
          <div className={`border-t pt-4 flex items-center justify-between ${
            isDark ? 'border-slate-800' : 'border-slate-200'
          }`}>
            <span className={`text-xs font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {!pdfData ? 'No PDF file selected' : `Selected: ${pdfData.totalPages} Pages`}
            </span>

            <button
              disabled={!pdfData || isGenerating}
              onClick={handleApplyMargin}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white font-extrabold text-xs active:scale-95 transition-all shadow-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Apply Border Now</span>
            </button>
          </div>
        )}
      </div>

      {/* RENAME FILE MODAL */}
      {isRenameOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className={`border rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <h4 className={`font-extrabold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>Rename PDF Document</h4>
            <input
              type="text"
              value={renamedFileName}
              onChange={(e) => setRenamedFileName(e.target.value)}
              className={`w-full border rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none focus:border-blue-500 ${
                isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
            <div className="flex space-x-2">
              <button
                onClick={() => setIsRenameOpen(false)}
                className={`flex-1 py-2 rounded-xl border font-bold text-xs cursor-pointer ${
                  isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveRename}
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs cursor-pointer"
              >
                Save Name
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MATERIAL 3 ERROR / NOTICE ALERT MODAL */}
      {errorModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className={`border rounded-3xl max-w-xs w-full p-5 space-y-3.5 shadow-2xl text-center relative ${
            isDark ? 'bg-slate-900 border-rose-500/30' : 'bg-white border-rose-200 text-slate-900 shadow-xl'
          }`}>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 flex items-center justify-center mx-auto shadow-md">
              {errorModal.type === 'cancel' ? (
                <X className="w-6 h-6 text-amber-500" />
              ) : errorModal.type === 'filename' ? (
                <Edit3 className="w-6 h-6 text-amber-500" />
              ) : (
                <AlertCircle className="w-6 h-6 text-rose-500" />
              )}
            </div>

            <div>
              <h4 className={`font-extrabold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{errorModal.title}</h4>
              <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{errorModal.message}</p>
            </div>

            <button
              onClick={() => setErrorModal(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-extrabold transition-all border border-slate-700 cursor-pointer"
            >
              Acknowledge & Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

