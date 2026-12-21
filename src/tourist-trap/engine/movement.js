/* ============================================================================
   TOURIST TRAP — MOVEMENT
   Tile-by-tile stepping, the Departure Gate allowance (double for an exact
   landing), Teleférico rides, Brass Flight Die (✈️ / 🚕) options, Airport
   Fast-Travel and card-driven moves.
   A dice move walks every step to the end: passing a Teleférico station
   never offers the gondola. Only landing on a station does (tileEffects.js),
   or a Teleférico Pass played from a corner before rolling (reducer.js).
   Shortcuts (gondola, Fast-Travel, teleports) never pay the allowance.
   Patch 4A: a dice move can be walked by hand, tile by tile (STEP actions,
   the 'moving' phase); Auto-Move and bots still walk it in one go.
   Patch 4C: the Flight Die faces move the traveler without asking.
   ============================================================================ */

import { DEPARTURE_EXACT_MULTIPLIER } from '../config/rules.js';
import { credit, getPlayer } from './banking.js';
import { log, bumpStat, nextSeq, fmt } from './ledger.js';
import { departureBonus, nextIndexWhere, ownerOf, tileAt } from './selectors.js';
import { resolveTile } from './tileEffects.js';

const MOVE_HISTORY = 40;

/** Records a movement segment for the UI's hop animation. */
export function recordMove(g, playerId, path, kind) {
  if (!path.length) return;
  g.moves.push({ seq: nextSeq(g), playerId, path: path.slice(), kind });
  if (g.moves.length > MOVE_HISTORY) g.moves.splice(0, g.moves.length - MOVE_HISTORY);
}

/**
 * Pays the Departure Gate allowance. `exact`: the move ends on the gate itself,
 * which pays double ($400 instead of $200).
 */
export function passDepartureGate(g, playerId, { exact = false } = {}) {
  const bonus = departureBonus(g) * (exact ? DEPARTURE_EXACT_MULTIPLIER : 1);
  const name = getPlayer(g, playerId).name;
  credit(g, playerId, bonus, {
    category: 'bonus',
    reason: exact ? 'Departure Gate double allowance (exact landing)' : 'Departure Gate travel allowance',
  });
  bumpStat(g, playerId, 'gatePasses');
  if (exact) log(g, `🎯 ${name} lands exactly on Departure Gate: double allowance, ${fmt(bonus)}!`, { playerId, tone: 'good' });
  else log(g, `${name} passes Departure Gate and collects ${fmt(bonus)}.`, { playerId, tone: 'good' });
}

export function oppositeStation(g, index) {
  const { north, south } = g.board.stations;
  return index === north ? south : north;
}

/**
 * Starts a dice-driven move of `steps` tiles. Patch 4A: unless the roll asked
 * for Auto-Move (g.turn.autoMove), the traveler now walks the path by hand:
 * the turn waits in the 'moving' phase until STEP actions cover every tile.
 */
export function startDiceMotion(g, playerId, { steps, diceTotal, face }) {
  const player = getPlayer(g, playerId);
  g.turn.motion = {
    playerId,
    remaining: steps,
    total: steps,
    from: player.position,
    source: 'dice',
    diceTotal,
    face: face || null,
    path: [],
  };
  if (g.turn.autoMove === false && steps > 0) {
    g.turn.phase = 'moving';
    return;
  }
  continueMotion(g);
}

/** Tiles still ahead of a hand-walked move, in order (the last one is the destination). */
export function motionPath(g) {
  const m = g.turn.motion;
  if (!m) return [];
  const player = getPlayer(g, m.playerId);
  const n = g.board.size;
  return Array.from({ length: m.remaining }, (_, i) => (player.position + i + 1) % n);
}

/**
 * Walks `count` steps of the open motion (all of them by default). Passing
 * Departure Gate pays the allowance on the way; the last step lands.
 * Stations passed on the way are just walked through: the gondola is offered
 * only to a traveler who lands on one (see resolveTile).
 */
export function stepMotion(g, count = Infinity) {
  const m = g.turn.motion;
  if (!m) return;
  const player = getPlayer(g, m.playerId);
  const n = g.board.size;
  const walked = [];
  let left = Math.max(1, Math.min(m.remaining, count));
  while (left > 0 && m.remaining > 0) {
    player.position = (player.position + 1) % n;
    m.remaining -= 1;
    left -= 1;
    m.path.push(player.position);
    walked.push(player.position);
    if (player.position === 0) passDepartureGate(g, player.id, { exact: m.remaining === 0 });
  }
  recordMove(g, player.id, walked, 'walk');
  if (m.remaining > 0) return;
  g.turn.motion = null;
  if (g.turn.phase === 'moving') g.turn.phase = 'resolving';
  land(g, player.id, { arrivedBy: m.source, diceTotal: m.diceTotal, face: m.face });
}

/** Walks the whole motion to its last step and lands (Auto-Move, bots, the autopilot). */
export function continueMotion(g) {
  stepMotion(g, Infinity);
}

