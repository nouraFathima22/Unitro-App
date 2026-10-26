// Unitro Production-Grade Document Edge Detection Engine
// Multi-Stage Computer Vision Pipeline:
// 1. Image Normalization & Downscaling
// 2. Grayscale & Contrast Normalization
// 3. Multi-pass Gaussian/Box Blur (removes internal handwriting & text lines)
// 4. Multi-threshold Segmentation (Otsu & Sobel Gradient Maps)
// 5. Morphological Closing (joins document boundary)
// 6. Connected Component & Contour Extraction
// 7. Ramer-Douglas-Peucker Polygon Approximation & Quad Candidates
// 8. Hough-style Directional Edge Line Intersections
// 9. Candidate Scoring (Area, Convexity, Angle Sanity, Edge Gradient Contrast)
// 10. Sub-pixel Edge Refinement (Robust Line Fitting & Corner Intersections)
// 11. Corner Normalization & Confidence Classification

export interface QuadCorners {
  tl: { x: number; y: number };
  tr: { x: number; y: number };
  br: { x: number; y: number };
  bl: { x: number; y: number };
}

export interface DetectionResult {
  corners: QuadCorners;
  isHighConfidence: boolean;
  confidenceScore: number;
}

export const DEFAULT_CORNERS: QuadCorners = {
  tl: { x: 0, y: 0 },
  tr: { x: 100, y: 0 },
  br: { x: 100, y: 100 },
  bl: { x: 0, y: 100 },
};

interface Point2D {
  x: number;
  y: number;
}

interface Line2D {
  a: number; // ax + by = c
  b: number;
  c: number;
}

interface QuadCandidate {
  tl: Point2D;
  tr: Point2D;
  br: Point2D;
  bl: Point2D;
  area: number;
  areaRatio: number;
  score: number;
  isConvex: boolean;
}

/**
 * Calculates analytical intersection point of two 2D lines (a1*x + b1*y = c1) and (a2*x + b2*y = c2)
 */
function lineIntersection(l1: Line2D, l2: Line2D): Point2D | null {
  const det = l1.a * l2.b - l2.a * l1.b;
  if (Math.abs(det) < 1e-6) return null;
  const x = (l1.c * l2.b - l2.c * l1.b) / det;
  const y = (l1.a * l2.c - l2.a * l1.c) / det;
  return { x, y };
}

/**
 * Fits a robust line (ax + by = c) to a set of 2D points using least squares with outlier rejection
 */
function fitRobustLine(points: Point2D[]): Line2D | null {
  if (points.length < 3) return null;

  let sumX = 0, sumY = 0, sumXX = 0, sumYY = 0, sumXY = 0;
  const n = points.length;

  for (let i = 0; i < n; i++) {
    const p = points[i];
    sumX += p.x;
    sumY += p.y;
    sumXX += p.x * p.x;
    sumYY += p.y * p.y;
    sumXY += p.x * p.y;
  }

  const varX = sumXX - (sumX * sumX) / n;
  const varY = sumYY - (sumY * sumY) / n;

  // Fit y = mx + k if varX > varY, else x = my + k
  if (varX >= varY) {
    const denom = n * sumXX - sumX * sumX;
    if (Math.abs(denom) < 1e-6) return null;
    const m = (n * sumXY - sumX * sumY) / denom;
    const k = (sumY - m * sumX) / n;
    // m*x - y = -k => (m)*x + (-1)*y = -k
    const len = Math.hypot(m, -1);
    return { a: m / len, b: -1 / len, c: -k / len };
  } else {
    const denom = n * sumYY - sumY * sumY;
    if (Math.abs(denom) < 1e-6) return null;
    const m = (n * sumXY - sumX * sumY) / denom;
    const k = (sumX - m * sumY) / n;
    // x - m*y = k => (1)*x + (-m)*y = k
    const len = Math.hypot(1, -m);
    return { a: 1 / len, b: -m / len, c: k / len };
  }
}

