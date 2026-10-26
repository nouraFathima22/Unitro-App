import { jsPDF } from 'jspdf';
import {
  DocumentDesign,
  DocumentThemeMode,
  parseAndPaginateMarkdown,
  parseHeadingLine,
  extractCoverPageMetadata,
} from './documentDesignSystem';
import {
  parseArchitectureDiagram,
  parseMetricChart,
  isDiagramContent,
  isChartContent,
} from './visualDiagramRenderer';

export interface PdfExportOptions {
  theme?: DocumentThemeMode;
  showPageNumbers?: boolean;
  authorName?: string;
  targetPageCount?: number;
  documentDesign?: DocumentDesign;
}

/**
 * UNITRO High-Precision Academic & Technical PDF Document Exporter
 * 
 * Generates:
 * - Dedicated Academic Cover Page on Page 1 (for multi-page reports) with university seal & double border
 * - Real vector-drawn Architecture & Workflow Diagrams (geometric boxes, directional arrows, badges)
 * - Real vector-drawn Empirical Benchmark & Metric Charts (colored progress bars, value markers)
 * - Clean tabular matrices with zebra shading and bold header bands
 * - Dual-theme support: Colour (Navy/Black/White/Orange) and White/B&W (High-Contrast Monochrome)
 */
export async function generateDocumentPdf(
  markdownOrDesign: string | DocumentDesign,
  titleOrOptions?: string | PdfExportOptions,
  maybeOptions?: PdfExportOptions
): Promise<Blob> {
  const options: PdfExportOptions =
    (typeof titleOrOptions === 'object' ? titleOrOptions : maybeOptions) || {};
  const explicitTitle = typeof titleOrOptions === 'string' ? titleOrOptions : undefined;

  const docDesign: DocumentDesign =
    typeof markdownOrDesign === 'object'
      ? markdownOrDesign
      : options.documentDesign ||
        parseAndPaginateMarkdown(
          markdownOrDesign,
          options.targetPageCount,
          options.theme || 'color',
          options.authorName
        );

  if (explicitTitle && !docDesign.title) {
    docDesign.title = explicitTitle;
  }

  const theme: DocumentThemeMode = options.theme || docDesign.theme || 'color';
  const author = options.authorName || docDesign.author || 'K. Noura Fathima';

  // Standard A4 dimensions in mm: 210 x 297
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  // Strictly enforce clean minimum 3 cm (30 mm) margin from ALL four physical page edges
  const margin = 30;
  const topMargin = 30;
  const bottomMargin = 30;
  const printableWidth = pageWidth - margin * 2; // 150 mm
  const printableHeight = pageHeight - topMargin - bottomMargin; // 237 mm
  const contentPadding = 5;
  const contentWidth = printableWidth - contentPadding * 2; // 140 mm
  const contentX = margin + contentPadding; // 35 mm

  // Design Tokens based on Theme Mode (no technical color codes leaked into text)
  const palette =
    theme === 'color'
      ? {
          primaryNavy: [15, 23, 42],      // Slate 900
          secondaryNavy: [30, 58, 138],   // Blue 900
          accentOrange: [234, 88, 12],    // Orange 600
          bodyText: [30, 41, 59],         // Slate 800
          mutedText: [100, 116, 139],     // Slate 500
          dividerLine: [226, 232, 240],   // Slate 200
          tableHeaderBg: [15, 23, 42],    // Slate 900
          tableHeaderText: [255, 255, 255],
          tableZebraBg: [248, 250, 252],  // Slate 50
          boxBg: [248, 250, 252],
          boxBorder: [203, 213, 225],     // Slate 300
          headerNavy: [15, 23, 42],
        }
      : {
          primaryNavy: [0, 0, 0],
          secondaryNavy: [30, 30, 30],
          accentOrange: [0, 0, 0],
          bodyText: [15, 23, 42],
          mutedText: [75, 85, 99],
          dividerLine: [209, 213, 219],
          tableHeaderBg: [0, 0, 0],
          tableHeaderText: [255, 255, 255],
          tableZebraBg: [243, 244, 246],
          boxBg: [255, 255, 255],
          boxBorder: [156, 163, 175],
          headerNavy: [0, 0, 0],
        };

  const finalTitle = docDesign.title || 'ACADEMIC & TECHNICAL PROJECT REPORT';
  const totalPages = docDesign.pages.length;

  // Running Header inside 3 cm safe border (no external branding, no title repeating)
  const drawRunningHeader = (_pageNumber: number) => {
    // Top hairline divider placed neatly inside the 3 cm border
    doc.setDrawColor(palette.dividerLine[0], palette.dividerLine[1], palette.dividerLine[2]);
    doc.setLineWidth(0.3);
    doc.line(contentX, margin + 8, pageWidth - contentX, margin + 8);
  };

  // Running Footer inside 3 cm safe border (clean academic page counter only)
  const drawRunningFooter = (pageNumber: number) => {
    // Bottom hairline divider placed neatly inside the 3 cm border
    doc.setDrawColor(palette.dividerLine[0], palette.dividerLine[1], palette.dividerLine[2]);
    doc.setLineWidth(0.3);
    doc.line(contentX, pageHeight - margin - 7, pageWidth - contentX, pageHeight - margin - 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(palette.mutedText[0], palette.mutedText[1], palette.mutedText[2]);
    doc.text(`— Page ${pageNumber} of ${totalPages} —`, pageWidth / 2, pageHeight - margin - 3, { align: 'center' });
  };

  // Render Cover Page (Dedicated Page 1 for multi-page reports)
  const drawAcademicCoverPage = () => {
    const meta = docDesign.coverPageMetadata || extractCoverPageMetadata(docDesign.fullMarkdown, author, finalTitle);

    // 1. Double Academic Frame Border strictly ON/INSIDE the 3 cm safe margin
    doc.setDrawColor(palette.primaryNavy[0], palette.primaryNavy[1], palette.primaryNavy[2]);
    doc.setLineWidth(0.8);
    doc.roundedRect(margin, margin, printableWidth, printableHeight, 1.5, 1.5, 'S');

    doc.setDrawColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin + 1.5, margin + 1.5, printableWidth - 3, printableHeight - 3, 1, 1, 'S');

    // 2. Institution Banner Header (Dynamic, tailored to topic)
    let y = margin + 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
    doc.text(meta.department.toUpperCase(), pageWidth / 2, y, { align: 'center' });

    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(palette.mutedText[0], palette.mutedText[1], palette.mutedText[2]);
    doc.text(meta.institution.toUpperCase(), pageWidth / 2, y, { align: 'center' });

    // 3. Central Academic Emblem (Clean academic crest)
    y += 20;
    doc.setFillColor(theme === 'color' ? 241 : 245, theme === 'color' ? 245 : 245, theme === 'color' ? 249 : 245);
    doc.setDrawColor(palette.secondaryNavy[0], palette.secondaryNavy[1], palette.secondaryNavy[2]);
    doc.setLineWidth(0.5);
    doc.circle(pageWidth / 2, y, 13, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    if (theme === 'color') {
      doc.setTextColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
    } else {
      doc.setTextColor(0, 0, 0);
    }
    doc.text('ACADEMIC', pageWidth / 2, y - 1.5, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
    doc.text('EXCELLENCE', pageWidth / 2, y + 2.5, { align: 'center' });

    // 4. Project Document Main Title (Large, professional, clearly visible)
    y += 28;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);

    const titleLines = doc.splitTextToSize((meta.title || finalTitle).toUpperCase(), contentWidth - 10);
    doc.text(titleLines, pageWidth / 2, y, { align: 'center' });

    y += titleLines.length * 7.5 + 4;

    // Accent line beneath title
    if (theme === 'color') {
      doc.setDrawColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
      doc.setLineWidth(1.0);
      doc.line(pageWidth / 2 - 20, y, pageWidth / 2 + 20, y);
    } else {
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.6);
      doc.line(pageWidth / 2 - 20, y, pageWidth / 2 + 20, y);
    }

    // 5. Degree / Purpose Clause
    y += 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(palette.mutedText[0], palette.mutedText[1], palette.mutedText[2]);
    doc.text(meta.purpose.toUpperCase(), pageWidth / 2, y, { align: 'center' });

    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.text('OF THE REQUIREMENTS FOR THE DEGREE OF', pageWidth / 2, y, { align: 'center' });

    y += 4.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
    doc.text(meta.courseOrDegree.toUpperCase(), pageWidth / 2, y, { align: 'center' });

    // 6. Candidate & Guide Attribution Blocks (Neatly inside 3 cm safe margin)
    y += 16;
    const boxGap = 6;
    const boxWidth = (contentWidth - boxGap) / 2;
    const boxHeight = 38;

    // Left Box: Submitted By
    const leftX = contentX;
    doc.setFillColor(palette.boxBg[0], palette.boxBg[1], palette.boxBg[2]);
    doc.setDrawColor(palette.boxBorder[0], palette.boxBorder[1], palette.boxBorder[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(leftX, y, boxWidth, boxHeight, 1.2, 1.2, 'FD');

    // Header bar on left box
    doc.setFillColor(theme === 'color' ? 241 : 240, theme === 'color' ? 245 : 240, theme === 'color' ? 249 : 240);
    doc.roundedRect(leftX, y, boxWidth, 6, 1.2, 1.2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    if (theme === 'color') {
      doc.setTextColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
    } else {
      doc.setTextColor(0, 0, 0);
    }
    doc.text('SUBMITTED BY', leftX + boxWidth / 2, y + 4.2, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
    doc.text(meta.authorName, leftX + boxWidth / 2, y + 14, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(palette.bodyText[0], palette.bodyText[1], palette.bodyText[2]);
    doc.text(meta.registerNumber, leftX + boxWidth / 2, y + 20, { align: 'center' });
    doc.text(meta.courseOrDegree, leftX + boxWidth / 2, y + 26, { align: 'center' });
    doc.text('Semester: Final Academic Capstone', leftX + boxWidth / 2, y + 32, { align: 'center' });

    // Right Box: Supervised By
    const rightX = leftX + boxWidth + boxGap;
    doc.setFillColor(palette.boxBg[0], palette.boxBg[1], palette.boxBg[2]);
    doc.setDrawColor(palette.boxBorder[0], palette.boxBorder[1], palette.boxBorder[2]);
    doc.roundedRect(rightX, y, boxWidth, boxHeight, 1.2, 1.2, 'FD');

    // Header bar on right box
    doc.setFillColor(theme === 'color' ? 241 : 240, theme === 'color' ? 245 : 240, theme === 'color' ? 249 : 240);
    doc.roundedRect(rightX, y, boxWidth, 6, 1.2, 1.2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    if (theme === 'color') {
      doc.setTextColor(palette.secondaryNavy[0], palette.secondaryNavy[1], palette.secondaryNavy[2]);
    } else {
      doc.setTextColor(0, 0, 0);
    }
    doc.text('SUPERVISED BY', rightX + boxWidth / 2, y + 4.2, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
    doc.text(meta.guideName, rightX + boxWidth / 2, y + 14, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(palette.bodyText[0], palette.bodyText[1], palette.bodyText[2]);
    doc.text(meta.guideTitle, rightX + boxWidth / 2, y + 20, { align: 'center' });
    doc.text('Department Advisor & Guide', rightX + boxWidth / 2, y + 26, { align: 'center' });
    doc.text('Faculty Advisor & Evaluation Chair', rightX + boxWidth / 2, y + 32, { align: 'center' });

    // 7. Footer Attribution
    y += boxHeight + 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
    doc.text(meta.semesterOrYear.toUpperCase(), pageWidth / 2, y, { align: 'center' });

    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(palette.mutedText[0], palette.mutedText[1], palette.mutedText[2]);
    doc.text(`DATE OF SUBMISSION: ${meta.submissionDate}`, pageWidth / 2, y, { align: 'center' });
  };

  // Helper to draw a REAL vector architecture diagram
  const drawVectorArchitectureDiagram = (rawContent: string, currentY: number): number => {
    const diag = parseArchitectureDiagram(rawContent);
    let y = currentY;

    // Outer Diagram Container
    const nodeCount = Math.min(diag.nodes.length, 4);
    const nodeHeight = 15;
    const arrowHeight = 5.5;
    const totalDiagramHeight = 9 + nodeCount * nodeHeight + (nodeCount - 1) * arrowHeight + 4;

    // Check overflow
    if (y + totalDiagramHeight > pageHeight - bottomMargin) {
      y = pageHeight - bottomMargin - totalDiagramHeight - 2;
    }

    // Outer Box
    doc.setFillColor(palette.boxBg[0], palette.boxBg[1], palette.boxBg[2]);
    doc.setDrawColor(palette.boxBorder[0], palette.boxBorder[1], palette.boxBorder[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(contentX, y, contentWidth, totalDiagramHeight, 1.5, 1.5, 'FD');

    // Title Bar
    doc.setFillColor(theme === 'color' ? 15 : 0, theme === 'color' ? 23 : 0, theme === 'color' ? 42 : 0);
    doc.roundedRect(contentX, y, contentWidth, 6.5, 1.5, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(diag.title.toUpperCase(), contentX + 4, y + 4.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(theme === 'color' ? 254 : 200, theme === 'color' ? 215 : 200, theme === 'color' ? 170 : 200);
    doc.text('ARCHITECTURE PIPELINE BLUEPRINT', contentX + contentWidth - 4, y + 4.6, { align: 'right' });

    let nodeY = y + 9.5;
    const nodeWidth = contentWidth - 8;
    const nodeX = contentX + 4;

    diag.nodes.slice(0, nodeCount).forEach((node, idx) => {
      // Draw Node Card
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(palette.boxBorder[0], palette.boxBorder[1], palette.boxBorder[2]);
      doc.setLineWidth(0.3);
      doc.roundedRect(nodeX, nodeY, nodeWidth, nodeHeight, 1.5, 1.5, 'FD');

      // Left Accent Color Strip
      if (theme === 'color') {
        const accent = idx === 0 ? palette.secondaryNavy : idx === nodeCount - 1 ? palette.accentOrange : palette.primaryNavy;
        doc.setFillColor(accent[0], accent[1], accent[2]);
      } else {
        doc.setFillColor(0, 0, 0);
      }
      doc.roundedRect(nodeX, nodeY, 3, nodeHeight, 1, 1, 'F');

      // Node Layer / Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
      doc.text(`${node.layer.toUpperCase()}: ${node.label}`, nodeX + 6, nodeY + 5);

      // Tech Stack
      if (node.tech) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(6.5);
        doc.setTextColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
        doc.text(node.tech, nodeX + 6, nodeY + 9.5);
      }

      // Details
      if (node.details.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(palette.bodyText[0], palette.bodyText[1], palette.bodyText[2]);
        doc.text(`• ${node.details.slice(0, 2).join('   • ')}`, nodeX + 6, nodeY + 13.5);
      }

      // Connector Arrow to Next Node
      if (idx < nodeCount - 1) {
        const arrowCenterX = nodeX + nodeWidth / 2;
        const arrowStartY = nodeY + nodeHeight;
        const arrowEndY = arrowStartY + arrowHeight - 1.5;

        doc.setDrawColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
        doc.setLineWidth(0.7);
        doc.line(arrowCenterX, arrowStartY, arrowCenterX, arrowEndY);

        // Arrowhead
        doc.setFillColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
        doc.triangle(
          arrowCenterX - 1.2, arrowEndY,
          arrowCenterX + 1.2, arrowEndY,
          arrowCenterX, arrowEndY + 1.5,
          'FD'
        );
      }

      nodeY += nodeHeight + arrowHeight;
    });

    return y + totalDiagramHeight + 4;
  };

  // Helper to draw a REAL vector metric & benchmark chart
  const drawVectorBenchmarkChart = (rawContent: string, currentY: number): number => {
    const chart = parseMetricChart(rawContent);
    let y = currentY;

    const itemsCount = Math.min(chart.items.length, 5);
    const rowHeight = 11;
    const totalChartHeight = 9 + itemsCount * rowHeight + 4;

    if (y + totalChartHeight > pageHeight - bottomMargin) {
      y = pageHeight - bottomMargin - totalChartHeight - 2;
    }

    // Outer Chart Box
    doc.setFillColor(palette.boxBg[0], palette.boxBg[1], palette.boxBg[2]);
    doc.setDrawColor(palette.boxBorder[0], palette.boxBorder[1], palette.boxBorder[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(contentX, y, contentWidth, totalChartHeight, 1.5, 1.5, 'FD');

    // Header Bar
    doc.setFillColor(theme === 'color' ? 15 : 0, theme === 'color' ? 23 : 0, theme === 'color' ? 42 : 0);
    doc.roundedRect(contentX, y, contentWidth, 6.5, 1.5, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(chart.title.toUpperCase(), contentX + 4, y + 4.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(theme === 'color' ? 254 : 200, theme === 'color' ? 215 : 200, theme === 'color' ? 170 : 200);
    doc.text('EMPIRICAL PERFORMANCE COMPARISON', contentX + contentWidth - 4, y + 4.6, { align: 'right' });

    let rowY = y + 9.5;
    const labelWidth = 44;
    const maxBarWidth = contentWidth - labelWidth - 34;

    chart.items.slice(0, itemsCount).forEach((item) => {
      // Metric Label
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
      const cleanLabel = item.label.length > 28 ? item.label.substring(0, 26) + '...' : item.label;
      doc.text(cleanLabel, contentX + 4, rowY + 4);

      // Sub-label / benchmark
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(palette.mutedText[0], palette.mutedText[1], palette.mutedText[2]);
      doc.text(item.benchmarkValue || 'Standard Baseline', contentX + 4, rowY + 8);

      // Background Track Bar
      const barX = contentX + labelWidth;
      const barY = rowY + 2;
      const barHeight = 4.5;

      doc.setFillColor(230, 235, 242);
      doc.roundedRect(barX, barY, maxBarWidth, barHeight, 1, 1, 'F');

      // Value Progress Bar
      const progressWidth = Math.max((item.percentage / 100) * maxBarWidth, 5);
      if (theme === 'color') {
        doc.setFillColor(palette.secondaryNavy[0], palette.secondaryNavy[1], palette.secondaryNavy[2]);
      } else {
        doc.setFillColor(0, 0, 0);
      }
      doc.roundedRect(barX, barY, progressWidth, barHeight, 1, 1, 'F');

      // Value Label
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      if (theme === 'color') {
        doc.setTextColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
      } else {
        doc.setTextColor(0, 0, 0);
      }
      doc.text(item.displayValue, barX + maxBarWidth + 4, rowY + 5);

      rowY += rowHeight;
    });

    return y + totalChartHeight + 4;
  };

  // Render each DocumentPage strictly onto its own A4 page
  docDesign.pages.forEach((pageItem, pageIndex) => {
    if (pageIndex > 0) {
      doc.addPage();
    }

    const currentPg = pageIndex + 1;
    const isCoverPage = (currentPg === 1 && totalPages >= 2) || pageItem.isCoverPage;

    if (isCoverPage) {
      drawAcademicCoverPage();
      return; // Completed Cover Page, proceed to next page
    }

    // Draw page border neatly INSIDE the 3 cm safe margin
    doc.setDrawColor(palette.boxBorder[0], palette.boxBorder[1], palette.boxBorder[2]);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, margin, printableWidth, printableHeight, 1.5, 1.5, 'S');

    let yPos = margin + 12;

    drawRunningHeader(currentPg);
    drawRunningFooter(currentPg);

    // If Page 1 in a single-page document, draw simple title block
    if (currentPg === 1 && totalPages === 1) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);

      const splitTitle = doc.splitTextToSize(finalTitle, contentWidth);
      doc.text(splitTitle, contentX, yPos);
      yPos += splitTitle.length * 6.5 + 2;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(palette.mutedText[0], palette.mutedText[1], palette.mutedText[2]);
      doc.text(`Author: ${author}  •  ${docDesign.institution}  •  ${docDesign.date}`, contentX, yPos);
      yPos += 4;

      if (theme === 'color') {
        doc.setDrawColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
        doc.setLineWidth(0.8);
        doc.line(contentX, yPos, contentX + 35, yPos);
        doc.setDrawColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
        doc.line(contentX + 37, yPos, contentX + 48, yPos);
      } else {
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.6);
        doc.line(contentX, yPos, contentX + 45, yPos);
      }
      yPos += 6;
    }

    // Process lines of this page's contentMarkdown
    const pageLines = pageItem.contentMarkdown.split('\n');
    let inCodeBlock = false;
    let codeBlockLines: string[] = [];
    let inTable = false;
    let tableRows: string[][] = [];

    const flushPageCodeBlock = () => {
      if (codeBlockLines.length === 0) return;
      const codeContent = codeBlockLines.join('\n');

      if (isChartContent(codeContent)) {
        yPos = drawVectorBenchmarkChart(codeContent, yPos);
      } else if (isDiagramContent(codeContent)) {
        yPos = drawVectorArchitectureDiagram(codeContent, yPos);
      } else {
        // Formatted technical code block
        doc.setFont('courier', 'normal');
        doc.setFontSize(7.5);
        const splitLines = doc.splitTextToSize(codeContent, contentWidth - 8);
        const boxHeight = splitLines.length * 3.5 + 8;

        if (yPos + boxHeight > pageHeight - bottomMargin - 10) {
          yPos = pageHeight - bottomMargin - boxHeight - 10;
        }

        doc.setFillColor(palette.boxBg[0], palette.boxBg[1], palette.boxBg[2]);
        doc.setDrawColor(palette.boxBorder[0], palette.boxBorder[1], palette.boxBorder[2]);
        doc.setLineWidth(0.3);
        doc.roundedRect(contentX, yPos, contentWidth, boxHeight, 1.2, 1.2, 'FD');

        doc.setTextColor(palette.bodyText[0], palette.bodyText[1], palette.bodyText[2]);
        doc.text(splitLines, contentX + 4, yPos + 6);
        yPos += boxHeight + 4;
      }

      codeBlockLines = [];
      inCodeBlock = false;
    };

    const flushPageTable = () => {
      if (tableRows.length === 0) return;
      const numCols = Math.max(...tableRows.map((r) => r.length), 1);
      const colWidth = contentWidth / numCols;
      const rowHeight = 6.5;

      tableRows.forEach((row, rowIndex) => {
        const isHeader = rowIndex === 0;

        if (isHeader) {
          doc.setFillColor(palette.tableHeaderBg[0], palette.tableHeaderBg[1], palette.tableHeaderBg[2]);
          doc.rect(contentX, yPos, contentWidth, rowHeight, 'F');
        } else if (rowIndex % 2 === 1) {
          doc.setFillColor(palette.tableZebraBg[0], palette.tableZebraBg[1], palette.tableZebraBg[2]);
          doc.rect(contentX, yPos, contentWidth, rowHeight, 'F');
        }

        doc.setDrawColor(palette.dividerLine[0], palette.dividerLine[1], palette.dividerLine[2]);
        doc.setLineWidth(0.2);
        doc.rect(contentX, yPos, contentWidth, rowHeight, 'S');

        row.forEach((cell, cellIdx) => {
          const cellX = contentX + cellIdx * colWidth;
          const cleanText = cell.replace(/[*_`#]/g, '').trim();

          doc.setFont('helvetica', isHeader ? 'bold' : 'normal');
          doc.setFontSize(isHeader ? 7.5 : 7);

          if (isHeader) {
            doc.setTextColor(palette.tableHeaderText[0], palette.tableHeaderText[1], palette.tableHeaderText[2]);
          } else {
            doc.setTextColor(palette.bodyText[0], palette.bodyText[1], palette.bodyText[2]);
          }

          const cellTextLines = doc.splitTextToSize(cleanText, colWidth - 4);
          doc.text(cellTextLines[0] || '', cellX + 2, yPos + 4.5);
        });

        yPos += rowHeight;
      });

      yPos += 4;
      tableRows = [];
      inTable = false;
    };

    for (let i = 0; i < pageLines.length; i++) {
      const line = pageLines[i];
      const trimmed = line.trim();

      // Guard against page boundary overflow (respect bottom 3 cm safe margin)
      if (yPos > pageHeight - bottomMargin - 12) {
        break;
      }

      // Handle Code Block / Visual Diagram fences
      if (trimmed.startsWith('```')) {
        if (inCodeBlock) {
          flushPageCodeBlock();
        } else {
          if (inTable) flushPageTable();
          inCodeBlock = true;
          codeBlockLines = [];
        }
        continue;
      }

      if (inCodeBlock) {
        codeBlockLines.push(line);
        continue;
      }

      // Handle Markdown Tables
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        if (trimmed.includes('---')) continue; // Skip delimiter row
        const cells = trimmed
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        inTable = true;
        tableRows.push(cells);
        continue;
      } else if (inTable) {
        flushPageTable();
      }

      // Empty Lines
      if (!trimmed) {
        yPos += 2.5;
        continue;
      }

      // Headings parsed cleanly without raw markdown symbols
      const parsedHeading = parseHeadingLine(trimmed);
      if (parsedHeading) {
        if (parsedHeading.level === 1) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(16);
          doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
          const splitH1 = doc.splitTextToSize(parsedHeading.text, contentWidth);
          doc.text(splitH1, contentX, yPos + 4.5);
          yPos += splitH1.length * 6;

          if (theme === 'color') {
            doc.setDrawColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
            doc.setLineWidth(0.8);
            doc.line(contentX, yPos + 1.5, contentX + 30, yPos + 1.5);
          }
          yPos += 5.5;
          continue;
        }

        if (parsedHeading.level === 2) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(12.5);
          if (theme === 'color') {
            doc.setTextColor(palette.secondaryNavy[0], palette.secondaryNavy[1], palette.secondaryNavy[2]);
          } else {
            doc.setTextColor(0, 0, 0);
          }
          const splitH2 = doc.splitTextToSize(parsedHeading.text, contentWidth);
          doc.text(splitH2, contentX, yPos + 3.5);
          yPos += splitH2.length * 5 + 3;
          continue;
        }

        if (parsedHeading.level === 3) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10.5);
          doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
          const splitH3 = doc.splitTextToSize(parsedHeading.text, contentWidth);
          doc.text(splitH3, contentX, yPos + 2.8);
          yPos += splitH3.length * 4.5 + 2.5;
          continue;
        }

        if (parsedHeading.level === 4) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(palette.bodyText[0], palette.bodyText[1], palette.bodyText[2]);
          const splitH4 = doc.splitTextToSize(parsedHeading.text, contentWidth);
          doc.text(splitH4, contentX, yPos + 2.5);
          yPos += splitH4.length * 4.2 + 2;
          continue;
        }

        // Level 5 & 6
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(palette.mutedText[0], palette.mutedText[1], palette.mutedText[2]);
        const splitH5 = doc.splitTextToSize(parsedHeading.text, contentWidth);
        doc.text(splitH5, contentX, yPos + 2.2);
        yPos += splitH5.length * 4 + 1.8;
        continue;
      }

      // Bullet points
      if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
        const rawBullet = trimmed.replace(/^[\*\-]\s+/, '');
        const cleanBullet = rawBullet.replace(/[*_`#]/g, '').trim();
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        if (theme === 'color') {
          doc.setTextColor(palette.accentOrange[0], palette.accentOrange[1], palette.accentOrange[2]);
        } else {
          doc.setTextColor(0, 0, 0);
        }
        doc.text('•', contentX + 1, yPos + 2.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(palette.bodyText[0], palette.bodyText[1], palette.bodyText[2]);
        const splitBullet = doc.splitTextToSize(cleanBullet, contentWidth - 7);
        doc.text(splitBullet, contentX + 5, yPos + 2.5);
        yPos += splitBullet.length * 4.2 + 1.6;
        continue;
      }

      // Numbered lists
      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        const num = numMatch[1];
        const numText = numMatch[2].replace(/[*_`#]/g, '').trim();

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(palette.headerNavy[0], palette.headerNavy[1], palette.headerNavy[2]);
        doc.text(`${num}.`, contentX + 1, yPos + 2.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(palette.bodyText[0], palette.bodyText[1], palette.bodyText[2]);
        const splitNum = doc.splitTextToSize(numText, contentWidth - 8);
        doc.text(splitNum, contentX + 6, yPos + 2.5);
        yPos += splitNum.length * 4.2 + 1.6;
        continue;
      }

      // Standard Paragraph
      const cleanPara = trimmed.replace(/[*_`#]/g, '').trim();
      if (!cleanPara) continue;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(palette.bodyText[0], palette.bodyText[1], palette.bodyText[2]);
      const splitPara = doc.splitTextToSize(cleanPara, contentWidth);
      doc.text(splitPara, contentX, yPos + 2.5);
      yPos += splitPara.length * 4.2 + 2.2;
    }

    if (inCodeBlock) flushPageCodeBlock();
    if (inTable) flushPageTable();
  });

  return doc.output('blob');
}

export const generateAcademicPdfBlob = generateDocumentPdf;
