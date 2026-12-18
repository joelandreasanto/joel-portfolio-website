/* ============================================================================
   TOURIST TRAP — 2D GLYPH SET
   Hand-drawn 24×24 line icons for every landmark family and special tile,
   matching the portfolio's 1.75px line-icon style. `GlyphPaths` renders
   inside an existing SVG (the board); `GlyphIcon` is a standalone <svg>.
   ============================================================================ */

const WATER = 'M2 20.5c2 1 4-1 6 0s4 1 6 0 4-1 6 0';

const GLYPHS = {
  // ── Landmarks ──────────────────────────────────────────────────────────
  arena: ['M3 20V9c6-3 12-3 18 0v11', 'M3 13h18', 'M3 16.5h18', 'M6 9v11M9 8.2V20M12 8v12M15 8.2V20M18 9v11'],
  deadTree: ['M2 20c4-6 8-8 11-8s6 3 9 8', 'M12 18v-7', 'M12 13.5l-3-3M12 12.5l2.8-2.8M9 10.5l-.8-2M14.8 9.7l.9-1.8'],
  waterfall: ['M3 5h6v15', 'M21 5h-6v15', 'M10.5 5v12M12 5v13.5M13.5 5v12', 'M8 20.5c1.5-1 6.5-1 8 0'],
  flatPeak: ['M2 19l7-9h6l7 9z', 'M9 10l1.6 2 1.4-1.4 1.4 1.4L15 10'],
  kasbah: ['M4 20V10h3V7h4v3h2V5h4v5h3v10z', 'M8 14h1.5M14 13h1.5M10.5 17h2', 'M2 20h20'],
  columns: ['M3 8l9-4 9 4z', 'M4 8.5h16', 'M6 9.5v9.5M10 9.5v9.5M14 9.5v9.5M18 9.5v9.5', 'M3 20h18'],
  facade: ['M2 21V4h20v17', 'M7 21v-6h10v6', 'M8 15v-4l4-3 4 3v4', 'M6 11h12', 'M11 21v-3h2v3'],
  pyramid: ['M2 20l7-11 7 11z', 'M12.5 13.5L16 8.5l6 11.5', 'M9 9l2.5 11'],
  obelisk: ['M12 3l1.6 3v14h-3.2V6z', 'M4 20v-9l3-1v10', 'M20 20v-9l-3-1v10', 'M3 20h18'],
  karst: ['M3 18c1-6 2-9 3-9s2 3 2 9', 'M9 18c1-8 2-11 3.5-11S15 10 15 18', 'M16 18c.8-5 1.6-7 2.5-7s1.7 2 2.5 7', WATER],
  templeTowers: ['M12 3l2 5v12h-4V8z', 'M6.5 9l1.5 4v7H5v-7z', 'M17.5 9l1.5 4v7h-3v-7z', 'M3 20h18'],
  fortress: ['M3 19v-7h2v-2h2v2h2V8h2V6h2v2h2v4h2v-2h2v2h2v7z', 'M2 21.5h20', 'M10 19v-3h4v3'],
  goldenDome: ['M7 12.5a5 5 0 0 1 10 0', 'M12 5.5v2', 'M6 12.5h12v5H6z', 'M3 21h18', 'M5 19.5h14'],
  monolith: ['M7 20c0-8 1-14 5-14s5 6 5 14', 'M3 20c0-2 2-3 3-3', 'M18 17c1 0 3 1 3 3', 'M2 20h20', 'M9.5 10h5'],
  greatWall: ['M2 18l5-4 5 2 5-5 5 3', 'M2 20.5l5-4 5 2 5-5 5 3', 'M6 14.6V12h2v2.1', 'M16 11.6V9h2v2.6'],
  torii: ['M3 7c6 1.2 12 1.2 18 0', 'M5 10.5h14', 'M7 7.6V20M17 7.6V20', 'M12 8.2v2.3'],
  japaneseCastle: ['M5 20h14', 'M7 20v-4h10v4', 'M5.5 16l2.5-3h8l2.5 3', 'M8 13v-2h8v2', 'M6.8 11l2.2-3h6l2.2 3', 'M10 8V6h4v2', 'M9 6l3-2.2L15 6'],
  fujiPagoda: ['M2 18l7-10 2 1.6L13 8l8 10', 'M7.6 10l1.4 1 2-1.4 2 1.4', 'M17.5 20v-8', 'M15.5 13h4M16 15.7h3M15.5 18.2h4'],
  moai: ['M8 21V9c0-3 1.5-5 4-5s4 2 4 5v12', 'M10 10h4', 'M12 10v4.5', 'M10 16.5h4'],
  seaStacks: ['M4 19v-9l2-2 1.2 2v9', 'M10 19v-7l2-2 1 3v6', 'M16 19V9l2-1 1.2 2v9', WATER],
  outbackRock: ['M2 18c2-6 5-7 10-7s8 1 10 7z', 'M17 4.5a2 2 0 1 1-.01 0', 'M6 15c2-1 4-1.4 6-1.4'],
  fjord: ['M2 20L7 6l4 9 3-5 8 10', 'M2 20h20', 'M5 17c2 .6 4 .6 6 0'],
  lagoonPeak: ['M6 17c1-6 3-11 6-11s5 6 6 11', 'M2 19.5c3 1 6 1 10 1s7 0 10-1', 'M18 17v-2h3v2'],
  stepPyramid: ['M3 20h18', 'M5 20v-3h14v3', 'M7 17v-3h10v3', 'M9 14v-3h6v3', 'M10.5 11V9h3v2', 'M12 20v-9'],
  christ: ['M12 3.2a1.4 1.4 0 1 1-.01 0', 'M4.5 8.8h15', 'M12 6v14', 'M10 20h4', 'M2 22c3-3 6-4 10-4s7 1 10 4'],
  spires: ['M2 20l4-8 2 3 3-9 2 6 2-4 3 5 4 7z', 'M10 9l1 1.4M14 12l.8 1'],
  terraces: ['M12 20c1-8 3-14 5.5-14S21 12 22 20', 'M2 20h11', 'M3 17h8.5', 'M4 14h7', 'M5 11h5.5'],
  cathedral: ['M4 20v-9h16v9', 'M4 11V7h3v4', 'M17 11V7h3v4', 'M10 20v-4a2 2 0 0 1 4 0v4', 'M8 7l4-4 4 4'],
  island: ['M4 17c2-3 5-4 8-4s6 1 8 4', 'M12 6.5a2.5 2.5 0 1 1-.01 0', 'M2 20c3 1 6 1 10 1s7 0 10-1'],
  lakePeaks: ['M2 15l5-7 3 4 3-6 4 5 5 4', 'M4 18h16', 'M7 21h10'],
  geyser: ['M12 15c-2-3-1-6 0-9', 'M12 15c2-3 1-6 0-9', 'M3 19c3-2 6-3 9-3s6 1 9 3', 'M8 6.5c-1-1 0-2.5 1-2.5', 'M16 6.5c1-1 0-2.5-1-2.5'],
  halfDome: ['M3 20c0-8 3-14 8-14 2 0 3 1 3 4v10', 'M14 10l7 10', 'M2 20h20'],
  canyon: ['M2 8h6l2 4h4l2-4h6', 'M2 13h4l3 5h6l3-5h4', 'M2 18.5h20'],
  suspensionBridge: ['M7 5v13M17 5v13', 'M2 13c3-1 4-6 5-8 2 5 8 5 10 0 1 2 2 7 5 8', 'M2 15h20', WATER],
  torchStatue: ['M12 8v12', 'M9.5 20h5', 'M8.5 22h7', 'M12 10l3-5', 'M14.2 3.6l1.8 1.2', 'M10 7.5l2-2 2 2'],
  chalkCliffs: ['M2 9h11l2 3 2 1h5v8H2z', 'M4 12h7M4 15h9M4 18h6', 'M14 18.5c2 1 4-1 6 0'],
  tidalAbbey: ['M4 18c2-4 4-7 8-7s6 3 8 7', 'M12 3v8', 'M10.5 7h3', 'M2 20.5c3 1 6 1 10 1s7 0 10-1'],
  fairytaleCastle: ['M6 20V10l1.5-3L9 10v10', 'M15 20V8l1.5-4L18 8v12', 'M9 20v-6h6v6', 'M11 14v-3h2v3', 'M2 21h20'],
  archBridge: ['M2 12h20', 'M2 12v8M22 12v8', 'M2 20c2-5 4-5 6 0', 'M8 20c2-5 6-5 8 0', 'M16 20c2-5 4-5 6 0', 'M4 12V8.5h16V12', 'M8 8.5V6h3v2.5'],
  basilicaDome: ['M7 12.5a5 5 0 0 1 10 0', 'M12 5.5v2', 'M11 5.5h2', 'M5.5 12.5h13', 'M6 12.5v7.5M18 12.5v7.5', 'M9 15v5M12 15v5M15 15v5', 'M4.5 20h15'],
  matterhorn: ['M2 20l7-6 3-10 3 6 7 10z', 'M10 9.5l2 1 1.2-2 1 3'],

  // ── Special tiles ──────────────────────────────────────────────────────
  airport: ['M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0v5l-8 5v2l8-2.5V18l-2.2 1.6V21l3.7-1 3.7 1v-1.4L13 18v-5z'],
  departure: ['M5 20V5h14v15', 'M9 5v15', 'M5 9.5h4', 'M11.5 13h6', 'M15 10l3 3-3 3'],
  jail: ['M5 4h14v16H5z', 'M9 4v16M12 4v16M15 4v16', 'M5 9h14'],
  lounge: ['M5 12V9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3', 'M3 12h18v5H3z', 'M5 17v3M19 17v3'],
  customs: ['M7 18v-5a5 5 0 0 1 10 0v5', 'M5 18h14v3H5z', 'M12 3v2', 'M4.5 6.5l1.4 1.4M19.5 6.5l-1.4 1.4', 'M12 10v4'],
  gondola: ['M2 5l20 4', 'M12 7v3', 'M8 10h8l1 8H7z', 'M9 12h6v3H9z'],
  passport: ['M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z', 'M12 8a3 3 0 1 1-.01 0', 'M9 11h6', 'M9.5 16.5h5'],
  signal: ['M4 20v-3', 'M8 20v-6', 'M12 20V10', 'M16 20V6', 'M20 20V3'],
  suitcase: ['M4 8h16v11H4z', 'M9 8V5h6v3', 'M8 8v11M16 8v11', 'M6.5 21h1M16.5 21h1'],
  taxi: ['M3 16v-3l2-5h14l2 5v3z', 'M4 16v2.5h3V16M17 16v2.5h3V16', 'M7 13h.01M17 13h.01', 'M10 6h4l.6 2h-5.2z'],
  exchange: ['M4 9h13l-3-3', 'M20 15H7l3 3', 'M12 10.5v3'],
  duty: ['M4 10h16v10H4z', 'M3 7h18v3H3z', 'M12 7v13', 'M12 7c-1-3-5-3-5 0', 'M12 7c1-3 5-3 5 0'],
  medevac: ['M9 4h6v5h5v6h-5v5H9v-5H4V9h5z'],
  ticket: ['M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z', 'M9 7.5v1.5M9 11v2M9 15v1.5', 'M12 11h6M12 14h4'],
  postcard: ['M3 6h18v12H3z', 'M14 8.5h4.5v4H14z', 'M5 10h6M5 13h6M5 16h4'],
};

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
