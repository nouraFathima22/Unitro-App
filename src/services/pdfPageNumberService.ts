import '../polyfills';
import { PDFDocument, rgb, StandardFonts, PDFFont } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

export type PageNumberPosition =
  | 'bottom_left'
  | 'bottom_center'
  | 'bottom_right'
  | 'top_left'
  | 'top_center'
  | 'top_right';

export type PageNumberFormat =
  | 'number_only' // "1"
  | 'page_x_of_n' // "Page 1 of 5"
  | 'x_of_n' // "1 of 5"
  | 'x_slash_n' // "1 / 5"
  | 'page_x' // "Page 1"
  | 'dash_x_dash'; // "- 1 -"

export type PageNumberScope =
  | 'all_pages'
  | 'exclude_first' // skip cover page (first page)
  | 'custom_range';

export type PageNumberFontStyle =
  | 'Helvetica'
  | 'Helvetica-Bold'
  | 'Times-Roman'
  | 'Times-Bold'
  | 'Courier'
  | 'Courier-Bold';

export interface PageNumberColorOption {
  id: string;
  name: string;
  hex: string;
  rgb: [number, number, number]; // 0-1 range
}

export const AVAILABLE_PAGE_NUMBER_COLORS: PageNumberColorOption[] = [
  { id: 'black', name: 'Black', hex: '#000000', rgb: [0, 0, 0] },
  { id: 'charcoal', name: 'Charcoal', hex: '#334155', rgb: [51 / 255, 65 / 255, 85 / 255] },
  { id: 'slate', name: 'Slate Gray', hex: '#64748B', rgb: [100 / 255, 116 / 255, 139 / 255] },
  { id: 'navy', name: 'Navy Blue', hex: '#1E3A8A', rgb: [30 / 255, 58 / 255, 138 / 255] },
  { id: 'indigo', name: 'Indigo', hex: '#4F46E5', rgb: [79 / 255, 70 / 255, 229 / 255] },
  { id: 'red', name: 'Crimson', hex: '#DC2626', rgb: [220 / 255, 38 / 255, 38 / 255] },
  { id: 'white', name: 'White', hex: '#FFFFFF', rgb: [1, 1, 1] },
];

export interface InspectedPdfForNumbers {
  file: File | Blob;
  fileName: string;
  sizeBytes: number;
  sizeFormatted: string;
  totalPages: number;
  pageSizeFormatted: string;
  pagesInfo: Array<{
    pageIndex: number;
    width: number;
    height: number;
    isLandscape: boolean;
    formatName: string;
  }>;
  isPasswordProtected: boolean;
  isCorrupted: boolean;
  arrayBuffer: ArrayBuffer;
}

export interface PageNumberOptions {
  position: PageNumberPosition;
  format: PageNumberFormat;
  startNumber: number;
  scope: PageNumberScope;
  customRangeStr?: string; // e.g. "2-5, 8"
  fontStyle: PageNumberFontStyle;
  fontSize: number; // pt (e.g. 11)
  color: PageNumberColorOption;
  verticalDistanceCm: number; // cm distance from top or bottom page edge (0.0 to 5.0, default 1.0)
  horizontalDistanceCm?: number; // cm distance from left or right page edge (0.0 to 5.0, default 1.0)
  marginPt?: number; // legacy backward compatibility
  prefixText?: string;
  suffixText?: string;
}

export interface PageNumberResultSummary {
  id: string;
  pdfBlob: Blob;
  blobUrl: string;
  fileName: string;
  sizeBytes: number;
  sizeFormatted: string;
  totalPages: number;
  numberedPagesCount: number;
  positionLabel: string;
  formatLabel: string;
  fontStyle: string;
  fontSize: number;
  colorName: string;
  distanceLabel: string;
  createdTime: string;
  savedPath: string;
}

