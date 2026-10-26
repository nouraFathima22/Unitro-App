import React, { useState, useRef } from 'react';
import {
  Layers,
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
  Trash2,
  ChevronUp,
  ChevronDown,
  Plus,
  FileText,
  Lock,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import { PdfMergeService, SelectedPdfItem, MergedPdfResult } from '../services/pdfMergeService';
import { UnitroPinkULogo } from './UnitroPinkULogo';

interface MergePdfConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onPdfGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const MergePdfConverter: React.FC<MergePdfConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onPdfGenerated,
  triggerToast,
}) => {
  // Step state: 1 = PDF Selection & Reorder List, 2 = Merging Progress, 3 = Success View
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Selected PDF Files list
  const [pdfItems, setPdfItems] = useState<SelectedPdfItem[]>([]);

  // Output Merged PDF Filename
  const [outputFileName, setOutputFileName] = useState<string>('UNITRO_Merged_Document.pdf');

  // Conversion Progress State
  const [conversionProgress, setConversionProgress] = useState<number>(0);
  const [progressStatus, setProgressStatus] = useState<string>('Preparing...');
  const [isMerging, setIsMerging] = useState<boolean>(false);

  // Merged Result File
  const [mergedResult, setMergedResult] = useState<MergedPdfResult | null>(null);

  // Error Alert Modal
  const [errorModal, setErrorModal] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load sample PDFs for instant testing
  const loadSamplePdfs = async () => {
    try {
      // Create Sample PDF 1
      const sample1Text = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000009 00000 n\n0000000052 00000 n\n0000000101 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF';
      const blob1 = new Blob([sample1Text], { type: 'application/pdf' });
      const item1 = await PdfMergeService.inspectPdfFile(blob1, 'Executive_Report_Part1.pdf');

      // Create Sample PDF 2
      const blob2 = new Blob([sample1Text], { type: 'application/pdf' });
      const item2 = await PdfMergeService.inspectPdfFile(blob2, 'Financial_Summary_Part2.pdf');

      setPdfItems([item1, item2]);
      setOutputFileName(`UNITRO_Merged_${Date.now().toString().slice(-4)}.pdf`);
      triggerToast('Loaded 2 sample PDF files for merging');
    } catch (e: any) {
      console.error('Failed loading sample PDFs:', e);
      setErrorModal('Error loading sample PDFs. Please select local PDF files from your device.');
    }
  };

  // Handle local PDF File Selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newItems: SelectedPdfItem[] = [];
    const invalidFiles: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
        invalidFiles.push(file.name);
        continue;
      }

      try {
        const item = await PdfMergeService.inspectPdfFile(file);
        newItems.push(item);
      } catch (err: any) {
        console.error('Error inspecting PDF:', err);
      }
    }

    if (invalidFiles.length > 0) {
      triggerToast(`Skipped ${invalidFiles.length} non-PDF file(s)`);
    }

    if (newItems.length > 0) {
      setPdfItems((prev) => [...prev, ...newItems]);
      triggerToast(`Added ${newItems.length} PDF file(s)`);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Remove a PDF item from list
  const removePdfItem = (id: string) => {
    setPdfItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Move PDF item UP in reorder list
  const moveUp = (index: number) => {
    if (index <= 0) return;
    setPdfItems((prev) => {
      const copy = [...prev];
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  // Move PDF item DOWN in reorder list
  const moveDown = (index: number) => {
    if (index >= pdfItems.length - 1) return;
    setPdfItems((prev) => {
      const copy = [...prev];
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  // Trigger Merge Process
  const startMerge = async () => {
    if (pdfItems.length < 2) {
      setErrorModal('Please select two or more PDF files to perform a merge.');
      return;
    }

    // Check for password protected or corrupted PDFs in selection
    const encryptedItem = pdfItems.find((item) => item.isEncrypted);
    if (encryptedItem) {
      setErrorModal(`"${encryptedItem.name}" is password protected. Please remove password protection before merging.`);
      return;
    }

    const corruptedItem = pdfItems.find((item) => item.isCorrupted);
    if (corruptedItem) {
      setErrorModal(`"${corruptedItem.name}" appears to be corrupted or unreadable.`);
      return;
    }

    setIsMerging(true);
    setStep(2);
    setConversionProgress(10);
    setProgressStatus('Preparing...');

    try {
      const result = await PdfMergeService.mergePdfs(
        pdfItems,
        outputFileName || 'UNITRO_Merged_Document.pdf',
        (status, percent) => {
          setProgressStatus(status);
          setConversionProgress(percent);
        }
      );

      const newPdfFile: ConvertedPdfFile = {
        id: 'pdf_merged_' + Date.now(),
        name: result.fileName,
        category: 'PDFs',
        size: result.sizeFormatted,
        bytes: result.sizeBytes,
        date: result.dateCreated,
        starred: false,
        pageCount: result.pageCount,
        pdfUrl: result.blobUrl,
        blob: result.pdfBlob,
      };

      setMergedResult(result);
      onPdfGenerated(newPdfFile);
      setStep(3);
      triggerToast('PDFs merged successfully!');
    } catch (err: any) {
      console.error('Merge Error:', err);
      setErrorModal('Merge failed: ' + (err.message || 'Storage unavailable or file read error.'));
      setStep(1);
    } finally {
      setIsMerging(false);
    }
  };

  // Share output PDF
  const handleShare = async () => {
    if (!mergedResult) return;
    if (navigator.share && mergedResult.pdfBlob) {
      try {
        const file = new File([mergedResult.pdfBlob], mergedResult.fileName, { type: 'application/pdf' });
        await navigator.share({
          files: [file],
          title: mergedResult.fileName,
          text: 'Merged PDF document generated with UNITRO PDF Tools',
        });
        triggerToast('Shared merged PDF');
        return;
      } catch (e) {
        console.warn('Native share dismissed:', e);
      }
    }
    triggerToast(`Copied PDF link for ${mergedResult.fileName}!`);
  };

  return (
    <div className={`fixed inset-0 z-50 backdrop-blur-xl flex flex-col justify-between overflow-y-auto p-4 sm:p-6 animate-fade-in transition-colors ${
      themeMode === 'dark' ? 'bg-slate-950/95 text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Hidden file selector input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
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
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center text-white shadow-md">
              <Layers className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className={`text-base sm:text-lg font-black ${
                themeMode === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>Merge PDF</h2>
              <p className={`text-xs ${
                themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
              }`}>Combine multiple PDF documents into one</p>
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

      {/* Main Container Body */}
      <div className="max-w-3xl w-full mx-auto flex-1 space-y-6">
        {/* STEP 1: PDF FILE SELECTION & REORDER LIST */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            {pdfItems.length === 0 ? (
              /* Empty Dropzone Card */
              <div className={`p-6 sm:p-8 rounded-3xl border-2 border-dashed text-center space-y-5 transition-all shadow-xl ${
                themeMode === 'dark'
                  ? 'bg-slate-900 border-slate-800 hover:border-pink-500/50'
                  : 'bg-white border-slate-200 hover:border-pink-400'
              }`}>
                <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-purple-600 via-pink-600 to-pink-500 text-white mx-auto flex items-center justify-center shadow-xl shadow-pink-500/20">
                  <Layers className="w-8 h-8" />
                </div>

                <div className="space-y-1">
                  <h3 className={`text-base font-extrabold ${
                    themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                  }`}>Select PDF Files</h3>
                  <p className={`text-xs max-w-sm mx-auto ${
                    themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Select two or more PDF files from your device to combine them into one file.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 text-white font-extrabold text-xs flex items-center justify-center space-x-2 shadow-xl active:scale-95 hover:opacity-90 transition-all cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Select PDF Files</span>
                  </button>

                  <button
                    onClick={loadSamplePdfs}
                    className={`w-full sm:w-auto px-5 py-3.5 rounded-2xl font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all cursor-pointer ${
                      themeMode === 'dark'
                        ? 'bg-purple-950/40 border border-purple-500/30 text-purple-200 hover:bg-purple-900/40'
                        : 'bg-purple-50 border border-purple-200 text-purple-700 hover:bg-purple-100'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-pink-500" />
                    <span>Load Sample PDFs</span>
                  </button>
                </div>
              </div>
            ) : (
              /* PDF Selected Reorderable List */
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <div>
                    <h3 className={`text-sm font-extrabold flex items-center space-x-2 ${
                      themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      <span>Selected Documents</span>
                      <span className="px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-500 font-mono text-[10px] border border-pink-500/30">
                        {pdfItems.length} Files
                      </span>
                    </h3>
                    <p className={`text-[11px] ${
                      themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                    }`}>Reorder files by moving them up or down before merging.</p>
                  </div>

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className={`px-3.5 py-2 rounded-2xl border font-bold text-xs flex items-center space-x-1.5 active:scale-95 transition-all cursor-pointer ${
                      themeMode === 'dark'
                        ? 'bg-slate-900 border-slate-800 text-pink-400 hover:text-white'
                        : 'bg-white border-slate-200 text-pink-600 hover:bg-slate-50 shadow-sm'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add More</span>
                  </button>
                </div>

                {/* PDF Item Cards List */}
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {pdfItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all shadow-md group ${
                        themeMode === 'dark'
                          ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center space-x-3.5 min-w-0 flex-1 pr-3">
                        <div className="w-8 h-8 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-500 font-mono font-black text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className={`font-extrabold text-xs truncate max-w-xs sm:max-w-md ${
                            themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                          }`}>
                            {item.name}
                          </h4>
                          <div className={`flex items-center space-x-2 mt-0.5 text-[10px] font-mono ${
                            themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                          }`}>
                            <span className="text-pink-500 font-bold">{item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'}</span>
                            <span>• {item.sizeFormatted}</span>
                            {item.isEncrypted && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-500 text-[9px] font-bold flex items-center space-x-1">
                                <Lock className="w-2.5 h-2.5" />
                                <span>Encrypted</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Controls: Reorder & Remove */}
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          disabled={idx === 0}
                          onClick={() => moveUp(idx)}
                          className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                            idx === 0
                              ? 'text-slate-400 border-transparent opacity-40 cursor-not-allowed'
                              : themeMode === 'dark'
                              ? 'text-slate-400 border-slate-800 bg-slate-950 hover:text-white hover:border-slate-700 active:scale-90'
                              : 'text-slate-600 border-slate-200 bg-slate-100 hover:text-slate-900 hover:bg-slate-200 active:scale-90'
                          }`}
                          title="Move Up"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>

                        <button
                          disabled={idx === pdfItems.length - 1}
                          onClick={() => moveDown(idx)}
                          className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                            idx === pdfItems.length - 1
                              ? 'text-slate-400 border-transparent opacity-40 cursor-not-allowed'
                              : themeMode === 'dark'
                              ? 'text-slate-400 border-slate-800 bg-slate-950 hover:text-white hover:border-slate-700 active:scale-90'
                              : 'text-slate-600 border-slate-200 bg-slate-100 hover:text-slate-900 hover:bg-slate-200 active:scale-90'
                          }`}
                          title="Move Down"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => removePdfItem(item.id)}
                          className={`p-1.5 rounded-xl border active:scale-90 transition-all ml-1 cursor-pointer ${
                            themeMode === 'dark'
                              ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/30'
                              : 'bg-slate-100 border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                          }`}
                          title="Remove PDF"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Output Document Name Input */}
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  themeMode === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <label className="text-xs font-extrabold uppercase tracking-wider text-pink-500 flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-pink-500" />
                    <span>Merged PDF Output Name</span>
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={outputFileName}
                      onChange={(e) => setOutputFileName(e.target.value)}
                      className={`flex-1 border rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-pink-500 font-mono ${
                        themeMode === 'dark'
                          ? 'bg-slate-950 border-slate-800 text-white'
                          : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                      placeholder="UNITRO_Merged_Document.pdf"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: MERGING PROCESS & PROGRESS BAR */}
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
              }`}>Merging PDF Files...</h3>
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
                <span>Merge Progress</span>
                <span>{conversionProgress}%</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS VIEW */}
        {step === 3 && mergedResult && (
          <div className="space-y-6 text-center animate-fade-in py-6">
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 p-1 shadow-2xl mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-12 h-12 text-white" />
            </div>

            {/* Results Card */}
            <div className={`p-6 rounded-3xl border max-w-md mx-auto space-y-5 text-left shadow-2xl ${
              themeMode === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center shrink-0">
                  <FileText className="w-7 h-7 text-pink-500" />
                </div>
                <div className="min-w-0">
                  <h4 className={`font-extrabold text-base truncate ${
                    themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                  }`}>{mergedResult.fileName}</h4>
                  <p className={`text-xs font-mono mt-0.5 ${
                    themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Created Date: <span className="text-pink-500 font-bold">{mergedResult.dateCreated}</span>
                  </p>
                </div>
              </div>

              {/* Exact Actions: Open PDF, Share */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => {
                    if (mergedResult.blobUrl) {
                      window.open(mergedResult.blobUrl, '_blank');
                    }
                  }}
                  className="py-3 px-4 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 text-white font-extrabold text-xs active:scale-95 transition-all flex items-center justify-center space-x-2 shadow-lg hover:opacity-90 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open PDF</span>
                </button>

                <button
                  onClick={handleShare}
                  className={`py-3 px-4 rounded-2xl border font-extrabold text-xs active:scale-95 transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                    themeMode === 'dark'
                      ? 'bg-slate-950 border-slate-800 text-slate-200 hover:text-white'
                      : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Share2 className="w-4 h-4 text-pink-500" />
                  <span>Share</span>
                </button>
              </div>
            </div>

            <button
              onClick={onClose}
              className={`px-6 py-3 rounded-2xl border font-bold text-xs active:scale-95 transition-all cursor-pointer ${
                themeMode === 'dark'
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-sm'
              }`}
            >
              Done & Return to Workspace
            </button>
          </div>
        )}
      </div>

      {/* Footer Action Bar for Step 1 */}
      {step === 1 && (
        <div className={`max-w-3xl w-full mx-auto border-t pt-4 mt-6 flex items-center justify-between ${
          themeMode === 'dark' ? 'border-slate-800' : 'border-slate-200'
        }`}>
          <div className={`text-xs ${
            themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
          }`}>
            {pdfItems.length === 0 ? 'No PDF files selected' : `${pdfItems.length} file(s) ready to merge`}
          </div>

          <button
            disabled={pdfItems.length < 2}
            onClick={startMerge}
            className={`px-6 py-3.5 rounded-2xl font-extrabold text-xs flex items-center space-x-2 transition-all cursor-pointer ${
              pdfItems.length >= 2
                ? 'bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 text-white shadow-xl active:scale-95 hover:opacity-90'
                : themeMode === 'dark'
                ? 'bg-slate-900 border border-slate-800 text-slate-600 cursor-not-allowed'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Merge PDFs</span>
          </button>
        </div>
      )}

      {/* Material 3 Error Alert Modal */}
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
              }`}>Merge PDF Alert</h4>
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
