/* ============================================================================
   TOURIST TRAP — DAY / NIGHT CYCLE (pure, no Three.js)
   The engine's world clock (state.world.clockMs) drives the sky, so every
   browser in an online room sees the same hour: 6 minutes of day, 4 minutes
   of night (config/rules.js).

   Patch 2: eight stages that flow into each other with no visible step —
     Dawn → Morning → Noon → Golden Hour → Sunset → Civil Twilight →
     Deep Night → Pre-Dawn → (Dawn)
   Each stage is a keyframe of sky gradient, sun glow, fog colour and
   density, hemisphere sky/ground colours and strength, exposure and the
   night-emissive level. Between keys every channel follows a smooth
   Catmull-Rom curve (cubic Hermite with Catmull-Rom tangents over the
   uneven key spacing), so colours glide rather than kink at a key.
   Lanterns, stars, runway lights and candles ramp on the same smooth
   curves.

   Moon phase: the real phase on the day the trip was created, advancing one
   eighth of a lunation with every world day, so a long trip shows crescent,
   half, gibbous and full moons in turn. Its illuminated fraction drives how
   bright the night is: a full moon lights the table, a new moon leaves
   only starlight and lanterns.
   ============================================================================ */

import { CYCLE_LENGTH_MS, DAY_LENGTH_MS } from '../../config/rules.js';

const DAY_S = DAY_LENGTH_MS / 1000;
const CYCLE_S = CYCLE_LENGTH_MS / 1000;
const NIGHT_S = CYCLE_S - DAY_S;

const SYNODIC_DAYS = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DEG = Math.PI / 180;

/** Stage names in order (the sky chip in the UI shows these). */
export const STAGES = ['Dawn', 'Morning', 'Noon', 'Golden Hour', 'Sunset', 'Civil Twilight', 'Deep Night', 'Pre-Dawn'];

/*
 * Keyframes, as fractions of the 600 s cycle so a different day length in
 * config/rules.js keeps the same shape. `stage` marks the key that opens a
 * stage; keys without one refine the curve inside a stage.
 *   top / horizon / glow  sky dome gradient and sun halo
 *   fog                   fog colour (blends into the horizon)
 *   fogDensity            FogExp2 density at the reference world radius
 *   hemiSky / hemiGround  hemisphere fill colours
 *   hemi                  hemisphere strength before the moon's share
 *   exposure              tone-mapping exposure
 */
