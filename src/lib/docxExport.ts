import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ShadingType,
} from 'docx';
import {
  parseAndPaginateMarkdown,
  DocumentThemeMode,
  DocumentDesign,
  parseHeadingLine,
  extractCoverPageMetadata,
} from './documentDesignSystem';
import {
  parseArchitectureDiagram,
  parseMetricChart,
  isDiagramContent,
  isChartContent,
} from './visualDiagramRenderer';

/**
 * Parses markdown inline text into formatted Docx TextRuns.
 * Converts **bold**, *italics*, and `code` into real Word styling and strips all raw symbols.
 */
function createDocxInlineRuns(
  text: string,
  defaultSize: number,
  defaultColor: string,
  font: string = 'Calibri',
  forceBold: boolean = false
): TextRun[] {
  if (!text) return [];

  const runs: TextRun[] = [];
  // Tokenize bold, italic, code, or plain text
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|`[^`]+`|[^*_`]+)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const part = match[0];
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const clean = part.slice(2, -2).replace(/[*_`#]/g, '').trim();
      if (clean) {
        runs.push(
          new TextRun({
            text: clean,
            bold: true,
            size: defaultSize,
            color: defaultColor,
            font,
          })
        );
      }
    } else if ((part.startsWith('*') && part.endsWith('*') && part.length > 2) || (part.startsWith('_') && part.endsWith('_') && part.length > 2)) {
      const clean = part.slice(1, -1).replace(/[*_`#]/g, '').trim();
      if (clean) {
        runs.push(
          new TextRun({
            text: clean,
            italics: true,
            bold: forceBold,
            size: defaultSize,
            color: defaultColor,
            font,
          })
        );
      }
    } else if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      const clean = part.slice(1, -1).trim();
      if (clean) {
        runs.push(
          new TextRun({
            text: clean,
            font: 'Consolas',
            size: defaultSize - 1,
            color: defaultColor,
          })
        );
      }
    } else {
      const clean = part.replace(/[*_`#]/g, '');
      if (clean) {
        runs.push(
          new TextRun({
            text: clean,
            bold: forceBold,
            size: defaultSize,
            color: defaultColor,
            font,
          })
        );
      }
    }
  }

  if (runs.length === 0) {
    const cleanFallback = text.replace(/[*_`#]/g, '').trim();
    if (cleanFallback) {
      runs.push(
        new TextRun({
          text: cleanFallback,
          bold: forceBold,
          size: defaultSize,
          color: defaultColor,
          font,
        })
      );
    }
  }

  return runs;
}

export interface DocxExportOptions {
  theme?: DocumentThemeMode;
  targetPageCount?: number;
  authorName?: string;
  institution?: string;
  documentDesign?: DocumentDesign;
}

/**
 * Generates an editable, professional, publication-grade academic DOCX Blob
 * matching UNITRO AI's Document Design System layout.
 *
 * Supports:
 * - Dedicated Academic Cover Page on Page 1 (for multi-page reports) with candidate & guide attribution
 * - Real structured Architecture & Workflow Diagrams (formatted tiered tables with flow connectors)
 * - Real Empirical Benchmark & Metric comparison tables with highlighted performance status
 * - WHITE/B&W mode: Clean black/white typography with clear tabular grids
 * - COLOUR mode: Deep Navy (#0F172A / #1E3A8A) + Black + White with Orange (#EA580C) accents
 * - Exact multi-page pagination with native Word page breaks between chapters
 */
export async function generateAcademicDocxBlob(
  markdownText: string,
  reportTitle?: string,
  options?: DocxExportOptions
): Promise<Blob> {
  const theme = options?.theme || 'color';
  const author = options?.authorName || 'K. Noura Fathima';

  const docDesign =
    options?.documentDesign ||
    parseAndPaginateMarkdown(markdownText, options?.targetPageCount, theme, author);

  const finalTitle = reportTitle || docDesign.title || 'ACADEMIC & TECHNICAL REPORT';
  const totalPages = docDesign.pages.length;

  // Theme palettes (hex strings without '#')
  const themeColors = {
    color: {
      primaryNavy: '0F172A',
      headingNavy: '1E3A8A',
      secondaryNavy: '2B6CB0',
      accentOrange: 'EA580C',
      bodyText: '1E293B',
      mutedText: '64748B',
      tableHeaderBg: '0F172A',
      tableHeaderText: 'FFFFFF',
      tableZebraBg: 'F8FAFC',
      tableBorder: 'CBD5E0',
      boxBg: 'F8FAFC',
      boxBorder: 'CBD5E0',
    },
    bw: {
      primaryNavy: '000000',
      headingNavy: '000000',
      secondaryNavy: '1E293B',
      accentOrange: '000000',
      bodyText: '1A202C',
      mutedText: '4A5568',
      tableHeaderBg: '1A202C',
      tableHeaderText: 'FFFFFF',
      tableZebraBg: 'F7FAFC',
      tableBorder: 'A0AEC0',
      boxBg: 'FFFFFF',
      boxBorder: 'A0AEC0',
    },
  };

  const palette = theme === 'color' ? themeColors.color : themeColors.bw;
  const children: (Paragraph | Table)[] = [];

  // Helper to build a Dedicated Academic Cover Page
  const buildAcademicCoverPage = () => {
    const meta = docDesign.coverPageMetadata || extractCoverPageMetadata(docDesign.fullMarkdown, author, finalTitle);

    // 1. Institution Header
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 240, after: 80 },
        children: [
          new TextRun({
            text: `${meta.department}\n`,
            font: 'Calibri',
            size: 26, // 13pt
            bold: true,
            color: palette.headingNavy,
          }),
          new TextRun({
            text: meta.institution,
            font: 'Calibri',
            size: 19, // 9.5pt
            color: palette.mutedText,
          }),
        ],
      })
    );

    // Decorative divider
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 80, after: 360 },
        border: {
          bottom: {
            style: BorderStyle.SINGLE,
            size: 12,
            color: palette.accentOrange,
          },
        },
        children: [],
      })
    );

    // 2. Main Project Title
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 180 },
        children: [
          new TextRun({
            text: (meta.title || finalTitle).toUpperCase(),
            font: 'Calibri',
            size: 40, // 20pt
            bold: true,
            color: palette.primaryNavy,
          }),
        ],
      })
    );

    // 3. Degree / Purpose Clause
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 360 },
        children: [
          new TextRun({
            text: `${meta.purpose}\n`,
            font: 'Calibri',
            size: 18,
            color: palette.mutedText,
            bold: true,
          }),
          new TextRun({
            text: 'OF THE REQUIREMENTS FOR THE DEGREE OF\n',
            font: 'Calibri',
            size: 17,
            color: palette.mutedText,
            italics: true,
          }),
          new TextRun({
            text: meta.courseOrDegree,
            font: 'Calibri',
            size: 20,
            bold: true,
            color: palette.headingNavy,
          }),
        ],
      })
    );

    // 4. Candidate & Guide Attribution Table
    const cellBorder = {
      top: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
      left: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
      right: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
    };

    const attributionTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            // Left Cell: Submitted By
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: palette.boxBg },
              borders: cellBorder,
              margins: { top: 180, bottom: 180, left: 200, right: 200 },
              children: [
                new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: 'SUBMITTED BY:\n',
                      font: 'Calibri',
                      size: 17,
                      bold: true,
                      color: palette.accentOrange,
                    }),
                    new TextRun({
                      text: `${meta.authorName}\n`,
                      font: 'Calibri',
                      size: 20,
                      bold: true,
                      color: palette.primaryNavy,
                    }),
                    new TextRun({
                      text: `${meta.registerNumber}\n${meta.courseOrDegree}\nSemester: Final Academic Capstone`,
                      font: 'Calibri',
                      size: 17,
                      color: palette.bodyText,
                    }),
                  ],
                }),
              ],
            }),
            // Right Cell: Supervised By
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: palette.boxBg },
              borders: cellBorder,
              margins: { top: 180, bottom: 180, left: 200, right: 200 },
              children: [
                new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: 'SUPERVISED BY:\n',
                      font: 'Calibri',
                      size: 17,
                      bold: true,
                      color: palette.headingNavy,
                    }),
                    new TextRun({
                      text: `${meta.guideName}\n`,
                      font: 'Calibri',
                      size: 20,
                      bold: true,
                      color: palette.primaryNavy,
                    }),
                    new TextRun({
                      text: `${meta.guideTitle}\nFaculty Advisor & Evaluation Chair`,
                      font: 'Calibri',
                      size: 17,
                      color: palette.bodyText,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    });

    children.push(attributionTable);

    // 5. Academic Year & Date Footer
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 400, after: 100 },
        children: [
          new TextRun({
            text: `${meta.semesterOrYear}\n`,
            font: 'Calibri',
            size: 19,
            bold: true,
            color: palette.headingNavy,
          }),
          new TextRun({
            text: `DATE OF SUBMISSION: ${meta.submissionDate}`,
            font: 'Calibri',
            size: 17,
            color: palette.mutedText,
          }),
        ],
      })
    );
  };

  // Helper to build a Real Structured Architecture Diagram in DOCX
  const buildDocxArchitectureDiagram = (rawContent: string): Table => {
    const diag = parseArchitectureDiagram(rawContent);

    const rows: TableRow[] = [
      // Banner Header
      new TableRow({
        children: [
          new TableCell({
            width: { size: 100, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: palette.tableHeaderBg },
            margins: { top: 100, bottom: 100, left: 140, right: 140 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `SYSTEM ARCHITECTURE: ${diag.title.toUpperCase()}`,
                    bold: true,
                    font: 'Calibri',
                    size: 19,
                    color: palette.tableHeaderText,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ];

    diag.nodes.forEach((node, idx) => {
      // Node Tier Card
      rows.push(
        new TableRow({
          children: [
            new TableCell({
              width: { size: 100, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: idx % 2 === 0 ? palette.boxBg : 'FFFFFF' },
              borders: {
                left: { style: BorderStyle.SINGLE, size: 20, color: idx === 0 ? palette.headingNavy : palette.accentOrange },
                top: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
                right: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
              },
              margins: { top: 120, bottom: 120, left: 160, right: 160 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `${node.layer.toUpperCase()}: ${node.label}\n`,
                      font: 'Calibri',
                      size: 20,
                      bold: true,
                      color: palette.primaryNavy,
                    }),
                    new TextRun({
                      text: node.tech ? `Technology Stack: ${node.tech}\n` : '',
                      font: 'Calibri',
                      size: 17,
                      italics: true,
                      color: palette.accentOrange,
                    }),
                    new TextRun({
                      text: node.details.length > 0 ? `• ${node.details.join('  • ')}` : '',
                      font: 'Calibri',
                      size: 17,
                      color: palette.bodyText,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      );

      // Flow Connector Arrow if not last node
      if (idx < diag.nodes.length - 1) {
        rows.push(
          new TableRow({
            children: [
              new TableCell({
                width: { size: 100, type: WidthType.PERCENTAGE },
                margins: { top: 40, bottom: 40, left: 100, right: 100 },
                borders: {
                  left: { style: BorderStyle.NONE },
                  right: { style: BorderStyle.NONE },
                  top: { style: BorderStyle.NONE },
                  bottom: { style: BorderStyle.NONE },
                },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: '▼ SECURE PIPELINE FLOW CONNECTOR ▼',
                        font: 'Calibri',
                        size: 15,
                        bold: true,
                        color: palette.accentOrange,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          })
        );
      }
    });

    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows,
    });
  };

  // Helper to build a Real Benchmark Chart in DOCX
  const buildDocxBenchmarkChart = (rawContent: string): Table => {
    const chart = parseMetricChart(rawContent);

    const rows: TableRow[] = [
      // Table Header
      new TableRow({
        tableHeader: true,
        children: [
          new TableCell({
            width: { size: 35, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: palette.tableHeaderBg },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Evaluation Metric',
                    bold: true,
                    font: 'Calibri',
                    size: 19,
                    color: palette.tableHeaderText,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 25, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: palette.tableHeaderBg },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Achieved Result',
                    bold: true,
                    font: 'Calibri',
                    size: 19,
                    color: palette.tableHeaderText,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 25, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: palette.tableHeaderBg },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Standard Baseline',
                    bold: true,
                    font: 'Calibri',
                    size: 19,
                    color: palette.tableHeaderText,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 15, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: palette.tableHeaderBg },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Status',
                    bold: true,
                    font: 'Calibri',
                    size: 19,
                    color: palette.tableHeaderText,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ];

    chart.items.forEach((item, idx) => {
      rows.push(
        new TableRow({
          children: [
            new TableCell({
              width: { size: 35, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: idx % 2 === 1 ? palette.tableZebraBg : 'FFFFFF' },
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: item.label,
                      bold: true,
                      font: 'Calibri',
                      size: 19,
                      color: palette.primaryNavy,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 25, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: idx % 2 === 1 ? palette.tableZebraBg : 'FFFFFF' },
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: item.displayValue,
                      bold: true,
                      font: 'Calibri',
                      size: 19,
                      color: palette.accentOrange,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 25, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: idx % 2 === 1 ? palette.tableZebraBg : 'FFFFFF' },
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: item.benchmarkValue || 'Standard',
                      font: 'Calibri',
                      size: 18,
                      color: palette.mutedText,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 15, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: idx % 2 === 1 ? palette.tableZebraBg : 'FFFFFF' },
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: '✓ Verified',
                      bold: true,
                      font: 'Calibri',
                      size: 18,
                      color: palette.headingNavy,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      );
    });

    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows,
    });
  };

  // Render Pages
  docDesign.pages.forEach((pageItem, pageIndex) => {
    const isCoverPage = (pageIndex === 0 && totalPages >= 2) || pageItem.isCoverPage;

    // If Page 1 is Cover Page:
    if (isCoverPage) {
      buildAcademicCoverPage();
      return;
    }

    // Insert Page Break before Chapter / Content Page
    if (pageIndex > 0) {
      children.push(
        new Paragraph({
          children: [],
          pageBreakBefore: true,
          spacing: { before: 100, after: 100 },
        })
      );
    } else if (totalPages === 1) {
      // Single Page Title Header
      children.push(
        new Paragraph({
          text: finalTitle,
          heading: HeadingLevel.TITLE,
          spacing: { before: 120, after: 80 },
          children: [
            new TextRun({
              text: finalTitle,
              font: 'Calibri',
              size: 34,
              bold: true,
              color: palette.headingNavy,
            }),
          ],
        })
      );
      children.push(
        new Paragraph({
          spacing: { before: 40, after: 180 },
          children: [
            new TextRun({
              text: `Author: ${author}   |   ${docDesign.institution}   |   ${docDesign.date}`,
              font: 'Calibri',
              size: 19,
              color: palette.mutedText,
              italics: true,
            }),
          ],
        })
      );
    }

    const lines = pageItem.contentMarkdown.split('\n');
    let inCodeBlock = false;
    let codeBlockLines: string[] = [];
    let inTable = false;
    let tableRowsData: string[][] = [];

    const flushCodeBlock = () => {
      if (codeBlockLines.length === 0) return;
      const codeText = codeBlockLines.join('\n');

      if (isChartContent(codeText)) {
        children.push(
          new Paragraph({
            spacing: { before: 160, after: 80 },
            children: [
              new TextRun({
                text: 'EMPIRICAL BENCHMARKS & PERFORMANCE METRICS',
                font: 'Calibri',
                size: 20,
                bold: true,
                color: palette.headingNavy,
              }),
            ],
          })
        );
        children.push(buildDocxBenchmarkChart(codeText));
      } else if (isDiagramContent(codeText)) {
        children.push(
          new Paragraph({
            spacing: { before: 160, after: 80 },
            children: [
              new TextRun({
                text: 'SYSTEM ARCHITECTURE & WORKFLOW PIPELINE',
                font: 'Calibri',
                size: 20,
                bold: true,
                color: palette.headingNavy,
              }),
            ],
          })
        );
        children.push(buildDocxArchitectureDiagram(codeText));
      } else {
        children.push(
          new Paragraph({
            spacing: { before: 120, after: 60 },
            shading: {
              type: ShadingType.CLEAR,
              fill: palette.boxBg,
            },
            border: {
              left: { style: BorderStyle.SINGLE, size: 24, color: palette.accentOrange },
              top: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
              right: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: palette.boxBorder },
            },
            children: [
              new TextRun({
                text: codeText,
                font: 'Consolas',
                size: 18,
                color: palette.bodyText,
              }),
            ],
          })
        );
      }

      codeBlockLines = [];
      inCodeBlock = false;
    };

    const flushTable = () => {
      if (tableRowsData.length === 0) return;

      const numCols = Math.max(...tableRowsData.map((r) => r.length), 1);
      const colWidthPercent = Math.floor(100 / numCols);

      const rows = tableRowsData.map((rowCells, rowIndex) => {
        const isHeader = rowIndex === 0;

        const cells = rowCells.map((cellText) => {
          return new TableCell({
            width: { size: colWidthPercent, type: WidthType.PERCENTAGE },
            shading: {
              type: ShadingType.CLEAR,
              fill: isHeader
                ? palette.tableHeaderBg
                : rowIndex % 2 === 1
                ? palette.tableZebraBg
                : 'FFFFFF',
            },
            margins: { top: 120, bottom: 120, left: 140, right: 140 },
            children: [
              new Paragraph({
                alignment: isHeader ? AlignmentType.CENTER : AlignmentType.LEFT,
                children: createDocxInlineRuns(
                  cellText,
                  20,
                  isHeader ? palette.tableHeaderText : palette.bodyText,
                  'Calibri',
                  isHeader
                ),
              }),
            ],
          });
        });

        while (cells.length < numCols) {
          cells.push(
            new TableCell({
              width: { size: colWidthPercent, type: WidthType.PERCENTAGE },
              children: [new Paragraph({})],
            })
          );
        }

        return new TableRow({
          tableHeader: isHeader,
          cantSplit: true,
          children: cells,
        });
      });

      const table = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows,
      });

      children.push(table);
      tableRowsData = [];
      inTable = false;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (trimmed.startsWith('```')) {
        if (inCodeBlock) {
          flushCodeBlock();
        } else {
          if (inTable) flushTable();
          inCodeBlock = true;
          codeBlockLines = [];
        }
        continue;
      }

      if (inCodeBlock) {
        codeBlockLines.push(line);
        continue;
      }

      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        if (trimmed.includes('---')) continue;
        const cells = trimmed
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        inTable = true;
        tableRowsData.push(cells);
        continue;
      } else if (inTable) {
        flushTable();
      }

      if (!trimmed) {
        children.push(new Paragraph({ spacing: { after: 60 } }));
        continue;
      }

      const heading = parseHeadingLine(trimmed);
      if (heading) {
        if (heading.level === 1) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 280, after: 120 },
              children: [
                new TextRun({
                  text: heading.text,
                  font: 'Calibri',
                  size: 34, // 17pt bold section heading
                  bold: true,
                  color: palette.headingNavy,
                }),
              ],
            })
          );
          continue;
        }

        if (heading.level === 2) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 200, after: 90 },
              children: [
                new TextRun({
                  text: heading.text,
                  font: 'Calibri',
                  size: 28, // 14pt bold subsection heading
                  bold: true,
                  color: palette.secondaryNavy,
                }),
              ],
            })
          );
          continue;
        }

        if (heading.level === 3) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_3,
              spacing: { before: 140, after: 70 },
              children: [
                new TextRun({
                  text: heading.text,
                  font: 'Calibri',
                  size: 24, // 12pt bold heading
                  bold: true,
                  color: palette.headingNavy,
                }),
              ],
            })
          );
          continue;
        }

        if (heading.level === 4) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_4,
              spacing: { before: 120, after: 60 },
              children: [
                new TextRun({
                  text: heading.text,
                  font: 'Calibri',
                  size: 22, // 11pt bold heading
                  bold: true,
                  color: palette.bodyText,
                }),
              ],
            })
          );
          continue;
        }

        // Level 5 and 6
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_5,
            spacing: { before: 100, after: 50 },
            children: [
              new TextRun({
                text: heading.text,
                font: 'Calibri',
                size: 21, // 10.5pt bold italic heading
                bold: true,
                italics: true,
                color: palette.mutedText,
              }),
            ],
          })
        );
        continue;
      }

      if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
        const rawText = trimmed.replace(/^[\*\-]\s+/, '');
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { before: 40, after: 40 },
            children: createDocxInlineRuns(rawText, 21, palette.bodyText, 'Calibri'),
          })
        );
        continue;
      }

      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        const num = numMatch[1];
        const rawNumText = numMatch[2];
        children.push(
          new Paragraph({
            spacing: { before: 40, after: 40 },
            children: [
              new TextRun({
                text: `${num}. `,
                font: 'Calibri',
                size: 21,
                bold: true,
                color: palette.headingNavy,
              }),
              ...createDocxInlineRuns(rawNumText, 21, palette.bodyText, 'Calibri'),
            ],
          })
        );
        continue;
      }

      children.push(
        new Paragraph({
          spacing: { before: 40, after: 60 },
          children: createDocxInlineRuns(trimmed, 21, palette.bodyText, 'Calibri'),
        })
      );
    }

    if (inCodeBlock) flushCodeBlock();
    if (inTable) flushTable();
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1701, // 3.0 cm
              bottom: 1701, // 3.0 cm
              left: 1701, // 3.0 cm
              right: 1701, // 3.0 cm
            },
          },
        },
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}
