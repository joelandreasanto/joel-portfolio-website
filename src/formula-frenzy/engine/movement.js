/* ============================================================================
   FORMULA FRENZY — TRACK MOVEMENT, LAP BONUS, LANDING RESOLUTION & PIT TOW
   ============================================================================ */

import {
  BOARD_SIZE,
  FASTEST_LAP_BONUS_POINTS,
  GRAVEL_TILE_INDEX,
  LAP_COMPLETE_POINTS,
  LOG_LIMIT,
  PIT_TILE_INDEX,
  START_BONUS,
  START_EXACT_MULTIPLIER,
  WET_TYRES_FEE,
} from '../config/rules.js';
import { makeNotes } from './banking.js';
import { calculateLandingFee, getPlayerById } from './selectors.js';
import { drawCardFromDeck } from './cardEffects.js';

export function appendLog(state, text, tone = 'info') {
  const seq = state.seq;
  return {
    ...state,
    callout: { text, tone, seq },
    log: [{ seq, text, tone }, ...state.log].slice(0, LOG_LIMIT),
  };
}

export function updatePlayer(state, playerId, patchFn) {
  return {
    ...state,
    players: state.players.map((p) => {
      if (p.id !== playerId) return p;
      const next = typeof patchFn === 'function' ? patchFn(p) : { ...p, ...patchFn };
      return {
        ...next,
        notes: makeNotes(Math.max(0, next.cash)),
      };
    }),
  };
}

export function adjustCash(state, playerId, delta, creditorId = null, reason = '') {
  let next = updatePlayer(state, playerId, (p) => ({
    ...p,
    cash: p.cash + delta,
  }));

  if (creditorId && delta < 0) {
    next = updatePlayer(next, creditorId, (p) => ({
      ...p,
      cash: p.cash - delta,
    }));
  }

  const updated = getPlayerById(next, playerId);
  if (updated && updated.cash < 0 && !updated.bankrupt) {
    const alreadyPendingDebt = next.pending.some((d) => d.kind === 'debt' && d.playerId === playerId);
    if (!alreadyPendingDebt) {
      next = {
        ...next,
        pending: [
          {
            kind: 'debt',
            playerId,
            creditorId,
            amountShort: Math.abs(updated.cash),
            reason: reason || 'Insufficient funds',
          },
          ...next.pending,
        ],
      };
    }
  }

  return next;
}

export function sendPlayerToPit(state, playerId, reason = 'Mandatory Pit Repair') {
  const p = getPlayerById(state, playerId);
  if (!p) return state;
  let next = updatePlayer(state, playerId, {
    position: PIT_TILE_INDEX,
    inPit: true,
    pitAttempts: 0,
    pitReason: reason,
    consecutiveDoubles: 0,
  });
  next = {
    ...next,
    turnPhase: 'rolled',
    lastMove: {
      playerId,
      from: p.position,
      to: PIT_TILE_INDEX,
      path: [PIT_TILE_INDEX],
      isJump: true,
      seq: next.seq,
    },
  };
  return appendLog(next, `${p.name} sent to Pit Lane (${reason}).`, 'danger');
}

/**
 * Start a manual section-by-section walk (for human drivers with manualStep ON).
 */
export function beginManualWalk(state, playerId, { steps, diceTotal = 7, passStart = true }) {
  const player = getPlayerById(state, playerId);
  if (!player || steps <= 0) return state;
  const remaining = [];
  for (let s = 1; s <= steps; s += 1) {
    remaining.push((player.position + s) % BOARD_SIZE);
  }
  return {
    ...state,
    walk: {
      playerId,
      remaining,
      diceTotal,
      passStart,
    },
  };
}

/**
 * Advance one single track section in an active manual walk.
 */
