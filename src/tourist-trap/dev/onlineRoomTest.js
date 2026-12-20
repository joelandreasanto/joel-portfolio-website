/* ============================================================================
   TOURIST TRAP — ONLINE ROOM TEST (dev only, never bundled)
   Several "browsers" (each its own Firebase app and anonymous account) create
   and join a room against the local Firebase emulators, check the security
   rules, play a fast trip together (people, a bot and the world clock), reload
   a tab mid-game, rebuild the final state from a snapshot and hand the room
   over when its owner disconnects. Every state must match, entry for entry.

   Needs the firebase package (npm.cmd install firebase) and a Java JDK 21+
   for the emulators. From the repo root, in one line:
     npx.cmd firebase-tools@14 emulators:exec --only auth,database
       --project demo-tourist-trap
       --config src/tourist-trap/net/firebase.emulator.json
       "node src/tourist-trap/dev/onlineRoomTest.js"
   ============================================================================ */

import { initializeApp, setLogLevel } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import * as fb from 'firebase/database';
import * as api from '../net/roomApi.js';
import { createTableSync } from '../net/tableSync.js';
import { joinPresence } from '../net/presence.js';
import * as model from '../net/roomModel.js';
import { createGame } from '../engine/createGame.js';
import { chooseBotAction, chooseAutopilotAction } from '../ai/botBrain.js';
import { SNAPSHOT_EVERY, entryKey } from '../net/protocol.js';

// The rule checks below are meant to be refused; keep those expected warnings quiet.
setLogLevel('error');

