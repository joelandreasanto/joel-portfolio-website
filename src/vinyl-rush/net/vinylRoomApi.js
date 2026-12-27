/* ============================================================================
   VINYL RUSH — FIREBASE PRIVATE ROOMS API (`vr_rooms/{CODE}`)
   - Atomic `runTransaction` log slots so first-to-buzz Counter-Guess claims
     have ZERO race conditions!
   - Supports up to 8 players per private room, custom win target (6..20),
     optional host-imported custom deck, remote playback commands (Play/Pause/
     Skip +20s/+45s), live room chat, and WebRTC audio signaling!
   ============================================================================ */

import { DEFAULT_WIN_TARGET, PLAYER_COLORS } from '../data/vinylTracks.js';

const env = import.meta.env ?? {};
const clean = (v) => (typeof v === 'string' ? v.trim() : '');

export const useEmulator = Boolean(env.DEV) && clean(env.VITE_FIREBASE_EMULATOR) === 'true';

function readConfig() {
  if (useEmulator) {
    const projectId = clean(env.VITE_FIREBASE_PROJECT_ID) || 'demo-tourist-trap';
    return {
      apiKey: 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      databaseURL: `http://127.0.0.1:9000?ns=${projectId}`,
      projectId,
      appId: 'demo-app',
    };
  }
  const config = {
    apiKey: clean(env.VITE_FIREBASE_API_KEY),
    authDomain: clean(env.VITE_FIREBASE_AUTH_DOMAIN),
    databaseURL: clean(env.VITE_FIREBASE_DATABASE_URL),
    projectId: clean(env.VITE_FIREBASE_PROJECT_ID),
    appId: clean(env.VITE_FIREBASE_APP_ID),
  };
  if (!config.apiKey || !config.databaseURL || !config.projectId || !config.appId) return null;
  if (!config.authDomain) config.authDomain = `${config.projectId}.firebaseapp.com`;
  return config;
}

export const firebaseConfig = readConfig();
export const vrOnlineAvailable = firebaseConfig !== null;

const APP_NAME = 'vinyl-rush';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let clientPromise = null;

async function connect() {
  const [appSdk, authSdk, dbSdk] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/database'),
  ]);
  const app =
    appSdk.getApps().find((a) => a.name === APP_NAME) ??
    appSdk.initializeApp(firebaseConfig, APP_NAME);
  const auth = authSdk.getAuth(app);
  const db = dbSdk.getDatabase(app);
  if (useEmulator) {
    authSdk.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    dbSdk.connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  await auth.authStateReady();
  const user = auth.currentUser ?? (await authSdk.signInAnonymously(auth)).user;
  return { app, db, uid: user.uid, fb: dbSdk };
}

export function getVROnlineClient() {
  if (!vrOnlineAvailable) {
    return Promise.reject(new Error('Online rooms are not configured in this build.'));
  }
  if (!clientPromise) {
    clientPromise = connect().catch((err) => {
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}

export function normalizeVRCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g, '')
    .slice(0, 6);
}

function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 5; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function buildVRInviteUrl(code) {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?room=${encodeURIComponent(code)}#vinyl-rush`;
}

export function readVRRoomCodeFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    return normalizeVRCode(params.get('room') || '');
  } catch {
    return '';
  }
}

export function setVRRoomCodeInUrl(code) {
  try {
    const url = new URL(window.location.href);
    if (code) url.searchParams.set('room', code);
    else url.searchParams.delete('room');
    url.hash = 'vinyl-rush';
    window.history.replaceState(null, '', url.toString());
  } catch {
    // ignore
  }
}

function sanitizeName(name) {
  return String(name || '').trim().slice(0, 18) || 'DJ';
}

export async function createVRRoom({ playerName, winTarget = DEFAULT_WIN_TARGET }) {
  const { db, uid, fb } = await getVROnlineClient();
  const cleanName = sanitizeName(playerName);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateRoomCode();
    const metaRef = fb.ref(db, `vr_rooms/${code}/meta`);
    const existing = await fb.get(metaRef);
    if (existing.exists()) continue;

    const now = Date.now();
    await fb.set(metaRef, {
      ownerUid: uid,
      status: 'lobby',
      winTarget: Number(winTarget) || DEFAULT_WIN_TARGET,
      version: '1.0',
      createdAt: now,
    });
    await fb.set(fb.ref(db, `vr_rooms/${code}/members/${uid}`), {
      name: cleanName,
      color: PLAYER_COLORS[0],
      joinedAt: now,
    });
    return { code, uid };
  }
  throw new Error('Could not create room code. Please try again.');
}

