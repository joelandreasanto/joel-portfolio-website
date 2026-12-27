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
   * Patch 9: Real Lake Louise & Victoria Glacier (replacing Half Dome on North America's horizon):
   * Towering Rocky Mountain amphitheatre (Mount Victoria, Mount Lefroy, Fairview Mountain) cradling
   * the gleaming blue-white Victoria Glacier cascading down to a sculpted crystal-turquoise glacial
   * lake basin framed by dense Banff spruce/Tannen forests.
   */
  lakeLouise: {
    lake: { u: 0, v: -0.44, ru: 0.42, rv: 0.25 },
    height(u, v) {
      const r = Math.hypot(u, v);
      if (r >= 1.05) return 0;
      const peak = (pu, pv, rad, h) => {
        const d = Math.hypot((u - pu) / rad, (v - pv) / (rad * 1.04));
        if (d >= 1) return 0;
        const facet = 0.88 + 0.2 * ridged((u - pu) * 7.5, (v - pv) * 7.5, 1, { seed: 263, octaves: 4 });
        return h * (1 - d) ** 1.18 * facet;
      };
      // Mount Victoria (center-back), Mount Lefroy (left), Mount Aberdeen / Fairview (right), plus flanking forested ridges.
      const amphitheatre = Math.max(
        peak(0.02, 0.34, 0.56, 1.0),
        peak(-0.44, 0.16, 0.5, 0.86),
        peak(0.46, 0.14, 0.5, 0.84),
        peak(-0.74, -0.22, 0.34, 0.48),
        peak(0.74, -0.24, 0.34, 0.46),
        peak(-0.18, 0.52, 0.42, 0.72),
        peak(0.24, 0.5, 0.4, 0.7),
      );
      // Carve a clean glacial basin in front of the Victoria Glacier for turquoise Lake Louise.
      const lakeD = Math.hypot(u / 0.46, (v + 0.44) / 0.28);
      const basinMask = smoothstep(lakeD, 0.82, 1.24);
      const moraineShore = r < 1 ? 0.05 * (1 - r) * smoothstep(lakeD, 0.88, 1.12) : 0;
      return Math.max(amphitheatre * basinMask, moraineShore);
    },
    color(h, s, u, v, c) {
      c.copy(COL.forest).lerp(COL.graniteDark, smoothstep(h, 0.16, 0.34) * smoothstep(s, 0.18, 0.45));
      if (s > 0.35) c.lerp(COL.granite, smoothstep(s, 0.35, 0.68) * 0.42);
      // Gleaming blue-white Victoria Glacier chute descending the central valley toward Lake Louise.
      const glacierChute = Math.exp(-(((u - 0.02) / 0.22) ** 2)) * smoothstep(v, -0.2, 0.22) * smoothstep(h, 0.1, 0.28);
      if (h > 0.36 || glacierChute > 0.28) {
        const cap = h > 0.44 ? COL.snow : COL.glacier;
        const snowWeight = Math.max(smoothstep(h, 0.36, 0.52), glacierChute * 0.95) * (1 - smoothstep(s, 0.42, 0.74));
        c.lerp(cap, snowWeight);
      }
      // Pale glacial-silt shoreline rim right around Lake Louise.
      const lakeD = Math.hypot(u / 0.46, (v + 0.44) / 0.28);
      if (lakeD < 1.1 && h < 0.05) c.lerp(C('#c9c4b0'), (1 - smoothstep(lakeD, 0.82, 1.1)) * 0.75);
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
  const res = detail >= 1 ? 116 : 72;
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

    // If this horizon anchor includes a sculpted glacial lake (Lake Louise), seat a glistening turquoise mirror cleanly in its basin.
    if (recipe.lake) {
      const { u: lu, v: lv, ru, rv } = recipe.lake;
      const lx = lu * ic.b;
      const lz = lv * ic.b;
      const wx = ic.x + lx * ic.ca + lz * ic.sa;
      const wz = ic.z - lx * ic.sa + lz * ic.ca;
      const lakeGeo = new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2);
      const lakeMat = new THREE.MeshStandardMaterial({
        color: 0x26c7cc,
        roughness: 0.12,
        metalness: 0.12,
        normalMap: waterNormals(),
        normalScale: new THREE.Vector2(0.4, 0.4),
        envMapIntensity: 1.25,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      });
      const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
      lakeMesh.scale.set(ru * ic.b, 1, rv * ic.b);
      lakeMesh.rotation.y = Math.atan2(ic.sa, ic.ca);
      lakeMesh.position.set(wx, terrain.groundAt(wx, wz) + 0.55, wz);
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
