/* ============================================================================
   TOURIST TRAP — ORGANIC TREES (Patch 2)
   Multi-layered foliage instead of stacked cones: palms with curved trunks
   and arching, notched fronds; broadleaf trees with lumpy multi-tier
   canopies; irregular drooping pines; columnar cypresses; cherry trees in
   blossom; flat-topped acacias; silvery olives; bushes and dead camelthorns.
   Every tree is one merged geometry with vertex colours that carry subtle
   colour variation and a baked-in shade (lighter on top, darker underneath),
   so a whole forest is one instanced draw per species.

   Heights are in metres of the tree itself; callers scale them (horizon
   trees are big, park trees tiny, a landmark's own trees to its monument).
   All noise is seeded: every browser grows the same forest.
   ============================================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const tmp = new THREE.Color();

/**
 * Finishes a part: non-indexed, vertex colours with shade and jitter, no uvs.
 * @param {THREE.BufferGeometry} geo
 * @param {number|number[]} hex one colour, or several to pick from per vertex patch
 */
function part(geo, hex, { ao = 0.38, jitter = 0.06, seed = 1, displace = 0 } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  const rand = rng(seed);
  const pos = g.attributes.position;
  if (displace > 0) {
    // Lumpy surface: push vertices along a smooth pseudo-noise of their position.
    const c = new THREE.Vector3();
    g.computeBoundingBox();
    g.boundingBox.getCenter(c);
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n = Math.sin(x * 7.1 + seed) * Math.sin(y * 6.3 + seed * 0.7) * Math.sin(z * 5.7 + seed * 1.3);
      const dx = x - c.x;
      const dy = y - c.y;
      const dz = z - c.z;
      const len = Math.hypot(dx, dy, dz) || 1;
      const k = 1 + n * displace;
      pos.setXYZ(i, c.x + (dx / len) * len * k, c.y + (dy / len) * len * k, c.z + (dz / len) * len * k);
    }
  }
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const palette = Array.isArray(hex) ? hex : [hex];
  for (let i = 0; i < pos.count; i += 3) {
    tmp.set(palette[Math.floor(rand() * palette.length)]);
    const j = 1 + (rand() - 0.5) * jitter * 2;
    for (let v = 0; v < 3; v += 1) {
      const shade = 1 - ao + ao * (nrm.getY(i + v) * 0.5 + 0.5);
      colors[(i + v) * 3] = tmp.r * shade * j;
      colors[(i + v) * 3 + 1] = tmp.g * shade * j;
      colors[(i + v) * 3 + 2] = tmp.b * shade * j;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

/** A tapered tube along points [[x, y, z], …] (trunks, branches). */
function limb(points, r0, r1, radial = 6) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, Math.max(4, points.length * 3), 1, radial, false);
  // Taper: scale each ring towards the curve by its position along the tube.
  const pos = geo.attributes.position;
  const rings = Math.max(4, points.length * 3) + 1;
  const per = radial + 1;
  for (let ring = 0; ring < rings; ring += 1) {
    const t = ring / (rings - 1);
    const centre = curve.getPointAt(t);
    const r = r0 + (r1 - r0) * t;
    for (let k = 0; k < per; k += 1) {
      const i = ring * per + k;
      if (i >= pos.count) break;
      pos.setXYZ(i, centre.x + (pos.getX(i) - centre.x) * r, centre.y + (pos.getY(i) - centre.y) * r, centre.z + (pos.getZ(i) - centre.z) * r);
    }
  }
  return geo;
}

/** A lumpy canopy blob. */
const blob = (r, x, y, z, sy = 0.8, detail = 1) => new THREE.IcosahedronGeometry(r, detail).scale(1, sy, 1).translate(x, y, z);

