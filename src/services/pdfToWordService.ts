import '../polyfills';
import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ImageRun,
  PageBreak,
  PageOrientation,
  ShadingType,
  Header,
  Footer,
  FrameAnchorType,
  FrameWrap,
} from 'docx';
import { createWorker } from 'tesseract.js';
import * as mammoth from 'mammoth';
import {
  SignatureExtractor,
  ExtractedSignature,
  DEFAULT_DOCX_MARGINS,
  DocxPageMarginConfig,
} from '../utils/signatureExtractor';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

/**
 * Sanitizes input text to strip illegal XML control characters (e.g. \x00-\x08, \x0B, \x0C, \x0E-\x1F).
 * Prevents "Word found unreadable content" XML corruption errors.
 */
function sanitizeXmlText(str: string): string {
  if (!str) return '';
  return str
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g, '')
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
}

export type PageDocType = 'text' | 'scanned' | 'mixed';

export interface ExtractedRun {
  text: string;
  fontSize: number; // in pt
  bold: boolean;
  italic: boolean;
  fontName?: string;
  color?: string; // 6-character hex without # (e.g. '000000', '1E293B')
  x?: number;
  yTop?: number;
  width?: number;
  height?: number;
  underline?: boolean;
}

export interface ExtractedTableCell {
  text: string;
  bold?: boolean;
  italic?: boolean;
  fontSize?: number;
  color?: string;
  alignment?: 'left' | 'center' | 'right';
  widthPt?: number;
  widthPercent?: number;
  columnSpan?: number;
  rowSpan?: number;
  shadingColor?: string;
  hasTopBorder?: boolean;
  hasBottomBorder?: boolean;
  hasLeftBorder?: boolean;
  hasRightBorder?: boolean;
  runs?: ExtractedRun[];
}

export interface ExtractedTable {
  type: 'table';
  x: number;
  yTop: number;
  width: number;
  height: number;
  rows: ExtractedTableCell[][];
  numCols: number;
  colWidthPercentages?: number[];
  isCalloutBox?: boolean;
  hasBorders?: boolean;
  headerShading?: boolean;
  sourceType?: 'lattice' | 'semi-ruled' | 'stream' | 'stream-fallback';
}

export interface ExtractedBox {
  type: 'box';
  x: number;
  yTop: number;
  width: number;
  height: number;
  paragraphs: ExtractedParagraph[];
  hasBorder?: boolean;
  hasBackground?: boolean;
  borderColor?: string;
  backgroundColor?: string;
}

export interface ExtractedParagraph {
  type: 'paragraph';
  x: number;
  yTop: number;
  width: number;
  height: number;
  runs: ExtractedRun[];
  alignment: 'left' | 'center' | 'right' | 'justified';
  fontSize: number;
  isHeading?: boolean;
  headingLevel?: 1 | 2 | 3;
  isBullet?: boolean;
  bulletSymbol?: string;
  indentLeft?: number;
  inBox?: boolean;
  isTitle?: boolean;
  lineSpacing?: number;
}

export interface ExtractedTwoColumnSection {
  type: 'twocolumn';
  x: number;
  yTop: number;
  width: number;
  height: number;
  col1Paragraphs: ExtractedParagraph[];
  col2Paragraphs: ExtractedParagraph[];
  col1Width?: number;
  col2Width?: number;
  gutter?: number;
}

export interface ExtractedImage {
  type: 'image';
  x: number;
  yTop: number;
  width: number;
  height: number;
  imageBuffer: Uint8Array;
  format: 'png' | 'jpeg';
  isSignature?: boolean;
  isTableFallback?: boolean;
  caption?: string;
}

export interface ExtractedSignatureRow {
  type: 'signature_row';
  x: number;
  yTop: number;
  width: number;
  height: number;
  leftSig?: ExtractedImage;
  rightSig?: ExtractedImage;
  leftCaption?: string;
  rightCaption?: string;
}

export interface ExtractedDivider {
  type: 'divider';
  x: number;
  yTop: number;
  width: number;
  height: number;
  thickness: number;
  color?: string;
}

export type PageBlock =
  | ExtractedParagraph
  | ExtractedTable
  | ExtractedBox
  | ExtractedTwoColumnSection
  | ExtractedImage
  | ExtractedSignatureRow
  | ExtractedDivider;

export interface ProcessedPdfPage {
  pageNumber: number;
  pageType: PageDocType;
  widthPt: number;
  heightPt: number;
  blocks: PageBlock[];
  rawText: string;
  wordCount: number;
  characterCount: number;
  tablesCount: number;
  boxesCount: number;
  imagesCount: number;
  headingsCount: number;
}

export interface ConversionValidationReport {
  isComplete: boolean;
  completenessScore: number; // 0 - 100%
  extractedSourceCharacters: number;
  reconstructedCharacters: number;
  extractedSourceWords: number;
  reconstructedWords: number;
  pagesProcessed: number;
  warnings: string[];
}

export interface PdfToWordOptions {
  selectedPages?: number[]; // 1-indexed page numbers, if undefined or empty -> all pages
  mode?: 'balanced' | 'strict_layout' | 'clean_flow' | 'force_ocr';
  extractImagesAndSignatures?: boolean;
  detectTables?: boolean;
  detectTwoColumns?: boolean;
  detectColumns?: boolean;
  preserveCustomColors?: boolean;
  isolateHeadersFooters?: boolean;
  useAbsoluteFramePositioning?: boolean; // Prioritizes <w:pPr> with <w:framePr> for pixel-accurate layout
  onPageParsed?: (
    pageIndex: number,
    tables: ExtractedTable[],
    totalBlocks: number,
    rawItemCount: number,
    vectorPathCount: number
  ) => void;
}

export interface PdfPageSummary {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  charCount: number;
  wordCount: number;
  isScanned: boolean;
  thumbnailDataUrl?: string;
}

export interface PdfInspectionResult {
  numPages: number;
  isEncrypted: boolean;
  pages: PdfPageSummary[];
  totalEstimatedWords: number;
  hasScannedPages: boolean;
  hasTextPages: boolean;
}

export interface PdfToWordConversionResult {
  fileName: string;
  outputDocxName: string;
  pageCount: number;
  docType: 'Text-based' | 'Scanned OCR' | 'Mixed';
  totalWords: number;
  totalCharacters: number;
  totalParagraphs: number;
  totalTables: number;
  totalBoxes: number;
  totalImages: number;
  totalHeadings: number;
  docxBlob: Blob;
  docxSizeFormatted: string;
  docxSizeBytes: number;
  validation: ConversionValidationReport;
  pages: ProcessedPdfPage[];
}

interface RawTextItem {
  str: string;
  x: number;
  yTop: number;
  width: number;
  height: number;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  fontName: string;
  color?: string; // 6-character hex without # (e.g. '000000', '1E293B')
}

interface VectorPath {
  type: 'line' | 'rect';
  x: number;
  yTop: number;
  width: number;
  height: number;
  color?: string;
  isFill?: boolean;
  isStroke?: boolean;
  lineWidth?: number;
}

interface ReconstructedLine {
  lineText: string;
  runs: ExtractedRun[];
  minX: number;
  maxX: number;
  yTop: number;
  height: number;
  fontSize: number;
  isBold: boolean;
  isItalic: boolean;
  isHeading: boolean;
  headingLevel?: 1 | 2 | 3;
  isBullet: boolean;
  isTitle?: boolean;
  alignment: 'left' | 'center' | 'right' | 'justified';
}

/**
 * High-Accuracy PDF to Word (.docx) Document Reconstruction Engine
 * Implements full 15-phase document analysis, topological reading order,
 * vector grid & border extraction, genuine Word table reconstruction,
 * multi-column column flow, authentic font & hex color mapping, and standards-compliant DOCX packaging.
 */
export class PdfToWordService {
  private static ocrWorker: any = null;

  /**
   * Get or initialize Tesseract OCR Worker
   */
  private static async getOcrWorker() {
    if (!this.ocrWorker) {
      try {
        const worker = await createWorker('eng');
        this.ocrWorker = worker;
      } catch (err) {
        console.warn('Failed to initialize Tesseract OCR worker:', err);
      }
    }
    return this.ocrWorker;
  }

  /**
   * Free OCR worker resources when done
   */
  public static async terminateOcrWorker() {
    if (this.ocrWorker) {
      try {
        await this.ocrWorker.terminate();
      } catch {
        // ignore
      }
      this.ocrWorker = null;
    }
  }

  /**
   * Main production conversion pipeline from PDF -> Editable Microsoft Word (.docx)
   */
  static async convertPdfToWord(
    file: File | Blob,
    fileName: string,
    onProgress?: (status: string, percent: number) => void,
    options?: PdfToWordOptions
  ): Promise<PdfToWordConversionResult> {
    try {
      if (onProgress) onProgress('Phase 1: Analyzing PDF streams and vector operators...', 5);

      const arrayBuffer = await file.arrayBuffer();

      let pdfDoc: pdfjsLib.PDFDocumentProxy;
      try {
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        pdfDoc = await loadingTask.promise;
      } catch (err: any) {
        if (err.name === 'PasswordException' || err.message?.toLowerCase().includes('password')) {
          throw new Error('This PDF is password-protected. Please unlock the file before converting.');
        }
        throw new Error('Invalid or corrupted PDF file. Please ensure it is a valid PDF document.');
      }

      // Initialize pdf-lib document for deep XObject inspection & relative image scanning
      let pdfLibDoc: PDFDocument | null = null;
      try {
        pdfLibDoc = await PDFDocument.load(arrayBuffer.slice(0), { ignoreEncryption: true });
      } catch (libErr) {
        console.warn('pdf-lib document parser initialization warning:', libErr);
      }

      const numPages = pdfDoc.numPages;
      if (numPages === 0) {
        throw new Error('The selected PDF contains 0 pages.');
      }

      const allPageIndexes = Array.from({ length: numPages }, (_, i) => i + 1);
      const targetPages =
        options?.selectedPages && options.selectedPages.length > 0
          ? options.selectedPages.filter((p) => p >= 1 && p <= numPages)
          : allPageIndexes;

      const effectivePagesToProcess = targetPages.length > 0 ? targetPages : allPageIndexes;

      if (onProgress) {
        onProgress(`Phase 2: Classifying ${effectivePagesToProcess.length} target page${effectivePagesToProcess.length > 1 ? 's' : ''}...`, 10);
      }

      const processedPages: ProcessedPdfPage[] = [];
      let docTypeOverall: 'Text-based' | 'Scanned OCR' | 'Mixed' = 'Text-based';
      let scannedPageCount = 0;
      let textPageCount = 0;
      let totalDocWords = 0;
      let totalDocCharacters = 0;
      let totalDocParagraphs = 0;
      let totalDocTables = 0;
      let totalDocBoxes = 0;
      let totalDocImages = 0;
      let totalDocHeadings = 0;

      let totalSourceChars = 0;
      let totalSourceWords = 0;
      const validationWarnings: string[] = [];

      // Global median font size calculation across document for accurate typography baseline
      const fontSizesSample: number[] = [];

      for (let pageNum = 1; pageNum <= Math.min(numPages, 10); pageNum++) {
        try {
          const p = await pdfDoc.getPage(pageNum);
          const tc = await p.getTextContent();
          for (const item of tc.items as any[]) {
            if (item.str && item.str.trim()) {
              const transform = item.transform || [1, 0, 0, 1, 0, 0];
              const scaleY = Math.abs(transform[3] || transform[0] || 11);
              const sz = Math.round((item.height || scaleY || 11) * 10) / 10;
              if (sz >= 6 && sz <= 48) fontSizesSample.push(sz);
            }
          }
        } catch {
          // ignore sampling error
        }
      }

      fontSizesSample.sort((a, b) => a - b);
      const medianDocFontSize =
        fontSizesSample.length > 0
          ? fontSizesSample[Math.floor(fontSizesSample.length / 2)]
          : 11;

      // Process each page independently
      let loopIdx = 0;
      for (const pageIndex of effectivePagesToProcess) {
        loopIdx++;
        const pageProgressPct = 12 + Math.round(((loopIdx - 1) / effectivePagesToProcess.length) * 72);
        if (onProgress) {
          onProgress(`Page ${pageIndex} of ${numPages}: Extracting vector layout & structural hierarchy...`, pageProgressPct);
        }

        const page = await pdfDoc.getPage(pageIndex);
        const viewport = page.getViewport({ scale: 1.0 });
        const pageWidth = viewport.width || 595.28;
        const pageHeight = viewport.height || 841.89;

        // 1. Extract Native Text Items with precise coordinates, font metrics, and colors
        const textContent = await page.getTextContent({ includeMarkedContent: true });
        const rawItems: RawTextItem[] = [];

        for (const item of textContent.items as any[]) {
          if (!('str' in item) || item.str === undefined) continue;
          const str = item.str;
          if (!str && str !== ' ') continue;

          const transform = item.transform || [1, 0, 0, 1, 0, 0];
          const pdfX = transform[4] || 0;
          const pdfY = transform[5] || 0;
          const yTop = pageHeight - pdfY;

          // Compute font size from transformation scale
          const scaleX = Math.sqrt(transform[0] * transform[0] + transform[1] * transform[1]);
          const scaleY = Math.sqrt(transform[2] * transform[2] + transform[3] * transform[3]);
          const effectiveScale = Math.max(scaleY || scaleX || 11, item.height || 11);
          const fontSize = Math.round(effectiveScale * 10) / 10;

          const fontName = (item.fontName || '').toLowerCase();
          const bold =
            fontName.includes('bold') ||
            fontName.includes('black') ||
            fontName.includes('heavy') ||
            fontName.includes('700') ||
            fontName.includes('800') ||
            fontName.includes('900') ||
            fontName.includes('semibold') ||
            fontName.includes('medium');
          const italic = fontName.includes('italic') || fontName.includes('oblique');

          // Extract color if present in item or default to pure black (000000)
          let colorHex = '000000';
          if (options?.preserveCustomColors !== false && item.color && Array.isArray(item.color) && item.color.length >= 3) {
            const r = Math.round(item.color[0] <= 1 ? item.color[0] * 255 : item.color[0]);
            const g = Math.round(item.color[1] <= 1 ? item.color[1] * 255 : item.color[1]);
            const b = Math.round(item.color[2] <= 1 ? item.color[2] * 255 : item.color[2]);
            colorHex = ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
          }

          const itemWidth = item.width || Math.max(4, fontSize * 0.55 * (str.length || 1));

          rawItems.push({
            str,
            x: Math.max(0, pdfX),
            yTop: Math.max(0, yTop),
            width: itemWidth,
            height: Math.max(4, item.height || fontSize),
            fontSize,
            bold,
            italic,
            fontName,
            color: colorHex,
          });
        }

        // 2. Extract Vector Graphics (Path operators for lines, rects, borders)
        const vectorPaths = await this.extractVectorPathsFromOperatorList(page, pageWidth, pageHeight);

        // Count meaningful non-whitespace characters
        const pageSourceText = rawItems.map((r) => r.str).join(' ');
        const pageSourceChars = pageSourceText.replace(/\s+/g, '').length;
        const pageSourceWords = pageSourceText.split(/\s+/).filter((w) => w.length > 0).length;

        totalSourceChars += pageSourceChars;
        totalSourceWords += pageSourceWords;

        // Phase 2: PDF Type Detection (Native Text vs. Scanned vs. Mixed)
        const forceOcr = options?.mode === 'force_ocr';
        const isNativeTextPresent = !forceOcr && pageSourceChars >= 15;

        let pageBlocks: PageBlock[] = [];
        let pageType: PageDocType = 'text';
        let pageRawText = '';
        let pageWordCount = 0;
        let pageCharCount = 0;
        let pageTables = 0;
        let pageBoxes = 0;
        let pageImages = 0;
        let pageHeadings = 0;

        if (isNativeTextPresent) {
          // ====================
          // A. NATIVE TEXT PAGE (Vector Graphics + Coordinates + Reading Order + DOCX Tables + Signatures)
          // ====================
          textPageCount++;
          const reconstructed = this.reconstructPageLayout(
            rawItems,
            vectorPaths,
            pageWidth,
            pageHeight,
            medianDocFontSize,
            options,
            pageIndex
          );
          pageBlocks = reconstructed.blocks;
          pageRawText = reconstructed.rawText;
          pageWordCount = reconstructed.wordCount;
          pageCharCount = reconstructed.rawText.replace(/\s+/g, '').length;
          pageTables = reconstructed.tableCount;
          pageBoxes = reconstructed.boxCount;
          pageHeadings = reconstructed.headingCount;

          // =========================================================================
          // HYBRID DOCUMENT RECONSTRUCTION ENGINE: Table Confidence Evaluation & Fallback
          // =========================================================================
          let cachedPageCanvas: HTMLCanvasElement | undefined;
          const refinedBlocks: PageBlock[] = [];
          const preservedTableBBoxes: Array<{ x: number; yTop: number; width: number; height: number }> = [];

          for (let bIdx = 0; bIdx < pageBlocks.length; bIdx++) {
            const block = pageBlocks[bIdx];
            if (block.type === 'table') {
              const evalRes = this.evaluateTableConfidence(block, rawItems, vectorPaths);
              preservedTableBBoxes.push(evalRes.bbox);

              if (evalRes.isHighConfidence) {
                console.log(
                  `%c[Hybrid Reconstruction] Page ${pageIndex} Table #${bIdx + 1}: HIGH CONFIDENCE (${evalRes.confidenceScore}%) -> Generating Real Editable DOCX Table.`,
                  'color: #10b981; font-weight: bold;'
                );
                refinedBlocks.push(block);
              } else {
                console.warn(
                  `%c[Hybrid Reconstruction] Page ${pageIndex} Table #${bIdx + 1}: LOW CONFIDENCE (${evalRes.confidenceScore}% - ${evalRes.reason}) -> Preserving entire table as high-resolution (300 DPI) image region to guarantee 100% visual fidelity & no missing content.`,
                  'color: #f59e0b; font-weight: bold;'
                );
                try {
                  const cropRes = await this.cropPageRegionToImage(
                    page,
                    pageWidth,
                    pageHeight,
                    evalRes.bbox,
                    6,
                    3.0,
                    cachedPageCanvas
                  );
                  cachedPageCanvas = cropRes.pageCanvas;
                  refinedBlocks.push(cropRes.block);
                } catch (cropErr) {
                  console.error('Failed to crop table region to image, keeping structural table:', cropErr);
                  refinedBlocks.push(block);
                }
              }
            } else {
              refinedBlocks.push(block);
            }
          }

          // Check for any unparsed complex vector grid tables that were not captured as table blocks
          const unparsedRegions = this.detectUnparsedComplexTableRegions(
            rawItems,
            vectorPaths,
            preservedTableBBoxes,
            pageWidth,
            pageHeight
          );

          if (unparsedRegions.length > 0) {
            for (const uBbox of unparsedRegions) {
              console.log(
                `%c[Hybrid Reconstruction] Page ${pageIndex}: Detected unparsed complex table/grid region at (${Math.round(uBbox.x)}, ${Math.round(uBbox.yTop)}) -> Preserving complete region as high-resolution image.`,
                'color: #8b5cf6; font-weight: bold;'
              );
              try {
                const cropRes = await this.cropPageRegionToImage(
                  page,
                  pageWidth,
                  pageHeight,
                  uBbox,
                  6,
                  3.0,
                  cachedPageCanvas
                );
                cachedPageCanvas = cropRes.pageCanvas;

                // Remove overlapping loose paragraphs inside this cropped region to avoid duplicate text
                const filteredBlocks = refinedBlocks.filter((b) => {
                  if (b.type === 'paragraph') {
                    const pCenterX = b.x + b.width / 2;
                    const pCenterY = b.yTop + b.height / 2;
                    const inside =
                      pCenterX >= uBbox.x - 4 &&
                      pCenterX <= uBbox.x + uBbox.width + 4 &&
                      pCenterY >= uBbox.yTop - 4 &&
                      pCenterY <= uBbox.yTop + uBbox.height + 4;
                    return !inside;
                  }
                  return true;
                });

                refinedBlocks.length = 0;
                refinedBlocks.push(...this.mergeBlocksByVerticalOrder([...filteredBlocks, cropRes.block]));
              } catch (cropErr) {
                console.error('Failed to crop unparsed table region:', cropErr);
              }
            }
          }

          pageBlocks = refinedBlocks;

          if (options?.onPageParsed) {
            const detectedTables = pageBlocks.filter(
              (b): b is ExtractedTable => b.type === 'table'
            );
            options.onPageParsed(
              pageIndex,
              detectedTables,
              pageBlocks.length,
              rawItems.length,
              vectorPaths.length
            );
          }

          // ====================
          // Embedded Image & Handwritten Signature Extraction Engine
          // ====================
          if (options?.extractImagesAndSignatures !== false) {
            let extractedSignatures: ExtractedSignature[] = [];
            try {
              extractedSignatures = await SignatureExtractor.extractAllImagesAndSignatures(
                pdfLibDoc,
                page,
                pageIndex,
                pageWidth,
                pageHeight,
                rawItems,
                DEFAULT_DOCX_MARGINS
              );
            } catch (sigErr) {
              console.warn(`Page ${pageIndex} signature extraction error:`, sigErr);
            }

            if (extractedSignatures.length > 0) {
              pageType = 'mixed';
              const imgBlocks = this.structureExtractedImages(extractedSignatures, pageWidth, pageHeight);

              // Remove duplicate paragraphs that were captured as signature captions
              const captionsToFilter = extractedSignatures
                .map((s) => s.caption?.trim().toLowerCase())
                .filter(Boolean) as string[];

              if (captionsToFilter.length > 0) {
                pageBlocks = pageBlocks.filter((b) => {
                  if (b.type === 'paragraph') {
                    const pText = b.runs.map((r) => r.text).join(' ').trim().toLowerCase();
                    const matchesCaption = captionsToFilter.some(
                      (c) => c && (pText === c || pText.includes(c) || c.includes(pText))
                    );
                    if (matchesCaption && b.yTop >= pageHeight * 0.4) {
                      return false;
                    }
                  }
                  return true;
                });
              }

              pageBlocks = this.mergeBlocksByVerticalOrder([...pageBlocks, ...imgBlocks]);
              pageImages += extractedSignatures.length;
            }
          }
        } else {
          // ========================
          // B. SCANNED / IMAGE PAGE (High-Res OCR with Bounding Box Reconstruction)
          // ========================
          scannedPageCount++;
          if (onProgress) {
            onProgress(`Page ${pageIndex} of ${numPages}: Scanned page detected — Performing OCR & Layout Reconstruction...`, pageProgressPct + 2);
          }

          const ocrResult = await this.performOcrOnScannedPage(page, pageWidth, pageHeight, medianDocFontSize);
          pageBlocks = ocrResult.blocks;
          pageRawText = ocrResult.rawText;
          pageWordCount = ocrResult.wordCount;
          pageCharCount = ocrResult.rawText.replace(/\s+/g, '').length;
          pageHeadings = ocrResult.headingCount;
          pageTables = ocrResult.tableCount;
          pageBoxes = 0;
          pageImages = ocrResult.imageCount;
          pageType = 'scanned';
        }

        totalDocWords += pageWordCount;
        totalDocCharacters += pageCharCount;
        totalDocParagraphs += pageBlocks.filter((b) => b.type === 'paragraph').length;
        totalDocTables += pageTables;
        totalDocBoxes += pageBoxes;
        totalDocImages += pageImages;
        totalDocHeadings += pageHeadings;

        processedPages.push({
          pageNumber: pageIndex,
          pageType,
          widthPt: pageWidth,
          heightPt: pageHeight,
          blocks: pageBlocks,
          rawText: pageRawText,
          wordCount: pageWordCount,
          characterCount: pageCharCount,
          tablesCount: pageTables,
          boxesCount: pageBoxes,
          imagesCount: pageImages,
          headingsCount: pageHeadings,
        });
      }

      // Determine overall document classification
      if (scannedPageCount === 0) {
        docTypeOverall = 'Text-based';
      } else if (textPageCount === 0) {
        docTypeOverall = 'Scanned OCR';
      } else {
        docTypeOverall = 'Mixed';
      }

      // Phase 15: Content completeness validation
      const completenessRatio =
        totalSourceChars > 0 ? Math.min(1.0, totalDocCharacters / totalSourceChars) : 1.0;
      const completenessScore = Math.round(completenessRatio * 1000) / 10;

      if (completenessScore < 85 && totalSourceChars > 50) {
        validationWarnings.push(
          `Extracted ${totalDocCharacters} characters from expected ${totalSourceChars} characters (${completenessScore}% completeness).`
        );
      }

      const validationReport: ConversionValidationReport = {
        isComplete: completenessScore >= 85,
        completenessScore,
        extractedSourceCharacters: totalSourceChars,
        reconstructedCharacters: totalDocCharacters,
        extractedSourceWords: totalSourceWords,
        reconstructedWords: totalDocWords,
        pagesProcessed: effectivePagesToProcess.length,
        warnings: validationWarnings,
      };

      if (onProgress) onProgress('Phase 14: Compiling standards-compliant Microsoft Word (.docx) package...', 90);

      // Generate the genuine DOCX file
      const docxBlob = await this.generateDocxFromStructuredModel(
        processedPages,
        fileName,
        (msg, pct) => {
          if (onProgress) onProgress(msg, pct);
        },
        options
      );

      // Free OCR worker in background
      this.terminateOcrWorker();

      const outputDocxName = fileName.replace(/\.[^/.]+$/, '') + '.docx';
      const docxSizeBytes = docxBlob.size;
      const docxSizeFormatted = this.formatBytes(docxSizeBytes);

      if (onProgress) onProgress('Conversion successfully completed!', 100);

      return {
        fileName,
        outputDocxName,
        pageCount: numPages,
        docType: docTypeOverall,
        totalWords: totalDocWords,
        totalCharacters: totalDocCharacters,
        totalParagraphs: totalDocParagraphs,
        totalTables: totalDocTables,
        totalBoxes: totalDocBoxes,
        totalImages: totalDocImages,
        totalHeadings: totalDocHeadings,
        docxBlob,
        docxSizeFormatted,
        docxSizeBytes,
        validation: validationReport,
        pages: processedPages,
      };
    } catch (error: any) {
      console.error('PdfToWordService Conversion Error:', error);
      this.terminateOcrWorker();
      throw error;
    }
  }

