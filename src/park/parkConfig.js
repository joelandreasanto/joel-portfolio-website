/* ============================================================================
   ZEN 3D PARK — LAYOUT, PROPORTIONS & COLLISION CONFIG
   - Far-stretching golden-hour Zen park (~210m walkable diameter, 520m horizon)
   - Realistic 1.8m avatar vs 2-3 story buildings (10-19m tall, 22-30m wide)
   - Preserves classic layout: central fountain plaza, 5 radial avenues,
     grand outer circular ring promenade, 5 pentagonal buildings + South monument
   ============================================================================ */

export const PARK_WALK_RADIUS = 102;
export const PLAZA_RADIUS = 15.5;
export const FOUNTAIN_RADIUS = 6.2;
export const RING_INNER = 54.0;
export const RING_OUTER = 60.0;
export const RING_MID = (RING_INNER + RING_OUTER) * 0.5;
export const BUILDING_RING_R = 76.5;
export const AVENUE_HALF_WIDTH = 3.2;

// 5 pentagonal buildings arranged symmetrically around the grand ring road
// Angle 0 = North (-Z), clockwise: 0°, 72°, 144°, 216° (-144°), 288° (-72°)
const DEG = Math.PI / 180;

function polarBuilding(id, degFromNorth, color, halfW, halfD, forecourtDepth = 10) {
  const rad = degFromNorth * DEG;
  const x = Math.sin(rad) * BUILDING_RING_R;
  const z = -Math.cos(rad) * BUILDING_RING_R;
  // Facing angle toward the central fountain (0, 0)
  const facingYaw = Math.atan2(-x, -z);
  return {
    id,
    x: Number(x.toFixed(2)),
    z: Number(z.toFixed(2)),
    deg: degFromNorth,
    facingYaw,
    color,
    halfW,
    halfD,
    forecourtDepth,
  };
}

export const PARK_BUILDINGS = [
  // North: ETH Zurich Hauptgebäude (wide classical wings + forecourt + cupola)
  polarBuilding('employers', 0, 0x38bdf8, 16.5, 9.2, 13.5),
  // East-Northeast: Modern Glass Gallery Pavilion
  polarBuilding('photography', 72, 0x2dd4bf, 13.5, 8.2, 11.5),
  // Southeast: Zen Timber & Glass Design Atelier / Engineering Observatory
  polarBuilding('projects', 144, 0xf59e0b, 13.0, 8.2, 11.5),
  // Southwest: Modern International Glass Airport Terminal + Jetbridge + Plane
  polarBuilding('travels', -144, 0x10b981, 16.8, 9.0, 12.0),
  // West-Northwest: Historic Old-City Post Office (Alte Post)
  polarBuilding('contact', -72, 0x818cf8, 12.2, 7.6, 11.0),
];

export const PARK_MONUMENT = {
  id: 'about',
  x: 0,
  z: 36.5,
  color: 0x2dd4bf,
  basinRadius: 5.4,
  gardenRadius: 8.6,
};

// Tranquil Zen Koi Ponds nestled cleanly in the NE & NW grassy wedges
export const KOI_PONDS = [
  { x: 22.5, z: -29.5, rx: 9.2, rz: 6.4, rot: 0.42 },
  { x: -22.5, z: -29.5, rx: 9.2, rz: 6.4, rot: -0.42 },
];

// Raked Karesansui dry-stone zen gardens in the E & W wedges
export const ZEN_SAND_GARDENS = [
  { x: 34.0, z: 9.5, rx: 8.0, rz: 5.4, rot: -0.28 },
  { x: -34.0, z: 9.5, rx: 8.0, rz: 5.4, rot: 0.28 },
];

export function distPointToSegment2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

/**
 * Transform world (x, z) into a building's local space where +Z faces the fountain
 * and +X is to the right when looking out from the building toward the fountain.
 */
export function worldToBuildingLocal(x, z, b) {
  const dx = x - b.x;
  const dz = z - b.z;
  const c = Math.cos(-b.facingYaw);
  const s = Math.sin(-b.facingYaw);
  return {
    lx: dx * c - dz * s,
    lz: dx * s + dz * c,
  };
}

/**
 * Check if a point is inside an elliptical garden feature (pond or sand garden) with margin.
 */
