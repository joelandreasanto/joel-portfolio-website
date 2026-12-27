/* ============================================================================
   TOURIST TRAP — LANDMARKS: THE AMERICAS (14)
   South & Central: Chichen Itza · Angel Falls · Cristo Redentor · Iguazu ·
   Mount Fitz Roy · Machu Picchu · Plaza de Armas Arequipa · Isla del Sol
   North: Yellowstone (steaming geysers) · Golden Gate Bridge · Statue of
   Liberty (torch lit at night). Fitz Roy, Lake Louise, Half Dome and the
   Grand Canyon are heightmap terrain (terrain/wonders.js).

   Patch 4B: the Golden Gate's deck runs lengthwise along the tile edge
   across a broad strait, between Art Deco stepped twin towers and parabolic
   main cables with close-set suspenders; only its deck lamps and aviation
   beacons light up, plus a faint floodlit wash on the towers. Cristo keeps
   a gentle uplight instead of a glowing statue. Mountains stand at natural
   slopes; El Misti rises on the Andes horizon behind Arequipa.
   ============================================================================ */

import * as THREE from 'three';
import { foliage, nightGlow, paint, stone, upLight } from '../materials.js';
import { waterMaterial } from './kit.js';
import { fbm2, smoothstep } from '../terrain/noise.js';
import { drapedLathe, gableRoof, limb, loft, rainbow, starOutline, steamPlume, windowGrid } from './pieces.js';

