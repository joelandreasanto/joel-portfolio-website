/* ============================================================================
   TOURIST TRAP — NATURAL WONDERS (Patch 3)
   Landmarks that rise as heightmap terrain deep in Zone 3 instead of being
   modelled as buildings (world/terrain/wonders.js). Pure data, no Three.js:
   the layout uses it to decide who sits where.
   ============================================================================ */

export const WONDER_IDS = new Set(['matterhorn', 'lake-louise', 'fitz-roy', 'grand-canyon', 'uluru', 'yosemite', 'kilimanjaro']);

/**
 * Patch 4B (Tier 3): massive natural icons that rise in the 360° continent horizon itself,
 * on the ray behind their tile, at their real slopes. Their tile keeps a Tier 2 monument in
 * front (the Chureito Pagoda before Mt. Fuji, the White City's cathedral before El Misti).
 *   b: base half-width (world units) · steep: summit slope (degrees) · p: profile exponent
 *   (h = H·(1 − r)^p, so the flanks are concave: steepest at the summit, a long gentle skirt)
 *   snow: snow line (fraction of the height) · crater: summit crater radius (fraction of b)
 */
export const HORIZON_ICONS = {
  // Patch 5A: at the world scale (scale.js natureHeight): Fuji about 55 units, El Misti about 45.
  'mt-fuji': { name: 'Mt. Fuji', b: 112, steep: 37, p: 1.5, snow: 0.62, crater: 0.03, at: 125 },
  arequipa: { name: 'El Misti', b: 86, steep: 36, p: 1.4, snow: 0.8, crater: 0.03, at: 115 },
};
