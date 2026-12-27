/* ============================================================================
   TOURIST TRAP — WORLD LAYOUT (pure math, no Three.js)
   Maps the shared parametric geometry (engine/geometry.js) onto the 3D table
   plane: engine (x, y) → world (x, z), scaled so the board's outer apothem is
   BOARD_APOTHEM units. Every tile gets a world frame and a site behind it.

   Units: 1 unit ≈ 1 m at token scale. A brass token is ~0.25 high.

   Patch 3 (spatial layout):
   • The board is twice as wide as in Patch 2 (apothem 48): every tile has
     2× the outer frontage, while tokens, pennants and kiosks keep their
     small scale.
   • Pie wedges: every tile owns the wedge between the two rays from the
     board centre through the ends of its outer edge. Everything a tile
     puts in the world (landmark, pad colour, props, its own trees) is
     clamped inside its wedge, with WEDGE_MARGIN of clear ground on both
     sides, so nothing reaches a neighbour's frontage.
   • Four depth zones, measured outwards from the board edge (ZONES):
       1  apron + small tile props (0.9 → 5.5)
       2  architectural monuments (from 6)
       3  deep natural wonders on heightmap terrain (30 → 118)
       4  the 360° continent horizon ring (from 128)

   Patch 4B (3-tier distances): Tier 1 compact tile props at the tile edge
   (Zone 1); Tier 2 every architectural monument, castles included, at one
   consistent showcase distance (ZONES.showcase) right outside its tile;
   Tier 3 the massive natural icons (Mt. Fuji) rise in the continent
   horizon itself (terrain/ground.js, HORIZON_ICONS).
   • Shared back-space: a small-prop tile (cards, fees, taxis, utilities)
     only uses Zone 1, so the wedge behind it is split 50/50 down its
     centreline between its left and right neighbours, hard-clamped at that
     line. Airports and corners keep Zones 1–2 and share only Zone 3.
     `site.mid` / `site.deep` are each tile's resulting angular intervals.
   ============================================================================ */

import { computeBoardGeometry } from '../engine/geometry.js';
import { WONDER_IDS } from './terrain/wonderIds.js';

/** Side order used when a board carries no sideZones (very old saves). */
export const REGION_SIDE_FALLBACK = ['africa', 'asia', 'oceania', 'southAmerica', 'northAmerica', 'europe'];

export const BOARD_APOTHEM = 48;
/** Board surface height (tiles are slabs on a stone plinth). */
export const TILE_TOP = 0.36;
/** Grout between neighbouring tiles. */
export const TILE_GAP = 0.07;
/** Depth zones beyond the board edge (world units from the edge, along a site's centre ray). */
export const ZONES = {
  /** Clear apron between the board edge and anything standing in the world. */
  apron: 0.9,
  /** Zone 1 ends here: small tile props stay in front of it (Patch 8: generous foreground space). */
  propBack: 8.5,
  /** Zone 2: monuments start here … */
  midFront: 6,
  /**
   * Patch 4B: … and every architectural monument stands exactly here (the
   * consistent showcase distance right outside its tile), never pushed back.
   */
  showcase: 3.4,
  /** … airports and corner buildings end here (they never reach Zone 3). */
  hubBack: 30,
  /** Zone 3: natural country & dunes / savanna / Amazon buffer run between these two. */
  deepFront: 36,
  deepBack: 152,
  /** Zone 4: the expansive 360° continent horizon ring starts here and runs out to horizonOuter. */
  horizon: 172,
  horizonOuter: 450,
};
/** Depth of the outer world modelled per site (to the back of Zone 3, plus a little). */
export const RING_DEPTH = ZONES.deepBack + 6;
export const ringDepthFor = () => RING_DEPTH;
/** Gap between the board edge and the front of every site (lanterns stand in it). */
export const SITE_FRONT_GAP = ZONES.apron;
/** Clear ground kept on each side of a wedge boundary (world units). */
export const WEDGE_MARGIN = 0.4;
/** Largest modelling unit of a site: monuments are modelled in units of the site width, capped here. */
export const MAX_SITE_UNIT = 3.4;
/** The sunken park: four warm stone terraces down from the board (Patch 2: deeper). */
export const PIT_STEPS = 4;
export const PIT_STEP_WIDTH = 1.35;
export const PIT_STEP_DROP = 0.4;
export const PIT_FLOOR_Y = TILE_TOP - 0.12 - PIT_STEPS * PIT_STEP_DROP;

/** Wraps an angle to (−π, π]. */
export function wrapPi(a) {
  let x = (a + Math.PI) % (Math.PI * 2);
  if (x < 0) x += Math.PI * 2;
  return x - Math.PI;
}

/** Angle of a ground point around the board (the same convention as site.angle). */
export const angleOf = (x, z) => Math.atan2(x, z);
/** Unit ground direction of an angle. */
export const dirOf = (a) => ({ x: Math.sin(a), z: Math.cos(a) });

