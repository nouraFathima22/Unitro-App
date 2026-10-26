import '../polyfills';
import {
  PDFDocument,
  PDFName,
  PDFDict,
  PDFStream,
  PDFArray,
} from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import {
  Paragraph,
  ImageRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  TextRun,
  FrameAnchorType,
  FrameWrap,
} from 'docx';

export type DocxAlignment = (typeof AlignmentType)[keyof typeof AlignmentType] | any;

export interface ExtractedSignature {
  id?: string;
  x: number; // PDF x coordinate in points
  yTop: number; // PDF y coordinate from top in points
  width: number; // PDF width in points
  height: number; // PDF height in points
  imageBuffer: Uint8Array;
  format: 'png' | 'jpeg';
  isSignature: boolean;
  aspectRatio: number;
  caption?: string;
  mappedDocxPosition?: {
    leftIndentTwips: number;
    spacingBeforeTwips: number;
    spacingAfterTwips: number;
    targetWidthPt: number;
    targetHeightPt: number;
    alignment: DocxAlignment;
  };
}

export interface DocxPageMarginConfig {
  topPt: number;
  bottomPt: number;
  leftPt: number;
  rightPt: number;
}

export const DEFAULT_DOCX_MARGINS: DocxPageMarginConfig = {
  topPt: 36, // 720 twips = 0.5 in
  bottomPt: 36,
  leftPt: 36,
  rightPt: 36,
};

/**
 * SignatureExtractor: Complete, multi-engine graphic & handwritten signature extraction pipeline.
 * Features:
 * 1. PDF-lib XObject and stream inspection for embedded raster images (JPEG, PNG, FlateDecode).
 * 2. High-resolution canvas non-text ink & vector stroke clustering (captures handwritten ink signatures, drawn seals, vector signatures).
 * 3. Exact coordinate mapping from PDF bounding coordinates to DOCX printable margins.
 * 4. Side-by-side signature pairing and balanced Word table generation.
 */
export class SignatureExtractor {
  /**
   * Primary entry point: Extracts all embedded images and handwritten signatures from a PDF page
   * combining pdf-lib XObject inspection, PDF.js operator lists, and canvas ink clustering.
   */
  public static async extractAllImagesAndSignatures(
    pdfLibDoc: PDFDocument | null,
    pdfPage: pdfjsLib.PDFPageProxy,
    pageIndex: number,
    pageWidthPt: number,
    pageHeightPt: number,
    rawTextItems: Array<{ x: number; yTop: number; width: number; height: number; str?: string }>,
    margins: DocxPageMarginConfig = DEFAULT_DOCX_MARGINS
  ): Promise<ExtractedSignature[]> {
    const results: ExtractedSignature[] = [];

    // 1. Direct PDF XObject Stream Scan (pdf-lib)
    if (pdfLibDoc) {
      try {
        const xObjSigs = await this.scanPageForSignaturesWithPdfLib(
          pdfLibDoc,
          pageIndex,
          pageWidthPt,
          pageHeightPt,
          margins
        );
        for (const sig of xObjSigs) {
          results.push(sig);
        }
      } catch (err) {
        console.warn(`Page ${pageIndex} pdf-lib signature scan warning:`, err);
      }
    }

    // 2. Direct PDF.js Operator List Inspection
    try {
      const opList = await pdfPage.getOperatorList();
      const opImages = await this.extractImagesFromOperatorList(
        pdfPage,
        opList,
        pageWidthPt,
        pageHeightPt,
        margins
      );
      for (const opImg of opImages) {
        const alreadyExists = results.some(
          (r) =>
            Math.abs(r.x - opImg.x) < 30 &&
            Math.abs(r.yTop - opImg.yTop) < 30 &&
            Math.abs(r.width - opImg.width) < 40
        );
        if (!alreadyExists) {
          results.push(opImg);
        }
      }
    } catch (err) {
      console.warn(`Page ${pageIndex} operator list image extraction warning:`, err);
    }

    // 3. High-Resolution Canvas Ink / Vector Signature Extraction (Fallback & Complement for drawn/vector strokes)
    try {
      const canvasSignatures = await this.detectAndCropCanvasSignatures(
        pdfPage,
        rawTextItems,
        pageWidthPt,
        pageHeightPt,
        margins
      );
      for (const cs of canvasSignatures) {
        const alreadyExists = results.some(
          (r) =>
            Math.abs(r.x - cs.x) < 45 &&
            Math.abs(r.yTop - cs.yTop) < 45
        );
        if (!alreadyExists) {
          results.push(cs);
        }
      }
    } catch (err) {
      console.warn(`Page ${pageIndex} canvas signature detection warning:`, err);
    }

    // 4. Associate nearby text captions with signatures (e.g. Signer Name, Designation)
    for (const sig of results) {
      if (sig.isSignature || sig.yTop >= pageHeightPt * 0.35) {
        const candidateTexts = rawTextItems.filter(
          (it) =>
            it.yTop >= sig.yTop + sig.height - 4 &&
            it.yTop <= sig.yTop + sig.height + 45 &&
            Math.abs((it.x + it.width / 2) - (sig.x + sig.width / 2)) < Math.max(90, sig.width * 0.9) &&
            it.str && it.str.trim()
        );
        if (candidateTexts.length > 0) {
          candidateTexts.sort((a, b) => {
            if (Math.abs(a.yTop - b.yTop) > 2) return a.yTop - b.yTop;
            return a.x - b.x;
          });
          sig.caption = candidateTexts.map((c) => c.str.trim()).filter(Boolean).join(' ');
        }
      }
    }

    // Sort by vertical position
    return results.sort((a, b) => {
      if (Math.abs(a.yTop - b.yTop) > 6) return a.yTop - b.yTop;
      return a.x - b.x;
    });
  }

