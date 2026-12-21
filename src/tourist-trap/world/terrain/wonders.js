/* ============================================================================
   TOURIST TRAP — DEEP NATURAL WONDERS (Patch 3, Zone 3)
   The Matterhorn, Lake Louise, Fitz Roy, the Grand Canyon, Uluru, Half
   Dome and Kilimanjaro rise as smooth, high-resolution heightmap
   terrain far behind the board instead of stretched cones and stacked
   blocks. Each one:

   • lives on a grid that covers exactly its tile's Zone 3 interval (its own
     wedge plus any back-space a small-prop, airport or corner neighbour
     shares with it), inset by WEDGE_MARGIN, so it can never cross a wedge
     boundary; the shape itself falls to the ground well inside the grid;
   • is pushed as deep as its zone allows, where the widening wedge gives
     it the broadest base;
   • is scaled so its flanks run at realistic angles: the height is solved
     so the typical (75th percentile) flank slope is 33°, and the steepest
     stretches (95th percentile) stay under 38°. Half Dome's granite face
     and the Grand Canyon's cliffs between its benches stay sheer on
     purpose (that is what those landmarks are);
   • is shaded by slope and height in vertex colours: meadow and forest at
     the foot, bare rock on steep ground, snow above each mountain's snow
     line where the slope can hold it, strata bands in the Grand Canyon;
   • plants its own trees (cherries at Fuji, pines round Lake Louise …) on
     its flanks, inside its interval, never in the tile's line of sight.

   Patch 4B: each wonder solves its height for its own real slopes (the
   Matterhorn's horn faces about 40°, Kilimanjaro's shield 16°, Fitz Roy's
   granite 42°). Mt. Fuji moved to the Asian horizon (terrain/ground.js).
   ============================================================================ */

import * as THREE from 'three';
import { WEDGE_MARGIN, ZONES, dirOf, rayExit } from '../layout.js';
import { ground } from '../materials.js';
import { waterNormals } from '../textures.js';
import { fbm2, noise2, ridged, smoothstep } from './noise.js';

const TAN_TYPICAL = Math.tan(THREE.MathUtils.degToRad(33));
const TAN_MAX = Math.tan(THREE.MathUtils.degToRad(38));

const C = (hex) => new THREE.Color(hex);
const COL = {
  meadow: C('#7c9551'),
  savanna: C('#b5a05e'),
  moor: C('#7d6b4c'),
  forest: C('#34502f'),
  montane: C('#6b8546'),
  graniteDark: C('#70685e'),
  ash: C('#5c534e'),
  rock: C('#6d6963'),
  granite: C('#8b8174'),
  graniteLight: C('#bdb6aa'),
  varnish: C('#8a847b'),
  snow: C('#f1f4f7'),
  glacier: C('#d6e6ef'),
  red: C('#b24d26'),
  redDark: C('#8a391b'),
  redTop: C('#c56a3b'),
  kaibab: C('#d2bb8f'),
  tonto: C('#a39470'),
  strata: [C('#b5562f'), C('#d38c54'), C('#9d4a2b'), C('#c9a26b'), C('#a35f3a'), C('#e0b27a')],
  river: C('#3d7f7a'),
  pinyon: C('#767a49'),
};

/**
 * Shape recipes. Coordinates are normalised by the base half-width b:
 * u across the wedge, v radially (positive away from the board). `e` is how
 * much longer the footprint runs radially than across. `f(u, v)` returns
 * the normalised height (peak ≈ 1), `color` the vertex colour.
 */
