import '../polyfills';
import * as pdfjsLib from 'pdfjs-dist';

// Set pdfjs worker to unpkg CDN for browser execution
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export interface PdfBaseCoordinate {
  x: number;       // left position in points
  yTop: number;    // top position in points from top of page
  width: number;   // width in points
  height: number;  // height in points
}

export interface PdfTextRun {
  text: string;
  fontSize: number; // in points
  bold: boolean;
  italic: boolean;
  fontName?: string;
  x?: number;
}

export interface PdfTableCell {
  text: string;
  bold?: boolean;
  italic?: boolean;
  fontSize?: number;
  alignment?: 'left' | 'center' | 'right';
  widthPercent?: number;
  widthPt?: number;
  x?: number;
}

export interface PdfTableStructure extends PdfBaseCoordinate {
  type: 'table';
  rows: PdfTableCell[][];
  numCols: number;
  colWidthsPercent?: number[];
  colWidthsPt?: number[];
}

export interface PdfParagraphStructure extends PdfBaseCoordinate {
  type: 'paragraph';
  runs: PdfTextRun[];
  alignment: 'left' | 'center' | 'right' | 'justified';
  fontSize: number;
  isHeading?: boolean;
  headingLevel?: 1 | 2 | 3;
  isBullet?: boolean;
  bulletSymbol?: string;
  spacingBefore?: number;
  spacingAfter?: number;
  indentLeft?: number;
  isTextBox?: boolean;
}

export interface PdfImageStructure extends PdfBaseCoordinate {
  type: 'image';
  imageBuffer: Uint8Array;
  width: number;
  height: number;
  format: 'png' | 'jpeg';
}

export type PdfPageElement = PdfParagraphStructure | PdfTableStructure | PdfImageStructure;

export interface PdfPageContent {
  pageNumber: number;
  width: number;
  height: number;
  elements: PdfPageElement[];
  lines: string[];
  text: string;
}

export interface PdfParseResult {
  fileName: string;
  pageCount: number;
  textByPages: PdfPageContent[];
  fullText: string;
  isScanned: boolean;
  wordCount: number;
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
}

