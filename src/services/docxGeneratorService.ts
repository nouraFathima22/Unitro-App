import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ImageRun,
  PageBreak,
} from 'docx';
import { PdfParseResult } from './pdfParserService';

/**
 * Sanitizes input text to strip out illegal XML control characters (e.g. \x00-\x08, \x0B, \x0C, \x0E-\x1F).
 * Unsanitized control characters in PDF text streams cause MS Word / Google Docs XML parsing errors.
 */
function sanitizeXmlText(str: string): string {
  if (!str) return '';
  return str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '');
}

export class DocxGeneratorService {
  /**
   * Converts parsed PDF result into a valid Microsoft Word (.docx) Blob locally,
   * preserving layout, formatting, tables, images, and alignment without adding branding.
   */
  static async generateDocxFromPdf(
    parseResult: PdfParseResult,
    outputTitle: string,
    onProgress?: (msg: string, percent: number) => void
  ): Promise<Blob> {
    try {
      if (onProgress) onProgress('Creating Word document...', 75);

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

      const mapHeading = (level?: number): (typeof HeadingLevel)[keyof typeof HeadingLevel] | undefined => {
        switch (level) {
          case 1:
            return HeadingLevel.HEADING_1;
          case 2:
            return HeadingLevel.HEADING_2;
          case 3:
            return HeadingLevel.HEADING_3;
          default:
            return undefined;
        }
      };

      // Process each page with coordinate-based layout reconstruction
      for (let pageIdx = 0; pageIdx < parseResult.textByPages.length; pageIdx++) {
        const pageContent = parseResult.textByPages[pageIdx];

        if (pageContent.elements && pageContent.elements.length > 0) {
          // Sort elements top-to-bottom, then left-to-right
          const sortedElements = [...pageContent.elements].sort((a, b) => {
            const aY = a.yTop || 0;
            const bY = b.yTop || 0;
            if (Math.abs(aY - bY) > 4) {
              return aY - bY;
            }
            return (a.x || 0) - (b.x || 0);
          });

          let prevYBottom = 0;

          for (const elem of sortedElements) {
            const currentYTop = elem.yTop || 0;
            const currentHeight = elem.height || 16;
            const deltaY = prevYBottom > 0 ? Math.max(0, currentYTop - prevYBottom) : 0;
            prevYBottom = currentYTop + currentHeight;

            if (elem.type === 'paragraph') {
              const textRuns = elem.runs.map((run) => {
                return new TextRun({
                  text: sanitizeXmlText(run.text),
                  size: Math.max(16, Math.round((run.fontSize || 11) * 2)), // Convert pt to half-points
                  bold: run.bold,
                  italics: run.italic,
                });
              });

              const indentLeftTwips = Math.round(Math.max(0, (elem.x || 0) - 36) * 20);
              const spacingBeforeTwips = Math.max(40, Math.min(800, Math.round(deltaY * 20)));

              docChildren.push(
                new Paragraph({
                  children: textRuns.length > 0 ? textRuns : [new TextRun('')],
                  alignment: mapAlignment(elem.alignment),
                  heading: elem.isHeading ? mapHeading(elem.headingLevel) : undefined,
                  indent: indentLeftTwips > 180 ? { left: Math.min(3600, indentLeftTwips) } : undefined,
                  spacing: {
                    before: elem.isHeading ? 180 : spacingBeforeTwips,
                    after: elem.isHeading ? 100 : 60,
                    line: 276, // 1.15 line spacing
                  },
                })
              );
            } else if (elem.type === 'table') {
              const colCount = Math.max(1, elem.numCols);
              const defaultCellWidth = Math.floor(100 / colCount);
              const tableIndentTwips = Math.round(Math.max(0, (elem.x || 0) - 36) * 20);

              const tableRows = elem.rows.map((row) => {
                const cells = row.map((cell, colIdx) => {
                  const cellWidthPt = elem.colWidthsPt?.[colIdx] || cell.widthPt;
                  const cellWidthTwips = cellWidthPt ? Math.round(cellWidthPt * 20) : undefined;

                  return new TableCell({
                    width: cellWidthTwips
                      ? { size: cellWidthTwips, type: WidthType.DXA }
                      : { size: cell.widthPercent || defaultCellWidth, type: WidthType.PERCENTAGE },
                    borders: {
                      top: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' },
                      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' },
                      left: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' },
                      right: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' },
                    },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: sanitizeXmlText(cell.text),
                            size: Math.max(16, Math.round((cell.fontSize || 10) * 2)),
                            bold: cell.bold,
                            italics: cell.italic,
                          }),
                        ],
                        alignment: cell.alignment === 'right' ? AlignmentType.RIGHT : AlignmentType.LEFT,
                        spacing: { before: 40, after: 40 },
                      }),
                    ],
                  });
                });
                return new TableRow({ children: cells });
              });

