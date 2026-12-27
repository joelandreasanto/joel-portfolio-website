/* ============================================================================
   VINYL RUSH — SCANNABLE SVG QR CODE COMPONENT (ZERO DEPENDENCIES)
   ============================================================================ */

import React, { useMemo } from 'react';
import { encodeQrMatrix } from './qrEncoder.js';

export default function QrCodeSvg({ value, size = 168, className = '' }) {
  const matrix = useMemo(() => encodeQrMatrix(value), [value]);
  if (!matrix) return null;

  const n = matrix.length;
  const quiet = 3;
  const total = n + quiet * 2;
  const rects = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c]) {
        rects.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      role="img"
      aria-label="Room invite QR code"
      className={`rounded-2xl bg-white p-1.5 shadow-lg ${className}`}
      shapeRendering="crispEdges"
    >
      <rect width={total} height={total} fill="#FFFFFF" />
      <path d={rects.join('')} fill="#090612" />
    </svg>
  );
}
