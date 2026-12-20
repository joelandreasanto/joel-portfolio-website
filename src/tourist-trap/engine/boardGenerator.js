/* ============================================================================
   TOURIST TRAP — PARAMETRIC BOARD GENERATOR (Section 2 + Section 5)
   sides: 4 | 6, tilesPerSide: 8 | 10 | 12 (each side starts with its corner).
   Patch 3: sides are locked to continents (Africa/MENA → Asia → Oceania →
   South & Central America → North America → Europe on the hexagon), each
   side draws its landmarks from its own region's pool, and every side
   carries the same mix of attractions, its hub and action / fee tiles.
   The resulting tile list is the single source of truth for both the 2D board
   and the Phase 4 Three.js world (engine/geometry.js maps it to coordinates).
   ============================================================================ */

import { ACTION_TILE_PLAN, ATTRACTION_COUNTS, REGION_SIDE_ORDER, TAXI_REGIONAL_FACTOR } from '../config/rules.js';
import { attractionPriceSheet, airportPriceSheet, utilityPriceSheet } from '../config/economy.js';
import { pickSetColors } from '../config/theme.js';
import { LANDMARKS } from '../data/landmarks.js';
import { AIRPORTS, REQUIRED_SQUARE_HUB } from '../data/airports.js';
import { CORNERS, CORNER_ORDER, UTILITIES, FEE_TILES, CARD_TILES, TAXI_TILE } from '../data/specialTiles.js';
import { pick, shuffle } from './rng.js';

/**
 * Per-side slot templates (positions 1 … tilesPerSide−1 after the corner).
 * A = attraction, H = centered Airport Hub, O = action / fee tile.
 * Patch 3: every action tile sits between two attractions where it can, so
 * the 3D world can share the empty back-space behind it with both of them.
 *   8  → 4 A + 1 H + 2 O    10 → 5 A + 1 H + 3 O    12 → 6 A + 1 H + 4 O
 */
const SIDE_TEMPLATES = {
  8: ['A', 'O', 'A', 'H', 'A', 'O', 'A'],
  10: ['A', 'O', 'A', 'A', 'H', 'O', 'A', 'O', 'A'],
  12: ['A', 'O', 'A', 'O', 'A', 'H', 'A', 'O', 'A', 'O', 'A'],
};

/**
 * Patch 3: within a side, landmarks run in a geographic order from the
 * previous continent towards the next one, so the colour set that straddles
 * a corner joins neighbours (the Middle East meets Asia, the Pacific meets
 * South America, Mexico meets North America). Price tier breaks ties.
 */
const SUBREGION_ORDER = {
  africa: ['northAfrica', 'southernAfrica', 'eastAfrica', 'middleEast'],
  asia: ['southSeAsia', 'eastAsia'],
  oceania: ['australia', 'newZealand', 'pacific'],
  southAmerica: ['southAmerica', 'centralAmerica'],
  northAmerica: ['northAmerica'],
  europe: ['westernEurope', 'centralEurope', 'southernEurope'],
};

export function validateBoardConfig(sides, tilesPerSide) {
  if (!CORNER_ORDER[sides]) throw new Error(`Unsupported board shape: ${sides} sides`);
  if (!SIDE_TEMPLATES[tilesPerSide]) throw new Error(`Unsupported side length: ${tilesPerSide}`);
}

/** Splits the attraction count into color-set sizes (3s, with 2-tile sets at both ends if needed). */
export function setSizesFor(count) {
  const remainder = count % 3;
  if (remainder === 0) return Array(count / 3).fill(3);
  if (remainder === 1) return [2, ...Array((count - 4) / 3).fill(3), 2];
  return [2, ...Array((count - 2) / 3).fill(3)];
}

const attractionsPerSide = (tilesPerSide) => SIDE_TEMPLATES[tilesPerSide].filter((t) => t === 'A').length;
const actionSlotsPerSide = (tilesPerSide) => SIDE_TEMPLATES[tilesPerSide].filter((t) => t === 'O').length;

/**
 * Draws one side's landmarks from its own region's pool only (Patch 3:
 * continent-coherent sides), in geographic order.
 */
function drawSideLandmarks(g, region, count) {
  const pool = LANDMARKS.filter((l) => l.region === region);
  if (pool.length < count) throw new Error(`Only ${pool.length} ${region} landmarks for ${count} slots`);
  const order = SUBREGION_ORDER[region] || [];
  const rank = (l) => {
    const i = order.indexOf(l.subregion);
    return i < 0 ? order.length : i;
  };
  // Shuffle first so equal ranks land in a fresh order every match.
  return shuffle(g, pool)
    .slice(0, count)
    .sort((a, b) => rank(a) - rank(b) || a.priceTier - b.priceTier);
}

/**
 * Hubs in board order. Hexagon: all six, locked to REGION_SIDE_ORDER.
 * Square: Singapore plus three others drawn at random, still in that order.
 */
