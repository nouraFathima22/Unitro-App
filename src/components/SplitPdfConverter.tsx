import React, { useState, useRef } from 'react';
import {
  Scissors,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  Sparkles,
  Zap,
  Share2,
  ExternalLink,
  Plus,
  Trash2,
  FileText,
  FolderOpen,
  Grid,
  ListFilter,
  Layers,
  Copy,
  Clock,
  Check,
  Download,
  Eye,
  FileCheck,
  Sliders
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import {
  PdfSplitService,
  InspectedPdfForSplit,
  SplitMode,
  PageRangeSpec,
  SplitResultSummary,
  SplitPdfOutputFile
} from '../services/pdfSplitService';
import { UnitroPinkULogo } from './UnitroPinkULogo';

interface SplitPdfConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onPdfGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const SplitPdfConverter: React.FC<SplitPdfConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onPdfGenerated,
  triggerToast,
}) => {
  // Step state: 1 = File Selection & Options, 2 = Splitting Progress, 3 = Success View
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Selected PDF File for splitting
  const [pdfData, setPdfData] = useState<InspectedPdfForSplit | null>(null);

  // Selected Split Option Mode
  const [splitMode, setSplitMode] = useState<SplitMode>('extract_pages');

  // Mode 1: Extract specific pages input string & selected thumbnail indices
  const [extractPageStr, setExtractPageStr] = useState<string>('1, 3');
  const [selectedPageThumbnails, setSelectedPageThumbnails] = useState<number[]>([]);
  const [extractAsIndividualPdfs, setExtractAsIndividualPdfs] = useState<boolean>(false);

  // Mode 2: Split by Page Ranges
  const [ranges, setRanges] = useState<PageRangeSpec[]>([
    { id: 'r_1', startPage: 1, endPage: 2 },
    { id: 'r_2', startPage: 3, endPage: 4 },
  ]);

  // Conversion Progress state
  const [conversionProgress, setConversionProgress] = useState<number>(0);
  const [progressStatus, setProgressStatus] = useState<string>('Preparing...');
  const [isSplitting, setIsSplitting] = useState<boolean>(false);

  // Generated Split Result Summary
  const [outputFiles, setOutputFiles] = useState<SplitPdfOutputFile[]>([]);
  const [splitDateCreated, setSplitDateCreated] = useState<string>('');

  // Material 3 Error Modal
  const [errorModal, setErrorModal] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load a sample multi-page PDF for instant testing
  const loadSamplePdf = async () => {
    try {
      const sampleText = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Count 8/Kids[3 0 R 4 0 R 5 0 R 6 0 R 7 0 R 8 0 R 9 0 R 10 0 R]>>endobj
3 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R>>endobj
4 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R>>endobj
5 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R>>endobj
6 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R>>endobj
7 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R>>endobj
8 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R>>endobj
9 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R>>endobj
10 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R>>endobj
xref
0 11
0000000000 65535 f
0000000009 00000 n
0000000052 00000 n
0000000160 00000 n
0000000218 00000 n
0000000276 00000 n
0000000334 00000 n
0000000392 00000 n
0000000450 00000 n
0000000508 00000 n
0000000566 00000 n
trailer<</Size 11/Root 1 0 R>>
startxref
624
%%EOF`;
      const blob = new Blob([sampleText], { type: 'application/pdf' });
      const inspected = await PdfSplitService.inspectPdf(blob, 'UNITRO_Annual_Report.pdf');

      setPdfData(inspected);
      setExtractPageStr('1, 3, 5');
      setSelectedPageThumbnails([0, 2, 4]);
      setRanges([
        { id: 'r_1', startPage: 1, endPage: 4 },
        { id: 'r_2', startPage: 5, endPage: 8 },
      ]);
      triggerToast('Loaded sample 8-page PDF file');
    } catch (e: any) {
      console.error('Failed to load sample PDF:', e);
      setErrorModal('Error reading sample PDF document. Please select a local PDF file.');
    }
  };

  // Handle single PDF file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorModal('Please select a valid PDF file (.pdf).');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const inspected = await PdfSplitService.inspectPdf(file);

      if (inspected.isEncrypted) {
        setErrorModal(`"${inspected.fileName}" is password protected. Please remove password protection before splitting.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      if (inspected.isCorrupted) {
        setErrorModal(`"${inspected.fileName}" appears to be corrupted or invalid.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      setPdfData(inspected);

      // Pre-populate defaults based on total pages
      if (inspected.pageCount > 1) {
        setExtractPageStr(`1, ${inspected.pageCount}`);
        setSelectedPageThumbnails([0, inspected.pageCount - 1]);
        const mid = Math.ceil(inspected.pageCount / 2);
        setRanges([
          { id: 'r_1', startPage: 1, endPage: mid },
          { id: 'r_2', startPage: mid + 1, endPage: inspected.pageCount },
        ]);
      } else {
        setExtractPageStr('1');
        setSelectedPageThumbnails([0]);
        setRanges([{ id: 'r_1', startPage: 1, endPage: 1 }]);
      }

      triggerToast(`Loaded ${inspected.fileName} (${inspected.pageCount} pages)`);
    } catch (err: any) {
      console.error('File parsing error:', err);
      setErrorModal('Failed to read PDF file. The file may be corrupt or missing read permissions.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Toggle selection of page thumbnail
  const togglePageThumbnail = (pageIdx: number) => {
    let nextSelected: number[];
    if (selectedPageThumbnails.includes(pageIdx)) {
      nextSelected = selectedPageThumbnails.filter((i) => i !== pageIdx);
    } else {
      nextSelected = [...selectedPageThumbnails, pageIdx].sort((a, b) => a - b);
    }
    setSelectedPageThumbnails(nextSelected);

    // Sync extract string (1-indexed for display)
    if (nextSelected.length > 0) {
      setExtractPageStr(nextSelected.map((i) => i + 1).join(', '));
    } else {
      setExtractPageStr('');
    }
  };

  // Sync extract page string input changes
  const handleExtractStringChange = (val: string) => {
    setExtractPageStr(val);
    if (!pdfData) return;

    try {
      const parsedIndices = PdfSplitService.parsePageSpecification(val, pdfData.pageCount);
      setSelectedPageThumbnails(parsedIndices);
    } catch (e) {
      // Ignore intermediate typing errors
    }
  };

  // Auto generate range intervals (e.g. every 100 pages for 500-page PDF)
  const generateRangeChunks = (chunkSize: number) => {
    if (!pdfData) return;
    const newRanges: PageRangeSpec[] = [];
    let start = 1;

    while (start <= pdfData.pageCount) {
      const end = Math.min(pdfData.pageCount, start + chunkSize - 1);
      newRanges.push({
        id: 'r_' + Date.now() + '_' + start,
        startPage: start,
        endPage: end,
      });
      start = end + 1;
    }

    setRanges(newRanges);
    triggerToast(`Created ${newRanges.length} range chunk(s) of ${chunkSize} pages`);
  };

  // Add a new range spec
  const addRangeSpec = () => {
    if (!pdfData) return;
    const lastRange = ranges[ranges.length - 1];
    const newStart = lastRange ? Math.min(pdfData.pageCount, lastRange.endPage + 1) : 1;
    const newEnd = pdfData.pageCount;

    setRanges((prev) => [
      ...prev,
      {
        id: 'r_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5),
        startPage: newStart,
        endPage: newEnd,
      },
    ]);
  };

  // Remove range spec
  const removeRangeSpec = (id: string) => {
    setRanges((prev) => prev.filter((r) => r.id !== id));
  };

  // Update specific range spec
  const updateRangeSpec = (id: string, startPage: number, endPage: number) => {
    setRanges((prev) =>
      prev.map((r) => (r.id === id ? { ...r, startPage, endPage } : r))
    );
  };

  // Start Split Process
  const startSplit = async () => {
    if (!pdfData) {
      setErrorModal('Please select a PDF file to split.');
      return;
    }

    if (splitMode === 'extract_pages' && (!extractPageStr || extractPageStr.trim() === '') && selectedPageThumbnails.length === 0) {
      setErrorModal('Please specify or tap page thumbnails to select pages to extract.');
      return;
    }

    if (splitMode === 'page_ranges') {
      try {
        PdfSplitService.validatePageRanges(ranges, pdfData.pageCount);
      } catch (err: any) {
        setErrorModal(err.message || 'Invalid page range specified.');
        return;
      }
    }

    setIsSplitting(true);
    setStep(2);
    setConversionProgress(10);
    setProgressStatus('Loading PDF...');

    try {
      const result = await PdfSplitService.splitPdf(
        pdfData,
        splitMode,
        {
          extractPageStr,
          ranges,
          selectedPageThumbnails,
          extractAsIndividualPdfs: extractAsIndividualPdfs,
        },
        (status, percent) => {
          setProgressStatus(status);
          setConversionProgress(percent);
        }
      );

      // Save generated split PDFs into app state & PDF Folder
      for (const item of result.pdfFiles) {
        const newPdfFile: ConvertedPdfFile = {
          id: item.id || ('pdf_split_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6)),
          name: item.fileName,
          category: 'PDFs',
          size: item.sizeFormatted,
          bytes: item.sizeBytes,
          date: result.dateCreated,
          starred: false,
          pageCount: item.pageCount,
          pdfUrl: item.blobUrl,
          blob: item.pdfBlob,
        };
        onPdfGenerated(newPdfFile);
      }

      setOutputFiles(result.pdfFiles);
      setSplitDateCreated(result.dateCreated);
      setStep(3);
      triggerToast(`Split into ${result.pdfCount} PDF document(s) successfully!`);
    } catch (err: any) {
      console.error('Split error:', err);
      setErrorModal(err.message || 'Error occurred during PDF split execution.');
      setStep(1);
    } finally {
      setIsSplitting(false);
    }
  };

  // Individual file actions in Step 3
  const handleOpenSingleFile = (file: SplitPdfOutputFile) => {
    if (file.blobUrl) {
      window.open(file.blobUrl, '_blank');
      triggerToast(`Opening ${file.fileName}`);
    }
  };

  const handleShareSingleFile = async (file: SplitPdfOutputFile) => {
    if (navigator.share && file.pdfBlob) {
      try {
        const f = new File([file.pdfBlob], file.fileName, { type: 'application/pdf' });
        await navigator.share({
          files: [f],
          title: file.fileName,
          text: `Split PDF from UNITRO PDF Tools`,
        });
        triggerToast(`Shared ${file.fileName}`);
        return;
      } catch (e) {
        console.warn('Share cancelled:', e);
      }
    }
    // Fallback export / notification
    handleExportSingleFile(file);
  };

  const handleExportSingleFile = (file: SplitPdfOutputFile) => {
    const a = document.createElement('a');
    a.href = file.blobUrl;
    a.download = file.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    triggerToast(`Exported ${file.fileName}`);
  };

  const handleDeleteSingleFile = (id: string) => {
    setOutputFiles((prev) => {
      const next = prev.filter((f) => f.id !== id);
      if (next.length === 0) {
        triggerToast('All output files removed.');
      } else {
        triggerToast('Removed 1 output file.');
      }
      return next;
    });
  };

  // Batch actions
  const handleExportAll = () => {
    outputFiles.forEach((file, i) => {
      setTimeout(() => {
        handleExportSingleFile(file);
      }, i * 300);
    });
    triggerToast(`Exporting all ${outputFiles.length} PDF file(s)...`);
  };

  const handleShareAll = async () => {
    if (navigator.share && outputFiles.length > 0) {
      try {
        const filesToShare = outputFiles.map(
          (f) => new File([f.pdfBlob], f.fileName, { type: 'application/pdf' })
        );
        await navigator.share({
          files: filesToShare,
          title: `Split PDFs (${outputFiles.length} files)`,
          text: 'Split PDF collection generated with UNITRO PDF Tools',
        });
        triggerToast('Shared split files');
        return;
      } catch (e) {
        console.warn('Share cancelled or unsupported:', e);
      }
    }
    handleExportAll();
  };

  return (
    <div className={`fixed inset-0 z-50 backdrop-blur-xl flex flex-col justify-between overflow-y-auto p-4 sm:p-6 animate-fade-in transition-colors ${
      themeMode === 'dark' ? 'bg-slate-950/95 text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Header Bar */}
      <div className={`max-w-3xl w-full mx-auto flex items-center justify-between border-b pb-3 mb-4 ${
        themeMode === 'dark' ? 'border-slate-800' : 'border-slate-200'
      }`}>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              if (step === 2 || step === 3) setStep(1);
              else onClose();
            }}
            className={`p-2 rounded-2xl border active:scale-95 transition-all flex items-center space-x-1 cursor-pointer ${
              themeMode === 'dark'
                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-100 shadow-sm'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
            <span className="text-xs font-bold pr-1">Back</span>
          </button>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-pink-600 to-rose-600 flex items-center justify-center text-white shadow-md">
              <Scissors className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className={`text-base sm:text-lg font-black ${
                themeMode === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>Split PDF</h2>
              <p className={`text-xs ${
                themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
              }`}>Extract pages, split by ranges, or separate into single pages</p>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className={`p-2 rounded-2xl border active:scale-95 transition-all cursor-pointer ${
            themeMode === 'dark'
              ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900 shadow-sm'
          }`}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main View Area */}
      <div className="max-w-3xl w-full mx-auto flex-1 space-y-6">
        {/* STEP 1: FILE SELECTION & PAGE PREVIEWS / OPTIONS */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            {!pdfData ? (
              /* Dropzone Card */
              <div className={`p-6 sm:p-8 rounded-3xl border-2 border-dashed text-center space-y-5 transition-all shadow-xl ${
                themeMode === 'dark'
                  ? 'bg-slate-900 border-slate-800 hover:border-pink-500/50'
                  : 'bg-white border-slate-200 hover:border-pink-400'
              }`}>
                <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-purple-600 via-pink-600 to-pink-500 text-white mx-auto flex items-center justify-center shadow-xl shadow-pink-500/20">
                  <Scissors className="w-8 h-8" />
                </div>

                <div className="space-y-1">
                  <h3 className={`text-base font-extrabold ${
                    themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                  }`}>Select PDF to Split</h3>
                  <p className={`text-xs max-w-sm mx-auto ${
                    themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Select a PDF file from your device storage to extract pages, split by page ranges, or separate every page.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 text-white font-extrabold text-xs flex items-center justify-center space-x-2 shadow-xl active:scale-95 hover:opacity-90 transition-all cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Select PDF File</span>
                  </button>

                  <button
                    onClick={loadSamplePdf}
                    className={`w-full sm:w-auto px-5 py-3.5 rounded-2xl font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all cursor-pointer ${
                      themeMode === 'dark'
                        ? 'bg-purple-950/40 border border-purple-500/30 text-purple-200 hover:bg-purple-900/40'
                        : 'bg-purple-50 border border-purple-200 text-purple-700 hover:bg-purple-100'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-pink-500" />
                    <span>Load Sample PDF</span>
                  </button>
                </div>
              </div>
            ) : (
              /* PDF Info + Thumbnail Previews + Split Options */
              <div className="space-y-5">
                {/* PDF Details Card */}
                <div className={`p-4 sm:p-5 rounded-3xl border space-y-4 shadow-xl ${
                  themeMode === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3.5 min-w-0 pr-2">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 p-0.5 shadow-lg shrink-0">
                        <div className={`w-full h-full rounded-[14px] flex items-center justify-center ${
                          themeMode === 'dark' ? 'bg-slate-950' : 'bg-white'
                        }`}>
                          <FileText className="w-6 h-6 text-pink-500" />
                        </div>
                      </div>
                      <div className="min-w-0">
                        <h3 className={`font-extrabold text-sm truncate max-w-[240px] sm:max-w-md ${
                          themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                        }`}>
                          {pdfData.fileName}
                        </h3>
                        <p className={`text-[10px] font-mono mt-0.5 ${
                          themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                        }`}>
                          Size: <span className="text-pink-500 font-bold">{pdfData.sizeFormatted}</span> • Total Pages: <span className="text-emerald-500 font-bold">{pdfData.pageCount}</span>
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setPdfData(null)}
                      className={`p-1.5 rounded-xl border active:scale-90 transition-all cursor-pointer ${
                        themeMode === 'dark'
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-rose-400'
                          : 'bg-slate-100 border-slate-200 text-slate-500 hover:text-rose-600'
                      }`}
                      title="Change File"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Interactive Page Thumbnails Grid */}
                  <div className={`space-y-2 pt-2 border-t ${
                    themeMode === 'dark' ? 'border-slate-800/80' : 'border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-extrabold uppercase tracking-wider text-[10px] flex items-center space-x-1 ${
                        themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                      }`}>
                        <Grid className="w-3.5 h-3.5 text-pink-500" />
                        <span>Page Thumbnails (Tap to select)</span>
                      </span>
                      <span className="text-[10px] font-mono text-pink-500 font-bold">
                        {selectedPageThumbnails.length} of {pdfData.pageCount} selected
                      </span>
                    </div>

                    <div className={`grid grid-cols-4 sm:grid-cols-8 gap-2 max-h-40 overflow-y-auto p-1.5 rounded-2xl border ${
                      themeMode === 'dark' ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      {Array.from({ length: Math.min(500, pdfData.pageCount) }).map((_, idx) => {
                        const isSelected = selectedPageThumbnails.includes(idx);
                        return (
                          <button
                            key={idx}
                            onClick={() => togglePageThumbnail(idx)}
                            className={`p-2 rounded-xl border flex flex-col items-center justify-center space-y-1 transition-all active:scale-95 relative group cursor-pointer ${
                              isSelected
                                ? 'bg-pink-500/20 border-pink-500 text-pink-600 shadow-lg shadow-pink-500/10'
                                : themeMode === 'dark'
                                ? 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 shadow-sm'
                            }`}
                          >
                            <div className={`w-5 h-7 rounded border flex items-center justify-center text-[8px] font-bold ${
                              themeMode === 'dark'
                                ? 'bg-slate-950 border-slate-800 text-slate-300'
                                : 'bg-slate-100 border-slate-200 text-slate-700'
                            }`}>
                              {idx + 1}
                            </div>
                            <span className="text-[9px] font-mono font-bold">P{idx + 1}</span>

                            {isSelected && (
                              <div className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-pink-500 text-white flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                      {pdfData.pageCount > 500 && (
                        <div className="col-span-full text-center py-2 text-[10px] text-slate-500 font-mono">
                          Showing first 500 page thumbnails. Type custom page numbers below for full document range.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Split Mode Selector Tabs */}
                <div className={`p-4 rounded-3xl border space-y-4 shadow-xl ${
                  themeMode === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}>
                  <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 ${
                    themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                  }`}>
                    <ListFilter className="w-4 h-4 text-pink-500" />
                    <span>Select Split Method</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      onClick={() => setSplitMode('extract_pages')}
                      className={`p-3 rounded-2xl border text-left space-y-1 transition-all cursor-pointer ${
                        splitMode === 'extract_pages'
                          ? 'bg-pink-500/15 border-pink-500 shadow-lg'
                          : themeMode === 'dark'
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <Scissors className="w-4 h-4 text-pink-500" />
                        <span className={`font-bold text-xs ${
                          splitMode === 'extract_pages' ? 'text-pink-600 font-black' : ''
                        }`}>Extract Pages</span>
                      </div>
                      <p className={`text-[10px] leading-tight ${
                        themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                      }`}>Extract specific page numbers</p>
                    </button>

                    <button
                      onClick={() => setSplitMode('page_ranges')}
                      className={`p-3 rounded-2xl border text-left space-y-1 transition-all cursor-pointer ${
                        splitMode === 'page_ranges'
                          ? 'bg-pink-500/15 border-pink-500 shadow-lg'
                          : themeMode === 'dark'
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <Layers className="w-4 h-4 text-pink-500" />
                        <span className={`font-bold text-xs ${
                          splitMode === 'page_ranges' ? 'text-pink-600 font-black' : ''
                        }`}>Page Ranges</span>
                      </div>
                      <p className={`text-[10px] leading-tight ${
                        themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                      }`}>Split into range groups</p>
                    </button>

                    <button
                      onClick={() => setSplitMode('single_pages')}
                      className={`p-3 rounded-2xl border text-left space-y-1 transition-all cursor-pointer ${
                        splitMode === 'single_pages'
                          ? 'bg-pink-500/15 border-pink-500 shadow-lg'
                          : themeMode === 'dark'
                          ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <Copy className="w-4 h-4 text-pink-500" />
                        <span className={`font-bold text-xs ${
                          splitMode === 'single_pages' ? 'text-pink-600 font-black' : ''
                        }`}>Every Single Page</span>
                      </div>
                      <p className={`text-[10px] leading-tight ${
                        themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                      }`}>1 PDF per individual page</p>
                    </button>
                  </div>

                  {/* Mode Specific Controls */}
                  {splitMode === 'extract_pages' && (
                    <div className={`p-3.5 rounded-2xl border space-y-3 animate-fade-in ${
                      themeMode === 'dark' ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="space-y-1">
                        <label className={`text-[11px] font-extrabold ${
                          themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                        }`}>
                          Enter Page Numbers / Ranges to Extract:
                        </label>
                        <input
                          type="text"
                          value={extractPageStr}
                          onChange={(e) => handleExtractStringChange(e.target.value)}
                          className={`w-full border rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-pink-500 font-mono ${
                            themeMode === 'dark'
                              ? 'bg-slate-900 border-slate-800 text-white'
                              : 'bg-white border-slate-300 text-slate-900'
                          }`}
                          placeholder="e.g. 1, 3, 5-10 or 3, 9, 20"
                        />
                        <p className={`text-[10px] ${
                          themeMode === 'dark' ? 'text-slate-500' : 'text-slate-500'
                        }`}>
                          Examples: <code className="text-pink-500 font-mono">3, 9, 20</code> or <code className="text-pink-500 font-mono">1-20, 35-60</code>
                        </p>
                      </div>

                      {/* Option toggle */}
                      <div className={`pt-2 border-t flex items-center justify-between ${
                        themeMode === 'dark' ? 'border-slate-800/80' : 'border-slate-200'
                      }`}>
                        <div className="space-y-0.5 pr-2">
                          <span className={`text-xs font-bold block ${
                            themeMode === 'dark' ? 'text-slate-200' : 'text-slate-800'
                          }`}>Extract as Individual PDFs</span>
                          <span className={`text-[10px] block ${
                            themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                          }`}>
                            Generates separate files (e.g. <code className="text-pink-500">Page_3.pdf</code>, <code className="text-pink-500">Page_9.pdf</code>) instead of merging them.
                          </span>
                        </div>
                        <button
                          onClick={() => setExtractAsIndividualPdfs(!extractAsIndividualPdfs)}
                          className={`w-12 h-6 rounded-full p-0.5 transition-all duration-200 shrink-0 cursor-pointer ${
                            extractAsIndividualPdfs ? 'bg-pink-500' : themeMode === 'dark' ? 'bg-slate-800' : 'bg-slate-300'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full bg-white transition-all duration-200 transform shadow-sm ${
                              extractAsIndividualPdfs ? 'translate-x-6' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  )}

                  {splitMode === 'page_ranges' && (
                    <div className={`p-3.5 rounded-2xl border space-y-3 animate-fade-in ${
                      themeMode === 'dark' ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className={`text-[11px] font-extrabold ${
                          themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                        }`}>Custom Page Ranges:</span>
                        <div className="flex items-center space-x-1.5">
                          {pdfData.pageCount >= 50 && (
                            <button
                              onClick={() => generateRangeChunks(100)}
                              className={`px-2 py-1 rounded-xl border font-bold text-[10px] transition-all cursor-pointer ${
                                themeMode === 'dark'
                                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                              title="Split every 100 pages"
                            >
                              100-Page Parts
                            </button>
                          )}
                          <button
                            onClick={addRangeSpec}
                            className={`px-2.5 py-1 rounded-xl border font-bold text-[10px] flex items-center space-x-1 active:scale-95 transition-all cursor-pointer ${
                              themeMode === 'dark'
                                ? 'bg-pink-500/10 border-pink-500/30 text-pink-300 hover:bg-pink-500/20'
                                : 'bg-pink-50 border-pink-200 text-pink-700 hover:bg-pink-100'
                            }`}
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Range</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                        {ranges.map((range, idx) => (
                          <div
                            key={range.id}
                            className={`flex items-center space-x-2 p-2.5 rounded-xl border text-xs ${
                              themeMode === 'dark'
                                ? 'bg-slate-900 border-slate-800'
                                : 'bg-white border-slate-200 shadow-sm'
                            }`}
                          >
                            <span className="font-mono text-pink-500 font-bold text-[10px] w-14 shrink-0">
                              Part {idx + 1}:
                            </span>
                            <div className="flex items-center space-x-1.5 font-mono min-w-0 flex-1">
                              <span className={`text-[10px] ${
                                themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                              }`}>Pages</span>
                              <input
                                type="number"
                                min={1}
                                max={pdfData.pageCount}
                                value={range.startPage}
                                onChange={(e) =>
                                  updateRangeSpec(range.id, parseInt(e.target.value, 10) || 1, range.endPage)
                                }
                                className={`w-16 border rounded px-2 py-1 text-center text-xs focus:outline-none focus:border-pink-500 ${
                                  themeMode === 'dark'
                                    ? 'bg-slate-950 border-slate-800 text-white'
                                    : 'bg-slate-50 border-slate-300 text-slate-900'
                                }`}
                              />
                              <span className={`text-[10px] ${
                                themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                              }`}>to</span>
                              <input
                                type="number"
                                min={1}
                                max={pdfData.pageCount}
                                value={range.endPage}
                                onChange={(e) =>
                                  updateRangeSpec(range.id, range.startPage, parseInt(e.target.value, 10) || pdfData.pageCount)
                                }
                                className={`w-16 border rounded px-2 py-1 text-center text-xs focus:outline-none focus:border-pink-500 ${
                                  themeMode === 'dark'
                                    ? 'bg-slate-950 border-slate-800 text-white'
                                    : 'bg-slate-50 border-slate-300 text-slate-900'
                                }`}
                              />
                            </div>

                            {ranges.length > 1 && (
                              <button
                                onClick={() => removeRangeSpec(range.id)}
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-500 active:scale-90 shrink-0 cursor-pointer"
                                title="Remove range"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {splitMode === 'single_pages' && (
                    <div className={`p-3.5 rounded-2xl border text-xs space-y-1 animate-fade-in ${
                      themeMode === 'dark'
                        ? 'bg-slate-950 border-slate-800/80 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}>
                      <p className="font-bold text-pink-500">
                        Will generate {pdfData.pageCount} separate PDF file(s).
                      </p>
                      <p className={`text-[11px] ${
                        themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                      }`}>
                        Each page of <code className={themeMode === 'dark' ? 'text-slate-200' : 'text-slate-800'}>{pdfData.fileName}</code> will be saved as its own individual PDF document inside UNITRO Files/PDFs.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: SPLITTING PROGRESS & LOADING BAR */}
        {step === 2 && (
          <div className="space-y-6 text-center animate-fade-in py-10">
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-pink-500/20 animate-ping"></div>
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-400 p-1 shadow-2xl flex items-center justify-center animate-spin">
                <div className={`w-full h-full rounded-full flex items-center justify-center ${
                  themeMode === 'dark' ? 'bg-slate-950' : 'bg-white'
                }`}>
                  <RefreshCw className="w-8 h-8 text-pink-500" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className={`text-lg font-black ${
                themeMode === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>Splitting PDF Document...</h3>
              <p className="text-xs text-pink-500 font-mono font-bold animate-pulse">{progressStatus}</p>
            </div>

            {/* Progress Bar */}
            <div className="max-w-md mx-auto space-y-1.5">
              <div className={`w-full border h-3.5 rounded-full overflow-hidden p-0.5 ${
                themeMode === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-slate-200 border-slate-300'
              }`}>
                <div
                  className="bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${conversionProgress}%` }}
                ></div>
              </div>
              <div className={`flex justify-between text-[10px] font-mono font-bold ${
                themeMode === 'dark' ? 'text-slate-500' : 'text-slate-600'
              }`}>
                <span>Split Progress</span>
                <span>{conversionProgress}%</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS VIEW */}
        {step === 3 && (
          <div className="space-y-6 animate-fade-in py-2">
            {/* Header Summary Card */}
            <div className={`p-5 rounded-3xl border space-y-4 shadow-2xl ${
              themeMode === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className={`font-extrabold text-base ${
                      themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      <span className="text-pink-500 font-mono">{outputFiles.length}</span> {outputFiles.length === 1 ? 'PDF Created' : 'PDFs Created'}
                    </h3>
                    <p className={`text-xs font-mono ${
                      themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                    }`}>
                      Created Date: <span className="text-emerald-500 font-bold">{splitDateCreated}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleExportAll}
                    disabled={outputFiles.length === 0}
                    className="px-3 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-extrabold text-xs active:scale-95 transition-all flex items-center space-x-1.5 shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download All</span>
                  </button>

                  <button
                    onClick={handleShareAll}
                    disabled={outputFiles.length === 0}
                    className={`px-3 py-2 rounded-xl border font-bold text-xs active:scale-95 transition-all flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer ${
                      themeMode === 'dark'
                        ? 'bg-slate-950 border-slate-800 text-slate-200 hover:text-white'
                        : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Share2 className="w-3.5 h-3.5 text-pink-500" />
                    <span>Share All</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Multiple Generated Output Files List with Individual Actions */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs px-1">
                <span className={`font-extrabold uppercase tracking-wider text-[10px] flex items-center space-x-1.5 ${
                  themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  <FileCheck className="w-3.5 h-3.5 text-pink-500" />
                  <span>Generated Output Files ({outputFiles.length})</span>
                </span>
                <span className={`text-[10px] font-mono ${
                  themeMode === 'dark' ? 'text-slate-500' : 'text-slate-500'
                }`}>Saved in UNITRO Files/PDFs</span>
              </div>

              {outputFiles.length === 0 ? (
                <div className={`p-8 rounded-3xl border text-center text-xs ${
                  themeMode === 'dark' ? 'bg-slate-900/60 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}>
                  No output files remaining.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {outputFiles.map((file) => (
                    <div
                      key={file.id}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all shadow-md group ${
                        themeMode === 'dark'
                          ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {/* Left: File Icon & Metadata */}
                      <div className="flex items-center space-x-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-500 shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className={`font-extrabold text-xs truncate ${
                            themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                          }`} title={file.fileName}>
                            {file.fileName}
                          </h4>
                          <div className={`flex items-center space-x-2 text-[10px] font-mono mt-0.5 flex-wrap ${
                            themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                          }`}>
                            <span className="text-pink-500 font-bold">{file.pageRangeText}</span>
                            <span>•</span>
                            <span className={themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}>{file.sizeFormatted}</span>
                            <span>•</span>
                            <span className={themeMode === 'dark' ? 'text-slate-500' : 'text-slate-400'}>{file.createdTime}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Individual Actions */}
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          onClick={() => handleOpenSingleFile(file)}
                          className={`p-2 rounded-xl border active:scale-90 transition-all cursor-pointer ${
                            themeMode === 'dark'
                              ? 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                          }`}
                          title="Open PDF"
                        >
                          <Eye className="w-3.5 h-3.5 text-pink-500" />
                        </button>

                        <button
                          onClick={() => handleShareSingleFile(file)}
                          className={`p-2 rounded-xl border active:scale-90 transition-all cursor-pointer ${
                            themeMode === 'dark'
                              ? 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                          }`}
                          title="Share File"
                        >
                          <Share2 className="w-3.5 h-3.5 text-purple-500" />
                        </button>

                        <button
                          onClick={() => handleExportSingleFile(file)}
                          className={`p-2 rounded-xl border active:scale-90 transition-all cursor-pointer ${
                            themeMode === 'dark'
                              ? 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                          }`}
                          title="Export / Download"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-500" />
                        </button>

                        <button
                          onClick={() => handleDeleteSingleFile(file.id)}
                          className={`p-2 rounded-xl border active:scale-90 transition-all cursor-pointer ${
                            themeMode === 'dark'
                              ? 'bg-slate-950 border-slate-800 text-slate-500 hover:text-rose-400'
                              : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-rose-600'
                          }`}
                          title="Delete File"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setStep(1)}
                className={`px-5 py-2.5 rounded-2xl border font-bold text-xs active:scale-95 transition-all cursor-pointer ${
                  themeMode === 'dark'
                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-sm'
                }`}
              >
                Split Another PDF
              </button>

              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 text-white font-extrabold text-xs active:scale-95 transition-all shadow-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Bar for Step 1 */}
      {step === 1 && (
        <div className={`max-w-3xl w-full mx-auto border-t pt-4 mt-6 flex items-center justify-between ${
          themeMode === 'dark' ? 'border-slate-800' : 'border-slate-200'
        }`}>
          <div className={`text-xs ${
            themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
          }`}>
            {!pdfData ? 'No PDF file selected' : 'Ready to split document'}
          </div>

          <button
            disabled={!pdfData}
            onClick={startSplit}
            className={`px-6 py-3.5 rounded-2xl font-extrabold text-xs flex items-center space-x-2 transition-all cursor-pointer ${
              pdfData
                ? 'bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 text-white shadow-xl active:scale-95 hover:opacity-90'
                : themeMode === 'dark'
                ? 'bg-slate-900 border border-slate-800 text-slate-600 cursor-not-allowed'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Split PDF</span>
          </button>
        </div>
      )}

      {/* Material 3 Error Modal */}
      {errorModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className={`border rounded-3xl max-w-sm w-full p-5 text-center space-y-4 shadow-2xl ${
            themeMode === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div>
              <h4 className={`font-extrabold text-sm ${
                themeMode === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>Split PDF Validation</h4>
              <p className={`text-xs mt-1 leading-relaxed ${
                themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
              }`}>{errorModal}</p>
            </div>

            <button
              onClick={() => setErrorModal(null)}
              className="w-full py-2.5 rounded-2xl bg-pink-500 text-white font-extrabold text-xs active:scale-95 cursor-pointer"
            >
              Understand & Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

