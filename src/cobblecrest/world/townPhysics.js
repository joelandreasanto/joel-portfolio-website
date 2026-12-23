/* ============================================================================
   COBBLECREST — AIRTIGHT 3D TOWN PHYSICS, STAIR CLIMBING, DOORS & RAYCASTING
   - Player capsule approximated cleanly as cylinder radius `0.42m`, height `1.75m`
   - Resolves multi-story floors, smooth staircase ramps, sliding AABB walls,
     dynamic swinging doors (blocking ONLY when closed), jump/gravity, and
     circular Play Radius containment centered on Main Plaza `(0, 0)`!
   - Exact ray-vs-AABB intersection for Hide & Seek unobstructed line-of-sight
     and Bow & Arrow wall/floor collision!
   ============================================================================ */

export const PLAYER_RADIUS = 0.42;
export const PLAYER_HEIGHT = 1.75;
export const PLAYER_EYE_HEIGHT = 1.54;
export const GRAVITY = -22.0;
export const JUMP_SPEED = 8.4;

/**
 * Computes exact support ground/floor/stair elevation directly under `(x, z)`
 * reachable from current foot elevation `curY` (supports stepping up stairs
 * up to `0.65m` per step and multi-story buildings without teleporting to roofs!).
 */
export function getSupportY(x, z, curY, layout) {
  let bestY = 0;

  // 1. Check solid walkable floor slabs (ground floors, 2nd/3rd floors, rooftops, Castle Hill!)
  for (const f of layout.floors) {
    if (x + PLAYER_RADIUS * 0.65 < f.minX || x - PLAYER_RADIUS * 0.65 > f.maxX) continue;
    if (z + PLAYER_RADIUS * 0.65 < f.minZ || z - PLAYER_RADIUS * 0.65 > f.maxZ) continue;
    if (f.maxY <= curY + 0.72 && f.maxY > bestY) {
      bestY = f.maxY;
    }
  }

  // 2. Check climbable staircases & Grand City Stairways (supports BOTH X and Z axes!)
  for (const r of layout.ramps) {
    if (x + PLAYER_RADIUS * 0.4 < r.minX || x - PLAYER_RADIUS * 0.4 > r.maxX) continue;
    if (z + PLAYER_RADIUS * 0.4 < r.minZ || z - PLAYER_RADIUS * 0.4 > r.maxZ) continue;
    let frac;
    if (r.axis === 'x') {
      const span = Math.max(0.01, r.maxX - r.minX);
      frac = r.dir < 0 ? (r.maxX - x) / span : (x - r.minX) / span;
    } else {
      const span = Math.max(0.01, r.maxZ - r.minZ);
      frac = r.dir < 0 ? (r.maxZ - z) / span : (z - r.minZ) / span;
    }
    const clamped = Math.max(0, Math.min(1, frac));
    const rampY = r.yStart + (r.yEnd - r.yStart) * clamped;
    if (rampY <= curY + 1.15 && rampY >= curY - 1.5 && rampY > bestY) {
      bestY = rampY;
    }
  }

  return bestY;
}

/**
 * Checks whether a horizontal cylinder at `(x, z)` spanning `[y + 0.35, y + PLAYER_HEIGHT - 0.1]`
 * overlaps an AABB collider.
 */
