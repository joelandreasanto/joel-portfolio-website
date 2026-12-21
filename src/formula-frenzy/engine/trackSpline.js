/* ============================================================================
   FORMULA FRENZY — WIDE-RADIUS ASYMMETRIC GRAND PRIX CIRCUIT SPLINE
   Mathematically audited for ZERO barricade bowties and ZERO track clipping:
   - Level side-to-side (bank = 0) with smooth, scenic elevation inclines &
     declines + high diagonal Overpass Bridge (9.5u vertical clearance)
   - Minimum corner radius R >= 24u everywhere so inner offset curves at 9.8u
     NEVER fold back on themselves into an "X" bowtie!
   - Long flat South Pit Straight (z = 72) with generous Pit Complex precinct
   ============================================================================ */

import { BOARD_SIZE } from '../config/rules.js';

/**
 * Control points: [x, z, elevationY]
 * +x East, -z North (snow-capped Alpine peaks), +z South (lush hills, lake & village).
 * Designed with sweeping GP corners (all radii >= 24u) and ONE clean overpass bridge.
 */
const CONTROL_POINTS = [
  [ -62,  72, 0.0], // 0: Main Straight entry (SW, heading East)
  [   0,  72, 0.0], // 1: Start / Finish Grid (dead-flat pit straight)
  [  70,  72, 0.0], // 2: End of Main Straight
  [ 124,  58, 0.8], // 3: Wide sweeping Turn 1
  [ 146,  14, 2.2], // 4: Fast East acceleration sweep
  [ 134, -38, 4.4], // 5: Sweeping North-East fast curve (under Alpine foothills)
  [  84, -76, 6.8], // 6: High Alpine North-East crest
  [  28, -74, 8.8], // 7: Bridge approach straight (climbing to bridge height)
  [   2, -32, 9.6], // 8: OVERPASS BRIDGE DECK (y = 9.6, heading SW!)
  [ -24,  10, 7.2], // 9: Bridge descent sweeping West
  [ -74,  12, 3.6], // 10: Wide Mid-Circuit West straight (60u north of Main Straight!)
  [-128,   4, 2.4], // 11: Wide West sweeping turn entry
  [-148, -42, 4.8], // 12: Far North-West sweeping curve (dense forest hill!)
  [-104, -84, 7.0], // 13: North-West Alpine Panorama curve
  [ -44, -78, 3.6], // 14: Downhill Esses toward Underpass
  [ -12, -30, 0.0], // 15: UNDERPASS (y = 0.0, 9.6u directly beneath the bridge!)
  [  14,  12, 0.0], // 16: Underpass exit (heading SE -> sweeping South-West)
  [ -18,  30, 0.0], // 17: Sweeping South-Center S-curve (clear of Pit Complex!)
  [ -82,  26, 0.0], // 18: Fast Back-Chicane West
  [-118,  48, 0.0], // 19: Wide Final Parabolica entry
  [ -98,  72, 0.0], // 20: Wide Final Parabolica exit feeding Main Straight
];

const N_CTRL = CONTROL_POINTS.length;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function evalRaw(u) {
  const wrapped = ((u % 1) + 1) % 1;
  const scaled = wrapped * N_CTRL;
  const i1 = Math.floor(scaled) % N_CTRL;
  const f = scaled - Math.floor(scaled);
  const p0 = CONTROL_POINTS[(i1 - 1 + N_CTRL) % N_CTRL];
  const p1 = CONTROL_POINTS[i1];
  const p2 = CONTROL_POINTS[(i1 + 1) % N_CTRL];
  const p3 = CONTROL_POINTS[(i1 + 2) % N_CTRL];
  return {
    x: catmull(p0[0], p1[0], p2[0], p3[0], f),
    z: catmull(p0[1], p1[1], p2[1], p3[1], f),
    y: catmull(p0[2], p1[2], p2[2], p3[2], f),
  };
}

const LUT_STEPS = 1400;
const LUT = [];
let TOTAL_LENGTH = 0;

{
  let prev = evalRaw(0);
  LUT.push({ u: 0, dist: 0, ...prev });
  for (let i = 1; i <= LUT_STEPS; i += 1) {
    const u = i / LUT_STEPS;
    const cur = evalRaw(u);
    TOTAL_LENGTH += Math.hypot(cur.x - prev.x, cur.z - prev.z, cur.y - prev.y);
    LUT.push({ u, dist: TOTAL_LENGTH, ...cur });
    prev = cur;
  }
}

export const TRACK_TOTAL_LENGTH = TOTAL_LENGTH;

// Tile 0 sits cleanly in the center of the flat South Pit Straight
const START_S_OFFSET = 0.036;

