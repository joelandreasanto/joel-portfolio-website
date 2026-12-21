/* ============================================================================
   TOURIST TRAP — TABLE PACING (Patch 4C)
   Every timing that sets how fast the table feels, in one place. The game
   should play like a calm evening at a real board game: the dice tumble and
   settle before anyone moves, a piece is picked up and set down tile by
   tile, a card is read before it is carried out and a headline stays up
   long enough to read twice. Patch 4A values are noted for comparison.
   ============================================================================ */

export const PACE = {
  /** One token hop, tile to tile, on both boards (4A: 115). */
  hopMs: 360,
  /** A one-beat move (flight, gondola, jail, swap …) (4A: 460). */
  jumpMs: 1100,
  /** From the roll until the dice have settled and the piece may move. */
  diceSettleMs: 1500,
  /** The dice and their total stay up this long (4A: 1500). */
  diceHoldMs: 3000,
  diceExitMs: 520,
  /** Action banner over the board: alone / with more queued (4A: 2000 / 1200). */
  calloutMs: 3800,
  calloutQueuedMs: 2600,
  /** +$ / -$ chips floating off a wallet (4A: 1800). */
  cashDeltaMs: 2800,
  /** "You earned $80 at Petra" toasts (4A: 4500). */
  incomeToastMs: 7500,
  /** Seasonal headline banner (4A: 5600). */
  seasonalBannerMs: 10000,
  /** A bot's think time per action (4A: 800 / 300). */
  botDelay: { relaxed: 2000, fast: 800 },
  /** A bot reads a freshly drawn card this long (4A: 2200 / 600). */
  cardRead: { relaxed: 4800, fast: 1600 },
};