export function stepManualWalk(state) {
  if (!state.walk || !state.walk.remaining.length) return state;
  const { playerId, remaining, diceTotal, passStart } = state.walk;
  const [nextPos, ...rest] = remaining;
  const player = getPlayerById(state, playerId);
  if (!player) return { ...state, walk: null };

  let next = updatePlayer(state, playerId, { position: nextPos });
  next = {
    ...next,
    walk: rest.length > 0 ? { playerId, remaining: rest, diceTotal, passStart } : null,
    lastMove: {
      playerId,
      from: player.position,
      to: nextPos,
      path: [nextPos],
      isJump: false,
      seq: next.seq,
    },
  };

  // Passing / landing on Start / Finish Grid
  if (nextPos === 0 && passStart) {
    const landedExact = rest.length === 0;
    const prize = landedExact ? START_BONUS * START_EXACT_MULTIPLIER : START_BONUS;
    const cur = getPlayerById(next, playerId);
    const nextLap = cur.laps + 1;
    const isFastestForLap = !next.fastestLapAwarded[nextLap];
    const lapPts = LAP_COMPLETE_POINTS + (isFastestForLap ? FASTEST_LAP_BONUS_POINTS : 0);

    next = updatePlayer(next, playerId, (p) => ({
      ...p,
      cash: p.cash + prize,
      laps: nextLap,
      championshipPoints: p.championshipPoints + lapPts,
    }));

    if (isFastestForLap) {
      next = {
        ...next,
        fastestLapAwarded: { ...next.fastestLapAwarded, [nextLap]: playerId },
      };
    }

    const lapMsg = landedExact
      ? `${cur.name} lands directly on Start / Finish! +$${prize} & Lap ${nextLap}${isFastestForLap ? ' (Fastest Lap +5 pts)' : ''}.`
      : `${cur.name} crosses Start / Finish! +$${prize} & Lap ${nextLap}${isFastestForLap ? ' (Fastest Lap +5 pts)' : ''}.`;
    next = appendLog(next, lapMsg, 'accent');

    if (next.settings.mode === 'championship' && nextLap >= next.settings.targetLaps) {
      next = { ...next, phase: 'finished', pending: [], walk: null };
      return appendLog(
        next,
        `Checkered flag! ${cur.name} completes Lap ${nextLap}. Final classification calculated.`,
        'accent'
      );
    }
  }

  // Optional Wet Tyres offer when passing Pit Lane during rain / overcast
  const pAfter = getPlayerById(next, playerId);
  if (
    nextPos === PIT_TILE_INDEX &&
    next.settings.weather &&
    (next.weather.stage === 'rain' || next.weather.stage === 'overcast') &&
    !pAfter.wetTyres &&
    !pAfter.inPit &&
    pAfter.cash >= WET_TYRES_FEE
  ) {
    next = {
      ...next,
      pending: [...next.pending, { kind: 'wetTyresOffer', playerId, cost: WET_TYRES_FEE }],
    };
  }

  // Resolve landing only on the final step
  if (rest.length === 0) {
    return resolveLanding(next, playerId, nextPos, diceTotal);
  }
  return next;
}

/**
 * Move player by `steps` (positive forward, negative backward) or jump directly to `targetIndex`.
 */
