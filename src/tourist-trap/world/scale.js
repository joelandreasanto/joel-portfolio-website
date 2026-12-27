/* ============================================================================
   TOURIST TRAP — ONE WORLD SCALE (Patch 5A)
   Every landmark, tree and natural feature is sized from its real height in
   metres through one gentle compression curve, so the world reads as one
   consistent miniature instead of a row of same-sized trinkets:

     world units = WORLD_SCALE.k · metres ^ WORLD_SCALE.p

   p < 1 keeps the real ordering and most of the real ratios (St. Peter's
   still towers over the Colosseum, which towers over Stonehenge) while the
   very small stay readable and the very tall do not swallow the board.
   Anchor: the Statue of Liberty (93 m, base of the pedestal to the torch)
   stands about 2.6 tile widths tall.

   Natural giants (mountains, canyons, falls) would dwarf the whole table at
   that scale, so they follow a second, steeper compression (NATURE_SCALE)
   and live deeper in the world or on the continent horizons.

   Pure data and math, no Three.js.
   ============================================================================ */

/** Built landmarks, trees, people-scale props. */
export const WORLD_SCALE = { k: 0.59, p: 0.7 };
/**
 * Mountains and other natural giants: the built scale up to `knee` metres, then a steeper
 * compression (they stand far back, so distance shrinks them further still).
 */
export const NATURE_SCALE = { knee: 200, p: 0.35 };
/** Natural features modelled at the showcase ring (falls, karsts, peaks behind a tile) stay under this. */
export const SHOWCASE_NATURE_MAX = 24;

/** World units for a real height in metres. */
export const worldHeight = (metres) => WORLD_SCALE.k * Math.max(0.5, metres) ** WORLD_SCALE.p;
/** World units for a natural feature's real relief in metres. */
export const natureHeight = (metres) =>
  metres <= NATURE_SCALE.knee ? worldHeight(metres) : worldHeight(NATURE_SCALE.knee) * (metres / NATURE_SCALE.knee) ** NATURE_SCALE.p;

/**
 * Real heights (metres) of each landmark's modelled silhouette: the top of the
 * model, measured from the ground it stands on. Where a model includes its
 * natural setting (Cristo on Corcovado, Machu Picchu under Huayna Picchu),
 * the figure is the visible relief of that setting, flagged `nature`.
 * `spread` (nature only) lets a broad setting (a dune sea, a falls' lip, a lagoon)
 * reach that many times its height from its centre before it is squeezed across.
 */
export const REAL_HEIGHT = {
  // Africa & Middle East
  'el-jem': { m: 36 },
  deadvlei: { m: 90, nature: true, spread: 1.7 }, // the dunes ringing the pan (Big Daddy is 325 m; the pan's own rim far less)
  'victoria-falls': { m: 108, nature: true, spread: 1.7 },
  kilimanjaro: { m: 24 }, // Amboseli Safari Lodge & Overlook framing permanent Kilimanjaro on the horizon
  'ait-benhaddou': { m: 60 }, // the ksar climbing its hill to the granary
  baalbek: { m: 30 }, // Temple of Jupiter columns on their podium
  petra: { m: 70, nature: true, spread: 1.2 }, // the Treasury (40 m) cut into its cliff
  giza: { m: 139 },
  luxor: { m: 25 },
  // Asia
  'ha-long-bay': { m: 100, nature: true, spread: 1.5 },
  'angkor-wat': { m: 65 },
  mehrangarh: { m: 125 }, // the fort on its 125 m crag
  'golden-temple': { m: 24 },
  sigiriya: { m: 200, nature: true, spread: 0.8 },
  'great-wall': { m: 90, nature: true, spread: 1.6 }, // a watchtower ridge
  'fushimi-inari': { m: 40 }, // the gates climbing the hill
  himeji: { m: 46 },
  'mt-fuji': { m: 30 }, // the Chureito Pagoda on its hillside (Fuji itself is on the horizon)
  // Oceania & Pacific
  'rapa-nui': { m: 9 },
  'twelve-apostles': { m: 45, nature: true, spread: 1.7 },
  uluru: { m: 22 }, // Red-Centre Cultural Pavilion & desert ridge framing permanent Uluru on the Outback horizon
  'milford-sound': { m: 1692, nature: true, spread: 1.4 },
  'sydney-opera-house': { m: 65 },
  'bora-bora': { m: 727, nature: true, spread: 1.5 },
  // The Americas
  'chichen-itza': { m: 30 },
  'angel-falls': { m: 979, nature: true, spread: 1.6 },
  'cristo-redentor': { m: 700, nature: true, spread: 1.0 }, // Corcovado with the 38 m statue on top
  iguazu: { m: 82, nature: true, spread: 1.7 },
  'fitz-roy': { m: 28 }, // El Chaltén mountain refuge & glacial tarn framing permanent Fitz Roy in the Andes
  'machu-picchu': { m: 360, nature: true, spread: 1.25 },
  arequipa: { m: 40 },
  'isla-del-sol': { m: 200, nature: true, spread: 1.6 },
  'lake-louise': { m: 36 }, // Fairmont Chateau Lake Louise & boathouse framing permanent Lake Louise & Victoria Glacier
  yellowstone: { m: 46 }, // Old Faithful & erupting geysers above Grand Prismatic Spring
  'empire-state': { m: 381 }, // Empire State Building (381 m roof, 443 m spire tip)
  'niagara-falls': { m: 68, nature: true, spread: 1.65 }, // retired legacy fallback
  yosemite: { m: 42 }, // retired legacy save fallback
  'grand-canyon': { m: 340, nature: true, spread: 1.55 }, // Stratified Colorado Plateau gorge & Desert View Watchtower
  'golden-gate': { m: 227 },
  'statue-of-liberty': { m: 93 },
  // Europe
  sagrada_familia: { m: 172 },
  stonehenge: { m: 7 },
  'cliffs-of-dover': { m: 110, nature: true },
  'mont-saint-michel': { m: 92 },
  neuschwanstein: { m: 65 },
  acropolis: { m: 85 }, // the rock (70 m above the city) and the Parthenon on it
  colosseum: { m: 48 },
  'ponte-vecchio': { m: 18 },
  'st-peters': { m: 137 },
  matterhorn: { m: 32 }, // Gornergrat stone viaduct & Zermatt chalet framing permanent Matterhorn in the Alps
};

/** World height a landmark's model is scaled to. */
export function landmarkHeight(id) {
  const real = REAL_HEIGHT[id];
  if (!real) return worldHeight(40);
  return real.nature ? Math.min(SHOWCASE_NATURE_MAX, natureHeight(real.m)) : worldHeight(real.m);
}

/** Real heights (metres) of the tree species (trees.js models them at TREE_HEIGHTS units). */
export const TREE_METRES = { palm: 18, pine: 24, snowPine: 20, cypress: 16, cherry: 8, acacia: 9, jungleTree: 32, olive: 7, deadTree: 7, broadleaf: 18, bush: 1.6, hedge: 1.6 };

/** Corner buildings, airports and small tile props: their real heights. */
export const SPECIAL_METRES = { corner: 28, airport: 24, prop: 9 };
