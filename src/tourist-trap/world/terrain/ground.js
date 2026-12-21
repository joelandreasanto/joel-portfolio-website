/* ============================================================================
   TOURIST TRAP — THE OUTER TERRAIN (Patch 3)
   One height function and one colour function for the whole outer world,
   from the board's edge to the 360° horizon:

   • Zones 1–2 (around the board, under the monuments): level ground with a
     whisper of relief, coloured by each tile's biome inside its own wedge
     and feathered into the neighbour's colour only at the wedge boundary,
     so the old pasted pads and rectangles are gone.
   • Zone 3: gentle rolling country under the natural wonders.
   • Zone 4: a continuous continent-matched horizon. Each board side has
     its own landscape, blended smoothly across the corners:
       Africa / MENA     rolling Sahara dunes and distant desert mesas
       Asia              terraced hills and misty layered karst peaks
       Oceania / Pacific red outback ridge giving way to open ocean and islands
       South America     Amazon canopy, a broad winding river, the misty Andes
       North America     red-rock plateaus rising into pine mountain ranges
       Europe            rolling patchwork hills, a walled hilltop town, the Alps
     Below WATER_LEVEL the shared water ring shows (biomes/biomeRing.js).

   Patch 4B:
   • Crisp biome transitions: each tile's biome fills its wedge as a clean
     pad with a narrow, sharp edge (no smeared blobs), bordered by a thin
     band of its side's open country; mottling is a whisper, and the ground
     beyond the monuments gains subtle relief.
   • Tier 3 horizon icons (wonderIds.js HORIZON_ICONS): Mt. Fuji rises in
     the Asian horizon behind its tile as a wide, graceful concave cone
     (about 31° at the summit, a long gentle skirt, a summit crater and a
     wandering snow line with fingers down the gullies); El Misti stands on
     the Andes horizon behind Arequipa.
   ============================================================================ */

import * as THREE from 'three';
import { BOARD_APOTHEM, REGION_SIDE_FALLBACK, ZONES, angleOf, outsideBoard, wedgeOffsets, wrapPi } from '../layout.js';
import { fbm2, lerp, noise2, ridged, smoothstep } from './noise.js';
import { HORIZON_ICONS } from './wonderIds.js';

/** Height of the shared water ring (ocean, river, lakes on the horizon). */
export const WATER_LEVEL = -0.55;
/** Angular blend across a board corner from one continent's horizon to the next (radians). */
const CORNER_BLEND = 0.2;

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
  zone_africa: '#c9a771',
  zone_asia: '#86a062',
  zone_oceania: '#8ea45a',
  zone_southAmerica: '#5c8a46',
  zone_northAmerica: '#7b935e',
  zone_europe: '#8daa69',
};

const C = (hex) => new THREE.Color(hex);
const PALETTE = {
  sand: C('#d9b276'),
  sandDark: C('#c0965c'),
  mesa: C('#a8643c'),
  mesaBand: C('#c98a55'),
  terrace: C('#6f9a4e'),
  terraceLight: C('#93b465'),
  karst: C('#7a8576'),
  karstGreen: C('#4f7d47'),
  seabed: C('#2c5a63'),
  beach: C('#e2d2a6'),
  island: C('#4c8a43'),
  outback: C('#b4532c'),
  outbackRock: C('#8a3c20'),
  canopy: C('#2b5a2a'),
  canopyLight: C('#3f7a36'),
  riverbank: C('#6f6a45'),
  andes: C('#6e695f'),
  redRock: C('#b45a33'),
  redRockBand: C('#d28252'),
  pineForest: C('#2e4d32'),
  rock: C('#6a6862'),
  fieldA: C('#7da552'),
  fieldB: C('#93ad5c'),
  fieldC: C('#a9a865'),
  hedgerow: C('#557d3c'),
  snow: C('#eef2f5'),
};

/** Patch 4B: the horizon icons' slopes. */
const ICON = { forest: C('#3d5a36'), ash: C('#6e6460'), scree: C('#5d5a66'), snow: C('#f3f6fa') };