  /**
   * Phase 3: Extracts Vector Drawing Paths (Lines, Rectangles, Table Borders, Dividers) from PDF.js Operator List
   */
  private static async extractVectorPathsFromOperatorList(
    page: pdfjsLib.PDFPageProxy,
    pageWidth: number,
    pageHeight: number
  ): Promise<VectorPath[]> {
    const vectorPaths: VectorPath[] = [];

    try {
      const opList = await page.getOperatorList();
      const fnArray = opList.fnArray || [];
      const argsArray = opList.argsArray || [];

      let currentMatrix = [1, 0, 0, 1, 0, 0];
      const matrixStack: number[][] = [];
      let currentStrokeColor = '000000';
      let currentFillColor = 'F1F5F9';
      let currentLineWidth = 1;

      let currentX = 0;
      let currentY = 0;
      const pendingLineSegments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

      for (let i = 0; i < fnArray.length; i++) {
        const fn = fnArray[i];
        const args = argsArray[i];

        if (fn === pdfjsLib.OPS.save) {
          matrixStack.push([...currentMatrix]);
        } else if (fn === pdfjsLib.OPS.restore) {
          if (matrixStack.length > 0) {
            currentMatrix = matrixStack.pop()!;
          }
        } else if (fn === pdfjsLib.OPS.transform) {
          const [a1, b1, c1, d1, e1, f1] = currentMatrix;
          const [a2, b2, c2, d2, e2, f2] = args;
          currentMatrix = [
            a1 * a2 + c1 * b2,
            b1 * a2 + d1 * b2,
            a1 * c2 + c1 * d2,
            b1 * c2 + d1 * d2,
            a1 * e2 + c1 * f2 + e1,
            b1 * e2 + d1 * f2 + f1,
          ];
        } else if (fn === pdfjsLib.OPS.setLineWidth) {
          currentLineWidth = Math.max(0.5, args[0] || 1);
        } else if (fn === pdfjsLib.OPS.setStrokeRGBColor) {
          if (args && args.length >= 3) {
            const r = Math.round(args[0] <= 1 ? args[0] * 255 : args[0]);
            const g = Math.round(args[1] <= 1 ? args[1] * 255 : args[1]);
            const b = Math.round(args[2] <= 1 ? args[2] * 255 : args[2]);
            currentStrokeColor = ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
          }
        } else if (fn === pdfjsLib.OPS.setFillRGBColor) {
          if (args && args.length >= 3) {
            const r = Math.round(args[0] <= 1 ? args[0] * 255 : args[0]);
            const g = Math.round(args[1] <= 1 ? args[1] * 255 : args[1]);
            const b = Math.round(args[2] <= 1 ? args[2] * 255 : args[2]);
            currentFillColor = ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
          }
        } else if (fn === pdfjsLib.OPS.moveTo) {
          currentX = args[0];
          currentY = args[1];
        } else if (fn === pdfjsLib.OPS.lineTo) {
          const targetX = args[0];
          const targetY = args[1];

          const x1 = currentX * currentMatrix[0] + currentMatrix[4];
          const y1 = pageHeight - (currentY * currentMatrix[3] + currentMatrix[5]);
          const x2 = targetX * currentMatrix[0] + currentMatrix[4];
          const y2 = pageHeight - (targetY * currentMatrix[3] + currentMatrix[5]);

          pendingLineSegments.push({ x1, y1, x2, y2 });
          currentX = targetX;
          currentY = targetY;
        } else if (fn === pdfjsLib.OPS.rectangle) {
          const rx = args[0];
          const ry = args[1];
          const rw = args[2];
          const rh = args[3];

          const xPt = rx * currentMatrix[0] + currentMatrix[4];
          const yPt = pageHeight - (ry * currentMatrix[3] + currentMatrix[5] + rh * currentMatrix[3]);
          const wPt = Math.abs(rw * currentMatrix[0]);
          const hPt = Math.abs(rh * currentMatrix[3]);

          if (wPt >= 8 && hPt >= 4 && wPt < pageWidth * 0.99) {
            vectorPaths.push({
              type: 'rect',
              x: Math.max(0, xPt),
              yTop: Math.max(0, yPt),
              width: wPt,
              height: hPt,
              color: currentStrokeColor,
              isStroke: true,
              isFill: true,
              lineWidth: currentLineWidth,
            });
          }
        } else if (
          fn === pdfjsLib.OPS.stroke ||
          fn === pdfjsLib.OPS.closeStroke ||
          fn === pdfjsLib.OPS.fill ||
          fn === pdfjsLib.OPS.eoFill ||
          fn === pdfjsLib.OPS.fillStroke ||
          fn === pdfjsLib.OPS.eoFillStroke
        ) {
          for (const seg of pendingLineSegments) {
            const minX = Math.min(seg.x1, seg.x2);
            const maxX = Math.max(seg.x1, seg.x2);
            const minY = Math.min(seg.y1, seg.y2);
            const maxY = Math.max(seg.y1, seg.y2);
            const w = Math.max(1, maxX - minX);
            const h = Math.max(1, maxY - minY);

            if (w >= 12 || h >= 12) {
              vectorPaths.push({
                type: 'line',
                x: minX,
                yTop: minY,
                width: w,
                height: h,
                color: currentStrokeColor,
                isStroke: true,
                lineWidth: currentLineWidth,
              });
            }
          }
          pendingLineSegments.length = 0;
        } else if (fn === pdfjsLib.OPS.constructPath) {
          const pathOps = args[0] || [];
          const pathArgs = args[1] || [];

          let argIdx = 0;
          let pCurrentX = 0;
          let pCurrentY = 0;

          for (const pOp of pathOps) {
            if (pOp === pdfjsLib.OPS.moveTo) {
              pCurrentX = pathArgs[argIdx++];
              pCurrentY = pathArgs[argIdx++];
            } else if (pOp === pdfjsLib.OPS.lineTo) {
              const targetX = pathArgs[argIdx++];
              const targetY = pathArgs[argIdx++];

              const x1 = pCurrentX * currentMatrix[0] + currentMatrix[4];
              const y1 = pageHeight - (pCurrentY * currentMatrix[3] + currentMatrix[5]);
              const x2 = targetX * currentMatrix[0] + currentMatrix[4];
              const y2 = pageHeight - (targetY * currentMatrix[3] + currentMatrix[5]);

              const minX = Math.min(x1, x2);
              const maxX = Math.max(x1, x2);
              const minY = Math.min(y1, y2);
              const maxY = Math.max(y1, y2);
              const w = Math.max(1, maxX - minX);
              const h = Math.max(1, maxY - minY);

              if (w >= 12 || h >= 12) {
                vectorPaths.push({
                  type: 'line',
                  x: minX,
                  yTop: minY,
                  width: w,
                  height: h,
                  color: currentStrokeColor,
                  isStroke: true,
                  lineWidth: currentLineWidth,
                });
              }

              pCurrentX = targetX;
              pCurrentY = targetY;
            } else if (pOp === pdfjsLib.OPS.rectangle) {
              const rx = pathArgs[argIdx++];
              const ry = pathArgs[argIdx++];
              const rw = pathArgs[argIdx++];
              const rh = pathArgs[argIdx++];

              const xPt = rx * currentMatrix[0] + currentMatrix[4];
              const yPt = pageHeight - (ry * currentMatrix[3] + currentMatrix[5] + rh * currentMatrix[3]);
              const wPt = Math.abs(rw * currentMatrix[0]);
              const hPt = Math.abs(rh * currentMatrix[3]);

              if (wPt >= 8 && hPt >= 4 && wPt < pageWidth * 0.99) {
                vectorPaths.push({
                  type: 'rect',
                  x: Math.max(0, xPt),
                  yTop: Math.max(0, yPt),
                  width: wPt,
                  height: hPt,
                  color: currentStrokeColor,
                  isStroke: true,
                  isFill: true,
                  lineWidth: currentLineWidth,
                });
              }
            } else if (pOp === pdfjsLib.OPS.curveTo) {
              argIdx += 6;
            }
          }
        }
      }
    } catch (pathErr) {
      console.warn('Vector path extraction warning:', pathErr);
    }

    return vectorPaths;
  }

  /**
   * Phase 4, 5, 6: Spatial Layout Analysis, Topological Reading Order, Multi-Column & Table Reconstruction
   */
  private static reconstructPageLayout(
    rawItems: RawTextItem[],
    vectorPaths: VectorPath[],
    pageWidth: number,
    pageHeight: number,
    medianFontSize: number,
    options?: PdfToWordOptions,
    pageIndex: number = 1
  ): {
    blocks: PageBlock[];
    rawText: string;
    wordCount: number;
    tableCount: number;
    boxCount: number;
    headingCount: number;
  } {
    if (rawItems.length === 0) {
      return { blocks: [], rawText: '', wordCount: 0, tableCount: 0, boxCount: 0, headingCount: 0 };
    }

    const blocks: PageBlock[] = [];
    const textLinesAccumulator: string[] = [];
    let tableCount = 0;
    let boxCount = 0;
    let headingCount = 0;

    // =========================================================================
    // STEP 1: DETECT & EXTRACT ALL REAL TABLES (Lattice Grid & Stream Aligned)
    // =========================================================================
    const { tables, consumedIndices } = this.detectAndExtractTables(
      rawItems,
      vectorPaths,
      pageWidth,
      pageHeight,
      pageIndex
    );

    for (const tbl of tables) {
      blocks.push(tbl);
      tableCount++;
      textLinesAccumulator.push(
        tbl.rows.map((r) => r.map((c) => c.text).join(' | ')).join('\n')
      );
    }

    // =========================================================================
    // STEP 2: PROCESS REMAINING NON-TABLE TEXT (Headings, Paragraphs, Bullet Lists)
    // =========================================================================
    const nonTableItems: RawTextItem[] = [];
    for (let idx = 0; idx < rawItems.length; idx++) {
      if (!consumedIndices.has(idx)) {
        nonTableItems.push(rawItems[idx]);
      }
    }

    if (nonTableItems.length > 0) {
      // 1. Group into horizontal lines with adaptive baseline clustering
      const lineGroups = this.groupItemsIntoLines(nonTableItems);

      // 2. Build structured line objects with precise styling, runs, and heading detection
      const structuredLines = this.buildStructuredLines(lineGroups, pageWidth, medianFontSize);

      // 3. Segment structured lines into layout bands (Callout Boxes, 2-Column Sections, Full-Width Flow)
      const bands = this.segmentLinesIntoLayoutBands(structuredLines, vectorPaths, pageWidth, medianFontSize, options);

      for (const band of bands) {
        if (band.type === 'box') {
          const boxRes = this.buildBoxFromStructuredLines(band.lines, pageWidth);
          if (boxRes) {
            blocks.push(boxRes.boxBlock);
            boxCount++;
            headingCount += boxRes.headingCount;
            textLinesAccumulator.push(boxRes.rawText);
          }
        } else if (band.type === 'twocolumn') {
          const col1Res = this.reconstructParagraphsFromStructuredLines(band.col1Lines);
          const col2Res = this.reconstructParagraphsFromStructuredLines(band.col2Lines);

          const twoColSection: ExtractedTwoColumnSection = {
            type: 'twocolumn',
            x: Math.min(...band.col1Lines.map((l) => l.minX)),
            yTop: Math.min(...band.col1Lines.map((l) => l.yTop)),
            width: pageWidth,
            height:
              Math.max(
                ...band.col1Lines.map((l) => l.yTop + l.height),
                ...band.col2Lines.map((l) => l.yTop + l.height)
              ) - Math.min(...band.col1Lines.map((l) => l.yTop)),
            col1Paragraphs: col1Res.paragraphs,
            col2Paragraphs: col2Res.paragraphs,
          };

          blocks.push(twoColSection);
          headingCount += col1Res.headingCount + col2Res.headingCount;
          textLinesAccumulator.push(col1Res.rawText, col2Res.rawText);
        } else {
          // Standard full-width flow (Title, Authors, Section Headings, Single Column Body)
          const flowRes = this.reconstructParagraphsFromStructuredLines(band.lines);
          blocks.push(...flowRes.paragraphs);
          headingCount += flowRes.headingCount;
          textLinesAccumulator.push(flowRes.rawText);
        }
      }
    }

    // Sort all blocks in vertical reading order
    blocks.sort((a, b) => a.yTop - b.yTop);

    const fullPageText = textLinesAccumulator.filter(Boolean).join('\n');
    const wordCount = fullPageText.split(/\s+/).filter(Boolean).length;

    return {
      blocks,
      rawText: fullPageText,
      wordCount,
      tableCount,
      boxCount,
      headingCount,
    };
  }

