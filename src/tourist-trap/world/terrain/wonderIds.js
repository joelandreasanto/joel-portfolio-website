/* ============================================================================
   TOURIST TRAP — NATURAL WONDERS & PERMANENT CONTINENT HORIZON ANCHORS
   Patch 10:
   • Every continent side carries a permanent, true-proportion signature
     natural giant pushed far back on the expanded 620-unit horizon:
       Africa        Mount Kilimanjaro (pushed far back at o ≈ 475, bigger &
                     grander behind Sahara dunes, seamless open-front Deadvlei,
                     and a deep Serengeti Savanna)
       Asia          Mount Fuji (pushed far back at o ≈ 470, much bigger & more
                     commanding so it towers behind all the Guilin karst spires)
       Oceania       Uluru & Kata Tjuta on the red Outback before Whitehaven
                     Beach, the Great Barrier Reef & South Pacific islands
       South America Cerro Fitz Roy & Andes (far back behind unbroken Amazon)
       North America REAL Lake Louise & Victoria Glacier (elongated 4.5:1
                     turquoise U-valley ribbon lake framed by Fairview Mountain,
                     Mount Niblock, stratified Rockies limestone walls & Mount
                     Victoria's broad glacier-draped wall at the far end)
       Europe        Matterhorn & High Alps (far back behind rolling hills,
                     patchwork meadows, European woods & hilltop town)
   ============================================================================ */

/** Legacy Zone 3 heightmap wonder set (all attractions use the dynamic Hero Stage). */
export const WONDER_IDS = new Set();

/**
 * Landmarks whose giant feature permanently anchors their continent's horizon
 * (plus Deadvlei, permanently featured on Africa's desert flank). Turn 1
 * prefers grand architectural showstoppers before these.
 */
export const HORIZON_ANCHOR_IDS = new Set(['kilimanjaro', 'deadvlei', 'mt-fuji', 'uluru', 'fitz-roy', 'lake-louise', 'matterhorn']);

/**
 * Permanent continent horizon icons (Zone 4, terrain/horizonPeaks.js + terrain/ground.js).
 *   shape:   dedicated 124×124 high-resolution geometry + shader recipe
 *   offsetF: lateral offset across the continent side (−1..+1 of halfSide)
 *   b:       base half-width (world units)
 *   H:       true-proportion summit height above horizon foothills (world units)
 *   at:      radial distance past ZONES.horizon (world units)
 */
export const CONTINENT_HORIZON_ICONS = {
  africa: {
    id: 'kilimanjaro',
    name: 'Mount Kilimanjaro',
    shape: 'kilimanjaro',
    offsetF: 0.08,
    b: 196,
    H: 124,
    at: 262,
  },
  asia: {
    id: 'mt-fuji',
    name: 'Mt. Fuji',
    shape: 'fuji',
    offsetF: 0.24,
    b: 206,
    H: 134,
    at: 256,
  },
  oceania: {
    id: 'uluru',
    name: 'Uluru',
    shape: 'uluru',
    offsetF: -0.52,
    b: 56,
    H: 26,
    at: 96,
  },
  southAmerica: {
    id: 'fitz-roy',
    name: 'Cerro Fitz Roy',
    shape: 'fitzRoy',
    offsetF: 0.08,
    b: 148,
    H: 112,
    at: 250,
  },
  northAmerica: {
    id: 'lake-louise',
    name: 'Lake Louise & Victoria Glacier',
    shape: 'lakeLouise',
    offsetF: 0.06,
    b: 185,
    H: 102,
    at: 215,
  },
  europe: {
    id: 'matterhorn',
    name: 'Matterhorn',
    shape: 'matterhorn',
    offsetF: -0.22,
    b: 146,
    H: 108,
    at: 240,
  },
};

/** Kept for compatibility with any caller inspecting named horizon icons. */
export const HORIZON_ICONS = {
  'mt-fuji': CONTINENT_HORIZON_ICONS.asia,
  kilimanjaro: CONTINENT_HORIZON_ICONS.africa,
  uluru: CONTINENT_HORIZON_ICONS.oceania,
  'fitz-roy': CONTINENT_HORIZON_ICONS.southAmerica,
  'lake-louise': CONTINENT_HORIZON_ICONS.northAmerica,
  matterhorn: CONTINENT_HORIZON_ICONS.europe,
};
