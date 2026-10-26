import React, { useState, useRef } from 'react';
import {
  FileText,
  Upload,
  X,
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  RefreshCw,
  Sparkles,
  AlertCircle,
  FileCheck,
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import { WordParserService, WordParseResult } from '../services/wordParserService';
import { WordToPdfService, ConvertedPdfResult } from '../services/wordToPdfService';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, PageBreak } from 'docx';

interface WordToPdfConverterProps {
  themeMode: 'dark' | 'light' | 'system';
  onClose: () => void;
  onPdfGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const WordToPdfConverter: React.FC<WordToPdfConverterProps> = ({
  themeMode,
  onClose,
  onPdfGenerated,
  triggerToast,
}) => {
  const isDark = themeMode === 'dark' || themeMode === 'system';

  // Selected Word File (staged, not automatically converted)
  const [selectedFile, setSelectedFile] = useState<File | Blob | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileSizeFormatted, setFileSizeFormatted] = useState<string>('');
  const [fileSizeBytes, setFileSizeBytes] = useState<number>(0);

  // Conversion flow states: 'idle' | 'converting' | 'success' | 'error'
  const [conversionState, setConversionState] = useState<'idle' | 'converting' | 'success' | 'error'>('idle');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressStatus, setProgressStatus] = useState<string>('Preparing document...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Converted result
  const [convertedResult, setConvertedResult] = useState<ConvertedPdfResult | null>(null);

  // Drag-and-drop state
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Format bytes helper
  const formatBytes = (bytes: number): string => {
    if (bytes >= 1024 * 1024) {
      return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  };

  // Stage a selected file (DO NOT convert automatically)
  const handleSelectFile = (file: File | Blob, name: string) => {
    setSelectedFile(file);
    setFileName(name);
    const size = file.size;
    setFileSizeBytes(size);
    setFileSizeFormatted(formatBytes(size));
    setConversionState('idle');
    setErrorMessage(null);
    setConvertedResult(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      handleSelectFile(file, file.name);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.docx') || lower.endsWith('.doc')) {
        handleSelectFile(file, file.name);
      } else {
        triggerToast('Please select a valid .DOCX or .DOC Word document.');
      }
    }
  };

  // Instant sample DOCX creator with multi-page layout, tables, formatting, and page break
  const handleLoadSampleDocx = async () => {
    try {
      const sampleDoc = new Document({
        title: 'Project Specification & Academic Overview',
        description: 'UNITRO Sample Word Document for True PDF Layout Rendering',
        sections: [
          {
            properties: {
              page: {
                margin: {
                  top: 1440, // 1 inch = 1440 twips
                  bottom: 1440,
                  left: 1440,
                  right: 1440,
                },
              },
            },
            children: [
              // PAGE 1: Title & Executive Overview
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Autonomous Edge Computing Architecture',
                    bold: true,
                    size: 32, // 16pt
                    color: '1E3A8A', // Navy blue
                  }),
                ],
                spacing: { after: 120 },
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'UNITRO Research & Systems Engineering Department',
                    italics: true,
                    size: 20, // 10pt
                    color: '64748B',
                  }),
                ],
                spacing: { after: 240 },
              }),
              new Paragraph({
                text: '1. Executive Summary',
                heading: HeadingLevel.HEADING_1,
                spacing: { before: 180, after: 100 },
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'This technical document presents an empirical evaluation of distributed edge nodes. Micro-sensor telemetry is processed with ',
                  }),
                  new TextRun({
                    text: 'sub-millisecond latency',
                    bold: true,
                  }),
                  new TextRun({
                    text: ' using local hardware acceleration, guaranteeing continuous operation even during transient wide-area network partition events.',
                    italics: true,
                  }),
                ],
                spacing: { after: 180 },
              }),

              // Formatted Table with headers and borders
              new Paragraph({
                text: '2. Core System Metrics & Specifications',
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 180, after: 100 },
              }),
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        children: [new Paragraph({ children: [new TextRun({ text: 'Parameter', bold: true, color: '0F172A' })] })],
                        shading: { fill: 'E2E8F0', type: ShadingType.CLEAR },
                        width: { size: 40, type: WidthType.PERCENTAGE },
                      }),
                      new TableCell({
                        children: [new Paragraph({ children: [new TextRun({ text: 'Target Threshold', bold: true, color: '0F172A' })] })],
                        shading: { fill: 'E2E8F0', type: ShadingType.CLEAR },
                        width: { size: 30, type: WidthType.PERCENTAGE },
                      }),
                      new TableCell({
                        children: [new Paragraph({ children: [new TextRun({ text: 'Measured Value', bold: true, color: '0F172A' })] })],
                        shading: { fill: 'E2E8F0', type: ShadingType.CLEAR },
                        width: { size: 30, type: WidthType.PERCENTAGE },
                      }),
                    ],
                  }),
                  new TableRow({
                    children: [
                      new TableCell({
                        children: [new Paragraph({ text: 'Edge Processing Latency' })],
                        width: { size: 40, type: WidthType.PERCENTAGE },
                      }),
                      new TableCell({
                        children: [new Paragraph({ text: '< 25.0 ms' })],
                        width: { size: 30, type: WidthType.PERCENTAGE },
                      }),
                      new TableCell({
                        children: [new Paragraph({ children: [new TextRun({ text: '8.4 ms (Pass)', bold: true, color: '16A34A' })] })],
                        width: { size: 30, type: WidthType.PERCENTAGE },
                      }),
                    ],
                  }),
                  new TableRow({
                    children: [
                      new TableCell({
                        children: [new Paragraph({ text: 'Bandwidth Compression' })],
                        width: { size: 40, type: WidthType.PERCENTAGE },
                      }),
                      new TableCell({
                        children: [new Paragraph({ text: '> 3.0x Ratio' })],
                        width: { size: 30, type: WidthType.PERCENTAGE },
                      }),
                      new TableCell({
                        children: [new Paragraph({ children: [new TextRun({ text: '4.2x Ratio (Pass)', bold: true, color: '16A34A' })] })],
                        width: { size: 30, type: WidthType.PERCENTAGE },
                      }),
                    ],
                  }),
                  new TableRow({
                    children: [
                      new TableCell({
                        children: [new Paragraph({ text: 'Offline Queue Capacity' })],
                        width: { size: 40, type: WidthType.PERCENTAGE },
                      }),
                      new TableCell({
                        children: [new Paragraph({ text: '100,000 Records' })],
                        width: { size: 30, type: WidthType.PERCENTAGE },
                      }),
                      new TableCell({
                        children: [new Paragraph({ children: [new TextRun({ text: '250,000 Records', bold: true, color: '16A34A' })] })],
                        width: { size: 30, type: WidthType.PERCENTAGE },
                      }),
                    ],
                  }),
                ],
              }),

              new Paragraph({
                children: [
                  new TextRun({ text: '• Real-Time Synchronous Protocol: Telemetry queues stream over secure TLS 1.3 channels.' }),
                ],
                spacing: { before: 140, after: 60 },
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: '• Cryptographic Signing: All payload envelopes include Ed25519 node signatures.' }),
                ],
                spacing: { after: 180 },
              }),

              // PAGE BREAK: Transition to Page 2
              new Paragraph({
                children: [new PageBreak()],
              }),

              // PAGE 2: Architecture Methodology & Security Framework
              new Paragraph({
                text: '3. Security Matrix & Cryptographic Assurance',
                heading: HeadingLevel.HEADING_1,
                spacing: { before: 180, after: 120 },
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'On-device trusted execution environments (TEE) isolate credential storage from the application runtime. Even in the event of peripheral compromise, master encryption keys remain unextractable from hardware fuses.',
                  }),
                ],
                spacing: { after: 180 },
              }),
              new Paragraph({
                text: '4. Empirical Verification & Conclusion',
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 180, after: 100 },
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Over 2,000 hours of continuous simulation across 500 edge nodes demonstrated 99.999% data integrity with zero telemetry loss. The architecture meets all strict mission-critical standards.',
                  }),
                ],
                spacing: { after: 200 },
              }),
            ],
          },
        ],
      });

      const blob = await Packer.toBlob(sampleDoc);
      handleSelectFile(blob, 'Project_Specification.docx');
      triggerToast('Loaded sample .DOCX Word file (2 Pages with tables & formatting)');
    } catch (err: any) {
      console.error('Failed to generate sample DOCX:', err);
      triggerToast('Could not load sample DOCX file.');
    }
  };

  // Convert to PDF triggered ONLY when the user clicks the button
  const handleConvertToPdf = async () => {
    if (!selectedFile) {
      triggerToast('Please select a .DOCX Word file first.');
      return;
    }

    setConversionState('converting');
    setProgressPercent(10);
    setProgressStatus('Initializing DOCX layout renderer...');
    setErrorMessage(null);

    try {
      const pdfBaseName = fileName.replace(/\.(docx|doc)$/i, '') + '.pdf';

      // True DOCX layout-rendering approach preserving exact margins, fonts, tables, borders & pagination
      const result: ConvertedPdfResult = await WordToPdfService.convertWordToPdf(
        selectedFile,
        pdfBaseName,
        (status, percent) => {
          setProgressStatus(status);
          setProgressPercent(percent);
        }
      );

      setConvertedResult(result);
      setConversionState('success');
      setProgressPercent(100);

      // Register with UNITRO files list
      const convertedFileItem: ConvertedPdfFile = {
        id: `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: result.fileName,
        category: 'PDFs',
        size: result.sizeFormatted,
        bytes: result.sizeBytes,
        date: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        starred: false,
        pageCount: result.pageCount,
        pdfUrl: result.blobUrl,
        blob: result.pdfBlob,
      };

      onPdfGenerated(convertedFileItem);
      triggerToast('Word document successfully converted to PDF with exact layout preserved!');
    } catch (err: any) {
      console.error('Conversion failed:', err);
      setConversionState('error');
      setErrorMessage(err?.message || 'Failed to convert Word document to PDF. Please ensure the file is a valid .DOCX file.');
    }
  };

  // Download converted PDF
  const handleDownloadPdf = () => {
    if (!convertedResult) return;
    const a = document.createElement('a');
    a.href = convertedResult.blobUrl;
    a.download = convertedResult.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    triggerToast('Downloading PDF file...');
  };

  // Open PDF in new tab
  const handleOpenPdf = () => {
    if (!convertedResult) return;
    window.open(convertedResult.blobUrl, '_blank');
  };

  // Reset to pick another file
  const handleReset = () => {
    setSelectedFile(null);
    setFileName('');
    setFileSizeFormatted('');
    setFileSizeBytes(0);
    setConversionState('idle');
    setConvertedResult(null);
    setErrorMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md">
      <div
        className={`w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl shadow-2xl border overflow-hidden transition-colors duration-200 ${
          isDark
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/80 dark:border-slate-800/80 shrink-0">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-500/20 shadow-xs">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                  Word to PDF
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-none mt-0.5">
                  Convert .DOCX documents to high-quality PDF
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Hidden File Input */}
          <input
            type="file"
            ref={fileInputRef}
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.doc"
            onChange={handleInputChange}
            className="hidden"
          />

          {/* STATE 1: Idle - Select or Display Staged File */}
          {conversionState === 'idle' && (
            <div className="space-y-4">
              {!selectedFile ? (
                // Dropzone / File Selector
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
                    isDragging
                      ? 'border-blue-500 bg-blue-500/10 scale-[0.99]'
                      : 'border-slate-300 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/40 hover:border-blue-400 dark:hover:border-blue-500/60 hover:bg-slate-50 dark:hover:bg-slate-950/70'
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3.5 border border-blue-500/20 shadow-xs">
                    <Upload className="w-7 h-7" />
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white mb-1">
                    Select or drop a Word document (.DOCX)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mb-4">
                    Choose any Microsoft Word .docx file from your device to convert to PDF format.
                  </p>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                    >
                      Browse Files
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLoadSampleDocx();
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-750 transition-all duration-150 cursor-pointer"
                    >
                      Try Sample .DOCX
                    </button>
                  </div>
                </div>
              ) : (
                // Selected File Preview Card
                <div className="space-y-4">
                  <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 transition-all">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center space-x-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                          <FileText className="w-6 h-6" />
                          <span className="text-[9px] font-black uppercase tracking-wider -mt-0.5">DOCX</span>
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-[200px] sm:max-w-[320px]">
                            {fileName}
                          </h3>
                          <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            <span>{fileSizeFormatted}</span>
                            <span>•</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Ready to convert</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                        title="Change file"
                      >
                        Change
                      </button>
                    </div>
                  </div>

                  {/* Clear "Convert to PDF" Button (Not automatic) */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleConvertToPdf}
                      className="w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-600/20 flex items-center justify-center space-x-2 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.01] hover:shadow-lg hover:shadow-blue-600/30 active:translate-y-0 active:scale-[0.98]"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Convert to PDF</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STATE 2: Converting Progress */}
          {conversionState === 'converting' && (
            <div className="p-8 sm:p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-500/20 shadow-xs">
                <RefreshCw className="w-7 h-7 animate-spin text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                  Converting to PDF...
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {progressStatus}
                </p>
              </div>
              <div className="w-full max-w-xs space-y-1.5">
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="text-[11px] text-right font-medium text-slate-500 dark:text-slate-400">
                  {progressPercent}%
                </div>
              </div>
            </div>
          )}

          {/* STATE 3: Converted Success View */}
          {conversionState === 'success' && convertedResult && (
            <div className="space-y-4">
              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20 shadow-xs">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Conversion Complete!
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Your Word document was successfully transformed into a PDF.
                  </p>
                </div>

                {/* Converted File Card */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900 flex items-center justify-between text-left gap-3 shadow-xs">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-pink-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <FileCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate max-w-[180px] sm:max-w-[280px]">
                        {convertedResult.fileName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {convertedResult.sizeFormatted} • {convertedResult.pageCount} {convertedResult.pageCount === 1 ? 'Page' : 'Pages'}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 shrink-0">
                    PDF Ready
                  </span>
                </div>

                {/* Primary Actions */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleOpenPdf}
                    className="py-2.5 px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-xs transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-md active:translate-y-0 active:scale-[0.97] flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Open PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="py-2.5 px-3 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-md hover:shadow-blue-600/30 active:translate-y-0 active:scale-[0.97] flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>
                </div>
              </div>

              {/* Reset to convert another */}
              <button
                type="button"
                onClick={handleReset}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Convert another Word document</span>
              </button>
            </div>
          )}

          {/* STATE 4: Error State */}
          {conversionState === 'error' && (
            <div className="p-6 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/20">
                <AlertCircle className="w-6 h-6 text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Conversion Failed
                </h3>
                <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 max-w-sm mx-auto">
                  {errorMessage || 'An error occurred while converting the Word document.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
