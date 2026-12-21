import React from 'react';

/**
 * Formula Frenzy (FF) monogram:
 * Forward-raked dual-tone F + F where the second F's horizontal bars stretch
 * out into tapered twin tire-skid / speed streaks.
 */
export function FFMonogram({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Formula Frenzy"
    >
      <defs>
        <linearGradient id="ff-primary" x1="6" y1="8" x2="36" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id="ff-skid-top" x1="34" y1="14" x2="78" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="55%" stopColor="#FB7185" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ff-skid-mid" x1="30" y1="31" x2="74" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5EEAD4" />
          <stop offset="55%" stopColor="#2DD4BF" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* First F: bold italicized motorsport stem + bars */}
      <path
        d="M14 10H36L34.2 18.2H21.2L19.4 26.8H31L29.2 35H17.6L13.6 54H4.6L14 10Z"
        fill="url(#ff-primary)"
      />

      {/* Second F: nested closely, stem in racing crimson */}
      <path
        d="M35.5 10H44.5L35.1 54H26.1L35.5 10Z"
        fill="#F43F5E"
      />

      {/* Second F top bar stretched into twin tire-skid marks */}
      <path d="M35.5 10H75.5L72.8 13.4H34.8L35.5 10Z" fill="url(#ff-skid-top)" />
      <path d="M34.5 15.1H68.5L65.6 18.2H33.8L34.5 15.1Z" fill="url(#ff-skid-top)" opacity="0.82" />
      {/* Subtle tire-tread dashes along the upper skid */}
      <path
        d="M49 11.7H53.5M56.5 11.7H61.5M64.5 11.7H69M46 16.6H50.5M53.5 16.6H58.5"
        stroke="#0B0D11"
        strokeWidth="1.2"
        strokeLinecap="square"
        opacity="0.55"
      />

      {/* Second F middle bar stretched into twin teal slipstream / tire marks */}
      <path d="M31.8 27H71.2L68.4 30.2H31.1L31.8 27Z" fill="url(#ff-skid-mid)" />
      <path d="M30.8 31.8H63.8L61 34.8H30.1L30.8 31.8Z" fill="url(#ff-skid-mid)" opacity="0.82" />
      <path
        d="M45 28.6H49.5M52.5 28.6H57.5M60.5 28.6H64.5M42 33.3H46.5M49.5 33.3H54"
        stroke="#0B0D11"
        strokeWidth="1.2"
        strokeLinecap="square"
        opacity="0.55"
      />
    </svg>
  );
}