/** One arching palm frond: a notched ribbon that rises from the crown and droops. */
function frond(length, width, angle, lift, seed) {
  const rand = rng(seed);
  const segs = 9;
  const pos = [];
  const droop = 0.9 + rand() * 0.5;
  const dir = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  const pts = [];
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const along = t * length;
    const y = lift * t * 1.2 - droop * length * t * t;
    pts.push(new THREE.Vector3(dir.x * along, y, dir.z * along));
  }
  for (let i = 0; i < segs; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const w0 = width * Math.sin(Math.PI * Math.min(1, t0 * 1.15 + 0.05));
    const w1 = width * Math.sin(Math.PI * Math.min(1, t1 * 1.15 + 0.05));
    // Leaflets: the outer edge zig-zags, and the two halves fold up into a shallow V.
    const notch = i % 2 ? 0.55 : 1;
    const fold = 0.25;
    for (const s of [-1, 1]) {
      const ao = a.clone();
      const bo = b.clone();
      const ae = a.clone().addScaledVector(side, s * w0 * notch).add(new THREE.Vector3(0, w0 * fold, 0));
      const be = b.clone().addScaledVector(side, s * w1).add(new THREE.Vector3(0, w1 * fold, 0));
      if (s < 0) pos.push(ao.x, ao.y, ao.z, ae.x, ae.y, ae.z, bo.x, bo.y, bo.z, bo.x, bo.y, bo.z, ae.x, ae.y, ae.z, be.x, be.y, be.z);
      else pos.push(ao.x, ao.y, ao.z, bo.x, bo.y, bo.z, ae.x, ae.y, ae.z, bo.x, bo.y, bo.z, be.x, be.y, be.z, ae.x, ae.y, ae.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** Irregular conifer tier: a cone whose skirt is jagged and droops. */
function tier(r, h, y, seed, seg = 9) {
  const g = new THREE.ConeGeometry(r, h, seg, 2, true);
  const rand = rng(seed);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const py = pos.getY(i);
    if (py < -h / 2 + 0.01) {
      const k = 0.8 + rand() * 0.45;
      pos.setXYZ(i, pos.getX(i) * k, py - rand() * h * 0.18, pos.getZ(i) * k);
    }
  }
  g.translate(0, y + h / 2, 0);
  return g;
}

const BUILDERS = {
  palm(seed) {
    const rand = rng(seed);
    const lean = 0.35 + rand() * 0.35;
    const h = 5.2;
    const trunkPts = [];
    for (let i = 0; i <= 6; i += 1) {
      const t = i / 6;
      trunkPts.push([lean * t * t * 1.6, t * h, 0]);
    }
    const parts = [part(limb(trunkPts, 0.2, 0.13, 7), [0x8a6a45, 0x7a5c3a, 0x93734c], { seed, ao: 0.3 })];
    // Ring scars on the trunk.
    for (let i = 1; i < 6; i += 1) {
      const t = i / 6;
      parts.push(part(new THREE.TorusGeometry(0.17 - t * 0.04, 0.025, 4, 8).rotateX(Math.PI / 2).translate(lean * t * t * 1.6, t * h, 0), 0x6b5134, { seed: seed + i }));
    }
    const top = new THREE.Vector3(lean * 1.6, h, 0);
    const fronds = 10;
    for (let i = 0; i < fronds; i += 1) {
      const a = (i / fronds) * Math.PI * 2 + rand() * 0.4;
      const f = frond(2.4 + rand() * 0.6, 0.38, a, 0.9 + rand() * 0.8, seed * 7 + i);
      f.translate(top.x, top.y, top.z);
      parts.push(part(f, [0x3f8a3a, 0x2f7a35, 0x4a9442, 0x5a9a3e], { seed: seed * 11 + i, ao: 0.25 }));
    }
    for (let i = 0; i < 4; i += 1) parts.push(part(new THREE.IcosahedronGeometry(0.14, 0).translate(top.x + Math.cos(i * 1.7) * 0.18, top.y - 0.15, Math.sin(i * 1.7) * 0.18), 0x6b4a2a, { seed: seed + 40 + i }));
    return mergeGeometries(parts);
  },
  broadleaf(seed, { greens = [0x3f7a35, 0x4a8a3c, 0x356b2f, 0x5a9444], trunk = 0x5a4030, height = 4.2, spread = 1.6 } = {}) {
    const rand = rng(seed);
    const parts = [part(limb([[0, 0, 0], [0.05, height * 0.35, 0.02], [-0.05, height * 0.62, 0]], 0.22, 0.12, 7), trunk, { seed, ao: 0.3 })];
    // A few branches into the crown.
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + rand();
      const bx = Math.cos(a) * spread * 0.55;
      const bz = Math.sin(a) * spread * 0.55;
      parts.push(part(limb([[0, height * 0.5, 0], [bx * 0.6, height * 0.66, bz * 0.6], [bx, height * 0.78, bz]], 0.09, 0.04, 5), trunk, { seed: seed + i }));
    }
    // Multi-tier canopy: a big central mass, a ring of lumps, a few on top.
    const blobs = [[0, height * 0.86, 0, spread * 0.72]];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + rand() * 0.6;
      blobs.push([Math.cos(a) * spread * 0.62, height * (0.72 + rand() * 0.14), Math.sin(a) * spread * 0.62, spread * (0.42 + rand() * 0.16)]);
    }
    for (let i = 0; i < 3; i += 1) blobs.push([(rand() - 0.5) * spread * 0.6, height * (1.02 + rand() * 0.1), (rand() - 0.5) * spread * 0.6, spread * (0.36 + rand() * 0.12)]);
    blobs.forEach(([x, y, z, r], i) => parts.push(part(blob(r, x, y, z, 0.78), greens, { seed: seed * 13 + i, displace: 0.12, ao: 0.5, jitter: 0.08 })));
    return mergeGeometries(parts);
  },
  jungleTree(seed) {
    return BUILDERS.broadleaf(seed, { greens: [0x2e6a2c, 0x26602a, 0x3a7a34, 0x1f5524], height: 5.6, spread: 2.0 });
  },
  olive(seed) {
    return BUILDERS.broadleaf(seed, { greens: [0x8a9a6a, 0x7d8c5c, 0x96a676, 0x6f7f52], trunk: 0x5e5446, height: 2.8, spread: 1.4 });
  },
  cherry(seed) {
    return BUILDERS.broadleaf(seed, { greens: [0xf4b6c8, 0xf8c8d6, 0xeda3ba, 0xf9d3df, 0xe896b0], trunk: 0x4a3426, height: 3.6, spread: 1.7 });
  },
  acacia(seed) {
    const rand = rng(seed);
    const parts = [part(limb([[0, 0, 0], [0.15, 1.2, 0], [0.3, 2.3, 0.05]], 0.13, 0.08, 6), 0x5c4632, { seed })];
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + rand();
      parts.push(part(limb([[0.3, 2.2, 0.05], [0.3 + Math.cos(a) * 0.7, 2.6, Math.sin(a) * 0.7], [0.3 + Math.cos(a) * 1.2, 2.75, Math.sin(a) * 1.2]], 0.07, 0.03, 5), 0x5c4632, { seed: seed + i }));
    }
    // Flat, layered umbrella canopy.
    for (let i = 0; i < 3; i += 1) {
      const g = new THREE.CylinderGeometry(1.5 - i * 0.35, 1.25 - i * 0.3, 0.32, 12, 1);
      g.translate(0.3 + (rand() - 0.5) * 0.3, 2.85 + i * 0.22, (rand() - 0.5) * 0.3);
      parts.push(part(g, [0x6f7f3a, 0x7a8a44, 0x64743a], { seed: seed * 5 + i, displace: 0.08, ao: 0.55 }));
    }
    return mergeGeometries(parts);
  },
  bush(seed) {
    const rand = rng(seed);
    const parts = [];
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      parts.push(part(blob(0.32 + rand() * 0.18, Math.cos(a) * 0.32, 0.3 + rand() * 0.15, Math.sin(a) * 0.32, 0.75), [0x6f8248, 0x7d8f52, 0x5f7440], { seed: seed + i, displace: 0.15, ao: 0.5 }));
    }
    parts.push(part(blob(0.4, 0, 0.45, 0, 0.8), [0x7d8f52, 0x6f8248], { seed: seed + 9, displace: 0.15, ao: 0.5 }));
    return mergeGeometries(parts);
  },
  hedge(seed) {
    return BUILDERS.bush(seed);
  },
  pine(seed, { snow = false } = {}) {
    const rand = rng(seed);
    const parts = [part(limb([[0, 0, 0], [0, 2.2, 0], [0.02, 5.6, 0]], 0.16, 0.05, 6), 0x5a4030, { seed })];
    const tiers = 6;
    for (let i = 0; i < tiers; i += 1) {
      const t = i / tiers;
      const r = 1.5 * (1 - t * 0.78) * (0.9 + rand() * 0.2);
      const g = tier(r, 1.25, 0.9 + i * 0.78, seed * 3 + i);
      parts.push(part(g, [0x264f33, 0x2f5e3c, 0x1f4a2e, 0x2a5838], { seed: seed * 5 + i, ao: 0.55 }));
      if (snow) parts.push(part(tier(r * 0.82, 0.45, 1.65 + i * 0.78, seed * 9 + i), [0xf2f6f8, 0xe6eef2], { seed: seed * 7 + i, ao: 0.2 }));
    }
    return mergeGeometries(parts);
  },
  snowPine(seed) {
    return BUILDERS.pine(seed, { snow: true });
  },
  cypress(seed) {
    const rand = rng(seed);
    const profile = [];
    for (let i = 0; i <= 12; i += 1) {
      const t = i / 12;
      const r = Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.04)) * 0.55 * (1 - t * 0.35) * (0.92 + rand() * 0.16);
      profile.push(new THREE.Vector2(Math.max(0.02, r), 0.5 + t * 4.4));
    }
    const crown = new THREE.LatheGeometry(profile, 10);
    return mergeGeometries([part(limb([[0, 0, 0], [0, 0.8, 0]], 0.11, 0.08, 6), 0x5a4030, { seed }), part(crown, [0x2c4a2a, 0x335433, 0x263f24], { seed: seed + 1, displace: 0.06, ao: 0.45 })]);
  },
  deadTree(seed) {
    const rand = rng(seed);
    const parts = [part(limb([[0, 0, 0], [0.1, 0.9, 0], [0.18, 1.7, 0.05]], 0.12, 0.05, 6), 0x1d1712, { seed, ao: 0.15 })];
    const branch = (from, a, len, r, depth) => {
      const to = [from[0] + Math.cos(a) * len, from[1] + len * (0.55 + rand() * 0.3), from[2] + Math.sin(a) * len];
      parts.push(part(limb([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.05, (from[2] + to[2]) / 2], to], r, r * 0.45, 4), 0x1d1712, { seed: seed + parts.length, ao: 0.15 }));
      if (depth > 0) for (let i = 0; i < 2; i += 1) branch(to, a + (i ? 0.7 : -0.7) + (rand() - 0.5) * 0.4, len * 0.6, r * 0.5, depth - 1);
    };
    for (let i = 0; i < 4; i += 1) branch([0.15, 1.2 + i * 0.12, 0.03], (i / 4) * Math.PI * 2 + rand(), 0.7, 0.05, 2);
    return mergeGeometries(parts);
  },
  rock(seed) {
    return part(new THREE.DodecahedronGeometry(0.6, 1).scale(1, 0.6, 0.8), [0x8a8075, 0x958b80, 0x7d746a], { seed, displace: 0.18, ao: 0.45 });
  },
  redRock(seed) {
    return part(new THREE.DodecahedronGeometry(0.6, 1).scale(1.2, 0.7, 0.9), [0xa4583a, 0xb0603e, 0x95502f], { seed, displace: 0.2, ao: 0.45 });
  },
  snowRock(seed) {
    return mergeGeometries([
      part(new THREE.DodecahedronGeometry(0.7, 1).scale(1, 0.7, 0.9), [0x8d939a, 0x7d838a], { seed, displace: 0.18 }),
      part(new THREE.DodecahedronGeometry(0.46, 1).scale(1, 0.4, 0.9).translate(0, 0.3, 0), 0xf3f6f8, { seed: seed + 1, displace: 0.12, ao: 0.15 }),
    ]);
  },
  cactus(seed) {
    const parts = [part(new THREE.CapsuleGeometry(0.17, 1.4, 4, 8).translate(0, 0.85, 0), [0x4f7a45, 0x5a8550], { seed, ao: 0.4 })];
    parts.push(part(new THREE.CapsuleGeometry(0.1, 0.45, 4, 6).translate(0.34, 1.15, 0), 0x4f7a45, { seed: seed + 1 }));
    parts.push(part(new THREE.CapsuleGeometry(0.08, 0.25, 4, 6).rotateZ(Math.PI / 2).translate(0.22, 0.85, 0), 0x4f7a45, { seed: seed + 2 }));
    return mergeGeometries(parts);
  },
  dune(seed) {
    return part(new THREE.SphereGeometry(1.6, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.42, 0.8), [0xd9a463, 0xe0ac6a, 0xd09a5a], { seed, ao: 0.3, jitter: 0.03 });
  },
  orangeDune(seed) {
    return part(new THREE.SphereGeometry(1.6, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.5, 0.7, 0.9), [0xd8742e, 0xe07e34, 0xc96a28], { seed, ao: 0.35, jitter: 0.03 });
  },
};