function pickHubs(g, sides) {
  const byRegion = (list) => [...list].sort((a, b) => REGION_SIDE_ORDER.indexOf(a.region) - REGION_SIDE_ORDER.indexOf(b.region));
  if (sides === 6) return byRegion(AIRPORTS);
  const required = AIRPORTS.find((a) => a.id === REQUIRED_SQUARE_HUB);
  const others = shuffle(g, AIRPORTS.filter((a) => a.id !== REQUIRED_SQUARE_HUB)).slice(0, sides - 1);
  return byRegion([required, ...others]);
}

/**
 * The two opposite sides the Broken-Meter Taxis work: the pair whose
 * regional factors differ the most (ratio), so one ride is cheap and the
 * other dear; ties go to the pair with the dearer top fare.
 */
export function taxiSides(zones) {
  const half = zones.length / 2;
  let best = null;
  for (let s = 0; s < half; s += 1) {
    const a = TAXI_REGIONAL_FACTOR[zones[s]] ?? 1;
    const b = TAXI_REGIONAL_FACTOR[zones[s + half]] ?? 1;
    const ratio = Math.max(a, b) / Math.min(a, b);
    const top = Math.max(a, b);
    if (!best || ratio > best.ratio + 1e-9 || (Math.abs(ratio - best.ratio) < 1e-9 && top > best.top)) best = { ratio, top, pair: [s, s + half] };
  }
  return best.pair;
}

/**
 * Fills every action slot (Patch 3): the two taxis on their opposite sides,
 * Card tiles spread evenly round the board (alternating decks), then the
 * utilities and the plan's fines shuffled into the rest.
 * @param {{side:number}[]} slots action slots in board order
 */
function arrangeActions(g, slots, zones, plan) {
  const layout = Array(slots.length).fill(null);
  const taxiPair = taxiSides(zones);
  for (const side of taxiPair.slice(0, plan.taxis)) {
    const free = slots.map((s, i) => (s.side === side && !layout[i] ? i : -1)).filter((i) => i >= 0);
    layout[pick(g, free)] = { ...TAXI_TILE };
  }
  const specials = shuffle(g, [...UTILITIES, ...plan.fines.map((kind) => FEE_TILES[kind])]);
  const open = layout.map((t, i) => (t ? -1 : i)).filter((i) => i >= 0);
  const cardCount = open.length - specials.length;
  if (cardCount < 0) throw new Error('Board too small for its action tiles');
  const isCard = new Set();
  for (let i = 0; i < cardCount; i += 1) {
    let pos = Math.min(open.length - 1, Math.round(((i + 0.5) * open.length) / cardCount));
    while (isCard.has(pos)) pos = (pos + 1) % open.length;
    isCard.add(pos);
  }
  let deckToggle = 0;
  open.forEach((slotIndex, pos) => {
    if (isCard.has(pos)) {
      const deck = deckToggle % 2 === 0 ? 'boardingPass' : 'travelDiary';
      deckToggle += 1;
      layout[slotIndex] = { ...CARD_TILES[deck] };
    } else {
      layout[slotIndex] = { ...specials.shift() };
    }
  });
  return layout;
}

/**
 * Generates a fresh board.
 * @param {object} g draft game state (only g.rng is used)
 * @param {{ sides: 4|6, tilesPerSide: 8|10|12 }} config
 */
