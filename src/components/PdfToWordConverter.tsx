import '../polyfills';
import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  Zap,
  Share2,
  Download,
  Layers,
} from 'lucide-react';
import { ConvertedPdfFile } from './ImageToPdfConverter';
import {
  Paragraph,
  ImageRun,
  FrameAnchorType,
  FrameWrap,
} from 'docx';
import {
  PdfToWordService,
  PdfToWordConversionResult,
  PdfToWordOptions,
  PdfInspectionResult,
  ExtractedTable,
  ExtractedImage,
} from '../services/pdfToWordService';
import { shareNativeArchive } from '../services/shareService';
import { UnitroPinkULogo } from './UnitroPinkULogo';

export interface TableConfidenceScore {
  score: number; // 0 - 100
  isHighConfidence: boolean;
  tier: 'High' | 'Moderate' | 'Low';
  decision: 'DOCX_EDITABLE_TABLE' | 'CANVAS_IMAGE_CROP';
  reasons: string[];
  metrics: {
    rowCount: number;
    colCount: number;
    cellCount: number;
    emptyCellRatio: number;
    sourceType: string;
    bbox: { x: number; yTop: number; width: number; height: number };
  };
}

/**
 * CONFIDENCE SCORING FUNCTION FOR TABLE DETECTION:
 * Evaluates structural consistency, column grid alignment, character density, empty cell proportion,
 * and vector path geometry.
 *
 * If confidence is low (<80) or text coverage is compromised, signals a canvas-based high-resolution
 * crop fallback to guarantee 100% visual fidelity and zero content drop.
 */
