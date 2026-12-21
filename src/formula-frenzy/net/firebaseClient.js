/* ============================================================================
   FORMULA FRENZY — FIREBASE ONLINE CLIENT
   Shares the existing VITE_FIREBASE_* config from .env.local / Vercel.
   Loads the Firebase SDK lazily only when a player uses Online Rooms.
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
export const onlineAvailable = firebaseConfig !== null;

const APP_NAME = 'formula-frenzy';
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

export function getFFOnlineClient() {
  if (!onlineAvailable) {
    return Promise.reject(new Error('Firebase online rooms are not configured in this build.'));
  }
  if (!clientPromise) {
    clientPromise = connect().catch((err) => {
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}
