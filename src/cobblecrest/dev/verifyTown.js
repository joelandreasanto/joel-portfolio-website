/* ============================================================================
   COBBLECREST — AUTOMATED VERIFICATION SCRIPT (TERRACED 440m ALPINE CITY!)
   Verifies:
   - 14 furnished enterable + 125+ exterior buildings, 30+ doors, 3 bridges
   - ZERO trees near any doorway or clipping any building
   - ZERO intersecting / merging interior staircases (separate parallel lanes!)
   - ZERO stuck spawns OR stuck outdoor waypoints across all 3 play radii!
   - Elevated Plaza (+4.2m) -> East Grand Stairway -> Canal Bridge (0.45m) -> Modern (+1.8m)
   - West Old Town (+2.2m) -> Grand Castle Stairway -> Castle Citadel (+10.2m)!
   - Closed vs Open Gothic Cathedral doors, Hide & Seek LOS, 12 relics & 5 modes!
   ============================================================================ */

import assert from 'node:assert/strict';
import { PLAY_RADII, TOWN_LAYOUT } from '../data/townLayout.js';
import { TOWN_MODES, createModeState, getCtfFlagBases, getWaypointsInRadius } from '../engine/townModes.js';
import { findNearestDoor, hasLineOfSight, stepPlayerPhysics } from '../world/townPhysics.js';

const L = TOWN_LAYOUT;

// 1. Scale & landmarks
assert.equal(L.enterableBuildings.length, 14, 'Expected 14 furnished enterable landmarks/houses');
assert.ok(L.exteriorBuildings.length >= 120, `Expected >=120 exterior buildings, got ${L.exteriorBuildings.length}`);
assert.ok(L.doors.length >= 30, `Expected >=30 swinging doors, got ${L.doors.length}`);
assert.equal(L.bridges.length, 3, 'Expected 3 walkable canal bridges');
assert.equal(L.relics.length, 12, 'Expected 12 discoverable town relics');
assert.ok(L.cityStairs.length >= 12, 'Expected >=12 grand cobblestone city stairways');

// 2. STRICT GUARD: ZERO interior staircases inside any building may horizontally overlap!
for (const b of L.enterableBuildings) {
  const bRamps = L.ramps.filter((r) => r.buildingId === b.id);
  for (let i = 0; i < bRamps.length; i += 1) {
    for (let j = i + 1; j < bRamps.length; j += 1) {
      const a = bRamps[i];
      const c = bRamps[j];
      const overlapX = a.minX < c.maxX - 0.05 && a.maxX > c.minX + 0.05;
      const overlapY = Math.min(a.yEnd, c.yEnd) > Math.max(a.yStart, c.yStart) + 0.05;
      assert.equal(
        overlapX && overlapY,
        false,
        `Intersecting interior stairs detected in ${b.id} (${a.id} vs ${c.id})!`
      );
    }
  }
}

// 3. STRICT GUARD: ZERO trees blocking any door or clipping any building!
for (const tr of L.trees) {
  for (const d of L.doors) {
    const dist = Math.hypot(tr.x - d.x, tr.z - d.z);
    assert.ok(dist >= 5.5, `Tree at (${tr.x.toFixed(1)},${tr.z.toFixed(1)}) too close (${dist.toFixed(1)}m) to ${d.id}`);
  }
  for (const fp of L.footprints) {
    const inside = tr.x > fp.minX - 1.5 && tr.x < fp.maxX + 1.5 && tr.z > fp.minZ - 1.5 && tr.z < fp.maxZ + 1.5;
    assert.equal(inside, false, `Tree clips building ${fp.id}`);
  }
}

// 4. STRICT GUARD: EVERY spawn AND EVERY outdoor waypoint can move freely (ZERO stuck spawns!)
const doorMap = new Map();
for (const d of L.doors) doorMap.set(d.id, false);

for (const sp of L.spawns) {
  const body = { x: sp.x, y: sp.y, z: sp.z, vy: 0, onGround: true };
  stepPlayerPhysics(body, 0.25, 0, 0.016, L, doorMap, 68);
  assert.ok(Math.abs(body.x - (sp.x + 0.25)) < 0.05, `Spawn (${sp.x},${sp.z}) was blocked`);
}

