/* ============================================================================
   3D CHESS — BESPOKE PALACE STAUNTON SVG CHESS PIECES (FOR 2D BOARD & MODALS)
   High-contrast ivory-gold vs obsidian-gold sculpted vector icons with
   unmistakable Bishop mitre cleft vs Queen 5-point royal coronet crown.
   ============================================================================ */

import React from 'react';

export default function ChessPieceSvg({ type, color, className = 'h-full w-full' }) {
  const isW = color === 'w';
  const fill = isW ? '#faf4e6' : '#1b212d';
  const shade = isW ? '#d8ccb6' : '#0d1118';
  const stroke = isW ? '#2c2219' : '#d6b25e';
  const accent = isW ? '#c89b32' : '#e5c158';

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      style={{
        filter: isW
          ? 'drop-shadow(0 2px 2.5px rgba(10,12,18,0.62))'
          : 'drop-shadow(0 2px 3px rgba(0,0,0,0.75))',
      }}
      aria-hidden="true"
    >
      {type === 'p' && (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="14" r="5.4" fill={fill} />
          <path d="M18 22h12c-1 4-2.5 7 3 12H15c5.5-5 4-8 3-12z" fill={fill} />
          <rect x="13" y="34" width="22" height="4" rx="1.6" fill={shade} />
          <rect x="11" y="38" width="26" height="4" rx="1.8" fill={fill} />
          <line x1="17" y1="22" x2="31" y2="22" stroke={accent} strokeWidth="2.2" />
        </g>
      )}

      {type === 'r' && (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M12 10h5v4h4v-4h6v4h4v-4h5v8l-4 3v13H16V21l-4-3v-8z"
            fill={fill}
          />
          <rect x="13" y="34" width="22" height="4" rx="1.4" fill={shade} />
          <rect x="10.5" y="38" width="27" height="4" rx="1.8" fill={fill} />
          <line x1="16" y1="21" x2="32" y2="21" stroke={accent} strokeWidth="2" />
          <line x1="16" y1="30" x2="32" y2="30" stroke={accent} strokeWidth="1.6" />
        </g>
      )}

      {type === 'n' && (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M14 34c1-7 4-11 7-14-2.5.8-5.5 2.5-8.5 1.8-.8-2 .2-4.6 2-6.2l4.5-4.3L18 8l4.5 2.5C29 10.5 34.5 15.5 34.5 24c0 4-.8 7.4-2 10H14z"
            fill={fill}
          />
          <path d="M26 14c3 2.5 4.8 6.5 4.6 12" fill="none" stroke={accent} strokeWidth="2" />
          <circle cx="19.5" cy="15.5" r="1.4" fill={accent} stroke="none" />
          <rect x="12.5" y="34" width="23" height="4" rx="1.5" fill={shade} />
          <rect x="10.5" y="38" width="27" height="4" rx="1.8" fill={fill} />
        </g>
      )}

      {type === 'b' && (
        /* BISHOP (LÄUFER) — Iconic tall pointed mitre with bold DIAGONAL CLEFT + cross */
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="7.5" r="2.6" fill={accent} />
          <path
            d="M24 10c-5.8 3.6-8.4 9-6.6 15.5h13.2C32.4 19 29.8 13.6 24 10z"
            fill={fill}
          />
          {/* Bold diagonal Bishop Mitre Cleft Notch! */}
          <path d="M28.5 14.5L22.5 20.5" stroke={stroke} strokeWidth="2.6" />
          <path d="M24 17.2v4.6M21.8 19.5h4.4" stroke={accent} strokeWidth="1.9" />
          <path d="M17.5 25.5h13l2.2 8.5H15.3l2.2-8.5z" fill={fill} />
          <line x1="16.5" y1="25.5" x2="31.5" y2="25.5" stroke={accent} strokeWidth="2.3" />
          <rect x="13" y="34" width="22" height="4" rx="1.5" fill={shade} />
          <rect x="10.5" y="38" width="27" height="4" rx="1.8" fill={fill} />
        </g>
      )}

      {type === 'q' && (
        /* QUEEN — Wide 5-pointed spiked royal coronet crown with pearl orbs! */
        <g stroke={stroke} strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M9 15l5.5 14h19L39 15l-7.5 7.5L24 11l-7.5 11.5L9 15z"
            fill={fill}
          />
          {/* Pearl crown orbs on every spike */}
          <circle cx="8.5" cy="13.2" r="2.2" fill={accent} />
          <circle cx="16.2" cy="11.2" r="2.2" fill={accent} />
          <circle cx="24" cy="9.2" r="2.5" fill={accent} />
          <circle cx="31.8" cy="11.2" r="2.2" fill={accent} />
          <circle cx="39.5" cy="13.2" r="2.2" fill={accent} />
          <path d="M14.5 29h19l1.5 5H13l1.5-5z" fill={fill} />
          <line x1="14" y1="29" x2="34" y2="29" stroke={accent} strokeWidth="2.4" />
          <rect x="12" y="34" width="24" height="4" rx="1.5" fill={shade} />
          <rect x="10" y="38" width="28" height="4" rx="1.8" fill={fill} />
        </g>
      )}

      {type === 'k' && (
        /* KING — Sovereign arched crown topped with prominent gold cross */
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 5.5v8.5M20 9h8" stroke={accent} strokeWidth="2.6" />
          <path
            d="M24 14.5c-4.5-2.8-12-1.5-12 5.5 0 4.5 3.5 7.5 5 10h14c1.5-2.5 5-5.5 5-10 0-7-7.5-8.3-12-5.5z"
            fill={fill}
          />
          <path d="M24 15v15" stroke={accent} strokeWidth="1.9" />
          <line x1="16" y1="30" x2="32" y2="30" stroke={accent} strokeWidth="2.4" />
          <rect x="13" y="34" width="22" height="4" rx="1.5" fill={shade} />
          <rect x="10" y="38" width="28" height="4" rx="1.8" fill={fill} />
        </g>
      )}
    </svg>
  );
}