export const AMERICAS = {
  /**
   * Patch 5A: El Castillo, Chichén Itzá: nine battered terraces with their recessed panels,
   * a stair of 91 steps up each face between serpent balustrades, the temple of Kukulcán on
   * the summit with its three doorways, on the great plaza ringed by jungle.
   */
  'chichen-itza'(k) {
    const lime = stone([206, 198, 178]);
    const limeDark = stone([168, 160, 142]);
    const dark = paint(0x2f2a24, 0.9);
    k.box(3.2, 0.006, 2.6, paint(0x8a9a5a, 0.95), 0, 0, 0);
    const base = 1.83;
    const topW = 0.6;
    const pyrH = 0.78;
    const L = 9;
    for (let i = 0; i < L; i += 1) {
      const w0 = base - ((base - topW) * i) / L;
      const w1 = base - ((base - topW) * (i + 1)) / L;
      const y0 = (pyrH * i) / L;
      const y1 = (pyrH * (i + 1)) / L;
      loft(k, [[w0, w0, y0], [w0 - 0.025, w0 - 0.025, y0 + (y1 - y0) * 0.55], [w1 + 0.01, w1 + 0.01, y0 + (y1 - y0) * 0.6], [w1 + 0.01, w1 + 0.01, y1]], i % 2 ? lime : limeDark, 0, 0, 0);
    }
    // The four stairs and their serpent balustrades.
    const run = (base - topW) / 2;
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const g = k.group(0, 0, 0, { ry });
      k.prism([[base / 2 + 0.06, 0], [topW / 2 - 0.02, 0], [topW / 2 - 0.02, pyrH]], 0.28, lime, 0, 0, 0, { parent: g, ry: Math.PI / 2 });
      for (const s of [-1, 1]) k.prism([[base / 2 + 0.08, 0], [topW / 2 - 0.02, 0], [topW / 2 - 0.02, pyrH + 0.02], [base / 2 + 0.06, 0.04]], 0.035, limeDark, s * 0.158, 0, 0, { parent: g, ry: Math.PI / 2 });
      for (let st = 0; st < 22; st += 1) {
        const t = (st + 0.5) / 22;
        k.box(0.28, 0.004, 0.012, limeDark, 0, t * pyrH, -(base / 2 + 0.06 - t * (run + 0.08)) + 0.004, { parent: g });
      }
      if (ry === 0) for (const s of [-1, 1]) k.box(0.05, 0.05, 0.08, limeDark, s * 0.16, 0, -base / 2 - 0.09, { parent: g });
    }
    // The temple of Kukulcán on the summit.
    k.box(0.42, 0.17, 0.42, lime, 0, pyrH, 0);
    k.box(0.44, 0.04, 0.44, limeDark, 0, pyrH + 0.13, 0);
    for (const x of [-0.11, 0, 0.11]) k.box(0.06, 0.09, 0.01, dark, x, pyrH + 0.01, -0.212);
    k.box(0.4, 0.03, 0.4, lime, 0, pyrH + 0.17, 0);
    // Jungle round the plaza.
    for (let i = 0; i < 70; i += 1) {
      const a = (i / 70) * Math.PI * 2;
      const r = 1.45 + ((i * 37) % 10) * 0.03;
      k.tree(i % 5 ? 'broadleaf' : 'palm', 0.22, Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.85, { variant: i % 3, ry: i });
    }
  },



  iguazu(k) {
    const W = 3.0;
    const D = 2.2;
    const z0 = 0.05;
    const R = 0.42;
    // Patch 5A: the brink wraps round the viewer like an amphitheatre, the Devil's Throat at its head.
    const outer = (x) => {
      const ax = Math.abs(x);
      return z0 + (0.05 * Math.sin(x * 4.3) + 0.035 * Math.sin(x * 9.1)) * smoothstep(ax, R, R + 0.2) - 0.34 * Math.max(0, (ax - R) / (1.5 - R)) ** 1.3;
    };
    const lip = (x) => (Math.abs(x) < R ? z0 + Math.sqrt(R * R - x * x) : outer(x));
    const throatAt = (x) => 1 - smoothstep(Math.abs(x), R - 0.02, R + 0.06);
    const height = (u, v) => {
      const x = (u * W) / 2;
      const z = (v * D) / 2;
      const l = lip(x);
      const top = smoothstep(z - l, -0.005, 0.02) * (1 - smoothstep(v, 0.8, 1));
      // A forested ledge splits the outer falls into two tiers; the Throat drops the full height.
      const ledge = smoothstep(z - (l - 0.08), -0.005, 0.015) * (0.46 + 0.03 * fbm2(u * 9, v * 9, 1, { seed: 192 })) * (1 - throatAt(x));
      const nearEdge = Math.min(z0, outer(x)) - 0.26 - 0.05 * Math.sin(x * 5) - 0.03 * Math.sin(x * 11);
      const near = (1 - smoothstep(z, nearEdge - 0.02, nearEdge + 0.02)) * (0.34 - 0.28 * smoothstep(v, -0.4, -1) + 0.03 * fbm2(u * 6, v * 6, 1, { seed: 191 }));
      return Math.max(0.03, top * 0.92, ledge, near);
    };
    const hAt = (x, z) => height(x / (W / 2), z / (D / 2));
    const moss = new THREE.Color(0x35532c);
    const basalt = new THREE.Color(0x3d3a31);
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      c.set(0x2f5a2a).lerp(new THREE.Color(0x467a36), fbm2(u * 9, v * 9, 1, { seed: 193 }));
      // The walls between the falls are dark basalt hung with green.
      if (sl > 0.5) c.copy(basalt).lerp(moss, 0.35 + 0.6 * fbm2(u * 7, h * 20, 1, { seed: 194 }));
      if (h < 0.05) c.set(0x6a7a5c);
    }, 0, 0, { res: 200 });
    // The river above the brink (a flat sheet cut to the horseshoe), and the river below.
    const outline = [[-W / 2 + 0.02, -(0.8 * D) / 2]];
    for (let i = 0; i <= 60; i += 1) {
      const x = -W / 2 + 0.02 + ((W - 0.04) * i) / 60;
      outline.push([x, -(lip(x) + 0.004)]);
    }
    outline.push([W / 2 - 0.02, -(0.8 * D) / 2]);
    k.prism(outline, 0.004, waterMaterial(), 0, 0.925, 0, { rx: -Math.PI / 2 });
    for (let i = 0; i < 12; i += 1) {
      const x0 = -W / 2 + 0.05 + ((W - 0.1) * i) / 12;
      const x1 = x0 + (W - 0.1) / 12;
      const zn = Math.min(z0, outer(x0), outer(x1)) - 0.12;
      k.water(x1 - x0 + 0.02, 0.2, (x0 + x1) / 2, zn - 0.06, 0.035, { rect: true });
    }
    k.water(R * 1.9, R * 1.9, 0, z0, 0.035, { circle: true });
    const sheet = (x0, x1, full) => {
      const xm = (x0 + x1) / 2;
      const zA = lip(x0);
      const zB = lip(x1);
      const ry = Math.atan2(-(zB - zA), x1 - x0);
      const w = Math.hypot(x1 - x0, zB - zA) * 0.84;
      const zm = (zA + zB) / 2;
      if (full) {
        k.falls(w, 0.89, xm, 0.035, zm - 0.004, { ry });
        return;
      }
      // Two tiers: the upper falls drop to the ledge, the lower ones from it to the river,
      // a little wider where the water spreads over the ledge.
      k.falls(w, 0.45, xm, 0.475, zm - 0.004, { ry });
      // Not every upper fall carries on below the ledge; some spread out, some split in two.
      const r = Math.abs(Math.sin(xm * 37.1));
      if (r < 0.3) return;
      const zl = lip(xm) - 0.08 - 0.004;
      if (r > 0.75) {
        k.falls(w * 0.5, 0.45, xm - w * 0.4, 0.035, zl, { ry });
        k.falls(w * 0.45, 0.45, xm + w * 0.45, 0.035, zl, { ry });
      } else k.falls(w * 1.3, 0.45, xm + w * 0.15, 0.035, zl, { ry });
    };
    for (let i = 0; i < 14; i += 1) if (i % 5 !== 2) sheet(-R + (2 * R * i) / 14, -R + (2 * R * (i + 1)) / 14, true);
    // The outer falls: separate cascades of every width with forested brinks between them.
    const gaps = [];
    for (let x = -1.42, i = 0; x < 1.4; i += 1) {
      const w = 0.03 + Math.abs(Math.sin(i * 2.3)) * 0.13;
      if (Math.abs(x) > R + 0.05 && Math.abs(x + w) > R + 0.05) sheet(x, x + w, false);
      gaps.push([x + w, x + w + 0.06 + Math.abs(Math.sin(i * 1.7 + 0.4)) * 0.2]);
      x = gaps.at(-1)[1];
    }
    for (let i = 0; i < 5; i += 1) steamPlume(k, -0.25 + i * 0.12, 0.05, z0 + 0.15, { count: 8, height: 1.1, spread: 0.2, size: 0.4 });
    for (const x of [-1.05, -0.7, 0.75, 1.1]) steamPlume(k, x, 0.05, outer(x) - 0.12, { count: 4, height: 0.5, spread: 0.12, size: 0.24 });
    rainbow(k, 0.32, 0, 0.45, z0 - 0.2);
    // The catwalk out to the brink of the Devil's Throat.
    const steel = paint(0x6a6e72, 0.6, 0.3);
    for (let i = 0; i < 8; i += 1) k.box(0.03, 0.006, 0.07, steel, -0.62 + i * 0.03, 0.94, 0.62 - i * 0.065);
    // Jungle on the brinks between the falls, on the ledges, the islands and the near rim.
    for (const [a, b] of gaps) {
      if (Math.abs(a) < R + 0.05 || Math.abs(b) < R + 0.05) continue;
      for (let t = 0; t < 3; t += 1) {
        const x = a + ((b - a) * (t + 0.5)) / 3;
        k.tree('jungleTree', 0.06, x, lip(x) + 0.03, { y: 0.91, variant: t, ry: x * 9 });
        k.tree('jungleTree', 0.05, x, lip(x) - 0.05, { y: hAt(x, lip(x) - 0.05) - 0.006, variant: t + 1, ry: x * 7 });
      }
    }
    for (let i = 0, n = 0; i < 1400 && n < 220; i += 1) {
      const x = (((i * 0.7548776) % 1) - 0.5) * W * 0.95;
      const z = (((i * 0.5698403) % 1) - 0.5) * D * 0.95;
      const y = hAt(x, z);
      if (y < 0.12 || (y > 0.9 && z < lip(x) + 0.12)) continue;
      if (y > 0.9 && i % 3 === 0) continue;
      k.tree(i % 4 ? 'jungleTree' : 'palm', 0.06 + (i % 3) * 0.01, x, z, { y: y - 0.006, variant: i % 3, ry: i });
      n += 1;
    }
  },

  /**
   * Patch 5A: Machu Picchu: the granite citadel on its saddle with the green main plaza,
   * roofless houses and thatched halls, the Temple of the Sun's curved wall, the agricultural
   * terraces stepping down the front of the ridge, and Huayna Picchu's sugarloaf behind.
   */
  'machu-picchu'(k) {
    const W = 2.4;
    const D = 2.2;
    const granite = stone([150, 146, 136]);
    const thatch = paint(0x7d6a4a, 0.95);
    const plateau = 0.58;
    const height = (u, v) => {
      const ridge = plateau * Math.exp(-((u / 0.46) ** 4)) * smoothstep(v, -0.95, -0.2);
      // Only the slope just below the city is stepped into terraces.
      const band = ridge > plateau * 0.62 && u < 0.05 && u > -0.46 && v < 0.1;
      const steps = 6;
      const t = ((ridge - plateau * 0.6) / (plateau * 0.4)) * steps;
      const stepped = plateau * 0.6 + ((Math.floor(t) + smoothstep(t - Math.floor(t), 0.8, 1)) / steps) * plateau * 0.4;
      const terr = band ? stepped : ridge;
      const hp = Math.hypot(u - 0.05, (v - 0.52) * 1.05) / 0.42;
      const huayna = hp < 1 ? (1 - hp) ** 0.72 * (0.95 + 0.1 * fbm2(u * 6, v * 6, 1, { seed: 171 })) : 0;
      const valley = 0.04 * fbm2(u * 5, v * 5, 1, { seed: 173 });
      return Math.max(terr, huayna, valley + 0.02);
    };
    const hAt = (x, z) => height(x / (W / 2), z / (D / 2));
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      c.set(0x2f5d2c).lerp(new THREE.Color(0x3f7034), fbm2(u * 9, v * 9, 1, { seed: 175 }));
      const terraced = u < 0.06 && u > -0.48 && v < 0.12 && h < plateau - 0.01 && h > plateau * 0.6;
      if (terraced && sl < 0.25) c.set(0x7aa84e).lerp(new THREE.Color(0x8fb85c), fbm2(u * 12, v * 12, 1, { seed: 176 }) * 0.5);
      if (terraced && sl > 0.5) c.set(0x8d877a);
      if (h > 0.75 && sl > 0.55) c.lerp(new THREE.Color(0x6e6a62), 0.6);
    }, 0, 0, { res: 170 });
    // The citadel: houses round the plaza, some thatched, walls of fitted granite.
    const room = (x, z, w, d, roofed, ry) => {
      const y = hAt(x, z) - 0.004;
      const g = k.group(x, y, z, { ry });
      for (const [bx, bz, bw, bd] of [[0, -d / 2, w, 0.01], [0, d / 2, w, 0.01], [-w / 2, 0, 0.01, d], [w / 2, 0, 0.01, d]]) k.box(bw, 0.045, bd, granite, bx, 0, bz, { parent: g });
      if (roofed) gableRoof(k, w, d, 0.05, thatch, 0, 0.045, 0, { parent: g, overhang: 0.008 });
    };
    let n = 0;
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        for (const side of [-1, 1]) {
          const x = side * (0.16 + col * 0.1);
          const z = -0.08 + row * 0.1;
          if (Math.abs(x) > 0.52) continue;
          room(x, z, 0.085, 0.065, (n * 7) % 5 < 2, ((n * 3) % 3) * 0.08 - 0.08);
          n += 1;
        }
      }
    }
    // The Temple of the Sun's curved tower and the Intihuatana on its mound.
    k.cyl(0.05, 0.06, granite, -0.12, hAt(-0.12, -0.2) - 0.005, -0.2, { seg: 14, t0: 0.4, tl: Math.PI * 1.4 });
    k.cyl(0.04, 0.03, granite, 0.1, hAt(0.1, 0.25) - 0.004, 0.25, { seg: 10, rt: 0.03 });
    k.box(0.012, 0.03, 0.012, granite, 0.1, hAt(0.1, 0.25) + 0.026, 0.25);
    // A few llamas grazing the terraces, trees on the steep jungle slopes.
    for (let i = 0, t = 0; i < 400 && t < 70; i += 1) {
      const x = (((i * 0.7548776) % 1) - 0.5) * W * 0.95;
      const z = (((i * 0.5698403) % 1) - 0.5) * D * 0.95;
      const y = hAt(x, z);
      if ((Math.abs(x / (W / 2)) < 0.5 && z / (D / 2) < 0.3 && y > plateau * 0.55) || y > 0.92) continue;
      k.tree('jungleTree', 0.09, x, z, { y: y - 0.006, variant: i % 3, ry: i });
      t += 1;
    }
  },

  /**
   * Patch 5A: the Basilica Cathedral of Arequipa: the long white sillar front filling the
   * plaza's north side, its columned portals and the two arcaded bell towers with their
   * domed lanterns; the Plaza de Armas with its palms and bronze fountain, the two-storey
   * portales on its sides. El Misti stands on the Andes horizon behind (terrain/ground.js).
   */
  arequipa(k) {
    const sillar = stone([240, 236, 226]);
    const sillarShade = stone([220, 214, 202]);
    const dark = paint(0x3a3a3c, 0.9);
    const z0 = 0.35;
    // The cathedral front: two storeys of columns and arches, the portals, the towers.
    k.box(1.9, 0.36, 0.26, sillar, 0, 0, z0);
    windowGrid(k, 1.8, 0.32, 15, 2, dark, 0, 0.02, z0 - 0.132, { ww: 0.4, wh: 0.6, arch: true });
    for (let i = 0; i < 16; i += 1) {
      const x = -0.9 + i * 0.12;
      k.cyl(0.012, 0.16, sillarShade, x, 0.0, z0 - 0.14, { seg: 8 });
      k.cyl(0.01, 0.14, sillarShade, x, 0.18, z0 - 0.14, { seg: 8 });
    }
    k.box(1.94, 0.025, 0.28, sillarShade, 0, 0.16, z0);
    k.box(1.94, 0.03, 0.28, sillarShade, 0, 0.36, z0);
    for (const x of [-0.3, 0, 0.3]) {
      k.box(0.16, 0.26, 0.03, sillarShade, x, 0, z0 - 0.145);
      k.arcade(0.12, 0.2, 0.01, 1, dark, x, 0, z0 - 0.162, { open: 0.75 });
      k.prism([[-0.09, 0], [0.09, 0], [0, 0.05]], 0.03, sillarShade, x, 0.26, z0 - 0.145);
    }
    for (const x of [-0.82, 0.82]) {
      k.box(0.22, 0.6, 0.22, sillar, x, 0, z0 - 0.01);
      for (let lv = 0; lv < 2; lv += 1) {
        const y = 0.6 + lv * 0.15;
        const w = 0.2 - lv * 0.03;
        k.box(w, 0.13, w, sillar, x, y, z0 - 0.01);
        for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) k.arcade(w * 0.8, 0.1, 0.006, 2, dark, x - Math.sin(ry) * (w / 2 + 0.001), y + 0.01, z0 - 0.01 - Math.cos(ry) * (w / 2 + 0.001), { ry, open: 0.6 });
        k.box(w + 0.02, 0.015, w + 0.02, sillarShade, x, y + 0.13, z0 - 0.01);
      }
      k.dome(0.075, sillar, x, 0.905, z0 - 0.01, { seg: 16 });
      k.cyl(0.02, 0.05, sillar, x, 0.975, z0 - 0.01, { seg: 8 });
      k.box(0.006, 0.04, 0.004, dark, x, 1.02, z0 - 0.01);
      k.box(0.024, 0.006, 0.004, dark, x, 1.045, z0 - 0.01);
    }
    // The plaza: lawns and palms round the bronze fountain, the portales on three sides.
    k.box(1.7, 0.008, 1.1, stone([196, 186, 168]), 0, 0, -0.45);
    for (const [x, z] of [[-0.45, -0.25], [0.45, -0.25], [-0.45, -0.7], [0.45, -0.7]]) k.box(0.62, 0.012, 0.34, paint(0x6f9a4c, 0.95), x, 0.008, z);
    for (let i = 0; i < 14; i += 1) k.tree('palm', 0.32, -0.75 + (i % 7) * 0.25, -0.12 - Math.floor(i / 7) * 0.72, { variant: i % 3, ry: i });
    const bronze = paint(0x5f5240, 0.4, 0.6);
    k.cyl(0.12, 0.03, sillarShade, 0, 0.008, -0.47, { seg: 20 });
    k.cyl(0.03, 0.1, bronze, 0, 0.03, -0.47, { seg: 10 });
    k.cyl(0.07, 0.012, bronze, 0, 0.09, -0.47, { seg: 14 });
    k.cyl(0.015, 0.06, bronze, 0, 0.1, -0.47, { seg: 8 });
    for (const [x, ry, len] of [[-0.95, Math.PI / 2, 1.1], [0.95, -Math.PI / 2, 1.1]]) {
      k.box(0.14, 0.26, len, sillar, x + Math.sign(x) * 0.05, 0, -0.45);
      k.arcade(len, 0.12, 0.012, 9, dark, x - Math.sign(x) * 0.023, 0, -0.45, { ry, open: 0.62 });
      k.arcade(len, 0.12, 0.012, 9, dark, x - Math.sign(x) * 0.023, 0.13, -0.45, { ry, open: 0.62 });
    }
  },


  /**
   * Patch 5A: Yellowstone: the Grand Prismatic Spring's deep blue eye ringed by turquoise,
   * green, yellow and the orange-rust mats streaming out over the white sinter, its drifting
   * steam and boardwalk; Old Faithful's sinter cone erupting about every 45 s; lodgepole pines.
   */
  yellowstone(k) {
    // The real height (40 m) is Old Faithful's plume: the basin and its 110 m spring keep
    // their true proportion to it.
    k.root.userData.refHeight = 1;
    const W = 3.6;
    const D = 3.0;
    const pu = -0.18;
    const pv = 0.0;
    const rOf = (u, v) => Math.hypot((u - pu) / 0.52, (v - pv) / 0.5);
    const height = (u, v) => {
      const r = rOf(u, v);
      const apron = 0.012 * Math.max(0, 1 - Math.abs(r - 0.6) / 0.9);
      const cone = Math.max(0, 1 - Math.hypot(u - 0.62, v - 0.3) / 0.07) ** 1.4 * 0.05;
      return 0.006 + apron + cone;
    };
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      const r = rOf(u, v);
      const a = Math.atan2(v - pv, u - pu);
      const streak = fbm2(Math.cos(a) * 3 + 10, Math.sin(a) * 3, 1, { seed: 181, octaves: 3 }) * 0.5 + fbm2(a * 6, r * 2, 1, { seed: 182 }) * 0.5;
      const reach = 0.95 + streak * 0.9;
      c.set(0xd8d4c6);
      if (r < reach) c.lerp(new THREE.Color(0xb4562a), smoothstep(reach - r, 0, 0.25) * 0.9);
      if (r < 0.5) c.set(0xd58a2e);
      if (r < 0.38) c.set(0xe8c442);
      if (r < 0.3) c.set(0x7fb27a);
      if (r < 0.26) c.set(0x58b8c0);
      const cone = Math.hypot(u - 0.62, v - 0.3);
      if (cone < 0.16) c.set(0xcfcabb).lerp(new THREE.Color(0xa8a090), smoothstep(cone, 0.05, 0.2) * 0.5);
      if (r > 1.6) c.set(0x9c9a7a).lerp(new THREE.Color(0x6f8050), smoothstep(r, 1.6, 2.2));
    }, 0, 0, { res: 160 });
    // The deep blue eye, the steam, the boardwalk.
    k.water(0.52 * W * 0.47, 0.5 * D * 0.47, pu * (W / 2), pv * (D / 2), 0.022, { mat: paint(0x1f6fb2, 0.1, 0.1) });
    steamPlume(k, pu * (W / 2), 0.03, pv * (D / 2), { count: 12, height: 0.35, spread: 0.7, size: 0.5 });
    const plank = paint(0x7a5a3a, 0.9);
    for (let i = 0; i < 40; i += 1) {
      const a = Math.PI * 0.95 + (i / 40) * Math.PI * 1.1;
      const x = pu * (W / 2) + Math.cos(a) * 0.98 * 1.15;
      const z = pv * (D / 2) + Math.sin(a) * 0.8 * 1.15;
      k.box(0.1, 0.006, 0.03, plank, x, 0.02, z, { ry: -a + Math.PI / 2 });
    }
    // Patch 9: Old Faithful erupts dramatically every 14 seconds with a bright spraying water/steam jet,
    // plus two staggered flanking geysers so the basin is constantly alive with real eruptions!
    const ox = 0.62 * (W / 2);
    const oz = 0.3 * (D / 2);
    steamPlume(k, ox, 0.06, oz, {
      count: 26,
      height: 1.15,
      spread: 0.11,
      size: 0.24,
      strength: (t) => {
        const p = (t % 14) / 14;
        return p < 0.45 ? 0.22 + 0.78 * Math.sin((p / 0.45) * Math.PI) : 0.22;
      },
    });
    k.cyl(0.036, 0.028, stone([206, 200, 186]), ox, 0.045, oz, { seg: 10, rt: 0.02 });
    // Staggered flanking geysers spraying jets into the air.
    for (const [x, z, phase, hG] of [[0.34, -0.52, 4.5, 0.78], [-0.95, 0.56, 9.2, 0.66], [0.82, -0.32, 1.8, 0.54]]) {
      k.cyl(0.024, 0.018, stone([200, 194, 180]), x, 0.015, z, { seg: 8, rt: 0.014 });
      steamPlume(k, x, 0.03, z, {
        count: 14,
        height: hG,
        spread: 0.075,
        size: 0.19,
        strength: (t) => {
          const p = ((t + phase) % 12) / 12;
          return p < 0.4 ? 0.18 + 0.82 * Math.sin((p / 0.4) * Math.PI) : 0.18;
        },
      });
    }
    // Lodgepole pines round the basin, a few standing dead in the runoff.
    for (let i = 0, n = 0; i < 600 && n < 90; i += 1) {
      const x = (((i * 0.7548776) % 1) - 0.5) * W * 0.96;
      const z = (((i * 0.5698403) % 1) - 0.5) * D * 0.96;
      const r = rOf(x / (W / 2), z / (D / 2));
      if (r < 1.7 && !(r > 1.2 && i % 9 === 0)) continue;
      if (Math.hypot(x - ox, z - oz) < 0.3) continue;
      k.tree(r < 1.7 ? 'deadTree' : 'pine', r < 1.7 ? 0.25 : 0.5, x, z, { variant: i % 3, ry: i });
      n += 1;
    }
  },

  'golden-gate'(k, ctx) {
    // The strait runs out to sea behind the bridge; the deck runs lengthwise, parallel to the tile
    // edge, from the Marin headlands (left) to San Francisco (right). Site units ≈ 1.9 km across:
    // the 1280 m main span is compressed a little, the towers keep their slender Art Deco build.
    k.water(1.32, 1.5, 0, 1.05, 0.02);
    const orange = paint(0xc0362c, 0.55);
    const towerMat = upLight(0xc0362c, { peak: 0.1, color: 0xff8a5a });
    const concrete = stone([170, 166, 158]);
    const hills = foliage(0x7a8a52);
    k.rock(0.3, hills, -0.62, 0, 0.98, { sx: 0.55, sy: 0.38, sz: 1.3, seed: 191 });
    k.rock(0.22, hills, -0.55, 0, 1.25, { sx: 0.7, sy: 0.5, sz: 1.0, seed: 193 });
    k.rock(0.28, foliage(0x8a9a62), 0.62, 0, 0.98, { sx: 0.5, sy: 0.22, sz: 1.2, seed: 192 });
    const water = 0.02;
    const deckY = water + 0.062;
    const towerX = 0.33;
    const topY = water + 0.205;
    const half = 0.017; // half the deck's width
    // The towers: two tapering legs in four stepped stages, Art Deco portal struts between them.
    for (const x of [-towerX, towerX]) {
      k.box(0.05, water + 0.018, 0.075, concrete, x, 0, 1.0); // the pier
      const stages = [[0.0115, 0.32], [0.0102, 0.26], [0.0092, 0.22], [0.0082, 0.2]];
      for (const dz of [-half, half]) {
        let y = water + 0.018;
        stages.forEach(([w, f]) => {
          const h = (topY - water - 0.018) * f;
          k.box(w, h, w * 1.25, towerMat, x, y, 1.0 + dz);
          y += h;
        });
      }
      // Portal struts: below the deck, then three stepped bracings above it, the crown on top.
      for (const [y, h] of [[deckY - 0.03, 0.012], [deckY + 0.045, 0.01], [deckY + 0.085, 0.009], [topY - 0.02, 0.014]]) {
        k.box(0.009, h, half * 2, towerMat, x, y, 1.0);
        k.box(0.006, h * 0.45, half * 2 + 0.004, towerMat, x, y + h, 1.0);
      }
      k.box(0.012, 0.006, 0.006, orange, x, topY, 1.0 - half);
      k.box(0.012, 0.006, 0.006, orange, x, topY, 1.0 + half);
      ctx.anchors.beacons.push({ position: ctx.toWorld(x, topY + 0.01, 1.0 - half), color: 0xff3b30 });
      ctx.anchors.beacons.push({ position: ctx.toWorld(x, topY + 0.01, 1.0 + half), color: 0xff3b30 });
    }
    // The deck and its stiffening truss, landing on the headlands at both ends.
    k.box(1.24, 0.007, half * 2.2, orange, 0, deckY, 1.0);
    k.box(1.24, 0.009, half * 1.9, paint(0x8e2a22, 0.6), 0, deckY - 0.009, 1.0);
    for (const sx of [-1, 1]) k.box(0.05, deckY - 0.012, 0.03, concrete, sx * 0.6, 0, 1.0); // anchorages
    // Main cables: parabolas from tower top to mid-span, the side spans down to the anchorages.
    const cableY = (x) => {
      const ax = Math.abs(x);
      if (ax <= towerX) return deckY + 0.012 + (topY - deckY - 0.012) * (ax / towerX) ** 2;
      const t = (ax - towerX) / (0.6 - towerX);
      return topY + (deckY + 0.01 - topY) * (2 * t - t * t);
    };
    for (const dz of [-half, half]) {
      const pts = [];
      for (let i = 0; i <= 48; i += 1) {
        const x = -0.6 + (1.2 * i) / 48;
        pts.push(new THREE.Vector3(x, cableY(x), 1.0 + dz));
      }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.0028, 5, false), orange);
      k.root.add(tube);
      // Vertical suspenders, closely spaced.
      for (let x = -0.58; x <= 0.581; x += 0.024) {
        const top = cableY(x);
        if (top - deckY < 0.006 || Math.abs(Math.abs(x) - towerX) < 0.01) continue;
        k.box(0.0012, top - deckY, 0.0012, orange, x, deckY, 1.0 + dz);
      }
    }
    // Deck lamps along both kerbs: small real light sources after dusk.
    for (let x = -0.56; x <= 0.561; x += 0.08) for (const dz of [-half, half]) ctx.anchors.lamps.push({ position: ctx.toWorld(x, deckY + 0.02, 1.0 + dz) });
    steamPlume(k, 0.35, 0.05, 1.5, { count: 6, height: 0.2, spread: 1.0, size: 0.7 }); // the fog rolling in
  },

  /**
   * Patch 5A: Liberty Enlightening the World at true proportions. Height units: 1 = 93 m,
   * ground to torch. Liberty Island (lawns, paths, trees, the pier) in its harbour; Fort Wood's
   * eleven-point granite star (7 % of the height); the stepped concrete base and Hunt's granite
   * pedestal with its loggias and cornice (up to 50 %); then the copper statue (46 m): a draped
   * robe falling to the feet, her right arm raised with the gilded flame, the tablet of July IV
   * held against her left side, the seven-ray crown. She faces the board (site −z).
   */
  'statue-of-liberty'(k) {
    const Z = 1.05;
    const granite = stone([186, 178, 166]);
    const graniteDark = stone([150, 143, 132]);
    const concrete = stone([206, 200, 188]);
    const copper = paint(0x77b8a0, 0.62);
    const copperDark = paint(0x5f9c86, 0.7);
    const gilt = paint(0xd9b04a, 0.35, 0.6);
    const lawn = paint(0x6f9a4c, 0.95);
    const path = paint(0xd8d0bd, 0.9);

    // The harbour round the island, then the island itself (a low lawn with a sea wall).
    k.water(3.2, 2.7, 0, Z, 0.01);
    k.terrain(
      2.5,
      2.05,
      (u, v) => 0.03 * THREE.MathUtils.smoothstep(1 - Math.hypot(u * 1.02, v * 1.08), 0, 0.14),
      (h, sl, u, v, c) => c.set(h < 0.012 ? 0x9a948a : 0x6f9a4c),
      0,
      Z + 0.05,
      { res: 64 },
    );
    // Paths: the promenade ring and the walk from the pier to the fort.
    k.cyl(0.66, 0.004, path, 0, 0.03, Z, { seg: 48 });
    k.cyl(0.6, 0.006, lawn, 0, 0.031, Z, { seg: 48 });
    k.box(0.08, 0.004, 0.72, path, 0, 0.032, Z - 0.6);
    // The pier and the ferry dock facing the board.
    k.box(0.5, 0.02, 0.09, graniteDark, 0.25, 0, Z - 0.98);
    k.box(0.08, 0.02, 0.22, graniteDark, 0.05, 0, Z - 0.86);
    // Trees along the island's edge (they keep real heights: about a sixth of the pedestal).
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2 + 0.11;
      if (Math.abs(Math.sin(a)) > 0.94 && Math.cos(a) < 0) continue;
      k.tree('broadleaf', 0.09, Math.cos(a) * 0.86, Z + Math.sin(a) * 0.72, { variant: i % 3 });
    }

    // Fort Wood: the eleven-point star, granite walls with a parapet, a lawn inside.
    k.prism(starOutline(11, 0.5, 0.36, Math.PI / 2), 0.065, granite, 0, 0.0625, Z, { rx: -Math.PI / 2 });
    k.prism(starOutline(11, 0.47, 0.335, Math.PI / 2), 0.008, lawn, 0, 0.095, Z, { rx: -Math.PI / 2 });
    k.prism(starOutline(11, 0.5, 0.36, Math.PI / 2), 0.012, graniteDark, 0, 0.101, Z, { rx: -Math.PI / 2, holes: [starOutline(11, 0.48, 0.345, Math.PI / 2)] });

    // The stepped concrete base (to 20 %).
    k.box(0.34, 0.035, 0.34, concrete, 0, 0.095, Z);
    k.box(0.3, 0.04, 0.3, concrete, 0, 0.13, Z);
    k.cyl(0.2, 0.05, concrete, 0, 0.17, Z, { rt: 0.18, seg: 4, ry: Math.PI / 4 });
    // Hunt's granite pedestal (to 50 %): plinth, shaft with loggias, cornice and parapet.
    k.box(0.24, 0.05, 0.24, granite, 0, 0.215, Z);
    k.cyl(0.165, 0.16, granite, 0, 0.265, Z, { rt: 0.145, seg: 4, ry: Math.PI / 4 });
    for (let side = 0; side < 4; side += 1) {
      const g = k.group(0, 0, Z, { ry: (side * Math.PI) / 2 });
      // A loggia on each face: a dark recess between two pairs of columns, under a cornice band.
      k.box(0.11, 0.06, 0.01, graniteDark, 0, 0.35, -0.106, { parent: g });
      for (const cx of [-0.045, -0.025, 0.025, 0.045]) k.cyl(0.006, 0.06, granite, cx, 0.35, -0.112, { parent: g, seg: 6 });
      k.box(0.13, 0.008, 0.02, granite, 0, 0.41, -0.11, { parent: g });
      // Rusticated block courses on the lower shaft.
      for (let r = 0; r < 4; r += 1) k.box(0.2 - r * 0.012, 0.004, 0.006, graniteDark, 0, 0.275 + r * 0.018, -0.12 + r * 0.004, { parent: g });
    }
    k.box(0.25, 0.022, 0.25, granite, 0, 0.42, Z);
    k.box(0.22, 0.03, 0.22, granite, 0, 0.442, Z);
    k.box(0.235, 0.012, 0.235, graniteDark, 0, 0.472, Z);
    k.box(0.2, 0.022, 0.2, granite, 0, 0.484, Z);

    // The statue (46 m), feet at 0.505.
    const fig = k.group(0, 0.505, Z);
    // Robe: a draped column from the hem to the shoulders, a mantle (toga) over it.
    drapedLathe(
      k,
      [
        [0.001, 0],
        [0.07, 0.002],
        [0.074, 0.03],
        [0.068, 0.09],
        [0.06, 0.16],
        [0.055, 0.2],
        [0.058, 0.25],
        [0.062, 0.275],
        [0.058, 0.295],
        [0.032, 0.305],
        [0.001, 0.31],
      ],
      copper,
      0,
      0,
      0,
      { parent: fig, folds: 11, amp: 0.09, sz: 0.74 },
    );
    // The mantle sweeping from her left shoulder down across the body.
    const mantle = drapedLathe(
      k,
      [
        [0.001, 0.12],
        [0.064, 0.125],
        [0.066, 0.2],
        [0.064, 0.27],
        [0.04, 0.29],
        [0.001, 0.295],
      ],
      copperDark,
      0.004,
      0,
      -0.003,
      { parent: fig, folds: 7, amp: 0.12, sz: 0.82 },
    );
    mantle.rotation.z = 0.12;
    // Neck and head (face to the board), hair gathered at the back.
    k.cyl(0.016, 0.03, copper, 0, 0.3, 0, { parent: fig, seg: 10 });
    k.sphere(0.03, copper, 0, 0.345, 0.002, { parent: fig, seg: 16, rings: 12, sz: 1.08 });
    k.sphere(0.022, copperDark, 0, 0.348, 0.018, { parent: fig, seg: 12, rings: 8 });
    // Crown: a diadem band and seven rays fanning up and out over the brow.
    k.cyl(0.033, 0.012, copper, 0, 0.358, 0.002, { parent: fig, seg: 16 });
    for (let i = 0; i < 7; i += 1) {
      const a = -1.15 + (i / 6) * 2.3; // spread across the front and sides
      const dir = [Math.sin(a) * 0.95, 0.42, -Math.cos(a) * 0.95];
      const base = [Math.sin(a) * 0.03, 0.366, 0.002 - Math.cos(a) * 0.03];
      limb(k, base, [base[0] + dir[0] * 0.05, base[1] + dir[1] * 0.05, base[2] + dir[2] * 0.05], 0.006, 0.0008, copper, { parent: fig, seg: 4, joint: false });
    }
    // Right arm (site +x) raised high, the torch held up and a little forward.
    const shoulderR = [0.05, 0.28, -0.004];
    const elbowR = [0.068, 0.36, -0.012];
    const handR = [0.074, 0.44, -0.02];
    limb(k, shoulderR, elbowR, 0.018, 0.015, copper, { parent: fig });
    limb(k, elbowR, handR, 0.015, 0.013, copper, { parent: fig });
    // Sleeve folds hanging from the raised arm.
    k.cone(0.03, 0.07, copperDark, 0.06, 0.255, -0.004, { parent: fig, seg: 8 });
    // The torch: handle, balcony ring, gilded flame.
    k.cyl(0.008, 0.035, copper, handR[0], handR[1], handR[2], { parent: fig, seg: 8 });
    k.cyl(0.02, 0.008, copper, handR[0], handR[1] + 0.035, handR[2], { parent: fig, rt: 0.022, seg: 14 });
    k.cyl(0.012, 0.012, gilt, handR[0], handR[1] + 0.043, handR[2], { parent: fig, rt: 0.016, seg: 10 });
    const flame = k.cone(0.014, 0.034, nightGlow(0xe0b040, { base: 0.5, peak: 3.2, color: 0xffb02e }), handR[0], handR[1] + 0.055, handR[2], { parent: fig, seg: 10 });
    flame.userData.noShadowCast = true;
    // Left arm bent, the tablet held against her side (dated JULY IV MDCCLXXVI).
    const shoulderL = [-0.05, 0.275, -0.004];
    const elbowL = [-0.064, 0.215, -0.006];
    const handL = [-0.05, 0.23, -0.04];
    limb(k, shoulderL, elbowL, 0.017, 0.015, copper, { parent: fig });
    limb(k, elbowL, handL, 0.015, 0.012, copper, { parent: fig });
    const tablet = k.box(0.05, 0.085, 0.012, copperDark, -0.058, 0.19, -0.042, { parent: fig });
    tablet.rotation.z = -0.32;
    tablet.rotation.x = 0.12;
    // Her right foot steps forward from under the hem, the broken shackle at her feet.
    k.box(0.022, 0.012, 0.04, copper, 0.028, 0, -0.06, { parent: fig });
    k.cyl(0.05, 0.006, copperDark, 0, 0, -0.01, { parent: fig, seg: 16, open: false });
  },

  /**
   * Patch 10: Empire State Building (true proportions: 381 m roof, 443 m antenna tip).
   * Five-storey Manhattan granite podium, iconic stepped Indiana limestone Art Deco setbacks,
   * brushed-aluminum vertical mullions, backlit warm windows, illuminated 86th/102nd-floor
   * mooring mast crown & tapered broadcast spire with red aviation beacon.
   */
  'empire-state'(k, ctx) {
    // Normalise roof at y = 1.0 (381 m); antenna tip reaches y = 1.163 (443 m).
    k.root.userData.refHeight = 1.0;
    const lime = stone([214, 206, 192]);
    const limeDark = stone([178, 170, 156]);
    const granite = stone([122, 118, 114]);
    const steelMat = paint(0xcad2da, 0.28, 0.65);
    const winTall = litWindows(0xd5cec0, 10, 16);
    const winMid = litWindows(0xd5cec0, 8, 8);
    const crownGlow = nightGlow(0xd8d0c0, { base: 0.25, peak: 1.45, color: 0xffe4a8 });

    // Clean Midtown plaza base + 5-storey Manhattan podium filling the full block (129 m × 60 m).
    k.box(0.42, 0.015, 0.26, granite, 0, 0, 0);
    k.box(0.36, 0.065, 0.2, limeDark, 0, 0.015, 0);
    // Flanking lower wings (floors 6–21) + recessed Fifth Avenue entrance court.
    k.box(0.32, 0.145, 0.175, winMid, 0, 0.08, 0);
    k.box(0.28, 0.045, 0.16, lime, 0, 0.225, 0);
    // Main soaring central Art Deco shaft (floors 25–72) with stepped shoulder wings.
    k.box(0.185, 0.48, 0.132, winTall, 0, 0.24, 0);
    for (const sx of [-1, 1]) {
      k.box(0.045, 0.36, 0.105, winMid, sx * 0.105, 0.24, 0);
      k.box(0.025, 0.18, 0.085, lime, sx * 0.125, 0.24, 0);
    }
    // Brushed-aluminum vertical Art Deco piers running up the central shaft.
    for (const sx of [-0.072, -0.024, 0.024, 0.072]) {
      for (const sz of [-0.067, 0.067]) k.box(0.008, 0.56, 0.006, steelMat, sx, 0.22, sz);
    }
    // Upper setbacks (floors 72–86: iconic Art Deco stepped crown).
    k.box(0.145, 0.09, 0.106, winMid, 0, 0.72, 0);
    k.box(0.112, 0.075, 0.086, crownGlow, 0, 0.81, 0);
    // 86th-floor observatory terrace rim.
    k.box(0.122, 0.014, 0.094, lime, 0, 0.885, 0);
    // Cylindrical/octagonal Art Deco mooring mast (floors 86–102) with vertical silver fins.
    k.cyl(0.038, 0.105, crownGlow, 0, 0.895, 0, { rt: 0.032, seg: 12 });
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      k.box(0.006, 0.1, 0.012, steelMat, Math.cos(a) * 0.036, 0.895, Math.sin(a) * 0.036, { ry: -a });
    }
    // 102nd-floor observation lantern dome + tapered broadcast antenna mast (to 443 m).
    k.dome(0.032, steelMat, 0, 1.0, 0, { sy: 0.7, seg: 14 });
    k.cyl(0.01, 0.07, steelMat, 0, 1.02, 0, { rt: 0.005, seg: 8 });
    k.cyl(0.0045, 0.085, steelMat, 0, 1.09, 0, { rt: 0.002, seg: 8 });
    ctx.anchors.beacons.push({ position: ctx.toWorld(0, 1.178, 0), color: 0xff3b30, blink: true });
  },
};

/** Patch 4B: nothing to release any more (the glacier lakes are heightmap wonders); kept for createLandmarks. */
export function disposeAmericas() {}
