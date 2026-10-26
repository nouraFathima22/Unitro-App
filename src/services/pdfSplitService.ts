import { PDFDocument } from 'pdf-lib';

export interface InspectedPdfForSplit {
  file: File | Blob;
  fileName: string;
  sizeFormatted: string;
  bytes: number;
  pageCount: number;
  lastModifiedDate: string;
  isEncrypted: boolean;
  isCorrupted: boolean;
}

export interface SplitPdfOutputFile {
  id: string;
  pdfBlob: Blob;
  blobUrl: string;
  fileName: string;
  pageRangeText: string; // e.g. "Pages 1–100", "Page 3"
  sizeFormatted: string;
  sizeBytes: number;
  pageCount: number;
  createdTime: string;
}

export interface SplitResultSummary {
  pdfFiles: SplitPdfOutputFile[];
  pdfCount: number;
  dateCreated: string;
}

export type SplitMode = 'extract_pages' | 'page_ranges' | 'single_pages';

export interface PageRangeSpec {
  id: string;
  startPage: number;
  endPage: number;
}

export class PdfSplitService {
  /**
   * Inspects a single input PDF file
   */
  static async inspectPdf(file: File | Blob, customFileName?: string): Promise<InspectedPdfForSplit> {
    const fileName = customFileName || (file as File).name || 'document.pdf';
    const bytes = file.size;
    const arrayBuffer = await file.arrayBuffer();

    const sizeFormatted =
      bytes > 1024 * 1024
        ? (bytes / (1024 * 1024)).toFixed(2) + ' MB'
        : Math.max(1, Math.round(bytes / 1024)) + ' KB';

    const lastModifiedDate = new Date(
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
      console.warn('PDF inspect warning:', err);
      const msg = err.message?.toLowerCase() || '';
      if (msg.includes('encrypted') || msg.includes('password')) {
        isEncrypted = true;
      } else {
        isCorrupted = true;
      }
    }

    return {
      file,
      fileName,
      sizeFormatted,
      bytes,
      pageCount,
      lastModifiedDate,
      isEncrypted,
      isCorrupted,
    };
  }

  /**
   * Parses custom page specification string (e.g. "1, 3, 5-8") into 0-indexed page numbers
   */
  static parsePageSpecification(specStr: string, totalPages: number): number[] {
    if (!specStr || !specStr.trim()) {
      throw new Error('Please enter valid page numbers to extract (e.g. 1, 3, 5 or 1-100).');
    }

    const indicesSet = new Set<number>();
    const parts = specStr.split(',').map((p) => p.trim()).filter(Boolean);

    for (const part of parts) {
      if (part.includes('-')) {
        const rangeParts = part.split('-').map((s) => s.trim());
        if (rangeParts.length !== 2) {
          throw new Error(`Invalid range format: "${part}". Example: 1-100`);
        }
        const start = parseInt(rangeParts[0], 10);
        const end = parseInt(rangeParts[1], 10);

        if (isNaN(start) || isNaN(end)) {
          throw new Error(`Invalid non-numeric page range "${part}".`);
        }
        if (start < 1) {
          throw new Error(`Page numbers must start at 1. Start page "${start}" is invalid.`);
        }
        if (end > totalPages) {
          throw new Error(`Range "${part}" exceeds total document pages (${totalPages}).`);
        }
        if (start > end) {
          throw new Error(`Invalid reversed range "${part}". Start page (${start}) cannot be greater than end page (${end}).`);
        }

        for (let p = start; p <= end; p++) {
          indicesSet.add(p - 1);
        }
      } else {
        const pageNum = parseInt(part, 10);
        if (isNaN(pageNum)) {
          throw new Error(`Invalid page number "${part}".`);
        }
        if (pageNum < 1) {
          throw new Error(`Page numbers must start at 1.`);
        }
        if (pageNum > totalPages) {
          throw new Error(`Page number "${pageNum}" is out of bounds (Document has ${totalPages} pages).`);
        }
        indicesSet.add(pageNum - 1);
      }
    }

    const result = Array.from(indicesSet).sort((a, b) => a - b);
    if (result.length === 0) {
      throw new Error('No valid pages selected for extraction.');
    }
    return result;
  }