export class PdfPageNumberService {
  /**
   * Helper to format bytes into KB/MB string
   */
  static formatBytes(bytes: number): string {
    if (bytes <= 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  /**
   * Helper to identify standard page formats (A4, Letter, etc.)
   */
  static formatPageDimensions(width: number, height: number): string {
    const w = Math.round(width);
    const h = Math.round(height);
    const isLand = w > h;
    const shortSide = Math.min(w, h);
    const longSide = Math.max(w, h);

    let format = `${w} × ${h} pt`;
    if (Math.abs(shortSide - 595) < 6 && Math.abs(longSide - 842) < 6) {
      format = `A4 (${isLand ? 'Landscape' : 'Portrait'})`;
    } else if (Math.abs(shortSide - 612) < 6 && Math.abs(longSide - 792) < 6) {
      format = `Letter (${isLand ? 'Landscape' : 'Portrait'})`;
    } else if (Math.abs(shortSide - 612) < 6 && Math.abs(longSide - 1008) < 6) {
      format = `Legal (${isLand ? 'Landscape' : 'Portrait'})`;
    } else if (Math.abs(shortSide - 420) < 6 && Math.abs(longSide - 595) < 6) {
      format = `A5 (${isLand ? 'Landscape' : 'Portrait'})`;
    } else if (Math.abs(shortSide - 842) < 6 && Math.abs(longSide - 1191) < 6) {
      format = `A3 (${isLand ? 'Landscape' : 'Portrait'})`;
    }

    return format;
  }

  /**
   * Inspect PDF document and extract page geometry & count
   */
  static async inspectPdf(file: File | Blob, customName?: string): Promise<InspectedPdfForNumbers> {
    const fileName = customName || (file as File).name || 'Document.pdf';
    const sizeBytes = file.size;
    const sizeFormatted = this.formatBytes(sizeBytes);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      const totalPages = pdfDoc.getPageCount();

      const pagesInfo: InspectedPdfForNumbers['pagesInfo'] = [];
      for (let i = 0; i < totalPages; i++) {
        const page = pdfDoc.getPage(i);
        const { width, height } = page.getSize();
        pagesInfo.push({
          pageIndex: i,
          width,
          height,
          isLandscape: width > height,
          formatName: this.formatPageDimensions(width, height),
        });
      }

      const pageSizeFormatted = pagesInfo.length > 0 ? pagesInfo[0].formatName : 'Standard Page';

      return {
        file,
        fileName,
        sizeBytes,
        sizeFormatted,
        totalPages,
        pageSizeFormatted,
        pagesInfo,
        isPasswordProtected: pdfDoc.isEncrypted,
        isCorrupted: false,
        arrayBuffer,
      };
    } catch (e: any) {
      console.warn('Error inspecting PDF for page numbers:', e);
      const isEncrypted =
        e?.message?.toLowerCase().includes('encrypted') || e?.message?.toLowerCase().includes('password');

      return {
        file,
        fileName,
        sizeBytes,
        sizeFormatted,
        totalPages: 0,
        pageSizeFormatted: isEncrypted ? 'Password Protected' : 'Corrupted/Unreadable',
        pagesInfo: [],
        isPasswordProtected: isEncrypted,
        isCorrupted: !isEncrypted,
        arrayBuffer: new ArrayBuffer(0),
      };
    }
  }

  /**
   * Parse custom page selection string (e.g. "1, 3, 5-8")
   */
  static parsePageSelection(specStr: string, totalPages: number): number[] {
    if (!specStr || !specStr.trim()) {
      throw new Error('Please enter a valid page number or range (e.g., 1-5, 8).');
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
          throw new Error(`Non-numeric range specified: "${part}".`);
        }
        if (start < 1) {
          throw new Error(`Page numbers must start at 1. Range "${part}" is invalid.`);
        }
        if (end > totalPages) {
          throw new Error(`Range "${part}" exceeds total document pages (${totalPages}).`);
        }
        if (start > end) {
          throw new Error(`Start page (${start}) cannot be greater than end page (${end}).`);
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
          throw new Error(`Page number "${pageNum}" exceeds total document pages (${totalPages}).`);
        }
        indicesSet.add(pageNum - 1);
      }
    }