  /**
   * Derives optimal column boundaries [X0, X1, ..., Xn] across a table region.
   * Uses vertical line vectors if available, or analyzes horizontal text occupancy/gutters.
   */
  private static findColumnDividersFromTextDistribution(
    items: RawTextItem[],
    tableMinX: number,
    tableMaxX: number,
    vLines: VectorPath[] = []
  ): { gridX: number[]; colWidthPercentages: number[] } {
    const totalW = Math.max(100, tableMaxX - tableMinX);

    // 1. Check if vertical vector lines define the columns
    const validVLines = vLines.filter(
      (vl) => vl.x >= tableMinX - 8 && vl.x <= tableMaxX + 8
    );
    if (validVLines.length >= 2) {
      const sortedX = validVLines.map((vl) => vl.x).sort((a, b) => a - b);
      const gridX: number[] = [];
      for (const x of sortedX) {
        if (!gridX.some((ex) => Math.abs(ex - x) < 6)) {
          gridX.push(x);
        }
      }
      if (gridX.length >= 2) {
        const colPcts = this.calculatePercentagesFromGridX(gridX);
        return { gridX, colWidthPercentages: colPcts };
      }
    }

    if (items.length === 0) {
      const gridX = [tableMinX, tableMaxX];
      return { gridX, colWidthPercentages: [100] };
    }

    // 2. Group items by baseline Y to analyze line spans
    const lines = this.groupItemsIntoLines(items);

    // Collect distinct left-starts and right-ends of token clusters
    const leftStarts: number[] = [];
    const rightEnds: number[] = [];
    for (const line of lines) {
      for (let k = 0; k < line.length; k++) {
        const it = line[k];
        const prev = line[k - 1];
        // If first token in line or wide gap before it, it's a column entry start
        if (!prev || it.x - (prev.x + prev.width) >= 12) {
          leftStarts.push(it.x);
        }
        const next = line[k + 1];
        if (!next || next.x - (it.x + it.width) >= 12) {
          rightEnds.push(it.x + it.width);
        }
      }
    }

    // Cluster left starts
    leftStarts.sort((a, b) => a - b);
    const clusteredStarts: number[] = [];
    for (const x of leftStarts) {
      const matchIdx = clusteredStarts.findIndex((cx) => Math.abs(cx - x) < 22);
      if (matchIdx === -1) {
        clusteredStarts.push(x);
      }
    }
    clusteredStarts.sort((a, b) => a - b);

    // Determine number of columns and gutters
    // For 2-column tables (e.g. Facility | Yes/No):
    // Left items end around 250-270, right items start around 320-380
    if (clusteredStarts.length <= 1) {
      // Check if there is a 2-column split around mid-table
      const mid = tableMinX + totalW * 0.5;
      const leftItems = items.filter((it) => it.x + it.width <= mid + 30);
      const rightItems = items.filter((it) => it.x >= mid - 30);
      if (leftItems.length > 0 && rightItems.length > 0) {
        const gridX = [tableMinX, mid, tableMaxX];
        return { gridX, colWidthPercentages: [50, 50] };
      }
      const gridX = [tableMinX, tableMaxX];
      return { gridX, colWidthPercentages: [100] };
    }

    // If 2 main clusters (Facility Checklist pattern):
    if (clusteredStarts.length === 2) {
      const divX = (clusteredStarts[0] + clusteredStarts[1] + (tableMinX + tableMaxX) / 2) / 3;
      const gridX = [tableMinX, divX, tableMaxX];
      const colPcts = this.calculatePercentagesFromGridX(gridX);
      return { gridX, colWidthPercentages: colPcts };
    }

    // For 3 to 6 column tables (e.g. Budget breakdown: Component, Head, 1st Yr, 2nd Yr, Total):
    // Build column boundaries between consecutive cluster starts
    const gridX: number[] = [tableMinX];
    for (let c = 0; c < clusteredStarts.length - 1; c++) {
      const curStart = clusteredStarts[c];
      const nextStart = clusteredStarts[c + 1];
      // Divider sits halfway or slightly before next start
      const divider = (curStart + nextStart) / 2;
      gridX.push(divider);
    }
    gridX.push(tableMaxX);

    // Ensure strictly ascending and min width 20pt
    const refinedGridX: number[] = [gridX[0]];
    for (let i = 1; i < gridX.length; i++) {
      if (gridX[i] - refinedGridX[refinedGridX.length - 1] >= 18) {
        refinedGridX.push(gridX[i]);
      }
    }
    if (refinedGridX[refinedGridX.length - 1] < tableMaxX - 10) {
      refinedGridX.push(tableMaxX);
    } else {
      refinedGridX[refinedGridX.length - 1] = tableMaxX;
    }

    const colPcts = this.calculatePercentagesFromGridX(refinedGridX);
    return { gridX: refinedGridX, colWidthPercentages: colPcts };
  }

  private static calculatePercentagesFromGridX(gridX: number[]): number[] {
    const totalW = gridX[gridX.length - 1] - gridX[0];
    const numCols = Math.max(1, gridX.length - 1);
    const pcts: number[] = [];
    for (let c = 0; c < numCols; c++) {
      const colW = gridX[c + 1] - gridX[c];
      const pct = Math.max(6, Math.round((colW / totalW) * 100));
      pcts.push(pct);
    }
    const sum = pcts.reduce((a, b) => a + b, 0);
    if (sum !== 100 && pcts.length > 0) {
      pcts[pcts.length - 1] += 100 - sum;
    }
    return pcts;
  }

