/* ============================================================================
   MOUNTAIN MADNESS — AUTOMATED VERIFICATION SCRIPT (120 TILES, CATAPULTS,
   INTERIOR ±3 PORTALS, SINGLE OUTER TURNS, CARD REVEAL & RARE RAIN SLIPS)
   ============================================================================ */

import assert from 'node:assert/strict';
import {
  CLIMBER_ROSTER,
  MAX_DOOR_JUMP,
  MOUNTAIN_TILES,
  MYSTERY_DOOR_TILES,
  TOTAL_TILES,
  getMountainFrontZ,
} from '../data/mountainConfig.js';
import {
  chooseBotAction,
  createMountainGame,
  mountainReducer,
} from '../engine/mountainEngine.js';

// 1. All 120 tiles sit >= 2.0u proud of mountain surface, strictly ascend, and ZERO stacked outer turns!
assert.equal(MOUNTAIN_TILES.length, TOTAL_TILES);
assert.equal(TOTAL_TILES, 120);
let outerTurnCount = 0;
for (let i = 0; i < MOUNTAIN_TILES.length; i += 1) {
  const t = MOUNTAIN_TILES[i];
  const surfZ = getMountainFrontZ(t.x, t.y);
  assert.ok(
    t.z >= surfZ + 2.0,
    `Tile ${i} z=${t.z.toFixed(2)} must sit >= 2.0u in front of mountain surface ${surfZ.toFixed(2)}`
  );
  if (i > 0) {
    assert.ok(t.y > MOUNTAIN_TILES[i - 1].y, `Tile ${i} must ascend`);
    assert.ok(
      !(t.isOuterTurn && MOUNTAIN_TILES[i - 1].isOuterTurn),
      `Stacked double outer turn detected at tile ${i}`
    );
  }
  if (t.isOuterTurn) outerTurnCount += 1;
}
assert.ok(outerTurnCount >= 10, `Expected >=10 single outer turns with torches, got ${outerTurnCount}`);

// 2. All 12 Mystery Portals sit strictly on INTERIOR tiles (never on outer turn vertices!)
for (const doorTile of MYSTERY_DOOR_TILES) {
  assert.equal(
    MOUNTAIN_TILES[doorTile].isOuterTurn,
    false,
    `Mystery Portal at tile ${doorTile} should sit on an interior tile, not an outer turn`
  );
}

// 3. Test Catapult upward launch (tile 9 -> tile 20!) + card_reveal pause
let st = createMountainGame({
  seed: 42,
  players: [
    { id: 'p0', name: 'A', isBot: false, avatar: CLIMBER_ROSTER[0] },
    { id: 'p1', name: 'B', isBot: false, avatar: CLIMBER_ROSTER[1] },
  ],
});
st.players[0].tile = 5;
st.deck.push({ uid: 'cat_test', kind: 'move', value: 4, title: 'Stride +4', pocketable: false });
st = mountainReducer(st, { type: 'DRAW_CARD' });
assert.equal(st.phase, 'card_reveal', 'Normal move card must pause in card_reveal');
st = mountainReducer(st, { type: 'RESOLVE_DRAWN_CARD' });
assert.equal(st.players[0].tile, 20, `Catapult at 9 should launch to 20, got ${st.players[0].tile}`);
assert.equal(st.lastEvent.kind, 'catapult');

// 4. Test Rare Alpine Rain slip (`SLIP_ALL_RAIN`) — trail climbers slip -1, dry Throne Room climbers stay,
//    AND slipping onto a Trapdoor / Portal / Catapult MUST trigger that tile's hazard!
st.players[0].tile = 20;
st.players[1].tile = TOTAL_TILES - 1;
st.players[1].inThroneRoom = true;
st = mountainReducer(st, { type: 'SLIP_ALL_RAIN' });
// Tile 19 is Mystery Portal #2! Slipping from 20 -> 19 MUST trigger the portal warp!
assert.notEqual(st.players[0].tile, 19, 'Rain slip onto Mystery Portal (tile 19) must trigger warp');
assert.ok(
  MYSTERY_DOOR_TILES.includes(st.players[0].tile),
  `Expected rain slip onto portal 19 to spit out at another portal, got ${st.players[0].tile}`
);
assert.equal(st.players[1].tile, TOTAL_TILES - 1, 'Dry Castle climber must stay in Throne Room during rain');

