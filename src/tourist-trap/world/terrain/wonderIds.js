/* ============================================================================
   TOURIST TRAP — NATURAL WONDERS & PERMANENT CONTINENT HORIZON ANCHORS
   Patch 8:
   • Every continent side carries a permanent, true-proportion signature
     natural giant pushed far enough back on the expanded 450-unit horizon to
     leave generous scenic space in front (Sahara dunes + Deadvlei + Serengeti
     before Kilimanjaro; Guilin karst peaks before Mt. Fuji; compact Outback
     with breathing room round Uluru + Kata Tjuta before the Pacific Ocean;
     dense Amazon rainforest & meandering river before the Andes + Fitz Roy;
     red-rock mesas & pine forests before Half Dome + El Capitan; rolling
     countryside & Alpine woods before the high-resolution Matterhorn).
   • Each horizon anchor is rendered as a dedicated high-resolution 120×120
     sculpted peak mesh (terrain/horizonPeaks.js) blended seamlessly into the
     surrounding continent terrain for crisp arêtes, craters, ribs and snow.
   ============================================================================ */

/** Legacy Zone 3 heightmap wonder set (all attractions use the dynamic Hero Stage). */
export const WONDER_IDS = new Set();

/**
 * Landmarks whose giant mountain/monolith permanently anchors their continent's
 * horizon. Used to prefer architectural showstoppers as Turn 1 stage starters
 * and to pair these tiles with foreground vantage models on the Hero Stage.
 */
export const HORIZON_ANCHOR_IDS = new Set(['kilimanjaro', 'mt-fuji', 'uluru', 'fitz-roy', 'yosemite', 'matterhorn']);

/**
 * Permanent continent horizon icons (Zone 4, terrain/horizonPeaks.js + terrain/ground.js).
 *   shape:   dedicated high-resolution geometry + shader recipe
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
    b: 146,
    H: 78,
    at: 162,
  },
  asia: {
    id: 'mt-fuji',
    name: 'Mt. Fuji',
    shape: 'fuji',
    offsetF: 0.24,
    b: 148,
    H: 80,
    at: 166,
  },
  oceania: {
    id: 'uluru',
    name: 'Uluru',
    shape: 'uluru',
    offsetF: -0.54,
    b: 48,
    H: 23,
    at: 78,
  },
  southAmerica: {
    id: 'fitz-roy',
    name: 'Cerro Fitz Roy',
    shape: 'fitzRoy',
    offsetF: 0.08,
    b: 122,
    H: 90,
    at: 176,
  },
  northAmerica: {
    id: 'yosemite',
    name: 'Half Dome',
    shape: 'halfDome',
    offsetF: 0.08,
    b: 120,
    H: 76,
    at: 168,
  },
  europe: {
    id: 'matterhorn',
    name: 'Matterhorn',
    shape: 'matterhorn',
    offsetF: -0.22,
    b: 118,
    H: 88,
    at: 170,
  },
};

/** Kept for compatibility with any caller inspecting named horizon icons. */
export const HORIZON_ICONS = {
  'mt-fuji': CONTINENT_HORIZON_ICONS.asia,
  kilimanjaro: CONTINENT_HORIZON_ICONS.africa,
  uluru: CONTINENT_HORIZON_ICONS.oceania,
  'fitz-roy': CONTINENT_HORIZON_ICONS.southAmerica,
  yosemite: CONTINENT_HORIZON_ICONS.northAmerica,
  matterhorn: CONTINENT_HORIZON_ICONS.europe,
};
