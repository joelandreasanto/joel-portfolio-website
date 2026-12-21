/* ============================================================================
   TOURIST TRAP — LANDMARKS: EUROPE (9 + Dover for old saves)
   Sagrada Família · Stonehenge · Cliffs of Dover (retired from the draw,
   kept for saved trips) · Mont-Saint-Michel (tidal island) ·
   Neuschwanstein · Acropolis · Colosseum · Ponte Vecchio · St. Peter's
   Basilica (flickering medieval rooftop candles at night). The Matterhorn
   is heightmap terrain (terrain/wonders.js).

   Patch 4B (true proportions): the Sagrada Família is a Latin-cross
   basilica (nave, transept, apse) with pitched roofs, stepped sculpted
   portal façades and 18 tapering parabolic spires at their real relative
   heights (Jesus 172.5 m, Mary 138 m, the Evangelists 135 m, the Apostles
   98–112 m); the Colosseum is the true 189 × 156 m ellipse, 48 m high:
   three arcaded travertine storeys and the attic, its outer ring broken
   away in steps on one side to show the inner ring, round a sand arena
   with the hypogeum. Neuschwanstein stands on its rocky hill with the
   real Alps behind it on the European horizon.
   ============================================================================ */

import * as THREE from 'three';
import { chalk, foliage, gold, marble, nightGlow, paint, stone } from '../materials.js';
import { softDot } from '../textures.js';
import { fbm2, smoothstep } from '../terrain/noise.js';
import { crenels, ellipseRing, ellipticArcade, gableRoof, hipRoof, loft, parabolicSpire, windowGrid } from './pieces.js';

const TRAVERTINE = [212, 196, 164];

