/* ============================================================================
   FORMULA FRENZY — FIREBASE REALTIME ROOM API (ff_rooms/{CODE})
   Deterministic append-only action log with transaction-based sequence slots,
   presence tracking, seat reclaiming, and invite links (?room=CODE#formula-frenzy).
   ============================================================================ */

import { DEFAULT_SETTINGS, MAX_PLAYERS } from '../config/rules.js';
import { getFFOnlineClient } from './firebaseClient.js';

const ROOM_ROOT = 'ff_rooms';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(len = 5) {
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export function normalizeRoomCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function readInviteCodeFromUrl() {
  if (typeof window === 'undefined') return '';
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (hash !== 'formula-frenzy') return '';
  const code = new URLSearchParams(window.location.search).get('room');
  return code ? normalizeRoomCode(code) : '';
}

export function buildInviteUrl(code) {
  if (typeof window === 'undefined') return '';
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?room=${encodeURIComponent(code)}#formula-frenzy`;
}

export function formatEntryKey(index) {
  return `e${String(index).padStart(8, '0')}`;
}

export async function createFFRoom({ name, car, color, settings = DEFAULT_SETTINGS }) {
  const { db, uid, fb } = await getFFOnlineClient();
  const code = generateRoomCode(5);
  const now = Date.now();

  // Multi-path root update evaluates `meta/.write` and `members/$uid/.write` individually
  // so Firebase RTDB security rules pass cleanly without requiring root room `.write`!
  await fb.update(fb.ref(db), {
    [`${ROOM_ROOT}/${code}/meta`]: {
      ownerUid: uid,
      status: 'lobby',
      version: 'ff-1',
      createdAt: now,
      settings: { ...DEFAULT_SETTINGS, ...settings },
    },
    [`${ROOM_ROOT}/${code}/members/${uid}`]: {
      name: String(name || 'Driver').trim().slice(0, 18),
      car: String(car || 'modern-formula'),
      color: String(color || 'rosso'),
      joinedAt: now,
    },
  });

  attachPresence(db, fb, code, uid);
  return { code, uid };
}

export async function joinFFRoom({ code, name, car, color }) {
  const cleanCode = normalizeRoomCode(code);
  if (cleanCode.length < 4) throw new Error('Enter a valid 5-character room code.');

  const { db, uid, fb } = await getFFOnlineClient();
  const metaSnap = await fb.get(fb.ref(db, `${ROOM_ROOT}/${cleanCode}/meta`));
  if (!metaSnap.exists()) {
    throw new Error(`Room ${cleanCode} was not found.`);
  }
  const meta = metaSnap.val();
  const memberRef = fb.ref(db, `${ROOM_ROOT}/${cleanCode}/members/${uid}`);
  const existing = await fb.get(memberRef);

  if (!existing.exists()) {
    if (meta.status !== 'lobby') {
      throw new Error('This Grand Prix has already started.');
    }
    await fb.set(memberRef, {
      name: String(name || 'Driver').trim().slice(0, 18),
      car: String(car || 'f40'),
      color: String(color || 'teal'),
      joinedAt: Date.now(),
    });
  }

  attachPresence(db, fb, cleanCode, uid);
  return { code: cleanCode, uid };
}

function attachPresence(db, fb, code, uid) {
  const connId = `c${Math.random().toString(36).slice(2, 8)}`;
  const pRef = fb.ref(db, `${ROOM_ROOT}/${code}/presence/${uid}/${connId}`);
  fb.onDisconnect(pRef).remove().catch(() => {});
  fb.set(pRef, { at: Date.now(), visible: true }).catch(() => {});
  return pRef;
}

export async function updateFFMemberSeat(code, uid, patch) {
  const { db, fb } = await getFFOnlineClient();
  const ref = fb.ref(db, `${ROOM_ROOT}/${code}/members/${uid}`);
  const snap = await fb.get(ref);
  if (!snap.exists()) return;
  await fb.set(ref, { ...snap.val(), ...patch });
}

export async function updateFFRoomSettings(code, settings) {
  const { db, fb } = await getFFOnlineClient();
  await fb.set(fb.ref(db, `${ROOM_ROOT}/${code}/meta/settings`), { ...DEFAULT_SETTINGS, ...settings });
}

export async function addFFRoomBot(code, botKey, botData) {
  const { db, fb } = await getFFOnlineClient();
  await fb.set(fb.ref(db, `${ROOM_ROOT}/${code}/bots/${botKey}`), botData);
}

export async function removeFFRoomBot(code, botKey) {
  const { db, fb } = await getFFOnlineClient();
  await fb.remove(fb.ref(db, `${ROOM_ROOT}/${code}/bots/${botKey}`));
}

export async function startFFRoomMatch(code, roomData) {
  const { db, fb } = await getFFOnlineClient();
  const members = Object.entries(roomData.members || {})
    .sort(([, a], [, b]) => (a.joinedAt || 0) - (b.joinedAt || 0))
    .map(([uid, m]) => ({
      id: uid,
      name: m.name,
      isBot: false,
      car: m.car,
      color: m.color,
    }));

  const bots = Object.entries(roomData.bots || {})
    .sort(([, a], [, b]) => (a.order || 0) - (b.order || 0))
    .map(([key, b]) => ({
      id: key,
      name: b.name,
      isBot: true,
      car: b.car,
      color: b.color,
    }));

  const seats = [...members, ...bots].slice(0, MAX_PLAYERS);
  if (seats.length < 2) throw new Error('At least 2 drivers (humans or bots) are needed to start.');

  const gameInit = {
    seed: Date.now() >>> 0,
    startedAt: Date.now(),
    settings: { ...DEFAULT_SETTINGS, ...(roomData.meta?.settings || {}) },
    seats,
  };

  await fb.set(fb.ref(db, `${ROOM_ROOT}/${code}/game`), gameInit);
  await fb.set(fb.ref(db, `${ROOM_ROOT}/${code}/log`), null);
  await fb.set(fb.ref(db, `${ROOM_ROOT}/${code}/meta/status`), 'playing');
}

export async function appendFFRoomAction(code, uid, action) {
  const { db, fb } = await getFFOnlineClient();
  const logRef = fb.ref(db, `${ROOM_ROOT}/${code}/log`);
  const payload = JSON.stringify(action);

  // Transaction-safe append to next sequential slot e00000000, e00000001, ...
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const snap = await fb.get(logRef);
    const existing = snap.val() || {};
    const keys = Object.keys(existing).sort();
    const nextIdx = keys.length > 0 ? Number(keys[keys.length - 1].slice(1)) + 1 : 0;
    const slotRef = fb.ref(db, `${ROOM_ROOT}/${code}/log/${formatEntryKey(nextIdx)}`);

    const tx = await fb.runTransaction(slotRef, (cur) => {
      if (cur !== null) return undefined; // slot taken by another client -> retry
      return {
        a: payload,
        by: uid,
        t: Date.now(),
      };
    });

    if (tx.committed) return nextIdx;
  }

  throw new Error('Could not sync move due to high contention. Try again.');
}

export async function subscribeFFRoom(code, onData, onError) {
  const { db, uid, fb } = await getFFOnlineClient();
  // Subscribe to individual child paths so Firebase RTDB security rules always allow reads!
  const keys = ['meta', 'members', 'bots', 'presence', 'game', 'log'];
  const state = {};
  const seen = new Set();

  const emit = () => {
    if (!seen.has('meta') && !seen.has('members')) return;
    onData({ ...state }, uid);
  };

  const unsubs = keys.map((k) =>
    fb.onValue(
      fb.ref(db, `${ROOM_ROOT}/${code}/${k}`),
      (snap) => {
        seen.add(k);
        if (snap.exists()) state[k] = snap.val();
        else delete state[k];
        emit();
      },
      (err) => {
        onError?.(err);
      }
    )
  );

  const unsub = () => {
    for (const u of unsubs) {
      try {
        u();
      } catch {
        // ignore
      }
    }
  };
  return { unsub, uid };
}