function overlapsCollider(x, y, z, radius, b) {
  const foot = y + 0.36;
  const head = y + PLAYER_HEIGHT - 0.08;
  if (head <= b.minY || foot >= b.maxY) return false;
  const closestX = Math.max(b.minX, Math.min(x, b.maxX));
  const closestZ = Math.max(b.minZ, Math.min(z, b.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

/**
 * Steps a player body `(x, y, z, vy)` smoothly by `(dx, dz)` over `dt` seconds
 * with sliding wall collision, closed-door blocking, stair climbing, jump/gravity,
 * and circular Play Radius clamping!
 */
export function stepPlayerPhysics(body, moveX, moveZ, dt, layout, doorStateMap, playRadius) {
  const prevY = body.y;

  // 1. Horizontal move with separate X / Z axis resolution for buttery wall sliding!
  const tryMoveAxis = (nx, nz) => {
    let blocked = false;
    for (const b of layout.colliders) {
      if (overlapsCollider(nx, body.y, nz, PLAYER_RADIUS, b)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) {
      for (const d of layout.doors) {
        if (doorStateMap.get(d.id)) continue; // open door -> pass right through!
        if (overlapsCollider(nx, body.y, nz, PLAYER_RADIUS, d.collider)) {
          blocked = true;
          break;
        }
      }
    }
    // Solid Terrace Retaining Walls: block walking into a cliff side higher than 0.85m above feet!
    if (!blocked && layout.terraces) {
      for (const t of layout.terraces) {
        if (t.y <= body.y + 0.85) continue;
        const tb = { minX: t.minX, maxX: t.maxX, minY: 0, maxY: t.y, minZ: t.minZ, maxZ: t.maxZ };
        if (overlapsCollider(nx, body.y, nz, PLAYER_RADIUS, tb)) {
          blocked = true;
          break;
        }
      }
    }
    return !blocked;
  };

  if (Math.abs(moveX) > 1e-5 && tryMoveAxis(body.x + moveX, body.z)) {
    body.x += moveX;
  }
  if (Math.abs(moveZ) > 1e-5 && tryMoveAxis(body.x, body.z + moveZ)) {
    body.z += moveZ;
  }

  // 2. Soft circular Play Radius containment centered on Main Plaza `(0, 0)`!
  const maxR = Math.max(18, playRadius - 0.8);
  const distSq = body.x * body.x + body.z * body.z;
  if (distSq > maxR * maxR) {
    const dist = Math.sqrt(distSq);
    body.x = (body.x / dist) * maxR;
    body.z = (body.z / dist) * maxR;
  }

  // 3. Vertical gravity, jumping & smooth stair/floor landing
  body.vy += GRAVITY * dt;
  body.y += body.vy * dt;

  const supportY = getSupportY(body.x, body.z, Math.max(prevY, body.y), layout);
  if (body.y <= supportY + 0.04 && body.vy <= 0.2) {
    body.y = supportY;
    body.vy = 0;
    body.onGround = true;
  } else if (body.onGround && body.vy <= 0 && Math.abs(body.y - supportY) < 0.52) {
    // Keep feet glued gently when walking down stairs
    body.y = supportY;
    body.vy = 0;
    body.onGround = true;
  } else {
    body.onGround = false;
  }

  // Ceiling bump check (don't jump through upper floor slabs!)
  if (body.vy > 0) {
    for (const f of layout.floors) {
      if (body.x < f.minX || body.x > f.maxX || body.z < f.minZ || body.z > f.maxZ) continue;
      if (prevY + PLAYER_HEIGHT <= f.minY + 0.12 && body.y + PLAYER_HEIGHT >= f.minY) {
        body.y = f.minY - PLAYER_HEIGHT;
        body.vy = 0;
        break;
      }
    }
  }

  return body;
}

/**
 * Finds the nearest interactive door within `maxDist` meters of `(x, y, z)`.
 */
export function findNearestDoor(x, y, z, layout, maxDist = 3.2) {
  let best = null;
  let bestD = maxDist;
  for (const d of layout.doors) {
    const dy = Math.abs(y - d.y);
    if (dy > 2.4) continue;
    const dist = Math.hypot(x - d.x, z - d.z);
    if (dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  return best;
}

/**
 * Slab-method ray-vs-AABB intersection returning `t` in `[0, maxDist]` or `-1` if miss.
 */
function rayHitsBox(ox, oy, oz, dx, dy, dz, maxDist, b) {
  let tmin = 0;
  let tmax = maxDist;

  const axes = [
    [ox, dx, b.minX, b.maxX],
    [oy, dy, b.minY, b.maxY],
    [oz, dz, b.minZ, b.maxZ],
  ];
  for (const [o, d, mn, mx] of axes) {
    if (Math.abs(d) < 1e-7) {
      if (o < mn || o > mx) return -1;
    } else {
      let t1 = (mn - o) / d;
      let t2 = (mx - o) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return -1;
    }
  }
  return tmin >= 0 && tmin <= maxDist ? tmin : -1;
}

/**
 * Exact 3D raycast against all town walls, closed doors, floors & ground (`y = 0`).
 * Returns `{ hit: boolean, dist: number, tag?: string }`.
 * Used for:
 *  - Hide & Seek unobstructed 2-second center-screen gaze lock!
 *  - Bow & Arrow wall/ground impact detection!
 *  - 3rd-person camera anti-clipping pull-in!
 */
export function raycastTown(ox, oy, oz, dirX, dirY, dirZ, maxDist, layout, doorStateMap) {
  let bestT = maxDist;
  let hitTag = null;

  // Ground plane y = 0
  if (dirY < -1e-5 && oy > 0) {
    const tg = -oy / dirY;
    if (tg >= 0 && tg < bestT) {
      bestT = tg;
      hitTag = 'ground';
    }
  }

  for (const b of layout.colliders) {
    const t = rayHitsBox(ox, oy, oz, dirX, dirY, dirZ, bestT, b);
    if (t >= 0 && t < bestT) {
      bestT = t;
      hitTag = b.tag || 'wall';
    }
  }

  for (const f of layout.floors) {
    const t = rayHitsBox(ox, oy, oz, dirX, dirY, dirZ, bestT, f);
    if (t >= 0 && t < bestT) {
      bestT = t;
      hitTag = 'floor';
    }
  }

  for (const d of layout.doors) {
    if (doorStateMap.get(d.id)) continue;
    const t = rayHitsBox(ox, oy, oz, dirX, dirY, dirZ, bestT, d.collider);
    if (t >= 0 && t < bestT) {
      bestT = t;
      hitTag = 'door';
    }
  }

  return { hit: Boolean(hitTag), dist: bestT, tag: hitTag };
}

/**
 * Checks whether there is clean unobstructed 3D line-of-sight between two world points.
 */
export function hasLineOfSight(ax, ay, az, bx, by, bz, layout, doorStateMap) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.05) return true;
  const res = raycastTown(ax, ay, az, dx / len, dy / len, dz / len, len - 0.15, layout, doorStateMap);
  return !res.hit;
}
