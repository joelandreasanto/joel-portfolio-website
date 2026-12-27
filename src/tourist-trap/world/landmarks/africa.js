/* ============================================================================
   TOURIST TRAP — LANDMARKS: AFRICA & MIDDLE EAST (9)
   El Jem · Deadvlei · Victoria Falls · Kilimanjaro · Ait Benhaddou · Baalbek ·
   Petra · Pyramids of Giza & Sphinx · Luxor Temple
   ============================================================================ */

import * as THREE from 'three';
import { gold, paint, rock, sandstone, upLight } from '../materials.js';
import { fbm2, smoothstep } from '../terrain/noise.js';
import { amphitheatre, crenels, loft, pyramid, rainbow, steamPlume, windowGrid } from './pieces.js';

const SAND = [214, 178, 122];

export const AFRICA = {
  'el-jem'(k) {
    const m = sandstone([206, 168, 112]);
    k.box(1.1, 0.03, 1.6, paint(0xcfb07a), 0, 0, 1.0);
    amphitheatre(k, m, 0, 1.05, 0.46, 0.36, 3, 22, 0.22, (i, t) => t === 2 && i >= 3 && i <= 8, paint(0xd8bf8a));
    // Olive-country town at its feet.
    for (const [x, z, h] of [[-0.42, 0.25, 0.12], [-0.3, 0.2, 0.09], [0.36, 0.22, 0.11], [0.44, 0.42, 0.08]]) k.box(0.1, h, 0.1, paint(0xf2ead8), x, 0, z);
  },

  /**
   * Patch 9: Deadvlei: open-front white cracked clay pan framed around the back and flanks by
   * towering smooth red-orange Namib dunes (never blocking the front view!), populated by 26
   * starkly visible 900-year-old blackened camelthorn trees.
   */
  deadvlei(k) {
    const W = 3.0;
    const D = 2.4;
    const panR = (u, v) => Math.hypot(u / 0.44, (v + 0.16) / 0.36);
    // Open-front horseshoe of smooth Namib star dunes curving around the BACK and SIDES only!
    const crests = [
      [-0.45, 0.46, 0.45, 0.78, 1.0], // Big Daddy towering behind the pan
      [0.36, 0.48, -0.4, 0.74, 0.86],
      [0.68, 0.06, 1.25, 0.56, 0.6],
      [-0.72, 0.04, 1.9, 0.56, 0.58],
      [0.02, 0.82, 0.05, 0.92, 0.74],
    ];
    const height = (u, v) => {
      let h = 0;
      for (const [u0, v0, a, len, hh] of crests) {
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const du = u - u0;
        const dv = v - v0;
        const along = du * ca + dv * sa;
        let across = -du * sa + dv * ca;
        across += 0.04 * Math.sin(along * 7 + u0 * 5);
        const bell = Math.max(0, 1 - (along / len) ** 2);
        if (bell <= 0) continue;
        const peak = hh * bell ** 0.95;
        const ww = 0.44 * peak + 0.07;
        const lw = 0.2 * peak + 0.04;
        const p = across < 0 ? Math.max(0, 1 + across / ww) ** 1.45 : Math.max(0, 1 - across / lw) ** 1.25;
        h = Math.max(h, peak * p);
      }
      // Keep the front sightline completely flat and open!
      const openFront = smoothstep(v, -0.58, -0.18);
      h *= openFront;
      h += 0.01 * fbm2(u * 12, v * 12, 1, { seed: 131 }) * openFront;
      return h * smoothstep(panR(u, v), 0.98, 1.32);
    };
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      if (panR(u, v) < 1.12 && h < 0.025) {
        c.set(0xefe8d6).lerp(new THREE.Color(0xd7ccb5), smoothstep(fbm2(u * 40, v * 40, 1, { seed: 133 }), 0.55, 0.75));
        return;
      }
      c.set(0xd86f34).lerp(new THREE.Color(0xe68e4f), smoothstep(h, 0.25, 0.85) * 0.52);
      c.lerp(new THREE.Color(0x9a4320), smoothstep(sl, 0.28, 0.58) * 0.75);
      c.lerp(new THREE.Color(0xdcc29c), (1 - smoothstep(h, 0.0, 0.05)) * 0.55);
    }, 0, 0, { res: 170 });
    // 26 blackened, twisted camelthorn trees standing starkly across the open white pan.
    const trees = [
      [-0.36, -0.34, 1.05], [-0.14, -0.22, 0.92], [0.06, -0.14, 1.0], [0.28, -0.28, 0.96],
      [-0.24, -0.04, 0.86], [0.18, 0.02, 0.88], [-0.42, -0.16, 0.78], [0.42, -0.14, 0.82],
      [-0.04, -0.44, 0.9], [0.22, -0.46, 0.74], [-0.28, -0.48, 0.84], [0.36, -0.38, 0.76],
      [-0.08, 0.08, 0.8], [0.02, -0.32, 1.08], [-0.32, -0.24, 0.72], [0.14, -0.18, 0.82],
      [-0.18, -0.36, 0.95], [0.32, -0.04, 0.78], [-0.46, -0.28, 0.7], [0.46, -0.26, 0.68],
      [-0.12, -0.12, 0.88], [0.24, -0.1, 0.92], [-0.22, -0.28, 0.75], [0.08, -0.42, 0.86],
      [-0.38, -0.06, 0.82], [0.12, 0.1, 0.76],
    ];
    for (let i = 0; i < trees.length; i += 1) {
      const [u, v, s] = trees[i];
      k.tree('deadTree', 0.095 * s, u * (W / 2), v * (D / 2), { variant: i % 3, ry: i * 1.7 });
    }
  },

  /**
   * Patch 5A: Victoria Falls, Mosi-oa-Tunya: the broad Zambezi sliding over a straight basalt
   * lip into a narrow chasm in one long curtain of water broken by rocky islands, the spray
   * rising out of the gorge with its rainbow, the rainforest on the facing rim and the
   * zig-zag gorge carrying the river away.
   */
  'victoria-falls'(k) {
    const W = 3.2;
    const D = 2.0;
    const lipV = 0.12;
    const gorgeV = lipV - 0.3;
    const exitU = 0.55;
    const height = (u, v) => {
      // A broad basalt plateau, its outer edges falling gently to the plain; the falls drop
      // into the gorge in front of it, beyond a low rainforest ridge (the Knife-Edge side).
      const mask = smoothstep(1 - Math.hypot(u, v * 0.8), 0, 0.6);
      const back = smoothstep(v, lipV - 0.005, lipV + 0.01) * mask;
      const ridge = Math.exp(-(((v - (gorgeV - 0.1)) / 0.09) ** 2)) * 0.3 * (0.9 + 0.2 * fbm2(u * 5, v * 5, 1, { seed: 141 })) * smoothstep(1 - Math.abs(u), 0, 0.3);
      const floor = 0.05 * smoothstep(v, gorgeV - 0.25, gorgeV - 0.1) * (1 - smoothstep(v, lipV, lipV + 0.01));
      let h = Math.max(back, ridge, floor);
      // The exit gorge zig-zagging away through the ridge.
      const zig = exitU + 0.08 * Math.sign(Math.sin(v * 7)) * Math.min(1, Math.abs(Math.sin(v * 7)) * 3);
      if (v < gorgeV + 0.02) h *= smoothstep(Math.abs(u - zig), 0.04, 0.08);
      return Math.max(0, h);
    };
    const hAt = (x, z) => height(x / (W / 2), z / (D / 2));
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      c.set(0x3f6b33).lerp(new THREE.Color(0x587d3c), fbm2(u * 8, v * 8, 1, { seed: 143 }));
      const inGorge = v > gorgeV - 0.08 && v < lipV + 0.05;
      if (sl > 0.5 && inGorge) c.set(0x4b3f36).lerp(new THREE.Color(0x2f2925), fbm2(u * 6, h * 20, 1, { seed: 144 }) * 0.7);
      else if (sl > 0.5) c.lerp(new THREE.Color(0x6a5a44), 0.45);
      if (h < 0.06 && v > gorgeV - 0.15 && v < lipV) c.set(0x5d6a52);
    }, 0, 0, { res: 170 });
    const lipZ = lipV * (D / 2);
    const gorgeZ = gorgeV * (D / 2);
    // The Zambezi above the falls, its islands and their trees.
    k.water(W * 0.42, (0.36 - lipV) * (D / 2), 0, (lipZ + 0.36 * (D / 2)) / 2 + 0.004, 1.006, { rect: true });
    for (const [x, z, r] of [[-0.41, 0.15, 0.04], [-0.04, 0.17, 0.05], [0.33, 0.15, 0.04]]) {
      k.cyl(r, 0.02, rock([70, 64, 58]), x, 0.995, z, { seg: 12, sz: 0.6 });
      k.tree('broadleaf', 0.07, x, z, { y: 1.01, variant: 1 });
    }
    // The curtain of water: falls along the whole lip, broken by a few rocky gaps.
    const segs = [[-0.66, -0.44], [-0.38, -0.08], [0.0, 0.3], [0.36, 0.64]];
    for (const [a, b] of segs) k.falls(b - a, 0.96, (a + b) / 2, 0.04, lipZ - 0.006);
    k.water(W * 0.5, (lipV - gorgeV) * (D / 2) * 0.6, 0, lipZ - 0.06, 0.05, { mat: paint(0xe8f2f0, 0.3) });
    // The spray rising out of the gorge, and its rainbow.
    for (let i = 0; i < 4; i += 1) steamPlume(k, -0.54 + i * 0.36, 0.1, lipZ - 0.08, { count: 9, height: 1.25, spread: 0.18, size: 0.42 });
    rainbow(k, 0.45, -0.3, 0.55, gorgeZ - 0.05);
    // Rainforest on the facing rim, fed by the spray.
    for (let i = 0, n = 0; i < 700 && n < 110; i += 1) {
      const x = (((i * 0.7548776) % 1) - 0.5) * W * 0.94;
      const z = gorgeZ + 0.12 - ((i * 0.5698403) % 1) * 0.6;
      const y = hAt(x, z);
      if (y > 0.5) continue;
      k.tree(i % 5 ? 'broadleaf' : 'palm', 0.08, x, z, { y: y - 0.006, variant: i % 3, ry: i });
      n += 1;
    }
  },

  /**
   * Patch 5A: Aït Benhaddou: the earthen ksar climbing its hill above the Ounila, tapering
   * kasbah towers with their decorated crenellations and small dark windows, the fortified
   * granary on the summit, palms and the river's gravel bed at the foot.
   */
  'ait-benhaddou'(k) {
    const W = 2.6;
    const D = 2.0;
    const earths = [sandstone([188, 122, 82]), sandstone([170, 108, 72]), sandstone([200, 138, 96])];
    const dark = paint(0x3a2a20, 0.9);
    const height = (u, v) => {
      const hill = Math.max(0, 1 - Math.hypot(u * 1.15, (v - 0.4) * 1.25)) ** 1.25 * 0.62;
      return Math.max(0.01, hill + 0.02 * fbm2(u * 7, v * 7, 1, { seed: 151 })) * smoothstep(v, -0.75, -0.55) + (v < -0.55 ? 0 : 0);
    };
    const hAt = (x, z) => height(x / (W / 2), z / (D / 2));
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      c.set(0xb48c62).lerp(new THREE.Color(0x9a7650), smoothstep(sl, 0.3, 0.6));
      if (v < -0.55) c.set(0xc2b49a);
    }, 0, 0, { res: 120 });
    k.water(W * 0.9, 0.12, 0, -0.8, 0.006, { rect: true });
    /** A kasbah: tapering walls, corner towers with stepped crenellations, a few windows. */
    const kasbah = (x, z, w, h, i) => {
      const y = hAt(x, z) - 0.02;
      const m = earths[i % 3];
      loft(k, [[w, w * 0.9, 0], [w * 0.9, w * 0.82, h]], m, x, y, z);
      windowGrid(k, w * 0.7, h * 0.7, 2, Math.max(1, Math.round(h / 0.06)), dark, x, y + h * 0.2, z - w * 0.44, { ww: 0.25, wh: 0.35 });
      if (i % 2 === 0) {
        for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const tx = x + dx * w * 0.42;
          const tz = z + dz * w * 0.38;
          loft(k, [[w * 0.26, w * 0.26, 0], [w * 0.2, w * 0.2, h * 1.3]], m, tx, y, tz);
          for (const s of [-1, 1]) k.box(w * 0.06, w * 0.08, w * 0.06, m, tx + s * w * 0.07, y + h * 1.3, tz);
        }
      }
      crenels(k, w * 0.86, y + h, z - w * 0.4, m, x, w * 0.07);
    };
    let i = 0;
    for (let row = 0; row < 6; row += 1) {
      const v = -0.45 + row * 0.13;
      const span = 0.75 - row * 0.09;
      for (let u = -span; u <= span; u += 0.16 + ((row * 7 + i) % 3) * 0.02) {
        const x = (u + 0.03 * Math.sin(row * 3 + u * 9)) * (W / 2);
        const z = v * (D / 2);
        kasbah(x, z, 0.1 + ((i * 7) % 4) * 0.012, 0.11 + ((i * 5) % 5) * 0.03, i);
        i += 1;
      }
    }
    // The agadir: the fortified granary crowning the hill.
    const ty = hAt(0, 0.4 * (D / 2)) - 0.03;
    k.box(0.32, 0.12, 0.2, earths[1], 0, ty, 0.4 * (D / 2));
    crenels(k, 0.32, ty + 0.12, 0.4 * (D / 2) - 0.09, earths[1], 0, 0.025);
    // Palms along the river.
    for (let p = 0; p < 16; p += 1) k.tree('palm', 0.14, -1.2 + p * 0.16, -0.64 - (p % 3) * 0.04, { variant: p % 3, ry: p });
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

  /**
   * Patch 5A: Petra's Treasury, Al-Khazneh: the two-storey classical façade carved out of the
   * rose sandstone cliff (columned portico and pediment below, the tholos between broken
   * pediments above), facing out of the Siq's narrow, banded canyon onto its sand square.
   */
  petra(k) {
    const W = 2.0;
    const D = 1.6;
    const height = (u, v) => {
      const back = smoothstep(v, 0.02, 0.06);
      const half = 0.34 + 0.12 * (v + 1) / 1.06 - 0.22 * smoothstep(v, -0.2, -1);
      const side = smoothstep(Math.abs(u) - half, -0.02, 0.06);
      const cliff = Math.max(back, side);
      const top = 1 + 0.12 * fbm2(u * 4, v * 4, 1, { seed: 161, octaves: 3 }) - 0.1 * smoothstep(Math.abs(u), 0.7, 1);
      return Math.max(0.005, cliff * top);
    };
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      const band = Math.sin(h * 26 + fbm2(u * 3, v * 3, 1, { seed: 163 }) * 5);
      c.set(0xc0705a).lerp(new THREE.Color(0xd99a72), smoothstep(band, 0.3, 0.9) * 0.6).lerp(new THREE.Color(0x8e4f40), smoothstep(band, -0.4, -0.9) * 0.5);
      if (h < 0.02) c.set(0xd9b48c);
    }, 0, 0, { res: 150 });
    const m = sandstone([210, 140, 112]);
    const shadow = paint(0x5a3428, 0.95);
    const z0 = 0.03 * (D / 2) - 0.012;
    // The lower storey: stepped base, six columns, entablature and pediment, the dark portico.
    k.box(0.5, 0.03, 0.06, m, 0, 0, z0 - 0.02);
    k.box(0.34, 0.24, 0.02, shadow, 0, 0.03, z0 + 0.012);
    for (let c = 0; c < 6; c += 1) {
      const x = -0.2 + c * 0.08;
      k.cyl(0.016, 0.24, m, x, 0.03, z0 - 0.02, { seg: 10, rt: 0.014 });
      k.lathe([[0.013, 0], [0.026, 0.03], [0.022, 0.04]], m, x, 0.255, z0 - 0.02, { seg: 10 });
    }
    k.box(0.5, 0.05, 0.05, m, 0, 0.29, z0 - 0.02);
    k.prism([[-0.2, 0], [0.2, 0], [0, 0.07]], 0.04, m, 0, 0.34, z0 - 0.02);
    // The upper storey: the tholos (round kiosk with its conical roof and urn) between
    // pavilions under broken pediments.
    k.box(0.5, 0.025, 0.04, m, 0, 0.41, z0 - 0.01);
    k.cyl(0.055, 0.17, m, 0, 0.435, z0 - 0.03, { seg: 16 });
    for (let c = 0; c < 6; c += 1) k.cyl(0.008, 0.17, m, Math.cos((c / 5) * Math.PI) * 0.06, 0.435, z0 - 0.03 - Math.sin((c / 5) * Math.PI) * 0.05, { seg: 6 });
    k.cone(0.065, 0.07, m, 0, 0.605, z0 - 0.03, { seg: 16 });
    k.lathe([[0.001, 0], [0.012, 0.004], [0.02, 0.025], [0.01, 0.045], [0.002, 0.06]], m, 0, 0.675, z0 - 0.03, { seg: 10 });
    for (const s of [-1, 1]) {
      for (const dx of [0.1, 0.16, 0.22]) k.cyl(0.011, 0.17, m, s * dx, 0.435, z0 - 0.015, { seg: 8 });
      k.box(0.16, 0.035, 0.04, m, s * 0.16, 0.605, z0 - 0.015);
      k.prism([[0, 0], [0.09, 0], [0, 0.045]], 0.035, m, s * 0.08, 0.64, z0 - 0.015, { ry: s > 0 ? 0 : Math.PI });
      k.box(0.08, 0.12, 0.012, shadow, s * 0.16, 0.45, z0 + 0.005);
    }
    // The sand square in front, a few camels resting by the Siq.
    for (const [x, z] of [[-0.2, -0.4], [0.15, -0.5]]) {
      k.box(0.07, 0.04, 0.025, paint(0xb08a5a, 0.9), x, 0.02, z);
      k.box(0.02, 0.05, 0.02, paint(0xb08a5a, 0.9), x - 0.04, 0.04, z);
    }
  },

  /**
   * Patch 5A: the Pyramids of Giza at their true 52° slopes (Khufu, Khafre still capped with
   * casing stones and standing on higher ground, Menkaure), the queens' pyramids, the
   * causeway, and the Great Sphinx couched before Khafre's valley temple.
   */
  giza(k) {
    const m = sandstone(SAND);
    const casing = sandstone([236, 220, 190]);
    const pyr = (base, h, x, z, y = 0) => pyramid(k, base, h, m, x, z, y);
    pyr(1.57, 1.0, 0.55, 0.15);
    pyr(1.5, 0.96, -0.55, 0.95, 0.07);
    k.cone(0.088, 0.15, casing, -0.55, 0.07 + 0.96 - 0.15 + 0.004, 0.95, { seg: 4, ry: Math.PI / 4 });
    pyr(0.73, 0.46, -1.35, 1.65, 0.03);
    for (const [x, z] of [[1.25, -0.2], [1.25, 0.15], [1.25, 0.5]]) pyr(0.32, 0.2, x, z);
    for (const [x, z] of [[-1.05, 1.95], [-0.85, 1.95], [-0.65, 1.95]]) pyr(0.22, 0.14, x, z, 0.03);
    // Khafre's causeway down to the valley temple and the Sphinx.
    k.box(0.06, 0.02, 1.3, m, -0.25, 0, 0.1, { ry: 0.25 });
    k.box(0.3, 0.08, 0.22, m, 0.02, 0, -0.55);
    const s = k.group(-0.26, 0, -0.62);
    const lion = sandstone([206, 176, 128]);
    loft(k, [[0.11, 0.42, 0, 0.03], [0.12, 0.42, 0.07, 0.03], [0.1, 0.36, 0.12, 0.05]], lion, 0, 0, 0, { parent: s });
    for (const x of [-0.035, 0.035]) k.box(0.03, 0.035, 0.16, lion, x, 0, -0.22, { parent: s });
    loft(k, [[0.08, 0.08, 0.1, -0.13], [0.075, 0.07, 0.19, -0.14]], lion, 0, 0, 0, { parent: s });
    loft(k, [[0.13, 0.09, 0.16, -0.12], [0.05, 0.06, 0.24, -0.12]], sandstone([196, 166, 120]), 0, 0, 0, { parent: s });
    k.box(0.05, 0.055, 0.04, lion, 0, 0.17, -0.175, { parent: s });
    k.water(4, 0.6, 0, -1.1, 0.004, { mat: paint(0x9fae72, 0.95) });
  },

  /**
   * Patch 5A: Luxor Temple: the battered first pylon, its obelisk and seated colossi of
   * Ramesses II, the avenue of sphinxes, and behind the gate the great colonnade of open
   * papyrus columns under their architraves, the courts beyond, the Nile and its palms.
   */
  luxor(k) {
    const m = sandstone([212, 176, 120]);
    const lit = upLight(0xd4ae74, { peak: 0.12, color: 0xffa64a });
    const dark = paint(0x4a3a28, 0.95);
    // The pylon: two battered towers with their cornices, the gate between.
    for (const s of [-1, 1]) {
      loft(k, [[0.62, 0.3, 0], [0.5, 0.22, 0.92]], lit, s * 0.42, 0, 0);
      k.box(0.54, 0.05, 0.25, m, s * 0.42, 0.92, 0);
      for (const dx of [-0.12, 0.12]) k.box(0.03, 0.8, 0.01, dark, s * 0.42 + dx, 0.05, -0.15);
    }
    loft(k, [[0.24, 0.26, 0], [0.22, 0.24, 0.66]], m, 0, 0, 0);
    k.box(0.12, 0.42, 0.27, dark, 0, 0, 0);
    // The obelisk (its twin stands in Paris) and the seated colossi.
    k.cyl(0.05, 0.98, m, -0.35, 0, -0.42, { rt: 0.033, seg: 4, ry: Math.PI / 4 });
    k.cone(0.047, 0.07, gold(), -0.35, 0.98, -0.42, { seg: 4, ry: Math.PI / 4 });
    for (const x of [-0.2, 0.2]) {
      const g = k.group(x, 0, -0.22);
      k.box(0.14, 0.24, 0.17, m, 0, 0, 0.02, { parent: g });
      k.box(0.11, 0.18, 0.1, m, 0, 0.24, 0.04, { parent: g });
      for (const lx of [-0.03, 0.03]) k.box(0.04, 0.22, 0.06, m, lx, 0.02, -0.08, { parent: g });
      loft(k, [[0.1, 0.08, 0.42], [0.06, 0.06, 0.52]], m, 0, 0, 0.03, { parent: g });
      k.box(0.05, 0.06, 0.05, m, 0, 0.43, 0.01, { parent: g });
    }
    // The avenue of sphinxes leading to the gate.
    for (let i = 0; i < 9; i += 1) {
      for (const x of [-0.22, 0.22]) {
        const z = -0.55 - i * 0.14;
        k.box(0.05, 0.04, 0.11, m, x, 0.02, z);
        k.box(0.04, 0.05, 0.035, m, x, 0.05, z - 0.04);
        k.box(0.06, 0.02, 0.13, m, x, 0, z);
      }
    }
    k.box(0.3, 0.008, 1.3, paint(0xd8c49a, 0.95), 0, 0, -1.15);
    // The colonnade of Amenhotep III: seven pairs of papyrus columns with open capitals.
    for (let i = 0; i < 7; i += 1) {
      for (const x of [-0.12, 0.12]) {
        const z = 0.32 + i * 0.13;
        k.cyl(0.05, 0.72, lit, x, 0, z, { seg: 12, rt: 0.045 });
        k.lathe([[0.045, 0], [0.07, 0.05], [0.085, 0.1], [0.085, 0.11]], m, x, 0.72, z, { seg: 12 });
      }
    }
    for (const x of [-0.12, 0.12]) k.box(0.1, 0.07, 0.94, m, x, 0.83, 0.71);
    // The sun court beyond: a hall of lower columns round an open yard.
    for (let i = 0; i < 6; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        if (j > 0 && j < 3 && i > 0 && i < 5) continue;
        k.cyl(0.035, 0.46, m, -0.35 + i * 0.14, 0, 1.3 + j * 0.13, { seg: 10 });
      }
    }
    k.box(0.85, 0.05, 0.08, m, 0, 0.46, 1.3);
    k.box(0.85, 0.05, 0.08, m, 0, 0.46, 1.69);
    k.water(3.2, 0.5, 0, 2.15, 0.006, { rect: true });
    for (let p = 0; p < 12; p += 1) k.tree('palm', 0.5, -1.4 + p * 0.25, 1.85 - (p % 2) * 0.06, { variant: p % 3, ry: p });
  },
};

