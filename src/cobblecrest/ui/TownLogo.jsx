/* ============================================================================
   COBBLECREST — TERRACOTTA & AMBER "CC" MONOGRAM
   Interlocking archway & spire motif representing the Old Town Plaza!
   ============================================================================ */

import React from 'react';

export function TownMonogram({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Cobblecrest monogram"
    >
      <defs>
        <linearGradient id="ccGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="52%" stopColor="#E17055" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="16" fill="#141824" stroke="url(#ccGrad)" strokeWidth="2.5" />
      {/* Gothic spire silhouette above interlocking C arches */}
      <path d="M32 10 L36 20 L28 20 Z" fill="#FBBF24" />
      <path
        d="M34 25 C23 25 16 30 16 38 C16 46 23 51 34 51"
        stroke="#F59E0B"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path
        d="M48 25 C37 25 30 30 30 38 C30 46 37 51 48 51"
        stroke="#38BDF8"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
    </svg>
  );
}
