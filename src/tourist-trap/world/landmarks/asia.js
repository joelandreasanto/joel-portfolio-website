/* ============================================================================
   TOURIST TRAP — LANDMARKS: ASIA (9)
   Ha Long Bay · Angkor Wat · Mehrangarh Fort · Golden Temple · Sigiriya Rock ·
   Great Wall · Fushimi Inari Gates · Himeji Castle · Mt. Fuji & Chureito Pagoda
   ============================================================================ */

import * as THREE from 'three';
import { foliage, gold, litWindows, marble, nightGlow, paint, sandstone, stone } from '../materials.js';
import { fbm, surfaceSet } from '../textures.js';
import { crenels, pagodaRoof, roofTier, torii } from './pieces.js';

let fujiMat = null;
/** Fuji's slopes: vertex colours (forest, volcanic scree, snow) over alpine-rock relief. */
function fujiMaterial() {
  if (!fujiMat) {
    const set = surfaceSet('rock', 3);
    fujiMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, bumpMap: set.bumpMap, bumpScale: 1.6, roughnessMap: set.roughnessMap });
  }
  return fujiMat;
}

export function disposeAsia() {
  fujiMat?.dispose();
  fujiMat = null;
}

/**
 * Mt. Fuji: a wide, sweeping concave cone (a lathe with an exponential
 * profile), a small summit crater, radial gullies, and an irregular snow cap
 * whose edge runs further down the gully floors in long white fingers.
 */
