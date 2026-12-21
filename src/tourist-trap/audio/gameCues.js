/* ============================================================================
   TOURIST TRAP — GAME → SOUND CUES (pure)
   Compares two moments of the engine state and names the sounds the change
   deserves. Kept free of Web Audio so it can be read (and tested) on its own.

     dice roll .................. dice clatter
     card drawn ................. card flick
     site bought ................ passport stamp (+ banknotes)
     any other payment .......... banknote rustle
     tourist scam ............... scam stinger
     Red Flag ................... stamp + alert stinger
     hammer falls on an auction . stamp
     seasonal headline .......... airport PA chime
     natural disaster ........... disaster stinger
     Lounge jackpot ............. banknotes + brass run
     bankruptcy ................. low bell
     trip over .................. four-note PA chime
     your turn (this device) .... soft two-note chime
     money coming in (4A) ....... coin chime
     landing on a taxi (4A) ..... car horn
     landing at an airport (4A) . terminal arrival chime

   Token moves are cued from the animated display positions instead (see
   useGameAudio), so the clinks land exactly with each hop.
   ============================================================================ */

import { PACE } from '../config/pacing.js';
import { HOP_MS } from '../hooks/botPacing.js';
import { JUMP_MS, STEP_KINDS } from '../hooks/useAnimatedPositions.js';

/** More fresh entries than this means a resync or a loaded snapshot: stay quiet. */
const CATCH_UP = 24;

const lastSeq = (list) => (list.length ? list[list.length - 1].seq : 0);

/** The bookmarks the next comparison starts from. */
export function readMarks(game) {
  return {
    roll: game.lastRoll?.seq ?? 0,
    card: game.lastCard?.seq ?? 0,
    ledger: lastSeq(game.ledger),
    log: lastSeq(game.log),
    move: lastSeq(game.moves),
    flags: Object.fromEntries(game.players.map((p) => [p.id, p.redFlags.length])),
    current: game.players[game.turn.current]?.id ?? null,
    positions: Object.fromEntries(game.players.map((p) => [p.id, p.position])),
  };
}

/**
 * @param {object} game engine state now
 * @param {ReturnType<typeof readMarks>} prev marks from the last comparison
 * @param {(player:object) => boolean} isMine seats played on this device
 * @returns {{now: Array<[string, object?]>, afterMove: Array<[string, object?]>, delayMs: number, myRoll: boolean}}
 *   `now` plays at once; `afterMove` waits `delayMs` for the token to arrive.
 */
export function cuesFor(game, prev, isMine) {
  const now = [];
  const afterMove = [];
  const ledger = game.ledger.filter((e) => e.seq > prev.ledger);
  const log = game.log.filter((e) => e.seq > prev.log);
  const fresh = game.moves.filter((m) => m.seq > prev.move);
  const empty = { now, afterMove, delayMs: 0, myRoll: false };
  if (ledger.length + log.length > CATCH_UP) return empty;

  let myRoll = false;
  if (game.lastRoll && game.lastRoll.seq > prev.roll) {
    now.push(['dice', { dice: game.lastRoll.dice.length }]);
    const roller = game.players.find((p) => p.id === game.lastRoll.playerId);
    myRoll = Boolean(roller && isMine(roller));
  }
  if (game.lastCard && game.lastCard.seq > prev.card) afterMove.push(['card']);

  let payments = 0;
  for (const e of ledger) {
    if (e.category === 'purchase') {
      afterMove.push(['stamp']);
      payments += 1;
    } else if (e.category === 'scam') {
      afterMove.push(['stinger', { kind: 'scam' }]);
    } else if (e.category === 'bankruptcy') {
      afterMove.push(['stinger', { kind: 'bankrupt' }]);
    } else if (e.category === 'jackpot') {
      afterMove.push(['jackpot']);
    } else {
      payments += 1;
    }
  }
  if (payments) afterMove.push(['rustle', { bills: Math.min(6, payments + 1) }]);
  if (ledger.some((e) => e.to?.kind === 'player' && e.category !== 'jackpot')) afterMove.push(['coins']);

  // Patch 4A: the traveler has come to rest on a new tile (the walk is over).
  if (!game.turn.motion) {
    for (const p of game.players) {
      const before = prev.positions?.[p.id];
      if (before === undefined || before === p.position) continue;
      const kind = game.board.tiles[p.position]?.kind;
      if (kind === 'taxi') afterMove.push(['horn']);
      else if (kind === 'airport') afterMove.push(['arrival']);
    }
  }

  for (const p of game.players) {
    if (p.redFlags.length > (prev.flags[p.id] ?? p.redFlags.length)) {
      afterMove.push(['stamp', { gain: 0.8 }]);
      afterMove.push(['stinger', { kind: 'flag' }]);
    }
  }

  for (const e of log) {
    if (e.kind === 'headline' && e.tone === 'event') now.push(['chime']);
    else if (e.kind === 'disaster') afterMove.push(['stinger', { kind: 'disaster' }]);
    else if (e.kind === 'gameOver') afterMove.push(['chime', { final: true }]);
    else if (e.kind === 'auction' && e.tone === 'good') now.push(['stamp', { gain: 0.7 }]); // the hammer falls
  }

  const cur = game.players[game.turn.current];
  if (game.status === 'playing' && cur && !cur.bankrupt && cur.id !== prev.current && isMine(cur)) afterMove.push(['turn']);

  const rolled = Boolean(game.lastRoll && game.lastRoll.seq > prev.roll);
  const walk = fresh.reduce((sum, m) => sum + (STEP_KINDS.has(m.kind) ? m.path.length * HOP_MS : JUMP_MS), 0);
  const delayMs = walk + (rolled && fresh.length ? PACE.diceSettleMs : 0);
  return { now: dedupe(now), afterMove: dedupe(afterMove), delayMs, myRoll };
}

/** One of each cue per batch (a purchase and an auction hammer both stamp). */
function dedupe(cues) {
  const seen = new Set();
  return cues.filter(([name, options]) => {
    const key = `${name}:${options?.kind ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
