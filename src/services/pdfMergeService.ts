import { PDFDocument } from 'pdf-lib';

export interface SelectedPdfItem {
  id: string;
  file: File | Blob;
  name: string;
  sizeFormatted: string;
  bytes: number;
  pageCount: number;
  lastModified: string;
  isEncrypted?: boolean;
  isCorrupted?: boolean;
}

export interface MergedPdfResult {
  pdfBlob: Blob;
  blobUrl: string;
  sizeFormatted: string;
  sizeBytes: number;
  pageCount: number;
  fileName: string;
  dateCreated: string;
}

export class PdfMergeService {
  /**
   * Reads metadata (page count, size, encryption status) from a selected PDF File
   */
  static async inspectPdfFile(file: File | Blob, customName?: string): Promise<SelectedPdfItem> {
    const fileName = customName || (file as File).name || 'document.pdf';
    const arrayBuffer = await file.arrayBuffer();
    const bytes = file.size;

    const sizeFormatted =
      bytes > 1024 * 1024
        ? (bytes / (1024 * 1024)).toFixed(2) + ' MB'
        : Math.max(1, Math.round(bytes / 1024)) + ' KB';

    const lastModified = new Date(
      (file as any).lastModified || Date.now()
    ).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    let pageCount = 1;
    let isEncrypted = false;
    let isCorrupted = false;

    try {
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      pageCount = pdfDoc.getPageCount();
      if (pdfDoc.isEncrypted) {
        isEncrypted = true;
      }
    } catch (err: any) {
      console.warn('PDF Inspection warning:', err);
      if (err.message?.toLowerCase().includes('encrypted') || err.message?.toLowerCase().includes('password')) {
        isEncrypted = true;
      } else {
        isCorrupted = true;
      }
    }

    return {
      id: 'pdf_sel_' + Math.random().toString(36).substring(2, 9),
      file,
      name: fileName,
      sizeFormatted,
      bytes,
      pageCount,
      lastModified,
      isEncrypted,
      isCorrupted,
    };
  }

  /**
   * Merges multiple selected PDF files into a single output PDF document locally.
   * Preserves exact vector quality, fonts, original page dimensions, orientation, and formatting.
   */
  static async mergePdfs(
    pdfItems: SelectedPdfItem[],
    outputFileName: string,
    onProgress?: (status: string, percent: number) => void
  ): Promise<MergedPdfResult> {
    if (pdfItems.length < 2) {
      throw new Error('Please select at least 2 PDF files to merge.');
    }

    if (onProgress) onProgress('Preparing...', 15);
    await new Promise((resolve) => setTimeout(resolve, 200));

    const mergedPdf = await PDFDocument.create();

    // Set document metadata
    mergedPdf.setTitle(outputFileName);
    mergedPdf.setProducer('UNITRO PDF Tools Engine v2.4');
    mergedPdf.setCreator('UNITRO Mobile Workspace');

    let totalPageCount = 0;
    const totalFiles = pdfItems.length;

    for (let i = 0; i < totalFiles; i++) {
      const item = pdfItems[i];

      const currentProgress = Math.round(15 + ((i + 1) / totalFiles) * 65);
      if (onProgress) onProgress(`Merging (${i + 1}/${totalFiles}): ${item.name}...`, currentProgress);

      if (item.isEncrypted) {
        throw new Error(`"${item.name}" is password protected. Please remove encryption before merging.`);
      }

      if (item.isCorrupted) {
        throw new Error(`"${item.name}" appears to be corrupted or invalid.`);
      }

      try {
        const arrayBuffer = await item.file.arrayBuffer();
        const srcPdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: false });

        if (srcPdf.isEncrypted) {
          throw new Error(`"${item.name}" is password protected. Please remove password protection.`);
        }

        const indices = srcPdf.getPageIndices();
        const copiedPages = await mergedPdf.copyPages(srcPdf, indices);
        copiedPages.forEach((page) => mergedPdf.addPage(page));
        totalPageCount += indices.length;
      } catch (err: any) {
        console.error(`Error processing ${item.name}:`, err);
        if (err.message?.includes('password') || err.message?.includes('encrypted')) {
          throw new Error(`"${item.name}" is password protected. Please decrypt it first.`);
        }
        throw new Error(`Failed to process "${item.name}". The file may be damaged or invalid.`);
      }
    }

    if (onProgress) onProgress('Saving...', 90);
    await new Promise((resolve) => setTimeout(resolve, 250));

    // Save final merged PDF
    let mergedBytes: Uint8Array;
    try {
      mergedBytes = await mergedPdf.save();
    } catch (saveErr: any) {
      console.error('Save error:', saveErr);
      throw new Error('Storage or memory error while saving merged PDF. Please check available device storage.');
    }

    const pdfBlob = new Blob([mergedBytes], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(pdfBlob);

    const sizeBytes = pdfBlob.size;
    const sizeFormatted =
      sizeBytes > 1024 * 1024
        ? (sizeBytes / (1024 * 1024)).toFixed(2) + ' MB'
        : Math.max(1, Math.round(sizeBytes / 1024)) + ' KB';

    const finalFileName = outputFileName.endsWith('.pdf') ? outputFileName : `${outputFileName}.pdf`;
    const dateCreated = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    if (onProgress) onProgress('Merge complete!', 100);

    return {
      pdfBlob,
      blobUrl,
      sizeFormatted,
      sizeBytes,
      pageCount: totalPageCount,
      fileName: finalFileName,
      dateCreated,
    };
  }
}
