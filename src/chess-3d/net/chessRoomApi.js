/* ============================================================================
   3D CHESS — FIREBASE ONLINE ROOMS API (`chess_rooms/{CODE}`)
   Reuses the shared VITE_FIREBASE_* project config; loads Firebase SDK lazily.
   ============================================================================ */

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
export const chessOnlineAvailable = firebaseConfig !== null;

const APP_NAME = 'chess-3d';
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

export function getChessOnlineClient() {
  if (!chessOnlineAvailable) {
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

export function normalizeChessCode(raw) {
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

export function buildChessInviteUrl(code) {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?room=${encodeURIComponent(code)}#chess-3d`;
}

export function readChessRoomCodeFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    return normalizeChessCode(params.get('room') || '');
  } catch {
    return '';
  }
}

export function setChessRoomCodeInUrl(code) {
  try {
    const url = new URL(window.location.href);
    if (code) url.searchParams.set('room', code);
    else url.searchParams.delete('room');
    url.hash = 'chess-3d';
    window.history.replaceState(null, '', url.toString());
  } catch {
    // ignore history errors
  }
}

function sanitizeName(name) {
  const trimmed = String(name || '').trim().slice(0, 18);
  return trimmed || 'Player';
}

export async function createChessRoom({ playerName, hostSide = 'w' }) {
  const { db, uid, fb } = await getChessOnlineClient();
  const cleanName = sanitizeName(playerName);
  const resolvedSide = hostSide === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : hostSide === 'b' ? 'b' : 'w';

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateRoomCode();
    const metaRef = fb.ref(db, `chess_rooms/${code}/meta`);
    const existing = await fb.get(metaRef);
    if (existing.exists()) continue;

    const now = Date.now();
    await fb.set(metaRef, {
      ownerUid: uid,
      status: 'waiting',
      version: '1.0',
      createdAt: now,
      matchId: 1,
      resignedBy: '',
    });

    const seatRef = fb.ref(db, `chess_rooms/${code}/seats/${resolvedSide}`);
    await fb.set(seatRef, {
      uid,
      name: cleanName,
      joinedAt: now,
    });

    return { code, uid, myColor: resolvedSide };
  }
  throw new Error('Could not allocate a unique room code. Please try again.');
}

export async function joinChessRoom({ code: rawCode, playerName }) {
  const code = normalizeChessCode(rawCode);
  if (code.length < 4) throw new Error('Enter a valid 5-character room code.');
  const { db, uid, fb } = await getChessOnlineClient();
  const cleanName = sanitizeName(playerName);

  const metaSnap = await fb.get(fb.ref(db, `chess_rooms/${code}/meta`));
  if (!metaSnap.exists()) {
    throw new Error(`Room ${code} was not found.`);
  }

  const seatsSnap = await fb.get(fb.ref(db, `chess_rooms/${code}/seats`));
  const seats = seatsSnap.exists() ? seatsSnap.val() : {};

  if (seats.w?.uid === uid) return { code, uid, myColor: 'w' };
  if (seats.b?.uid === uid) return { code, uid, myColor: 'b' };

  const openColor = !seats.w ? 'w' : !seats.b ? 'b' : null;
  if (!openColor) {
    throw new Error(`Room ${code} already has two seated players.`);
  }

  const now = Date.now();
  await fb.set(fb.ref(db, `chess_rooms/${code}/seats/${openColor}`), {
    uid,
    name: cleanName,
    joinedAt: now,
  });

  // Mark room playing once both seats are filled
  await fb.set(fb.ref(db, `chess_rooms/${code}/meta/status`), 'playing');
  return { code, uid, myColor: openColor };
}

export async function subscribeChessRoom(code, onUpdate, onError) {
  const { db, uid, fb } = await getChessOnlineClient();

  // Track simple presence
  const connId = `c_${Math.random().toString(36).slice(2, 10)}`;
  const presRef = fb.ref(db, `chess_rooms/${code}/presence/${uid}/${connId}`);
  const setPresence = () => {
    fb.set(presRef, { at: Date.now(), visible: !document.hidden }).catch(() => {});
  };
  try {
    await fb.onDisconnect(presRef).remove();
    setPresence();
  } catch {
    // non-fatal
  }

  // Subscribe to individual child paths so Firebase RTDB security rules always allow reads!
  const keys = ['meta', 'seats', 'presence', 'moves', 'chat'];
  const state = {};
  const seen = new Set();

  const emit = () => {
    if (!seen.has('meta') && !seen.has('seats')) return;
    onUpdate({ ...state }, uid);
  };

  const unsubs = keys.map((k) =>
    fb.onValue(
      fb.ref(db, `chess_rooms/${code}/${k}`),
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

  return () => {
    for (const u of unsubs) {
      try {
        u();
      } catch {
        // ignore
      }
    }
    fb.remove(presRef).catch(() => {});
  };
}

export async function submitChessMove(code, seqIndex, move) {
  const { db, uid, fb } = await getChessOnlineClient();
  const key = `m${String(seqIndex).padStart(6, '0')}`;
  const moveRef = fb.ref(db, `chess_rooms/${code}/moves/${key}`);
  await fb.set(moveRef, {
    fr: move.from.r,
    fc: move.from.c,
    tr: move.to.r,
    tc: move.to.c,
    promo: move.promotion || '',
    by: uid,
    t: Date.now(),
  });
}

export async function submitChessResign(code, color) {
  const { db, fb } = await getChessOnlineClient();
  await fb.set(fb.ref(db, `chess_rooms/${code}/meta/resignedBy`), color);
}

export async function requestChessRematch(code, currentMatchId, swapSides = true, currentSeats = null) {
  const { db, fb } = await getChessOnlineClient();
  await fb.remove(fb.ref(db, `chess_rooms/${code}/moves`));
  await fb.set(fb.ref(db, `chess_rooms/${code}/meta/resignedBy`), '');
  if (swapSides && currentSeats?.w && currentSeats?.b) {
    await fb.set(fb.ref(db, `chess_rooms/${code}/seats`), {
      w: currentSeats.b,
      b: currentSeats.w,
    });
  }
  await fb.set(fb.ref(db, `chess_rooms/${code}/meta/matchId`), (currentMatchId || 1) + 1);
  await fb.set(fb.ref(db, `chess_rooms/${code}/meta/status`), 'playing');
}

export async function sendChessChat(code, senderName, text) {
  const cleanText = String(text || '').trim().slice(0, 220);
  if (!cleanText) return;
  const { db, uid, fb } = await getChessOnlineClient();
  const key = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await fb.set(fb.ref(db, `chess_rooms/${code}/chat/${key}`), {
    by: uid,
    name: sanitizeName(senderName),
    text: cleanText,
    t: Date.now(),
  });
}