// 4b. Test Rain slip onto Trapdoor (tile 17 -> slips to trapdoor 16 -> drops to tile 5!)
let rainTd = createMountainGame({
  seed: 101,
  players: [
    { id: 'p0', name: 'A', isBot: false, avatar: CLIMBER_ROSTER[0] },
    { id: 'p1', name: 'B', isBot: false, avatar: CLIMBER_ROSTER[1] },
  ],
});
rainTd.players[0].tile = 17;
rainTd.players[1].tile = 10; // slips to 9 (Meadow Catapult -> launches to 20!)
rainTd = mountainReducer(rainTd, { type: 'SLIP_ALL_RAIN' });
assert.equal(rainTd.players[0].tile, 5, `Rain slip 17 -> Trapdoor 16 must drop to 5, got ${rainTd.players[0].tile}`);
assert.equal(rainTd.players[1].tile, 20, `Rain slip 10 -> Catapult 9 must launch to 20, got ${rainTd.players[1].tile}`);
assert.equal(rainTd.lastEvent.hasHazard, true);

// 4c. Test Castle Sanctuary: Switch Places MUST NEVER yank a climber out of the Summit Castle!
let sw = createMountainGame({
  seed: 202,
  players: [
    { id: 'p0', name: 'Bot', isBot: true, avatar: CLIMBER_ROSTER[0] },
    { id: 'p1', name: 'CastlePlayer', isBot: false, avatar: CLIMBER_ROSTER[1] },
    { id: 'p2', name: 'MountainPlayer', isBot: false, avatar: CLIMBER_ROSTER[2] },
  ],
});
sw.players[0].tile = 78;
sw.players[1].tile = TOTAL_TILES - 1;
sw.players[1].inThroneRoom = true;
sw.players[2].tile = 45;
sw.deck.push({ uid: 'sw_test', kind: 'switch', value: 0, title: 'Switch Places!', pocketable: false });
sw = mountainReducer(sw, { type: 'DRAW_CARD' });
assert.equal(sw.phase, 'choose_target');
// Attempting to target the Castle player directly must be rejected by the reducer
const swRejected = mountainReducer(sw, { type: 'RESOLVE_TARGET', targetId: 'p1' });
assert.equal(swRejected.players[1].inThroneRoom, true);
assert.equal(swRejected.players[1].tile, TOTAL_TILES - 1);
// Bot AI must choose the mountain climber (p2), NOT the Castle climber (p1)!
const botSwAct = chooseBotAction(sw);
assert.equal(botSwAct.targetId, 'p2', 'Bot Switch Places must skip climbers safe inside the Castle');
sw = mountainReducer(sw, botSwAct);
assert.equal(sw.players[1].inThroneRoom, true, 'Castle player must remain safe inside the Castle');
assert.equal(sw.players[1].tile, TOTAL_TILES - 1);
assert.equal(sw.players[0].tile, 45);
assert.equal(sw.players[2].tile, 78);

// 4d. Switch Places when ALL rivals are already inside the Castle must safely discard & advance turn
let swAll = createMountainGame({
  seed: 203,
  players: [
    { id: 'p0', name: 'Bot', isBot: true, avatar: CLIMBER_ROSTER[0] },
    { id: 'p1', name: 'CastlePlayer', isBot: false, avatar: CLIMBER_ROSTER[1] },
  ],
});
swAll.players[0].tile = 78;
swAll.players[1].tile = TOTAL_TILES - 1;
swAll.players[1].inThroneRoom = true;
swAll.deck.push({ uid: 'sw_all_test', kind: 'switch', value: 0, title: 'Switch Places!', pocketable: false });
swAll = mountainReducer(swAll, { type: 'DRAW_CARD' });
assert.equal(swAll.phase, 'draw');
assert.equal(swAll.lastEvent.kind, 'switch_no_target');
assert.equal(swAll.players[1].inThroneRoom, true);
assert.equal(swAll.players[1].tile, TOTAL_TILES - 1);

