/* ============================================================================
   FORMULA FRENZY — DETERMINISTIC SEEDED PRNG (mulberry32)
   Keeps solo games reproducible and prepares for deterministic online replay.
   ============================================================================ */

export function hashSeed(input) {
  if (typeof input === 'number' && Number.isFinite(input)) return input >>> 0;
  const str = String(input ?? Date.now());
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function nextRng(seed) {
  let t = (seed + 0x6d2b79f5) >>> 0;
  let x = Math.imul(t ^ (t >>> 15), t | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  const value = ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  return { seed: t, value };
}

export function rollDie(seed, sides = 6) {
  const r = nextRng(seed);
  return { seed: r.seed, value: 1 + Math.floor(r.value * sides) };
}

export function shuffleArray(list, seed) {
  const arr = [...list];
  let s = seed >>> 0;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const r = nextRng(s);
    s = r.seed;
    const j = Math.floor(r.value * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return { items: arr, seed: s };
}
