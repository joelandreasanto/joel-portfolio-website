/* ============================================================================
   TOURIST TRAP — SELECTABLE BRUSHED-BRASS TOKENS (Section 7)
   Rendered as 2D brass medallions now, modelled in Three.js in Phase 4.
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
];

export const TOKENS_BY_ID = Object.fromEntries(TOKENS.map((t) => [t.id, t]));