export class PdfParserService {
  /**
   * Parse a local PDF file and extract structured layout, text, tables, and images.
   */
  static async parsePdfFile(
    file: File | Blob,
    fileName: string,
    onProgress?: (msg: string, percent: number) => void
  ): Promise<PdfParseResult> {
    try {
      if (onProgress) onProgress('Analyzing PDF structure...', 15);

      const arrayBuffer = await file.arrayBuffer();

      let pdfDoc: pdfjsLib.PDFDocumentProxy;
      try {
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        pdfDoc = await loadingTask.promise;
      } catch (err: any) {
        if (err.name === 'PasswordException' || err.message?.includes('password')) {
          throw new Error('This PDF is password protected. Please unlock the file before converting.');
        }
        throw new Error('Invalid or corrupted PDF file structure.');
      }

      const pageCount = pdfDoc.numPages;
      if (pageCount === 0) {
        throw new Error('The selected PDF file contains 0 pages.');
      }

      if (onProgress) onProgress('Extracting layout coordinates and text...', 35);

      const textByPages: PdfPageContent[] = [];
      let fullText = '';
      let totalExtractedWords = 0;

      for (let i = 1; i <= pageCount; i++) {
        if (onProgress) {
          const pct = 35 + Math.round((i / pageCount) * 35);
          onProgress(`Extracting page ${i} of ${pageCount}...`, pct);
        }

        const page = await pdfDoc.getPage(i);
        const viewport = page.getViewport({ scale: 1.0 });
        const pageWidth = viewport.width || 595.28; // Default A4 width in pt
        const pageHeight = viewport.height || 841.89; // Default A4 height in pt

        const textContent = await page.getTextContent();
        const rawItems: RawTextItem[] = [];

        for (const item of textContent.items as any[]) {
          if (!('str' in item) || item.str === undefined) continue;

          const str = item.str;
          const transform = item.transform || [1, 0, 0, 1, 0, 0];
          const pdfX = transform[4] || 0;
          const pdfY = transform[5] || 0;
          const yTop = pageHeight - pdfY;

          // Calculate font size from scale matrix or height
          const scaleY = Math.abs(transform[3] || transform[0] || 11);
          const fontSize = Math.round((item.height || scaleY || 11) * 10) / 10;

          const fontName = (item.fontName || '').toLowerCase();
          const bold = fontName.includes('bold') || fontName.includes('black') || fontName.includes('heavy') || fontName.includes('700');
          const italic = fontName.includes('italic') || fontName.includes('oblique');

          rawItems.push({
            str,
            x: pdfX,
            yTop,
            width: item.width || 0,
            height: item.height || fontSize,
            fontSize,
            bold,
            italic,
            fontName,
          });
        }

        // Sort items by Y top-down, then X left-to-right
        rawItems.sort((a, b) => {
          if (Math.abs(a.yTop - b.yTop) > 3) {
            return a.yTop - b.yTop;
          }
          return a.x - b.x;
        });

        // Group items into horizontal lines with spatial tolerance
        const lineGroups: RawTextItem[][] = [];
        let currentLineItems: RawTextItem[] = [];
        let currentLineY: number | null = null;

        for (const item of rawItems) {
          if (currentLineY === null) {
            currentLineItems.push(item);
            currentLineY = item.yTop;
          } else if (Math.abs(item.yTop - currentLineY) <= Math.max(2.5, item.fontSize * 0.35)) {
            currentLineItems.push(item);
          } else {
            // Sort line items left-to-right
            currentLineItems.sort((a, b) => a.x - b.x);
            lineGroups.push(currentLineItems);
            currentLineItems = [item];
            currentLineY = item.yTop;
          }
        }
        if (currentLineItems.length > 0) {
          currentLineItems.sort((a, b) => a.x - b.x);
          lineGroups.push(currentLineItems);
        }

        const pageLinesStr: string[] = [];
        const pageElements: PdfPageElement[] = [];

        // Check for table patterns (consecutive lines with aligned column items)
        let lineIdx = 0;
        while (lineIdx < lineGroups.length) {
          const lineItems = lineGroups[lineIdx];

          // Table detection check: 2+ items separated horizontally that align with next line
          const isTableStart =
            lineItems.length >= 2 &&
            lineIdx + 1 < lineGroups.length &&
            lineGroups[lineIdx + 1].length >= 2 &&
            PdfParserService.checkTableAlignment(lineItems, lineGroups[lineIdx + 1]);

          if (isTableStart) {
            const tableRows: PdfTableCell[][] = [];
            let maxCols = 0;
            let minTableX = pageWidth;
            let maxTableX = 0;
            const startY = lineItems[0]?.yTop || 0;

            while (lineIdx < lineGroups.length && lineGroups[lineIdx].length >= 2) {
              const rowItems = lineGroups[lineIdx];
              const rowCells: PdfTableCell[] = rowItems.map((it) => {
                if (it.x < minTableX) minTableX = it.x;
                if (it.x + it.width > maxTableX) maxTableX = it.x + it.width;
                return {
                  text: it.str.trim(),
                  bold: it.bold,
                  italic: it.italic,
                  fontSize: it.fontSize,
                  alignment: it.x > pageWidth * 0.5 ? 'right' : 'left',
                  x: it.x,
                  widthPt: it.width,
                };
              });

              if (rowCells.some((c) => c.text.length > 0)) {
                tableRows.push(rowCells);
                if (rowCells.length > maxCols) maxCols = rowCells.length;
              }
              lineIdx++;
            }

            if (tableRows.length > 0) {
              const tableWidth = Math.max(100, maxTableX - minTableX);
              const endY = lineGroups[lineIdx - 1]?.[0]?.yTop || startY + 20;
              const colWidthPercent = Math.floor(100 / Math.max(1, maxCols));

              pageElements.push({
                type: 'table',
                x: minTableX,
                yTop: startY,
                width: tableWidth,
                height: Math.max(20, endY - startY),
                rows: tableRows,
                numCols: maxCols,
                colWidthsPercent: Array(maxCols).fill(colWidthPercent),
                colWidthsPt: Array(maxCols).fill(tableWidth / maxCols),
              });
              const tableText = tableRows.map((r) => r.map((c) => c.text).join(' | ')).join('\n');
              pageLinesStr.push(tableText);
            }
            continue;
          }

          // Build paragraph or text box item with precise coordinates and spacing
          let lineText = '';
          const textRuns: PdfTextRun[] = [];
          let currentRun: PdfTextRun | null = null;

          let minX = pageWidth;
          let maxX = 0;
          let maxFontSize = 11;
          const lineYTop = lineItems[0]?.yTop || 0;

          for (let i = 0; i < lineItems.length; i++) {
            const item = lineItems[i];
            if (item.x < minX) minX = item.x;
            if (item.x + item.width > maxX) maxX = item.x + item.width;
            if (item.fontSize > maxFontSize) maxFontSize = item.fontSize;

            const nextItem = lineItems[i + 1];
            // Preserve spacing between adjacent runs so words do NOT collapse together
            let spacing = '';
            if (nextItem) {
              const spaceGap = nextItem.x - (item.x + item.width);
              if (spaceGap > Math.max(1.5, item.fontSize * 0.18)) {
                spacing = ' ';
              }
            }

            const itemStr = item.str + spacing;
            lineText += itemStr;

            if (
              currentRun &&
              currentRun.bold === item.bold &&
              currentRun.italic === item.italic &&
              Math.abs(currentRun.fontSize - item.fontSize) < 0.8
            ) {
              currentRun.text += itemStr;
            } else {
              if (currentRun) textRuns.push(currentRun);
              currentRun = {
                text: itemStr,
                fontSize: item.fontSize,
                bold: item.bold,
                italic: item.italic,
                fontName: item.fontName,
                x: item.x,
              };
            }
          }
          if (currentRun) textRuns.push(currentRun);

          const trimmedLine = lineText.trim();
          if (trimmedLine) {
            pageLinesStr.push(trimmedLine);

            const lineWidth = Math.max(20, maxX - minX);
            let alignment: 'left' | 'center' | 'right' | 'justified' = 'left';

            // Precise alignment calculation based on page margins and line bounds
            const expectedCenterMargin = (pageWidth - lineWidth) / 2;
            if (Math.abs(minX - expectedCenterMargin) < 20 && lineWidth < pageWidth * 0.82) {
              alignment = 'center';
            } else if (pageWidth - maxX < 40 && minX > 160) {
              alignment = 'right';
            }

            // Bullet & list item detection
            const isBullet =
              /^[•\-\*▪\uF0B7]\s*/.test(trimmedLine) ||
              /^\d+[\.\)]\s*/.test(trimmedLine) ||
              /^[a-zA-Z][\.\)]\s*/.test(trimmedLine) ||
              /^\[[\s xX]\]\s*/.test(trimmedLine);

            const isHeading =
              maxFontSize >= 14 ||
              (trimmedLine.toUpperCase() === trimmedLine && trimmedLine.length < 60 && maxFontSize >= 12);
            
            let headingLevel: 1 | 2 | 3 = 1;
            if (maxFontSize >= 20) headingLevel = 1;
            else if (maxFontSize >= 16) headingLevel = 2;
            else if (maxFontSize >= 14) headingLevel = 3;

            // Detect floating text boxes (sidebars, callout cards, headers)
            const isTextBox = minX > pageWidth * 0.55 && lineWidth < pageWidth * 0.4;

            pageElements.push({
              type: 'paragraph',
              x: minX,
              yTop: lineYTop,
              width: lineWidth,
              height: Math.max(12, maxFontSize * 1.25),
              runs: textRuns,
              alignment,
              fontSize: maxFontSize,
              isHeading,
              headingLevel: isHeading ? headingLevel : undefined,
              isBullet,
              bulletSymbol: isBullet ? trimmedLine.charAt(0) : undefined,
              indentLeft: minX > 50 ? Math.round(minX - 36) : 0,
              isTextBox,
            });
          }

          lineIdx++;
        }

        // Check for embedded images or logos on page
        try {
          const operatorList = await page.getOperatorList();
          const hasImages = operatorList.fnArray.some(
            (fn) =>
              fn === pdfjsLib.OPS.paintImageXObject ||
              fn === pdfjsLib.OPS.paintInlineImageXObject ||
              fn === pdfjsLib.OPS.paintImageMaskXObject
          );

          if (hasImages) {
            const renderCanvas = document.createElement('canvas');
            const renderScale = 1.5;
            const renderViewport = page.getViewport({ scale: renderScale });
            renderCanvas.width = renderViewport.width;
            renderCanvas.height = renderViewport.height;

            const ctx = renderCanvas.getContext('2d');
            if (ctx) {
              await page.render({ canvasContext: ctx, viewport: renderViewport, canvas: renderCanvas }).promise;
              const dataUrl = renderCanvas.toDataURL('image/png');
              const base64Data = dataUrl.split(',')[1];
              if (base64Data) {
                const binaryString = atob(base64Data);
                const bytes = new Uint8Array(binaryString.length);
                for (let b = 0; b < binaryString.length; b++) {
                  bytes[b] = binaryString.charCodeAt(b);
                }

                const imgWidth = Math.min(480, renderViewport.width / renderScale);
                const imgHeight = (renderViewport.height / renderScale) * (imgWidth / (renderViewport.width / renderScale));

                pageElements.push({
                  type: 'image',
                  x: Math.max(0, (pageWidth - imgWidth) / 2),
                  yTop: 36,
                  width: imgWidth,
                  height: imgHeight,
                  imageBuffer: bytes,
                  format: 'png',
                });
              }
            }
          }
        } catch (imgErr) {
          console.warn(`Page ${i} image extraction warning:`, imgErr);
        }

        const pageText = pageLinesStr.join('\n');
        fullText += (fullText ? '\n\n' : '') + pageText;

        const words = pageText.split(/\s+/).filter(Boolean).length;
        totalExtractedWords += words;

        textByPages.push({
          pageNumber: i,
          width: pageWidth,
          height: pageHeight,
          elements: pageElements,
          lines: pageLinesStr,
          text: pageText,
        });
      }

      // Detect scanned image-only PDF (fewer than 5 total extractable words)
      const isScanned = totalExtractedWords < 5 && pageCount > 0;

      return {
        fileName,
        pageCount,
        textByPages,
        fullText,
        isScanned,
        wordCount: totalExtractedWords,
      };
    } catch (error: any) {
      console.error('PdfParserService Error:', error);
      throw error;
    }
  }

  /**
   * Helper to verify if two adjacent lines have matching table column alignment
   */
  private static checkTableAlignment(row1: RawTextItem[], row2: RawTextItem[]): boolean {
    if (row1.length < 2 || row2.length < 2) return false;
    let matchCount = 0;
    for (const item1 of row1) {
      for (const item2 of row2) {
        if (Math.abs(item1.x - item2.x) < 22) {
          matchCount++;
          break;
        }
      }
    }
    return matchCount >= 2;
  }
}

