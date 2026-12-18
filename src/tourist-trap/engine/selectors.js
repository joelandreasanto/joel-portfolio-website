/* ============================================================================
   TOURIST TRAP — SELECTORS
   Read-only queries over the game state used by the engine, the bots and the
   UI: rent quotes, event modifiers, set ownership, portfolio & net worth.
   ============================================================================ */

import {
  BAIL_BASE,
  RED_FLAG_SURCHARGE,
  DEPARTURE_BONUS,
  DEPARTURE_BONUS_BOOM,
  FAST_TRAVEL_FEE,
  FAST_TRAVEL_MIN_HUBS,
  DAY_LENGTH_MS,
  CYCLE_LENGTH_MS,
} from '../config/rules.js';
import {
  FULL_SET_MULTIPLIER,
  AIRPORT_RENTS,
  UTILITY_MULTIPLIERS,
  MAX_VIP_LEVEL,
  UPGRADE_SELLBACK_SHARE,
  unmortgageCost,
} from '../config/economy.js';
import { SEASONAL_EVENTS_BY_ID } from '../data/seasonalEvents.js';
import { billsTotal } from './banking.js';

export const tileAt = (g, index) => g.board.tiles[index];
export const ownershipOf = (g, index) => g.ownership[index] || null;
export const ownerOf = (g, index) => g.ownership[index]?.owner ?? null;
export const isOwnable = (tile) => tile.kind === 'attraction' || tile.kind === 'airport' || tile.kind === 'utility';

export const playerById = (g, id) => g.players.find((p) => p.id === id) || null;
export const alivePlayers = (g) => g.players.filter((p) => !p.bankrupt);
export const currentPlayer = (g) => g.players[g.turn.current];
export const cashOfPlayer = (p) => billsTotal(p.wallet);

/* ── Seasonal modifiers ─────────────────────────────────────────────────── */

export function activeEvent(g) {
  const id = g.world.activeEvent?.id;
  return id ? SEASONAL_EVENTS_BY_ID[id] : null;
}

function modifier(g, type) {
  const ev = activeEvent(g);
  return ev && ev.modifier.type === type ? ev.modifier : null;
}

export const departureBonus = (g) => (modifier(g, 'departureBonus') ? DEPARTURE_BONUS_BOOM : DEPARTURE_BONUS);
export const airportFeeFactor = (g) => modifier(g, 'airportFees')?.factor ?? 1;
export const fineFactor = (g) => modifier(g, 'fineTiles')?.factor ?? 1;
export const fastTravelSuspended = (g) => Boolean(modifier(g, 'fastTravelSuspended'));
export const fastTravelFee = (g) => FAST_TRAVEL_FEE * airportFeeFactor(g);

export function attractionRentFactor(g, tile) {
  const m = modifier(g, 'attractionRent');
  if (!m) return 1;
  if (m.regions && m.regions.includes(tile.region)) return m.factor;
  if (m.subregions && m.subregions.includes(tile.subregion)) return m.factor;
  return 1;
}

/* ── Sets & ownership ───────────────────────────────────────────────────── */

export const setById = (g, setId) => g.board.sets.find((s) => s.id === setId) || null;

export function ownsFullSet(g, playerId, setId) {
  const set = setById(g, setId);
  return Boolean(set) && set.tileIndices.every((i) => ownerOf(g, i) === playerId);
}

export function setLevel(g, setId) {
  const set = setById(g, setId);
  return set ? ownershipOf(g, set.tileIndices[0])?.level ?? 0 : 0;
}

export function ownedIndices(g, playerId, kind = null) {
  return Object.keys(g.ownership)
    .map(Number)
    .filter((i) => g.ownership[i].owner === playerId && (!kind || g.board.tiles[i].kind === kind))
    .sort((a, b) => a - b);
}

export const countOwned = (g, playerId, kind) => ownedIndices(g, playerId, kind).length;

export function upgradeLevelsOwned(g, playerId) {
  return ownedIndices(g, playerId, 'attraction').reduce((sum, i) => sum + (g.ownership[i].level || 0), 0);
}

/* ── Rent quotes ────────────────────────────────────────────────────────── */

/**
 * Rent a visitor owes on `index`, or 0 if unowned / mortgaged.
 * @param {{ diceTotal?: number }} ctx utilities need the triggering dice total
 */
export function rentFor(g, index, { diceTotal = 0 } = {}) {
  const own = ownershipOf(g, index);
  if (!own || own.mortgaged) return 0;
  const tile = tileAt(g, index);
  if (tile.kind === 'attraction') {
    const level = own.level || 0;
    let rent = tile.rents[level];
    if (level === 0 && ownsFullSet(g, own.owner, tile.setId)) rent *= FULL_SET_MULTIPLIER;
    return Math.round(rent * attractionRentFactor(g, tile));
  }
  if (tile.kind === 'airport') {
    const hubs = countOwned(g, own.owner, 'airport');
    return AIRPORT_RENTS[hubs] * airportFeeFactor(g);
  }
  if (tile.kind === 'utility') {
    const count = countOwned(g, own.owner, 'utility');
    return diceTotal * UTILITY_MULTIPLIERS[count];
  }
  return 0;
}

/** Full rent ladder for the inspector: [{label, rent}] with live modifiers. */
export function rentLadder(g, index) {
  const tile = tileAt(g, index);
  if (tile.kind !== 'attraction') return [];
  const f = attractionRentFactor(g, tile);
  return [
    { level: 0, rent: Math.round(tile.rents[0] * f), full: Math.round(tile.rents[0] * FULL_SET_MULTIPLIER * f) },
    ...tile.rents.slice(1).map((r, i) => ({ level: i + 1, rent: Math.round(r * f) })),
  ];
}

