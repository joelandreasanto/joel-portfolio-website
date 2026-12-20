/* ============================================================================
   TOURIST TRAP — BOT PACING
   How long a bot waits before its next move, shared by the local game and
   the online table host: a base delay by pace, plus time for every token hop
   still animating and for reading a freshly drawn card.
   ============================================================================ */

/** One token hop on the board (Board2D animates at this pace). */
export const HOP_MS = 115;

const BOT_DELAY = { relaxed: 900, fast: 320 };
const QUICK_ACTIONS = new Set(['PAY', 'EXCHANGE', 'PLACE_BID']); // bots tap these a little faster
const STEP_KINDS = new Set(['walk', 'back', 'bus']);

/** Remembers which moves and cards the pacing already waited for. */
export const createPacingMemory = () => ({ move: 0, card: 0 });

/**
 * Milliseconds to wait before a bot plays `action` on state `g`. Updates
 * `seen` so the same animation or card is only waited for once.
 */
export function botActionDelay(g, action, botSpeed, seen) {
  const base = BOT_DELAY[botSpeed] ?? BOT_DELAY.relaxed;
  let wait = QUICK_ACTIONS.has(action.type) ? base * 0.6 : base;
  const fresh = g.moves.filter((m) => m.seq > seen.move);
  if (fresh.length) {
    wait += fresh.reduce((sum, m) => sum + (STEP_KINDS.has(m.kind) ? m.path.length * HOP_MS : 450), 0);
    seen.move = fresh[fresh.length - 1].seq;
  }
  if (g.lastCard && g.lastCard.seq > seen.card) {
    wait += botSpeed === 'fast' ? 500 : 1400; // time to read the drawn card
    seen.card = g.lastCard.seq;
  }
  return wait;
}