/** Species whose crowns are leaves (they count as trees for the sightline rules). */
export const TREE_TYPES = new Set(['palm', 'pine', 'snowPine', 'cypress', 'cherry', 'acacia', 'jungleTree', 'olive', 'deadTree', 'broadleaf', 'bush']);

/** Natural height of each species' geometry (metres), for scaling a tree to a wanted height. */
export const TREE_HEIGHTS = { palm: 6.2, pine: 6.4, snowPine: 6.4, cypress: 4.9, cherry: 4.6, acacia: 3.6, jungleTree: 6.8, olive: 3.6, deadTree: 2.6, broadleaf: 5.2, bush: 0.9, hedge: 0.9 };

const geometryCache = new Map();

/** Shared geometry for a species (a few seeded variants each). */
export function treeGeometry(type, variant = 0) {
  const key = `${type}-${variant}`;
  if (!geometryCache.has(key)) {
    const build = BUILDERS[type] || BUILDERS.bush;
    geometryCache.set(key, build(97 + variant * 31 + type.length * 7));
  }
  return geometryCache.get(key);
}

export const TREE_SPECIES = Object.keys(BUILDERS);

let sharedMaterial = null;
/** One vertex-coloured, double-sided material for every tree (fronds are single sheets). */
export function treeMaterial() {
  if (!sharedMaterial) sharedMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide });
  return sharedMaterial;
}

export function disposeTrees() {
  for (const g of geometryCache.values()) g.dispose();
  geometryCache.clear();
  sharedMaterial?.dispose();
  sharedMaterial = null;
}