/* ── VIP upgrades & mortgages ───────────────────────────────────────────── */

export function upgradeCheck(g, playerId, setId) {
  const set = setById(g, setId);
  if (!set) return { ok: false, reason: 'Unknown set' };
  if (!ownsFullSet(g, playerId, setId)) return { ok: false, reason: 'Own the full color set first' };
  if (set.tileIndices.some((i) => g.ownership[i].mortgaged)) return { ok: false, reason: 'Lift all mortgages in the set first' };
  const level = setLevel(g, setId);
  if (level >= MAX_VIP_LEVEL) return { ok: false, reason: 'Already at All-Inclusive VIP Package' };
  return { ok: true, cost: set.upgradeCost * set.tileIndices.length, nextLevel: level + 1 };
}

export function sellUpgradeCheck(g, playerId, setId) {
  const set = setById(g, setId);
  if (!set || !ownsFullSet(g, playerId, setId)) return { ok: false, reason: 'You do not own this set' };
  const level = setLevel(g, setId);
  if (level <= 0) return { ok: false, reason: 'No upgrades to sell' };
  return { ok: true, refund: Math.round(set.upgradeCost * UPGRADE_SELLBACK_SHARE) * set.tileIndices.length, nextLevel: level - 1 };
}

export function mortgageCheck(g, playerId, index) {
  const own = ownershipOf(g, index);
  const tile = tileAt(g, index);
  if (!own || own.owner !== playerId) return { ok: false, reason: 'You do not own this' };
  if (own.mortgaged) return { ok: false, reason: 'Already mortgaged' };
  if (tile.kind === 'attraction' && setLevel(g, tile.setId) > 0 && ownsFullSet(g, playerId, tile.setId)) {
    return { ok: false, reason: 'Sell the set’s VIP upgrades first' };
  }
  return { ok: true, value: tile.mortgageValue };
}

export function unmortgageCheck(g, playerId, index) {
  const own = ownershipOf(g, index);
  const tile = tileAt(g, index);
  if (!own || own.owner !== playerId) return { ok: false, reason: 'You do not own this' };
  if (!own.mortgaged) return { ok: false, reason: 'Not mortgaged' };
  return { ok: true, cost: unmortgageCost(tile.mortgageValue) };
}

/* ── Wealth ─────────────────────────────────────────────────────────────── */

/** Portfolio Value = base attraction value + VIP upgrades − mortgages. */
export function portfolioValue(g, playerId) {
  return ownedIndices(g, playerId).reduce((sum, i) => {
    const tile = tileAt(g, i);
    const own = g.ownership[i];
    const upgrades = tile.kind === 'attraction' ? (own.level || 0) * tile.upgradeCost : 0;
    const mortgage = own.mortgaged ? tile.mortgageValue : 0;
    return sum + tile.price + upgrades - mortgage;
  }, 0);
}

export function netWorth(g, playerId) {
  const p = playerById(g, playerId);
  if (!p || p.bankrupt) return 0;
  return cashOfPlayer(p) + portfolioValue(g, playerId);
}

/** Cash a player could raise by selling every upgrade and mortgaging everything. */
export function liquidationValue(g, playerId) {
  let total = 0;
  for (const i of ownedIndices(g, playerId)) {
    const tile = tileAt(g, i);
    const own = g.ownership[i];
    if (tile.kind === 'attraction' && own.level > 0) {
      total += Math.round(tile.upgradeCost * UPGRADE_SELLBACK_SHARE) * own.level;
    }
    if (!own.mortgaged) total += tile.mortgageValue;
  }
  return total;
}

/* ── Passport & jail ────────────────────────────────────────────────────── */

export const redFlagCount = (p) => p.redFlags.length;
export const bailAmount = (p) => BAIL_BASE + RED_FLAG_SURCHARGE * redFlagCount(p);
export const keepCount = (p, card) => p.keepCards.filter((c) => c.card === card).length;

/** Fast-Travel availability when standing on an owned Airport Hub. */
export function fastTravelTargets(g, playerId, fromIndex) {
  if (fastTravelSuspended(g)) return [];
  const hubs = ownedIndices(g, playerId, 'airport');
  if (hubs.length < FAST_TRAVEL_MIN_HUBS || !hubs.includes(fromIndex)) return [];
  return hubs.filter((i) => i !== fromIndex);
}

/* ── World clock ────────────────────────────────────────────────────────── */

export function worldPhase(g) {
  const t = g.world.clockMs % CYCLE_LENGTH_MS;
  const isDay = t < DAY_LENGTH_MS;
  return {
    isDay,
    msIntoCycle: t,
    cycleProgress: t / CYCLE_LENGTH_MS,
    phaseProgress: isDay ? t / DAY_LENGTH_MS : (t - DAY_LENGTH_MS) / (CYCLE_LENGTH_MS - DAY_LENGTH_MS),
    msLeftInPhase: isDay ? DAY_LENGTH_MS - t : CYCLE_LENGTH_MS - t,
    cyclesCompleted: Math.floor(g.world.clockMs / CYCLE_LENGTH_MS),
  };
}

/* ── Board search helpers ───────────────────────────────────────────────── */

/** First index strictly ahead of `from` (wrapping) that satisfies `test`. */
export function nextIndexWhere(g, from, test) {
  const n = g.board.size;
  for (let step = 1; step <= n; step += 1) {
    const i = (from + step) % n;
    if (test(g.board.tiles[i], i)) return i;
  }
  return null;
}

export const forwardDistance = (g, from, to) => (to - from + g.board.size) % g.board.size;
export const backwardDistance = (g, from, to) => (from - to + g.board.size) % g.board.size;
