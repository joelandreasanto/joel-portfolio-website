/* ============================================================================
   TOURIST TRAP — MONOGRAM GEOMETRY (Section 1)
   The TT monogram: two pillars under one sleek architectural crossbar, read
   at a glance as the π symbol. It is drawn on the same dark-slate tile, with
   the same two aquamarine gradients and screen-blended overlap, as the JS
   monogram of joelsanto.ch, whose geometry is repeated here for the "by
   Joel Santo" credit (the game never imports from App.jsx).

   TT: the deep-teal stroke is the first T (crossbar with its curled left
   tip, and the left pillar that hooks inward like π's left leg). The bright
   stroke is the second T (the crossbar from the left pillar's edge, and the
   right pillar ending in π's outward foot); where it lies over the crossbar
   the screen blend makes the shared bar glow, as the J glows over the S.
   The TT sits on the game's ink-black #0B0D11 tile with a soft aquamarine
   (#5EEAD4) glow under its crossbar; the JS keeps the portfolio's tile.
   ============================================================================ */

export const TILE = { x: 2, y: 2, size: 60, rx: 14, fill: '#1E222A', stroke: 'rgba(126, 245, 227, 0.22)', strokeWidth: 1.2 };
/** The TT sits on the game's own ink-black (#0B0D11) so its aquamarine crossbar glows. */
export const TT_TILE = { ...TILE, fill: '#0B0D11', stroke: 'rgba(94, 234, 212, 0.34)' };

export const DEEP = { from: '#32C9B7', to: '#1FA394', x1: 20, y1: 12, x2: 44, y2: 52, opacity: 0.84 };
export const BRIGHT = { from: '#8DF7E7', to: '#5EEAD4', x1: 44, y1: 18, x2: 20, y2: 52, opacity: 0.78 };
export const STROKE_WIDTH = 5.4;

export const TT_PATHS = {
  deep: 'M13.4 20 C14.5 17.5, 16.5 16.2, 19.6 16.2 L52 16.2 M25.8 16.2 L25.8 39 C25.8 43.6, 24.6 46.4, 21.9 48.6',
  bright: 'M28.5 16.2 L52 16.2 M40.2 16.2 L40.2 42 C40.2 46.2, 42 48.3, 45.6 48.3 C46.7 48.3, 47.6 48.1, 48.4 47.7',
  /** The architectural crossbar, blurred underneath as a soft #5EEAD4 glow. */
  glow: 'M13.4 20 C14.5 17.5, 16.5 16.2, 19.6 16.2 L52 16.2',
};
export const GLOW = { color: '#5EEAD4', blur: 2.4, opacity: 0.7 };

export const JS_PATHS = {
  deep: 'M43.8 18.8 C43.8 14.3, 38.6 12.5, 32 12.5 C25.2 12.5, 21 15.8, 21 20.8 C21 26.2, 25.5 28.8, 32.5 31.2 C39.5 33.6, 43.8 36.2, 43.8 42.2 C43.8 48.2, 38.8 51.5, 32 51.5 C26.2 51.5, 21.8 49.2, 20.2 44.5',
  bright: 'M43.8 18.4 L43.8 42.2 C43.8 48.2, 38.8 51.5, 32 51.5 C26.2 51.5, 21.8 49.2, 20.2 44.5',
};

/** Standalone SVG markup of the TT monogram (favicon and anything outside React). */
export function ttMonogramSvg() {
  const tile = TT_TILE;
  const grad = (id, g) =>
    `<linearGradient id='${id}' x1='${g.x1}' y1='${g.y1}' x2='${g.x2}' y2='${g.y2}' gradientUnits='userSpaceOnUse'><stop offset='0' stop-color='${g.from}'/><stop offset='1' stop-color='${g.to}'/></linearGradient>`;
  const stroke = (d, id, g, extra = '') =>
    `<path d='${d}' fill='none' stroke='url(#${id})' stroke-width='${STROKE_WIDTH}' stroke-opacity='${g.opacity}' stroke-linecap='butt' stroke-linejoin='round'${extra}/>`;
  return [
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>`,
    `<defs>${grad('d', DEEP)}${grad('b', BRIGHT)}<filter id='g' x='-20%' y='-60%' width='140%' height='220%'><feGaussianBlur stdDeviation='${GLOW.blur}'/></filter></defs>`,
    `<rect x='${tile.x}' y='${tile.y}' width='${tile.size}' height='${tile.size}' rx='${tile.rx}' fill='${tile.fill}' stroke='${tile.stroke}' stroke-width='${tile.strokeWidth}'/>`,
    `<path d='${TT_PATHS.glow}' fill='none' stroke='${GLOW.color}' stroke-width='${STROKE_WIDTH}' stroke-opacity='${GLOW.opacity}' filter='url(#g)'/>`,
    stroke(TT_PATHS.deep, 'd', DEEP),
    stroke(TT_PATHS.bright, 'b', BRIGHT, ` style='mix-blend-mode:screen'`),
    `</svg>`,
  ].join('');
}

/** The TT monogram as a data URL for <link rel="icon">. */
export const ttFaviconHref = () => `data:image/svg+xml,${encodeURIComponent(ttMonogramSvg())}`;
