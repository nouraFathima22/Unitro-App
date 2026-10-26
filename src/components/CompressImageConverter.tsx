import React, { useState, useRef } from 'react';
import {
  X,
  Image as ImageIcon,
  Upload,
  ArrowLeft,
  Camera,
  Share2,
  Trash2,
  Download,
  Eye,
  Sliders,
  Sparkles,
  Zap,
  Edit3,
  Check,
  Maximize2,
  Layers,
  HardDrive
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import {
  ImageCompressService,
  InspectedImageFile,
  ImageCompressSettings,
  CompressedImageResult,
} from '../services/imageCompressService';

interface CompressImageConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onImageGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

export const CompressImageConverter: React.FC<CompressImageConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onImageGenerated,
  triggerToast,
}) => {
  // Step 1: Image Selection & Settings, Step 2: Processing, Step 3: Success Screen
  const [step, setStep] = useState<number>(1);

  // Loaded Images list (supports single or multiple)
  const [images, setImages] = useState<InspectedImageFile[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  // Settings state
  const [settings, setSettings] = useState<ImageCompressSettings>({
    level: 'medium',
    customQualityPercent: 65,
    resolutionScale: 1, // 100%
    outputFormat: 'ORIGINAL',
  });

  // Processing States
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressStage, setProgressStage] = useState<string>('Analyzing image...');

  // Results list
  const [results, setResults] = useState<CompressedImageResult[]>([]);

  // Camera Capture Modal
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Rename modal
  const [isRenameOpen, setIsRenameOpen] = useState<boolean>(false);
  const [renamedName, setRenamedName] = useState<string>('');
  const [errorModal, setErrorModal] = useState<string | null>(null);

  // Preview overlay
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // File Upload Handler
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files) as File[];
      const validImages: InspectedImageFile[] = [];

      for (const f of selectedFiles) {
        if (!f.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp)$/i.test(f.name)) {
          triggerToast(`Skipped non-image file: ${f.name}`);
          continue;
        }
        try {
          const inspected = await ImageCompressService.inspectImage(f);
          validImages.push(inspected);
        } catch (err) {
          console.error(err);
        }
      }

      if (validImages.length > 0) {
        setImages((prev) => [...prev, ...validImages]);
        triggerToast(`Loaded ${validImages.length} image(s).`);
      }
    }
  };

  // Drag & Drop
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = Array.from(e.dataTransfer.files) as File[];
      const validImages: InspectedImageFile[] = [];

      for (const f of droppedFiles) {
        if (f.type.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(f.name)) {
          try {
            const inspected = await ImageCompressService.inspectImage(f);
            validImages.push(inspected);
          } catch (err) {
            console.error(err);
          }
        }
      }

      if (validImages.length > 0) {
        setImages((prev) => [...prev, ...validImages]);
        triggerToast(`Added ${validImages.length} image(s).`);
      }
    }
  };

  // Open Camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (err) {
      setErrorModal('Camera access was denied or is unavailable on this device.');
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  // Capture Photo
  const capturePhoto = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 1920;
    canvas.height = videoRef.current.videoHeight || 1080;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(async (blob) => {
        if (blob) {
          const inspected = await ImageCompressService.inspectImage(blob, `Camera_Capture_${Date.now()}.jpg`);
          setImages((prev) => [...prev, inspected]);
          triggerToast('Photo captured successfully!');
          stopCamera();
        }
      }, 'image/jpeg', 0.95);
    }
  };

  // Remove single loaded image
  const removeImage = (id: string) => {
    setImages((prev) => {
      const filtered = prev.filter((i) => i.id !== id);
      if (selectedIndex >= filtered.length) {
        setSelectedIndex(Math.max(0, filtered.length - 1));
      }
      return filtered;
    });
  };

  // Live Estimate
  const estimate = ImageCompressService.estimateCompressedSize(images, settings);

  // Execute Compression
  const handleCompressImages = async () => {
    if (images.length === 0) return;
    setIsCompressing(true);
    setStep(2);
    setProgress(5);
    setProgressStage('Initializing GPU canvas pipeline...');

    const compressedResults: CompressedImageResult[] = [];

    try {
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const stepProgress = Math.round(((i + 1) / images.length) * 90);
        const res = await ImageCompressService.compressSingleImage(img, settings, (msg, pct) => {
          setProgressStage(`[${i + 1}/${images.length}] ${msg}`);
          setProgress(Math.round(stepProgress * 0.7 + pct * 0.3));
        });
        compressedResults.push(res);

        // Record into App state under UNITRO Files/Images
        const fileRecord: ConvertedPdfFile = {
          id: res.id,
          name: res.fileName,
          category: 'Images',
          size: res.compressedSizeFormatted,
          bytes: res.compressedSizeBytes,
          date: 'Just now',
          starred: false,
          pageCount: 1,
          pdfUrl: res.blobUrl,
          blob: res.blob,
        };
        onImageGenerated(fileRecord);
      }

      setResults(compressedResults);
      setProgress(100);
      setProgressStage('All images compressed successfully!');
      setTimeout(() => {
        setIsCompressing(false);
        setStep(3);
        triggerToast(`Successfully compressed ${compressedResults.length} image(s)!`);
      }, 400);
    } catch (err: any) {
      setErrorModal(err.message || 'Error occurred during image compression.');
      setIsCompressing(false);
      setStep(1);
    }
  };

  // Rename result file
  const handleRenameSave = () => {
    if (!renamedName.trim() || results.length === 0) return;
    const updated = [...results];
    const ext = updated[0].fileName.split('.').pop();
    const finalName = renamedName.toLowerCase().endsWith(`.${ext}`) ? renamedName : `${renamedName}.${ext}`;
    updated[0].fileName = finalName;
    setResults(updated);
    setIsRenameOpen(false);
    triggerToast(`Renamed to ${finalName}`);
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
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-950/40">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-extrabold text-base tracking-wide ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Compress Image
                </h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Reduce image size while maintaining optimal clarity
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

        {/* STEP 1: IMAGE SELECTION & SETTINGS */}
        {step === 1 && (
          <div className="space-y-4">
            {images.length === 0 ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="border-2 border-dashed border-purple-500/30 hover:border-purple-500 bg-slate-950/60 rounded-3xl p-6 text-center space-y-4 transition-all group"
              >
                <div className="w-14 h-14 mx-auto rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform shadow-lg shadow-purple-950/30">
                  <Upload className="w-7 h-7" />
                </div>

                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm text-white">Select or Drag Images</h4>
                  <p className="text-xs text-slate-400">Supports JPG, JPEG, PNG & WEBP formats</p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <label className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs cursor-pointer shadow-lg shadow-purple-950/40 transition-all active:scale-95 flex items-center space-x-2">
                    <ImageIcon className="w-4 h-4" />
                    <span>Choose Images</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      multiple
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>

                  <button
                    onClick={startCamera}
                    className="px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 font-extrabold text-xs transition-all active:scale-95 flex items-center space-x-2"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture Photo</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Images Preview & Thumbnails List */}
                <div className="bg-slate-950 rounded-2xl p-3 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">
                      Loaded Images ({images.length})
                    </span>
                    <label className="text-[10px] text-purple-400 font-bold hover:underline cursor-pointer flex items-center space-x-1">
                      <Upload className="w-3 h-3" />
                      <span>Add More</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Main Selected Image Preview Card */}
                  {images[selectedIndex] && (
                    <div className="relative rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden group">
                      <img
                        src={images[selectedIndex].previewUrl}
                        alt="Preview"
                        className="w-full h-40 object-contain bg-black/40"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-90 p-3 flex flex-col justify-end">
                        <div className="flex items-center justify-between text-white text-xs font-bold">
                          <span className="truncate max-w-[200px]">
                            {images[selectedIndex].fileName}
                          </span>
                          <span className="text-purple-400 font-mono text-[11px]">
                            {images[selectedIndex].width} × {images[selectedIndex].height} px
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5 font-mono">
                          <span>{images[selectedIndex].format}</span>
                          <span>{images[selectedIndex].sizeFormatted}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => removeImage(images[selectedIndex].id)}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500/80 hover:bg-red-600 text-white flex items-center justify-center transition-transform hover:scale-110 shadow-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Thumbnail Carousel */}
                  {images.length > 1 && (
                    <div className="flex space-x-2 overflow-x-auto pb-1 pt-1">
                      {images.map((img, idx) => (
                        <div
                          key={img.id}
                          onClick={() => setSelectedIndex(idx)}
                          className={`relative w-14 h-14 rounded-xl overflow-hidden border cursor-pointer shrink-0 transition-all ${
                            idx === selectedIndex
                              ? 'border-purple-500 ring-2 ring-purple-500/30 scale-105'
                              : 'border-slate-800 opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={img.previewUrl}
                            alt={img.fileName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compression Level Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                    <span>Compression Level</span>
                    <span className="text-purple-400 font-mono text-[10px]">
                      {settings.level === 'low'
                        ? 'High Quality (~88%)'
                        : settings.level === 'medium'
                        ? 'Balanced (~68%)'
                        : settings.level === 'high'
                        ? 'Maximum Shrink (~38%)'
                        : `Custom (${settings.customQualityPercent}%)`}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'low', label: 'Low', desc: 'High Quality' },
                      { id: 'medium', label: 'Medium', desc: 'Balanced' },
                      { id: 'high', label: 'High', desc: 'Max Compress' },
                      { id: 'custom', label: 'Custom', desc: 'Slider' },
                    ].map((lvl) => (
                      <button
                        key={lvl.id}
                        onClick={() =>
                          setSettings((s) => ({ ...s, level: lvl.id as ImageCompressSettings['level'] }))
                        }
                        className={`p-2.5 rounded-2xl border text-center transition-all active:scale-95 ${
                          settings.level === lvl.id
                            ? 'bg-purple-500/20 border-purple-500 text-white shadow-lg'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span className="font-extrabold text-xs block">{lvl.label}</span>
                        <span className="text-[9px] text-purple-300 font-mono">{lvl.desc}</span>
                      </button>
                    ))}
                  </div>

                  {settings.level === 'custom' && (
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5 animate-fade-in">
                      <div className="flex justify-between text-xs font-mono text-slate-300">
                        <span>Quality Slider</span>
                        <span className="text-purple-400 font-bold">{settings.customQualityPercent}%</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="100"
                        value={settings.customQualityPercent}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            customQualityPercent: parseInt(e.target.value, 10),
                          }))
                        }
                        className="w-full accent-purple-500 cursor-pointer h-2 bg-slate-900 rounded-lg"
                      />
                    </div>
                  )}
                </div>

                {/* Resolution Scale Option */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                    <span>Resolution Scaling</span>
                    <span className="text-purple-400 font-mono text-[10px]">
                      {settings.resolutionScale * 100}% Original Dimensions
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { scale: 1, label: '100%', desc: 'Original' },
                      { scale: 0.75, label: '75%', desc: 'HD Quality' },
                      { scale: 0.5, label: '50%', desc: 'Medium' },
                      { scale: 0.25, label: '25%', desc: 'Thumbnail' },
                    ].map((r) => (
                      <button
                        key={r.scale}
                        onClick={() =>
                          setSettings((s) => ({
                            ...s,
                            resolutionScale: r.scale as ImageCompressSettings['resolutionScale'],
                          }))
                        }
                        className={`p-2 rounded-xl border text-center transition-all ${
                          settings.resolutionScale === r.scale
                            ? 'bg-purple-500/20 border-purple-500 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="font-extrabold text-xs block">{r.label}</span>
                        <span className="text-[9px] font-mono text-purple-300">{r.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Estimated Size Banner */}
                <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                    <div>
                      <span className="font-bold text-purple-300 block">Estimated Output</span>
                      <span className="text-[10px] text-slate-400">Save approx ~{estimate.spaceSavedPercent}%</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-sm text-white block">
                      {estimate.estimatedSizeFormatted}
                    </span>
                    <span className="text-[10px] text-purple-400 font-bold">
                      -{ImageCompressService.formatBytes(estimate.spaceSavedBytes)}
                    </span>
                  </div>
                </div>

                {/* Submit Compress Button */}
                <button
                  onClick={handleCompressImages}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-sm shadow-xl shadow-purple-950/50 transition-all active:scale-95 flex items-center justify-center space-x-2"
                >
                  <Zap className="w-4.5 h-4.5" />
                  <span>Compress {images.length} Image(s) Now</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: PROCESSING INDICATOR */}
        {step === 2 && (
          <div className="py-12 text-center space-y-6 animate-fade-in">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-purple-500/20 animate-ping" />
              <div className="w-20 h-20 rounded-full bg-purple-500/10 border-2 border-purple-500 flex items-center justify-center text-purple-400">
                <Zap className="w-9 h-9 animate-bounce" />
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-extrabold text-base text-white">Compressing Images...</h4>
              <p className="text-xs text-purple-300 font-mono">{progressStage}</p>
            </div>

            <div className="max-w-md mx-auto space-y-1.5">
              <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800 p-0.5">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs font-mono text-slate-400 font-bold">{progress}% Completed</span>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS & RESULTS */}
        {step === 3 && results.length > 0 && (
          <div className="space-y-4 animate-fade-in">
            <div className="p-4 rounded-3xl bg-purple-500/10 border border-purple-500/30 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
                <Check className="w-6 h-6" />
              </div>

              <h4 className="font-extrabold text-sm text-white">Compression Complete!</h4>
              <p className="text-xs text-slate-300">Saved inside UNITRO Files/Images</p>

              {/* Stats Summary Box */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-purple-500/20">
                <div className="bg-slate-950/60 p-2 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-bold">Original</span>
                  <span className="text-xs font-mono font-bold text-slate-300">
                    {results[0].originalSizeFormatted}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-bold">Compressed</span>
                  <span className="text-xs font-mono font-bold text-purple-400">
                    {results[0].compressedSizeFormatted}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-bold">Saved</span>
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    {results[0].spaceSavedFormatted}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-2 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-bold">Ratio</span>
                  <span className="text-xs font-mono font-bold text-pink-400">
                    -{results[0].spaceSavedPercent}%
                  </span>
                </div>
              </div>
            </div>

            {/* Compressed Image Card Preview */}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center space-x-3">
              <img
                src={results[0].blobUrl}
                alt="Compressed"
                className="w-16 h-16 rounded-xl object-cover border border-slate-800"
              />
              <div className="flex-1 min-w-0">
                <h5 className="font-extrabold text-xs text-white truncate">{results[0].fileName}</h5>
                <p className="text-[10px] text-purple-400 font-mono">
                  {results[0].width} × {results[0].height} px • {results[0].format}
                </p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                  Size: {results[0].compressedSizeFormatted}
                </p>
              </div>
            </div>

            {/* Actions Grid */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPreviewImage(results[0].blobUrl)}
                className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs transition-all active:scale-95 flex items-center justify-center space-x-2"
              >
                <Eye className="w-4 h-4 text-purple-400" />
                <span>Open Preview</span>
              </button>

              <button
                onClick={() => {
                  const a = document.createElement('a');
                  a.href = results[0].blobUrl;
                  a.download = results[0].fileName;
                  a.click();
                  triggerToast('Exporting image download...');
                }}
                className="py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs transition-all active:scale-95 flex items-center justify-center space-x-2 shadow-lg shadow-purple-950/40"
              >
                <Download className="w-4 h-4" />
                <span>Export Download</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => {
                  setRenamedName(results[0].fileName);
                  setIsRenameOpen(true);
                }}
                className="py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold transition-all flex items-center justify-center space-x-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                <span>Rename</span>
              </button>

              <button
                onClick={() => {
                  if (navigator.share && results[0].blob) {
                    const file = new File([results[0].blob], results[0].fileName, {
                      type: results[0].blob.type,
                    });
                    navigator.share({ files: [file], title: results[0].fileName });
                  } else {
                    triggerToast('Sharing options copied to clipboard!');
                  }
                }}
                className="py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold transition-all flex items-center justify-center space-x-1.5"
              >
                <Share2 className="w-3.5 h-3.5 text-purple-400" />
                <span>Share</span>
              </button>

              <button
                onClick={() => {
                  setResults([]);
                  setImages([]);
                  setStep(1);
                  triggerToast('Cleared results.');
                }}
                className="py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-red-400 text-xs font-bold transition-all flex items-center justify-center space-x-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Camera Capture Modal */}
      {isCameraActive && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-between p-4 animate-fade-in">
          <div className="w-full flex items-center justify-between">
            <span className="text-white text-xs font-extrabold flex items-center space-x-2">
              <Camera className="w-4 h-4 text-purple-400" />
              <span>UNITRO Camera Capture</span>
            </span>
            <button
              onClick={stopCamera}
              className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative w-full max-w-md aspect-video bg-slate-900 rounded-3xl overflow-hidden border border-slate-800">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          </div>

          <button
            onClick={capturePhoto}
            className="w-16 h-16 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-2xl active:scale-95 transition-transform"
          >
            <div className="w-12 h-12 rounded-full border-2 border-slate-950 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-purple-600" />
            </div>
          </button>
        </div>
      )}

      {/* Rename File Modal */}
      {isRenameOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <h4 className="font-extrabold text-sm text-white">Rename Image File</h4>
            <input
              type="text"
              value={renamedName}
              onChange={(e) => setRenamedName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setIsRenameOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleRenameSave}
                className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Full Image Modal */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-pointer"
        >
          <img
            src={previewImage}
            alt="Preview Full"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain"
          />
        </div>
      )}

      {/* Error Modal */}
      {errorModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 space-y-3 shadow-2xl text-center">
            <h4 className="font-extrabold text-sm text-red-400">Error</h4>
            <p className="text-xs text-slate-300">{errorModal}</p>
            <button
              onClick={() => setErrorModal(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-extrabold text-xs"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