export function generateBoard(g, { sides, tilesPerSide }) {
  validateBoardConfig(sides, tilesPerSide);
  const size = sides * tilesPerSide;
  const template = SIDE_TEMPLATES[tilesPerSide];
  const attractionCount = ATTRACTION_COUNTS[sides][tilesPerSide];

  const hubs = pickHubs(g, sides);
  const zones = hubs.map((h) => h.region);
  // Patch 3: every side draws from its own region's pool, so sets stay on their continent.
  const perSide = attractionsPerSide(tilesPerSide);
  const landmarks = zones.flatMap((region) => drawSideLandmarks(g, region, perSide));
  if (landmarks.length !== attractionCount) throw new Error('Attraction count does not match the side templates');
  const setSizes = setSizesFor(attractionCount);
  const setColors = pickSetColors(setSizes.length);

  const actionSlots = [];
  for (let side = 0; side < sides; side += 1) template.forEach((code) => code === 'O' && actionSlots.push({ side }));
  const others = arrangeActions(g, actionSlots, zones, ACTION_TILE_PLAN[sides][tilesPerSide]);

  const tiles = [];
  const corners = {};
  let landmarkCursor = 0;
  let otherCursor = 0;

  for (let side = 0; side < sides; side += 1) {
    const zone = hubs[side].region;
    const cornerKey = CORNER_ORDER[sides][side];
    const corner = CORNERS[cornerKey];
    const cornerIndex = side * tilesPerSide;
    corners[cornerKey] = cornerIndex;
    tiles.push({ ...corner, cornerKey, index: cornerIndex, side, slot: 0, zone, isCorner: true });

    template.forEach((code, i) => {
      const index = cornerIndex + i + 1;
      const base = { index, side, slot: i + 1, zone, isCorner: false };
      if (code === 'H') {
        const hub = hubs[side];
        tiles.push({
          ...base,
          kind: 'airport',
          airportId: hub.id,
          code: hub.code,
          name: hub.name,
          short: hub.code,
          city: hub.city,
          region: hub.region,
          glyph: 'airport',
          blurb: hub.blurb,
          feature: hub.feature || null,
          ...airportPriceSheet(),
        });
      } else if (code === 'O') {
        const other = others[otherCursor];
        otherCursor += 1;
        const extra = other.kind === 'utility' ? utilityPriceSheet() : {};
        tiles.push({ ...base, ...other, utilityId: other.kind === 'utility' ? other.id : undefined, ...extra });
      } else {
        const lm = landmarks[landmarkCursor];
        tiles.push({
          ...base,
          kind: 'attraction',
          landmarkId: lm.id,
          name: lm.name,
          short: lm.short,
          country: lm.country,
          flag: lm.flag,
          region: lm.region,
          subregion: lm.subregion,
          priceTier: lm.priceTier,
          biome: lm.biome,
          ambience: lm.ambience,
          glyph: lm.glyph,
          blurb: lm.blurb,
          feature: lm.feature || null,
          attractionOrder: landmarkCursor,
        });
        landmarkCursor += 1;
      }
    });
  }

  // Stitch attractions into tier-ordered color sets along the board.
  const attractionTiles = tiles.filter((t) => t.kind === 'attraction');
  const sets = [];
  let cursor = 0;
  setSizes.forEach((setSize, rank) => {
    const members = attractionTiles.slice(cursor, cursor + setSize);
    cursor += setSize;
    const color = setColors[rank];
    const id = `set-${rank}`;
    members.forEach((tile, indexInSet) => {
      Object.assign(tile, { setId: id, ...attractionPriceSheet(rank, setSizes.length, indexInSet, setSize) });
    });
    const tierAvg = members.reduce((sum, t) => sum + t.priceTier, 0) / members.length;
    sets.push({
      id,
      rank,
      color,
      name: `${color.name} Route`,
      size: setSize,
      tileIndices: members.map((t) => t.index),
      tier: Math.round(tierAvg),
      upgradeCost: members[0].upgradeCost,
    });
  });

  const byKind = (kind) => tiles.filter((t) => t.kind === kind).map((t) => t.index);

  return {
    sides,
    tilesPerSide,
    size,
    tiles,
    sets,
    corners,
    stations: sides === 6 ? { north: corners.telefericoNorth, south: corners.telefericoSouth } : null,
    borderIndex: tiles.find((t) => t.kind === 'borderControl')?.index ?? null,
    airportIndices: byKind('airport'),
    utilityIndices: byKind('utility'),
    attractionIndices: byKind('attraction'),
    cardIndices: byKind('card'),
    sideZones: zones,
    taxiIndices: byKind('taxi'),
  };
}

/** Diametrically opposite tile (used by the Teleférico Pass glide). */
export function oppositeIndex(board, index) {
  return (index + board.size / 2) % board.size;
}

/**
 * Tile kinds and color-set ranks by board index, without drawing landmarks.
 * Used by the lobby preview; matches generateBoard's slot layout exactly.
 * @returns {{kind:'corner'|'attraction'|'airport'|'special', setRank:number|null}[]}
 */
export function boardLayout(sides, tilesPerSide) {
  validateBoardConfig(sides, tilesPerSide);
  const setOfAttraction = setSizesFor(ATTRACTION_COUNTS[sides][tilesPerSide]).flatMap((n, rank) => Array(n).fill(rank));
  const out = [];
  let a = 0;
  for (let side = 0; side < sides; side += 1) {
    out.push({ kind: 'corner', setRank: null });
    for (const code of SIDE_TEMPLATES[tilesPerSide]) {
      if (code === 'A') {
        out.push({ kind: 'attraction', setRank: setOfAttraction[a] });
        a += 1;
      } else out.push({ kind: code === 'H' ? 'airport' : 'special', setRank: null });
    }
  }
  return out;
}

export function boardSummary(sides, tilesPerSide) {
  validateBoardConfig(sides, tilesPerSide);
  const size = sides * tilesPerSide;
  const attractions = ATTRACTION_COUNTS[sides][tilesPerSide];
  const plan = ACTION_TILE_PLAN[sides][tilesPerSide];
  const actionTiles = actionSlotsPerSide(tilesPerSide) * sides;
  return {
    size,
    attractions,
    sets: setSizesFor(attractions).length,
    airports: sides,
    actionTiles,
    taxis: plan.taxis,
    utilities: UTILITIES.length,
    fines: plan.fines.length,
    cardTiles: actionTiles - plan.taxis - UTILITIES.length - plan.fines.length,
  };
}
