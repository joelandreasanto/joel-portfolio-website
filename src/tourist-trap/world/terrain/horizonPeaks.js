/* ============================================================================
   TOURIST TRAP — HIGH-RESOLUTION SCULPTED HORIZON PEAKS (Patch 8)
   Builds dedicated 116×116 local terrain meshes for the 6 permanent
   continental horizon anchors (Matterhorn, Mt. Fuji, Kilimanjaro, Fitz Roy,
   Half Dome & El Capitan, Uluru & Kata Tjuta), seated seamlessly onto the
   continuous outer terrain (ground.js).

   Why dedicated local grids?
   A polar ring grid around the board stretches ~6–7× tangentially at the
   350-unit horizon, turning sharp Alpine arêtes and volcanic craters into
   coarse facets. Giving each signature mountain its own fine local grid
   delivers ~1.5-unit vertex detail for knife-edge ridges, couloirs, caldera
   rims, and realistic snow / granite / sandstone banding at ~1 draw call each.
   ============================================================================ */

import * as THREE from 'three';
import { ground } from '../materials.js';
import { waterNormals } from '../textures.js';
import { fbm2, noise2, ridged, smoothstep } from './noise.js';

const C = (hex) => new THREE.Color(hex);
const COL = {
  forest: C('#2b4a29'),
  montane: C('#3c5c30'),
  savanna: C('#bca65c'),
  moor: C('#7a6849'),
  meadow: C('#6b8848'),
  ash: C('#615955'),
  scree: C('#52505d'),
  granite: C('#8b8277'),
  graniteDark: C('#4c4641'),
  graniteLight: C('#c3bbb0'),
  varnish: C('#5f5852'),
  uluruRed: C('#b84c25'),
  uluruDark: C('#7b2f17'),
  uluruTop: C('#d0713f'),
  outback: C('#b8542d'),
  glacier: C('#cfe4f0'),
  snow: C('#f5f8fc'),
};

