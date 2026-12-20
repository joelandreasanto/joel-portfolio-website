/* ============================================================================
   TOURIST TRAP — BRUSHED-BRASS TOKEN MEDALLIONS (2D)
   Brass disc + colored enamel rim + engraved token icon. The 3D models
   replace these in Phase 4; ids match data/tokens.js.
   ============================================================================ */

import { useId } from 'react';

const TOKEN_ICONS = {
  'tuk-tuk': ['M3 16V9a2 2 0 0 1 2-2h7l3 4h3a2 2 0 0 1 2 2v3z', 'M5 7V5h9', 'M7 18.5a1.6 1.6 0 1 1-.01 0', 'M17 18.5a1.6 1.6 0 1 1-.01 0'],
  biplane: ['M3 9h18', 'M3 14h18', 'M8 9v5M16 9v5', 'M12 5v14', 'M12 3.5v1.5', 'M9.5 19h5'],
  'film-camera': ['M3 8h18v11H3z', 'M12 10.5a3 3 0 1 1-.01 0', 'M6 8V6h4v2', 'M17 10.5h1.5'],
  'leather-trunk': ['M4 7h16v12H4z', 'M8 7v12M16 7v12', 'M10 7V5h4v2', 'M4 12h16'],
  'compass-rose': ['M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z', 'M12 10.5a1.5 1.5 0 1 1-.01 0'],
  'hot-air-balloon': ['M12 3a7 7 0 0 1 7 7c0 4-4 6-5 8h-4c-1-2-5-4-5-8a7 7 0 0 1 7-7z', 'M10 20h4v2h-4z', 'M12 3c-2 3-2 12 0 15', 'M12 3c2 3 2 12 0 15'],
  'gondola-cabin': ['M2 5l20 4', 'M12 7v3', 'M7.5 10h9l1 9h-11z', 'M9 12h6v3.5H9z'],
  vespa: ['M5 18.5a2 2 0 1 1-.01 0', 'M19 18.5a2 2 0 1 1-.01 0', 'M3 16.5c0-3 2-4.5 5-4.5h4l1 4.5h4c0-3 1.5-4.5 3-5', 'M8.5 12V10h4', 'M18 11.5L16.5 6H19'],
  // Patch 4A
  'sport-motorcycle': ['M5 18a2.5 2.5 0 1 1-.01 0', 'M19 18a2.5 2.5 0 1 1-.01 0', 'M5 15.5l4-4h5l3-3h2.5', 'M9 11.5l3 4h4l3-4', 'M14 11.5l-1.5-3H9'],
  'sbb-wagon': ['M3 6h18v10H3z', 'M5 9h3v3H5zM10.5 9h3v3h-3zM16 9h3v3h-3z', 'M3 14h18', 'M7 18a1.5 1.5 0 1 1-.01 0', 'M17 18a1.5 1.5 0 1 1-.01 0', 'M2 20.5h20'],
  'alfa-stelvio': ['M2.5 16v-3.5l3-1 3-4h7l3.5 4 2.5 1V16z', 'M6.5 17.5a1.8 1.8 0 1 1-.01 0', 'M17.5 17.5a1.8 1.8 0 1 1-.01 0', 'M9 11.5V8.5M14.5 11.5V8.5', 'M20.5 13.5l-1 1.5-1-1.5z'],
};

function MedallionDefs({ id }) {
  return (
    <defs>
      <radialGradient id={`${id}-brass`} cx="35%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#FFF1C9" />
        <stop offset="38%" stopColor="#E3C27A" />
        <stop offset="75%" stopColor="#B58B3E" />
        <stop offset="100%" stopColor="#7A5E2C" />
      </radialGradient>
    </defs>
  );
}

/** Token medallion drawn at (x, y) inside an SVG. Pass `gradientId` from a shared <defs>. */
export function TokenMedallion({ token, color, x = 0, y = 0, size = 24, active = false, dimmed = false, gradientId }) {
  const r = size / 2;
  const paths = TOKEN_ICONS[token] || TOKEN_ICONS['compass-rose'];
  const iconSize = size * 0.58;
  return (
    <g transform={`translate(${x} ${y})`} opacity={dimmed ? 0.35 : 1}>
      {active && <circle r={r * 1.45} fill="none" stroke={color} strokeWidth={size * 0.07} className="tt-token-pulse" />}
      <circle r={r * 1.04} cy={size * 0.08} fill="#000" opacity="0.45" />
      <circle r={r} fill={color} />
      <circle r={r * 0.8} fill={`url(#${gradientId})`} stroke="#5B4520" strokeWidth={size * 0.025} />
      <g
        transform={`translate(${-iconSize / 2} ${-iconSize / 2}) scale(${iconSize / 24})`}
        fill="none"
        stroke="#3B2A10"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </g>
  );
}

/** Shared brass gradient for an SVG that draws several medallions. */
export function TokenDefs({ id }) {
  return <MedallionDefs id={id} />;
}

/** Standalone token badge for HTML contexts (lobby, roster). */
export default function TokenBadge({ token, color, size = 32, active = false, dimmed = false, className = '' }) {
  const id = useId().replace(/:/g, '');
  const box = size * 1.5;
  return (
    <svg width={box} height={box} viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`} className={className} aria-hidden="true">
      <MedallionDefs id={id} />
      <TokenMedallion token={token} color={color} size={size} active={active} dimmed={dimmed} gradientId={`${id}-brass`} />
    </svg>
  );
}
