/* ============================================================================
   TOURIST TRAP — SELECTABLE BRUSHED-BRASS TOKENS (Section 7)
   2D brass medallions (ui/board/TokenPiece.jsx) and Three.js models
   (world/tokens/tokenModels.js); Patch 4A adds the last three.
   ============================================================================ */

export const TOKENS = [
  { id: 'tuk-tuk', name: 'Mini Tuk-Tuk' },
  { id: 'biplane', name: 'Vintage Biplane' },
  { id: 'film-camera', name: 'Classic Film Camera' },
  { id: 'leather-trunk', name: 'Stickered Leather Trunk' },
  { id: 'compass-rose', name: 'Compass Rose' },
  { id: 'hot-air-balloon', name: 'Hot Air Balloon' },
  { id: 'gondola-cabin', name: 'Alpine Gondola Cabin' },
  { id: 'vespa', name: 'Classic Vespa' },
  // Patch 4A
  { id: 'sport-motorcycle', name: 'Sporty Motorcycle' },
  { id: 'sbb-wagon', name: 'SBB Train Wagon' },
  { id: 'alfa-stelvio', name: 'Alfa Romeo Stelvio Quadrifoglio' },
];

export const TOKENS_BY_ID = Object.fromEntries(TOKENS.map((t) => [t.id, t]));