const SHAPES = {
  matterhorn: {
    e: 1,
    // Patch 4B: a true pyramidal horn: four steep faces between sharp arêtes, the summit hooked
    // slightly towards the board, over shallower glacier-cut shoulders; faces run at about 40°.
    // Patch 5A: a narrow hooked horn grooved by couloirs on a broad massif, its four ridges
    // running down from the horn; snow only on the ledges and shoulders.
    slope: [50, 64],
    f(u0, v0) {
      const u = u0 * 1.15;
      const v = v0 * 1.15;
      const ru = (u + v) / Math.SQRT2;
      const rv = (v - u) / Math.SQRT2;
      const pyramid = (cu, cv, round) => {
        const sq = Math.max(Math.abs(ru - cu), Math.abs(rv - cv));
        return sq * (1 - round) + Math.hypot(ru - cu, rv - cv) * round;
      };
      // The horn: a narrow, steep pyramid whose summit leans out over the board-facing face.
      const d0 = pyramid(0.02, -0.02, 0.1) * 2.3;
      const lift = Math.max(0, 1 - d0) ** 2.2;
      const dh = pyramid(0.02 - 0.12 * lift, -0.02 - 0.2 * lift, 0.1) * 2.3;
      let horn = 0.74 * Math.max(0, 1 - dh) ** 1.05;
      // Couloirs groove the faces, sparing the arêtes.
      const arete = Math.min(Math.abs(Math.abs(ru - 0.02) - Math.abs(rv + 0.02)) * 6, 1);
      horn *= 1 - 0.06 * arete * ridged(u * 2.4, v * 2.4, 1, { octaves: 3, seed: 21 });
      // The broad massif and its four ridges (Hörnli, Zmutt, Lion, Furggen) running down from the horn.
      const dm = pyramid(0, 0, 0.45) * 1.08;
      const massif = dm < 1 ? 0.27 * (1 - dm) ** 1.5 : 0;
      const ridge = dm < 1 ? 0.32 * (1 - dm) ** 1.3 * Math.max(0, 1 - Math.min(Math.abs(u), Math.abs(v)) / 0.3) ** 1.4 : 0;
      const glacier = 0.26 * Math.max(0, 1 - Math.hypot(u - 0.36, v - 0.32) / 0.45) ** 1.5;
      const jag = 0.95 + 0.07 * fbm2(u * 3, v * 3, 1, { seed: 11 }) + 0.04 * (fbm2(u * 10, v * 10, 1, { seed: 12, octaves: 3 }) - 0.5);
      return Math.max(horn + Math.max(massif, ridge), glacier) * jag;
    },
    color(h, s, u, v, c) {
      c.copy(COL.meadow).lerp(COL.moor, smoothstep(h, 0.04, 0.1)).lerp(COL.granite, smoothstep(h, 0.08, 0.16));
      // Dark, warm gneiss on the faces; snow lies in streaks and patches on them and fills the
      // gentler shoulders, so the horn reads dark against the white ridges.
      c.lerp(COL.graniteDark, 0.75 * smoothstep(s, 0.3, 0.6)).lerp(COL.ash, 0.4 * fbm2(u * 6, v * 6, 1, { seed: 27 }) * smoothstep(s, 0.3, 0.6));
      const streak = smoothstep(fbm2(u * 16, v * 5, 1, { seed: 29, octaves: 3 }), 0.5, 0.66);
      const snow = smoothstep(h, 0.18, 0.32) * Math.max(1 - smoothstep(s, 0.14, 0.32), streak * (1 - smoothstep(s, 0.6, 0.85)) * 0.85);
      c.lerp(COL.snow, snow);
    },
    trees: { type: 'snowPine', count: 8, scale: 0.7 },
  },
  kilimanjaro: {
    e: 1.35,
    // A broad shield volcano: gentle flanks, the Kibo cone steeper near the top.
    // Patch 5A: a little steeper than the real 16° so it keeps its presence across the plain.
    slope: [21, 30],
    f(u, v) {
      const r = Math.hypot(u, v / this.e);
      // Patch 5A: rounded shoulders over long concave footslopes, Kibo's shallow crater on top.
      let kibo = 0;
      if (r < 1) kibo = 0.97 * (1 - r ** 1.6) ** 1.8 - 0.045 * (1 - smoothstep(r, 0.035, 0.085));
      const m = Math.hypot(u - 0.36, v - 0.5) / 0.3;
      const mawenzi = m < 1 ? 0.58 * (1 - m) ** 1.5 * (0.85 + 0.3 * fbm2(u * 6, v * 6, 1, { seed: 13 })) : 0;
      return Math.max(kibo, mawenzi);
    },
    color(h, s, u, v, c) {
      // Patch 5A: the real belts: savanna, a dark montane forest ring, heath and moorland,
      // grey alpine desert, and Kibo's summit ice fields (broad sheets, not speckles).
      const wob = (noise2(u * 3, v * 3, 5) - 0.5) * 0.08;
      c.copy(COL.savanna)
        .lerp(COL.montane, smoothstep(h + wob, 0.07, 0.13) * (1 - smoothstep(h + wob, 0.26, 0.34)))
        .lerp(COL.moor, smoothstep(h + wob, 0.3, 0.38))
        .lerp(COL.ash, smoothstep(h + wob, 0.55, 0.68));
      if (s > 0.45) c.lerp(COL.rock, 0.5);
      const r = Math.hypot(u, v / 1.35);
      const ice = smoothstep(h, 0.8, 0.84) * smoothstep(noise2(u * 5, v * 5, 7) + (0.16 - r) * 3, 0.3, 0.4) * (r < 0.06 ? 0.3 : 1);
      c.lerp(COL.snow, ice * (1 - smoothstep(s, 0.5, 0.8)));
    },
    trees: { type: 'acacia', count: 9, scale: 0.9 },
  },
  'lake-louise': {
    e: 1.1,
    slope: [34, 44],
    lake: { v: -1.55, rv: 0.48, ru: 0.62 },
    f(u, v) {
      const peak = (pu, pv, r, h) => {
        const d = Math.hypot(u - pu, (v - pv) / 1.1) / r;
        return d < 1 ? h * (1 - d) ** 1.35 : 0;
      };
      const ridge = Math.max(peak(-0.38, 0.1, 0.62, 0.86), peak(0.32, 0.18, 0.7, 1), peak(0, 0.45, 0.6, 0.7));
      const jag = 0.93 + 0.14 * fbm2(u * 3, v * 3, 1, { seed: 17 });
      return ridge * jag;
    },
    color(h, s, u, v, c) {
      c.copy(COL.forest).lerp(COL.rock, smoothstep(h, 0.16, 0.3));
      const glacier = Math.exp(-(((u - 0.05) / 0.25) ** 2)) * smoothstep(h, 0.12, 0.3);
      if (h > 0.45 || glacier > 0.4) c.lerp(h > 0.45 ? COL.snow : COL.glacier, Math.max(smoothstep(h, 0.45, 0.55), glacier) * (1 - smoothstep(s, 0.12, 0.24)));
    },
    trees: { type: 'pine', count: 16, scale: 0.75, nearLake: true },
  },
  'fitz-roy': {
    e: 1.2,
    // Granite spires are steep, but stay mountains, not needles.
    slope: [50, 66],
    f(u, v) {
      // Patch 5A: a row of sheer granite needles (Fitz Roy, Poincenot, the Saint-Exupéry
      // and Mermoz towers) on a glaciated massif, faceted like real granite, not cones.
      const spire = (pu, pv, r, h) => {
        const dx = u - pu;
        const dz = (v - pv) / 1.1;
        const facet = Math.max(Math.abs(dx * 0.92 + dz * 0.38), Math.abs(dz * 0.92 - dx * 0.38)) * 0.6 + Math.hypot(dx, dz) * 0.4;
        const d = facet / r;
        return d < 1 ? h * (1 - d) ** 0.85 : 0;
      };
      const r = Math.hypot(u, v / this.e);
      const massif = r < 1 ? 0.3 * (1 - r) ** 0.9 : 0;
      const jag = 0.88 + 0.24 * fbm2(u * 5, v * 5, 1, { seed: 19 });
      return Math.max(
        massif,
        spire(0, 0.1, 0.42, 1) * jag,
        spire(-0.36, 0.18, 0.26, 0.78) * jag,
        spire(-0.62, 0.3, 0.24, 0.62) * jag,
        spire(0.34, 0.16, 0.3, 0.84) * jag,
        spire(0.62, 0.28, 0.24, 0.6) * jag,
      );
    },
    color(h, s, u, v, c) {
      c.copy(COL.meadow).lerp(COL.moor, smoothstep(h, 0.05, 0.12)).lerp(COL.graniteDark, smoothstep(h, 0.1, 0.2));
      if (s > 0.4) c.lerp(COL.rock, smoothstep(s, 0.4, 0.7) * 0.5);
      // Glaciers on the massif's shelves and snow on the needles' ledges; the faces stay bare.
      if (h > 0.12) c.lerp(h < 0.32 ? COL.glacier : COL.snow, (1 - smoothstep(s, h < 0.32 ? 0.12 : 0.08, h < 0.32 ? 0.26 : 0.18)) * 0.95);
    },
    trees: { type: 'snowPine', count: 7, scale: 0.7 },
  },
  'grand-canyon': {
    e: 1.6,
    // Patch 5A: a broad tableland broken off in stepped cliffs, a winding main gorge with
    // side canyons and free-standing buttes ("temples"), the river deep at the bottom.
    // The depth is set directly: the cliffs between the benches are sheer.
    height: 11,
    f(u, v) {
      const r = Math.hypot(u, v / this.e) + 0.07 * (fbm2(u * 3, v * 3, 1, { seed: 27, octaves: 3 }) - 0.5);
      // The tableland's edge breaks off in two cliff steps.
      const top = r < 0.86 ? 1 : r < 1 ? 0.55 * (1 - smoothstep(r, 0.86, 0.9)) + 0.45 * (1 - smoothstep(r, 0.95, 1)) : 0;
      if (top <= 0) return 0;
      const xc = 0.2 * Math.sin(v * 2.1 + 0.6) + 0.07 * Math.sin(v * 5.3 + 1.1);
      const w = 0.36 + 0.05 * Math.sin(v * 3.1);
      let t = Math.max(0, 1 - Math.abs(u - xc) / w);
      // Side canyons running off the main gorge.
      for (const [pv, dir, len] of [[-0.9, 1, 0.55], [-0.2, -1, 0.6], [0.5, 1, 0.5], [1.1, -1, 0.5]]) {
        const x0 = 0.2 * Math.sin(pv * 2.1 + 0.6) + 0.07 * Math.sin(pv * 5.3 + 1.1);
        const along = (u - x0) * dir;
        if (along < 0 || along > len + w) continue;
        const cz = pv + along * 0.55;
        const d = Math.abs(v - cz) / (0.13 * (1 - (along / (len + w)) * 0.6));
        t = Math.max(t, Math.min(0.75, 1 - d) * (1 - smoothstep(along, len * 0.6, len + w)));
      }
      t = Math.max(0, Math.min(1, t));
      // Buttes standing inside the gorge keep the upper strata.
      for (const [pu, pv, br] of [[0.05, -0.55, 0.11], [-0.12, 0.35, 0.09], [0.28, 1.0, 0.1], [-0.05, -1.15, 0.08]]) {
        const bu = pu + 0.2 * Math.sin(pv * 2.1 + 0.6);
        const d = Math.hypot(u - bu, (v - pv) * 0.8) / br;
        if (d < 1) t = Math.min(t, 0.25 + 0.55 * smoothstep(d, 0.55, 1));
      }
      const q = t * 6;
      const terr = (Math.floor(q) + smoothstep(q - Math.floor(q), 0.45, 1)) / 6;
      return top * (1 - 0.9 * terr) * (0.985 + 0.015 * noise2(u * 12, v * 12, 23));
    },
    color(h, s, u, v, c) {
      const band = Math.floor(h * 11 + (noise2(u * 3, v * 3, 29) - 0.5) * 0.3);
      c.copy(COL.strata[((band % 6) + 6) % 6]);
      if (s < 0.14) c.lerp(h > 0.93 ? COL.kaibab : COL.tonto, 0.8);
      if (h > 0.93 && s < 0.2 && noise2(u * 22, v * 22, 31) > 0.58) c.lerp(COL.pinyon, 0.65);
      if (h < 0.14 && s < 0.2) c.lerp(COL.river, 0.85);
    },
    trees: null,
  },
  uluru: {
    e: 1.75,
    // Patch 5A: the walls rise steeply (often sheer), the top is a rounded, gullied dome.
    slope: [45, 62],
    f(u, v) {
      const r = Math.hypot(u, v / this.e);
      if (r >= 1) return 0;
      const gullies = 1 - 0.07 * smoothstep(noise2(u * 16, v * 2.5, 37), 0.55, 0.9);
      return (1 - r ** 2.4) ** 0.7 * gullies;
    },
    color(h, s, u, v, c) {
      c.copy(COL.red).lerp(COL.redDark, smoothstep(noise2(u * 16, v * 2.5, 37), 0.55, 0.9)).lerp(COL.redTop, smoothstep(h, 0.85, 1) * (1 - s));
    },
    trees: { type: 'bush', count: 14, scale: 1.4 },
  },
  yosemite: {
    e: 1.3,
    sheer: true,
    height: 17,
    // Patch 5A: Yosemite Valley: Half Dome's sliced granite dome at the head of the valley,
    // El Capitan's sheer wall on the left flank, the forested valley floor between, and
    // the High Sierra ridges behind.
    f(u, v) {
      // Half Dome: a dome cut clean through, its face looking down the valley (towards the board).
      const hu = u - 0.28;
      const hv = v - 0.18;
      const dd = Math.hypot(hu, hv / 1.15) / 0.5;
      let dome = dd < 1 ? Math.sqrt(1 - dd * dd) ** 1.15 : 0;
      dome *= smoothstep(hv * 0.9 - hu * 0.45, -0.1, -0.03);
      // El Capitan: a long granite block with its sheer face towards the valley.
      const across = smoothstep(u, -1, -0.8) * (1 - smoothstep(u, -0.46, -0.4));
      const along = 1 - smoothstep(Math.abs(v + 0.2), 0.32, 0.5);
      const cap = 0.7 * across * along * (0.94 + 0.06 * Math.sqrt(Math.max(0, 1 - Math.abs(v + 0.2) / 0.5)));
      // The valley walls and the Sierra crest behind.
      const r = Math.hypot(u, v / this.e);
      const walls = r < 1 ? 0.2 * smoothstep(Math.abs(u - 0.05 * v), 0.4, 0.95) * (1 - r) : 0;
      const rest = Math.hypot(u + 0.2, (v - 0.9) / 1.3) / 0.7;
      const crest = rest < 1 ? 0.5 * (1 - rest) ** 1.4 * (0.9 + 0.2 * fbm2(u * 4, v * 4, 1, { seed: 43 })) : 0;
      const floor = r < 1 ? 0.035 * (1 - r) : 0;
      return Math.max(dome, cap, walls, crest, floor);
    },
    color(h, s, u, v, c) {
      c.copy(COL.forest).lerp(COL.graniteLight, smoothstep(h, 0.1, 0.22) * smoothstep(s, 0.05, 0.25));
      if (h > 0.12 && s < 0.12) c.lerp(COL.forest, 0.55);
      if (s > 0.7) c.lerp(COL.varnish, smoothstep(noise2(u * 24, h * 9, 41), 0.35, 0.75));
    },
    trees: { type: 'pine', count: 14, scale: 0.75 },
  },
};