  /**
   * Validates array of page ranges for duplicates or invalid bounds
   */
  static validatePageRanges(ranges: PageRangeSpec[], totalPages: number): void {
    if (!ranges || ranges.length === 0) {
      throw new Error('Please add at least one page range to split.');
    }

    const seenRanges = new Set<string>();

    for (let i = 0; i < ranges.length; i++) {
      const r = ranges[i];
      if (isNaN(r.startPage) || isNaN(r.endPage)) {
        throw new Error(`Range #${i + 1} contains invalid numeric values.`);
      }
      if (r.startPage < 1) {
        throw new Error(`Range #${i + 1}: Start page (${r.startPage}) must be at least 1.`);
      }
      if (r.endPage > totalPages) {
        throw new Error(`Range #${i + 1}: End page (${r.endPage}) exceeds total document pages (${totalPages}).`);
      }
      if (r.startPage > r.endPage) {
        throw new Error(`Range #${i + 1}: Invalid range ${r.startPage}-${r.endPage}. Start page cannot exceed end page.`);
      }

      const rangeKey = `${r.startPage}-${r.endPage}`;
      if (seenRanges.has(rangeKey)) {
        throw new Error(`Duplicate page range detected: ${r.startPage}-${r.endPage}. Please remove duplicate ranges.`);
      }
      seenRanges.add(rangeKey);
    }
  }

