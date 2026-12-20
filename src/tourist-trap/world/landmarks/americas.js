/* ============================================================================
   TOURIST TRAP — LANDMARKS: THE AMERICAS (14)
   South & Central: Chichen Itza · Angel Falls · Cristo Redentor · Iguazu ·
   Mount Fitz Roy · Machu Picchu · Plaza de Armas Arequipa · Isla del Sol
   North: Lake Louise · Yellowstone (steaming geysers) · Half Dome ·
   Grand Canyon · Golden Gate Bridge · Statue of Liberty (torch lit at night)
   ============================================================================ */

import * as THREE from 'three';
import { foliage, litWindows, marble, nightGlow, paint, roof, sandstone, snowMat, stone } from '../materials.js';
import { waterMaterial } from './kit.js';
import { cableBetween, robedFigure, steamPlume } from './pieces.js';

let glacierMat = null;
const glacierWater = () => {
  if (!glacierMat) {
    glacierMat = waterMaterial().clone();
    glacierMat.color.set(0x2ec4c9);
  }
  return glacierMat;
};

export const AMERICAS = {
  'chichen-itza'(k) {
    const m = sandstone([196, 182, 150]);
    const levels = [];
    for (let i = 0; i < 9; i += 1) levels.push([0.95 - i * 0.075, 0.085]);
    const top = k.tiers(levels.map(([w, h]) => [w, h, w]), m, 0, 0, 1.25);
    // Four staircases climbing to the temple.
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const g = k.group(0, 0, 1.25, { ry });
      k.prism([[0, 0], [0.42, 0], [0.03, top]], 0.13, sandstone([186, 170, 138]), 0, 0, -0.04, { parent: g, ry: Math.PI / 2 });
    }
    k.box(0.24, 0.2, 0.24, m, 0, top, 1.25);
    k.box(0.27, 0.035, 0.27, sandstone([170, 156, 126]), 0, top + 0.2, 1.25);
    k.box(0.07, 0.11, 0.02, paint(0x2a2018), 0, top, 1.12);
  },

  'angel-falls'(k) {
    const tepui = stone([120, 84, 72]);
    k.box(1.1, 1.9, 0.9, tepui, 0, 0, 2.2);
    k.rock(0.7, foliage(0x2e6a2c), 0, 1.75, 2.2, { sx: 0.8, sy: 0.15, seed: 121 }); // forest on the summit
    k.falls(0.07, 1.85, 0.1, 0.05, 1.74);
    k.rock(0.5, foliage(0x2e6a2c), -0.4, 0, 1.2, { sy: 0.6, seed: 122 });
    k.rock(0.45, foliage(0x2e6a2c), 0.45, 0, 1.25, { sy: 0.55, seed: 123 });
    k.water(0.4, 0.3, 0.1, 1.5, 0.03);
    steamPlume(k, 0.1, 0.1, 1.6, { count: 8, height: 0.6, spread: 0.25, size: 0.3 });
  },

  'cristo-redentor'(k) {
    const granite = stone([96, 104, 92]);
    k.peak(0.75, 1.6, foliage(0x3a6b38), 0, 1.6, { seg: 8, jag: 0.3, sz: 0.8 }); // Corcovado
    k.peak(0.4, 0.75, granite, 0.5, 0.9, { seg: 7, jag: 0.4, seed: 3 }); // Sugarloaf
    const soap = nightGlow(0xe8e4da, { base: 0, peak: 0.55, color: 0xfff1d8 });
    k.box(0.12, 0.12, 0.12, soap, 0, 1.58, 1.6);
    const fig = robedFigure(k, 0.55, soap, 0, 1.7, 1.6, { ry: Math.PI });
    k.box(0.52, 0.06, 0.06, soap, 0, 0.35, 0, { parent: fig.group }); // arms wide open
  },

  iguazu(k) {
    const basalt = stone([96, 80, 66]);
    const jungle = foliage(0x2f6a32);
    // The Devil's Throat: a horseshoe of falling water.
    k.cyl(0.62, 0.55, basalt, 0, 0, 1.45, { seg: 24, open: false, t0: Math.PI * 0.15, tl: Math.PI * 0.7 });
    k.falls(0.95, 0.55, 0, 0, 1.45, { curve: 0.58 });
    k.water(1.3, 0.6, 0, 2.1, 0.56);
    k.water(1.2, 0.9, 0, 0.65, 0.03);
    k.rock(0.45, jungle, -0.55, 0.3, 1.9, { sy: 0.6, seed: 131 });
    k.rock(0.45, jungle, 0.55, 0.3, 1.85, { sy: 0.6, seed: 132 });
    steamPlume(k, 0, 0.1, 1.1, { count: 12, height: 1.3, spread: 0.7, size: 0.5 });
  },

  'fitz-roy'(k) {
    const granite = stone([120, 116, 112]);
    const snow = snowMat();
    k.water(1.0, 0.5, 0, 0.6, 0.02, { mat: glacierWater() }); // Laguna de los Tres
    const spires = [[0, 2.1, 0.32, 2.4], [-0.32, 1.9, 0.22, 1.7], [0.3, 1.95, 0.24, 1.8], [-0.52, 1.6, 0.18, 1.2], [0.52, 1.7, 0.17, 1.25]];
    spires.forEach(([x, z, r, h], i) => k.peak(r, h, granite, x, z, { seg: 6, jag: 0.6, snow: 0.3, snowMat: snow, seed: 140 + i }));
    k.rock(0.8, stone([100, 96, 90]), 0, 0, 1.6, { sx: 1.3, sy: 0.4, seed: 146 });
  },

  'machu-picchu'(k) {
    const green = foliage(0x4c7f3a);
    const granite = stone([150, 146, 136]);
    k.peak(0.42, 1.7, foliage(0x2f6334), 0.1, 2.1, { seg: 8, jag: 0.4, sx: 0.85 }); // Huayna Picchu
    k.rock(0.7, green, 0, 0, 1.2, { sx: 1.1, sy: 0.5, seed: 151 });
    // Terraces stepping down the ridge.
    for (let i = 0; i < 6; i += 1) k.box(1.0 - i * 0.08, 0.05, 0.12, green, 0, 0.32 - i * 0.05, 0.62 + i * 0.07 - 0.5 + 0.35);
    // Granite citadel: roofless houses and the Temple of the Sun.
    for (let i = 0; i < 9; i += 1) {
      const x = -0.32 + (i % 3) * 0.32 + ((i * 7) % 3) * 0.02;
      const z = 1.05 + Math.floor(i / 3) * 0.17;
      k.box(0.12, 0.07, 0.1, granite, x, 0.32, z);
    }
    k.cyl(0.07, 0.1, granite, 0.2, 0.32, 0.92, { seg: 10 });
  },

  arequipa(k) {
    const sillar = litWindows(0xf1ede4, 6, 2);
    const white = marble();
    // El Misti behind the White City.
    k.peak(1.0, 1.9, stone([118, 104, 96]), 0, 2.6, { seg: 14, jag: 0.15, snow: 0.22, snowMat: snowMat() });
    k.box(0.9, 0.4, 0.3, sillar, 0, 0, 1.05);
    for (const x of [-0.38, 0.38]) {
      k.box(0.16, 0.62, 0.16, white, x, 0, 1.0);
      k.box(0.13, 0.14, 0.13, white, x, 0.62, 1.0);
      k.dome(0.07, white, x, 0.76, 1.0);
    }
    k.box(0.9, 0.06, 0.32, white, 0, 0.4, 1.05);
    // Portales around the plaza.
    k.arcade(1.0, 0.22, 0.06, 7, white, 0, 0, 0.45, { open: 0.6 });
    k.box(0.4, 0.02, 0.3, foliage(0x4f8040), 0, 0, 0.72);
  },

  'isla-del-sol'(k) {
    const deep = waterMaterial().clone();
    deep.color.set(0x1d5fa6);
    k.water(1.3, 2.3, 0, 1.2, 0.02, { mat: deep });
    k.rock(0.55, foliage(0x8a9a5a), 0, 0, 1.4, { sx: 1.2, sy: 0.6, sz: 0.9, seed: 161 });
    for (let i = 0; i < 5; i += 1) k.cyl(0.55 - i * 0.08, 0.04, foliage(i % 2 ? 0x7d8c4f : 0x93a35f), 0, 0.05 + i * 0.05, 1.4, { seg: 14 });
    k.box(0.16, 0.08, 0.1, stone([150, 136, 118]), 0.05, 0.3, 1.3); // Pilko Kaina ruins
    k.box(0.16, 0.04, 0.05, paint(0xd9c27a), -0.3, 0.02, 0.6); // a reed boat
  },

  'lake-louise'(k) {
    k.water(1.1, 1.0, 0, 1.2, 0.02, { mat: glacierWater() });
    const rockMat = stone([110, 110, 116]);
    k.peak(0.6, 1.8, rockMat, -0.3, 2.3, { seg: 8, jag: 0.4, snow: 0.45, snowMat: snowMat(), seed: 171 });
    k.peak(0.55, 1.6, rockMat, 0.35, 2.4, { seg: 8, jag: 0.4, snow: 0.45, snowMat: snowMat(), seed: 172 });
    k.box(0.9, 0.18, 0.4, snowMat(), 0, 0.35, 2.05, { rx: -0.3 }); // Victoria Glacier
    // The château at the lake's end.
    const chateau = litWindows(0xe9e1d0, 6, 3);
    k.box(0.36, 0.22, 0.12, chateau, 0.2, 0, 0.55);
    k.box(0.38, 0.06, 0.13, roof([86, 104, 96]), 0.2, 0.22, 0.55);
  },

  yellowstone(k) {
    // Grand Prismatic rings and Old Faithful's plume.
    const ring = (r, hex, y) => k.cyl(r, 0.01, paint(hex, 0.4), -0.15, y, 0.85, { seg: 32 });
    ring(0.42, 0xc8692a, 0.004);
    ring(0.34, 0xe3b23c, 0.008);
    ring(0.26, 0x6fa56f, 0.012);
    const pool = k.cyl(0.2, 0.01, waterMaterial(), -0.15, 0.016, 0.85, { seg: 32 });
    pool.userData.noShadowCast = true;
    k.cone(0.12, 0.08, stone([200, 190, 170]), 0.3, 0, 1.4, { seg: 10 });
    // Old Faithful erupts roughly every 45 seconds.
    steamPlume(k, 0.3, 0.08, 1.4, {
      count: 16,
      height: 1.6,
      spread: 0.12,
      size: 0.32,
      strength: (t) => {
        const p = (t % 45) / 45;
        return p < 0.2 ? Math.sin((p / 0.2) * Math.PI) : 0.12;
      },
    });
    steamPlume(k, -0.15, 0.02, 0.85, { count: 8, height: 0.5, spread: 0.5, size: 0.4 });
    for (const [x, z] of [[0.45, 0.6], [-0.45, 1.5], [0.1, 1.9]]) steamPlume(k, x, 0.02, z, { count: 4, height: 0.35, spread: 0.06, size: 0.18 });
  },

  yosemite(k) {
    const granite = stone([168, 164, 156]);
    // Half Dome: a dome sliced clean in half, its sheer face to the valley.
    const g = new THREE.SphereGeometry(0.8, 24, 12, Math.PI / 2, Math.PI, 0, Math.PI / 2);
    g.scale(1, 1.6, 0.9);
    const dome = new THREE.Mesh(g, granite);
    dome.position.set(0, 0.3, 1.9);
    k.root.add(dome);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24, 0, Math.PI), granite);
    face.scale.set(1, 1.6, 1);
    face.position.set(0, 0.3, 1.9);
    face.rotation.y = Math.PI;
    k.root.add(face);
    k.box(1.6, 0.3, 0.9, granite, 0, 0, 2.1);
    k.rock(0.4, stone([150, 146, 140]), -0.45, 0, 1.2, { sy: 1.4, seed: 181 });
    k.water(0.3, 1.0, 0.2, 0.9, 0.02); // the Merced
  },

  'grand-canyon'(k) {
    const bands = [0xb5603a, 0xd08a52, 0xa24a2e, 0xc77a48, 0x8f3f28];
    const layer = (w, d, x, z, levels) => {
      for (let i = 0; i < levels; i += 1) k.box(w - i * 0.04, 0.12, d - i * 0.04, paint(bands[i % bands.length], 0.95), x, i * 0.12, z);
    };
    layer(0.5, 1.6, -0.38, 1.5, 6);
    layer(0.5, 1.6, 0.38, 1.5, 5);
    layer(0.3, 0.4, 0, 2.1, 4); // a butte in the gorge
    layer(0.22, 0.22, 0.05, 1.1, 3);
    k.water(0.12, 2.0, 0, 1.4, 0.03); // the Colorado
  },

  'golden-gate'(k) {
    k.water(1.4, 2.4, 0, 1.3, 0.02);
    const orange = paint(0xc0362c, 0.55);
    const lit = nightGlow(0xc0362c, { base: 0, peak: 0.6, color: 0xff6a3a });
    // Patch 2: a tighter span (towers ±0.25) so the bridge can tower without crossing into its neighbours.
    k.rock(0.28, foliage(0x6f7f4f), -0.5, 0, 1.2, { sy: 0.8, sx: 0.8, seed: 191 });
    k.rock(0.28, foliage(0x6f7f4f), 0.5, 0, 1.2, { sy: 0.8, sx: 0.8, seed: 192 });
    for (const x of [-0.25, 0.25]) {
      for (const dz of [-0.04, 0.04]) k.box(0.035, 1.25, 0.035, lit, x, 0, 1.2 + dz);
      for (const y of [0.45, 0.8, 1.15]) k.box(0.05, 0.04, 0.12, orange, x, y, 1.2);
    }
    k.box(1.1, 0.03, 0.09, orange, 0, 0.32, 1.2); // the deck
    for (const dz of [-0.04, 0.04]) {
      cableBetween(k, [-0.25, 1.23, 1.2 + dz], [0.25, 1.23, 1.2 + dz], 0.75, 0.008, orange);
      cableBetween(k, [-0.55, 0.4, 1.2 + dz], [-0.25, 1.23, 1.2 + dz], 0.1, 0.008, orange);
      cableBetween(k, [0.25, 1.23, 1.2 + dz], [0.55, 0.4, 1.2 + dz], 0.1, 0.008, orange);
    }
    steamPlume(k, 0.4, 0.1, 1.8, { count: 6, height: 0.3, spread: 1.2, size: 0.8 }); // the fog
  },

  'statue-of-liberty'(k) {
    k.water(1.3, 2.4, 0, 1.3, 0.02);
    const granite = stone([170, 160, 148]);
    const copper = paint(0x6fb29a, 0.7);
    // Star-shaped Fort Wood.
    const star = [];
    for (let i = 0; i < 22; i += 1) {
      const a = (i / 22) * Math.PI * 2;
      const r = i % 2 ? 0.26 : 0.36;
      star.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    k.prism(star, 0.08, granite, 0, 0, 1.3, { rx: -Math.PI / 2 });
    k.cyl(0.13, 0.32, granite, 0, 0.08, 1.3, { rt: 0.1, seg: 4, ry: Math.PI / 4 });
    k.box(0.16, 0.06, 0.16, granite, 0, 0.4, 1.3);
    // Patch 2: no half-turn any more, so she faces the board (site −z): her right
    // hand (site +x, the viewer's left) raises the torch, the tablet rests in her left arm.
    const fig = robedFigure(k, 0.62, copper, 0, 0.46, 1.3);
    k.cyl(0.018, 0.24, copper, 0.06, 0.48, 0, { parent: fig.group, rz: -0.22 }); // raised right arm
    const torch = k.sphere(0.035, nightGlow(0xd9a441, { base: 0.4, peak: 3.2, color: 0xffb02e }), 0.12, 0.74, 0, { parent: fig.group });
    torch.userData.noShadowCast = true;
    k.box(0.05, 0.07, 0.015, copper, -0.06, 0.4, -0.05, { parent: fig.group }); // the tablet, held in front
    // The crown's seven rays fan out over her brow, towards the harbour (and the board).
    for (let i = 0; i < 7; i += 1) k.cone(0.008, 0.05, copper, 0, 0.58, -0.004, { parent: fig.group, rz: -0.9 + i * 0.3, seg: 4 });
  },
};

export function disposeAmericas() {
  glacierMat?.dispose();
  glacierMat = null;
}
