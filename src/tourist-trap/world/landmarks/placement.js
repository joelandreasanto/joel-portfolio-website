/* ============================================================================
   TOURIST TRAP — MONUMENT PLACEMENT (Patch 5A)
   With every landmark at its real-world size (world/scale.js) a monument no
   longer fits in the narrow pie wedge behind its own tile: the Colosseum is
   five tiles wide, Giza six. So monuments are packed instead:

   • each one starts right behind its own tile, its front at the showcase
     distance from the board edge, facing the board centre;
   • small monuments are placed first and take the front row; larger ones
     step back (and, if they must, a little to the side) until they touch
     nothing: other monuments, airports, corner buildings, tile props and
     the deep natural wonders all keep a clear margin;
   • the result reads like a real panorama: low sites up front, the towers,
     domes and pyramids rising behind them, each still on its tile's side of
     the board and visible from its tile.

   Footprints are a row of circles along the model's width (one circle for a
   compact model, up to five for a long one such as the Golden Gate), so
   wide models pack tightly without overlapping.

   Pure math, no Three.js.
   ============================================================================ */

import { ZONES, angleOf, outsideBoard, wrapPi } from '../layout.js';

/** Clear ground kept between two footprints (world units). */
export const PACK_MARGIN = 1.6;
/** How far a monument may step back from the showcase distance (world units). */
const MAX_PUSH = 140;
/** Sideways search, in multiples of its own tile's width. */
const LATERAL_STEPS = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3, -3];
/** Cost of one tile width sideways, against one unit of stepping back. */
const LATERAL_COST = 9;

/**
 * Footprint circles of a w × d rectangle (w across, d radially) centred at the origin of its frame.
 * @returns {{u:number, v:number, r:number}[]} u lateral, v radial offsets
 */
export function footprintCircles(hw, hd) {
  const n = Math.max(1, Math.min(5, Math.ceil(hw / Math.max(0.5, hd) - 0.25)));
  const rad = Math.max(hd, hw / n) * 1.04;
  if (n === 1) return [{ u: 0, v: 0, r: Math.hypot(hw, hd) * 0.92 }];
  const out = [];
  for (let i = 0; i < n; i += 1) out.push({ u: -hw + rad + ((2 * (hw - rad)) / (n - 1)) * i, v: 0, r: rad });
  return out;
}

/** World circles of a footprint centred at (cx, cz), facing the board centre. */
function worldCircles(cx, cz, circles) {
  const l = Math.hypot(cx, cz) || 1;
  const dx = cx / l;
  const dz = cz / l;
  // Lateral axis (site +x): (dz, −dx).
  return circles.map((c) => ({ x: cx + dz * c.u + dx * c.v, z: cz - dx * c.u + dz * c.v, r: c.r }));
}

/**
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 * @param {{index:number, hw:number, hd:number}[]} items monuments to place (half width / half depth, world units)
 * @param {{x:number, z:number, r:number}[]} obstacles circles already taken (props, hubs, corners)
 * @param {{start:number, end:number, dir:number, half:number, rFront:number, rBack:number}[]} sectors natural wonders' ground
 * @returns {Map<number, {x:number, z:number, yaw:number, push:number, lateral:number, circles:{x:number,z:number,r:number}[]}>}
 */
export function packMonuments(layout, items, obstacles, sectors) {
  const placed = [];
  const result = new Map();
  const taken = obstacles.map((o) => ({ ...o }));

  const inSector = (c) => {
    for (const s of sectors) {
      const r = Math.hypot(c.x, c.z);
      if (r + c.r < s.rFront || r - c.r > s.rBack) continue;
      const t = wrapPi(angleOf(c.x, c.z) - s.start) * s.dir;
      const pad = Math.asin(Math.min(1, (c.r + PACK_MARGIN) / Math.max(r, 1)));
      if (t >= -pad && t <= s.half * 2 + pad) return true;
    }
    return false;
  };
  const clear = (circles) => {
    for (const c of circles) {
      // Its front stays the showcase distance outside the board.
      if (outsideBoard(layout, c.x, c.z) - c.r < ZONES.showcase - 0.01) return false;
      for (const o of taken) if (Math.hypot(c.x - o.x, c.z - o.z) < c.r + o.r + PACK_MARGIN) return false;
      if (sectors.length && inSector(c)) return false;
    }
    return true;
  };

  // Small first: they take the front row, the giants step back behind them.
  const order = [...items].sort((a, b) => Math.max(a.hw, a.hd) - Math.max(b.hw, b.hd));
  for (const item of order) {
    const tile = layout.tiles[item.index];
    const dir = tile.site.outward;
    const tan = tile.site.tangent;
    const edge = tile.site.edge;
    const shape = footprintCircles(item.hw, item.hd);
    let best = null;
    for (const k of LATERAL_STEPS) {
      const lat = k * tile.width;
      const cost0 = Math.abs(k) * LATERAL_COST;
      if (best && cost0 >= best.cost) continue;
      // The nearest radius whose front clears the showcase line, then step back from there.
      for (let push = 0; push <= MAX_PUSH; push += 0.75) {
        const cost = cost0 + push;
        if (best && cost >= best.cost) break;
        const rho = edge + ZONES.showcase + item.hd + push;
        const cx = dir.x * rho + tan.x * lat;
        const cz = dir.z * rho + tan.z * lat;
        const circles = worldCircles(cx, cz, shape);
        if (!clear(circles)) continue;
        best = { x: cx, z: cz, push, lateral: lat, cost, circles };
        break;
      }
    }
    if (!best) {
      // Nowhere clear (a very crowded board): straight behind its tile, as far back as allowed.
      const rho = edge + ZONES.showcase + item.hd + MAX_PUSH;
      const cx = dir.x * rho;
      const cz = dir.z * rho;
      best = { x: cx, z: cz, push: MAX_PUSH, lateral: 0, cost: Infinity, circles: worldCircles(cx, cz, shape) };
    }
    best.yaw = Math.atan2(best.x, best.z);
    placed.push(best);
    taken.push(...best.circles);
    result.set(item.index, best);
  }
  return result;
}
