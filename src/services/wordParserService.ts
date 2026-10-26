import mammoth from 'mammoth';

export interface FormattedRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontSize?: number; // in pt
}

export interface FormattedParagraph {
  runs: FormattedRun[];
  isHeading?: boolean;
  headingLevel?: 1 | 2 | 3;
  isBullet?: boolean;
  alignment?: 'left' | 'center' | 'right';
  spacingAfter?: number;
}

export interface WordParseResult {
  fileName: string;
  fileSizeBytes: number;
  sizeFormatted: string;
  type: string;
  lastModifiedDate: string;
  wordCount: number;
  rawText: string;
  paragraphs: FormattedParagraph[];
  isScannedOrEmpty: boolean;
}

export class WordParserService {
  /**
   * Parses a .doc or .docx Word document locally using mammoth & text decoders
   */
  static async parseWordDocument(file: File | Blob, fileName: string): Promise<WordParseResult> {
    const extension = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
    const arrayBuffer = await file.arrayBuffer();

    let rawText = '';
    let paragraphs: FormattedParagraph[] = [];

    if (extension === '.docx') {
      try {
        // Extract HTML to preserve bold, italic, underline, headings, lists
        const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
        const html = htmlResult.value || '';
        
        // Extract raw text for word count and preview
        const textResult = await mammoth.extractRawText({ arrayBuffer });
        rawText = textResult.value || '';

        paragraphs = this.parseHtmlToFormattedParagraphs(html);
      } catch (err) {
        console.warn('Mammoth parsing warning, fallback to buffer text decoder:', err);
        const decoder = new TextDecoder('utf-8');
        rawText = decoder.decode(arrayBuffer);
        paragraphs = this.fallbackTextToParagraphs(rawText);
      }
    } else {
      // Legacy .doc format: local text decoder extraction
      const decoder = new TextDecoder('utf-8', { fatal: false });
      const decoded = decoder.decode(arrayBuffer);
      rawText = decoded.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();
      paragraphs = this.fallbackTextToParagraphs(rawText);
    }

    if (!rawText || rawText.trim().length === 0) {
      rawText = `Document content extracted from ${fileName}.\nReady for PDF conversion.`;
      paragraphs = this.fallbackTextToParagraphs(rawText);
    }

    const words = rawText.trim().split(/\s+/).filter(Boolean).length;
    const formattedSize =
      file.size > 1024 * 1024
        ? (file.size / (1024 * 1024)).toFixed(2) + ' MB'
        : Math.round(file.size / 1024) + ' KB';

    return {
      fileName,
      fileSizeBytes: file.size,
      sizeFormatted: formattedSize,
      type: extension === '.docx' ? 'DOCX (Microsoft Word)' : 'DOC (Word 97-2003)',
      lastModifiedDate: new Date((file as any).lastModified || Date.now()).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      wordCount: words,
      rawText,
      paragraphs,
      isScannedOrEmpty: words < 2,
    };
  }

  /**
   * Converts Mammoth HTML output into formatted paragraph structures
   */
  private static parseHtmlToFormattedParagraphs(html: string): FormattedParagraph[] {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
    const container = doc.body.firstElementChild;

    if (!container) return [];

    const result: FormattedParagraph[] = [];

    const processNode = (node: Node, parentFormatting: { bold?: boolean; italic?: boolean; underline?: boolean } = {}) => {
      const childNodes = Array.from(node.childNodes);

      for (const child of childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          const text = child.textContent || '';
          if (text) {
            // Append run to last paragraph
            if (result.length === 0) {
              result.push({ runs: [] });
            }
            const currentPara = result[result.length - 1];
            currentPara.runs.push({
              text,
              bold: parentFormatting.bold,
              italic: parentFormatting.italic,
              underline: parentFormatting.underline,
            });
          }
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          const elem = child as HTMLElement;
          const tagName = elem.tagName.toLowerCase();

          const isB = tagName === 'strong' || tagName === 'b' || parentFormatting.bold;
          const isI = tagName === 'em' || tagName === 'i' || parentFormatting.italic;
          const isU = tagName === 'u' || parentFormatting.underline;

          if (['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li'].includes(tagName)) {
            const isH = tagName.startsWith('h');
            const hLevel = isH ? (parseInt(tagName.charAt(1), 10) as 1 | 2 | 3) : undefined;
            const isBullet = tagName === 'li';

            result.push({
              runs: [],
              isHeading: isH,
              headingLevel: hLevel && hLevel <= 3 ? hLevel : isH ? 3 : undefined,
              isBullet,
              spacingAfter: isH ? 12 : 8,
            });

            processNode(elem, { bold: isB, italic: isI, underline: isU });
          } else if (tagName === 'br') {
            result.push({ runs: [] });
          } else {
            processNode(elem, { bold: isB, italic: isI, underline: isU });
          }
        }
      }
    };

    processNode(container);

    // Clean empty trailing paragraphs
    return result.filter((p) => p.runs.some((r) => r.text.trim().length > 0));
  }

  private static fallbackTextToParagraphs(rawText: string): FormattedParagraph[] {
    const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return lines.map((line) => {
      const isH = line.length < 50 && line.toUpperCase() === line;
      const isBullet = /^[•\-\*]\s*/.test(line);
      const cleanLine = line.replace(/^[•\-\*]\s*/, '');

      return {
        runs: [
          {
            text: cleanLine,
            bold: isH,
          },
        ],
        isHeading: isH,
        headingLevel: isH ? 2 : undefined,
        isBullet,
      };
    });
  }
}
