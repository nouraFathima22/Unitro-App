import '../polyfills';
import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument } from 'pdf-lib';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export interface InspectedCompressPdf {
  file: File | Blob;
  fileName: string;
  sizeBytes: number;
  sizeFormatted: string;
  totalPages: number;
  lastModifiedDate: string;
  isPasswordProtected: boolean;
  isCorrupted: boolean;
}

export type CompressionPresetMode = 'low' | 'medium' | 'custom';

export interface CompressResultSummary {
  id: string;
  pdfBlob: Blob;
  blobUrl: string;
  fileName: string;
  originalSizeBytes: number;
  originalSizeFormatted: string;
  compressedSizeBytes: number;
  compressedSizeFormatted: string;
  spaceSavedBytes: number;
  spaceSavedFormatted: string;
  compressionPercentage: number;
  processingTime: string;
  pageCount: number;
  createdTime: string;
}

export class PdfCompressService {
  /**
   * Format byte count into human readable string
   */
  static formatBytes(bytes: number): string {
    if (bytes <= 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  /**
   * Inspects an uploaded PDF file for Compression
   */
  static async inspectPdf(file: File | Blob, customName?: string): Promise<InspectedCompressPdf> {
    const fileName = customName || (file as File).name || 'Document.pdf';
    const sizeBytes = file.size;
    const sizeFormatted = this.formatBytes(sizeBytes);

    let lastModifiedDate = 'Today';
    if (file instanceof File && file.lastModified) {
      const d = new Date(file.lastModified);
      lastModifiedDate = d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      const totalPages = pdfDoc.getPageCount();

      return {
        file,
        fileName,
        sizeBytes,
        sizeFormatted,
        totalPages,
        lastModifiedDate,
        isPasswordProtected: pdfDoc.isEncrypted,
        isCorrupted: false,
      };
    } catch (e: any) {
      console.warn('Error inspecting PDF for compression:', e);
      if (e?.message?.toLowerCase().includes('encrypted') || e?.message?.toLowerCase().includes('password')) {
        return {
          file,
          fileName,
          sizeBytes,
          sizeFormatted,
          totalPages: 0,
          lastModifiedDate,
          isPasswordProtected: true,
          isCorrupted: false,
        };
      }
      return {
        file,
        fileName,
        sizeBytes,
        sizeFormatted,
        totalPages: 0,
        lastModifiedDate,
        isPasswordProtected: false,
        isCorrupted: true,
      };
    }
  }

  /**
   * Performs real PDF compression.
   * Renders pages with scale and JPEG quality determined by the selected mode/ratio,
   * constructs a clean compressed PDF document using object stream compression,
   * and measures the exact real byte output.
   */
  static async compressPdf(
    inspectedPdf: InspectedCompressPdf,
    options: {
      mode: CompressionPresetMode;
      customSliderValue?: number; // 10 to 90% (lower value = smaller size / higher compression)
    },
    onProgress?: (stage: string, percent: number) => void
  ): Promise<CompressResultSummary> {
    const startTime = performance.now();

    if (inspectedPdf.isPasswordProtected) {
      throw new Error(`"${inspectedPdf.fileName}" is password protected. Please unlock it before compressing.`);
    }
    if (inspectedPdf.isCorrupted) {
      throw new Error(`"${inspectedPdf.fileName}" is corrupted or unreadable.`);
    }

    if (onProgress) onProgress('Reading PDF document...', 10);
    await new Promise((r) => setTimeout(r, 80));

    const arrayBuffer = await inspectedPdf.file.arrayBuffer();

    // Determine render scale & JPEG compression quality based on mode & ratio
    let scale = 1.0;
    let jpegQuality = 0.65;

    if (options.mode === 'low') {
      // Low compression = highest quality, gentle size reduction
      scale = 1.35;
      jpegQuality = 0.82;
    } else if (options.mode === 'medium') {
      // Medium compression = balanced quality and size
      scale = 1.0;
      jpegQuality = 0.60;
    } else if (options.mode === 'custom') {
      // Custom mode: slider value between 10% and 90%
      // Lower ratio = stronger compression / smaller file size
      const ratio = Math.max(10, Math.min(95, options.customSliderValue ?? 50));
      // Map ratio (10 -> 95) to scale (0.50 -> 1.40) and jpegQuality (0.18 -> 0.85)
      const factor = ratio / 100;
      scale = Math.max(0.50, Math.min(1.40, 0.45 + factor * 0.95));
      jpegQuality = Math.max(0.18, Math.min(0.88, 0.12 + factor * 0.76));
    }

    let compressedBlob: Blob;
    let totalPages = 1;

    try {
      if (onProgress) onProgress('Loading document pages...', 25);
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(arrayBuffer),
        useSystemFonts: true,
      });

      const pdfDoc = await loadingTask.promise;
      totalPages = pdfDoc.numPages;

      const newPdfDoc = await PDFDocument.create();

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        const pct = Math.round(25 + (pageNum / totalPages) * 55);
        if (onProgress) onProgress(`Compressing page ${pageNum} of ${totalPages}...`, pct);

        const page = await pdfDoc.getPage(pageNum);
        const originalViewport = page.getViewport({ scale: 1.0 });
        const renderViewport = page.getViewport({ scale });

        // Offscreen Canvas for page rasterization
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(renderViewport.width));
        canvas.height = Math.max(1, Math.round(renderViewport.height));
        const ctx = canvas.getContext('2d', { alpha: false });

        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({
            canvas: canvas,
            canvasContext: ctx,
            viewport: renderViewport,
            intent: 'display',
          }).promise;

          // Convert rendered page to compressed JPEG
          const jpegDataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
          const base64Data = jpegDataUrl.split(',')[1];
          const binaryString = atob(base64Data);
          const jpegBytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            jpegBytes[i] = binaryString.charCodeAt(i);
          }