const KEYS = [
  { f: 0, stage: 0, top: '#2c3a78', horizon: '#ff9470', glow: '#ffb48c', fog: '#c99a94', fogDensity: 0.0042, hemiSky: '#9aa6d8', hemiGround: '#6b5244', hemi: 0.55, exposure: 1.05 },
  { f: 22 / 600, top: '#3a66b6', horizon: '#ffc9a4', glow: '#ffd6ad', fog: '#d9c3b4', fogDensity: 0.0036, hemiSky: '#b4c4ea', hemiGround: '#6e5a48', hemi: 0.7, exposure: 1.02 },
  { f: 55 / 600, stage: 1, top: '#2f72d0', horizon: '#aad6f4', glow: '#fff0d8', fog: '#b9d3e6', fogDensity: 0.003, hemiSky: '#c4dcff', hemiGround: '#6f604a', hemi: 0.85, exposure: 1 },
  { f: 180 / 600, stage: 2, top: '#1f5ecf', horizon: '#c4e5ff', glow: '#fffaf0', fog: '#bcd8ee', fogDensity: 0.0027, hemiSky: '#cfe3ff', hemiGround: '#74644c', hemi: 0.95, exposure: 0.98 },
  { f: 270 / 600, top: '#2c6ccb', horizon: '#bfdcf0', glow: '#fff2d4', fog: '#c2d6e2', fogDensity: 0.0029, hemiSky: '#c9dcf6', hemiGround: '#76644a', hemi: 0.9, exposure: 0.99 },
  { f: 300 / 600, stage: 3, top: '#3d63b3', horizon: '#ffd08a', glow: '#ffc874', fog: '#e2c69a', fogDensity: 0.0033, hemiSky: '#d6c9b0', hemiGround: '#7a5e40', hemi: 0.82, exposure: 1.02 },
  { f: 330 / 600, top: '#4a4d9c', horizon: '#ffa25c', glow: '#ffb466', fog: '#d9a37a', fogDensity: 0.0036, hemiSky: '#c7a89a', hemiGround: '#6e4e36', hemi: 0.7, exposure: 1.04 },
  { f: 350 / 600, stage: 4, top: '#3a2a70', horizon: '#ff5e22', glow: '#ff7a30', fog: '#b4664a', fogDensity: 0.004, hemiSky: '#a7849c', hemiGround: '#5a3c2e', hemi: 0.55, exposure: 1.08 },
  { f: 376 / 600, stage: 5, top: '#1a1d4c', horizon: '#87405a', glow: '#b45a48', fog: '#4c3650', fogDensity: 0.0044, hemiSky: '#5d5f96', hemiGround: '#352a30', hemi: 0.36, exposure: 1.14 },
  { f: 400 / 600, top: '#0d1230', horizon: '#2a2a58', glow: '#3e3460', fog: '#1d2240', fogDensity: 0.0047, hemiSky: '#3e4c86', hemiGround: '#1f1f2a', hemi: 0.24, exposure: 1.2 },
  { f: 428 / 600, stage: 6, top: '#060a1d', horizon: '#111b3c', glow: '#1b2448', fog: '#0f1630', fogDensity: 0.0048, hemiSky: '#2c3a6e', hemiGround: '#17171f', hemi: 0.18, exposure: 1.24 },
  { f: 555 / 600, top: '#070b20', horizon: '#141e42', glow: '#1e284e', fog: '#111a36', fogDensity: 0.005, hemiSky: '#2e3c70', hemiGround: '#18181f', hemi: 0.18, exposure: 1.24 },
  { f: 575 / 600, stage: 7, top: '#171d4a', horizon: '#4e3868', glow: '#7a4660', fog: '#3a3554', fogDensity: 0.0055, hemiSky: '#56598e', hemiGround: '#2c2630', hemi: 0.3, exposure: 1.16 },
];

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const COLOR_CHANNELS = ['top', 'horizon', 'glow', 'fog', 'hemiSky', 'hemiGround'];
const SCALAR_CHANNELS = ['fogDensity', 'hemi', 'exposure'];
const KEY_DATA = KEYS.map((k) => {
  const out = { t: k.f * CYCLE_S, stage: k.stage };
  COLOR_CHANNELS.forEach((c) => (out[c] = hexToRgb(k[c])));
  SCALAR_CHANNELS.forEach((c) => (out[c] = k[c]));
  return out;
});
const STAGE_STARTS = KEY_DATA.filter((k) => k.stage !== undefined).map((k) => ({ t: k.t, stage: k.stage }));

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Key i on the closed loop (wraps, with times shifted by whole cycles). */
function keyAt(i) {
  const n = KEY_DATA.length;
  const wrap = Math.floor(i / n);
  const k = KEY_DATA[((i % n) + n) % n];
  return { k, t: k.t + wrap * CYCLE_S };
}

/** Cubic Hermite with Catmull-Rom tangents over uneven spacing. */
function hermite(p0, p1, p2, p3, t0, t1, t2, t3, t) {
  const h = t2 - t1 || 1;
  const s = (t - t1) / h;
  const m1 = ((p2 - p0) / (t2 - t0)) * h;
  const m2 = ((p3 - p1) / (t3 - t1)) * h;
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p1 + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * p2 + (s3 - s2) * m2;
}

/** Every channel of the keyframes at cycle time t (seconds). */
function channelsAt(t) {
  let i = 0;
  while (i < KEY_DATA.length - 1 && KEY_DATA[i + 1].t <= t) i += 1;
  const a = keyAt(i - 1);
  const b = keyAt(i);
  const c = keyAt(i + 1);
  const d = keyAt(i + 2);
  const out = {};
  for (const ch of COLOR_CHANNELS) {
    out[ch] = [0, 1, 2].map((j) => clamp01(hermite(a.k[ch][j], b.k[ch][j], c.k[ch][j], d.k[ch][j], a.t, b.t, c.t, d.t, t)));
  }
  for (const ch of SCALAR_CHANNELS) out[ch] = Math.max(0, hermite(a.k[ch], b.k[ch], c.k[ch], d.k[ch], a.t, b.t, c.t, d.t, t));
  return out;
}

/** Stage at cycle time t, and how far through it (0..1). */
function stageAt(t) {
  let i = STAGE_STARTS.length - 1;
  for (let j = 0; j < STAGE_STARTS.length; j += 1) if (STAGE_STARTS[j].t <= t) i = j;
  const start = STAGE_STARTS[i].t;
  const end = i + 1 < STAGE_STARTS.length ? STAGE_STARTS[i + 1].t : CYCLE_S;
  return { index: STAGE_STARTS[i].stage, progress: clamp01((t - start) / (end - start || 1)) };
}

const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];

/** Unit direction from elevation / azimuth (azimuth 0 = +Z "south", 90° = +X "west"). */
function direction(elevation, azimuth) {
  const c = Math.cos(elevation);
  return { x: Math.sin(azimuth) * c, y: Math.sin(elevation), z: Math.cos(azimuth) * c };
}