export async function joinVRRoom({ code: rawCode, playerName }) {
  const code = normalizeVRCode(rawCode);
  if (code.length < 4) throw new Error('Enter a valid 5-character room code.');
  const { db, uid, fb } = await getVROnlineClient();
  const cleanName = sanitizeName(playerName);

  const metaSnap = await fb.get(fb.ref(db, `vr_rooms/${code}/meta`));
  if (!metaSnap.exists()) throw new Error(`Room ${code} was not found.`);

  const meta = metaSnap.val();
  const existingMember = await fb.get(fb.ref(db, `vr_rooms/${code}/members/${uid}`));
  if (existingMember.exists()) return { code, uid };

  if (meta.status !== 'lobby') {
    throw new Error(`Room ${code} has already started spinning.`);
  }

  const membersSnap = await fb.get(fb.ref(db, `vr_rooms/${code}/members`));
  const memberCount = membersSnap.exists() ? Object.keys(membersSnap.val()).length : 0;
  if (memberCount >= 8) throw new Error(`Room ${code} is full (8 players max).`);

  await fb.set(fb.ref(db, `vr_rooms/${code}/members/${uid}`), {
    name: cleanName,
    color: PLAYER_COLORS[memberCount % PLAYER_COLORS.length],
    joinedAt: Date.now(),
  });
  return { code, uid };
}

export async function updateVRWinTarget(code, winTarget) {
  const { db, fb } = await getVROnlineClient();
  await fb.set(fb.ref(db, `vr_rooms/${code}/meta/winTarget`), Number(winTarget) || DEFAULT_WIN_TARGET);
}

export async function subscribeVRRoom(code, onUpdate, onError) {
  const { db, uid, fb } = await getVROnlineClient();
  // Subscribe to individual child paths so Firebase RTDB security rules always allow reads!
  const keys = ['meta', 'members', 'game', 'log', 'playbackCmd', 'rtc', 'chat'];
  const state = {};
  const seen = new Set();

  const emit = () => {
    if (!seen.has('meta') && !seen.has('members')) return;
    onUpdate({ ...state }, uid);
  };

  const unsubs = keys.map((k) =>
    fb.onValue(
      fb.ref(db, `vr_rooms/${code}/${k}`),
      (snap) => {
        seen.add(k);
        if (snap.exists()) state[k] = snap.val();
        else delete state[k];
        emit();
      },
      (err) => onError?.(err)
    )
  );

  return () => {
    for (const u of unsubs) {
      try {
        u();
      } catch {
        // ignore
      }
    }
  };
}

export async function startVROnlineGame(
  code,
  { seats, seed, winTarget, customDeck = null, audioMode = 'speaker' }
) {
  const { db, fb } = await getVROnlineClient();
  await fb.remove(fb.ref(db, `vr_rooms/${code}/log`));
  const payload = {
    seed,
    winTarget: Number(winTarget) || DEFAULT_WIN_TARGET,
    audioMode: audioMode === 'remote' ? 'remote' : 'speaker',
    startedAt: Date.now(),
    seats,
  };
  if (Array.isArray(customDeck) && customDeck.length >= 15) {
    payload.customDeck = customDeck;
  }
  await fb.set(fb.ref(db, `vr_rooms/${code}/game`), payload);
  await fb.set(fb.ref(db, `vr_rooms/${code}/meta/status`), 'playing');
}

/**
 * Atomic transaction write to `log/eNNNNNN` — guarantees the FIRST rival to hit
 * Counter-Guess wins the exclusive lock with zero race conditions!
 */
export async function submitVRAction(code, seqIndex, action) {
  const { db, uid, fb } = await getVROnlineClient();
  const key = `e${String(seqIndex).padStart(6, '0')}`;
  const entryRef = fb.ref(db, `vr_rooms/${code}/log/${key}`);
  const res = await fb.runTransaction(entryRef, (current) => {
    if (current !== null) return; // Slot already claimed by an earlier player!
    return {
      a: JSON.stringify(action),
      by: uid,
      t: Date.now(),
    };
  });
  return Boolean(res.committed);
}

export async function sendVRPlaybackCommand(code, cmd) {
  const { db, uid, fb } = await getVROnlineClient();
  await fb.set(fb.ref(db, `vr_rooms/${code}/playbackCmd`), {
    ...cmd,
    by: uid,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    t: Date.now(),
  });
}

export async function sendVRChat(code, senderName, text) {
  const cleanText = String(text || '').trim().slice(0, 220);
  if (!cleanText) return;
  const { db, uid, fb } = await getVROnlineClient();
  const key = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await fb.set(fb.ref(db, `vr_rooms/${code}/chat/${key}`), {
    by: uid,
    name: sanitizeName(senderName),
    text: cleanText,
    t: Date.now(),
  });
}
