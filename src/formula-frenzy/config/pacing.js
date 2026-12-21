/* ============================================================================
   FORMULA FRENZY — CALM REAL-BOARD-GAME PACING
   Unhurried, readable table feel:
   - Deliberate half-second car stepping around corners and bridges
   - Long stress-free bot card reading time (clickable to dismiss early!)
   ============================================================================ */

export const PACE = {
  /** One car step from track section to track section (calm & readable). */
  hopMs: 520,
  /** Direct jump (e.g. tow to Pit Lane, DRS jump). */
  jumpMs: 1150,
  /** Dice tumble before the car starts moving. */
  diceSettleMs: 1450,
  /** How long the rolled dice stay up in the center overlay. */
  diceHoldMs: 3200,
  /** Floating headline banner duration. */
  calloutMs: 4200,
  /** Bot think time per action. */
  botDelay: { relaxed: 2100, fast: 750 },
  /** Bot card-read pause (humans can click the card to dismiss early!). */
  cardRead: { relaxed: 8500, fast: 2600 },
};
