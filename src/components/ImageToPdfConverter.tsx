import React, { useState, useRef } from 'react';
import jsPDF from 'jspdf';
import {
  Image as ImageIcon,
  Upload,
  X,
  Trash2,
  ArrowUp,
  ArrowDown,
  FileText,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Download,
  Eye,
  RefreshCw,
  Folder,
  ChevronLeft,
  Zap,
  Info,
  Crop,
  Edit3
} from 'lucide-react';
import { ImageEditorModal, EditableImageItem } from './ImageEditorModal';

export interface ConvertedPdfFile {
  id: string;
  name: string;
  category: 'PDFs' | 'Documents' | 'Word' | 'Images' | 'Archives' | 'Audio';
  size: string;
  bytes: number;
  date: string;
  starred: boolean;
  pageCount: number;
  pdfUrl?: string;
  blob?: Blob;
}

interface ImageToPdfConverterProps {
  themeMode: 'dark' | 'light' | 'system';
  onClose: () => void;
  onPdfGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
}

interface SelectedImage {
  id: string;
  name: string;
  dataUrl: string;
  originalDataUrl?: string;
  sizeBytes: number;
  width: number;
  height: number;
  format: string;
}

export const ImageToPdfConverter: React.FC<ImageToPdfConverterProps> = ({
  themeMode,
  onClose,
  onPdfGenerated,
  triggerToast,
}) => {
  // Step state: 1 = Image Selection, 2 = Customization & Preview, 3 = Generating / Complete
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Selected Images
  const [images, setImages] = useState<SelectedImage[]>([]);

  // PDF Customization Options
  const [pageSize, setPageSize] = useState<'A4' | 'Original Size'>('A4');
  const [orientation, setOrientation] = useState<'Portrait'>('Portrait');
  const [imageQuality, setImageQuality] = useState<'High Quality' | 'Medium' | 'Compressed'>('High Quality');
  const [customPdfName, setCustomPdfName] = useState<string>(
    `UNITRO_Scan_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${Math.floor(Math.random() * 899 + 100)}`
  );

  // File Inputs
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Generation Loading & Result
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedPdf, setGeneratedPdf] = useState<ConvertedPdfFile | null>(null);
  const [errorModal, setErrorModal] = useState<string | null>(null);

  // Active Image being edited in ImageEditorModal
  const [editingImage, setEditingImage] = useState<SelectedImage | null>(null);

  // Handle Gallery Selection (JPG, JPEG, PNG, WEBP)
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const newItems: SelectedImage[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!validTypes.includes(file.type)) {
        triggerToast(`Skipped ${file.name}: Only JPG, PNG & WEBP supported.`);
        continue;
      }

      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target?.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const imgObj = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = dataUrl;
        });

        const newImg: SelectedImage = {
          id: 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
          name: file.name,
          dataUrl,
          originalDataUrl: dataUrl,
          sizeBytes: file.size,
          width: imgObj.naturalWidth || imgObj.width,
          height: imgObj.naturalHeight || imgObj.height,
          format: file.type.split('/')[1]?.toUpperCase() || 'IMG',
        };
        newItems.push(newImg);
      } catch (err) {
        console.error('Error loading image', err);
      }
    }

    if (newItems.length > 0) {
      setImages((prev) => [...prev, ...newItems]);
      // Automatically open image editor for the newly imported image
      setEditingImage(newItems[0]);
      triggerToast(`Imported ${newItems.length} image${newItems.length > 1 ? 's' : ''} — Opening Editor`);
    }

    // Reset input
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  // Handle saving edits from ImageEditorModal
  const handleSaveEditedImage = (updated: EditableImageItem) => {
    setImages((prev) =>
      prev.map((img) =>
        img.id === updated.id
          ? {
              ...img,
              dataUrl: updated.dataUrl,
              originalDataUrl: updated.originalDataUrl || img.originalDataUrl || img.dataUrl,
              width: updated.width,
              height: updated.height,
              sizeBytes: updated.sizeBytes,
              format: updated.format,
            }
          : img
      )
    );
    setEditingImage(null);
    triggerToast('Image edits applied successfully!');
  };

  // Reordering Images
  const moveImage = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const newArr = [...images];
    const temp = newArr[index];
    newArr[index] = newArr[targetIndex];
    newArr[targetIndex] = temp;
    setImages(newArr);
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
    triggerToast('Image removed');
  };

  const clearAllImages = () => {
    setImages([]);
    triggerToast('Cleared all selected images');
  };

  // File Size Estimation Logic
  const calculateEstimatedSize = () => {
    if (images.length === 0) return '0 KB';
    const totalRaw = images.reduce((sum, img) => sum + img.sizeBytes, 0);

    let multiplier = 1.0;
    if (imageQuality === 'Medium') multiplier = 0.65;
    if (imageQuality === 'Compressed') multiplier = 0.35;

    const estBytes = Math.round(totalRaw * multiplier);
    if (estBytes > 1024 * 1024) {
      return (estBytes / (1024 * 1024)).toFixed(2) + ' MB';
    }
    return Math.round(estBytes / 1024) + ' KB';
  };

  // Generate Real PDF Document using jsPDF
  const generatePdfDocument = async () => {
    if (images.length === 0) {
      setErrorModal('Please select at least one image to convert into PDF.');
      return;
    }

    setIsGenerating(true);
    setErrorModal(null);

    try {
      // Setup compression factor
      let qualityFactor = 0.92;
      if (imageQuality === 'Medium') qualityFactor = 0.7;
      if (imageQuality === 'Compressed') qualityFactor = 0.45;

      let doc: jsPDF | null = null;

      for (let i = 0; i < images.length; i++) {
        const img = images[i];

        // Process image dimensions & page size in mm (Portrait)
        let pageWidthMM = 210; // Default A4 Portrait Width
        let pageHeightMM = 297; // Default A4 Portrait Height

        if (pageSize === 'Original Size') {
          // Calculate mm from px (at 96 DPI: 1 inch = 25.4mm = 96px)
          pageWidthMM = (img.width * 25.4) / 96;
          pageHeightMM = (img.height * 25.4) / 96;
        } else {
          // A4 Size (210 x 297 mm)
          pageWidthMM = 210;
          pageHeightMM = 297;
        }

        // Initialize document on first page or add page with explicit dimensions in portrait
        if (i === 0) {
          doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: [pageWidthMM, pageHeightMM],
          });
        } else if (doc) {
          doc.addPage([pageWidthMM, pageHeightMM], 'portrait');
        }

        if (!doc) continue;

        // Query the active page dimensions directly from jsPDF
        const actualPageW = doc.internal.pageSize.getWidth();
        const actualPageH = doc.internal.pageSize.getHeight();

        // Fit image within the full page preserving aspect ratio
        const availW = actualPageW;
        const availH = actualPageH;

        const imgAspect = img.width / img.height;
        let renderW = availW;
        let renderH = availW / imgAspect;

        if (renderH > availH) {
          renderH = availH;
          renderW = availH * imgAspect;
        }

        // Center the image on the page
        const xPos = (actualPageW - renderW) / 2;
        const yPos = (actualPageH - renderH) / 2;

        // Convert image to compressed JPEG format on canvas if quality adjustment is requested
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        const tempImg = new Image();
        tempImg.src = img.dataUrl;
        await new Promise((resolve) => {
          tempImg.onload = resolve;
        });

        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(tempImg, 0, 0);
        }

        const processedDataUrl = canvas.toDataURL('image/jpeg', qualityFactor);

        doc.addImage(processedDataUrl, 'JPEG', xPos, yPos, renderW, renderH);
      }

      if (!doc) throw new Error('PDF initialization failed.');

      // Get Blob and downloadable URL
      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      const sizeFormatted =
        pdfBlob.size > 1024 * 1024
          ? (pdfBlob.size / (1024 * 1024)).toFixed(2) + ' MB'
          : Math.round(pdfBlob.size / 1024) + ' KB';

      const fileName = customPdfName.endsWith('.pdf') ? customPdfName : `${customPdfName}.pdf`;

      const newPdfFile: ConvertedPdfFile = {
        id: 'pdf_' + Date.now(),
        name: fileName,
        category: 'PDFs',
        size: sizeFormatted,
        bytes: pdfBlob.size,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        starred: false,
        pageCount: images.length,
        pdfUrl: blobUrl,
        blob: pdfBlob,
      };

      setGeneratedPdf(newPdfFile);
      onPdfGenerated(newPdfFile);
      setStep(3);
      triggerToast(`PDF successfully generated & saved to UNITRO Files!`);
    } catch (err: any) {
      console.error('PDF Generation Error:', err);
      setErrorModal('Conversion failed: ' + (err.message || 'Unknown error occurred during rendering.'));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!generatedPdf || !generatedPdf.pdfUrl) return;
    const link = document.createElement('a');
    link.href = generatedPdf.pdfUrl;
    link.download = generatedPdf.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast(`Downloaded ${generatedPdf.name}`);
  };

  const isDark = themeMode !== 'light';

  return (
    <div className={`fixed inset-0 z-50 backdrop-blur-xl flex flex-col justify-between overflow-y-auto p-4 sm:p-6 animate-fade-in ${
      isDark ? 'bg-slate-950/90 text-white' : 'bg-slate-900/60 text-slate-900'
    }`}>
      {/* Container wrapper for consistent modal presentation */}
      <div className={`max-w-3xl w-full mx-auto p-5 sm:p-6 rounded-3xl border shadow-2xl flex flex-col justify-between my-auto transition-colors ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        {/* Top Header Bar */}
        <div className={`flex items-center justify-between border-b pb-3 mb-4 ${
          isDark ? 'border-slate-800' : 'border-slate-100'
        }`}>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                if (step === 2) setStep(1);
                else if (step === 3) setStep(2);
                else onClose();
              }}
              className={`p-2 rounded-2xl border active:scale-95 transition-all cursor-pointer ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900'
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center text-white shadow-md">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className={`text-base sm:text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Image to PDF
                </h2>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Convert images into clean PDF documents
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-2xl border active:scale-95 transition-all cursor-pointer ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                : 'bg-slate-100 border-slate-200 text-slate-500 hover:text-slate-900'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

      {/* Main Content Area */}
      <div className="max-w-3xl w-full mx-auto flex-1 space-y-6">
        {/* STEP 1: IMAGE SELECTION & REORDERING */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            {/* Gallery Input */}
            <div>
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={handleFileSelect}
              />
              <button
                onClick={() => galleryInputRef.current?.click()}
                className="w-full p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-pink-500/50 text-left flex items-start space-x-3.5 transition-all active:scale-98 group shadow-lg"
              >
                <div className="p-3 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 text-white shrink-0 shadow-md">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-white group-hover:text-pink-300">
                    Select Images from Gallery
                  </h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                    Choose multiple JPG, PNG, or WEBP photos from device.
                  </p>
                </div>
              </button>
            </div>

            {/* Selected Images Preview & Reorder List */}
            {images.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="font-extrabold text-xs uppercase tracking-wider text-pink-400">
                      Selected Pages ({images.length})
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Drag or use arrows to reorder
                    </span>
                  </div>

                  <button
                    onClick={clearAllImages}
                    className="text-xs font-bold text-rose-400 hover:underline flex items-center space-x-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {images.map((img, idx) => (
                    <div
                      key={img.id}
                      className="group relative rounded-2xl bg-slate-900 border border-slate-800 p-2 space-y-2 hover:border-pink-500/50 transition-all shadow-md"
                    >
                      {/* Thumbnail Container */}
                      <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-slate-950 border border-slate-800/80 group/thumb">
                        <img
                          src={img.dataUrl}
                          alt={img.name}
                          className="w-full h-full object-cover cursor-pointer"
                          onClick={() => setEditingImage(img)}
                        />

                        {/* Page Badge */}
                        <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-slate-950/80 backdrop-blur-md text-[9px] font-mono font-bold text-pink-400 border border-pink-500/30">
                          Page {idx + 1}
                        </div>

                        {/* Edit / Crop Button */}
                        <button
                          onClick={() => setEditingImage(img)}
                          className="absolute bottom-1.5 left-1.5 px-2 py-1 rounded-lg bg-slate-900/90 hover:bg-pink-600 text-white shadow-md text-[9px] font-bold flex items-center space-x-1 border border-slate-700/80 hover:border-pink-500 active:scale-95 transition-all"
                          title="Crop & Rotate Image"
                        >
                          <Crop className="w-3 h-3 text-pink-400 group-hover/thumb:text-white" />
                          <span>Crop</span>
                        </button>

                        {/* Remove Overlay Button */}
                        <button
                          onClick={() => removeImage(img.id)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-500 text-white shadow-md hover:bg-rose-600 active:scale-90 transition-all"
                          title="Remove image"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Info & Reorder Controls */}
                      <div className="flex items-center justify-between text-[10px]">
                        <div className="min-w-0 pr-1">
                          <p className="font-bold truncate text-slate-200">{img.name}</p>
                          <p className="text-[9px] text-slate-400 font-mono">
                            {img.width}x{img.height} • {Math.round(img.sizeBytes / 1024)}KB
                          </p>
                        </div>

                        {/* Reorder Buttons */}
                        <div className="flex flex-col space-y-1 shrink-0">
                          <button
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, 'up')}
                            className="p-1 rounded-md bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            disabled={idx === images.length - 1}
                            onClick={() => moveImage(idx, 'down')}
                            className="p-1 rounded-md bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: PDF CUSTOMIZATION & PREVIEW */}
        {step === 2 && (
          <div className="space-y-6 animate-fade-in">
            {/* PDF Name Input */}
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-2">
              <label className="text-xs font-extrabold uppercase tracking-wider text-pink-400 flex items-center space-x-2">
                <FileText className="w-4 h-4 text-pink-400" />
                <span>Document File Name</span>
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={customPdfName}
                  onChange={(e) => setCustomPdfName(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-pink-500 font-mono"
                  placeholder="Enter PDF name..."
                />
                <span className="text-xs text-slate-500 font-mono font-bold">.pdf</span>
              </div>
            </div>

            {/* PDF Layout & Settings Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Page Size */}
              <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-purple-400">
                  Page Size
                </span>
                <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                  {(['A4', 'Original Size'] as const).map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setPageSize(sz)}
                      className={`py-2 px-2 rounded-xl text-[10px] transition-all border ${
                        pageSize === sz
                          ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white border-pink-500 shadow-md'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Orientation */}
              <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-pink-400">
                  Orientation
                </span>
                <div className="grid grid-cols-1 gap-1.5 text-xs font-bold">
                  <button
                    onClick={() => setOrientation('Portrait')}
                    className="py-2 px-2 rounded-xl text-[10px] transition-all border bg-gradient-to-r from-purple-600 to-pink-600 text-white border-pink-500 shadow-md"
                  >
                    Portrait
                  </button>
                </div>
              </div>

              {/* Image Quality */}
              <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                  Image Quality
                </span>
                <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
                  {(['High Quality', 'Medium', 'Compressed'] as const).map((q) => (
                    <button
                      key={q}
                      onClick={() => setImageQuality(q)}
                      className={`py-2 px-1 rounded-xl text-[10px] transition-all border ${
                        imageQuality === q
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white border-emerald-400 shadow-md'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Document Preview & Estimated File Details */}
            <div className="p-4 rounded-3xl bg-gradient-to-br from-purple-950/40 to-pink-950/30 border border-pink-500/30 space-y-3">
              <div className="flex items-center justify-between border-b border-pink-500/20 pb-2">
                <h4 className="font-extrabold text-xs text-pink-300 uppercase tracking-wider flex items-center space-x-2">
                  <Eye className="w-4 h-4 text-pink-400" />
                  <span>PDF Document Summary</span>
                </h4>
                <span className="text-[10px] font-mono text-slate-400">UNITRO Engine</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <p className="text-[10px] text-slate-400">Total Pages</p>
                  <p className="font-black text-pink-400 text-sm">{images.length}</p>
                </div>

                <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <p className="text-[10px] text-slate-400">Page Size</p>
                  <p className="font-black text-purple-300 text-xs">{pageSize}</p>
                </div>

                <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <p className="text-[10px] text-slate-400">Quality</p>
                  <p className="font-black text-emerald-400 text-xs">{imageQuality.split(' ')[0]}</p>
                </div>

                <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <p className="text-[10px] text-slate-400">Est. Size</p>
                  <p className="font-black text-amber-400 text-xs">{calculateEstimatedSize()}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: CONVERSION COMPLETE / RESULT */}
        {step === 3 && generatedPdf && (
          <div className="space-y-6 text-center animate-fade-in py-4">
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 p-1 shadow-2xl mx-auto flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-12 h-12 text-slate-950" />
            </div>

            <div>
              <h3 className="text-xl font-black text-white">PDF Conversion Successful!</h3>
              <p className="text-xs text-slate-400 mt-1">
                Your file has been generated and added to UNITRO Files workspace.
              </p>
            </div>

            {/* File Card Details */}
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 max-w-md mx-auto space-y-3 text-left">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-pink-400" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm text-white truncate">{generatedPdf.name}</h4>
                  <p className="text-[10px] text-slate-400 font-mono">
                    {generatedPdf.size} • {generatedPdf.pageCount} Pages • {generatedPdf.date}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800/80 text-[10px] font-mono text-slate-300 space-y-1">
                <p>• Location: <span className="text-pink-400">UNITRO Files / PDF Folder</span></p>
                <p>• Recent Files: <span className="text-emerald-400">Updated</span></p>
                <p>• Storage Calculation: <span className="text-amber-400">Added {generatedPdf.size}</span></p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto pt-2">
              <button
                onClick={handleDownloadPdf}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-extrabold text-xs flex items-center justify-center space-x-2 shadow-xl active:scale-95 hover:opacity-90 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF File</span>
              </button>

              <button
                onClick={() => {
                  setStep(1);
                  setImages([]);
                }}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs hover:text-white active:scale-95 transition-all"
              >
                Convert Another
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Footer */}
      <div className="max-w-3xl w-full mx-auto border-t border-slate-800 pt-4 mt-6 flex items-center justify-between">
        {step === 1 && (
          <>
            <div className="text-xs text-slate-400">
              {images.length === 0 ? 'No images selected' : `${images.length} images ready`}
            </div>

            <button
              disabled={images.length === 0}
              onClick={() => setStep(2)}
              className={`px-6 py-3 rounded-2xl font-extrabold text-xs flex items-center space-x-2 transition-all ${
                images.length > 0
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-xl active:scale-95 hover:opacity-90'
                  : 'bg-slate-900 border border-slate-800 text-slate-600 cursor-not-allowed'
              }`}
            >
              <span>Next: Customize PDF</span>
              <ChevronLeft className="w-4 h-4 rotate-180" />
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <button
              onClick={() => setStep(1)}
              className="px-5 py-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs hover:text-white"
            >
              Back to Images
            </button>

            <button
              disabled={isGenerating}
              onClick={generatePdfDocument}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-pink-500 text-white font-extrabold text-xs flex items-center space-x-2 shadow-xl active:scale-95 hover:opacity-90 disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>Converting & Saving...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Generate PDF Now</span>
                </>
              )}
            </button>
          </>
        )}

        {step === 3 && (
          <button
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs hover:text-white"
          >
            Back to UNITRO Workspace
          </button>
        )}
      </div>

      {/* Material 3 Clean Error Dialog */}
      {errorModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div>
              <h4 className="font-extrabold text-sm text-white">Notice</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{errorModal}</p>
            </div>

            <button
              onClick={() => setErrorModal(null)}
              className="w-full py-2.5 rounded-2xl bg-pink-500 text-white font-extrabold text-xs active:scale-95"
            >
              Understand & Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Google Photos-style Crop & Rotate Image Editor */}
      {editingImage && (
        <ImageEditorModal
          image={editingImage}
          themeMode={themeMode}
          onSave={handleSaveEditedImage}
          onCancel={() => setEditingImage(null)}
        />
      )}
      </div>
    </div>
  );
};