/** Patch 5A: snow lines at the world scale (the ranges now stand 40–90 units tall). */
const SNOW_LINE = { africa: 999, asia: 46, oceania: 999, southAmerica: 52, northAmerica: 44, europe: 38 };
/** Height of the hill the European walled town stands on. */
export const TOWN_HILL = 8;

/**
 * @param {object} board engine board (sideZones, tiles)
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 */
export function createTerrain(board, layout) {
  const sides = layout.sides;
  const zones = board.sideZones?.length === sides ? board.sideZones : REGION_SIDE_FALLBACK.slice(0, sides);
  const centres = layout.normals.map((n) => angleOf(n.x, n.z));
  const halfSide = Math.PI / sides;
  // Board order runs one way round: f = 0 at a side's first corner, 1 at its last.
  const order = layout.tiles[0]?.site.wedge.dir ?? 1;
  const tiles = layout.tiles;
  const tints = tiles.map((t) => C(BIOME_TINTS[biomeOf(board.tiles[t.index], board)] || BIOME_TINTS.zone_europe));
  // Each side's open-country colour: its continent's default, a little of its tiles' biomes mixed in.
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
    return c.lerp(mix, 0.35);
  });

  /** Hilltop towns on the European horizon (one per Europe side). */
  const towns = [];
  zones.forEach((zone, k) => {
    if (zone !== 'europe') return;
    const a = centres[k] + order * halfSide * 0.18;
    const r = BOARD_APOTHEM + ZONES.horizon + 48;
    towns.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, angle: a });
  });

  /** Patch 4B: the Tier 3 horizon icons, on the ray behind their tiles. */
  const icons = [];
  tiles.forEach((t) => {
    const spec = HORIZON_ICONS[board.tiles[t.index]?.landmarkId];
    if (!spec) return;
    const a = t.site.wedge.mid;
    const r = t.site.edge + ZONES.horizon + spec.at;
    const H = (Math.tan((spec.steep * Math.PI) / 180) * spec.b) / spec.p;
    icons.push({ ...spec, x: Math.sin(a) * r, z: Math.cos(a) * r, H, index: t.index, angle: a });
  });
  /** Height and blend weight of the icons at a point (0 outside them). */
  const iconAt = (x, z, out) => {
    out.h = 0;
    out.w = 0;
    out.f = 0;
    out.icon = null;
    for (const ic of icons) {
      const dx = x - ic.x;
      const dz = z - ic.z;
      const r = Math.hypot(dx, dz) / ic.b;
      if (r >= 1.05) continue;
      const a = Math.atan2(dz, dx);
      // Radial gullies, stronger high up; a small summit crater.
      const gully = 1 + 0.045 * Math.sin(a * 23 + fbm2(dx, dz, 30, { seed: 81, octaves: 2 }) * 5) * Math.max(0, 1 - r) * 2.2;
      let f = r < 1 ? (1 - r) ** ic.p * gully : 0;
      if (r < ic.crater * 1.6) f -= 0.025 * (1 - (r / (ic.crater * 1.6)) ** 2);
      const w = smoothstep(1.05 - r, 0, 0.3);
      if (w > out.w) {
        out.h = f * ic.H;
        out.w = w;
        out.f = Math.max(0, f);
        out.icon = ic;
      }
    }
    return out;
  };
  const iconSample = { h: 0, w: 0, f: 0, icon: null };
  /** Patch 5A: how much a horizon icon covers (x, z): no forest grows on it. */
  const iconWeight = (x, z) => (icons.length ? iconAt(x, z, { h: 0, w: 0, f: 0, icon: null }).w : 0);

  /**
   * Patch 5A: a real mountain range: broad massifs (a slow mask) carrying sharp ridged crests,
   * with a second, finer ridge set for arêtes and gullies. Returns 0 … ~1.
   */
  const range = (x, z, scale, seed) => {
    const mask = smoothstep(fbm2(x, z, scale * 2.6, { seed: seed + 3, octaves: 2 }), 0.3, 0.62);
    const crest = ridged(x, z, scale, { seed, octaves: 5 }) ** 1.35;
    const arete = ridged(x, z, scale * 0.33, { seed: seed + 9, octaves: 3 });
    return mask * (0.25 + 0.75 * crest) * (0.9 + 0.2 * arete) + (1 - mask) * 0.12 * crest;
  };
  /**
   * Patch 5A: real sand dunes: long transverse ridges with a gentle windward slope and a steep
   * slip face, the crest line wandering, heights varying along it. Returns 0 … 1.
   */
  const dunes = (x, z) => {
    const warp = fbm2(x, z, 70, { seed: 41, octaves: 2 }) * 3.2;
    const t = (x * 0.62 + z * 0.78) / 21 + warp;
    const f = t - Math.floor(t);
    const prof = f < 0.78 ? (f / 0.78) ** 1.6 : ((1 - f) / 0.22) ** 1.15;
    const amp = 0.45 + 0.55 * fbm2(x, z, 45, { seed: 43, octaves: 2 });
    return prof * amp;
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
      // Patch 5A: an erg of real dunes (8–14 units) running out to flat-topped mesas.
      const dune = dunes(p.x, p.z) * (8 + 6 * fbm2(p.x, p.z, 120, { seed: 3 }));
      const mesaMask = smoothstep(fbm2(p.x, p.z, 55, { seed: 4, octaves: 3 }), 0.6, 0.645);
      const mesa = mesaMask * (16 + fbm2(p.x, p.z, 20, { seed: 5 }) * 4) * p.far;
      return { h: p.ramp * (1.5 + dune) + mesa, mesa: mesaMask * p.far, dune };
    },
    asia(p) {
      const t = fbm2(p.x, p.z, 38, { seed: 6, octaves: 3 }) * 7;
      const terraces = (Math.floor(t) + smoothstep(t - Math.floor(t), 0.82, 1)) / 7;
      const karstMask = smoothstep(fbm2(p.x, p.z, 21, { seed: 7, octaves: 3 }), 0.52, 0.76);
      const peaks = karstMask ** 1.4 * (14 + 20 * fbm2(p.x, p.z, 80, { seed: 8 })) * smoothstep(p.o, ZONES.horizon + 12, ZONES.horizon + 70) * (1 - p.far * 0.6);
      // Patch 5A: high snowy ranges far behind the karst country.
      const high = p.far * 70 * range(p.x, p.z, 46, 61);
      return { h: p.ramp * (1.5 + terraces * 6 * (1 - p.far * 0.4)) + peaks + high, terraces, karst: karstMask * (1 - p.far) };
    },
    oceania(p) {
      const outback = 1 - smoothstep(p.f, 0.3, 0.56);
      const ridge = outback * (4 + 12 * ridged(p.x, p.z, 45, { seed: 10 })) * smoothstep(p.o, ZONES.horizon, ZONES.horizon + 40);
      const isl = smoothstep(fbm2(p.x, p.z, 34, { seed: 9, octaves: 3 }), 0.66, 0.8) * 6.5 * (1 - outback) * smoothstep(p.o, ZONES.horizon + 15, ZONES.horizon + 50);
      return { h: p.ramp * lerp(-4.5, 1.4, outback) + ridge + isl, outback };
    },
    southAmerica(p) {
      const canopy = 2.6 + 2.2 * fbm2(p.x, p.z, 7, { seed: 11, octaves: 3 });
      const riverAngle = p.c + halfSide * 0.32 * Math.sin(p.o / 38) + 0.05 * Math.sin(p.o / 13);
      const d = Math.abs(wrapPi(p.phi - riverAngle)) * p.r;
      const river = 7.5 * Math.exp(-((d / (5 + p.o * 0.025)) ** 2)) * (1 - p.far * 0.75);
      // Patch 5A: the Andes as a real cordillera (to ~90 units), snow on the high crests.
      const andes = (10 + 82 * range(p.x, p.z, 48, 12)) * p.far;
      return { h: p.ramp * (canopy - river) + andes, river };
    },
    northAmerica(p) {
      const t = fbm2(p.x, p.z, 40, { seed: 13, octaves: 3 }) * 4;
      const steps = (Math.floor(t) + smoothstep(t - Math.floor(t), 0.75, 1)) / 4;
      const plateaus = steps * 7 * smoothstep(p.o, ZONES.horizon, ZONES.horizon + 35) * (1 - p.far);
      const mountains = (8 + 66 * range(p.x, p.z, 52, 14)) * p.far;
      return { h: p.ramp * 1.5 + plateaus + mountains, plateau: 1 - p.far };
    },
    europe(p) {
      const hills = p.ramp * (1.5 + 5 * fbm2(p.x, p.z, 45, { seed: 15 }));
      let hill = 0;
      for (const t of towns) hill += TOWN_HILL * Math.exp(-(((p.x - t.x) ** 2 + (p.z - t.z) ** 2) / 22 ** 2));
      // Patch 5A: the Alps: jagged massifs to ~80 units, glaciated above the snow line.
      const alps = p.far * (8 + 74 * range(p.x, p.z, 40, 16));
      return { h: hills + hill + alps, fields: fbm2(p.x, p.z, 16, { seed: 17, octaves: 2 }) };
    },
  };

  const point = { x: 0, z: 0, o: 0, r: 0, phi: 0, f: 0, c: 0, ramp: 0, far: 0 };
  function setPoint(x, z) {
    point.x = x;
    point.z = z;
    point.o = outsideBoard(layout, x, z);
    point.r = Math.hypot(x, z);
    point.phi = angleOf(x, z);
    point.ramp = smoothstep(point.o, ZONES.deepBack + 2, ZONES.horizon + 30);
    point.far = smoothstep(point.o, ZONES.horizon + 70, ZONES.horizonOuter - 30);
    return point;
  }

  /** Continent layers at a point (weights and each side's landscape sample). */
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

  /** Patch 5A: the sides whose near country is a dune sea. */
  const duneSides = zones.map((z, k) => (z === 'africa' ? k : -1)).filter((k) => k >= 0);
  const duneWeight = (phi) => {
    const w = sideWeights(phi);
    let sum = 0;
    for (const k of duneSides) sum += w[k];
    return sum;
  };
  /** Patch 5A: each monument's ground takes its biome colour in a soft patch round its footprint. */
  let patches = [];
  function setSites(sites) {
    patches = [];
    for (const site of sites) {
      if (!site?.circles || site.role === 'wonder') continue;
      for (const c of site.circles) patches.push({ x: c.x, z: c.z, r: c.r, tint: tints[site.index] });
    }
  }

  /** Patch 5A: level ground under every packed monument (centre height, feathered out). */
  const flats = [];
  function flatten(list) {
    for (const f of list) if (f && Number.isFinite(f.x)) flats.push({ x: f.x, z: f.z, r: f.r, h: rawGround(f.x, f.z) });
  }
  function groundAt(x, z) {
    const h = rawGround(x, z);
    if (!flats.length) return h;
    let w = 0;
    let fh = 0;
    for (const f of flats) {
      const d = Math.hypot(x - f.x, z - f.z);
      if (d > f.r * 1.7 + 4) continue;
      const k = 1 - smoothstep(d, f.r * 1.05, f.r * 1.7 + 4);
      if (k > w) {
        w = k;
        fh = f.h;
      }
    }
    return w > 0 ? lerp(h, fh, w) : h;
  }

  /** The shared ground height (flat under the board, level across Zones 1–2). */
  function rawGround(x, z) {
    const o = outsideBoard(layout, x, z);
    if (o < 0) return 0;
    const fine = (noise2(x / 3.1, z / 3.1, 21) - 0.5) * 0.05;
    // Patch 4B: subtle relief beyond the monument pads, growing into the rolling Zone 3 country.
    const relief = smoothstep(o, ZONES.hubBack + 2, ZONES.deepFront + 18) * (fbm2(x, z, 14, { seed: 24, octaves: 2 }) - 0.45) * 0.7;
    let roll = relief + smoothstep(o, 58, 112) * (fbm2(x, z, 30, { seed: 22, octaves: 3 }) * 3.2 - 0.4);
    // Patch 5A: real dunes on the desert side, rising from a level apron round the board.
    if (duneSides.length) {
      // The dune sea runs out before the deep wonders, which stand on the plain.
      const near = smoothstep(o, 7, 24) * (1 - smoothstep(o, 38, 54));
      if (near > 0) {
        const dw = duneWeight(angleOf(x, z));
        if (dw > 0) roll += dw * near * dunes(x, z) * (3.5 + 5.5 * fbm2(x, z, 80, { seed: 44, octaves: 2 }));
      }
    }
    if (o < ZONES.deepBack) return fine + roll;
    const { out } = layers(x, z);
    let h = 0;
    for (const l of out) h += l.w * l.h;
    // A horizon icon replaces the landscape under it (no karst peak pokes through its flanks).
    if (icons.length) {
      const ic = iconAt(x, z, iconSample);
      if (ic.w > 0) h = lerp(h, point.ramp * 1.5 + ic.h, ic.w);
    }
    return fine + roll * (1 - point.ramp) + h;
  }

  /** Index of the tile whose wedge holds (x, z), and the distances to that wedge's two boundary rays. */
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

  /** Ground colour at a point, its height y and slope (0 flat … 1 vertical). */
  function colorAt(x, z, y, slope, target) {
    const o = Math.max(0, outsideBoard(layout, x, z));
    // Near: the tile's biome inside its own wedge, strongest round its site and fading to the
    // side's open-country colour at the wedge boundary and further out, so no tile's colour
    // ever reaches into a neighbour's wedge (and no hard pie stripes run to the horizon).
    // Patch 5A: no pie-shaped pads any more: each side's open country (blended across the
    // corners), soft biome patches round the monuments, dunes shaded by their slopes.
    const sw = sideWeights(angleOf(x, z));
    near.setRGB(0, 0, 0);
    for (let k = 0; k < sides; k += 1) {
      if (sw[k] < 1e-3) continue;
      const t = sideTints[k] ?? sideTints[0];
      near.r += t.r * sw[k];
      near.g += t.g * sw[k];
      near.b += t.b * sw[k];
    }
    if (duneSides.length && o > 6) {
      const dw = duneWeight(angleOf(x, z)) * smoothstep(o, 6, 14) * (1 - smoothstep(o, 44, 62));
      if (dw > 0) {
        tmp2.copy(PALETTE.sand).lerp(PALETTE.sandDark, smoothstep(slope, 0.18, 0.5));
        near.lerp(tmp2, dw);
      }
    }
    let best = 0;
    let bestTint = null;
    for (const pt of patches) {
      const d = Math.hypot(x - pt.x, z - pt.z);
      if (d > pt.r * 1.7) continue;
      const kk = 1 - smoothstep(d, pt.r * 0.85, pt.r * 1.7);
      if (kk > best) {
        best = kk;
        bestTint = pt.tint;
      }
    }
    if (bestTint) near.lerp(bestTint, best * 0.75);
    // Far: each continent's own palette.
    const nearShare = 1 - smoothstep(o, ZONES.deepFront, ZONES.horizon + 10);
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
    // Patch 4B: a horizon icon's own colours: forest at the foot, ash and scree, then snow.
    if (icons.length && nearShare < 1) {
      const ic = iconAt(x, z, iconSample);
      if (ic.w > 0 && ic.icon) {
        iconColor(ic, x, z, slope, tmp2);
        target.lerp(tmp2, ic.w);
      }
    }
    // Mottling: a whisper, so the stylized ground stays clean (Patch 4B: was ±12 %).
    const m = 0.95 + (fbm2(x, z, 6, { seed: 31, octaves: 2 }) - 0.5) * 0.08;
    target.multiplyScalar(m);
    if (y < WATER_LEVEL + 0.5 && o > ZONES.deepBack) target.lerp(y < WATER_LEVEL ? PALETTE.seabed : PALETTE.beach, y < WATER_LEVEL ? 0.8 : 0.7);
    return target;

    function iconColor(ic, px, pz, s, c) {
      const f = ic.f;
      const a = Math.atan2(pz - ic.icon.z, px - ic.icon.x);
      const gully = Math.sin(a * 23 + fbm2(px - ic.icon.x, pz - ic.icon.z, 30, { seed: 81, octaves: 2 }) * 5);
      c.copy(ICON.forest).lerp(ICON.ash, smoothstep(f, 0.06, 0.2)).lerp(ICON.scree, smoothstep(f, 0.25, 0.5));
      // The snow line wanders and reaches down the gully floors in long white fingers.
      const line = ic.icon.snow + (noise2(a * 3, 0.5, 83) - 0.5) * 0.08 - Math.max(0, -gully) * 0.07;
      c.lerp(ICON.snow, smoothstep(f, line - 0.015, line + 0.02) * (1 - smoothstep(s, 0.7, 0.9)));
    }

    function farColor(l, h, s, c) {
      switch (l.zone) {
        case 'africa':
          c.copy(PALETTE.sand).lerp(PALETTE.sandDark, smoothstep(s, 0.15, 0.4));
          if (l.mesa > 0.05) c.lerp(Math.sin(h * 2.6) > 0.2 ? PALETTE.mesaBand : PALETTE.mesa, smoothstep(l.mesa, 0.05, 0.6));
          break;
        case 'asia':
          c.copy(l.terraces * 7 - Math.floor(l.terraces * 7) > 0.5 ? PALETTE.terrace : PALETTE.terraceLight);
          c.lerp(PALETTE.karstGreen, smoothstep(h, 4, 8));
          c.lerp(PALETTE.karst, smoothstep(s, 0.45, 0.75));
          break;
        case 'oceania':
          c.copy(PALETTE.island).lerp(PALETTE.outback, l.outback);
          c.lerp(PALETTE.outbackRock, l.outback * smoothstep(s, 0.3, 0.6));
          break;
        case 'southAmerica':
          c.copy(noise2(x / 2.3, z / 2.3, 40) > 0.5 ? PALETTE.canopy : PALETTE.canopyLight);
          c.lerp(PALETTE.riverbank, smoothstep(l.river, 2.5, 5));
          c.lerp(PALETTE.andes, smoothstep(h, 8, 14));
          break;
        case 'northAmerica':
          c.copy(Math.sin(h * 2.4) > 0.3 ? PALETTE.redRockBand : PALETTE.redRock);
          tmp2.copy(PALETTE.pineForest).lerp(PALETTE.rock, smoothstep(h, 11, 16));
          c.lerp(tmp2, 1 - l.plateau);
          break;
        default: {
          const f = l.fields;
          c.copy(f < 0.4 ? PALETTE.fieldA : f < 0.6 ? PALETTE.fieldB : PALETTE.fieldC);
          if (Math.abs(f - 0.4) < 0.015 || Math.abs(f - 0.6) < 0.015) c.copy(PALETTE.hedgerow);
          c.lerp(PALETTE.rock, smoothstep(h, 12, 16));
        }
      }
      // Patch 5A: dense forest cover on the lower slopes (the same woods mask as the trees).
      if (l.zone !== 'africa' && !(l.zone === 'oceania' && l.outback > 0.5)) {
        const woods = smoothstep(fbm2(x, z, 34, { seed: 73 }), 0.47, 0.55) * (1 - smoothstep(h, 18, 30)) * (1 - smoothstep(s, 0.45, 0.7));
        if (woods > 0) c.lerp(l.zone === 'southAmerica' ? PALETTE.canopy : PALETTE.pineForest, woods * 0.75);
      }
      c.lerp(PALETTE.rock, smoothstep(s, 0.6, 0.85) * 0.6);
      const snow = SNOW_LINE[l.zone] ?? 999;
      if (h > snow - 3) c.lerp(PALETTE.snow, smoothstep(h, snow - 3, snow + 2) * (1 - smoothstep(s, 0.55, 0.8)));
    }
  }

  return { groundAt, flatten, setSites, colorAt, wedgeAt, iconWeight, towns, zones, icons, waterLevel: WATER_LEVEL };
}

export function biomeOf(tile, board) {
  if (tile?.kind === 'attraction' && tile.biome) return tile.biome;
  const zone = tile?.zone || board?.sideZones?.[tile?.side] || 'europe';
  return `zone_${zone}`;
}