  /**
   * Scans a PDF page using pdf-lib XObject inspection
   */
  public static async scanPageForSignaturesWithPdfLib(
    pdfLibDoc: PDFDocument,
    pageIndex: number,
    pageWidthPt: number,
    pageHeightPt: number,
    margins: DocxPageMarginConfig = DEFAULT_DOCX_MARGINS
  ): Promise<ExtractedSignature[]> {
    const results: ExtractedSignature[] = [];
    const pages = pdfLibDoc.getPages();
    if (pageIndex < 1 || pageIndex > pages.length) return results;

    const page = pages[pageIndex - 1];
    const pageNode = page.node;
    const context = pdfLibDoc.context;

    // 1. Resolve Resources Dictionary
    const resourcesRefOrDict = pageNode.get(PDFName.of('Resources'));
    if (!resourcesRefOrDict) return results;
    const resources = context.lookup(resourcesRefOrDict);
    if (!(resources instanceof PDFDict)) return results;

    // 2. Resolve XObject Dictionary
    const xObjectRefOrDict = resources.get(PDFName.of('XObject'));
    if (!xObjectRefOrDict) return results;
    const xObjectDict = context.lookup(xObjectRefOrDict);
    if (!(xObjectDict instanceof PDFDict)) return results;

    // 3. Parse Content Streams to locate transformation matrices (cm operators) preceding Do operators
    const contentsRefOrArray = pageNode.get(PDFName.of('Contents'));
    const contentStreams: PDFStream[] = [];
    if (contentsRefOrArray) {
      const contents = context.lookup(contentsRefOrArray);
      if (contents instanceof PDFStream) {
        contentStreams.push(contents);
      } else if (contents instanceof PDFArray) {
        for (let i = 0; i < contents.size(); i++) {
          const item = context.lookup(contents.get(i));
          if (item instanceof PDFStream) contentStreams.push(item);
        }
      }
    }

    const placementMap = new Map<
      string,
      Array<{ x: number; yTop: number; width: number; height: number }>
    >();

    for (const stream of contentStreams) {
      try {
        const streamBytes = stream.getContents();
        const contentStr = new TextDecoder('latin1').decode(streamBytes);

        // Regex matching: a b c d e f cm ... /Name Do
        const opRegex =
          /([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+cm(?:\s*[\r\n\s\w\d\[\]<>/#\.-]*?)\/([A-Za-z0-9_]+)\s+Do/g;
        let match;
        while ((match = opRegex.exec(contentStr)) !== null) {
          const a = parseFloat(match[1]);
          const b = parseFloat(match[2]);
          const c = parseFloat(match[3]);
          const d = parseFloat(match[4]);
          const e = parseFloat(match[5]);
          const f = parseFloat(match[6]);
          const imgName = match[7];

          const renderedW = Math.sqrt(a * a + b * b) || Math.abs(a);
          const renderedH = Math.sqrt(c * c + d * d) || Math.abs(d);
          const renderedX = Math.max(0, e);
          const renderedYTop = Math.max(0, pageHeightPt - (f + renderedH));

          if (!placementMap.has(imgName)) placementMap.set(imgName, []);
          placementMap.get(imgName)!.push({
            x: renderedX,
            yTop: renderedYTop,
            width: renderedW,
            height: renderedH,
          });
        }
      } catch (streamErr) {
        console.warn('pdf-lib stream parse error:', streamErr);
      }
    }

    // 4. Inspect each XObject entry
    const entries = xObjectDict.entries();
    for (const [nameKey, valRef] of entries) {
      try {
        const nameStr = nameKey.decodeText ? nameKey.decodeText() : nameKey.asString().replace(/^\//, '');
        const xObject = context.lookup(valRef);

        if (!xObject || !(xObject instanceof PDFStream || xObject instanceof PDFDict)) continue;

        const dict = xObject instanceof PDFStream ? xObject.dict : xObject;
        const subtype = dict.get(PDFName.of('Subtype'));
        if (!subtype || (subtype instanceof PDFName && subtype.asString() !== '/Image')) continue;

        const widthVal = dict.get(PDFName.of('Width'));
        const heightVal = dict.get(PDFName.of('Height'));
        const pixelWidth = (widthVal as any)?.numberValue || (widthVal as any)?.value || 0;
        const pixelHeight = (heightVal as any)?.numberValue || (heightVal as any)?.value || 0;

        if (pixelWidth < 6 || pixelHeight < 6) continue;

        const filter = dict.get(PDFName.of('Filter'));
        const filterStr = filter
          ? filter instanceof PDFName
            ? filter.asString()
            : filter.toString()
          : '';
        const isJpeg = filterStr.includes('DCTDecode');

        let rawBytes: Uint8Array | null = null;
        if (xObject instanceof PDFStream) {
          rawBytes = (xObject as any).getContents();
        }

        if (!rawBytes || rawBytes.length === 0) continue;

        const placements = placementMap.get(nameStr) || [
          {
            x: Math.max(30, (pageWidthPt - (pixelWidth * 72) / 120) / 2),
            yTop: pageHeightPt * 0.6,
            width: Math.min(pageWidthPt * 0.8, (pixelWidth * 72) / 120),
            height: Math.min(pageHeightPt * 0.4, (pixelHeight * 72) / 120),
          },
        ];

        for (const plc of placements) {
          if (plc.width >= pageWidthPt * 0.95 && plc.height >= pageHeightPt * 0.95) {
            continue; // Skip full page backgrounds
          }

          const aspectRatio = plc.width / Math.max(1, plc.height);
          const isSignatureBounds =
            plc.width <= pageWidthPt * 0.7 &&
            plc.height <= 180 &&
            plc.width >= 20 &&
            plc.height >= 10;
          const isLowerPortion = plc.yTop >= pageHeightPt * 0.35;

          const isSignature =
            (isLowerPortion && isSignatureBounds) ||
            (aspectRatio >= 1.05 && aspectRatio <= 6.5 && isSignatureBounds);

          let finalBuffer: Uint8Array = rawBytes;
          let finalFormat: 'png' | 'jpeg' = isJpeg ? 'jpeg' : 'png';

          if (isJpeg && rawBytes[0] === 0xff && rawBytes[1] === 0xd8) {
            finalFormat = 'jpeg';
            finalBuffer = rawBytes;
          } else {
            try {
              const canvas = document.createElement('canvas');
              canvas.width = pixelWidth;
              canvas.height = pixelHeight;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                const imgData = ctx.createImageData(pixelWidth, pixelHeight);
                if (rawBytes.length === pixelWidth * pixelHeight * 4) {
                  imgData.data.set(rawBytes);
                } else if (rawBytes.length === pixelWidth * pixelHeight * 3) {
                  let s = 0,
                    d = 0;
                  while (s < rawBytes.length) {
                    imgData.data[d] = rawBytes[s];
                    imgData.data[d + 1] = rawBytes[s + 1];
                    imgData.data[d + 2] = rawBytes[s + 2];
                    imgData.data[d + 3] = 255;
                    s += 3;
                    d += 4;
                  }
                } else if (rawBytes.length >= pixelWidth * pixelHeight) {
                  let s = 0,
                    d = 0;
                  while (s < pixelWidth * pixelHeight) {
                    const v = rawBytes[s];
                    imgData.data[d] = v;
                    imgData.data[d + 1] = v;
                    imgData.data[d + 2] = v;
                    imgData.data[d + 3] = 255;
                    s += 1;
                    d += 4;
                  }
                }
                ctx.putImageData(imgData, 0, 0);
                const dataUrl = canvas.toDataURL('image/png');
                const base64Data = dataUrl.split(',')[1];
                if (base64Data) {
                  const binStr = atob(base64Data);
                  const bytes = new Uint8Array(binStr.length);
                  for (let b = 0; b < binStr.length; b++) bytes[b] = binStr.charCodeAt(b);
                  finalBuffer = bytes;
                  finalFormat = 'png';
                }
              }
            } catch {
              // fallback to rawBytes
            }
          }

          const item: ExtractedSignature = {
            id: `xobj_${nameStr}_${Math.round(plc.x)}_${Math.round(plc.yTop)}`,
            x: plc.x,
            yTop: plc.yTop,
            width: Math.min(480, Math.max(30, plc.width)),
            height: Math.min(620, Math.max(16, plc.height)),
            imageBuffer: finalBuffer,
            format: finalFormat,
            isSignature,
            aspectRatio,
          };

          item.mappedDocxPosition = this.mapCoordinatesToDocxMargins(
            item,
            pageWidthPt,
            pageHeightPt,
            0,
            margins
          );

          results.push(item);
        }
      } catch (objErr) {
        console.warn('pdf-lib XObject warning:', objErr);
      }
    }

    return results;
  }

  /**
   * Extracts images from PDF.js operator list
   */
  public static async extractImagesFromOperatorList(
    page: pdfjsLib.PDFPageProxy,
    opList: any,
    pageWidthPt: number,
    pageHeightPt: number,
    margins: DocxPageMarginConfig = DEFAULT_DOCX_MARGINS
  ): Promise<ExtractedSignature[]> {
    const images: ExtractedSignature[] = [];
    try {
      const fnArray = opList.fnArray || [];
      const argsArray = opList.argsArray || [];

      let currentMatrix = [1, 0, 0, 1, 0, 0];
      const matrixStack: number[][] = [];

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
        } else if (
          fn === pdfjsLib.OPS.paintImageXObject ||
          fn === pdfjsLib.OPS.paintInlineImageXObject ||
          fn === pdfjsLib.OPS.paintImageMaskXObject
        ) {
          const imgName = args[0];
          try {
            let imgObj: any = null;

            if (typeof imgName === 'string') {
              imgObj = await new Promise<any>((resolve) => {
                const timeout = setTimeout(() => resolve(null), 300);
                try {
                  if ((page as any).objs && typeof (page as any).objs.get === 'function') {
                    (page as any).objs.get(imgName, (obj: any) => {
                      clearTimeout(timeout);
                      resolve(obj);
                    });
                  } else {
                    clearTimeout(timeout);
                    resolve(null);
                  }
                } catch {
                  clearTimeout(timeout);
                  resolve(null);
                }
              });

              if (!imgObj && (page as any).commonObjs) {
                imgObj = await new Promise<any>((resolve) => {
                  const timeout = setTimeout(() => resolve(null), 300);
                  try {
                    if (typeof (page as any).commonObjs.get === 'function') {
                      (page as any).commonObjs.get(imgName, (obj: any) => {
                        clearTimeout(timeout);
                        resolve(obj);
                      });
                    } else {
                      clearTimeout(timeout);
                      resolve(null);
                    }
                  } catch {
                    clearTimeout(timeout);
                    resolve(null);
                  }
                });
              }
            } else if (typeof imgName === 'object' && imgName !== null) {
              imgObj = imgName;
            }

            if (imgObj && imgObj.data && imgObj.width >= 6 && imgObj.height >= 6) {
              const renderedX = Math.max(0, currentMatrix[4]);
              const renderedYFromBottom = currentMatrix[5];
              const renderedWidth = Math.abs(currentMatrix[0]) || (imgObj.width * 72) / 96;
              const renderedHeight = Math.abs(currentMatrix[3]) || (imgObj.height * 72) / 96;
              const renderedYTop = Math.max(0, pageHeightPt - (renderedYFromBottom + renderedHeight));

              if (renderedWidth >= pageWidthPt * 0.95 && renderedHeight >= pageHeightPt * 0.95) {
                continue;
              }

              const aspectRatio = renderedWidth / Math.max(1, renderedHeight);
              const isLowerPortion = renderedYTop >= pageHeightPt * 0.35;
              const isSignatureBounds =
                renderedWidth <= pageWidthPt * 0.7 &&
                renderedHeight <= 180 &&
                renderedWidth >= 20 &&
                renderedHeight >= 10;

              const isSignature =
                (isLowerPortion && isSignatureBounds) || (aspectRatio >= 1.1 && isSignatureBounds);

              const canvas = document.createElement('canvas');
              canvas.width = imgObj.width;
              canvas.height = imgObj.height;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                const imgData = ctx.createImageData(imgObj.width, imgObj.height);
                if (imgObj.data.length === imgObj.width * imgObj.height * 4) {
                  imgData.data.set(imgObj.data);
                } else if (imgObj.data.length === imgObj.width * imgObj.height * 3) {
                  let s = 0,
                    d = 0;
                  while (s < imgObj.data.length) {
                    imgData.data[d] = imgObj.data[s];
                    imgData.data[d + 1] = imgObj.data[s + 1];
                    imgData.data[d + 2] = imgObj.data[s + 2];
                    imgData.data[d + 3] = 255;
                    s += 3;
                    d += 4;
                  }
                } else if (imgObj.data.length >= imgObj.width * imgObj.height) {
                  let s = 0,
                    d = 0;
                  while (s < imgObj.data.length) {
                    const v = imgObj.data[s];
                    imgData.data[d] = v;
                    imgData.data[d + 1] = v;
                    imgData.data[d + 2] = v;
                    imgData.data[d + 3] = 255;
                    s += 1;
                    d += 4;
                  }
                } else {
                  continue;
                }
                ctx.putImageData(imgData, 0, 0);

                const dataUrl = canvas.toDataURL('image/png');
                const base64Data = dataUrl.split(',')[1];
                if (base64Data) {
                  const binStr = atob(base64Data);
                  const bytes = new Uint8Array(binStr.length);
                  for (let b = 0; b < binStr.length; b++) bytes[b] = binStr.charCodeAt(b);

                  const sigItem: ExtractedSignature = {
                    id: `op_${Math.round(renderedX)}_${Math.round(renderedYTop)}`,
                    x: renderedX,
                    yTop: renderedYTop,
                    width: Math.min(480, Math.max(30, renderedWidth)),
                    height: Math.min(620, Math.max(16, renderedHeight)),
                    imageBuffer: bytes,
                    format: 'png',
                    isSignature,
                    aspectRatio,
                  };

                  sigItem.mappedDocxPosition = this.mapCoordinatesToDocxMargins(
                    sigItem,
                    pageWidthPt,
                    pageHeightPt,
                    0,
                    margins
                  );

                  images.push(sigItem);
                }
              }
            }
          } catch (itemErr) {
            console.warn('PDF.js image resolution warning:', itemErr);
          }
        }
      }
    } catch (err) {
      console.warn('PDF.js operator list image parsing error:', err);
    }
    return images;
  }

  /**
   * Scans the rendered high-resolution canvas for non-text graphics (handwritten ink strokes, vector signatures)
   */
  public static async detectAndCropCanvasSignatures(
    pdfPage: pdfjsLib.PDFPageProxy,
    rawTextItems: Array<{ x: number; yTop: number; width: number; height: number; str?: string }>,
    pageWidthPt: number,
    pageHeightPt: number,
    margins: DocxPageMarginConfig = DEFAULT_DOCX_MARGINS
  ): Promise<ExtractedSignature[]> {
    const signatures: ExtractedSignature[] = [];
    const renderScale = 2.5;
    const viewport = pdfPage.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return signatures;

    await pdfPage.render({
      canvasContext: ctx,
      viewport,
      canvas,
    }).promise;

    const canvasW = canvas.width;
    const canvasH = canvas.height;

    // Create 2D text occupancy mask to exclude digital text glyphs
    const textMask = new Uint8Array(canvasW * canvasH);
    for (const item of rawTextItems) {
      const itemX0 = Math.max(0, Math.floor((item.x - 4) * renderScale));
      const itemY0 = Math.max(0, Math.floor((item.yTop - 4) * renderScale));
      const itemX1 = Math.min(canvasW - 1, Math.ceil((item.x + item.width + 4) * renderScale));
      const itemY1 = Math.min(canvasH - 1, Math.ceil((item.yTop + item.height + 4) * renderScale));

      for (let y = itemY0; y <= itemY1; y++) {
        const rowOffset = y * canvasW;
        for (let x = itemX0; x <= itemX1; x++) {
          textMask[rowOffset + x] = 1;
        }
      }
    }

    // Inspect the bottom 60% of the page where signature blocks typically reside
    const searchStartYPt = pageHeightPt * 0.38;
    const searchStartYPx = Math.floor(searchStartYPt * renderScale);
    const searchH = canvasH - searchStartYPx;

    const fullImgData = ctx.getImageData(0, searchStartYPx, canvasW, searchH);
    const pixels = fullImgData.data;

    // Split bottom area into 3 search columns (Left signer, Center signer, Right signer)
    const colWidth = Math.floor(canvasW / 3);
    const zones = [
      { name: 'left', minX: Math.floor(canvasW * 0.04), maxX: colWidth + Math.floor(canvasW * 0.08) },
      { name: 'right', minX: canvasW - colWidth - Math.floor(canvasW * 0.08), maxX: Math.floor(canvasW * 0.96) },
      { name: 'center', minX: colWidth - Math.floor(canvasW * 0.04), maxX: colWidth * 2 + Math.floor(canvasW * 0.04) },
    ];

    for (const zone of zones) {
      let minInkX = canvasW;
      let maxInkX = 0;
      let minInkY = canvasH;
      let maxInkY = 0;
      let inkPixelCount = 0;

      for (let py = 0; py < searchH; py++) {
        const globalY = searchStartYPx + py;
        const rowOffset = globalY * canvasW;

        for (let px = zone.minX; px <= zone.maxX; px++) {
          if (textMask[rowOffset + px] === 1) continue;

          const idx = (py * canvasW + px) * 4;
          const r = pixels[idx];
          const g = pixels[idx + 1];
          const b = pixels[idx + 2];
          const a = pixels[idx + 3];

          // Ink pixel test (dark ink, blue pen, black pen)
          const isInk = a > 40 && (r < 215 || g < 215 || b < 215);

          if (isInk) {
            inkPixelCount++;
            if (px < minInkX) minInkX = px;
            if (px > maxInkX) maxInkX = px;
            if (globalY < minInkY) minInkY = globalY;
            if (globalY > maxInkY) maxInkY = globalY;
          }
        }
      }

      const inkW = maxInkX - minInkX;
      const inkH = maxInkY - minInkY;

      if (inkPixelCount >= 60 && inkW >= 24 * renderScale && inkH >= 10 * renderScale) {
        const pad = Math.floor(6 * renderScale);
        const cropX0 = Math.max(0, minInkX - pad);
        const cropY0 = Math.max(0, minInkY - pad);
        const cropX1 = Math.min(canvasW, maxInkX + pad);
        const cropY1 = Math.min(canvasH, maxInkY + pad);
        const cropW = cropX1 - cropX0;
        const cropH = cropY1 - cropY0;

        if (cropW > 12 && cropH > 12) {
          const sigCanvas = document.createElement('canvas');
          sigCanvas.width = cropW;
          sigCanvas.height = cropH;
          const sigCtx = sigCanvas.getContext('2d');

          if (sigCtx) {
            sigCtx.drawImage(canvas, cropX0, cropY0, cropW, cropH, 0, 0, cropW, cropH);

            const dataUrl = sigCanvas.toDataURL('image/png');
            const base64Data = dataUrl.split(',')[1];
            if (base64Data) {
              const binStr = atob(base64Data);
              const bytes = new Uint8Array(binStr.length);
              for (let b = 0; b < binStr.length; b++) bytes[b] = binStr.charCodeAt(b);

              const ptX = cropX0 / renderScale;
              const ptYTop = cropY0 / renderScale;
              const ptW = cropW / renderScale;
              const ptH = cropH / renderScale;

              const sigItem: ExtractedSignature = {
                id: `canvas_ink_${zone.name}_${Math.round(ptX)}_${Math.round(ptYTop)}`,
                x: ptX,
                yTop: ptYTop,
                width: Math.min(260, Math.max(50, ptW)),
                height: Math.min(120, Math.max(20, ptH)),
                imageBuffer: bytes,
                format: 'png',
                isSignature: true,
                aspectRatio: ptW / Math.max(1, ptH),
              };

              sigItem.mappedDocxPosition = this.mapCoordinatesToDocxMargins(
                sigItem,
                pageWidthPt,
                pageHeightPt,
                0,
                margins
              );

              signatures.push(sigItem);
            }
          }
        }
      }
    }

    return signatures;
  }

  /**
   * Maps PDF bounding box coordinates to absolute DOCX page margins and calculates
   * left indentation (twips), vertical before spacing (twips), and alignment.
   */
  public static mapCoordinatesToDocxMargins(
    item: { x: number; yTop: number; width: number; height: number; isSignature?: boolean },
    pageWidthPt: number,
    pageHeightPt: number,
    currentCursorYPt: number = 0,
    margins: DocxPageMarginConfig = DEFAULT_DOCX_MARGINS
  ): {
    leftIndentTwips: number;
    spacingBeforeTwips: number;
    spacingAfterTwips: number;
    targetWidthPt: number;
    targetHeightPt: number;
    alignment: DocxAlignment;
  } {
    const printableWidthPt = Math.max(200, pageWidthPt - margins.leftPt - margins.rightPt);
    const printableHeightPt = Math.max(300, pageHeightPt - margins.topPt - margins.bottomPt);

    const targetDocYPt = Math.max(0, item.yTop - margins.topPt);
    const targetDocXPt = Math.max(0, item.x - margins.leftPt);
    const verticalGapPt = Math.max(0, targetDocYPt - currentCursorYPt);
    const isBottomPositioned = item.yTop >= pageHeightPt * 0.45 || item.isSignature;

    const spacingBeforeTwips = isBottomPositioned
      ? Math.min(3200, Math.max(140, Math.round(verticalGapPt * 20)))
      : Math.min(1800, Math.max(60, Math.round(verticalGapPt * 20)));

    const leftIndentTwips = Math.max(
      0,
      Math.min(Math.round(printableWidthPt * 20) - 1000, Math.round(targetDocXPt * 20))
    );

    const isCenter = item.x > pageWidthPt * 0.35 && item.x < pageWidthPt * 0.65 && item.width < 280;
    const isRight = item.x > pageWidthPt * 0.6 && item.width < 280;
    const alignment = isCenter ? AlignmentType.CENTER : isRight ? AlignmentType.RIGHT : AlignmentType.LEFT;

    const targetWidthPt = Math.min(Math.round(printableWidthPt), Math.max(30, item.width));
    const targetHeightPt = Math.min(Math.round(printableHeightPt * 0.8), Math.max(18, item.height));

    return {
      leftIndentTwips,
      spacingBeforeTwips,
      spacingAfterTwips: 60,
      targetWidthPt,
      targetHeightPt,
      alignment,
    };
  }

  /**
   * Generates a DOCX Paragraph containing an ImageRun placed with CSS-like absolute coordinates (<w:pPr> with <w:framePr>)
   * or relative coordinate mappings.
   */
  public static createDocxImageParagraph(
    sig: ExtractedSignature,
    pageWidthPt: number,
    pageHeightPt: number,
    currentCursorYPt: number = 0,
    margins: DocxPageMarginConfig = DEFAULT_DOCX_MARGINS,
    useAbsoluteFrame: boolean = true
  ): Paragraph {
    const pos =
      sig.mappedDocxPosition ||
      this.mapCoordinatesToDocxMargins(sig, pageWidthPt, pageHeightPt, currentCursorYPt, margins);

    if (useAbsoluteFrame) {
      const frameXTwips = Math.max(0, Math.round(sig.x * 20));
      const frameYTwips = Math.max(0, Math.round(sig.yTop * 20));
      const frameWTwips = Math.round(Math.min(pageWidthPt, sig.width) * 20);
      const frameHTwips = Math.round(Math.min(pageHeightPt, sig.height) * 20);

      return new Paragraph({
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
            data: sig.imageBuffer,
            transformation: {
              width: pos.targetWidthPt,
              height: pos.targetHeightPt,
            },
            type: sig.format === 'jpeg' ? 'jpg' : 'png',
          }),
        ],
        spacing: {
          before: 0,
          after: 20,
        },
      });
    }

    return new Paragraph({
      alignment: pos.alignment,
      indent:
        pos.alignment === AlignmentType.LEFT && pos.leftIndentTwips > 120
          ? { left: pos.leftIndentTwips }
          : undefined,
      children: [
        new ImageRun({
          data: sig.imageBuffer,
          transformation: {
            width: pos.targetWidthPt,
            height: pos.targetHeightPt,
          },
          type: sig.format === 'jpeg' ? 'jpg' : 'png',
        }),
      ],
      spacing: {
        before: pos.spacingBeforeTwips,
        after: pos.spacingAfterTwips,
      },
    });
  }

  /**
   * Constructs a balanced 2-column borderless table for side-by-side signatures with margin alignments.
   */
  public static createDocxSignatureRowTable(
    leftSig?: ExtractedSignature,
    rightSig?: ExtractedSignature,
    leftCaption?: string,
    rightCaption?: string,
    spacingBeforeTwips: number = 180
  ): Table {
    const leftCellChildren: Paragraph[] = [];
    const rightCellChildren: Paragraph[] = [];

    if (leftSig) {
      const imgW = Math.min(220, Math.max(50, leftSig.width));
      const imgH = Math.min(100, Math.max(25, leftSig.height));
      leftCellChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              data: leftSig.imageBuffer,
              transformation: { width: imgW, height: imgH },
              type: leftSig.format === 'jpeg' ? 'jpg' : 'png',
            }),
          ],
          spacing: { before: 40, after: 20 },
        })
      );
      if (leftCaption) {
        leftCellChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: leftCaption,
                size: 20,
                color: '000000',
                bold: true,
                font: 'Calibri',
              }),
            ],
            spacing: { before: 20, after: 40 },
          })
        );
      }
    } else {
      leftCellChildren.push(new Paragraph({ text: '' }));
    }

    if (rightSig) {
      const imgW = Math.min(220, Math.max(50, rightSig.width));
      const imgH = Math.min(100, Math.max(25, rightSig.height));
      rightCellChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              data: rightSig.imageBuffer,
              transformation: { width: imgW, height: imgH },
              type: rightSig.format === 'jpeg' ? 'jpg' : 'png',
            }),
          ],
          spacing: { before: 40, after: 20 },
        })
      );
      if (rightCaption) {
        rightCellChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: rightCaption,
                size: 20,
                color: '000000',
                bold: true,
                font: 'Calibri',
              }),
            ],
            spacing: { before: 20, after: 40 },
          })
        );
      }
    } else {
      rightCellChildren.push(new Paragraph({ text: '' }));
    }

    return new Table({
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: leftCellChildren,
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: {
                top: { style: BorderStyle.NONE },
                bottom: { style: BorderStyle.NONE },
                left: { style: BorderStyle.NONE },
                right: { style: BorderStyle.NONE },
              },
            }),
            new TableCell({
              children: [new Paragraph({ text: '' })],
              width: { size: 4, type: WidthType.PERCENTAGE },
              borders: {
                top: { style: BorderStyle.NONE },
                bottom: { style: BorderStyle.NONE },
                left: { style: BorderStyle.NONE },
                right: { style: BorderStyle.NONE },
              },
            }),
            new TableCell({
              children: rightCellChildren,
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: {
                top: { style: BorderStyle.NONE },
                bottom: { style: BorderStyle.NONE },
                left: { style: BorderStyle.NONE },
                right: { style: BorderStyle.NONE },
              },
            }),
          ],
        }),
      ],
      width: { size: 100, type: WidthType.PERCENTAGE },
    });
  }
}
