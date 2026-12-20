/* ============================================================================
   TOURIST TRAP — ROOM SERVICE
   The writes a room needs before and around a trip: create a private room,
   join or rejoin it, edit your seat, the owner's settings and bot seats,
   leaving, handing over the owner role and the start of the trip. Each call
   takes the shared client from getOnlineClient(). Permissions are enforced
   by database.rules.json; these functions only make the allowed writes.
   ============================================================================ */

import { MAX_PLAYERS } from '../config/rules.js';
import { OnlineError, toOnlineError } from './firebaseClient.js';
import { ROOM_VERSION, encodeState } from './protocol.js';
import { makeRoomCode } from './roomCodes.js';
import { botsList, identityFor, membersList, nextBot, sanitizeIdentity, sanitizeSettings } from './roomModel.js';

const CREATE_ATTEMPTS = 6;

export const roomPath = (code, sub = '') => `rooms/${code}${sub ? `/${sub}` : ''}`;
export const roomRef = (client, code, sub = '') => client.fb.ref(client.db, roomPath(code, sub));

const isPermissionDenied = (err) => /permission[_ ]denied/i.test(`${err?.code ?? ''} ${err?.message ?? ''}`);

async function run(promise) {
  try {
    return await promise;
  } catch (err) {
    throw toOnlineError(err);
  }
}

/**
 * Opens a new private room owned by the caller, with the lobby settings they
 * picked, and seats them in it. Returns the room code.
 */
export async function createRoom(client, { settings, identity }) {
  const { fb, db, uid } = client;
  for (let attempt = 0; attempt < CREATE_ATTEMPTS; attempt += 1) {
    const code = makeRoomCode();
    const updates = {
      [roomPath(code, 'meta')]: {
        ownerUid: uid,
        status: 'lobby',
        version: ROOM_VERSION,
        createdAt: fb.serverTimestamp(),
        settings: sanitizeSettings(settings),
        botSpeed: 'relaxed',
      },
      [roomPath(code, `members/${uid}`)]: { ...sanitizeIdentity(identity), joinedAt: fb.serverTimestamp() },
    };
    try {
      await fb.update(fb.ref(db), updates);
      return code;
    } catch (err) {
      // The rules refuse to overwrite a room that exists: that code is taken, draw another.
      if (!isPermissionDenied(err)) throw toOnlineError(err);
    }
  }
  throw new OnlineError('no-code', 'Couldn’t find a free room code. Try again in a moment.');
}

/**
 * Looks a room up before joining: refuses rooms that do not exist or run
 * another game version, and tells whether this browser already has a seat.
 * @returns {Promise<{ meta: object, member: boolean }>}
 */
export async function inspectRoom(client, code) {
  const { fb, uid } = client;
  const metaSnap = await run(fb.get(roomRef(client, code, 'meta')));
  if (!metaSnap.exists()) throw new OnlineError('not-found', `There’s no room ${code}. Check the code with whoever invited you.`);
  const meta = metaSnap.val();
  if (meta.version !== ROOM_VERSION) {
    throw new OnlineError('version', 'This room runs a different version of Tourist Trap. Reload the page, and ask the room host to reload too.');
  }
  const mine = await run(fb.get(roomRef(client, code, `members/${uid}`)));
  return { meta, member: mine.exists() };
}

/**
 * Takes a seat in a waiting room. Refuses trips that already departed and
 * full rooms; a token or color someone else already has is swapped for the
 * next free one.
 */
