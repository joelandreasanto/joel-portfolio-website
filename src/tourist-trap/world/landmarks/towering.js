/* ============================================================================
   TOURIST TRAP — MONUMENT SCALE (Patch 2)
   How much taller each landmark stands than its Phase 4 model, and how far
   its shape may stretch to get there. Landmarks are modelled in a site frame
   1 unit wide; here each one is scaled up (2.5×–3.5× taller) while its
   footprint stays inside the room its site has between the neighbours:
   a uniform scale first, then, where the room runs out, a vertical stretch
   that natural forms (mountains, cliffs, falls) hide well and buildings only
   a little.

   `targetHeight` (world units) is what an added .glb model is scaled to, so
   a sculpted model replaces the procedural one at the same towering size.

   Patch 3: the fit no longer lets monuments spill towards their neighbours.
   fitToWedge() keeps every model strictly inside its pie wedge (see
   world/layout.js), in its depth zone, and hands the .glb loader the
   largest footprint radius that still fits there.

   Patch 4B (true proportions, Tier 2): no more vertical stretch for
   buildings and statues (a model keeps exactly the proportions it was
   modelled with; natural forms may stretch by a hair), and no more pushing
   back: every monument's front stands at ZONES.showcase from the board
   edge, so the ring of monuments reads as one consistent showcase.
   ============================================================================ */

import { WEDGE_MARGIN, ZONES, dirOf, outsideBoard, rayExit } from '../layout.js';

/** Shape kinds: how far a model may be stretched upwards beyond its uniform scale (Patch 4B: true proportions). */
export const STRETCH = { natural: 1.1, mixed: 1, statue: 1, rigid: 1 };

/** Landmark id → [tower factor (height ×), shape kind]. */
export const TOWER = {
  // Africa & Middle East
  'el-jem': [2.6, 'rigid'],
  deadvlei: [2.6, 'natural'],
  'victoria-falls': [2.9, 'natural'],
  kilimanjaro: [3.3, 'natural'],
  'ait-benhaddou': [2.6, 'mixed'],
  baalbek: [2.8, 'rigid'],
  petra: [3.0, 'natural'],
  giza: [3.0, 'rigid'],
  luxor: [2.6, 'rigid'],
  // Asia
  'ha-long-bay': [2.9, 'natural'],
  'angkor-wat': [2.7, 'rigid'],
  mehrangarh: [2.8, 'mixed'],
  'golden-temple': [2.5, 'rigid'],
  sigiriya: [3.2, 'natural'],
  'great-wall': [2.6, 'natural'],
  'fushimi-inari': [2.6, 'mixed'],
  himeji: [2.8, 'rigid'],
  'mt-fuji': [3.5, 'natural'],
  // Oceania & Pacific
  'rapa-nui': [2.8, 'statue'],
  'twelve-apostles': [3.0, 'natural'],
  uluru: [2.8, 'natural'],
  'milford-sound': [3.2, 'natural'],
  'bora-bora': [3.2, 'natural'],
  // The Americas
  'chichen-itza': [2.8, 'rigid'],
  'angel-falls': [3.3, 'natural'],
  'cristo-redentor': [3.2, 'mixed'],
  iguazu: [2.7, 'natural'],
  'fitz-roy': [3.3, 'natural'],
  'machu-picchu': [3.0, 'mixed'],
  arequipa: [2.7, 'mixed'],
  'isla-del-sol': [2.6, 'natural'],
  'lake-louise': [3.2, 'natural'],
  yellowstone: [2.6, 'natural'],
  yosemite: [3.2, 'natural'],
  'grand-canyon': [3.0, 'natural'],
  'golden-gate': [2.8, 'rigid'],
  'statue-of-liberty': [3.3, 'statue'],
  // Europe
  'cliffs-of-dover': [3.0, 'natural'],
  'mont-saint-michel': [3.0, 'mixed'],
  neuschwanstein: [3.0, 'mixed'],
  acropolis: [2.8, 'mixed'],
  colosseum: [2.6, 'rigid'],
  'ponte-vecchio': [2.5, 'rigid'],
  'st-peters': [3.0, 'rigid'],
  matterhorn: [3.5, 'natural'],
};

/** Patch 3 additions (procedural stand-ins until their .glb models arrive). */
Object.assign(TOWER, {
  sagrada_familia: [3.2, 'rigid'],
  stonehenge: [2.2, 'rigid'],
  'sydney-opera-house': [2.4, 'rigid'],
});

/** Corners grow nicely so they anchor the board with architectural presence. */
export const SPECIAL_TOWER = [2.15, 'rigid'];
/** Patch 8: foreground special tiles (taxis, bazaar, border control, clinic, kiosks) have crisp, lively presence. */
export const PROP_TOWER = [1.85, 'rigid'];
/** Patch 2's push-back allowance (Patch 4B: monuments no longer step back; kept for reference). */
export const MAX_PUSH = 0;

