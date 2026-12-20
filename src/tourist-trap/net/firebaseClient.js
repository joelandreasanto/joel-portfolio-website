/* ============================================================================
   TOURIST TRAP — FIREBASE CLIENT
   Loads the Firebase SDK on demand (its own chunk, fetched only when someone
   opens an online room), signs the visitor in anonymously and hands out one
   shared client: { db, uid, fb } where fb is the firebase/database module.
   The anonymous account persists in the browser, which is what lets a
   refreshed tab reclaim its seat.
   ============================================================================ */

import { EMULATOR_AUTH_PORT, EMULATOR_DB_PORT, EMULATOR_HOST, firebaseConfig, onlineAvailable, useEmulator } from './firebaseConfig.js';

const APP_NAME = 'tourist-trap';

/** A failure the UI can explain: `code` picks the wording, `message` is shown. */
export class OnlineError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'OnlineError';
    this.code = code;
  }
}

const AUTH_MESSAGES = {
  'auth/operation-not-allowed': 'Online rooms need Anonymous sign-in, which is switched off in this Firebase project.',
  'auth/admin-restricted-operation': 'Online rooms need Anonymous sign-in, which is switched off in this Firebase project.',
  'auth/network-request-failed': 'Couldn’t reach the game server. Check your connection and try again.',
  'auth/invalid-api-key': 'The Firebase API key for online rooms is not valid.',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'The Firebase API key for online rooms is not valid.',
};

/** Turns any Firebase failure into an OnlineError with player-facing wording. */
export function toOnlineError(err) {
  if (err instanceof OnlineError) return err;
  const code = String(err?.code || '').toLowerCase();
  if (AUTH_MESSAGES[code]) return new OnlineError(code, AUTH_MESSAGES[code]);
  if (code === 'permission_denied' || /permission[_ ]denied/i.test(String(err?.message))) {
    return new OnlineError('permission-denied', 'The game server refused that move. The room may have changed: reload and try again.');
  }
  return new OnlineError(code || 'unknown', 'Something went wrong with the online room. Reload and try again.');
}

let clientPromise = null;

async function connect() {
  const [appSdk, authSdk, dbSdk] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/database')]);
  const app = appSdk.getApps().find((a) => a.name === APP_NAME) ?? appSdk.initializeApp(firebaseConfig, APP_NAME);
  const auth = authSdk.getAuth(app);
  const db = dbSdk.getDatabase(app);
  if (useEmulator) {
    authSdk.connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${EMULATOR_AUTH_PORT}`, { disableWarnings: true });
    dbSdk.connectDatabaseEmulator(db, EMULATOR_HOST, EMULATOR_DB_PORT);
  }
  await auth.authStateReady();
  const user = auth.currentUser ?? (await authSdk.signInAnonymously(auth)).user;
  return { app, db, uid: user.uid, fb: dbSdk };
}

/**
 * The shared online client. Rejects with an OnlineError when this build has
 * no Firebase config or the sign-in fails; a later call tries again.
 * @returns {Promise<{ app: object, db: object, uid: string, fb: object }>}
 */
export function getOnlineClient() {
  if (!onlineAvailable) {
    return Promise.reject(new OnlineError('unavailable', 'Online rooms aren’t set up on this site yet. Solo and pass-and-play work offline.'));
  }
  if (!clientPromise) {
    clientPromise = connect().catch((err) => {
      clientPromise = null;
      throw toOnlineError(err);
    });
  }
  return clientPromise;
}
