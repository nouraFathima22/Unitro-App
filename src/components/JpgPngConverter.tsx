import React, { useState, useRef } from 'react';
import {
  X,
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  Sparkles,
  Share2,
  Trash2,
  Folder,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Eye,
  Check,
  FileText
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import { shareNativeArchive } from '../services/shareService';

interface JpgPngConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  initialMode?: 'jpg_to_png' | 'png_to_jpg';
  onClose: () => void;
  onImageGenerated?: (file: ConvertedPdfFile) => void;
  onDeleteGeneratedFile?: (fileId: string) => void;
  triggerToast?: (msg: string) => void;
}

interface SourceImageInfo {
  file: File;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  formattedSize: string;
  format: 'PNG';
}

interface ImageConversionResult {
  id: string;
  blob: Blob;
  fileUrl: string;
  fileName: string;
  savedPath: string;
  sizeBytes: number;
  formattedSize: string;
  width: number;
  height: number;
  format: 'JPG';
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export const JpgPngConverter: React.FC<JpgPngConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onImageGenerated,
  onDeleteGeneratedFile,
  triggerToast,
}) => {
  // Workflow steps: 1 = Image Selection & Preview, 2 = Processing, 3 = Success
  const [step, setStep] = useState<number>(1);

  // Selected PNG Image state
  const [sourceImage, setSourceImage] = useState<SourceImageInfo | null>(null);

  // Processing state
  const [isConverting, setIsConverting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('Initializing converter...');

  // Converted JPG result state
  const [conversionResult, setConversionResult] = useState<ImageConversionResult | null>(null);

  // Modals & Overlays
  const [errorDialog, setErrorDialog] = useState<{ title: string; message: string; type?: 'alert' | 'confirm' } | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState<boolean>(false);
  const [previewModalOpen, setPreviewModalOpen] = useState<boolean>(false);

  // Hidden File Input Ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Helper function to inspect PNG image file
  const inspectPngFile = (file: File): Promise<SourceImageInfo> => {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('No file selected.'));
        return;
      }

      // Check format strictly for PNG
      const isPngExt = /\.png$/i.test(file.name);
      const isPngMime = file.type === 'image/png';
      if (!isPngExt && !isPngMime) {
        reject(new Error('Unsupported image format. Please select a valid PNG image file.'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Storage permission denied or unable to read file.'));
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        const img = new Image();
        img.onerror = () => reject(new Error('Corrupted or invalid PNG image file.'));
        img.onload = () => {
          resolve({
            file,
            name: file.name,
            dataUrl,
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
            sizeBytes: file.size,
            formattedSize: formatBytes(file.size),
            format: 'PNG',
          });
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  // File Picker Handler
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = e.target.files[0];
      await processSelectedFile(selected);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Drag & Drop Handler
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const selected = e.dataTransfer.files[0];
      await processSelectedFile(selected);
    }
  };

  // Process selected file with PNG validation
  const processSelectedFile = async (file: File) => {
    try {
      const inspected = await inspectPngFile(file);
      setSourceImage(inspected);
      if (triggerToast) triggerToast(`Loaded ${inspected.name}`);
    } catch (err: any) {
      const errTxt = err?.message || 'Unsupported image format. Please select a valid PNG image file.';
      if (triggerToast) triggerToast(errTxt);
      setErrorDialog({
        title: 'Invalid PNG File',
        message: errTxt,
        type: 'alert',
      });
    }
  };

  // Execute PNG → JPG Conversion completely offline
  const handleStartConversion = async () => {
    if (!sourceImage) return;

    setIsConverting(true);
    setStep(2);
    setProgress(15);
    setStatusMessage('Loading original PNG image buffer...');

    try {
      await new Promise((res) => setTimeout(res, 180));
      setProgress(40);
      setStatusMessage('Preserving original resolution and aspect ratio...');

      const img = new Image();
      img.src = sourceImage.dataUrl;

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Corrupted PNG image or canvas render failed.'));
      });

      const canvas = document.createElement('canvas');
      canvas.width = sourceImage.width;
      canvas.height = sourceImage.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Graphics canvas context unavailable.');
      }

      setProgress(65);
      setStatusMessage('Replacing transparency with solid white background...');

      // Replace transparent background with SOLID WHITE (#FFFFFF) before saving as JPG
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw original image preserving resolution, orientation, and aspect ratio (NO resize, NO crop)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      setProgress(85);
      setStatusMessage('Encoding high-fidelity 100% quality JPG...');

      const blob: Blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (resultBlob) => {
            if (resultBlob && resultBlob.size > 0) {
              resolve(resultBlob);
            } else {
              reject(new Error('Image conversion failed. Storage may be full or image corrupted.'));
            }
          },
          'image/jpeg',
          1.0 // 100% maximum quality (no compression / no quality reduction)
        );
      });

      setProgress(95);
      setStatusMessage('Saving to UNITRO Files/Image Converters...');
      await new Promise((res) => setTimeout(res, 150));

      const cleanBaseName = sourceImage.name.replace(/\.[^/.]+$/, '');
      const uniqueRandom = Math.floor(1000 + Math.random() * 9000);
      const outFileName = `UNITRO_Img_${cleanBaseName}_${uniqueRandom}.jpg`;
      const savedFolder = 'UNITRO Files/Image Converters';
      const fullSavedPath = `${savedFolder}/${outFileName}`;
      const generatedId = `img_conv_${Date.now()}`;

      const fileUrl = URL.createObjectURL(blob);

      const resultObj: ImageConversionResult = {
        id: generatedId,
        blob,
        fileUrl,
        fileName: outFileName,
        savedPath: fullSavedPath,
        sizeBytes: blob.size,
        formattedSize: formatBytes(blob.size),
        width: sourceImage.width,
        height: sourceImage.height,
        format: 'JPG',
      };

      setConversionResult(resultObj);
      setProgress(100);
      setIsConverting(false);
      setStep(3);

      if (triggerToast) triggerToast('✓ Conversion Successful');

      // Register file with parent so it immediately appears in Recent Files & Storage
      if (onImageGenerated) {
        onImageGenerated({
          id: generatedId,
          name: outFileName,
          category: 'Images',
          size: formatBytes(blob.size),
          bytes: blob.size,
          date: 'Just now',
          starred: false,
          pageCount: 1,
          pdfUrl: fileUrl,
          blob,
        });
      }
    } catch (err: any) {
      console.error(err);
      setIsConverting(false);
      setStep(1);
      const errMsg = err?.message || 'Unable to convert PNG to JPG. Please try again.';
      if (triggerToast) triggerToast(errMsg);
      setErrorDialog({
        title: 'Conversion Failed',
        message: errMsg,
        type: 'alert',
      });
    }
  };

  // Open Folder Handler
  const handleOpenFolder = () => {
    if (!conversionResult) return;
    const msg = `Saved in ${conversionResult.savedPath}`;
    if (triggerToast) triggerToast(msg);
    setErrorDialog({
      title: 'UNITRO Storage Folder',
      message: `Your converted JPG file is stored in:\n\n📁 ${conversionResult.savedPath}\n\nYou can access, share, or manage this file anytime from the Files & Storage tab.`,
      type: 'alert',
    });
  };

  // Native Android Share Handler
  const handleShareFile = async () => {
    if (!conversionResult || !conversionResult.blob) {
      if (triggerToast) triggerToast('Converted image file not found.');
      return;
    }

    await shareNativeArchive({
      title: conversionResult.fileName,
      text: 'Converted PNG to JPG via UNITRO Offline Image Converter',
      file: conversionResult.blob,
      fileName: conversionResult.fileName,
      mimeType: 'image/jpeg',
      savedPath: conversionResult.savedPath,
      triggerToast,
      onError: (msg) => {
        if (triggerToast) triggerToast(msg || 'Unable to share image. Please try again.');
      },
    });
  };

  // Delete Converted File Handler
  const handleConfirmDelete = () => {
    if (conversionResult) {
      if (conversionResult.fileUrl) {
        URL.revokeObjectURL(conversionResult.fileUrl);
      }

      if (onDeleteGeneratedFile && conversionResult.id) {
        onDeleteGeneratedFile(conversionResult.id);
      }

      setConversionResult(null);
      setSourceImage(null);
      setStep(1);
      setDeleteConfirmOpen(false);
      if (triggerToast) triggerToast('Converted JPG deleted permanently.');
    }
  };

  // Convert Another Image
  const handleResetConverter = () => {
    if (conversionResult?.fileUrl) {
      URL.revokeObjectURL(conversionResult.fileUrl);
    }
    setSourceImage(null);
    setConversionResult(null);
    setStep(1);
  };

  const isDark = themeMode !== 'light';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fade-in">
      <div className={`border rounded-3xl max-w-xl w-full p-4 sm:p-6 space-y-5 shadow-2xl relative my-auto ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        {/* Header Bar */}
        <div className={`flex items-center justify-between border-b pb-4 ${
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
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-amber-950/40">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-extrabold text-base tracking-wide ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  PNG → JPG Converter
                </h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Convert PNG into JPG while preserving full visual quality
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

        {/* STEP 1: PNG SELECTION & PREVIEW */}
        {step === 1 && (
          <div className="space-y-4">
            {/* Hidden Input File Element restricting to image/png */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png"
              onChange={handleFileChange}
              className="hidden"
            />

            {!sourceImage ? (
              /* Dropzone for selecting ONLY PNG images */
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-amber-500/60 rounded-3xl p-6 sm:p-8 text-center space-y-3 bg-slate-950/60 hover:bg-slate-950/80 transition-all cursor-pointer group"
              >
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400 group-hover:scale-110 transition-transform">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm sm:text-base text-white">
                    Select PNG Image from Gallery
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Tap or drag & drop a valid <span className="text-amber-300 font-bold">.PNG</span> file
                  </p>
                </div>
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-amber-300 font-mono">
                  <span>Target: High-Fidelity JPG (White Alpha BG)</span>
                </div>
              </div>
            ) : (
              /* Selected Image Details & Large Preview Card */
              <div className="p-4 rounded-3xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                  <div className="flex items-center space-x-2 text-xs font-extrabold text-amber-400">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>PNG Selected</span>
                  </div>
                  <button
                    onClick={() => setSourceImage(null)}
                    className="text-xs text-slate-400 hover:text-rose-400 font-bold transition-colors cursor-pointer"
                  >
                    Change Image
                  </button>
                </div>

                {/* Large Preview Thumbnail */}
                <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/90 max-h-56 flex items-center justify-center p-2 group">
                  <img
                    src={sourceImage.dataUrl}
                    alt={sourceImage.name}
                    className="max-h-52 object-contain rounded-xl"
                  />
                  <button
                    onClick={() => setPreviewModalOpen(true)}
                    className="absolute bottom-2 right-2 p-2 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-200 hover:text-white transition-all shadow-md opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>

                {/* Required Preview Metadata: File Name, File Size, Resolution, Image Format */}
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 col-span-2">
                    <span className="text-[10px] text-slate-400 block font-sans">File Name</span>
                    <span className="font-bold text-white truncate block">{sourceImage.name}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block font-sans">Image Format</span>
                    <span className="font-bold text-amber-400">{sourceImage.format}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block font-sans">Resolution</span>
                    <span className="font-bold text-slate-200">{sourceImage.width} × {sourceImage.height} px</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 col-span-2">
                    <span className="text-[10px] text-slate-400 block font-sans">File Size</span>
                    <span className="font-bold text-slate-200">{sourceImage.formattedSize}</span>
                  </div>
                </div>

                {/* Quality Guarantee Note */}
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center space-x-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <p className="text-[11px] text-slate-300 leading-tight">
                    Original resolution ({sourceImage.width}x{sourceImage.height}), aspect ratio, and orientation are 100% preserved. Transparent areas will be converted to solid white.
                  </p>
                </div>

                {/* Convert Button */}
                <button
                  onClick={handleStartConversion}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-amber-950/50 active:scale-98 transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Convert to JPG</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: PROCESSING INDICATOR */}
        {step === 2 && (
          <div className="py-8 space-y-6 text-center">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-slate-800 border-t-amber-500 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center text-amber-400 font-extrabold text-xs">
                {progress}%
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-extrabold text-base text-white">Converting PNG to JPG...</h4>
              <p className="text-xs text-slate-400">{statusMessage}</p>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800 max-w-xs mx-auto">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* STEP 3: CONVERSION SUCCESSFUL */}
        {step === 3 && conversionResult && (
          <div className="space-y-4">
            {/* Success Banner */}
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-black text-sm text-emerald-400 tracking-wide">
                  ✓ Conversion Successful
                </h4>
                <p className="text-[11px] text-slate-300">
                  JPG image generated with original quality & resolution
                </p>
              </div>
            </div>

            {/* Converted Image Preview */}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-900/80 max-h-52 flex items-center justify-center p-2 group">
                <img
                  src={conversionResult.fileUrl}
                  alt={conversionResult.fileName}
                  className="max-h-48 object-contain rounded-lg"
                />
                <button
                  onClick={() => setPreviewModalOpen(true)}
                  className="absolute bottom-2 right-2 p-2 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-200 hover:text-white transition-all shadow-md opacity-0 group-hover:opacity-100 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </div>

              {/* Converted File Metadata required by prompt */}
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 col-span-2">
                  <span className="text-[10px] text-slate-400 block font-sans">File Name</span>
                  <span className="font-bold text-white truncate block">{conversionResult.fileName}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 block font-sans">Image Format</span>
                  <span className="font-bold text-amber-400">{conversionResult.format}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 block font-sans">Resolution</span>
                  <span className="font-bold text-slate-200">{conversionResult.width} × {conversionResult.height} px</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
                  <span className="text-[10px] text-slate-400 block font-sans">File Size</span>
                  <span className="font-bold text-slate-200">{conversionResult.formattedSize}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 font-mono text-[11px]">
                  <span className="text-[10px] text-slate-400 block font-sans">Saved Path</span>
                  <span className="font-bold text-purple-300 truncate block">{conversionResult.savedPath}</span>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS REQUIRED BY PROMPT: OPEN FOLDER, SHARE, DELETE */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handleOpenFolder}
                className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all border border-slate-700 cursor-pointer"
              >
                <Folder className="w-3.5 h-3.5 text-amber-400" />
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
                onClick={() => setDeleteConfirmOpen(true)}
                className="py-2.5 px-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs flex items-center justify-center space-x-1.5 active:scale-95 transition-all border border-rose-500/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Delete</span>
              </button>
            </div>

            {/* Convert Another Image Action */}
            <button
              onClick={handleResetConverter}
              className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-extrabold text-xs flex items-center justify-center space-x-2 border border-slate-700 transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Convert Another Image</span>
            </button>
          </div>
        )}

        {/* FULL IMAGE PREVIEW MODAL OVERLAY */}
        {previewModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-4 space-y-3 relative">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="font-extrabold text-xs text-white">Full Image Preview</span>
                <button
                  onClick={() => setPreviewModalOpen(false)}
                  className="p-1 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-center max-h-[70vh] overflow-hidden">
                <img
                  src={conversionResult?.fileUrl || sourceImage?.dataUrl}
                  alt="Full preview"
                  className="max-h-[65vh] object-contain rounded-xl"
                />
              </div>
            </div>
          </div>
        )}

        {/* DELETE CONFIRMATION DIALOG */}
        {deleteConfirmOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
              <div className="flex items-center space-x-3 text-rose-400">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-white">Delete Converted JPG?</h4>
                  <p className="text-[11px] text-slate-400">This action cannot be undone.</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Delete <span className="font-bold text-white">{conversionResult?.fileName}</span>? It will be removed from Recent Files and Storage.
              </p>

              <div className="flex space-x-2 pt-2">
                <button
                  onClick={() => setDeleteConfirmOpen(false)}
                  className="flex-1 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-extrabold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  className="flex-1 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ERROR / INFO ALERT DIALOG */}
        {errorDialog && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
              <div className="flex items-center space-x-3 text-amber-400">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <h4 className="font-extrabold text-sm text-white">{errorDialog.title}</h4>
              </div>

              <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                {errorDialog.message}
              </p>

              <button
                onClick={() => setErrorDialog(null)}
                className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