export function movePlayerOnTrack(
  state,
  playerId,
  { steps = 0, targetIndex = null, passStart = true, isJump = false, diceTotal = 7 }
) {
  const player = getPlayerById(state, playerId);
  if (!player) return state;

  const from = player.position;
  let to = from;
  const path = [];
  let crossedStart = false;
  let passedPit = false;

  if (targetIndex !== null) {
    to = ((targetIndex % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;
    if (passStart && to < from) crossedStart = true;
    if (from < PIT_TILE_INDEX && to >= PIT_TILE_INDEX) passedPit = true;
    path.push(to);
  } else if (steps > 0) {
    for (let s = 1; s <= steps; s += 1) {
      const pos = (from + s) % BOARD_SIZE;
      path.push(pos);
      if (pos === 0) crossedStart = true;
      if (pos === PIT_TILE_INDEX) passedPit = true;
    }
    to = path[path.length - 1];
  } else if (steps < 0) {
    for (let s = 1; s <= Math.abs(steps); s += 1) {
      const pos = (from - s + BOARD_SIZE) % BOARD_SIZE;
      path.push(pos);
    }
    to = path[path.length - 1];
  }

  let next = updatePlayer(state, playerId, { position: to });
  next = {
    ...next,
    lastMove: {
      playerId,
      from,
      to,
      path,
      isJump,
      seq: next.seq,
    },
  };

  // Lap completion & Start/Finish Grid prize
  if (crossedStart && passStart) {
    const landedExact = to === 0;
    const prize = landedExact ? START_BONUS * START_EXACT_MULTIPLIER : START_BONUS;
    const currentPlayer = getPlayerById(next, playerId);
    const nextLap = currentPlayer.laps + 1;
    const isFastestForLap = !next.fastestLapAwarded[nextLap];
    const lapPts = LAP_COMPLETE_POINTS + (isFastestForLap ? FASTEST_LAP_BONUS_POINTS : 0);

    next = updatePlayer(next, playerId, (p) => ({
      ...p,
      cash: p.cash + prize,
      laps: nextLap,
      championshipPoints: p.championshipPoints + lapPts,
    }));

    if (isFastestForLap) {
      next = {
        ...next,
        fastestLapAwarded: {
          ...next.fastestLapAwarded,
          [nextLap]: playerId,
        },
      };
    }

    const lapMsg = landedExact
      ? `${currentPlayer.name} lands directly on Start / Finish! +$${prize} & Lap ${nextLap}${isFastestForLap ? ' (Fastest Lap +5 pts)' : ''}.`
      : `${currentPlayer.name} crosses Start / Finish! +$${prize} & Lap ${nextLap}${isFastestForLap ? ' (Fastest Lap +5 pts)' : ''}.`;
    next = appendLog(next, lapMsg, 'accent');

    // Check Championship finish condition
    if (next.settings.mode === 'championship' && nextLap >= next.settings.targetLaps) {
      next = {
        ...next,
        phase: 'finished',
        pending: [],
      };
      return appendLog(
        next,
        `Checkered flag! ${currentPlayer.name} completes Lap ${nextLap}. Final classification calculated.`,
        'accent'
      );
    }
  }

  // Optional Wet Tyres pit offer if passing/landing on Pit Lane while raining or overcast
  const pAfterMove = getPlayerById(next, playerId);
  if (
    passedPit &&
    next.settings.weather &&
    (next.weather.stage === 'rain' || next.weather.stage === 'overcast') &&
    !pAfterMove.wetTyres &&
    !pAfterMove.inPit &&
    pAfterMove.cash >= WET_TYRES_FEE
  ) {
    next = {
      ...next,
      pending: [
        ...next.pending,
        {
          kind: 'wetTyresOffer',
          playerId,
          cost: WET_TYRES_FEE,
        },
      ],
    };
  }

  // Resolve landing tile
  return resolveLanding(next, playerId, to, diceTotal);
}

export function resolveLanding(state, playerId, tileIndex, diceTotal = 7) {
  const tile = state.board[tileIndex];
  const player = getPlayerById(state, playerId);
  if (!tile || !player || state.phase === 'finished') return state;

  if (tile.type === 'start') {
    return state;
  }

  if (tile.type === 'pitLane') {
    return appendLog(state, `${player.name} cruises past the Pit Wall (just visiting).`, 'info');
  }

  if (tile.type === 'paddockClub') {
    if (state.paddockPot > 0) {
      const pot = state.paddockPot;
      let next = updatePlayer(state, playerId, (p) => ({ ...p, cash: p.cash + pot }));
      next = { ...next, paddockPot: 0 };
      return appendLog(next, `${player.name} collects $${pot} from the Paddock Club pot!`, 'accent');
    }
    return appendLog(state, `${player.name} relaxes in the Paddock Club.`, 'info');
  }

  if (tile.type === 'gravelTrap' || tileIndex === GRAVEL_TILE_INDEX) {
    return sendPlayerToPit(state, playerId, 'Beached in the Gravel Trap');
  }

  if (tile.type === 'fine') {
    const fine = tile.fineAmount;
    let next = updatePlayer(state, playerId, (p) => ({
      ...p,
      stats: { ...p.stats, finesPaid: p.stats.finesPaid + fine },
    }));
    next = { ...next, paddockPot: next.paddockPot + fine };
    next = adjustCash(next, playerId, -fine, null, `${tile.name} ($${fine})`);
    return appendLog(next, `${player.name} pays $${fine} at ${tile.name} (added to Paddock Club pot).`, 'danger');
  }

  if (tile.type === 'stewards' || tile.type === 'teamRadio') {
    const deckKey = tile.type === 'stewards' ? 'stewards' : 'teamRadio';
    return drawCardFromDeck(state, playerId, deckKey);
  }

  if (tile.ownable) {
    const own = state.ownership[tileIndex];
    if (!own || !own.ownerId) {
      // Unowned -> queue manual Buy / Pass decision
      return {
        ...state,
        pending: [
          {
            kind: 'buyOffer',
            playerId,
            tileIndex,
            price: tile.price,
          },
          ...state.pending,
        ],
      };
    }

    if (own.ownerId === playerId) {
      return appendLog(state, `${player.name} rolls through their own ${tile.name}.`, 'info');
    }

    if (own.mortgaged) {
      return appendLog(state, `${tile.name} is mortgaged. No fee due.`, 'info');
    }

    const owner = getPlayerById(state, own.ownerId);
    const fee = calculateLandingFee(state, tileIndex, diceTotal);
    const feeLabel =
      tile.type === 'circuit' ? 'Track Fee' : tile.type === 'fuelDepot' ? 'Fuel Depot Fee' : 'Tech Fee';

    let next = updatePlayer(state, playerId, (p) => ({
      ...p,
      stats: { ...p.stats, trackFeesPaid: p.stats.trackFeesPaid + fee },
    }));
    next = updatePlayer(next, own.ownerId, (p) => ({
      ...p,
      stats: { ...p.stats, trackFeesEarned: p.stats.trackFeesEarned + fee },
    }));
    next = adjustCash(next, playerId, -fee, own.ownerId, `${feeLabel} at ${tile.name}`);
    return appendLog(
      next,
      `${player.name} pays $${fee} ${feeLabel} to ${owner?.name || 'owner'} at ${tile.name}.`,
      'warn'
    );
  }

  return state;
}