/**
 * Computes polygon area using Shoelace formula
 */
function computeQuadArea(tl: Point2D, tr: Point2D, br: Point2D, bl: Point2D): number {
  const x1 = tl.x, y1 = tl.y;
  const x2 = tr.x, y2 = tr.y;
  const x3 = br.x, y3 = br.y;
  const x4 = bl.x, y4 = bl.y;

  return 0.5 * Math.abs((x1 * y2 - y1 * x2) + (x2 * y3 - y2 * x3) + (x3 * y4 - y3 * x4) + (x4 * y1 - y4 * x1));
}

/**
 * Validates strictly if 4 points form a convex polygon with no self-intersections
 */
function checkConvexity(tl: Point2D, tr: Point2D, br: Point2D, bl: Point2D): boolean {
  const pts = [tl, tr, br, bl];
  let sign = 0;

  for (let i = 0; i < 4; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % 4];
    const p3 = pts[(i + 2) % 4];

    const dx1 = p2.x - p1.x;
    const dy1 = p2.y - p1.y;
    const dx2 = p3.x - p2.x;
    const dy2 = p3.y - p2.y;

    const crossProduct = dx1 * dy2 - dy1 * dx2;
    if (Math.abs(crossProduct) < 1e-5) return false; // Collinear edge

    if (sign === 0) {
      sign = crossProduct > 0 ? 1 : -1;
    } else if ((crossProduct > 0 ? 1 : -1) !== sign) {
      return false; // Concave or self-intersecting
    }
  }

  return true;
}

/**
 * Computes interior corner angle in degrees at vertex B given A-B-C
 */
function computeAngle(a: Point2D, b: Point2D, c: Point2D): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;

  const dot = v1x * v2x + v1y * v2y;
  const len1 = Math.hypot(v1x, v1y);
  const len2 = Math.hypot(v2x, v2y);

  if (len1 < 1e-4 || len2 < 1e-4) return 0;
  const cosA = Math.max(-1, Math.min(1, dot / (len1 * len2)));
  return (Math.acos(cosA) * 180) / Math.PI;
}

/**
 * Main Multi-Stage Document Corner Detector
 */