  /**
   * Splits or extracts pages from a PDF based on selected mode
   */
  static async splitPdf(
    inspectedPdf: InspectedPdfForSplit,
    mode: SplitMode,
    options: {
      extractPageStr?: string;
      ranges?: PageRangeSpec[];
      selectedPageThumbnails?: number[];
      extractAsIndividualPdfs?: boolean; // If true, extracts each page into its own PDF
    },
    onProgress?: (status: string, percent: number) => void
  ): Promise<SplitResultSummary> {
    if (inspectedPdf.isEncrypted) {
      throw new Error(`"${inspectedPdf.fileName}" is password protected. Please decrypt or unlock it before splitting.`);
    }
    if (inspectedPdf.isCorrupted) {
      throw new Error(`"${inspectedPdf.fileName}" appears to be corrupted or unreadable.`);
    }

    if (onProgress) onProgress('Loading PDF...', 10);
    await new Promise((r) => setTimeout(r, 50));

    const arrayBuffer = await inspectedPdf.file.arrayBuffer();
    if (onProgress) onProgress('Preparing pages...', 20);
    await new Promise((r) => setTimeout(r, 50));

    const srcPdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: false });
    const totalPages = srcPdf.getPageCount();

    const outputPdfs: SplitPdfOutputFile[] = [];
    const baseName = inspectedPdf.fileName.replace(/\.pdf$/i, '');
    const now = new Date();
    const createdTimeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', ' + now.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

    if (mode === 'extract_pages') {
      let pageIndices: number[] = [];

      if (options.selectedPageThumbnails && options.selectedPageThumbnails.length > 0) {
        pageIndices = [...options.selectedPageThumbnails].sort((a, b) => a - b);
      } else if (options.extractPageStr) {
        pageIndices = this.parsePageSpecification(options.extractPageStr, totalPages);
      } else {
        throw new Error('Please enter or select specific pages to extract.');
      }

      if (options.extractAsIndividualPdfs) {
        // Generate a separate PDF for each extracted page
        for (let i = 0; i < pageIndices.length; i++) {
          const pageIdx = pageIndices[i];
          const pageNum = pageIdx + 1;
          const pct = Math.round(20 + ((i + 1) / pageIndices.length) * 70);
          if (onProgress) onProgress(`Extracting Page ${pageNum} (${i + 1}/${pageIndices.length})...`, pct);

          const singlePdf = await PDFDocument.create();
          const [copiedPage] = await singlePdf.copyPages(srcPdf, [pageIdx]);
          singlePdf.addPage(copiedPage);

          const pdfBytes = await singlePdf.save();
          const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
          const sizeBytes = pdfBlob.size;
          const sizeFormatted =
            sizeBytes > 1024 * 1024
              ? (sizeBytes / (1024 * 1024)).toFixed(2) + ' MB'
              : Math.max(1, Math.round(sizeBytes / 1024)) + ' KB';

          outputPdfs.push({
            id: 'split_out_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
            pdfBlob,
            blobUrl: URL.createObjectURL(pdfBlob),
            fileName: `${baseName}_Page_${pageNum}.pdf`,
            pageRangeText: `Page ${pageNum}`,
            sizeFormatted,
            sizeBytes,
            pageCount: 1,
            createdTime: createdTimeStr,
          });

          // Allow UI thread yielding for performance with large files
          if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0));
        }
      } else {
        // Extract all requested pages into a single output PDF
        if (onProgress) onProgress(`Extracting ${pageIndices.length} page(s)...`, 50);

        const newPdf = await PDFDocument.create();
        const copiedPages = await newPdf.copyPages(srcPdf, pageIndices);
        copiedPages.forEach((p) => newPdf.addPage(p));

        const pdfBytes = await newPdf.save();
        const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
        const sizeBytes = pdfBlob.size;
        const sizeFormatted =
          sizeBytes > 1024 * 1024
            ? (sizeBytes / (1024 * 1024)).toFixed(2) + ' MB'
            : Math.max(1, Math.round(sizeBytes / 1024)) + ' KB';

        const displayRanges = pageIndices.map((idx) => idx + 1).join(', ');

        outputPdfs.push({
          id: 'split_out_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
          pdfBlob,
          blobUrl: URL.createObjectURL(pdfBlob),
          fileName: `${baseName}_Extracted.pdf`,
          pageRangeText: pageIndices.length === 1 ? `Page ${displayRanges}` : `Pages ${displayRanges}`,
          sizeFormatted,
          sizeBytes,
          pageCount: pageIndices.length,
          createdTime: createdTimeStr,
        });
      }
    } else if (mode === 'page_ranges') {
      const ranges = options.ranges || [];
      this.validatePageRanges(ranges, totalPages);

      for (let r = 0; r < ranges.length; r++) {
        const range = ranges[r];
        const pct = Math.round(20 + ((r + 1) / ranges.length) * 70);
        if (onProgress) onProgress(`Splitting Part ${r + 1} (Pages ${range.startPage}–${range.endPage})...`, pct);

        const pageIndices: number[] = [];
        for (let p = range.startPage; p <= range.endPage; p++) {
          pageIndices.push(p - 1);
        }

        const rangePdf = await PDFDocument.create();
        const copiedPages = await rangePdf.copyPages(srcPdf, pageIndices);
        copiedPages.forEach((p) => rangePdf.addPage(p));

        const pdfBytes = await rangePdf.save();
        const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
        const sizeBytes = pdfBlob.size;
        const sizeFormatted =
          sizeBytes > 1024 * 1024
            ? (sizeBytes / (1024 * 1024)).toFixed(2) + ' MB'
            : Math.max(1, Math.round(sizeBytes / 1024)) + ' KB';

        outputPdfs.push({
          id: 'split_out_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
          pdfBlob,
          blobUrl: URL.createObjectURL(pdfBlob),
          fileName: ranges.length === 1 ? `${baseName}_Pages_${range.startPage}-${range.endPage}.pdf` : `${baseName}_Part_${r + 1}_Pages_${range.startPage}-${range.endPage}.pdf`,
          pageRangeText: `Pages ${range.startPage}–${range.endPage}`,
          sizeFormatted,
          sizeBytes,
          pageCount: pageIndices.length,
          createdTime: createdTimeStr,
        });

        // Yield for smooth rendering on large docs
        await new Promise((r) => setTimeout(r, 0));
      }
    } else if (mode === 'single_pages') {
      if (onProgress) onProgress(`Splitting all ${totalPages} pages into individual PDFs...`, 25);

      for (let p = 0; p < totalPages; p++) {
        const pct = Math.round(25 + ((p + 1) / totalPages) * 65);
        if (onProgress) onProgress(`Generating PDF for Page ${p + 1} of ${totalPages}...`, pct);

        const singlePdf = await PDFDocument.create();
        const [copiedPage] = await singlePdf.copyPages(srcPdf, [p]);
        singlePdf.addPage(copiedPage);

        const pdfBytes = await singlePdf.save();
        const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
        const sizeBytes = pdfBlob.size;
        const sizeFormatted =
          sizeBytes > 1024 * 1024
            ? (sizeBytes / (1024 * 1024)).toFixed(2) + ' MB'
            : Math.max(1, Math.round(sizeBytes / 1024)) + ' KB';

        outputPdfs.push({
          id: 'split_out_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
          pdfBlob,
          blobUrl: URL.createObjectURL(pdfBlob),
          fileName: `${baseName}_Page_${p + 1}.pdf`,
          pageRangeText: `Page ${p + 1}`,
          sizeFormatted,
          sizeBytes,
          pageCount: 1,
          createdTime: createdTimeStr,
        });

        if (p % 5 === 0) {
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    }

    if (onProgress) onProgress('Saving split documents...', 95);
    await new Promise((resolve) => setTimeout(resolve, 150));

    const dateCreated = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    if (onProgress) onProgress('Completed.', 100);

    return {
      pdfFiles: outputPdfs,
      pdfCount: outputPdfs.length,
      dateCreated,
    };
  }
}

