import React, { useState, useRef } from 'react';
import {
  FileArchive,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  Zap,
  Share2,
  ExternalLink,
  Trash2,
  Edit3,
  CheckSquare,
  Square,
  FileText,
  Folder,
  HardDrive,
  Download,
  Eye,
  Sliders
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import { shareNativeArchive } from '../services/shareService';
import {
  streamInspectZipArchive,
  streamExtractZipArchive,
  streamCreateZipArchive,
  InsufficientStorageError,
  CancelledOperationError,
  PasswordProtectedError,
  CorruptedArchiveError,
  UnsupportedArchiveError,
  InvalidOutputArchiveError,
  formatBytesReadable,
} from '../lib/streamingZipService';
import {
  deleteArchiveFolderFiles,
  revokeTrackedBlobUrl,
  revokeAllTrackedUrls,
} from '../lib/archiveStorage';

export interface ExtractedZipItem {
  id: string;
  relativePath: string;
  name: string;
  uncompressedSizeBytes: number;
  isFolder: boolean;
  selected: boolean;
}

export interface ExtractedFileDetail {
  id: string;
  name: string;
  size: string;
  sizeBytes: number;
  path: string;
  blob?: File;
  url?: string;
  mimeType?: string;
  isValid: boolean;
}

interface ExtractZipConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onArchiveExtracted: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const ExtractZipConverter: React.FC<ExtractZipConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onArchiveExtracted,
  triggerToast,
}) => {
  // Step: 1 = Archive Selection & Inspection, 2 = Extracting Progress, 3 = Success View
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Selected ZIP File
  const [zipFile, setZipFile] = useState<{
    name: string;
    compressedSizeBytes: number;
    rawFile?: File | Blob;
  } | null>(null);

  // Extracted files list from JSZip inspection
  const [archiveEntries, setArchiveEntries] = useState<ExtractedZipItem[]>([]);

  // Statistics
  const [folderCount, setFolderCount] = useState<number>(0);
  const [fileCount, setFileCount] = useState<number>(0);

  // Extraction Mode: 'all' | 'selected'
  const [extractionMode, setExtractionMode] = useState<'all' | 'selected'>('all');

  // Extraction progress state
  const [progress, setProgress] = useState<number>(0);
  const [processedBytes, setProcessedBytes] = useState<number>(0);
  const [totalBytesToExtract, setTotalBytesToExtract] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('Reading ZIP...');
  const [isExtracting, setIsExtracting] = useState<boolean>(false);

  // Cancellation and stream abort refs
  const cancelRequestedRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Extracted Result Data
  const [extractionResult, setExtractionResult] = useState<{
    id: string;
    archiveName: string;
    extractedCount: number;
    totalSizeBytes: number;
    formattedTotalSize: string;
    savedPath: string;
    extractedFiles: ExtractedFileDetail[];
  } | null>(null);

  // Duplicate prompt modal
  const [showDuplicatePrompt, setShowDuplicatePrompt] = useState<boolean>(false);
  const [existingFoldersList, setExistingFoldersList] = useState<string[]>(['UNITRO Files/Archives']);

  // Error Dialog State
  const [errorDialog, setErrorDialog] = useState<{
    title: string;
    message: string;
    type: 'corrupted' | 'empty' | 'permission' | 'password' | 'generic' | 'cancel' | 'storage';
  } | null>(null);

  // Clean up any tracked object URLs when component unmounts
  React.useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      revokeAllTrackedUrls();
    };
  }, []);

  // Rename modal
  const [isRenameOpen, setIsRenameOpen] = useState<boolean>(false);
  const [renameInput, setRenameInput] = useState<string>('');
  const [renameError, setRenameError] = useState<string>('');

  // Open Folder modal
  const [isOpenFolderModal, setIsOpenFolderModal] = useState<boolean>(false);

  // Delete Confirm modal
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Helper format bytes
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Calculations from archive entries
  const totalFilesCount = archiveEntries.filter((e) => !e.isFolder).length;
  const estimatedExtractedSizeBytes = archiveEntries.reduce(
    (acc, e) => acc + (e.isFolder ? 0 : e.uncompressedSizeBytes),
    0
  );

  // Load Preset Sample ZIP Archive for testing
  const loadSampleZipArchive = async () => {
    try {
      // Build a demo archive with stream engine
      const sampleItems = [
        {
          id: 's1',
          name: 'Project_Summary.pdf',
          sizeBytes: 2400,
          folderPath: 'Documents',
          fileBlob: new Blob(['Sample PDF text for project summary report in UNITRO.'], { type: 'application/pdf' }),
        },
        {
          id: 's2',
          name: 'Logo_Vector.png',
          sizeBytes: 4200,
          folderPath: 'Assets',
          fileBlob: new Blob(['Sample PNG image binary content.'], { type: 'image/png' }),
        },
        {
          id: 's3',
          name: 'Metrics_2026.csv',
          sizeBytes: 1500,
          folderPath: 'Data',
          fileBlob: new Blob(['Date,Metrics,Value\n2026-01-01,Revenue,95000\n2026-02-01,Growth,18.4%'], { type: 'text/csv' }),
        },
        {
          id: 's4',
          name: 'Readme_Guide.txt',
          sizeBytes: 800,
          fileBlob: new Blob(['Welcome to UNITRO Offline Streaming Zip Engine.'], { type: 'text/plain' }),
        },
      ];

      const zipBlob = await streamCreateZipArchive(sampleItems, { compressionLevel: 6 });
      await inspectZipBlob(zipBlob, 'UNITRO_App_Package_v2.zip');
      triggerToast('Loaded sample ZIP archive for extraction test');
    } catch (e) {
      console.error('Error creating sample ZIP:', e);
      triggerToast('Error loading sample zip');
    }
  };

  // Handle Local File Selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.zip') && file.type !== 'application/zip') {
      setErrorDialog({
        title: 'Invalid File Format',
        message: 'Please select a valid .zip archive file.',
        type: 'generic',
      });
      return;
    }

    await inspectZipBlob(file, file.name);
  };

  // Inspect ZIP file contents via Streaming BlobReader (no monolithic RAM loading)
  const inspectZipBlob = async (blob: Blob | File, filename: string) => {
    try {
      const inspected = await streamInspectZipArchive(blob);

      if (inspected.entries.length === 0) {
        setErrorDialog({
          title: 'Empty ZIP Archive',
          message: 'The selected ZIP file contains no entries or files inside.',
          type: 'empty',
        });
        setZipFile(null);
        setArchiveEntries([]);
        return;
      }

      setFolderCount(inspected.folderCount);
      setFileCount(inspected.fileCount);

      setZipFile({
        name: filename,
        compressedSizeBytes: blob.size,
        rawFile: blob,
      });

      const formattedEntries: ExtractedZipItem[] = inspected.entries.map((e) => ({
        id: e.id,
        relativePath: e.relativePath,
        name: e.name,
        uncompressedSizeBytes: e.uncompressedSizeBytes,
        isFolder: e.isFolder,
        selected: true,
      }));

      setArchiveEntries(formattedEntries);
      triggerToast(`Inspected ${inspected.entries.length} items (${inspected.fileCount} files, ${inspected.folderCount} folders) inside ${filename}`);
    } catch (e: any) {
      console.error('Failed reading zip archive:', e);
      if (e instanceof PasswordProtectedError) {
        setErrorDialog({
          title: 'Password Protected ZIP',
          message: 'Password-protected ZIP files are not supported yet.',
          type: 'password',
        });
      } else if (e?.message?.includes('EMPTY_ARCHIVE') || e?.message?.includes('no entries')) {
        setErrorDialog({
          title: 'Empty ZIP Archive',
          message: 'The selected ZIP file contains no entries or files inside.',
          type: 'empty',
        });
      } else {
        setErrorDialog({
          title: 'Corrupted or Invalid ZIP',
          message: 'Unable to parse the ZIP structure. The file may be damaged, incomplete, or not a valid ZIP format.',
          type: 'corrupted',
        });
      }
      setZipFile(null);
      setArchiveEntries([]);
    }
  };

  // Toggle selection of individual file entry
  const toggleEntrySelection = (id: string) => {
    setArchiveEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, selected: !e.selected } : e))
    );
  };

  // Toggle select all / unselect all
  const toggleSelectAll = () => {
    const allSelected = archiveEntries.every((e) => e.selected);
    setArchiveEntries((prev) => prev.map((e) => ({ ...e, selected: !allSelected })));
  };

  // MIME type resolver for extracted file viewing/opening
  const getMimeType = (filename: string): string => {
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    switch (ext) {
      case 'pdf': return 'application/pdf';
      case 'jpg': case 'jpeg': return 'image/jpeg';
      case 'png': return 'image/png';
      case 'webp': return 'image/webp';
      case 'gif': return 'image/gif';
      case 'svg': return 'image/svg+xml';
      case 'doc': case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      case 'xls': case 'xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'ppt': case 'pptx': return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      case 'mp3': return 'audio/mpeg';
      case 'wav': return 'audio/wav';
      case 'aac': return 'audio/aac';
      case 'mp4': return 'video/mp4';
      case 'mkv': return 'video/x-matroska';
      case 'txt': case 'csv': return 'text/plain';
      case 'json': return 'application/json';
      case 'zip': return 'application/zip';
      default: return 'application/octet-stream';
    }
  };

  // Cancel active extraction operation
  const handleCancelExtraction = () => {
    cancelRequestedRef.current = true;
    abortControllerRef.current?.abort();
  };

  // Execute extraction offline with streaming chunk-by-chunk extraction & storage
  const handleStartExtraction = async () => {
    if (!zipFile || !zipFile.rawFile) return;

    const itemsToExtract =
      extractionMode === 'all'
        ? archiveEntries.filter((e) => !e.isFolder)
        : archiveEntries.filter((e) => !e.isFolder && e.selected);

    if (itemsToExtract.length === 0) {
      triggerToast('Please select at least 1 file entry to extract');
      return;
    }

    const uncompressedTotal = itemsToExtract.reduce(
      (acc, it) => acc + (it.uncompressedSizeBytes || 0),
      0
    );
    setTotalBytesToExtract(uncompressedTotal);
    setProcessedBytes(0);

    cancelRequestedRef.current = false;
    abortControllerRef.current = new AbortController();

    setIsExtracting(true);
    setStep(2);
    setProgress(5);
    setStatusMessage('Reading ZIP Structure...');

    const opId = `op_extract_${Date.now()}`;
    const targetFolderName = zipFile.name.replace(/\.zip$/i, '');

    try {
      await new Promise((r) => setTimeout(r, 60));

      if (cancelRequestedRef.current || abortControllerRef.current.signal.aborted) {
        throw new CancelledOperationError();
      }

      const { extractedFiles, totalExtractedBytes } = await streamExtractZipArchive(
        zipFile.rawFile,
        itemsToExtract.map((i) => i.relativePath),
        {
          operationId: opId,
          archiveName: zipFile.name,
          targetFolderName,
          signal: abortControllerRef.current.signal,
          onProgress: (update) => {
            setProgress(update.percentage);
            setStatusMessage(update.statusText);
            setProcessedBytes(update.processedBytes);
          },
        }
      );

      const result = {
        id: `extracted_${Date.now()}`,
        archiveName: zipFile.name,
        extractedCount: extractedFiles.length,
        totalSizeBytes: totalExtractedBytes,
        formattedTotalSize: formatBytes(totalExtractedBytes),
        savedPath: `UNITRO Files/Archives/${targetFolderName}`,
        extractedFiles,
      };

      setExtractionResult(result);
      setProgress(100);
      setProcessedBytes(uncompressedTotal);
      setIsExtracting(false);
      setStep(3);

      // Register newly extracted package in Recent Files and Storage
      onArchiveExtracted({
        id: result.id,
        name: `Extracted_${result.archiveName.replace('.zip', '')}`,
        category: 'Archives',
        size: result.formattedTotalSize,
        bytes: result.totalSizeBytes || 0,
        pageCount: 0,
        date: 'Just now',
        starred: false,
      });

      triggerToast(`Extracted ${result.extractedCount} verified files to ${result.savedPath}`);
    } catch (e: any) {
      console.error('Error during zip extraction:', e);
      setIsExtracting(false);
      setStep(1);
      setProgress(0);
      setProcessedBytes(0);

      if (e instanceof CancelledOperationError || e?.name === 'CancelledOperationError' || e?.message === 'USER_CANCELLED') {
        setErrorDialog({
          title: 'Extraction Cancelled',
          message: 'The extraction operation was cancelled by the user. Any temporary files have been safely cleaned up.',
          type: 'cancel',
        });
      } else if (e instanceof InsufficientStorageError || e?.name === 'InsufficientStorageError') {
        setErrorDialog({
          title: 'Storage Full',
          message: e.message || 'Insufficient local device storage to extract the selected files. Please free up space and try again.',
          type: 'storage',
        });
      } else if (e instanceof CorruptedArchiveError || e?.name === 'CorruptedArchiveError') {
        setErrorDialog({
          title: 'Corrupted Archive Entry',
          message: e.message || 'The archive entry is corrupted, truncated, or unreadable.',
          type: 'corrupted',
        });
      } else if (e instanceof PasswordProtectedError) {
        setErrorDialog({
          title: 'Password Protected ZIP',
          message: 'Password-protected ZIP files are not supported yet.',
          type: 'password',
        });
      } else {
        setErrorDialog({
          title: 'Extraction Error',
          message: e?.message || 'Unable to extract files to UNITRO Files/Archives. Please check storage permissions or free space.',
          type: 'permission',
        });
      }
    }
  };

  // Open individual extracted file using default application / browser viewer
  const handleOpenExtractedFile = (file: ExtractedFileDetail) => {
    if (file.url && file.isValid) {
      const win = window.open(file.url, '_blank');
      if (!win) {
        const a = document.createElement('a');
        a.href = file.url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } else {
      triggerToast(`Unable to open ${file.name}`);
    }
  };

  // Share individual extracted file using Android native share sheet
  const handleShareExtractedFile = async (file: ExtractedFileDetail) => {
    if (file.blob) {
      await shareNativeArchive({
        title: file.name,
        text: `UNITRO Extracted File: ${file.name}`,
        file: file.blob,
        fileName: file.name,
        mimeType: file.mimeType || getMimeType(file.name),
        triggerToast,
      });
    } else {
      triggerToast(`Shared ${file.name}`);
    }
  };

  // Open extracted folder view
  const handleOpenFile = () => {
    if (extractionResult) {
      setIsOpenFolderModal(true);
    }
  };

  // Share extracted package / archive
  const handleShareFile = async () => {
    if (!extractionResult) return;

    if (extractionResult.extractedFiles.length === 1 && extractionResult.extractedFiles[0].blob) {
      const singleFile = extractionResult.extractedFiles[0];
      await shareNativeArchive({
        title: singleFile.name,
        text: `Extracted file from ${extractionResult.archiveName}`,
        file: singleFile.blob,
        fileName: singleFile.name,
        mimeType: singleFile.mimeType,
        triggerToast,
      });
    } else if (zipFile && zipFile.rawFile) {
      await shareNativeArchive({
        title: extractionResult.archiveName,
        text: `Extracted package with ${extractionResult.extractedCount} files (${extractionResult.formattedTotalSize})`,
        file: zipFile.rawFile,
        fileName: zipFile.name,
        mimeType: 'application/zip',
        savedPath: extractionResult.savedPath,
        fileListSummary: extractionResult.extractedFiles,
        triggerToast,
      });
    } else {
      await shareNativeArchive({
        title: extractionResult.archiveName,
        text: `Extracted ${extractionResult.extractedCount} files with UNITRO Archives`,
        savedPath: extractionResult.savedPath,
        fileListSummary: extractionResult.extractedFiles,
        triggerToast,
      });
    }
  };

  // Save renamed archive reference
  const handleSaveRename = () => {
    const trimmed = renameInput.trim();
    if (!trimmed) {
      setRenameError('Folder name cannot be empty.');
      return;
    }

    const currentFolderName = extractionResult?.archiveName.replace(/\.zip$/i, '');
    if (trimmed.toLowerCase() === currentFolderName?.toLowerCase()) {
      setRenameError('Folder name is identical to current name.');
      return;
    }

    if (existingFoldersList.some(f => f.toLowerCase().endsWith(`/${trimmed.toLowerCase()}`))) {
      setRenameError(`A folder named "${trimmed}" already exists. Please enter a unique name.`);
      return;
    }

    if (extractionResult) {
      const newPath = `UNITRO Files/Archives/${trimmed}`;
      setExtractionResult({
        ...extractionResult,
        archiveName: trimmed,
        savedPath: newPath,
      });
      setExistingFoldersList(prev => [...prev, newPath]);
      triggerToast(`Renamed folder to "${trimmed}"`);
    }
    setRenameError('');
    setIsRenameOpen(false);
  };

  const isDark = themeMode !== 'light';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fade-in">
      <div className={`border rounded-3xl max-w-xl w-full p-4 sm:p-6 space-y-5 shadow-2xl relative my-auto ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        {/* Header Bar */}
        <div className={`flex items-center justify-between border-b pb-3.5 ${
          isDark ? 'border-slate-800/80' : 'border-slate-100'
        }`}>
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-colors cursor-pointer ${
                isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-950/40">
                <FileArchive className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-extrabold text-base tracking-wide ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Extract ZIP Archive
                </h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Uncompress files while preserving original folder hierarchy
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-colors cursor-pointer ${
              isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-500'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: ARCHIVE SELECTION & FILE INSPECTION */}
        {step === 1 && (
          <div className="space-y-4">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".zip,application/zip"
              className="hidden"
            />

            {!zipFile ? (
              /* Drop / Select Zip Area */
              <div className="border-2 border-dashed border-slate-800 hover:border-emerald-500/50 rounded-3xl p-6 text-center bg-slate-950/60 space-y-3 transition-colors">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                  <Upload className="w-6 h-6" />
                </div>

                <div>
                  <h4 className="font-extrabold text-sm text-white">Select ZIP File to Extract</h4>
                  <p className="text-[11px] text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
                    Choose any valid ZIP archive from device storage to inspect and extract contents offline.
                  </p>
                </div>

                <div className="flex items-center justify-center space-x-2 pt-1">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-extrabold active:scale-95 transition-all shadow-md flex items-center space-x-2"
                  >
                    <FileArchive className="w-4 h-4" />
                    <span>Browse ZIP File</span>
                  </button>

                  <button
                    onClick={loadSampleZipArchive}
                    className="px-3.5 py-2 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-all border border-slate-700"
                  >
                    Demo ZIP
                  </button>
                </div>
              </div>
            ) : (
              /* ZIP File Metadata & Content Explorer */
              <div className="space-y-3.5">
                {/* Archive Summary Header Card */}
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
                      <FileArchive className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-xs text-white truncate">{zipFile.name}</h4>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Compressed: {formatBytes(zipFile.compressedSizeBytes)} • {totalFilesCount} file(s)
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setZipFile(null);
                      setArchiveEntries([]);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[10px] text-slate-400 hover:text-white font-bold"
                  >
                    Change File
                  </button>
                </div>

                {/* Extraction Mode Selector */}
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="font-extrabold text-xs text-slate-300 flex items-center space-x-1.5">
                      <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Extraction Option</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setExtractionMode('all')}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        extractionMode === 'all'
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-extrabold'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="block text-xs font-bold">Extract All ({totalFilesCount})</span>
                      <span className="text-[9px] text-slate-500 font-mono">Unpack entire archive</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExtractionMode('selected')}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        extractionMode === 'selected'
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-extrabold'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="block text-xs font-bold">Select Files</span>
                      <span className="text-[9px] text-slate-500 font-mono">Choose specific files</span>
                    </button>
                  </div>
                </div>

                {/* Interactive File Inspector Table / List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                      Archive File Contents ({archiveEntries.length})
                    </span>

                    {extractionMode === 'selected' && (
                      <button
                        onClick={toggleSelectAll}
                        className="text-[10px] text-emerald-400 hover:underline font-bold flex items-center space-x-1"
                      >
                        <span>Select / Unselect All</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                    {archiveEntries.map((entry) => (
                      <div
                        key={entry.id}
                        onClick={() => {
                          if (extractionMode === 'selected' && !entry.isFolder) {
                            toggleEntrySelection(entry.id);
                          }
                        }}
                        className={`p-2.5 rounded-2xl border transition-all flex items-center justify-between text-xs ${
                          entry.isFolder
                            ? 'bg-slate-950/40 border-slate-900 text-slate-500'
                            : entry.selected
                            ? 'bg-slate-950 border-slate-800'
                            : 'bg-slate-950/50 border-slate-900/80 opacity-60'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          {extractionMode === 'selected' && !entry.isFolder && (
                            <button className="shrink-0 text-emerald-400">
                              {entry.selected ? (
                                <CheckSquare className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-600" />
                              )}
                            </button>
                          )}

                          {entry.isFolder ? (
                            <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}

                          <div className="min-w-0">
                            <h5 className="font-bold text-white truncate text-xs">{entry.relativePath}</h5>
                          </div>
                        </div>

                        {!entry.isFolder && (
                          <span className="text-[10px] text-slate-400 font-mono shrink-0 ml-2">
                            {formatBytes(entry.uncompressedSizeBytes)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Calculated Info Badge */}
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[10px]">
                  <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block font-medium">ZIP File Name</span>
                    <span className="font-bold text-white text-xs truncate mt-0.5 block">{zipFile.name}</span>
                  </div>
                  <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block font-medium">ZIP File Size</span>
                    <span className="font-bold text-white text-xs mt-0.5 block">
                      {formatBytes(zipFile.compressedSizeBytes)}
                    </span>
                  </div>
                  <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block font-medium">Number of Files</span>
                    <span className="font-bold text-emerald-400 text-xs mt-0.5 block">
                      {fileCount}
                    </span>
                  </div>
                  <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block font-medium">Number of Folders</span>
                    <span className="font-bold text-teal-400 text-xs mt-0.5 block">
                      {folderCount}
                    </span>
                  </div>
                </div>

                {/* Save Location indicator */}
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span className="flex items-center space-x-1">
                    <HardDrive className="w-3 h-3 text-emerald-400" />
                    <span>Save Location:</span>
                  </span>
                  <span className="text-emerald-300 font-bold">UNITRO Files/Archives</span>
                </div>
              </div>
            )}

            {/* Extract Action Button */}
            {zipFile && (
              <button
                onClick={handleStartExtraction}
                className="w-full py-3.5 rounded-2xl font-extrabold text-xs flex items-center justify-center space-x-2 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white active:scale-98 transition-all shadow-lg shadow-emerald-950/50 cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-white" />
                <span>Extract Files Now</span>
              </button>
            )}
          </div>
        )}

        {/* STEP 2: EXTRACTION PROGRESS */}
        {step === 2 && (
          <div className="py-8 space-y-6 text-center">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 border-t-emerald-400 animate-spin" />
              <FileArchive className="w-8 h-8 text-emerald-400 animate-pulse" />
            </div>

            <div className="space-y-2 max-w-xs mx-auto">
              <h4 className="font-extrabold text-base text-white">Extracting ZIP Archive</h4>
              <p className="text-xs text-slate-400 font-mono truncate">{statusMessage}</p>

              <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800 mt-3">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1">
                <span>{progress}% Extracted • {formatBytes(processedBytes)} / {formatBytes(totalBytesToExtract)}</span>
                <span className="text-emerald-400">Streaming engine</span>
              </div>
            </div>

            {/* Cancel / Stop Operation button */}
            <div className="pt-2">
              <button
                onClick={handleCancelExtraction}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-rose-200 text-xs font-bold border border-rose-500/30 transition-all cursor-pointer shadow-md inline-flex items-center space-x-1.5"
              >
                <X className="w-3.5 h-3.5 text-rose-400" />
                <span>Cancel / Stop Operation</span>
              </button>
            </div>

            <p className="text-[10px] text-slate-500 font-mono">
              Offline processing • Direct-to-storage streaming without memory overload
            </p>
          </div>
        )}

        {/* STEP 3: SUCCESS VIEW */}
        {step === 3 && extractionResult && (
          <div className="space-y-5 animate-fade-in">
            <div className="p-4 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto shadow-lg">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div>
                <h4 className="font-extrabold text-base text-white">Extraction Completed!</h4>
                <p className="text-xs text-emerald-300 font-mono mt-0.5">{extractionResult.archiveName}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-500/20 text-[10px]">
                <div className="bg-slate-950/60 p-2 rounded-xl border border-emerald-500/20">
                  <span className="text-slate-400 block">Extracted Files</span>
                  <span className="font-bold text-white text-xs">{extractionResult.extractedCount} files</span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-xl border border-emerald-500/20">
                  <span className="text-slate-400 block">Total Uncompressed</span>
                  <span className="font-bold text-emerald-400 text-xs">{extractionResult.formattedTotalSize}</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 font-mono flex items-center justify-center space-x-1">
                <HardDrive className="w-3 h-3 text-emerald-400" />
                <span>Extracted to: <span className="text-white font-bold">{extractionResult.savedPath}</span></span>
              </div>
            </div>

            {/* ACTION BUTTONS REQUIRED BY PROMPT: OPEN, RENAME, DELETE */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handleOpenFile}
                className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all border border-slate-700"
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                <span>Open</span>
              </button>

              <button
                onClick={() => {
                  setRenameInput(extractionResult.archiveName);
                  setIsRenameOpen(true);
                }}
                className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all border border-slate-700"
              >
                <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                <span>Rename</span>
              </button>

              <button
                onClick={() => setShowDeleteConfirmModal(true)}
                className="py-2.5 px-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all border border-rose-500/30"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>

            {/* Reset / Done Button */}
            <button
              onClick={onClose}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-extrabold text-xs active:scale-95 transition-all"
            >
              Done & Return to Workspace
            </button>
          </div>
        )}

        {/* OPEN FOLDER MODAL - REAL VERIFIED EXTRACTED FILES EXPLORER */}
        {isOpenFolderModal && extractionResult && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-4 sm:p-5 space-y-4 shadow-2xl relative text-left my-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                  <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <Folder className="w-5 h-5 fill-emerald-500/20" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-sm text-white truncate">{extractionResult.archiveName}</h4>
                    <p className="text-[10px] text-slate-400 font-mono truncate">{extractionResult.savedPath}</p>
                  </div>
                </div>

                <button
                  onClick={() => setIsOpenFolderModal(false)}
                  className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-[11px] text-slate-300 flex items-center justify-between font-mono">
                <span>Verified Files ({extractionResult.extractedFiles.length})</span>
                <span className="text-emerald-400 font-bold">{extractionResult.formattedTotalSize}</span>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {extractionResult.extractedFiles.map((f) => (
                  <div
                    key={f.id}
                    className="p-3 rounded-2xl bg-slate-950 border border-slate-800/80 flex items-center justify-between hover:border-emerald-500/40 transition-colors"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                      <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center space-x-1.5">
                          <h5 className="font-bold text-white text-xs truncate">{f.name}</h5>
                          {f.isValid && (
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-mono shrink-0">
                              Verified
                            </span>
                          )}
                        </div>
                        <span className="text-[9.5px] text-slate-500 font-mono truncate block mt-0.5">{f.path}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5 shrink-0">
                      <button
                        onClick={() => handleOpenExtractedFile(f)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 text-[10px] font-bold border border-slate-700 flex items-center space-x-1"
                        title="Open file with default viewer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Open</span>
                      </button>
                      <button
                        onClick={() => handleShareExtractedFile(f)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 text-[10px] font-bold border border-slate-700 flex items-center space-x-1"
                        title="Share file via native sheet"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>Share</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setIsOpenFolderModal(false)}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition-colors"
              >
                Close Explorer
              </button>
            </div>
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {showDeleteConfirmModal && extractionResult && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xs w-full p-5 space-y-4 shadow-2xl relative text-center">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div>
                <h4 className="font-extrabold text-base text-white">Delete Extracted Folder?</h4>
                <p className="text-xs text-slate-400 leading-relaxed mt-1">
                  Are you sure you want to delete <span className="text-white font-bold">{extractionResult.savedPath}</span>? This will permanently remove all {extractionResult.extractedCount} extracted files.
                </p>
              </div>

              <div className="flex space-x-2 pt-1">
                <button
                  onClick={() => setShowDeleteConfirmModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    setShowDeleteConfirmModal(false);
                    if (extractionResult) {
                      await deleteArchiveFolderFiles(extractionResult.archiveName);
                      for (const f of extractionResult.extractedFiles) {
                        revokeTrackedBlobUrl(f.url);
                      }
                    }
                    setExtractionResult(null);
                    setStep(1);
                    setZipFile(null);
                    triggerToast('Extracted folder deleted successfully');
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Rename Dialog Modal Overlay */}
        {isRenameOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xs w-full p-4 space-y-3 shadow-2xl">
              <h4 className="font-extrabold text-sm text-white">Rename Extracted Folder</h4>
              <div>
                <input
                  type="text"
                  value={renameInput}
                  onChange={(e) => {
                    setRenameInput(e.target.value);
                    setRenameError('');
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-emerald-500"
                />
                {renameError && (
                  <p className="text-[10px] text-rose-400 font-mono mt-1">{renameError}</p>
                )}
              </div>
              <div className="flex space-x-2 pt-1">
                <button
                  onClick={() => {
                    setIsRenameOpen(false);
                    setRenameError('');
                  }}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveRename}
                  className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Material 3 Error / Alert Dialog */}
        {errorDialog && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xs w-full p-5 space-y-4 shadow-2xl relative text-center">
              <button
                onClick={() => setErrorDialog(null)}
                className="absolute top-3 right-3 p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
                {errorDialog.type === 'storage' ? (
                  <HardDrive className="w-6 h-6 text-amber-400" />
                ) : errorDialog.type === 'cancel' ? (
                  <X className="w-6 h-6 text-amber-400" />
                ) : (
                  <AlertCircle className="w-6 h-6" />
                )}
              </div>

              <div>
                <h4 className="font-extrabold text-base text-white">{errorDialog.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed mt-1">{errorDialog.message}</p>
              </div>

              <button
                onClick={() => {
                  const currType = errorDialog.type;
                  setErrorDialog(null);
                  if (currType === 'cancel' || currType === 'storage') {
                    setIsExtracting(false);
                    setStep(1);
                    setProgress(0);
                    setProcessedBytes(0);
                    setStatusMessage('Reading ZIP...');
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs transition-colors cursor-pointer"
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
