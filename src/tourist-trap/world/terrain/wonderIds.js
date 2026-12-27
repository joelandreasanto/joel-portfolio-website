/* ============================================================================
   TOURIST TRAP — NATURAL WONDERS & PERMANENT CONTINENT HORIZON ANCHORS
   Patch 7:
   • Every continent side carries a permanent, true-proportion signature
     natural icon on its 360° horizon (CONTINENT_HORIZON_ICONS), regardless of
     which attraction tiles were dealt onto the board:
       Africa        Mount Kilimanjaro (shield volcano + Kibo caldera + Mawenzi)
       Asia          Mount Fuji (true concave stratovolcano + Hoei flank notch)
       Oceania       Uluru (flat-topped monolith on compact Outback before the Pacific)
       South America Cerro Fitz Roy (sheer Patagonian granite spires in the Andes)
       North America Half Dome / High Sierra (sliced granite dome in the Rockies)
       Europe        Matterhorn (four-ridged hooked pyramidal horn in the Alps)
   • Every attraction tile — including those natural sites — now participates
     in its side's dynamic Hero Stage (building a local vantage/diorama in
     landmarks/natural.js or asia.js when its giant icon already anchors the
     horizon). WONDER_IDS is empty so no static Zone 3 mesh overlaps the stage
     or plants stray trees across the board.
   ============================================================================ */

/** Legacy Zone 3 heightmap wonder set (Patch 7: all attractions use the dynamic Hero Stage). */
export const WONDER_IDS = new Set();

/**
 * Landmarks whose giant mountain/monolith permanently anchors their continent's
 * horizon. Used to prefer architectural showstoppers as Turn 1 stage starters
 * and to pair these tiles with foreground vantage models on the Hero Stage.
 */
export const HORIZON_ANCHOR_IDS = new Set(['kilimanjaro', 'mt-fuji', 'uluru', 'fitz-roy', 'yosemite', 'matterhorn']);

/**
 * Permanent continent horizon icons (Zone 4, terrain/ground.js).
 *   shape:   geometry + shader recipe in terrain/ground.js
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
    offsetF: 0.04,
    b: 128,
    H: 60,
    at: 118,
  },
  asia: {
    id: 'mt-fuji',
    name: 'Mt. Fuji',
    shape: 'fuji',
    offsetF: 0.16,
    b: 126,
    H: 62,
    at: 118,
  },
  oceania: {
    id: 'uluru',
    name: 'Uluru',
    shape: 'uluru',
    offsetF: -0.58,
    b: 38,
    H: 20,
    at: 52,
  },
  southAmerica: {
    id: 'fitz-roy',
    name: 'Cerro Fitz Roy',
    shape: 'fitzRoy',
    offsetF: 0.1,
    b: 96,
    H: 74,
    at: 128,
  },
  northAmerica: {
    id: 'yosemite',
    name: 'Half Dome',
    shape: 'halfDome',
    offsetF: 0.08,
    b: 92,
    H: 62,
    at: 122,
  },
  europe: {
    id: 'matterhorn',
    name: 'Matterhorn',
    shape: 'matterhorn',
    offsetF: -0.22,
    b: 90,
    H: 72,
    at: 124,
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