// 5. Test Mystery Portal Door randomness & strict ±3 portal jump limit (only triggers when move ENDS on portal!)
const midDoorIndex = 5; // Portal #6 (tile 66)
const midDoorTile = MYSTERY_DOOR_TILES[midDoorIndex];
const seenOutputs = new Set();
for (let trial = 0; trial < 20; trial += 1) {
  let dSt = createMountainGame({
    seed: 900 + trial,
    players: [
      { id: 'p0', name: 'A', isBot: false, avatar: CLIMBER_ROSTER[0] },
      { id: 'p1', name: 'B', isBot: false, avatar: CLIMBER_ROSTER[1] },
    ],
  });
  dSt.seq = trial * 7;
  dSt.players[0].tile = midDoorTile - 3;
  dSt.deck.push({ uid: `test_${trial}`, kind: 'move', value: 3, title: 'Climb +3', pocketable: false });
  dSt = mountainReducer(dSt, { type: 'DRAW_CARD' });
  dSt = mountainReducer(dSt, { type: 'RESOLVE_DRAWN_CARD' });
  const landed = dSt.players[0].tile;
  const destDoorIdx = MYSTERY_DOOR_TILES.indexOf(landed);
  assert.ok(destDoorIdx !== -1, `Portal must spit out at another portal, got ${landed}`);
  assert.notEqual(destDoorIdx, midDoorIndex, 'Portal must not spit out at same portal');
  assert.ok(
    Math.abs(destDoorIdx - midDoorIndex) <= MAX_DOOR_JUMP,
    `Portal jump ${Math.abs(destDoorIdx - midDoorIndex)} exceeded max ${MAX_DOOR_JUMP}`
  );
  seenOutputs.add(destDoorIdx);
}
assert.ok(seenOutputs.size >= 4, `Expected varied random portal outputs, got ${seenOutputs.size}`);

// 6. Test Turn-Order Stackable Minus Counter-Chain:
//    In a 3-player game (A -> B -> C), A plays ×2 + (-2), which automatically targets B (next in line!),
//    B stacks (-4) which automatically passes -(2+4)*2 = -12 to C (next in line!), and C takes the hit!
let chain = createMountainGame({
  seed: 555,
  players: [
    { id: 'p0', name: 'A', isBot: false, avatar: CLIMBER_ROSTER[0] },
    { id: 'p1', name: 'B', isBot: false, avatar: CLIMBER_ROSTER[1] },
    { id: 'p2', name: 'C', isBot: false, avatar: CLIMBER_ROSTER[2] },
  ],
});
chain.players[0].tile = 30;
chain.players[1].tile = 35;
chain.players[2].tile = 40;
chain.players[0].pocket = [
  { uid: 'u_dbl', kind: 'double', value: 2, title: 'Double ×2', pocketable: true },
  { uid: 'u_m2', kind: 'give_minus', value: -2, title: 'Shove -2', pocketable: true },
];
chain.players[1].pocket = [
  { uid: 'u_m4', kind: 'give_minus', value: -4, title: 'Avalanche -4', pocketable: true },
];
chain = mountainReducer(chain, { type: 'PLAY_POCKET_CARD', cardUid: 'u_dbl' });
chain = mountainReducer(chain, { type: 'PLAY_POCKET_CARD', cardUid: 'u_m2' });
assert.equal(chain.phase, 'counter_chain', 'Minus card must launch counter_chain directly without target picker');
assert.equal(chain.attackChain.targetId, 'p1', 'Must automatically target next climber in turn order (p1)');
assert.equal(chain.attackChain.baseMinus * chain.attackChain.multiplier, 4);
chain = mountainReducer(chain, { type: 'COUNTER_STACK', cardUids: ['u_m4'] });
assert.equal(chain.phase, 'counter_chain');
assert.equal(chain.attackChain.targetId, 'p2', 'Counter-stack must automatically pass to next climber in turn order (p2)');
assert.equal(chain.attackChain.baseMinus, 6);
assert.equal(chain.attackChain.multiplier, 2);
assert.equal(chain.attackChain.baseMinus * chain.attackChain.multiplier, 12);
chain = mountainReducer(chain, { type: 'ACCEPT_COUNTER_HIT' });
assert.equal(chain.phase, 'draw');
assert.equal(chain.players[2].tile, 28, `Expected 40 - 12 = 28, got ${chain.players[2].tile}`);