              docChildren.push(
                new Table({
                  rows: tableRows,
                  width: { size: 100, type: WidthType.PERCENTAGE },
                  indent: tableIndentTwips > 180 ? { size: Math.min(2880, tableIndentTwips), type: WidthType.DXA } : undefined,
                })
              );
            } else if (elem.type === 'image') {
              try {
                const imgAlign =
                  (elem.x || 0) > 350 ? AlignmentType.RIGHT : (elem.x || 0) > 150 ? AlignmentType.CENTER : AlignmentType.LEFT;

                docChildren.push(
                  new Paragraph({
                    alignment: imgAlign,
                    children: [
                      new ImageRun({
                        data: elem.imageBuffer,
                        transformation: {
                          width: Math.min(500, elem.width || 450),
                          height: Math.min(650, elem.height || 350),
                        },
                        type: 'png',
                      }),
                    ],
                    spacing: { before: Math.max(60, Math.round(deltaY * 20)), after: 120 },
                  })
                );
              } catch (imgErr) {
                console.warn('Error inserting ImageRun in DOCX:', imgErr);
              }
            }
          }
        } else if (pageContent.lines && pageContent.lines.length > 0) {
          // Fallback line rendering
          pageContent.lines.forEach((line) => {
            const trimmed = sanitizeXmlText(line).trim();
            if (trimmed) {
              docChildren.push(
                new Paragraph({
                  children: [new TextRun({ text: trimmed, size: 22 })],
                  spacing: { after: 120 },
                })
              );
            }
          });
        }

        // Add page break between pages
        if (pageIdx < parseResult.textByPages.length - 1) {
          docChildren.push(
            new Paragraph({
              children: [new PageBreak()],
            })
          );
        }
      }

      if (docChildren.length === 0) {
        docChildren.push(
          new Paragraph({
            children: [new TextRun({ text: sanitizeXmlText(outputTitle), size: 24, bold: true })],
          })
        );
      }

      if (onProgress) onProgress('Compiling DOCX binary structure...', 90);

      // Create Document without any injected branding headers, footers, or watermarks
      const doc = new Document({
        sections: [
          {
            children: docChildren,
          },
        ],
      });

      const rawBlob = await Packer.toBlob(doc);

      // Explicitly construct application/vnd.openxmlformats-officedocument.wordprocessingml.document Blob
      const docxBlob = new Blob([rawBlob], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });

      if (onProgress) onProgress('Verifying DOCX package structure...', 98);

      const isValid = await this.validateDocxBlob(docxBlob);
      if (!isValid) {
        throw new Error('Unable to create a valid Word document. Please try again.');
      }

      if (onProgress) onProgress('DOCX generation complete!', 100);

      return docxBlob;
    } catch (error: any) {
      console.error('DocxGeneratorService error:', error);
      throw error;
    }
  }

  /**
   * Automatically test generated file validity.
   * Ensures the generated blob is a valid PK Zip container (OpenXML structure) with size > 500 bytes.
   */
  static async validateDocxBlob(blob: Blob): Promise<boolean> {
    if (!blob || blob.size < 500) {
      return false;
    }
    try {
      const headerSlice = await blob.slice(0, 4).arrayBuffer();
      const bytes = new Uint8Array(headerSlice);
      // Check PK Zip Header magic bytes: 0x50 0x4B 0x03 0x04 ('P' 'K' '\x03' '\x04')
      const isZipHeader = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
      return isZipHeader;
    } catch (err) {
      console.error('DOCX validation check failed:', err);
      return false;
    }
  }
}

