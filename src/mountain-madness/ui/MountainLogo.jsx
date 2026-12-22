/* ============================================================================
   MOUNTAIN MADNESS — BESPOKE MONUMENT-VALLEY ZIGZAG MOUNTAIN MONOGRAM
   ============================================================================ */

import React from 'react';

export function MountainMonogram({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-label="Mountain Madness">
      {/* Narrowing pastel Monument-Valley peak */}
      <path d="M24 9L42 42H6L24 9Z" fill="url(#mm_peak)" />
      {/* Tiny summit castle silhouette */}
      <path d="M20 11V6h2v2h2V5h2v3h2V6h2v5H20z" fill="#FDE68A" />
      {/* Misty 3/4 cloud band */}
      <rect x="10" y="18" width="28" height="4.5" rx="2.25" fill="#FFFFFF" fillOpacity="0.82" />
      {/* Zigzag climbing path circles */}
      <path
        d="M14 39L32 33L18 27L28 21L24 14"
        stroke="#0F172A"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.55"
      />
      <circle cx="14" cy="39" r="2.2" fill="#FFFBEB" />
      <circle cx="32" cy="33" r="2.2" fill="#FB7185" />
      <circle cx="18" cy="27" r="2.2" fill="#34D399" />
      <circle cx="28" cy="21" r="2.2" fill="#38BDF8" />
      <circle cx="24" cy="14" r="2.3" fill="#FBBF24" />
      <defs>
        <linearGradient id="mm_peak" x1="24" y1="9" x2="24" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="45%" stopColor="#FDA4AF" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
    </svg>
  );
}
