/* ============================================================================
   TOURIST TRAP — VISA STAMP
   A colorful country stamp for one owned attraction (Passport tab 1).
   Shape, tilt and ink vary deterministically per landmark.
   ============================================================================ */

import { REGION_STYLES } from '../../config/theme.js';
import { GlyphPaths } from '../board/LandmarkGlyph.jsx';

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

const SHAPES = ['circle', 'rect', 'octagon', 'oval'];

export default function VisaStamp({ stamp, size = 132 }) {
  const h = hash(stamp.landmarkId);
  const shape = SHAPES[h % SHAPES.length];
  const tilt = ((h >> 4) % 19) - 9;
  const ink = REGION_STYLES[stamp.region]?.hex || '#5EEAD4';
  const label = stamp.short.toUpperCase();
  const country = stamp.country.toUpperCase();

  let outline;
  if (shape === 'circle') outline = <><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="38" strokeDasharray="2 2" /></>;
  else if (shape === 'oval') outline = <><ellipse cx="50" cy="50" rx="46" ry="36" /><ellipse cx="50" cy="50" rx="40" ry="30" strokeDasharray="2 2" /></>;
  else if (shape === 'octagon') outline = <><polygon points="30,6 70,6 94,30 94,70 70,94 30,94 6,70 6,30" /><polygon points="33,13 67,13 87,33 87,67 67,87 33,87 13,67 13,33" strokeDasharray="2 2" /></>;
  else outline = <><rect x="6" y="14" width="88" height="72" rx="6" /><rect x="12" y="20" width="76" height="60" rx="3" strokeDasharray="2 2" /></>;

  return (
    <div className="tt-stamp-in flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} style={{ transform: `rotate(${tilt}deg)` }} aria-label={`Visa stamp: ${stamp.name}`}>
        <g fill="none" stroke={ink} strokeWidth="2.2" opacity="0.92">
          {outline}
        </g>
        <text x="50" y="27" textAnchor="middle" fontSize="7" fontWeight="800" fill={ink} letterSpacing="1" fontFamily="ui-monospace, monospace">
          {country.length > 18 ? `${country.slice(0, 17)}…` : country}
        </text>
        <GlyphPaths glyph={stamp.glyph} x={50} y={50} size={28} color={ink} strokeWidth={1.8} />
        <text x="50" y="75" textAnchor="middle" fontSize={label.length > 12 ? 6.5 : 8} fontWeight="800" fill={ink} letterSpacing="0.6">
          {label}
        </text>
        <text x="50" y="84" textAnchor="middle" fontSize="5.5" fill={ink} fontFamily="ui-monospace, monospace" opacity="0.85">
          ENTRY · ROUND {stamp.since}
        </text>
      </svg>
      <span className="mt-1 text-center text-[11px] leading-tight text-[#CBD5E1]">
        {stamp.flag} {stamp.name}
      </span>
    </div>
  );
}