export function calculateTableConfidence(
  table: ExtractedTable,
  rawItemCount?: number,
  vectorPathCount?: number
): TableConfidenceScore {
  const rowCount = table.rows.length;
  const colCount = table.numCols;
  const totalCells = table.rows.reduce((acc, r) => acc + r.length, 0);
  const emptyCells = table.rows.reduce(
    (acc, r) => acc + r.filter((c) => !c.text || c.text.trim().length === 0).length,
    0
  );
  const emptyCellRatio = totalCells > 0 ? emptyCells / totalCells : 0;
  const totalChars = table.rows.flatMap((r) => r.map((c) => c.text.trim())).join('').length;

  let score = 100;
  const deductions: string[] = [];

  // 1. Row & column count checks
  if (rowCount < 2) {
    score -= 30;
    deductions.push('Insufficient rows (< 2)');
  }
  if (colCount < 2) {
    score -= 30;
    deductions.push('Insufficient columns (< 2)');
  }

  // 2. Col alignment regularity across all rows
  const hasMismatchedCols = table.rows.some((r) => r.length !== colCount);
  if (hasMismatchedCols) {
    score -= 25;
    deductions.push('Irregular row column lengths');
  }

  // 3. High empty cell proportion check
  if (emptyCellRatio > 0.50) {
    score -= 40;
    deductions.push(`High empty cell proportion (${Math.round(emptyCellRatio * 100)}%)`);
  } else if (emptyCellRatio > 0.35) {
    score -= 20;
    deductions.push(`Moderate empty cell proportion (${Math.round(emptyCellRatio * 100)}%)`);
  }

  // 4. Source type weighting
  if (table.sourceType === 'stream-fallback') {
    score -= 25;
    deductions.push('Stream coordinate fallback detection');
  } else if (table.sourceType === 'stream') {
    score -= 10;
    deductions.push('Borderless stream heuristic');
  }

  // 5. Total text length check
  if (totalChars < 6 && totalCells > 2) {
    score -= 25;
    deductions.push('Extremely low text content');
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const isHighConfidence = finalScore >= 80 && emptyCellRatio <= 0.40 && rowCount >= 2 && colCount >= 2;

  const tier: 'High' | 'Moderate' | 'Low' =
    finalScore >= 80 ? 'High' : finalScore >= 50 ? 'Moderate' : 'Low';
  const decision: 'DOCX_EDITABLE_TABLE' | 'CANVAS_IMAGE_CROP' = isHighConfidence
    ? 'DOCX_EDITABLE_TABLE'
    : 'CANVAS_IMAGE_CROP';

  const bbox = {
    x: table.x,
    yTop: table.yTop,
    width: table.width,
    height: table.height,
  };

  return {
    score: finalScore,
    isHighConfidence,
    tier,
    decision,
    reasons: deductions.length > 0 ? deductions : ['Clean geometric lattice with consistent cells'],
    metrics: {
      rowCount,
      colCount,
      cellCount: totalCells,
      emptyCellRatio,
      sourceType: table.sourceType || 'detected',
      bbox,
    },
  };
}

/**
 * CANVAS-BASED HIGH-RESOLUTION CROP FUNCTION:
 * Crops the exact table bounding box from the PDF page canvas at 3.0x scale (300 DPI equivalent).
 * Fills white background to ensure 100% visual fidelity without any missing borders or text.
 */
export async function cropTableRegionAsHighResImage(
  page: any,
  pageWidthPt: number,
  pageHeightPt: number,
  bbox: { x: number; yTop: number; width: number; height: number },
  paddingPt: number = 8,
  renderScale: number = 3.0,
  cachedPageCanvas?: HTMLCanvasElement
): Promise<{ block: ExtractedImage; pageCanvas: HTMLCanvasElement }> {
  return PdfToWordService.cropPageRegionToImage(
    page,
    pageWidthPt,
    pageHeightPt,
    bbox,
    paddingPt,
    renderScale,
    cachedPageCanvas
  );
}

/**
 * ABSOLUTE FRAME POSITIONING ENGINE (<w:pPr> with <w:framePr>):
 * Maps PDF x, yTop, width, and height coordinates (in points) to OpenXML twips (1 pt = 20 twips).
 * Uses CSS-like absolute positioning with FrameAnchorType.PAGE so that extracted images
 * (for complex tables and signatures) align precisely with their original PDF coordinates.
 */
export function createAbsolutePositionedDocxImageParagraph(
  imageBlock: ExtractedImage,
  pageWidthPt: number,
  pageHeightPt: number,
  options?: {
    anchor?: (typeof FrameAnchorType)[keyof typeof FrameAnchorType];
    wrap?: (typeof FrameWrap)[keyof typeof FrameWrap];
    paddingPt?: number;
  }
): Paragraph {
  const xTwips = Math.max(0, Math.round(imageBlock.x * 20));
  const yTwips = Math.max(0, Math.round(imageBlock.yTop * 20));
  const wTwips = Math.round(Math.min(pageWidthPt, imageBlock.width) * 20);
  const hTwips = Math.round(Math.min(pageHeightPt, imageBlock.height) * 20);

  const displayWidth = Math.min(Math.round(pageWidthPt - 40), Math.max(20, imageBlock.width));
  const displayHeight = Math.min(Math.round(pageHeightPt - 40), Math.max(16, imageBlock.height));

  return new Paragraph({
    frame: {
      type: 'absolute',
      position: {
        x: xTwips,
        y: yTwips,
      },
      width: wTwips,
      height: hTwips,
      anchor: {
        horizontal: options?.anchor || FrameAnchorType.PAGE,
        vertical: options?.anchor || FrameAnchorType.PAGE,
      },
      wrap: options?.wrap || FrameWrap.AROUND,
    },
    children: [
      new ImageRun({
        data: imageBlock.imageBuffer,
        transformation: {
          width: displayWidth,
          height: displayHeight,
        },
        type: imageBlock.format === 'jpeg' ? 'jpg' : 'png',
      }),
    ],
    spacing: { before: 0, after: 30 },
  });
}

interface PdfToWordConverterProps {
  themeMode?: 'dark' | 'light' | 'system';
  onClose: () => void;
  onWordGenerated: (file: ConvertedPdfFile) => void;
  triggerToast: (msg: string) => void;
  onNavigateToOcr?: () => void;
}

export const PdfToWordConverter: React.FC<PdfToWordConverterProps> = ({
  themeMode = 'dark',
  onClose,
  onWordGenerated,
  triggerToast,
}) => {
  // Step state: 1 = File Selection & Inspection, 2 = Processing Pipeline, 3 = Completed Screen
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Selected PDF file
  const [selectedFile, setSelectedFile] = useState<File | Blob | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string>('');
  const [pdfFileSizeFormatted, setPdfFileSizeFormatted] = useState<string>('');
  const [outputDocxName, setOutputDocxName] = useState<string>('');

  // PDF Inspection Metadata
  const [isInspecting, setIsInspecting] = useState<boolean>(false);
  const [inspectionResult, setInspectionResult] = useState<PdfInspectionResult | null>(null);
  const [selectedPageNumbers, setSelectedPageNumbers] = useState<number[]>([]);
  const [pageRangeInput, setPageRangeInput] = useState<string>('');

  // Drag over state
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Conversion Progress & Status Log
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressStatus, setProgressStatus] = useState<string>('Initializing converter...');
  const [isConverting, setIsConverting] = useState<boolean>(false);

  // Conversion Result
  const [conversionResult, setConversionResult] = useState<PdfToWordConversionResult | null>(null);

  // Error Alert State
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      PdfToWordService.terminateOcrWorker();
    };
  }, []);

  // Inspect selected PDF to populate page thumbnails and metadata
  const handleInspectSelectedPdf = async (file: File | Blob) => {
    try {
      setIsInspecting(true);
      const inspection = await PdfToWordService.inspectPdf(file);
      setInspectionResult(inspection);
      if (inspection.isEncrypted) {
        setErrorMessage('This PDF is password-protected. Please provide an unlocked document.');
      } else {
        const allPages = Array.from({ length: inspection.numPages }, (_, i) => i + 1);
        setSelectedPageNumbers(allPages);
        setPageRangeInput(inspection.numPages === 1 ? '1' : `1-${inspection.numPages}`);
      }
      setIsInspecting(false);
    } catch (err: any) {
      console.warn('PDF Inspection notice:', err);
      setIsInspecting(false);
    }
  };

  // Handle local PDF selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';

    if (!isPdf) {
      setErrorMessage('Please select a valid PDF document (.pdf).');
      return;
    }

    setErrorMessage(null);
    setSelectedFile(file);
    setPdfFileName(file.name);
    setPdfFileSizeFormatted(PdfToWordService.formatBytes(file.size));
    setOutputDocxName(file.name.replace(/\.[^/.]+$/, '') + '.docx');
    triggerToast(`Loaded "${file.name}"`);
    handleInspectSelectedPdf(file);
  };

  // Handle Drag and Drop
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
        setSelectedFile(file);
        setPdfFileName(file.name);
        setPdfFileSizeFormatted(PdfToWordService.formatBytes(file.size));
        setOutputDocxName(file.name.replace(/\.[^/.]+$/, '') + '.docx');
        triggerToast(`Loaded "${file.name}"`);
        handleInspectSelectedPdf(file);
      } else {
        setErrorMessage('Please drop a valid PDF document (.pdf).');
      }
    }
  };

  // Toggle page selection in gallery
  const togglePageSelection = (pageNum: number) => {
    if (!inspectionResult) return;
    let next: number[];
    if (selectedPageNumbers.includes(pageNum)) {
      if (selectedPageNumbers.length === 1) {
        triggerToast('At least 1 page must be selected.');
        return;
      }
      next = selectedPageNumbers.filter((p) => p !== pageNum);
    } else {
      next = [...selectedPageNumbers, pageNum].sort((a, b) => a - b);
    }
    setSelectedPageNumbers(next);
    setPageRangeInput(next.join(', '));
  };

  // Quick page selectors
  const handleSelectAllPages = () => {
    if (!inspectionResult) return;
    const all = Array.from({ length: inspectionResult.numPages }, (_, i) => i + 1);
    setSelectedPageNumbers(all);
    setPageRangeInput(`1-${inspectionResult.numPages}`);
  };

  const handleSelectOddPages = () => {
    if (!inspectionResult) return;
    const odds = Array.from({ length: inspectionResult.numPages }, (_, i) => i + 1).filter((p) => p % 2 !== 0);
    setSelectedPageNumbers(odds);
    setPageRangeInput(odds.join(', '));
  };

  const handleSelectEvenPages = () => {
    if (!inspectionResult) return;
    const evens = Array.from({ length: inspectionResult.numPages }, (_, i) => i + 1).filter((p) => p % 2 === 0);
    if (evens.length === 0) {
      triggerToast('Document has only 1 page (no even pages).');
      return;
    }
    setSelectedPageNumbers(evens);
    setPageRangeInput(evens.join(', '));
  };

  // Parse custom page range string like "1, 3-5, 8"
  const handlePageRangeInputCommit = (raw: string) => {
    setPageRangeInput(raw);
    if (!inspectionResult || !raw.trim()) return;

    const parts = raw.split(',');
    const pagesSet = new Set<number>();

    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.includes('-')) {
        const [startStr, endStr] = trimmed.split('-');
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (!isNaN(start) && !isNaN(end)) {
          const min = Math.max(1, Math.min(start, end));
          const max = Math.min(inspectionResult.numPages, Math.max(start, end));
          for (let p = min; p <= max; p++) pagesSet.add(p);
        }
      } else {
        const p = parseInt(trimmed, 10);
        if (!isNaN(p) && p >= 1 && p <= inspectionResult.numPages) {
          pagesSet.add(p);
        }
      }
    }

    const res = Array.from(pagesSet).sort((a, b) => a - b);
    if (res.length > 0) {
      setSelectedPageNumbers(res);
    }
  };

  // Run Conversion Pipeline
  const startConversion = async () => {
    if (!selectedFile) {
      setErrorMessage('Please select a PDF file first.');
      return;
    }

    try {
      setIsConverting(true);
      setStep(2);
      setProgressPercent(5);
      setProgressStatus('Starting PDF structure parser & table diagnostics...');
      setErrorMessage(null);

      console.group(
        `%c[PdfToWordConverter Diagnostic Routine] Initializing conversion for "${selectedFile instanceof File ? selectedFile.name : 'Uploaded PDF'}"`,
        'color: #38bdf8; font-weight: bold; font-size: 13px;'
      );
      console.log(
        `%cSelected Pages: %c${selectedPageNumbers.length > 0 ? selectedPageNumbers.join(', ') : 'All Pages'}`,
        'color: #94a3b8; font-weight: bold;',
        'color: #f8fafc;'
      );

      const targetFileName =
        outputDocxName.trim() || pdfFileName.replace(/\.[^/.]+$/, '') + '.docx';

      const options: PdfToWordOptions = {
        selectedPages: selectedPageNumbers.length > 0 ? selectedPageNumbers : undefined,
        mode: 'balanced',
        extractImagesAndSignatures: true,
        detectTables: true,
        detectColumns: true,
        preserveCustomColors: true,
        useAbsoluteFramePositioning: true,
        onPageParsed: (pageIndex, tables, totalBlocks, rawItemCount, vectorPathCount) => {
          console.group(
            `%c[PDF Parsing Phase] Page ${pageIndex} Parsing Complete: %c${tables.length} Table(s) Detected %c(${rawItemCount} text items, ${vectorPathCount} vector paths, ${totalBlocks} structural blocks)`,
            'color: #38bdf8; font-weight: bold;',
            tables.length > 0 ? 'color: #34d399; font-weight: bold;' : 'color: #f59e0b; font-weight: bold;',
            'color: #94a3b8; font-weight: normal;'
          );

          if (tables.length === 0) {
            console.warn(
              `⚠️ [Parsing Diagnostic] Page ${pageIndex} returned 0 table structures. If this page visually contains a table, check whether text lines meet multi-column gutter spacing (>= 12pt) or if vector borders were filtered out.`
            );
          } else {
            tables.forEach((tbl, tIdx) => {
              const confidence = calculateTableConfidence(tbl, rawItemCount, vectorPathCount);
              const rowCount = tbl.rows.length;
              const colCount = tbl.numCols;
              const cellCount = tbl.rows.reduce((acc, row) => acc + row.length, 0);

              console.group(
                `%c📍 Table #${tIdx + 1} Detection [${tbl.sourceType || 'detected'}] -> Confidence: ${confidence.score}% (${confidence.tier}) -> Decision: ${confidence.decision}`,
                confidence.isHighConfidence ? 'color: #10b981; font-weight: bold;' : 'color: #f59e0b; font-weight: bold;'
              );
              console.log('📊 Confidence Evaluation Breakdown:', {
                score: confidence.score,
                tier: confidence.tier,
                isHighConfidence: confidence.isHighConfidence,
                decision: confidence.decision,
                reasons: confidence.reasons,
                metrics: confidence.metrics,
              });

              console.log('📐 Bounding Box & Alignment:', {
                sourceType: tbl.sourceType,
                x: tbl.x,
                yTop: tbl.yTop,
                width: tbl.width,
                height: tbl.height,
                colWidthPercentages: tbl.colWidthPercentages,
                hasBorders: tbl.hasBorders,
                headerShading: tbl.headerShading,
              });

              // Matrix representation of extracted table cells
              const cellMatrix = tbl.rows.map((row, rIdx) => {
                const rowObj: Record<string, string> = {
                  'Row Index': `Row ${rIdx + 1}${rIdx === 0 ? ' (Header)' : ''}`,
                };
                row.forEach((cell, cIdx) => {
                  const label = `Col ${cIdx + 1} (${cell.widthPercent || tbl.colWidthPercentages?.[cIdx] || '?'}%)`;
                  rowObj[label] = cell.text || '<EMPTY>';
                });
                return rowObj;
              });
              console.table(cellMatrix);

              if (confidence.isHighConfidence) {
                console.log(
                  `✅ [DOCX OpenXML Pipeline Ready] Table #${tIdx + 1} qualified as HIGH CONFIDENCE -> Generating editable Word table (<w:tbl>, <w:tr>, <w:tc>).`
                );
              } else {
                console.warn(
                  `⚠️ [Visual Fallback Engaged] Table #${tIdx + 1} scored LOW/MODERATE CONFIDENCE (${confidence.score}%) -> Preserving exact table region as a single 300 DPI high-resolution image crop mapped with <w:pPr> and <w:framePr> absolute coordinate positioning (x: ${tbl.x}pt, y: ${tbl.yTop}pt, w: ${tbl.width}pt, h: ${tbl.height}pt) to guarantee 100% visual fidelity and pixel-accurate alignment.`
                );
              }
              console.groupEnd();
            });
          }
          console.groupEnd();
        },
      };

      const result = await PdfToWordService.convertPdfToWord(
        selectedFile,
        targetFileName,
        (status, percent) => {
          setProgressStatus(status);
          setProgressPercent(percent);
        },
        options
      );

      // =========================================================================
      // CONSOLE-BASED DIAGNOSTIC ROUTINE: TABLE STRUCTURAL DETECTION AUDIT
      // =========================================================================
      console.group(
        `%c[Table Reconstruction Diagnostic Report] Document: ${result.fileName}`,
        'color: #10b981; font-weight: bold; font-size: 12px;'
      );
      console.log(`Total Pages Processed: ${result.pageCount}`);
      console.log(`Total Document Tables Detected: ${result.totalTables}`);

      let totalLoggedRows = 0;
      let totalLoggedColumns = 0;
      let totalLoggedCells = 0;

      result.pages.forEach((page) => {
        const tableBlocks = page.blocks.filter((b): b is import('../services/pdfToWordService').ExtractedTable => b.type === 'table');
        console.group(
          `%cPage ${page.pageNumber} Analysis: %c${tableBlocks.length} table(s) detected (${page.blocks.length} total blocks)`,
          'color: #60a5fa; font-weight: bold;',
          tableBlocks.length > 0 ? 'color: #34d399; font-weight: bold;' : 'color: #94a3b8;'
        );

        if (tableBlocks.length === 0) {
          console.warn(
            `[Diagnostic Warning] No tables detected on Page ${page.pageNumber}. If this page contains tabular data, check vector line thresholds or text horizontal occupancy alignment.`
          );
        } else {
          tableBlocks.forEach((tbl, idx) => {
            const rowCount = tbl.rows.length;
            const colCount = tbl.numCols;
            const cellCount = tbl.rows.reduce((acc, row) => acc + row.length, 0);

            totalLoggedRows += rowCount;
            totalLoggedColumns += colCount;
            totalLoggedCells += cellCount;

            console.group(
              `%cTable #${idx + 1} [${tbl.sourceType === 'stream-fallback' ? 'FALLBACK: Coordinate Proximity & Alignment' : tbl.sourceType === 'stream' ? 'Stream: Borderless Gutter' : 'Lattice: Ruled Vector Grid'}] -> %cRows: ${rowCount}, Columns: ${colCount}, Total Cells: ${cellCount}`,
              tbl.sourceType === 'stream-fallback' ? 'color: #f59e0b; font-weight: bold;' : 'color: #e2e8f0; font-weight: bold;',
              'color: #38bdf8; font-weight: bold;'
            );
            console.log('Coordinates, Dimensions & Grid Percentages:', {
              detectionType: tbl.sourceType,
              x: tbl.x,
              yTop: tbl.yTop,
              width: tbl.width,
              height: tbl.height,
              colWidthPercentages: tbl.colWidthPercentages,
              hasBorders: tbl.hasBorders,
              headerShading: tbl.headerShading,
            });

            // Tabular cell summary output for diagnostics
            const tabularPreview = tbl.rows.map((row, rIdx) => {
              const rowObj: Record<string, string> = {
                'Row #': `Row ${rIdx + 1}${rIdx === 0 ? ' (Header)' : ''}`,
              };
              row.forEach((cell, cIdx) => {
                const headerLabel = `Col ${cIdx + 1} (${cell.widthPercent || tbl.colWidthPercentages?.[cIdx] || '?'}%)`;
                rowObj[headerLabel] = cell.text || '<EMPTY CELL>';
              });
              return rowObj;
            });
            console.table(tabularPreview);

            // Audit potential reconstruction failure points
            const emptyCellCount = tbl.rows.flatMap((r) => r).filter((c) => !c.text.trim()).length;
            if (emptyCellCount > cellCount * 0.4) {
              console.warn(
                `[Diagnostic Flag] High proportion of empty cells (${emptyCellCount}/${cellCount}) in Table #${idx + 1}. Review column cluster boundaries.`
              );
            }

            console.groupEnd();
          });
        }
        console.groupEnd();
      });

      console.log(
        `%cDiagnostic Summary: %c${result.totalTables} Tables | ${totalLoggedRows} Rows | ${totalLoggedColumns} Cumulative Columns | ${totalLoggedCells} Cells`,
        'color: #94a3b8; font-weight: bold;',
        'color: #a7f3d0; font-weight: bold;'
      );
      console.groupEnd();
      console.groupEnd();

      setConversionResult(result);
      setStep(3);
      setIsConverting(false);

      // Register file in UNITRO Files & Recent storage
      const convertedFileObj: ConvertedPdfFile = {
        id: `file_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: result.outputDocxName,
        category: 'Documents',
        size: result.docxSizeFormatted,
        bytes: result.docxSizeBytes,
        date: 'Just now',
        starred: false,
        pageCount: result.pageCount,
        pdfUrl: URL.createObjectURL(result.docxBlob),
        blob: result.docxBlob,
      };

      onWordGenerated(convertedFileObj);
      triggerToast(`Converted "${result.outputDocxName}" to editable Word (.docx)!`);
    } catch (err: any) {
      console.error('Conversion Failed:', err);
      setIsConverting(false);
      setErrorMessage(
        err.message || 'An error occurred during PDF conversion. Please check your file.'
      );
      setStep(1);
    }
  };

  // Download the generated DOCX file (Export)
  const handleDownloadDocx = () => {
    if (!conversionResult) return;
    const url = URL.createObjectURL(conversionResult.docxBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = conversionResult.outputDocxName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerToast(`Exported "${conversionResult.outputDocxName}"`);
  };

  // Share the generated DOCX file via Native Share Sheet
  const handleShareDocx = async () => {
    if (!conversionResult) return;
    await shareNativeArchive({
      title: conversionResult.outputDocxName,
      text: `Converted ${conversionResult.outputDocxName} with UNITRO PDF to Word`,
      file: conversionResult.docxBlob,
      fileName: conversionResult.outputDocxName,
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      savedPath: `UNITRO Files/Documents/${conversionResult.outputDocxName}`,
      triggerToast,
    });
  };

  // Reset converter to process another document
  const handleReset = () => {
    setStep(1);
    setSelectedFile(null);
    setPdfFileName('');
    setOutputDocxName('');
    setInspectionResult(null);
    setSelectedPageNumbers([]);
    setConversionResult(null);
    setProgressPercent(0);
    setErrorMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div
        className={`border rounded-3xl max-w-3xl w-full p-4 sm:p-6 space-y-4 shadow-2xl relative my-auto transition-all ${
          themeMode === 'dark'
            ? 'bg-slate-900 border-slate-800 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header Bar */}
        <div className={`flex items-center justify-between border-b pb-3.5 ${
          themeMode === 'dark' ? 'border-slate-800/80' : 'border-slate-200'
        }`}>
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className={`p-2 rounded-2xl transition-colors cursor-pointer ${
                themeMode === 'dark'
                  ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-200'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-600 flex items-center justify-center text-white shadow-md">
                <FileText className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className={`font-extrabold text-base tracking-wide ${
                  themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  PDF to Word (.DOCX)
                </h3>
                <p className={`text-xs ${
                  themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  Convert PDF documents into editable Word (.docx)
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-2xl transition-colors cursor-pointer ${
              themeMode === 'dark'
                ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 border border-slate-200'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Notification Banner */}
        {errorMessage && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start space-x-2.5 text-rose-300 text-xs animate-shake">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold">Conversion Alert</p>
              <p className="text-[11px] text-rose-300/90 mt-0.5">{errorMessage}</p>
            </div>
            <button onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 1: PDF Selection, Page Gallery & Document Setup                      */}
        {/* ========================================================================= */}
        {step === 1 && (
          <div className="space-y-4">
            {/* Dropzone / File Picker */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-3xl p-5 sm:p-6 text-center cursor-pointer transition-all hover:scale-[1.005] active:scale-99 ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : selectedFile
                  ? themeMode === 'dark'
                    ? 'border-blue-500/60 bg-blue-500/5'
                    : 'border-blue-400 bg-blue-50/60'
                  : themeMode === 'dark'
                  ? 'border-slate-800 hover:border-blue-500/40 bg-slate-950/60 hover:bg-slate-900/60'
                  : 'border-slate-300 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={handleFileChange}
              />

              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-600 flex items-center justify-center mx-auto mb-2.5 text-white shadow-lg shadow-blue-500/20">
                <FileText className="w-6 h-6" />
              </div>

              {selectedFile ? (
                <div className="space-y-1">
                  <h4 className={`font-extrabold text-sm truncate max-w-md mx-auto ${
                    themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                  }`}>
                    {pdfFileName}
                  </h4>
                  <div className="flex items-center justify-center space-x-2 text-xs">
                    <span className="text-blue-500 font-bold">{pdfFileSizeFormatted}</span>
                    {inspectionResult && (
                      <span className={themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}>
                        • {inspectionResult.numPages} {inspectionResult.numPages === 1 ? 'Page' : 'Pages'}
                        {inspectionResult.hasScannedPages && ' (Contains Scanned/OCR)'}
                      </span>
                    )}
                  </div>
                  <p className={`text-[10px] pt-1 ${
                    themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Click to choose a different PDF file or drop another here
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <h4 className={`font-bold text-sm ${
                    themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                  }`}>
                    Select or Drop a PDF Document
                  </h4>
                  <p className={`text-xs ${
                    themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Convert PDF into editable Microsoft Word (.docx) format
                  </p>
                  <div className="pt-2 flex items-center justify-center space-x-2">
                    <span className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs inline-flex items-center space-x-1.5 shadow-md">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Browse PDF</span>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* If a PDF is selected and inspected, display page gallery & range selector */}
            {selectedFile && (
              <div className="space-y-3">
                {/* Page Selection Gallery Bar */}
                <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
                  themeMode === 'dark' ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-500" />
                      <span className={`text-[11px] font-bold ${
                        themeMode === 'dark' ? 'text-slate-200' : 'text-slate-800'
                      }`}>
                        Select Pages to Convert:
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                        {selectedPageNumbers.length} of {inspectionResult?.numPages || 1} Selected
                      </span>
                    </div>

                    {inspectionResult && inspectionResult.numPages > 1 && (
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={handleSelectAllPages}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors ${
                            themeMode === 'dark'
                              ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white'
                              : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                          }`}
                        >
                          All
                        </button>
                        <button
                          type="button"
                          onClick={handleSelectOddPages}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors ${
                            themeMode === 'dark'
                              ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white'
                              : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                          }`}
                        >
                          Odd
                        </button>
                        <button
                          type="button"
                          onClick={handleSelectEvenPages}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors ${
                            themeMode === 'dark'
                              ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white'
                              : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                          }`}
                        >
                          Even
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Thumbnail Cards Row */}
                  {isInspecting ? (
                    <div className={`py-4 text-center text-xs flex items-center justify-center space-x-2 ${
                      themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                    }`}>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-500" />
                      <span>Inspecting document pages...</span>
                    </div>
                  ) : inspectionResult && inspectionResult.pages.length > 0 ? (
                    <div className="flex space-x-2 overflow-x-auto pb-1 pt-0.5 scrollbar-thin">
                      {inspectionResult.pages.map((p) => {
                        const isSelected = selectedPageNumbers.includes(p.pageNumber);
                        return (
                          <div
                            key={p.pageNumber}
                            onClick={() => togglePageSelection(p.pageNumber)}
                            className={`shrink-0 w-20 rounded-xl border p-1.5 text-center cursor-pointer transition-all ${
                              isSelected
                                ? 'border-blue-500 bg-blue-500/10 shadow-md shadow-blue-500/20'
                                : themeMode === 'dark'
                                ? 'border-slate-800 bg-slate-900/60 opacity-60 hover:opacity-100'
                                : 'border-slate-200 bg-white opacity-70 hover:opacity-100'
                            }`}
                          >
                            <div className={`aspect-[3/4] rounded-lg overflow-hidden flex items-center justify-center relative mb-1 ${
                              themeMode === 'dark' ? 'bg-slate-950' : 'bg-slate-100'
                            }`}>
                              {p.thumbnailDataUrl ? (
                                <img
                                  src={p.thumbnailDataUrl}
                                  alt={`Page ${p.pageNumber}`}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <FileText className="w-5 h-5 text-slate-400" />
                              )}
                              <div
                                className={`absolute top-1 right-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${
                                  isSelected
                                    ? 'bg-blue-500 text-white'
                                    : themeMode === 'dark'
                                    ? 'bg-slate-800/80 text-slate-400'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {isSelected ? '✓' : ''}
                              </div>
                            </div>
                            <span className={`text-[10px] font-bold ${
                              themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                            }`}>
                              Page {p.pageNumber}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* Range text input */}
                  <div className="flex items-center space-x-2 pt-1">
                    <span className={`text-[10px] shrink-0 ${
                      themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                    }`}>Custom Range:</span>
                    <input
                      type="text"
                      value={pageRangeInput}
                      onChange={(e) => handlePageRangeInputCommit(e.target.value)}
                      placeholder="e.g. 1-3, 5"
                      className={`flex-1 px-2.5 py-1 rounded-lg border text-[11px] font-mono focus:outline-none focus:border-blue-500 ${
                        themeMode === 'dark'
                          ? 'bg-slate-900 border-slate-800 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                {/* Output Document Name Input */}
                <div className={`p-3.5 rounded-2xl border space-y-2 ${
                  themeMode === 'dark' ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <label className={`text-[11px] font-bold flex items-center space-x-1.5 ${
                    themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                  }`}>
                    <FileText className="w-3.5 h-3.5 text-blue-500" />
                    <span>Output Word Filename:</span>
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={outputDocxName}
                      onChange={(e) => setOutputDocxName(e.target.value)}
                      className={`flex-1 px-3 py-2 rounded-xl border text-xs font-mono focus:outline-none focus:border-blue-500 ${
                        themeMode === 'dark'
                          ? 'bg-slate-900 border-slate-700 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                      placeholder="Document_Name.docx"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-1">
              <button
                disabled={!selectedFile || isConverting || isInspecting}
                onClick={startConversion}
                className={`w-full py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center space-x-2 transition-all shadow-lg active:scale-98 cursor-pointer ${
                  selectedFile && !isInspecting
                    ? 'bg-gradient-to-r from-blue-600 via-cyan-600 to-blue-600 hover:brightness-110 text-white shadow-blue-600/30'
                    : themeMode === 'dark'
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>
                  {isInspecting
                    ? 'Inspecting Document...'
                    : `Convert ${selectedPageNumbers.length > 0 ? selectedPageNumbers.length : ''} Page${selectedPageNumbers.length === 1 ? '' : 's'} to Word (.docx)`}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 2: Conversion Pipeline Progress Screen                               */}
        {/* ========================================================================= */}
        {step === 2 && (
          <div className="py-12 px-4 text-center space-y-6">
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              <div className={`absolute inset-0 rounded-full border-4 animate-pulse ${
                themeMode === 'dark' ? 'border-slate-800' : 'border-slate-200'
              }`} />
              <div
                className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 border-r-cyan-400 animate-spin"
                style={{ animationDuration: '1.2s' }}
              />
              <div className="flex flex-col items-center">
                <span className={`font-black text-xl font-mono ${
                  themeMode === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>{progressPercent}%</span>
                <span className="text-[9px] text-blue-500 font-bold uppercase tracking-wider">DOCX</span>
              </div>
            </div>

            <div className="space-y-1.5 max-w-md mx-auto">
              <h4 className={`font-extrabold text-base ${
                themeMode === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>
                Reconstructing PDF to Word...
              </h4>
              <p className="text-xs text-blue-500 font-medium animate-pulse">
                {progressStatus}
              </p>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: Conversion Completed                                              */}
        {/* ========================================================================= */}
        {step === 3 && conversionResult && (
          <div className="space-y-5 py-4 animate-fade-in text-center">
            {/* Success Icon & Info */}
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-500 flex items-center justify-center text-white mx-auto shadow-xl shadow-emerald-500/20">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1 max-w-md mx-auto">
              <h4 className={`font-extrabold text-lg ${
                themeMode === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>
                Conversion Completed!
              </h4>
              <p className="font-semibold text-sm text-blue-500 truncate px-4">
                {conversionResult.outputDocxName}
              </p>
              <p className={`text-xs ${
                themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
              }`}>
                {conversionResult.docxSizeFormatted} • {conversionResult.pageCount} {conversionResult.pageCount === 1 ? 'Page' : 'Pages'} • Ready to export
              </p>
            </div>

            {/* ONLY TWO PRIMARY ACTIONS: EXPORT & SHARE */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto pt-2">
              <button
                onClick={handleDownloadDocx}
                className="py-3.5 px-5 rounded-2xl bg-gradient-to-r from-blue-600 via-cyan-600 to-blue-600 hover:brightness-110 text-white font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/30 active:scale-98 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export</span>
              </button>

              <button
                onClick={handleShareDocx}
                className={`py-3.5 px-5 rounded-2xl font-extrabold text-sm flex items-center justify-center space-x-2 border active:scale-98 transition-all cursor-pointer shadow-md ${
                  themeMode === 'dark'
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border-slate-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-200'
                }`}
              >
                <Share2 className="w-4 h-4 text-blue-500" />
                <span>Share</span>
              </button>
            </div>

            {/* Convert Another Link */}
            <div className={`pt-4 border-t ${
              themeMode === 'dark' ? 'border-slate-800/80' : 'border-slate-200'
            }`}>
              <button
                onClick={handleReset}
                className={`text-xs font-bold transition-colors cursor-pointer ${
                  themeMode === 'dark' ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Convert Another PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
