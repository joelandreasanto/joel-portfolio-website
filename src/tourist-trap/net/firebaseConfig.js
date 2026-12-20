/* ============================================================================
   TOURIST TRAP — FIREBASE CONFIG (Section 9)
   The public Firebase web config comes from Vite env vars, so it lives in
   .env.local (gitignored) on your machine and in Vercel's project settings.
   It is safe to ship to browsers: database.rules.json is what protects the
   data. Online rooms switch on only when the config is complete; without it
   the game falls back to solo vs bots and local pass-and-play.

   VITE_FIREBASE_API_KEY        VITE_FIREBASE_PROJECT_ID
   VITE_FIREBASE_AUTH_DOMAIN    VITE_FIREBASE_APP_ID
   VITE_FIREBASE_DATABASE_URL
   VITE_FIREBASE_EMULATOR=true  dev only: use the local Firebase Emulator Suite
                                (database :9000, auth :9099), no project needed
   ============================================================================ */

const env = import.meta.env ?? {};

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

/** True when the local Firebase Emulator Suite should be used (dev builds only). */
export const useEmulator = Boolean(env.DEV) && clean(env.VITE_FIREBASE_EMULATOR) === 'true';

export const EMULATOR_HOST = '127.0.0.1';
export const EMULATOR_DB_PORT = 9000;
export const EMULATOR_AUTH_PORT = 9099;

function readConfig() {
  if (useEmulator) {
    const projectId = clean(env.VITE_FIREBASE_PROJECT_ID) || 'demo-tourist-trap';
    return {
      apiKey: 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      databaseURL: `http://${EMULATOR_HOST}:${EMULATOR_DB_PORT}?ns=${projectId}`,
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
  const required = ['apiKey', 'databaseURL', 'projectId', 'appId'];
  if (!required.every((key) => config[key])) return null;
  if (!config.authDomain) config.authDomain = `${config.projectId}.firebaseapp.com`;
  return config;
}

/**
 * The .env.local keys online rooms read, with a placeholder for the setup
 * callout. authDomain is optional (it defaults to <projectId>.firebaseapp.com).
 */
export const FIREBASE_ENV_KEYS = [
  { key: 'VITE_FIREBASE_API_KEY', field: 'apiKey', example: 'AIza…', required: true },
  { key: 'VITE_FIREBASE_AUTH_DOMAIN', field: 'authDomain', example: 'your-project.firebaseapp.com', required: false },
  { key: 'VITE_FIREBASE_DATABASE_URL', field: 'databaseURL', example: 'https://your-project-default-rtdb.europe-west1.firebasedatabase.app', required: true },
  { key: 'VITE_FIREBASE_PROJECT_ID', field: 'projectId', example: 'your-project', required: true },
  { key: 'VITE_FIREBASE_APP_ID', field: 'appId', example: '1:123456789012:web:abc123def456', required: true },
];

/** Required keys that are still empty in this build (shown by the setup callout). */
export const missingFirebaseEnv = FIREBASE_ENV_KEYS.filter((k) => k.required && !clean(env[k.key])).map((k) => k.key);

/** The Firebase web config, or null when online rooms are not set up on this build. */
export const firebaseConfig = readConfig();

/** Whether this build can host and join online rooms. */
export const onlineAvailable = firebaseConfig !== null;