const RECIPES = {
  /**
   * Real Matterhorn: four knife-edge arêtes (Hörnli, Zmutt, Lion, Furggen) converging on a
   * slightly hooked pyramidal horn leaning over Zermatt, grooved by steep couloirs, flanked
   * by Klein Matterhorn & Theodul Glacier shoulders, dark gneiss walls vs bright snow ridges.
   */
  matterhorn: {
    height(u, v) {
      const r = Math.hypot(u, v);
      if (r >= 1.04) return 0;
      const ru = (u + v) / Math.SQRT2;
      const rv = (v - u) / Math.SQRT2;
      const pyr = (cu, cv, round) =>
        Math.max(Math.abs(ru - cu), Math.abs(rv - cv)) * (1 - round) + Math.hypot(ru - cu, rv - cv) * round;

      // Upper hooked pyramidal horn with razor-sharp 4-sided cross-section.
      const d0 = pyr(0.01, -0.02, 0.06) * 2.15;
      const lift = Math.max(0, 1 - d0) ** 2.1;
      const dh = pyr(0.01 - 0.13 * lift, -0.02 - 0.18 * lift, 0.05) * 2.18;
      let horn = dh < 1 ? 0.82 * (1 - dh) ** 0.96 : 0;

      // Crisp arête ribs (spared) vs deeply incised rock couloirs across the four faces.
      const areteDist = Math.min(Math.abs(ru - 0.01), Math.abs(rv + 0.02));
      const faceMask = smoothstep(areteDist, 0.015, 0.12);
      const couloirs = ridged(u * 9.5, v * 9.5, 1, { seed: 21, octaves: 4 });
      horn *= 1 - 0.085 * faceMask * couloirs;

      // Four long sweeping buttress ridges (Hörnli, Zmutt, Lion, Furggen) radiating outward.
      const dm = pyr(0, 0, 0.38) * 1.04;
      const ridge1 = dm < 1 ? 0.42 * (1 - dm) ** 1.18 * Math.max(0, 1 - Math.abs(ru) / 0.24) ** 1.6 : 0;
      const ridge2 = dm < 1 ? 0.39 * (1 - dm) ** 1.22 * Math.max(0, 1 - Math.abs(rv) / 0.24) ** 1.6 : 0;
      const massif = r < 1 ? 0.28 * (1 - r) ** 1.55 : 0;

      // Flanking Klein Matterhorn spire & Theodul glacier shoulder on the right/back.
      const dKlein = Math.hypot((u - 0.46) / 0.34, (v - 0.24) / 0.36);
      const klein = dKlein < 1 ? 0.52 * (1 - dKlein) ** 1.12 * (0.9 + 0.18 * ridged(u * 7, v * 7, 1, { seed: 23, octaves: 3 })) : 0;
      const dZmutt = Math.hypot((u + 0.44) / 0.36, (v - 0.28) / 0.38);
      const zmutt = dZmutt < 1 ? 0.44 * (1 - dZmutt) ** 1.25 : 0;

      const crag = 0.94 + 0.09 * ridged(u * 5.5, v * 5.5, 1, { seed: 11, octaves: 4 }) + 0.04 * (fbm2(u * 14, v * 14, 1, { seed: 12, octaves: 3 }) - 0.5);
      return Math.max(horn + Math.max(massif, ridge1, ridge2) * 0.45, ridge1, ridge2, klein, zmutt) * crag;
    },
    color(h, s, u, v, c) {
      c.copy(COL.meadow).lerp(COL.forest, smoothstep(h, 0.02, 0.09) * (1 - smoothstep(h, 0.14, 0.24))).lerp(COL.granite, smoothstep(h, 0.1, 0.2));
      // Steep East & North faces stay iconic dark warm gneiss with diagonal snow ledges.
      c.lerp(COL.graniteDark, 0.8 * smoothstep(s, 0.28, 0.58));
      c.lerp(COL.ash, 0.32 * fbm2(u * 10, v * 10, 1, { seed: 27 }) * smoothstep(s, 0.3, 0.6));
      const strata = smoothstep(fbm2(u * 18, v * 7 + h * 12, 1, { seed: 29, octaves: 3 }), 0.48, 0.66);
      const glacier = smoothstep(h, 0.14, 0.26) * (1 - smoothstep(s, 0.14, 0.3));
      const ledgeSnow = smoothstep(h, 0.26, 0.44) * strata * (1 - smoothstep(s, 0.62, 0.84)) * 0.88;
      c.lerp(COL.glacier, glacier * 0.55);
      c.lerp(COL.snow, Math.max(glacier * 0.92, ledgeSnow));
    },
  },

  /**
   * Real Mount Fuji: sweeping symmetrical concave stratovolcano curve (34° upper flanks curving
   * into long 10° skirts), flat-rimmed Kengamine summit caldera, crisp radial osawa gullies,
   * recognizable Hoei flank crater on the right shoulder, and jagged snow cap fingers.
   */
  fuji: {
    height(u, v) {
      const r = Math.hypot(u, v);
      if (r >= 1.04) return 0;
      const a = Math.atan2(v, u);
      const core = r < 1 ? (1 - r) ** 1.74 : 0;
      // Flat summit plateau rim + recessed Kengamine caldera bowl.
      const flatTop = 1 - 0.085 * smoothstep(0.115 - r, 0, 0.115);
      const rimRidge = Math.exp(-(((r - 0.095) / 0.028) ** 2)) * 0.025 * (0.7 + 0.6 * noise2(Math.cos(a) * 4, Math.sin(a) * 4, 85));
      const crater = r < 0.092 ? 0.072 * (1 - (r / 0.092) ** 2) : 0;
      // Crisp radial osawa volcanic ribs and erosion gullies.
      const gullyWave = Math.sin(a * 28 + fbm2(u * 5, v * 5, 1, { seed: 81, octaves: 2 }) * 3.8);
      const gully = 1 + 0.03 * gullyWave * smoothstep(r, 0.09, 0.24) * (1 - r) * 1.4;
      // Iconic Hoei flank crater (1707 eruption) on the front-right slope.
      const hoeiD = Math.hypot((u - 0.25) / 0.14, (v + 0.11) / 0.12);
      const hoei = hoeiD < 1 ? 0.052 * (1 - hoeiD * hoeiD) : 0;
      const hoeiRim = Math.exp(-(((hoeiD - 0.95) / 0.22) ** 2)) * 0.016 * smoothstep(u, 0.18, 0.34);
      return Math.max(0, core * flatTop * gully + rimRidge + hoeiRim - crater - hoei);
    },
    color(h, s, u, v, c) {
      const a = Math.atan2(v, u);
      const gully = Math.sin(a * 28 + fbm2(u * 5, v * 5, 1, { seed: 81, octaves: 2 }) * 3.8);
      c.copy(COL.forest).lerp(COL.ash, smoothstep(h, 0.08, 0.23)).lerp(COL.scree, smoothstep(h, 0.26, 0.5));
      const line = 0.52 + (noise2(a * 3.5, 0.5, 83) - 0.5) * 0.075 - Math.max(0, -gully) * 0.115;
      c.lerp(COL.snow, smoothstep(h, line - 0.014, line + 0.02) * (1 - smoothstep(s, 0.72, 0.92)));
    },
  },

  /**
   * Real Mount Kilimanjaro: broad volcanic shield rising from the Serengeti savanna with radial
   * lava ribs, rounded Kibo dome & steep-walled summit caldera with equatorial glacier tongues,
   * rugged jagged Mawenzi shoulder peak on the right, and Shira plateau ridge on the left.
   */
  kilimanjaro: {
    height(u, v) {
      const rk = Math.hypot(u * 0.95, v * 1.04);
      if (rk >= 1.06 && Math.hypot(u - 0.42, v - 0.1) > 0.36) return 0;
      const a = Math.atan2(v, u);
      let kibo = 0;
      if (rk < 1) {
        const shield = (1 - rk ** 1.52) ** 1.72;
        const ribs = 1 + 0.036 * Math.sin(a * 22 + fbm2(u * 4, v * 4, 1, { seed: 91, octaves: 2 }) * 3) * smoothstep(rk, 0.15, 0.45) * (1 - rk);
        // Flat-topped steep-rimmed Kibo caldera (Uhuru Peak rim).
        const calderaWall = Math.exp(-(((rk - 0.13) / 0.032) ** 2)) * 0.035;
        const calderaFloor = rk < 0.125 ? 0.068 * (1 - (rk / 0.125) ** 2.2) : 0;
        kibo = Math.max(0, shield * ribs + calderaWall - calderaFloor);
      }
      // Jagged serrated Mawenzi peak on the right shoulder.
      const rm = Math.hypot((u - 0.43) / 0.27, (v - 0.12) / 0.29);
      const mawenzi = rm < 1 ? 0.66 * (1 - rm) ** 1.38 * (0.82 + 0.3 * ridged(u * 9, v * 9, 1, { seed: 93, octaves: 4 })) : 0;
      // Subtle Shira Plateau shoulder on the left.
      const rs = Math.hypot((u + 0.46) / 0.32, (v - 0.08) / 0.3);
      const shira = rs < 1 ? 0.34 * (1 - rs ** 1.8) ** 1.15 * (0.92 + 0.14 * fbm2(u * 6, v * 6, 1, { seed: 95 })) : 0;
      return Math.max(kibo, mawenzi, shira);
    },
    color(h, s, u, v, c) {
      const wob = (noise2(u * 3.5, v * 3.5, 5) - 0.5) * 0.075;
      c.copy(COL.savanna)
        .lerp(COL.montane, smoothstep(h + wob, 0.05, 0.13) * (1 - smoothstep(h + wob, 0.27, 0.35)))
        .lerp(COL.moor, smoothstep(h + wob, 0.29, 0.39))
        .lerp(COL.ash, smoothstep(h + wob, 0.52, 0.66));
      if (s > 0.42) c.lerp(COL.graniteDark, 0.5);
      // Equatorial Kibo summit icefields & radiating glacier tongues.
      const rk = Math.hypot(u * 0.95, v * 1.04);
      const a = Math.atan2(v, u);
      const tongue = Math.sin(a * 11 + 0.8) * 0.045;
      const ice = smoothstep(h, 0.74 - tongue, 0.8 - tongue) * smoothstep(0.24 - rk + tongue, 0.01, 0.09);
      c.lerp(COL.glacier, ice * 0.35);
      c.lerp(COL.snow, ice * (1 - smoothstep(s, 0.56, 0.84)));
    },
  },

  /**
   * Real Cerro Fitz Roy & Andean Massif: razor-faceted Patagonian granite spires
   * (Fitz Roy, Poincenot, Saint-Exupéry, Mermoz, Guillaumet) rising sheer out of pale-blue glaciers.
   */
  fitzRoy: {
    height(u, v) {
      const r = Math.hypot(u, v);
      if (r >= 1.04) return 0;
      const spire = (pu, pv, rad, h) => {
        const du = u - pu;
        const dv = (v - pv) * 1.18;
        const facet = Math.max(Math.abs(du * 0.92 + dv * 0.38), Math.abs(dv * 0.92 - du * 0.38)) * 0.68 + Math.hypot(du, dv) * 0.32;
        const d = facet / rad;
        if (d >= 1) return 0;
        const rib = 0.9 + 0.16 * ridged(du * 12, dv * 12, 1, { seed: 19, octaves: 4 });
        return h * (1 - d) ** 0.82 * rib;
      };
      const massif = r < 1 ? 0.36 * (1 - r) ** 1.15 * (0.92 + 0.16 * ridged(u * 5, v * 5, 1, { seed: 25, octaves: 3 })) : 0;
      return Math.max(
        massif,
        spire(0.0, 0.03, 0.34, 1.0),
        spire(-0.29, 0.08, 0.24, 0.82),
        spire(-0.53, 0.18, 0.22, 0.64),
        spire(0.3, 0.07, 0.26, 0.86),
        spire(0.54, 0.17, 0.22, 0.62),
        spire(-0.12, 0.26, 0.2, 0.58),
      );
    },
    color(h, s, u, v, c) {
      c.copy(COL.forest).lerp(COL.moor, smoothstep(h, 0.06, 0.14)).lerp(COL.graniteDark, smoothstep(h, 0.12, 0.24));
      if (s > 0.34) c.lerp(COL.granite, smoothstep(s, 0.34, 0.68) * 0.48);
      if (h > 0.14) {
        const cap = h < 0.38 ? COL.glacier : COL.snow;
        c.lerp(cap, (1 - smoothstep(s, h < 0.38 ? 0.18 : 0.13, h < 0.38 ? 0.34 : 0.25)) * 0.94);
      }
    },
  },

  /**
   * Patch 10: AUTHENTIC Lake Louise & Victoria Glacier (Banff, Canadian Rockies):
   * Real-world geometry looking from the shoreline straight down the narrow 4.5:1 elongated
   * emerald-turquoise glacial ribbon lake into the U-shaped Bow Valley amphitheatre:
   *   • Left steep wall: Fairview Mountain (dark spruce lower flank -> sheer banded Rockies
   *     limestone cliff) rising back toward Mount Lefroy's broad glacier-draped wall.
   *   • Right steep wall: Mount St. Piran / Beehive / Mount Niblock rising steeply straight
   *     out of the right shoreline with horizontal sedimentary limestone strata.
   *   • Center-back V-notch: Mount Victoria — a broad, jagged horizontal limestone ridge wall
   *     (NOT a pointy generic cone!) draped with the unmistakable white-blue Victoria Glacier
   *     spilling straight down the central hanging valley toward the far tip of Lake Louise.
   */
  lakeLouise: {
    ribbonLake: true,
    height(u, v) {
      const r = Math.hypot(u, v);
      if (r >= 1.05) return 0;

      // Narrow elongated glacial lake channel curving gently as it runs from front (v = -0.82) to far glacial fan (v = +0.18).
      const centerU = 0.03 * Math.sin((v + 0.3) * 3.0);
      const halfLakeW = 0.135 * (1 - 0.34 * smoothstep(v, -0.35, 0.22));
      const du = Math.abs(u - centerU);
      const inLakeLen = smoothstep(v, -0.92, -0.78) * (1 - smoothstep(v, 0.12, 0.28));
      // Steep U-shaped glacial trough carved cleanly between the left & right valley walls.
      const valleyFloor = 1 - smoothstep(du, halfLakeW * 0.85, halfLakeW * 1.48) * inLakeLen;

      // Steep horizontal-strata Canadian Rockies limestone walls framing BOTH sides of the narrow lake!
      const wallDrop = smoothstep(du, halfLakeW * 0.92, halfLakeW * 2.45);
      const sideEnv = (1 - smoothstep(du, 0.42, 0.96)) * smoothstep(v, -0.88, -0.52) * (1 - smoothstep(v, 0.52, 0.96));
      // Left wall: Fairview Mountain + Mount Aberdeen + Mount Lefroy (left-back).
      const leftWall =
        u < centerU
          ? wallDrop * sideEnv * (0.58 + 0.26 * smoothstep(v, -0.45, 0.32)) * (0.86 + 0.22 * ridged(u * 6.5, v * 5.2, 1, { seed: 261, octaves: 4 }))
          : 0;
      // Right wall: Beehive / Mount St. Piran / Mount Niblock rising sharply out of the right shore.
      const rightWall =
        u >= centerU
          ? wallDrop * sideEnv * (0.54 + 0.28 * smoothstep(v, -0.4, 0.36)) * (0.85 + 0.24 * ridged(u * 6.8, v * 5.4, 1, { seed: 267, octaves: 4 }))
          : 0;

      // Mount Victoria: the iconic BROAD HORIZONTAL jagged glacier-hung ridge wall closing the far end of Lake Louise!
      const vicRidge = Math.exp(-(((v - 0.46) / 0.26) ** 2)) * (1 - smoothstep(Math.abs(u), 0.32, 0.84));
      const vicCrest = 0.96 * vicRidge * (0.84 + 0.22 * ridged(u * 8.5, v * 7.0, 1, { seed: 271, octaves: 4 }));
      // Mount Lefroy (left-back buttress) & Pope's Peak / Collier Peak (right-back buttress) framing Victoria's glacier col.
      const lefroyD = Math.hypot((u + 0.42) / 0.34, (v - 0.38) / 0.32);
      const lefroy = lefroyD < 1 ? 0.92 * (1 - lefroyD) ** 1.05 * (0.88 + 0.2 * ridged(u * 8, v * 8, 1, { seed: 273, octaves: 4 })) : 0;
      const popesD = Math.hypot((u - 0.42) / 0.34, (v - 0.4) / 0.32);
      const popes = popesD < 1 ? 0.88 * (1 - popesD) ** 1.08 * (0.88 + 0.2 * ridged(u * 8, v * 8, 1, { seed: 277, octaves: 4 })) : 0;

      // Central U-shaped Victoria Glacier valley chute descending gently from Mount Victoria's col (v = 0.42) down to the far tip of the lake (v = 0.16).
      const glacierTrough = Math.exp(-(((u - centerU) / 0.16) ** 2)) * smoothstep(v, 0.1, 0.42) * (1 - smoothstep(v, 0.42, 0.62));
      let rawH = Math.max(leftWall, rightWall, vicCrest, lefroy, popes);
      rawH = rawH * (1 - 0.42 * glacierTrough) + 0.24 * glacierTrough * smoothstep(v, 0.12, 0.44);

      // Subtle horizontal Canadian Rockies sedimentary cliff benches (signature visual feature of Banff peaks!).
      const bench = Math.sin(rawH * 28 + fbm2(u * 5, v * 5, 1, { seed: 279 }) * 1.4) * 0.012 * smoothstep(rawH, 0.2, 0.4);
      const moraine = r < 1 ? 0.03 * (1 - r) * valleyFloor : 0;
      return Math.max(0, (rawH + bench) * (1 - inLakeLen * (1 - valleyFloor)) + moraine);
    },
    color(h, s, u, v, c) {
      const centerU = 0.03 * Math.sin((v + 0.3) * 3.0);
      const du = Math.abs(u - centerU);
      // Dark spruce/Tannen forested lower slopes hugging both valley walls!
      c.copy(COL.forest);
      // Stratified Canadian Rockies slate-grey limestone cliffs with horizontal bedding stripes!
      const strataBand = smoothstep(Math.sin(h * 46 + fbm2(u * 6, v * 6, 1, { seed: 281 }) * 1.8), -0.1, 0.75);
      const rockCol = COL.graniteDark.clone().lerp(COL.graniteLight, strataBand * 0.42);
      const rockMask = smoothstep(h, 0.14, 0.28) * smoothstep(s, 0.14, 0.36);
      c.lerp(rockCol, rockMask);
      // Horizontal snow ledges resting on the limestone strata bands + broad Victoria Glacier snowfields!
      const glacierChute = Math.exp(-(((du) / 0.19) ** 2)) * smoothstep(v, 0.1, 0.34) * smoothstep(h, 0.08, 0.22);
      const ledgeSnow = smoothstep(h, 0.3, 0.48) * smoothstep(Math.sin(h * 46 + 1.2), 0.35, 0.85) * (1 - smoothstep(s, 0.56, 0.82)) * 0.85;
      const capSnow = smoothstep(h, 0.46, 0.64) * (1 - smoothstep(s, 0.36, 0.68));
      c.lerp(COL.glacier, Math.min(1, glacierChute * 0.95));
      c.lerp(COL.snow, Math.min(1, Math.max(capSnow, ledgeSnow, glacierChute * 0.78)));
      // Pale glacial-flour gravel delta at the far head of the lake.
      if (h < 0.05 && du < 0.22 && v > -0.84 && v < 0.26) c.lerp(C('#cfc8b4'), 0.68);
    },
  },

  /**
   * Real Uluru & Kata Tjuta (The Olgas): sheer-walled ribbed red-ochre arkose sandstone monolith
   * with gullied dome top, paired with rounded Kata Tjuta sandstone domes on the red Outback plain.
   */
  uluru: {
    height(u, v) {
      // Main Uluru monolith centered slightly right, Kata Tjuta domes to the far left.
      const ru = Math.hypot((u - 0.12) / 0.74, (v - 0.02) / 0.42);
      let main = 0;
      if (ru < 1) {
        const ribs = 1 - 0.06 * smoothstep(noise2(u * 22, v * 8, 37), 0.5, 0.88);
        const topGully = 0.96 + 0.045 * fbm2(u * 14, v * 14, 1, { seed: 39, octaves: 3 });
        main = (1 - ru ** 3.6) ** 0.52 * ribs * topGully;
      }
      // Subtle Kata Tjuta (Mount Olga) dome cluster flanking Uluru in the distance.
      const dome = (pu, pv, rad, h) => {
        const d = Math.hypot((u - pu) / rad, (v - pv) / (rad * 0.85));
        return d < 1 ? h * (1 - d ** 2.6) ** 0.6 : 0;
      };
      const kata = Math.max(dome(-0.62, 0.22, 0.2, 0.58), dome(-0.46, 0.28, 0.17, 0.48), dome(-0.74, 0.12, 0.15, 0.42));
      return Math.max(main, kata);
    },
    color(h, s, u, v, c) {
      const rib = smoothstep(noise2(u * 22, v * 8, 37), 0.5, 0.88);
      c.copy(COL.uluruRed).lerp(COL.uluruDark, rib * 0.74).lerp(COL.uluruTop, smoothstep(h, 0.8, 0.98) * (1 - s * 0.65));
      if (h < 0.08) c.lerp(COL.outback, 1 - smoothstep(h, 0.02, 0.08));
    },
  },
};

