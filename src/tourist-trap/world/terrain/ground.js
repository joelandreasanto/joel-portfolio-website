/* ============================================================================
   TOURIST TRAP — THE OUTER TERRAIN (Patch 8)
   One continuous height & colour function from the board edge out to the
   expanded 450-unit 360° continent horizon:

   • Zones 1–2 (o < 28): strictly flat & level around the entire board, all
     corners, airports and special props (fixes the old Africa border mound
     that swallowed corner buildings!).
   • Zone 3–4 (expanded scenic depth):
       Africa / MENA   Sweeping sculpted Sahara star-dunes (o = 84..205) + a
                       permanent Namib / Deadvlei cracked white clay pan ringed
                       by burnt-orange dunes on the left flank -> rolling golden
                       Serengeti savanna (o = 195..295) -> Mount Kilimanjaro.
       Asia            Prominent Guilin emerald karst mountains across the left
                       & midground (o = 105..285) -> terraced valleys -> Mt. Fuji.
       Oceania         Compact red Outback with generous breathing room around
                       Uluru & Kata Tjuta -> golden beach & turquoise coral reef
                       -> vast Pacific Ocean studded with tropical volcanic islands.
       South America   Dense Amazon rainforest with a broad meandering river
                       (o = 84..310) -> craggy snow-capped Andes & Fitz Roy.
       North America   Stepped red-rock canyons & northern pine forests ->
                       Rockies & Yosemite Half Dome / El Capitan.
       Europe          Rolling patchwork countryside, walled hilltop town,
                       Alpine woods -> jagged Alps & high-res Matterhorn.
   • High-resolution peak silhouettes for the 6 permanent continent horizon
     anchors are rendered as dedicated 120×120 local meshes in
     terrain/horizonPeaks.js and seated seamlessly onto this ground.
   ============================================================================ */

import * as THREE from 'three';
import { BOARD_APOTHEM, REGION_SIDE_FALLBACK, ZONES, angleOf, outsideBoard, wedgeOffsets, wrapPi } from '../layout.js';
import { fbm2, lerp, noise2, ridged, smoothstep } from './noise.js';
import { CONTINENT_HORIZON_ICONS } from './wonderIds.js';

/** Height of the shared water ring (ocean, Amazon river, coastal reefs). */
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
  zone_africa: '#d2ae72',
  zone_asia: '#86a062',
  zone_oceania: '#8ea45a',
  zone_southAmerica: '#4f7f3e',
  zone_northAmerica: '#7b935e',
  zone_europe: '#8daa69',
};

const C = (hex) => new THREE.Color(hex);
const PALETTE = {
  sand: C('#ddb678'),
  sandLight: C('#e9c990'),
  sandDark: C('#b88b50'),
  namib: C('#cf6832'),
  namibDark: C('#96421f'),
  clayPan: C('#ece4d0'),
  clayCrack: C('#d5cab2'),
  savanna: C('#bca65c'),
  savannaGreen: C('#849648'),
  mesa: C('#a8643c'),
  mesaBand: C('#c98a55'),
  terrace: C('#6b9849'),
  terraceLight: C('#91b362'),
  karst: C('#738070'),
  karstGreen: C('#3f6e3a'),
  seabed: C('#1f5666'),
  reef: C('#3db4b0'),
  beach: C('#e7d8ae'),
  island: C('#3d7f38'),
  outback: C('#b8542d'),
  outbackRock: C('#8a3c20'),
  canopy: C('#255324'),
  canopyLight: C('#3b7633'),
  riverbank: C('#756e48'),
  andes: C('#69645b'),
  andesDark: C('#4b4742'),
  redRock: C('#b45a33'),
  redRockBand: C('#d28252'),
  pineForest: C('#2b4a2f'),
  rock: C('#686660'),
  fieldA: C('#7ca450'),
  fieldB: C('#92ac5b'),
  fieldC: C('#a8a764'),
  hedgerow: C('#527a3a'),
  snow: C('#eff3f7'),
};

