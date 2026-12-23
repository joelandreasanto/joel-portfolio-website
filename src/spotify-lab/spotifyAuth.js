/* ============================================================================
   SPOTIFY LAB — ZERO-BACKEND BROWSER PKCE OAUTH 2.0 & LIVE API CONNECTOR
   - Full cryptographic PKCE (SHA-256 `code_verifier` + `code_challenge`)
   - Tokens stored ONLY locally in Joel's browser `localStorage` (never in repo!)
   - Auto-refreshes expired 1h tokens seamlessly
   - Supports Live "Now Playing", "Recently Played" (last 50 tracks auto-merged
     into IndexedDB history!), User Profile & creating private Spotify Playlists!
   ============================================================================ */

const AUTH_STORAGE_KEY = 'joel-spotify-pkce-auth:v1';
const VERIFIER_KEY = 'joel-spotify-pkce-verifier';
const CLIENT_ID_KEY = 'joel-spotify-client-id';

const SCOPES = [
  'user-read-currently-playing',
  'user-read-recently-played',
  'user-top-read',
  'user-library-read',
  'playlist-read-private',
  'playlist-modify-private',
].join(' ');

function base64UrlEncode(bytes) {
  let str = '';
  for (let i = 0; i < bytes.length; i += 1) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function generatePkcePair() {
  const randomBytes = new Uint8Array(64);
  crypto.getRandomValues(randomBytes);
  const verifier = base64UrlEncode(randomBytes);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64UrlEncode(new Uint8Array(digest));
  return { verifier, challenge };
}

export function getSpotifyRedirectUri() {
  if (typeof window === 'undefined') return 'https://joelsanto.ch/';
  return `${window.location.origin}/`;
}

export function loadSavedClientId() {
  try {
    return localStorage.getItem(CLIENT_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function loadSpotifyAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSpotifyAuth() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(VERIFIER_KEY);
  } catch {
    // ignore
  }
}

export async function startSpotifyPkceLogin(clientId) {
  const cleanId = (clientId || '').trim();
  if (!cleanId) throw new Error('Enter your Spotify Client ID first.');
  const { verifier, challenge } = await generatePkcePair();
  localStorage.setItem(CLIENT_ID_KEY, cleanId);
  sessionStorage.setItem(VERIFIER_KEY, verifier);

  const params = new URLSearchParams({
    client_id: cleanId,
    response_type: 'code',
    redirect_uri: getSpotifyRedirectUri(),
    code_challenge_method: 'S256',
    code_challenge: challenge,
    scope: SCOPES,
    state: 'spotify-lab',
  });
  window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export async function completeSpotifyCallbackIfPresent() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  if (!code || state !== 'spotify-lab') return null;

  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  const clientId = loadSavedClientId();
  if (!verifier || !clientId) return null;

  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'authorization_code',
    code,
    redirect_uri: getSpotifyRedirectUri(),
    code_verifier: verifier,
  });

  const resp = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!resp.ok) {
    throw new Error(`Spotify token exchange failed (${resp.status}). Check your Redirect URI in Spotify Dashboard.`);
  }
  const data = await resp.json();
  const authObj = {
    clientId,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || '',
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000 - 30000,
  };
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authObj));
  sessionStorage.removeItem(VERIFIER_KEY);

  // Clean `?code=...&state=spotify-lab` from address bar & stay on `#private`!
  const cleanUrl = `${window.location.origin}/#private`;
  window.history.replaceState({}, '', cleanUrl);
  return authObj;
}

async function getValidAccessToken() {
  const auth = loadSpotifyAuth();
  if (!auth?.accessToken) return null;
  if (Date.now() < (auth.expiresAt || 0)) return auth.accessToken;
  if (!auth.refreshToken || !auth.clientId) return null;

  const body = new URLSearchParams({
    client_id: auth.clientId,
    grant_type: 'refresh_token',
    refresh_token: auth.refreshToken,
  });
  const resp = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!resp.ok) return null;
  const data = await resp.json();
  const updated = {
    ...auth,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || auth.refreshToken,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000 - 30000,
  };
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
  return updated.accessToken;
}

async function spotifyGet(endpoint) {
  const token = await getValidAccessToken();
  if (!token) throw new Error('Spotify session not connected.');
  const resp = await fetch(`https://api.spotify.com/v1${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (resp.status === 204) return null;
  if (!resp.ok) throw new Error(`Spotify API error (${resp.status}).`);
  return resp.json();
}

export async function fetchSpotifyProfile() {
  return spotifyGet('/me');
}

export async function fetchCurrentlyPlaying() {
  return spotifyGet('/me/player/currently-playing');
}

export async function fetchRecentlyPlayed(limit = 50) {
  const data = await spotifyGet(`/me/player/recently-played?limit=${limit}`);
  return data?.items || [];
}

export async function exportStagedTracksToPlaylist(playlistName, stagedTrackStrings) {
  const token = await getValidAccessToken();
  if (!token) throw new Error('Connect Spotify PKCE first.');
  const me = await fetchSpotifyProfile();
  if (!me?.id) throw new Error('Could not read Spotify profile.');

  // Resolve Spotify track URIs (first 40 staged tracks)
  const uris = [];
  for (const label of stagedTrackStrings.slice(0, 40)) {
    const q = encodeURIComponent(label.replace(' - ', ' '));
    const found = await spotifyGet(`/search?q=${q}&type=track&limit=1`);
    const uri = found?.tracks?.items?.[0]?.uri;
    if (uri) uris.push(uri);
  }
  if (uris.length === 0) throw new Error('No matching Spotify tracks found for staged queue.');

  const createResp = await fetch(`https://api.spotify.com/v1/users/${encodeURIComponent(me.id)}/playlists`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: playlistName || 'Spotify Lab Session',
      description: 'Curated in Joel Santo Spotify Lab',
      public: false,
    }),
  });
  if (!createResp.ok) throw new Error(`Could not create playlist (${createResp.status}).`);
  const pl = await createResp.json();

  await fetch(`https://api.spotify.com/v1/playlists/${pl.id}/tracks`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ uris }),
  });

  return { name: pl.name, url: pl.external_urls?.spotify || '', count: uris.length };
}