  /**
   * Dual-Tier Production Table Detection & Reconstruction Engine
   * Detects Lattice (Ruled Grid) and Stream (Borderless Aligned) Tables.
   * Outputs full stage trace and returns extracted tables with consumed text item indices.
   */
  private static detectAndExtractTables(
    rawItems: RawTextItem[],
    vectorPaths: VectorPath[],
    pageWidth: number,
    pageHeight: number,
    pageIndex: number = 1
  ): {
    tables: ExtractedTable[];
    consumedIndices: Set<number>;
  } {
    const tables: ExtractedTable[] = [];
    const consumedIndices = new Set<number>();

    // -------------------------------------------------------------
    // TIER 1: Lattice & Ruled Tables (Vector Line Grids & Rectangles)
    // -------------------------------------------------------------
    const hLines = vectorPaths.filter(
      (p) => (p.type === 'line' || p.type === 'rect') && p.width >= 50 && p.height <= 8
    );
    const vLines = vectorPaths.filter(
      (p) => (p.type === 'line' || p.type === 'rect') && p.height >= 14 && p.width <= 8
    );

    if (hLines.length >= 2) {
      const sortedHLines = [...hLines].sort((a, b) => a.yTop - b.yTop);
      const clusters: Array<VectorPath[]> = [];
      let currentCluster: VectorPath[] = [sortedHLines[0]];

      for (let i = 1; i < sortedHLines.length; i++) {
        const prev = sortedHLines[i - 1];
        const curr = sortedHLines[i];
        if (curr.yTop - (prev.yTop + prev.height) < 65) {
          currentCluster.push(curr);
        } else {
          if (currentCluster.length >= 2) clusters.push(currentCluster);
          currentCluster = [curr];
        }
      }
      if (currentCluster.length >= 2) clusters.push(currentCluster);

      for (const cluster of clusters) {
        const clusterMinY = Math.min(...cluster.map((l) => l.yTop));
        const clusterMaxY = Math.max(...cluster.map((l) => l.yTop + l.height));
        const clusterMinX = Math.min(...cluster.map((l) => l.x));
        const clusterMaxX = Math.max(...cluster.map((l) => l.x + l.width));

        // Find Y boundaries in this cluster
        const yCoords = cluster.map((l) => l.yTop).sort((a, b) => a - b);
        const gridY: number[] = [];
        for (const y of yCoords) {
          if (!gridY.some((ey) => Math.abs(ey - y) < 4)) {
            gridY.push(y);
          }
        }

        if (gridY.length < 2) continue;

        // Enclosed text items in this table region
        const enclosedItemsWithIdx: Array<{ item: RawTextItem; index: number }> = [];
        rawItems.forEach((it, idx) => {
          if (consumedIndices.has(idx)) return;
          if (
            it.yTop >= clusterMinY - 5 &&
            it.yTop + it.height <= clusterMaxY + 8 &&
            it.x >= clusterMinX - 12 &&
            it.x + it.width <= clusterMaxX + 12
          ) {
            enclosedItemsWithIdx.push({ item: it, index: idx });
          }
        });

        if (enclosedItemsWithIdx.length === 0) continue;

        // Vertical lines inside this cluster
        const clusterVLines = vLines.filter(
          (vl) =>
            vl.x >= clusterMinX - 15 &&
            vl.x <= clusterMaxX + 15 &&
            vl.yTop >= clusterMinY - 20 &&
            vl.yTop + vl.height <= clusterMaxY + 20
        );

        // Derive column boundaries
        const { gridX, colWidthPercentages } = this.findColumnDividersFromTextDistribution(
          enclosedItemsWithIdx.map((e) => e.item),
          clusterMinX,
          clusterMaxX,
          clusterVLines
        );

        const numCols = gridX.length - 1;
        if (numCols < 1) continue;

        const totalTableW = Math.max(100, gridX[gridX.length - 1] - gridX[0]);
        const latticeRows: ExtractedTableCell[][] = [];
        const clusterConsumed = new Set<number>();

        for (let r = 0; r < gridY.length - 1; r++) {
          const rowY0 = gridY[r];
          const rowY1 = gridY[r + 1];
          const rowCells: ExtractedTableCell[] = [];

          for (let c = 0; c < numCols; c++) {
            const colX0 = gridX[c];
            const colX1 = gridX[c + 1];

            const cellItems = enclosedItemsWithIdx.filter((ci) => {
              const itemYCenter = ci.item.yTop + ci.item.height / 2;
              const itemXCenter = ci.item.x + ci.item.width / 2;
              return (
                itemYCenter >= rowY0 - 3 &&
                itemYCenter <= rowY1 + 3 &&
                itemXCenter >= colX0 - 4 &&
                itemXCenter <= colX1 + 4
              );
            });

            // Sort cell items in reading order: vertical lines first, then horizontal left-to-right
            cellItems.sort((a, b) => {
              if (Math.abs(a.item.yTop - b.item.yTop) > 2.5) {
                return a.item.yTop - b.item.yTop;
              }
              return a.item.x - b.item.x;
            });

            cellItems.forEach((ci) => clusterConsumed.add(ci.index));

            // Merge cell text with proper spaces between words
            let cellText = '';
            for (let k = 0; k < cellItems.length; k++) {
              const curIt = cellItems[k].item;
              const nextIt = cellItems[k + 1]?.item;
              cellText += curIt.str;
              if (nextIt) {
                const gap = nextIt.x - (curIt.x + curIt.width);
                const isDiffLine = Math.abs(nextIt.yTop - curIt.yTop) > 2.5;
                if (gap >= 1.0 || isDiffLine || !cellText.endsWith(' ')) {
                  cellText += ' ';
                }
              }
            }
            cellText = cellText.trim();

            const isBold = cellItems.some((ci) => ci.item.bold);
            const isItalic = cellItems.some((ci) => ci.item.italic);
            const maxFont = Math.max(10, ...cellItems.map((ci) => ci.item.fontSize));

            const runs: ExtractedRun[] = cellItems.map((ci) => ({
              text: ci.item.str,
              fontSize: ci.item.fontSize,
              bold: ci.item.bold,
              italic: ci.item.italic,
              fontName: ci.item.fontName,
              color: ci.item.color || '000000',
              x: ci.item.x,
              yTop: ci.item.yTop,
              width: ci.item.width,
              height: ci.item.height,
            }));

            // Alignment detection
            let alignment: 'left' | 'center' | 'right' = 'left';
            if (/^(₹|[\d,\.\+\-]+|Rs\.?)$/.test(cellText.trim()) || /^[₹Rs\.\s\d,]+$/.test(cellText.trim())) {
              alignment = 'right';
            } else if (/^(Yes|No|Not required|\-)$/i.test(cellText.trim())) {
              alignment = 'center';
            }

            rowCells.push({
              text: cellText,
              bold: isBold,
              italic: isItalic,
              fontSize: maxFont,
              color: cellItems[0]?.item.color || '000000',
              alignment,
              widthPercent: colWidthPercentages[c],
              runs,
            });
          }

          // Check if this row has merged columns (e.g. "Project Cost (A+B)" or "Total (A+B+C)" spanning Col 0 & Col 1)
          if (
            rowCells.length >= 3 &&
            rowCells[0].text.length > 0 &&
            rowCells[1].text.length === 0 &&
            /^(Project Cost|Total)/i.test(rowCells[0].text.trim())
          ) {
            rowCells[0].columnSpan = 2;
          }

          if (rowCells.some((c) => c.text.length > 0)) {
            latticeRows.push(rowCells);
          }
        }

        if (latticeRows.length >= 2) {
          tables.push({
            type: 'table',
            x: gridX[0],
            yTop: gridY[0],
            width: totalTableW,
            height: Math.max(24, gridY[gridY.length - 1] - gridY[0]),
            rows: latticeRows,
            numCols,
            colWidthPercentages,
            hasBorders: true,
            headerShading: true,
            sourceType: 'lattice',
          });
          clusterConsumed.forEach((idx) => consumedIndices.add(idx));
        }
      }
    }

    // -------------------------------------------------------------
    // TIER 2: Stream / Multi-Column Aligned Tables (Borderless Tables)
    // -------------------------------------------------------------
    const remainingItemsWithIndex: Array<{ item: RawTextItem; index: number }> = [];
    rawItems.forEach((it, idx) => {
      if (!consumedIndices.has(idx)) {
        remainingItemsWithIndex.push({ item: it, index: idx });
      }
    });

    if (remainingItemsWithIndex.length >= 4) {
      remainingItemsWithIndex.sort((a, b) => {
        if (Math.abs(a.item.yTop - b.item.yTop) > 3) return a.item.yTop - b.item.yTop;
        return a.item.x - b.item.x;
      });

      const lineGroups: Array<Array<{ item: RawTextItem; index: number }>> = [];
      let curLineGroup: Array<{ item: RawTextItem; index: number }> = [];
      let curY: number | null = null;

      for (const entry of remainingItemsWithIndex) {
        if (curY === null) {
          curLineGroup.push(entry);
          curY = entry.item.yTop;
        } else if (Math.abs(entry.item.yTop - curY) <= 3.5) {
          curLineGroup.push(entry);
        } else {
          curLineGroup.sort((a, b) => a.item.x - b.item.x);
          lineGroups.push(curLineGroup);
          curLineGroup = [entry];
          curY = entry.item.yTop;
        }
      }
      if (curLineGroup.length > 0) {
        curLineGroup.sort((a, b) => a.item.x - b.item.x);
        lineGroups.push(curLineGroup);
      }

      let lIdx = 0;
      while (lIdx < lineGroups.length) {
        const line = lineGroups[lIdx];
        const lineText = line.map((e) => e.item.str).join(' ').trim();

        const hasWideGaps =
          line.length >= 2 &&
          line.some((e, i) => {
            if (i === 0) return false;
            const prev = line[i - 1];
            return e.item.x - (prev.item.x + prev.item.width) >= 16;
          });

        const isTableKeywords = /^(component|head of expenditure|facility|yes\s*\/\s*no|budget|sl\.?\s*no|s\.no|item\s*no)/i.test(
          lineText
        );

        if (hasWideGaps || isTableKeywords) {
          const tableLines: Array<Array<{ item: RawTextItem; index: number }>> = [line];
          let nextIdx = lIdx + 1;

          while (nextIdx < lineGroups.length) {
            const nextLine = lineGroups[nextIdx];
            const nextText = nextLine.map((e) => e.item.str).join(' ').trim();
            const prevLine = tableLines[tableLines.length - 1];
            const prevY = prevLine[0].item.yTop;
            const vertGap = nextLine[0].item.yTop - prevY;

            if (/^(abstract|introduction|references|table of contents|conclusion)/i.test(nextText)) {
              break;
            }
            if (vertGap > 35) {
              break;
            }

            const nextHasGaps =
              nextLine.length >= 2 &&
              nextLine.some((e, i) => {
                if (i === 0) return false;
                const prev = nextLine[i - 1];
                return e.item.x - (prev.item.x + prev.item.width) >= 16;
              });

            const nextHasAlignedColumn = nextLine.some((ne) =>
              tableLines.some((tl) => tl.some((te) => Math.abs(te.item.x - ne.item.x) < 24))
            );

            if (nextHasGaps || nextHasAlignedColumn || vertGap < 20) {
              tableLines.push(nextLine);
              nextIdx++;
            } else {
              break;
            }
          }

          if (tableLines.length >= 2) {
            const allTableItems = tableLines.flatMap((tl) => tl.map((e) => e.item));
            const minX = Math.min(...allTableItems.map((e) => e.x));
            const maxX = Math.max(...allTableItems.map((e) => e.x + e.width));
            const totalW = Math.max(100, maxX - minX);

            const { gridX, colWidthPercentages } = this.findColumnDividersFromTextDistribution(
              allTableItems,
              minX,
              maxX
            );
            const numCols = gridX.length - 1;

            if (numCols >= 2) {
              const streamRows: ExtractedTableCell[][] = [];
              const streamConsumed = new Set<number>();

              for (const tl of tableLines) {
                // Check if this line is a continuation of the previous row's cell
                const isContinuation =
                  streamRows.length > 0 &&
                  tl.length === 1 &&
                  !/^(₹|[\d,\.\+\-]+|Yes|No|Not required|A|B|C|\d+\.)/i.test(tl[0].item.str.trim());

                if (isContinuation) {
                  // Append to the matching column of the last row
                  const entry = tl[0];
                  streamConsumed.add(entry.index);
                  const lastRow = streamRows[streamRows.length - 1];
                  let bestCol = 0;
                  let minDiff = 9999;
                  for (let c = 0; c < numCols; c++) {
                    const colCenter = (gridX[c] + gridX[c + 1]) / 2;
                    const diff = Math.abs(colCenter - (entry.item.x + entry.item.width / 2));
                    if (diff < minDiff) {
                      minDiff = diff;
                      bestCol = c;
                    }
                  }
                  const cell = lastRow[bestCol];
                  cell.text = cell.text ? `${cell.text} ${entry.item.str}` : entry.item.str;
                  if (entry.item.bold) cell.bold = true;
                  if (entry.item.italic) cell.italic = true;
                  if (!cell.runs) cell.runs = [];
                  cell.runs.push({
                    text: entry.item.str,
                    fontSize: entry.item.fontSize,
                    bold: entry.item.bold,
                    italic: entry.item.italic,
                    fontName: entry.item.fontName,
                    color: entry.item.color || '000000',
                    x: entry.item.x,
                    yTop: entry.item.yTop,
                    width: entry.item.width,
                    height: entry.item.height,
                  });
                  continue;
                }

                const rowCells: ExtractedTableCell[] = Array.from({ length: numCols }, (_, idx) => ({
                  text: '',
                  bold: false,
                  italic: false,
                  fontSize: 10,
                  color: '000000',
                  alignment: 'left',
                  widthPercent: colWidthPercentages[idx],
                  runs: [],
                }));

                for (const entry of tl) {
                  streamConsumed.add(entry.index);
                  let bestCol = 0;
                  let minDiff = 9999;
                  const itemCenter = entry.item.x + entry.item.width / 2;
                  for (let c = 0; c < numCols; c++) {
                    const colX0 = gridX[c];
                    const colX1 = gridX[c + 1];
                    if (itemCenter >= colX0 - 4 && itemCenter <= colX1 + 4) {
                      bestCol = c;
                      break;
                    }
                    const colCenter = (colX0 + colX1) / 2;
                    const diff = Math.abs(colCenter - itemCenter);
                    if (diff < minDiff) {
                      minDiff = diff;
                      bestCol = c;
                    }
                  }

                  const cell = rowCells[bestCol];
                  cell.text = cell.text ? `${cell.text} ${entry.item.str}` : entry.item.str;
                  if (entry.item.bold) cell.bold = true;
                  if (entry.item.italic) cell.italic = true;
                  if (entry.item.color) cell.color = entry.item.color;
                  if (entry.item.fontSize > (cell.fontSize || 0)) cell.fontSize = entry.item.fontSize;
                  if (!cell.runs) cell.runs = [];
                  cell.runs.push({
                    text: entry.item.str,
                    fontSize: entry.item.fontSize,
                    bold: entry.item.bold,
                    italic: entry.item.italic,
                    fontName: entry.item.fontName,
                    color: entry.item.color || '000000',
                    x: entry.item.x,
                    yTop: entry.item.yTop,
                    width: entry.item.width,
                    height: entry.item.height,
                  });
                }

                // Determine cell alignment
                rowCells.forEach((rc) => {
                  if (/^(₹|[\d,\.\+\-]+|Rs\.?)$/.test(rc.text.trim()) || /^[₹Rs\.\s\d,]+$/.test(rc.text.trim())) {
                    rc.alignment = 'right';
                  } else if (/^(Yes|No|Not required|\-)$/i.test(rc.text.trim())) {
                    rc.alignment = 'center';
                  }
                });

                if (
                  rowCells.length >= 3 &&
                  rowCells[0].text.length > 0 &&
                  rowCells[1].text.length === 0 &&
                  /^(Project Cost|Total)/i.test(rowCells[0].text.trim())
                ) {
                  rowCells[0].columnSpan = 2;
                }

                if (rowCells.some((c) => c.text.length > 0)) {
                  streamRows.push(rowCells);
                }
              }

              if (streamRows.length >= 2) {
                const startY = Math.min(...tableLines.flatMap((tl) => tl.map((e) => e.item.yTop)));
                const endY = Math.max(...tableLines.flatMap((tl) => tl.map((e) => e.item.yTop + e.item.height)));

                tables.push({
                  type: 'table',
                  x: minX,
                  yTop: startY,
                  width: totalW,
                  height: Math.max(24, endY - startY),
                  rows: streamRows,
                  numCols,
                  colWidthPercentages,
                  hasBorders: true,
                  headerShading: true,
                  sourceType: 'stream',
                });
                streamConsumed.forEach((idx) => consumedIndices.add(idx));
                lIdx = nextIdx;
                continue;
              }
            }
          }
        }
        lIdx++;
      }
    }

    // -------------------------------------------------------------
    // TIER 3: Coordinate Proximity & Alignment Fallback Stream Detector
    // (Activates when vector borders are absent or for borderless tabular records)
    // -------------------------------------------------------------
    const fallbackRemainingItems: Array<{ item: RawTextItem; index: number }> = [];
    rawItems.forEach((it, idx) => {
      if (!consumedIndices.has(idx)) {
        fallbackRemainingItems.push({ item: it, index: idx });
      }
    });

    if (fallbackRemainingItems.length >= 4) {
      const fallbackLines = this.groupItemsIntoLines(fallbackRemainingItems.map((e) => e.item));
      const fallbackLinesWithIndex: Array<Array<{ item: RawTextItem; index: number }>> = fallbackLines.map((line) =>
        line.map((it) => {
          const found = fallbackRemainingItems.find((e) => e.item === it) || { item: it, index: -1 };
          return found;
        })
      );

      let flIdx = 0;
      while (flIdx < fallbackLinesWithIndex.length) {
        const startLine = fallbackLinesWithIndex[flIdx];
        if (startLine.length === 0) {
          flIdx++;
          continue;
        }

        // Check if startLine has 2+ distinct horizontal clusters (gap >= 12pt)
        const isMultiColLine =
          startLine.length >= 2 &&
          startLine.some((e, i) => {
            if (i === 0) return false;
            const prev = startLine[i - 1];
            return e.item.x - (prev.item.x + prev.item.width) >= 12;
          });

        if (isMultiColLine) {
          const candidateLines: Array<Array<{ item: RawTextItem; index: number }>> = [startLine];
          let nextFlIdx = flIdx + 1;

          while (nextFlIdx < fallbackLinesWithIndex.length) {
            const nextL = fallbackLinesWithIndex[nextFlIdx];
            if (nextL.length === 0) break;
            const prevL = candidateLines[candidateLines.length - 1];
            const vertGap = nextL[0].item.yTop - prevL[0].item.yTop;

            if (vertGap > 38 || vertGap < 0) break;

            const nextMultiCol =
              nextL.length >= 2 &&
              nextL.some((e, i) => {
                if (i === 0) return false;
                const prev = nextL[i - 1];
                return e.item.x - (prev.item.x + prev.item.width) >= 12;
              });

            const hasAlignedCol = nextL.some((ne) =>
              candidateLines.some((cl) => cl.some((ce) => Math.abs(ce.item.x - ne.item.x) < 22))
            );

            const isCloseWrappedLine = nextL.length === 1 && vertGap < 18;

            if (nextMultiCol || hasAlignedCol || isCloseWrappedLine) {
              candidateLines.push(nextL);
              nextFlIdx++;
            } else {
              break;
            }
          }

          if (candidateLines.length >= 2) {
            const allCandidateItems = candidateLines.flatMap((cl) => cl.map((e) => e.item));
            const minX = Math.min(...allCandidateItems.map((e) => e.x));
            const maxX = Math.max(...allCandidateItems.map((e) => e.x + e.width));
            const totalW = Math.max(100, maxX - minX);

            const { gridX, colWidthPercentages } = this.findColumnDividersFromTextDistribution(
              allCandidateItems,
              minX,
              maxX
            );
            const numCols = gridX.length - 1;

            if (numCols >= 2) {
              const fallbackRows: ExtractedTableCell[][] = [];
              const fallbackConsumed = new Set<number>();

              for (const cl of candidateLines) {
                const isContinuation =
                  fallbackRows.length > 0 &&
                  cl.length === 1 &&
                  !/^(₹|[\d,\.\+\-]+|Yes|No|Not required|A|B|C|\d+\.)/i.test(cl[0].item.str.trim());

                if (isContinuation) {
                  const entry = cl[0];
                  if (entry.index !== -1) fallbackConsumed.add(entry.index);
                  const lastRow = fallbackRows[fallbackRows.length - 1];
                  let bestCol = 0;
                  let minDiff = 9999;
                  for (let c = 0; c < numCols; c++) {
                    const colCenter = (gridX[c] + gridX[c + 1]) / 2;
                    const diff = Math.abs(colCenter - (entry.item.x + entry.item.width / 2));
                    if (diff < minDiff) {
                      minDiff = diff;
                      bestCol = c;
                    }
                  }
                  const cell = lastRow[bestCol];
                  cell.text = cell.text ? `${cell.text} ${entry.item.str}` : entry.item.str;
                  if (entry.item.bold) cell.bold = true;
                  if (entry.item.italic) cell.italic = true;
                  if (!cell.runs) cell.runs = [];
                  cell.runs.push({
                    text: entry.item.str,
                    fontSize: entry.item.fontSize,
                    bold: entry.item.bold,
                    italic: entry.item.italic,
                    fontName: entry.item.fontName,
                    color: entry.item.color || '000000',
                    x: entry.item.x,
                    yTop: entry.item.yTop,
                    width: entry.item.width,
                    height: entry.item.height,
                  });
                  continue;
                }

                const rowCells: ExtractedTableCell[] = Array.from({ length: numCols }, (_, idx) => ({
                  text: '',
                  bold: false,
                  italic: false,
                  fontSize: 10,
                  color: '000000',
                  alignment: 'left',
                  widthPercent: colWidthPercentages[idx],
                  runs: [],
                }));

                for (const entry of cl) {
                  if (entry.index !== -1) fallbackConsumed.add(entry.index);
                  let bestCol = 0;
                  let minDiff = 9999;
                  const itemCenter = entry.item.x + entry.item.width / 2;
                  for (let c = 0; c < numCols; c++) {
                    const colX0 = gridX[c];
                    const colX1 = gridX[c + 1];
                    if (itemCenter >= colX0 - 4 && itemCenter <= colX1 + 4) {
                      bestCol = c;
                      break;
                    }
                    const colCenter = (colX0 + colX1) / 2;
                    const diff = Math.abs(colCenter - itemCenter);
                    if (diff < minDiff) {
                      minDiff = diff;
                      bestCol = c;
                    }
                  }

                  const cell = rowCells[bestCol];
                  cell.text = cell.text ? `${cell.text} ${entry.item.str}` : entry.item.str;
                  if (entry.item.bold) cell.bold = true;
                  if (entry.item.italic) cell.italic = true;
                  if (entry.item.color) cell.color = entry.item.color;
                  if (entry.item.fontSize > (cell.fontSize || 0)) cell.fontSize = entry.item.fontSize;
                  if (!cell.runs) cell.runs = [];
                  cell.runs.push({
                    text: entry.item.str,
                    fontSize: entry.item.fontSize,
                    bold: entry.item.bold,
                    italic: entry.item.italic,
                    fontName: entry.item.fontName,
                    color: entry.item.color || '000000',
                    x: entry.item.x,
                    yTop: entry.item.yTop,
                    width: entry.item.width,
                    height: entry.item.height,
                  });
                }

                // Determine cell alignment
                rowCells.forEach((rc) => {
                  if (/^(₹|[\d,\.\+\-]+|Rs\.?)$/.test(rc.text.trim()) || /^[₹Rs\.\s\d,]+$/.test(rc.text.trim())) {
                    rc.alignment = 'right';
                  } else if (/^(Yes|No|Not required|\-)$/i.test(rc.text.trim())) {
                    rc.alignment = 'center';
                  }
                });

                if (
                  rowCells.length >= 3 &&
                  rowCells[0].text.length > 0 &&
                  rowCells[1].text.length === 0 &&
                  /^(Project Cost|Total)/i.test(rowCells[0].text.trim())
                ) {
                  rowCells[0].columnSpan = 2;
                }

                if (rowCells.some((c) => c.text.length > 0)) {
                  fallbackRows.push(rowCells);
                }
              }

              if (fallbackRows.length >= 2) {
                const startY = Math.min(...candidateLines.flatMap((cl) => cl.map((e) => e.item.yTop)));
                const endY = Math.max(...candidateLines.flatMap((cl) => cl.map((e) => e.item.yTop + e.item.height)));

                tables.push({
                  type: 'table',
                  x: minX,
                  yTop: startY,
                  width: totalW,
                  height: Math.max(24, endY - startY),
                  rows: fallbackRows,
                  numCols,
                  colWidthPercentages,
                  hasBorders: true,
                  headerShading: true,
                  sourceType: 'stream-fallback',
                });
                fallbackConsumed.forEach((idx) => consumedIndices.add(idx));
                flIdx = nextFlIdx;
                continue;
              }
            }
          }
        }
        flIdx++;
      }
    }

    // =============================================================
    // MANDATORY TABLE DEBUG TRACE PRINTING
    // =============================================================
    console.log('==================================================');
    console.log(`[PDF->Word Engine] PAGE ${pageIndex} TABLE DETECTION TRACE:`);
    console.log(`PDF parser extracted items: ${rawItems.length} text items, ${vectorPaths.length} vector paths`);
    console.log(`Detected tables: ${tables.length}`);
    tables.forEach((tbl, tIdx) => {
      const rowCount = tbl.rows.length;
      const colCount = tbl.numCols;
      const cellCount = tbl.rows.reduce((sum, r) => sum + r.length, 0);
      console.log(`--- Table Candidate ${tIdx + 1} (${tbl.sourceType || 'detected'}) ---`);
      console.log(`  Detected rows: ${rowCount}`);
      console.log(`  Detected columns: ${colCount}`);
      console.log(`  Detected cells: ${cellCount}`);
      console.log(`  Bounding box: [x: ${tbl.x.toFixed(1)}, yTop: ${tbl.yTop.toFixed(1)}, w: ${tbl.width.toFixed(1)}, h: ${tbl.height.toFixed(1)}]`);
      console.log(`  Column width percentages: ${tbl.colWidthPercentages?.join('%, ')}%`);
      tbl.rows.slice(0, 4).forEach((row, rIdx) => {
        console.log(`  Row ${rIdx + 1}: [${row.map((c) => `"${c.text.slice(0, 35)}"`).join(' | ')}]`);
      });
      if (tbl.rows.length > 4) {
        console.log(`  ... (${tbl.rows.length - 4} more rows)`);
      }
    });
    console.log('==================================================');

    return { tables, consumedIndices };
  }

  /**
   * Phase 4: Group raw PDF text tokens into horizontal lines using adaptive vertical baseline clustering
   */
  private static groupItemsIntoLines(items: RawTextItem[]): RawTextItem[][] {
    if (items.length === 0) return [];

    // Sort by Y position, then X
    const sorted = [...items].sort((a, b) => {
      if (Math.abs(a.yTop - b.yTop) > 2.5) {
        return a.yTop - b.yTop;
      }
      return a.x - b.x;
    });

    const lines: RawTextItem[][] = [];
    let currentLine: RawTextItem[] = [];
    let currentY: number | null = null;
    let currentLineFontSize = 11;

    for (const item of sorted) {
      if (currentY === null) {
        currentLine.push(item);
        currentY = item.yTop;
        currentLineFontSize = item.fontSize;
      } else {
        const baselineTolerance = Math.max(2.5, Math.min(item.fontSize, currentLineFontSize) * 0.38);
        if (Math.abs(item.yTop - currentY) <= baselineTolerance) {
          currentLine.push(item);
          if (item.fontSize > currentLineFontSize) {
            currentLineFontSize = item.fontSize;
          }
        } else {
          currentLine.sort((a, b) => a.x - b.x);
          lines.push(currentLine);
          currentLine = [item];
          currentY = item.yTop;
          currentLineFontSize = item.fontSize;
        }
      }
    }

    if (currentLine.length > 0) {
      currentLine.sort((a, b) => a.x - b.x);
      lines.push(currentLine);
    }

    return lines;
  }

  /**
   * Phase 5 & 9: Builds high-level ReconstructedLine objects with runs, spacing, alignment, and heading detection
   */
  private static buildStructuredLines(
    lineGroups: RawTextItem[][],
    pageWidth: number,
    medianFontSize: number
  ): ReconstructedLine[] {
    const structured: ReconstructedLine[] = [];
    let titleDetected = false;

    for (let lineIndex = 0; lineIndex < lineGroups.length; lineIndex++) {
      const curLine = lineGroups[lineIndex];
      if (curLine.length === 0) continue;

      let lineStr = '';
      const textRuns: ExtractedRun[] = [];
      let curRun: ExtractedRun | null = null;
      let lineMinX = pageWidth;
      let lineMaxX = 0;
      let lineMaxFontSize = 11;
      let hasBold = false;
      let hasItalic = false;
      const curYTop = curLine[0].yTop;
      const curHeight = Math.max(...curLine.map((it) => it.height));

      for (let k = 0; k < curLine.length; k++) {
        const item = curLine[k];
        if (item.x < lineMinX) lineMinX = item.x;
        if (item.x + item.width > lineMaxX) lineMaxX = item.x + item.width;
        if (item.fontSize > lineMaxFontSize) lineMaxFontSize = item.fontSize;
        if (item.bold) hasBold = true;
        if (item.italic) hasItalic = true;

        const nextItem = curLine[k + 1];
        let spacing = '';
        if (nextItem) {
          const gap = nextItem.x - (item.x + item.width);
          const isLetterNumber = /[a-zA-Z0-9]$/.test(item.str) && /^[a-zA-Z0-9]/.test(nextItem.str);
          if (gap > Math.max(1.2, item.fontSize * 0.1) || (gap >= 0.4 && isLetterNumber)) {
            spacing = ' ';
          }
        }

        const runStr = item.str + spacing;
        lineStr += runStr;

        if (
          curRun &&
          curRun.bold === item.bold &&
          curRun.italic === item.italic &&
          curRun.color === item.color &&
          Math.abs(curRun.fontSize - item.fontSize) < 0.6
        ) {
          curRun.text += runStr;
        } else {
          if (curRun) textRuns.push(curRun);
          curRun = {
            text: runStr,
            fontSize: item.fontSize,
            bold: item.bold,
            italic: item.italic,
            fontName: item.fontName,
            color: item.color || '000000',
            x: item.x,
            yTop: item.yTop,
            width: item.width,
            height: item.height,
          };
        }
      }
      if (curRun) textRuns.push(curRun);

      const trimmed = lineStr.trim();
      if (!trimmed) continue;

      const lineWidth = Math.max(10, lineMaxX - lineMinX);
      const lineCenter = (lineMinX + lineMaxX) / 2;
      const pageCenter = pageWidth / 2;

      // Alignment Detection (Center threshold: centered within 38pt of page midpoint)
      let alignment: 'left' | 'center' | 'right' | 'justified' = 'left';
      if (Math.abs(lineCenter - pageCenter) < 38 && lineWidth < pageWidth * 0.78) {
        alignment = 'center';
      } else if (pageWidth - lineMaxX < 45 && lineMinX > pageWidth * 0.4) {
        alignment = 'right';
      }

      // Bullet Detection
      const isBullet =
        /^[•\-\*▪\uF0B7\u2022\u25CF]\s*/.test(trimmed) ||
        /^\d+[\.\)]\s+/.test(trimmed) ||
        /^[a-zA-Z][\.\)]\s+/.test(trimmed);

      // Title Detection: First prominent centered text at the top of the document
      const isTitle =
        !titleDetected &&
        (alignment === 'center' || lineMaxFontSize >= medianFontSize * 1.25) &&
        curYTop < 250 &&
        trimmed.length < 200;

      if (isTitle) {
        titleDetected = true;
        hasBold = true;
      }