          const embeddedImage = await newPdfDoc.embedJpg(jpegBytes);
          const newPage = newPdfDoc.addPage([originalViewport.width, originalViewport.height]);
          newPage.drawImage(embeddedImage, {
            x: 0,
            y: 0,
            width: originalViewport.width,
            height: originalViewport.height,
          });
        }
      }

      if (onProgress) onProgress('Optimizing & saving PDF...', 90);
      const savedBytes = await newPdfDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });

      compressedBlob = new Blob([savedBytes], { type: 'application/pdf' });
    } catch (renderError) {
      console.warn('Canvas page rasterization compression fallback:', renderError);

      // Fallback: Structural PDF object stream rebuild using pdf-lib
      if (onProgress) onProgress('Optimizing PDF object streams...', 60);
      const srcDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      totalPages = srcDoc.getPageCount();

      const fallbackDoc = await PDFDocument.create();
      const pageIndices = Array.from({ length: totalPages }, (_, i) => i);
      const copiedPages = await fallbackDoc.copyPages(srcDoc, pageIndices);

      for (const p of copiedPages) {
        fallbackDoc.addPage(p);
      }

      fallbackDoc.setTitle(inspectedPdf.fileName.replace(/\.pdf$/i, ''));
      fallbackDoc.setProducer('UNITRO PDF Engine');
      fallbackDoc.setCreator('UNITRO Mobile PDF Compressor');

      const savedFallback = await fallbackDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });

      compressedBlob = new Blob([savedFallback], { type: 'application/pdf' });
    }

    if (onProgress) onProgress('Completed.', 100);
    await new Promise((r) => setTimeout(r, 60));

    const endTime = performance.now();
    const elapsedSec = ((endTime - startTime) / 1000).toFixed(1) + 's';

    const compressedSizeBytes = compressedBlob.size;
    const baseName = inspectedPdf.fileName.replace(/\.pdf$/i, '');
    const outFileName = `${baseName}_compressed.pdf`;

    // Real space saved calculation
    const actualSavedBytes = Math.max(0, inspectedPdf.sizeBytes - compressedSizeBytes);
    const actualSavedPct = inspectedPdf.sizeBytes > 0
      ? Math.round((actualSavedBytes / inspectedPdf.sizeBytes) * 100)
      : 0;

    const now = new Date();
    const createdTimeStr =
      now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
      ', ' +
      now.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

    return {
      id: 'compress_out_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      pdfBlob: compressedBlob,
      blobUrl: URL.createObjectURL(compressedBlob),
      fileName: outFileName,
      originalSizeBytes: inspectedPdf.sizeBytes,
      originalSizeFormatted: inspectedPdf.sizeFormatted,
      compressedSizeBytes: compressedSizeBytes,
      compressedSizeFormatted: this.formatBytes(compressedSizeBytes),
      spaceSavedBytes: actualSavedBytes,
      spaceSavedFormatted: this.formatBytes(actualSavedBytes),
      compressionPercentage: actualSavedPct,
      processingTime: elapsedSec,
      pageCount: totalPages,
      createdTime: createdTimeStr,
    };
  }
}
