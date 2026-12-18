/* ============================================================================
   TOURIST TRAP — SEEDED RNG
   mulberry32 PRNG whose 32-bit state lives inside the game state (g.rng), so
   a match is fully deterministic and replayable from its seed + actions.
   Functions here mutate the draft state passed in.
   ============================================================================ */

import { FLIGHT_DIE_FACES } from '../config/rules.js';

export function makeSeed() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    return crypto.getRandomValues(new Uint32Array(1))[0] >>> 0;
  }
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}

/** Returns a float in [0, 1) and advances g.rng. */
export function random(g) {
  let t = (g.rng = (g.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randomInt(g, min, maxInclusive) {
  return min + Math.floor(random(g) * (maxInclusive - min + 1));
}

export function pick(g, list) {
  return list[Math.floor(random(g) * list.length)];
}

/** Fisher–Yates shuffle returning a new array. */
export function shuffle(g, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random(g) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function rollD6(g) {
  return randomInt(g, 1, 6);
}

/** Standard 2d6 roll. */
export function roll2d6(g) {
  const a = rollD6(g);
  const b = rollD6(g);
  return { dice: [a, b], total: a + b, doubles: a === b };
}

/** Brass Flight Die (d8): 1, 2, 3, ✈️, 🚕, —, —, —. */
export function rollFlightDie(g) {
  const face = FLIGHT_DIE_FACES[randomInt(g, 0, FLIGHT_DIE_FACES.length - 1)];
  return { ...face };
}
