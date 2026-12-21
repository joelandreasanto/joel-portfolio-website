/* ============================================================================
   TOURIST TRAP — NATURAL LANDMARKS AS REAL LANDFORMS (Patch 5A)
   The natural sites that stand at the showcase ring are no longer stacks of
   boxes and cones: each is a sculpted heightmap landform (kit.terrain) with
   its real silhouette, painted by height and slope (jungle on the talus,
   bare rock on the cliffs, snow on the summits, turquoise shallows round the
   reefs), plus the few built or living details that make it that place:

     Angel Falls      Auyán-tepui's sheer table mountain, the ribbon of water
                      dropping 979 m from a notch in its lip into mist
     Cristo Redentor  Corcovado's granite needle under Atlantic forest, the
                      Art Deco Christ with arms outstretched on its summit
     Bora Bora        Mount Otemanu's black basalt crown over a green island,
                      the turquoise lagoon, the reef and its palm motus, and
                      the overwater bungalows
     Sigiriya         the Lion Rock: a sheer red-grey plug with its flat
                      summit, the lion's-paw stair, gardens and moat
     Ha Long Bay      dozens of jungle-capped limestone towers in emerald
                      water, a junk with red sails
     Milford Sound    a fjord between sheer walls, Mitre Peak, a waterfall
     Twelve Apostles  limestone stacks standing off a cliffed coast
     Isla del Sol     a terraced island in deep Lake Titicaca

   Height unit: 1 = the model's top; the world scales it (world/scale.js).
   ============================================================================ */

import * as THREE from 'three';
import { fbm2, ridged, smoothstep } from '../terrain/noise.js';
import { marble, paint, stone, wood } from '../materials.js';
import { waterMaterial } from './kit.js';
import { limb, steamPlume } from './pieces.js';

const C = (hex) => new THREE.Color(hex);
const COL = {
  jungle: C('#2f5a2a'),
  jungleLight: C('#4a7a35'),
  forest: C('#355b31'),
  grass: C('#6f9a4c'),
  rock: C('#6e6760'),
  rockDark: C('#4c4642'),
  tepui: C('#7a5a4a'),
  tepuiDark: C('#4a3a34'),
  tepuiLight: C('#a8826c'),
  summit: C('#4f5a3a'),
  gneiss: C('#b38d66'),
  granite: C('#6f6a62'),
  basalt: C('#3f3d3a'),
  sand: C('#e8dcb5'),
  reef: C('#bfe7d8'),
  limestone: C('#b9b29e'),
  limestoneDark: C('#8e8775'),
  ochre: C('#c9a36a'),
  red: C('#8a6a58'),
  snow: C('#f2f5f8'),
  terrace: C('#8a9a52'),
  terraceDark: C('#6c7a3e'),
};
const mix = (c, a, b, t) => c.copy(a).lerp(b, Math.min(1, Math.max(0, t)));

/** A light turquoise shallows / lagoon surface. */
function lagoon(hex = 0x3fb6b0) {
  const m = waterMaterial().clone();
  m.color = new THREE.Color(hex);
  m.opacity = 0.82;
  return m;
}