export async function takeSeat(client, code, wish) {
  const { fb, uid } = client;
  const status = await run(fb.get(roomRef(client, code, 'meta/status')));
  if (status.val() !== 'lobby') throw new OnlineError('departed', 'This trip has already departed. Ask the host to open a new room.');
  try {
    await fb.set(roomRef(client, code, `members/${uid}`), { ...sanitizeIdentity(wish), joinedAt: fb.serverTimestamp() });
  } catch (err) {
    // The rules only admit newcomers while the room is still in its waiting room.
    if (isPermissionDenied(err)) throw new OnlineError('departed', 'This trip has just departed. Ask the host to open a new room.');
    throw toOnlineError(err);
  }
  const [membersSnap, botsSnap] = await run(Promise.all([fb.get(roomRef(client, code, 'members')), fb.get(roomRef(client, code, 'bots'))]));
  const members = membersList(membersSnap.val());
  const bots = botsList(botsSnap.val());
  if (members.length + bots.length > MAX_PLAYERS && members[members.length - 1]?.uid === uid) {
    await run(fb.remove(roomRef(client, code, `members/${uid}`)));
    throw new OnlineError('full', `Room ${code} is full (${MAX_PLAYERS} travelers). Ask the host to free a seat.`);
  }
  const fixed = identityFor(wish, members, bots, uid);
  const stored = members.find((m) => m.uid === uid);
  if (stored && (stored.token !== fixed.token || stored.color !== fixed.color || stored.name !== fixed.name)) {
    await run(fb.update(roomRef(client, code, `members/${uid}`), fixed));
  }
  return fixed;
}

/** Changes the caller's own name, token or color (waiting room only). */
export function updateMyIdentity(client, code, patch) {
  const current = sanitizeIdentity(patch);
  const out = {};
  if ('name' in patch) out.name = current.name;
  if ('token' in patch) out.token = current.token;
  if ('color' in patch) out.color = current.color;
  return run(client.fb.update(roomRef(client, code, `members/${client.uid}`), out));
}

/** Owner: replaces the trip settings. */
export const updateSettings = (client, code, settings) => run(client.fb.set(roomRef(client, code, 'meta/settings'), sanitizeSettings(settings)));

/** Owner: bot pace for the whole table. */
export const setBotSpeed = (client, code, speed) => run(client.fb.set(roomRef(client, code, 'meta/botSpeed'), speed === 'fast' ? 'fast' : 'relaxed'));

/** Owner: adds a bot seat that clashes with nobody. */
export function addBot(client, code, members, bots) {
  const bot = nextBot(members, bots);
  return run(client.fb.set(roomRef(client, code, `bots/b${bot.order}`), bot));
}

export const removeBot = (client, code, key) => run(client.fb.remove(roomRef(client, code, `bots/${key}`)));

/** Owner, waiting room only: frees a member's seat (for someone who left). */
export const removeMember = (client, code, uid) => run(client.fb.remove(roomRef(client, code, `members/${uid}`)));

/** Takes over the owner role; the rules only allow it while the owner is offline. */
export const claimOwnership = (client, code) => run(client.fb.set(roomRef(client, code, 'meta/ownerUid'), client.uid));

/**
 * Leaves the waiting room. An owner hands the room to the next member first;
 * an owner who is alone closes the room. (Leaving during a trip keeps the
 * seat: see useOnlineRoom.)
 */
export async function leaveWaitingRoom(client, code, { isOwner, members }) {
  const { fb, uid } = client;
  const others = members.filter((m) => m.uid !== uid);
  if (isOwner && !others.length) {
    await run(fb.remove(roomRef(client, code)));
    return;
  }
  if (isOwner) await run(fb.set(roomRef(client, code, 'meta/ownerUid'), others[0].uid));
  await run(fb.remove(roomRef(client, code, `members/${uid}`)));
}

/**
 * Owner: starts the trip. Writes the seat map, the opening snapshot and an
 * empty log, then flips the room to playing, all in one atomic update.
 * @param {object} state the new game from createGame
 * @param {(string|null)[]} uids member uid per seat (null for bots)
 */
export function startTrip(client, code, state, uids) {
  const { fb, db } = client;
  const seats = {};
  state.players.forEach((p, i) => {
    if (uids[i]) seats[p.id] = uids[i];
  });
  return run(
    fb.update(fb.ref(db), {
      [roomPath(code, 'game')]: { id: state.id, startedAt: fb.serverTimestamp(), seats },
      [roomPath(code, 'snap')]: { n: 0, s: encodeState(state), by: client.uid, t: fb.serverTimestamp() },
      [roomPath(code, 'log')]: null,
      [roomPath(code, 'meta/status')]: 'playing',
    }),
  );
}
