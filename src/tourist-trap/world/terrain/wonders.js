/* ============================================================================
   TOURIST TRAP — DEEP NATURAL WONDERS (Patch 3, Zone 3)
   Mt. Fuji, the Matterhorn, Lake Louise, Fitz Roy, the Grand Canyon, Uluru,
   Half Dome and Kilimanjaro rise as smooth, high-resolution heightmap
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
   ============================================================================ */

import * as THREE from 'three';
import { WEDGE_MARGIN, ZONES, dirOf, rayExit } from '../layout.js';
import { ground } from '../materials.js';
import { waterNormals } from '../textures.js';
import { fbm2, noise2, smoothstep } from './noise.js';

const TAN_TYPICAL = Math.tan(THREE.MathUtils.degToRad(33));
const TAN_MAX = Math.tan(THREE.MathUtils.degToRad(38));

const C = (hex) => new THREE.Color(hex);
const COL = {
  meadow: C('#7c9551'),
  savanna: C('#b5a05e'),
  moor: C('#7d6b4c'),
  forest: C('#34502f'),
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
  'mt-fuji': {
    e: 1.12,
    snowAt: 0.58,
    f(u, v) {
      const r = Math.hypot(u, v / this.e);
      if (r >= 1) return 0;
      const a = Math.atan2(v, u);
      const gullies = 1 + 0.07 * Math.sin(a * 17 + fbm2(u * 4, v * 4, 1.3, { seed: 3 }) * 4) * r * (1 - r) * 3;
      return Math.max(0, ((1 - r) ** 1.75) * gullies - 0.045 * Math.exp(-((r / 0.07) ** 2)));
    },
    color(h, s, u, v, c) {
      c.copy(COL.meadow).lerp(COL.forest, smoothstep(h, 0.04, 0.14)).lerp(COL.ash, smoothstep(h, 0.3, 0.42));
      const line = this.snowAt + (noise2(u * 9, v * 9, 7) - 0.5) * 0.12;
      if (h > line) c.lerp(COL.snow, smoothstep(h, line, line + 0.05));
    },
    trees: { type: 'cherry', count: 10, scale: 0.8 },
  },
  matterhorn: {
    e: 1,
    f(u, v) {
      const ru = (u + v) / Math.SQRT2;
      const rv = (v - u) / Math.SQRT2;
      const d = Math.max(Math.abs(ru - 0.05), Math.abs(rv + 0.03)) * 1.3;
      if (d >= 1) return 0;
      const jag = 0.92 + 0.16 * fbm2(u * 3, v * 3, 1, { seed: 11 });
      const shoulder = 0.22 * Math.max(0, 1 - Math.hypot(u - 0.35, v - 0.25) / 0.5) ** 1.5;
      return Math.max((1 - d) ** 1.2 * jag, shoulder);
    },
    color(h, s, u, v, c) {
      c.copy(COL.meadow).lerp(COL.rock, smoothstep(h, 0.06, 0.18));
      if (h > 0.3) c.lerp(COL.snow, smoothstep(h, 0.3, 0.4) * (1 - smoothstep(s, 0.55, 0.9)));
    },
    trees: { type: 'snowPine', count: 8, scale: 0.7 },
  },
  kilimanjaro: {
    e: 1.35,
    f(u, v) {
      const r = Math.hypot(u, v / this.e);
      let kibo = 0;
      if (r < 1) kibo = r < 0.22 ? 0.96 - 0.04 * (r / 0.22) ** 2 : 0.92 * ((1 - (r - 0.22) / 0.78) ** 1.3) + 0.04 * (1 - smoothstep(r, 0.22, 0.4));
      const m = Math.hypot(u - 0.36, v - 0.5) / 0.3;
      const mawenzi = m < 1 ? 0.58 * (1 - m) ** 1.5 * (0.85 + 0.3 * fbm2(u * 6, v * 6, 1, { seed: 13 })) : 0;
      return Math.max(kibo, mawenzi);
    },
    color(h, s, u, v, c) {
      c.copy(COL.savanna).lerp(COL.moor, smoothstep(h, 0.12, 0.35)).lerp(COL.rock, smoothstep(h, 0.5, 0.75));
      if (h > 0.86 && noise2(u * 14, v * 14, 5) > 0.35) c.lerp(COL.snow, smoothstep(h, 0.86, 0.9));
    },
    trees: { type: 'acacia', count: 9, scale: 0.9 },
  },
  'lake-louise': {
    e: 1.1,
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
      if (h > 0.45 || glacier > 0.4) c.lerp(h > 0.45 ? COL.snow : COL.glacier, Math.max(smoothstep(h, 0.45, 0.55), glacier) * (1 - smoothstep(s, 0.6, 0.95)));
    },
    trees: { type: 'pine', count: 16, scale: 0.75, nearLake: true },
  },
  'fitz-roy': {
    e: 1.2,
    f(u, v) {
      const spire = (pu, pv, r, h) => {
        const d = Math.hypot(u - pu, (v - pv) / 1.1) / r;
        return d < 1 ? h * (1 - d) ** 1.15 : 0;
      };
      const r = Math.hypot(u, v / this.e);
      const massif = r < 1 ? 0.32 * (1 - r) ** 0.9 : 0;
      const jag = 0.9 + 0.2 * fbm2(u * 4, v * 4, 1, { seed: 19 });
      return Math.max(massif, spire(0, 0.08, 0.62, 1) * jag, spire(-0.5, 0.25, 0.4, 0.72) * jag, spire(0.47, 0.2, 0.42, 0.78) * jag, spire(0.2, -0.12, 0.36, 0.6) * jag);
    },
    color(h, s, u, v, c) {
      c.copy(COL.meadow).lerp(COL.granite, smoothstep(h, 0.08, 0.2));
      if (h > 0.14 && h < 0.62) c.lerp(COL.snow, (1 - smoothstep(s, 0.35, 0.6)) * 0.95);
      if (h > 0.85) c.lerp(COL.snow, smoothstep(h, 0.85, 0.95) * 0.8);
    },
    trees: { type: 'snowPine', count: 7, scale: 0.7 },
  },
  'grand-canyon': {
    e: 1.6,
    slopeFloor: 0.08,
    // Canyon walls are cliffs between benches: the typical slope sets the height, the cliffs may be steeper.
    sheer: true,
    f(u, v) {
      const r = Math.hypot(u, v / this.e);
      const plateau = 1 - smoothstep(r, 0.78, 1);
      if (plateau <= 0) return 0;
      const xc = 0.26 * Math.sin(v * 1.9 + 0.6);
      const t = Math.max(0, 1 - Math.abs(u - xc) / 0.56);
      const q = t * 5;
      const terr = (Math.floor(q) + smoothstep(q - Math.floor(q), 0.35, 1)) / 5;
      const rim = 0.985 + 0.015 * noise2(u * 12, v * 12, 23);
      return plateau * rim * (1 - 0.84 * terr);
    },
    color(h, s, u, v, c) {
      const band = Math.floor(h * 13 + noise2(u * 5, v * 5, 29) * 0.6);
      c.copy(COL.strata[((band % 6) + 6) % 6]);
      if (h > 0.95 && s < 0.25) c.copy(COL.kaibab).lerp(COL.pinyon, noise2(u * 20, v * 20, 31) > 0.6 ? 0.6 : 0);
      if (h < 0.19 && s < 0.2) c.lerp(COL.river, 0.85);
    },
    trees: null,
  },
  uluru: {
    e: 1.75,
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
    f(u, v) {
      const r = Math.hypot(u, v / this.e);
      let dome = r < 1 ? Math.sqrt(1 - r * r) ** 1.35 : 0;
      // The sheer face looks towards the board: the front of the dome is cut away.
      const cut = smoothstep(v + 0.12 * u, -0.2, -0.06);
      const talus = r < 1 ? 0.16 * (1 - r) : 0;
      dome = Math.max(dome * cut, talus);
      const rest = Math.hypot(u + 0.32, (v - 0.85) / 1.2) / 0.62;
      return Math.max(dome, rest < 1 ? 0.55 * (1 - rest) ** 1.5 : 0);
    },
    color(h, s, u, v, c) {
      c.copy(COL.forest).lerp(COL.graniteLight, smoothstep(h, 0.1, 0.22));
      if (s > 0.8) c.lerp(COL.varnish, smoothstep(noise2(u * 24, h * 9, 41), 0.4, 0.8));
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
export function buildWonder(engineTile, tile, layout, groundAt) {
  const shape = SHAPES[engineTile.landmarkId];
  const iv = tile.site.deep;
  const c = dirOf(iv.mid);
  const t = { x: c.z, z: -c.x };
  const edge = rayExit(layout.outer, c.x, c.z);
  const tanH = Math.tan(iv.half);
  const inset = WEDGE_MARGIN / Math.cos(iv.half);
  const lateral = (rho) => Math.max(0, rho * tanH - inset);
  const rhoFront = edge + ZONES.deepFront;
  const rhoBack = edge + ZONES.deepBack;
  const e = shape.e;
  // As deep as the zone allows: the base half-width b fills the interval at the centre radius.
  const c0 = (rhoBack - 1.5 + 0.96 * e * inset) / (1 + 0.96 * e * tanH);
  const b = lateral(c0) * 0.96;
  const foot = c0 - e * b - (shape.lake ? 1.2 * b : 0);

  // Rows: coarse across the foothills, fine across the wonder itself.
  const rows = [];
  for (let rho = rhoFront; rho < foot - 2; rho += 2.5) rows.push(rho);
  const fine = Math.max(0.3, (rhoBack - foot) / 150);
  for (let rho = Math.max(rhoFront, foot - 2); rho <= rhoBack + 1e-6; rho += fine) rows.push(rho);
  const cols = 72;
  const nr = rows.length;
  const raw = new Float32Array(nr * (cols + 1));
  const xs = new Float32Array(nr * (cols + 1));
  for (let i = 0; i < nr; i += 1) {
    const rho = rows[i];
    const L = lateral(rho);
    for (let j = 0; j <= cols; j += 1) {
      const x = -L + (2 * L * j) / cols;
      const u = x / b;
      const v = (rho - c0) / b;
      let f = shape.f(u, v);
      // Gentle foothills in front, fading out at every edge of the grid (the wedge stays clean).
      f += 0.05 * smoothstep(rho, rhoFront + 4, foot) * fbm2(x, rho, 9, { seed: 47, octaves: 2 });
      const edgeFade = smoothstep(L - Math.abs(x), 0, 1.6) * smoothstep(rho - rhoFront, 0, 3) * smoothstep(rhoBack - rho, 0, 2);
      raw[i * (cols + 1) + j] = f * edgeFade;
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
  let H = TAN_TYPICAL / pct(0.75);
  if (!shape.sheer) H = Math.min(H, TAN_MAX / pct(0.95));

  const positions = new Float32Array(nr * (cols + 1) * 3);
  const uvs = new Float32Array(nr * (cols + 1) * 2);
  let peak = { y: -Infinity, x: 0, z: 0 };
  for (let i = 0; i < nr; i += 1) {
    for (let j = 0; j <= cols; j += 1) {
      const k = i * (cols + 1) + j;
      const x = xs[k];
      const wx = c.x * rows[i] + t.x * x;
      const wz = c.z * rows[i] + t.z * x;
      const y = groundAt(wx, wz) - 0.06 + raw[k] * H;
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
  for (let i = 0; i < nr; i += 1) {
    for (let j = 0; j <= cols; j += 1) {
      const k = i * (cols + 1) + j;
      const slope = 1 - normals.getY(k);
      const h = raw[k];
      shape.color(h, slope, xs[k] / b, (rows[i] - c0) / b, col);
      const m = 0.92 + (noise2(xs[k] / 1.7, rows[i] / 1.7, 53) - 0.5) * 0.16;
      colors.set([col.r * m, col.g * m, col.b * m], k * 3);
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
