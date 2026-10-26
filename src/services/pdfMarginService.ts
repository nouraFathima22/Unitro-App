import { PDFDocument, rgb, pushGraphicsState, popGraphicsState } from 'pdf-lib';

export interface InspectedMarginPdf {
  file: File | Blob;
  fileName: string;
  sizeBytes: number;
  sizeFormatted: string;
  totalPages: number;
  pageSizeFormatted: string;
  pageDimensionsPt: { width: number; height: number };
  isPasswordProtected: boolean;
  isCorrupted: boolean;
}

export type BorderThicknessPreset = 'thin' | 'medium' | 'thick';
export type PageMarginOption = '0.5 cm' | '1.0 cm' | '1.5 cm' | '2.0 cm';
export type MarginTargetScope = 'entire_pdf' | 'specific_pages' | 'custom_range';

export interface BorderSidesConfig {
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
}

export interface MarginColorOption {
  id: string;
  name: string;
  hex: string;
  rgbValues: [number, number, number]; // Normalized 0-1
}

export const AVAILABLE_MARGIN_COLORS: MarginColorOption[] = [
  { id: 'black', name: 'Black', hex: '#000000', rgbValues: [0, 0, 0] },
  { id: 'dark_blue', name: 'Dark Blue', hex: '#1E3A8A', rgbValues: [30 / 255, 58 / 255, 138 / 255] },
  { id: 'white', name: 'White', hex: '#FFFFFF', rgbValues: [1, 1, 1] },
];

export interface MarginResultSummary {
  id: string;
  pdfBlob: Blob;
  blobUrl: string;
  fileName: string;
  sizeFormatted: string;
  sizeBytes: number;
  pageCount: number;
  modifiedPagesCount: number;
  pageMarginCm: string;
  borderThicknessPt: number;
  colorName: string;
  createdTime: string;
  savedPath: string;
}

export class PdfMarginService {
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
   * Helper to format page size into human readable string e.g. "A4 (595 × 842 pt)"
   */
  static formatPageSize(width: number, height: number): string {
    const w = Math.round(width);
    const h = Math.round(height);

    // Standard paper dimension matches (within 5pt tolerance)
    if ((Math.abs(w - 595) < 5 && Math.abs(h - 842) < 5) || (Math.abs(w - 842) < 5 && Math.abs(h - 595) < 5)) {
      return `A4 (${w} × ${h} pt)`;
    }
    if ((Math.abs(w - 612) < 5 && Math.abs(h - 792) < 5) || (Math.abs(w - 792) < 5 && Math.abs(h - 612) < 5)) {
      return `Letter (${w} × ${h} pt)`;
    }
    if ((Math.abs(w - 420) < 5 && Math.abs(h - 595) < 5) || (Math.abs(w - 595) < 5 && Math.abs(h - 420) < 5)) {
      return `A5 (${w} × ${h} pt)`;
    }
    if ((Math.abs(w - 842) < 5 && Math.abs(h - 1191) < 5) || (Math.abs(w - 1191) < 5 && Math.abs(h - 842) < 5)) {
      return `A3 (${w} × ${h} pt)`;
    }
    return `${w} × ${h} pt`;
  }

  /**
   * Inspect PDF document for margin processing
   */
  static async inspectPdf(file: File | Blob, customName?: string): Promise<InspectedMarginPdf> {
    const fileName = customName || (file as File).name || 'Document.pdf';
    const sizeBytes = file.size;
    const sizeFormatted = this.formatBytes(sizeBytes);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      const totalPages = pdfDoc.getPageCount();

      let pageSizeFormatted = 'Standard Page';
      let pageDimensionsPt = { width: 595, height: 842 };

      if (totalPages > 0) {
        const firstPage = pdfDoc.getPage(0);
        const { width, height } = firstPage.getSize();
        pageDimensionsPt = { width, height };
        pageSizeFormatted = this.formatPageSize(width, height);
      }

      return {
        file,
        fileName,
        sizeBytes,
        sizeFormatted,
        totalPages,
        pageSizeFormatted,
        pageDimensionsPt,
        isPasswordProtected: pdfDoc.isEncrypted,
        isCorrupted: false,
      };
    } catch (e: any) {
      console.warn('Error inspecting PDF for margins:', e);
      if (e?.message?.toLowerCase().includes('encrypted') || e?.message?.toLowerCase().includes('password')) {
        return {
          file,
          fileName,
          sizeBytes,
          sizeFormatted,
          totalPages: 0,
          pageSizeFormatted: 'Encrypted',
          pageDimensionsPt: { width: 0, height: 0 },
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
        pageSizeFormatted: 'Unknown',
        pageDimensionsPt: { width: 0, height: 0 },
        isPasswordProtected: false,
        isCorrupted: true,
      };
    }
  }