export const NATURAL = {
  /**
   * Patch 5A: Auyán-tepui: a ragged table mountain cut by embayments, its sheer sandstone walls
   * banded and stained, standing on a forested lower step and talus. Angel Falls leaps free from
   * a cleft in the front wall, the longest single drop on earth, and dissolves into mist.
   */
  'angel-falls'(k) {
    const Z = 1.0;
    const W = 2.6;
    const D = 1.5;
    const notchAt = (a) => Math.exp(-(((a + Math.PI / 2) / 0.13) ** 2));
    const edgeAt = (a) =>
      0.6 +
      0.2 * (fbm2(Math.cos(a) * 3 + 3, Math.sin(a) * 3, 1, { seed: 5, octaves: 5 }) - 0.5) * 2 +
      0.05 * Math.sin(a * 7 + 1.3) -
      0.13 * notchAt(a);
    const height = (u, v) => {
      const a = Math.atan2(v, u);
      const n = notchAt(a);
      const edge = edgeAt(a);
      const rho = Math.hypot(u * 0.8, v * 1.32);
      // The walls are sheer; in the cleft of the falls they are vertical.
      const s = 0.045 - 0.032 * n;
      const top = 0.86 + 0.07 * fbm2(u * 4, v * 4, 1, { seed: 7, octaves: 4 }) - 0.04 * ridged(u * 3, v * 3, 1, { seed: 8, octaves: 3 });
      const upper = smoothstep(edge - rho, -s, s) * top;
      // A forested lower step under the walls, except in the cleft where the falls drop the full height.
      const lower = smoothstep(edge + 0.08 * (1 - n) - rho, -0.03, 0.03) * (0.36 + 0.04 * fbm2(u * 6, v * 6, 1, { seed: 6 })) * (1 - n * 0.6);
      const talus = smoothstep(edge + 0.5 - rho, 0, 0.42) ** 1.4 * 0.24;
      return Math.max(talus, lower, upper) + 0.015 * fbm2(u * 9, v * 9, 1, { seed: 9 });
    };
    k.terrain(
      W,
      D,
      height,
      (h, sl, u, v, c) => {
        if (sl > 0.5) {
          // Horizontal bedding, black water stains and pale salmon sandstone.
          const band = smoothstep(Math.sin(h * 40 + fbm2(u * 2, v * 2, 1, { seed: 12 }) * 2), -0.2, 0.8);
          mix(c, COL.tepuiLight, COL.tepui, 0.3 + 0.5 * band);
          c.lerp(COL.tepuiDark, 0.55 * smoothstep(fbm2(Math.atan2(v, u) * 9, h * 1.5, 1, { seed: 15, octaves: 3 }), 0.5, 0.75));
        } else if (h > 0.78) mix(c, COL.summit, COL.rockDark, fbm2(u * 7, v * 7, 1, { seed: 3 }) * 0.9);
        else if (h > 0.3) mix(c, COL.jungle, COL.forest, fbm2(u * 10, v * 10, 1, { seed: 2 }));
        else mix(c, COL.jungle, COL.jungleLight, fbm2(u * 8, v * 8, 1, { seed: 4 }));
      },
      0,
      Z,
      { res: 160 },
    );
    // The falls leave the lip of the cleft and fall free in front of the wall into the mist.
    let vLip = -1;
    for (let vv = -1; vv < 0; vv += 0.004) {
      if (height(0, vv) > 0.6) {
        vLip = vv;
        break;
      }
    }
    const lipZ = Z + vLip * (D / 2) - 0.012;
    const lipY = height(0, vLip + 0.02);
    const footY = height(0, vLip - 0.03);
    k.falls(0.06, lipY - footY, 0, footY, lipZ, { ry: Math.PI });
    k.falls(0.1, 0.03, 0, lipY - 0.012, lipZ + 0.012, { ry: Math.PI, rx: -1.2 });
    steamPlume(k, 0, footY + 0.02, lipZ - 0.04, { count: 12, height: 0.34, spread: 0.14, size: 0.16 });
    k.water(0.24, 0.16, 0, lipZ - 0.12, footY - 0.03);
    // The Kerepakupai Merú winding out through the jungle towards the board.
    k.water(0.07, 0.42, 0.03, lipZ - 0.38, 0.01, { rect: true, ry: 0.2 });
    // Jungle on the talus and the lower step, small trees so the walls read at their real height.
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0, n = 0; i < 900 && n < 170; i += 1) {
      const u = rnd() * 2 - 1;
      const v = rnd() * 2 - 1;
      const h = height(u, v);
      const e = edgeAt(Math.atan2(v, u));
      const rho = Math.hypot(u * 0.8, v * 1.32);
      if (h < 0.02 || rho < e + 0.035 || Math.abs(u) > 0.94 || Math.abs(v) > 0.94) continue;
      k.tree('broadleaf', 0.03 + rnd() * 0.015, u * (W / 2), Z + v * (D / 2), { y: h - 0.004, variant: n % 3, ry: n });
      n += 1;
    }
  },

  /** Corcovado and Cristo Redentor (the statue is shown about three times its true share). */
  'cristo-redentor'(k) {
    const Z = 0.95;
    const height = (u, v) => {
      // A granite needle: a steep dome with one sheer face towards the board, forested skirts.
      const rho = Math.hypot(u * 1.1, v * 1.25);
      const dome = Math.max(0, 1 - rho / 0.9) ** 1.6;
      const face = smoothstep(-v - 0.05, 0, 0.5) * 0.12 * Math.max(0, 1 - rho / 0.5);
      return dome * 0.8 - face * 0.3 + 0.03 * fbm2(u * 7, v * 7, 1, { seed: 21, octaves: 3 });
    };
    k.terrain(
      1.7,
      1.45,
      height,
      (h, sl, u, v, c) => {
        mix(c, COL.forest, COL.jungleLight, fbm2(u * 10, v * 10, 1, { seed: 6 }) * 0.8);
        c.lerp(COL.granite, smoothstep(sl, 0.32, 0.6) * smoothstep(h, 0.15, 0.35));
      },
      0,
      Z,
      { res: 120 },
    );
    const top = 0.8;
    // The summit platform, the chapel and the stairs.
    k.cyl(0.06, 0.03, stone([206, 200, 188]), 0, top - 0.025, Z, { rt: 0.05, seg: 16 });
    k.box(0.05, 0.02, 0.03, stone([226, 220, 206]), 0, top + 0.005, Z + 0.02);
    // The statue: an Art Deco robe, arms straight out, head bowed a little (faces the board).
    const soap = marble();
    const g = k.group(0, top + 0.025, Z);
    k.cyl(0.02, 0.06, soap, 0, 0, 0, { parent: g, rt: 0.024, seg: 8 });
    k.cyl(0.024, 0.075, soap, 0, 0.06, 0, { parent: g, rt: 0.02, seg: 10 });
    k.cyl(0.02, 0.025, soap, 0, 0.135, 0, { parent: g, rt: 0.016, seg: 10 });
    k.sphere(0.013, soap, 0, 0.17, -0.002, { parent: g, seg: 12, rings: 8 });
    // Arms: 28 m fingertip to fingertip against 30 m of statue.
    limb(k, [-0.016, 0.145, 0], [-0.085, 0.145, 0], 0.009, 0.006, soap, { parent: g, seg: 6 });
    limb(k, [0.016, 0.145, 0], [0.085, 0.145, 0], 0.009, 0.006, soap, { parent: g, seg: 6 });
    // Robes hanging from the arms.
    k.box(0.12, 0.018, 0.012, soap, 0, 0.125, 0, { parent: g });
  },

  /** Bora Bora: Mount Otemanu over the lagoon, the reef ring, palm motus and overwater bungalows. */
  'bora-bora'(k) {
    const Z = 1.0;
    const W = 2.0;
    const D = 1.9;
    k.water(W * 0.98, D * 0.98, 0, Z, 0.006, { mat: lagoon(0x2a8fb0) });
    k.water(W * 0.78, D * 0.78, 0, Z, 0.012, { mat: lagoon(0x47c7bf) });
    const height = (u, v) => {
      // The main island and Otemanu's basalt crown, a little back and to one side.
      const ix = u + 0.05;
      const iz = v - 0.05;
      const isl = Math.max(0, 1 - Math.hypot(ix / 0.42, iz / 0.36)) ** 0.8 * 0.22;
      const crown = Math.max(0, 1 - Math.hypot((u + 0.02) / 0.16, (v - 0.08) / 0.13)) ** 0.75;
      const spire = Math.max(0, 1 - Math.hypot((u - 0.08) / 0.07, (v - 0.12) / 0.07)) ** 0.9 * 0.3;
      const ridge = 0.12 * ridged(u * 3, v * 3, 1, { seed: 31, octaves: 3 }) * Math.max(0, 1 - Math.hypot(ix / 0.4, iz / 0.34));
      // The barrier reef ring with its motus (a few higher sandbars with palms).
      const ring = Math.hypot(u / 0.82, v / 0.8);
      const reef = Math.exp(-(((ring - 1) / 0.035) ** 2)) * (0.006 + 0.016 * smoothstep(fbm2(u * 5, v * 5, 1, { seed: 33 }), 0.5, 0.62));
      return Math.max(isl + crown * 0.62 + spire + ridge, reef) - 0.01;
    };
    k.terrain(
      W,
      D,
      height,
      (h, sl, u, v, c) => {
        if (h < 0.012) mix(c, COL.sand, COL.reef, 0.3);
        else if (h < 0.03) c.copy(COL.sand);
        else if (sl > 0.5 || h > 0.55) mix(c, COL.basalt, COL.rockDark, fbm2(u * 9, v * 9, 1, { seed: 5 }));
        else mix(c, COL.jungle, COL.jungleLight, fbm2(u * 8, v * 8, 1, { seed: 8 }));
      },
      0,
      Z,
      { res: 150, floor: -0.01 },
    );
    // Palms on the motus.
    for (let i = 0; i < 30; i += 1) {
      const a = (i / 30) * Math.PI * 2;
      if (Math.sin(a * 3 + 1) < -0.2) continue;
      k.tree('palm', 0.05, Math.cos(a) * 0.82 * (W / 2), Z + Math.sin(a) * 0.8 * (D / 2), { variant: i % 3 });
    }
    // Overwater bungalows on stilts, along a jetty on the lagoon's board side.
    const thatch = paint(0xb89a64, 0.95);
    const deck = wood(0x8a6a44);
    k.box(0.5, 0.006, 0.014, deck, 0.1, 0.02, Z - 0.6);
    for (let i = 0; i < 9; i += 1) {
      const x = -0.12 + i * 0.055;
      const zz = Z - 0.6 + (i % 2 ? -0.04 : 0.04);
      k.box(0.03, 0.016, 0.03, wood(0x9a7a50), x, 0.024, zz);
      k.cone(0.026, 0.02, thatch, x, 0.04, zz, { seg: 4, ry: Math.PI / 4 });
    }
  },

  /**
   * Patch 5A: Sigiriya: a loaf of gneiss with sheer, stained walls rounding over into a domed
   * summit with the palace terraces, rising from a forested apron with boulders, the lion
   * terrace and the water gardens towards the board.
   */
  sigiriya(k) {
    const Z = 1.0;
    const edgeAt = (a) =>
      0.48 + 0.05 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 5 + 2) + 0.08 * (fbm2(Math.cos(a) * 2.5, Math.sin(a) * 2.5, 1, { seed: 11, octaves: 4 }) - 0.5);
    const height = (u, v) => {
      const rho = Math.hypot(u / 1.45, v / 0.92);
      const a = Math.atan2(v, u);
      const edge = edgeAt(a);
      const r = rho / edge;
      // Sheer above a boulder skirt, rounding over at the shoulders into a low dome, tilted a little.
      const plug = smoothstep(edge - rho, -0.05, 0.035);
      const skirt = smoothstep(edge + 0.16 - rho, 0, 0.16) ** 1.3 * (0.3 + 0.04 * fbm2(u * 7, v * 7, 1, { seed: 19 }));
      const dome = 0.7 + 0.22 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.05 * (v + 0.2) + 0.015 * fbm2(u * 8, v * 8, 1, { seed: 16 });
      const apron = Math.max(0, 1 - rho / 0.95) ** 1.6 * 0.22 + 0.025 * fbm2(u * 10, v * 10, 1, { seed: 14 });
      return Math.max(apron, skirt, plug * dome);
    };
    k.terrain(
      1.6,
      1.6,
      height,
      (h, sl, u, v, c) => {
        if (sl > 0.45) {
          // Orange-grey gneiss with long black water stains down the walls.
          mix(c, COL.gneiss, COL.red, 0.6 * fbm2(u * 5, h * 3, 1, { seed: 13 }));
          c.lerp(COL.rockDark, 0.45 * smoothstep(fbm2(Math.atan2(v, u) * 11, h * 1.2, 1, { seed: 17, octaves: 3 }), 0.52, 0.72));
          // The pale Mirror Wall gallery a third of the way up.
          if (h > 0.3 && h < 0.34) c.lerp(COL.limestone, 0.6);
        } else if (h > 0.66) mix(c, COL.grass, COL.ochre, fbm2(u * 9, v * 9, 1, { seed: 18 }) * 0.6);
        else mix(c, COL.jungle, COL.jungleLight, fbm2(u * 9, v * 9, 1, { seed: 3 }));
      },
      0,
      Z,
      { res: 150 },
    );
    const brick = stone([176, 128, 96]);
    // The lion terrace: a platform on the apron at the foot of the wall, the paws flanking the stair.
    let vFoot = -1;
    for (let vv = -1; vv < 0; vv += 0.004) {
      if (height(0, vv) > 0.36) {
        vFoot = vv;
        break;
      }
    }
    const footZ = Z + vFoot * 0.8;
    const footY = height(0, vFoot - 0.05);
    k.box(0.22, 0.03, 0.12, brick, 0, footY - 0.01, footZ - 0.08);
    for (const x of [-0.05, 0.05]) {
      k.box(0.035, 0.04, 0.06, brick, x, footY + 0.02, footZ - 0.1);
      for (let t = 0; t < 3; t += 1) k.box(0.01, 0.012, 0.012, marble, x - 0.012 + t * 0.012, footY + 0.02, footZ - 0.135);
    }
    // The water gardens and the moat towards the board.
    k.water(0.95, 0.06, 0, Z - 0.7, 0.01, { rect: true });
    for (const x of [-0.22, 0, 0.22]) k.water(0.11, 0.12, x, Z - 0.56, 0.012, { rect: true });
    // Palace terraces and the summit tank.
    for (let i = 0; i < 9; i += 1) {
      const x = -0.16 + (i % 3) * 0.16;
      const z = Z - 0.08 + Math.floor(i / 3) * 0.1;
      k.box(0.08, 0.018, 0.05, brick, x, height((x / 0.8), (z - Z) / 0.8) - 0.006, z);
    }
    k.water(0.07, 0.05, 0.1, Z + 0.12, height(0.125, 0.15) + 0.004, { rect: true });
    // Forest and boulders on the apron.
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0, n = 0; i < 700 && n < 120; i += 1) {
      const u = rnd() * 2 - 1;
      const v = rnd() * 2 - 1;
      const h = height(u, v);
      const rho = Math.hypot(u / 1.45, v / 0.92);
      if (h < 0.01 || rho < edgeAt(Math.atan2(v, u)) + 0.04 || Math.abs(u) > 0.94 || Math.abs(v) > 0.94) continue;
      if (Math.abs(u) < 0.2 && v < -0.45) continue;
      k.tree(n % 7 ? 'broadleaf' : 'palm', 0.03 + rnd() * 0.02, u * 0.8, Z + v * 0.8, { y: h - 0.004, variant: n % 3, ry: n });
      n += 1;
    }
    for (let i = 0; i < 7; i += 1) {
      const a = -2.2 + i * 0.7;
      const e = edgeAt(a) + 0.08;
      k.rock(0.035 + (i % 3) * 0.012, stone([140, 128, 112]), Math.cos(a) * e * 1.45 * 0.8, 0.02, Z + Math.sin(a) * e * 0.92 * 0.8);
    }
  },

  /** Ha Long Bay: jungle-capped limestone towers in emerald water, a junk under red sails. */
  'ha-long-bay'(k) {
    const Z = 1.0;
    const W = 2.0;
    const D = 1.8;
    k.water(W, D, 0, Z, 0.008, { mat: lagoon(0x3d8f7c), rect: false });
    // Tower positions (u, v, radius, height).
    const towers = [];
    let s = 7;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 26; i += 1) {
      const u = rnd() * 1.8 - 0.9;
      const v = rnd() * 1.6 - 0.75;
      if (Math.hypot(u, v + 0.7) < 0.35) continue; // keep the channel to the board open
      const back = (v + 1) / 2;
      towers.push([u, v, 0.07 + rnd() * 0.07, (0.35 + rnd() * 0.45) * (0.65 + back * 0.5)]);
    }
    towers.push([0.05, 0.25, 0.16, 1]);
    const height = (u, v) => {
      let h = -0.02;
      for (const [tu, tv, r, th] of towers) {
        const d = Math.hypot(u - tu, (v - tv) * 1.1) / r;
        if (d > 1.3) continue;
        // Sheer, slightly undercut sides and a rounded jungle cap.
        const tower = smoothstep(1 - d, -0.05, 0.12) * th * (1 - 0.18 * d * d) * (0.92 + 0.16 * fbm2(u * 14, v * 14, 1, { seed: 41 }));
        h = Math.max(h, tower);
      }
      return h;
    };
    k.terrain(
      W,
      D,
      height,
      (h, sl, u, v, c) => {
        if (sl > 0.45) mix(c, COL.limestone, COL.limestoneDark, fbm2(u * 20, v * 20, 1, { seed: 2 }) + (h < 0.08 ? 0.5 : 0));
        else mix(c, COL.jungle, COL.jungleLight, fbm2(u * 12, v * 12, 1, { seed: 5 }));
      },
      0,
      Z,
      { res: 170, floor: -0.02, noFade: true },
    );
    // A junk with red sails in the channel.
    const hull = wood(0x6a4a30);
    k.box(0.12, 0.025, 0.035, hull, 0.06, 0.008, Z - 0.62, { ry: 0.3 });
    const sail = paint(0xb8442c, 0.9);
    for (const dx of [-0.03, 0.01, 0.045]) k.box(0.004, 0.08 - Math.abs(dx) * 0.4, 0.05, sail, 0.06 + dx, 0.03, Z - 0.62 + dx * 0.3, { ry: 0.3 + Math.PI / 2 });
  },

  /** Milford Sound: the fjord between sheer walls, Mitre Peak, Stirling Falls. */
  'milford-sound'(k) {
    const Z = 1.05;
    const W = 2.0;
    const D = 2.0;
    k.water(W * 0.9, D * 0.98, 0, Z, 0.008, { mat: lagoon(0x24576a), rect: true });
    const height = (u, v) => {
      // The fjord runs away from the board: walls rise steeply either side of its channel.
      const channel = 0.18 + 0.08 * Math.sin(v * 2.2) + 0.1 * (v + 1) * 0.25;
      const dx = Math.abs(u - 0.08 * Math.sin(v * 3));
      const wall = smoothstep(dx - channel, 0, 0.16) * (0.55 + 0.3 * ridged(u * 2, v * 2, 1, { seed: 51, octaves: 4 }));
      // Mitre Peak: a steep pointed pyramid on the left shore.
      const mitre = Math.max(0, 1 - Math.hypot((u + 0.42) / 0.22, (v - 0.05) / 0.2)) ** 0.85;
      return Math.max(wall, mitre) - 0.015;
    };
    k.terrain(
      W,
      D,
      height,
      (h, sl, u, v, c) => {
        if (h > 0.82) mix(c, COL.rock, COL.snow, smoothstep(h, 0.82, 0.9));
        else if (sl > 0.55) mix(c, COL.rockDark, COL.rock, fbm2(u * 12, v * 12, 1, { seed: 4 }));
        else mix(c, COL.forest, COL.jungleLight, fbm2(u * 10, v * 10, 1, { seed: 6 }) * 0.6);
      },
      0,
      Z,
      { res: 150, floor: -0.015 },
    );
    // Stirling Falls on the right wall.
    k.falls(0.03, 0.34, 0.28, 0.01, Z - 0.1, { ry: -Math.PI / 2 });
    steamPlume(k, 0.26, 0.02, Z - 0.1, { count: 6, height: 0.12, spread: 0.06, size: 0.08 });
  },

  /** The Twelve Apostles: limestone stacks off a cliffed coast, the Southern Ocean round them. */
  'twelve-apostles'(k) {
    const Z = 1.0;
    const W = 2.0;
    const D = 1.4;
    // The Southern Ocean: a wide, soft-edged sea that reaches round the stacks to the cliff foot.
    k.water(W * 1.2, D * 1.0, 0, Z - 0.32, 0.008, { mat: lagoon(0x2c7d93) });
    const stacks = [
      [-0.75, -0.3, 0.1, 0.62],
      [-0.5, -0.46, 0.085, 0.55],
      [-0.27, -0.28, 0.12, 0.7],
      [-0.04, -0.52, 0.08, 0.5],
      [0.2, -0.34, 0.11, 0.66],
      [0.43, -0.52, 0.07, 0.42],
      [0.63, -0.28, 0.1, 0.6],
      [0.84, -0.46, 0.07, 0.38],
    ];
    const height = (u, v) => {
      // The mainland cliff runs across the back, its face scalloped by bays.
      const cliffLine = 0.05 + 0.1 * Math.sin(u * 7) + 0.05 * fbm2(u * 5, 0, 1, { seed: 61 });
      const cliff = smoothstep(v - cliffLine, -0.01, 0.04) * (0.92 + 0.08 * fbm2(u * 6, v * 6, 1, { seed: 63 }));
      let h = cliff;
      for (const [su, sv, r, sh] of stacks) {
        const wob = 1 + 0.4 * (fbm2(u * 9 + su * 5, v * 9, 1, { seed: 65, octaves: 2 }) - 0.5);
        const d = (Math.hypot(u - su, (v - sv) * 1.3) / (r * 1.3)) * wob;
        if (d < 1.3) h = Math.max(h, smoothstep(1 - d, -0.05, 0.12) * sh * (1 - 0.05 * d * d) * (0.96 + 0.08 * fbm2(u * 16, v * 16, 1, { seed: 66 })));
      }
      return h - 0.015;
    };
    k.terrain(
      W,
      D,
      height,
      (h, sl, u, v, c) => {
        if (sl > 0.45) mix(c, COL.ochre, COL.limestoneDark, smoothstep(Math.sin(h * 40 + fbm2(u * 3, v * 3, 1, { seed: 64 }) * 2), -0.2, 0.8) * 0.7);
        else if (h > 0.5) mix(c, COL.grass, COL.ochre, 0.15);
        else mix(c, COL.sand, COL.ochre, 0.4);
      },
      0,
      Z,
      { res: 160, floor: -0.015 },
    );
  },

  /** Isla del Sol: a terraced island in deep Lake Titicaca, Inca stairs and ruins. */
  'isla-del-sol'(k) {
    const Z = 1.0;
    const W = 2.0;
    const D = 1.7;
    k.water(W, D, 0, Z, 0.008, { mat: lagoon(0x1f4f8f) });
    const height = (u, v) => {
      const rho = Math.hypot(u / 0.94, v / 0.38) * (1 + 0.2 * (fbm2(u * 3, v * 3, 1, { seed: 73, octaves: 3 }) - 0.5));
      const isl = Math.max(0, 1 - rho) ** 0.45 * (0.7 + 0.4 * ridged(u * 2.5, v * 2.5, 1, { seed: 71, octaves: 3 }));
      // Inca terraces: the slopes stepped into level benches.
      const steps = 16;
      const t = isl * steps;
      const stepped = (Math.floor(t) + smoothstep(t - Math.floor(t), 0.8, 1)) / steps;
      return (rho < 1 ? stepped * 0.5 + isl * 0.5 : 0) - 0.015;
    };
    k.terrain(
      W,
      D,
      height,
      (h, sl, u, v, c) => {
        if (h < 0.01) c.copy(COL.sand);
        else if (sl > 0.5) mix(c, COL.terraceDark, COL.rock, 0.45);
        else {
          mix(c, COL.grass, COL.terrace, fbm2(u * 6, v * 6, 1, { seed: 75 }));
          c.lerp(COL.ochre, smoothstep(sl, 0.3, 0.55) * 0.5);
        }
      },
      0,
      Z,
      { res: 150, floor: -0.015 },
    );
    // The Inca stair from the landing, the Pilko Kaina ruins, a few reed boats.
    const st = stone([150, 132, 110]);
    k.box(0.04, 0.12, 0.02, st, 0.1, 0.0, Z - 0.42, { rx: -0.9 });
    k.box(0.12, 0.05, 0.08, st, -0.2, 0.18, Z - 0.3);
    const reed = paint(0xc9a85a, 0.95);
    for (const [x, z] of [[0.3, -0.62], [0.42, -0.58], [-0.4, -0.66]]) k.box(0.07, 0.012, 0.018, reed, x, 0.01, Z + z, { ry: 0.4 });
  },
};

