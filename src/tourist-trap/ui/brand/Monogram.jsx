/* ============================================================================
   TOURIST TRAP — MONOGRAMS
   <TTMonogram>: the game's π-style TT mark (lobby header, room lobby, and
   the top-left of the in-game header bar beside TOURIST TRAP). <JSMonogram>: Joel Santo's portfolio mark for the credit line.
   Both share one renderer so they stay identical in tile and glow.
   ============================================================================ */

import { useId } from 'react';
import { BRIGHT, DEEP, GLOW, JS_PATHS, STROKE_WIDTH, TILE, TT_PATHS, TT_TILE } from './monograms.js';

function MonogramSvg({ paths, size, label, className, tile = TILE }) {
  const uid = useId().replace(/:/g, '');
  const gradient = (id, g) => (
    <linearGradient id={id} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} gradientUnits="userSpaceOnUse">
      <stop offset="0%" stopColor={g.from} />
      <stop offset="100%" stopColor={g.to} />
    </linearGradient>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} role="img" aria-label={label}>
      <defs>
        {gradient(`${uid}d`, DEEP)}
        {gradient(`${uid}b`, BRIGHT)}
        {paths.glow && (
          <filter id={`${uid}g`} x="-20%" y="-60%" width="140%" height="220%">
            <feGaussianBlur stdDeviation={GLOW.blur} />
          </filter>
        )}
      </defs>
      <rect x={tile.x} y={tile.y} width={tile.size} height={tile.size} rx={tile.rx} fill={tile.fill} stroke={tile.stroke} strokeWidth={tile.strokeWidth} />
      {paths.glow && <path d={paths.glow} stroke={GLOW.color} strokeWidth={STROKE_WIDTH} strokeOpacity={GLOW.opacity} filter={`url(#${uid}g)`} />}
      <path d={paths.deep} stroke={`url(#${uid}d)`} strokeWidth={STROKE_WIDTH} strokeOpacity={DEEP.opacity} strokeLinecap="butt" strokeLinejoin="round" />
      <path
        d={paths.bright}
        stroke={`url(#${uid}b)`}
        strokeWidth={STROKE_WIDTH}
        strokeOpacity={BRIGHT.opacity}
        strokeLinecap="butt"
        strokeLinejoin="round"
        style={{ mixBlendMode: 'screen' }}
      />
    </svg>
  );
}

/** The Tourist Trap TT (π) monogram. */
export function TTMonogram({ size = 36, className = '' }) {
  return <MonogramSvg paths={TT_PATHS} tile={TT_TILE} size={size} className={className} label="Tourist Trap monogram" />;
}

/** Joel Santo's JS monogram (credit line). */
export function JSMonogram({ size = 18, className = '' }) {
  return <MonogramSvg paths={JS_PATHS} size={size} className={className} label="Joel Santo monogram" />;
}