export function towerOf(tile) {
  if (tile.kind === 'attraction') return TOWER[tile.landmarkId] ?? [2.8, 'mixed'];
  if (tile.isCorner || tile.kind === 'airport') return SPECIAL_TOWER;
  return PROP_TOWER;
}

/** Zone a site's model is fitted into: front offset, back limit (from the board edge) and the interval it may use. */
export function zoneOf(site) {
  switch (site.role) {
    case 'prop':
      return { front: ZONES.apron, back: ZONES.propBack, iv: site.wedge, maxPush: 0 };
    case 'hub':
    case 'corner':
      return { front: ZONES.apron, back: ZONES.hubBack, iv: site.wedge, maxPush: 6 };
    default:
      // Patch 4B: one showcase distance for every monument (no push back into the distance).
      return { front: ZONES.showcase, back: ZONES.deepBack, iv: site.mid, maxPush: 0 };
  }
}

/**
 * Patch 3: fits a normalised site model strictly inside its pie wedge.
 * The model's footprint (every mesh, its own trees and water included) is
 * a box in the site frame; turned to face the board centre on the zone
 * interval's centre ray, its front corners are the closest it comes to the
 * interval's boundary rays, so the fit is:
 *   half-width + WEDGE_MARGIN ≤ front radius × tan(interval half-angle).
 * The model first steps back (up to maxPush) to reach its full towering
 * size; if that is still too wide it shrinks, and a vertical stretch (by
 * shape kind) keeps most of its height. Its front corners also stay at
 * least the zone's front offset outside the board's edge, and its back
 * inside the zone.
 * @param {{min:{x:number,y:number,z:number}, max:{x:number,y:number,z:number}}} box every mesh (site units)
 * @param {object} site layout site
 * @param {[number, string]} tower
 * @param {object} layout (outer polygon, normals, apothem)
 */
export function fitToWedge(box, site, [tower, kind], layout) {
  const { front, back, iv, maxPush } = zoneOf(site);
  const unit = site.unit;
  const c = dirOf(iv.mid);
  const t = { x: c.z, z: -c.x };
  const edgeC = rayExit(layout.outer, c.x, c.z);
  const tanH = Math.tan(iv.half);
  const shift = box.min.z;
  const hw = Math.max(Math.abs(box.min.x), Math.abs(box.max.x), 0.04);
  const depth = Math.max(0.02, box.max.z - box.min.z);
  const target = tower * unit;

  // Smallest front radius whose two front corners stand `front` outside the board.
  const frontFor = (s) => {
    let rf = edgeC + front;
    for (let i = 0; i < 12; i += 1) {
      const w = hw * s;
      const worst = Math.min(outsideBoard(layout, c.x * rf + t.x * w, c.z * rf + t.z * w), outsideBoard(layout, c.x * rf - t.x * w, c.z * rf - t.z * w));
      if (worst >= front - 1e-3) break;
      rf += front - worst;
    }
    return rf;
  };
  const widthAt = (rf) => Math.max(0.01, (rf * tanH - WEDGE_MARGIN) / hw);

  let s = target;
  let rf = frontFor(s);
  if (widthAt(rf) < s) {
    const need = (s * hw + WEDGE_MARGIN) / tanH;
    if (need - rf <= maxPush) rf = need;
    else {
      rf += maxPush;
      s = widthAt(rf);
      rf = Math.max(frontFor(s), rf);
    }
  }
  // Stay inside the zone radially.
  const backLimit = edgeC + back;
  if (rf + depth * s > backLimit) s = Math.max(0.05, Math.min(s, (backLimit - rf) / depth));
  s = Math.min(s, widthAt(rf));
  const u = s / unit;
  const v = Math.min(STRETCH[kind] ?? 1.2, Math.max(1, target / s));
  const height = box.max.y * s * v;
  const centreDepth = rf + ((box.min.z + box.max.z) / 2 - shift) * s;
  const centreLat = ((box.min.x + box.max.x) / 2) * s;
  const center = { x: c.x * centreDepth + t.x * centreLat, z: c.z * centreDepth + t.z * centreLat };
  const radius = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * 0.5 * s;
  // A .glb that replaces this model must fit the same wedge round the same centre.
  const maxRadius = Math.max(0.3, Math.min((centreDepth * tanH) / (1 + tanH) - WEDGE_MARGIN, centreDepth - (edgeC + front)));
  return { u, v, s, shift, rf, front: rf, back: rf + depth * s, height, center, radius, maxRadius, dir: c, yaw: Math.atan2(c.x, c.z), halfWidth: hw * s };
}