export const EUROPE = {
  sagrada_familia(k, ctx) {
    // Site units ≈ 100 m. The Glory façade faces the board (−z); the nave runs away from it.
    const ochre = stone([184, 164, 128]);
    const old = stone([156, 136, 106]); // the Nativity façade, darker with age
    const pale = stone([206, 192, 164]);
    const roofMat = stone([168, 150, 118]);
    // Patch 5A: carved stone, never an office-window grid: lancets, buttresses and pinnacles instead.
    const glass = stone([206, 186, 148]);
    const dark = paint(0x3a3128, 0.9);
    const mosaic = [paint(0xd8a23a, 0.4, 0.3), paint(0xb8323a, 0.5), paint(0xf2ede2, 0.5), paint(0x3a6fb0, 0.5)];
    const nave = { z0: -0.36, z1: 0.3, w: 0.15, aisle: 0.42, h: 0.3, hAisle: 0.2 };
    const len = nave.z1 - nave.z0;
    const mid = (nave.z0 + nave.z1) / 2;
    // Nave and double aisles, a pitched roof over each.
    k.box(nave.aisle, nave.hAisle, len, glass, 0, 0, mid);
    k.box(nave.w, nave.h, len, glass, 0, 0, mid);
    k.prism([[-nave.w / 2 - 0.01, 0], [nave.w / 2 + 0.01, 0], [0, 0.11]], len, roofMat, 0, nave.h, mid);
    for (const sx of [-1, 1]) {
      const inner = (nave.w / 2) * sx;
      const outer = (nave.aisle / 2 + 0.008) * sx;
      k.prism(sx > 0 ? [[inner, 0], [outer, 0], [inner, 0.07]] : [[outer, 0], [inner, 0], [inner, 0.07]], len, roofMat, 0, nave.hAisle, mid);
    }
    // Transept across the crossing, with its own pitched roof.
    const tr = { x: 0.3, z: 0.0, d: 0.26 };
    k.box(tr.x * 2, nave.h, tr.d, glass, 0, 0, tr.z);
    k.prism([[-tr.d / 2 - 0.01, 0], [tr.d / 2 + 0.01, 0], [0, 0.1]], tr.x * 2, roofMat, 0, nave.h, tr.z, { ry: Math.PI / 2 });
    // Apse: a half-round chevet of chapels behind the crossing, ringed by small pinnacles.
    k.cyl(0.2, nave.h * 0.9, glass, 0, 0, nave.z1, { seg: 20, t0: -Math.PI / 2, tl: Math.PI });
    k.dome(0.2, roofMat, 0, nave.h * 0.9, nave.z1, { sy: 0.45, seg: 20 });
    for (let i = 0; i < 7; i += 1) {
      const a = Math.PI * (0.08 + (0.84 * i) / 6);
      parabolicSpire(k, 0.018, 0.16, pale, Math.cos(a) * 0.21, nave.h * 0.6, nave.z1 + Math.sin(a) * 0.21, { seg: 10 });
    }

    // Patch 5A: the walls' Gothic rhythm: tall lancet windows between buttresses topped by
    // pinnacles on the aisles, a clerestory of smaller lancets above them on the nave.
    const spireR = (r, t, bulge) => r * Math.max(0.0005, (1 - t ** (1 / bulge)) ** 0.5);
    for (const sx of [-1, 1]) {
      for (let z = nave.z0 + 0.04; z < nave.z1 - 0.02; z += 0.055) {
        if (Math.abs(z - tr.z) < tr.d / 2 + 0.01) continue;
        k.box(0.006, 0.12, 0.018, dark, sx * (nave.aisle / 2 + 0.002), 0.04, z);
        k.cone(0.011, 0.03, dark, sx * (nave.aisle / 2 + 0.002), 0.16, z, { seg: 4, sz: 0.4 });
        k.box(0.012, nave.hAisle + 0.02, 0.012, ochre, sx * (nave.aisle / 2 + 0.006), 0, z + 0.027);
        k.cone(0.008, 0.05, pale, sx * (nave.aisle / 2 + 0.006), nave.hAisle + 0.02, z + 0.027, { seg: 6 });
        k.box(0.005, 0.07, 0.014, dark, sx * (nave.w / 2 + 0.002), nave.hAisle + 0.015, z);
      }
    }
    for (const sz of [-1, 1]) {
      for (let x = -tr.x + 0.05; x < tr.x - 0.04; x += 0.06) {
        if (Math.abs(x) < nave.w / 2 + 0.01) continue;
        k.box(0.016, 0.13, 0.006, dark, x, 0.05, tr.z + sz * (tr.d / 2 + 0.002));
      }
    }
    for (let i = 0; i < 9; i += 1) {
      const a = Math.PI * (0.06 + (0.88 * i) / 8);
      k.box(0.012, 0.14, 0.006, dark, Math.cos(a) * 0.202, 0.05, nave.z1 + Math.sin(a) * 0.202, { ry: -a + Math.PI / 2 });
    }
    /** Openwork on a tower: stone bands and the spiral of slit openings that let the bells sound. */
    const towerDetail = (x, z, r, h, bulge, mat) => {
      for (let t = 0.16; t < 0.78; t += 0.075) {
        const rr = spireR(r, t, bulge);
        k.cyl(rr * 1.06, h * 0.012, mat, x, t * h, z, { seg: 14 });
      }
      for (let i = 0; i < 22; i += 1) {
        const t = 0.2 + (i / 22) * 0.55;
        const a = i * 0.9;
        const rr = spireR(r, t, bulge) * 1.01;
        k.box(rr * 0.22, h * 0.035, rr * 0.22, dark, x + Math.cos(a) * rr * 0.9, t * h, z + Math.sin(a) * rr * 0.9, { ry: -a });
      }
    };

    // A stepped, sculpted portal façade: a gable rising in tiers over three arched portals.
    const facade = (w, h, depth, mat, x, z, ry) => {
      const g = k.group(x, 0, z, { ry });
      const steps = 5;
      const yAt = (i) => h * (0.5 + (0.5 * i) / steps);
      const halfAt = (i) => (w / 2) * (1 - (i / steps) ** 1.6);
      const right = [[w / 2, 0]];
      for (let i = 0; i < steps; i += 1) {
        right.push([halfAt(i), yAt(i + 1)]);
        if (i < steps - 1) right.push([halfAt(i + 1), yAt(i + 1)]);
      }
      const left = right.map(([px, py]) => [-px, py]).reverse();
      const pts = [...right, [0, h * 1.04], ...left];
      const holes = [-1, 0, 1].map((i) => {
        const pw = i === 0 ? w * 0.2 : w * 0.14;
        const ph = i === 0 ? h * 0.42 : h * 0.32;
        const cx = i * w * 0.3;
        const arch = [[cx - pw / 2, 0.004]];
        for (let s2 = 0; s2 <= 10; s2 += 1) {
          const a = Math.PI - (s2 / 10) * Math.PI;
          arch.push([cx + (Math.cos(a) * pw) / 2, ph - pw / 2 + ((Math.sin(a) * pw) / 2) * 1.5]);
        }
        arch.push([cx + pw / 2, 0.004]);
        return arch;
      });
      k.prism(pts, depth, mat, 0, 0, 0, { parent: g, holes });
      // Recessed portal backs, so the arches read as deep doorways.
      k.box(w * 0.9, h * 0.44, 0.006, stone([120, 104, 82]), 0, 0, depth * 0.45, { parent: g });
      return g;
    };
    facade(0.4, 0.42, 0.05, pale, 0, nave.z0 - 0.02, 0); // Glory (main) façade
    facade(0.24, 0.36, 0.045, old, tr.x + 0.02, tr.z, -Math.PI / 2); // Nativity
    facade(0.24, 0.36, 0.045, ochre, -tr.x - 0.02, tr.z, Math.PI / 2); // Passion

    // Apostle towers: four per façade, the middle pair taller, each tipped with a mosaic pinnacle.
    const apostle = (x, z, h, mat, i) => {
      parabolicSpire(k, 0.034, h, mat, x, 0, z, { bulge: 0.75, seg: 14 });
      towerDetail(x, z, 0.034, h, 0.75, mat);
      k.sphere(0.012, mosaic[i % mosaic.length], x, h * 0.93, z, { seg: 10, rings: 6 });
      k.cyl(0.003, 0.04, gold(), x, h * 0.95, z, { seg: 5 });
    };
    [-0.17, -0.06, 0.06, 0.17].forEach((x, i) => apostle(x, nave.z0 - 0.035, i === 1 || i === 2 ? 1.12 : 1.04, pale, i));
    [-0.12, -0.04, 0.04, 0.12].forEach((z, i) => apostle(tr.x + 0.035, tr.z + z, i === 1 || i === 2 ? 1.07 : 0.98, old, i + 1));
    [-0.12, -0.04, 0.04, 0.12].forEach((z, i) => apostle(-tr.x - 0.035, tr.z + z, i === 1 || i === 2 ? 1.07 : 0.98, ochre, i + 2));

    // The crossing: the four Evangelist towers round the Jesus tower, and Mary's over the apse.
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      parabolicSpire(k, 0.05, 1.35, pale, dx * 0.085, 0, tr.z + dz * 0.085, { bulge: 0.7, seg: 16 });
      towerDetail(dx * 0.085, tr.z + dz * 0.085, 0.05, 1.35, 0.7, pale);
      k.sphere(0.016, mosaic[(dx + dz + 4) % mosaic.length], dx * 0.085, 1.27, tr.z + dz * 0.085, { seg: 10, rings: 6 });
    }
    parabolicSpire(k, 0.085, 1.66, pale, 0, 0, tr.z, { bulge: 0.68, seg: 20 });
    towerDetail(0, tr.z, 0.085, 1.66, 0.68, pale);
    // Jesus tower's cross: arms of white glass.
    const crossY = 1.66;
    const white = paint(0xf6f3ea, 0.3);
    k.box(0.012, 0.075, 0.012, white, 0, crossY - 0.015, tr.z);
    k.box(0.05, 0.012, 0.012, white, 0, crossY + 0.025, tr.z);
    k.box(0.012, 0.012, 0.05, white, 0, crossY + 0.025, tr.z);
    parabolicSpire(k, 0.06, 1.38, pale, 0, 0, nave.z1 - 0.02, { bulge: 0.7, seg: 16 });
    // Mary's illuminated star: a real light, so it glows at night.
    const star = k.sphere(0.022, nightGlow(0xf4efe2, { base: 0, peak: 1.6, color: 0xfff1cc }), 0, 1.4, nave.z1 - 0.02, { seg: 12, rings: 8 });
    star.userData.noShadowCast = true;
    // The cypress of life on the Nativity façade.
    k.cone(0.028, 0.09, foliage(0x2f5e34), tr.x + 0.05, 0.3, tr.z, { seg: 10 });
    // A subtle aviation light on the Jesus tower's tip.
    ctx.anchors.beacons.push({ position: ctx.toWorld(0, 1.73, tr.z), color: 0xff3b30 });
  },
  /**
   * Patch 5A: Stonehenge: the sarsen circle with its surviving lintels, the horseshoe of five
   * great trilithons rising to the centre, the bluestones, fallen and leaning stones, all
   * rough and lichened; the ditch and bank round it and the Heel Stone on the Avenue.
   */
  stonehenge(k) {
    const sarsens = [stone([150, 146, 132]), stone([132, 130, 118]), stone([162, 156, 140])];
    const blue = stone([108, 112, 116]);
    const grass = (h, sl, u, v, c) => c.set(0x7c9a52).lerp(new THREE.Color(0x6a8a46), fbm2(u * 6, v * 6, 1, { seed: 201 }) * 0.8);
    k.terrain(7.4, 7.4, (u, v) => {
      const r = Math.hypot(u, v);
      return 0.012 + 0.09 * Math.exp(-(((r - 0.86) / 0.04) ** 2)) - 0.06 * Math.exp(-(((r - 0.8) / 0.03) ** 2));
    }, grass, 0, 0, { res: 140 });
    let n = 0;
    /** One rough sarsen: a lofted block with a wobbling outline, tapering to a rounded top. */
    const slab = (w, h, d, x, z, ry, o = {}) => {
      n += 1;
      const j = (q) => 1 + (((n * 37 + q * 11) % 13) / 13 - 0.5) * 0.16;
      const g = k.group(x, o.y ?? -0.01, z, { ry, parent: o.parent });
      const t = k.group(0, 0, 0, { parent: g, rz: o.lean ?? 0, rx: o.tip ?? 0 });
      loft(k, [[w * j(1), d * j(2), 0], [w * 1.04 * j(3), d * 1.05, h * 0.35], [w * 0.92 * j(4), d * 0.9 * j(5), h * 0.85], [w * 0.8, d * 0.75, h]], o.mat ?? sarsens[n % 3], 0, 0, 0, { parent: t });
      return g;
    };
    // The outer sarsen circle: 30 uprights, 17 still standing, a run of lintels on top.
    const R = 2.36;
    const standing = new Set([0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 14, 15, 16, 21, 22, 23, 27, 28, 29]);
    for (let i = 0; i < 30; i += 1) {
      const a = (i / 30) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R;
      if (standing.has(i)) slab(0.3, 0.59, 0.16, x, z, -a + Math.PI / 2, { lean: i === 11 ? 0.12 : 0 });
      else if (i % 3 === 0) slab(0.3, 0.55, 0.16, x * 1.08, z * 1.08, -a, { y: 0.0, tip: Math.PI / 2 - 0.05 });
      if (standing.has(i) && standing.has((i + 1) % 30) && (i < 6 || i > 26)) {
        const a2 = a + Math.PI / 30;
        k.box(0.52, 0.11, 0.16, sarsens[i % 3], Math.cos(a2) * R, 0.58, Math.sin(a2) * R, { ry: -a2 + Math.PI / 2 });
      }
    }
    // The horseshoe of trilithons opening towards the midsummer sunrise (the Heel Stone).
    const tri = [[-0.5, 0.74], [-0.25, 0.86], [0, 1], [0.25, 0.86], [0.5, 0.74]];
    tri.forEach(([t, h], i) => {
      const a = Math.PI / 2 + t * 2.1;
      const x = Math.cos(a) * 1.05;
      const z = Math.sin(a) * 0.9;
      const ry = -a + Math.PI / 2;
      const g = k.group(x, 0, z, { ry });
      // The Great Trilithon fell long ago: one upright leans, its partner and lintel lie broken.
      if (i === 2) slab(0.34, h * 0.88, 0.2, -0.2, 0, 0, { parent: g, lean: 0.18 });
      else for (const dx of [-0.2, 0.2]) slab(0.32, h * 0.88, 0.2, dx, 0, 0, { parent: g });
      if (i !== 2) k.box(0.74, 0.13, 0.2, sarsens[(i + 1) % 3], 0, h * 0.88 - 0.01, 0, { parent: g });
    });
    // Bluestones inside, a fallen lintel, the Altar Stone, the Heel Stone outside.
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      if (i % 4 === 3) continue;
      slab(0.13, 0.26 + (i % 3) * 0.05, 0.1, Math.cos(a) * 1.7, Math.sin(a) * 1.7, -a, { mat: blue });
    }
    slab(0.34, 0.9, 0.2, 0.3, 0.55, 0.4, { tip: Math.PI / 2 - 0.02, y: 0.02 });
    k.box(0.3, 0.08, 0.7, sarsens[2], 0.05, 0.005, 0.05, { ry: 0.3 });
    slab(0.34, 0.68, 0.26, 0.15, -3.0, 0.1, { lean: 0.15 });
    k.box(0.9, 0.004, 2.2, paint(0x9aa86a, 0.95), 0, 0.013, -3.0);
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

  /**
   * Patch 5A: Mont-Saint-Michel: the granite mount rising out of the tidal flats, the
   * ramparts and towers round its foot, the village climbing the slope under slate roofs,
   * La Merveille's sheer Gothic walls, and the abbey church on the summit with its spire and
   * golden Saint Michael; the causeway bridge across the sands.
   */
  'mont-saint-michel'(k) {
    const granite = stone([142, 136, 124]);
    const wall = stone([170, 162, 146]);
    const slate = paint(0x4a5058, 0.75);
    const house = [stone([196, 186, 166]), stone([176, 166, 146]), stone([208, 198, 180])];
    const dark = paint(0x2c2a28, 0.9);
    k.water(3.0, 3.0, 0, 0, 0.004, { mat: paint(0xc9bea4, 0.6) });
    k.water(2.2, 0.5, 0.4, 0.7, 0.008, {});
    k.water(1.6, 0.4, -0.6, -0.4, 0.008, {});
    const height = (u, v) => {
      const r = Math.hypot(u, v);
      return 0.52 * Math.max(0, 1 - r) ** 0.85 * (0.95 + 0.08 * fbm2(u * 5, v * 5, 1, { seed: 211 })) + (r < 1 ? 0.01 : 0);
    };
    const S = 0.7;
    const hAt = (x, z) => height(x / S, z / S);
    k.terrain(S * 2, S * 2, height, (h, sl, u, v, c) => {
      c.set(0x7f7a6e).lerp(new THREE.Color(0x5e5a52), fbm2(u * 8, v * 8, 1, { seed: 213 }) * 0.7);
      if (sl < 0.35 && h < 0.3) c.lerp(new THREE.Color(0x6f8a4c), 0.6);
    }, 0, 0, { res: 110 });
    // The ramparts round the foot (strongest on the land side), with round towers.
    const n = 30;
    for (let i = 0; i < n; i += 1) {
      const a0 = -Math.PI * 0.95 + (i / n) * Math.PI * 1.5;
      const a1 = -Math.PI * 0.95 + ((i + 1) / n) * Math.PI * 1.5;
      const rr = S * 0.86;
      const p0 = [Math.cos(a0) * rr, Math.sin(a0) * rr];
      const p1 = [Math.cos(a1) * rr, Math.sin(a1) * rr];
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const g = k.group((p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2, { ry: Math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0]) });
      loft(k, [[len * 1.04, 0.05, 0], [len * 1.04, 0.035, 0.12]], wall, 0, 0, 0, { parent: g });
      crenels(k, len, 0.12, -0.012, wall, 0, 0.012);
      if (i % 5 === 0) {
        k.cyl(0.035, 0.15, wall, p0[0], 0, p0[1], { seg: 12 });
        k.cone(0.04, 0.06, slate, p0[0], 0.15, p0[1], { seg: 12 });
      }
    }
    // The village climbing the land-facing slope.
    for (let i = 0; i < 46; i += 1) {
      const t = i / 46;
      const a = -Math.PI / 2 - 0.9 + t * 1.8 + Math.sin(i * 3.1) * 0.05;
      const rr = S * (0.78 - 0.4 * ((i * 0.618) % 1));
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      const y = hAt(x, z) - 0.01;
      const w = 0.05 + (i % 3) * 0.01;
      const h = 0.05 + (i % 4) * 0.012;
      const g = k.group(x, y, z, { ry: -a + Math.PI / 2 });
      k.box(w, h, 0.045, house[i % 3], 0, 0, 0, { parent: g });
      windowGrid(k, w * 0.8, h * 0.7, 2, 2, dark, 0, h * 0.15, -0.0235, { parent: g, ww: 0.3, wh: 0.4 });
      gableRoof(k, w, 0.045, 0.035, slate, 0, h, 0, { parent: g, overhang: 0.005 });
    }
    // The abbey: massive granite substructures, La Merveille on the sea side, the church.
    const top = hAt(0, 0);
    loft(k, [[0.36, 0.3, 0], [0.32, 0.26, 0.14]], granite, 0, top - 0.12, 0.02);
    k.box(0.34, 0.24, 0.1, wall, 0.02, top - 0.12, 0.2);
    for (let i = 0; i < 7; i += 1) k.box(0.02, 0.24, 0.03, granite, -0.14 + i * 0.05, top - 0.12, 0.26);
    windowGrid(k, 0.3, 0.18, 7, 3, dark, 0.02, top - 0.08, 0.252, { ry: Math.PI, ww: 0.3, wh: 0.55, arch: true });
    const cy = top + 0.02;
    k.box(0.36, 0.1, 0.09, wall, 0, cy, 0);
    gableRoof(k, 0.36, 0.09, 0.05, slate, 0, cy + 0.1, 0);
    // The flamboyant Gothic choir and its flying buttresses at the east end.
    k.box(0.1, 0.13, 0.11, wall, 0.21, cy, 0);
    for (const s of [-1, 1]) for (const dx of [0.17, 0.21, 0.25]) k.box(0.008, 0.1, 0.05, wall, dx, cy + 0.02, s * 0.07, { rx: s * -0.5 });
    hipRoof(k, 0.1, 0.11, 0.06, slate, 0.21, cy + 0.13, 0, {});
    // The crossing tower, the spire, Saint Michael in gold.
    k.box(0.07, 0.1, 0.07, wall, 0.05, cy + 0.1, 0);
    k.box(0.06, 0.05, 0.06, wall, 0.05, cy + 0.2, 0);
    k.cone(0.035, 0.24, slate, 0.05, cy + 0.25, 0, { seg: 8 });
    k.cyl(0.004, 0.03, gold(), 0.05, cy + 0.49, 0, { seg: 6 });
    k.sphere(0.008, gold(), 0.05, cy + 0.52, 0, { seg: 8, rings: 6 });
    // The causeway bridge across the sands to the mainland.
    k.box(0.07, 0.03, 0.9, stone([160, 156, 146]), 0, 0, -1.05);
    for (let i = 0; i < 6; i += 1) k.box(0.05, 0.03, 0.02, stone([140, 136, 126]), 0, -0.01, -0.7 - i * 0.15);
  },

  /**
   * Patch 5A: Neuschwanstein: the white Palas under its steep slate roof and stepped gables,
   * the slender round tower, the square tower, the Knights' House and the red-brick gatehouse
   * with its turrets, strung along their rocky, forested ridge.
   */
  neuschwanstein(k) {
    const white = stone([232, 226, 214]);
    const shade = stone([206, 200, 188]);
    const slate = paint(0x4b5b6e, 0.7);
    const brick = stone([178, 110, 82]);
    const dark = paint(0x2d2c2c, 0.9);
    const W = 2.4;
    const D = 1.6;
    const height = (u, v) => {
      const ridge = Math.exp(-((v / 0.32) ** 2)) * (0.32 + 0.08 * u) * smoothstep(Math.abs(u), 0.98, 0.7);
      const crag = Math.max(0, 1 - Math.hypot((u - 0.2) / 0.55, v / 0.3)) ** 0.6 * 0.08;
      return Math.max(0, ridge + crag + 0.02 * fbm2(u * 7, v * 7, 1, { seed: 221 }) - 0.01);
    };
    const hAt = (x, z) => height(x / (W / 2), z / (D / 2));
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      c.set(0x3e6634).lerp(new THREE.Color(0x2f5229), fbm2(u * 8, v * 8, 1, { seed: 223 }));
      if (sl > 0.45) c.lerp(new THREE.Color(0x8a857a), 0.7);
    }, 0, 0, { res: 120 });
    const base = hAt(0.2, 0) + 0.005;
    loft(k, [[1.3, 0.3, 0], [1.24, 0.26, 0.05]], shade, -0.05, base - 0.04, 0);
    // The Palas: five storeys, rows of arched windows, the steep roof and stepped gables.
    const px = 0.28;
    k.box(0.44, 0.4, 0.17, white, px, base, 0);
    windowGrid(k, 0.4, 0.36, 9, 5, dark, px, base + 0.03, -0.087, { ww: 0.42, wh: 0.5, arch: true });
    windowGrid(k, 0.4, 0.36, 9, 5, dark, px, base + 0.03, 0.087, { ry: Math.PI, ww: 0.42, wh: 0.5, arch: true });
    gableRoof(k, 0.44, 0.17, 0.17, slate, px, base + 0.4, 0, { overhang: 0.008 });
    for (const s of [-1, 1]) {
      for (let st = 0; st < 5; st += 1) k.box(0.012, 0.035 * (5 - st), 0.17 * (1 - st * 0.18), white, px + s * 0.224, base + 0.4, 0);
      // Corner turrets on the front of the Palas.
      k.cyl(0.03, 0.46, white, px + s * 0.21, base, -0.09, { seg: 14 });
      k.cone(0.036, 0.11, slate, px + s * 0.21, base + 0.46, -0.09, { seg: 14 });
    }
    for (let i = 0; i < 4; i += 1) gableRoof(k, 0.03, 0.04, 0.03, slate, px - 0.15 + i * 0.1, base + 0.45, -0.06, { ry: Math.PI / 2 });
    // The tall slender tower behind the Palas (the castle's highest point).
    const tx = 0.56;
    k.cyl(0.042, 0.68, white, tx, base, 0.04, { seg: 16 });
    k.cyl(0.054, 0.035, shade, tx, base + 0.64, 0.04, { seg: 16 });
    k.cyl(0.046, 0.06, white, tx, base + 0.675, 0.04, { seg: 16 });
    windowGrid(k, 0.05, 0.04, 2, 1, dark, tx, base + 0.685, 0.04 - 0.047, { ww: 0.4, wh: 0.7, arch: true });
    k.cone(0.05, 0.17, slate, tx, base + 0.735, 0.04, { seg: 16 });
    // The square tower and the Bower.
    k.box(0.09, 0.5, 0.09, white, -0.02, base, 0.03);
    windowGrid(k, 0.08, 0.4, 2, 4, dark, -0.02, base + 0.06, -0.016, { ww: 0.4, wh: 0.4, arch: true });
    k.cone(0.075, 0.1, slate, -0.02, base + 0.5, 0.03, { seg: 4, ry: Math.PI / 4 });
    k.box(0.16, 0.3, 0.12, white, 0.1, base, 0.07);
    gableRoof(k, 0.16, 0.12, 0.08, slate, 0.1, base + 0.3, 0.07);
    // The Knights' House and the courtyard walls.
    k.box(0.22, 0.24, 0.12, white, -0.24, base, 0.04);
    windowGrid(k, 0.2, 0.2, 5, 3, dark, -0.24, base + 0.02, -0.022, { ww: 0.4, wh: 0.45 });
    gableRoof(k, 0.22, 0.12, 0.08, slate, -0.24, base + 0.24, 0.04);
    // The gatehouse in red brick, its two turrets and the gate.
    const gx = -0.55;
    k.box(0.2, 0.22, 0.14, brick, gx, base - 0.02, 0);
    k.box(0.06, 0.1, 0.005, dark, gx, base - 0.02, -0.072);
    windowGrid(k, 0.18, 0.08, 4, 1, dark, gx, base + 0.1, -0.071, { ww: 0.4, wh: 0.6, arch: true });
    gableRoof(k, 0.2, 0.14, 0.07, slate, gx, base + 0.2, 0);
    for (const s of [-1, 1]) {
      k.cyl(0.03, 0.3, white, gx + s * 0.1, base - 0.02, -0.07, { seg: 12 });
      k.cone(0.036, 0.09, slate, gx + s * 0.1, base + 0.28, -0.07, { seg: 12 });
    }
    // Forest on the slopes.
    for (let i = 0, t = 0; i < 700 && t < 120; i += 1) {
      const x = (((i * 0.7548776) % 1) - 0.5) * W * 0.95;
      const z = (((i * 0.5698403) % 1) - 0.5) * D * 0.95;
      if (Math.abs(z) < 0.2 && Math.abs(x + 0.05) < 0.72) continue;
      k.tree(i % 4 ? 'pine' : 'broadleaf', 0.12, x, z, { y: hAt(x, z) - 0.006, variant: i % 3, ry: i });
      t += 1;
    }
  },

  /**
   * Patch 5A: the Acropolis: the cliffed rock over Athens, the Parthenon's eight-by-seventeen
   * Doric peristyle and pediments around its ruined cella, the Erechtheion with its Caryatid
   * porch, the Propylaea and the little Temple of Athena Nike; olives on the slopes.
   */
  acropolis(k) {
    const m = marble();
    const warm = stone([226, 214, 190]);
    const W = 2.6;
    const D = 1.6;
    const height = (u, v) => {
      const a = Math.atan2(v, u);
      const e = 0.62 + 0.08 * Math.sin(a * 2 + 0.3) + 0.06 * (fbm2(Math.cos(a) * 2, Math.sin(a) * 2, 1, { seed: 231, octaves: 3 }) - 0.5);
      const r = Math.hypot(u / 0.95, v / 0.7);
      const cliff = smoothstep(e - r, -0.02, 0.06);
      const talus = Math.max(0, 1 - (r - e) / 0.45) ** 1.5 * 0.4 * smoothstep(r, e - 0.1, e);
      return Math.max(0, cliff * (0.74 + 0.01 * fbm2(u * 9, v * 9, 1, { seed: 233 })), talus);
    };
    const hAt = (x, z) => height(x / (W / 2), z / (D / 2));
    k.terrain(W, D, height, (h, sl, u, v, c) => {
      c.set(0xa9946e).lerp(new THREE.Color(0x857760), fbm2(u * 6, h * 14, 1, { seed: 235 }) * 0.8).lerp(new THREE.Color(0xc4a87a), smoothstep(Math.sin(h * 40 + u * 6), 0.6, 1) * 0.4);
      if (sl < 0.4 && h < 0.6) c.lerp(new THREE.Color(0x7d8a52), 0.55);
      if (h > 0.72 && sl < 0.2) c.set(0xc9b99a);
    }, 0, 0, { res: 140 });
    const top = 0.745;
    // The Parthenon: stylobate steps, 8 × 17 columns, entablature, pediments; the cella in ruins.
    const px = 0.15;
    const pz = 0.02;
    const L = 0.82;
    const B = 0.37;
    for (let s = 0; s < 3; s += 1) k.box(L + 0.03 - s * 0.012, 0.01, B + 0.03 - s * 0.012, warm, px, top + s * 0.01, pz);
    const cy = top + 0.03;
    for (let i = 0; i < 17; i += 1) for (const s of [-1, 1]) k.cyl(0.0105, 0.124, m, px - L / 2 + 0.02 + (i * (L - 0.04)) / 16, cy, pz + s * (B / 2 - 0.02), { seg: 10, rt: 0.0085 });
    for (let i = 1; i < 7; i += 1) for (const s of [-1, 1]) k.cyl(0.0105, 0.124, m, px + s * (L / 2 - 0.02), cy, pz - B / 2 + 0.02 + (i * (B - 0.04)) / 7, { seg: 10, rt: 0.0085 });
    for (const s of [-1, 1]) {
      k.box(L, 0.04, 0.03, warm, px, cy + 0.124, pz + s * (B / 2 - 0.02));
      k.box(0.03, 0.04, B, warm, px + s * (L / 2 - 0.02), cy + 0.124, pz);
      k.prism([[-B / 2, 0], [B / 2, 0], [0, 0.045]], 0.03, warm, px + s * (L / 2 - 0.02), cy + 0.164, pz, { ry: Math.PI / 2 });
    }
    k.box(L * 0.7, 0.07, B * 0.55, warm, px, cy, pz);
    // The Erechtheion and its Caryatid porch.
    const ex = -0.22;
    const ez = 0.16;
    k.box(0.2, 0.012, 0.1, warm, ex, top, ez);
    k.box(0.18, 0.09, 0.08, m, ex, top + 0.012, ez);
    for (let i = 0; i < 6; i += 1) k.cyl(0.006, 0.05, warm, ex + 0.05 + (i % 3) * 0.02, top + 0.012, ez - 0.05 - Math.floor(i / 3) * 0.02, { seg: 6 });
    k.box(0.08, 0.012, 0.05, warm, ex + 0.07, top + 0.062, ez - 0.06);
    for (let i = 0; i < 6; i += 1) k.cyl(0.006, 0.08, m, ex - 0.12, top + 0.012, ez - 0.05 + i * 0.02, { seg: 8 });
    // The Propylaea (the gateway) and the Temple of Athena Nike on its bastion.
    const gx = -0.62;
    k.box(0.12, 0.012, 0.3, warm, gx, top, 0);
    for (let i = 0; i < 6; i += 1) k.cyl(0.009, 0.09, m, gx - 0.05, top + 0.012, -0.1 + i * 0.04, { seg: 8 });
    k.box(0.04, 0.03, 0.26, warm, gx - 0.05, top + 0.1, 0);
    k.box(0.12, 0.09, 0.08, warm, gx + 0.03, top + 0.012, -0.14);
    k.box(0.07, 0.05, 0.05, m, gx - 0.07, top + 0.012, -0.22);
    // The olive groves and pines below the cliffs.
    for (let i = 0, t = 0; i < 700 && t < 70; i += 1) {
      const x = (((i * 0.7548776) % 1) - 0.5) * W * 0.95;
      const z = (((i * 0.5698403) % 1) - 0.5) * D * 0.95;
      const y = hAt(x, z);
      if (y > 0.45) continue;
      k.tree(i % 3 ? 'olive' : 'cypress', 0.06, x, z, { y: y - 0.005, variant: i % 3, ry: i });
      t += 1;
    }
  },

  colosseum(k) {
    // 189 × 156 m, 48 m high: rx 0.5 / rz 0.413, three arcaded storeys (80 bays) and the attic.
    const trav = stone(TRAVERTINE);
    const worn = stone([198, 182, 152]);
    const cx = 0;
    const cz = 0.56;
    const rx = 0.5;
    const rz = 0.413;
    const storey = 0.066;
    const attic = 0.05;
    const wall = 0.024;
    // The broken side (back right, seen from the board): the outer ring is gone between these
    // angles, and each storey stops a little earlier than the one below, so the break steps down.
    const gap0 = -0.15;
    const gap1 = 1.25;
    const arcOf = (level) => [gap1 + level * 0.1, gap0 + Math.PI * 2 - level * 0.16];
    for (let level = 0; level < 3; level += 1) {
      const [a0, a1] = arcOf(level);
      const bays = Math.round((80 * (a1 - a0)) / (Math.PI * 2));
      ellipticArcade(k, rx, rz, storey, wall, bays, trav, cx, level * storey, cz, { a0, a1, open: 0.62, archH: 0.76 });
      ellipseRing(k, rx + 0.006, rz + 0.006, rx - 0.012, rz - 0.012, 0.007, worn, cx, (level + 1) * storey - 0.0035, cz, { a0, a1 });
    }
    {
      const [a0, a1] = arcOf(3);
      ellipticArcade(k, rx, rz, attic, wall, Math.round((40 * (a1 - a0)) / (Math.PI * 2)), trav, cx, 3 * storey, cz, { a0, a1, open: 0.22, archH: 0.5, perPanel: 1 });
      ellipseRing(k, rx + 0.006, rz + 0.006, rx - 0.012, rz - 0.012, 0.008, worn, cx, 3 * storey + attic, cz, { a0, a1 });
    }
    // The inner ring, two storeys, showing where the outer wall fell.
    const irx = rx - 0.06;
    const irz = rz - 0.06;
    for (let level = 0; level < 2; level += 1) {
      ellipticArcade(k, irx, irz, storey, wall * 0.9, 34, worn, cx, level * storey, cz, { a0: gap0 - 0.1, a1: gap1 + 0.25, open: 0.56, archH: 0.74, perPanel: 1 });
    }
    // The cavea: seating terraces stepping down to the arena wall.
    const arx = 0.22;
    const arz = 0.127;
    const terraces = 6;
    for (let i = 0; i < terraces; i += 1) {
      const t0 = i / terraces;
      const t1 = (i + 1) / terraces;
      const ox = arx + (irx - 0.01 - arx) * t1;
      const oz = arz + (irz - 0.01 - arz) * t1;
      const ix = arx + (irx - 0.01 - arx) * t0;
      const iz = arz + (irz - 0.01 - arz) * t0;
      ellipseRing(k, ox, oz, ix - 0.002, iz - 0.002, 0.03 + i * 0.026, i % 2 ? worn : trav, cx, 0, cz);
    }
    // The arena: its wall, the exposed hypogeum and the rebuilt sand stage over part of it.
    ellipseRing(k, arx + 0.006, arz + 0.006, arx - 0.004, arz - 0.004, 0.036, worn, cx, 0, cz);
    const hypo = stone([150, 132, 106]);
    for (let i = -3; i <= 3; i += 1) k.box(arx * 1.6 * Math.sqrt(1 - (i / 4) ** 2), 0.018, 0.006, hypo, cx, 0, cz + i * 0.028);
    k.box(0.006, 0.018, arz * 1.7, hypo, cx, 0, cz);
    k.cyl(1, 0.02, paint(0xcfb486, 1), cx - arx * 0.45, 0, cz, { seg: 32 }).scale.set(arx * 0.5, 1, arz * 0.92);
    // Paving round the monument (the plinth adds the travertine terrace below it).
    k.cyl(1, 0.004, stone([176, 166, 146]), cx, 0, cz, { seg: 48 }).scale.set(rx + 0.07, 1, rz + 0.07);
  },

  /**
   * Patch 5A: the Ponte Vecchio: three flat segmental arches on cutwater piers over the Arno,
   * the jewellers' shops hanging off both sides on their wooden brackets under terracotta
   * roofs, the open loggia in the middle, the Vasari Corridor riding along the top, and the
   * ochre and cream houses of the lungarni on either bank.
   */
  'ponte-vecchio'(k) {
    const pietra = stone([186, 164, 128]);
    const terra = paint(0xb4593a, 0.85);
    const wood = paint(0x5a3e2a, 0.9);
    const dark = paint(0x2f2a26, 0.9);
    const colours = [stone([214, 170, 96]), stone([230, 204, 150]), stone([206, 140, 92]), stone([226, 214, 186]), stone([196, 150, 104])];
    k.water(3.2, 2.6, 0, 0, 0.006, { rect: true, mat: paint(0x6c7a52, 0.2, 0.1) });
    // The bridge: an outline with three segmental arches, extruded across the river.
    const half = 1.45;
    const deck = 0.3;
    const spans = [[-1.4, -0.52], [-0.4, 0.4], [0.52, 1.4]];
    const holes = spans.map(([a, b]) => {
      const s = b - a;
      const rise = 0.17;
      const Rr = (s * s) / 4 / (2 * rise) + rise / 2;
      const cyc = 0.06 + rise - Rr;
      const pts = [[a, 0.01]];
      for (let i = 0; i <= 16; i += 1) {
        const x = a + (s * i) / 16;
        pts.push([x, cyc + Math.sqrt(Math.max(0, Rr * Rr - (x - (a + b) / 2) ** 2))]);
      }
      pts.push([b, 0.01]);
      return pts;
    });
    k.prism([[-half - 0.1, 0], [half + 0.1, 0], [half + 0.1, deck], [-half - 0.1, deck]], 0.5, pietra, 0, 0, 0, { holes });
    for (const x of [-0.46, 0.46]) for (const s of [-1, 1]) k.cyl(0.07, deck - 0.02, pietra, x, 0, s * 0.26, { seg: 4, ry: Math.PI / 4, sx: 0.8 });
    // The shops: a row of narrow houses each side, hanging out over the water on brackets.
    let i = 0;
    for (const s of [-1, 1]) {
      for (let x = -1.35; x < 1.35; i += 1) {
        const w = 0.13 + ((i * 7) % 4) * 0.025;
        if (Math.abs(x + w / 2) < 0.2) {
          x += 0.4;
          continue;
        }
        const h = 0.16 + ((i * 5) % 3) * 0.04;
        const z = s * 0.24;
        k.box(w * 0.96, h, 0.16, colours[i % 5], x + w / 2, deck, z + s * 0.04);
        windowGrid(k, w * 0.8, h * 0.6, 2, 1, dark, x + w / 2, deck + h * 0.3, z + s * 0.121, { ry: s > 0 ? Math.PI : 0, ww: 0.35, wh: 0.5 });
        for (const bx of [0.2, 0.8]) k.box(0.012, 0.05, 0.08, wood, x + w * bx, deck - 0.05, z + s * 0.1, { rx: s * 0.6 });
        hipRoof(k, w * 0.96, 0.17, 0.04, terra, x + w / 2, deck + h, z + s * 0.04, { overhang: 0.01 });
        x += w;
      }
    }
    // The open loggia in the middle, and the Vasari Corridor along the upstream shops.
    k.arcade(0.36, 0.14, 0.012, 3, pietra, 0, deck, -0.3, { open: 0.7 });
    k.arcade(0.36, 0.14, 0.012, 3, pietra, 0, deck, 0.3, { open: 0.7 });
    k.box(2.7, 0.09, 0.09, colours[1], 0, deck + 0.3, 0.3);
    for (let j = 0; j < 24; j += 1) k.cyl(0.012, 0.004, dark, -1.3 + j * 0.113, deck + 0.34, 0.255, { rx: Math.PI / 2, seg: 8 });
    gableRoof(k, 2.7, 0.1, 0.035, terra, 0, deck + 0.39, 0.3);
    // The embankments and the houses of the lungarni on both banks.
    for (const s of [-1, 1]) {
      k.box(0.12, 0.12, 2.6, pietra, s * 1.56, 0, 0);
      for (let z = -1.2, h = 0; z < 1.2; h += 1) {
        const d = 0.18 + ((h * 3) % 3) * 0.05;
        const hh = 0.32 + ((h * 7) % 4) * 0.07;
        k.box(0.3, hh, d * 0.97, colours[(h + (s > 0 ? 2 : 0)) % 5], s * 1.77, 0.0, z + d / 2);
        windowGrid(k, d * 0.8, hh * 0.75, 2, 4, dark, s * 1.618, hh * 0.15, z + d / 2, { ry: s > 0 ? Math.PI / 2 : -Math.PI / 2, ww: 0.35, wh: 0.45 });
        hipRoof(k, 0.3, d * 0.97, 0.06, terra, s * 1.77, hh, z + d / 2, { overhang: 0.012 });
        z += d;
      }
    }
  },

  /**
   * Patch 5A: St. Peter's Basilica: Michelangelo's ribbed dome on its drum of paired columns
   * with the lantern and cross, the two minor cupolas, Maderno's giant-order façade with its
   * attic of statues, the nave behind; Bernini's piazza in front, its four-deep colonnades
   * curving round the obelisk and the two fountains.
   */
  'st-peters'(k, ctx) {
    const trav = stone(TRAVERTINE);
    const travShade = stone([192, 176, 146]);
    const lead = paint(0x8f9aa0, 0.55, 0.2);
    const dark = paint(0x3a342c, 0.9);
    // The basilica: nave, transepts, apse.
    k.box(0.36, 0.3, 0.78, trav, 0, 0, 0.22);
    gableRoof(k, 0.78, 0.36, 0.06, travShade, 0, 0.3, 0.22, { ry: Math.PI / 2 });
    k.box(0.86, 0.3, 0.3, trav, 0, 0, 0.48);
    for (const s of [-1, 1]) k.cyl(0.15, 0.3, trav, s * 0.43, 0, 0.48, { seg: 20, t0: s > 0 ? 0 : Math.PI, tl: Math.PI });
    k.cyl(0.15, 0.3, trav, 0, 0, 0.63, { seg: 20, t0: -Math.PI / 2, tl: Math.PI });
    // The façade: giant columns, entablature, the attic with Christ and the Apostles.
    const fz = -0.17;
    k.box(0.86, 0.32, 0.08, trav, 0, 0, fz);
    for (let i = 0; i < 8; i += 1) {
      const x = -0.35 + i * 0.1;
      k.cyl(0.016, 0.24, travShade, x, 0.02, fz - 0.05, { seg: 10 });
    }
    windowGrid(k, 0.8, 0.22, 8, 2, dark, 0, 0.03, fz - 0.041, { ww: 0.35, wh: 0.5, arch: true });
    k.box(0.9, 0.04, 0.1, travShade, 0, 0.26, fz - 0.01);
    k.prism([[-0.2, 0], [0.2, 0], [0, 0.06]], 0.04, travShade, 0, 0.3, fz - 0.05);
    for (let i = 0; i < 13; i += 1) k.cyl(0.006, 0.035, trav, -0.36 + i * 0.06, 0.32, fz - 0.03, { seg: 6 });
    for (const s of [-1, 1]) {
      k.cyl(0.04, 0.04, trav, s * 0.4, 0.3, fz, { seg: 12 });
      k.dome(0.04, lead, s * 0.4, 0.34, fz, { seg: 12 });
    }
    // The minor cupolas.
    for (const s of [-1, 1]) {
      k.cyl(0.04, 0.06, trav, s * 0.22, 0.3, 0.32, { seg: 12 });
      k.dome(0.04, lead, s * 0.22, 0.36, 0.32, { seg: 12, sy: 1.3 });
    }
    // The drum with its paired columns and windows, the ribbed dome, the lantern and cross.
    const dz = 0.48;
    k.cyl(0.19, 0.04, trav, 0, 0.3, dz, { seg: 32 });
    k.cyl(0.17, 0.15, trav, 0, 0.34, dz, { seg: 32 });
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      for (const da of [-0.06, 0.06]) k.cyl(0.006, 0.13, travShade, Math.cos(a + da) * 0.178, 0.35, dz + Math.sin(a + da) * 0.178, { seg: 6 });
      k.box(0.02, 0.06, 0.005, dark, Math.cos(a + Math.PI / 16) * 0.171, 0.38, dz + Math.sin(a + Math.PI / 16) * 0.171, { ry: -(a + Math.PI / 16) + Math.PI / 2 });
    }
    k.cyl(0.18, 0.02, travShade, 0, 0.49, dz, { seg: 32 });
    const prof = [[0.165, 0], [0.162, 0.06], [0.15, 0.13], [0.125, 0.19], [0.09, 0.24], [0.05, 0.27], [0.035, 0.28]];
    k.lathe([...prof, [0.001, 0.28]], lead, 0, 0.51, dz, { seg: 32 });
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      for (let j = 0; j < prof.length - 1; j += 1) {
        const [r0, y0] = prof[j];
        const [r1, y1] = prof[j + 1];
        const len = Math.hypot(r1 - r0, y1 - y0);
        const g = k.group(Math.cos(a) * ((r0 + r1) / 2 + 0.003), 0.51 + (y0 + y1) / 2, dz + Math.sin(a) * ((r0 + r1) / 2 + 0.003), { ry: -a });
        k.box(0.006, len * 1.05, 0.008, travShade, 0, -len / 2, 0, { parent: g, rz: Math.atan2(r1 - r0, y1 - y0) });
      }
    }
    k.cyl(0.035, 0.07, trav, 0, 0.79, dz, { seg: 12 });
    k.dome(0.035, lead, 0, 0.86, dz, { seg: 12, sy: 1.4 });
    k.sphere(0.012, gold(), 0, 0.92, dz, { seg: 8, rings: 6 });
    k.box(0.005, 0.07, 0.005, gold(), 0, 0.925, dz);
    k.box(0.03, 0.005, 0.005, gold(), 0, 0.975, dz);
    // The piazza: travertine paving, the colonnades, the obelisk and fountains.
    const pz = -0.95;
    k.cyl(0.9, 0.006, stone([196, 186, 168]), 0, 0, pz, { seg: 48, sz: 0.72 });
    k.box(0.9, 0.006, 0.6, stone([196, 186, 168]), 0, 0, -0.5);
    const colonnade = (a0, a1) => {
      const n = 22;
      for (let i = 0; i <= n; i += 1) {
        const a = a0 + ((a1 - a0) * i) / n;
        for (const rr of [1.0, 1.08, 1.16]) k.cyl(0.012, 0.11, trav, Math.cos(a) * 0.82 * rr, 0, pz + Math.sin(a) * 0.62 * rr, { seg: 8 });
      }
      for (let i = 0; i < n; i += 1) {
        const a = a0 + ((a1 - a0) * (i + 0.5)) / n;
        const x0 = Math.cos(a0 + ((a1 - a0) * i) / n);
        const x1 = Math.cos(a0 + ((a1 - a0) * (i + 1)) / n);
        const z0 = Math.sin(a0 + ((a1 - a0) * i) / n);
        const z1 = Math.sin(a0 + ((a1 - a0) * (i + 1)) / n);
        const len = Math.hypot((x1 - x0) * 0.82 * 1.08, (z1 - z0) * 0.62 * 1.08);
        const ry = Math.atan2(-(z1 - z0) * 0.62, (x1 - x0) * 0.82);
        k.box(len * 1.06, 0.035, 0.17, travShade, Math.cos(a) * 0.82 * 1.08, 0.11, pz + Math.sin(a) * 0.62 * 1.08, { ry });
        k.cyl(0.006, 0.03, trav, Math.cos(a) * 0.82 * 1.0, 0.145, pz + Math.sin(a) * 0.62 * 1.0, { seg: 6 });
      }
    };
    colonnade(-0.95, 0.75);
    colonnade(Math.PI - 0.75, Math.PI + 0.95);
    k.cyl(0.022, 0.3, stone([180, 150, 120]), 0, 0, pz, { seg: 4, ry: Math.PI / 4, rt: 0.014 });
    k.cone(0.016, 0.03, stone([180, 150, 120]), 0, 0.3, pz, { seg: 4, ry: Math.PI / 4 });
    for (const s of [-1, 1]) {
      k.cyl(0.07, 0.02, trav, s * 0.38, 0, pz, { seg: 16 });
      k.cyl(0.012, 0.08, trav, s * 0.38, 0.02, pz, { seg: 8 });
      k.cyl(0.04, 0.01, trav, s * 0.38, 0.08, pz, { seg: 12 });
    }
    // Medieval rooftop candles: tiny flames along the attic, round the drum and the lantern.
    const flameMat = new THREE.SpriteMaterial({ map: softDot(), color: 0xffb347, transparent: true, depthWrite: false, opacity: 0 });
    const flames = [];
    const addFlame = (x, y, z) => {
      const f = new THREE.Sprite(flameMat.clone());
      f.position.set(x, y, z);
      f.scale.setScalar(0.025);
      f.userData.phase = flames.length * 1.7;
      k.root.add(f);
      k.dynamic(f);
      flames.push(f);
    };
    for (let i = 0; i < 18; i += 1) addFlame(-0.42 + i * 0.05, 0.36, fz - 0.05);
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      addFlame(Math.cos(a) * 0.19, 0.51, dz + Math.sin(a) * 0.19);
    }
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      addFlame(Math.cos(a) * 0.045, 0.8, dz + Math.sin(a) * 0.045);
    }
    ctx.anchors.candles.push(ctx.toWorld(0, 0.5, dz));
    k.onUpdate((time, cycle) => {
      for (const f of flames) {
        const flick = 0.65 + 0.35 * Math.sin(time * 13 + f.userData.phase) * Math.sin(time * 7.3 + f.userData.phase * 0.7);
        f.material.opacity = cycle.lights * flick;
        f.scale.setScalar(0.022 + 0.009 * flick);
      }
    });
  },
};
