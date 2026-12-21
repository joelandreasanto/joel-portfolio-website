/* ============================================================================
   TOURIST TRAP — BOT PACING
   How long a bot waits before its next move, shared by the local game and
   the online table host: a base delay by pace, plus time for every token hop
   still animating and for reading a freshly drawn card.
   ============================================================================ */

import { PACE } from '../config/pacing.js';

/** One token hop on the board (both boards animate at this pace). */
export const HOP_MS = PACE.hopMs;

/** Patch 4C: a calm, readable beat (~2 s) per bot action; Fast Bots in Live Settings. */
export const BOT_DELAY = PACE.botDelay;
/** Time to read a freshly drawn card before the bot carries it out. */
const CARD_READ = PACE.cardRead;
const QUICK_ACTIONS = new Set(['PAY', 'EXCHANGE', 'PLACE_BID']); // bots tap these a little faster
const STEP_KINDS = new Set(['walk', 'back', 'bus', 'taxi']);

/** Remembers which moves and cards the pacing already waited for. */
export const createPacingMemory = () => ({ move: 0, card: 0, roll: 0 });

/**
 * Milliseconds to wait before a bot plays `action` on state `g`. Updates
 * `seen` so the same animation or card is only waited for once.
 */
export function botActionDelay(g, action, botSpeed, seen) {
  const base = BOT_DELAY[botSpeed] ?? BOT_DELAY.relaxed;
  let wait = QUICK_ACTIONS.has(action.type) ? base * 0.6 : base;
  if (g.lastRoll && g.lastRoll.seq > (seen.roll ?? 0)) {
    wait += PACE.diceSettleMs; // the dice land before the piece moves
    seen.roll = g.lastRoll.seq;
  }
  const fresh = g.moves.filter((m) => m.seq > seen.move);
  if (fresh.length) {
    wait += fresh.reduce((sum, m) => sum + (STEP_KINDS.has(m.kind) ? m.path.length * HOP_MS : PACE.jumpMs), 0);
    seen.move = fresh[fresh.length - 1].seq;
  }
  if (g.lastCard && g.lastCard.seq > seen.card) {
    wait += CARD_READ[botSpeed] ?? CARD_READ.relaxed; // time to read the drawn card
    seen.card = g.lastCard.seq;
  }
  return wait;
}