for (const wp of L.waypoints.filter((w) => !w.indoor)) {
  const dirs = [
    [0.2, 0],
    [-0.2, 0],
    [0, 0.2],
    [0, -0.2],
  ];
  let freeDirs = 0;
  for (const [dx, dz] of dirs) {
    const b = { x: wp.x, y: wp.y, z: wp.z, vy: 0, onGround: true };
    stepPlayerPhysics(b, dx, dz, 0.016, L, doorMap, 192);
    if (Math.hypot(b.x - wp.x, b.z - wp.z) > 0.12) freeDirs += 1;
  }
  assert.ok(freeDirs >= 2, `Outdoor waypoint (${wp.x},${wp.y},${wp.z}) appears trapped (only ${freeDirs} free dirs)!`);
}

// 5. Verify Closed vs Open Gothic Cathedral Door at High Plaza y = +4.2m!
const cathDoor = L.doors.find((d) => d.id === 'gothic_cathedral_door_S');
assert.ok(cathDoor && cathDoor.y >= 4.2, 'Gothic Cathedral portal must sit on +4.2m Plaza');

const wClosed = { x: cathDoor.x, y: 4.2, z: cathDoor.z + 1.2, vy: 0, onGround: true };
for (let i = 0; i < 40; i += 1) stepPlayerPhysics(wClosed, 0, -0.1, 0.02, L, doorMap, 128);
assert.ok(wClosed.z > cathDoor.z, 'Closed Cathedral door must block entry');

assert.equal(findNearestDoor(wClosed.x, wClosed.y, wClosed.z, L, 3.2)?.id, cathDoor.id);
doorMap.set(cathDoor.id, true);

const wOpen = { x: cathDoor.x, y: 4.2, z: cathDoor.z + 1.2, vy: 0, onGround: true };
for (let i = 0; i < 45; i += 1) stepPlayerPhysics(wOpen, 0, -0.1, 0.02, L, doorMap, 128);
assert.ok(wOpen.z < cathDoor.z - 1.5, 'Open Cathedral door should allow entering nave');

// 6. Verify walking DOWN the East Plaza Grand Stairway (+4.2m -> 0.45m), ACROSS Canal Bridge, & UP to Modern Ridge (+1.8m)!
const traveler = { x: 46, y: 4.2, z: 0, vy: 0, onGround: true };
for (let i = 0; i < 400; i += 1) stepPlayerPhysics(traveler, 0.1, 0, 0.02, L, doorMap, 192);
assert.ok(traveler.x >= 80 && traveler.y >= 1.7, `Cross-canal terrace walk failed: x=${traveler.x.toFixed(1)}, y=${traveler.y.toFixed(2)}`);

// 7. Verify climbing Grand Castle Stairway (+2.2m -> +10.2m Citadel!)
const castleRamp = L.ramps.find((r) => r.id === 'castle_hill_ramp');
const climber = {
  x: (castleRamp.minX + castleRamp.maxX) * 0.5,
  y: 2.2,
  z: castleRamp.maxZ + 0.5,
  vy: 0,
  onGround: true,
};
for (let i = 0; i < 240; i += 1) stepPlayerPhysics(climber, 0, -0.1, 0.02, L, doorMap, 192);
assert.ok(climber.y >= 10.0, `Castle climber should reach +10.2m plateau, got ${climber.y.toFixed(2)}`);

// 8. Verify Hide & Seek LOS & all 3 radii + 5 modes
assert.equal(hasLineOfSight(-10, 5.7, 10, 10, 5.7, 10, L, doorMap), true);
assert.equal(hasLineOfSight(0, 5.7, -20, 0, 5.7, -66, L, doorMap), false);

const mockPlayers = [
  { id: 'p1', name: 'Joel', team: 'red' },
  { id: 'p2', name: 'Clara', team: 'blue' },
  { id: 'p3', name: 'Lukas', team: 'red' },
];
for (const r of PLAY_RADII) {
  const wps = getWaypointsInRadius(L, r.radius);
  assert.ok(wps.length >= 16);
  const bases = getCtfFlagBases(r.radius);
  assert.ok(Math.hypot(bases.red.x, bases.red.z) < r.radius);
  assert.ok(Math.hypot(bases.blue.x, bases.blue.z) < r.radius);
  for (const m of TOWN_MODES) {
    const st = createModeState(m.id, mockPlayers, r.radius);
    assert.equal(st.modeId, m.id);
  }
}

console.log(
  `Cobblecrest Terraced City verification OK: ${L.enterableBuildings.length} furnished enterable + ${L.exteriorBuildings.length} exterior (${L.enterableBuildings.length + L.exteriorBuildings.length} buildings), ${L.cityStairs.length} city stairways, zero overlapping stairs, zero stuck waypoints, zero door-blocking trees, 12 relics, 3 radii & 5 modes passed.`
);
