/* ============================================================================
   WORDY — BESPOKE TILE-GRID "W" MONOGRAM (EMERALD-LIME & WARM GOLD)
   ============================================================================ */

import React from 'react';

export function WordyMonogram({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-label="Wordy"
    >
      {/* Interlocking crossword-style tiles forming a bold geometric W */}
      <rect x="4" y="6" width="11" height="11" rx="2.5" fill="#84CC16" />
      <rect x="33" y="6" width="11" height="11" rx="2.5" fill="#84CC16" />
      <rect x="8" y="19" width="11" height="11" rx="2.5" fill="#EAB308" />
      <rect x="29" y="19" width="11" height="11" rx="2.5" fill="#EAB308" />
      <rect x="18.5" y="19" width="11" height="11" rx="2.5" fill="#22C55E" />
      <rect x="13" y="32" width="10" height="10" rx="2.5" fill="#84CC16" />
      <rect x="25" y="32" width="10" height="10" rx="2.5" fill="#84CC16" />
      <path
        d="M9.5 11.5L15.5 37L24 23.5L32.5 37L38.5 11.5"
        stroke="#0C110E"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
