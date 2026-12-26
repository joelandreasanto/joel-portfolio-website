/* ============================================================================
   VINYL RUSH — NEON 80S DISCO VINYL MONOGRAM SVG
   ============================================================================ */

import React, { useId } from 'react';

export function VinylRushMonogram({ size = 44 }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-label="Vinyl Rush"
    >
      <defs>
        <linearGradient id={`vr_ring_${uid}`} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EC4899" />
          <stop offset="50%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
        <linearGradient id={`vr_label_${uid}`} x1="20" y1="20" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>

      {/* Outer Vinyl Disc */}
      <circle cx="32" cy="32" r="28" fill="#0B081A" stroke={`url(#vr_ring_${uid})`} strokeWidth="3.2" />
      {/* Microgrooves */}
      <circle cx="32" cy="32" r="22.5" stroke="#EC4899" strokeOpacity="0.32" strokeWidth="1.1" />
      <circle cx="32" cy="32" r="18" stroke="#22D3EE" strokeOpacity="0.35" strokeWidth="1.1" />
      {/* Neon Vinyl Sheen Arc */}
      <path
        d="M14 22 A21 21 0 0 1 28 11"
        stroke="#22D3EE"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <path
        d="M50 42 A21 21 0 0 1 36 53"
        stroke="#EC4899"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      {/* Center Neon Label */}
      <circle cx="32" cy="32" r="11.5" fill={`url(#vr_label_${uid})`} />
      {/* Spindle Hole */}
      <circle cx="32" cy="32" r="3.4" fill="#0B081A" />
      {/* Tiny Disco Spark */}
      <path d="M51 11L52.6 15.4L57 17L52.6 18.6L51 23L49.4 18.6L45 17L49.4 15.4L51 11Z" fill="#FBBF24" />
    </svg>
  );
}