function fujiGeometry(R, H, seed) {
  const rings = 40;
  const profile = [];
  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings;
    // Concave sweep: steep near the top, a long gentle skirt at the foot.
    const r = R * (0.05 + 0.95 * Math.pow(1 - t, 2.1));
    profile.push(new THREE.Vector2(r, t * H));
  }
  profile.push(new THREE.Vector2(R * 0.035, H * 0.985)); // crater rim lip
  profile.push(new THREE.Vector2(0.001, H * 0.955)); // crater floor
  const g = new THREE.LatheGeometry(profile, 72);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const snow = new THREE.Color(0xf4f7fb);
  const scree = new THREE.Color(0x5b5a6e);
  const ash = new THREE.Color(0x6e6460);
  const forest = new THREE.Color(0x3d5a36);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = y / H;
    const a = (Math.atan2(z, x) / (Math.PI * 2) + 1) % 1;
    // Radial gullies (stronger high up), plus broad irregularity.
    const gully = Math.sin(a * Math.PI * 2 * 19 + fbm(a, t, { base: 3, octaves: 2, seed }) * 6);
    const n = fbm(a, t * 0.5, { base: 4, octaves: 4, seed: seed + 1 });
    const k = 1 + gully * 0.035 * Math.sqrt(t) + (n - 0.5) * 0.08 * (1 - t * 0.5);
    pos.setXYZ(i, x * k, y, z * k);
    // Snow line: about 60 % up, wandering, with fingers reaching down the gullies.
    const line = 0.6 + (fbm(a, 0.3, { base: 5, octaves: 3, seed: seed + 2 }) - 0.5) * 0.18 - Math.max(0, -gully) * 0.16 * (0.5 + n);
    const s = THREE.MathUtils.smoothstep(t, line - 0.015, line + 0.015);
    c.copy(t < 0.1 ? forest.clone().lerp(ash, t / 0.1) : ash.clone().lerp(scree, Math.min(1, (t - 0.1) / 0.4)));
    c.lerp(snow, s);
    const shade = 0.9 + (n - 0.5) * 0.2;
    colors[i * 3] = c.r * shade;
    colors[i * 3 + 1] = c.g * shade;
    colors[i * 3 + 2] = c.b * shade;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export const ASIA = {
  'ha-long-bay'(k) {
    k.water(1.3, 2.6, 0, 1.4, 0.02, { mat: undefined });
    const lime = stone([150, 150, 136]);
    const green = foliage(0x3f6e3a);
    const karsts = [
      [-0.3, 0.9, 0.18, 1.0],
      [0.25, 1.3, 0.22, 1.35],
      [-0.1, 2.0, 0.26, 1.6],
      [0.42, 2.2, 0.16, 0.9],
      [-0.45, 1.7, 0.15, 0.85],
      [0.05, 0.55, 0.1, 0.5],
    ];
    karsts.forEach(([x, z, r, h], i) => {
      k.rock(r, lime, x, 0, z, { sy: h / r / 1.6, seed: 20 + i, jag: 0.35 });
      k.rock(r * 0.85, green, x, h * 0.55, z, { sy: 0.45, seed: 30 + i, jag: 0.5 });
    });
    // A junk with russet sails.
    const junk = k.group(0.2, 0.02, 0.6, { ry: 0.4 });
    k.box(0.22, 0.04, 0.07, paint(0x5a3a22), 0, 0, 0, { parent: junk });
    for (const x of [-0.05, 0.05]) k.prism([[0, 0], [0.07, 0], [0.06, 0.12], [0, 0.14]], 0.004, paint(0xb5532c), x, 0.04, 0, { parent: junk, ry: Math.PI / 2 });
  },

  'angkor-wat'(k) {
    const m = sandstone([150, 140, 118]);
    k.water(1.3, 0.5, 0, 0.45, 0.02); // the moat, mirroring the towers at sunrise
    k.box(0.12, 0.03, 0.5, m, 0, 0, 0.45); // causeway
    k.tiers([[1.1, 0.12, 0.9], [0.9, 0.12, 0.72], [0.68, 0.12, 0.54]], m, 0, 0, 1.25);
    const bud = [
      [0.12, 0],
      [0.12, 0.08],
      [0.1, 0.14],
      [0.11, 0.2],
      [0.085, 0.3],
      [0.09, 0.36],
      [0.06, 0.48],
      [0.055, 0.54],
      [0.03, 0.66],
      [0.001, 0.74],
    ];
    k.lathe(bud.map(([r, y]) => [r * 1.3, y * 1.4]), m, 0, 0.36, 1.25, { seg: 8 });
    for (const [x, z] of [[-0.24, 1.05], [0.24, 1.05], [-0.24, 1.45], [0.24, 1.45]]) k.lathe(bud, m, x, 0.36, z, { seg: 8 });
    k.box(0.95, 0.16, 0.06, m, 0, 0, 0.78); // outer gallery
    // The jungle closing in around the temple walls.
    const jungle = [[-0.62, 1.0, 0.36], [-0.58, 1.45, 0.42], [0.6, 1.05, 0.38], [0.62, 1.5, 0.4], [-0.35, 1.85, 0.34], [0.3, 1.9, 0.36], [0, 2.0, 0.4], [-0.6, 0.6, 0.3], [0.58, 0.62, 0.3]];
    jungle.forEach(([x, z, h], i) => k.tree(i % 4 === 3 ? 'palm' : 'jungleTree', h, x, z, { variant: i % 3, ry: i * 2.1 }));
  },

  mehrangarh(k) {
    const cliff = stone([140, 104, 80]);
    const fort = sandstone([176, 120, 88]);
    k.rock(0.8, cliff, 0, 0, 1.4, { sx: 1.0, sy: 0.75, sz: 0.8, seed: 41, jag: 0.4 });
    const wall = litWindows(0xb07a58, 6, 2);
    k.box(0.9, 0.5, 0.5, wall, 0, 0.45, 1.35);
    crenels(k, 0.9, 0.95, 1.1, fort, 0, 0.04);
    k.box(0.5, 0.35, 0.3, wall, 0.1, 0.95, 1.45);
    for (const x of [-0.42, 0.42]) k.cyl(0.1, 0.8, fort, x, 0.25, 1.12, { rt: 0.085, seg: 10 });
    // The blue city below.
    const blue = paint(0x5d8fc9, 0.85);
    const blue2 = paint(0x7ab0e0, 0.85);
    for (let i = 0; i < 12; i += 1) {
      const x = -0.5 + (i % 6) * 0.2 + (i > 5 ? 0.08 : 0);
      const z = 0.25 + (i > 5 ? 0.22 : 0);
      k.box(0.12, 0.06 + ((i * 7) % 5) * 0.02, 0.12, i % 2 ? blue : blue2, x, 0, z);
    }
  },

  'golden-temple'(k) {
    const white = marble();
    k.box(1.2, 0.08, 1.3, white, 0, 0, 1.1); // the parikrama walkway
    k.water(0.95, 1.0, 0, 1.1, 0.085); // Amrit Sarovar
    k.box(0.08, 0.02, 0.4, white, 0, 0.08, 0.55); // causeway
    const lit = nightGlow(0xd9a83a, { base: 0.05, peak: 0.9, color: 0xffc04a });
    k.box(0.3, 0.2, 0.3, lit, 0, 0.08, 1.05);
    k.box(0.34, 0.03, 0.34, gold(), 0, 0.28, 1.05);
    k.box(0.2, 0.08, 0.2, lit, 0, 0.31, 1.05);
    k.lathe([[0.001, 0], [0.12, 0], [0.13, 0.05], [0.1, 0.12], [0.04, 0.18], [0.015, 0.25], [0.001, 0.26]], gold(), 0, 0.39, 1.05, { seg: 16 });
    for (const [x, z] of [[-0.14, 0.91], [0.14, 0.91], [-0.14, 1.19], [0.14, 1.19]]) k.lathe([[0.001, 0], [0.03, 0], [0.025, 0.04], [0.001, 0.08]], gold(), x, 0.28, z, { seg: 10 });
    k.box(1.2, 0.3, 0.12, litWindows(0xf3eee4, 8, 1), 0, 0.08, 1.75);
  },

  sigiriya(k) {
    const rockMat = stone([120, 96, 78]);
    k.rock(0.55, rockMat, 0, 0, 1.4, { sx: 0.9, sy: 2.2, sz: 0.75, seed: 52, jag: 0.25 });
    k.box(0.5, 0.06, 0.4, foliage(0x4f7a3a), 0, 1.15, 1.4); // summit gardens
    // Lion paws at the gateway terrace.
    const paw = stone([168, 140, 110]);
    for (const x of [-0.14, 0.14]) k.box(0.1, 0.12, 0.16, paw, x, 0.12, 0.85);
    k.box(0.6, 0.12, 0.3, stone([150, 126, 100]), 0, 0, 0.85);
    k.water(0.5, 0.3, -0.25, 0.45, 0.02); // water gardens
    k.water(0.3, 0.3, 0.3, 0.45, 0.02);
  },

  'great-wall'(k) {
    const m = stone([150, 140, 122]);
    const hill = foliage(0x5d7d48);
    k.rock(0.7, hill, -0.35, 0, 1.6, { sx: 1.2, sy: 0.75, seed: 61, jag: 0.25 });
    k.rock(0.6, hill, 0.45, 0, 1.0, { sx: 1.0, sy: 0.6, seed: 62, jag: 0.25 });
    // The wall snakes along the ridgeline.
    const path = [];
    for (let i = 0; i <= 22; i += 1) {
      const t = i / 22;
      const x = -0.6 + t * 1.2;
      const z = 0.75 + Math.sin(t * Math.PI * 1.6) * 0.55 + t * 0.5;
      const ridge = Math.max(Math.exp(-((x + 0.35) ** 2 + (z - 1.6) ** 2) / 0.35) * 0.95, Math.exp(-((x - 0.45) ** 2 + (z - 1.0) ** 2) / 0.28) * 0.65);
      path.push([x, ridge, z]);
    }
    for (let i = 0; i < path.length - 1; i += 1) {
      const [x0, y0, z0] = path[i];
      const [x1, y1, z1] = path[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const seg = k.box(len * 1.08, 0.08, 0.06, m, (x0 + x1) / 2, (y0 + y1) / 2 - 0.02, (z0 + z1) / 2, { ry: -Math.atan2(z1 - z0, x1 - x0) });
      seg.rotation.z = Math.atan2(y1 - y0, len);
      if (i % 5 === 0) k.box(0.1, 0.16, 0.1, m, x0, y0 - 0.02, z0, { ry: -Math.atan2(z1 - z0, x1 - x0) });
    }
  },

  'fushimi-inari'(k) {
    const red = paint(0xd2401f, 0.6);
    const black = paint(0x1d1a18, 0.7);
    const hill = foliage(0x3f6a3a);
    k.rock(0.75, hill, 0, 0, 2.0, { sx: 1.1, sy: 0.8, seed: 71, jag: 0.3 });
    // A tunnel of gates climbing the slope.
    for (let i = 0; i < 16; i += 1) {
      const t = i / 15;
      const z = 0.4 + t * 1.3;
      const x = Math.sin(t * 2.2) * 0.12;
      torii(k, 0.22, 0.26, red, black, x, Math.max(0, (z - 1.0) * 0.55), z, Math.cos(t * 2.2) * 0.2);
    }
    k.box(0.3, 0.14, 0.2, red, 0.32, 0, 0.45);
    roofTier(k, 0.4, 0.08, paint(0x3a3634), 0.32, 0.14, 0.45, { top: 0.1 });
  },

  himeji(k) {
    const white = litWindows(0xf4f2ec, 4, 2);
    const roofMat = paint(0x4a4e55, 0.7);
    const base = stone([150, 140, 128]);
    k.cyl(0.42, 0.28, base, 0, 0, 1.25, { rt: 0.34, seg: 4, ry: Math.PI / 4 });
    let y = 0.28;
    const tiers = [[0.5, 0.16], [0.42, 0.14], [0.34, 0.13], [0.27, 0.12], [0.2, 0.11]];
    for (const [w, h] of tiers) {
      k.box(w, h, w * 0.8, white, 0, y, 1.25);
      roofTier(k, w * 1.25, 0.07, roofMat, 0, y + h, 1.25, { top: 0.42 });
      y += h + 0.07;
    }
    k.cone(0.03, 0.08, gold(), 0, y, 1.25);
    // Smaller connected keeps.
    for (const x of [-0.36, 0.36]) {
      k.box(0.18, 0.16, 0.15, white, x, 0.2, 1.4);
      roofTier(k, 0.24, 0.06, roofMat, x, 0.36, 1.4, { top: 0.4 });
    }
  },

  'mt-fuji'(k) {
    // The volcano: wide and sweeping, its summit 2.3 site units up.
    const cone = new THREE.Mesh(fujiGeometry(1.3, 2.3, 251), fujiMaterial());
    cone.position.set(0, 0, 2.45);
    k.root.add(cone);
    // Arakurayama: the wooded hill in front, with the Chureito Pagoda and its cherry trees.
    k.rock(0.42, foliage(0x4d6b3c), 0.28, 0, 0.62, { sx: 1.25, sy: 0.32, sz: 0.85, seed: 252, jag: 0.25 });
    const px = 0.3;
    const pz = 0.58;
    const base = 0.12;
    k.box(0.15, 0.03, 0.15, stone([168, 158, 144]), px, base, pz); // stone podium
    k.box(0.13, 0.015, 0.13, stone([140, 132, 120]), px, base + 0.03, pz);
    // Five storeys, each a little narrower, every one with flared eaves.
    const red = paint(0xc9381f, 0.55);
    const white = paint(0xf1ebe0, 0.7);
    const tile = paint(0x34323a, 0.6);
    let y = base + 0.045;
    for (let i = 0; i < 5; i += 1) {
      const w = 0.085 - i * 0.009;
      const h = i === 0 ? 0.055 : 0.04;
      k.box(w, h, w, i % 2 ? red : white, px, y, pz);
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.008, h, 0.008, red, px + (dx * w) / 2, y, pz + (dz * w) / 2);
      pagodaRoof(k, w * 1.9, 0.026, tile, px, y + h, pz);
      y += h + 0.026;
    }
    // Sorin: the bronze spire with its nine rings.
    k.cyl(0.004, 0.09, gold(), px, y, pz, { seg: 6 });
    for (let i = 0; i < 6; i += 1) k.cyl(0.009 - i * 0.0008, 0.003, gold(), px, y + 0.012 + i * 0.011, pz, { seg: 8 });
    k.sphere(0.006, gold(), px, y + 0.095, pz, { seg: 8, rings: 6 });
    // Cherry blossom around the pagoda and along the foot of the hill.
    const cherries = [[0.12, 0.5, 0.11], [0.45, 0.48, 0.1], [0.5, 0.72, 0.12], [0.08, 0.74, 0.09], [0.22, 0.32, 0.1], [0.4, 0.3, 0.09], [-0.12, 0.55, 0.11], [0.62, 0.55, 0.1]];
    cherries.forEach(([x, z, h], i) => k.tree('cherry', h, x, z, { y: x > 0.05 && x < 0.55 && z > 0.4 && z < 0.8 ? 0.1 : 0.02, variant: i % 3, ry: i * 1.3 }));
    k.tree('pine', 0.14, -0.05, 0.75, { y: 0.03, variant: 1 });
    k.tree('pine', 0.12, 0.6, 0.78, { y: 0.03, variant: 2 });
  },
};