  /**
   * Parse target pages input string (e.g. "1, 5, 12" or "1-5, 10-15")
   */
  static parsePageSelection(specStr: string, totalPages: number): number[] {
    if (!specStr || !specStr.trim()) {
      throw new Error('Please enter valid page numbers or ranges (e.g. 1-5, 10-15).');
    }

    const indicesSet = new Set<number>();
    const parts = specStr.split(',').map((s) => s.trim()).filter(Boolean);

    for (const part of parts) {
      if (part.includes('-')) {
        const rangeParts = part.split('-').map((s) => s.trim());
        if (rangeParts.length !== 2) {
          throw new Error(`Invalid range format: "${part}". Example: 1-5`);
        }
        const start = parseInt(rangeParts[0], 10);
        const end = parseInt(rangeParts[1], 10);

        if (isNaN(start) || isNaN(end)) {
          throw new Error(`Non-numeric range "${part}".`);
        }
        if (start < 1) {
          throw new Error(`Page numbers must start at 1. Range "${part}" is invalid.`);
        }
        if (end > totalPages) {
          throw new Error(`Range "${part}" exceeds total document pages (${totalPages}).`);
        }
        if (start > end) {
          throw new Error(`Reversed range "${part}". Start page (${start}) cannot be greater than end page (${end}).`);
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

    if (indicesSet.size === 0) {
      throw new Error('No valid pages selected in specified range.');
    }

    return Array.from(indicesSet).sort((a, b) => a - b);
  }

  /**
   * Applies page borders / margins around target PDF pages cleanly without distortion.
   */
  static async applyMargins(
    inspectedPdf: InspectedMarginPdf,
    options: {
      scope: MarginTargetScope;
      pageMargin?: PageMarginOption;
      thicknessPreset?: BorderThicknessPreset;
      selectedColor: MarginColorOption;
      sides?: BorderSidesConfig;
      pageSelectionStr?: string; // e.g. "1-5, 10-15"
    },
    onProgress?: (status: string, percent: number) => void
  ): Promise<MarginResultSummary> {
    if (inspectedPdf.isPasswordProtected) {
      throw new Error(`"${inspectedPdf.fileName}" is password protected. Please unlock it before adding borders.`);
    }
    if (inspectedPdf.isCorrupted) {
      throw new Error(`"${inspectedPdf.fileName}" is corrupted or unreadable.`);
    }

    // Step 1: Reading PDF...
    if (onProgress) onProgress('Reading PDF...', 15);
    await new Promise((r) => setTimeout(r, 60));

    const arrayBuffer = await inspectedPdf.file.arrayBuffer();
    const srcPdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: false });
    const totalPages = srcPdf.getPageCount();

    // Map BorderThicknessPreset to points (Thin = 0.5 pt, Medium = 2 pt, Thick = 5 pt)
    let strokeWidth = 2.0; // medium default (2 pt)
    if (options.thicknessPreset === 'thin') strokeWidth = 0.5;
    else if (options.thicknessPreset === 'medium') strokeWidth = 2.0;
    else if (options.thicknessPreset === 'thick') strokeWidth = 5.0;

    // Map PageMarginOption to points (1 cm ≈ 28.35 pt)
    let marginPt = 14.17; // default 0.5 cm inset border frame
    if (options.pageMargin === '0.5 cm') marginPt = 14.17;
    else if (options.pageMargin === '1.0 cm') marginPt = 28.35;
    else if (options.pageMargin === '1.5 cm') marginPt = 42.52;
    else if (options.pageMargin === '2.0 cm') marginPt = 56.69;

    // Sides configuration (default all 4 active)
    const sides = options.sides || { top: true, bottom: true, left: true, right: true };

    // Determine target page indices
    let targetPageIndices: number[] = [];
    if (options.scope === 'entire_pdf') {
      targetPageIndices = Array.from({ length: totalPages }, (_, i) => i);
    } else {
      targetPageIndices = this.parsePageSelection(options.pageSelectionStr || '', totalPages);
    }

    const targetSet = new Set(targetPageIndices);

    // Step 2: Applying Border & Margin...
    if (onProgress) onProgress('Applying Border...', 35);
    await new Promise((r) => setTimeout(r, 60));

    const [rVal, gVal, bVal] = options.selectedColor.rgbValues;
    const strokeColor = rgb(rVal, gVal, bVal);

    // Create a new PDF document for clean margin scaling and border application
    const outPdf = await PDFDocument.create();
    const allPageIndices = Array.from({ length: totalPages }, (_, idx) => idx);
    const embeddedPages = await outPdf.embedPdf(srcPdf, allPageIndices);

    // Process all pages
    for (let i = 0; i < totalPages; i++) {
      const pct = Math.round(35 + ((i + 1) / totalPages) * 45);
      if (i % 15 === 0) {
        if (onProgress) onProgress(`Applying Border: Page ${i + 1} of ${totalPages}...`, pct);
        await new Promise((r) => setTimeout(r, 0));
      }

      const embeddedPage = embeddedPages[i];
      if (!embeddedPage) continue;
      const pageWidth = embeddedPage.width || 595;
      const pageHeight = embeddedPage.height || 842;

      const newPage = outPdf.addPage([pageWidth, pageHeight]);

      if (targetSet.has(i)) {
        // Compute available space for page content after applying margin
        const availWidth = Math.max(1, pageWidth - marginPt * 2);
        const availHeight = Math.max(1, pageHeight - marginPt * 2);

        // Maintain exact aspect ratio without stretching, cropping, or distortion
        const scale = Math.min(availWidth / embeddedPage.width, availHeight / embeddedPage.height);
        const drawWidth = embeddedPage.width * scale;
        const drawHeight = embeddedPage.height * scale;

        // Perfectly center on A4 / page canvas
        const drawX = (pageWidth - drawWidth) / 2;
        const drawY = (pageHeight - drawHeight) / 2;

        // Render embedded original page inside margin bounds
        newPage.drawPage(embeddedPage, {
          x: drawX,
          y: drawY,
          width: drawWidth,
          height: drawHeight,
        });

        // Draw border at margin boundary around page content
        const rectX = drawX;
        const rectY = drawY;
        const rectW = drawWidth;
        const rectH = drawHeight;

        if (sides.top && sides.bottom && sides.left && sides.right) {
          newPage.drawRectangle({
            x: rectX,
            y: rectY,
            width: rectW,
            height: rectH,
            borderColor: strokeColor,
            borderWidth: strokeWidth,
            borderOpacity: 1,
          });
        } else {
          if (sides.top) {
            newPage.drawLine({
              start: { x: rectX, y: rectY + rectH },
              end: { x: rectX + rectW, y: rectY + rectH },
              thickness: strokeWidth,
              color: strokeColor,
              opacity: 1,
            });
          }
          if (sides.bottom) {
            newPage.drawLine({
              start: { x: rectX, y: rectY },
              end: { x: rectX + rectW, y: rectY },
              thickness: strokeWidth,
              color: strokeColor,
              opacity: 1,
            });
          }
          if (sides.left) {
            newPage.drawLine({
              start: { x: rectX, y: rectY },
              end: { x: rectX, y: rectY + rectH },
              thickness: strokeWidth,
              color: strokeColor,
              opacity: 1,
            });
          }
          if (sides.right) {
            newPage.drawLine({
              start: { x: rectX + rectW, y: rectY },
              end: { x: rectX + rectW, y: rectY + rectH },
              thickness: strokeWidth,
              color: strokeColor,
              opacity: 1,
            });
          }
        }
      } else {
        // Render full page unscaled if page not in target set
        newPage.drawPage(embeddedPage, {
          x: 0,
          y: 0,
          width: pageWidth,
          height: pageHeight,
        });
      }
    }

    // Step 3: Generating PDF...
    if (onProgress) onProgress('Generating PDF...', 85);
    await new Promise((r) => setTimeout(r, 60));

    const pdfBytes = await outPdf.save({ useObjectStreams: false });
    const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
    const sizeBytes = pdfBlob.size;
    const sizeFormatted = this.formatBytes(sizeBytes);

    // Step 4: Saving...
    if (onProgress) onProgress('Saving...', 95);
    await new Promise((r) => setTimeout(r, 60));

    const baseName = inspectedPdf.fileName.replace(/\.pdf$/i, '');
    const fileName = `${baseName}_Bordered.pdf`;

    const now = new Date();
    const createdTimeStr =
      now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
      ', ' +
      now.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

    // Step 5: Completed.
    if (onProgress) onProgress('Completed.', 100);

    return {
      id: 'margin_out_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      pdfBlob,
      blobUrl: URL.createObjectURL(pdfBlob),
      fileName,
      sizeBytes,
      sizeFormatted,
      pageCount: totalPages,
      modifiedPagesCount: targetSet.size,
      pageMarginCm: options.pageMargin || '0.5 cm',
      borderThicknessPt: strokeWidth,
      colorName: options.selectedColor.name,
      createdTime: createdTimeStr,
      savedPath: 'UNITRO Files/PDFs',
    };
  }
}