/** Snow lines for background mountain ranges. */
const SNOW_LINE = { africa: 999, asia: 54, oceania: 999, southAmerica: 56, northAmerica: 48, europe: 42 };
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
    return c.lerp(mix, 0.3);
  });

  /** Hilltop towns on the European horizon (one per Europe side). */
  const towns = [];
  zones.forEach((zone, k) => {
    if (zone !== 'europe') return;
    const a = centres[k] + order * halfSide * 0.24;
    const r = BOARD_APOTHEM + ZONES.horizon + 58;
    towns.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, angle: a });
  });

  /** Permanent Namib / Deadvlei red-dune & white clay-pan pockets on Africa's left flank. */
  const deadvleis = [];
  zones.forEach((zone, k) => {
    if (zone !== 'africa') return;
    const a = centres[k] - order * halfSide * 0.56;
    const r = BOARD_APOTHEM + 150;
    deadvleis.push({
      side: k,
      x: Math.sin(a) * r,
      z: Math.cos(a) * r,
      angle: a,
      ca: Math.cos(a),
      sa: Math.sin(a),
      panR: 15,
      outerR: 48,
    });
  });

  /** Permanent continent horizon icons (metadata used both by terrain bed & high-res horizonPeaks.js). */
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

  /** Footprint weight (0..1) of any permanent horizon peak so background ridges yield cleanly beneath it. */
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

  /** Evaluates the permanent Deadvlei clay-pan + ringing Namib red star-dunes on Africa's flank. */
  function sampleDeadvlei(x, z) {
    let best = null;
    for (const dv of deadvleis) {
      const dx = x - dv.x;
      const dz = z - dv.z;
      const d = Math.hypot(dx, dz);
      if (d > dv.outerR) continue;
      const u = (dx * dv.ca - dz * dv.sa) / dv.outerR;
      const v = (dx * dv.sa + dz * dv.ca) / dv.outerR;
      const panD = Math.hypot(u / 0.31, v / 0.27);
      const blend = 1 - smoothstep(d, dv.outerR * 0.62, dv.outerR);
      // Towering crescent & star dunes ringing the flat white clay pan.
      const ringD = Math.abs(panD - 1.65);
      const ridgeVar = 0.65 + 0.55 * ridged(u * 4.5, v * 4.5, 1, { seed: 133, octaves: 3 });
      const duneH = Math.exp(-((ringD / 0.78) ** 2)) * 17.5 * ridgeVar * smoothstep(panD, 0.96, 1.32);
      const isPan = 1 - smoothstep(panD, 0.88, 1.06);
      best = { h: duneH, isPan, blend, panD };
    }
    return best;
  }

  /**
   * High-detail mountain cordillera: broad massifs carrying sharp multi-octave ridged crests
   * and crisp secondary arêtes/couloirs. Returns 0 … ~1.1.
   */
  const range = (x, z, scale, seed) => {
    const mask = smoothstep(fbm2(x, z, scale * 2.5, { seed: seed + 3, octaves: 3 }), 0.28, 0.6);
    const crest = ridged(x, z, scale, { seed, octaves: 6 }) ** 1.32;
    const arete = ridged(x, z, scale * 0.32, { seed: seed + 9, octaves: 4 });
    const crag = ridged(x, z, scale * 0.14, { seed: seed + 19, octaves: 3 });
    return mask * (0.22 + 0.78 * crest) * (0.86 + 0.18 * arete + 0.08 * crag) + (1 - mask) * 0.12 * crest;
  };

  /**
   * Real Saharan transverse & star sand dunes: asymmetric windward ramp + sharp slip face,
   * meandering crestlines, cross-rippled amplitudes. Returns 0 … 1.
   */
  const dunes = (x, z) => {
    const warp = fbm2(x, z, 65, { seed: 41, octaves: 3 }) * 3.4;
    const t1 = (x * 0.62 + z * 0.78) / 22 + warp;
    const f1 = t1 - Math.floor(t1);
    const prof1 = f1 < 0.76 ? (f1 / 0.76) ** 1.55 : ((1 - f1) / 0.24) ** 1.1;
    // Secondary star-dune arm crossing at an oblique angle for sculpted 3D ridges.
    const t2 = (x * -0.45 + z * 0.89) / 31 + warp * 0.6;
    const f2 = t2 - Math.floor(t2);
    const prof2 = f2 < 0.72 ? (f2 / 0.72) ** 1.6 : ((1 - f2) / 0.28) ** 1.15;
    const amp = 0.45 + 0.55 * fbm2(x, z, 52, { seed: 43, octaves: 3 });
    return Math.max(prof1, prof2 * 0.72) * amp;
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

  /* ---- continent landscapes: height (above the near ground) per side ---- */
  const LAND = {
    africa(p) {
      // Patch 8: Sweeping Sahara star-dunes across o = 152..225 transitioning cleanly into a broad
      // golden Serengeti savanna (o = 210..330) with distant desert mesas on the flank before Kilimanjaro.
      const savanna = smoothstep(p.o, ZONES.horizon + 24, ZONES.horizon + 95);
      const duneMask = (1 - savanna * 0.85) * smoothstep(p.o, ZONES.deepBack, ZONES.horizon + 15);
      const dune = dunes(p.x, p.z) * (12 + 8 * fbm2(p.x, p.z, 110, { seed: 3 })) * duneMask;
      const plain = 1.6 + 2.8 * fbm2(p.x, p.z, 62, { seed: 109, octaves: 3 });
      const mesaSide = smoothstep(0.38 - p.f, -0.12, 0.22);
      const mesaMask = smoothstep(fbm2(p.x, p.z, 55, { seed: 4, octaves: 3 }), 0.61, 0.65) * mesaSide;
      const mesa = mesaMask * (18 + fbm2(p.x, p.z, 22, { seed: 5 }) * 5) * p.far;
      return { h: p.ramp * lerp(1.6 + dune, plain, savanna * 0.8) + mesa, mesa: mesaMask * p.far, dune, savanna };
    },
    asia(p) {
      // Patch 8: Dramatic Guilin-style emerald karst towers prominent across the left & midground
      // (o = 115..295) with terraced rice valleys below, opening cleanly to Mt. Fuji further back.
      const t = fbm2(p.x, p.z, 40, { seed: 6, octaves: 3 }) * 7;
      const terraces = (Math.floor(t) + smoothstep(t - Math.floor(t), 0.8, 1)) / 7;
      const karstFlank = 1 - smoothstep(p.f, 0.48, 0.78);
      const karstBand = smoothstep(p.o, ZONES.deepBack - 16, ZONES.horizon + 38) * (1 - smoothstep(p.o, ZONES.horizon + 125, ZONES.horizon + 195));
      const karstRaw = smoothstep(fbm2(p.x, p.z, 23, { seed: 7, octaves: 4 }), 0.45, 0.72);
      const karstTower = karstRaw ** 1.15 * (24 + 26 * fbm2(p.x, p.z, 75, { seed: 8, octaves: 2 })) * (0.35 + 0.65 * karstFlank) * karstBand;
      const high = p.far * 68 * range(p.x, p.z, 48, 61);
      return { h: p.ramp * (1.6 + terraces * 6.5 * (1 - p.far * 0.35)) + karstTower + high, terraces, karst: karstRaw * karstBand };
    },
    oceania(p) {
      // Patch 8: Compact red Outback with generous breathing space round Uluru & Kata Tjuta,
      // sloping smoothly across golden beach & turquoise coral reef into vast Pacific Ocean
      // dotted with lush green volcanic islands & coral atolls.
      const sideBand = 1 - smoothstep(p.f, 0.3, 0.5);
      const depthBand = 1 - smoothstep(p.o, ZONES.horizon + 115, ZONES.horizon + 162);
      const outback = sideBand * depthBand;
      const ridge = outback * (2.2 + 6.5 * ridged(p.x, p.z, 46, { seed: 10, octaves: 3 })) * smoothstep(p.o, ZONES.horizon - 8, ZONES.horizon + 35);
      const oceanMask = 1 - outback;
      const islRaw = smoothstep(fbm2(p.x, p.z, 38, { seed: 9, octaves: 4 }), 0.59, 0.78);
      const islPeak = islRaw ** 1.2 * (10 + 15 * fbm2(p.x, p.z, 20, { seed: 29, octaves: 3 })) * oceanMask * smoothstep(p.o, ZONES.horizon + 6, ZONES.horizon + 52);
      const reefShelf = smoothstep(fbm2(p.x, p.z, 38, { seed: 9, octaves: 3 }), 0.52, 0.62) * oceanMask;
      return { h: p.ramp * lerp(-5.0, 1.45, outback) + ridge + islPeak, outback, reef: reefShelf };
    },
    southAmerica(p) {
      // Patch 8: Vast lush Amazon Basin with broad meandering river running all the way out to
      // the pushed-back, sharply sculpted snowy Andes Cordillera & Fitz Roy.
      const canopy = 2.4 + 2.4 * fbm2(p.x, p.z, 9, { seed: 11, octaves: 3 });
      const riverAngle = p.c + halfSide * 0.26 * Math.sin(p.o / 42 + 0.5) + 0.055 * Math.sin(p.o / 16);
      const d = Math.abs(wrapPi(p.phi - riverAngle)) * p.r;
      const river = 8.4 * Math.exp(-((d / (6.2 + p.o * 0.02)) ** 2)) * (1 - p.far * 0.85);
      const andes = (12 + 94 * range(p.x, p.z, 44, 12)) * smoothstep(p.o, ZONES.horizon + 95, ZONES.horizonOuter - 25);
      return { h: p.ramp * (canopy - river) + andes, river };
    },
    northAmerica(p) {
      const t = fbm2(p.x, p.z, 42, { seed: 13, octaves: 3 }) * 4;
      const steps = (Math.floor(t) + smoothstep(t - Math.floor(t), 0.72, 1)) / 4;
      const mesaFlank = 1 - smoothstep(p.f, 0.42, 0.7);
      const plateaus = steps * 9 * mesaFlank * smoothstep(p.o, ZONES.horizon - 6, ZONES.horizon + 45) * (1 - p.far);
      const mountains = (10 + 78 * range(p.x, p.z, 48, 14)) * smoothstep(p.o, ZONES.horizon + 85, ZONES.horizonOuter - 30);
      return { h: p.ramp * 1.6 + plateaus + mountains, plateau: mesaFlank * (1 - p.far) };
    },
    europe(p) {
      const hills = p.ramp * (1.6 + 6 * fbm2(p.x, p.z, 48, { seed: 15, octaves: 3 }));
      let hill = 0;
      for (const t of towns) hill += TOWN_HILL * Math.exp(-(((p.x - t.x) ** 2 + (p.z - t.z) ** 2) / 24 ** 2));
      const alps = smoothstep(p.o, ZONES.horizon + 88, ZONES.horizonOuter - 30) * (10 + 88 * range(p.x, p.z, 38, 16));
      return { h: hills + hill + alps, fields: fbm2(p.x, p.z, 18, { seed: 17, octaves: 2 }) };
    },
  };

  const point = { x: 0, z: 0, o: 0, r: 0, phi: 0, f: 0, c: 0, ramp: 0, far: 0 };
  function setPoint(x, z) {
    point.x = x;
    point.z = z;
    point.o = outsideBoard(layout, x, z);
    point.r = Math.hypot(x, z);
    point.phi = angleOf(x, z);
    point.ramp = smoothstep(point.o, ZONES.deepBack, ZONES.horizon + 38);
    point.far = smoothstep(point.o, ZONES.horizon + 92, ZONES.horizonOuter - 28);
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

  /** South America meandering Amazon river carving behind the Hero Stage (o = 84..ZONES.deepBack). */
  const amazonSides = zones.map((z, k) => (z === 'southAmerica' ? k : -1)).filter((k) => k >= 0);
  const amazonRiverDepth = (x, z, o) => {
    if (!amazonSides.length || o < 84 || o > ZONES.deepBack + 24) return 0;
    const phi = angleOf(x, z);
    const r = Math.hypot(x, z);
    const sw = sideWeights(phi);
    let best = 0;
    for (const k of amazonSides) {
      if (sw[k] < 0.05) continue;
      const riverAngle = centres[k] + halfSide * 0.26 * Math.sin(o / 42 + 0.5) + 0.055 * Math.sin(o / 16);
      const d = Math.abs(wrapPi(phi - riverAngle)) * r;
      const w = 6.0 + o * 0.018;
      const fadeIn = smoothstep(o, 84, 102);
      const depth = 3.4 * Math.exp(-((d / w) ** 2)) * fadeIn * sw[k];
      if (depth > best) best = depth;
    }
    return best;
  };

  /** Africa sides get sweeping Sahara star-dunes starting safely behind the Hero Stage (o >= 84). */
  const duneSides = zones.map((z, k) => (z === 'africa' ? k : -1)).filter((k) => k >= 0);
  const duneWeight = (phi) => {
    const w = sideWeights(phi);
    let sum = 0;
    for (const k of duneSides) sum += w[k];
    return sum;
  };

  /** Asia sides get near-midground Guilin karst foothills starting past o = 104. */
  const asiaSides = zones.map((z, k) => (z === 'asia' ? k : -1)).filter((k) => k >= 0);
  const nearKarst = (x, z, o) => {
    if (!asiaSides.length || o < 104 || o > ZONES.deepBack + 18) return 0;
    const phi = angleOf(x, z);
    const sw = sideWeights(phi);
    let best = 0;
    for (const k of asiaSides) {
      if (sw[k] < 0.08) continue;
      const f = 0.5 + (wrapPi(phi - centres[k]) * order) / (2 * halfSide);
      const flank = 1 - smoothstep(f, 0.48, 0.78);
      const fade = smoothstep(o, 104, 146);
      const raw = smoothstep(fbm2(x, z, 22, { seed: 7, octaves: 4 }), 0.48, 0.74);
      const h = raw ** 1.15 * (18 + 18 * fbm2(x, z, 72, { seed: 8 })) * (0.35 + 0.65 * flank) * fade * sw[k];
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
      if (d > f.r * 1.65 + 4) continue;
      const k = 1 - smoothstep(d, f.r * 1.02, f.r * 1.65 + 4);
      if (k > w) {
        w = k;
        fh = f.h;
      }
    }
    return w > 0 ? lerp(h, fh, w) : h;
  }

  /**
   * Shared continuous terrain height:
   * Strictly flat (0) across Zones 1–2 (o < 28) so corners, airports, and special tiles NEVER
   * sink into raised ground; rolls into Sahara dunes, Deadvlei, Serengeti, Guilin karsts,
   * Amazon river, Pacific reefs, and pushed-back mountain cordilleras further out.
   */
  function rawGround(x, z) {
    const o = outsideBoard(layout, x, z);
    if (o < 0) return 0;
    // Keep foreground (corners, airports, special props) cleanly flat & level.
    const fgBlend = smoothstep(o, 22, 36);
    const fine = fgBlend * (noise2(x / 3.1, z / 3.1, 21) - 0.5) * 0.05;
    const relief = smoothstep(o, 34, 62) * (fbm2(x, z, 16, { seed: 24, octaves: 2 }) - 0.45) * 0.65;
    let roll = relief + smoothstep(o, 78, 138) * (fbm2(x, z, 32, { seed: 22, octaves: 3 }) * 2.8 - 0.35);

    // Patch 8: Sculpted Sahara Erg dunes start cleanly behind the Hero Stage (o >= 84), never at the board border!
    if (duneSides.length && o > 80) {
      const nearErg = smoothstep(o, 84, 118) * (1 - smoothstep(o, 185, 225));
      if (nearErg > 0) {
        const dw = duneWeight(angleOf(x, z));
        if (dw > 0) roll += dw * nearErg * dunes(x, z) * (9.5 + 8.5 * fbm2(x, z, 82, { seed: 44, octaves: 2 }));
      }
    }

    // Permanent Namib / Deadvlei clay pan & red star-dunes on Africa's flank.
    const dv = deadvleis.length && o > 96 && o < 215 ? sampleDeadvlei(x, z) : null;
    if (dv) {
      const targetH = dv.isPan > 0.5 ? 0.25 : dv.h;
      roll = lerp(roll, targetH, dv.blend);
    }

    // Near Guilin karst towers on Asia's flank.
    roll += nearKarst(x, z, o);

    // South America's meandering Amazon river behind the Hero Stage.
    const nearRiver = amazonRiverDepth(x, z, o);
    if (o < ZONES.deepBack) return fine + roll - nearRiver;

    const { out } = layers(x, z);
    let h = 0;
    for (const l of out) h += l.w * l.h;
    let total = fine + (roll - nearRiver) * (1 - point.ramp) + h;

    // Gently level the coarse polar mesh into a smooth foothill bed beneath each dedicated high-res peak mesh.
    if (icons.length) {
      const iw = iconWeight(x, z);
      if (iw > 0) {
        const bed = point.ramp * 1.6;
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

  /** Ground colour at (x, z, y, slope). */
  function colorAt(x, z, y, slope, target) {
    const o = Math.max(0, outsideBoard(layout, x, z));
    const sw = sideWeights(angleOf(x, z));
    near.setRGB(0, 0, 0);
    for (let k = 0; k < sides; k += 1) {
      if (sw[k] < 1e-3) continue;
      const t = sideTints[k] ?? sideTints[0];
      near.r += t.r * sw[k];
      near.g += t.g * sw[k];
      near.b += t.b * sw[k];
    }

    // Sculpted Sahara sand dune shading (sunlit crests vs warm shaded slip faces).
    if (duneSides.length && o > 72) {
      const dw = duneWeight(angleOf(x, z)) * smoothstep(o, 76, 108) * (1 - smoothstep(o, 188, 228));
      if (dw > 0) {
        tmp2.copy(PALETTE.sandLight).lerp(PALETTE.sandDark, smoothstep(slope, 0.14, 0.48));
        near.lerp(tmp2, dw);
      }
    }

    // Permanent Deadvlei white clay pan & burnt-orange Namib dunes.
    const dv = deadvleis.length && o > 96 && o < 215 ? sampleDeadvlei(x, z) : null;
    if (dv && dv.blend > 0.01) {
      if (dv.isPan > 0.25) {
        const crack = smoothstep(fbm2(x, z, 2.8, { seed: 137, octaves: 2 }), 0.56, 0.72);
        tmp2.copy(PALETTE.clayPan).lerp(PALETTE.clayCrack, crack * 0.6);
        near.lerp(tmp2, dv.blend * dv.isPan);
      } else {
        tmp2.copy(PALETTE.namib).lerp(PALETTE.namibDark, smoothstep(slope, 0.18, 0.55));
        near.lerp(tmp2, dv.blend * 0.9);
      }
    }

    // Near Guilin karst shading on Asia.
    if (asiaSides.length && o > 104 && o < ZONES.deepBack + 18 && y > 3.5) {
      const kh = nearKarst(x, z, o);
      if (kh > 1.5) {
        tmp2.copy(PALETTE.karstGreen).lerp(PALETTE.karst, smoothstep(slope, 0.42, 0.75));
        near.lerp(tmp2, smoothstep(kh, 1.5, 7));
      }
    }

    let best = 0;
    let bestTint = null;
    for (const pt of patches) {
      const d = Math.hypot(x - pt.x, z - pt.z);
      if (d > pt.r * 1.6) continue;
      const kk = 1 - smoothstep(d, pt.r * 0.85, pt.r * 1.6);
      if (kk > best) {
        best = kk;
        bestTint = pt.tint;
      }
    }
    if (bestTint) near.lerp(bestTint, best * 0.7);

    // Far continent palettes.
    const nearShare = 1 - smoothstep(o, ZONES.deepBack - 22, ZONES.horizon + 24);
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
    if (y < WATER_LEVEL + 0.6 && o > 82) {
      if (y < WATER_LEVEL) target.lerp(PALETTE.seabed, 0.84);
      else target.lerp(o > ZONES.deepBack ? PALETTE.beach : PALETTE.riverbank, 0.74);
    }
    return target;

    function farColor(l, h, s, c) {
      switch (l.zone) {
        case 'africa': {
          c.copy(PALETTE.sandLight).lerp(PALETTE.sandDark, smoothstep(s, 0.14, 0.46));
          if (l.savanna > 0.05) {
            tmp2.copy(PALETTE.savanna).lerp(PALETTE.savannaGreen, fbm2(x, z, 30, { seed: 112, octaves: 2 }) * 0.52);
            c.lerp(tmp2, smoothstep(l.savanna, 0.12, 0.72));
          }
          if (l.mesa > 0.05) c.lerp(Math.sin(h * 2.6) > 0.2 ? PALETTE.mesaBand : PALETTE.mesa, smoothstep(l.mesa, 0.05, 0.6));
          break;
        }
        case 'asia':
          c.copy(l.terraces * 7 - Math.floor(l.terraces * 7) > 0.5 ? PALETTE.terrace : PALETTE.terraceLight);
          c.lerp(PALETTE.karstGreen, smoothstep(h, 4.5, 11));
          c.lerp(PALETTE.karst, smoothstep(s, 0.44, 0.76));
          break;
        case 'oceania':
          c.copy(PALETTE.island).lerp(PALETTE.outback, l.outback);
          c.lerp(PALETTE.outbackRock, l.outback * smoothstep(s, 0.28, 0.58));
          if (l.outback < 0.4 && h < WATER_LEVEL + 1.0 && l.reef > 0.05) c.lerp(PALETTE.reef, l.reef * 0.72);
          break;
        case 'southAmerica':
          c.copy(noise2(x / 2.3, z / 2.3, 40) > 0.5 ? PALETTE.canopy : PALETTE.canopyLight);
          c.lerp(PALETTE.riverbank, smoothstep(l.river, 2.4, 5.2));
          c.lerp(PALETTE.andes, smoothstep(h, 10, 18));
          c.lerp(PALETTE.andesDark, smoothstep(s, 0.48, 0.78) * smoothstep(h, 16, 26) * 0.65);
          break;
        case 'northAmerica':
          c.copy(Math.sin(h * 2.4) > 0.3 ? PALETTE.redRockBand : PALETTE.redRock);
          tmp2.copy(PALETTE.pineForest).lerp(PALETTE.rock, smoothstep(h, 11, 18));
          c.lerp(tmp2, 1 - l.plateau);
          break;
        default: {
          const f = l.fields;
          c.copy(f < 0.4 ? PALETTE.fieldA : f < 0.6 ? PALETTE.fieldB : PALETTE.fieldC);
          if (Math.abs(f - 0.4) < 0.015 || Math.abs(f - 0.6) < 0.015) c.copy(PALETTE.hedgerow);
          c.lerp(PALETTE.rock, smoothstep(h, 12, 18));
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