/**
 * An angular interval from `start` sweeping `span` radians (span may be negative:
 * board order can run either way round). mid / half are its bisector and half-angle.
 */
export function interval(start, end) {
  const span = wrapPi(end - start);
  return { start, end: start + span, span, dir: Math.sign(span) || 1, mid: start + span / 2, half: Math.abs(span) / 2 };
}

/** Where a point sits in an interval: t (0 → 2·half across it) and its distance to both boundary rays. */
export function wedgeOffsets(iv, x, z) {
  const r = Math.hypot(x, z);
  const t = wrapPi(angleOf(x, z) - iv.start) * iv.dir;
  return { r, t, toStart: r * Math.sin(t), toEnd: r * Math.sin(iv.half * 2 - t) };
}

/** True when (x, z) lies inside the interval with at least `margin` to both boundary rays. */
export function inWedge(iv, x, z, margin = 0) {
  const { t, toStart, toEnd } = wedgeOffsets(iv, x, z);
  return t >= 0 && t <= iv.half * 2 && toStart >= margin && toEnd >= margin;
}

/** Moves (x, z) sideways (at the same radius) until it is inside the interval with `margin` clear. */
export function clampToWedge(iv, x, z, margin = 0) {
  const r = Math.hypot(x, z) || 1e-6;
  const m = Math.min(iv.half, Math.asin(Math.min(1, margin / r)));
  const { t } = wedgeOffsets(iv, x, z);
  const tt = Math.min(iv.half * 2 - m, Math.max(m, t));
  const d = dirOf(iv.start + tt * iv.dir);
  return { x: d.x * r, z: d.z * r };
}

/** Distance a point stands outside the board's outer polygon (negative inside). */
export function outsideBoard(layoutOrSides, x, z) {
  const { normals, apothem } = layoutOrSides;
  let best = -Infinity;
  for (const n of normals) best = Math.max(best, x * n.x + z * n.z);
  return best - apothem;
}

/** What a tile puts in the world: a monument, a natural wonder, a small prop, an airport or a corner building. */
export function siteRole(tile) {
  if (!tile) return 'prop';
  if (tile.isCorner) return 'corner';
  if (tile.kind === 'airport') return 'hub';
  if (tile.kind === 'attraction') return WONDER_IDS.has(tile.landmarkId) ? 'wonder' : 'monument';
  return 'prop';
}

const v2 = (x, z) => ({ x, z });
const add = (a, b) => v2(a.x + b.x, a.z + b.z);
const mul = (a, s) => v2(a.x * s, a.z * s);

/** Shrinks a convex polygon towards its centroid by `d` world units (approximately). */
export function insetPolygon(points, d) {
  const n = points.length;
  const c = points.reduce((acc, p) => add(acc, p), v2(0, 0));
  const cx = c.x / n;
  const cz = c.z / n;
  return points.map((p) => {
    const dx = p.x - cx;
    const dz = p.z - cz;
    const len = Math.hypot(dx, dz) || 1;
    const k = Math.max(0, len - d) / len;
    return v2(cx + dx * k, cz + dz * k);
  });
}

/** Ray-casting point-in-polygon test on (x, z). */
export function pointInPolygon(x, z, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z || 1e-9) + a.x) inside = !inside;
  }
  return inside;
}

/** Closest point to (x, z) inside a convex polygon (the point itself when inside). */
export function clampToPolygon(x, z, polygon) {
  if (pointInPolygon(x, z, polygon)) return v2(x, z);
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz || 1)));
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const d = (px - x) ** 2 + (pz - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = v2(px, pz);
    }
  }
  return best;
}

/** Yaw (rotation about +Y) that turns local +Z towards the world direction (dx, dz). */
export const yawFor = (dx, dz) => Math.atan2(dx, dz);

/** Distance from the centre to where the ray along unit (dx, dz) leaves a convex polygon around the origin. */
export function rayExit(polygon, dx, dz) {
  let best = Infinity;
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const ex = b.x - a.x;
    const ez = b.z - a.z;
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = (a.x * ez - a.z * ex) / den;
    const s = (a.x * dz - a.z * dx) / den;
    if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.min(best, t);
  }
  return best;
}

/**
 * @param {{sides:number, tilesPerSide:number, tiles?:object[]}} board engine board (tile kinds decide who shares back-space)
 */
