/* ============================================================================
   TOURIST TRAP — NATURAL WONDERS & PERMANENT CONTINENT HORIZON ANCHORS
   Patch 9:
   • Every continent side carries a permanent, true-proportion signature
     natural giant pushed far back on the expanded 560-unit horizon to open
     generous scenic midgrounds in front:
       Africa        Mount Kilimanjaro (far back behind Sahara dunes, permanent
                     open-front Deadvlei, and wide Serengeti savanna)
       Asia          Mount Fuji (far back behind terraced valleys & towering
                     Guilin karst spires)
       Oceania       Uluru & Kata Tjuta (with breathing room on the red Outback
                     before golden beach, turquoise reef & Pacific islands)
       South America Cerro Fitz Roy & Andes (far back behind dense unbroken
                     Amazon rainforest & meandering river)
       North America Lake Louise & Victoria Glacier (replacing Half Dome;
                     turquoise glacial lake, towering Rockies & Tannen woods)
       Europe        Matterhorn & High Alps (far back behind patchwork fields,
                     country lane & walled hilltop town)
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
 *   shape:   dedicated 116×116 high-resolution geometry + shader recipe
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
    b: 162,
    H: 92,
    at: 230,
  },
  asia: {
    id: 'mt-fuji',
    name: 'Mt. Fuji',
    shape: 'fuji',
    offsetF: 0.26,
    b: 164,
    H: 94,
    at: 230,
  },
  oceania: {
    id: 'uluru',
    name: 'Uluru',
    shape: 'uluru',
    offsetF: -0.52,
    b: 54,
    H: 25,
    at: 105,
  },
  southAmerica: {
    id: 'fitz-roy',
    name: 'Cerro Fitz Roy',
    shape: 'fitzRoy',
    offsetF: 0.08,
    b: 138,
    H: 102,
    at: 235,
  },
  northAmerica: {
    id: 'lake-louise',
    name: 'Lake Louise & Victoria Glacier',
    shape: 'lakeLouise',
    offsetF: 0.08,
    b: 158,
    H: 88,
    at: 210,
  },
  europe: {
    id: 'matterhorn',
    name: 'Matterhorn',
    shape: 'matterhorn',
    offsetF: -0.22,
    b: 136,
    H: 100,
    at: 225,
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
