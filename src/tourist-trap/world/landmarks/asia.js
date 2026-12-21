/* ============================================================================
   TOURIST TRAP — LANDMARKS: ASIA (9)
   Ha Long Bay · Angkor Wat · Mehrangarh Fort · Golden Temple · Sigiriya Rock ·
   Great Wall · Fushimi Inari Gates · Himeji Castle · Mt. Fuji & Chureito Pagoda

   Patch 4B: Mt. Fuji itself is a Tier 3 horizon icon (terrain/ground.js):
   this tile's monument is the Chureito Pagoda on Arakurayama in front of
   it. The Golden Temple is floodlit softly instead of glowing whole.
   ============================================================================ */

import * as THREE from 'three';
import { foliage, gold, marble, paint, sandstone, stone } from '../materials.js';
import { fbm2, smoothstep } from '../terrain/noise.js';
import { crenels, drapedLathe, gableRoof, hipRoof, loft, pagodaRoof, torii, windowGrid } from './pieces.js';

/** Patch 4B: nothing to release any more (Mt. Fuji is horizon terrain); kept for createLandmarks. */
export function disposeAsia() {}

export const ASIA = {

  /**
   * Patch 5A: Angkor Wat: the quincunx of lotus-bud towers over three rising galleries,
   * the cruciform terraces, the long causeway over the moat with its naga balustrades, the
   * reflecting pools and the sugar palms.
   */
  'angkor-wat'(k) {
    const sand = sandstone([156, 146, 124]);
    const sandDark = sandstone([128, 120, 102]);
    const roofStone = sandstone([118, 112, 98]);
    const grass = paint(0x6f9a4c, 0.95);
    // The moat round the outer enclosure, the causeway across it.
    k.water(3.2, 2.8, 0, 0.1, 0.008, { rect: true, mat: paint(0x3d6f6a, 0.15, 0.2) });
    k.box(2.6, 0.012, 2.2, grass, 0, 0, 0.1);
    k.box(0.12, 0.018, 0.75, sand, 0, 0, -1.2);
    for (const x of [-0.065, 0.065]) k.box(0.012, 0.03, 0.75, sandDark, x, 0.018, -1.2);
    k.water(0.4, 0.22, -0.32, -0.62, 0.016, {});
    k.water(0.4, 0.22, 0.32, -0.62, 0.016, {});
    /** A lotus-bud prasat: corbelled tiers narrowing to a point. */
    const prasat = (r, h, x, y, z) => {
      loft(k, [[r * 2.4, r * 2.4, 0], [r * 2.2, r * 2.2, h * 0.16]], sand, x, y, z);
      const pts = [[0.001, 0]];
      const L = 9;
      for (let l = 0; l < L; l += 1) {
        const t0 = l / L;
        const t1 = (l + 1) / L;
        const f = (t) => r * (1 - t ** 1.25) ** 0.9 * (1 + 0.1 * Math.sin(Math.PI * t));
        pts.push([f(t0) * 1.08, t0 * h * 0.84], [f(t0) * 0.96, t0 * h * 0.84 + h * 0.025], [f(t1) * 1.0, t1 * h * 0.84 - 0.002]);
      }
      pts.push([0.001, h * 0.84 + h * 0.06]);
      k.lathe(pts, sandDark, x, y + h * 0.16, z, { seg: 12, ry: Math.PI / 12 });
    };
    /** A gallery: a rectangular ring of roofed colonnades with corner towers. */
    const gallery = (w, d, h, y, tower) => {
      for (const [gx, gz, len, ry] of [[0, -d / 2, w, 0], [0, d / 2, w, Math.PI], [-w / 2, 0, d, Math.PI / 2], [w / 2, 0, d, -Math.PI / 2]]) {
        const g = k.group(gx, y, gz, { ry });
        k.box(len, h * 0.62, 0.06, sand, 0, 0, 0, { parent: g });
        const nc = Math.round(len / 0.06);
        for (let c = 0; c < nc; c += 1) k.cyl(0.008, h * 0.62, sandDark, -len / 2 + 0.03 + ((len - 0.06) * c) / Math.max(1, nc - 1), 0, -0.045, { parent: g, seg: 6 });
        gableRoof(k, len, 0.11, h * 0.38, roofStone, 0, h * 0.62, -0.02, { parent: g });
      }
      if (tower) for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) prasat(tower * 0.3, tower, x, y + h * 0.3, z);
      // A gopura in the middle of the front.
      loft(k, [[0.16, 0.12, 0], [0.12, 0.1, h * 1.1], [0.05, 0.05, h * 1.6]], sand, 0, y, -d / 2);
    };
    gallery(1.5, 1.25, 0.11, 0.012, 0.16);
    loft(k, [[1.05, 0.88, 0], [1.0, 0.84, 0.1]], sand, 0, 0.012, 0.05);
    gallery(1.0, 0.84, 0.11, 0.11, 0.2);
    loft(k, [[0.62, 0.58, 0], [0.5, 0.48, 0.22]], sandDark, 0, 0.11, 0.05);
    // The steep stairs up the Bakan's faces.
    for (const [x, z, ry] of [[0, -0.27, 0], [0, 0.37, Math.PI], [-0.27, 0.05, Math.PI / 2], [0.27, 0.05, -Math.PI / 2]]) k.box(0.06, 0.3, 0.012, sand, x, 0.11, z, { ry, rx: -0.75 });
    gallery(0.5, 0.48, 0.08, 0.33, 0.27);
    // The central tower, highest of the five.
    prasat(0.085, 0.64, 0, 0.36, 0.05);
    // Sugar palms along the moat and the causeway.
    for (let i = 0; i < 26; i += 1) {
      const side = i % 2 ? 1 : -1;
      const x = side * (0.2 + ((i * 37) % 10) * 0.1);
      const z = -0.95 + ((i * 53) % 9) * 0.04;
      k.tree('palm', 0.12, x, z, { variant: i % 3, ry: i });
    }
  },

  /**
   * Patch 5A: Mehrangarh: the red sandstone fort rising sheer out of its 125 m rock ridge,
   * curtain walls with round bastions following the cliff edge, the palace with its carved
   * jharokha balconies, and the blue houses of Jodhpur crowding the foot.
   */
  mehrangarh(k) {
    const red = sandstone([182, 108, 74]);
    const redLight = sandstone([204, 136, 96]);
    const dark = paint(0x3b2a22, 0.9);
    const W = 2.6;
    const D = 1.6;
    const edgeOf = (a) => 0.8 + 0.1 * Math.sin(a * 3 + 0.5) + 0.07 * Math.sin(a * 7 + 1.3) + 0.08 * (fbm2(Math.cos(a) * 2, Math.sin(a) * 2, 1, { seed: 101, octaves: 3 }) - 0.5);
    const height = (u, v) => {
      const r = Math.hypot(u / 0.86, v / 0.36);
      const a = Math.atan2(v / 0.36, u / 0.86);
      const e = edgeOf(a);
      const cliff = smoothstep(e - r, -0.02, 0.07);
      const talus = Math.max(0, 1 - (r - e) / 0.55) ** 1.6 * 0.22 * smoothstep(r, e - 0.1, e);
      return Math.max(talus, cliff * (0.5 + 0.04 * (u + 0.5)) + 0.01 * fbm2(u * 9, v * 9, 1, { seed: 103 }));
    };
    const hAt = (x, z) => height(x / (W / 2), z / (D / 2));
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      c.set(0x9a6a4e).lerp(new THREE.Color(0x6e4a38), smoothstep(Math.sin(h * 60 + fbm2(u * 4, v * 4, 1, { seed: 104 }) * 3), 0.2, 0.9) * 0.5);
      if (sl < 0.3) c.lerp(new THREE.Color(0xa8946a), 0.6);
    }, 0, 0, { res: 140 });
    // Curtain walls along the cliff edge, a round bastion at every fourth bend.
    const n = 44;
    const ring = [];
    for (let i = 0; i <= n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const e = edgeOf(a) - 0.04;
      ring.push([Math.cos(a) * e * 0.86 * (W / 2), Math.sin(a) * e * 0.36 * (D / 2)]);
    }
    for (let i = 0; i < n; i += 1) {
      const [x0, z0] = ring[i];
      const [x1, z1] = ring[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const yy = Math.min(hAt(x0, z0), hAt(x1, z1)) - 0.06;
      const g = k.group((x0 + x1) / 2, yy, (z0 + z1) / 2, { ry: Math.atan2(-(z1 - z0), x1 - x0) });
      loft(k, [[len * 1.03, 0.06, 0], [len * 1.03, 0.04, 0.2]], red, 0, 0, 0, { parent: g });
      crenels(k, len, 0.2, -0.015, redLight, 0, 0.013);
      if (i % 3 === 0) k.cyl(0.04, 0.24, red, x0, yy, z0, { rt: 0.034, seg: 14 });
    }
    // The palace: tall sheer blocks crowned with jharokhas and kiosks, at the ridge's high end.
    const palace = [[0.55, 0.02, 0.36, 0.22, 0.36], [0.25, -0.03, 0.3, 0.2, 0.28], [-0.1, 0.02, 0.4, 0.24, 0.2], [-0.5, 0.0, 0.3, 0.22, 0.16]];
    for (const [x, z, w, d, h] of palace) {
      const y0 = hAt(x, z) - 0.02;
      k.box(w, h, d, redLight, x, y0, z);
      windowGrid(k, w * 0.9, h * 0.8, Math.round(w / 0.05), Math.max(2, Math.round(h / 0.08)), dark, x, y0 + h * 0.12, z - d / 2 - 0.002, { ww: 0.5, wh: 0.5, arch: true });
      // Jharokhas: little balconies with curved roofs along the top storey.
      for (let i = 0; i < Math.round(w / 0.08); i += 1) {
        const bx = x - w / 2 + 0.04 + i * 0.08;
        k.box(0.045, 0.035, 0.025, redLight, bx, y0 + h * 0.72, z - d / 2 - 0.012);
        k.dome(0.026, redLight, bx, y0 + h * 0.72 + 0.035, z - d / 2 - 0.012, { seg: 8, sy: 0.6 });
      }
      crenels(k, w, y0 + h, z - d / 2 + 0.01, redLight, x, 0.016);
      k.cyl(0.02, 0.03, redLight, x - w / 2 + 0.03, y0 + h, z - d / 2 + 0.03, { seg: 8 });
      k.dome(0.024, redLight, x - w / 2 + 0.03, y0 + h + 0.03, z - d / 2 + 0.03, { seg: 10 });
    }
    // The blue city at the foot (Brahmin blue, a few white and ochre houses).
    const blues = [paint(0x4f73b8, 0.85), paint(0x6d8fd0, 0.85), paint(0x3d5f9e, 0.85), paint(0x8fb0e0, 0.85), paint(0xe8e2d6, 0.85), paint(0xd0a46a, 0.85)];
    for (let i = 0, placed = 0; i < 2400 && placed < 420; i += 1) {
      const x = ((i * 0.7548776) % 1 - 0.5) * W * 0.96;
      const z = ((i * 0.5698403) % 1 - 0.5) * D * 0.96;
      const y = hAt(x, z);
      if (y > 0.09 || z > 0.35) continue;
      const w = 0.022 + ((i * 13) % 7) * 0.004;
      const h = 0.018 + ((i * 7) % 5) * 0.008;
      k.box(w, h, w * (0.8 + ((i * 3) % 4) * 0.12), blues[i % 7 === 0 ? 4 : i % 11 === 0 ? 5 : i % 4], x, y - 0.01, z, { ry: ((i * 17) % 8) * 0.06 - 0.2 });
      placed += 1;
    }
  },

  /**
   * Patch 5A: Harmandir Sahib: the gilded upper storey and fluted lotus dome over the inlaid
   * marble lower storey, corner kiosks, in the middle of the Amrit Sarovar; the causeway to
   * the Darshani Deori gate, the marble walkway and the white arcades round the pool.
   */
  'golden-temple'(k) {
    const m = marble();
    const g = gold();
    const goldDark = paint(0xb08a2e, 0.4, 0.8);
    const dark = paint(0x3a3226, 0.9);
    const inlay = paint(0x9b6b4a, 0.8);
    const W = 2.7;
    k.water(W - 0.5, W - 0.5, 0, 0, 0.012, { rect: true, mat: paint(0x2f6f73, 0.15, 0.2) });
    // The parikrama: a marble walkway round the pool, and the white arcades outside it.
    for (const [x, z, w, d] of [[0, -W / 2 + 0.12, W, 0.24], [0, W / 2 - 0.12, W, 0.24], [-W / 2 + 0.12, 0, 0.24, W - 0.48], [W / 2 - 0.12, 0, 0.24, W - 0.48]]) k.box(w, 0.018, d, m, x, 0, z);
    const arcadeSide = (x, z, len, ry, gap) => {
      const grp = k.group(x, 0, z, { ry });
      k.box(len, 0.11, 0.12, m, 0, 0, 0, { parent: grp });
      windowGrid(k, len * 0.96, 0.1, Math.round(len / 0.07), 2, dark, 0, 0.008, -0.061, { parent: grp, ww: 0.5, wh: 0.55, arch: true, skip: (c) => gap && Math.abs(c - Math.round(len / 0.07) / 2) < 2 });
      for (let i = 0; i < Math.round(len / 0.32); i += 1) k.dome(0.022, m, -len / 2 + 0.16 + i * 0.32, 0.11, 0, { parent: grp, seg: 10 });
    };
    arcadeSide(0, W / 2 + 0.06, W + 0.24, Math.PI, false);
    arcadeSide(-W / 2 - 0.06, 0, W, Math.PI / 2, false);
    arcadeSide(W / 2 + 0.06, 0, W, -Math.PI / 2, false);
    arcadeSide(-0.75, -W / 2 - 0.06, 1.0, 0, false);
    arcadeSide(0.75, -W / 2 - 0.06, 1.0, 0, false);
    // The Darshani Deori gate and the causeway with its gilded lamps.
    k.box(0.36, 0.2, 0.16, m, 0, 0, -W / 2 - 0.04);
    k.box(0.24, 0.08, 0.15, g, 0, 0.2, -W / 2 - 0.04);
    k.lathe([[0.001, 0], [0.07, 0], [0.08, 0.04], [0.06, 0.08], [0.02, 0.12], [0.005, 0.15]], g, 0, 0.28, -W / 2 - 0.04, { seg: 16 });
    k.arcade(0.2, 0.15, 0.01, 1, dark, 0, 0.01, -W / 2 - 0.125);
    k.box(0.1, 0.022, W / 2 - 0.3, m, 0, 0, -W / 4 - 0.1);
    for (let i = 0; i < 6; i += 1) for (const x of [-0.05, 0.05]) {
      const z = -W / 2 + 0.3 + i * 0.16;
      k.cyl(0.004, 0.05, goldDark, x, 0.022, z, { seg: 6 });
      k.sphere(0.009, g, x, 0.074, z, { seg: 8, rings: 6 });
    }
    // The temple: a marble platform, the inlaid marble storey, the gilded storey, the dome.
    k.box(0.62, 0.03, 0.62, m, 0, 0, 0);
    k.box(0.5, 0.26, 0.5, m, 0, 0.03, 0);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const fx = -Math.sin(ry) * 0.252;
      const fz = -Math.cos(ry) * 0.252;
      windowGrid(k, 0.44, 0.22, 5, 1, goldDark, fx, 0.06, fz, { ry, ww: 0.55, wh: 0.7, arch: true, depth: 0.006 });
      k.box(0.46, 0.012, 0.004, inlay, fx, 0.05, fz, { ry });
      k.box(0.46, 0.012, 0.004, inlay, fx, 0.27, fz, { ry });
      windowGrid(k, 0.38, 0.16, 5, 1, goldDark, -Math.sin(ry) * 0.222, 0.32, -Math.cos(ry) * 0.222, { ry, ww: 0.5, wh: 0.7, arch: true, depth: 0.006 });
    }
    k.box(0.44, 0.22, 0.44, g, 0, 0.29, 0);
    // Parapet with a row of little domes, and a kiosk on each corner.
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      for (let i = -2; i <= 2; i += 1) {
        const x = Math.cos(ry) * i * 0.08 - Math.sin(ry) * 0.21;
        const z = -Math.sin(ry) * i * 0.08 - Math.cos(ry) * 0.21;
        k.cyl(0.012, 0.03, g, x, 0.51, z, { seg: 8 });
        k.lathe([[0.001, 0], [0.016, 0], [0.018, 0.012], [0.008, 0.03], [0.001, 0.045]], g, x, 0.54, z, { seg: 10 });
      }
    }
    for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [0.19, 0.19], [-0.19, 0.19]]) {
      for (const [dx, dz] of [[-0.022, -0.022], [0.022, -0.022], [0.022, 0.022], [-0.022, 0.022]]) k.cyl(0.005, 0.07, g, x + dx, 0.51, z + dz, { seg: 6 });
      k.box(0.06, 0.008, 0.06, g, x, 0.58, z);
      drapedLathe(k, [[0.035, 0], [0.036, 0.015], [0.026, 0.045], [0.01, 0.07], [0.002, 0.09]], g, x, 0.588, z, { folds: 10, amp: 0.08, sz: 1, seg: 30 });
    }
    // The inverted-lotus dome: fluted, swelling from its drum to a tall finial.
    k.cyl(0.15, 0.05, g, 0, 0.51, 0, { seg: 24 });
    drapedLathe(k, [[0.15, 0], [0.18, 0.04], [0.19, 0.09], [0.16, 0.16], [0.1, 0.23], [0.045, 0.28], [0.02, 0.31]], g, 0, 0.56, 0, { folds: 16, amp: 0.05, sz: 1, seg: 64 });
    k.lathe([[0.02, 0], [0.032, 0.02], [0.012, 0.05], [0.02, 0.07], [0.006, 0.1], [0.002, 0.14]], g, 0, 0.87, 0, { seg: 12 });
  },


  /**
   * Patch 5A: the Great Wall at Mutianyu: battered stone walls with crenellated parapets
   * riding the crests of forested mountains, square watchtowers at every rise.
   */
  'great-wall'(k) {
    const st = stone([166, 158, 142]);
    const stDark = stone([132, 126, 114]);
    const tile = paint(0x55524d, 0.8);
    const W = 2.6;
    const D = 1.6;
    const crest = (x) => 0.12 * Math.sin(x * 2.2 + 0.4) + 0.06 * Math.sin(x * 5.1);
    const ridgeH = (x) => 0.58 + 0.26 * Math.sin(x * 1.9 + 0.6) + 0.1 * Math.sin(x * 4.4 + 1.2);
    const height = (u, v) => {
      const x = (u * W) / 2;
      const z = (v * D) / 2;
      const main = ridgeH(x) * Math.exp(-(((z - crest(x)) / 0.32) ** 2)) * (1 - smoothstep(Math.abs(u), 0.85, 1.05) * 0.6);
      const back = (0.75 + 0.2 * Math.sin(x * 2.7)) * Math.exp(-(((z - 0.6) / 0.25) ** 2));
      return Math.max(main, back) * (0.95 + 0.1 * fbm2(u * 5, v * 5, 1, { seed: 111 }));
    };
    const hAt = (x, z) => height(x / (W / 2), z / (D / 2));
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      c.set(0x3f6a36).lerp(new THREE.Color(0x6c8a46), fbm2(u * 9, v * 9, 1, { seed: 113 }) * 0.6);
      c.lerp(new THREE.Color(0x8a8270), smoothstep(sl, 0.55, 0.8) * 0.7);
    }, 0, 0, { res: 150 });
    // The wall along the crest: short pitched segments, the parapet on the outer side.
    const pts = [];
    for (let x = -1.18; x <= 1.18; x += 0.04) pts.push([x, crest(x), hAt(x, crest(x))]);
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [x0, z0, y0] = pts[i];
      const [x1, z1, y1] = pts[i + 1];
      const run = Math.hypot(x1 - x0, z1 - z0);
      const len = Math.hypot(run, y1 - y0);
      const g = k.group((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { ry: Math.atan2(-(z1 - z0), x1 - x0) });
      const s = k.group(0, 0, 0, { parent: g, rz: Math.atan2(y1 - y0, run) });
      k.box(len * 1.04, 0.09, 0.05, st, 0, -0.06, 0, { parent: s });
      k.box(len * 1.04, 0.022, 0.006, stDark, 0, 0.03, -0.022, { parent: s });
      k.box(len * 1.04, 0.012, 0.006, stDark, 0, 0.03, 0.022, { parent: s });
      for (const dx of [-len * 0.25, len * 0.25]) k.box(len * 0.18, 0.012, 0.006, stDark, dx, 0.052, -0.022, { parent: s });
    }
    // Broadleaf forest on the slopes below the wall.
    for (let i = 0, n = 0; i < 900 && n < 160; i += 1) {
      const x = (((i * 0.7548776) % 1) - 0.5) * W * 0.92;
      const z = (((i * 0.5698403) % 1) - 0.5) * D * 0.92;
      if (Math.abs(z - crest(x)) < 0.09 || hAt(x, z) < 0.05) continue;
      k.tree(i % 4 ? 'broadleaf' : 'pine', 0.07, x, z, { y: hAt(x, z) - 0.006, variant: i % 3, ry: i });
      n += 1;
    }
    // Watchtowers on the rises (two storeys, arched windows, some with a tiled pavilion).
    for (let i = 2; i < pts.length - 2; i += 7) {
      const [x, z, y] = pts[i];
      k.box(0.09, 0.1, 0.09, st, x, y - 0.04, z);
      windowGrid(k, 0.08, 0.05, 3, 1, paint(0x2b2824, 0.9), x, y + 0.01, z - 0.046, { ww: 0.35, wh: 0.7, arch: true });
      crenels(k, 0.09, y + 0.06, z - 0.04, stDark, x, 0.014);
      crenels(k, 0.09, y + 0.06, z + 0.04, stDark, x, 0.014);
      if (i % 3 === 2) hipRoof(k, 0.06, 0.05, 0.035, tile, x, y + 0.06, z, { overhang: 0.012, flare: 1, ridgeW: 0.02 });
    }
  },

  /**
   * Patch 5A: Fushimi Inari Taisha: thousands of vermilion torii in twin tunnels winding up
   * the cedar-forested Mount Inari, the two-storey Rōmon gate and the main hall at its foot.
   */
  'fushimi-inari'(k) {
    const red = paint(0xe8501e, 0.55);
    const black = paint(0x23201e, 0.8);
    const white = paint(0xf1ece2, 0.85);
    const bark = paint(0x4b3f37, 0.85);
    const W = 2.4;
    const D = 2.2;
    const height = (u, v) => {
      const r = Math.hypot(u * 1.05, (v - 0.35) * 1.1) * (1 + 0.18 * (fbm2(u * 2.5, v * 2.5, 1, { seed: 92, octaves: 3 }) - 0.5));
      const mount = Math.max(0, 1 - r) ** 1.2 * (0.9 + 0.2 * fbm2(u * 3, v * 3, 1, { seed: 91 }));
      const spur = Math.max(0, 1 - Math.hypot(u + 0.45, v - 0.1) / 0.5) ** 2 * 0.25;
      return Math.max(mount, spur) * smoothstep(v, -0.8, -0.35);
    };
    const hAt = (x, z) => height(x / (W / 2), z / (D / 2));
    k.terrain(W, D, height, (h, sl, u, v, c) => c.set(0x3f6b34).lerp(new THREE.Color(0x2e5229), fbm2(u * 8, v * 8, 1, { seed: 93 })), 0, 0, { res: 120 });
    // The torii tunnels: one gate every few metres along the paths winding up the slope.
    const paths = [];
    const path = (t, off) => {
      const z = -0.62 + 1.25 * t;
      const x = 0.32 * Math.sin(t * 7.5) * (1 - 0.5 * t) + off;
      return [x, z];
    };
    for (const off of [-0.045, 0.045]) {
      const pts = [];
      let last = null;
      for (let t = 0; t <= 1; t += 0.0015) {
        const p = path(t, t < 0.55 ? off : off * 0.2);
        if (t >= 0.55 && off > 0) break;
        if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.019) continue;
        pts.push(p);
        last = p;
      }
      paths.push(pts);
    }
    for (const pts of paths) {
      for (let i = 1; i < pts.length - 1; i += 1) {
        const [x, z] = pts[i];
        const dx = pts[i + 1][0] - pts[i - 1][0];
        const dz = pts[i + 1][1] - pts[i - 1][1];
        torii(k, 0.07, 0.075, red, black, x, hAt(x, z) - 0.004, z, Math.atan2(dx, dz));
      }
    }
    const nearPath = (x, z) => paths.some((pts) => pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.085));
    // Cedar and broadleaf forest over the mountain, clear of the gates.
    for (let i = 0, n = 0; i < 900 && n < 220; i += 1) {
      const x = (fbm2(i * 1.7, 3, 1, { seed: 95 }) - 0.5) * 2.6 * 0.9;
      const z = -0.3 + (((i * 0.6180339) % 1) * 1.4);
      if (Math.abs(x) > W / 2 - 0.08 || nearPath(x, z) || hAt(x, z) < 0.05) continue;
      k.tree(i % 3 ? 'pine' : 'broadleaf', 0.09, x, z, { y: hAt(x, z) - 0.005, variant: i % 3, ry: i });
      n += 1;
    }
    // The Rōmon gate: two storeys, vermilion frame, white walls, a sweeping roof.
    const gate = k.group(0, 0, -0.82);
    k.box(0.34, 0.012, 0.16, stone([170, 164, 150]), 0, 0, 0, { parent: gate });
    for (const x of [-0.13, -0.045, 0.045, 0.13]) for (const z of [-0.05, 0.05]) k.cyl(0.008, 0.1, red, x, 0.012, z, { parent: gate, seg: 8 });
    for (const x of [-0.13, 0.13]) k.box(0.08, 0.085, 0.1, white, x, 0.02, 0, { parent: gate });
    k.box(0.32, 0.02, 0.14, red, 0, 0.11, 0, { parent: gate });
    hipRoof(k, 0.3, 0.12, 0.04, bark, 0, 0.13, 0, { parent: gate, overhang: 0.05, flare: 1 });
    k.box(0.22, 0.05, 0.09, red, 0, 0.165, 0, { parent: gate });
    hipRoof(k, 0.22, 0.09, 0.07, bark, 0, 0.215, 0, { parent: gate, overhang: 0.05, flare: 1, ridgeW: 0.04 });
    // The two guardian foxes and the main hall behind the gate.
    for (const x of [-0.12, 0.12]) {
      k.box(0.03, 0.04, 0.03, stone([160, 156, 148]), x, 0, -0.95);
      k.sphere(0.014, stone([160, 156, 148]), x, 0.055, -0.955, { seg: 8, rings: 6 });
    }
    const hall = k.group(0, hAt(0, -0.62), -0.62);
    k.box(0.5, 0.015, 0.22, stone([170, 164, 150]), 0, 0, 0, { parent: hall });
    k.box(0.46, 0.07, 0.18, white, 0, 0.015, 0, { parent: hall });
    for (let i = 0; i < 8; i += 1) k.cyl(0.006, 0.075, red, -0.21 + i * 0.06, 0.015, -0.092, { parent: hall, seg: 6 });
    k.box(0.47, 0.012, 0.19, red, 0, 0.085, 0, { parent: hall });
    hipRoof(k, 0.46, 0.18, 0.09, paint(0x55705e, 0.6), 0, 0.095, 0, { parent: hall, overhang: 0.06, flare: 1, ridgeW: 0.1 });
  },

  /**
   * Patch 5A: Himeji, the White Heron: the main keep's five roofs over white plaster
   * storeys, chidori gables and a kara gable on the front, gold shachihoko on the ridge, on
   * its curved ishigaki stone base; three lesser keeps and the corridor turrets round the
   * inner court, white walls and turrets on the hill's terraces, pines and cherries.
   */
  himeji(k) {
    const white = paint(0xf3f1ea, 0.85);
    const tile = paint(0x5d646d, 0.7);
    const ridge = paint(0xe9e6de, 0.8);
    const dark = paint(0x2a2826, 0.9);
    const ishi = stone([156, 150, 140]);
    const hillH = 0.4;
    const height = (u, v) => {
      const r = Math.hypot(u, v * 1.15);
      // Terraced hill: stone-faced steps up to the keep's plateau.
      const base = hillH * (1 - smoothstep(r, 0.16, 0.95)) ** 0.9;
      const step = (rr, hh) => hh * smoothstep(rr - r, -0.015, 0.015);
      return Math.max(0, base * 0.8 + step(0.5, hillH * 0.12) + step(0.3, hillH * 0.08)) + 0.006 * fbm2(u * 9, v * 9, 1, { seed: 81 });
    };
    k.terrain(
      2.4,
      2.0,
      height,
      (h, sl, u, v, c) => {
        c.set(0x6f8f4a).lerp(new THREE.Color(0x4f6e3a), fbm2(u * 7, v * 7, 1, { seed: 82 }) * 0.8);
        c.lerp(new THREE.Color(0x9c978c), smoothstep(sl, 0.45, 0.7));
      },
      0,
      0,
      { res: 120 },
    );
    const top = height(0, 0);

    /** One storey: battered white walls, a row of windows, and its roof with flared eaves. */
    const storey = (w, d, h, y, x, z, roofH, o = {}) => {
      loft(k, [[w, d, 0], [w * 0.97, d * 0.97, h]], white, x, y, z);
      for (const [ry, len, off] of [[0, w, d / 2], [Math.PI, w, d / 2], [Math.PI / 2, d, w / 2], [-Math.PI / 2, d, w / 2]]) {
        const fx = x + Math.sin(ry) * -off * 1.004;
        const fz = z + Math.cos(ry) * -off * 1.004;
        windowGrid(k, len * 0.8, h * 0.6, Math.max(2, Math.round(len / 0.045)), 1, dark, fx, y + h * 0.22, fz, { ry, ww: 0.4, wh: 0.5, depth: 0.004 });
      }
      hipRoof(k, w * 0.97, d * 0.97, roofH, tile, x, y + h, z, { overhang: o.eave ?? w * 0.14, flare: 1, ridgeW: o.ridgeW ?? 0 });
      return y + h + roofH * 0.55;
    };
    /** A chidori gable on a roof slope, facing out along ry. */
    const gable = (w, h, x, y, z, ry) => {
      const g = k.group(x, y, z, { ry });
      gableRoof(k, w * 0.55, w, h, tile, 0, 0, 0, { parent: g, ry: Math.PI / 2, overhang: w * 0.06 });
      k.prism([[-w * 0.42, 0], [w * 0.42, 0], [0, h * 0.8]], 0.006, white, 0, 0.002, -w * 0.28, { parent: g });
      return g;
    };

    // The ishigaki: curved stone walls, steep at the top and flaring at the foot.
    const bw = 0.3;
    const bd = 0.23;
    loft(k, [[bw + 0.1, bd + 0.1, 0], [bw + 0.05, bd + 0.05, 0.06], [bw + 0.015, bd + 0.015, 0.12], [bw, bd, 0.165]], ishi, 0, top - 0.02, 0);
    let y = top + 0.145;
    const levels = [
      [0.28, 0.215, 0.08, 0.04],
      [0.25, 0.19, 0.068, 0.036],
      [0.215, 0.165, 0.062, 0.034],
      [0.18, 0.14, 0.058, 0.032],
      [0.145, 0.112, 0.06, 0.07],
    ];
    levels.forEach(([w, d, h, rh], i) => {
      const last = i === levels.length - 1;
      const yRoof = y + h;
      y = storey(w, d, h, y, 0, 0, rh, { ridgeW: last ? 0.05 : 0, eave: last ? 0.03 : w * 0.13 });
      if (i === 1 || i === 3) {
        // Chidori gables on the long faces, a pair on the sides.
        gable(0.1, 0.05, 0, yRoof + 0.006, -d / 2 - 0.01, 0);
        gable(0.1, 0.05, 0, yRoof + 0.006, d / 2 + 0.01, Math.PI);
      }
      if (i === 2) {
        gable(0.08, 0.045, -w * 0.25, yRoof + 0.006, -d / 2 - 0.01, 0);
        gable(0.08, 0.045, w * 0.25, yRoof + 0.006, -d / 2 - 0.01, 0);
        gable(0.085, 0.045, w / 2 + 0.01, yRoof + 0.006, 0, -Math.PI / 2);
        gable(0.085, 0.045, -w / 2 - 0.01, yRoof + 0.006, 0, Math.PI / 2);
      }
      if (i === 0) {
        // The kara gable: a curved, bow-shaped hood over the front.
        k.cyl(0.05, 0.12, tile, 0, yRoof + 0.012, -d / 2 - 0.035, { rz: Math.PI / 2, seg: 14, t0: 0, tl: Math.PI, sy: 0.45 });
      }
    });
    // White ridge caps and the gold shachihoko at each end of the top ridge.
    k.box(0.08, 0.008, 0.01, ridge, 0, y + 0.012, 0);
    for (const x of [-0.042, 0.042]) k.box(0.01, 0.022, 0.008, gold(), x, y + 0.012, 0);

    // The three lesser keeps and the corridor turrets closing the inner court behind.
    const lesser = [[0.3, 0.2, 0.65], [0.05, 0.36, 0.58], [-0.28, 0.24, 0.6]];
    for (const [x, z, s] of lesser) {
      loft(k, [[0.2 * s + 0.06, 0.16 * s + 0.06, 0], [0.2 * s, 0.16 * s, 0.1]], ishi, x, top - 0.02, z);
      let yy = top + 0.08;
      yy = storey(0.2 * s, 0.16 * s, 0.07 * s, yy, x, z, 0.035 * s, { eave: 0.02 });
      yy = storey(0.17 * s, 0.135 * s, 0.065 * s, yy, x, z, 0.035 * s, { eave: 0.018 });
      storey(0.13 * s, 0.1 * s, 0.06 * s, yy, x, z, 0.05 * s, { eave: 0.016, ridgeW: 0.02 });
    }
    for (const [a, b] of [[[0.12, 0.08], [0.3, 0.2]], [[0.3, 0.2], [0.05, 0.36]], [[0.05, 0.36], [-0.28, 0.24]], [[-0.28, 0.24], [-0.12, 0.08]]]) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      const g = k.group((a[0] + b[0]) / 2, top + 0.06, (a[1] + b[1]) / 2, { ry });
      k.box(len, 0.06, 0.06, white, 0, 0, 0, { parent: g });
      hipRoof(k, len, 0.06, 0.03, tile, 0, 0.06, 0, { parent: g, overhang: 0.012, flare: 1 });
    }

    // Walls with tiled copings and corner turrets on the terraces below.
    const wallRing = (R, hz, gap) => {
      const n = 28;
      for (let i = 0; i < n; i += 1) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        const am = (a0 + a1) / 2;
        if (Math.abs(Math.atan2(Math.sin(am + Math.PI / 2), Math.cos(am + Math.PI / 2))) < gap) continue;
        const p0 = [Math.cos(a0) * R * 1.2, (Math.sin(a0) * R) / 1.15];
        const p1 = [Math.cos(a1) * R * 1.2, (Math.sin(a1) * R) / 1.15];
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        const mx = (p0[0] + p1[0]) / 2;
        const mz = (p0[1] + p1[1]) / 2;
        const yy = height(mx / 1.2, mz / 1.0);
        const g = k.group(mx, yy - 0.005, mz, { ry: Math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0]) });
        k.box(len * 1.02, hz, 0.014, white, 0, 0, 0, { parent: g });
        gableRoof(k, len * 1.02, 0.022, 0.012, tile, 0, hz, 0, { parent: g });
        if (i % 7 === 3) {
          k.box(0.07, 0.05, 0.06, white, 0, 0, 0.02, { parent: g });
          hipRoof(k, 0.07, 0.06, 0.03, tile, 0, 0.05, 0.02, { parent: g, overhang: 0.012, flare: 1 });
        }
      }
    };
    wallRing(0.285, 0.035, 0.25);
    wallRing(0.485, 0.03, 0.18);

    // The approach: the gate, pines on the slopes and the cherries round the foot.
    for (let i = 0; i < 46; i += 1) {
      const a = (i / 46) * Math.PI * 2 + Math.sin(i * 7.1) * 0.08;
      const r = 0.62 + 0.3 * ((i * 37) % 10) / 10;
      const x = Math.cos(a) * r * 1.2;
      const z = Math.sin(a) * r;
      if (z < -0.35 && Math.abs(x) < 0.25) continue;
      const front = z < 0;
      k.tree(front && i % 2 ? 'cherry' : 'pine', front && i % 2 ? 0.06 : 0.1, x, z, { y: height(x / 1.2, z / 1.0) - 0.004, variant: i % 3, ry: i });
    }
  },

  'mt-fuji'(k) {
    // Patch 4B: the volcano itself rises in the Asian horizon (terrain/ground.js), wide and
    // graceful at its real slopes; here, in front of it, Arakurayama's wooded hillside with the
    // five-storey Chureito Pagoda (about 30 m), its stairs and its cherry trees.
    const hillMat = foliage(0x4d6b3c);
    k.rock(0.5, hillMat, 0.05, 0, 0.95, { sx: 1.0, sy: 0.34, sz: 0.9, seed: 252, jag: 0.18 });
    const px = 0.05;
    const pz = 0.82;
    const base = 0.14;
    // The stone terrace the pagoda stands on, cut into the hill, and the stairway up to it.
    k.box(0.3, 0.05, 0.26, stone([168, 158, 144]), px, base - 0.04, pz);
    for (let i = 0; i < 8; i += 1) k.box(0.07, 0.02, 0.03, stone([150, 142, 130]), px, i * 0.016, pz - 0.36 + i * 0.03);
    // Five storeys, each a little narrower, every one under a flared tiled eave.
    const red = paint(0xc9381f, 0.55);
    const white = paint(0xf1ebe0, 0.7);
    const tile = paint(0x34323a, 0.6);
    let y = base + 0.01;
    for (let i = 0; i < 5; i += 1) {
      const w = 0.12 - i * 0.012;
      const h = i === 0 ? 0.07 : 0.052;
      k.box(w, h, w, i % 2 ? red : white, px, y, pz);
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.01, h, 0.01, red, px + (dx * w) / 2, y, pz + (dz * w) / 2);
      pagodaRoof(k, w * 1.9, 0.034, tile, px, y + h, pz);
      y += h + 0.034;
    }
    // Sorin: the bronze spire with its rings.
    k.cyl(0.005, 0.12, gold(), px, y, pz, { seg: 6 });
    for (let i = 0; i < 6; i += 1) k.cyl(0.012 - i * 0.001, 0.004, gold(), px, y + 0.016 + i * 0.015, pz, { seg: 8 });
    k.sphere(0.008, gold(), px, y + 0.125, pz, { seg: 8, rings: 6 });
    // Cherry blossom round the pagoda and down the hillside, pines behind.
    const cherries = [[-0.18, 0.7, 0.16], [0.28, 0.68, 0.15], [0.32, 0.95, 0.17], [-0.22, 0.98, 0.14], [-0.05, 0.48, 0.13], [0.2, 0.46, 0.13], [-0.38, 0.8, 0.15], [0.42, 0.8, 0.14]];
    cherries.forEach(([x, z, h], i) => k.tree('cherry', h, x, z, { y: Math.abs(x - px) < 0.4 && z > 0.55 ? 0.1 : 0.03, variant: i % 3, ry: i * 1.3 }));
    k.tree('pine', 0.2, -0.1, 1.2, { y: 0.06, variant: 1 });
    k.tree('pine', 0.18, 0.25, 1.22, { y: 0.06, variant: 2 });
  },
};
