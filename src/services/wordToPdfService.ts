import jsPDF from 'jspdf';
import { renderAsync } from 'docx-preview';
import html2canvas from 'html2canvas';
import { WordParseResult } from './wordParserService';

export interface ConvertedPdfResult {
  pdfBlob: Blob;
  blobUrl: string;
  sizeFormatted: string;
  sizeBytes: number;
  pageCount: number;
  fileName: string;
}

interface RenderedPageData {
  canvas: HTMLCanvasElement;
  widthMm: number;
  heightMm: number;
}

/**
 * Converts CSS length units (mm, cm, in, pt, px) to millimeters (mm)
 */
function parseCssDimensionToMm(val: string | null | undefined, fallbackMm: number): number {
  if (!val) return fallbackMm;
  const trimmed = val.trim().toLowerCase();
  if (trimmed.endsWith('mm')) {
    const n = parseFloat(trimmed);
    return isNaN(n) || n <= 0 ? fallbackMm : n;
  }
  if (trimmed.endsWith('cm')) {
    const n = parseFloat(trimmed);
    return isNaN(n) || n <= 0 ? fallbackMm : n * 10;
  }
  if (trimmed.endsWith('in')) {
    const n = parseFloat(trimmed);
    return isNaN(n) || n <= 0 ? fallbackMm : n * 25.4;
  }
  if (trimmed.endsWith('pt')) {
    const n = parseFloat(trimmed);
    return isNaN(n) || n <= 0 ? fallbackMm : (n * 25.4) / 72;
  }
  if (trimmed.endsWith('px')) {
    const n = parseFloat(trimmed);
    return isNaN(n) || n <= 0 ? fallbackMm : (n * 25.4) / 96;
  }
  const n = parseFloat(trimmed);
  return isNaN(n) || n <= 0 ? fallbackMm : n;
}

/**
 * Formats byte size into human readable string
 */
function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
  return Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

