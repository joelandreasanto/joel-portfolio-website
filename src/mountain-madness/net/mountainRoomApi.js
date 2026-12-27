/* ============================================================================
   MOUNTAIN MADNESS — FIREBASE ONLINE ROOMS API (`mm_rooms/{CODE}`)
   Reuses the shared VITE_FIREBASE_* project config; loads Firebase lazily.
   ============================================================================ */

import { CLIMBER_ROSTER } from '../data/mountainConfig.js';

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
export const mmOnlineAvailable = firebaseConfig !== null;

const APP_NAME = 'mountain-madness';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let clientPromise = null;

async function connect() {
  const [appSdk, authSdk, dbSdk] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/database'),
  ]);
  const app = appSdk.getApps().find((a) => a.name === APP_NAME) ?? appSdk.initializeApp(firebaseConfig, APP_NAME);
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

export function getMMOnlineClient() {
  if (!mmOnlineAvailable) {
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

export function normalizeMMCode(raw) {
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

export function buildMMInviteUrl(code) {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?room=${encodeURIComponent(code)}#mountain-madness`;
}

export function readMMRoomCodeFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    return normalizeMMCode(params.get('room') || '');
  } catch {
    return '';
  }
}

export function setMMRoomCodeInUrl(code) {
  try {
    const url = new URL(window.location.href);
    if (code) url.searchParams.set('room', code);
    else url.searchParams.delete('room');
    url.hash = 'mountain-madness';
    window.history.replaceState(null, '', url.toString());
  } catch {
    // ignore
  }
}

function sanitizeName(name) {
  return String(name || '').trim().slice(0, 18) || 'Climber';
}

export async function createMMRoom({ playerName }) {
  const { db, uid, fb } = await getMMOnlineClient();
  const cleanName = sanitizeName(playerName);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateRoomCode();
    const metaRef = fb.ref(db, `mm_rooms/${code}/meta`);
    const existing = await fb.get(metaRef);
    if (existing.exists()) continue;

    const now = Date.now();
    await fb.set(metaRef, {
      ownerUid: uid,
      status: 'lobby',
      version: '1.0',
      createdAt: now,
    });
    await fb.set(fb.ref(db, `mm_rooms/${code}/members/${uid}`), {
      name: cleanName,
      avatarId: CLIMBER_ROSTER[0].id,
      joinedAt: now,
    });
    return { code, uid };
  }
  throw new Error('Could not create room code. Please try again.');
}

export async function joinMMRoom({ code: rawCode, playerName }) {
  const code = normalizeMMCode(rawCode);
  if (code.length < 4) throw new Error('Enter a valid 5-character room code.');
  const { db, uid, fb } = await getMMOnlineClient();
  const cleanName = sanitizeName(playerName);

  const metaSnap = await fb.get(fb.ref(db, `mm_rooms/${code}/meta`));
  if (!metaSnap.exists()) throw new Error(`Room ${code} was not found.`);

  const meta = metaSnap.val();
  const existingMember = await fb.get(fb.ref(db, `mm_rooms/${code}/members/${uid}`));
  if (existingMember.exists()) return { code, uid };

  if (meta.status !== 'lobby') {
    throw new Error(`Room ${code} has already started climbing.`);
  }

  const membersSnap = await fb.get(fb.ref(db, `mm_rooms/${code}/members`));
  const memberCount = membersSnap.exists() ? Object.keys(membersSnap.val()).length : 0;
  if (memberCount >= 4) throw new Error(`Room ${code} is full (4 climbers max).`);

  const av = CLIMBER_ROSTER[memberCount % CLIMBER_ROSTER.length];
  await fb.set(fb.ref(db, `mm_rooms/${code}/members/${uid}`), {
    name: cleanName,
    avatarId: av.id,
    joinedAt: Date.now(),
  });
  return { code, uid };
}

export async function subscribeMMRoom(code, onUpdate, onError) {
  const { db, uid, fb } = await getMMOnlineClient();
  // Subscribe to individual child paths so Firebase RTDB security rules
  // (which grant `.read` per child node rather than the room root) always allow reads!
  const keys = ['meta', 'members', 'game', 'log', 'chat'];
  const state = {};
  const seen = new Set();

  const emit = () => {
    if (!seen.has('meta') && !seen.has('members')) return;
    onUpdate({ ...state }, uid);
  };

  const unsubs = keys.map((k) =>
    fb.onValue(
      fb.ref(db, `mm_rooms/${code}/${k}`),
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

export async function startMMOnlineGame(code, { seats, seed }) {
  const { db, fb } = await getMMOnlineClient();
  await fb.remove(fb.ref(db, `mm_rooms/${code}/log`));
  await fb.set(fb.ref(db, `mm_rooms/${code}/game`), {
    seed,
    startedAt: Date.now(),
    seats,
  });
  await fb.set(fb.ref(db, `mm_rooms/${code}/meta/status`), 'playing');
}

export async function submitMMAction(code, seqIndex, action) {
  const { db, uid, fb } = await getMMOnlineClient();
  const payload = JSON.stringify(action);

  // Transaction-safe sequential slot append: if two players inspect props in the
  // Castle at the exact same moment, the second player cleanly claims the next slot!
  let startIdx = Math.max(0, Number(seqIndex) || 0);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    if (attempt > 0) {
      const snap = await fb.get(fb.ref(db, `mm_rooms/${code}/log`));
      const existing = snap.exists() ? snap.val() : {};
      const keys = Object.keys(existing).sort();
      startIdx = keys.length > 0 ? Number(keys[keys.length - 1].slice(1)) + 1 : 0;
    }
    const key = `e${String(startIdx).padStart(6, '0')}`;
    const slotRef = fb.ref(db, `mm_rooms/${code}/log/${key}`);
    const tx = await fb.runTransaction(slotRef, (cur) => {
      if (cur !== null) return undefined;
      return {
        a: payload,
        by: uid,
        t: Date.now(),
      };
    });
    if (tx.committed) return startIdx;
  }
  throw new Error('Could not sync move — please try again.');
}

export async function sendMMChat(code, senderName, text) {
  const cleanText = String(text || '').trim().slice(0, 220);
  if (!cleanText) return;
  const { db, uid, fb } = await getMMOnlineClient();
  const key = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await fb.set(fb.ref(db, `mm_rooms/${code}/chat/${key}`), {
    by: uid,
    name: sanitizeName(senderName),
    text: cleanText,
    t: Date.now(),
  });
}
