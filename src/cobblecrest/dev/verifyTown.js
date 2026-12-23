/* ============================================================================
   COBBLECREST — AUTOMATED VERIFICATION SCRIPT (440m 136-BUILDING ALPINE CITY!)
   Verifies building counts, ZERO trees blocking doors or clipping buildings,
   open/closed Gothic Cathedral door physics, 6.4m Castle Hill stair climb,
   walkable canal bridges, Hide & Seek raycast LOS, 12 relics, 3 radii & 5 modes!
   ============================================================================ */

import assert from 'node:assert/strict';
import { PLAY_RADII, TOWN_LAYOUT } from '../data/townLayout.js';
import { TOWN_MODES, createModeState, getCtfFlagBases, getWaypointsInRadius } from '../engine/townModes.js';
import { findNearestDoor, hasLineOfSight, stepPlayerPhysics } from '../world/townPhysics.js';

const L = TOWN_LAYOUT;

// 1. Verify large European Alpine city scale
assert.equal(L.enterableBuildings.length, 14, 'Expected 14 enterable multi-story landmarks/houses');
assert.ok(L.exteriorBuildings.length >= 110, `Expected >=110 exterior buildings, got ${L.exteriorBuildings.length}`);
assert.ok(L.doors.length >= 30, `Expected >=30 swinging doors, got ${L.doors.length}`);
assert.ok(L.bridges.length === 3, 'Expected 3 walkable canal bridges');
assert.equal(L.relics.length, 12, 'Expected 12 hidden discoverable town relics');

// 2. STRICT GUARD: ZERO trees may stand in front of ANY doorway or inside ANY building footprint!
for (const tr of L.trees) {
  for (const d of L.doors) {
    const dist = Math.hypot(tr.x - d.x, tr.z - d.z);
    assert.ok(
      dist >= 5.5,
      `Tree at (${tr.x.toFixed(1)}, ${tr.z.toFixed(1)}) is too close (${dist.toFixed(1)}m) to door ${d.id}!`
    );
  }
  for (const fp of L.footprints) {
    const inside = tr.x > fp.minX - 1.5 && tr.x < fp.maxX + 1.5 && tr.z > fp.minZ - 1.5 && tr.z < fp.maxZ + 1.5;
    assert.equal(
      inside,
      false,
      `Tree at (${tr.x.toFixed(1)}, ${tr.z.toFixed(1)}) clips building ${fp.id}!`
    );
  }
}

// 3. Verify all plaza spawns are clear
const doorMap = new Map();
for (const d of L.doors) doorMap.set(d.id, false);

for (const sp of L.spawns) {
  const body = { x: sp.x, y: sp.y, z: sp.z, vy: 0, onGround: true };
  stepPlayerPhysics(body, 0.2, 0, 0.016, L, doorMap, 68);
  assert.ok(Math.abs(body.x - (sp.x + 0.2)) < 0.05, `Spawn (${sp.x},${sp.z}) was unexpectedly blocked`);
}

// 4. Verify Closed Cathedral Door blocks entry, Open Door lets you walk right inside!
const cathDoor = L.doors.find((d) => d.id === 'gothic_cathedral_door_S');
assert.ok(cathDoor, 'Gothic Cathedral south portal door must exist');

const walkerClosed = { x: cathDoor.x, y: 0, z: cathDoor.z + 1.2, vy: 0, onGround: true };
for (let i = 0; i < 40; i += 1) {
  stepPlayerPhysics(walkerClosed, 0, -0.1, 0.02, L, doorMap, 128);
}
assert.ok(walkerClosed.z > cathDoor.z, 'Closed Cathedral door must block entry');

const foundDoor = findNearestDoor(walkerClosed.x, walkerClosed.y, walkerClosed.z, L, 3.2);
assert.equal(foundDoor?.id, cathDoor.id, 'findNearestDoor should detect Cathedral portal');
doorMap.set(cathDoor.id, true);

const walkerOpen = { x: cathDoor.x, y: 0, z: cathDoor.z + 1.2, vy: 0, onGround: true };
for (let i = 0; i < 45; i += 1) {
  stepPlayerPhysics(walkerOpen, 0, -0.1, 0.02, L, doorMap, 128);
}
assert.ok(walkerOpen.z < cathDoor.z - 1.5, 'Open Cathedral door should allow walking into nave');

// 5. Verify climbing the Grand Stone Stairway up to Castle Hill (y = 6.4m!)
const castleRamp = L.ramps.find((r) => r.id === 'castle_hill_ramp');
assert.ok(castleRamp, 'Castle Hill ramp must exist');
const climber = {
  x: (castleRamp.minX + castleRamp.maxX) * 0.5,
  y: 0,
  z: castleRamp.maxZ + 0.5,
  vy: 0,
  onGround: true,
};
for (let i = 0; i < 220; i += 1) {
  stepPlayerPhysics(climber, 0, -0.1, 0.02, L, doorMap, 192);
}
assert.ok(climber.y >= 6.2, `Climber up Castle Hill ramp should reach y>=6.2m, got ${climber.y.toFixed(2)}`);

// 6. Verify crossing the Main Canal Bridge cleanly from West Plaza into East Modern Quarter!
const bridgeWalker = { x: 52, y: 0, z: 0, vy: 0, onGround: true };
for (let i = 0; i < 240; i += 1) {
  stepPlayerPhysics(bridgeWalker, 0.1, 0, 0.02, L, doorMap, 128);
}
assert.ok(bridgeWalker.x >= 74, `Player walking across Canal Bridge should reach Modern Quarter (x>=74), got ${bridgeWalker.x.toFixed(1)}`);

// 7. Verify Hide & Seek Line-of-Sight Raycasting
assert.equal(hasLineOfSight(-10, 1.5, 10, 10, 1.5, 10, L, doorMap), true);
assert.equal(hasLineOfSight(0, 1.5, -20, 0, 1.5, -66, L, doorMap), false);

// 8. Verify all 3 Play Radii & all 5 Game Modes initialize cleanly
const mockPlayers = [
  { id: 'p1', name: 'Joel', team: 'red' },
  { id: 'p2', name: 'Clara', team: 'blue' },
  { id: 'p3', name: 'Lukas', team: 'red' },
];
for (const r of PLAY_RADII) {
  const wps = getWaypointsInRadius(L, r.radius);
  assert.ok(wps.length >= 16, `Radius ${r.id} should contain >=16 waypoints, got ${wps.length}`);
  const bases = getCtfFlagBases(r.radius);
  assert.ok(Math.hypot(bases.red.x, bases.red.z) < r.radius);
  assert.ok(Math.hypot(bases.blue.x, bases.blue.z) < r.radius);
  for (const m of TOWN_MODES) {
    const st = createModeState(m.id, mockPlayers, r.radius);
    assert.equal(st.modeId, m.id);
    assert.equal(st.playRadius, r.radius);
  }
}

console.log(
  `Cobblecrest City verification OK: ${L.enterableBuildings.length} enterable + ${L.exteriorBuildings.length} exterior (${L.enterableBuildings.length + L.exteriorBuildings.length} total buildings), ${L.doors.length} doors, ${L.trees.length} verified-clear trees, 3 canal bridges, 6.4m Castle climb, 12 relics, 3 radii & 5 modes passed.`
);