/** Glides across the aerial gondola to the opposite station (no Start allowance, no tile effect there). */
export function rideTeleferico(g, playerId, to, viaPass) {
  const player = getPlayer(g, playerId);
  const from = player.position;
  player.position = to;
  g.turn.telefericoUsed = true;
  bumpStat(g, playerId, 'gondolaRides');
  recordMove(g, playerId, [to], 'gondola');
  log(
    g,
    `🚡 ${player.name} glides across the La Paz Teleférico from ${tileAt(g, from).short} to ${tileAt(g, to).short}${viaPass ? ' with a Teleférico Pass' : ''} (no Start allowance).`,
    { playerId, tone: 'move' },
  );
}

/** Next target for the ✈️ face: next unowned attraction, or next opponent attraction once all are owned. */
export function flightTarget(g, playerId, from) {
  const anyUnowned = g.board.attractionIndices.some((i) => ownerOf(g, i) === null);
  if (anyUnowned) return nextIndexWhere(g, from, (t, i) => t.kind === 'attraction' && ownerOf(g, i) === null);
  return nextIndexWhere(g, from, (t, i) => t.kind === 'attraction' && ownerOf(g, i) !== null && ownerOf(g, i) !== playerId);
}

/** Next target for the 🚕 face: next Airport Hub or Card tile. */
export function taxiTarget(g, from) {
  return nextIndexWhere(g, from, (t) => t.kind === 'airport' || t.kind === 'card');
}

/**
 * Arrival after a dice move. Patch 4C: the Brass Flight Die's ✈️ / 🚕 face is
 * an order, like a card in a real board game: the traveler hops on to its
 * target at once and that tile resolves (no "go or stay" choice any more).
 * A saved trip may still hold an old 'flightDie' decision; reducer.js keeps
 * answering it.
 */
export function land(g, playerId, ctx) {
  const player = getPlayer(g, playerId);
  const face = ctx.face?.id;
  if (ctx.arrivedBy === 'dice' && (face === 'flight' || face === 'taxi')) {
    const target = face === 'flight' ? flightTarget(g, playerId, player.position) : taxiTarget(g, player.position);
    if (target !== null && target !== player.position) {
      const flight = face === 'flight';
      advanceTo(g, playerId, target, { kind: flight ? 'flight' : 'taxi', collectStart: true });
      if (flight) bumpStat(g, playerId, 'airportFlights');
      log(g, `${flight ? '✈️' : '🚕'} The Flight Die sends ${player.name} on to ${tileAt(g, target).name}.`, { playerId, tone: 'move' });
      resolveTile(g, playerId, { arrivedBy: 'flightDie', diceTotal: ctx.diceTotal });
      return;
    }
  }
  resolveTile(g, playerId, ctx);
}

/**
 * Moves forward to `target` along the track (card / Flight Die moves).
 * Passing Departure Gate pays the allowance unless `collectStart` is false;
 * a move that ends on the gate pays it double.
 */
export function advanceTo(g, playerId, target, { kind = 'walk', collectStart = true } = {}) {
  const player = getPlayer(g, playerId);
  const n = g.board.size;
  const path = [];
  let guard = 0;
  while (player.position !== target && guard < n) {
    player.position = (player.position + 1) % n;
    path.push(player.position);
    if (player.position === 0 && collectStart) passDepartureGate(g, playerId, { exact: target === 0 });
    guard += 1;
  }
  recordMove(g, playerId, path, kind);
}

/** Moves forward a fixed number of tiles, ignoring intermediate tile effects. */
export function advanceSteps(g, playerId, steps, { kind = 'walk' } = {}) {
  const player = getPlayer(g, playerId);
  const target = (player.position + steps) % g.board.size;
  advanceTo(g, playerId, target, { kind, collectStart: true });
}

/** Moves backward; never collects the Departure Gate bonus. */
export function moveBack(g, playerId, steps) {
  const player = getPlayer(g, playerId);
  const n = g.board.size;
  const path = [];
  for (let i = 0; i < steps; i += 1) {
    player.position = (player.position - 1 + n) % n;
    path.push(player.position);
  }
  recordMove(g, playerId, path, 'back');
}

/** Instant relocation (jail, airlift, swap, fast-travel, pass glide). */
export function teleport(g, playerId, target, kind = 'teleport') {
  const player = getPlayer(g, playerId);
  player.position = target;
  recordMove(g, playerId, [target], kind);
}

/** Airport Fast-Travel: fly directly between your own hubs (no Departure Gate allowance). */
export function fastTravel(g, playerId, target) {
  const player = getPlayer(g, playerId);
  const from = player.position;
  teleport(g, playerId, target, 'flight');
  g.turn.fastTravelUsed = true;
  bumpStat(g, playerId, 'airportFlights');
  log(g, `✈️ ${player.name} fast-travels ${tileAt(g, from).code} → ${tileAt(g, target).code} between their own hubs (no Start allowance).`, { playerId, tone: 'move' });
}