// 6b. Test Glacier Trapdoor return-to-origin (91 + 5*2 = 101 -> Trapdoor back to 91) preserves landTile = 101!
let td = createMountainGame({
  seed: 777,
  players: [
    { id: 'p0', name: 'A', isBot: false, avatar: CLIMBER_ROSTER[0] },
    { id: 'p1', name: 'B', isBot: false, avatar: CLIMBER_ROSTER[1] },
  ],
});
td.players[0].tile = 91;
td.players[0].doubleArmed = true;
td.deck.push({ uid: 'td_p5', kind: 'move', value: 5, title: 'Sprint +5', pocketable: false });
td = mountainReducer(td, { type: 'DRAW_CARD' });
td = mountainReducer(td, { type: 'RESOLVE_DRAWN_CARD' });
assert.equal(td.lastEvent.landTile, 101);
assert.equal(td.lastEvent.hazardKind, 'trapdoor');
assert.equal(td.players[0].tile, 91);

// 7. Test Castle Secret Mechanism -> Hidden Door Opens (NO setback trapdoors!) -> Claim Crown Victory!
st.players[0].tile = TOTAL_TILES - 1;
st.players[0].inThroneRoom = true;
st = mountainReducer(st, {
  type: 'INSPECT_THRONE_PROP',
  playerId: 'p0',
  propId: st.throneRoom.relicPropId,
});
assert.equal(st.throneRoom.secretDoorOpenByPlayer.p0, true, 'Secret door must open when mechanism triggered');
assert.equal(st.phase, 'draw', 'Must walk to Crown after opening secret door');
st = mountainReducer(st, { type: 'CLAIM_CASTLE_CROWN', playerId: 'p0' });
assert.equal(st.phase, 'finished');
assert.equal(st.winnerId, 'p0');

// 7. Simulate 30 full 120-tile bot matches (including card_reveal phase!)
let totalReshuffles = 0;
for (let g = 0; g < 30; g += 1) {
  let sim = createMountainGame({
    seed: 2000 + g * 23,
    players: [
      { id: 'b0', name: 'Pip', isBot: true, avatar: CLIMBER_ROSTER[0] },
      { id: 'b1', name: 'Lumi', isBot: true, avatar: CLIMBER_ROSTER[1] },
      { id: 'b2', name: 'Milo', isBot: true, avatar: CLIMBER_ROSTER[2] },
    ],
  });
  let steps = 0;
  while (sim.phase !== 'finished' && steps < 900) {
    const summitBots = sim.players.filter((p) => p.inThroneRoom);
    if (summitBots.length > 0 && steps % 4 === 0) {
      sim = mountainReducer(sim, { type: 'BOT_THRONE_TICK', playerId: summitBots[0].id });
    } else {
      const act = chooseBotAction(sim);
      if (!act) break;
      sim = mountainReducer(sim, act);
    }
    steps += 1;
  }
  assert.equal(sim.phase, 'finished', `120-tile Game ${g} did not finish in 900 actions`);
  totalReshuffles += sim.reshuffleCount;
}

console.log(
  `Mountain Madness verification OK: 120 proud tiles, ${outerTurnCount} single outer turns, 12 interior ±3 Portals (${seenOutputs.size} varied exits), 6 Catapults, Rain slips, card_reveal, and 30/30 full matches (${totalReshuffles} reshuffles) passed.`
);
