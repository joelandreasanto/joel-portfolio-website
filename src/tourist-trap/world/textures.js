/* ============================================================================
   TOURIST TRAP — PROCEDURAL CANVAS TEXTURES
   Every surface texture is painted on a canvas at load time (no image files):
   sandstone blocks, chalk cliff striations, weathered stone, brushed brass,
   animated water ripples, grass, sand, snow, rock, roof tiles and lit window
   grids. Each texture is generated once and cached; all noise is seeded so the
   world looks the same in every browser.

   Patch 2: tileable PBR sets (albedo + bump + roughness, 512 px on desktops)
   for weathered sandstone, marble, white chalk, alpine rock, park stonework,
   weathered stone, snow and roof tiles. The albedo is painted in greys and
   tinted by the material colour, so one set serves every tint. Water gets a
   scrolling normal map; the moon a 1024 px albedo with a crater height map.
   Every texture uses the renderer's full anisotropy.
   ============================================================================ */

import * as THREE from 'three';

const cache = new Map();
/** Set by the world from the renderer (setTextureQuality) before anything is built. */
const quality = { anisotropy: 4, size: 512 };

/**
 * @param {{anisotropy?:number, size?:number}} q max anisotropy and the PBR set size (512 desktop, 256 phones)
 */
export function setTextureQuality(q) {
  if (q.anisotropy) quality.anisotropy = q.anisotropy;
  if (q.size) quality.size = q.size;
  for (const tex of cache.values()) if (tex.isTexture) tex.anisotropy = quality.anisotropy;
}

export const maxAnisotropy = () => quality.anisotropy;

/* ── Background painting ───────────────────────────────────────────────────
   Full-size PBR sets and the moon take a second or so of pixel work in all.
   Each texture is first painted small (instantly) and then repainted at full
   size a few rows at a time in idle moments, so the table opens at once and
   sharpens a moment later without a stutter. */
const jobs = [];
let pumping = false;
const idle = (fn) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(() => fn(null), 16));

function pump(deadline) {
  const until = performance.now() + Math.max(4, Math.min(10, deadline?.timeRemaining?.() ?? 8));
  while (jobs.length && performance.now() < until) {
    if (jobs[0].next().done) jobs.shift();
  }
  if (jobs.length) idle(pump);
  else pumping = false;
}

function queueJob(generator) {
  jobs.push(generator);
  if (!pumping && typeof window !== 'undefined') {
    pumping = true;
    idle(pump);
  }
}

/** Finishes every queued full-size repaint right now (tests and snapshots). */
export function flushTextureJobs() {
  while (jobs.length) if (jobs[0].next().done) jobs.shift();
}

/* ── Seeded value noise ─────────────────────────────────────────────────── */

