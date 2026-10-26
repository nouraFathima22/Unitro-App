import '../polyfills';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  X,
  FileText,
  Upload,
  ArrowLeft,
  Share2,
  Download,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Eye,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Check,
  LayoutGrid,
  ShieldCheck,
  Folder,
  FileCheck,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Palette,
  Layers,
  Plus,
  Minus,
  Sparkles,
  Info,
  ListOrdered
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import {
  PdfPageNumberService,
  InspectedPdfForNumbers,
  PageNumberPosition,
  PageNumberFormat,
  PageNumberScope,
  PageNumberFontStyle,
  PageNumberColorOption,
  AVAILABLE_PAGE_NUMBER_COLORS,
  PageNumberResultSummary,
} from '../services/pdfPageNumberService';
import { UnitroPinkULogo } from './UnitroPinkULogo';

interface AddPageNumbersConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onPdfGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const AddPageNumbersConverter: React.FC<AddPageNumbersConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onPdfGenerated,
  triggerToast,
}) => {
  // Step: 1 = Config/Preview, 2 = Generating, 3 = Completion
  const [step, setStep] = useState<number>(1);

  // PDF Data
  const [pdfData, setPdfData] = useState<InspectedPdfForNumbers | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState<boolean>(false);

  // Preview Page
  const [previewPage, setPreviewPage] = useState<number>(1);
  const [previewCanvasUrl, setPreviewCanvasUrl] = useState<string | null>(null);
  const [isPreviewRendering, setIsPreviewRendering] = useState<boolean>(false);

  // Numbering Configuration
  const [position, setPosition] = useState<PageNumberPosition>('bottom_center');
  const [format, setFormat] = useState<PageNumberFormat>('number_only');
  const [startNumber, setStartNumber] = useState<number>(1);
  const [scope, setScope] = useState<PageNumberScope>('all_pages');
  const [customRangeStr, setCustomRangeStr] = useState<string>('1-5');

  // Typography & Style
  const [fontStyle, setFontStyle] = useState<PageNumberFontStyle>('Helvetica');
  const [fontSize, setFontSize] = useState<number>(11);
  const [selectedColor, setSelectedColor] = useState<PageNumberColorOption>(
    AVAILABLE_PAGE_NUMBER_COLORS[0]
  );
  // Distance from Page Edge (in CM: 0.0 to 5.0 cm, Default: 1.0 cm)
  const [verticalDistanceCm, setVerticalDistanceCm] = useState<number>(1.0);
  const [horizontalDistanceCm, setHorizontalDistanceCm] = useState<number>(1.0);

  // Position-derived label helpers
  const isTopPosition = position.startsWith('top');
  const isLeftPosition = position.endsWith('left');
  const isRightPosition = position.endsWith('right');
  const verticalDistanceLabel = isTopPosition ? 'Top Distance' : 'Bottom Distance';
  const horizontalDistanceLabel = isLeftPosition ? 'Left Distance' : isRightPosition ? 'Right Distance' : null;

  const stepDistance = (current: number, delta: number) => {
    const next = Math.round((current + delta) * 10) / 10;
    return Math.max(0.0, Math.min(5.0, next));
  };

  // Progress State
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressStage, setProgressStage] = useState<string>('Reading PDF...');

  // Result Summary
  const [resultSummary, setResultSummary] = useState<PageNumberResultSummary | null>(null);

  // Modals
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Handle File Upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setErrorModal({
          title: 'Invalid File Type',
          message: 'Please select a valid PDF document (.pdf).',
        });
        return;
      }

      setIsLoadingPdf(true);
      try {
        const inspected = await PdfPageNumberService.inspectPdf(file);
        if (inspected.isPasswordProtected) {
          setErrorModal({
            title: 'Password Protected PDF',
            message: 'This PDF is encrypted with a password. Please unlock it before adding page numbers.',
          });
          setIsLoadingPdf(false);
          return;
        }
        if (inspected.isCorrupted || inspected.totalPages === 0) {
          setErrorModal({
            title: 'Unreadable PDF',
            message: 'The selected PDF file is corrupted or contains no readable pages.',
          });
          setIsLoadingPdf(false);
          return;
        }

        setPdfData(inspected);
        setPreviewPage(1);
        setCustomRangeStr(`1-${Math.min(inspected.totalPages, 10)}`);
        triggerToast(`Loaded "${inspected.fileName}" (${inspected.totalPages} pages)`);
      } catch (err: any) {
        setErrorModal({
          title: 'Inspection Failed',
          message: err?.message || 'Could not load PDF document.',
        });
      } finally {
        setIsLoadingPdf(false);
      }
    }
  };

  // Render preview canvas when active page or pdf changes
  useEffect(() => {
    let isCancelled = false;

    async function loadPreview() {
      if (!pdfData || pdfData.arrayBuffer.byteLength === 0) {
        setPreviewCanvasUrl(null);
        return;
      }

      setIsPreviewRendering(true);
      try {
        const result = await PdfPageNumberService.renderPageToCanvas(
          pdfData.arrayBuffer,
          previewPage,
          1.4
        );
        if (!isCancelled) {
          setPreviewCanvasUrl(result.dataUrl);
        }
      } catch (e) {
        console.warn('Preview render failed:', e);
      } finally {
        if (!isCancelled) {
          setIsPreviewRendering(false);
        }
      }
    }

    loadPreview();

    return () => {
      isCancelled = true;
    };
  }, [pdfData, previewPage]);

  // Compute live sample text for the preview page
  const livePreviewText = useMemo(() => {
    if (!pdfData) return '1';

    const targetIndices = PdfPageNumberService.getTargetPageIndices(
      scope,
      pdfData.totalPages,
      customRangeStr
    );
    const targetSet = new Set(targetIndices);

    // Is current preview page included?
    const isCurrentIncluded = targetSet.has(previewPage - 1);
    if (!isCurrentIncluded) {
      return null;
    }

    // Calculate sequential number for current page
    let num = startNumber;
    for (let i = 0; i < previewPage - 1; i++) {
      if (targetSet.has(i)) {
        num++;
      }
    }

    return PdfPageNumberService.formatPageNumberText(
      num,
      pdfData.totalPages,
      format
    );
  }, [pdfData, previewPage, scope, customRangeStr, startNumber, format]);

  // Calculate live position styles for preview overlay
  const previewOverlayStyles = useMemo(() => {
    const activePageInfo = pdfData?.pagesInfo?.[previewPage - 1];
    const pageWidthPt = activePageInfo?.width || 595.28;
    const pageHeightPt = activePageInfo?.height || 841.89;

    // Convert PDF page points to centimeters (1 pt = 2.54 / 72 cm)
    const pageWidthCm = pageWidthPt * (2.54 / 72);
    const pageHeightCm = pageHeightPt * (2.54 / 72);

    // Percentage of container dimensions matching PDF page dimensions exactly
    const vertPercent = Math.max(0, Math.min(45, (verticalDistanceCm / pageHeightCm) * 100));
    const horizPercent = Math.max(0, Math.min(45, (horizontalDistanceCm / pageWidthCm) * 100));

    let topVal: string | undefined = undefined;
    let bottomVal: string | undefined = undefined;
    let leftVal: string | undefined = undefined;
    let rightVal: string | undefined = undefined;
    let transformVal: string | undefined = undefined;
    let textAlignVal: 'left' | 'center' | 'right' = 'center';

    switch (position) {
      case 'bottom_left':
        bottomVal = `${vertPercent}%`;
        leftVal = `${horizPercent}%`;
        textAlignVal = 'left';
        break;
      case 'bottom_center':
        bottomVal = `${vertPercent}%`;
        leftVal = '50%';
        transformVal = 'translateX(-50%)';
        textAlignVal = 'center';
        break;
      case 'bottom_right':
        bottomVal = `${vertPercent}%`;
        rightVal = `${horizPercent}%`;
        textAlignVal = 'right';
        break;
      case 'top_left':
        topVal = `${vertPercent}%`;
        leftVal = `${horizPercent}%`;
        textAlignVal = 'left';
        break;
      case 'top_center':
        topVal = `${vertPercent}%`;
        leftVal = '50%';
        transformVal = 'translateX(-50%)';
        textAlignVal = 'center';
        break;
      case 'top_right':
        topVal = `${vertPercent}%`;
        rightVal = `${horizPercent}%`;
        textAlignVal = 'right';
        break;
    }

    return {
      top: topVal,
      bottom: bottomVal,
      left: leftVal,
      right: rightVal,
      transform: transformVal,
      textAlign: textAlignVal,
      fontSize: `${Math.max(10, fontSize * 0.95)}px`,
      color: selectedColor.hex,
      fontFamily:
        fontStyle.includes('Courier')
          ? 'Courier New, monospace'
          : fontStyle.includes('Times')
          ? 'Times New Roman, serif'
          : 'system-ui, sans-serif',
      fontWeight: fontStyle.includes('Bold') ? 700 : 400,
    };
  }, [pdfData, previewPage, position, verticalDistanceCm, horizontalDistanceCm, fontSize, selectedColor, fontStyle]);

  // Apply Page Numbers
  const handleApplyPageNumbers = async () => {
    if (!pdfData) return;

    setStep(2);
    setProgressPercent(10);
    setProgressStage('Reading PDF document...');

    try {
      const summary = await PdfPageNumberService.applyPageNumbers(
        pdfData,
        {
          position,
          format,
          startNumber,
          scope,
          customRangeStr,
          fontStyle,
          fontSize,
          color: selectedColor,
          verticalDistanceCm,
          horizontalDistanceCm,
        },
        (stage, pct) => {
          setProgressStage(stage);
          setProgressPercent(pct);
        }
      );

      setResultSummary(summary);
      setStep(3);

      // Register file with parent app
      const newPdfFile: ConvertedPdfFile = {
        id: summary.id,
        name: summary.fileName,
        category: 'PDFs',
        size: summary.sizeFormatted,
        bytes: summary.sizeBytes,
        date: summary.createdTime || 'Just now',
        starred: false,
        pageCount: summary.totalPages,
        pdfUrl: summary.blobUrl,
        blob: summary.pdfBlob,
      };
      onPdfGenerated(newPdfFile);

      triggerToast(`Page numbers added successfully! (${summary.numberedPagesCount} pages numbered)`);
    } catch (err: any) {
      console.error('Error numbering PDF:', err);
      setStep(1);
      setErrorModal({
        title: 'Numbering Failed',
        message: err?.message || 'Could not apply page numbers to PDF.',
      });
    }
  };

  // Web Share or Copy Action
  const handleShare = async () => {
    if (!resultSummary) return;

    if (navigator.share && navigator.canShare && navigator.canShare({ files: [new File([resultSummary.pdfBlob], resultSummary.fileName, { type: 'application/pdf' })] })) {
      try {
        await navigator.share({
          title: resultSummary.fileName,
          text: 'PDF with added page numbers created with UNITRO',
          files: [new File([resultSummary.pdfBlob], resultSummary.fileName, { type: 'application/pdf' })],
        });
        triggerToast('Shared successfully!');
      } catch (e) {
        console.warn('Share dismissed:', e);
      }
    } else {
      // Fallback: Copy blob download link or trigger download
      try {
        const link = document.createElement('a');
        link.href = resultSummary.blobUrl;
        link.download = resultSummary.fileName;
        link.click();
        triggerToast('PDF downloaded for sharing.');
      } catch (e) {
        triggerToast('Share not supported on this browser.');
      }
    }
  };

  const isDark = themeMode === 'dark';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fade-in">
      <div
        className={`border rounded-3xl max-w-4xl w-full max-h-[94vh] flex flex-col shadow-2xl relative my-auto overflow-hidden ${
          isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* TOP BAR */}
        <div className={`flex items-center justify-between border-b px-4 sm:px-6 py-3.5 shrink-0 ${
          isDark ? 'border-slate-800/80' : 'border-slate-200'
        }`}>
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className={`p-2 rounded-2xl transition-colors cursor-pointer ${
                isDark ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
                <ListOrdered className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base tracking-wide">
                  Add Page Numbers
                </h3>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-2xl transition-colors cursor-pointer ${
              isDark ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-400' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: IMPORT & CONFIG / PREVIEW */}
        {step === 1 && (
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
            {!pdfData ? (
              /* IMPORT STATE */
              <div>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all hover:scale-[1.01] ${
                    isDark
                      ? 'border-purple-500/30 bg-purple-950/10 hover:bg-purple-950/20'
                      : 'border-purple-300 bg-purple-50/50 hover:bg-purple-50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/20">
                    <Upload className="w-8 h-8" />
                  </div>

                  <h4 className="font-bold text-lg mb-1.5">
                    {isLoadingPdf ? 'Loading PDF Document...' : 'Select PDF to Add Page Numbers'}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto mb-5">
                    Import an unnumbered PDF to insert crisp, standardized page numbers. All original text, images, tables, and formatting remain 100% untouched.
                  </p>

                  <button
                    type="button"
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-sm shadow-md hover:opacity-95 transition-opacity"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Choose PDF File</span>
                  </button>
                </div>
              </div>
            ) : (
              /* CONFIGURATION & PREVIEW SCREEN */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* LEFT: LIVE PDF PREVIEW (5 cols) */}
                <div className="lg:col-span-5 flex flex-col space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">
                        Page Preview
                      </span>
                      <span className="text-[11px] text-slate-400">
                        ({pdfData.pageSizeFormatted})
                      </span>
                    </div>

                    {/* Change File */}
                    <button
                      onClick={() => {
                        setPdfData(null);
                        setPreviewCanvasUrl(null);
                      }}
                      className="text-xs text-slate-400 hover:text-purple-300 flex items-center space-x-1 underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Change PDF</span>
                    </button>
                  </div>

                  {/* Canvas Container with Live Placement Overlay */}
                  <div className={`relative rounded-2xl border p-2 flex items-center justify-center min-h-[300px] overflow-hidden shadow-inner transition-colors ${
                    isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-100/90'
                  }`}>
                    {previewCanvasUrl ? (
                      <div className="relative inline-block max-w-full max-h-[380px] shadow-lg rounded overflow-hidden">
                        <img
                          src={previewCanvasUrl}
                          alt="PDF Page Preview"
                          className="max-w-full max-h-[380px] object-contain block bg-white"
                        />

                        {/* LIVE OVERLAY NUMBER */}
                        {livePreviewText && (
                          <div
                            style={previewOverlayStyles}
                            className="absolute pointer-events-none select-none transition-all duration-75 drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)] whitespace-nowrap leading-none p-0 m-0"
                          >
                            {livePreviewText}
                          </div>
                        )}

                        {!livePreviewText && (
                          <div className="absolute top-3 left-3 bg-amber-500/90 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded shadow">
                            Excluded from Numbering
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className={`text-center text-xs py-12 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        {isPreviewRendering ? 'Rendering Preview...' : 'No Preview Available'}
                      </div>
                    )}
                  </div>

                  {/* Page Navigation Switcher */}
                  <div className={`flex items-center justify-between px-2 py-1.5 rounded-2xl border transition-colors ${
                    isDark ? 'bg-slate-800/60 border-slate-700/60 text-slate-200' : 'bg-white border-slate-200 text-slate-800 shadow-2xs'
                  }`}>
                    <button
                      disabled={previewPage <= 1}
                      onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                      className={`p-1.5 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer ${
                        isDark ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <span className={`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      Page {previewPage} of {pdfData.totalPages}
                    </span>

                    <button
                      disabled={previewPage >= pdfData.totalPages}
                      onClick={() => setPreviewPage((p) => Math.min(pdfData.totalPages, p + 1))}
                      className={`p-1.5 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer ${
                        isDark ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* RIGHT: CONFIGURATION CONTROLS (7 cols) */}
                <div className="lg:col-span-7 space-y-4">
                  {/* 1. POSITION SELECTOR (6 positions) */}
                  <div className={`p-3.5 rounded-2xl border transition-colors space-y-2.5 ${
                    isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
                  }`}>
                    <div className="flex items-center justify-between">
                      <label className={`text-xs font-bold uppercase tracking-wider block ${
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      }`}>
                        Position on Page
                      </label>
                      <span className={`text-[11px] font-medium ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>
                        {position.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'top_left' as PageNumberPosition, label: 'Top Left' },
                        { id: 'top_center' as PageNumberPosition, label: 'Top Center' },
                        { id: 'top_right' as PageNumberPosition, label: 'Top Right' },
                        { id: 'bottom_left' as PageNumberPosition, label: 'Bottom Left' },
                        { id: 'bottom_center' as PageNumberPosition, label: 'Bottom Center' },
                        { id: 'bottom_right' as PageNumberPosition, label: 'Bottom Right' },
                      ].map((pos) => {
                        const isSelected = position === pos.id;
                        return (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => setPosition(pos.id)}
                            className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                              isSelected
                                ? 'border-purple-500 bg-purple-600 text-white shadow-md'
                                : isDark
                                ? 'border-slate-700/80 bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs'
                            }`}
                          >
                            {/* Position Mini-Map Indicator */}
                            <div className="w-7 h-5 rounded border border-current opacity-70 relative flex items-center justify-center">
                              <div
                                className={`w-1.5 h-1.5 rounded-full bg-current absolute ${
                                  pos.id === 'top_left'
                                    ? 'top-0.5 left-0.5'
                                    : pos.id === 'top_center'
                                    ? 'top-0.5 left-1/2 -translate-x-1/2'
                                    : pos.id === 'top_right'
                                    ? 'top-0.5 right-0.5'
                                    : pos.id === 'bottom_left'
                                    ? 'bottom-0.5 left-0.5'
                                    : pos.id === 'bottom_center'
                                    ? 'bottom-0.5 left-1/2 -translate-x-1/2'
                                    : 'bottom-0.5 right-0.5'
                                }`}
                              />
                            </div>
                            <span>{pos.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. DISTANCE FROM PAGE EDGE (CM UNITS) */}
                  <div className={`p-3.5 rounded-2xl border transition-colors space-y-3 ${
                    isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
                  }`}>
                    <div className="flex items-center justify-between">
                      <label className={`text-xs font-bold uppercase tracking-wider block ${
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      }`}>
                        Distance from Page Edge
                      </label>
                      <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Centimeters (cm)
                      </span>
                    </div>

                    <div className="space-y-3">
                      {/* Vertical Distance Control (Top Distance or Bottom Distance) */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            {verticalDistanceLabel}
                          </span>
                          <span
                            className={`text-xs font-bold font-mono px-2.5 py-0.5 rounded-lg border ${
                              isDark
                                ? 'bg-purple-950/60 border-purple-800/60 text-purple-300'
                                : 'bg-purple-50 border-purple-200 text-purple-700'
                            }`}
                          >
                            {verticalDistanceCm.toFixed(1)} cm
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => setVerticalDistanceCm((v) => stepDistance(v, -0.1))}
                            disabled={verticalDistanceCm <= 0.0}
                            title="Decrease by 0.1 cm"
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                              isDark
                                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                                : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800 shadow-2xs'
                            }`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="range"
                            min="0.0"
                            max="5.0"
                            step="0.1"
                            value={verticalDistanceCm}
                            onChange={(e) => setVerticalDistanceCm(parseFloat(e.target.value))}
                            className={`flex-1 h-2 rounded-lg cursor-pointer accent-purple-600 ${
                              isDark ? 'bg-slate-700/80' : 'bg-slate-200'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setVerticalDistanceCm((v) => stepDistance(v, 0.1))}
                            disabled={verticalDistanceCm >= 5.0}
                            title="Increase by 0.1 cm"
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                              isDark
                                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                                : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800 shadow-2xs'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Horizontal Distance Control (Left Distance or Right Distance - only when not centered) */}
                      {horizontalDistanceLabel && (
                        <div className={`space-y-1.5 pt-2 border-t border-dashed ${
                          isDark ? 'border-slate-700/60' : 'border-slate-300'
                        }`}>
                          <div className="flex items-center justify-between">
                            <span className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                              {horizontalDistanceLabel}
                            </span>
                            <span
                              className={`text-xs font-bold font-mono px-2.5 py-0.5 rounded-lg border ${
                                isDark
                                  ? 'bg-purple-950/60 border-purple-800/60 text-purple-300'
                                  : 'bg-purple-50 border-purple-200 text-purple-700'
                              }`}
                            >
                              {horizontalDistanceCm.toFixed(1)} cm
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              onClick={() => setHorizontalDistanceCm((v) => stepDistance(v, -0.1))}
                              disabled={horizontalDistanceCm <= 0.0}
                              title="Decrease by 0.1 cm"
                              className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                isDark
                                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                                  : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800 shadow-2xs'
                              }`}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="range"
                              min="0.0"
                              max="5.0"
                              step="0.1"
                              value={horizontalDistanceCm}
                              onChange={(e) => setHorizontalDistanceCm(parseFloat(e.target.value))}
                              className={`flex-1 h-2 rounded-lg cursor-pointer accent-purple-600 ${
                                isDark ? 'bg-slate-700/80' : 'bg-slate-200'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => setHorizontalDistanceCm((v) => stepDistance(v, 0.1))}
                              disabled={horizontalDistanceCm >= 5.0}
                              title="Increase by 0.1 cm"
                              className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                isDark
                                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                                  : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800 shadow-2xs'
                              }`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}

                      <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'} flex items-center justify-between pt-0.5`}>
                        <span>Range: 0.0 – 5.0 cm (Default: 1.0 cm)</span>
                        <button
                          type="button"
                          onClick={() => {
                            setVerticalDistanceCm(1.0);
                            setHorizontalDistanceCm(1.0);
                          }}
                          className="text-purple-500 hover:underline cursor-pointer font-medium"
                        >
                          Reset to 1.0 cm
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 3. FORMAT SELECTOR */}
                  <div className={`p-3.5 rounded-2xl border transition-colors space-y-2.5 ${
                    isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
                  }`}>
                    <label className={`text-xs font-bold uppercase tracking-wider block ${
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    }`}>
                      Number Format
                    </label>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'number_only' as PageNumberFormat, label: '1, 2, 3...', sample: '1' },
                        { id: 'page_x_of_n' as PageNumberFormat, label: 'Page 1 of N', sample: `Page 1 of ${pdfData.totalPages}` },
                        { id: 'x_of_n' as PageNumberFormat, label: '1 of N', sample: `1 of ${pdfData.totalPages}` },
                        { id: 'x_slash_n' as PageNumberFormat, label: '1 / N', sample: `1 / ${pdfData.totalPages}` },
                        { id: 'page_x' as PageNumberFormat, label: 'Page 1', sample: 'Page 1' },
                        { id: 'dash_x_dash' as PageNumberFormat, label: '- 1 -', sample: '- 1 -' },
                      ].map((fmt) => {
                        const isSelected = format === fmt.id;
                        return (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() => setFormat(fmt.id)}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-purple-500 bg-purple-600/20 text-purple-400 font-bold shadow-sm'
                                : isDark
                                ? 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-700/60'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs'
                            }`}
                          >
                            <span className="font-bold text-xs block">{fmt.label}</span>
                            <span className={`text-[10px] truncate block mt-0.5 ${
                              isDark ? 'text-slate-400' : 'text-slate-500'
                            }`}>
                              {fmt.sample}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. NUMBERING SCOPE & START NUMBER */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Scope Selector */}
                    <div className={`p-3.5 rounded-2xl border transition-colors space-y-2 ${
                      isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
                    }`}>
                      <label className={`text-xs font-bold uppercase tracking-wider block ${
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      }`}>
                        Page Scope
                      </label>
                      <select
                        value={scope}
                        onChange={(e) => setScope(e.target.value as PageNumberScope)}
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-bold focus:outline-none focus:border-purple-500 cursor-pointer ${
                          isDark
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-white border-slate-300 text-slate-800 shadow-2xs'
                        }`}
                      >
                        <option value="all_pages">All Pages (1 to {pdfData.totalPages})</option>
                        <option value="exclude_first">Exclude First Page (Cover)</option>
                        <option value="custom_range">Custom Range (e.g. 2-5)</option>
                      </select>

                      {scope === 'custom_range' && (
                        <input
                          type="text"
                          value={customRangeStr}
                          onChange={(e) => setCustomRangeStr(e.target.value)}
                          placeholder="e.g. 2-5, 8"
                          className={`w-full px-3 py-1.5 mt-1 rounded-xl border text-xs focus:outline-none focus:border-purple-500 ${
                            isDark
                              ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500'
                              : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 shadow-2xs'
                          }`}
                        />
                      )}
                    </div>

                    {/* Start Number */}
                    <div className={`p-3.5 rounded-2xl border transition-colors space-y-2 ${
                      isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
                    }`}>
                      <label className={`text-xs font-bold uppercase tracking-wider block ${
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      }`}>
                        Start Numbering At
                      </label>
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => setStartNumber((n) => Math.max(1, n - 1))}
                          className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                            isDark
                              ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                              : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800 shadow-2xs'
                          }`}
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={9999}
                          value={startNumber}
                          onChange={(e) => setStartNumber(Math.max(1, parseInt(e.target.value, 10) || 1))}
                          className={`w-16 text-center px-2 py-1.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-purple-500 ${
                            isDark
                              ? 'bg-slate-800 border-slate-700 text-white'
                              : 'bg-white border-slate-300 text-slate-800 shadow-2xs'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setStartNumber((n) => n + 1)}
                          className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                            isDark
                              ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                              : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800 shadow-2xs'
                          }`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Default: 1</span>
                      </div>
                    </div>
                  </div>

                  {/* 5. TYPOGRAPHY & COLOR STYLING */}
                  <div className={`p-3.5 rounded-2xl border transition-colors space-y-3 ${
                    isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
                  }`}>
                    <label className={`text-xs font-bold uppercase tracking-wider block ${
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    }`}>
                      Style & Appearance
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Font Family */}
                      <div>
                        <span className={`text-[11px] block mb-1 font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          Font Family
                        </span>
                        <select
                          value={fontStyle}
                          onChange={(e) => setFontStyle(e.target.value as PageNumberFontStyle)}
                          className={`w-full px-2.5 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-purple-500 cursor-pointer ${
                            isDark
                              ? 'bg-slate-800 border-slate-700 text-white'
                              : 'bg-white border-slate-300 text-slate-800 shadow-2xs'
                          }`}
                        >
                          <option value="Helvetica">Helvetica (Sans-Serif)</option>
                          <option value="Helvetica-Bold">Helvetica Bold</option>
                          <option value="Times-Roman">Times (Serif)</option>
                          <option value="Times-Bold">Times Bold</option>
                          <option value="Courier">Courier (Monospace)</option>
                          <option value="Courier-Bold">Courier Bold</option>
                        </select>
                      </div>

                      {/* Font Size */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            Font Size
                          </span>
                          <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded border ${
                            isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
                          }`}>
                            {fontSize} pt
                          </span>
                        </div>
                        <input
                          type="range"
                          min={8}
                          max={24}
                          step={1}
                          value={fontSize}
                          onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                          className={`w-full h-2 rounded-lg cursor-pointer accent-purple-600 ${
                            isDark ? 'bg-slate-700/80' : 'bg-slate-200'
                          }`}
                        />
                      </div>
                    </div>

                    {/* Color Swatches */}
                    <div>
                      <span className={`text-[11px] block mb-1.5 font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        Text Color
                      </span>
                      <div className="flex items-center space-x-2">
                        {AVAILABLE_PAGE_NUMBER_COLORS.map((c) => {
                          const isSelected = selectedColor.id === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setSelectedColor(c)}
                              title={c.name}
                              className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                                isSelected ? 'scale-110 ring-2 ring-purple-500 border-white' : 'border-slate-400/40 hover:scale-105'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            >
                              {isSelected && (
                                <Check
                                  className={`w-3.5 h-3.5 ${
                                    c.id === 'white' ? 'text-black' : 'text-white'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                        <span className={`text-xs ml-2 font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                          {selectedColor.name}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ACTION CTA */}
                  <button
                    type="button"
                    onClick={handleApplyPageNumbers}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 text-white font-extrabold text-sm shadow-xl shadow-purple-500/20 hover:opacity-95 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Apply Page Numbers to PDF</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: PROCESSING PROGRESS */}
        {step === 2 && (
          <div className="p-8 sm:p-14 text-center flex-1 flex flex-col items-center justify-center space-y-6">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-xl animate-pulse">
              <Sparkles className="w-10 h-10" />
            </div>

            <div className="space-y-2 max-w-sm">
              <h4 className="font-extrabold text-xl text-white">Numbering PDF Pages</h4>
              <p className="text-xs text-slate-400">{progressStage}</p>
            </div>

            <div className="w-full max-w-md bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700/80">
              <div
                className="bg-gradient-to-r from-purple-500 via-indigo-500 to-pink-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-xs font-mono text-purple-400 font-bold">{progressPercent}%</span>
          </div>
        )}

        {/* STEP 3: COMPLETION & EXPORT / SHARE */}
        {step === 3 && resultSummary && (
          <div className="p-6 sm:p-8 overflow-y-auto flex-1 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto shadow-lg">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className={`font-extrabold text-xl ${isDark ? 'text-white' : 'text-slate-900'}`}>Numbered PDF Ready!</h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Page numbers were layered onto your document with exact centimeter alignment and 100% vector fidelity.
              </p>
            </div>

            {/* SUMMARY CARD */}
            <div className={`p-5 rounded-3xl border space-y-3.5 ${
              isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
            }`}>
              <div className={`flex items-center justify-between border-b pb-3 ${
                isDark ? 'border-slate-700/60' : 'border-slate-200'
              }`}>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-500/30 text-purple-600 flex items-center justify-center">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className={`font-bold text-sm truncate max-w-[200px] sm:max-w-xs ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}>
                      {resultSummary.fileName}
                    </h4>
                    <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {resultSummary.sizeFormatted} • {resultSummary.totalPages} Total Pages ({resultSummary.numberedPagesCount} Numbered)
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <div className={`p-2.5 rounded-2xl border ${
                  isDark ? 'bg-slate-800/80 border-slate-700/60' : 'bg-white border-slate-200 shadow-2xs'
                }`}>
                  <span className={`text-[10px] block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Position</span>
                  <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{resultSummary.positionLabel}</span>
                </div>
                <div className={`p-2.5 rounded-2xl border ${
                  isDark ? 'bg-slate-800/80 border-slate-700/60' : 'bg-white border-slate-200 shadow-2xs'
                }`}>
                  <span className={`text-[10px] block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Distance</span>
                  <span className={`font-bold ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>{resultSummary.distanceLabel}</span>
                </div>
                <div className={`p-2.5 rounded-2xl border ${
                  isDark ? 'bg-slate-800/80 border-slate-700/60' : 'bg-white border-slate-200 shadow-2xs'
                }`}>
                  <span className={`text-[10px] block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Format</span>
                  <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{resultSummary.formatLabel}</span>
                </div>
                <div className={`p-2.5 rounded-2xl border ${
                  isDark ? 'bg-slate-800/80 border-slate-700/60' : 'bg-white border-slate-200 shadow-2xs'
                }`}>
                  <span className={`text-[10px] block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Font & Size</span>
                  <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{resultSummary.fontStyle}, {resultSummary.fontSize}pt</span>
                </div>
                <div className={`p-2.5 rounded-2xl border ${
                  isDark ? 'bg-slate-800/80 border-slate-700/60' : 'bg-white border-slate-200 shadow-2xs'
                }`}>
                  <span className={`text-[10px] block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Color</span>
                  <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{resultSummary.colorName}</span>
                </div>
              </div>
            </div>

            {/* ONLY EXPORT & SHARE AS PRIMARY ACTIONS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* PRIMARY ACTION 1: EXPORT (DOWNLOAD) */}
              <a
                href={resultSummary.blobUrl}
                download={resultSummary.fileName}
                className="py-3.5 px-6 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 text-white font-extrabold text-sm shadow-xl shadow-purple-500/20 hover:opacity-95 transition-all flex items-center justify-center space-x-2"
              >
                <Download className="w-5 h-5" />
                <span>Export (Download PDF)</span>
              </a>

              {/* PRIMARY ACTION 2: SHARE */}
              <button
                type="button"
                onClick={handleShare}
                className={`py-3.5 px-6 rounded-2xl border font-bold text-sm transition-colors flex items-center justify-center space-x-2 cursor-pointer ${
                  isDark
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                    : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800 shadow-2xs'
                }`}
              >
                <Share2 className="w-5 h-5 text-purple-500" />
                <span>Share Numbered PDF</span>
              </button>
            </div>

            {/* Number another PDF / Done */}
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setPdfData(null);
                  setPreviewCanvasUrl(null);
                  setResultSummary(null);
                  setStep(1);
                }}
                className={`text-xs inline-flex items-center space-x-1.5 underline cursor-pointer ${
                  isDark ? 'text-slate-400 hover:text-purple-300' : 'text-slate-500 hover:text-purple-600'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Number Another PDF</span>
              </button>
            </div>
          </div>
        )}

        {/* ERROR MODAL */}
        {errorModal && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className={`border rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <div className="flex items-center space-x-3 text-rose-500">
                <AlertCircle className="w-6 h-6 shrink-0" />
                <h4 className={`font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>{errorModal.title}</h4>
              </div>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{errorModal.message}</p>
              <button
                onClick={() => setErrorModal(null)}
                className={`w-full py-2.5 rounded-xl font-bold text-xs cursor-pointer ${
                  isDark ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
