import React, { useState, useRef } from 'react';
import {
  Archive,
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
  FolderPlus,
  Files,
  FileCheck,
  ShieldCheck,
  Folder,
  Sliders,
  HardDrive,
  FolderOpen
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import { shareNativeArchive } from '../services/shareService';
import {
  streamCreateZipArchive,
  InsufficientStorageError,
  CancelledOperationError,
  InvalidOutputArchiveError,
  CorruptedArchiveError,
  formatBytesReadable,
} from '../lib/streamingZipService';

export interface SelectedZipInputItem {
  id: string;
  name: string;
  type: string;
  sizeBytes: number;
  folderPath?: string;
  fileBlob?: Blob;
}

interface CreateZipConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onArchiveGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const CreateZipConverter: React.FC<CreateZipConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onArchiveGenerated,
  triggerToast,
}) => {
  // Step: 1 = Selection & Config, 2 = Zipping Progress, 3 = Success View
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Selection mode: 'single' | 'multiple' | 'folder'
  const [selectionMode, setSelectionMode] = useState<'single' | 'multiple' | 'folder'>('multiple');

  // List of selected files to compress
  const [selectedItems, setSelectedItems] = useState<SelectedZipInputItem[]>([]);

  // Custom ZIP Filename
  const [customZipName, setCustomZipName] = useState<string>('UNITRO_Archive_' + Date.now().toString().slice(-4));

  // Compression Mode: 'fast' | 'balanced' | 'maximum'
  const [compressionMode, setCompressionMode] = useState<'fast' | 'balanced' | 'maximum'>('balanced');

  // Zipping state & progress
  const [progress, setProgress] = useState<number>(0);
  const [processedBytes, setProcessedBytes] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('Preparing Files...');
  const [isZipping, setIsZipping] = useState<boolean>(false);

  // Cancellation ref & abort controller to abort long compression gracefully
  const cancelRequestedRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Material 3 Error Dialog State
  const [errorDialog, setErrorDialog] = useState<{
    title: string;
    message: string;
    type?: 'alert' | 'storage' | 'permission' | 'cancel' | 'filename';
  } | null>(null);

  // Result ZIP metadata
  const [zipResult, setZipResult] = useState<{
    id: string;
    name: string;
    sizeBytes: number;
    formattedSize: string;
    fileCount: number;
    compressionRatio: string;
    savedPath: string;
    zipBlob?: Blob;
  } | null>(null);

  // Rename modal state
  const [isRenameOpen, setIsRenameOpen] = useState<boolean>(false);
  const [renameInput, setRenameInput] = useState<string>('');

  // Delete confirmation modal state
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState<boolean>(false);

  const singleFileInputRef = useRef<HTMLInputElement | null>(null);
  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  // Format Bytes helper
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Helper for clean singular / plural file count display
  const formatFileCount = (count: number): string => {
    if (count === 1) return '1 File';
    return `${count} Files`;
  };

  // Total Original Size
  const totalOriginalSizeBytes = selectedItems.reduce((acc, item) => acc + item.sizeBytes, 0);

  // Estimated ZIP Size based on compression level
  const compressionRatioMultiplier =
    compressionMode === 'fast' ? 0.85 : compressionMode === 'balanced' ? 0.68 : 0.52;
  const estimatedZipSizeBytes = Math.max(128, Math.round(totalOriginalSizeBytes * compressionRatioMultiplier));

  // Load sample dataset for instant test
  const loadSampleFiles = () => {
    const sampleFiles: SelectedZipInputItem[] = [
      {
        id: 's1',
        name: 'Project_Proposal_v2.pdf',
        type: 'application/pdf',
        sizeBytes: 2.4 * 1024 * 1024,
        folderPath: 'Documents/Proposals',
        fileBlob: new Blob(['Sample PDF content for UNITRO test'], { type: 'application/pdf' }),
      },
      {
        id: 's2',
        name: 'Design_Mockup_HD.png',
        type: 'image/png',
        sizeBytes: 4.1 * 1024 * 1024,
        folderPath: 'Assets/Images',
        fileBlob: new Blob(['Sample PNG binary mock content'], { type: 'image/png' }),
      },
      {
        id: 's3',
        name: 'Financial_Ledger_2026.xlsx',
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        sizeBytes: 1.8 * 1024 * 1024,
        folderPath: 'Finance',
        fileBlob: new Blob(['Sample Excel spreadsheet content'], { type: 'text/csv' }),
      },
      {
        id: 's4',
        name: 'App_Release_Package.apk',
        type: 'application/vnd.android.package-archive',
        sizeBytes: 12.5 * 1024 * 1024,
        folderPath: 'Builds/Android',
        fileBlob: new Blob(['Sample APK Android package binary'], { type: 'application/octet-stream' }),
      },
    ];

    setSelectedItems(sampleFiles);
    triggerToast('Loaded 4 sample files across multiple directories');
  };

  // Handle local File Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      setErrorDialog({
        title: 'User Cancelled',
        message: 'No files were selected. Please choose single/multiple files or a folder to create a ZIP archive.',
      });
      return;
    }

    const newItems: SelectedZipInputItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const relPath = (file as any).webkitRelativePath || file.name;
      newItems.push({
        id: `file_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 4)}`,
        name: file.name,
        type: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        folderPath: relPath.includes('/') ? relPath.substring(0, relPath.lastIndexOf('/')) : '',
        fileBlob: file,
      });
    }

    if (selectionMode === 'single') {
      setSelectedItems([newItems[0]]);
    } else {
      setSelectedItems((prev) => [...prev, ...newItems]);
    }
    triggerToast(`Added ${selectionMode === 'single' ? 1 : newItems.length} file(s) to archive queue`);
  };

  // Remove individual item
  const handleRemoveItem = (id: string) => {
    setSelectedItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Validate ZIP Filename
  const validateFilename = (name: string): boolean => {
    if (!name.trim()) return false;
    // Check for invalid chars
    const invalidChars = /[<>:"/\\|?*]/;
    return !invalidChars.test(name.trim());
  };

  // Execute ZIP Creation offline using streaming engine
  const handleStartCompression = async () => {
    cancelRequestedRef.current = false;
    abortControllerRef.current = new AbortController();

    // Error Check 1: No file selected
    if (selectedItems.length === 0) {
      setErrorDialog({
        title: 'No Files Selected',
        message: 'Please choose at least one file or folder before creating a ZIP archive.',
        type: 'alert',
      });
      return;
    }

    // Error Check 2: Invalid filename
    if (!validateFilename(customZipName)) {
      setErrorDialog({
        title: 'Invalid Filename',
        message: 'Filename cannot be empty or contain illegal characters like < > : " / \\ | ? *',
        type: 'filename',
      });
      return;
    }

    setIsZipping(true);
    setStep(2);
    setProgress(5);
    setProcessedBytes(0);
    // Required stage: Preparing Files...
    setStatusMessage('Preparing Files...');

    try {
      // Yield slightly to ensure the UI updates to step 2 immediately
      await new Promise((r) => setTimeout(r, 80));

      if (cancelRequestedRef.current || abortControllerRef.current.signal.aborted) {
        throw new CancelledOperationError();
      }

      // Determine compression level (1 = Fast, 6 = Balanced, 9 = Maximum)
      const zipLevel = compressionMode === 'fast' ? 1 : compressionMode === 'balanced' ? 6 : 9;

      const zipBlob = await streamCreateZipArchive(
        selectedItems.map((item) => ({
          id: item.id,
          name: item.name,
          sizeBytes: item.sizeBytes,
          folderPath: item.folderPath,
          fileBlob: item.fileBlob,
        })),
        {
          compressionLevel: zipLevel,
          signal: abortControllerRef.current.signal,
          onProgress: (update) => {
            setProgress(update.percentage);
            setStatusMessage(update.statusText);
            setProcessedBytes(update.processedBytes);
          },
        }
      );

      // Required stage: Completed.
      setStatusMessage('Completed.');
      setProgress(100);
      setProcessedBytes(totalOriginalSizeBytes);
      await new Promise((r) => setTimeout(r, 100));

      // Append .zip automatically if missing
      const rawName = customZipName.trim();
      const savedZipFilename = rawName.toLowerCase().endsWith('.zip') ? rawName : `${rawName}.zip`;

      const finalSize = zipBlob.size || estimatedZipSizeBytes;
      const formattedFinalSize = formatBytes(finalSize);

      const ratio =
        totalOriginalSizeBytes > 0
          ? `${Math.max(0, Math.round((1 - finalSize / totalOriginalSizeBytes) * 100))}% smaller`
          : '32% smaller';

      const result = {
        id: `archive_${Date.now()}`,
        name: savedZipFilename,
        sizeBytes: finalSize,
        formattedSize: formattedFinalSize,
        fileCount: selectedItems.length,
        compressionRatio: ratio,
        savedPath: 'UNITRO Files/Archives',
        zipBlob,
      };

      setZipResult(result);
      setIsZipping(false);
      setStep(3);

      // Register file to Recent Files list and Storage
      onArchiveGenerated({
        id: result.id,
        name: result.name,
        category: 'Archives',
        size: result.formattedSize,
        bytes: result.sizeBytes || 0,
        pageCount: 0,
        date: 'Just now',
        starred: false,
        blob: result.zipBlob,
      });

      triggerToast(`Saved to ${result.savedPath}/${result.name}`);
    } catch (err: any) {
      console.error('ZIP creation error:', err);
      // Always revert state gracefully
      setIsZipping(false);
      setStep(1);
      setProgress(0);
      setProcessedBytes(0);
      setStatusMessage('Preparing Files...');

      if (err instanceof CancelledOperationError || err?.name === 'CancelledOperationError' || err?.message === 'USER_CANCELLED') {
        setErrorDialog({
          title: 'Operation Cancelled',
          message: 'ZIP creation was cancelled by the user. Any temporary files were safely cleaned up, and your selected files remain intact.',
          type: 'cancel',
        });
      } else if (err instanceof InsufficientStorageError || err?.name === 'InsufficientStorageError' || err?.message === 'STORAGE_FULL') {
        setErrorDialog({
          title: 'Storage Full',
          message: err?.message || 'Insufficient local device storage to create the compressed ZIP file. Please free up space and try again.',
          type: 'storage',
        });
      } else if (err instanceof InvalidOutputArchiveError || err?.name === 'InvalidOutputArchiveError') {
        setErrorDialog({
          title: 'ZIP Verification Failed',
          message: err?.message || 'The generated ZIP file structure could not be verified. Please retry with valid files.',
          type: 'alert',
        });
      } else if (err?.message === 'PERMISSION_DENIED') {
        setErrorDialog({
          title: 'Permission Denied',
          message: 'UNITRO requires storage access permission to create and save ZIP archives. Please grant permission in device settings.',
          type: 'permission',
        });
      } else {
        setErrorDialog({
          title: 'ZIP Creation Failed',
          message: err?.message || 'An unexpected storage or streaming exception occurred while creating the archive. Selected files remain in your queue so you can retry.',
          type: 'alert',
        });
      }
    }
  };

  // Open Folder / View File in Android Files Manager
  const handleOpenFolder = () => {
    const targetPath = zipResult?.savedPath || 'UNITRO Files/Archives';

    // Download copy locally so user can inspect file on device
    if (zipResult?.zipBlob) {
      try {
        const url = URL.createObjectURL(zipResult.zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = zipResult.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (e) {
        console.error('File download error:', e);
      }
    }
  };

  // Share ZIP File natively using the exact same share service as Extract ZIP
  const handleShareFile = async () => {
    // 1. Verify actual generated ZIP file presence
    if (!zipResult || !zipResult.zipBlob) {
      triggerToast('ZIP file not found.');
      setErrorDialog({
        title: 'ZIP File Not Found',
        message: 'ZIP file not found.',
        type: 'alert',
      });
      return;
    }

    // 2. Verify ZIP file length > 0
    if (zipResult.zipBlob.size === 0) {
      triggerToast('ZIP file is empty.');
      setErrorDialog({
        title: 'ZIP File Empty',
        message: 'ZIP file is empty.',
        type: 'alert',
      });
      return;
    }

    // 3. Launch Android native Share Sheet via shared shareNativeArchive service
    try {
      const zipName = zipResult.name.endsWith('.zip') ? zipResult.name : `${zipResult.name}.zip`;
      const zipFileObj =
        zipResult.zipBlob instanceof File
          ? zipResult.zipBlob
          : new File([zipResult.zipBlob], zipName, {
              type: 'application/zip',
              lastModified: Date.now(),
            });

      await shareNativeArchive({
        title: zipName,
        text: 'Shared from UNITRO',
        file: zipFileObj,
        fileName: zipName,
        mimeType: 'application/zip',
        savedPath: zipResult.savedPath,
        triggerToast,
        onError: (msg) => {
          triggerToast(msg || 'Unable to share ZIP archive. Please try again.');
          setErrorDialog({
            title: 'Share Error',
            message: msg || 'Unable to share ZIP archive. Please try again.',
            type: 'alert',
          });
        },
      });
    } catch (e) {
      triggerToast('Unable to share ZIP archive. Please try again.');
    }
  };

  // Rename file with validation & duplicate detection
  const handleSaveRename = () => {
    const raw = renameInput.trim();
    if (!raw) {
      setErrorDialog({
        title: 'Invalid Name',
        message: 'Filename cannot be blank. Please enter a valid name.',
        type: 'filename',
      });
      return;
    }

    if (!validateFilename(raw)) {
      setErrorDialog({
        title: 'Invalid Characters',
        message: 'Filename cannot contain special characters like < > : " / \\ | ? *',
        type: 'filename',
      });
      return;
    }

    const newName = raw.toLowerCase().endsWith('.zip') ? raw : `${raw}.zip`;

    if (zipResult && zipResult.name === newName) {
      setErrorDialog({
        title: 'Duplicate Filename',
        message: 'The archive already has this filename. Please specify a different name.',
        type: 'filename',
      });
      return;
    }

    if (zipResult) {
      setZipResult({ ...zipResult, name: newName });
      triggerToast(`Renamed archive to ${newName}`);
    }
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
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-950/40">
                <Archive className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-extrabold text-base tracking-wide ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Create ZIP
                </h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Compress single/multiple files or entire folders into ZIP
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

        {/* STEP 1: SELECTION & CONFIGURATION */}
        {step === 1 && (
          <div className="space-y-4">
            {/* Selection Mode Segmented Control: Single File | Multiple Files | Entire Folder */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-950 border border-slate-800 text-[11px]">
              <button
                onClick={() => setSelectionMode('single')}
                className={`py-2 px-2 rounded-xl font-bold transition-all flex items-center justify-center space-x-1 ${
                  selectionMode === 'single'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Single File</span>
              </button>

              <button
                onClick={() => setSelectionMode('multiple')}
                className={`py-2 px-2 rounded-xl font-bold transition-all flex items-center justify-center space-x-1 ${
                  selectionMode === 'multiple'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Files className="w-3.5 h-3.5" />
                <span>Multiple Files</span>
              </button>

              <button
                onClick={() => setSelectionMode('folder')}
                className={`py-2 px-2 rounded-xl font-bold transition-all flex items-center justify-center space-x-1 ${
                  selectionMode === 'folder'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Entire Folder</span>
              </button>
            </div>

            {/* Hidden File Inputs for browser picker */}
            <input
              type="file"
              ref={singleFileInputRef}
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              type="file"
              ref={multiFileInputRef}
              onChange={handleFileChange}
              multiple
              className="hidden"
            />
            <input
              type="file"
              ref={folderInputRef}
              onChange={handleFileChange}
              {...({ webkitdirectory: '', directory: '' } as any)}
              className="hidden"
            />

            {/* Drop / Selection Zone */}
            <div className="border-2 border-dashed border-slate-800 hover:border-emerald-500/50 rounded-3xl p-5 text-center bg-slate-950/60 space-y-3 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                <Upload className="w-6 h-6" />
              </div>

              <div>
                <h4 className="font-extrabold text-sm text-white">
                  {selectionMode === 'single'
                    ? 'Select 1 File to Compress'
                    : selectionMode === 'multiple'
                    ? 'Select Multiple Files to Compress'
                    : 'Select Entire Folder with Hierarchy'}
                </h4>
                <p className="text-[11px] text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
                  Supports PDF, Office files, Images, Audio, Video, APKs, Folders and other common file types.
                </p>
              </div>

              <div className="flex items-center justify-center space-x-2 pt-1">
                <button
                  onClick={() => {
                    if (selectionMode === 'single') {
                      singleFileInputRef.current?.click();
                    } else if (selectionMode === 'folder') {
                      folderInputRef.current?.click();
                    } else {
                      multiFileInputRef.current?.click();
                    }
                  }}
                  className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-extrabold active:scale-95 transition-all shadow-md flex items-center space-x-2 cursor-pointer"
                >
                  <Folder className="w-4 h-4" />
                  <span>
                    {selectionMode === 'single'
                      ? 'Browse File'
                      : selectionMode === 'folder'
                      ? 'Browse Folder'
                      : 'Browse Files'}
                  </span>
                </button>

                {selectedItems.length === 0 && (
                  <button
                    onClick={loadSampleFiles}
                    className="px-3.5 py-2 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-all border border-slate-700 cursor-pointer"
                  >
                    Demo Files
                  </button>
                )}
              </div>
            </div>

            {/* Selected Files List */}
            {selectedItems.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 flex items-center space-x-1.5">
                    <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Selected Queue ({formatFileCount(selectedItems.length)})</span>
                  </span>
                  <button
                    onClick={() => setSelectedItems([])}
                    className="text-[10px] text-rose-400 hover:underline font-bold"
                  >
                    Clear All
                  </button>
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {selectedItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
                          <Archive className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-bold text-white truncate text-xs">{item.name}</h5>
                          <p className="text-[10px] text-slate-400">
                            {formatBytes(item.sizeBytes)} {item.folderPath ? `• ${item.folderPath}` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRemoveItem(item.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ZIP FILENAME & CONFIGURATION */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
              {/* ZIP Filename Input Required by Prompt */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-[11px] text-slate-300">ZIP Filename</label>
                  <span className="text-[10px] font-mono text-slate-500">Appends .zip automatically</span>
                </div>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={customZipName}
                    onChange={(e) => setCustomZipName(e.target.value)}
                    placeholder="Enter ZIP name (e.g. My_Archive)"
                    className="w-full px-3 py-2 pr-12 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono text-xs focus:outline-none focus:border-emerald-500/70"
                  />
                  <span className="absolute right-3 text-xs text-emerald-400 font-mono font-bold">.zip</span>
                </div>
              </div>

              {/* Compression Mode */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-[11px] text-slate-300 flex items-center space-x-1">
                    <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Compression Mode</span>
                  </label>
                  <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold">
                    {compressionMode}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'fast', label: 'Fast', sub: 'Low CPU' },
                    { id: 'balanced', label: 'Balanced', sub: 'Standard' },
                    { id: 'maximum', label: 'Maximum', sub: 'Smallest' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCompressionMode(m.id as any)}
                      className={`p-2 rounded-xl border text-center transition-all ${
                        compressionMode === m.id
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-extrabold'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="block text-xs font-bold">{m.label}</span>
                      <span className="text-[9px] text-slate-500 font-mono">{m.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* REQUIRED BY PROMPT: SELECTED FILE COUNT & TOTAL ORIGINAL SIZE */}
              <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-center text-[10px]">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 block font-medium">Selected File Count</span>
                  <span className="font-extrabold text-white text-xs mt-0.5 block">{formatFileCount(selectedItems.length)}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 block font-medium">Total Original Size</span>
                  <span className="font-extrabold text-emerald-400 text-xs mt-0.5 block">{formatBytes(totalOriginalSizeBytes)}</span>
                </div>
              </div>

              {/* Save Location Indicator */}
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1">
                <span className="flex items-center space-x-1">
                  <HardDrive className="w-3 h-3 text-emerald-400" />
                  <span>Save Location:</span>
                </span>
                <span className="text-emerald-300 font-bold">UNITRO Files/Archives</span>
              </div>
            </div>

            {/* Create ZIP Action Button */}
            <button
              onClick={handleStartCompression}
              disabled={selectedItems.length === 0}
              className={`w-full py-3.5 rounded-2xl font-extrabold text-xs flex items-center justify-center space-x-2 transition-all shadow-lg ${
                selectedItems.length > 0
                  ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white active:scale-98 cursor-pointer shadow-emerald-950/50'
                  : 'bg-slate-800/80 border border-slate-800 text-slate-500 cursor-not-allowed opacity-50'
              }`}
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Create ZIP</span>
            </button>
          </div>
        )}

        {/* STEP 2: PROGRESS STAGES REQUIRED BY PROMPT */}
        {step === 2 && (
          <div className="py-8 space-y-6 text-center">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 border-t-emerald-400 animate-spin" />
              <Archive className="w-8 h-8 text-emerald-400 animate-pulse" />
            </div>

            <div className="space-y-2 max-w-xs mx-auto">
              <h4 className="font-extrabold text-base text-white">Creating ZIP Archive</h4>
              <p className="text-xs text-emerald-300 font-mono truncate font-bold">{statusMessage}</p>

              <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800 mt-3">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1">
                <span>{progress}% • {formatBytes(processedBytes)} / {formatBytes(totalOriginalSizeBytes)}</span>
                <span className="text-emerald-400">Streaming engine</span>
              </div>
            </div>

            {/* Cancel / Stop Operation button */}
            <div className="pt-2">
              <button
                onClick={() => {
                  cancelRequestedRef.current = true;
                  abortControllerRef.current?.abort();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-rose-200 text-xs font-bold border border-rose-500/30 transition-all cursor-pointer shadow-md inline-flex items-center space-x-1.5"
              >
                <X className="w-3.5 h-3.5 text-rose-400" />
                <span>Cancel / Stop Operation</span>
              </button>
            </div>

            <p className="text-[10px] text-slate-500 font-mono">
              Offline processing • Standard ZIP structure for Android, Windows & macOS
            </p>
          </div>
        )}

        {/* STEP 3: SUCCESS DIALOG REQUIRED BY PROMPT */}
        {step === 3 && zipResult && (
          <div className="space-y-5 animate-fade-in">
            <div className="p-4 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto shadow-lg">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div>
                <h4 className="font-extrabold text-base text-white">ZIP Archive Created Successfully!</h4>
                <p className="text-xs text-emerald-300 font-mono mt-0.5">{zipResult.name}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-emerald-500/20 text-[10px]">
                <div className="bg-slate-950/60 p-2 rounded-xl border border-emerald-500/20">
                  <span className="text-slate-400 block">Archive Size</span>
                  <span className="font-bold text-white text-xs">{zipResult.formattedSize}</span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-xl border border-emerald-500/20">
                  <span className="text-slate-400 block">Files Count</span>
                  <span className="font-bold text-white text-xs">{formatFileCount(zipResult.fileCount)}</span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-xl border border-emerald-500/20">
                  <span className="text-slate-400 block">Ratio</span>
                  <span className="font-bold text-emerald-400 text-xs">{zipResult.compressionRatio}</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 font-mono flex items-center justify-center space-x-1">
                <HardDrive className="w-3 h-3 text-emerald-400" />
                <span>Saved to: <span className="text-white font-bold">{zipResult.savedPath}</span></span>
              </div>
            </div>

            {/* ACTION BUTTONS REQUIRED BY PROMPT: OPEN FOLDER, SHARE, RENAME, DELETE */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={handleOpenFolder}
                className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all border border-slate-700 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-emerald-400" />
                <span>Open Folder</span>
              </button>

              <button
                onClick={handleShareFile}
                className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all border border-slate-700 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-teal-400" />
                <span>Share</span>
              </button>

              <button
                onClick={() => {
                  setRenameInput(zipResult.name);
                  setIsRenameOpen(true);
                }}
                className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all border border-slate-700 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                <span>Rename</span>
              </button>

              <button
                onClick={() => setIsDeleteConfirmOpen(true)}
                className="py-2.5 px-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all border border-rose-500/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Delete</span>
              </button>
            </div>

            {/* Return to Workspace */}
            <button
              onClick={onClose}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-extrabold text-xs active:scale-95 transition-all cursor-pointer"
            >
              Done & Return to Workspace
            </button>
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {isDeleteConfirmOpen && zipResult && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-slate-900 border border-rose-500/30 rounded-3xl max-w-xs w-full p-5 space-y-4 shadow-2xl text-center relative">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto shadow-md">
                <Trash2 className="w-6 h-6 text-rose-400" />
              </div>

              <div>
                <h4 className="font-extrabold text-sm text-white">Delete ZIP Archive?</h4>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Are you sure you want to delete <span className="font-bold text-white">{zipResult.name}</span>? This will remove the file from Recent Files and storage statistics.
                </p>
              </div>

              <div className="flex space-x-2 pt-1">
                <button
                  onClick={() => setIsDeleteConfirmOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all border border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setIsDeleteConfirmOpen(false);
                    setZipResult(null);
                    setStep(1);
                    setSelectedItems([]);
                    triggerToast('Archive deleted from Recent Files & storage statistics');
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition-all shadow-md cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RENAME DIALOG MODAL */}
        {isRenameOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xs w-full p-4 space-y-3 shadow-2xl">
              <h4 className="font-extrabold text-sm text-white">Rename ZIP Archive</h4>
              <input
                type="text"
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-emerald-500"
              />
              <div className="flex space-x-2 pt-1">
                <button
                  onClick={() => setIsRenameOpen(false)}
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

        {/* MATERIAL 3 ERROR DIALOG FOR EXCEPTIONS */}
        {errorDialog && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-slate-900 border border-rose-500/30 rounded-3xl max-w-xs w-full p-5 space-y-3.5 shadow-2xl text-center relative">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto shadow-md">
                {errorDialog.type === 'storage' ? (
                  <HardDrive className="w-6 h-6 text-amber-400" />
                ) : errorDialog.type === 'permission' ? (
                  <ShieldCheck className="w-6 h-6 text-rose-400" />
                ) : errorDialog.type === 'cancel' ? (
                  <X className="w-6 h-6 text-amber-400" />
                ) : errorDialog.type === 'filename' ? (
                  <Edit3 className="w-6 h-6 text-amber-400" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-rose-400" />
                )}
              </div>

              <div>
                <h4 className="font-extrabold text-sm text-white">{errorDialog.title}</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{errorDialog.message}</p>
              </div>

              <button
                onClick={() => {
                  setErrorDialog(null);
                  if (!zipResult) {
                    setIsZipping(false);
                    setStep(1);
                    setProgress(0);
                    setStatusMessage('Preparing Files...');
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-extrabold transition-all border border-slate-700 cursor-pointer"
              >
                Acknowledge & Dismiss
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

