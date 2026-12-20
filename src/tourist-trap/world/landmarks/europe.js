/* ============================================================================
   TOURIST TRAP — LANDMARKS: EUROPE (9 + Dover for old saves)
   Patch 3: Sagrada Família and Stonehenge (clean stand-ins until their
   .glb models arrive) · Cliffs of Dover (retired from the draw, kept for
   saved trips) · Mont-Saint-Michel (tidal
   island) · Neuschwanstein · Acropolis · Colosseum · Ponte Vecchio ·
   St. Peter's Basilica (flickering medieval rooftop candles at night) ·
   Matterhorn
   ============================================================================ */

import * as THREE from 'three';
import { chalk, foliage, gold, litWindows, marble, nightGlow, paint, roof, stone, snowMat } from '../materials.js';
import { softDot } from '../textures.js';
import { amphitheatre, pediment } from './pieces.js';

const TRAVERTINE = [212, 196, 164];

export const EUROPE = {
  sagrada_familia(k) {
    // A clean stand-in: the nave and the spires of the Nativity and Passion façades, the Jesus tower in the middle.
    const sand = stone([196, 176, 140]);
    const dark = stone([150, 132, 104]);
    k.box(0.7, 0.32, 0.5, litWindows(0xc7ad84, 6, 2), 0, 0, 1.1);
    k.prism([[-0.35, 0], [0.35, 0], [0, 0.16]], 0.5, dark, 0, 0.32, 1.1, { ry: Math.PI / 2 });
    const spire = (x, z, h, r) => {
      k.cyl(r, h * 0.62, sand, x, 0, z, { rt: r * 0.78, seg: 10 });
      k.cone(r * 0.78, h * 0.38, dark, x, h * 0.62, z, { seg: 10 });
      k.sphere(r * 0.45, gold(), x, h + r * 0.2, z, { seg: 8, rings: 6 });
    };
    for (const [i, x] of [-0.24, -0.08, 0.08, 0.24].entries()) spire(x, 0.82, 0.78 + (i === 1 || i === 2 ? 0.14 : 0), 0.045);
    for (const [i, x] of [-0.24, -0.08, 0.08, 0.24].entries()) spire(x, 1.38, 0.7 + (i === 1 || i === 2 ? 0.12 : 0), 0.042);
    spire(0, 1.1, 1.25, 0.07);
    for (const x of [-0.16, 0.16]) spire(x, 1.1, 0.98, 0.055);
  },
  stonehenge(k) {
    // Sarsen circle with its lintels, the inner horseshoe of trilithons and the Heel Stone.
    const sarsen = stone([150, 146, 136]);
    const ring = 0.36;
    const cz = 0.95;
    const uprights = 16;
    for (let i = 0; i < uprights; i += 1) {
      const a = (i / uprights) * Math.PI * 2;
      if (i === 9) continue; // a fallen gap, as today
      k.box(0.055, 0.17, 0.035, sarsen, Math.cos(a) * ring, 0, cz + Math.sin(a) * ring, { ry: -a + Math.PI / 2 });
      if (i % 2 === 0 && i !== 8 && i !== 10) {
        const b = a + Math.PI / uprights;
        k.box(0.15, 0.03, 0.04, sarsen, Math.cos(b) * ring, 0.17, cz + Math.sin(b) * ring, { ry: -b + Math.PI / 2 });
      }
    }
    for (const [x, z, ry, h] of [[-0.16, 0.92, 0.5, 0.22], [0.16, 0.92, -0.5, 0.22], [-0.1, 1.08, 0.2, 0.25], [0.1, 1.08, -0.2, 0.25], [0, 1.14, 0, 0.27]]) {
      const g = k.group(x, 0, z, { ry });
      k.box(0.05, h, 0.04, sarsen, -0.04, 0, 0, { parent: g });
      k.box(0.05, h, 0.04, sarsen, 0.04, 0, 0, { parent: g });
      k.box(0.14, 0.035, 0.045, sarsen, 0, h, 0, { parent: g });
    }
    k.box(0.05, 0.14, 0.04, sarsen, 0.05, 0, 0.42, { rz: 0.12 });
    k.cyl(0.5, 0.008, paint(0x7fa35a, 1), 0, 0, cz, { seg: 32 });
  },
  'cliffs-of-dover'(k) {
    const white = chalk([238, 234, 222]);
    const downs = foliage(0x6f9a4a);
    // The Channel, with rolling swell lines that break on the cliff foot.
    k.water(1.3, 1.3, 0, 0.8, 0.02);
    k.box(1.3, 0.8, 0.7, white, 0, 0, 1.75);
    k.rock(0.7, white, -0.3, 0, 1.45, { sx: 0.9, sy: 1.1, sz: 0.4, seed: 201, jag: 0.25 });
    k.rock(0.6, white, 0.38, 0, 1.5, { sx: 0.8, sy: 1.25, sz: 0.4, seed: 202, jag: 0.25 });
    k.box(1.3, 0.06, 0.75, downs, 0, 0.8, 1.78);
    k.cyl(0.04, 0.22, paint(0xf4f4f4), 0.4, 0.86, 1.8, { rt: 0.03, seg: 10 }); // South Foreland lighthouse
    k.cyl(0.035, 0.05, nightGlow(0x553311, { peak: 3, color: 0xffe08a }), 0.4, 1.08, 1.8, { seg: 10 });
    const foam = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
    const crests = [];
    for (let i = 0; i < 4; i += 1) {
      const crest = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.02).rotateX(-Math.PI / 2), foam);
      crest.position.set(0, 0.025, 0.4);
      k.root.add(crest);
      k.dynamic(crest);
      crests.push(crest);
    }
    k.onUpdate((time) => {
      crests.forEach((c, i) => {
        const p = (time * 0.12 + i / crests.length) % 1;
        c.position.z = 0.25 + p * 1.05;
        c.scale.z = 1 + p * 2;
        c.material.opacity = Math.sin(p * Math.PI) * 0.6;
      });
    });
  },

  'mont-saint-michel'(k) {
    const granite = stone([140, 132, 120]);
    const walls = litWindows(0xb8ad98, 5, 2);
    k.water(1.3, 2.2, 0, 1.2, 0.0, { mat: paint(0xb9a98a, 0.95) }); // sand flats
    const tide = k.water(1.3, 2.2, 0, 1.2, 0.02);
    k.dynamic(tide);
    // The tide races in and out: here, once every 90 seconds.
    k.onUpdate((time) => {
      tide.position.y = 0.01 + (0.5 + 0.5 * Math.sin((time / 90) * Math.PI * 2)) * 0.09;
    });
    k.rock(0.42, granite, 0, 0, 1.3, { sx: 1, sy: 0.9, seed: 211, jag: 0.3 });
    k.box(0.6, 0.1, 0.5, walls, 0, 0, 1.25); // ramparts
    k.box(0.4, 0.2, 0.3, walls, -0.05, 0.12, 1.3);
    k.box(0.26, 0.2, 0.2, walls, 0, 0.32, 1.32);
    k.box(0.3, 0.12, 0.12, stone([170, 160, 146]), 0, 0.52, 1.32); // the abbey church
    k.cone(0.07, 0.04, paint(0x4a4e58), 0, 0.64, 1.32, { seg: 4, ry: Math.PI / 4 });
    k.cyl(0.03, 0.12, stone([170, 160, 146]), 0, 0.64, 1.32, { seg: 8 });
    k.cone(0.03, 0.2, paint(0x4a4e58), 0, 0.76, 1.32, { seg: 8 });
    k.sphere(0.014, gold(), 0, 0.97, 1.32); // Saint Michael
    k.box(0.04, 0.01, 0.9, stone([150, 140, 126]), 0, 0.03, 0.55); // the causeway
  },

  neuschwanstein(k) {
    const white = litWindows(0xf1ede6, 4, 3);
    const slate = paint(0x4a5a78, 0.6);
    k.peak(0.9, 1.7, stone([120, 116, 112]), 0, 2.3, { seg: 9, jag: 0.4, snow: 0.35, snowMat: snowMat(), seed: 221 });
    k.rock(0.55, foliage(0x3f6a3a), 0, 0, 1.25, { sx: 1.1, sy: 0.6, seed: 222 });
    k.box(0.38, 0.45, 0.2, white, 0, 0.28, 1.3);
    k.prism([[-0.19, 0], [0.19, 0], [0, 0.16]], 0.2, slate, 0, 0.73, 1.3);
    k.cyl(0.07, 0.65, white, 0.22, 0.28, 1.22, { seg: 12 });
    k.cone(0.085, 0.2, slate, 0.22, 0.93, 1.22, { seg: 12 });
    k.cyl(0.05, 0.42, white, -0.22, 0.28, 1.2, { seg: 12 });
    k.cone(0.065, 0.16, slate, -0.22, 0.7, 1.2, { seg: 12 });
    k.cyl(0.04, 0.5, white, 0.08, 0.6, 1.4, { seg: 10 });
    k.cone(0.05, 0.16, slate, 0.08, 1.1, 1.4, { seg: 10 });
    k.box(0.5, 0.18, 0.14, white, -0.02, 0.28, 1.06); // gatehouse
  },

  acropolis(k) {
    const rock = stone([168, 150, 126]);
    const m = marble();
    k.rock(0.7, rock, 0, 0, 1.3, { sx: 1.0, sy: 0.55, sz: 0.85, seed: 231, jag: 0.25 });
    k.box(0.9, 0.08, 0.8, rock, 0, 0.3, 1.3);
    // The Parthenon: stylobate, peristyle, entablature and a weathered pediment.
    k.box(0.72, 0.04, 0.4, m, 0, 0.38, 1.3);
    k.columns(8, 0.022, 0.3, m, -0.32, 0.32, 0.42, 1.12, { seg: 10 });
    k.columns(8, 0.022, 0.3, m, -0.32, 0.32, 0.42, 1.48, { seg: 10 });
    for (const x of [-0.32, 0.32]) for (let i = 1; i < 5; i += 1) k.cyl(0.022, 0.3, m, x, 0.42, 1.12 + i * 0.072, { seg: 10 });
    k.box(0.72, 0.06, 0.42, m, 0, 0.72, 1.3);
    pediment(k, 0.72, 0.09, 0.04, m, 0, 0.78, 1.1);
    k.box(0.5, 0.2, 0.18, stone([196, 186, 168]), 0, 0.42, 1.3); // the cella's ruined walls
    // The Erechtheion's porch.
    k.box(0.2, 0.12, 0.12, m, 0.32, 0.38, 0.95);
  },

  colosseum(k) {
    const trav = stone(TRAVERTINE);
    k.box(1.2, 0.02, 1.4, stone([180, 170, 150]), 0, 0, 1.15);
    amphitheatre(k, trav, 0, 1.15, 0.5, 0.4, 4, 26, 0.2, (i, t) => t >= 2 && i >= 15 && i <= 22 - (t - 2) * 2);
    // The inner ring and the hypogeum.
    amphitheatre(k, stone([190, 176, 148]), 0, 1.15, 0.36, 0.28, 2, 20, 0.2);
    k.box(0.36, 0.02, 0.24, paint(0x8a7a62), 0, 0.01, 1.15);
  },

  'ponte-vecchio'(k) {
    const stoneMat = stone([186, 164, 120]);
    k.water(1.4, 1.2, 0, 1.2, 0.02); // the Arno
    k.arcade(1.2, 0.18, 0.18, 3, stoneMat, 0, 0, 1.2, { open: 0.78, archH: 0.85 });
    const fronts = [0xd99a4e, 0xc9773c, 0xe0b66a, 0xb8643a, 0xd4a35e];
    for (let i = 0; i < 9; i += 1) {
      const x = -0.52 + i * 0.13;
      const h = 0.1 + ((i * 3) % 4) * 0.02;
      for (const dz of [-0.06, 0.06]) {
        k.box(0.12, h, 0.06, litWindows(fronts[(i + (dz > 0 ? 2 : 0)) % fronts.length], 2, 1), x, 0.18, 1.2 + dz);
        k.prism([[-0.03, 0], [0.03, 0], [0, 0.03]], 0.12, roof([176, 82, 50]), x, 0.18 + h, 1.2 + dz, { ry: Math.PI / 2 });
      }
    }
    k.box(0.5, 0.06, 0.07, litWindows(0xd9b27a, 4, 1), 0.2, 0.34, 1.2); // Vasari Corridor
    // Florentine riverbanks.
    k.box(1.4, 0.2, 0.35, litWindows(0xd8b98a, 8, 2), 0, 0, 0.45);
    k.box(1.4, 0.24, 0.4, litWindows(0xe0c08a, 8, 2), 0, 0, 1.95);
  },

  'st-peters'(k, ctx) {
    const trav = stone(TRAVERTINE);
    const lead = paint(0x8a96a0, 0.5);
    // St. Peter's Square: Bernini's arms and the obelisk.
    k.box(1.3, 0.01, 1.0, stone([196, 186, 168]), 0, 0, 0.7);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i += 1) {
        const a = Math.PI / 2 + s * (0.35 + i * 0.16);
        k.cyl(0.018, 0.16, trav, Math.cos(a) * 0.5, 0, 0.7 + Math.sin(a) * -0.32 + 0.32, { seg: 8 });
      }
    }
    k.cyl(0.025, 0.4, stone([200, 190, 170]), 0, 0, 0.6, { rt: 0.015, seg: 4, ry: Math.PI / 4 });
    // Façade, drum, dome and lantern.
    k.box(0.9, 0.42, 0.22, litWindows(0xdccfb4, 7, 2), 0, 0, 1.3);
    k.columns(8, 0.025, 0.34, trav, -0.36, 0.36, 0, 1.18, { seg: 10 });
    k.box(0.9, 0.06, 0.24, trav, 0, 0.42, 1.3);
    pediment(k, 0.3, 0.08, 0.05, trav, 0, 0.42, 1.2);
    k.box(0.9, 0.5, 0.5, trav, 0, 0, 1.65);
    k.cyl(0.24, 0.18, trav, 0, 0.5, 1.7, { seg: 20 });
    k.dome(0.25, lead, 0, 0.68, 1.7, { sy: 1.25, seg: 24 });
    k.cyl(0.05, 0.1, trav, 0, 0.98, 1.7, { seg: 10 });
    k.cone(0.05, 0.08, lead, 0, 1.08, 1.7, { seg: 10 });
    k.sphere(0.015, gold(), 0, 1.18, 1.7);
    // Medieval rooftop candles: hundreds of tiny flames along the façade and drum.
    const flameMat = new THREE.SpriteMaterial({ map: softDot(), color: 0xffb347, transparent: true, depthWrite: false, opacity: 0 });
    const flames = [];
    const addFlame = (x, y, z) => {
      const f = new THREE.Sprite(flameMat.clone());
      f.position.set(x, y, z);
      f.scale.setScalar(0.035);
      f.userData.phase = flames.length * 1.7;
      k.root.add(f);
      k.dynamic(f);
      flames.push(f);
    };
    for (let i = 0; i < 18; i += 1) addFlame(-0.43 + i * 0.05, 0.5, 1.19);
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2;
      addFlame(Math.cos(a) * 0.255, 0.7, 1.7 + Math.sin(a) * 0.255);
    }
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      addFlame(Math.cos(a) * 0.06, 1.0, 1.7 + Math.sin(a) * 0.06);
    }
    ctx.anchors.candles.push(ctx.toWorld(0, 0.7, 1.5));
    k.onUpdate((time, cycle) => {
      for (const f of flames) {
        const flick = 0.65 + 0.35 * Math.sin(time * 13 + f.userData.phase) * Math.sin(time * 7.3 + f.userData.phase * 0.7);
        f.material.opacity = cycle.lights * flick;
        f.scale.setScalar(0.03 + 0.012 * flick);
      }
    });
  },

  matterhorn(k) {
    const rock = stone([108, 100, 94]);
    k.peak(0.85, 3.0, rock, 0.05, 2.1, { seg: 4, rings: 8, jag: 0.35, snow: 0.55, snowMat: snowMat(), seed: 241, ry: Math.PI / 4, sx: 0.95 });
    k.rock(0.9, stone([120, 114, 108]), 0, 0, 1.8, { sx: 1.3, sy: 0.35, seed: 242 });
    // A chalet in the meadow below.
    const chalet = litWindows(0x8a5a34, 2, 1);
    k.box(0.16, 0.1, 0.12, chalet, -0.25, 0, 0.6);
    k.prism([[-0.1, 0], [0.1, 0], [0, 0.07]], 0.14, paint(0x5a3a24), -0.25, 0.1, 0.6);
  },
};