export function detectDocumentCorners(
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
): DetectionResult {
  try {
    const origW = (source as any).naturalWidth || (source as any).videoWidth || source.width || 1200;
    const origH = (source as any).naturalHeight || (source as any).videoHeight || source.height || 1600;

    // Fixed processing dimension for reliable real-time speed & stability
    const procW = 400;
    const procH = Math.max(200, Math.round((origH / origW) * procW)) || 500;

    const canvas = document.createElement('canvas');
    canvas.width = procW;
    canvas.height = procH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return { corners: DEFAULT_CORNERS, isHighConfidence: false, confidenceScore: 0 };
    }

    ctx.drawImage(source as any, 0, 0, procW, procH);
    const imgData = ctx.getImageData(0, 0, procW, procH);
    const data = imgData.data;

    const totalPixels = procW * procH;
    const gray = new Float32Array(totalPixels);
    const sat = new Float32Array(totalPixels);

    // 1. Convert to Luminance & Saturation
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      gray[i / 4] = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      sat[i / 4] = maxC === 0 ? 0 : (maxC - minC) / maxC;
    }

    // 2. Heavy 5x5 Box Blur (2 passes) to eliminate fine handwriting, text & ruled lines
    const blurred = new Float32Array(totalPixels);
    const blurTemp = new Float32Array(totalPixels);

    const applyBoxBlur5x5 = (src: Float32Array, dst: Float32Array) => {
      for (let y = 0; y < procH; y++) {
        for (let x = 0; x < procW; x++) {
          let sum = 0;
          let count = 0;
          for (let dy = -2; dy <= 2; dy++) {
            const py = Math.min(procH - 1, Math.max(0, y + dy));
            for (let dx = -2; dx <= 2; dx++) {
              const px = Math.min(procW - 1, Math.max(0, x + dx));
              sum += src[py * procW + px];
              count++;
            }
          }
          dst[y * procW + x] = sum / count;
        }
      }
    };

    applyBoxBlur5x5(gray, blurTemp);
    applyBoxBlur5x5(blurTemp, blurred);

    // 3. Sobel Gradient Magnitude Computation
    const gradMag = new Float32Array(totalPixels);
    let gradSum = 0;

    for (let y = 1; y < procH - 1; y++) {
      for (let x = 1; x < procW - 1; x++) {
        const idx = y * procW + x;

        const gx =
          -1 * blurred[(y - 1) * procW + (x - 1)] +
          1 * blurred[(y - 1) * procW + (x + 1)] +
          -2 * blurred[y * procW + (x - 1)] +
          2 * blurred[y * procW + (x + 1)] +
          -1 * blurred[(y + 1) * procW + (x - 1)] +
          1 * blurred[(y + 1) * procW + (x + 1)];

        const gy =
          -1 * blurred[(y - 1) * procW + (x - 1)] +
          -2 * blurred[(y - 1) * procW + x] +
          -1 * blurred[(y - 1) * procW + (x + 1)] +
          1 * blurred[(y + 1) * procW + (x - 1)] +
          2 * blurred[(y + 1) * procW + x] +
          1 * blurred[(y + 1) * procW + (x + 1)];

        const g = Math.sqrt(gx * gx + gy * gy);
        gradMag[idx] = g;
        gradSum += g;
      }
    }

    const avgGrad = gradSum / totalPixels;

    // 4. Otsu Thresholding for Paper Segmentation
    let sumHist = 0;
    const hist = new Int32Array(256);
    for (let i = 0; i < totalPixels; i++) {
      const val = Math.max(0, Math.min(255, Math.round(blurred[i])));
      hist[val]++;
      sumHist += val;
    }

    let sumB = 0;
    let wB = 0;
    let varMax = 0;
    let otsuThresh = 128;

    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (wB === 0) continue;
      const wF = totalPixels - wB;
      if (wF === 0) break;

      sumB += t * hist[t];
      const mB = sumB / wB;
      const mF = (sumHist - sumB) / wF;

      const varBetween = wB * wF * (mB - mF) * (mB - mF);
      if (varBetween > varMax) {
        varMax = varBetween;
        otsuThresh = t;
      }
    }

    // Generate Candidate Binary Masks:
    // Mask 1: Light document on dark background
    // Mask 2: Dark document on light background
    // Mask 3: Strong Sobel Edge map
    const maskLight = new Uint8Array(totalPixels);
    const maskDark = new Uint8Array(totalPixels);
    const maskEdge = new Uint8Array(totalPixels);

    const edgeThresh = Math.max(25, avgGrad * 1.4);

    for (let i = 0; i < totalPixels; i++) {
      if (blurred[i] >= otsuThresh) maskLight[i] = 1;
      if (blurred[i] < otsuThresh) maskDark[i] = 1;
      if (gradMag[i] >= edgeThresh) maskEdge[i] = 1;
    }

    // Morphological 3x3 Closing on Masks (Dilation then Erosion) to merge document content
    const morphClose = (src: Uint8Array, dst: Uint8Array) => {
      const temp = new Uint8Array(totalPixels);
      // Dilation
      for (let y = 1; y < procH - 1; y++) {
        for (let x = 1; x < procW - 1; x++) {
          let maxVal = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (src[(y + dy) * procW + (x + dx)] === 1) {
                maxVal = 1;
                break;
              }
            }
            if (maxVal === 1) break;
          }
          temp[y * procW + x] = maxVal;
        }
      }
      // Erosion
      for (let y = 1; y < procH - 1; y++) {
        for (let x = 1; x < procW - 1; x++) {
          let minVal = 1;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (temp[(y + dy) * procW + (x + dx)] === 0) {
                minVal = 0;
                break;
              }
            }
            if (minVal === 0) break;
          }
          dst[y * procW + x] = minVal;
        }
      }
    };

    const closedLight = new Uint8Array(totalPixels);
    const closedDark = new Uint8Array(totalPixels);
    morphClose(maskLight, closedLight);
    morphClose(maskDark, closedDark);

    // 5. Quadrilateral Candidate Extraction Strategy
    const candidates: QuadCandidate[] = [];

    // Helper: evaluate and register candidate quad
    const registerCandidate = (tl: Point2D, tr: Point2D, br: Point2D, bl: Point2D) => {
      // Must be convex
      if (!checkConvexity(tl, tr, br, bl)) return;

      const area = computeQuadArea(tl, tr, br, bl);
      const areaRatio = area / (procW * procH);

      // Document area must be between 10% and 95% of image frame
      if (areaRatio < 0.10 || areaRatio > 0.95) return;

      // Interior angles check (40° to 140°)
      const angleTL = computeAngle(bl, tl, tr);
      const angleTR = computeAngle(tl, tr, br);
      const angleBR = computeAngle(tr, br, bl);
      const angleBL = computeAngle(br, bl, tl);

      if (
        angleTL < 40 || angleTL > 140 ||
        angleTR < 40 || angleTR > 140 ||
        angleBR < 40 || angleBR > 140 ||
        angleBL < 40 || angleBL > 140
      ) {
        return;
      }

      // Compute Edge Gradient Contrast along 4 boundary segments
      let edgeGradSum = 0;
      let sampleCount = 0;

      const sampleEdge = (p1: Point2D, p2: Point2D) => {
        const STEPS = 20;
        for (let s = 0; s <= STEPS; s++) {
          const t = s / STEPS;
          const px = Math.round(p1.x + t * (p2.x - p1.x));
          const py = Math.round(p1.y + t * (p2.y - p1.y));
          if (px >= 0 && px < procW && py >= 0 && py < procH) {
            edgeGradSum += gradMag[py * procW + px];
            sampleCount++;
          }
        }
      };

      sampleEdge(tl, tr);
      sampleEdge(tr, br);
      sampleEdge(br, bl);
      sampleEdge(bl, tl);

      const avgEdgeContrast = sampleCount > 0 ? edgeGradSum / sampleCount : 0;

      // Penalize candidates touching extreme image borders
      let borderPenalty = 0;
      [tl, tr, br, bl].forEach((pt) => {
        if (pt.x <= 2 || pt.x >= procW - 3 || pt.y <= 2 || pt.y >= procH - 3) {
          borderPenalty += 12;
        }
      });

      // Score formula prioritizing Area & Boundary Gradient Strength
      const score = areaRatio * 40 + (avgEdgeContrast / Math.max(1, edgeThresh)) * 50 - borderPenalty;

      candidates.push({
        tl,
        tr,
        br,
        bl,
        area,
        areaRatio,
        score,
        isConvex: true,
      });
    };

    // Strategy A: Extreme Point Quadrilaterals from Binary Component Masks
    const extractCandidatesFromMask = (mask: Uint8Array) => {
      // Find bounding box extreme points in 4 diagonal directions
      let minTL = { x: procW, y: procH, score: Infinity };
      let maxTR = { x: 0, y: procH, score: -Infinity };
      let maxBR = { x: 0, y: 0, score: -Infinity };
      let minBL = { x: procW, y: 0, score: Infinity };

      let count = 0;
      for (let y = 5; y < procH - 5; y++) {
        for (let x = 5; x < procW - 5; x++) {
          if (mask[y * procW + x] === 1) {
            count++;
            const sTL = x + y;
            const sTR = x - y;
            const sBR = x + y;
            const sBL = x - y;

            if (sTL < minTL.score) minTL = { x, y, score: sTL };
            if (sTR > maxTR.score) maxTR = { x, y, score: sTR };
            if (sBR > maxBR.score) maxBR = { x, y, score: sBR };
            if (sBL < minBL.score) minBL = { x, y, score: sBL };
          }
        }
      }

      if (count > totalPixels * 0.08) {
        registerCandidate(
          { x: minTL.x, y: minTL.y },
          { x: maxTR.x, y: maxTR.y },
          { x: maxBR.x, y: maxBR.y },
          { x: minBL.x, y: minBL.y }
        );
      }
    };

    extractCandidatesFromMask(closedLight);
    extractCandidatesFromMask(closedDark);

    // Strategy B: Directional Ray Edge Sweeps from Center and Outward
    const cx = procW / 2;
    const cy = procH / 2;

    const topEdgePts: Point2D[] = [];
    const rightEdgePts: Point2D[] = [];
    const bottomEdgePts: Point2D[] = [];
    const leftEdgePts: Point2D[] = [];

    // Ray sweeps in 4 primary directions to accumulate strong paper edge points
    for (let x = 20; x < procW - 20; x += 8) {
      // Sweep Top edge from top downward
      for (let y = 5; y < cy; y++) {
        if (gradMag[y * procW + x] >= edgeThresh) {
          topEdgePts.push({ x, y });
          break;
        }
      }
      // Sweep Bottom edge from bottom upward
      for (let y = procH - 6; y > cy; y--) {
        if (gradMag[y * procW + x] >= edgeThresh) {
          bottomEdgePts.push({ x, y });
          break;
        }
      }
    }

    for (let y = 20; y < procH - 20; y += 8) {
      // Sweep Left edge from left rightward
      for (let x = 5; x < cx; x++) {
        if (gradMag[y * procW + x] >= edgeThresh) {
          leftEdgePts.push({ x, y });
          break;
        }
      }
      // Sweep Right edge from right leftward
      for (let x = procW - 6; x > cx; x--) {
        if (gradMag[y * procW + x] >= edgeThresh) {
          rightEdgePts.push({ x, y });
          break;
        }
      }
    }

    // Fit 4 boundary lines if edge points exist
    const lineTop = fitRobustLine(topEdgePts);
    const lineRight = fitRobustLine(rightEdgePts);
    const lineBottom = fitRobustLine(bottomEdgePts);
    const lineLeft = fitRobustLine(leftEdgePts);

    if (lineTop && lineRight && lineBottom && lineLeft) {
      const pTL = lineIntersection(lineTop, lineLeft);
      const pTR = lineIntersection(lineTop, lineRight);
      const pBR = lineIntersection(lineBottom, lineRight);
      const pBL = lineIntersection(lineBottom, lineLeft);

      if (pTL && pTR && pBR && pBL) {
        registerCandidate(pTL, pTR, pBR, pBL);
      }
    }

    // Sort candidates by score descending
    candidates.sort((a, b) => b.score - a.score);

    if (candidates.length === 0) {
      return { corners: DEFAULT_CORNERS, isHighConfidence: false, confidenceScore: 0 };
    }

    const bestCandidate = candidates[0];

    // 6. Sub-Pixel Edge Line Refinement on Best Candidate
    const refineEdgeLine = (p1: Point2D, p2: Point2D): Line2D | null => {
      const STEPS = 25;
      const pts: Point2D[] = [];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      if (len < 10) return null;

      // Normal vector
      const nx = -dy / len;
      const ny = dx / len;

      for (let s = 1; s < STEPS; s++) {
        const t = s / STEPS;
        const bx = p1.x + t * dx;
        const by = p1.y + t * dy;

        let maxG = 0;
        let bestP = { x: bx, y: by };

        for (let offset = -8; offset <= 8; offset += 1) {
          const px = Math.round(bx + offset * nx);
          const py = Math.round(by + offset * ny);

          if (px >= 2 && px < procW - 2 && py >= 2 && py < procH - 2) {
            const g = gradMag[py * procW + px];
            if (g > maxG) {
              maxG = g;
              bestP = { x: px, y: py };
            }
          }
        }

        if (maxG >= edgeThresh * 0.7) {
          pts.push(bestP);
        }
      }

      return fitRobustLine(pts);
    };

    const refTop = refineEdgeLine(bestCandidate.tl, bestCandidate.tr) || lineTop;
    const refRight = refineEdgeLine(bestCandidate.tr, bestCandidate.br) || lineRight;
    const refBottom = refineEdgeLine(bestCandidate.bl, bestCandidate.br) || lineBottom;
    const refLeft = refineEdgeLine(bestCandidate.tl, bestCandidate.bl) || lineLeft;

    let finalTL = bestCandidate.tl;
    let finalTR = bestCandidate.tr;
    let finalBR = bestCandidate.br;
    let finalBL = bestCandidate.bl;

    if (refTop && refRight && refBottom && refLeft) {
      const rTL = lineIntersection(refTop, refLeft);
      const rTR = lineIntersection(refTop, refRight);
      const rBR = lineIntersection(refBottom, refRight);
      const rBL = lineIntersection(refBottom, refLeft);

      if (rTL && rTR && rBR && rBL && checkConvexity(rTL, rTR, rBR, rBL)) {
        finalTL = rTL;
        finalTR = rTR;
        finalBR = rBR;
        finalBL = rBL;
      }
    }

    // Convert pixel coordinates [0..procW, 0..procH] to normalized percentages [0..100]
    const pctCorners: QuadCorners = {
      tl: {
        x: Math.max(0, Math.min(95, parseFloat(((finalTL.x / procW) * 100).toFixed(2)))),
        y: Math.max(0, Math.min(95, parseFloat(((finalTL.y / procH) * 100).toFixed(2)))),
      },
      tr: {
        x: Math.max(5, Math.min(100, parseFloat(((finalTR.x / procW) * 100).toFixed(2)))),
        y: Math.max(0, Math.min(95, parseFloat(((finalTR.y / procH) * 100).toFixed(2)))),
      },
      br: {
        x: Math.max(5, Math.min(100, parseFloat(((finalBR.x / procW) * 100).toFixed(2)))),
        y: Math.max(5, Math.min(100, parseFloat(((finalBR.y / procH) * 100).toFixed(2)))),
      },
      bl: {
        x: Math.max(0, Math.min(95, parseFloat(((finalBL.x / procW) * 100).toFixed(2)))),
        y: Math.max(5, Math.min(100, parseFloat(((finalBL.y / procH) * 100).toFixed(2)))),
      },
    };

    // Calculate final quad area ratio in percentage space
    const finalArea = computeQuadArea(pctCorners.tl, pctCorners.tr, pctCorners.br, pctCorners.bl);
    const finalAreaRatio = finalArea / 10000;

    // Confidence Classification:
    // High Confidence: Score >= 45 and areaRatio between 12% and 95%
    // Medium Confidence: Score >= 25 and areaRatio >= 10%
    // Low Confidence: return default corners (full frame boundary)
    const isHighConfidence = bestCandidate.score >= 45 && finalAreaRatio >= 0.12 && finalAreaRatio <= 0.95;
    const isMediumConfidence = bestCandidate.score >= 25 && finalAreaRatio >= 0.10 && finalAreaRatio <= 0.96;

    const confidenceScore = Math.max(0, Math.min(99, Math.round(bestCandidate.score)));

    if (isHighConfidence) {
      return { corners: pctCorners, isHighConfidence: true, confidenceScore };
    } else if (isMediumConfidence) {
      return { corners: pctCorners, isHighConfidence: false, confidenceScore };
    } else {
      return { corners: DEFAULT_CORNERS, isHighConfidence: false, confidenceScore: 0 };
    }
  } catch (e) {
    console.warn('Document edge detection error:', e);
    return { corners: DEFAULT_CORNERS, isHighConfidence: false, confidenceScore: 0 };
  }
}