let lakeMat = null;
function lakeMaterial() {
  if (!lakeMat) {
    lakeMat = new THREE.MeshStandardMaterial({ color: 0x2ec4c9, roughness: 0.1, metalness: 0.1, normalMap: waterNormals(), normalScale: new THREE.Vector2(0.4, 0.4), transparent: true, opacity: 0.92, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
  return lakeMat;
}

export const isWonder = (id) => Boolean(SHAPES[id]);

/**
 * Builds one natural wonder on its tile's Zone 3 interval.
 * @param {object} engineTile
 * @param {object} tile layout tile
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 * @param {(x:number, z:number)=>number} groundAt
 * @returns {{group:THREE.Group, site:object}}
 */
export function buildWonder(engineTile, tile, layout, groundAt, room = {}) {
  const shape = SHAPES[engineTile.landmarkId];
  // Patch 5A: a wider interval and a deeper zone (landmarks.js hands them in) so the
  // mountains reach their real-world-scale heights at real slopes.
  const iv = room.iv ?? tile.site.deep;
  const c = dirOf(iv.mid);
  const t = { x: c.z, z: -c.x };
  const edge = rayExit(layout.outer, c.x, c.z);
  const tanH = Math.tan(iv.half);
  const inset = WEDGE_MARGIN / Math.cos(iv.half);
  const lateral = (rho) => Math.max(0, rho * tanH - inset);
  const rhoFront = edge + (room.front ?? ZONES.deepFront);
  const rhoBack = edge + (room.back ?? ZONES.deepBack);
  const e = shape.e;
  // As deep as the zone allows: the base half-width b fills the interval at the centre radius.
  let c0 = (rhoBack - 1.5 + 0.96 * e * inset) / (1 + 0.96 * e * tanH);
  let b = lateral(c0) * 0.96;
  // Patch 5A: the wedge narrows towards the board, so the front of an elongated footprint
  // was clipped into cliffs (mesas and slabs). Shrink until the whole outline fits, keeping
  // it as deep as it goes.
  for (let n = 0; n < 60; n += 1) {
    let fits = true;
    for (let q = -1; q <= 1.0001; q += 0.1) {
      const half = b * Math.sqrt(Math.max(0, 1 - q * q)) * 1.08;
      if (lateral(c0 + q * e * b) - 1.8 < half) {
        fits = false;
        break;
      }
    }
    if (fits) break;
    b *= 0.97;
    c0 = rhoBack - 1.5 - e * b;
  }
  const foot = c0 - e * b - (shape.lake ? 1.2 * b : 0);

  // Rows: coarse across the foothills, fine across the wonder itself.
  const rows = [];
  for (let rho = rhoFront; rho < foot - 2; rho += 2.5) rows.push(rho);
  const fine = Math.max(0.3, (rhoBack - foot) / 150);
  for (let rho = Math.max(rhoFront, foot - 2); rho <= rhoBack + 1e-6; rho += fine) rows.push(rho);
  const cols = 72;
  const nr = rows.length;
  const raw = new Float32Array(nr * (cols + 1));
  // Patch 5A: the foothills in absolute units, so they never carry the wonder's colours.
  const hill = new Float32Array(nr * (cols + 1));
  const xs = new Float32Array(nr * (cols + 1));
  for (let i = 0; i < nr; i += 1) {
    const rho = rows[i];
    const L = lateral(rho);
    for (let j = 0; j <= cols; j += 1) {
      const x = -L + (2 * L * j) / cols;
      const u = x / b;
      const v = (rho - c0) / b;
      const f = shape.f(u, v);
      const edgeFade = smoothstep(L - Math.abs(x), 0, 1.6) * smoothstep(rho - rhoFront, 0, 3) * smoothstep(rhoBack - rho, 0, 2);
      raw[i * (cols + 1) + j] = f * edgeFade;
      // Gentle foothills round the wonder's foot, fading out at every edge of the grid.
      const near = smoothstep(f, 0, 0.04) + (1 - smoothstep(Math.hypot(u, v / e), 1, 1.6));
      hill[i * (cols + 1) + j] = 1.4 * Math.min(1, near) * (fbm2(x, rho, 9, { seed: 47, octaves: 2 }) - 0.3) * edgeFade * smoothstep(rho, rhoFront + 4, foot);
      xs[i * (cols + 1) + j] = x;
    }
  }

  // Solve the height so the flanks run at real-world angles.
  const grads = [];
  for (let i = 1; i < nr - 1; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const k = i * (cols + 1) + j;
      if (raw[k] < 0.06) continue;
      const dx = (raw[k + 1] - raw[k - 1]) / (xs[k + 1] - xs[k - 1] || 1);
      const dz = (raw[k + cols + 1] - raw[k - cols - 1]) / (rows[i + 1] - rows[i - 1] || 1);
      const g = Math.hypot(dx, dz);
      if (g > (shape.slopeFloor ?? 0.01)) grads.push(g);
    }
  }
  grads.sort((a, b2) => a - b2);
  const pct = (p) => grads[Math.min(grads.length - 1, Math.floor(grads.length * p))] || 1;
  // Patch 4B: each wonder's own natural slopes (typical / steepest), default 33° / 38°.
  const tanTypical = shape.slope ? Math.tan(THREE.MathUtils.degToRad(shape.slope[0])) : TAN_TYPICAL;
  const tanMax = shape.slope ? Math.tan(THREE.MathUtils.degToRad(shape.slope[1])) : TAN_MAX;
  let H = shape.height ?? tanTypical / pct(0.75);
  if (!shape.sheer && !shape.height) H = Math.min(H, tanMax / pct(0.95));
  if (room.maxHeight) H = Math.min(H, room.maxHeight);

  const positions = new Float32Array(nr * (cols + 1) * 3);
  const uvs = new Float32Array(nr * (cols + 1) * 2);
  let peak = { y: -Infinity, x: 0, z: 0 };
  for (let i = 0; i < nr; i += 1) {
    for (let j = 0; j <= cols; j += 1) {
      const k = i * (cols + 1) + j;
      const x = xs[k];
      const wx = c.x * rows[i] + t.x * x;
      const wz = c.z * rows[i] + t.z * x;
      const y = groundAt(wx, wz) - 0.06 + raw[k] * H + hill[k];
      positions.set([wx, y, wz], k * 3);
      uvs.set([wx / 6, wz / 6], k * 2);
      if (y > peak.y) peak = { y, x: wx, z: wz };
    }
  }
  const index = [];
  for (let i = 0; i < nr - 1; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      const a = i * (cols + 1) + j;
      const b2 = a + 1;
      const a2 = a + cols + 1;
      const b3 = a2 + 1;
      // Patch 5A: no grid where the wonder lies flat under the ground: the land shows there,
      // so the wonder never reads as a coloured slab with straight edges.
      const up = (q) => raw[q] * H + hill[q] > 0.1;
      if (!up(a) && !up(b2) && !up(a2) && !up(b3)) continue;
      index.push(a, a2, b2, b2, a2, b3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Face up whichever way the grid winds.
  if (geo.attributes.normal.getY(Math.floor(geo.attributes.normal.count / 2)) < 0) {
    for (let q = 0; q < index.length; q += 3) [index[q + 1], index[q + 2]] = [index[q + 2], index[q + 1]];
    geo.setIndex(index);
    geo.computeVertexNormals();
  }
  const normals = geo.attributes.normal;
  const colors = new Float32Array(nr * (cols + 1) * 3);
  const col = new THREE.Color();
  const land = new THREE.Color();
  for (let i = 0; i < nr; i += 1) {
    for (let j = 0; j <= cols; j += 1) {
      const k = i * (cols + 1) + j;
      const slope = 1 - normals.getY(k);
      const h = raw[k];
      shape.color(h, slope, xs[k] / b, (rows[i] - c0) / b, col);
      const m = 0.92 + (noise2(xs[k] / 1.7, rows[i] / 1.7, 53) - 0.5) * 0.16;
      col.multiplyScalar(m);
      // Patch 5A: the wonder's own colours rise out of the surrounding land's colour.
      if (room.colorAt) {
        room.colorAt(positions[k * 3], positions[k * 3 + 2], positions[k * 3 + 1], slope, land);
        col.copy(land.lerp(col, smoothstep(h * H, 0.25, shape.blend ?? 2.5)));
      }
      colors.set([col.r, col.g, col.b], k * 3);
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const group = new THREE.Group();
  group.name = `wonder-${engineTile.landmarkId}`;
  const mesh = new THREE.Mesh(geo, ground());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.wonder = true;
  group.add(mesh);

  const at = (u, v) => {
    const x = u * b;
    const rho = c0 + v * b;
    return { x: c.x * rho + t.x * x, z: c.z * rho + t.z * x, rho, lateral: x };
  };

  if (shape.lake) {
    // A glacier-fed lake in front of the peaks: a flat water ellipse inside the interval.
    const { v, rv, ru } = shape.lake;
    const centre = at(0, v);
    const half = Math.min(ru * b, lateral(centre.rho - rv * b) - 0.8);
    const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), lakeMaterial());
    lake.scale.set(half, 1, rv * b);
    lake.rotation.y = Math.atan2(c.x, c.z);
    lake.position.set(centre.x, groundAt(centre.x, centre.z) + 0.05, centre.z);
    lake.receiveShadow = true;
    lake.userData.noShadowCast = true;
    group.add(lake);
  }

  // The wonder's own trees: on its flanks, inside the interval, clear of the view from the tile.
  const trees = [];
  if (shape.trees) {
    let seed = engineTile.landmarkId.length * 977 + tile.index * 31;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const { type, count, scale, nearLake } = shape.trees;
    for (let n = 0, tries = 0; n < count && tries < count * 20; tries += 1) {
      const side = rand() < 0.5 ? -1 : 1;
      const v = nearLake ? shape.lake.v + (rand() - 0.5) * shape.lake.rv * 2.6 : -e * (0.9 + rand() * 0.9);
      const rho = c0 + v * b;
      const L = lateral(rho) - 1.4;
      if (L < 1.5) continue;
      const lat = side * L * (0.5 + rand() * 0.5);
      if (nearLake && Math.hypot(lat / Math.min(shape.lake.ru * b, L), (v - shape.lake.v) / shape.lake.rv) < 1.1) continue;
      const x = c.x * rho + t.x * lat;
      const z = c.z * rho + t.z * lat;
      trees.push({ type, x, z, s: scale * (0.8 + rand() * 0.45), ry: rand() * Math.PI * 2 });
      n += 1;
    }
  }

  const anchor = new THREE.Vector3(peak.x, 0, peak.z);
  return {
    group,
    site: {
      anchor,
      radius: b * e,
      height: peak.y,
      front: foot,
      back: rhoBack,
      iv,
      maxRadius: b,
      trees,
      slopes: { typical: THREE.MathUtils.radToDeg(Math.atan(pct(0.75) * H)), steep: THREE.MathUtils.radToDeg(Math.atan(pct(0.95) * H)) },
    },
  };
}

export function disposeWonders() {
  lakeMat?.dispose();
  lakeMat = null;
}