const NS = 'demo-tourist-trap';
let appCount = 0;
async function makeClient(label) {
  appCount += 1;
  const app = initializeApp({ apiKey: 'demo-api-key', projectId: NS, databaseURL: `http://127.0.0.1:9000?ns=${NS}`, appId: 'demo' }, `c${appCount}-${label}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = fb.getDatabase(app);
  fb.connectDatabaseEmulator(db, '127.0.0.1', 9000);
  const { user } = await signInAnonymously(auth);
  return { app, db, uid: user.uid, fb, label };
}

let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log(`  ✓ ${msg}`);
  else {
    failures += 1;
    console.log(`  ✗ ${msg}`);
  }
};
async function denied(promise) {
  try {
    await promise;
    return false;
  } catch (err) {
    return /permission|denied|departed|full/i.test(`${err.code} ${err.message}`);
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const settings = { sides: 4, tilesPerSide: 8, liveAuctions: true };

console.log('1. Create, join, rules');
const owner = await makeClient('owner');
const ann = await makeClient('ann');
const ben = await makeClient('ben');
const eve = await makeClient('eve'); // never joins
const code = await api.createRoom(owner, { settings, identity: { name: 'Joel', token: 'biplane', color: 'teal' } });
ok(/^[A-Z2-9]{5}$/.test(code), `room code ${code}`);
const info = await api.inspectRoom(ann, code);
ok(info.member === false && info.meta.status === 'lobby', 'ann sees a lobby room, not a member yet');
const annId = await api.takeSeat(ann, code, { name: 'Ann', token: 'biplane', color: 'teal' });
ok(annId.token !== 'biplane' && annId.color !== 'teal', `clashing look swapped (${annId.token}, ${annId.color})`);
await api.takeSeat(ben, code, { name: 'Ben', token: 'vespa', color: 'sky' });
ok((await api.inspectRoom(ann, code)).member === true, 'ann is now a member');
ok(await denied(fb.get(fb.ref(eve.db, `rooms/${code}/members`))), 'non-member cannot read members');
ok(await denied(api.updateSettings(ann, code, { ...settings, sides: 6 })), 'non-owner cannot change settings');
await api.updateSettings(owner, code, { ...settings, startingCash: 2000 });
ok((await fb.get(fb.ref(ann.db, `rooms/${code}/meta/settings/startingCash`))).val() === 2000, 'owner changes settings');
ok(await denied(fb.set(fb.ref(owner.db, `rooms/${code}/meta/settings`), { ...model.sanitizeSettings(settings), sides: 5 })), 'invalid settings refused by rules');
await api.addBot(owner, code, [], []);
const botsSnap = await fb.get(fb.ref(owner.db, `rooms/${code}/bots`));
const bots = model.botsList(botsSnap.val());
ok(bots.length === 1, `bot added (${bots[0]?.name})`);
ok(await denied(api.addBot(ann, code, [], bots)), 'non-owner cannot add bots');
ok(await denied(fb.set(fb.ref(eve.db, `rooms/${code}/meta/ownerUid`), eve.uid)), 'outsider cannot claim the room');
ok(await denied(api.createRoom(eve, { settings, identity: { name: 'Eve' } }).then(() => fb.update(fb.ref(eve.db), { [`rooms/${code}/meta`]: { ownerUid: eve.uid, status: 'lobby', version: 'x', createdAt: 1, settings: model.sanitizeSettings({}), botSpeed: 'fast' } }))), 'cannot overwrite an existing room');

console.log('2. Presence');
const presences = {};
for (const c of [owner, ann, ben]) presences[c.label] = joinPresence(c, code, () => {});
await sleep(600);
let pres = model.presenceByUid((await fb.get(fb.ref(owner.db, `rooms/${code}/presence`))).val());
ok(pres[owner.uid]?.online && pres[ann.uid]?.online && pres[ben.uid]?.online, 'three tabs online');
ok(model.pickTableHost({ ownerUid: owner.uid, order: [owner.uid, ann.uid, ben.uid], presence: pres }) === owner.uid, 'owner is table host');

console.log('3. Start the trip');
const membersNow = model.membersList((await fb.get(fb.ref(owner.db, `rooms/${code}/members`))).val());
const { seats, uids } = model.buildSeats(membersNow, bots);
ok(seats.length === 4 && new Set(seats.map((s) => s.color)).size === 4, 'seats built with unique colors');
const state0 = createGame(model.sanitizeSettings((await fb.get(fb.ref(owner.db, `rooms/${code}/meta/settings`))).val()), seats);
await api.startTrip(owner, code, state0, uids);
ok((await fb.get(fb.ref(ann.db, `rooms/${code}/meta/status`))).val() === 'playing', 'room is playing');
ok(await denied(api.takeSeat(eve, code, { name: 'Late' })), 'late newcomer refused (departed)');
const gameNode = (await fb.get(fb.ref(ann.db, `rooms/${code}/game`))).val();
const seatOf = (c) => Object.keys(gameNode.seats).find((pid) => gameNode.seats[pid] === c.uid);
ok(seatOf(owner) === 'p1' && seatOf(ann) && seatOf(ben), `seat map ${JSON.stringify(gameNode.seats).slice(0, 60)}…`);
ok(await denied(fb.set(fb.ref(eve.db, `rooms/${code}/log/${entryKey(1)}`), { a: '{"type":"END_TRIP"}', by: eve.uid, h: 'x', t: Date.now() })), 'outsider cannot write the log');

console.log('4. Play: every browser drives its own seat, the owner drives bots + clock');
const syncs = {};
const troubles = [];
function startSync(c) {
  const s = createTableSync({ client: c, code, onChange: () => {}, onTrouble: (k, e) => troubles.push(`${c.label}:${k}:${e?.message ?? ''}`) });
  syncs[c.label] = s;
  return s.start();
}
await Promise.all([owner, ann, ben].map(startSync));
ok(syncs.ann.game.id === state0.id, 'everyone loaded the opening snapshot');

const clients = [owner, ann, ben];
let running = true;
let submitted = 0;
let refused = 0;
let conflicts = 0;
let chats = 0;
function myView(g, pid) {
  return { ...g, players: g.players.map((p) => ({ ...p, isBot: p.id === pid })) };
}
async function humanLoop(c) {
  const pid = seatOf(c);
  while (running) {
    const s = syncs[c.label];
    const g = s.game;
    if (!g || g.status !== 'playing') break;
    let action = chooseBotAction(myView(g, pid));
    if (action && action.by !== pid) action = null;
    if (!action && Math.random() < 0.03) {
      action = { type: 'CHAT', by: pid, text: `hello from ${c.label} ${chats}` };
      chats += 1;
    }
    if (action) {
      const res = await s.submit(action);
      submitted += 1;
      if (!res.ok) refused += 1;
    }
    await sleep(5 + Math.random() * 25);
  }
}
let lastForced = 0;
async function hostLoop() {
  let ticks = 0;
  while (running) {
    const s = syncs.owner;
    const g = s.game;
    if (!g || g.status !== 'playing') break;
    const action = chooseBotAction(g);
    if (action) {
      const res = await s.submit(action, { strict: true });
      if (res.conflict) conflicts += 1;
    }
    ticks += 1;
    if (ticks % 6 === 0) await s.submit({ type: 'TICK', ms: g.auction ? 1000 : 2000 }, { strict: true });
    // The real host snapshots every 50 entries at most every 20 s; this test
    // runs far faster than people play, so it forces one every 60 entries.
    if (s.index - lastForced >= 60) {
      lastForced = s.index;
      await s.maybeSnapshot({ force: true });
    }
    await sleep(5 + Math.random() * 15);
  }
}
const t0 = Date.now();
const loops = [hostLoop(), ...clients.map(humanLoop)];

// 5. Mid-game refresh: ben's tab reloads after a while.
await sleep(4000);
syncs.ben.stop();
await startSync(ben);
console.log('  (ben reloaded the tab)');

// Let the trip run for a while, then end it if it is still going.
const deadline = Date.now() + 40000;
while (Date.now() < deadline && syncs.owner.game.status === 'playing') await sleep(250);
if (syncs.owner.game.status === 'playing') {
  await syncs.owner.submit({ type: 'END_TRIP' });
}
running = false;
await Promise.all(loops);
await syncs.owner.maybeSnapshot({ force: true });
await sleep(800);

const g0 = JSON.stringify({ ...syncs.owner.game, lastError: null });
ok(clients.every((c) => JSON.stringify({ ...syncs[c.label].game, lastError: null }) === g0), `all three states identical after ${syncs.owner.index} log entries (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
ok(troubles.length === 0, `no desync or errors ${troubles.join(' | ')}`);
console.log(`  moves submitted by people: ${submitted} (refused ${refused}), host conflicts: ${conflicts}, chats: ${chats}, round ${syncs.owner.game.turn.round}, status ${syncs.owner.game.status}`);
const snapN = (await fb.get(fb.ref(owner.db, `rooms/${code}/snap/n`))).val();
const logKeys = [];
(await fb.get(fb.ref(owner.db, `rooms/${code}/log`))).forEach((ch) => {
  logKeys.push(ch.key);
});
ok(snapN === syncs.owner.index, `final snapshot at entry ${snapN}`);
ok(logKeys.length <= SNAPSHOT_EVERY * 2 + 50, `log pruned behind snapshots (${logKeys.length} entries kept)`);

console.log('6. Late rejoin from snapshot');
const late = createTableSync({ client: ann, code, onChange: () => {}, onTrouble: (k) => troubles.push(`late:${k}`) });
await late.start();
await sleep(500);
ok(JSON.stringify({ ...late.game, lastError: null }) === g0, 'a fresh tab rebuilds the same final state');
late.stop();

console.log('7. Disconnect, lastSeen and owner hand-over');
await presences.owner.stop();
fb.goOffline(owner.db);
await sleep(800);
pres = model.presenceByUid((await fb.get(fb.ref(ann.db, `rooms/${code}/presence`))).val());
const ownerMember = (await fb.get(fb.ref(ann.db, `rooms/${code}/members/${owner.uid}`))).val();
ok(!pres[owner.uid] && typeof ownerMember.lastSeen === 'number', 'owner offline, lastSeen stamped');
ok(model.pickTableHost({ ownerUid: owner.uid, order: [owner.uid, ann.uid, ben.uid], presence: pres }) === ann.uid, 'table host moves to the next seated traveler');
ok(await denied(api.claimOwnership(eve, code)), 'outsider still cannot claim');
await api.claimOwnership(ann, code);
ok((await fb.get(fb.ref(ben.db, `rooms/${code}/meta/ownerUid`))).val() === ann.uid, 'ann takes over as room owner');
ok(await denied(api.claimOwnership(ben, code)), 'ben cannot grab it while ann is online');

console.log('8. Autopilot chooser');
{
  const g = createGame({ sides: 4, tilesPerSide: 8 }, [
    { name: 'A', isBot: false, token: 'biplane', color: 'teal' },
    { name: 'B', isBot: true, token: 'vespa', color: 'sky' },
  ]);
  const a = chooseAutopilotAction(g, 'p1');
  ok(a && a.type === 'ROLL' && a.by === 'p1', 'autopilot rolls for an absent traveler on their turn');
  ok(chooseAutopilotAction(g, 'p2') === null, 'autopilot waits when it is not their turn');
}

for (const c of clients) {
  syncs[c.label]?.stop();
}
await Promise.all(Object.values(presences).map((p) => p.stop()));
console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
