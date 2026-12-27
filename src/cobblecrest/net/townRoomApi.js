/* ============================================================================
   COBBLECREST — FIREBASE ONLINE ROOMS API (`town_rooms/{CODE}`)
   Reuses the shared VITE_FIREBASE_* project config; loads Firebase lazily.
   ============================================================================ */

import { PLAYER_PALETTE } from '../engine/townModes.js';

const env = import.meta.env ?? {};
const clean = (v) => (typeof v === 'string' ? v.trim() : '');
const useEmulator = Boolean(env.DEV) && clean(env.VITE_FIREBASE_EMULATOR) === 'true';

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
export const townOnlineAvailable = firebaseConfig !== null;

const APP_NAME = 'cobblecrest-town';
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
  if (useEmulator && !auth.emulatorConfig) {
    authSdk.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  }
  if (!auth.currentUser) {
    await authSdk.signInAnonymously(auth);
  }
  return { auth, db, dbSdk, uid: auth.currentUser.uid };
}

export function getTownClient() {
  if (!townOnlineAvailable) return Promise.reject(new Error('Online rooms are not configured.'));
  if (!clientPromise) clientPromise = connect();
  return clientPromise;
}

function makeRoomCode() {
  let code = '';
  for (let i = 0; i < 5; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function readTownRoomCodeFromUrl() {
  if (typeof window === 'undefined') return '';
  const hash = window.location.hash || '';
  if (!hash.includes('cobblecrest')) return '';
  const params = new URLSearchParams(window.location.search);
  return (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
}

export function buildTownInviteUrl(code) {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.searchParams.set('room', code);
  url.hash = 'cobblecrest';
  return url.toString();
}

export async function createTownRoom({ hostName, modeId = 'tag', playRadius = 128 }) {
  const { db, dbSdk, uid } = await getTownClient();
  const code = makeRoomCode();

  // Multi-path root update evaluates `meta/.write` and `players/$uid/.write` individually!
  await dbSdk.update(dbSdk.ref(db), {
    [`town_rooms/${code}/meta`]: {
      code,
      hostUid: uid,
      modeId,
      playRadius,
      createdAt: Date.now(),
    },
    [`town_rooms/${code}/players/${uid}`]: {
      name: (hostName || 'Host').slice(0, 18),
      color: PLAYER_PALETTE[0],
      team: 'red',
      x: 0,
      y: 0,
      z: 11,
      yaw: Math.PI,
      speed: 0,
      onGround: true,
      drawPct: 0,
      updatedAt: Date.now(),
    },
  });

  dbSdk.onDisconnect(dbSdk.ref(db, `town_rooms/${code}/players/${uid}`)).remove();
  return { code, uid };
}

export async function joinTownRoom({ code, playerName }) {
  const cleanCode = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (cleanCode.length !== 5) throw new Error('Room code must be 5 characters.');
  const { db, dbSdk, uid } = await getTownClient();
  const snap = await dbSdk.get(dbSdk.ref(db, `town_rooms/${cleanCode}/meta`));
  if (!snap.exists()) throw new Error(`Room ${cleanCode} not found.`);

  const playersSnap = await dbSdk.get(dbSdk.ref(db, `town_rooms/${cleanCode}/players`));
  const count = playersSnap.exists() ? Object.keys(playersSnap.val()).length : 1;

  await dbSdk.set(dbSdk.ref(db, `town_rooms/${cleanCode}/players/${uid}`), {
    name: (playerName || 'Guest').slice(0, 18),
    color: PLAYER_PALETTE[count % PLAYER_PALETTE.length],
    team: count % 2 === 0 ? 'red' : 'blue',
    x: 11,
    y: 0,
    z: 0,
    yaw: -Math.PI / 2,
    speed: 0,
    onGround: true,
    drawPct: 0,
    updatedAt: Date.now(),
  });
  dbSdk.onDisconnect(dbSdk.ref(db, `town_rooms/${cleanCode}/players/${uid}`)).remove();

  return { code: cleanCode, uid, meta: snap.val() };
}

export async function leaveTownRoom(code, uid) {
  if (!code || !uid || !townOnlineAvailable) return;
  try {
    const { db, dbSdk } = await getTownClient();
    await dbSdk.remove(dbSdk.ref(db, `town_rooms/${code}/players/${uid}`));
  } catch {
    // ignore
  }
}

export async function publishPlayerPose(code, uid, pose) {
  if (!code || !uid) return;
  try {
    const { db, dbSdk } = await getTownClient();
    await dbSdk.update(dbSdk.ref(db, `town_rooms/${code}/players/${uid}`), {
      ...pose,
      updatedAt: Date.now(),
    });
  } catch {
    // ignore transient network drop
  }
}

export async function publishDoorToggle(code, doorId, isOpen) {
  if (!code || !doorId) return;
  try {
    const { db, dbSdk } = await getTownClient();
    await dbSdk.set(dbSdk.ref(db, `town_rooms/${code}/doors/${doorId}`), Boolean(isOpen));
  } catch {
    // ignore
  }
}

export async function publishArrowShot(code, uid, arrowData) {
  if (!code || !uid) return;
  try {
    const { db, dbSdk } = await getTownClient();
    await dbSdk.set(dbSdk.ref(db, `town_rooms/${code}/lastArrow`), {
      ownerId: uid,
      ...arrowData,
      ts: Date.now(),
    });
  } catch {
    // ignore
  }
}

export async function updateTownRoomMeta(code, patch) {
  if (!code) return;
  try {
    const { db, dbSdk } = await getTownClient();
    await dbSdk.update(dbSdk.ref(db, `town_rooms/${code}/meta`), patch);
  } catch {
    // ignore
  }
}

export async function subscribeTownRoom(code, onSnapshot) {
  const { db, dbSdk } = await getTownClient();
  const rootRef = dbSdk.ref(db, `town_rooms/${code}`);
  const unsub = dbSdk.onValue(rootRef, (snap) => {
    onSnapshot(snap.exists() ? snap.val() : null);
  });
  return () => unsub();
}
