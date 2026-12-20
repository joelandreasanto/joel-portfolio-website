/* ============================================================================
   TOURIST TRAP — TERRAIN NOISE (Patch 3)
   Non-repeating seeded value noise for landscapes hundreds of units wide
   (the tileable fbm in textures.js repeats every period, which shows on a
   360° horizon). Pure math, no Three.js.
   ============================================================================ */

function hash(ix, iz, seed) {
  let h = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Smooth value noise in [0, 1] at lattice spacing 1. */
export function noise2(x, z, seed = 1) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi, seed);
  const b = hash(xi + 1, zi, seed);
  const c = hash(xi, zi + 1, seed);
  const d = hash(xi + 1, zi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Fractal value noise in [0, 1]; `scale` is the feature size in world units. */
export function fbm2(x, z, scale, { octaves = 4, seed = 1, gain = 0.5 } = {}) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = 1 / scale;
  for (let o = 0; o < octaves; o += 1) {
    sum += amp * noise2(x * f + o * 31.7, z * f - o * 17.3, seed + o * 101);
    norm += amp;
    amp *= gain;
    f *= 2.03;
  }
  return sum / norm;
}

/** Ridged fractal noise in [0, 1]: sharp crests (mountain ranges). */
export function ridged(x, z, scale, { octaves = 4, seed = 1 } = {}) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = 1 / scale;
  for (let o = 0; o < octaves; o += 1) {
    const n = 1 - Math.abs(noise2(x * f + o * 13.1, z * f + o * 7.7, seed + o * 57) * 2 - 1);
    sum += amp * n * n;
    norm += amp;
    amp *= 0.5;
    f *= 2.07;
  }
  return sum / norm;
}

export const smoothstep = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;