/**
 * Builds dedicated high-resolution sculpted peak meshes for every permanent continental
 * horizon icon in `terrain.icons`.
 * @param {ReturnType<import('./ground.js').createTerrain>} terrain
 * @param {{detail?:number}} [options]
 */
export function buildHorizonPeaks(terrain, { detail = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'horizon-peaks';
  const res = detail >= 1 ? 124 : 76;
  const landColor = new THREE.Color();
  const peakColor = new THREE.Color();

  for (const ic of terrain.icons) {
    const recipe = RECIPES[ic.shape];
    if (!recipe) continue;

    const N = res;
    const cols = N + 1;
    const rows = N + 1;
    const half = ic.b * 1.06;
    const raw = new Float32Array(rows * cols);
    const wxArr = new Float32Array(rows * cols);
    const wzArr = new Float32Array(rows * cols);
    const positions = new Float32Array(rows * cols * 3);
    const uvs = new Float32Array(rows * cols * 2);

    for (let r = 0; r < rows; r += 1) {
      const v = -1.06 + (2.12 * r) / N;
      for (let c = 0; c < cols; c += 1) {
        const u = -1.06 + (2.12 * c) / N;
        const idx = r * cols + c;
        const lx = u * ic.b;
        const lz = v * ic.b;
        // Inverse of ground.js icon frame: local (u tangent, v radial outward) -> world (x, z).
        const wx = ic.x + lx * ic.ca + lz * ic.sa;
        const wz = ic.z - lx * ic.sa + lz * ic.ca;
        wxArr[idx] = wx;
        wzArr[idx] = wz;

        const rad = Math.hypot(u, v);
        const edgeFade = smoothstep(1.06 - rad, 0, 0.14);
        const f = Math.max(0, recipe.height(u, v)) * edgeFade;
        raw[idx] = f;

        const baseY = terrain.groundAt(wx, wz);
        const y = baseY - 0.16 + f * ic.H;
        positions[idx * 3] = wx;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = wz;
        uvs[idx * 2] = (wx + half) / 14;
        uvs[idx * 2 + 1] = (wz + half) / 14;
      }
    }

    const index = [];
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        const a = r * cols + c;
        const b = a + 1;
        const a2 = a + cols;
        const b2 = a2 + 1;
        // Skip flat skirt triangles buried under the ground mesh so no hard square rim ever shows.
        if (raw[a] * ic.H < 0.08 && raw[b] * ic.H < 0.08 && raw[a2] * ic.H < 0.08 && raw[b2] * ic.H < 0.08) continue;
        index.push(a, b, a2, b, b2, a2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    // Ensure normals face upward cleanly regardless of handedness.
    const mid = Math.floor((rows * cols) / 2);
    if (geo.attributes.normal.getY(mid) < 0) {
      for (let i = 0; i < index.length; i += 3) {
        const tmpI = index[i + 1];
        index[i + 1] = index[i + 2];
        index[i + 2] = tmpI;
      }
      geo.setIndex(index);
      geo.computeVertexNormals();
    }

    const normals = geo.attributes.normal;
    const colors = new Float32Array(rows * cols * 3);
    for (let r = 0; r < rows; r += 1) {
      const v = -1.06 + (2.12 * r) / N;
      for (let c = 0; c < cols; c += 1) {
        const u = -1.06 + (2.12 * c) / N;
        const idx = r * cols + c;
        const f = raw[idx];
        const slope = Math.max(0, 1 - normals.getY(idx));
        recipe.color(f, slope, u, v, peakColor);
        const wx = wxArr[idx];
        const wz = wzArr[idx];
        terrain.colorAt(wx, wz, positions[idx * 3 + 1], slope, landColor);
        // Melt the mountain skirt smoothly into the surrounding continent terrain colour.
        const blend = smoothstep(f * ic.H, 0.2, 4.2);
        landColor.lerp(peakColor, blend);
        const m = 0.95 + (noise2(wx / 5.5, wz / 5.5, 67) - 0.5) * 0.08;
        colors[idx * 3] = landColor.r * m;
        colors[idx * 3 + 1] = landColor.g * m;
        colors[idx * 3 + 2] = landColor.b * m;
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeBoundingSphere();

    const mesh = new THREE.Mesh(geo, ground());
    mesh.name = `horizon-peak-${ic.id}`;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Patch 10: Authentic elongated 4.5:1 glacial ribbon lake for Lake Louise (ZERO round circle pond!).
    if (recipe.ribbonLake) {
      const shape = new THREE.Shape();
      const steps = 28;
      const v0 = -0.82;
      const v1 = 0.22;
      const leftPts = [];
      const rightPts = [];
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const vv = v0 + (v1 - v0) * t;
        const cu = 0.03 * Math.sin((vv + 0.3) * 3.0);
        // Rounded tapered ends + natural narrow glacial valley waist.
        const endCap = Math.sin(t * Math.PI) ** 0.38;
        const hw = (0.145 * (1 - 0.32 * smoothstep(vv, -0.35, 0.22)) + 0.012 * Math.sin(t * 11)) * endCap;
        leftPts.push([(cu - hw) * ic.b, vv * ic.b]);
        rightPts.push([(cu + hw) * ic.b, vv * ic.b]);
      }
      shape.moveTo(leftPts[0][0], -leftPts[0][1]);
      for (let i = 1; i <= steps; i += 1) shape.lineTo(leftPts[i][0], -leftPts[i][1]);
      for (let i = steps; i >= 0; i -= 1) shape.lineTo(rightPts[i][0], -rightPts[i][1]);
      shape.closePath();

      const lakeGeo = new THREE.ShapeGeometry(shape, 12);
      lakeGeo.rotateX(-Math.PI / 2);
      // Transform from local (u, v) to world (x, z) matching the valley mesh exactly!
      const lp = lakeGeo.attributes.position;
      let sumY = 0;
      for (let i = 0; i < lp.count; i += 1) {
        const lx = lp.getX(i);
        const lz = lp.getZ(i);
        const wx = ic.x + lx * ic.ca + lz * ic.sa;
        const wz = ic.z - lx * ic.sa + lz * ic.ca;
        lp.setXYZ(i, wx, 0, wz);
        sumY += terrain.groundAt(wx, wz);
      }
      const lakeY = sumY / Math.max(1, lp.count) + 0.65;
      for (let i = 0; i < lp.count; i += 1) lp.setY(i, lakeY);
      lakeGeo.computeVertexNormals();
      lakeGeo.computeBoundingSphere();

      const lakeMat = new THREE.MeshStandardMaterial({
        color: 0x22b8be,
        roughness: 0.11,
        metalness: 0.14,
        normalMap: waterNormals(),
        normalScale: new THREE.Vector2(0.35, 0.35),
        envMapIntensity: 1.3,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      });
      const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
      lakeMesh.name = `horizon-lake-${ic.id}`;
      lakeMesh.userData.disposeMat = lakeMat;
      group.add(lakeMesh);
    }
  }

  return {
    group,
    dispose() {
      group.traverse((o) => {
        if (o.isMesh && o.geometry) o.geometry.dispose();
        if (o.userData?.disposeMat) o.userData.disposeMat.dispose();
      });
    },
  };
}