/** Real moon phase (0 new, 0.5 full) at a timestamp. */
export function realMoonPhase(timestamp) {
  const days = (timestamp - KNOWN_NEW_MOON) / 86400000;
  return (((days / SYNODIC_DAYS) % 1) + 1) % 1;
}

export function moonPhaseName(phase) {
  const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  return names[Math.round(phase * 8) % 8];
}

/** Share of the moon's disc that is lit (0 new, 1 full). */
export const moonIllumination = (phase) => (1 - Math.cos(phase * Math.PI * 2)) / 2;

/**
 * @param {number} clockMs engine world clock
 * @param {number} createdAt trip creation timestamp (fixes the moon phase)
 */
export function dayCycle(clockMs, createdAt = KNOWN_NEW_MOON) {
  const cycleMs = CYCLE_LENGTH_MS;
  const t = (((clockMs % cycleMs) + cycleMs) % cycleMs) / 1000;
  const day = Math.floor(clockMs / cycleMs);
  const isDay = t < DAY_S;

  // Sun: rises in the east (−X), arcs over the south side of the table, sets in the west.
  let sunElev;
  let sunAz;
  if (isDay) {
    const p = t / DAY_S;
    sunElev = Math.sin(Math.PI * p) * 64 * DEG;
    sunAz = (-105 + 210 * p) * DEG;
  } else {
    const p = (t - DAY_S) / NIGHT_S;
    sunElev = -Math.sin(Math.PI * p) * 38 * DEG;
    sunAz = (105 + 150 * p) * DEG;
  }
  // Moon: up through the night, low at dusk and dawn, opposite the sun's sweep.
  const nightP = isDay ? (t < DAY_S / 2 ? 1 + t / NIGHT_S : (t - DAY_S) / NIGHT_S) : (t - DAY_S) / NIGHT_S;
  const moonElev = (Math.sin(Math.PI * Math.max(-0.12, Math.min(1.12, nightP))) * 52 - 4) * DEG;
  const moonAz = (-95 + 190 * nightP + 180) * DEG;

  const sun = direction(sunElev, sunAz);
  const moon = direction(moonElev, moonAz);
  const ch = channelsAt(t);
  const stage = stageAt(t);

  const sunUp = smoothstep(-4 * DEG, 12 * DEG, sunElev);
  const night = 1 - smoothstep(-9 * DEG, 6 * DEG, sunElev);
  const moonPhase = (realMoonPhase(createdAt) + day / 8) % 1;
  const illumination = moonIllumination(moonPhase);
  const moonUp = smoothstep(-3 * DEG, 14 * DEG, moonElev);

  // Sun colour: deep amber at the horizon, gold in the golden hour, white high up.
  const warm = 1 - smoothstep(3 * DEG, 34 * DEG, sunElev);
  const sunColor = mix(mix([1, 0.97, 0.92], [1, 0.78, 0.5], smoothstep(0, 0.6, warm)), [1, 0.5, 0.26], smoothstep(0.6, 1, warm));

  // The moon lights the night in proportion to its lit fraction; starlight is the floor.
  const moonLight = night * moonUp * (0.08 + 0.92 * illumination);
  const moonIntensity = 0.55 * moonLight;
  const hemi = ch.hemi + night * (0.04 + 0.16 * illumination * moonUp);

  return {
    t,
    day,
    isDay,
    stage: STAGES[stage.index],
    stageIndex: stage.index,
    stageProgress: stage.progress,
    sun,
    moon,
    sunElevation: sunElev,
    moonElevation: moonElev,
    sky: { top: ch.top, horizon: ch.horizon, glow: ch.glow },
    fogColor: ch.fog,
    fogDensity: ch.fogDensity,
    hemiSky: ch.hemiSky,
    hemiGround: ch.hemiGround,
    hemiIntensity: hemi,
    exposure: ch.exposure,
    sunColor,
    sunIntensity: 2.7 * sunUp,
    moonIntensity,
    moonLight,
    /** Phase 4 name, kept for its callers (0.16 night → 0.66 noon). */
    ambient: 0.16 + 0.5 * sunUp,
    night,
    /** 0 → 1 as dusk falls: lanterns, windows, runway lights and candles (smooth both ways). */
    lights: smoothstep(0.12, 0.85, night),
    stars: smoothstep(0.45, 0.98, night) * (1 - 0.35 * illumination * moonUp),
    moonPhase,
    moonIllumination: illumination,
    moonPhaseName: moonPhaseName(moonPhase),
  };
}
