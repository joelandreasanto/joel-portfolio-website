/* ============================================================================
   TOURIST TRAP — LANDMARKS: OCEANIA & PACIFIC (6)
   Moai of Rapa Nui · Twelve Apostles · Uluru (Patch 3: heightmap terrain,
   see terrain/wonders.js; this model stays for reference) · Milford Sound ·
   Mount Otemanu / Bora Bora · Sydney Opera House (Patch 3, a clean stand-in
   until its .glb model arrives)
   ============================================================================ */

import * as THREE from 'three';
import { chalk, enamelTwoSided, foliage, paint, rock, stone, wood } from '../materials.js';
import { fbm2, smoothstep } from '../terrain/noise.js';
import { waterMaterial } from './kit.js';
import { loft } from './pieces.js';

let lagoonMat = null;
const lagoon = () => {
  if (!lagoonMat) {
    lagoonMat = waterMaterial().clone();
    lagoonMat.color.set(0x3fd0c9);
    lagoonMat.opacity = 0.85;
  }
  return lagoonMat;
};

export const OCEANIA = {
  /**
   * Patch 5A: the Sydney Opera House: Utzon's shells, each a pointed arch in front swelling
   * to a curved back and leaning over its hall, nested in two rows (the Concert Hall and the
   * Joan Sutherland Theatre) with the little Bennelong shells, the bronze-glass walls in the
   * mouths, on the granite-faced podium and its Monumental Steps, on Bennelong Point.
   */
  'sydney-opera-house'(k) {
    const tiles = enamelTwoSided(0xf2eee2);
    const granite = stone([178, 132, 104]);
    const glass = paint(0x4a3c30, 0.25, 0.4);
    k.water(3.6, 2.6, 0.2, 0.1, 0.006, { rect: true, mat: lagoon() });
    // The podium on the point, its broad steps falling towards the city end.
    loft(k, [[2.5, 1.35, 0], [2.48, 1.33, 0.1]], granite, 0.1, 0, 0);
    for (let i = 0; i < 8; i += 1) k.box(0.05, 0.1 - i * 0.0125, 1.1, granite, -1.18 - i * 0.05, 0, 0);
    k.box(0.9, 0.02, 0.5, paint(0x6f9a4c, 0.95), -1.75, 0, 0.1);
    /** One shell: mouth (a pointed arch) facing local −z, the curved back behind, leaning forward. */
    const shell = (R, H, lean, x, z, ry, glazed) => {
      const ds = 1.1;
      // The mouth's edges are near-circular arcs: the shell stays broad until high up.
      const r = (t) => R * Math.sqrt(Math.max(0, 1 - t ** 1.5)) * (1 - 0.25 * t);
      const zc = (t) => -lean * t ** 1.6;
      const nt = 16;
      const nf = 18;
      const pos = [];
      const idx = [];
      for (let i = 0; i <= nt; i += 1) {
        const t = i / nt;
        for (let j = 0; j <= nf; j += 1) {
          const f = -Math.PI / 2 + (Math.PI * j) / nf;
          pos.push(r(t) * Math.sin(f), H * t, zc(t) + r(t) * Math.cos(f) * ds);
        }
      }
      for (let i = 0; i < nt; i += 1) {
        for (let j = 0; j < nf; j += 1) {
          const a = i * (nf + 1) + j;
          idx.push(a, a + 1, a + nf + 1, a + 1, a + nf + 2, a + nf + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, tiles);
      mesh.position.set(x, 0.1, z);
      mesh.rotation.y = ry;
      k.root.add(mesh);
      if (glazed) {
        // The glass wall closing the mouth, set back inside the shell.
        const out = [];
        for (let i = 0; i <= 10; i += 1) {
          const t = (i / 10) * 0.62;
          const c = Math.min(1, -zc(t) / (r(t) * ds));
          out.push([r(t) * Math.sqrt(1 - c * c) * 0.96, H * t]);
        }
        const pts = [...out.map(([px, py]) => [-px, py]).reverse(), ...out];
        const wall = k.prism(pts, 0.008, glass, 0, 0, 0);
        wall.removeFromParent();
        mesh.add(wall);
      }
    };
    const hall = (z, s, dx) => {
      shell(0.54 * s, 0.86 * s, 0.24 * s, 0.6 * s + dx, z, -Math.PI / 2, true);
      shell(0.48 * s, 0.74 * s, 0.2 * s, 0.2 * s + dx, z, -Math.PI / 2, false);
      shell(0.41 * s, 0.6 * s, 0.18 * s, -0.16 * s + dx, z, -Math.PI / 2, false);
      shell(0.36 * s, 0.48 * s, 0.14 * s, -0.56 * s + dx, z, Math.PI / 2, true);
    };
    hall(0.26, 1, 0);
    hall(-0.3, 0.86, -0.06);
    // The Bennelong restaurant's pair of small shells at the city end.
    shell(0.2, 0.3, 0.08, -0.9, 0.0, Math.PI / 2, true);
    shell(0.17, 0.24, 0.07, -0.72, 0.0, -Math.PI / 2, false);
    // The harbour promenade railings and a few fig trees at the city end.
    for (const [x, z] of [[-1.9, -0.3], [-1.75, 0.35], [-2.0, 0.2]]) k.tree('broadleaf', 0.2, x, z, { variant: 1 });
  },
  /**
   * Patch 5A: Ahu Tongariki: the moai on their long stone platform, backs to the Pacific,
   * each with its heavy brow, long nose, pursed lips and long ears, arms carved down the
   * sides; one wears its red scoria pukao. The paved plaza in front, lava rocks on the shore.
   */
  'rapa-nui'(k) {
    const tuff = rock([98, 90, 80]);
    const tuffDark = paint(0x3e3832, 0.95);
    const scoria = rock([150, 74, 56]);
    const ahuStone = stone([128, 120, 108]);
    k.terrain(3.0, 2.2, (u, v) => (v < 0.25 ? 0.02 * (1 - smoothstep(v, 0.1, 0.25)) + 0.03 * Math.max(0, -v - 0.3) * (1 + u * 0.4) : -0.05), (h, sl, u, v, c) => {
      c.set(0x7a9a4e).lerp(new THREE.Color(0x9aa25c), fbm2(u * 6, v * 6, 1, { seed: 121 }) * 0.7);
      if (v > 0.12) c.set(0x3b3632);
    }, 0, 0, { res: 80 });
    k.water(3.0, 0.9, 0, 0.75, 0.004, { rect: true, mat: lagoon() });
    for (let i = 0; i < 26; i += 1) k.rock(0.05 + (i % 4) * 0.02, tuffDark, -1.4 + i * 0.11, 0, 0.33 + ((i * 7) % 5) * 0.025, { sy: 0.5, seed: i });
    // The ahu: a long platform of fitted stones, the ramp falling towards the sea.
    loft(k, [[2.3, 0.3, 0], [2.26, 0.28, 0.12]], ahuStone, 0, 0, 0.06);
    loft(k, [[2.3, 0.3, 0, 0.3], [2.3, 0.02, 0.1, 0.18]], ahuStone, 0, 0, 0.06);
    k.box(2.4, 0.008, 0.4, stone([150, 142, 128]), 0, 0, -0.3);
    const moai = (x, h, pukao) => {
      const g = k.group(x, 0.12, 0.06, { ry: (Math.sin(x * 13) * 0.05) });
      loft(k, [[0.26 * h, 0.17 * h, 0], [0.27 * h, 0.18 * h, 0.2 * h], [0.25 * h, 0.17 * h, 0.42 * h], [0.22 * h, 0.16 * h, 0.5 * h]], tuff, 0, 0, 0, { parent: g });
      // The head: long, its forehead sloping back from the brow, the crown rounded off.
      loft(k, [[0.2 * h, 0.19 * h, 0.5 * h, -0.012 * h], [0.2 * h, 0.2 * h, 0.78 * h, -0.02 * h], [0.19 * h, 0.17 * h, 0.94 * h, 0.012 * h], [0.15 * h, 0.12 * h, h, 0.025 * h]], tuff, 0, 0, 0, { parent: g });
      // The brow ridge over deep eye sockets, the long nose, the pursed lips, the jutting chin.
      k.box(0.2 * h, 0.04 * h, 0.05 * h, tuff, 0, 0.8 * h, -0.105 * h, { parent: g });
      for (const s of [-1, 1]) k.box(0.06 * h, 0.035 * h, 0.012 * h, tuffDark, s * 0.05 * h, 0.765 * h, -0.115 * h, { parent: g });
      k.prism([[0, 0.81 * h], [0, 0.63 * h], [-0.065 * h, 0.64 * h], [-0.02 * h, 0.8 * h]], 0.05 * h, tuff, 0, 0, -0.1 * h, { parent: g, ry: Math.PI / 2 });
      k.box(0.11 * h, 0.022 * h, 0.03 * h, tuff, 0, 0.585 * h, -0.112 * h, { parent: g });
      k.box(0.14 * h, 0.05 * h, 0.04 * h, tuff, 0, 0.51 * h, -0.105 * h, { parent: g });
      // The long ears, the arms down the sides, the hands meeting over the belly.
      for (const s of [-1, 1]) {
        k.box(0.025 * h, 0.24 * h, 0.07 * h, tuff, s * 0.105 * h, 0.6 * h, 0, { parent: g });
        k.box(0.03 * h, 0.34 * h, 0.06 * h, tuff, s * 0.155 * h, 0.12 * h, -0.02 * h, { parent: g, rz: s * 0.06 });
        k.box(0.12 * h, 0.025 * h, 0.03 * h, tuff, s * 0.08 * h, 0.12 * h, -0.1 * h, { parent: g });
      }
      if (pukao) k.cyl(0.11 * h, 0.1 * h, scoria, 0, h, 0.0, { parent: g, rt: 0.12 * h, seg: 14 });
    };
    const heights = [0.84, 0.92, 1, 0.9, 0.95, 0.86, 0.8];
    heights.forEach((h, i) => moai(-0.96 + i * 0.32, h * 0.86, i === 3));
  },

  'twelve-apostles'(k) {
    const lime = chalk([214, 186, 140]);
    const cap = foliage(0x7a8f4a);
    k.water(1.3, 1.7, 0, 1.0, 0.02);
    k.box(1.3, 0.75, 0.6, lime, 0, 0, 2.05); // mainland cliffs
    k.box(1.3, 0.04, 0.6, cap, 0, 0.75, 2.05);
    const stacks = [[-0.42, 0.8, 0.09, 0.55], [-0.18, 1.2, 0.11, 0.68], [0.08, 0.7, 0.08, 0.45], [0.3, 1.4, 0.12, 0.6], [0.46, 0.95, 0.07, 0.4], [-0.32, 1.55, 0.1, 0.5]];
    stacks.forEach(([x, z, r, h], i) => {
      k.cyl(r, h, lime, x, 0, z, { rt: r * 0.8, seg: 7, ry: i });
      k.cyl(r * 0.82, 0.02, cap, x, h, z, { seg: 7, ry: i });
    });
  },

  'milford-sound'(k) {
    const cliff = stone([70, 82, 72]);
    const green = foliage(0x2f5a34);
    k.water(0.55, 2.4, 0, 1.3, 0.02); // the sound
    // Mitre Peak: a steep glacial horn (about 50°) straight out of the water, not a needle.
    k.peak(0.5, 0.66, cliff, -0.12, 2.0, { profile: 'horn', seg: 4, maxSlope: 56, jag: 0.3, sx: 0.85, seed: 103 });
    // The fjord's walls: steep wooded shoulders either side of the sound.
    k.peak(0.42, 0.42, green, -0.5, 1.15, { profile: 'cone', maxSlope: 50, jag: 0.3, sx: 0.7, sz: 1.2, seed: 101 });
    k.peak(0.42, 0.46, green, 0.5, 1.45, { profile: 'cone', maxSlope: 50, jag: 0.3, sx: 0.7, sz: 1.2, seed: 102 });
    k.falls(0.08, 0.75, 0.38, 0.05, 1.1, { ry: -0.6 });
    // A day cruise boat.
    k.box(0.16, 0.05, 0.06, paint(0xf2f2f2), 0.05, 0.02, 0.7, { ry: 0.3 });
  },

  'bora-bora'(k) {
    k.water(1.3, 2.2, 0, 1.2, 0.02, { mat: lagoon() });
    // Mount Otemanu: a basalt plug, steep (about 50°) but broad, never a spike.
    k.peak(0.5, 0.62, foliage(0x2c6b3a), 0, 1.95, { profile: 'horn', maxSlope: 54, jag: 0.35, sx: 0.9, seed: 112 });
    k.rock(0.55, foliage(0x3a7a3e), 0, 0, 1.8, { sx: 1.4, sy: 0.4, seed: 111 });
    // Overwater bungalows on a curving jetty.
    const thatch = paint(0xa8814e, 0.9);
    const walls = wood(0x8b6a44);
    for (let i = 0; i < 6; i += 1) {
      const a = -0.9 + i * 0.36;
      const x = Math.sin(a) * 0.42;
      const z = 0.7 + Math.cos(a) * 0.2;
      for (const [dx, dz] of [[-0.03, -0.03], [0.03, -0.03], [0.03, 0.03], [-0.03, 0.03]]) k.cyl(0.005, 0.06, walls, x + dx, 0, z + dz, { seg: 4 });
      k.box(0.08, 0.05, 0.07, walls, x, 0.06, z);
      k.cone(0.07, 0.05, thatch, x, 0.11, z, { seg: 4, ry: Math.PI / 4 });
    }
    k.box(0.7, 0.01, 0.025, walls, 0, 0.05, 0.86);
  },
};

export function disposeOceania() {
  lagoonMat?.dispose();
  lagoonMat = null;
}
