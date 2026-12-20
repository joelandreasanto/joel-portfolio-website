/* ============================================================================
   TOURIST TRAP — SOUND BOARD
   Plays a Foley cue by name, with a minimum gap per cue so a burst of game
   events (a bot buying, paying and upgrading in one breath) never turns
   into a wall of noise. Silently does nothing while sound is locked, muted
   or the tab is hidden.
   ============================================================================ */

import { audio } from './audioEngine.js';
import { arrivalChime, banknoteRustle, brassClink, carHorn, cardFlick, coinChime, diceClatter, gondolaHum, jackpot, paChime, stampThunk, stinger, turnChime } from './sfx.js';

/** name → [play, minimum gap in ms] */
const SOUNDS = {
  dice: [diceClatter, 150],
  clink: [brassClink, 45],
  rustle: [banknoteRustle, 160],
  stamp: [stampThunk, 180],
  chime: [paChime, 3500],
  turn: [turnChime, 1500],
  gondola: [gondolaHum, 2000],
  stinger: [stinger, 900],
  card: [cardFlick, 250],
  jackpot: [jackpot, 1500],
  coins: [coinChime, 400],
  horn: [carHorn, 1500],
  arrival: [arrivalChime, 2500],
};

const lastPlayed = new Map();

/**
 * @param {keyof typeof SOUNDS} name
 * @param {object} [options] passed to the synth (stinger takes { kind })
 * @returns {boolean} whether it played
 */
export function playSound(name, options = {}) {
  const entry = SOUNDS[name];
  const a = audio();
  if (!entry || !a) return false;
  const [play, gap] = entry;
  const key = options.kind ? `${name}:${options.kind}` : name;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - (lastPlayed.get(key) ?? -Infinity) < gap) return false;
  lastPlayed.set(key, now);
  try {
    if (name === 'stinger') play(a, options.kind);
    else play(a, options);
  } catch {
    /* a sound must never break the game */
  }
  return true;
}