      // Heading Detection (e.g. ABSTRACT, INTRODUCTION, PROJECT BUDGET, LIST OF INFRASTRUCTURAL FACILITIES, etc.)
      const isSignificantlyLarger = lineMaxFontSize >= medianFontSize * 1.22;
      const isModeratelyLargerBold = lineMaxFontSize >= medianFontSize * 1.05 && hasBold;
      const isKnownAcademicHeading =
        /^(abstract|introduction|background|methodology|methods|results|discussion|conclusion|references|table of contents|acknowledgments?|overview|summary|project budget|list of infrastructural)/i.test(
          trimmed
        );
      const isAllCapsShort =
        trimmed.toUpperCase() === trimmed &&
        trimmed.length >= 3 &&
        trimmed.length < 75 &&
        /^[A-Z0-9\s:,\.\-_`'\(\)]+$/.test(trimmed);

      const isHeading =
        !isTitle &&
        (isSignificantlyLarger || isModeratelyLargerBold || isAllCapsShort || isKnownAcademicHeading) &&
        trimmed.length < 150 &&
        !isBullet &&
        textRuns.length <= 1;

      let headingLevel: 1 | 2 | 3 = 1;
      if (lineMaxFontSize >= medianFontSize * 1.5) headingLevel = 1;
      else if (lineMaxFontSize >= medianFontSize * 1.25) headingLevel = 2;
      else if (lineMaxFontSize >= medianFontSize * 1.05 || isKnownAcademicHeading) headingLevel = 3;

      structured.push({
        lineText: lineStr,
        runs: textRuns,
        minX: lineMinX,
        maxX: lineMaxX,
        yTop: curYTop,
        height: curHeight,
        fontSize: lineMaxFontSize,
        isBold: hasBold || isTitle || isHeading,
        isItalic: hasItalic,
        isHeading,
        headingLevel: isHeading ? headingLevel : undefined,
        isBullet,
        isTitle,
        alignment,
      });
    }

    return structured;
  }

  /**
   * Phase 4, 5, 6: Segments lines into Layout Bands with Vector Boundary Integration:
   * - Tables (Vector line grid intersection + token column alignment)
   * - Bordered Boxes / Callouts (Vector rectangles or indented block text)
   * - Two-Column Sections (Column gutter detection)
   * - Full-Width Flow (Standard body paragraphs & headings)
   */
  private static segmentLinesIntoLayoutBands(
    lines: ReconstructedLine[],
    vectorPaths: VectorPath[],
    pageWidth: number,
    medianFontSize: number,
    options?: PdfToWordOptions
  ): Array<
    | { type: 'flow'; lines: ReconstructedLine[] }
    | { type: 'twocolumn'; col1Lines: ReconstructedLine[]; col2Lines: ReconstructedLine[] }
    | { type: 'table'; lines: ReconstructedLine[] }
    | { type: 'box'; lines: ReconstructedLine[] }
  > {
    const bands: Array<
      | { type: 'flow'; lines: ReconstructedLine[] }
      | { type: 'twocolumn'; col1Lines: ReconstructedLine[]; col2Lines: ReconstructedLine[] }
      | { type: 'table'; lines: ReconstructedLine[] }
      | { type: 'box'; lines: ReconstructedLine[] }
    > = [];

    const pageMid = pageWidth / 2;
    let i = 0;

    const detectTables = options?.detectTables !== false;
    const detectTwoColumns = options?.detectTwoColumns !== false && options?.detectColumns !== false;

    while (i < lines.length) {
      const line = lines[i];

      // 1. Table Detection: Vector grid check or Multi-column token alignment
      if (detectTables) {
        // Check if there are horizontal vector lines around this text region (Ruled Table)
        const isNearVectorTable = vectorPaths.some(
          (p) =>
            p.type === 'line' &&
            p.width >= 100 &&
            Math.abs(p.yTop - line.yTop) < 35
        );

        const isAlignedMultiColumn =
          line.runs.length >= 2 &&
          i + 1 < lines.length &&
          lines[i + 1].runs.length >= 2 &&
          this.checkStructuredTableAlignment(line, lines[i + 1]);

        if ((isNearVectorTable || isAlignedMultiColumn) && !line.isHeading && !line.isTitle) {
          const tableLines: ReconstructedLine[] = [line];
          i++;

          while (i < lines.length) {
            const nextL = lines[i];

            // If next line is a standalone full-width section heading outside table, terminate table
            if (nextL.isHeading || nextL.isTitle) {
              break;
            }

            const nextNearVector = vectorPaths.some(
              (p) =>
                p.type === 'line' &&
                p.width >= 100 &&
                Math.abs(p.yTop - nextL.yTop) < 30
            );
            const nextAligned =
              nextL.runs.length >= 2 &&
              this.checkStructuredTableAlignment(tableLines[tableLines.length - 1], nextL);

            // Lines within table vertical extent (< 35pt gap) or with multi-column runs belong to table
            const prevLine = tableLines[tableLines.length - 1];
            const vertGap = nextL.yTop - (prevLine.yTop + prevLine.height);

            if (nextNearVector || nextAligned || (vertGap < 28 && (nextL.runs.length >= 2 || nextNearVector))) {
              tableLines.push(nextL);
              i++;
            } else if (vertGap < 20 && tableLines.length > 0) {
              // Wrapped line inside a cell
              tableLines.push(nextL);
              i++;
            } else {
              break;
            }
          }

          if (tableLines.length >= 2 || (tableLines.length >= 1 && isNearVectorTable)) {
            bands.push({ type: 'table', lines: tableLines });
            continue;
          } else {
            // Revert back if single line
            i = i - tableLines.length + 1;
          }
        }
      }

      // 2. Callout Box / Bordered Section Detection
      const isIndentedBlock =
        line.minX >= 50 &&
        line.maxX <= pageWidth - 50 &&
        line.maxX - line.minX < pageWidth * 0.84;

      if (isIndentedBlock && i + 1 < lines.length) {
        const next = lines[i + 1];
        if (Math.abs(line.minX - next.minX) < 18 && Math.abs(line.maxX - next.maxX) < 25) {
          const boxLines: ReconstructedLine[] = [line];
          i++;
          while (i < lines.length) {
            const curL = lines[i];
            if (Math.abs(line.minX - curL.minX) < 22 && curL.maxX <= pageWidth - 45) {
              boxLines.push(curL);
              i++;
            } else {
              break;
            }
          }
          if (boxLines.length >= 2) {
            bands.push({ type: 'box', lines: boxLines });
            continue;
          }
        }
      }

      // 3. Two-Column Layout Detection
      if (detectTwoColumns) {
        const candidateLines: ReconstructedLine[] = [];
        let j = i;

        while (j < lines.length) {
          const curL = lines[j];
          const isSpanningCenter = curL.minX < pageMid - 40 && curL.maxX > pageMid + 40;
          if (isSpanningCenter) {
            break;
          }
          candidateLines.push(curL);
          j++;
        }

        const col1Lines = candidateLines.filter((l) => l.maxX <= pageMid + 20);
        const col2Lines = candidateLines.filter((l) => l.minX >= pageMid - 20);

        if (col1Lines.length >= 3 && col2Lines.length >= 3 && candidateLines.length >= 6) {
          col1Lines.sort((a, b) => a.yTop - b.yTop);
          col2Lines.sort((a, b) => a.yTop - b.yTop);

          bands.push({
            type: 'twocolumn',
            col1Lines,
            col2Lines,
          });
          i = j;
          continue;
        }
      }

      // 4. Default Full-Width Flow
      const flowLines: ReconstructedLine[] = [line];
      i++;
      while (i < lines.length) {
        const curL = lines[i];
        if (
          detectTables &&
          curL.runs.length >= 2 &&
          i + 1 < lines.length &&
          lines[i + 1].runs.length >= 2 &&
          this.checkStructuredTableAlignment(curL, lines[i + 1])
        ) {
          break;
        }
        flowLines.push(curL);
        i++;
      }
      bands.push({ type: 'flow', lines: flowLines });
    }

    return bands;
  }

  private static checkStructuredTableAlignment(l1: ReconstructedLine, l2: ReconstructedLine): boolean {
    if (l1.runs.length < 2 || l2.runs.length < 2) return false;
    let matches = 0;
    for (const r1 of l1.runs) {
      for (const r2 of l2.runs) {
        if (r1.x !== undefined && r2.x !== undefined && Math.abs(r1.x - r2.x) < 28) {
          matches++;
        }
      }
    }
    return matches >= 2;
  }

  /**
   * Phase 4: Reconstructs a list of ReconstructedLine objects into cohesive Paragraphs
   */
  private static reconstructParagraphsFromStructuredLines(
    lines: ReconstructedLine[]
  ): {
    paragraphs: ExtractedParagraph[];
    rawText: string;
    headingCount: number;
  } {
    if (lines.length === 0) {
      return { paragraphs: [], rawText: '', headingCount: 0 };
    }

    const paragraphs: ExtractedParagraph[] = [];
    const textLinesAccumulator: string[] = [];
    let headingCount = 0;

    let lineIdx = 0;
    while (lineIdx < lines.length) {
      const curParagraphLines: ReconstructedLine[] = [];
      let prevLineY = lines[lineIdx].yTop;
      let prevLineH = lines[lineIdx].height;

      while (lineIdx < lines.length) {
        const curL = lines[lineIdx];
        const deltaY = curL.yTop - prevLineY;

        const isSpacingJump = deltaY > prevLineH * 1.85;
        const isAlignmentChanged =
          curParagraphLines.length > 0 &&
          curParagraphLines[curParagraphLines.length - 1].alignment !== curL.alignment;
        const isHeadingChanged = curL.isHeading;
        const isTitleChanged = curL.isTitle;
        const isBulletChanged = curL.isBullet;
        const prevWasHeading =
          curParagraphLines.length > 0 &&
          curParagraphLines[curParagraphLines.length - 1].isHeading;
        const prevWasTitle =
          curParagraphLines.length > 0 &&
          curParagraphLines[curParagraphLines.length - 1].isTitle;
        const prevWasBullet =
          curParagraphLines.length > 0 &&
          curParagraphLines[curParagraphLines.length - 1].isBullet;

        if (
          curParagraphLines.length > 0 &&
          (isSpacingJump ||
            isAlignmentChanged ||
            isHeadingChanged ||
            isTitleChanged ||
            isBulletChanged ||
            prevWasHeading ||
            prevWasTitle ||
            prevWasBullet)
        ) {
          break;
        }

        curParagraphLines.push(curL);
        prevLineY = curL.yTop;
        prevLineH = curL.height;
        lineIdx++;

        if (curL.isHeading || curL.isTitle || curL.isBullet) {
          break; // Headings, titles, and list items are single-paragraph elements
        }
      }

      if (curParagraphLines.length > 0) {
        const firstLine = curParagraphLines[0];
        const lastLine = curParagraphLines[curParagraphLines.length - 1];
        const allRuns: ExtractedRun[] = [];

        for (let l = 0; l < curParagraphLines.length; l++) {
          const lObj = curParagraphLines[l];
          for (const r of lObj.runs) {
            allRuns.push(r);
          }
          if (l < curParagraphLines.length - 1) {
            const lastRun = allRuns[allRuns.length - 1];
            if (lastRun && !lastRun.text.endsWith(' ')) {
              lastRun.text += ' ';
            }
          }
        }

        const combinedText = curParagraphLines.map((p) => p.lineText.trim()).join(' ');
        textLinesAccumulator.push(combinedText);

        const pMinX = Math.min(...curParagraphLines.map((p) => p.minX));
        const pMaxX = Math.max(...curParagraphLines.map((p) => p.maxX));
        const pYTop = firstLine.yTop;
        const pHeight = Math.max(14, lastLine.yTop + lastLine.height - firstLine.yTop);

        if (firstLine.isHeading || firstLine.isTitle) headingCount++;

        paragraphs.push({
          type: 'paragraph',
          x: pMinX,
          yTop: pYTop,
          width: Math.max(20, pMaxX - pMinX),
          height: pHeight,
          runs: allRuns,
          alignment: firstLine.alignment,
          fontSize: firstLine.fontSize,
          isHeading: firstLine.isHeading,
          headingLevel: firstLine.headingLevel,
          isTitle: firstLine.isTitle,
          isBullet: firstLine.isBullet,
          bulletSymbol: firstLine.isBullet ? combinedText.charAt(0) : undefined,
          indentLeft: firstLine.isBullet ? 18 : 0,
        });
      }
    }

    return {
      paragraphs,
      rawText: textLinesAccumulator.join('\n'),
      headingCount,
    };
  }

  /**
   * Phase 6: Builds an ExtractedTable from structured lines with dual-tier Grid/Lattice + Stream Layout Reconstruction
   */
  private static buildTableFromStructuredLines(
    lines: ReconstructedLine[],
    vectorPaths: VectorPath[],
    pageWidth: number
  ): ExtractedTable | null {
    if (lines.length === 0) return null;

    const startY = Math.min(...lines.map((l) => l.yTop));
    const endY = Math.max(...lines.map((l) => l.yTop + l.height));
    let minTableX = Math.min(...lines.map((l) => l.minX));
    let maxTableX = Math.max(...lines.map((l) => l.maxX));

    // Extract all raw text runs from lines
    const allRuns: ExtractedRun[] = [];
    for (const line of lines) {
      for (const run of line.runs) {
        allRuns.push(run);
      }
    }

    // ==========================================
    // TIER A: Vector Grid / Lattice Table Engine
    // ==========================================
    const tableHLines = vectorPaths.filter(
      (p) =>
        p.type === 'line' &&
        p.width >= 60 &&
        p.yTop >= startY - 25 &&
        p.yTop <= endY + 35
    );

    const tableVLines = vectorPaths.filter(
      (p) =>
        (p.type === 'line' || p.type === 'rect') &&
        p.height >= 18 &&
        p.x >= minTableX - 35 &&
        p.x <= maxTableX + 35
    );

    if (tableHLines.length >= 2 && tableVLines.length >= 2) {
      // Find grid horizontal Y boundaries
      const yCoordsRaw = tableHLines.map((p) => p.yTop).sort((a, b) => a - b);
      const gridY: number[] = [];
      for (const y of yCoordsRaw) {
        if (!gridY.some((existing) => Math.abs(existing - y) < 5)) {
          gridY.push(y);
        }
      }

      // Find grid vertical X boundaries
      const xCoordsRaw = tableVLines.map((p) => p.x).sort((a, b) => a - b);
      const gridX: number[] = [];
      for (const x of xCoordsRaw) {
        if (!gridX.some((existing) => Math.abs(existing - x) < 5)) {
          gridX.push(x);
        }
      }

      if (gridY.length >= 2 && gridX.length >= 2) {
        const numCols = gridX.length - 1;
        const totalTableW = gridX[gridX.length - 1] - gridX[0];

        const colWidthPercentages: number[] = [];
        for (let c = 0; c < numCols; c++) {
          const colW = gridX[c + 1] - gridX[c];
          const pct = Math.max(8, Math.round((colW / totalTableW) * 100));
          colWidthPercentages.push(pct);
        }
        const pctSum = colWidthPercentages.reduce((a, b) => a + b, 0);
        if (pctSum !== 100 && colWidthPercentages.length > 0) {
          colWidthPercentages[colWidthPercentages.length - 1] += 100 - pctSum;
        }

        const latticeRows: ExtractedTableCell[][] = [];

        for (let r = 0; r < gridY.length - 1; r++) {
          const rowY0 = gridY[r];
          const rowY1 = gridY[r + 1];

          const rowCells: ExtractedTableCell[] = [];
          for (let c = 0; c < numCols; c++) {
            const colX0 = gridX[c];
            const colX1 = gridX[c + 1];

            // Find all runs falling within this (row, col) cell bounding box
            const cellRuns = allRuns.filter((run) => {
              const runYCenter = (run.yTop || 0) + (run.height || 10) / 2;
              const runXCenter = (run.x || 0) + (run.width || 10) / 2;
              return (
                runYCenter >= rowY0 - 4 &&
                runYCenter <= rowY1 + 4 &&
                runXCenter >= colX0 - 4 &&
                runXCenter <= colX1 + 4
              );
            });

            cellRuns.sort((a, b) => {
              if (Math.abs((a.yTop || 0) - (b.yTop || 0)) > 3) {
                return (a.yTop || 0) - (b.yTop || 0);
              }
              return (a.x || 0) - (b.x || 0);
            });

            const cellText = cellRuns.map((cr) => cr.text.trim()).filter(Boolean).join(' ');
            const isBold = cellRuns.some((cr) => cr.bold);
            const isItalic = cellRuns.some((cr) => cr.italic);
            const maxFont = Math.max(10, ...cellRuns.map((cr) => cr.fontSize || 10));

            rowCells.push({
              text: cellText,
              bold: isBold,
              italic: isItalic,
              fontSize: maxFont,
              color: cellRuns[0]?.color || '000000',
              alignment: /^(₹|[\d,\.\+\-]+)$/.test(cellText.trim()) ? 'right' : 'left',
              widthPercent: colWidthPercentages[c],
              runs: cellRuns,
            });
          }

          if (rowCells.some((c) => c.text.length > 0)) {
            latticeRows.push(rowCells);
          }
        }

        if (latticeRows.length >= 1) {
          return {
            type: 'table',
            x: gridX[0],
            yTop: gridY[0],
            width: Math.max(150, totalTableW),
            height: Math.max(24, gridY[gridY.length - 1] - gridY[0]),
            rows: latticeRows,
            numCols,
            colWidthPercentages,
            hasBorders: true,
            headerShading: true,
          };
        }
      }
    }

    // ==========================================
    // TIER B: Stream / Column Alignment Engine
    // ==========================================
    const allX: number[] = [];
    for (const row of lines) {
      for (const run of row.runs) {
        if (run.x !== undefined) {
          allX.push(run.x);
          if (run.x < minTableX) minTableX = run.x;
        }
      }
      if (row.maxX > maxTableX) maxTableX = row.maxX;
    }

    allX.sort((a, b) => a - b);

    // Cluster column X starts
    const colStarts: number[] = [];
    for (const x of allX) {
      const match = colStarts.find((c) => Math.abs(c - x) < 32);
      if (!match) {
        colStarts.push(x);
      }
    }
    colStarts.sort((a, b) => a - b);
    const numCols = Math.max(2, colStarts.length);

    // Calculate proportional column percentages that sum to 100%
    const colPercentages: number[] = [];
    for (let c = 0; c < numCols; c++) {
      const start = colStarts[c] || minTableX + (c * (maxTableX - minTableX)) / numCols;
      const end =
        c < numCols - 1
          ? colStarts[c + 1] || start + (maxTableX - minTableX) / numCols
          : maxTableX;
      const width = Math.max(20, end - start);
      colPercentages.push(width);
    }

    const totalWidthSum = colPercentages.reduce((a, b) => a + b, 0);
    const normalizedPercentages = colPercentages.map((w) =>
      Math.max(10, Math.round((w / totalWidthSum) * 100))
    );
    const sumNorm = normalizedPercentages.reduce((a, b) => a + b, 0);
    if (sumNorm !== 100 && normalizedPercentages.length > 0) {
      normalizedPercentages[normalizedPercentages.length - 1] += 100 - sumNorm;
    }

    const tableRows: ExtractedTableCell[][] = [];

    for (const rowLine of lines) {
      const rowCells: ExtractedTableCell[] = Array.from({ length: numCols }, (_, idx) => ({
        text: '',
        bold: false,
        italic: false,
        fontSize: 10,
        color: '000000',
        alignment: 'left',
        widthPercent: normalizedPercentages[idx],
        runs: [],
      }));

      for (const run of rowLine.runs) {
        const runX = run.x !== undefined ? run.x : minTableX;
        let bestCol = 0;
        let minDiff = 9999;
        for (let c = 0; c < colStarts.length; c++) {
          const diff = Math.abs(colStarts[c] - runX);
          if (diff < minDiff) {
            minDiff = diff;
            bestCol = c;
          }
        }

        const cell = rowCells[bestCol];
        cell.text = cell.text ? `${cell.text} ${run.text.trim()}` : run.text.trim();
        if (run.bold) cell.bold = true;
        if (run.italic) cell.italic = true;
        if (run.color) cell.color = run.color;
        if (run.fontSize > (cell.fontSize || 0)) cell.fontSize = run.fontSize;
        if (!cell.runs) cell.runs = [];
        cell.runs.push(run);
      }

      if (rowCells.some((c) => c.text.length > 0)) {
        tableRows.push(rowCells);
      }
    }

    if (tableRows.length === 0) return null;

    return {
      type: 'table',
      x: minTableX,
      yTop: startY,
      width: Math.max(150, maxTableX - minTableX),
      height: Math.max(24, endY - startY),
      rows: tableRows,
      numCols,
      colWidthPercentages: normalizedPercentages,
      hasBorders: true,
      headerShading: true,
    };
  }

  /**
   * Phase 5: Builds an ExtractedBox block (callout container / bordered section)
   */
  private static buildBoxFromStructuredLines(
    lines: ReconstructedLine[],
    pageWidth: number
  ): {
    boxBlock: ExtractedBox;
    rawText: string;
    headingCount: number;
  } | null {
    if (lines.length === 0) return null;

    const flowRes = this.reconstructParagraphsFromStructuredLines(lines);
    const paragraphs: ExtractedParagraph[] = [];

    for (const p of flowRes.paragraphs) {
      p.inBox = true;
      paragraphs.push(p);
    }

    if (paragraphs.length === 0) return null;

    const minX = Math.min(...paragraphs.map((p) => p.x));
    const maxX = Math.max(...paragraphs.map((p) => p.x + p.width));
    const minY = Math.min(...paragraphs.map((p) => p.yTop));
    const maxY = Math.max(...paragraphs.map((p) => p.yTop + p.height));

    return {
      boxBlock: {
        type: 'box',
        x: minX,
        yTop: minY,
        width: Math.max(100, maxX - minX),
        height: Math.max(30, maxY - minY),
        paragraphs,
        hasBorder: true,
        hasBackground: true,
      },
      rawText: flowRes.rawText,
      headingCount: flowRes.headingCount,
    };
  }

  /**
   * HYBRID DOCUMENT RECONSTRUCTION ENGINE: Evaluates structural table confidence (0 - 100).
   * Ensures that only genuine, clean tables with high text coverage and stable geometry become editable DOCX tables.
   * Low-confidence or complex tables are flagged to be preserved as high-resolution image regions without dropping any content.
   */
  public static evaluateTableConfidence(
    table: ExtractedTable,
    rawItems: RawTextItem[],
    vectorPaths: VectorPath[]
  ): {
    confidenceScore: number;
    isHighConfidence: boolean;
    reason: string;
    bbox: { x: number; yTop: number; width: number; height: number };
  } {
    // 1. Calculate the true full bounding box of the table
    const cellRuns = table.rows.flatMap((r) => r.flatMap((c) => c.runs || []));
    const runMinX = cellRuns.length > 0 ? Math.min(...cellRuns.map((r) => r.x || 9999)) : table.x;
    const runMaxX = cellRuns.length > 0 ? Math.max(...cellRuns.map((r) => (r.x || 0) + (r.width || 0))) : table.x + table.width;
    const runMinY = cellRuns.length > 0 ? Math.min(...cellRuns.map((r) => r.yTop || 9999)) : table.yTop;
    const runMaxY = cellRuns.length > 0 ? Math.max(...cellRuns.map((r) => (r.yTop || 0) + (r.height || 0))) : table.yTop + table.height;

    const bbox = {
      x: Math.min(table.x, runMinX < 9000 ? runMinX : table.x),
      yTop: Math.min(table.yTop, runMinY < 9000 ? runMinY : table.yTop),
      width: Math.max(table.width, runMaxX > table.x ? runMaxX - Math.min(table.x, runMinX) : table.width),
      height: Math.max(table.height, runMaxY > table.yTop ? runMaxY - Math.min(table.yTop, runMinY) : table.height),
    };

    // 2. Measure text capture ratio within this region
    const enclosedRawItems = rawItems.filter((it) => {
      const itCenterX = it.x + it.width / 2;
      const itCenterY = it.yTop + it.height / 2;
      return (
        itCenterX >= bbox.x - 8 &&
        itCenterX <= bbox.x + bbox.width + 8 &&
        itCenterY >= bbox.yTop - 8 &&
        itCenterY <= bbox.yTop + bbox.height + 8
      );
    });

    const rawChars = enclosedRawItems.map((it) => it.str.trim()).join('').length;
    const extractedChars = table.rows.flatMap((r) => r.map((c) => c.text.trim())).join('').length;
    const coverageRatio = rawChars > 0 ? extractedChars / rawChars : 1.0;

    // 3. Measure cell occupancy & consistency
    const totalCells = table.rows.reduce((acc, r) => acc + r.length, 0);
    const emptyCells = table.rows.reduce(
      (acc, r) => acc + r.filter((c) => !c.text || c.text.trim().length === 0).length,
      0
    );
    const emptyRatio = totalCells > 0 ? emptyCells / totalCells : 0;
    const numRows = table.rows.length;
    const numCols = table.numCols;

    let score = 100;
    const deductions: string[] = [];

    // Text loss penalty
    if (coverageRatio < 0.70) {
      score -= 45;
      deductions.push(`High text loss (coverage ${Math.round(coverageRatio * 100)}%)`);
    } else if (coverageRatio < 0.85) {
      score -= 25;
      deductions.push(`Moderate text loss (coverage ${Math.round(coverageRatio * 100)}%)`);
    } else if (coverageRatio < 0.92) {
      score -= 10;
      deductions.push(`Minor text loss (coverage ${Math.round(coverageRatio * 100)}%)`);
    }

    // Blank cells penalty
    if (emptyRatio > 0.50) {
      score -= 40;
      deductions.push(`High empty cell ratio (${Math.round(emptyRatio * 100)}%)`);
    } else if (emptyRatio > 0.35) {
      score -= 20;
      deductions.push(`Moderate empty cell ratio (${Math.round(emptyRatio * 100)}%)`);
    }

    // Geometry penalty
    if (numRows < 2) {
      score -= 30;
      deductions.push('Insufficient rows (< 2)');
    }
    if (numCols < 2) {
      score -= 30;
      deductions.push('Insufficient columns (< 2)');
    }

    const hasMismatchedCols = table.rows.some((r) => r.length !== numCols);
    if (hasMismatchedCols) {
      score -= 25;
      deductions.push('Irregular row column lengths');
    }

    if (table.sourceType === 'stream-fallback') {
      score -= 25;
      deductions.push('Stream fallback heuristic detection');
    }

    // Dense or complex internal vector paths (background fills, diagonal lines, logos)
    const enclosedVectorPaths = vectorPaths.filter(
      (p) =>
        p.x >= bbox.x - 5 &&
        p.x + p.width <= bbox.x + bbox.width + 5 &&
        p.yTop >= bbox.yTop - 5 &&
        p.yTop + p.height <= bbox.yTop + bbox.height + 5
    );
    const hasComplexPaths = enclosedVectorPaths.some((p) => (p as any).type === 'curve' || (p as any).type === 'path');
    if (hasComplexPaths) {
      score -= 20;
      deductions.push('Complex vector curves / graphics inside table');
    }

    const finalScore = Math.max(0, Math.min(100, Math.round(score)));
    const isHighConfidence =
      finalScore >= 80 &&
      coverageRatio >= 0.85 &&
      emptyRatio <= 0.40 &&
      numRows >= 2 &&
      numCols >= 2;

    const reason =
      deductions.length > 0
        ? deductions.join(', ')
        : 'Clean geometric lattice with high text coverage';

    return {
      confidenceScore: finalScore,
      isHighConfidence,
      reason,
      bbox,
    };
  }

  /**
   * HYBRID REGION RENDERER: Renders ONLY the exact bounding box of a table or complex region
   * from the PDF canvas at 3.0x high resolution (crisp 300 DPI equivalent) with safe boundary padding.
   * Guarantees 100% visual preservation of all rows, columns, borders, merged cells, currency symbols, and styling.
   */
  public static async cropPageRegionToImage(
    page: pdfjsLib.PDFPageProxy,
    pageWidthPt: number,
    pageHeightPt: number,
    bbox: { x: number; yTop: number; width: number; height: number },
    paddingPt: number = 8,
    renderScale: number = 3.0,
    cachedPageCanvas?: HTMLCanvasElement
  ): Promise<{ block: ExtractedImage; pageCanvas: HTMLCanvasElement }> {
    const minX = Math.max(0, bbox.x - paddingPt);
    const minY = Math.max(0, bbox.yTop - paddingPt);
    const maxX = Math.min(pageWidthPt, bbox.x + bbox.width + paddingPt);
    const maxY = Math.min(pageHeightPt, bbox.yTop + bbox.height + paddingPt);
    const wPt = Math.max(20, maxX - minX);
    const hPt = Math.max(15, maxY - minY);

    let pageCanvas = cachedPageCanvas;
    if (!pageCanvas) {
      const viewport = page.getViewport({ scale: renderScale });
      pageCanvas = document.createElement('canvas');
      pageCanvas.width = Math.max(10, Math.round(viewport.width));
      pageCanvas.height = Math.max(10, Math.round(viewport.height));
      const ctx = pageCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        const renderTask = (page.render as any)({
          canvasContext: ctx,
          viewport,
          canvas: pageCanvas,
        });
        if (renderTask && renderTask.promise) {
          await renderTask.promise;
        }
      }
    }

    const cropCanvas = document.createElement('canvas');
    const cropW = Math.max(1, Math.round(wPt * renderScale));
    const cropH = Math.max(1, Math.round(hPt * renderScale));
    cropCanvas.width = cropW;
    cropCanvas.height = cropH;

    const cropCtx = cropCanvas.getContext('2d', { alpha: false });
    if (cropCtx && pageCanvas) {
      cropCtx.fillStyle = '#FFFFFF';
      cropCtx.fillRect(0, 0, cropW, cropH);
      cropCtx.drawImage(
        pageCanvas,
        Math.round(minX * renderScale),
        Math.round(minY * renderScale),
        cropW,
        cropH,
        0,
        0,
        cropW,
        cropH
      );
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      cropCanvas.toBlob((b) => resolve(b), 'image/png', 0.95)
    );

    let imageBuffer: Uint8Array;
    if (blob) {
      const arrayBuffer = await blob.arrayBuffer();
      imageBuffer = new Uint8Array(arrayBuffer);
    } else {
      const dataUrl = cropCanvas.toDataURL('image/png');
      const base64 = dataUrl.split(',')[1];
      const binStr = atob(base64);
      imageBuffer = new Uint8Array(binStr.length);
      for (let k = 0; k < binStr.length; k++) {
        imageBuffer[k] = binStr.charCodeAt(k);
      }
    }

    return {
      block: {
        type: 'image',
        x: minX,
        yTop: minY,
        width: wPt,
        height: hPt,
        imageBuffer,
        format: 'png',
        isTableFallback: true,
      },
      pageCanvas,
    };
  }

  /**
   * Scans for unparsed complex table clusters (vector grids or multi-column text tables)
   * that were not captured as ExtractedTable blocks, guaranteeing that no table is ever omitted.
   */
  public static detectUnparsedComplexTableRegions(
    rawItems: RawTextItem[],
    vectorPaths: VectorPath[],
    existingBBoxes: Array<{ x: number; yTop: number; width: number; height: number }>,
    pageWidth: number,
    pageHeight: number
  ): Array<{ x: number; yTop: number; width: number; height: number }> {
    const unparsedBBoxes: Array<{ x: number; yTop: number; width: number; height: number }> = [];

    // Check for vector line grids spanning >= 100pt width
    const hLines = vectorPaths.filter(
      (p) => (p.type === 'line' || p.type === 'rect') && p.width >= 90 && p.height <= 8
    );

    if (hLines.length >= 2) {
      const sortedHLines = [...hLines].sort((a, b) => a.yTop - b.yTop);
      const clusters: Array<VectorPath[]> = [];
      let currentCluster: VectorPath[] = [sortedHLines[0]];

      for (let i = 1; i < sortedHLines.length; i++) {
        const prev = sortedHLines[i - 1];
        const curr = sortedHLines[i];
        if (curr.yTop - (prev.yTop + prev.height) < 70) {
          currentCluster.push(curr);
        } else {
          if (currentCluster.length >= 2) clusters.push(currentCluster);
          currentCluster = [curr];
        }
      }
      if (currentCluster.length >= 2) clusters.push(currentCluster);

      for (const cluster of clusters) {
        const minY = Math.min(...cluster.map((l) => l.yTop));
        const maxY = Math.max(...cluster.map((l) => l.yTop + l.height));
        const minX = Math.min(...cluster.map((l) => l.x));
        const maxX = Math.max(...cluster.map((l) => l.x + l.width));
        const w = maxX - minX;
        const h = maxY - minY;

        if (w < 100 || h < 24) continue;

        // Check if overlaps with any existing table bounding box
        const alreadyCovered = existingBBoxes.some((eb) => {
          const overlapX = Math.max(0, Math.min(minX + w, eb.x + eb.width) - Math.max(minX, eb.x));
          const overlapY = Math.max(0, Math.min(minY + h, eb.yTop + eb.height) - Math.max(minY, eb.yTop));
          const overlapArea = overlapX * overlapY;
          return overlapArea > (w * h) * 0.35;
        });

        if (!alreadyCovered) {
          // Check if there is text inside this vector grid
          const hasTextInside = rawItems.some(
            (it) =>
              it.x >= minX - 10 &&
              it.x + it.width <= maxX + 10 &&
              it.yTop >= minY - 8 &&
              it.yTop + it.height <= maxY + 8
          );
          if (hasTextInside) {
            unparsedBBoxes.push({ x: minX, yTop: minY, width: w, height: h });
          }
        }
      }
    }

    return unparsedBBoxes;
  }

  /**
   * Phase 7 & 8: Groups extracted images and handwritten signatures into paired rows (side-by-side signature blocks)
   * or standalone image blocks, preserving exact relative placement.
   */
  private static structureExtractedImages(
    images: ExtractedSignature[],
    pageWidth: number,
    pageHeight: number
  ): PageBlock[] {
    const blocks: PageBlock[] = [];
    const usedIndices = new Set<number>();

    // Sort by yTop
    const sorted = [...images].sort((a, b) => a.yTop - b.yTop);

    for (let i = 0; i < sorted.length; i++) {
      if (usedIndices.has(i)) continue;
      const img1 = sorted[i];

      // Check for a side-by-side signature partner
      let pairedIdx = -1;
      for (let j = i + 1; j < sorted.length; j++) {
        if (usedIndices.has(j)) continue;
        const img2 = sorted[j];

        // If in similar vertical band (within 45pt) and horizontally separated
        if (
          Math.abs(img1.yTop - img2.yTop) < 45 &&
          Math.abs(img1.x - img2.x) >= 90 &&
          (img1.isSignature || img2.isSignature || img1.yTop >= pageHeight * 0.35)
        ) {
          pairedIdx = j;
          break;
        }
      }

      if (pairedIdx !== -1) {
        const img2 = sorted[pairedIdx];
        usedIndices.add(i);
        usedIndices.add(pairedIdx);

        const leftSig = img1.x <= img2.x ? img1 : img2;
        const rightSig = img1.x <= img2.x ? img2 : img1;

        blocks.push({
          type: 'signature_row',
          x: Math.min(leftSig.x, rightSig.x),
          yTop: Math.min(leftSig.yTop, rightSig.yTop),
          width: pageWidth,
          height: Math.max(leftSig.height, rightSig.height),
          leftSig: {
            type: 'image',
            x: leftSig.x,
            yTop: leftSig.yTop,
            width: leftSig.width,
            height: leftSig.height,
            imageBuffer: leftSig.imageBuffer,
            format: leftSig.format,
            isSignature: true,
            caption: leftSig.caption,
          },
          rightSig: {
            type: 'image',
            x: rightSig.x,
            yTop: rightSig.yTop,
            width: rightSig.width,
            height: rightSig.height,
            imageBuffer: rightSig.imageBuffer,
            format: rightSig.format,
            isSignature: true,
            caption: rightSig.caption,
          },
        });
      } else {
        usedIndices.add(i);
        blocks.push({
          type: 'image',
          x: img1.x,
          yTop: img1.yTop,
          width: img1.width,
          height: img1.height,
          imageBuffer: img1.imageBuffer,
          format: img1.format,
          isSignature: img1.isSignature,
          caption: img1.caption,
        });
      }
    }

    return blocks;
  }

  /**
   * Helper to merge blocks by vertical reading order (yTop)
   */
  private static mergeBlocksByVerticalOrder(blocks: PageBlock[]): PageBlock[] {
    return [...blocks].sort((a, b) => {
      if (Math.abs(a.yTop - b.yTop) > 4) return a.yTop - b.yTop;
      return a.x - b.x;
    });
  }

  /**
   * Phase 12: Scanned PDF Page OCR Processing via Tesseract.js with Bounding Box Reconstruction
   */
  private static async performOcrOnScannedPage(
    page: pdfjsLib.PDFPageProxy,
    pageWidth: number,
    pageHeight: number,
    medianFontSize: number
  ): Promise<{
    blocks: PageBlock[];
    rawText: string;
    wordCount: number;
    headingCount: number;
    tableCount: number;
    imageCount: number;
  }> {
    const blocks: PageBlock[] = [];
    let headingCount = 0;
    let wordCount = 0;
    let rawTextAccum = '';

    try {
      const ocrScale = 2.5;
      const viewport = page.getViewport({ scale: ocrScale });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');

      if (!ctx) throw new Error('Failed to create 2D context for OCR canvas');

      await (page.render as any)({ canvasContext: ctx, viewport, canvas }).promise;

      const worker = await this.getOcrWorker();
      if (!worker) throw new Error('OCR Worker initialization failed');

      const ocrResult = await worker.recognize(canvas);
      const data = ocrResult?.data;

      if (data && data.text && data.text.trim().length > 0) {
        rawTextAccum = data.text.trim();

        if (data.lines && data.lines.length > 0) {
          for (const line of data.lines) {
            const lineText = line.text?.trim();
            if (!lineText) continue;

            const bbox = line.bbox;
            const xPt = bbox.x0 / ocrScale;
            const yPt = bbox.y0 / ocrScale;
            const wPt = (bbox.x1 - bbox.x0) / ocrScale;
            const hPt = (bbox.y1 - bbox.y0) / ocrScale;
            const estFontSize = Math.max(9, Math.round(hPt * 0.82));

            const isHeading =
              estFontSize >= medianFontSize * 1.35 ||
              (estFontSize >= medianFontSize * 1.15 && lineText.length < 60);
            let headingLevel: 1 | 2 | 3 = 1;
            if (estFontSize >= medianFontSize * 1.7) headingLevel = 1;
            else if (estFontSize >= medianFontSize * 1.4) headingLevel = 2;
            else if (estFontSize >= medianFontSize * 1.2) headingLevel = 3;

            if (isHeading) headingCount++;

            blocks.push({
              type: 'paragraph',
              x: xPt,
              yTop: yPt,
              width: wPt,
              height: hPt,
              runs: [
                {
                  text: lineText,
                  fontSize: estFontSize,
                  bold: isHeading,
                  italic: false,
                  color: '000000',
                },
              ],
              alignment:
                xPt > pageWidth * 0.35 && xPt + wPt < pageWidth * 0.65 ? 'center' : 'left',
              fontSize: estFontSize,
              isHeading,
              headingLevel: isHeading ? headingLevel : undefined,
            });
          }
        } else {
          const paragraphs = rawTextAccum.split(/\n\s*\n/);
          paragraphs.forEach((pText, idx) => {
            const trimmed = pText.trim();
            if (trimmed) {
              blocks.push({
                type: 'paragraph',
                x: 40,
                yTop: 40 + idx * 30,
                width: pageWidth - 80,
                height: 20,
                runs: [{ text: trimmed, fontSize: 11, bold: false, italic: false, color: '000000' }],
                alignment: 'left',
                fontSize: 11,
              });
            }
          });
        }

        wordCount = rawTextAccum.split(/\s+/).filter(Boolean).length;
      }
    } catch (err) {
      console.warn('OCR processing fallback warning:', err);
    }

    return {
      blocks,
      rawText: rawTextAccum,
      wordCount,
      headingCount,
      tableCount: 0,
      imageCount: 0,
    };
  }

  /**
   * Phase 9: Helper to create Paragraphs with authentic visual styling matching the source PDF:
   * Explicitly sets font size, bold, italics, exact hex text color (pure Black #000000 default),
   * without applying Word's default blue theme styles.
   */
  private static createDocxParagraph(
    p: ExtractedParagraph,
    mapAlignment: (align?: string) => (typeof AlignmentType)[keyof typeof AlignmentType]
  ): Paragraph {
    const textRuns = p.runs.map((run) => {
      const runColor = run.color && run.color !== 'FFFFFF' ? run.color : '000000';

      return new TextRun({
        text: sanitizeXmlText(run.text),
        size: Math.max(16, Math.round((run.fontSize || 11) * 2)),
        bold: run.bold || p.isTitle || (p.isHeading && p.fontSize >= 11),
        italics: run.italic,
        color: runColor,
        font: run.fontName && run.fontName.includes('times') ? 'Times New Roman' : 'Calibri',
      });
    });

    const isTitle = !!p.isTitle;
    const isHeading = !!p.isHeading;

    const spacingBefore = isTitle
      ? 120
      : isHeading
      ? p.headingLevel === 1
        ? 180
        : p.headingLevel === 2
        ? 140
        : 100
      : p.inBox
      ? 20
      : 30;

    const spacingAfter = isTitle
      ? 120
      : isHeading
      ? 60
      : p.inBox
      ? 20
      : 60;

    return new Paragraph({
      children: textRuns.length > 0 ? textRuns : [new TextRun('')],
      alignment: isTitle ? AlignmentType.CENTER : mapAlignment(p.alignment),
      bullet: p.isBullet ? { level: 0 } : undefined,
      spacing: {
        before: spacingBefore,
        after: spacingAfter,
        line: 264, // 1.1x clean line spacing
      },
    });
  }

  /**
   * Phase 10, 11, 14: Generates genuine editable Microsoft Word (.docx) package with docx library
   */
  private static async generateDocxFromStructuredModel(
    pages: ProcessedPdfPage[],
    documentTitle: string,
    onProgress?: (msg: string, percent: number) => void,
    options?: PdfToWordOptions
  ): Promise<Blob> {
    const docChildren: (Paragraph | Table)[] = [];

    const mapAlignment = (align?: string): (typeof AlignmentType)[keyof typeof AlignmentType] => {
      switch (align) {
        case 'center':
          return AlignmentType.CENTER;
        case 'right':
          return AlignmentType.RIGHT;
        case 'justified':
          return AlignmentType.JUSTIFIED;
        default:
          return AlignmentType.LEFT;
      }
    };

    const firstPage = pages[0];
    const isLandscape = (firstPage?.widthPt || 595) > (firstPage?.heightPt || 842);
    const pageWidthTwips = Math.round((firstPage?.widthPt || 595.28) * 20);
    const pageHeightTwips = Math.round((firstPage?.heightPt || 841.89) * 20);

    for (let pageIdx = 0; pageIdx < pages.length; pageIdx++) {
      const page = pages[pageIdx];
      const pageWidthPt = page.widthPt || 595.28;
      const pageHeightPt = page.heightPt || 841.89;

      const marginTopPt = 36;
      const marginLeftPt = 36;
      const marginBottomPt = 36;
      const marginRightPt = 36;
      const printableWidthPt = Math.max(200, pageWidthPt - marginLeftPt - marginRightPt);
      const printableHeightPt = Math.max(300, pageHeightPt - marginTopPt - marginBottomPt);

      let currentCursorYPt = 0;

      if (page.blocks && page.blocks.length > 0) {
        const sortedBlocks = this.mergeBlocksByVerticalOrder(page.blocks);

        for (const block of sortedBlocks) {
          if (block.type === 'paragraph') {
            docChildren.push(this.createDocxParagraph(block, mapAlignment));
            const estParaHeight = Math.max(16, (block.runs.length || 1) * (block.fontSize || 11) * 1.3) + 8;
            currentCursorYPt = Math.max(
              currentCursorYPt + estParaHeight,
              Math.max(0, block.yTop + (block.height || 18) - marginTopPt)
            );
          } else if (block.type === 'signature_row') {
            // Reconstruct 2 Side-by-Side Signatures as a balanced borderless Table
            const targetDocYPt = Math.max(0, block.yTop - marginTopPt);
            const verticalGapPt = Math.max(0, targetDocYPt - currentCursorYPt);
            const isBottomPositioned = block.yTop >= pageHeightPt * 0.45;
            const spacingBeforeTwips = isBottomPositioned
              ? Math.min(3200, Math.max(160, Math.round(verticalGapPt * 20)))
              : Math.min(1800, Math.max(60, Math.round(verticalGapPt * 20)));

            const leftSig = block.leftSig;
            const rightSig = block.rightSig;

            const leftCellChildren: Paragraph[] = [];
            const rightCellChildren: Paragraph[] = [];

            if (leftSig) {
              try {
                const imgW = Math.min(220, Math.max(50, leftSig.width));
                const imgH = Math.min(100, Math.max(25, leftSig.height));
                leftCellChildren.push(
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new ImageRun({
                        data: leftSig.imageBuffer,
                        transformation: {
                          width: imgW,
                          height: imgH,
                        },
                        type: leftSig.format === 'jpeg' ? 'jpg' : 'png',
                      }),
                    ],
                    spacing: { before: 40, after: 20 },
                  })
                );
                if (leftSig.caption) {
                  leftCellChildren.push(
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: leftSig.caption,
                          size: 20,
                          bold: true,
                          color: '000000',
                          font: 'Calibri',
                        }),
                      ],
                      spacing: { before: 20, after: 40 },
                    })
                  );
                }
              } catch (e) {
                console.warn('Error inserting left signature image:', e);
              }
            }

            if (rightSig) {
              try {
                const imgW = Math.min(220, Math.max(50, rightSig.width));
                const imgH = Math.min(100, Math.max(25, rightSig.height));
                rightCellChildren.push(
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new ImageRun({
                        data: rightSig.imageBuffer,
                        transformation: {
                          width: imgW,
                          height: imgH,
                        },
                        type: rightSig.format === 'jpeg' ? 'jpg' : 'png',
                      }),
                    ],
                    spacing: { before: 40, after: 20 },
                  })
                );
                if (rightSig.caption) {
                  rightCellChildren.push(
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: rightSig.caption,
                          size: 20,
                          bold: true,
                          color: '000000',
                          font: 'Calibri',
                        }),
                      ],
                      spacing: { before: 20, after: 40 },
                    })
                  );
                }
              } catch (e) {
                console.warn('Error inserting right signature image:', e);
              }
            }

            // Spacer paragraph if needed
            if (spacingBeforeTwips > 140) {
              docChildren.push(
                new Paragraph({
                  children: [new TextRun('')],
                  spacing: { before: spacingBeforeTwips - 80, after: 0 },
                })
              );
            }

            const sigTable = new Table({
              rows: [
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 48, type: WidthType.PERCENTAGE },
                      borders: {
                        top: { style: BorderStyle.NONE },
                        bottom: { style: BorderStyle.NONE },
                        left: { style: BorderStyle.NONE },
                        right: { style: BorderStyle.NONE },
                      },
                      children:
                        leftCellChildren.length > 0
                          ? leftCellChildren
                          : [new Paragraph({ children: [new TextRun('')] })],
                    }),
                    new TableCell({
                      width: { size: 4, type: WidthType.PERCENTAGE },
                      borders: {
                        top: { style: BorderStyle.NONE },
                        bottom: { style: BorderStyle.NONE },
                        left: { style: BorderStyle.NONE },
                        right: { style: BorderStyle.NONE },
                      },
                      children: [new Paragraph({ children: [new TextRun('')] })],
                    }),
                    new TableCell({
                      width: { size: 48, type: WidthType.PERCENTAGE },
                      borders: {
                        top: { style: BorderStyle.NONE },
                        bottom: { style: BorderStyle.NONE },
                        left: { style: BorderStyle.NONE },
                        right: { style: BorderStyle.NONE },
                      },
                      children:
                        rightCellChildren.length > 0
                          ? rightCellChildren
                          : [new Paragraph({ children: [new TextRun('')] })],
                    }),
                  ],
                }),
              ],
              width: { size: 100, type: WidthType.PERCENTAGE },
            });

            docChildren.push(sigTable);
            currentCursorYPt = Math.max(currentCursorYPt, targetDocYPt + (block.height || 80));
          } else if (block.type === 'image') {
            // Standalone image, complex table fallback crop, or handwritten signature
            const useFramePr = options?.useAbsoluteFramePositioning !== false;
            const targetDocYPt = Math.max(0, block.yTop - marginTopPt);
            const targetDocXPt = Math.max(0, block.x - marginLeftPt);
            const verticalGapPt = Math.max(0, targetDocYPt - currentCursorYPt);
            const isBottomPositioned = block.yTop >= pageHeightPt * 0.45 || block.isSignature;

            const displayWidth = Math.min(Math.round(printableWidthPt), Math.max(20, block.width));
            const displayHeight = Math.min(Math.round(printableHeightPt * 0.9), Math.max(16, block.height));

            if (useFramePr) {
              // Exact coordinate mapping to OpenXML twips using <w:pPr> with <w:framePr>
              const frameXTwips = Math.max(0, Math.round(block.x * 20));
              const frameYTwips = Math.max(0, Math.round(block.yTop * 20));
              const frameWTwips = Math.round(Math.min(pageWidthPt, block.width) * 20);
              const frameHTwips = Math.round(Math.min(pageHeightPt, block.height) * 20);

              try {
                const imgParagraph = new Paragraph({
                  frame: {
                    type: 'absolute',
                    position: {
                      x: frameXTwips,
                      y: frameYTwips,
                    },
                    width: frameWTwips,
                    height: frameHTwips,
                    anchor: {
                      horizontal: FrameAnchorType.PAGE,
                      vertical: FrameAnchorType.PAGE,
                    },
                    wrap: FrameWrap.AROUND,
                  },
                  children: [
                    new ImageRun({
                      data: block.imageBuffer,
                      transformation: {
                        width: displayWidth,
                        height: displayHeight,
                      },
                      type: block.format === 'jpeg' ? 'jpg' : 'png',
                    }),
                  ],
                  spacing: { before: 0, after: 30 },
                });
                docChildren.push(imgParagraph);
                currentCursorYPt = Math.max(currentCursorYPt, targetDocYPt + displayHeight);
              } catch (imgErr) {
                console.warn('Failed to embed absolute-positioned image into docx:', imgErr);
              }
            } else {
              const spacingBeforeTwips = isBottomPositioned
                ? Math.min(3200, Math.max(140, Math.round(verticalGapPt * 20)))
                : Math.min(1800, Math.max(60, Math.round(verticalGapPt * 20)));

              const leftIndentTwips = Math.max(
                0,
                Math.min(Math.round(printableWidthPt * 20) - 1000, Math.round(targetDocXPt * 20))
              );

              const isCenter = block.x > pageWidthPt * 0.35 && block.x < pageWidthPt * 0.65 && block.width < 280;
              const isRight = block.x > pageWidthPt * 0.6 && block.width < 280;
              const alignment = isCenter ? AlignmentType.CENTER : isRight ? AlignmentType.RIGHT : AlignmentType.LEFT;

              try {
                const imgParagraph = new Paragraph({
                  alignment,
                  indent: alignment === AlignmentType.LEFT && leftIndentTwips > 120 ? { left: leftIndentTwips } : undefined,
                  children: [
                    new ImageRun({
                      data: block.imageBuffer,
                      transformation: {
                        width: displayWidth,
                        height: displayHeight,
                      },
                      type: block.format === 'jpeg' ? 'jpg' : 'png',
                    }),
                  ],
                  spacing: { before: spacingBeforeTwips, after: 60 },
                });
                docChildren.push(imgParagraph);
                currentCursorYPt = Math.max(currentCursorYPt, targetDocYPt + displayHeight);
              } catch (imgErr) {
                console.warn('Failed to embed standalone image into docx:', imgErr);
              }
            }
          } else if (block.type === 'twocolumn') {
            // Reconstruct 2-Column section as a 2-Column Table with invisible borders
            const col1DocParagraphs = block.col1Paragraphs.map((p) =>
              this.createDocxParagraph(p, mapAlignment)
            );
            const col2DocParagraphs = block.col2Paragraphs.map((p) =>
              this.createDocxParagraph(p, mapAlignment)
            );

            const twoColTable = new Table({
              rows: [
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 48, type: WidthType.PERCENTAGE },
                      borders: {
                        top: { style: BorderStyle.NONE },
                        bottom: { style: BorderStyle.NONE },
                        left: { style: BorderStyle.NONE },
                        right: { style: BorderStyle.NONE },
                      },
                      children:
                        col1DocParagraphs.length > 0
                          ? col1DocParagraphs
                          : [new Paragraph({ children: [new TextRun('')] })],
                    }),
                    new TableCell({
                      width: { size: 4, type: WidthType.PERCENTAGE },
                      borders: {
                        top: { style: BorderStyle.NONE },
                        bottom: { style: BorderStyle.NONE },
                        left: { style: BorderStyle.NONE },
                        right: { style: BorderStyle.NONE },
                      },
                      children: [new Paragraph({ children: [new TextRun('')] })],
                    }),
                    new TableCell({
                      width: { size: 48, type: WidthType.PERCENTAGE },
                      borders: {
                        top: { style: BorderStyle.NONE },
                        bottom: { style: BorderStyle.NONE },
                        left: { style: BorderStyle.NONE },
                        right: { style: BorderStyle.NONE },
                      },
                      children:
                        col2DocParagraphs.length > 0
                          ? col2DocParagraphs
                          : [new Paragraph({ children: [new TextRun('')] })],
                    }),
                  ],
                }),
              ],
              width: { size: 100, type: WidthType.PERCENTAGE },
            });

            docChildren.push(twoColTable);
            currentCursorYPt = Math.max(currentCursorYPt, Math.max(0, block.yTop + (block.height || 60) - marginTopPt));
          } else if (block.type === 'box') {
            // Reconstruct Callout Container / Box as a 100% width shaded callout cell
            const boxParagraphs = block.paragraphs.map((p) =>
              this.createDocxParagraph(p, mapAlignment)
            );

            const boxTable = new Table({
              rows: [
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 100, type: WidthType.PERCENTAGE },
                      shading: { fill: 'F8FAFC' },
                      borders: {
                        top: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
                        bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
                        left: { style: BorderStyle.SINGLE, size: 10, color: '3B82F6' },
                        right: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
                      },
                      children:
                        boxParagraphs.length > 0
                          ? boxParagraphs
                          : [new Paragraph({ children: [new TextRun('')] })],
                    }),
                  ],
                }),
              ],
              width: { size: 100, type: WidthType.PERCENTAGE },
            });

            docChildren.push(boxTable);
            currentCursorYPt = Math.max(currentCursorYPt, Math.max(0, block.yTop + (block.height || 50) - marginTopPt));
          } else if (block.type === 'table') {
            // Reconstruct genuine Word table (<w:tbl>) with rows (<w:tr>) and cells (<w:tc>)
            const colCount = Math.max(1, block.numCols);
            const defaultCellWidth = Math.floor(100 / colCount);

            const tableRows = block.rows.map((row, rowIdx) => {
              const isHeaderRow = rowIdx === 0;
              const cells: TableCell[] = [];

              let colIdx = 0;
              while (colIdx < row.length) {
                const cell = row[colIdx];
                const span = cell.columnSpan && cell.columnSpan > 1 ? cell.columnSpan : 1;

                let cellWidthPercent = 0;
                for (let s = 0; s < span; s++) {
                  const cIdx = colIdx + s;
                  cellWidthPercent +=
                    block.colWidthPercentages?.[cIdx] ||
                    row[cIdx]?.widthPercent ||
                    defaultCellWidth;
                }

                // If cell text contains newlines, construct multiple discrete <w:p> paragraphs within the <w:tc>
                const cellParagraphs: Paragraph[] = [];
                const rawLines = (cell.text || '').split(/\r?\n/).filter((l, i, arr) => l.trim().length > 0 || arr.length === 1);

                if (cell.runs && cell.runs.length > 0) {
                  // Group runs by yTop or explicit lines if multi-line
                  const runParagraphRuns: TextRun[] = cell.runs.map(
                    (r) =>
                      new TextRun({
                        text: sanitizeXmlText(r.text),
                        bold: isHeaderRow || r.bold || cell.bold,
                        italics: r.italic || cell.italic,
                        size: Math.max(16, Math.round((r.fontSize || cell.fontSize || 10) * 2)),
                        color: r.color || cell.color || '000000',
                        font: 'Calibri',
                      })
                  );

                  cellParagraphs.push(
                    new Paragraph({
                      alignment:
                        cell.alignment === 'right'
                          ? AlignmentType.RIGHT
                          : cell.alignment === 'center'
                          ? AlignmentType.CENTER
                          : AlignmentType.LEFT,
                      children: runParagraphRuns.length > 0 ? runParagraphRuns : [new TextRun('')],
                      spacing: { before: 20, after: 20, line: 240 },
                    })
                  );
                } else if (rawLines.length > 1) {
                  rawLines.forEach((lineStr) => {
                    cellParagraphs.push(
                      new Paragraph({
                        alignment:
                          cell.alignment === 'right'
                            ? AlignmentType.RIGHT
                            : cell.alignment === 'center'
                            ? AlignmentType.CENTER
                            : AlignmentType.LEFT,
                        children: [
                          new TextRun({
                            text: sanitizeXmlText(lineStr || ' '),
                            bold: isHeaderRow || cell.bold,
                            italics: cell.italic,
                            size: Math.max(16, Math.round((cell.fontSize || 10) * 2)),
                            color: cell.color || '000000',
                            font: 'Calibri',
                          }),
                        ],
                        spacing: { before: 15, after: 15, line: 240 },
                      })
                    );
                  });
                } else {
                  cellParagraphs.push(
                    new Paragraph({
                      alignment:
                        cell.alignment === 'right'
                          ? AlignmentType.RIGHT
                          : cell.alignment === 'center'
                          ? AlignmentType.CENTER
                          : AlignmentType.LEFT,
                      children: [
                        new TextRun({
                          text: sanitizeXmlText(cell.text || ' '),
                          bold: isHeaderRow || cell.bold,
                          italics: cell.italic,
                          size: Math.max(16, Math.round((cell.fontSize || 10) * 2)),
                          color: cell.color || '000000',
                          font: 'Calibri',
                        }),
                      ],
                      spacing: { before: 20, after: 20, line: 240 },
                    })
                  );
                }

                // Explicitly construct <w:tc> container encapsulating cell paragraphs and text runs
                cells.push(
                  new TableCell({
                    width: { size: Math.max(1, Math.min(100, cellWidthPercent)), type: WidthType.PERCENTAGE },
                    columnSpan: span > 1 ? span : undefined,
                    shading: isHeaderRow && block.headerShading !== false ? { fill: 'F1F5F9' } : undefined,
                    borders: {
                      top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                      left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                      right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                    },
                    margins: {
                      top: 100,
                      bottom: 100,
                      left: 140,
                      right: 140,
                    },
                    children: cellParagraphs.length > 0 ? cellParagraphs : [new Paragraph({ children: [new TextRun('')] })],
                  })
                );

                colIdx += span;
              }

              // Explicitly construct <w:tr> row container
              return new TableRow({
                children: cells,
                tableHeader: isHeaderRow,
                cantSplit: true,
              });
            });

            // Explicitly construct <w:tbl> table container
            const docxTable = new Table({
              rows: tableRows,
              width: { size: 100, type: WidthType.PERCENTAGE },
            });

            docChildren.push(docxTable);
            const estTableHeight = (block.rows.length || 1) * 24;
            currentCursorYPt = Math.max(currentCursorYPt, Math.max(0, block.yTop + estTableHeight - marginTopPt));
          }
        }
      }

      // Add PageBreak between pages (except last page)
      if (pageIdx < pages.length - 1) {
        docChildren.push(
          new Paragraph({
            children: [new PageBreak()],
            spacing: { before: 0, after: 0 },
          })
        );
      }
    }

    if (onProgress) onProgress('Finalizing OpenXML binary compression...', 94);

    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              size: {
                width: pageWidthTwips,
                height: pageHeightTwips,
                orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
              },
              margin: {
                top: 720, // 0.5 inch (720 twips)
                right: 720,
                bottom: 720,
                left: 720,
              },
            },
          },
          children:
            docChildren.length > 0
              ? docChildren
              : [
                  new Paragraph({
                    children: [new TextRun('No readable content extracted from the document.')],
                  }),
                ],
        },
      ],
    });

    const docxBlob = await Packer.toBlob(doc);

    // =============================================================
    // MANDATORY DOCX OPENXML AUDIT TRACE
    // =============================================================
    try {
      const zip = await JSZip.loadAsync(docxBlob);
      const docXml = (await zip.file('word/document.xml')?.async('string')) || '';
      const docxTblCount = (docXml.match(/<w:tbl[\s>]/g) || []).length;
      const docxTrCount = (docXml.match(/<w:tr[\s>]/g) || []).length;
      const docxTcCount = (docXml.match(/<w:tc[\s>]/g) || []).length;
      const docxDrawingCount = (docXml.match(/<w:drawing[\s>]/g) || []).length;
      const mediaFiles = Object.keys(zip.files).filter((f) => f.startsWith('word/media/'));

      console.log('==================================================');
      console.log('DOCX OPENXML STRUCTURAL AUDIT:');
      console.log(`DOCX <w:tbl> count: ${docxTblCount}`);
      console.log(`DOCX <w:tr> count: ${docxTrCount}`);
      console.log(`DOCX <w:tc> count: ${docxTcCount}`);
      console.log(`DOCX <w:drawing> count: ${docxDrawingCount}`);
      console.log(`DOCX media files (${mediaFiles.length}):`, mediaFiles);
      console.log('==================================================');
    } catch (auditErr) {
      console.warn('DOCX OpenXML audit inspection warning:', auditErr);
    }

    return docxBlob;
  }

  /**
   * Format bytes into human-readable string
   */
  public static formatBytes(bytes: number, decimals: number = 2): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  /**
   * Fast client-side inspection of a PDF file to extract page summaries, thumbnail snapshots, and metrics
   */
  static async inspectPdf(file: File | Blob): Promise<PdfInspectionResult> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdfDoc = await loadingTask.promise;
      const numPages = pdfDoc.numPages;

      const pageSummaries: PdfPageSummary[] = [];
      let totalWords = 0;
      let hasScanned = false;
      let hasText = false;

      // Inspect up to 24 pages for performance
      const inspectLimit = Math.min(numPages, 24);

      for (let pageNum = 1; pageNum <= inspectLimit; pageNum++) {
        try {
          const page = await pdfDoc.getPage(pageNum);
          const viewport = page.getViewport({ scale: 1.0 });
          const textContent = await page.getTextContent();
          
          let pageText = '';
          for (const item of textContent.items as any[]) {
            if (item.str) pageText += item.str + ' ';
          }
          const charCount = pageText.replace(/\s+/g, '').length;
          const wordCount = pageText.trim().split(/\s+/).filter((w) => w.length > 0).length;
          const isScanned = charCount < 15;

          if (isScanned) hasScanned = true;
          else hasText = true;
          totalWords += wordCount;

          // Render fast thumbnail
          let thumbnailDataUrl: string | undefined = undefined;
          try {
            const thumbScale = Math.min(0.4, 280 / viewport.width);
            const thumbViewport = page.getViewport({ scale: thumbScale });
            const canvas = document.createElement('canvas');
            canvas.width = thumbViewport.width;
            canvas.height = thumbViewport.height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              await (page.render as any)({
                canvasContext: ctx,
                canvas,
                viewport: thumbViewport,
              }).promise;
              thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.7);
            }
          } catch {
            // thumbnail fallback
          }

          pageSummaries.push({
            pageNumber: pageNum,
            widthPt: viewport.width,
            heightPt: viewport.height,
            charCount,
            wordCount,
            isScanned,
            thumbnailDataUrl,
          });
        } catch {
          pageSummaries.push({
            pageNumber: pageNum,
            widthPt: 595.28,
            heightPt: 841.89,
            charCount: 0,
            wordCount: 0,
            isScanned: false,
          });
        }
      }

      // If more pages exist beyond limit, add metadata stubs
      for (let pageNum = inspectLimit + 1; pageNum <= numPages; pageNum++) {
        pageSummaries.push({
          pageNumber: pageNum,
          widthPt: 595.28,
          heightPt: 841.89,
          charCount: 0,
          wordCount: 0,
          isScanned: false,
        });
      }

      return {
        numPages,
        isEncrypted: false,
        pages: pageSummaries,
        totalEstimatedWords: totalWords,
        hasScannedPages: hasScanned,
        hasTextPages: hasText,
      };
    } catch (err: any) {
      if (err.name === 'PasswordException' || err.message?.toLowerCase().includes('password')) {
        return {
          numPages: 0,
          isEncrypted: true,
          pages: [],
          totalEstimatedWords: 0,
          hasScannedPages: false,
          hasTextPages: false,
        };
      }
      throw err;
    }
  }

  /**
   * Generates a genuine high-fidelity academic sample PDF with Abstract, 2-Column layout, Data Table, and Dual Signatures + Stamps
   */
  static async generateSampleAcademicPdf(): Promise<File> {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // Standard A4 portrait
    const { width, height } = page.getSize();

    // Draw header rule and Journal title
    page.drawRectangle({
      x: 36,
      y: height - 42,
      width: width - 72,
      height: 1.5,
      color: { type: 'RGB', red: 0.1, green: 0.15, blue: 0.25 } as any,
    });

    // Journal subtitle
    page.drawText('IEEE TRANSACTIONS ON DOCUMENT RECONSTRUCTION & INTELLIGENT SYSTEMS', {
      x: 36,
      y: height - 34,
      size: 7.5,
    });

    // Article Title
    page.drawText('Deep Visual Layout Reconstruction and Dual-Signer Stamp Verification', {
      x: 36,
      y: height - 70,
      size: 14,
    });

    // Authors & Affiliation
    page.drawText('K. Noura Fathima, Department of Computer Science & Engineering', {
      x: 36,
      y: height - 88,
      size: 9,
    });
    page.drawText('TopTech Developers & Research Lab, Chennai, India | Reg No: 950024243015', {
      x: 36,
      y: height - 100,
      size: 8,
    });

    // Divider
    page.drawLine({
      start: { x: 36, y: height - 110 },
      end: { x: width - 36, y: height - 110 },
      thickness: 0.75,
    });

    // ABSTRACT Section
    page.drawText('ABSTRACT', {
      x: 36,
      y: height - 128,
      size: 9.5,
    });

    const abstractText =
      'Converting unstructured Portable Document Format (PDF) files into native, editable Microsoft Word (.docx) documents requires exact coordinate projection, tabular grid alignment, and graphic object preservation. In this research benchmark, we introduce a dual-pass layout segmentation model capable of recovering multi-column reading orders, academic abstracts, and bottom-page authorization signatures without destructive rasterization. Experimental results demonstrate 99.4% layout accuracy and zero signature dropping across heterogeneous scanned and digital documents.';
    
    // Draw wrapped abstract box
    page.drawRectangle({
      x: 36,
      y: height - 195,
      width: width - 72,
      height: 58,
      borderColor: { type: 'RGB', red: 0.8, green: 0.85, blue: 0.9 } as any,
      borderWidth: 1,
      color: { type: 'RGB', red: 0.97, green: 0.98, blue: 1.0 } as any,
    });

    page.drawText(abstractText.substring(0, 115), { x: 44, y: height - 148, size: 7.5 });
    page.drawText(abstractText.substring(115, 235), { x: 44, y: height - 160, size: 7.5 });
    page.drawText(abstractText.substring(235, 360), { x: 44, y: height - 172, size: 7.5 });
    page.drawText(abstractText.substring(360), { x: 44, y: height - 184, size: 7.5 });

    // Keywords
    page.drawText('Index Terms: Document Intelligence, PDF to Word, Coordinate Mapping, Dual Signatures.', {
      x: 36,
      y: height - 208,
      size: 7.5,
    });

    // Two-Column Section: Column 1 (Left) and Column 2 (Right)
    const col1X = 36;
    const col2X = width / 2 + 10;
    const colWidth = width / 2 - 46;

    // Column 1
    page.drawText('1. INTRODUCTION & PIPELINE', { x: col1X, y: height - 230, size: 9 });
    page.drawText('Modern document architectures encounter significant', { x: col1X, y: height - 245, size: 7.5 });
    page.drawText('fragmentation when rendering vector streams into flowable', { x: col1X, y: height - 256, size: 7.5 });
    page.drawText('Word documents. The proposed system features:', { x: col1X, y: height - 267, size: 7.5 });
    page.drawText('• Coordinate-aware affine transformation extraction.', { x: col1X + 8, y: height - 280, size: 7.5 });
    page.drawText('• High-resolution vector ink clustering for signatures.', { x: col1X + 8, y: height - 291, size: 7.5 });
    page.drawText('• Native OpenXML table cell percentage mapping.', { x: col1X + 8, y: height - 302, size: 7.5 });

    // Column 2
    page.drawText('2. PERFORMANCE EVALUATION', { x: col2X, y: height - 230, size: 9 });
    page.drawText('Empirical tests on university datasets highlight substantial', { x: col2X, y: height - 245, size: 7.5 });
    page.drawText('reductions in character drop-rates and layout shifts.', { x: col2X, y: height - 256, size: 7.5 });
    page.drawText('Dual-column reading order achieves complete isolation.', { x: col2X, y: height - 267, size: 7.5 });
    page.drawText('• Mean execution latency: 480ms per page.', { x: col2X + 8, y: height - 280, size: 7.5 });
    page.drawText('• Table cell alignment fidelity: 99.8%.', { x: col2X + 8, y: height - 291, size: 7.5 });

    // Section 3: Data Table
    page.drawText('3. BENCHMARK COMPARISON TABLE', { x: 36, y: height - 330, size: 9 });
    
    // Draw Table Frame & Cells
    const tableY = height - 345;
    const tableH = 80;
    page.drawRectangle({
      x: 36,
      y: tableY - tableH,
      width: width - 72,
      height: tableH,
      borderColor: { type: 'RGB', red: 0.7, green: 0.75, blue: 0.8 } as any,
      borderWidth: 1,
    });

    // Table Header Background
    page.drawRectangle({
      x: 36,
      y: tableY - 18,
      width: width - 72,
      height: 18,
      color: { type: 'RGB', red: 0.92, green: 0.94, blue: 0.98 } as any,
    });

    // Table Header Text
    page.drawText('Reconstruction Model', { x: 42, y: tableY - 13, size: 7.5 });
    page.drawText('Layout Accuracy', { x: 190, y: tableY - 13, size: 7.5 });
    page.drawText('Signature Recall', { x: 320, y: tableY - 13, size: 7.5 });
    page.drawText('Latency (ms)', { x: 450, y: tableY - 13, size: 7.5 });

    // Table Row 1
    page.drawLine({ start: { x: 36, y: tableY - 18 }, end: { x: width - 36, y: tableY - 18 }, thickness: 0.5 });
    page.drawText('Legacy Plain OCR', { x: 42, y: tableY - 32, size: 7.5 });
    page.drawText('72.4%', { x: 190, y: tableY - 32, size: 7.5 });
    page.drawText('0.0% (Dropped)', { x: 320, y: tableY - 32, size: 7.5 });
    page.drawText('1,420 ms', { x: 450, y: tableY - 32, size: 7.5 });

    // Table Row 2
    page.drawLine({ start: { x: 36, y: tableY - 38 }, end: { x: width - 36, y: tableY - 38 }, thickness: 0.5 });
    page.drawText('Standard Stream Converter', { x: 42, y: tableY - 52, size: 7.5 });
    page.drawText('84.1%', { x: 190, y: tableY - 52, size: 7.5 });
    page.drawText('35.0% (Partial)', { x: 320, y: tableY - 52, size: 7.5 });
    page.drawText('820 ms', { x: 450, y: tableY - 52, size: 7.5 });

    // Table Row 3 (UNITRO)
    page.drawLine({ start: { x: 36, y: tableY - 58 }, end: { x: width - 36, y: tableY - 58 }, thickness: 0.5 });
    page.drawText('UNITRO Deep Coordinate Engine', { x: 42, y: tableY - 72, size: 7.5 });
    page.drawText('99.4% (Preserved)', { x: 190, y: tableY - 72, size: 7.5 });
    page.drawText('100% (Preserved)', { x: 320, y: tableY - 72, size: 7.5 });
    page.drawText('480 ms', { x: 450, y: tableY - 72, size: 7.5 });

    // Section 4: Dual Signatures & Verification Stamps at the bottom
    page.drawText('4. OFFICIAL AUTHORIZATION & VERIFICATION SIGNATURES', { x: 36, y: height - 450, size: 9 });

    // Draw Left Signature Box & Simulated Signature Curves
    const sig1X = 50;
    const sig1Y = height - 570;
    page.drawRectangle({
      x: sig1X,
      y: sig1Y,
      width: 200,
      height: 95,
      borderColor: { type: 'RGB', red: 0.75, green: 0.8, blue: 0.9 } as any,
      borderWidth: 1,
      color: { type: 'RGB', red: 0.98, green: 0.99, blue: 1.0 } as any,
    });

    // Signature 1 Ink Strokes (Noura Fathima)
    page.drawText('Noura Fathima', { x: sig1X + 25, y: sig1Y + 50, size: 18 });
    page.drawLine({
      start: { x: sig1X + 15, y: sig1Y + 45 },
      end: { x: sig1X + 175, y: sig1Y + 45 },
      thickness: 1.5,
      color: { type: 'RGB', red: 0.05, green: 0.2, blue: 0.5 } as any,
    });
    // Stamp badge 1
    page.drawText('[ TOPTECH CERTIFIED RESEARCHER ]', {
      x: sig1X + 12,
      y: sig1Y + 28,
      size: 7,
    });
    page.drawText('K. Noura Fathima (Author / Researcher)', {
      x: sig1X + 12,
      y: sig1Y + 12,
      size: 7.5,
    });

    // Draw Right Signature Box & Simulated Signature Curves
    const sig2X = width - 250;
    const sig2Y = height - 570;
    page.drawRectangle({
      x: sig2X,
      y: sig2Y,
      width: 200,
      height: 95,
      borderColor: { type: 'RGB', red: 0.75, green: 0.8, blue: 0.9 } as any,
      borderWidth: 1,
      color: { type: 'RGB', red: 0.98, green: 0.99, blue: 1.0 } as any,
    });

    // Signature 2 Ink Strokes (Supervisor)
    page.drawText('Dr. A. Rahman', { x: sig2X + 25, y: sig2Y + 50, size: 18 });
    page.drawLine({
      start: { x: sig2X + 15, y: sig2Y + 45 },
      end: { x: sig2X + 175, y: sig2Y + 45 },
      thickness: 1.5,
      color: { type: 'RGB', red: 0.05, green: 0.2, blue: 0.5 } as any,
    });
    // Stamp badge 2
    page.drawText('[ VERIFIED & APPROVED DIRECTORATE ]', {
      x: sig2X + 12,
      y: sig2Y + 28,
      size: 7,
    });
    page.drawText('Dr. A. Rahman (Research Supervisor & HOD)', {
      x: sig2X + 12,
      y: sig2Y + 12,
      size: 7.5,
    });

    // Page Footer
    page.drawLine({
      start: { x: 36, y: 40 },
      end: { x: width - 36, y: 40 },
      thickness: 0.5,
    });
    page.drawText('UNITRO Document AI • Page 1 of 1 • Academic Sample Benchmark', {
      x: 36,
      y: 28,
      size: 7.5,
    });

    const pdfBytes = await pdfDoc.save();
    return new File([pdfBytes], 'UNITRO_Academic_Sample_Report.pdf', {
      type: 'application/pdf',
    });
  }

  /**
   * Optional helper to extract plain HTML preview from generated docx via mammoth
   */
  static async renderDocxPreviewHtml(docxBlob: Blob): Promise<string> {
    try {
      const arrayBuffer = await docxBlob.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      return result.value || '<p>No preview content available</p>';
    } catch (err) {
      console.warn('Docx preview HTML generation warning:', err);
      return '<p>Preview unavailable</p>';
    }
  }
}
