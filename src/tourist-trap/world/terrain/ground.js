/* ============================================================================
   TOURIST TRAP — THE OUTER TERRAIN (Patch 10)
   One continuous height & colour function from the board edge out to the
   expanded 620-unit 360° continent horizon:

   • Zones 1–2 (o < 24): strictly flat & level around the entire board, all
     corners, airports and special props.
   • Natural rolling midgrounds & sculpted continents:
       Africa          Sleek wind-sculpted Sahara erg sand dunes (13–20u tall,
                       smooth knife-crested curves, never flat and never spiky)
                       + seamless gradient open-front Namib / Deadvlei pocket
                       at matching dune height -> wide rolling Serengeti Savanna
                       with granite kopjes -> giant far-back Mount Kilimanjaro.
       Asia            Tall dramatic Guilin karst spires concentrated on the
                       left flank toward Africa, tapering cleanly toward the
                       center so huge far-back Mount Fuji towers unobstructed.
       Oceania         Red Centre Outback around Uluru & Kata Tjuta -> curved
                       golden-white coastline & glowing turquoise Great Barrier
                       Reef shelves -> deep Pacific Ocean with sculpted South
                       Pacific volcanic islands & coral atolls.
       South America   Unbroken emerald Amazon Rainforest & broad meandering
                       river -> snow-capped Andes Cordillera & Fitz Roy.
       North America   Stepped red-rock canyon buttes on the left transitioning
                       into rolling Tannen/spruce foothills -> authentic narrow
                       ribbon-lake Lake Louise & Victoria Glacier.
       Europe          Natural rolling agricultural hills & patchwork valleys
                       starting gently from o = 38 -> walled hilltop town ->
                       Alps & high-resolution Matterhorn.
   ============================================================================ */

import * as THREE from 'three';
import { BOARD_APOTHEM, REGION_SIDE_FALLBACK, ZONES, angleOf, outsideBoard, wedgeOffsets, wrapPi } from '../layout.js';
import { fbm2, lerp, noise2, ridged, smoothstep } from './noise.js';
import { CONTINENT_HORIZON_ICONS } from './wonderIds.js';

/** Height of the shared water ring (ocean, Amazon river, coastal turquoise lagoons). */
export const WATER_LEVEL = -0.55;
/** Angular blend across a board corner from one continent's horizon to the next (radians). */
const CORNER_BLEND = 0.22;

export const BIOME_TINTS = {
  desertDunes: '#d4ad6c',
  redClayPan: '#c9773f',
  savannaGorge: '#b3a05b',
  limestoneSea: '#5a8f6c',
  mossyJungle: '#3f6b35',
  sandstoneFort: '#c79a5d',
  cherryBlossomPeak: '#7d9a5c',
  volcanicGrass: '#6c8c48',
  redOutback: '#b5582f',
  turquoiseFjordReef: '#4b8360',
  rainforestTepui: '#30693a',
  mistyAndes: '#7d9067',
  glacialSpires: '#97a3a8',
  glacialLake: '#5c7e58',
  geothermalBasin: '#b3a27a',
  layeredRedCanyon: '#b8643c',
  coastalBay: '#7a9a68',
  whiteCliffsSea: '#80a35e',
  chalkDowns: '#7fa35a',
  alpineSnow: '#8d9c86',
  mediterraneanStone: '#b5a67e',
  zone_africa: '#d8b478',
  zone_asia: '#7e9c5a',
  zone_oceania: '#a4794f',
  zone_southAmerica: '#427636',
  zone_northAmerica: '#677e4d',
  zone_europe: '#82a25b',
};

const C = (hex) => new THREE.Color(hex);
const PALETTE = {
  sand: C('#e2bc7d'),
  sandLight: C('#f2d6a0'),
  sandDark: C('#b88749'),
  namib: C('#d4753d'),
  namibLight: C('#e69458'),
  namibDark: C('#a04c24'),
  clayPan: C('#f0e9d8'),
  clayCrack: C('#d8ceb6'),
  savanna: C('#c4ad5d'),
  savannaGreen: C('#839646'),
  savannaDry: C('#b29b54'),
  kopje: C('#7d7569'),
  mesa: C('#a8643c'),
  mesaBand: C('#c98a55'),
  terrace: C('#689647'),
  terraceLight: C('#8fb25f'),
  karst: C('#748070'),
  karstGreen: C('#3b6b37'),
  seabed: C('#195266'),
  reefDeep: C('#2598a6'),
  reefShallow: C('#57d4cb'),
  beach: C('#efe2bd'),
  island: C('#397e35'),
  outback: C('#bc5830'),
  outbackLight: C('#d07344'),
  outbackRock: C('#873b1f'),
  canopy: C('#225021'),
  canopyLight: C('#377230'),
  riverbank: C('#756e48'),
  andes: C('#68635a'),
  andesDark: C('#494540'),
  redSoil: C('#b65e36'),
  redRockBand: C('#d48454'),
  pineForest: C('#27452b'),
  rock: C('#67655f'),
  fieldA: C('#749e49'),
  fieldB: C('#8faa58'),
  fieldC: C('#b4ae69'),
  hedgerow: C('#456d32'),
  snow: C('#f0f4f8'),
};

/** Snow lines for background mountain cordilleras. */
const SNOW_LINE = { africa: 999, asia: 60, oceania: 999, southAmerica: 62, northAmerica: 48, europe: 45 };
/** Height of the hill the European walled town stands on. */
export const TOWN_HILL = 9.5;

