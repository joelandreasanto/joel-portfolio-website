/* ============================================================================
   TOURIST TRAP — LANDMARKS: OCEANIA & PACIFIC (6)
   Moai of Rapa Nui · Twelve Apostles · Uluru (Patch 3: heightmap terrain,
   see terrain/wonders.js; this model stays for reference) · Milford Sound ·
   Mount Otemanu / Bora Bora · Sydney Opera House (Patch 3, a clean stand-in
   until its .glb model arrives)
   ============================================================================ */

import * as THREE from 'three';
import { chalk, foliage, paint, stone, wood } from '../materials.js';
import { waterMaterial } from './kit.js';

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
  'sydney-opera-house'(k) {
    // Podium on the harbour, three nested pairs of white shell sails.
    const white = paint(0xf3f1ea, 0.35);
    const podium = stone([196, 170, 140]);
    k.water(1.3, 0.55, 0, 0.42, 0.02);
    k.box(1.0, 0.08, 0.6, podium, 0, 0, 1.05);
    const shell = (x, z, r, h, ry) => {
      const g = new THREE.SphereGeometry(r, 18, 10, 0, Math.PI, 0, Math.PI / 2);
      g.scale(0.55, h / r, 1);
      const m = new THREE.Mesh(g, white);
      m.position.set(x, 0.08, z);
      m.rotation.y = ry;
      k.root.add(m);
      return m;
    };
    for (const [x, sc] of [[-0.22, 1], [0.24, 0.82]]) {
      shell(x, 0.92, 0.16 * sc, 0.32 * sc, Math.PI);
      shell(x, 1.04, 0.14 * sc, 0.27 * sc, Math.PI);
      shell(x, 1.16, 0.12 * sc, 0.21 * sc, 0);
    }
    shell(0.02, 1.25, 0.08, 0.13, Math.PI);
  },
  'rapa-nui'(k) {
    const tuff = stone([104, 96, 90]);
    const pukao = stone([150, 80, 60]);
    k.rock(0.62, foliage(0x6c8c48), 0, 0, 1.9, { sx: 1.0, sy: 0.55, seed: 81, jag: 0.2 }); // Rano Raraku
    k.box(1.0, 0.08, 0.22, stone([120, 112, 104]), 0, 0, 0.85); // the ahu platform
    // Seven moai facing inland (towards the board).
    for (let i = 0; i < 7; i += 1) {
      const x = -0.4 + i * 0.133;
      const h = 0.36 + ((i * 5) % 3) * 0.04;
      const g = k.group(x, 0.08, 0.86, { ry: Math.PI });
      k.box(0.085, h * 0.55, 0.07, tuff, 0, 0, 0, { parent: g });
      k.box(0.075, h * 0.45, 0.075, tuff, 0, h * 0.55, 0.005, { parent: g });
      k.box(0.085, 0.025, 0.03, tuff, 0, h * 0.82, 0.04, { parent: g }); // heavy brow
      k.box(0.02, h * 0.2, 0.025, tuff, 0, h * 0.6, 0.05, { parent: g }); // nose
      if (i % 3 === 1) k.cyl(0.035, 0.05, pukao, 0, h, 0, { parent: g, seg: 10 });
    }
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

  uluru(k) {
    const red = new THREE.MeshStandardMaterial({ color: 0xb4532c, roughness: 0.95, emissive: 0xff3a10, emissiveIntensity: 0 });
    const rock = k.rock(1.0, red, 0, 0, 1.7, { sx: 1.15, sy: 0.6, sz: 0.6, seed: 91, jag: 0.12, detail: 2 }); // (the kit squares sx/sy/sz on rocks)
    rock.userData.keep = true;
    k.dynamic(rock);
    // Glows red at sunset (and sunrise): the low sun saturates and lights the sandstone.
    const day = new THREE.Color(0xb4532c);
    const dusk = new THREE.Color(0xe2401a);
    k.onUpdate((time, cycle) => {
      const low = Math.max(0, 1 - Math.abs(cycle.sunElevation) / 0.32) * (cycle.sunElevation > -0.12 ? 1 : 0);
      red.color.copy(day).lerp(dusk, low);
      red.emissiveIntensity = low * 0.35;
    });
    k.rock(0.25, paint(0x9a4a2a), -0.75, 0, 1.0, { sy: 0.5, seed: 92 });
  },

  'milford-sound'(k) {
    const cliff = stone([70, 82, 72]);
    const green = foliage(0x2f5a34);
    k.water(0.55, 2.4, 0, 1.3, 0.02); // the sound
    k.peak(0.45, 2.3, cliff, -0.15, 2.1, { seg: 7, jag: 0.35, sx: 0.8 }); // Mitre Peak
    k.rock(0.55, green, -0.55, 0, 1.0, { sx: 0.6, sy: 1.6, seed: 101, jag: 0.3 });
    k.rock(0.5, green, 0.55, 0, 1.4, { sx: 0.6, sy: 1.8, seed: 102, jag: 0.3 });
    k.falls(0.08, 0.75, 0.38, 0.05, 1.1, { ry: -0.6 });
    // A day cruise boat.
    k.box(0.16, 0.05, 0.06, paint(0xf2f2f2), 0.05, 0.02, 0.7, { ry: 0.3 });
  },

  'bora-bora'(k) {
    k.water(1.3, 2.2, 0, 1.2, 0.02, { mat: lagoon() });
    k.peak(0.6, 1.9, foliage(0x2c6b3a), 0, 2.0, { seg: 8, jag: 0.45 });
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