export function isInsideEllipse(x, z, feature, margin = 0) {
  const dx = x - feature.x;
  const dz = z - feature.z;
  const c = Math.cos(-feature.rot);
  const s = Math.sin(-feature.rot);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  const rx = feature.rx + margin;
  const rz = feature.rz + margin;
  return (lx * lx) / (rx * rx) + (lz * lz) / (rz * rz) <= 1.0;
}

/**
 * Strict clearance check so ZERO trees or bushes ever spawn on any path,
 * plaza, ring road, forecourt, monument garden, pond, or building footprint.
 */
export function isClearForVegetation(x, z, extraMargin = 0) {
  const r = Math.hypot(x, z);
  // Central fountain plaza
  if (r < PLAZA_RADIUS + 2.6 + extraMargin) return false;
  // Grand circular ring promenade
  if (r > RING_INNER - 2.6 - extraMargin && r < RING_OUTER + 2.6 + extraMargin) return false;

  // South Zen garden path (from plaza through monument to south ring road)
  if (Math.abs(x) < 3.4 + extraMargin && z > PLAZA_RADIUS - 2 && z < RING_INNER + 2) return false;

  // About Me Monument & Zen reflecting garden
  if (Math.hypot(x - PARK_MONUMENT.x, z - PARK_MONUMENT.z) < PARK_MONUMENT.gardenRadius + 2.2 + extraMargin) {
    return false;
  }

  // Koi ponds & raked Zen sand gardens
  for (const pond of KOI_PONDS) {
    if (isInsideEllipse(x, z, pond, 2.5 + extraMargin)) return false;
  }
  for (const sg of ZEN_SAND_GARDENS) {
    if (isInsideEllipse(x, z, sg, 2.2 + extraMargin)) return false;
  }

  // 5 radial avenues + building footprints + entrance forecourts
  for (const b of PARK_BUILDINGS) {
    // Radial avenue from center to building entrance
    if (distPointToSegment2D(x, z, 0, 0, b.x, b.z) < AVENUE_HALF_WIDTH + 2.5 + extraMargin) {
      return false;
    }
    const { lx, lz } = worldToBuildingLocal(x, z, b);
    // Building body + generous perimeter breathing room
    if (
      Math.abs(lx) < b.halfW + 3.8 + extraMargin &&
      lz > -(b.halfD + 4.2 + extraMargin) &&
      lz < b.halfD + b.forecourtDepth + 3.0 + extraMargin
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Checks whether the visitor avatar can walk at world (x, z).
 * Allows walking right onto forecourts and up to building steps,
 * while preventing clipping into building walls, fountain, ponds, or statue basin.
 */
export function isWalkablePoint(x, z) {
  const r = Math.hypot(x, z);
  if (r < FOUNTAIN_RADIUS + 0.65) return false;
  if (r > PARK_WALK_RADIUS) return false;

  // About Me monument basin
  if (Math.hypot(x - PARK_MONUMENT.x, z - PARK_MONUMENT.z) < PARK_MONUMENT.basinRadius + 0.45) {
    return false;
  }

  // Koi ponds (walk around the shoreline)
  for (const pond of KOI_PONDS) {
    if (isInsideEllipse(x, z, pond, 0.45)) return false;
  }

  // Building physical footprints (allow stepping up onto front forecourt right to entrance steps!)
  for (const b of PARK_BUILDINGS) {
    const { lx, lz } = worldToBuildingLocal(x, z, b);
    if (Math.abs(lx) < b.halfW + 0.5 && lz > -(b.halfD + 0.6) && lz < b.halfD + 0.5) {
      return false;
    }
  }

  return true;
}

/**
 * Checks whether the avatar is close enough to a building or monument to show the Enter prompt.
 */
export function findNearbyLandmark(x, z) {
  // Check monument first
  if (Math.hypot(x - PARK_MONUMENT.x, z - PARK_MONUMENT.z) < PARK_MONUMENT.gardenRadius + 2.6) {
    return PARK_MONUMENT.id;
  }
  // Check buildings (especially generous on their front forecourt side!)
  for (const b of PARK_BUILDINGS) {
    const { lx, lz } = worldToBuildingLocal(x, z, b);
    if (
      Math.abs(lx) < b.halfW + 4.0 &&
      lz > -(b.halfD + 3.5) &&
      lz < b.halfD + b.forecourtDepth + 4.5
    ) {
      return b.id;
    }
  }
  return null;
}