/**
 * @param {object} board engine board (sideZones, tiles)
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 */
export function createTerrain(board, layout) {
  const sides = layout.sides;
  const zones = board.sideZones?.length === sides ? board.sideZones : REGION_SIDE_FALLBACK.slice(0, sides);
  const centres = layout.normals.map((n) => angleOf(n.x, n.z));
  const halfSide = Math.PI / sides;
  const order = layout.tiles[0]?.site.wedge.dir ?? 1;
  const tiles = layout.tiles;
  const tints = tiles.map((t) => C(BIOME_TINTS[biomeOf(board.tiles[t.index], board)] || BIOME_TINTS.zone_europe));
  const sideTints = zones.map((zone, k) => {
    const c = C(BIOME_TINTS[`zone_${zone}`] || BIOME_TINTS.zone_europe);
    const own = tiles.filter((t) => t.side === k);
    if (!own.length) return c;
    const mix = new THREE.Color(0, 0, 0);
    own.forEach((t) => {
      mix.r += tints[t.index].r / own.length;
      mix.g += tints[t.index].g / own.length;
      mix.b += tints[t.index].b / own.length;
    });
    return c.lerp(mix, 0.22);
  });

  /** Hilltop towns on the European horizon (one per Europe side). */
  const towns = [];
  zones.forEach((zone, k) => {
    if (zone !== 'europe') return;
    const a = centres[k] + order * halfSide * 0.28;
    const r = BOARD_APOTHEM + ZONES.horizon + 68;
    towns.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, angle: a });
  });

  /**
   * Permanent Namib / Deadvlei pocket on Africa's border flank:
   * Proportional to the surrounding Sahara erg dunes (15–19u), open front sightline
   * toward the board, wide seamless color gradient into Sahara gold, and strict pan
   * bounds so dead camelthorns stand ONLY on the flat white clay floor (zero trees on dunes!).
   */
  const deadvleis = [];
  zones.forEach((zone, k) => {
    if (zone !== 'africa') return;
    const a = centres[k] - order * halfSide * 0.56;
    const r = BOARD_APOTHEM + 136;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Pan center is shifted slightly forward (-0.08 * outerR) toward the open front.
    const outerR = 58;
    const panShift = -0.08 * outerR;
    deadvleis.push({
      side: k,
      x: Math.sin(a) * r,
      z: Math.cos(a) * r,
      panX: Math.sin(a) * (r + panShift),
      panZ: Math.cos(a) * (r + panShift),
      angle: a,
      ca,
      sa,
      panRx: 0.34 * outerR,
      panRz: 0.28 * outerR,
      outerR,
    });
  });

  /** Hand-crafted South Pacific volcanic islands & coral atolls on Oceania's ocean flank. */
  const pacificIslands = [];
  zones.forEach((zone, k) => {
    if (zone !== 'oceania') return;
    const specs = [
      // [offsetF across Oceania side, o outside board, baseR, peakH, atoll]
      [0.34, 210, 26, 17, false],
      [0.64, 275, 34, 24, false],
      [0.14, 330, 28, 16, true],
      [0.54, 395, 38, 28, false],
      [-0.12, 415, 32, 20, true],
      [0.78, 195, 22, 13, true],
    ];
    for (const [offF, o, rad, h, atoll] of specs) {
      const a = centres[k] + order * halfSide * offF;
      const r = BOARD_APOTHEM + o;
      pacificIslands.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, rad, h, atoll });
    }
  });

  /** Permanent continent horizon icons (dedicated 124×124 meshes built in horizonPeaks.js). */
  const icons = [];
  zones.forEach((zone, k) => {
    const spec = CONTINENT_HORIZON_ICONS[zone];
    if (!spec) return;
    const a = centres[k] + order * halfSide * (spec.offsetF ?? 0);
    const r = BOARD_APOTHEM + ZONES.horizon + spec.at;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    icons.push({ ...spec, zone, side: k, x: sa * r, z: ca * r, angle: a, ca, sa });
  });

  /** Footprint weight (0..1) of any permanent horizon peak so background ridges yield beneath it. */
  const iconWeight = (x, z) => {
    let best = 0;
    for (const ic of icons) {
      const dx = x - ic.x;
      const dz = z - ic.z;
      const u = (dx * ic.ca - dz * ic.sa) / ic.b;
      const v = (dx * ic.sa + dz * ic.ca) / ic.b;
      const rad = ic.shape === 'uluru' ? Math.hypot(u / 1.08, v / 0.72) : Math.hypot(u, v);
      if (rad >= 1.12) continue;
      const w = smoothstep(1.12 - rad, 0, 0.34);
      if (w > best) best = w;
    }
    return best;
  };

  /** Evaluates the permanent open-front Namib / Deadvlei pocket with smooth wide Sahara gradient. */
  function sampleDeadvlei(x, z) {
    let best = null;
    for (const dv of deadvleis) {
      const dx = x - dv.x;
      const dz = z - dv.z;
      const d = Math.hypot(dx, dz);
      if (d > dv.outerR * 1.25) continue;
      const u = (dx * dv.ca - dz * dv.sa) / dv.outerR;
      const v = (dx * dv.sa + dz * dv.ca) / dv.outerR;
      const panD = Math.hypot(u / 0.34, (v + 0.08) / 0.28);
      const geomBlend = 1 - smoothstep(d, dv.outerR * 0.62, dv.outerR);
      // Wide gentle color gradient so Namib orange melts seamlessly through amber into golden Sahara!
      const colorBlend = 1 - smoothstep(d, dv.outerR * 0.36, dv.outerR * 1.22);
      const openFront = smoothstep(v, -0.32, 0.16);
      const sideFlanks = smoothstep(Math.abs(u), 0.36, 0.56) * smoothstep(v, -0.52, -0.08);
      const amphitheater = Math.max(openFront, sideFlanks * 0.8);
      const ringD = Math.abs(panD - 1.65);
      const swell = 0.76 + 0.24 * Math.sin(u * 4.8 + v * 3.2 + fbm2(u * 3, v * 3, 1, { seed: 133, octaves: 2 }) * 2.0);
      // Proportional height (16–18u) matching the surrounding Sahara erg dunes!
      const duneH = Math.exp(-((ringD / 0.66) ** 2)) * 16.5 * swell * amphitheater * smoothstep(panD, 1.0, 1.42);
      const isPan = 1 - smoothstep(panD, 0.84, 1.02);
      best = { h: duneH, isPan, geomBlend, colorBlend, panD };
    }
    return best;
  }

  /** Strict helper: true ONLY inside the flat white Deadvlei clay floor (zero dead trees on dunes!). */
  function isDeadvleiPan(x, z) {
    const dv = sampleDeadvlei(x, z);
    if (!dv || dv.panD > 0.78) return false;
    return groundAt(x, z) < 0.65;
  }

  /** High-detail mountain cordillera: broad massifs with crisp multi-octave ridged crests & arêtes. */
  const range = (x, z, scale, seed) => {
    const mask = smoothstep(fbm2(x, z, scale * 2.5, { seed: seed + 3, octaves: 3 }), 0.28, 0.6);
    const crest = ridged(x, z, scale, { seed, octaves: 6 }) ** 1.32;
    const arete = ridged(x, z, scale * 0.32, { seed: seed + 9, octaves: 4 });
    const crag = ridged(x, z, scale * 0.14, { seed: seed + 19, octaves: 3 });
    return mask * (0.22 + 0.78 * crest) * (0.86 + 0.18 * arete + 0.08 * crag) + (1 - mask) * 0.12 * crest;
  };

  /**
   * Patch 10: TRUE Wind-Sculpted Sahara Erg Dunes!
   * Smooth, sinuous S-curved sand ridges with sleek knife-crested curves (NOT flat mush and NOT
   * spiky mountain triangles): combines a smooth rounded-abs ridgeline (`1 - sqrt(sin² + 0.05)`)
   * skewed gently in phase for an authentic windward ramp + shaded slip face!
   */
  const dunes = (x, z) => {
    const warp = fbm2(x, z, 68, { seed: 41, octaves: 2 }) * 2.8;
    const ph1 = (x * 0.62 + z * 0.78) / 13.5 + warp;
    const s1 = Math.sin(ph1 + 0.52 * Math.sin(ph1));
    const ridge1 = 1 - Math.sqrt(s1 * s1 + 0.055);
    const ph2 = (x * -0.44 + z * 0.9) / 19.5 + warp * 0.6;
    const s2 = Math.sin(ph2 + 0.42 * Math.sin(ph2));
    const ridge2 = 1 - Math.sqrt(s2 * s2 + 0.08);
    const amp = 0.55 + 0.45 * fbm2(x, z, 62, { seed: 43, octaves: 2 });
    return Math.max(0, ridge1 * 0.74 + ridge2 * 0.26) ** 1.1 * amp;
  };

  /** Hand-crafted South Pacific volcanic islands & coral atolls (Oceania). */
  function samplePacificIslands(x, z) {
    let h = 0;
    let reef = 0;
    for (const isl of pacificIslands) {
      const d = Math.hypot(x - isl.x, z - isl.z) / isl.rad;
      if (d > 1.85) continue;
      // Glowing turquoise coral reef shelf ringing every island & atoll!
      reef = Math.max(reef, 1 - smoothstep(d, 0.95, 1.75));
      if (d < 1.15) {
        const jag = 0.85 + 0.25 * fbm2(x, z, isl.rad * 0.45, { seed: 99, octaves: 3 });
        if (isl.atoll) {
          // Horseshoe coral atoll ring around a turquoise central lagoon.
          const ring = Math.exp(-(((d - 0.62) / 0.24) ** 2)) * isl.h * 0.45 * jag;
          const peak = d < 0.34 ? isl.h * 0.72 * (1 - d / 0.34) ** 1.15 * jag : 0;
          h = Math.max(h, ring, peak);
        } else {
          // Steep lush Bora-Bora / Tahiti style volcanic island rising cleanly from white beach.
          const peak = isl.h * Math.max(0, 1 - d / 1.05) ** 1.22 * jag;
          h = Math.max(h, peak);
        }
      }
    }
    return { h, reef };
  }

  function sideWeights(phi) {
    const w = new Float32Array(sides);
    let sum = 0;
    for (let k = 0; k < sides; k += 1) {
      const d = Math.abs(wrapPi(phi - centres[k]));
      w[k] = smoothstep(halfSide - d, -CORNER_BLEND, CORNER_BLEND);
      sum += w[k];
    }
    for (let k = 0; k < sides; k += 1) w[k] /= sum || 1;
    return w;
  }

  /* ---- continent landscapes: height (above near ground) per side ---- */
  const LAND = {
    africa(p) {
      // Patch 10: Real sculptural Sahara Erg dunes (o < 205) -> wide golden Serengeti Savanna
      // (o = 200..410) with granite kopje rock outcrops & subtle dry riverbed -> giant Kilimanjaro!
      const savanna = smoothstep(p.o, ZONES.deepBack - 6, ZONES.horizon + 54);
      const duneMask = (1 - savanna * 0.94) * smoothstep(p.o, ZONES.deepBack - 55, ZONES.deepBack + 8);
      const dune = dunes(p.x, p.z) * (15 + 7 * fbm2(p.x, p.z, 115, { seed: 3 })) * duneMask;
      const kopjeMask = smoothstep(fbm2(p.x, p.z, 36, { seed: 117, octaves: 3 }), 0.65, 0.73) * savanna * (1 - p.far * 0.65);
      const plain = 1.6 + 2.6 * fbm2(p.x, p.z, 76, { seed: 109, octaves: 2 }) + kopjeMask * 6.5;
      const mesaSide = smoothstep(0.3 - p.f, -0.1, 0.22);
      const mesaMask = smoothstep(fbm2(p.x, p.z, 65, { seed: 4, octaves: 3 }), 0.62, 0.66) * mesaSide;
      const mesa = mesaMask * (18 + fbm2(p.x, p.z, 24, { seed: 5 }) * 5) * p.far;
      return { h: p.ramp * lerp(1.2 + dune, plain, savanna * 0.88) + mesa, mesa: mesaMask * p.far, dune, savanna, kopje: kopjeMask };
    },
    asia(p) {
      // Patch 10: Tall dramatic Guilin karst towers concentrated on the LEFT side toward Africa
      // (f = 0..0.40), tapering smoothly down through the middle (f = 0.40..0.60) and staying
      // low terraced emerald valleys in front of giant far-back Mount Fuji!
      const t = fbm2(p.x, p.z, 44, { seed: 6, octaves: 3 }) * 7;
      const terraces = (Math.floor(t) + smoothstep(t - Math.floor(t), 0.78, 1)) / 7;
      // Strong on Africa side (f < 0.36), moderate in middle (f = 0.36..0.56), completely open before Fuji (f > 0.60)!
      const karstProfile = 1 - smoothstep(p.f, 0.28, 0.62);
      const karstBand = smoothstep(p.o, ZONES.deepBack - 45, ZONES.horizon + 15) * (1 - smoothstep(p.o, ZONES.horizon + 145, ZONES.horizon + 245));
      const karstRaw = smoothstep(fbm2(p.x, p.z, 25, { seed: 7, octaves: 4 }), 0.44, 0.7);
      const karstTower = karstRaw ** 1.05 * (44 + 22 * fbm2(p.x, p.z, 82, { seed: 8, octaves: 2 })) * karstProfile * karstBand;
      const high = p.far * 68 * range(p.x, p.z, 54, 61);
      return { h: p.ramp * (1.5 + terraces * 5.2 * (1 - p.far * 0.45)) + karstTower + high, terraces, karst: karstRaw * karstProfile * karstBand };
    },
    oceania(p) {
      // Patch 10: Authentic Australian Red Centre (Uluru & Kata Tjuta) -> curved Whitehaven golden
      // beach & Great Barrier Reef turquoise lagoons -> deep Pacific Ocean & sculpted volcanic islands!
      const coastCurve = 0.38 + 0.06 * Math.sin(p.o / 52);
      const sideBand = 1 - smoothstep(p.f, coastCurve - 0.08, coastCurve + 0.1);
      const depthBand = 1 - smoothstep(p.o, ZONES.horizon + 138, ZONES.horizon + 195);
      const outback = sideBand * depthBand;
      const ridge = outback * (1.8 + 5.5 * ridged(p.x, p.z, 50, { seed: 10, octaves: 3 })) * smoothstep(p.o, ZONES.horizon - 24, ZONES.horizon + 35);
      const oceanMask = 1 - outback;
      // Great Barrier Reef glowing turquoise cays & shoals along the transition coastline.
      const gbrBand = Math.exp(-(((p.f - (coastCurve + 0.16)) / 0.16) ** 2)) * (1 - smoothstep(p.o, ZONES.horizon + 160, ZONES.horizon + 250));
      const gbrNoise = smoothstep(fbm2(xOf(p), zOf(p), 28, { seed: 141, octaves: 3 }), 0.48, 0.68);
      const gbrReef = gbrBand * gbrNoise * oceanMask;
      const isl = samplePacificIslands(p.x, p.z);
      const seaFloor = lerp(-4.8, -0.9, Math.min(1, gbrReef * 0.85 + isl.reef * 0.7));
      return {
        h: p.ramp * lerp(seaFloor, 1.45, outback) + ridge + isl.h * oceanMask,
        outback,
        reef: Math.min(1, gbrReef + isl.reef),
      };
    },
    southAmerica(p) {
      const canopy = 2.2 + 2.2 * fbm2(p.x, p.z, 10, { seed: 11, octaves: 3 });
      const riverAngle = p.c + halfSide * 0.24 * Math.sin(p.o / 48 + 0.5) + 0.05 * Math.sin(p.o / 18);
      const d = Math.abs(wrapPi(p.phi - riverAngle)) * p.r;
      const river = 8.6 * Math.exp(-((d / (7.0 + p.o * 0.02)) ** 2)) * (1 - p.far * 0.85);
      const andes = (14 + 114 * range(p.x, p.z, 50, 12)) * smoothstep(p.o, ZONES.horizon + 140, ZONES.horizonOuter - 35);
      return { h: p.ramp * (canopy - river) + andes, river };
    },
    northAmerica(p) {
      const t = fbm2(p.x, p.z, 46, { seed: 13, octaves: 3 }) * 4;
      const steps = (Math.floor(t) + smoothstep(t - Math.floor(t), 0.72, 1)) / 4;
      const mesaFlank = 1 - smoothstep(p.f, 0.34, 0.62);
      const plateaus = steps * 10 * mesaFlank * smoothstep(p.o, ZONES.deepBack - 35, ZONES.horizon + 30) * (1 - p.far);
      const foothills = p.ramp * (1.8 + 5.5 * fbm2(p.x, p.z, 54, { seed: 147, octaves: 3 }));
      const mountains = (14 + 98 * range(p.x, p.z, 54, 14)) * smoothstep(p.o, ZONES.horizon + 115, ZONES.horizonOuter - 40);
      return { h: foothills + plateaus + mountains, plateau: mesaFlank * (1 - p.far) };
    },
    europe(p) {
      const hills = p.ramp * (2.0 + 7.5 * fbm2(p.x, p.z, 52, { seed: 15, octaves: 3 }));
      let hill = 0;
      for (const t of towns) hill += TOWN_HILL * Math.exp(-(((p.x - t.x) ** 2 + (p.z - t.z) ** 2) / 26 ** 2));
      const alps = smoothstep(p.o, ZONES.horizon + 130, ZONES.horizonOuter - 40) * (14 + 108 * range(p.x, p.z, 44, 16));
      return { h: hills + hill + alps, fields: fbm2(p.x, p.z, 20, { seed: 17, octaves: 2 }) };
    },
  };
  const xOf = (p) => p.x;
  const zOf = (p) => p.z;

  const point = { x: 0, z: 0, o: 0, r: 0, phi: 0, f: 0, c: 0, ramp: 0, far: 0 };
  function setPoint(x, z) {
    point.x = x;
    point.z = z;
    point.o = outsideBoard(layout, x, z);
    point.r = Math.hypot(x, z);
    point.phi = angleOf(x, z);
    point.ramp = smoothstep(point.o, ZONES.deepBack - 12, ZONES.horizon + 48);
    point.far = smoothstep(point.o, ZONES.horizon + 135, ZONES.horizonOuter - 35);
    return point;
  }

  function layers(x, z) {
    const p = setPoint(x, z);
    const w = sideWeights(p.phi);
    const out = [];
    for (let k = 0; k < sides; k += 1) {
      if (w[k] < 1e-3) continue;
      p.c = centres[k];
      p.f = 0.5 + (wrapPi(p.phi - centres[k]) * order) / (2 * halfSide);
      const zone = zones[k];
      out.push({ k, zone, w: w[k], ...(LAND[zone] || LAND.europe)(p) });
    }
    return { p, out };
  }

  /** South America meandering Amazon river carving behind the Hero Stage (o = 64..ZONES.deepBack). */
  const amazonSides = zones.map((z, k) => (z === 'southAmerica' ? k : -1)).filter((k) => k >= 0);
  const amazonRiverDepth = (x, z, o) => {
    if (!amazonSides.length || o < 64 || o > ZONES.deepBack + 30) return 0;
    const phi = angleOf(x, z);
    const r = Math.hypot(x, z);
    const sw = sideWeights(phi);
    let best = 0;
    for (const k of amazonSides) {
      if (sw[k] < 0.05) continue;
      const riverAngle = centres[k] + halfSide * 0.24 * Math.sin(o / 48 + 0.5) + 0.05 * Math.sin(o / 18);
      const d = Math.abs(wrapPi(phi - riverAngle)) * r;
      const w = 6.4 + o * 0.018;
      const fadeIn = smoothstep(o, 64, 86);
      const depth = 3.5 * Math.exp(-((d / w) ** 2)) * fadeIn * sw[k];
      if (depth > best) best = depth;
    }
    return best;
  };

  /** Oceania foreground-midground curved golden beach & turquoise coastal reef lagoon (o = 86..ZONES.deepBack). */
  const oceaniaSides = zones.map((z, k) => (z === 'oceania' ? k : -1)).filter((k) => k >= 0);
  const nearOceaniaLagoon = (x, z, o) => {
    if (!oceaniaSides.length || o < 82 || o > ZONES.deepBack + 30) return 0;
    const phi = angleOf(x, z);
    const sw = sideWeights(phi);
    let best = 0;
    for (const k of oceaniaSides) {
      if (sw[k] < 0.08) continue;
      const f = 0.5 + (wrapPi(phi - centres[k]) * order) / (2 * halfSide);
      const coastCurve = 0.38 + 0.06 * Math.sin(o / 52);
      const coast = smoothstep(f, coastCurve + 0.04, coastCurve + 0.22) * smoothstep(o, 86, 134);
      const depth = coast * 2.5 * sw[k];
      if (depth > best) best = depth;
    }
    return best;
  };

  /** Africa sides get real sculpted Sahara sand dunes starting gently past the Hero Stage flanks. */
  const duneSides = zones.map((z, k) => (z === 'africa' ? k : -1)).filter((k) => k >= 0);
  const duneWeight = (phi) => {
    const w = sideWeights(phi);
    let sum = 0;
    for (const k of duneSides) sum += w[k];
    return sum;
  };

  /** Asia sides get tall steep Guilin karst towers on the LEFT side toward Africa (f < 0.45), tapering toward center. */
  const asiaSides = zones.map((z, k) => (z === 'asia' ? k : -1)).filter((k) => k >= 0);
  const nearKarst = (x, z, o) => {
    if (!asiaSides.length || o < 92 || o > ZONES.deepBack + 24) return 0;
    const phi = angleOf(x, z);
    const sw = sideWeights(phi);
    let best = 0;
    for (const k of asiaSides) {
      if (sw[k] < 0.08) continue;
      const f = 0.5 + (wrapPi(phi - centres[k]) * order) / (2 * halfSide);
      // Tallest on the left toward Africa (f = 0..0.34), tapering cleanly toward middle-right so Fuji is wide open!
      const flank = 1 - smoothstep(f, 0.28, 0.62);
      const fade = smoothstep(o, 92, 146);
      const raw = smoothstep(fbm2(x, z, 25, { seed: 7, octaves: 4 }), 0.45, 0.7);
      const h = raw ** 1.05 * (36 + 22 * fbm2(x, z, 80, { seed: 8 })) * flank * fade * sw[k];
      if (h > best) best = h;
    }
    return best;
  };

  let patches = [];
  function setSites(sites) {
    patches = [];
    for (const site of sites) {
      if (!site?.circles || site.role === 'wonder' || site.kind === 'attraction') continue;
      for (const c of site.circles) patches.push({ x: c.x, z: c.z, r: c.r, tint: tints[site.index] });
    }
  }

  /** Level ground under every Hero Stage, airport, and corner building. */
  const flats = [];
  function flatten(list) {
    for (const f of list) if (f && Number.isFinite(f.x)) flats.push({ x: f.x, z: f.z, r: f.r, h: f.h ?? rawGround(f.x, f.z) });
  }
  function groundAt(x, z) {
    const h = rawGround(x, z);
    if (!flats.length) return h;
    let w = 0;
    let fh = 0;
    for (const f of flats) {
      const d = Math.hypot(x - f.x, z - f.z);
      if (d > f.r * 1.5 + 3.5) continue;
      const k = 1 - smoothstep(d, f.r * 0.98, f.r * 1.5 + 3.5);
      if (k > w) {
        w = k;
        fh = f.h;
      }
    }
    return w > 0 ? lerp(h, fh, w) : h;
  }

  /**
   * Shared continuous terrain height:
   * Strictly flat (0) across Zones 1–2 (o < 24); natural rolling foothills from o = 38 onward;
   * sculpted Sahara dunes, seamless open-front Deadvlei, tall left-flank Guilin karsts,
   * Amazon river, Oceania coastal reef, and pushed-back mountain cordilleras.
   */
  function rawGround(x, z) {
    const o = outsideBoard(layout, x, z);
    if (o < 0) return 0;
    const fgBlend = smoothstep(o, 22, 34);
    const fine = fgBlend * (noise2(x / 3.1, z / 3.1, 21) - 0.5) * 0.05;
    // Natural gentle rolling hills starting outside the Hero Stage flanks (o >= 38) so midgrounds never look dead flat!
    const midRoll = smoothstep(o, 36, 86) * (fbm2(x, z, 34, { seed: 24, octaves: 3 }) * 3.8 - 0.6);
    let roll = midRoll + smoothstep(o, 92, 175) * (fbm2(x, z, 42, { seed: 22, octaves: 3 }) * 3.0 - 0.35);

    // Patch 10: Sculpted, wind-swept Sahara Erg sand dunes (13–20u tall, sleek smooth curves, ZERO flat mush!).
    if (duneSides.length && o > 50) {
      const nearErg = smoothstep(o, 54, 92) * (1 - smoothstep(o, 182, 228));
      if (nearErg > 0) {
        const dw = duneWeight(angleOf(x, z));
        if (dw > 0) roll = lerp(roll, 0.5, dw * nearErg * 0.7) + dw * nearErg * dunes(x, z) * (13.5 + 7.5 * fbm2(x, z, 88, { seed: 44, octaves: 2 }));
      }
    }

    // Permanent open-front Namib / Deadvlei clay pan & proportional smooth terracotta dunes.
    const dv = deadvleis.length && o > 72 && o < 216 ? sampleDeadvlei(x, z) : null;
    if (dv && dv.geomBlend > 0.001) {
      const targetH = dv.isPan > 0.5 ? 0.22 : dv.h;
      roll = lerp(roll, targetH, dv.geomBlend);
    }

    // Near Guilin karst towers on Asia's left flank (toward Africa).
    roll += nearKarst(x, z, o);

    // Near Amazon river + Oceania coastal lagoon.
    const waterCut = amazonRiverDepth(x, z, o) + nearOceaniaLagoon(x, z, o);
    if (o < ZONES.deepBack) return fine + roll - waterCut;

    const { out } = layers(x, z);
    let h = 0;
    for (const l of out) h += l.w * l.h;
    let total = fine + (roll - waterCut) * (1 - point.ramp) + h;

    // Gently level the coarse polar ring into a smooth foothill bed beneath each dedicated high-res peak mesh.
    if (icons.length) {
      const iw = iconWeight(x, z);
      if (iw > 0) {
        const bed = point.ramp * 1.5;
        total = lerp(total, bed, iw * 0.92);
      }
    }
    return total;
  }

  /** Index of the tile whose wedge holds (x, z), and distances to that wedge's two boundary rays. */
  function wedgeAt(x, z) {
    for (let i = 0; i < tiles.length; i += 1) {
      const o = wedgeOffsets(tiles[i].site.wedge, x, z);
      if (o.t >= 0 && o.t <= tiles[i].site.wedge.half * 2) return { i, ...o };
    }
    return { i: 0, r: Math.hypot(x, z), t: 0, toStart: 1, toEnd: 1 };
  }

  const tmp = new THREE.Color();
  const tmp2 = new THREE.Color();
  const near = new THREE.Color();

  /** Ground colour at (x, z, y, slope) with natural continent-coherent midgrounds & smooth gradients. */
  function colorAt(x, z, y, slope, target) {
    const o = Math.max(0, outsideBoard(layout, x, z));
    const phi = angleOf(x, z);
    const sw = sideWeights(phi);
    near.setRGB(0, 0, 0);
    for (let k = 0; k < sides; k += 1) {
      if (sw[k] < 1e-3) continue;
      const t = sideTints[k] ?? sideTints[0];
      near.r += t.r * sw[k];
      near.g += t.g * sw[k];
      near.b += t.b * sw[k];
    }

    // Natural midground terrain colouring from o = 28 outward.
    if (o > 26) {
      const midFade = smoothstep(o, 28, 58);
      for (let k = 0; k < sides; k += 1) {
        if (sw[k] < 0.04) continue;
        const zone = zones[k];
        const f = 0.5 + (wrapPi(phi - centres[k]) * order) / (2 * halfSide);
        if (zone === 'europe') {
          const fld = fbm2(x, z, 21, { seed: 17, octaves: 2 });
          tmp2.copy(fld < 0.42 ? PALETTE.fieldA : fld < 0.6 ? PALETTE.fieldB : PALETTE.fieldC);
          if (Math.abs(fld - 0.42) < 0.015 || Math.abs(fld - 0.6) < 0.015) tmp2.copy(PALETTE.hedgerow);
          near.lerp(tmp2, sw[k] * midFade * 0.72);
        } else if (zone === 'northAmerica') {
          const redSide = 1 - smoothstep(f, 0.26, 0.56);
          tmp2.copy(PALETTE.pineForest).lerp(PALETTE.fieldA, 0.32);
          tmp2.lerp(PALETTE.redSoil, redSide * 0.78);
          near.lerp(tmp2, sw[k] * midFade * 0.74);
        } else if (zone === 'asia') {
          const tt = fbm2(x, z, 34, { seed: 6, octaves: 3 }) * 7;
          tmp2.copy(tt - Math.floor(tt) > 0.5 ? PALETTE.terrace : PALETTE.terraceLight);
          near.lerp(tmp2, sw[k] * midFade * 0.7);
        } else if (zone === 'oceania') {
          const coastCurve = 0.38 + 0.06 * Math.sin(o / 52);
          const outbackSide = 1 - smoothstep(f, coastCurve - 0.06, coastCurve + 0.12);
          tmp2.copy(PALETTE.beach).lerp(PALETTE.outbackLight, outbackSide);
          if (outbackSide < 0.45 && o > 76) {
            const lagoonT = smoothstep(o, 78, 124) * (1 - outbackSide);
            tmp2.lerp(PALETTE.reefShallow, lagoonT * 0.8);
          }
          near.lerp(tmp2, sw[k] * midFade * 0.88);
        } else if (zone === 'southAmerica') {
          tmp2.copy(noise2(x / 3.2, z / 3.2, 40) > 0.5 ? PALETTE.canopy : PALETTE.canopyLight);
          near.lerp(tmp2, sw[k] * midFade * 0.78);
        }
      }
    }

    // Crisp sunlit gold vs shaded ochre Sahara sand dune shading.
    if (duneSides.length && o > 44) {
      const dw = duneWeight(phi) * smoothstep(o, 48, 82) * (1 - smoothstep(o, 184, 232));
      if (dw > 0) {
        tmp2.copy(PALETTE.sandLight).lerp(PALETTE.sandDark, smoothstep(slope, 0.12, 0.46));
        near.lerp(tmp2, dw);
      }
    }

    // Seamless color gradient for permanent Namib / Deadvlei melting softly into golden Sahara!
    const dv = deadvleis.length && o > 66 && o < 224 ? sampleDeadvlei(x, z) : null;
    if (dv && dv.colorBlend > 0.01) {
      if (dv.isPan > 0.25) {
        const crack = smoothstep(fbm2(x, z, 3.2, { seed: 137, octaves: 2 }), 0.54, 0.72);
        tmp2.copy(PALETTE.clayPan).lerp(PALETTE.clayCrack, crack * 0.55);
        near.lerp(tmp2, dv.geomBlend * dv.isPan);
      } else {
        tmp2.copy(PALETTE.namibLight).lerp(PALETTE.namibDark, smoothstep(slope, 0.14, 0.48));
        near.lerp(tmp2, dv.colorBlend * 0.78);
      }
    }

    // Near Guilin karst rock & emerald cap shading on Asia's left flank.
    if (asiaSides.length && o > 92 && o < ZONES.deepBack + 24 && y > 3.5) {
      const kh = nearKarst(x, z, o);
      if (kh > 1.5) {
        tmp2.copy(PALETTE.karstGreen).lerp(PALETTE.karst, smoothstep(slope, 0.38, 0.72));
        near.lerp(tmp2, smoothstep(kh, 1.5, 8));
      }
    }

    let best = 0;
    let bestTint = null;
    for (const pt of patches) {
      const d = Math.hypot(x - pt.x, z - pt.z);
      if (d > pt.r * 1.5) continue;
      const kk = 1 - smoothstep(d, pt.r * 0.85, pt.r * 1.5);
      if (kk > best) {
        best = kk;
        bestTint = pt.tint;
      }
    }
    if (bestTint) near.lerp(bestTint, best * 0.65);

    // Far continent palettes.
    const nearShare = 1 - smoothstep(o, ZONES.deepBack - 24, ZONES.horizon + 26);
    target.setRGB(0, 0, 0);
    if (nearShare < 1) {
      const { out } = layers(x, z);
      for (const l of out) {
        farColor(l, y, slope, tmp);
        target.r += tmp.r * l.w;
        target.g += tmp.g * l.w;
        target.b += tmp.b * l.w;
      }
      target.lerp(near, nearShare);
    } else target.copy(near);

    const m = 0.95 + (fbm2(x, z, 6, { seed: 31, octaves: 2 }) - 0.5) * 0.08;
    target.multiplyScalar(m);
    if (y < WATER_LEVEL + 0.75 && o > 60) {
      if (y < WATER_LEVEL - 0.45) target.lerp(PALETTE.seabed, 0.85);
      else if (y < WATER_LEVEL) target.lerp(PALETTE.reefDeep, 0.78);
      else target.lerp(o > ZONES.deepBack - 24 ? PALETTE.beach : PALETTE.riverbank, 0.75);
    }
    return target;

    function farColor(l, h, s, c) {
      switch (l.zone) {
        case 'africa': {
          c.copy(PALETTE.sandLight).lerp(PALETTE.sandDark, smoothstep(s, 0.12, 0.44));
          if (l.savanna > 0.05) {
            tmp2.copy(PALETTE.savanna).lerp(PALETTE.savannaGreen, fbm2(x, z, 36, { seed: 112, octaves: 2 }) * 0.52);
            tmp2.lerp(PALETTE.savannaDry, smoothstep(fbm2(x, z, 52, { seed: 114, octaves: 2 }), 0.55, 0.75) * 0.45);
            c.lerp(tmp2, smoothstep(l.savanna, 0.08, 0.62));
          }
          if (l.kopje > 0.05) c.lerp(PALETTE.kopje, smoothstep(l.kopje, 0.1, 0.62) * 0.88);
          if (l.mesa > 0.05) c.lerp(Math.sin(h * 2.6) > 0.2 ? PALETTE.mesaBand : PALETTE.mesa, smoothstep(l.mesa, 0.05, 0.6));
          break;
        }
        case 'asia':
          c.copy(l.terraces * 7 - Math.floor(l.terraces * 7) > 0.5 ? PALETTE.terrace : PALETTE.terraceLight);
          c.lerp(PALETTE.karstGreen, smoothstep(h, 4.5, 13));
          c.lerp(PALETTE.karst, smoothstep(s, 0.4, 0.74));
          break;
        case 'oceania':
          c.copy(PALETTE.island).lerp(PALETTE.outback, l.outback);
          c.lerp(PALETTE.outbackRock, l.outback * smoothstep(s, 0.28, 0.58));
          if (l.outback < 0.42 && h < WATER_LEVEL + 1.25 && l.reef > 0.03) {
            c.lerp(h < WATER_LEVEL ? PALETTE.reefShallow : PALETTE.beach, l.reef * 0.85);
          }
          break;
        case 'southAmerica':
          c.copy(noise2(x / 2.4, z / 2.4, 40) > 0.5 ? PALETTE.canopy : PALETTE.canopyLight);
          c.lerp(PALETTE.riverbank, smoothstep(l.river, 2.4, 5.2));
          c.lerp(PALETTE.andes, smoothstep(h, 11, 20));
          c.lerp(PALETTE.andesDark, smoothstep(s, 0.48, 0.78) * smoothstep(h, 18, 28) * 0.65);
          break;
        case 'northAmerica':
          c.copy(Math.sin(h * 2.4) > 0.3 ? PALETTE.redRockBand : PALETTE.redSoil);
          tmp2.copy(PALETTE.pineForest).lerp(PALETTE.rock, smoothstep(h, 11, 20));
          c.lerp(tmp2, 1 - l.plateau);
          break;
        default: {
          const f = l.fields;
          c.copy(f < 0.42 ? PALETTE.fieldA : f < 0.6 ? PALETTE.fieldB : PALETTE.fieldC);
          if (Math.abs(f - 0.42) < 0.015 || Math.abs(f - 0.6) < 0.015) c.copy(PALETTE.hedgerow);
          c.lerp(PALETTE.rock, smoothstep(h, 12, 20));
        }
      }
      if (l.zone !== 'africa' && !(l.zone === 'oceania' && l.outback > 0.5)) {
        const woods = smoothstep(fbm2(x, z, 36, { seed: 73, octaves: 3 }), 0.46, 0.56) * (1 - smoothstep(h, 20, 32)) * (1 - smoothstep(s, 0.45, 0.7));
        if (woods > 0) c.lerp(l.zone === 'southAmerica' ? PALETTE.canopy : PALETTE.pineForest, woods * 0.78);
      }
      c.lerp(PALETTE.rock, smoothstep(s, 0.6, 0.85) * 0.62);
      const snow = SNOW_LINE[l.zone] ?? 999;
      if (h > snow - 4) c.lerp(PALETTE.snow, smoothstep(h, snow - 4, snow + 3) * (1 - smoothstep(s, 0.54, 0.8)));
    }
  }

  return { groundAt, flatten, setSites, colorAt, wedgeAt, iconWeight, isDeadvleiPan, towns, deadvleis, pacificIslands, zones, icons, waterLevel: WATER_LEVEL };
}

export function biomeOf(tile, board) {
  if (tile?.kind === 'attraction' && tile.biome) return tile.biome;
  const zone = tile?.zone || board?.sideZones?.[tile?.side] || 'europe';
  return `zone_${zone}`;
}