    if (indicesSet.size === 0) {
      throw new Error('No valid pages found in specified selection.');
    }

    return Array.from(indicesSet).sort((a, b) => a - b);
  }

  /**
   * Determine which pages get numbered based on scope and options
   */
  static getTargetPageIndices(
    scope: PageNumberScope,
    totalPages: number,
    customRangeStr?: string
  ): number[] {
    if (totalPages <= 0) return [];

    if (scope === 'all_pages') {
      return Array.from({ length: totalPages }, (_, i) => i);
    } else if (scope === 'exclude_first') {
      // Exclude page index 0 (cover page)
      return Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => i + 1);
    } else if (scope === 'custom_range') {
      return this.parsePageSelection(customRangeStr || '', totalPages);
    }

    return Array.from({ length: totalPages }, (_, i) => i);
  }

  /**
   * Format page number text string according to selected format preset
   */
  static formatPageNumberText(
    currentNumber: number,
    totalPages: number,
    format: PageNumberFormat,
    prefixText?: string,
    suffixText?: string
  ): string {
    let coreText = '';

    switch (format) {
      case 'number_only':
        coreText = `${currentNumber}`;
        break;
      case 'page_x_of_n':
        coreText = `Page ${currentNumber} of ${totalPages}`;
        break;
      case 'x_of_n':
        coreText = `${currentNumber} of ${totalPages}`;
        break;
      case 'x_slash_n':
        coreText = `${currentNumber} / ${totalPages}`;
        break;
      case 'page_x':
        coreText = `Page ${currentNumber}`;
        break;
      case 'dash_x_dash':
        coreText = `- ${currentNumber} -`;
        break;
      default:
        coreText = `${currentNumber}`;
        break;
    }

    const pre = prefixText ? `${prefixText} ` : '';
    const suf = suffixText ? ` ${suffixText}` : '';
    return `${pre}${coreText}${suf}`;
  }

  /**
   * Map FontStyle name to pdf-lib StandardFonts
   */
  static getStandardFontEnum(style: PageNumberFontStyle): StandardFonts {
    switch (style) {
      case 'Helvetica':
        return StandardFonts.Helvetica;
      case 'Helvetica-Bold':
        return StandardFonts.HelveticaBold;
      case 'Times-Roman':
        return StandardFonts.TimesRoman;
      case 'Times-Bold':
        return StandardFonts.TimesRomanBold;
      case 'Courier':
        return StandardFonts.Courier;
      case 'Courier-Bold':
        return StandardFonts.CourierBold;
      default:
        return StandardFonts.Helvetica;
    }
  }

  /**
   * Calculate exact (x, y) coordinates for page number text on a page
   * Using exact centimeter-to-point physics (1 cm = 72 / 2.54 ≈ 28.3465 pt).
   */
  static calculateTextCoordinates(
    pageWidth: number,
    pageHeight: number,
    textWidth: number,
    textHeight: number,
    position: PageNumberPosition,
    verticalDistanceCm: number = 1.0,
    horizontalDistanceCm: number = 1.0,
    fontSize: number = 11
  ): { x: number; y: number } {
    const POINTS_PER_CM = 72 / 2.54; // 28.3464567 pt per cm
    const vertPt = Math.max(0, verticalDistanceCm) * POINTS_PER_CM;
    const horizPt = Math.max(0, horizontalDistanceCm) * POINTS_PER_CM;
    // In standard fonts, numbers and capital letters rise ~0.72 * fontSize above the baseline
    const fontCapHeight = fontSize * 0.72;

    let x = horizPt;
    let y = vertPt;

    switch (position) {
      case 'bottom_left':
        x = horizPt;
        y = vertPt;
        break;
      case 'bottom_center':
        x = Math.max(0, (pageWidth - textWidth) / 2);
        y = vertPt;
        break;
      case 'bottom_right':
        x = Math.max(0, pageWidth - horizPt - textWidth);
        y = vertPt;
        break;
      case 'top_left':
        x = horizPt;
        y = Math.max(0, pageHeight - vertPt - fontCapHeight);
        break;
      case 'top_center':
        x = Math.max(0, (pageWidth - textWidth) / 2);
        y = Math.max(0, pageHeight - vertPt - fontCapHeight);
        break;
      case 'top_right':
        x = Math.max(0, pageWidth - horizPt - textWidth);
        y = Math.max(0, pageHeight - vertPt - fontCapHeight);
        break;
      default:
        x = Math.max(0, (pageWidth - textWidth) / 2);
        y = vertPt;
        break;
    }

    return { x, y };
  }

  /**
   * Render single PDF page to a canvas for crisp UI preview
   */
  static async renderPageToCanvas(
    arrayBuffer: ArrayBuffer,
    pageNumber: number,
    scale: number = 1.5
  ): Promise<{ dataUrl: string; width: number; height: number }> {
    try {
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer.slice(0) });
      const pdfDoc = await loadingTask.promise;
      const safePageNum = Math.min(Math.max(1, pageNumber), pdfDoc.numPages);
      const page = await pdfDoc.getPage(safePageNum);

      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) throw new Error('Could not obtain canvas 2D context');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const renderTask = (page.render as any)({
        canvasContext: ctx,
        viewport,
        canvas,
      });

      if (renderTask && renderTask.promise) {
        await renderTask.promise;
      }

      const dataUrl = canvas.toDataURL('image/png', 0.95);
      return {
        dataUrl,
        width: canvas.width,
        height: canvas.height,
      };
    } catch (e) {
      console.warn('Failed to render PDF page to canvas:', e);
      throw e;
    }
  }

  /**
   * Apply Page Numbers to the PDF with zero loss of original vector/text content
   */
  static async applyPageNumbers(
    inspectedPdf: InspectedPdfForNumbers,
    options: PageNumberOptions,
    onProgress?: (status: string, percent: number) => void
  ): Promise<PageNumberResultSummary> {
    if (inspectedPdf.isPasswordProtected) {
      throw new Error(`"${inspectedPdf.fileName}" is password protected. Please unlock it before numbering pages.`);
    }
    if (inspectedPdf.isCorrupted) {
      throw new Error(`"${inspectedPdf.fileName}" is corrupted or unreadable.`);
    }

    // Step 1: Reading PDF
    if (onProgress) onProgress('Reading PDF document...', 10);
    await new Promise((r) => setTimeout(r, 60));

    const arrayBuffer = inspectedPdf.arrayBuffer.byteLength > 0
      ? inspectedPdf.arrayBuffer
      : await inspectedPdf.file.arrayBuffer();

    const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: false });
    const totalPages = pdfDoc.getPageCount();

    if (totalPages === 0) {
      throw new Error('This PDF has no pages to number.');
    }

    // Determine target pages to number
    const targetIndices = this.getTargetPageIndices(
      options.scope,
      totalPages,
      options.customRangeStr
    );
    const targetSet = new Set(targetIndices);

    // Step 2: Embedding Font
    if (onProgress) onProgress('Embedding font & preparing numbering...', 25);
    await new Promise((r) => setTimeout(r, 50));

    const standardFontEnum = this.getStandardFontEnum(options.fontStyle);
    const embeddedFont: PDFFont = await pdfDoc.embedFont(standardFontEnum);

    const [rVal, gVal, bVal] = options.color.rgb;
    const fontColor = rgb(rVal, gVal, bVal);

    // Step 3: Drawing Numbers on Target Pages
    let currentNumber = Math.max(1, options.startNumber);
    let numberedCount = 0;

    // Distance configuration (with fallback for legacy marginPt)
    const verticalDistanceCm =
      typeof options.verticalDistanceCm === 'number'
        ? options.verticalDistanceCm
        : typeof options.marginPt === 'number'
        ? options.marginPt * (2.54 / 72)
        : 1.0;

    const horizontalDistanceCm =
      typeof options.horizontalDistanceCm === 'number'
        ? options.horizontalDistanceCm
        : verticalDistanceCm;

    for (let i = 0; i < totalPages; i++) {
      const pct = Math.round(30 + ((i + 1) / totalPages) * 50);
      if (i % 5 === 0 && onProgress) {
        onProgress(`Applying page numbers: Page ${i + 1} of ${totalPages}...`, pct);
        await new Promise((r) => setTimeout(r, 0));
      }

      if (targetSet.has(i)) {
        const page = pdfDoc.getPage(i);
        const { width: pageWidth, height: pageHeight } = page.getSize();

        // Calculate text
        const textToDraw = this.formatPageNumberText(
          currentNumber,
          totalPages,
          options.format,
          options.prefixText,
          options.suffixText
        );

        const textWidth = embeddedFont.widthOfTextAtSize(textToDraw, options.fontSize);
        const textHeight = embeddedFont.heightAtSize(options.fontSize);

        const { x, y } = this.calculateTextCoordinates(
          pageWidth,
          pageHeight,
          textWidth,
          textHeight,
          options.position,
          verticalDistanceCm,
          horizontalDistanceCm,
          options.fontSize
        );

        // Draw overlay text directly onto the page canvas
        page.drawText(textToDraw, {
          x,
          y,
          size: options.fontSize,
          font: embeddedFont,
          color: fontColor,
        });

        currentNumber++;
        numberedCount++;
      }
    }

    // Step 4: Finalizing & Saving PDF
    if (onProgress) onProgress('Finalizing numbered PDF...', 85);
    await new Promise((r) => setTimeout(r, 60));

    const pdfBytes = await pdfDoc.save({ useObjectStreams: false });
    const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
    const sizeBytes = pdfBlob.size;
    const sizeFormatted = this.formatBytes(sizeBytes);

    const baseName = inspectedPdf.fileName.replace(/\.pdf$/i, '');
    const outFileName = `${baseName}_Numbered.pdf`;

    const now = new Date();
    const createdTimeStr =
      now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
      ', ' +
      now.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

    // Readable labels
    const positionLabels: Record<PageNumberPosition, string> = {
      bottom_left: 'Bottom Left',
      bottom_center: 'Bottom Center',
      bottom_right: 'Bottom Right',
      top_left: 'Top Left',
      top_center: 'Top Center',
      top_right: 'Top Right',
    };

    const formatLabels: Record<PageNumberFormat, string> = {
      number_only: '1, 2, 3...',
      page_x_of_n: 'Page X of N',
      x_of_n: 'X of N',
      x_slash_n: 'X / N',
      page_x: 'Page X',
      dash_x_dash: '- X -',
    };

    const isTop = options.position.startsWith('top');
    const isCenter = options.position.endsWith('center');
    const isLeft = options.position.endsWith('left');
    const vertLabel = isTop ? 'Top' : 'Bottom';
    const horizLabel = isLeft ? 'Left' : 'Right';
    const distanceLabel = isCenter
      ? `${vertLabel}: ${verticalDistanceCm.toFixed(1)} cm`
      : `${vertLabel}: ${verticalDistanceCm.toFixed(1)} cm, ${horizLabel}: ${horizontalDistanceCm.toFixed(1)} cm`;

    if (onProgress) onProgress('Completed.', 100);

    return {
      id: 'num_out_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      pdfBlob,
      blobUrl: URL.createObjectURL(pdfBlob),
      fileName: outFileName,
      sizeBytes,
      sizeFormatted,
      totalPages,
      numberedPagesCount: numberedCount,
      positionLabel: positionLabels[options.position] || 'Bottom Center',
      formatLabel: formatLabels[options.format] || '1, 2, 3...',
      fontStyle: options.fontStyle,
      fontSize: options.fontSize,
      colorName: options.color.name,
      distanceLabel,
      createdTime: createdTimeStr,
      savedPath: 'UNITRO Files/PDFs',
    };
  }
}