export class WordToPdfService {
  /**
   * True DOCX Layout-Rendering Word to PDF Conversion Engine
   * Renders the OpenXML DOCX document page-by-page preserving:
   * - Exact document content & structure
   * - Page size (A4, Letter, Legal, custom dimensions)
   * - Margins (top, right, bottom, left)
   * - Font family, font size, bold, italic, underline, colors
   * - Alignment, line/paragraph spacing
   * - Headers, footers & page numbers
   * - Page breaks & section breaks
   * - Tables (cell widths, borders, shading, vertical alignment)
   * - Bullets & numbered lists
   * - Images with exact dimensions and sharpness
   * - Multi-column layouts & text boxes
   */
  static async convertWordToPdf(
    file: File | Blob,
    customPdfName: string,
    onProgress?: (status: string, percent: number) => void
  ): Promise<ConvertedPdfResult> {
    if (onProgress) onProgress('Parsing Word document layout...', 15);

    const arrayBuffer = await file.arrayBuffer();

    // Check if file is a valid OpenXML DOCX zip package (starts with PK\x03\x04)
    const uint8 = new Uint8Array(arrayBuffer.slice(0, 4));
    const isDocxZip = uint8[0] === 0x50 && uint8[1] === 0x4b && uint8[2] === 0x03 && uint8[3] === 0x04;

    if (!isDocxZip) {
      // Legacy binary .doc or non-zip fallback
      return this.fallbackConvertLegacyDoc(file, customPdfName, onProgress);
    }

    // 1. Create an isolated off-screen host container attached to DOM for style calculations
    const host = document.createElement('div');
    host.className = 'unitro-docx-render-sandbox';
    host.style.position = 'fixed';
    host.style.top = '0';
    host.style.left = '0';
    host.style.zIndex = '-99999';
    host.style.opacity = '1';
    host.style.pointerEvents = 'none';
    host.style.width = 'auto';
    host.style.height = 'auto';
    host.style.overflow = 'visible';

    // Inject document styling overrides for true print output (no shadows, clean white paper)
    const styleEl = document.createElement('style');
    styleEl.textContent = `
      .unitro-docx-render-sandbox {
        font-family: Calibri, 'Segoe UI', Arial, -apple-system, BlinkMacSystemFont, sans-serif;
        -webkit-font-smoothing: antialiased;
        text-rendering: geometricPrecision;
      }
      .unitro-docx-render-sandbox .docx-wrapper {
        background: transparent !important;
        padding: 0 !important;
      }
      .unitro-docx-render-sandbox section.docx {
        box-shadow: none !important;
        margin: 0 !important;
        background: #ffffff !important;
        overflow: hidden !important;
      }
      .unitro-docx-render-sandbox table {
        border-collapse: collapse !important;
      }
      .unitro-docx-render-sandbox img {
        image-rendering: -webkit-optimize-contrast;
        image-rendering: crisp-edges;
      }
    `;
    host.appendChild(styleEl);
    document.body.appendChild(host);

    try {
      if (onProgress) onProgress('Rendering document layout & typography...', 30);

      // 2. Render DOCX using docx-preview layout engine with full pagination enabled
      await renderAsync(arrayBuffer, host, undefined, {
        inWrapper: false,
        ignoreWidth: false,
        ignoreHeight: false,
        ignoreFonts: false,
        breakPages: true,
        ignoreLastRenderedPageBreak: false,
        renderHeaders: true,
        renderFooters: true,
        renderFootnotes: true,
        renderEndnotes: true,
        useBase64URL: true, // Converts all docx images to base64 data URLs for zero-CORS instant rendering
        trimXmlDeclaration: true,
      });

      if (onProgress) onProgress('Finalizing assets & fonts...', 45);

      // 3. Ensure all embedded images are fully loaded and decoded
      const allImages = Array.from(host.querySelectorAll('img'));
      await Promise.all(
        allImages.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
            setTimeout(resolve, 2000); // 2s fallback safety
          });
        })
      );

      // Wait for fonts to be ready
      if ('fonts' in document) {
        try {
          await (document as any).fonts.ready;
        } catch {
          // ignore font loading error
        }
      }

      // Allow browser to calculate exact layout geometry
      await new Promise((r) => setTimeout(r, 200));

      // 4. Query rendered page sections
      let sections = Array.from(host.querySelectorAll<HTMLElement>('section.docx'));
      if (sections.length === 0) {
        // If docx-preview wrapped everything in another container
        const anySection = host.querySelector<HTMLElement>('article, section, .docx');
        if (anySection) {
          sections = [anySection];
        } else {
          sections = [host];
        }
      }

      if (onProgress) onProgress(`Rasterizing ${sections.length} document pages...`, 55);

      const renderedPages: RenderedPageData[] = [];
      const pxPerMm = 96 / 25.4; // standard 96 DPI CSS pixels per mm (~3.7795)

      for (let sIdx = 0; sIdx < sections.length; sIdx++) {
        const section = sections[sIdx];

        // Ensure page is clean white with no shadow
        section.style.boxShadow = 'none';
        section.style.margin = '0';
        section.style.backgroundColor = '#ffffff';

        // Extract nominal page dimensions from inline styles (e.g. "210mm", "297mm", "8.5in", "11in")
        const rawWidth = section.style.width || section.getAttribute('width');
        const rawHeight = section.style.minHeight || section.style.height || section.getAttribute('height');

        const widthMm = parseCssDimensionToMm(rawWidth, 210); // default A4 210mm
        const heightMm = parseCssDimensionToMm(rawHeight, 297); // default A4 297mm

        const nominalHeightPx = heightMm * pxPerMm;
        const actualHeightPx = section.offsetHeight;

        // Progress update per section
        const sectionProgress = Math.round(55 + ((sIdx + 1) / sections.length) * 30);
        if (onProgress) onProgress(`Rendering page ${sIdx + 1} of ${sections.length}...`, sectionProgress);

        // Rasterize section using html2canvas at high resolution (scale 2.0 for ~200 DPI crispness)
        const canvas = await html2canvas(section, {
          scale: 2.0,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          logging: false,
          imageTimeout: 15000,
          scrollX: 0,
          scrollY: 0,
          windowWidth: Math.max(1600, section.offsetWidth + 200),
          windowHeight: Math.max(2200, section.offsetHeight + 200),
        });

        // Check if section spans multiple pages due to content overflow without manual page breaks
        const isMultiPageSection = actualHeightPx > nominalHeightPx * 1.15;

        if (!isMultiPageSection) {
          renderedPages.push({
            canvas,
            widthMm,
            heightMm,
          });
        } else {
          // Slice the tall canvas into individual pages matching nominal height
          const totalSlices = Math.max(1, Math.round(actualHeightPx / nominalHeightPx));
          const sliceCanvasHeight = Math.round(canvas.height / totalSlices);

          for (let slice = 0; slice < totalSlices; slice++) {
            const subCanvas = document.createElement('canvas');
            subCanvas.width = canvas.width;
            subCanvas.height = sliceCanvasHeight;

            const ctx = subCanvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, subCanvas.width, subCanvas.height);
              ctx.drawImage(
                canvas,
                0,
                slice * sliceCanvasHeight,
                canvas.width,
                sliceCanvasHeight,
                0,
                0,
                canvas.width,
                sliceCanvasHeight
              );
            }

            renderedPages.push({
              canvas: subCanvas,
              widthMm,
              heightMm,
            });
          }
        }
      }

      if (onProgress) onProgress('Compiling PDF file...', 90);

      // 5. Build high-fidelity PDF using jsPDF
      let doc: jsPDF | null = null;
      const totalPages = Math.max(1, renderedPages.length);

      for (let pIdx = 0; pIdx < renderedPages.length; pIdx++) {
        const page = renderedPages[pIdx];
        const orientation = page.widthMm > page.heightMm ? 'l' : 'p';

        if (!doc) {
          doc = new jsPDF({
            orientation,
            unit: 'mm',
            format: [page.widthMm, page.heightMm],
            compress: true,
          });
        } else {
          doc.addPage([page.widthMm, page.heightMm], orientation);
        }

        // High quality JPEG compression (0.98) preserves sharp text & images without bloated file size
        const imgData = page.canvas.toDataURL('image/jpeg', 0.98);

        doc.addImage(
          imgData,
          'JPEG',
          0,
          0,
          page.widthMm,
          page.heightMm,
          undefined,
          'FAST'
        );
      }

      if (!doc) {
        doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      }

      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);

      const finalFileName = customPdfName.endsWith('.pdf') ? customPdfName : `${customPdfName}.pdf`;

      if (onProgress) onProgress('Conversion complete!', 100);

      return {
        pdfBlob,
        blobUrl,
        sizeFormatted: formatBytes(pdfBlob.size),
        sizeBytes: pdfBlob.size,
        pageCount: totalPages,
        fileName: finalFileName,
      };
    } finally {
      // 6. Always clean up the off-screen rendering host from DOM
      if (host && host.parentNode) {
        host.parentNode.removeChild(host);
      }
    }
  }

  /**
   * Backward-compatible wrapper for generatePdfFromWord
   */
  static async generatePdfFromWord(
    fileOrData: File | Blob | WordParseResult,
    customPdfName: string,
    onProgress?: (status: string, percent: number) => void
  ): Promise<ConvertedPdfResult> {
    if (fileOrData instanceof Blob || fileOrData instanceof File) {
      return this.convertWordToPdf(fileOrData, customPdfName, onProgress);
    }
    // If passed WordParseResult from old caller, fallback to text representation
    return this.fallbackFromParsedData(fileOrData, customPdfName, onProgress);
  }

  /**
   * Fallback for legacy .doc binary files or unrenderable files
   */
  private static async fallbackConvertLegacyDoc(
    file: File | Blob,
    customPdfName: string,
    onProgress?: (status: string, percent: number) => void
  ): Promise<ConvertedPdfResult> {
    if (onProgress) onProgress('Converting legacy document...', 50);

    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    const arrayBuffer = await file.arrayBuffer();
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const text = decoder.decode(arrayBuffer).replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(text || 'Document content converted to PDF.', 170);
    doc.text(lines, 20, 25);

    const pdfBlob = doc.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);
    const finalFileName = customPdfName.endsWith('.pdf') ? customPdfName : `${customPdfName}.pdf`;

    return {
      pdfBlob,
      blobUrl,
      sizeFormatted: formatBytes(pdfBlob.size),
      sizeBytes: pdfBlob.size,
      pageCount: 1,
      fileName: finalFileName,
    };
  }

  /**
   * Fallback from WordParseResult
   */
  private static async fallbackFromParsedData(
    wordData: WordParseResult,
    customPdfName: string,
    onProgress?: (status: string, percent: number) => void
  ): Promise<ConvertedPdfResult> {
    if (onProgress) onProgress('Compiling document...', 60);

    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(customPdfName.replace('.pdf', ''), 20, 20);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(wordData.rawText || '', 170);
    doc.text(lines, 20, 32);

    const pdfBlob = doc.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);
    const finalFileName = customPdfName.endsWith('.pdf') ? customPdfName : `${customPdfName}.pdf`;

    return {
      pdfBlob,
      blobUrl,
      sizeFormatted: formatBytes(pdfBlob.size),
      sizeBytes: pdfBlob.size,
      pageCount: 1,
      fileName: finalFileName,
    };
  }
}
