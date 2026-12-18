/* ============================================================================
   TOURIST TRAP — MOVEMENT
   Tile-by-tile stepping, Departure Gate bonus, Teleférico rides, Brass Flight
   Die (✈️ / 🚕) options, Airport Fast-Travel and card-driven moves.
   A dice move is a resumable "motion" so it can pause at a Teleférico station
   and finish the remaining steps after the ride (no camping).
   ============================================================================ */

import { TELEFERICO_FARE } from '../config/rules.js';
import { credit, cashOf, getPlayer } from './banking.js';
import { pushDecision } from './decisions.js';
import { log, bumpStat, nextSeq, fmt } from './ledger.js';
import { departureBonus, nextIndexWhere, ownerOf, keepCount, tileAt } from './selectors.js';
import { resolveTile } from './tileEffects.js';

const MOVE_HISTORY = 40;

/** Records a movement segment for the UI's hop animation. */
export function recordMove(g, playerId, path, kind) {
  if (!path.length) return;
  g.moves.push({ seq: nextSeq(g), playerId, path: path.slice(), kind });
  if (g.moves.length > MOVE_HISTORY) g.moves.splice(0, g.moves.length - MOVE_HISTORY);
}

export function passDepartureGate(g, playerId) {
  const bonus = departureBonus(g);
  credit(g, playerId, bonus, { category: 'bonus', reason: 'Departure Gate travel allowance' });
  bumpStat(g, playerId, 'gatePasses');
  log(g, `${getPlayer(g, playerId).name} passes Departure Gate and collects ${fmt(bonus)}.`, { playerId, tone: 'good' });
}

function canOfferTeleferico(g, player) {
  if (!g.board.stations || g.turn.telefericoUsed) return false;
  return keepCount(player, 'teleferico') > 0 || cashOf(player) >= TELEFERICO_FARE;
}

export function oppositeStation(g, index) {
  const { north, south } = g.board.stations;
  return index === north ? south : north;
}

/** Starts a dice-driven move of `steps` tiles. */
export function startDiceMotion(g, playerId, { steps, diceTotal, face }) {
  g.turn.motion = {
    playerId,
    remaining: steps,
    source: 'dice',
    diceTotal,
    face: face || null,
    path: [],
  };
  continueMotion(g);
}

/** Steps the paused / fresh motion forward until it lands or hits a station. */
export function continueMotion(g) {
  const m = g.turn.motion;
  if (!m) return;
  const player = getPlayer(g, m.playerId);
  const n = g.board.size;
  while (m.remaining > 0) {
    player.position = (player.position + 1) % n;
    m.remaining -= 1;
    m.path.push(player.position);
    if (player.position === 0) passDepartureGate(g, player.id);
    const tile = tileAt(g, player.position);
    if (tile.kind === 'teleferico' && canOfferTeleferico(g, player)) {
      recordMove(g, player.id, m.path, 'walk');
      m.path = [];
      pushDecision(g, {
        type: 'teleferico',
        playerId: player.id,
        station: player.position,
        to: oppositeStation(g, player.position),
        remaining: m.remaining,
        fare: TELEFERICO_FARE,
      });
      return;
    }
  }
  recordMove(g, player.id, m.path, 'walk');
  g.turn.motion = null;
  land(g, player.id, { arrivedBy: m.source, diceTotal: m.diceTotal, face: m.face });
}

/** Glides across the aerial gondola, then finishes any remaining dice steps. */
export function rideTeleferico(g, playerId, to, viaPass) {
  const player = getPlayer(g, playerId);
  const from = player.position;
  player.position = to;
  g.turn.telefericoUsed = true;
  bumpStat(g, playerId, 'gondolaRides');
  recordMove(g, playerId, [to], 'gondola');
  log(
    g,
    `${player.name} glides across the La Paz Teleférico from ${tileAt(g, from).short} to ${tileAt(g, to).short}${viaPass ? ' with a Teleférico Pass' : ''}.`,
    { playerId, tone: 'move' },
  );
  if (g.turn.motion) continueMotion(g);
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

/** Arrival after a dice move: offer the Flight Die option first, then resolve the tile. */
export function land(g, playerId, ctx) {
  const player = getPlayer(g, playerId);
  const face = ctx.face?.id;
  if (ctx.arrivedBy === 'dice' && (face === 'flight' || face === 'taxi')) {
    const target = face === 'flight' ? flightTarget(g, playerId, player.position) : taxiTarget(g, player.position);
    if (target !== null && target !== player.position) {
      pushDecision(g, { type: 'flightDie', playerId, face, target, from: player.position, diceTotal: ctx.diceTotal });
      return;
    }
  }
  resolveTile(g, playerId, ctx);
}

/**
 * Moves forward to `target` along the track (card / Flight Die moves).
 * Passing Departure Gate pays the bonus unless `collectStart` is false.
 */
export function advanceTo(g, playerId, target, { kind = 'walk', collectStart = true } = {}) {
  const player = getPlayer(g, playerId);
  const n = g.board.size;
  const path = [];
  let guard = 0;
  while (player.position !== target && guard < n) {
    player.position = (player.position + 1) % n;
    path.push(player.position);
    if (player.position === 0 && collectStart) passDepartureGate(g, playerId);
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

/** Airport Fast-Travel: fly directly between owned hubs (no Departure Gate bonus). */
export function fastTravel(g, playerId, target) {
  const player = getPlayer(g, playerId);
  const from = player.position;
  teleport(g, playerId, target, 'flight');
  g.turn.fastTravelUsed = true;
  bumpStat(g, playerId, 'airportFlights');
  log(g, `${player.name} fast-travels ${tileAt(g, from).code} → ${tileAt(g, target).code}.`, { playerId, tone: 'move' });
}