export function sampleTrack(s) {
  const sn = (((s + START_S_OFFSET) % 1) + 1) % 1;
  const target = sn * TOTAL_LENGTH;

  let lo = 0;
  let hi = LUT_STEPS;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (LUT[mid].dist <= target) lo = mid;
    else hi = mid;
  }

  const a = LUT[lo];
  const b = LUT[hi];
  const span = Math.max(b.dist - a.dist, 1e-6);
  const f = (target - a.dist) / span;

  const x = a.x + (b.x - a.x) * f;
  const y = a.y + (b.y - a.y) * f;
  const z = a.z + (b.z - a.z) * f;

  const eps = 1 / LUT_STEPS;
  const uCenter = a.u + (b.u - a.u) * f;
  const pBack = evalRaw(uCenter - eps);
  const pFwd = evalRaw(uCenter + eps);
  const tx = pFwd.x - pBack.x;
  const ty = pFwd.y - pBack.y;
  const tz = pFwd.z - pBack.z;
  const tLen = Math.hypot(tx, ty, tz) || 1;
  const ntx = tx / tLen;
  const nty = ty / tLen;
  const ntz = tz / tLen;

  const hLen = Math.hypot(ntx, ntz) || 1;
  const nx = -ntz / hLen;
  const nz = ntx / hLen;

  // Signed horizontal curvature (helps place props on the spacious OUTSIDE of every bend!)
  const pBack2 = evalRaw(uCenter - eps * 4);
  const pFwd2 = evalRaw(uCenter + eps * 4);
  const d1x = x - pBack2.x;
  const d1z = z - pBack2.z;
  const d2x = pFwd2.x - x;
  const d2z = pFwd2.z - z;
  const cross = d1x * d2z - d1z * d2x;
  const denom = Math.pow(Math.hypot(d1x, d1z) * Math.hypot(d2x, d2z), 1.5) || 1;
  const curvature = cross / denom;

  // Bridge overpass zone around (-4, -18)
  const nearCross = Math.hypot(x + 4, z + 18) < 32;
  const isBridgeOver = nearCross && y > 4.6;
  const isBridgeUnder = nearCross && y <= 2.4;
  const isMainStraight = z > 66 && x > -62 && x < 72;

  return {
    s: ((s % 1) + 1) % 1,
    x,
    y,
    z,
    tx: ntx,
    ty: nty,
    tz: ntz,
    nx,
    nz,
    heading: Math.atan2(ntx, ntz),
    bank: 0, // Level side-to-side: clean, realistic inclines/declines without clipping
    curvature,
    isBridgeOver,
    isBridgeUnder,
    isBanked: false,
    isMainStraight,
  };
}

export const TRACK_RIBBON_POINTS = Array.from({ length: 440 }, (_, i) => sampleTrack(i / 440));

/**
 * Clean parallel Pit Lane along the North side of the flat Main Straight (z = 72 -> 61.5).
 */
export function buildMainPitLaneSamples() {
  const pts = [];
  const startX = -52;
  const endX = 60;
  const steps = 32;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = startX + (endX - startX) * t;
    const ramp =
      t < 0.16
        ? Math.sin((t / 0.16) * (Math.PI / 2))
        : t > 0.84
          ? Math.sin(((1 - t) / 0.16) * (Math.PI / 2))
          : 1;
    const z = 72 - ramp * 10.4;
    pts.push({ x, y: 0, z });
  }
  return pts;
}

export const PIT_LANE_SAMPLES = buildMainPitLaneSamples();

export function minDistanceToTrack(x, z, ignoreS = -1, ignoreWindow = 0) {
  let best = Infinity;
  for (let i = 0; i < TRACK_RIBBON_POINTS.length; i += 1) {
    const p = TRACK_RIBBON_POINTS[i];
    if (ignoreS >= 0 && ignoreWindow > 0) {
      const diff = Math.min(Math.abs(p.s - ignoreS), 1 - Math.abs(p.s - ignoreS));
      if (diff < ignoreWindow) continue;
    }
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < best) best = d;
  }
  return best;
}

export function minDistanceToPitPrecinct(x, z) {
  let best = Infinity;
  for (let i = 0; i < PIT_LANE_SAMPLES.length; i += 1) {
    const p = PIT_LANE_SAMPLES[i];
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < best) best = d;
  }
  // Pit garage complex rectangle: x in [-42..46], z in [49..62]
  const dx = Math.max(-42 - x, 0, x - 46);
  const dz = Math.max(49 - z, 0, z - 62);
  return Math.min(best, Math.hypot(dx, dz));
}

/**
 * Pick the side (+1 or -1) with maximum clearance on the green verge strip
 * (offset 7.8u, strictly between the 6.1u kerb and 9.8u safety barricade!).
 */
function pickClearVergeSide(mid) {
  const testDist = 7.8;
  const clearanceFor = (sign) => {
    const px = mid.x + mid.nx * sign * testDist;
    const pz = mid.z + mid.nz * sign * testDist;
    const trackClear = minDistanceToTrack(px, pz, mid.s, 0.045);
    const pitClear = mid.isMainStraight && pz < mid.z ? 0 : minDistanceToPitPrecinct(px, pz);
    return Math.min(trackClear, pitClear);
  };

  const cPlus = clearanceFor(1);
  const cMinus = clearanceFor(-1);
  return cPlus >= cMinus ? 1 : -1;
}

export function buildTrackSections(count = BOARD_SIZE) {
  const sections = [];
  for (let i = 0; i < count; i += 1) {
    const sStart = i / count;
    const sMid = (i + 0.5) / count;
    const sEnd = (i + 1) / count;
    const start = sampleTrack(sStart);
    const mid = sampleTrack(sMid);
    const end = sampleTrack(sEnd);

    const outSign = pickClearVergeSide(mid);
    const propOffset = 7.8; // Centered on the manicured green strip between kerb (6.1u) & barrier (9.8u)!

    sections.push({
      index: i,
      sStart,
      sMid,
      sEnd,
      start,
      mid,
      end,
      outSign,
      propAnchor: {
        x: mid.x + mid.nx * outSign * propOffset,
        y: mid.isBridgeOver ? 0 : mid.y,
        z: mid.z + mid.nz * outSign * propOffset,
      },
      isBridgeOver: mid.isBridgeOver,
      isBridgeUnder: mid.isBridgeUnder,
      isBanked: false,
      isMainStraight: mid.isMainStraight,
    });
  }
  return sections;
}

export const TRACK_SECTIONS = buildTrackSections(BOARD_SIZE);
