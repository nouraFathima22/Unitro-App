import React, { useState } from 'react';
import {
  X,
  FileText,
  Upload,
  Share2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Download,
  Eye,
  Sliders,
  Zap,
  Edit3,
  Check,
  FileDown
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import {
  PdfCompressService,
  InspectedCompressPdf,
  CompressionPresetMode,
  CompressResultSummary,
} from '../services/pdfCompressService';
import { UnitroPinkULogo } from './UnitroPinkULogo';

interface CompressPdfConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onPdfGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const CompressPdfConverter: React.FC<CompressPdfConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onPdfGenerated,
  triggerToast,
}) => {
  // Step State: 1 = File Selection & Mode, 2 = Compression Progress, 3 = Result & Actions
  const [step, setStep] = useState<number>(1);

  // Loaded PDF metadata
  const [pdfData, setPdfData] = useState<InspectedCompressPdf | null>(null);

  // Compression Mode: only 'low', 'medium', or 'custom'
  const [compressMode, setCompressMode] = useState<CompressionPresetMode>('medium');
  const [customSlider, setCustomSlider] = useState<number>(50); // 10% to 90% (lower = higher compression)

  // Progress States
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [conversionProgress, setConversionProgress] = useState<number>(0);
  const [progressStage, setProgressStage] = useState<string>('Compressing document...');

  // Compression Output Result
  const [resultSummary, setResultSummary] = useState<CompressResultSummary | null>(null);

  // Rename File Modal state
  const [isRenameOpen, setIsRenameOpen] = useState<boolean>(false);
  const [renamedFileName, setRenamedFileName] = useState<string>('');

  // Error Modal State
  const [errorModal, setErrorModal] = useState<string | null>(null);

  const isDark = themeMode === 'dark';

  // Handle Local PDF Upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setErrorModal('Please select a valid PDF file (.pdf).');
        return;
      }
      try {
        const inspected = await PdfCompressService.inspectPdf(file);
        setPdfData(inspected);
        triggerToast(`Loaded "${inspected.fileName}"`);
      } catch (err: any) {
        setErrorModal(err.message || 'Error reading PDF document.');
      }
    }
  };

  // Handle Drag & Drop
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setErrorModal('Please drop a valid PDF file.');
        return;
      }
      try {
        const inspected = await PdfCompressService.inspectPdf(file);
        setPdfData(inspected);
        triggerToast(`Loaded "${inspected.fileName}"`);
      } catch (err: any) {
        setErrorModal(err.message || 'Error reading PDF document.');
      }
    }
  };

  // Load Sample PDF for Quick Testing
  const loadSamplePdf = async () => {
    try {
      const sampleText = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Count 2/Kids[3 0 R 4 0 R]>>endobj
3 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R/Contents 5 0 R>>endobj
4 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R/Contents 6 0 R>>endobj
5 0 obj<</Length 68>>stream
BT /F1 24 Tf 50 750 Td (UNITRO Document Report - Page 1) Tj ET
endstream
endobj
6 0 obj<</Length 68>>stream
BT /F1 24 Tf 50 750 Td (UNITRO Document Report - Page 2) Tj ET
endstream
endobj
xref
0 7
0000000000 65535 f
0000000009 00000 n
0000000052 00000 n
0000000118 00000 n
0000000204 00000 n
0000000290 00000 n
0000000409 00000 n
trailer<</Size 7/Root 1 0 R>>
startxref
528
%%EOF`;
      const blob = new Blob([sampleText], { type: 'application/pdf' });
      const inspected = await PdfCompressService.inspectPdf(blob, 'UNITRO_Report_Sample.pdf');
      setPdfData(inspected);
      triggerToast('Loaded sample PDF file');
    } catch (e: any) {
      setErrorModal('Failed to load sample PDF document.');
    }
  };

  // Execute Compression
  const handleCompress = async () => {
    if (!pdfData) {
      setErrorModal('Please select a PDF document first.');
      return;
    }

    setIsCompressing(true);
    setStep(2);
    setConversionProgress(15);
    setProgressStage('Compressing document...');

    try {
      const result = await PdfCompressService.compressPdf(
        pdfData,
        {
          mode: compressMode,
          customSliderValue: customSlider,
        },
        (stage, percent) => {
          setProgressStage(stage);
          setConversionProgress(percent);
        }
      );

      // Save to UNITRO Files & Storage
      const newFileRecord: ConvertedPdfFile = {
        id: result.id,
        name: result.fileName,
        category: 'PDFs',
        size: result.compressedSizeFormatted,
        bytes: result.compressedSizeBytes,
        date: 'Just now',
        starred: false,
        pageCount: result.pageCount,
        pdfUrl: result.blobUrl,
        blob: result.pdfBlob,
      };
      onPdfGenerated(newFileRecord);

      setResultSummary(result);
      setRenamedFileName(result.fileName);
      setIsCompressing(false);
      setStep(3);
      triggerToast(
        result.spaceSavedBytes > 0
          ? `Compressed successfully! Saved ${result.spaceSavedFormatted}`
          : `PDF processed successfully!`
      );
    } catch (err: any) {
      console.error('Compression failed:', err);
      setErrorModal(err.message || 'PDF compression failed. Please try again.');
      setIsCompressing(false);
      setStep(1);
    }
  };

  // Actions for Result View
  const handleOpenPdf = () => {
    if (resultSummary?.blobUrl) {
      window.open(resultSummary.blobUrl, '_blank');
    }
  };

  const handleExportPdf = () => {
    if (!resultSummary) return;
    const a = document.createElement('a');
    a.href = resultSummary.blobUrl;
    a.download = renamedFileName || resultSummary.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    triggerToast(`Exported ${renamedFileName || resultSummary.fileName}`);
  };

  const handleSharePdf = async () => {
    if (!resultSummary) return;
    if (navigator.share && resultSummary.pdfBlob) {
      try {
        const file = new File([resultSummary.pdfBlob], renamedFileName || resultSummary.fileName, {
          type: 'application/pdf',
        });
        await navigator.share({
          files: [file],
          title: renamedFileName || resultSummary.fileName,
          text: 'Compressed PDF generated with UNITRO PDF Tools',
        });
        triggerToast('Shared compressed PDF');
        return;
      } catch (e) {
        console.warn('Share cancelled or unsupported:', e);
      }
    }
    handleExportPdf();
  };

  const handleDeletePdf = () => {
    setResultSummary(null);
    setPdfData(null);
    setStep(1);
    triggerToast('Removed compressed PDF');
  };

  const handleSaveRename = () => {
    if (!renamedFileName.trim()) return;
    let nameWithExt = renamedFileName.trim();
    if (!nameWithExt.toLowerCase().endsWith('.pdf')) {
      nameWithExt += '.pdf';
    }
    setRenamedFileName(nameWithExt);
    setIsRenameOpen(false);
    triggerToast(`Renamed to "${nameWithExt}"`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fade-in">
      <div
        className={`border rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-5 shadow-2xl relative my-auto transition-colors ${
          isDark
            ? 'bg-slate-900 border-slate-800 text-white'
            : 'bg-white border-slate-200 text-slate-900 shadow-xl'
        }`}
      >
        {/* Top Header */}
        <div
          className={`flex items-center justify-between border-b pb-3.5 ${
            isDark ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-pink-500 p-0.5 shadow-lg shadow-pink-950/30 flex items-center justify-center">
              <div
                className={`w-full h-full rounded-[14px] flex items-center justify-center ${
                  isDark ? 'bg-slate-950' : 'bg-white'
                }`}
              >
                <FileDown className="w-5 h-5 text-pink-500" />
              </div>
            </div>

            <div>
              <h2 className="font-extrabold text-sm sm:text-base tracking-tight">Compress PDF</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Reduce file size without sacrificing document quality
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

        {/* STEP 1: SELECT PDF & 3 COMPRESSION MODES */}
        {step === 1 && (
          <div className="space-y-5">
            {/* File Selection Box / Document Info */}
            {!pdfData ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-3xl p-6 text-center space-y-4 transition-all group ${
                  isDark
                    ? 'border-slate-800 bg-slate-950/60 hover:border-pink-500/50'
                    : 'border-slate-200 bg-slate-50 hover:border-pink-400'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center mx-auto text-pink-400 group-hover:scale-105 transition-all">
                  <Upload className="w-7 h-7" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold">Select PDF to Compress</h3>
                  <p className={`text-xs max-w-sm mx-auto ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Choose a PDF file from device storage or drag & drop here.
                  </p>
                </div>

                <div className="flex items-center justify-center space-x-3 pt-1">
                  <label className="cursor-pointer px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-extrabold text-xs shadow-lg active:scale-95 transition-all">
                    <span>Browse PDF File</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>

                  <button
                    onClick={loadSamplePdf}
                    className={`px-3.5 py-2.5 rounded-2xl border font-bold text-xs active:scale-95 transition-all cursor-pointer ${
                      isDark
                        ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-sm'
                    }`}
                  >
                    Load Sample PDF
                  </button>
                </div>
              </div>
            ) : (
              /* Selected Document Info Card */
              <div
                className={`p-4 rounded-3xl border space-y-2 shadow-md ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400 shrink-0">
                      <FileText className="w-6 h-6" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="font-extrabold text-xs sm:text-sm truncate" title={pdfData.fileName}>
                        {pdfData.fileName}
                      </h4>
                      <p className={`text-[11px] font-mono mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {pdfData.totalPages} Page{pdfData.totalPages !== 1 ? 's' : ''} • Original Size:{' '}
                        <span className="text-pink-500 font-bold">{pdfData.sizeFormatted}</span>
                      </p>
                    </div>
                  </div>

                  <label
                    className={`cursor-pointer px-3 py-1.5 rounded-xl border text-pink-500 font-bold text-xs shrink-0 active:scale-95 transition-all ${
                      isDark ? 'bg-slate-900 border-slate-800 hover:text-white' : 'bg-white border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>Change</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* 3 Compression Modes: Low, Medium, Custom */}
            <div
              className={`p-4 rounded-3xl border space-y-3.5 ${
                isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <h4 className="text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 text-slate-400">
                <Sliders className="w-3.5 h-3.5 text-pink-500" />
                <span>Compression Mode</span>
              </h4>

              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'low', name: 'Low', desc: 'Best Quality' },
                  { id: 'medium', name: 'Medium', desc: 'Balanced' },
                  { id: 'custom', name: 'Custom', desc: `${customSlider}% Ratio` },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => setCompressMode(mode.id as CompressionPresetMode)}
                    className={`p-3 rounded-2xl border text-left transition-all active:scale-95 flex flex-col justify-between cursor-pointer ${
                      compressMode === mode.id
                        ? 'bg-pink-500/15 border-pink-500 shadow-md shadow-pink-500/10'
                        : isDark
                        ? 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <span
                        className={`font-extrabold text-xs block ${
                          compressMode === mode.id ? 'text-pink-500' : isDark ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {mode.name}
                      </span>
                      <span className={`text-[10px] block mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {mode.desc}
                      </span>
                    </div>

                    <div className="mt-2.5 flex justify-end">
                      {compressMode === mode.id && <Check className="w-3.5 h-3.5 text-pink-500" />}
                    </div>
                  </button>
                ))}
              </div>

              {/* Custom Slider Control */}
              {compressMode === 'custom' && (
                <div
                  className={`p-3.5 rounded-2xl border space-y-2.5 animate-fade-in ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                      Compression Ratio:
                    </span>
                    <span className="text-pink-500 font-mono font-extrabold">
                      {customSlider}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min="10"
                    max="90"
                    step="5"
                    value={customSlider}
                    onChange={(e) => setCustomSlider(parseInt(e.target.value, 10))}
                    className="w-full accent-pink-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
                  />

                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>10% (Maximum Compression)</span>
                    <span>90% (Light Compression)</span>
                  </div>
                </div>
              )}
            </div>

            {/* Step 1 Action Button: Compress PDF */}
            <div className="pt-2">
              <button
                disabled={!pdfData || isCompressing}
                onClick={handleCompress}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 text-white font-extrabold text-xs active:scale-95 transition-all shadow-lg hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Compress PDF</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PROGRESS */}
        {step === 2 && (
          <div className="space-y-6 text-center py-8 animate-fade-in">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-purple-600 to-pink-500 p-0.5 shadow-xl mx-auto flex items-center justify-center animate-pulse">
              <div
                className={`w-full h-full rounded-[22px] flex items-center justify-center ${
                  isDark ? 'bg-slate-950' : 'bg-white'
                }`}
              >
                <Zap className="w-8 h-8 text-pink-500" />
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="font-extrabold text-base">{progressStage}</h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Applying compression and optimizing document streams...
              </p>
            </div>

            <div className="w-full max-w-sm mx-auto space-y-2">
              <div
                className={`w-full h-3 rounded-full overflow-hidden p-0.5 border ${
                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
                }`}
              >
                <div
                  className="h-full bg-gradient-to-r from-purple-600 via-pink-600 to-pink-400 rounded-full transition-all duration-300"
                  style={{ width: `${conversionProgress}%` }}
                ></div>
              </div>
              <div className="flex justify-end text-[10px] font-mono text-slate-400 font-bold">
                <span>{conversionProgress}%</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: RESULT & CLEAR BUTTONS (Open, Share, Export, Delete, Done) */}
        {step === 3 && resultSummary && (
          <div className="space-y-5 animate-fade-in py-1">
            {/* Success Header Card */}
            <div
              className={`p-5 rounded-3xl border space-y-4 shadow-xl text-center ${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-lg mx-auto flex items-center justify-center">
                <div
                  className={`w-full h-full rounded-full flex items-center justify-center ${
                    isDark ? 'bg-slate-950' : 'bg-white'
                  }`}
                >
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-base">Compression Complete!</h3>
                <p className={`text-xs font-mono mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Saved inside <span className="text-pink-500 font-bold">UNITRO Files</span>
                </p>
              </div>

              {/* REAL SIZES GRID (No fake or estimated sizes) */}
              <div className="grid grid-cols-3 gap-2 pt-1 text-left">
                <div
                  className={`p-3 rounded-2xl border ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <span className="text-[10px] text-slate-400 block font-mono">Original Size</span>
                  <span className="text-xs font-extrabold font-mono mt-0.5 block truncate">
                    {resultSummary.originalSizeFormatted}
                  </span>
                </div>

                <div
                  className={`p-3 rounded-2xl border ${
                    isDark ? 'bg-slate-900 border-emerald-500/30' : 'bg-white border-emerald-300 shadow-sm'
                  }`}
                >
                  <span className="text-[10px] text-slate-400 block font-mono">Compressed Size</span>
                  <span className="text-xs font-extrabold text-emerald-500 font-mono mt-0.5 block truncate">
                    {resultSummary.compressedSizeFormatted}
                  </span>
                </div>

                <div
                  className={`p-3 rounded-2xl border ${
                    isDark ? 'bg-slate-900 border-pink-500/30' : 'bg-white border-pink-300 shadow-sm'
                  }`}
                >
                  <span className="text-[10px] text-slate-400 block font-mono">Space Saved</span>
                  <span className="text-xs font-extrabold text-pink-500 font-mono mt-0.5 block truncate">
                    {resultSummary.spaceSavedBytes > 0
                      ? `${resultSummary.spaceSavedFormatted} (${resultSummary.compressionPercentage}%)`
                      : 'Optimized'}
                  </span>
                </div>
              </div>
            </div>

            {/* Output File Name Banner & Rename */}
            <div
              className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0 flex-1">
                <FileText className="w-5 h-5 text-pink-500 shrink-0" />
                <span className="font-extrabold text-xs truncate" title={renamedFileName}>
                  {renamedFileName || resultSummary.fileName}
                </span>
              </div>

              <button
                onClick={() => setIsRenameOpen(true)}
                className={`p-1.5 rounded-xl border text-[10px] font-bold flex items-center space-x-1 active:scale-95 transition-all cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 text-slate-300 hover:text-white border-slate-800'
                    : 'bg-white text-slate-700 hover:text-slate-900 border-slate-200'
                }`}
              >
                <Edit3 className="w-3 h-3 text-pink-500" />
                <span>Rename</span>
              </button>
            </div>

            {/* Clear Action Buttons: Open, Share, Export, Delete */}
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={handleOpenPdf}
                className={`p-3 rounded-2xl border font-extrabold text-xs active:scale-95 transition-all flex flex-col items-center justify-center space-y-1 cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:text-white hover:border-slate-700'
                    : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-sm'
                }`}
              >
                <Eye className="w-4 h-4 text-pink-500" />
                <span>Open</span>
              </button>

              <button
                onClick={handleSharePdf}
                className={`p-3 rounded-2xl border font-extrabold text-xs active:scale-95 transition-all flex flex-col items-center justify-center space-y-1 cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:text-white hover:border-slate-700'
                    : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-sm'
                }`}
              >
                <Share2 className="w-4 h-4 text-purple-500" />
                <span>Share</span>
              </button>

              <button
                onClick={handleExportPdf}
                className="p-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-extrabold text-xs active:scale-95 transition-all flex flex-col items-center justify-center space-y-1 shadow-md cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export</span>
              </button>

              <button
                onClick={handleDeletePdf}
                className={`p-3 rounded-2xl border font-extrabold text-xs active:scale-95 transition-all flex flex-col items-center justify-center space-y-1 cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/30'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-rose-500 shadow-sm'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            </div>

            {/* Bottom Actions: Compress Another & Done */}
            <div className="pt-2 flex items-center justify-between space-x-3">
              <button
                onClick={() => {
                  setPdfData(null);
                  setResultSummary(null);
                  setStep(1);
                }}
                className={`px-4 py-2.5 rounded-2xl border font-bold text-xs active:scale-95 transition-all cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900'
                }`}
              >
                Compress Another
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

      {/* Rename File Modal */}
      {isRenameOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div
            className={`border rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl ${
              isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <h4 className="font-extrabold text-sm">Rename Compressed File</h4>
            <input
              type="text"
              value={renamedFileName}
              onChange={(e) => setRenamedFileName(e.target.value)}
              className={`w-full border rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-pink-500 font-mono ${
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
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-xs cursor-pointer"
              >
                Save Name
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Notice Modal */}
      {errorModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div
            className={`border rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl text-center ${
              isDark ? 'bg-slate-900 border-rose-500/50 text-white' : 'bg-white border-rose-400 text-slate-900'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm">Notice</h4>
              <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {errorModal}
              </p>
            </div>
            <button
              onClick={() => setErrorModal(null)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-xs cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
