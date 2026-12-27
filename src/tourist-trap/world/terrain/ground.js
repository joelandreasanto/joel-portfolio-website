/* ============================================================================
   TOURIST TRAP — THE OUTER TERRAIN (Patch 9)
   One continuous height & colour function from the board edge out to the
   expanded 560-unit 360° continent horizon:

   • Zones 1–2 (o < 24): strictly flat & level around the board, corners,
     airports and special props so zero buildings are ever swallowed.
   • Rich midgrounds (o = 30..200) between the Hero Stage & far mountains:
       Africa          Smooth wind-sculpted golden Sahara erg dunes (C∞
                       skewed-sine ridges, zero jagged triangles) + an
                       open-front permanent Namib / Deadvlei amphitheater on
                       the border flank -> wide rolling Serengeti Savanna
                       (o = 190..360) -> far-back Mount Kilimanjaro.
       Asia            Emerald terraced valleys & prominent steep Guilin karst
                       spires (36–58u tall) -> far-back Mount Fuji.
       Oceania         Warm red Outback with generous space round Uluru & Kata
                       Tjuta -> golden coastal beachfront & turquoise shallow
                       reef lagoon -> vast Pacific Ocean & volcanic islands.
       South America   Unbroken emerald Amazon Basin with a broad meandering
                       Amazon River (o = 58..340) -> snow-capped Andes & Fitz Roy.
       North America   Red-soil mesas & northern spruce/fir woods crossed by a
                       scenic Rockies highway -> permanent Lake Louise &
                       Victoria Glacier.
       Europe          Patchwork meadow fields & hedgerows starting right from
                       o = 30, country lane & cottages, hilltop town -> Alps &
                       high-resolution Matterhorn.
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
  zone_northAmerica: '#6e8450',
  zone_europe: '#86a560',
};

const C = (hex) => new THREE.Color(hex);
const PALETTE = {
  sand: C('#e0ba7c'),
  sandLight: C('#eed19c'),
  sandDark: C('#bd9055'),
  namib: C('#d46b34'),
  namibLight: C('#e5894f'),
  namibDark: C('#99421e'),
  clayPan: C('#efe8d6'),
  clayCrack: C('#d8cdb4'),
  savanna: C('#c3ac5e'),
  savannaGreen: C('#869948'),
  kopje: C('#7f776c'),
  mesa: C('#a8643c'),
  mesaBand: C('#c98a55'),
  terrace: C('#699748'),
  terraceLight: C('#90b360'),
  karst: C('#748070'),
  karstGreen: C('#3c6c38'),
  seabed: C('#1c5567'),
  reef: C('#3cc1bd'),
  beach: C('#eadbb0'),
  island: C('#3c7f37'),
  outback: C('#bc5830'),
  outbackLight: C('#cf7243'),
  outbackRock: C('#883b1f'),
  canopy: C('#235122'),
  canopyLight: C('#387431'),
  riverbank: C('#756e48'),
  andes: C('#68635a'),
  andesDark: C('#494540'),
  redSoil: C('#b86038'),
  redRockBand: C('#d48454'),
  pineForest: C('#28462c'),
  rock: C('#67655f'),
  fieldA: C('#78a14c'),
  fieldB: C('#92ad5b'),
  fieldC: C('#b2ad68'),
  hedgerow: C('#4a7235'),
  snow: C('#f0f4f8'),
};

/** Snow lines for background mountain cordilleras. */
const SNOW_LINE = { africa: 999, asia: 58, oceania: 999, southAmerica: 60, northAmerica: 48, europe: 44 };
/** Height of the hill the European walled town stands on. */
export const TOWN_HILL = 9;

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
    return c.lerp(mix, 0.25);
  });

  /** Hilltop towns on the European horizon (one per Europe side). */
  const towns = [];
  zones.forEach((zone, k) => {
    if (zone !== 'europe') return;
    const a = centres[k] + order * halfSide * 0.28;
    const r = BOARD_APOTHEM + ZONES.horizon + 64;
    towns.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, angle: a });
  });

  /**
   * Permanent Namib / Deadvlei amphitheater on Africa's border flank:
   * Open front sightline facing the board so the bright white clay pan and
   * ~46 blackened camelthorn trees are completely unobstructed, framed by tall
   * smooth terracotta-orange Namib dunes curving around the BACK & SIDES.
   */
  const deadvleis = [];
  zones.forEach((zone, k) => {
    if (zone !== 'africa') return;
    const a = centres[k] - order * halfSide * 0.56;
    const r = BOARD_APOTHEM + 132;
    deadvleis.push({
      side: k,
      x: Math.sin(a) * r,
      z: Math.cos(a) * r,
      angle: a,
      ca: Math.cos(a),
      sa: Math.sin(a),
      panR: 20,
      outerR: 56,
    });
  });

  /** Permanent continent horizon icons (high-res meshes built in terrain/horizonPeaks.js). */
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

  /** Footprint weight (0..1) of any permanent horizon peak so background hills yield cleanly beneath it. */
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

  /**
   * Evaluates the permanent open-front Namib / Deadvlei amphitheater on Africa's flank.
   * Local coords: u tangent, v radial outward (+v behind pan, -v toward board = OPEN!).
   */
  function sampleDeadvlei(x, z) {
    let best = null;
    for (const dv of deadvleis) {
      const dx = x - dv.x;
      const dz = z - dv.z;
      const d = Math.hypot(dx, dz);
      if (d > dv.outerR) continue;
      const u = (dx * dv.ca - dz * dv.sa) / dv.outerR;
      const v = (dx * dv.sa + dz * dv.ca) / dv.outerR;
      const panD = Math.hypot(u / 0.36, (v + 0.08) / 0.3);
      const blend = 1 - smoothstep(d, dv.outerR * 0.64, dv.outerR);
      // Open front: dunes curve smoothly around the BACK (v > 0) and SIDES (|u| > 0.36), never blocking the front!
      const openFront = smoothstep(v, -0.32, 0.14);
      const sideFlanks = smoothstep(Math.abs(u), 0.34, 0.54) * smoothstep(v, -0.58, -0.1);
      const amphitheater = Math.max(openFront, sideFlanks * 0.85);
      const ringD = Math.abs(panD - 1.62);
      // Smooth wind-swept Namib dunes (smooth sine-warped bell, zero jagged peaks).
      const swell = 0.72 + 0.28 * Math.sin(u * 5.2 + v * 3.4 + fbm2(u * 3, v * 3, 1, { seed: 133, octaves: 2 }) * 2.2);
      const duneH = Math.exp(-((ringD / 0.68) ** 2)) * 16.5 * swell * amphitheater * smoothstep(panD, 0.96, 1.38);
      const isPan = 1 - smoothstep(panD, 0.86, 1.06);
      best = { h: duneH, isPan, blend, panD };
    }
    return best;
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
   * Patch 9: TRUE smooth wind-sculpted Sahara sand dunes!
   * Uses a C∞ continuous skewed-sine waveform (gentle rounded windward backs and sleek curved
   * slip faces — zero discontinuous sawtooth cliffs, so dunes never look like spiky mountains).
   */
  const dunes = (x, z) => {
    const warp = fbm2(x, z, 78, { seed: 41, octaves: 2 }) * 2.6;
    const ph1 = (x * 0.6 + z * 0.8) / 11.5 + warp;
    // Skewed sine creates an asymmetric smooth dune crest (gentle ramp -> smooth slip face).
    const w1 = 0.5 + 0.5 * Math.sin(ph1 + 0.58 * Math.sin(ph1));
    const ph2 = (x * -0.42 + z * 0.91) / 16.5 + warp * 0.65;
    const w2 = 0.5 + 0.5 * Math.sin(ph2 + 0.45 * Math.sin(ph2));
    const amp = 0.52 + 0.48 * fbm2(x, z, 68, { seed: 43, octaves: 2 });
    return (w1 * 0.68 + w2 * 0.32) ** 1.15 * amp;
  };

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
      // Patch 9: Smooth Sahara Erg (o < 200) transitioning into a HUGE open Serengeti Savanna
      // plain (o = 195..375) with scattered granite kopjes leading up to distant Mount Kilimanjaro!
      const savanna = smoothstep(p.o, ZONES.deepBack - 8, ZONES.horizon + 58);
      const duneMask = (1 - savanna * 0.92) * smoothstep(p.o, ZONES.deepBack - 45, ZONES.deepBack + 12);
      const dune = dunes(p.x, p.z) * (9 + 6 * fbm2(p.x, p.z, 120, { seed: 3 })) * duneMask;
      // Gentle Serengeti grass undulations + occasional granite kopje rock outcrops.
      const kopjeMask = smoothstep(fbm2(p.x, p.z, 34, { seed: 117, octaves: 3 }), 0.66, 0.74) * savanna * (1 - p.far * 0.7);
      const plain = 1.4 + 2.4 * fbm2(p.x, p.z, 72, { seed: 109, octaves: 2 }) + kopjeMask * 5.5;
      const mesaSide = smoothstep(0.32 - p.f, -0.1, 0.22);
      const mesaMask = smoothstep(fbm2(p.x, p.z, 62, { seed: 4, octaves: 3 }), 0.62, 0.66) * mesaSide;
      const mesa = mesaMask * (18 + fbm2(p.x, p.z, 24, { seed: 5 }) * 5) * p.far;
      return { h: p.ramp * lerp(1.2 + dune, plain, savanna * 0.85) + mesa, mesa: mesaMask * p.far, dune, savanna, kopje: kopjeMask };
    },
    asia(p) {
      // Patch 9: Lush terraced emerald valleys & tall steep Guilin limestone karst spires
      // (36–58u tall across o = 115..335!) leaving generous valley space before far-back Mt. Fuji.
      const t = fbm2(p.x, p.z, 42, { seed: 6, octaves: 3 }) * 7;
      const terraces = (Math.floor(t) + smoothstep(t - Math.floor(t), 0.78, 1)) / 7;
      const karstFlank = 1 - smoothstep(p.f, 0.5, 0.8);
      const karstBand = smoothstep(p.o, ZONES.deepBack - 35, ZONES.horizon + 20) * (1 - smoothstep(p.o, ZONES.horizon + 145, ZONES.horizon + 235));
      const karstRaw = smoothstep(fbm2(p.x, p.z, 25, { seed: 7, octaves: 4 }), 0.45, 0.7);
      const karstTower = karstRaw ** 1.05 * (34 + 28 * fbm2(p.x, p.z, 78, { seed: 8, octaves: 2 })) * (0.32 + 0.68 * karstFlank) * karstBand;
      const high = p.far * 74 * range(p.x, p.z, 52, 61);
      return { h: p.ramp * (1.5 + terraces * 6.0 * (1 - p.far * 0.4)) + karstTower + high, terraces, karst: karstRaw * karstBand };
    },
    oceania(p) {
      // Patch 9: Red Outback plain with generous space round Uluru & Kata Tjuta on the left,
      // sweeping smoothly across golden sandy beach & turquoise coral reef lagoons into a vast
      // Pacific Ocean dotted with lush green volcanic islands & coral atolls.
      const sideBand = 1 - smoothstep(p.f, 0.34, 0.52);
      const depthBand = 1 - smoothstep(p.o, ZONES.horizon + 145, ZONES.horizon + 200);
      const outback = sideBand * depthBand;
      const ridge = outback * (2.0 + 6.5 * ridged(p.x, p.z, 48, { seed: 10, octaves: 3 })) * smoothstep(p.o, ZONES.horizon - 20, ZONES.horizon + 38);
      const oceanMask = 1 - outback;
      const islRaw = smoothstep(fbm2(p.x, p.z, 42, { seed: 9, octaves: 4 }), 0.59, 0.78);
      const islPeak = islRaw ** 1.2 * (12 + 16 * fbm2(p.x, p.z, 22, { seed: 29, octaves: 3 })) * oceanMask * smoothstep(p.o, ZONES.horizon - 10, ZONES.horizon + 58);
      const reefShelf = smoothstep(fbm2(p.x, p.z, 42, { seed: 9, octaves: 3 }), 0.5, 0.62) * oceanMask;
      return { h: p.ramp * lerp(-5.0, 1.45, outback) + ridge + islPeak, outback, reef: reefShelf };
    },
    southAmerica(p) {
      // Patch 9: Expansive unbroken emerald Amazon Basin with broad meandering Amazon River
      // winding all the way to the pushed-back snow-capped Andes Cordillera & Fitz Roy.
      const canopy = 2.2 + 2.2 * fbm2(p.x, p.z, 10, { seed: 11, octaves: 3 });
      const riverAngle = p.c + halfSide * 0.24 * Math.sin(p.o / 46 + 0.5) + 0.05 * Math.sin(p.o / 18);
      const d = Math.abs(wrapPi(p.phi - riverAngle)) * p.r;
      const river = 8.6 * Math.exp(-((d / (6.8 + p.o * 0.02)) ** 2)) * (1 - p.far * 0.85);
      const andes = (14 + 106 * range(p.x, p.z, 48, 12)) * smoothstep(p.o, ZONES.horizon + 125, ZONES.horizonOuter - 30);
      return { h: p.ramp * (canopy - river) + andes, river };
    },
    northAmerica(p) {
      // Patch 9: Red-rock canyon plateaus on the left flank transitioning smoothly into spruce/fir
      // mountain foothills and the towering Rockies around permanent Lake Louise & Victoria Glacier.
      const t = fbm2(p.x, p.z, 44, { seed: 13, octaves: 3 }) * 4;
      const steps = (Math.floor(t) + smoothstep(t - Math.floor(t), 0.72, 1)) / 4;
      const mesaFlank = 1 - smoothstep(p.f, 0.36, 0.64);
      const plateaus = steps * 9.5 * mesaFlank * smoothstep(p.o, ZONES.deepBack - 20, ZONES.horizon + 35) * (1 - p.far);
      const mountains = (12 + 92 * range(p.x, p.z, 52, 14)) * smoothstep(p.o, ZONES.horizon + 105, ZONES.horizonOuter - 35);
      return { h: p.ramp * 1.5 + plateaus + mountains, plateau: mesaFlank * (1 - p.far) };
    },
    europe(p) {
      const hills = p.ramp * (1.6 + 6.5 * fbm2(p.x, p.z, 52, { seed: 15, octaves: 3 }));
      let hill = 0;
      for (const t of towns) hill += TOWN_HILL * Math.exp(-(((p.x - t.x) ** 2 + (p.z - t.z) ** 2) / 26 ** 2));
      const alps = smoothstep(p.o, ZONES.horizon + 115, ZONES.horizonOuter - 35) * (12 + 102 * range(p.x, p.z, 42, 16));
      return { h: hills + hill + alps, fields: fbm2(p.x, p.z, 19, { seed: 17, octaves: 2 }) };
    },
  };

  const point = { x: 0, z: 0, o: 0, r: 0, phi: 0, f: 0, c: 0, ramp: 0, far: 0 };
  function setPoint(x, z) {
    point.x = x;
    point.z = z;
    point.o = outsideBoard(layout, x, z);
    point.r = Math.hypot(x, z);
    point.phi = angleOf(x, z);
    point.ramp = smoothstep(point.o, ZONES.deepBack - 10, ZONES.horizon + 44);
    point.far = smoothstep(point.o, ZONES.horizon + 120, ZONES.horizonOuter - 30);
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

  /** South America meandering Amazon river carving behind the Hero Stage (o = 66..ZONES.deepBack). */
  const amazonSides = zones.map((z, k) => (z === 'southAmerica' ? k : -1)).filter((k) => k >= 0);
  const amazonRiverDepth = (x, z, o) => {
    if (!amazonSides.length || o < 64 || o > ZONES.deepBack + 28) return 0;
    const phi = angleOf(x, z);
    const r = Math.hypot(x, z);
    const sw = sideWeights(phi);
    let best = 0;
    for (const k of amazonSides) {
      if (sw[k] < 0.05) continue;
      const riverAngle = centres[k] + halfSide * 0.24 * Math.sin(o / 46 + 0.5) + 0.05 * Math.sin(o / 18);
      const d = Math.abs(wrapPi(phi - riverAngle)) * r;
      const w = 6.2 + o * 0.018;
      const fadeIn = smoothstep(o, 64, 86);
      const depth = 3.5 * Math.exp(-((d / w) ** 2)) * fadeIn * sw[k];
      if (depth > best) best = depth;
    }
    return best;
  };

  /** Oceania foreground-midground turquoise coastal bay on its ocean flank (o = 95..ZONES.deepBack). */
  const oceaniaSides = zones.map((z, k) => (z === 'oceania' ? k : -1)).filter((k) => k >= 0);
  const nearOceaniaLagoon = (x, z, o) => {
    if (!oceaniaSides.length || o < 86 || o > ZONES.deepBack + 28) return 0;
    const phi = angleOf(x, z);
    const sw = sideWeights(phi);
    let best = 0;
    for (const k of oceaniaSides) {
      if (sw[k] < 0.08) continue;
      const f = 0.5 + (wrapPi(phi - centres[k]) * order) / (2 * halfSide);
      const coast = smoothstep(f, 0.44, 0.62) * smoothstep(o, 88, 128);
      const depth = coast * 2.6 * sw[k];
      if (depth > best) best = depth;
    }
    return best;
  };

  /** Africa sides get smooth wind-sculpted Sahara sand dunes starting gently past the Hero Stage flanks. */
  const duneSides = zones.map((z, k) => (z === 'africa' ? k : -1)).filter((k) => k >= 0);
  const duneWeight = (phi) => {
    const w = sideWeights(phi);
    let sum = 0;
    for (const k of duneSides) sum += w[k];
    return sum;
  };

  /** Asia sides get tall steep Guilin karst towers starting past o = 96. */
  const asiaSides = zones.map((z, k) => (z === 'asia' ? k : -1)).filter((k) => k >= 0);
  const nearKarst = (x, z, o) => {
    if (!asiaSides.length || o < 94 || o > ZONES.deepBack + 22) return 0;
    const phi = angleOf(x, z);
    const sw = sideWeights(phi);
    let best = 0;
    for (const k of asiaSides) {
      if (sw[k] < 0.08) continue;
      const f = 0.5 + (wrapPi(phi - centres[k]) * order) / (2 * halfSide);
      const flank = 1 - smoothstep(f, 0.5, 0.8);
      const fade = smoothstep(o, 94, 145);
      const raw = smoothstep(fbm2(x, z, 24, { seed: 7, octaves: 4 }), 0.46, 0.72);
      const h = raw ** 1.05 * (28 + 24 * fbm2(x, z, 75, { seed: 8 })) * (0.32 + 0.68 * flank) * fade * sw[k];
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
   * Strictly flat (0) across Zones 1–2 (o < 24) so corners, airports, and special props NEVER sink.
   */
  function rawGround(x, z) {
    const o = outsideBoard(layout, x, z);
    if (o < 0) return 0;
    const fgBlend = smoothstep(o, 22, 34);
    const fine = fgBlend * (noise2(x / 3.1, z / 3.1, 21) - 0.5) * 0.05;
    const relief = smoothstep(o, 32, 60) * (fbm2(x, z, 18, { seed: 24, octaves: 2 }) - 0.45) * 0.6;
    let roll = relief + smoothstep(o, 76, 150) * (fbm2(x, z, 36, { seed: 22, octaves: 3 }) * 2.4 - 0.3);

    // Patch 9: Smooth wind-sculpted Sahara Erg sand dunes across o = 62..195 (soft undulating sand waves, zero edgy peaks!).
    if (duneSides.length && o > 56) {
      const nearErg = smoothstep(o, 62, 102) * (1 - smoothstep(o, 175, 220));
      if (nearErg > 0) {
        const dw = duneWeight(angleOf(x, z));
        if (dw > 0) roll += dw * nearErg * dunes(x, z) * (6.8 + 5.8 * fbm2(x, z, 88, { seed: 44, octaves: 2 }));
      }
    }

    // Permanent open-front Namib / Deadvlei clay pan & smooth terracotta-orange dunes on Africa's flank.
    const dv = deadvleis.length && o > 72 && o < 208 ? sampleDeadvlei(x, z) : null;
    if (dv) {
      const targetH = dv.isPan > 0.5 ? 0.25 : dv.h;
      roll = lerp(roll, targetH, dv.blend);
    }

    // Near Guilin karst towers on Asia's flank.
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

  /** Ground colour at (x, z, y, slope) with rich continent-coherent midgrounds starting from o = 28. */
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

    // Patch 9: Rich midground colouring from o = 28 outward so foreground/midground is never bare flat green!
    if (o > 26) {
      const midFade = smoothstep(o, 28, 56);
      for (let k = 0; k < sides; k += 1) {
        if (sw[k] < 0.04) continue;
        const zone = zones[k];
        const f = 0.5 + (wrapPi(phi - centres[k]) * order) / (2 * halfSide);
        if (zone === 'europe') {
          // Patchwork European meadows & crisp hedgerow field boundaries starting right in the midground.
          const fld = fbm2(x, z, 19, { seed: 17, octaves: 2 });
          tmp2.copy(fld < 0.41 ? PALETTE.fieldA : fld < 0.58 ? PALETTE.fieldB : PALETTE.fieldC);
          if (Math.abs(fld - 0.41) < 0.016 || Math.abs(fld - 0.58) < 0.016) tmp2.copy(PALETTE.hedgerow);
          near.lerp(tmp2, sw[k] * midFade * 0.78);
        } else if (zone === 'northAmerica') {
          // Warm red-rock canyon soil on the left transitioning into rich northern spruce forest floor.
          const redSide = 1 - smoothstep(f, 0.28, 0.58);
          tmp2.copy(PALETTE.pineForest).lerp(PALETTE.fieldA, 0.35);
          tmp2.lerp(PALETTE.redSoil, redSide * 0.78);
          near.lerp(tmp2, sw[k] * midFade * 0.74);
        } else if (zone === 'asia') {
          // Terraced emerald paddy bands right through the valley leading to the Guilin karsts.
          const tt = fbm2(x, z, 32, { seed: 6, octaves: 3 }) * 7;
          tmp2.copy(tt - Math.floor(tt) > 0.5 ? PALETTE.terrace : PALETTE.terraceLight);
          near.lerp(tmp2, sw[k] * midFade * 0.72);
        } else if (zone === 'oceania') {
          // Red Outback earth on the left curving smoothly into golden coastal beach & turquoise lagoon.
          const outbackSide = 1 - smoothstep(f, 0.34, 0.54);
          tmp2.copy(PALETTE.beach).lerp(PALETTE.outbackLight, outbackSide);
          if (outbackSide < 0.4 && o > 74) tmp2.lerp(PALETTE.reef, smoothstep(o, 76, 118) * (1 - outbackSide) * 0.75);
          near.lerp(tmp2, sw[k] * midFade * 0.85);
        } else if (zone === 'southAmerica') {
          // Deep lush emerald Amazon rainforest floor right behind the Hero Stage.
          tmp2.copy(noise2(x / 3.2, z / 3.2, 40) > 0.5 ? PALETTE.canopy : PALETTE.canopyLight);
          near.lerp(tmp2, sw[k] * midFade * 0.78);
        }
      }
    }

    // Smooth Sahara sand dune shading (warm sunlit golden crests vs gentle amber slip faces).
    if (duneSides.length && o > 46) {
      const dw = duneWeight(phi) * smoothstep(o, 48, 84) * (1 - smoothstep(o, 180, 224));
      if (dw > 0) {
        tmp2.copy(PALETTE.sandLight).lerp(PALETTE.sandDark, smoothstep(slope, 0.1, 0.42));
        near.lerp(tmp2, dw);
      }
    }

    // Permanent open-front Namib / Deadvlei white clay pan & smooth terracotta-orange dunes.
    const dv = deadvleis.length && o > 72 && o < 208 ? sampleDeadvlei(x, z) : null;
    if (dv && dv.blend > 0.01) {
      if (dv.isPan > 0.25) {
        const crack = smoothstep(fbm2(x, z, 3.2, { seed: 137, octaves: 2 }), 0.54, 0.72);
        tmp2.copy(PALETTE.clayPan).lerp(PALETTE.clayCrack, crack * 0.58);
        near.lerp(tmp2, dv.blend * dv.isPan);
      } else {
        tmp2.copy(PALETTE.namibLight).lerp(PALETTE.namibDark, smoothstep(slope, 0.14, 0.48));
        near.lerp(tmp2, dv.blend * 0.92);
      }
    }

    // Near Guilin karst rock & emerald cap shading on Asia.
    if (asiaSides.length && o > 94 && o < ZONES.deepBack + 22 && y > 3.5) {
      const kh = nearKarst(x, z, o);
      if (kh > 1.5) {
        tmp2.copy(PALETTE.karstGreen).lerp(PALETTE.karst, smoothstep(slope, 0.4, 0.74));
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
    if (y < WATER_LEVEL + 0.65 && o > 60) {
      if (y < WATER_LEVEL) target.lerp(PALETTE.seabed, 0.84);
      else target.lerp(o > ZONES.deepBack - 20 ? PALETTE.beach : PALETTE.riverbank, 0.74);
    }
    return target;

    function farColor(l, h, s, c) {
      switch (l.zone) {
        case 'africa': {
          c.copy(PALETTE.sandLight).lerp(PALETTE.sandDark, smoothstep(s, 0.1, 0.42));
          if (l.savanna > 0.05) {
            tmp2.copy(PALETTE.savanna).lerp(PALETTE.savannaGreen, fbm2(x, z, 34, { seed: 112, octaves: 2 }) * 0.55);
            c.lerp(tmp2, smoothstep(l.savanna, 0.08, 0.65));
          }
          if (l.kopje > 0.05) c.lerp(PALETTE.kopje, smoothstep(l.kopje, 0.1, 0.65) * 0.85);
          if (l.mesa > 0.05) c.lerp(Math.sin(h * 2.6) > 0.2 ? PALETTE.mesaBand : PALETTE.mesa, smoothstep(l.mesa, 0.05, 0.6));
          break;
        }
        case 'asia':
          c.copy(l.terraces * 7 - Math.floor(l.terraces * 7) > 0.5 ? PALETTE.terrace : PALETTE.terraceLight);
          c.lerp(PALETTE.karstGreen, smoothstep(h, 4.5, 12));
          c.lerp(PALETTE.karst, smoothstep(s, 0.42, 0.74));
          break;
        case 'oceania':
          c.copy(PALETTE.island).lerp(PALETTE.outback, l.outback);
          c.lerp(PALETTE.outbackRock, l.outback * smoothstep(s, 0.28, 0.58));
          if (l.outback < 0.42 && h < WATER_LEVEL + 1.1 && l.reef > 0.04) c.lerp(PALETTE.reef, l.reef * 0.78);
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
          c.copy(f < 0.41 ? PALETTE.fieldA : f < 0.58 ? PALETTE.fieldB : PALETTE.fieldC);
          if (Math.abs(f - 0.41) < 0.016 || Math.abs(f - 0.58) < 0.016) c.copy(PALETTE.hedgerow);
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

  return { groundAt, flatten, setSites, colorAt, wedgeAt, iconWeight, towns, deadvleis, zones, icons, waterLevel: WATER_LEVEL };
}

export function biomeOf(tile, board) {
  if (tile?.kind === 'attraction' && tile.biome) return tile.biome;
  const zone = tile?.zone || board?.sideZones?.[tile?.side] || 'europe';
  return `zone_${zone}`;
}
