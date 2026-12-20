/* ============================================================================
   TOURIST TRAP — 2D GLYPH SET
   Hand-drawn 24×24 line icons for every landmark family and special tile
   (path data in glyphPaths.js), matching the portfolio's 1.75px line-icon
   style. `GlyphPaths` renders inside an existing SVG (the board); `GlyphIcon`
   is a standalone <svg>.
   ============================================================================ */

import { GLYPHS } from './glyphPaths.js';

/** Glyph paths inside an existing <svg>, centered on (x, y). */
export function GlyphPaths({ glyph, x = 0, y = 0, size = 24, color = 'currentColor', strokeWidth = 1.6 }) {
  const paths = GLYPHS[glyph] || GLYPHS.postcard;
  const s = size / 24;
  return (
    <g
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  );
}

/** Standalone glyph icon for HTML contexts. */
export function GlyphIcon({ glyph, className = 'h-6 w-6', color = 'currentColor', strokeWidth = 1.6, title }) {
  return (
    <svg viewBox="0 0 24 24" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <GlyphPaths glyph={glyph} x={12} y={12} size={24} color={color} strokeWidth={strokeWidth} />
    </svg>
  );
}