export function buildLayout(board) {
  const geo = computeBoardGeometry(board.sides, board.tilesPerSide);
  const S = BOARD_APOTHEM;
  const toWorld = ([x, y]) => v2(x * S, y * S);

  const outer = geo.outer.map(toWorld);
  const inner = geo.inner.map(toWorld);
  const innerApothem = (1 - geo.depth) * S;
  const ringDepth = RING_DEPTH;
  const ringScale = (S + ringDepth) / S;
  const ringOuter = outer.map((p) => mul(p, ringScale));
  // Outward unit normals of the board's sides (for "how far outside the board" tests).
  const normals = outer.map((p, k) => {
    const q = outer[(k + 1) % outer.length];
    const mx = (p.x + q.x) / 2;
    const mz = (p.z + q.z) / 2;
    const l = Math.hypot(mx, mz) || 1;
    return v2(mx / l, mz / l);
  });

  const tiles = geo.tiles.map((t) => {
    const polygon = t.polygon.map(toWorld);
    const center = toWorld(t.center);
    const outward = v2(t.outward[0], t.outward[1]);
    const tangent = v2(t.tangent[0], t.tangent[1]);
    const outerEdgeMid = toWorld(t.outerEdgeMid);
    const innerEdgeMid = toWorld(t.innerEdgeMid);
    const width = t.width * S;
    const depth = t.height * S;
    // The tile's pie wedge: rays from the centre through the two ends of its outer edge.
    const outerPts = polygon
      .filter((p) => (p.x - center.x) * outward.x + (p.z - center.z) * outward.z > 0.01)
      .sort((a, b) => a.x * tangent.x + a.z * tangent.z - (b.x * tangent.x + b.z * tangent.z));
    const first = outerPts[0];
    const last = outerPts[outerPts.length - 1];
    const wedge = interval(angleOf(first.x, first.z), angleOf(last.x, last.z));
    const dir = dirOf(wedge.mid);
    const edge = rayExit(outer, dir.x, dir.z);
    const front = edge + SITE_FRONT_GAP;
    return {
      index: t.index,
      side: t.side,
      slot: t.slot,
      isCorner: t.isCorner,
      polygon,
      face: insetPolygon(polygon, TILE_GAP),
      roam: insetPolygon(polygon, Math.min(width, depth) * 0.16),
      center,
      outward,
      tangent,
      yaw: yawFor(outward.x, outward.z),
      width,
      depth,
      innerEdgeMid,
      outerEdgeMid,
      site: {
        role: siteRole(board.tiles?.[t.index]),
        /** Front centre of the site, just beyond the board edge, on the wedge's centre ray. */
        origin: mul(dir, front),
        /** Radial direction (site-frame +z); the site frame's −z faces the board centre. */
        outward: dir,
        /** Site-frame +x on the ground. */
        tangent: v2(dir.z, -dir.x),
        yaw: yawFor(dir.x, dir.z),
        edge,
        front,
        width: t.isCorner ? width * 1.25 : width * 1.02,
        /** Modelling unit for this site's buildings (a share of the tile width, capped). */
        unit: t.isCorner ? Math.min(MAX_SITE_UNIT + 0.6, width * 0.42) : Math.min(MAX_SITE_UNIT, Math.max(1.8, width * 0.6)),
        depth: ringDepth,
        /** Angle of the site's centre ray around the board (radians, atan2(x, z)). */
        angle: wedge.mid,
        /** The tile's own pie wedge (angular interval). */
        wedge,
      },
    };
  });

  // Shared back-space: Zone 2 / Zone 3 intervals, widened into a neighbour's half where it leaves room.
  const n = tiles.length;
  const centreline = (tile) => tile.site.wedge.mid;
  tiles.forEach((tile, i) => {
    const prev = tiles[(i - 1 + n) % n];
    const next = tiles[(i + 1) % n];
    const own = tile.site.wedge;
    const takes = tile.site.role === 'monument' || tile.site.role === 'wonder';
    const sharesMid = (t) => t.site.role === 'prop';
    const sharesDeep = (t) => t.site.role === 'prop' || t.site.role === 'hub' || t.site.role === 'corner';
    const widen = (shares) => interval(takes && shares(prev) ? centreline(prev) : own.start, takes && shares(next) ? centreline(next) : own.end);
    tile.site.mid = widen(sharesMid);
    tile.site.deep = widen(sharesDeep);
    // Patch 2 fields, kept for anything still reading them.
    tile.site.halfAngle = own.half;
    tile.site.meanHalfAngle = own.half;
  });

  return {
    sides: board.sides,
    tilesPerSide: board.tilesPerSide,
    size: geo.size,
    apothem: S,
    innerApothem,
    ringApothem: S + ringDepth,
    ringDepth,
    outer,
    inner,
    normals,
    ringOuter,
    tiles,
    edge: geo.edge * S,
    depth: geo.depth * S,
    /** Radius of the board's outer corners. */
    boardRadius: S / Math.cos(Math.PI / board.sides),
    /** Radius that contains the board and every site (for cameras, shadows, fog). */
    worldRadius: (S + ringDepth) / Math.cos(Math.PI / board.sides),
    /** Radius where the continent horizon ring ends. */
    horizonRadius: (S + ZONES.horizonOuter) / Math.cos(Math.PI / board.sides),
  };
}

/** Slot offsets for several tokens sharing one tile (a small ring). */
export function tokenSlots(count, radius) {
  if (count <= 1) return [v2(0, 0)];
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return v2(Math.cos(a) * radius, Math.sin(a) * radius);
  });
}
