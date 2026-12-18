/* ============================================================================
   TOURIST TRAP — PARAMETRIC BOARD GENERATOR (Section 2 + Section 5)
   sides: 4 | 6, tilesPerSide: 8 | 10 | 12 (each side starts with its corner).
   The resulting tile list is the single source of truth for both the 2D board
   and the Phase 4 Three.js world (engine/geometry.js maps it to coordinates).
   ============================================================================ */

import { ATTRACTION_COUNTS, CONTINENTAL_QUOTAS } from '../config/rules.js';
import { attractionPriceSheet, airportPriceSheet, utilityPriceSheet } from '../config/economy.js';
import { pickSetColors } from '../config/theme.js';
import { LANDMARKS, REGIONS } from '../data/landmarks.js';
import { AIRPORTS, REQUIRED_SQUARE_HUB } from '../data/airports.js';
import { CORNERS, CORNER_ORDER, BORDER_CONTROL, UTILITIES, FINE_TILES, CARD_TILES } from '../data/specialTiles.js';
import { shuffle } from './rng.js';

/**
 * Per-side slot templates (positions 1 … tilesPerSide−1 after the corner).
 * A = attraction, H = centered Airport Hub, O = other special / card tile.
 */
const SIDE_TEMPLATES = {
  8: ['A', 'O', 'A', 'H', 'A', 'O', 'A'],
  10: ['A', 'A', 'O', 'A', 'H', 'A', 'O', 'A', 'A'],
  12: ['A', 'A', 'O', 'A', 'A', 'H', 'A', 'O', 'A', 'O', 'A'],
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

/** Draws landmarks honoring continental quotas, then orders them by priceTier. */
function drawLandmarks(g, count) {
  const quotas = CONTINENTAL_QUOTAS[count];
  if (!quotas) throw new Error(`No continental quota table for ${count} attractions`);
  const drawn = [];
  for (const region of REGIONS) {
    const pool = shuffle(g, LANDMARKS.filter((l) => l.region === region));
    drawn.push(...pool.slice(0, quotas[region]));
  }
  // Shuffle first so equal-tier landmarks land in a fresh order every match.
  return shuffle(g, drawn).sort((a, b) => a.priceTier - b.priceTier);
}

function pickHubs(g, sides) {
  if (sides === 6) return shuffle(g, AIRPORTS);
  const required = AIRPORTS.find((a) => a.id === REQUIRED_SQUARE_HUB);
  const others = shuffle(g, AIRPORTS.filter((a) => a.id !== REQUIRED_SQUARE_HUB)).slice(0, sides - 1);
  return shuffle(g, [required, ...others]);
}

/** Spreads card tiles evenly through the "other" slots, specials fill the rest. */
function arrangeOthers(g, otherSlotCount, specials) {
  const cardCount = otherSlotCount - specials.length;
  if (cardCount < 0) throw new Error('Board too small for its special tiles');
  const layout = Array(otherSlotCount).fill(null);
  for (let i = 0; i < cardCount; i += 1) {
    let pos = Math.min(otherSlotCount - 1, Math.round(((i + 0.5) * otherSlotCount) / cardCount));
    while (layout[pos]) pos = (pos + 1) % otherSlotCount;
    layout[pos] = { card: true };
  }
  const queue = shuffle(g, specials);
  let deckToggle = 0;
  return layout.map((slot) => {
    if (slot && slot.card) {
      const deck = deckToggle % 2 === 0 ? 'boardingPass' : 'travelDiary';
      deckToggle += 1;
      return { ...CARD_TILES[deck] };
    }
    return { ...queue.shift() };
  });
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
  const landmarks = drawLandmarks(g, attractionCount);
  const setSizes = setSizesFor(attractionCount);
  const setColors = pickSetColors(setSizes.length);

  const specials = [...UTILITIES, ...FINE_TILES];
  if (sides === 6) specials.push(BORDER_CONTROL);
  const otherSlotCount = template.filter((t) => t === 'O').length * sides;
  const others = arrangeOthers(g, otherSlotCount, specials);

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
    sideZones: hubs.map((h) => h.region),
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
  const size = sides * tilesPerSide;
  const attractions = ATTRACTION_COUNTS[sides][tilesPerSide];
  const template = SIDE_TEMPLATES[tilesPerSide];
  const otherSlots = template.filter((t) => t === 'O').length * sides;
  const specials = UTILITIES.length + FINE_TILES.length + (sides === 6 ? 1 : 0);
  return {
    size,
    attractions,
    sets: setSizesFor(attractions).length,
    airports: sides,
    cardTiles: otherSlots - specials,
  };
}
