/* ============================================================================
   TOURIST TRAP — LANDMARKS: AFRICA & MIDDLE EAST (9)
   El Jem · Deadvlei · Victoria Falls · Kilimanjaro · Ait Benhaddou · Baalbek ·
   Petra · Pyramids of Giza & Sphinx · Luxor Temple
   ============================================================================ */

import { foliage, gold, nightGlow, paint, sandstone, snowMat, stone } from '../materials.js';
import { amphitheatre, crenels, pediment, pyramid, rainbow, steamPlume } from './pieces.js';

const SAND = [214, 178, 122];
const ROSE = [196, 120, 96];

export const AFRICA = {
  'el-jem'(k) {
    const m = sandstone([206, 168, 112]);
    k.box(1.1, 0.03, 1.6, paint(0xcfb07a), 0, 0, 1.0);
    amphitheatre(k, m, 0, 1.05, 0.46, 0.36, 3, 22, 0.22, (i, t) => t === 2 && i >= 3 && i <= 8, paint(0xd8bf8a));
    // Olive-country town at its feet.
    for (const [x, z, h] of [[-0.42, 0.25, 0.12], [-0.3, 0.2, 0.09], [0.36, 0.22, 0.11], [0.44, 0.42, 0.08]]) k.box(0.1, h, 0.1, paint(0xf2ead8), x, 0, z);
  },

  deadvlei(k) {
    const dune = paint(0xd2652a, 0.95);
    const duneShade = paint(0xb9521f, 0.95);
    k.rock(1.1, dune, 0, 0, 2.2, { sx: 1.0, sy: 0.85, sz: 0.7, seed: 1, jag: 0.25 }); // Big Daddy
    k.rock(0.7, duneShade, -0.55, 0, 1.4, { sy: 0.8, seed: 2, jag: 0.3 });
    k.rock(0.6, dune, 0.6, 0, 1.3, { sy: 0.75, seed: 3, jag: 0.3 });
    k.water(1.0, 0.9, 0, 0.75, 0.015, { mat: paint(0xf0ece2, 0.9) }); // the white clay pan
    // 900-year-old camelthorns, scaled to the pan (a tree is a few metres tall under 300 m dunes).
    for (const [x, z, s] of [[-0.25, 0.6, 1], [0.15, 0.85, 0.8], [0.32, 0.5, 0.9], [-0.05, 1.0, 0.7], [-0.38, 0.95, 0.75], [0.05, 0.45, 0.65]]) {
      k.tree('deadTree', 0.09 * s, x, z, { variant: Math.round(s * 10) % 3, ry: x * 7 });
    }
  },

  'victoria-falls'(k) {
    const basalt = stone([92, 78, 66]);
    k.box(1.2, 0.7, 0.5, basalt, 0, 0, 1.55); // lip of the falls
    k.box(0.3, 0.55, 1.2, basalt, -0.48, 0, 0.75);
    k.box(0.3, 0.55, 1.2, basalt, 0.48, 0, 0.75);
    k.water(1.2, 0.8, 0, 2.1, 0.7); // the Zambezi above
    k.falls(1.0, 0.7, 0, 0, 1.3);
    k.water(0.66, 1.2, 0, 0.7, 0.04); // the gorge pool
    steamPlume(k, 0, 0.15, 1.2, { count: 12, height: 1.6, spread: 0.6, size: 0.5 });
    rainbow(k, 0.42, 0, 0.2, 1.02);
  },

  kilimanjaro(k) {
    const rockMat = stone([110, 96, 84]);
    k.lathe(
      [
        [1.3, 0],
        [1.0, 0.6],
        [0.62, 1.6],
        [0.42, 2.15],
        [0.3, 2.2],
        [0.001, 2.2],
      ],
      rockMat,
      0,
      0,
      2.3,
      { seg: 18 },
    );
    k.lathe(
      [
        [0.5, 1.95],
        [0.43, 2.16],
        [0.3, 2.23],
        [0.001, 2.23],
      ],
      snowMat(),
      0,
      0,
      2.3,
      { seg: 18 },
    );
    k.rock(0.5, paint(0x8c8a5a), 0.55, 0, 1.2, { sy: 0.35, seed: 5 });
    k.rock(0.4, paint(0x8c8a5a), -0.5, 0, 1.0, { sy: 0.35, seed: 6 });
  },

  'ait-benhaddou'(k) {
    const mud = sandstone([190, 128, 84]);
    const dark = paint(0x5a3424);
    k.rock(0.75, paint(0xb78a5a), 0, 0, 1.3, { sy: 0.55, seed: 8, jag: 0.25 });
    const blocks = [
      [0, 0.35, 1.2, 0.3, 0.42],
      [-0.25, 0.25, 0.9, 0.22, 0.34],
      [0.27, 0.25, 0.95, 0.2, 0.36],
      [-0.1, 0.12, 0.6, 0.3, 0.3],
      [0.2, 0.1, 0.55, 0.18, 0.26],
      [0.05, 0.5, 1.45, 0.16, 0.32],
    ];
    for (const [x, y, z, w, h] of blocks) {
      k.box(w, h, w, mud, x, y, z);
      k.box(w * 0.9, 0.02, w * 0.9, dark, x, y + h * 0.55, z - w * 0.02);
      crenels(k, w, y + h, z - w / 2 + 0.02, mud, x, 0.035);
    }
    // Corner towers tapering upward.
    for (const [x, z] of [[-0.38, 0.7], [0.4, 0.75], [0.0, 1.55]]) k.cyl(0.06, 0.55, mud, x, 0.2, z, { rt: 0.045, seg: 4, ry: Math.PI / 4 });
  },

  baalbek(k) {
    const gold_ = sandstone([222, 190, 132]);
    k.box(1.0, 0.3, 0.7, sandstone([200, 170, 120]), 0, 0, 1.0); // podium
    k.columns(6, 0.06, 1.35, gold_, -0.4, 0.4, 0.3, 0.95, { seg: 14 });
    k.box(1.0, 0.16, 0.2, gold_, 0, 1.65, 0.95); // entablature
    k.box(1.02, 0.05, 0.22, sandstone([190, 156, 104]), 0, 1.81, 0.95);
    // Fallen drums and the great trilithon blocks.
    k.cyl(0.06, 0.4, gold_, -0.3, 0.06, 0.45, { rz: Math.PI / 2, seg: 14 });
    k.cyl(0.06, 0.3, gold_, 0.15, 0.06, 0.4, { rz: Math.PI / 2, ry: 0.6, seg: 14 });
    k.box(0.6, 0.18, 0.24, sandstone([186, 156, 110]), 0.2, 0, 1.5);
  },

  petra(k) {
    const cliff = sandstone(ROSE);
    const carve = sandstone([210, 140, 112]);
    k.rock(1.0, cliff, 0, 0, 1.9, { sx: 0.9, sy: 1.5, sz: 0.6, seed: 9, jag: 0.4 });
    k.box(1.2, 1.9, 0.6, cliff, 0, 0, 1.55);
    const fz = 1.24;
    k.box(0.8, 0.06, 0.1, carve, 0, 0.0, fz);
    k.columns(6, 0.035, 0.55, carve, -0.32, 0.32, 0.06, fz - 0.03, { seg: 10 });
    k.box(0.76, 0.08, 0.08, carve, 0, 0.61, fz);
    pediment(k, 0.5, 0.16, 0.06, carve, 0, 0.69, fz);
    // Upper storey: the tholos flanked by broken pediments.
    k.columns(2, 0.03, 0.42, carve, -0.33, -0.19, 0.86, fz, { seg: 10 });
    k.columns(2, 0.03, 0.42, carve, 0.19, 0.33, 0.86, fz, { seg: 10 });
    k.cyl(0.1, 0.42, carve, 0, 0.86, fz + 0.02, { seg: 16 });
    k.cone(0.12, 0.14, carve, 0, 1.28, fz + 0.02, { seg: 16 });
    k.sphere(0.035, carve, 0, 1.45, fz + 0.02);
    k.box(0.2, 0.32, 0.02, paint(0x3a1c16), 0, 0.06, fz - 0.045);
  },

  giza(k) {
    // Patch 2: the three pyramids on their real diagonal (Khufu, Khafre, Menkaure stepping back),
    // a compact footprint that lets them tower 3× higher without crowding the neighbours.
    const m = sandstone(SAND);
    pyramid(k, 1.15, 1.45, m, 0.15, 1.45);
    pyramid(k, 1.02, 1.34, sandstone([206, 170, 116]), -0.28, 2.45, 0.06);
    pyramid(k, 0.55, 0.7, m, 0.3, 3.1);
    k.cone(0.065, 0.08, gold(), 0.15, 1.37, 1.45, { seg: 4, ry: Math.PI / 4 });
    k.cone(0.09, 0.168, sandstone([236, 220, 190]), -0.28, 1.235, 2.45, { seg: 4, ry: Math.PI / 4 }); // Khafre's casing stones
    // The Sphinx guarding the plateau, facing the board.
    const sph = k.group(-0.32, 0, 0.55, { ry: 0 });
    k.box(0.16, 0.12, 0.5, m, 0, 0, 0.05, { parent: sph });
    k.box(0.12, 0.17, 0.12, m, 0, 0.08, -0.2, { parent: sph });
    k.box(0.15, 0.06, 0.1, m, 0, 0.18, -0.19, { parent: sph });
    for (const x of [-0.05, 0.05]) k.box(0.04, 0.04, 0.14, m, x, 0, -0.3, { parent: sph });
  },

  luxor(k) {
    const m = sandstone([212, 176, 120]);
    const lit = nightGlow(0xd4ae74, { base: 0, peak: 0.45, color: 0xffa64a });
    // Pylon gateway: two battered towers.
    for (const x of [-0.27, 0.27]) k.cyl(0.24, 0.85, lit, x, 0, 1.0, { rt: 0.17, seg: 4, ry: Math.PI / 4, sz: 0.45 });
    k.box(0.16, 0.5, 0.1, m, 0, 0, 1.0);
    // Obelisk with a gilded pyramidion.
    k.cyl(0.045, 0.95, m, -0.42, 0, 0.55, { rt: 0.03, seg: 4, ry: Math.PI / 4 });
    k.cone(0.042, 0.08, gold(), -0.42, 0.95, 0.55, { seg: 4, ry: Math.PI / 4 });
    // Seated colossi.
    for (const x of [-0.12, 0.12]) {
      k.box(0.1, 0.16, 0.12, m, x, 0, 0.78);
      k.box(0.08, 0.14, 0.07, m, x, 0.16, 0.8);
      k.sphere(0.035, m, x, 0.34, 0.8);
    }
    // Papyrus colonnade beyond the gate.
    for (const z of [1.35, 1.55, 1.75]) k.columns(5, 0.045, 0.6, lit, -0.36, 0.36, 0, z, { seg: 10 });
    k.box(0.85, 0.07, 0.6, m, 0, 0.6, 1.55);
    k.water(1.2, 0.45, 0, 2.3, 0.02); // the Nile
    k.box(0.6, 0.05, 0.05, foliage(0x4f7a3a), 0, 0.0, 2.05);
  },
};