function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Tileable value noise at integer lattice `period`. */
function valueNoise(x, y, period, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const wrap = (v) => ((v % period) + period) % period;
  const a = hash2(wrap(xi), wrap(yi), seed);
  const b = hash2(wrap(xi + 1), wrap(yi), seed);
  const c = hash2(wrap(xi), wrap(yi + 1), seed);
  const d = hash2(wrap(xi + 1), wrap(yi + 1), seed);
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Fractal noise in [0, 1], tileable over the unit square. */
export function fbm(u, v, { octaves = 4, base = 4, seed = 1 } = {}) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = base;
  for (let o = 0; o < octaves; o += 1) {
    sum += amp * valueNoise(u * period, v * period, period, seed + o * 17);
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

/* ── Canvas helpers ─────────────────────────────────────────────────────── */

export function makeCanvas(w, h = w) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

/** Fills a canvas pixel by pixel: fn(u, v, x, y) → [r, g, b] (0–255) or [r, g, b, a]. */
function paint(size, fn, h = size) {
  const canvas = makeCanvas(size, h);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, h);
  const d = img.data;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const c = fn(x / size, y / h, x, y);
      const i = (y * size + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

const clamp255 = (v) => Math.max(0, Math.min(255, v));
const shade = (rgb, k) => [clamp255(rgb[0] * k), clamp255(rgb[1] * k), clamp255(rgb[2] * k)];

function texture(key, build, { repeat = 1, srgb = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const canvas = build();
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = quality.anisotropy;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

/** Wraps a canvas as a repeating texture with full anisotropy (not cached). */
export function canvasTexture(canvas, { srgb = true, repeat = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = quality.anisotropy;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ── PBR surface sets (Patch 2) ─────────────────────────────────────────── */

/** Deterministic 2D cell noise: distance to the nearest and second-nearest jittered point (tileable). */
function cells(u, v, n, seed) {
  const x = u * n;
  const y = v * n;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let d1 = 9;
  let d2 = 9;
  let id = 0;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const cx = xi + dx;
      const cy = yi + dy;
      const wx = ((cx % n) + n) % n;
      const wy = ((cy % n) + n) % n;
      const px = cx + 0.15 + hash2(wx, wy, seed) * 0.7;
      const py = cy + 0.15 + hash2(wx, wy, seed + 1) * 0.7;
      const d = Math.hypot(px - x, py - y);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        id = hash2(wx, wy, seed + 2);
      } else if (d < d2) d2 = d;
    }
  }
  return { d1, d2, id };
}

/** Per-pixel surface programs: return [albedo 0..1, height 0..1, roughness 0..1]. */
const SURFACES = {
  sandstone(u, v) {
    const rows = 8;
    const row = Math.floor(v * rows);
    const cols = 4;
    const cu = (u + (row % 2 ? 0.5 / cols : 0)) * cols;
    const fu = cu - Math.floor(cu);
    const fv = v * rows - row;
    const edge = Math.min(fu, 1 - fu, fv * 0.5, (1 - fv) * 0.5) * 2;
    const mortar = edge < 0.06;
    const block = hash2(((Math.floor(cu) % cols) + cols) % cols, row, 11);
    const grain = fbm(u, v, { base: 16, octaves: 3, seed: 5 });
    const pits = fbm(u, v, { base: 32, octaves: 2, seed: 6 });
    const wear = fbm(u, v, { base: 4, octaves: 3, seed: 7 });
    const a = mortar ? 0.72 : 0.84 + block * 0.14 + (grain - 0.5) * 0.2 - (wear > 0.62 ? 0.06 : 0);
    const h = mortar ? 0.15 : 0.55 + Math.min(0.3, edge) * 0.6 + (grain - 0.5) * 0.25 - (pits > 0.7 ? 0.2 : 0);
    return [a, h, mortar ? 1 : 0.82 + grain * 0.15];
  },
  stone(u, v) {
    const n = fbm(u, v, { base: 6, octaves: 5, seed: 31 });
    // Lichen fades in and out; cracks follow warped cell edges, only in places (no contour lines).
    const lichen = THREE.MathUtils.smoothstep(fbm(u, v, { base: 3, octaves: 3, seed: 37 }), 0.56, 0.72);
    const wu = u + (fbm(u, v, { base: 4, octaves: 2, seed: 43 }) - 0.5) * 0.08;
    const wv = v + (fbm(u, v, { base: 4, octaves: 2, seed: 44 }) - 0.5) * 0.08;
    const c = cells(wu, wv, 5, 41);
    const crackMask = THREE.MathUtils.smoothstep(fbm(u, v, { base: 3, octaves: 2, seed: 45 }), 0.5, 0.62);
    const crack = (1 - THREE.MathUtils.smoothstep(c.d2 - c.d1, 0, 0.022)) * crackMask;
    const a = (0.76 + n * 0.3) * (1 - lichen * 0.08) * (1 - crack * 0.22);
    return [a, 0.3 + n * 0.6 - crack * 0.25, 0.86 + n * 0.1 + lichen * 0.1];
  },
  marble(u, v) {
    const warp = fbm(u, v, { base: 3, octaves: 5, seed: 131 });
    const vein = Math.abs(Math.sin((u * 2 + v * 3 + warp * 4) * Math.PI));
    const fine = Math.abs(Math.sin((u * 7 - v * 5 + fbm(u, v, { base: 8, octaves: 3, seed: 133 }) * 6) * Math.PI));
    const slab = cells(u, v, 3, 135);
    const joint = slab.d2 - slab.d1 < 0.025;
    const a = joint ? 0.78 : 0.97 - Math.pow(1 - vein, 14) * 0.24 - Math.pow(1 - fine, 22) * 0.12 + (slab.id - 0.5) * 0.04;
    return [a, joint ? 0.2 : 0.62, joint ? 0.8 : 0.28 + warp * 0.12];
  },
  chalk(u, v) {
    const band = Math.sin(v * 52 + fbm(u, v, { base: 4, seed: 21 }) * 7);
    const flint = band > 0.93;
    const grit = fbm(u, v, { base: 12, octaves: 4, seed: 23 });
    const runnels = fbm(u * 0.5, v * 2, { base: 8, octaves: 3, seed: 25 });
    const a = (0.86 + grit * 0.18) * (flint ? 0.8 : 1);
    return [a, (flint ? 0.25 : 0.55) + (runnels - 0.5) * 0.5 + (grit - 0.5) * 0.15, 0.94];
  },
  rock(u, v) {
    const ridge = 1 - Math.abs(fbm(u, v, { base: 4, octaves: 5, seed: 141 }) * 2 - 1);
    const strata = Math.sin(v * 38 + fbm(u, v, { base: 3, octaves: 2, seed: 143 }) * 5) * 0.5 + 0.5;
    const n = fbm(u, v, { base: 10, octaves: 4, seed: 145 });
    // Ridges darken gradually (a hard threshold drew outlines round every ridge).
    const a = 0.7 + n * 0.25 + strata * 0.06 - THREE.MathUtils.smoothstep(ridge, 0.75, 0.97) * 0.08;
    return [a, ridge * 0.6 + strata * 0.15 + n * 0.25, 0.88 + n * 0.1];
  },
  parkStone(u, v) {
    const c = cells(u, v, 6, 151);
    const grout = c.d2 - c.d1 < 0.06;
    const n = fbm(u, v, { base: 12, octaves: 3, seed: 153 });
    const a = grout ? 0.66 : 0.84 + c.id * 0.16 + (n - 0.5) * 0.12;
    return [a, grout ? 0.1 : 0.6 + Math.min(0.3, (c.d2 - c.d1) * 1.6) + (n - 0.5) * 0.15, grout ? 1 : 0.78 + n * 0.15];
  },
  snow(u, v) {
    const n = fbm(u, v, { base: 6, octaves: 4, seed: 71 });
    const drift = fbm(u, v, { base: 2, octaves: 3, seed: 73 });
    return [0.92 + n * 0.08, drift * 0.7 + n * 0.3, 0.7 + n * 0.2];
  },
  canopy(u, v) {
    const c = cells(u, v, 10, 161);
    const n = fbm(u, v, { base: 8, octaves: 4, seed: 163 });
    const clump = 1 - Math.min(1, c.d1 * 1.6);
    return [0.78 + clump * 0.18 + (n - 0.5) * 0.14 + (c.id - 0.5) * 0.08, clump * 0.7 + n * 0.3, 0.95];
  },
  roof(u, v) {
    const rows = 8;
    const fv = (v * rows) % 1;
    const fu = (u * 8 + (Math.floor(v * rows) % 2) * 0.5) % 1;
    const curve = Math.sin(fu * Math.PI);
    const lip = fv > 0.86;
    const tile = hash2(Math.floor(u * 8), Math.floor(v * rows), 77);
    return [(0.78 + curve * 0.2) * (lip ? 0.72 : 1) * (0.9 + tile * 0.14), lip ? 0.1 : 0.3 + curve * 0.6, 0.8];
  },
};

/**
 * Albedo (grey, tinted by the material colour), bump and roughness maps for a surface kind.
 * @param {keyof typeof SURFACES} kind
 * @returns {{map:THREE.Texture, bumpMap:THREE.Texture, roughnessMap:THREE.Texture}}
 */
export function surfaceSet(kind, repeat = 1) {
  if (repeat !== 1) {
    const vkey = `surface-${kind}-x${repeat}`;
    if (cache.has(vkey)) return cache.get(vkey);
    const base = surfaceSet(kind);
    const variant = {};
    for (const slot of ['map', 'bumpMap', 'roughnessMap']) {
      variant[slot] = base[slot].clone();
      variant[slot].repeat.set(repeat, repeat);
    }
    base.variants.push(variant);
    cache.set(vkey, variant);
    return variant;
  }
  const key = `surface-${kind}`;
  if (cache.has(key)) return cache.get(key);
  const program = SURFACES[kind] || SURFACES.stone;
  /** Paints the three maps at `size`, yielding every few rows. */
  function* paintSet(size, set) {
    const make = () => {
      const c = makeCanvas(size);
      const ctx = c.getContext('2d');
      return { c, ctx, img: ctx.createImageData(size, size) };
    };
    const albedo = make();
    const height = make();
    const rough = make();
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const [a, h, r] = program(x / size, y / size);
        const i = (y * size + x) * 4;
        const ga = clamp255(a * 255);
        const gh = clamp255(h * 255);
        const gr = clamp255(r * 255);
        albedo.img.data[i] = albedo.img.data[i + 1] = albedo.img.data[i + 2] = ga;
        height.img.data[i] = height.img.data[i + 1] = height.img.data[i + 2] = gh;
        rough.img.data[i] = rough.img.data[i + 1] = rough.img.data[i + 2] = gr;
        albedo.img.data[i + 3] = height.img.data[i + 3] = rough.img.data[i + 3] = 255;
      }
      if (y % 8 === 7) yield;
    }
    for (const t of [albedo, height, rough]) t.ctx.putImageData(t.img, 0, 0);
    if (!set) return { map: canvasTexture(albedo.c), bumpMap: canvasTexture(height.c, { srgb: false }), roughnessMap: canvasTexture(rough.c, { srgb: false }), variants: [] };
    set.map.image = albedo.c;
    set.bumpMap.image = height.c;
    set.roughnessMap.image = rough.c;
    for (const t of [set, ...set.variants]) for (const slot of ['map', 'bumpMap', 'roughnessMap']) t[slot].needsUpdate = true;
    return set;
  }
  // A quick small set now, the full-size one in the background.
  const first = paintSet(96);
  let step = first.next();
  while (!step.done) step = first.next();
  const set = step.value;
  cache.set(key, set);
  if (quality.size > 96) queueJob(paintSet(quality.size, set));
  return set;
}

/** Normal map from a tileable height function h(u, v) in 0..1 (strength = slope scale). */
function normalCanvas(size, h, strength) {
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) heights[y * size + x] = h(x / size, y / size);
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const at = (x, y) => heights[(((y + size) % size) * size + ((x + size) % size))];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      img.data[i] = clamp255((-dx / len) * 127.5 + 127.5);
      img.data[i + 1] = clamp255((dy / len) * 127.5 + 127.5);
      img.data[i + 2] = clamp255((1 / len) * 127.5 + 127.5);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Scrolling ripple normals for every water surface (the world animates the offset). */
export const waterNormals = () => {
  if (cache.has('water-normals')) return cache.get('water-normals');
  const tex = canvasTexture(
    normalCanvas(
      256,
      (u, v) => {
        const a = fbm(u, v, { base: 6, octaves: 4, seed: 61 });
        const b = fbm(u + 0.37, v + 0.11, { base: 10, octaves: 3, seed: 67 });
        return a * 0.6 + b * 0.4;
      },
      9,
    ),
    { srgb: false, repeat: 3 },
  );
  cache.set('water-normals', tex);
  return tex;
};

/* ── Surfaces ───────────────────────────────────────────────────────────── */

/** Fine horizontal streaks for brushed brass (used as a roughness map). */
export const brushedMetal = () =>
  texture(
    'brushed',
    () =>
      paint(256, (u, v, x, y) => {
        const streak = valueNoise(u * 2, v * 180, 180, 7) * 0.6 + valueNoise(u * 6, v * 90, 90, 9) * 0.4;
        const g = 120 + streak * 90 + (hash2(x, y, 3) - 0.5) * 20;
        return [g, g, g];
      }),
    { srgb: false },
  );

/** Sandstone blocks with recessed mortar and grainy weathering. */
export const sandstoneBlocks = (tint = [214, 178, 122]) =>
  texture(`sandstone-${tint.join()}`, () =>
    paint(256, (u, v) => {
      const rows = 8;
      const row = Math.floor(v * rows);
      const cols = 4;
      const shift = row % 2 ? 0.5 / cols : 0;
      const cu = (u + shift) * cols;
      const fu = cu - Math.floor(cu);
      const fv = v * rows - row;
      const mortar = fu < 0.035 || fu > 0.965 || fv < 0.06 || fv > 0.94;
      const block = hash2(Math.floor(cu), row, 11);
      const grain = fbm(u, v, { base: 16, octaves: 3, seed: 5 });
      const k = mortar ? 0.7 : 0.86 + block * 0.18 + (grain - 0.5) * 0.25;
      return shade(tint, k);
    }),
  );

/** White chalk with horizontal flint striations (Cliffs of Dover, Twelve Apostles). */
export const chalkCliff = (tint = [236, 232, 220]) =>
  texture(`chalk-${tint.join()}`, () =>
    paint(256, (u, v) => {
      const band = Math.sin(v * 52 + fbm(u, v, { base: 4, seed: 21 }) * 7);
      const flint = band > 0.93 ? 0.6 : 1;
      const grit = fbm(u, v, { base: 12, octaves: 4, seed: 23 });
      const k = (0.84 + grit * 0.22) * flint;
      return shade(tint, k);
    }),
  );

/** Grey weathered stone with lichen blotches and hairline cracks. */
export const weatheredStone = (tint = [178, 172, 160]) =>
  texture(`stone-${tint.join()}`, () =>
    paint(256, (u, v) => {
      const n = fbm(u, v, { base: 6, octaves: 5, seed: 31 });
      const lichen = fbm(u, v, { base: 3, octaves: 3, seed: 37 }) > 0.62 ? 0.93 : 1;
      const crack = Math.abs(fbm(u, v, { base: 5, octaves: 3, seed: 41 }) - 0.5) < 0.008 ? 0.84 : 1;
      return shade(tint, (0.74 + n * 0.36) * lichen * crack);
    }),
  );

/** Generic ground textures for the biome ring (tinted per vertex). */
export const groundDetail = () =>
  texture(
    'ground',
    () =>
      paint(256, (u, v, x, y) => {
        const n = fbm(u, v, { base: 8, octaves: 5, seed: 51 });
        const speck = hash2(x, y, 53) > 0.985 ? 0.8 : 1;
        const g = clamp255((150 + n * 105) * speck);
        return [g, g, g];
      }),
    { repeat: 1 },
  );

/** Tileable ripples; the world scrolls its offset to animate water. */
export const waterRipples = () =>
  texture(
    'water',
    () =>
      paint(256, (u, v) => {
        const a = fbm(u, v, { base: 6, octaves: 4, seed: 61 });
        const b = fbm(u + 0.37, v + 0.11, { base: 10, octaves: 3, seed: 67 });
        const crest = Math.pow(Math.max(0, 1 - Math.abs(a - b) * 7), 3);
        const g = 150 + crest * 105;
        return [g, g, g];
      }),
    { srgb: false },
  );

/** Snow with soft blue shadows. */
export const snow = () =>
  texture('snow', () =>
    paint(128, (u, v) => {
      const n = fbm(u, v, { base: 6, octaves: 4, seed: 71 });
      return [clamp255(228 + n * 27), clamp255(234 + n * 21), 250];
    }),
  );

/** Terracotta roof tiles (Mediterranean roofs, Arequipa, Ponte Vecchio shops). */
export const roofTiles = (tint = [184, 86, 54]) =>
  texture(`roof-${tint.join()}`, () =>
    paint(128, (u, v) => {
      const rows = 8;
      const fv = (v * rows) % 1;
      const fu = (u * 8 + (Math.floor(v * rows) % 2) * 0.5) % 1;
      const curve = 0.78 + Math.sin(fu * Math.PI) * 0.22;
      const lip = fv > 0.86 ? 0.7 : 1;
      return shade(tint, curve * lip * (0.9 + hash2(Math.floor(u * 8), Math.floor(v * rows), 77) * 0.16));
    }),
  );

/**
 * Window grid for façades: dark glass by day; the same texture is the
 * emissive map whose intensity the night lights ramp up after dusk.
 */
export const windowGrid = (cols = 4, rows = 3, warm = [255, 196, 110]) =>
  texture(`windows-${cols}-${rows}-${warm.join()}`, () =>
    paint(128, (u, v, x, y) => {
      const fu = (u * cols) % 1;
      const fv = (v * rows) % 1;
      const pane = fu > 0.28 && fu < 0.72 && fv > 0.25 && fv < 0.78;
      if (!pane) return [0, 0, 0];
      const lit = hash2(Math.floor(u * cols), Math.floor(v * rows), 83) > 0.18;
      const flicker = 0.85 + hash2(x >> 3, y >> 3, 89) * 0.15;
      return lit ? shade(warm, flicker) : [20, 16, 10];
    }),
  );

/** Soft round sprite (glows, steam, clouds). */
export const softDot = () =>
  texture(
    'dot',
    () => {
      const c = makeCanvas(64);
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      return c;
    },
    { srgb: true },
  );

/*
 * Moon (Patch 2, recrafted in Patch 4B): 1024 × 512 equirectangular maps of
 * the near side, centred on u = 0.25 (the face the sky turns towards the
 * camera): the dark maria roughly where they really are (Procellarum,
 * Imbrium, Serenitatis, Tranquillitatis, Crisium …), fine regolith grain and
 * about 1,400 craters with a power-law size spread (many small, few large),
 * uniform over the sphere. Craters live mostly in the height map (soft bowls,
 * raised rims) so they read by their shading at the terminator, not as dark
 * spots; only fresh ones brighten their rims and ejecta, and only large old
 * ones have slightly darker flooded floors. Tycho, Copernicus, Kepler and
 * Aristarchus keep their bright rays.
 */
const MARIA = [
  [-57, 18, 30, 0.58], [-16, 33, 15, 0.6], [17, 28, 9, 0.6], [31, 8, 11, 0.6], [59, 17, 7, 0.58], [51, -8, 8, 0.64],
  [35, -15, 6, 0.64], [-17, -21, 9, 0.66], [-39, -24, 6, 0.64], [5, 56, 14, 0.7], [-28, 3, 10, 0.62], [12, 10, 6, 0.66],
];
const CRATER_MIN = 0.3;
const CRATER_MAX = 8;
const CRATER_SLOPE = 1.8;
const CRATERS = (() => {
  // [longitude, latitude, radius (degrees), rays, age (0 fresh … 1 worn)]
  const list = [
    [-11, -43, 2.8, 1, 0], // Tycho, rayed
    [-20, 10, 3.0, 0.6, 0.05], // Copernicus
    [-38, 8, 1.6, 0.6, 0.05], // Kepler
    [-47, 24, 1.2, 0.7, 0], // Aristarchus
  ];
  const tail = 1 - (CRATER_MIN / CRATER_MAX) ** CRATER_SLOPE;
  for (let i = 0; i < 1400; i += 1) {
    // Truncated Pareto: N(> r) falls off as r^-1.8 between the smallest and largest crater.
    const r = CRATER_MIN * (1 - hash2(i, 3, 91) * tail) ** (-1 / CRATER_SLOPE);
    const lat = (Math.asin(hash2(i, 2, 91) * 2 - 1) * 180) / Math.PI;
    list.push([hash2(i, 1, 91) * 360 - 180, lat, r, 0, hash2(i, 4, 91)]);
  }
  return list;
})();

function* paintMoon(W, set) {
  const H = W / 2;
  const albedo = new Float32Array(W * H);
  const height = new Float32Array(W * H);
  // Highlands, maria and fine regolith grain.
  for (let y = 0; y < H; y += 1) {
    const lat = 90 - ((y + 0.5) / H) * 180;
    const cl = Math.cos((lat * Math.PI) / 180);
    for (let x = 0; x < W; x += 1) {
      const u = x / W;
      const v = y / H;
      const lon = (u - 0.25) * 360;
      // Patch 4B: the maria's outlines are warped by noise into ragged, merging plains instead of discs.
      const wLon = lon + (fbm(u, v, { base: 10, octaves: 3, seed: 101 }) - 0.5) * 16;
      const wLat = lat + (fbm(u, v, { base: 10, octaves: 3, seed: 102 }) - 0.5) * 12;
      const ragged = (fbm(u, v, { base: 28, octaves: 2, seed: 103 }) - 0.5) * 0.45;
      let mare = 0;
      for (const [mx, my, r0] of MARIA) {
        const r = r0 * 1.15;
        const d = Math.hypot(((((wLon - mx + 540) % 360) - 180) * cl) / r, (wLat - my) / r) + ragged;
        if (d < 1.3) mare = Math.max(mare, 1 - THREE.MathUtils.smoothstep(d, 0.6, 1.25));
      }
      const n = fbm(u, v, { base: 8, octaves: 4, seed: 97 });
      const grain = fbm(u, v, { base: 48, octaves: 2, seed: 99 }) - 0.5;
      const i = y * W + x;
      albedo[i] = 0.8 + n * 0.14 - mare * 0.32 + (fbm(u, v, { base: 3, octaves: 2, seed: 98 }) - 0.5) * 0.1 + grain * 0.035;
      height[i] = 0.5 + (n - 0.5) * 0.22 + grain * 0.03 - mare * 0.1;
    }
    if (y % 6 === 5) yield;
  }
  // Craters: each touches only its own patch of pixels.
  const pxPerDeg = W / 360;
  let painted = 0;
  for (const [cx, cy, r, rays, age] of CRATERS) {
    const fresh = Math.max(0, 1 - age / 0.09);
    const reach = rays ? r * 14 : r * (fresh > 0 ? 2.6 : 1.5);
    // Shallower and softer with age; small craters a little shallower so they don't pepper the face.
    const depth = (0.2 - 0.12 * age) * Math.min(1, Math.sqrt(r / 1.6));
    const rim = (0.1 - 0.07 * age) * Math.min(1, Math.sqrt(r / 1.2));
    const flooded = r > 3 && age > 0.55 ? 0.07 * (age - 0.55) / 0.45 : 0;
    const y0 = Math.max(0, Math.floor(((90 - (cy + reach)) / 180) * H));
    const y1 = Math.min(H - 1, Math.ceil(((90 - (cy - reach)) / 180) * H));
    for (let y = y0; y <= y1; y += 1) {
      const lat = 90 - ((y + 0.5) / H) * 180;
      const cl = Math.max(0.05, Math.cos((lat * Math.PI) / 180));
      const span = Math.min(W / 2, Math.ceil((reach / cl) * pxPerDeg));
      const xc = Math.round((cx / 360 + 0.25) * W);
      for (let xx = xc - span; xx <= xc + span; xx += 1) {
        const x = ((xx % W) + W) % W;
        const lon = (x / W - 0.25) * 360;
        const dLon = (((lon - cx + 540) % 360) - 180) * cl;
        const d = Math.hypot(dLon, lat - cy) / r;
        if (d > reach / r) continue;
        const i = y * W + x;
        // A smooth bowl (zero slope at the centre and at the rim) …
        if (d < 1) {
          const t = 1 - d * d;
          height[i] -= t * t * depth;
          if (flooded) albedo[i] -= flooded * THREE.MathUtils.smoothstep(1 - d, 0.05, 0.35);
        }
        // … a raised rim that falls away outside it …
        const rd = (d - 1) / (d < 1 ? 0.12 : 0.28);
        height[i] += Math.exp(-rd * rd) * rim;
        // … and, for young craters, bright walls and a soft ejecta blanket.
        if (fresh > 0) {
          const e = (d - 0.8) / 0.85;
          albedo[i] += fresh * 0.08 * Math.exp(-e * e);
        }
        if (rays && d < 14) {
          const a = Math.atan2(lat - cy, dLon);
          const ray = Math.pow(Math.abs(Math.sin(a * 9 + hash2(Math.floor(a * 3 + 10), 4, 93) * 2)), 30);
          albedo[i] += ray * rays * 0.18 * (1 - d / 14);
        }
      }
    }
    painted += 1;
    if (painted % 24 === 0) yield;
  }
  const toCanvas = (field, k, blue = 1) => {
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(W, H);
    for (let i = 0; i < field.length; i += 1) {
      const g = clamp255(Math.max(0, Math.min(1, field[i])) * k);
      img.data[i * 4] = g;
      img.data[i * 4 + 1] = g;
      img.data[i * 4 + 2] = clamp255(g * blue);
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  };
  const albedoCanvas = toCanvas(albedo, 232, 1.02);
  const heightCanvas = toCanvas(height, 255);
  if (set) {
    set.map.image = albedoCanvas;
    set.bump.image = heightCanvas;
    set.map.needsUpdate = true;
    set.bump.needsUpdate = true;
    set.size = [W, H];
    return set;
  }
  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = quality.anisotropy;
  const bump = new THREE.CanvasTexture(heightCanvas);
  bump.anisotropy = quality.anisotropy;
  return { map, bump, size: [W, H] };
}

export const moonMaps = () => {
  if (cache.has('moon')) return cache.get('moon');
  const first = paintMoon(256);
  let step = first.next();
  while (!step.done) step = first.next();
  const set = step.value;
  cache.set('moon', set);
  queueJob(paintMoon(quality.size >= 512 ? 1024 : 512, set));
  return set;
};

/** Moon albedo alone (kept for callers of the Phase 4 name). */
export const moonAlbedo = () => moonMaps().map;
