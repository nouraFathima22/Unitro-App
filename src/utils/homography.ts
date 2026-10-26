// 3x3 Perspective Homography Transformation Matrix Engine
// Computes exact 4-point perspective warp from quadrilateral to rectangle
// with bilinear interpolation for crisp, un-distorted document rendering.

export interface Point {
  x: number;
  y: number;
}

export interface QuadCorners {
  tl: Point;
  tr: Point;
  br: Point;
  bl: Point;
}

/**
 * Solves an 8x8 linear system Ax = B using Gaussian elimination with partial pivoting.
 */
function solveLinearSystem(A: number[][], B: number[]): number[] | null {
  const n = 8;
  const M: number[][] = A.map((row, i) => [...row, B[i]]);

  for (let i = 0; i < n; i++) {
    // Pivot selection
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) {
        maxRow = k;
      }
    }

    if (Math.abs(M[maxRow][i]) < 1e-10) return null; // Singular matrix

    // Swap rows
    const temp = M[i];
    M[i] = M[maxRow];
    M[maxRow] = temp;

    // Normalize pivot row
    const pivot = M[i][i];
    for (let j = i; j <= n; j++) {
      M[i][j] /= pivot;
    }

    // Eliminate column elements
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = M[k][i];
        for (let j = i; j <= n; j++) {
          M[k][j] -= factor * M[i][j];
        }
      }
    }
  }

  return M.map((row) => row[n]);
}

/**
 * Computes the 3x3 Homography Matrix mapping destination rectangle (0,0)->(W,H)
 * back to source image quadrilateral points (TL, TR, BR, BL).
 * H_inv * [u, v, 1]^T = [x_src * w, y_src * w, w]^T
 */
export function getInverseHomographyMatrix(
  destW: number,
  destH: number,
  srcQuad: QuadCorners
): number[] | null {
  // Destination rectangle points:
  // (0,0) -> srcQuad.tl
  // (destW,0) -> srcQuad.tr
  // (destW,destH) -> srcQuad.br
  // (0,destH) -> srcQuad.bl

  const ptsDst = [
    { x: 0, y: 0 },
    { x: destW, y: 0 },
    { x: destW, y: destH },
    { x: 0, y: destH },
  ];

  const ptsSrc = [srcQuad.tl, srcQuad.tr, srcQuad.br, srcQuad.bl];

  const A: number[][] = [];
  const B: number[] = [];

  for (let i = 0; i < 4; i++) {
    const u = ptsDst[i].x;
    const v = ptsDst[i].y;
    const x = ptsSrc[i].x;
    const y = ptsSrc[i].y;

    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]);
    B.push(x);

    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]);
    B.push(y);
  }

  const h = solveLinearSystem(A, B);
  if (!h) return null;

  // h contains [h00, h01, h02, h10, h11, h12, h20, h21], and h22 = 1
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1.0];
}

/**
 * Calculates optimal width and height for transformed document canvas
 * based on side lengths of original quadrilateral.
 */
export function calculateOutputDimensions(
  quad: QuadCorners,
  imgW: number,
  imgH: number
): { width: number; height: number } {
  // Map normalized percentages (0-100) to actual image pixel coordinates
  const pTL = { x: (quad.tl.x / 100) * imgW, y: (quad.tl.y / 100) * imgH };
  const pTR = { x: (quad.tr.x / 100) * imgW, y: (quad.tr.y / 100) * imgH };
  const pBR = { x: (quad.br.x / 100) * imgW, y: (quad.br.y / 100) * imgH };
  const pBL = { x: (quad.bl.x / 100) * imgW, y: (quad.bl.y / 100) * imgH };

  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

  const topW = dist(pTL, pTR);
  const botW = dist(pBL, pBR);
  const leftH = dist(pTL, pBL);
  const rightH = dist(pTR, pBR);

  const width = Math.max(50, Math.round(Math.max(topW, botW)));
  const height = Math.max(50, Math.round(Math.max(leftH, rightH)));

  return { width, height };
}

/**
 * Warps source canvas using 3x3 Perspective Homography Matrix onto destination canvas.
 * Uses bilinear interpolation for crisp text rendering.
 */
export function warpPerspectiveCanvas(
  srcCtx: CanvasRenderingContext2D,
  srcW: number,
  srcH: number,
  destCtx: CanvasRenderingContext2D,
  destW: number,
  destH: number,
  srcQuadPx: QuadCorners
): void {
  const H_inv = getInverseHomographyMatrix(destW, destH, srcQuadPx);
  const srcImgData = srcCtx.getImageData(0, 0, srcW, srcH);
  const src = srcImgData.data;

  const destImgData = destCtx.createImageData(destW, destH);
  const dest = destImgData.data;

  if (!H_inv) {
    // Fallback simple draw if singular matrix
    destCtx.drawImage(srcCtx.canvas, 0, 0, destW, destH);
    return;
  }

  const h00 = H_inv[0], h01 = H_inv[1], h02 = H_inv[2];
  const h10 = H_inv[3], h11 = H_inv[4], h12 = H_inv[5];
  const h20 = H_inv[6], h21 = H_inv[7], h22 = H_inv[8];

  let destIdx = 0;

  for (let y = 0; y < destH; y++) {
    for (let x = 0; x < destW; x++) {
      const denominator = h20 * x + h21 * y + h22;
      const invW = denominator !== 0 ? 1.0 / denominator : 1.0;

      const sx = (h00 * x + h01 * y + h02) * invW;
      const sy = (h10 * x + h11 * y + h12) * invW;

      if (sx >= 0 && sx < srcW - 1 && sy >= 0 && sy < srcH - 1) {
        const x0 = Math.floor(sx);
        const y0 = Math.floor(sy);
        const x1 = Math.min(srcW - 1, x0 + 1);
        const y1 = Math.min(srcH - 1, y0 + 1);

        const dx = sx - x0;
        const dy = sy - y0;

        const idx00 = (y0 * srcW + x0) * 4;
        const idx10 = (y0 * srcW + x1) * 4;
        const idx01 = (y1 * srcW + x0) * 4;
        const idx11 = (y1 * srcW + x1) * 4;

        const w00 = (1 - dx) * (1 - dy);
        const w10 = dx * (1 - dy);
        const w01 = (1 - dx) * dy;
        const w11 = dx * dy;

        dest[destIdx] = Math.round(src[idx00] * w00 + src[idx10] * w10 + src[idx01] * w01 + src[idx11] * w11);
        dest[destIdx + 1] = Math.round(src[idx00 + 1] * w00 + src[idx10 + 1] * w10 + src[idx01 + 1] * w01 + src[idx11 + 1] * w11);
        dest[destIdx + 2] = Math.round(src[idx00 + 2] * w00 + src[idx10 + 2] * w10 + src[idx01 + 2] * w01 + src[idx11 + 2] * w11);
        dest[destIdx + 3] = 255;
      } else {
        // Out of bounds - pad white
        dest[destIdx] = 255;
        dest[destIdx + 1] = 255;
        dest[destIdx + 2] = 255;
        dest[destIdx + 3] = 255;
      }

      destIdx += 4;
    }
  }

  destCtx.putImageData(destImgData, 0, 0);
}
