/* ============================================================================
   COBBLECREST — AUTOMATED VERIFICATION SCRIPT
   Verifies building counts, open/closed door collisions, multi-story stair
   climbing, Hide & Seek line-of-sight raycasting, selectable play radii,
   and all 5 game modes!
   ============================================================================ */

import assert from 'node:assert/strict';
import { PLAY_RADII, TOWN_LAYOUT } from '../data/townLayout.js';
import { TOWN_MODES, createModeState, getCtfFlagBases, getWaypointsInRadius } from '../engine/townModes.js';
import { findNearestDoor, hasLineOfSight, stepPlayerPhysics } from '../world/townPhysics.js';

const L = TOWN_LAYOUT;

// 1. Verify rich multi-district town size & enterable landmarks
assert.equal(L.enterableBuildings.length, 12, 'Expected 12 enterable multi-story buildings');
assert.ok(L.exteriorBuildings.length >= 40, `Expected >=40 exterior buildings, got ${L.exteriorBuildings.length}`);
assert.ok(L.doors.length >= 24, `Expected >=24 swinging doors, got ${L.doors.length}`);
assert.ok(L.ramps.length >= 16, `Expected >=16 climbable staircases/ramps, got ${L.ramps.length}`);

// 2. Verify all spawn points sit cleanly outside colliders and inside Compact radius
const doorMap = new Map();
for (const d of L.doors) doorMap.set(d.id, false);

for (const sp of L.spawns) {
  assert.ok(Math.hypot(sp.x, sp.z) < 25, 'Spawns must sit near Main Plaza');
  const body = { x: sp.x, y: sp.y, z: sp.z, vy: 0, onGround: true };
  stepPlayerPhysics(body, 0.2, 0, 0.016, L, doorMap, 48);
  assert.ok(Math.abs(body.x - (sp.x + 0.2)) < 0.05, `Spawn (${sp.x},${sp.z}) was unexpectedly blocked`);
}

// 3. Verify Closed Door blocks entry, Open Door allows walking right into the Gothic Church!
const churchSouthDoor = L.doors.find((d) => d.id === 'gothic_church_door_S');
assert.ok(churchSouthDoor, 'Gothic Church south door must exist');

// Walk north toward closed door from just outside
const walkerClosed = { x: churchSouthDoor.x, y: 0, z: churchSouthDoor.z + 1.1, vy: 0, onGround: true };
for (let i = 0; i < 40; i += 1) {
  stepPlayerPhysics(walkerClosed, 0, -0.1, 0.02, L, doorMap, 82);
}
assert.ok(
  walkerClosed.z > churchSouthDoor.z,
  `Closed door should block entry, got z=${walkerClosed.z.toFixed(2)} vs door z=${churchSouthDoor.z}`
);

// Open door and walk right inside!
const foundDoor = findNearestDoor(walkerClosed.x, walkerClosed.y, walkerClosed.z, L, 3.2);
assert.equal(foundDoor?.id, churchSouthDoor.id, 'findNearestDoor should detect Church door');
doorMap.set(churchSouthDoor.id, true);

const walkerOpen = { x: churchSouthDoor.x, y: 0, z: churchSouthDoor.z + 1.1, vy: 0, onGround: true };
for (let i = 0; i < 40; i += 1) {
  stepPlayerPhysics(walkerOpen, 0, -0.1, 0.02, L, doorMap, 82);
}
assert.ok(
  walkerOpen.z < churchSouthDoor.z - 1.5,
  `Open door should allow walking inside Church, got z=${walkerOpen.z.toFixed(2)}`
);

// 4. Verify climbing the Castle Hill Stone Ramp up to y = 3.2m!
const castleRamp = L.ramps.find((r) => r.id === 'castle_hill_ramp');
assert.ok(castleRamp, 'Castle Hill ramp must exist');
const climber = {
  x: (castleRamp.minX + castleRamp.maxX) * 0.5,
  y: 0,
  z: castleRamp.maxZ + 0.5,
  vy: 0,
  onGround: true,
};
for (let i = 0; i < 120; i += 1) {
  stepPlayerPhysics(climber, 0, -0.1, 0.02, L, doorMap, 118);
}
assert.ok(
  climber.y >= 3.1,
  `Climber walking up Castle Hill ramp should reach y>=3.1m, got ${climber.y.toFixed(2)}`
);

// 5. Verify Hide & Seek Line-of-Sight Raycasting (clear across plaza, blocked by Church wall!)
assert.equal(
  hasLineOfSight(-10, 1.5, 10, 10, 1.5, 10, L, doorMap),
  true,
  'Line of sight across open Main Plaza should be unobstructed'
);
assert.equal(
  hasLineOfSight(0, 1.5, -14, 0, 1.5, -45, L, doorMap),
  false,
  'Line of sight through Gothic Church must be blocked'
);

// 6. Verify all 3 Play Radii & all 5 Game Modes initialize cleanly
const mockPlayers = [
  { id: 'p1', name: 'Joel', team: 'red' },
  { id: 'p2', name: 'Clara', team: 'blue' },
  { id: 'p3', name: 'Lukas', team: 'red' },
];
for (const r of PLAY_RADII) {
  const wps = getWaypointsInRadius(L, r.radius);
  assert.ok(wps.length >= 10, `Radius ${r.id} should contain >=10 waypoints, got ${wps.length}`);
  const bases = getCtfFlagBases(r.radius);
  assert.ok(Math.hypot(bases.red.x, bases.red.z) < r.radius, 'Red CTF base must sit inside radius');
  assert.ok(Math.hypot(bases.blue.x, bases.blue.z) < r.radius, 'Blue CTF base must sit inside radius');
  for (const m of TOWN_MODES) {
    const st = createModeState(m.id, mockPlayers, r.radius);
    assert.equal(st.modeId, m.id);
    assert.equal(st.playRadius, r.radius);
  }
}

console.log(
  `Cobblecrest verification OK: ${L.enterableBuildings.length} enterable + ${L.exteriorBuildings.length} exterior buildings (${L.doors.length} doors, ${L.ramps.length} stairs/ramps), door/stair/LOS physics, 3 play radii, and all 5 modes passed.`
);
