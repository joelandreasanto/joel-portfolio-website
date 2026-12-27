/* ============================================================================
   VINYL RUSH — HOST-ONLY SPOTIFY PKCE + WEB PLAYBACK SDK (100% SPOILER-FREE)
   - Tokens live ONLY in the host's own browser localStorage (zero backend,
     zero exposure to strangers or other players in the room!).
   - Reuses the exact same Redirect URI (`${origin}/`) & saved Client ID from
     Spotify Lab so zero extra Spotify Dashboard setup is needed.
   - Plays full-length ad-free Spotify tracks directly inside the Vinyl Rush
     tab via Web Playback SDK, while masking `navigator.mediaSession.metadata`
     so even OS media overlays / Bluetooth HUDs never spoil the track for Joel!
   - Can also import any Spotify playlist (e.g. official Hitster playlist or
     Joel's own copy) while cross-checking original release years against our
     offline verified database!
   ============================================================================ */

import { resolveVerifiedReleaseYear } from '../data/vinylTracks.js';

const AUTH_KEY = 'joel-vinyl-rush-spotify:v1';
const VERIFIER_KEY = 'joel-vinyl-rush-pkce-verifier';
const RETURN_ROOM_KEY = 'joel-vinyl-rush-return-room';
const SHARED_CLIENT_ID_KEY = 'joel-spotify-client-id';

const SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'playlist-read-private',
  'playlist-read-collaborative',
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

export function loadSavedSpotifyClientId() {
  try {
    return localStorage.getItem(SHARED_CLIENT_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function loadVinylSpotifyAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearVinylSpotifyAuth() {
  try {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(VERIFIER_KEY);
  } catch {
    // ignore
  }
}

export function consumeReturnRoomCode() {
  try {
    const code = sessionStorage.getItem(RETURN_ROOM_KEY) || '';
    sessionStorage.removeItem(RETURN_ROOM_KEY);
    return code;
  } catch {
    return '';
  }
}

export async function startVinylSpotifyLogin(clientId, currentRoomCode = '') {
  const cleanId = String(clientId || '').trim();
  if (!cleanId) throw new Error('Paste your Spotify Client ID first.');
  const { verifier, challenge } = await generatePkcePair();
  localStorage.setItem(SHARED_CLIENT_ID_KEY, cleanId);
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  if (currentRoomCode) sessionStorage.setItem(RETURN_ROOM_KEY, currentRoomCode);

  const params = new URLSearchParams({
    client_id: cleanId,
    response_type: 'code',
    redirect_uri: getSpotifyRedirectUri(),
    code_challenge_method: 'S256',
    code_challenge: challenge,
    scope: SCOPES,
    state: 'vinyl-rush',
  });
  window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export async function completeVinylSpotifyCallbackIfPresent() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  if (!code || state !== 'vinyl-rush') return null;

  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  const clientId = loadSavedSpotifyClientId();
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
    throw new Error(`Spotify authorization failed (${resp.status}). Verify Redirect URI in Spotify Dashboard.`);
  }
  const data = await resp.json();
  const authObj = {
    clientId,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || '',
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000 - 30000,
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(authObj));
  sessionStorage.removeItem(VERIFIER_KEY);

  const savedRoom = consumeReturnRoomCode();
  const cleanUrl = savedRoom
    ? `${window.location.origin}/?room=${encodeURIComponent(savedRoom)}#vinyl-rush`
    : `${window.location.origin}/#vinyl-rush`;
  window.history.replaceState({}, '', cleanUrl);
  return { auth: authObj, returnRoom: savedRoom };
}

export async function getValidVinylSpotifyToken() {
  const auth = loadVinylSpotifyAuth();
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
  localStorage.setItem(AUTH_KEY, JSON.stringify(updated));
  return updated.accessToken;
}

/**
 * Overwrites browser OS media notification metadata so Windows/macOS/Bluetooth HUDs
 * NEVER leak the song title or artist while the host is also playing!
 */
export function maskMediaSessionMetadata(revealedTrack = null) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !window.MediaMetadata) {
    return;
  }
  try {
    navigator.mediaSession.metadata = new window.MediaMetadata(
      revealedTrack
        ? {
            title: `${revealedTrack.title} (${revealedTrack.year})`,
            artist: revealedTrack.artist,
            album: 'Vinyl Rush',
          }
        : {
            title: 'Mystery Vinyl Track',
            artist: 'Vinyl Rush · No Spoilers!',
            album: 'Guess the Release Year',
          }
    );
  } catch {
    // ignore
  }
}

let sdkLoadPromise = null;
function loadSpotifyWebPlaybackSdk() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser required.'));
  if (window.Spotify?.Player) return Promise.resolve(window.Spotify);
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise((resolve, reject) => {
    const prevReady = window.onSpotifyWebPlaybackSDKReady;
    window.onSpotifyWebPlaybackSDKReady = () => {
      prevReady?.();
      resolve(window.Spotify);
    };
    const existing = document.querySelector('script[src="https://sdk.scdn.co/spotify-player.js"]');
    if (!existing) {
      const s = document.createElement('script');
      s.src = 'https://sdk.scdn.co/spotify-player.js';
      s.async = true;
      s.onerror = () => {
        sdkLoadPromise = null;
        reject(new Error('Failed to load Spotify Web Playback SDK.'));
      };
      document.head.appendChild(s);
    }
  });
  return sdkLoadPromise;
}

const uriCache = new Map();

async function resolveSpotifyUri(track, token) {
  if (track.spotifyUri) return track.spotifyUri;
  if (uriCache.has(track.id)) return uriCache.get(track.id);

  const q = encodeURIComponent(`track:${track.title} artist:${track.artist}`);
  let resp = await fetch(`https://api.spotify.com/v1/search?q=${q}&type=track&limit=3`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  let data = resp.ok ? await resp.json() : null;
  let item = data?.tracks?.items?.[0];

  if (!item) {
    const fallbackQ = encodeURIComponent(`${track.title} ${track.artist}`);
    resp = await fetch(`https://api.spotify.com/v1/search?q=${fallbackQ}&type=track&limit=3`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    data = resp.ok ? await resp.json() : null;
    item = data?.tracks?.items?.[0];
  }

  if (!item?.uri) return null;
  uriCache.set(track.id, item.uri);
  return item.uri;
}

export function isMobileBrowser() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return true;
  }
  // iPadOS 13+ reports Macintosh UA with touch points
  if (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1) {
    return true;
  }
  return false;
}

/**
 * Lists active Spotify Connect devices (Host's phone Spotify app, Bluetooth/Sonos
 * speaker, desktop Spotify app, etc.) so mobile browsers can control full-length
 * Spotify playback without needing the desktop-only Web Playback SDK!
 */
export async function fetchSpotifyConnectDevices() {
  const token = await getValidVinylSpotifyToken();
  if (!token) return [];
  const resp = await fetch('https://api.spotify.com/v1/me/player/devices', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) return [];
  const data = await resp.json();
  return (data?.devices || [])
    .filter((d) => d?.id && !d.is_restricted)
    .map((d) => ({
      id: d.id,
      name: d.name || 'Spotify Device',
      type: d.type || 'Speaker',
      isActive: Boolean(d.is_active),
      volumePercent: d.volume_percent ?? 85,
    }));
}

/**
 * Creates a Spotify Connect remote controller for mobile phones (where Spotify's
 * Web Playback SDK is unsupported) or for playing directly through a speaker/app!
 */
export async function createSpotifyConnectPlayer({ onReady, onState, onDevices, onError } = {}) {
  const initialToken = await getValidVinylSpotifyToken();
  if (!initialToken) throw new Error('Connect Spotify first.');

  let selectedDeviceId = '';
  let lastPositionMs = 0;
  let lastDurationMs = 180000;
  let isPaused = true;
  let disposed = false;

  const refreshDevices = async () => {
    const devices = await fetchSpotifyConnectDevices();
    if (disposed) return [];
    if (!selectedDeviceId || !devices.some((d) => d.id === selectedDeviceId)) {
      const preferred = devices.find((d) => d.isActive) || devices[0] || null;
      selectedDeviceId = preferred?.id || '';
    }
    onDevices?.(devices, selectedDeviceId);
    return devices;
  };

  await refreshDevices();
  if (!disposed) {
    onReady?.(selectedDeviceId || 'connect');
  }

  const syncPlaybackState = async () => {
    if (disposed) return;
    const token = await getValidVinylSpotifyToken();
    if (!token) return;
    try {
      const resp = await fetch('https://api.spotify.com/v1/me/player', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.status === 204 || !resp.ok) return;
      const data = await resp.json();
      if (disposed || !data) return;
      lastPositionMs = data.progress_ms || 0;
      lastDurationMs = data.item?.duration_ms || lastDurationMs;
      isPaused = !data.is_playing;
      if (data.device?.id && !selectedDeviceId) {
        selectedDeviceId = data.device.id;
      }
      onState?.({
        paused: isPaused,
        positionMs: lastPositionMs,
        durationMs: lastDurationMs,
      });
    } catch {
      // ignore transient network glitches
    }
  };

  const pollId = setInterval(() => {
    if (!isPaused) syncPlaybackState();
  }, 4500);

  const ensureDeviceId = async () => {
    if (selectedDeviceId) return selectedDeviceId;
    const devices = await refreshDevices();
    return devices.find((d) => d.isActive)?.id || devices[0]?.id || '';
  };

  return {
    mode: 'connect',
    getDeviceId: () => selectedDeviceId,
    setDeviceId(id) {
      selectedDeviceId = id || '';
    },
    refreshDevices,
    async playTrack(track, startOffsetMs = 0) {
      const token = await getValidVinylSpotifyToken();
      if (!token) throw new Error('Spotify session expired. Reconnect.');

      const uri = await resolveSpotifyUri(track, token);
      if (!uri) throw new Error('Could not locate this track on Spotify.');

      let targetId = await ensureDeviceId();
      const query = targetId ? `?device_id=${encodeURIComponent(targetId)}` : '';
      let resp = await fetch(`https://api.spotify.com/v1/me/player/play${query}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uris: [uri],
          position_ms: Math.max(0, Math.round(startOffsetMs)),
        }),
      });

      if (resp.status === 404) {
        const refreshed = await refreshDevices();
        targetId = refreshed.find((d) => d.isActive)?.id || refreshed[0]?.id || '';
        if (targetId) {
          resp = await fetch(
            `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(targetId)}`,
            {
              method: 'PUT',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                uris: [uri],
                position_ms: Math.max(0, Math.round(startOffsetMs)),
              }),
            }
          );
        }
      }

      if (!resp.ok && resp.status !== 204) {
        if (resp.status === 404) {
          throw new Error(
            'No active Spotify app found. Open Spotify on your phone once (tap Play/Pause), then tap Spin Track.'
          );
        }
        throw new Error(`Spotify Connect playback failed (${resp.status}). Make sure Premium is active.`);
      }

      isPaused = false;
      lastPositionMs = Math.max(0, Math.round(startOffsetMs));
      onState?.({
        paused: false,
        positionMs: lastPositionMs,
        durationMs: lastDurationMs,
      });
      setTimeout(syncPlaybackState, 900);
    },
    async togglePlay() {
      if (isPaused) await this.resume();
      else await this.pause();
    },
    async pause() {
      const token = await getValidVinylSpotifyToken();
      if (!token) return;
      const query = selectedDeviceId ? `?device_id=${encodeURIComponent(selectedDeviceId)}` : '';
      const resp = await fetch(`https://api.spotify.com/v1/me/player/pause${query}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok && resp.status !== 204 && resp.status !== 403) {
        onError?.('Could not pause Spotify device.');
      }
      isPaused = true;
      onState?.({ paused: true, positionMs: lastPositionMs, durationMs: lastDurationMs });
    },
    async resume() {
      const token = await getValidVinylSpotifyToken();
      if (!token) return;
      const targetId = await ensureDeviceId();
      const query = targetId ? `?device_id=${encodeURIComponent(targetId)}` : '';
      const resp = await fetch(`https://api.spotify.com/v1/me/player/play${query}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok && resp.status !== 204) {
        throw new Error('Could not resume Spotify device.');
      }
      isPaused = false;
      onState?.({ paused: false, positionMs: lastPositionMs, durationMs: lastDurationMs });
    },
    async seekBy(deltaMs) {
      const next = Math.max(
        0,
        Math.min(lastDurationMs > 1000 ? lastDurationMs - 1000 : lastPositionMs + deltaMs, lastPositionMs + deltaMs)
      );
      await this.seekTo(next);
    },
    async seekTo(ms) {
      const token = await getValidVinylSpotifyToken();
      if (!token) return;
      const pos = Math.max(0, Math.round(ms));
      const devPart = selectedDeviceId ? `&device_id=${encodeURIComponent(selectedDeviceId)}` : '';
      await fetch(`https://api.spotify.com/v1/me/player/seek?position_ms=${pos}${devPart}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      lastPositionMs = pos;
      onState?.({ paused: isPaused, positionMs: lastPositionMs, durationMs: lastDurationMs });
    },
    async setVolume(v) {
      const token = await getValidVinylSpotifyToken();
      if (!token) return;
      const pct = Math.max(0, Math.min(100, Math.round(v * 100)));
      const devPart = selectedDeviceId ? `&device_id=${encodeURIComponent(selectedDeviceId)}` : '';
      await fetch(`https://api.spotify.com/v1/me/player/volume?volume_percent=${pct}${devPart}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    },
    dispose() {
      disposed = true;
      clearInterval(pollId);
    },
  };
}

/**
 * Creates a managed Spotify Web Playback SDK turntable right inside the Vinyl Rush tab!
 */
export async function createSpotifyHostPlayer({ onReady, onState, onError } = {}) {
  const Spotify = await loadSpotifyWebPlaybackSdk();
  const initialToken = await getValidVinylSpotifyToken();
  if (!initialToken) throw new Error('Connect Spotify first.');

  let deviceId = '';
  let lastPositionMs = 0;
  let lastDurationMs = 0;
  let isPaused = true;

  const player = new Spotify.Player({
    name: 'Vinyl Rush Turntable',
    getOAuthToken: async (cb) => {
      const tk = await getValidVinylSpotifyToken();
      if (tk) cb(tk);
    },
    volume: 0.85,
  });

  player.addListener('ready', ({ device_id }) => {
    deviceId = device_id;
    onReady?.(device_id);
  });

  player.addListener('not_ready', () => {
    onError?.('Spotify turntable went offline. Reconnect if needed.');
  });

  player.addListener('initialization_error', ({ message }) => onError?.(message));
  player.addListener('authentication_error', ({ message }) => onError?.(`Spotify auth error: ${message}`));
  player.addListener('account_error', ({ message }) =>
    onError?.(`Spotify Premium is required for full browser playback (${message}).`)
  );

  player.addListener('player_state_changed', (st) => {
    if (!st) return;
    lastPositionMs = st.position || 0;
    lastDurationMs = st.duration || 0;
    isPaused = Boolean(st.paused);
    maskMediaSessionMetadata(null);
    onState?.({
      paused: isPaused,
      positionMs: lastPositionMs,
      durationMs: lastDurationMs,
    });
  });

  const connected = await player.connect();
  if (!connected) throw new Error('Could not connect Spotify Web Playback SDK.');

  return {
    getDeviceId: () => deviceId,
    async playTrack(track, startOffsetMs = 0) {
      const token = await getValidVinylSpotifyToken();
      if (!token) throw new Error('Spotify session expired. Reconnect.');
      if (!deviceId) throw new Error('Spotify turntable is still warming up — try again in a second.');

      const uri = await resolveSpotifyUri(track, token);
      if (!uri) throw new Error('Could not locate this track on Spotify.');

      const resp = await fetch(
        `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            uris: [uri],
            position_ms: Math.max(0, Math.round(startOffsetMs)),
          }),
        }
      );
      if (!resp.ok && resp.status !== 204) {
        throw new Error(`Spotify playback failed (${resp.status}). Make sure Premium is active.`);
      }
      maskMediaSessionMetadata(null);
    },
    async togglePlay() {
      await player.togglePlay();
    },
    async pause() {
      await player.pause();
    },
    async resume() {
      await player.resume();
    },
    async seekBy(deltaMs) {
      const state = await player.getCurrentState();
      const cur = state?.position ?? lastPositionMs;
      const dur = state?.duration ?? lastDurationMs;
      const next = Math.max(0, Math.min(dur > 1000 ? dur - 1000 : cur + deltaMs, cur + deltaMs));
      await player.seek(next);
    },
    async seekTo(ms) {
      await player.seek(Math.max(0, Math.round(ms)));
    },
    async setVolume(v) {
      await player.setVolume(Math.max(0, Math.min(1, v)));
    },
    dispose() {
      try {
        player.disconnect();
      } catch {
        // ignore
      }
    },
  };
}

/**
 * Extracts a Spotify playlist ID from a full URL, spotify:playlist: URI, or raw ID.
 */
export function parseSpotifyPlaylistId(input) {
  const str = String(input || '').trim();
  const urlMatch = str.match(/playlist\/([a-zA-Z0-9]{10,40})/);
  if (urlMatch) return urlMatch[1];
  const uriMatch = str.match(/playlist:([a-zA-Z0-9]{10,40})/);
  if (uriMatch) return uriMatch[1];
  if (/^[a-zA-Z0-9]{15,32}$/.test(str)) return str;
  return '';
}

/**
 * Imports up to 350 tracks from any Spotify playlist (including Hitster's official
 * playlists or Joel's personal copy!) and resolves original release years against
 * our offline verified database so remasters never spoil timelines!
 */
export async function importSpotifyPlaylistAsDeck(playlistInput) {
  const playlistId = parseSpotifyPlaylistId(playlistInput);
  if (!playlistId) throw new Error('Paste a valid Spotify playlist link or ID.');
  const token = await getValidVinylSpotifyToken();
  if (!token) throw new Error('Connect Spotify first to import a playlist.');

  const tracks = [];
  let nextUrl = `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/tracks?limit=100&fields=items(track(id,uri,name,artists(name),album(release_date))),next`;
  let pages = 0;

  while (nextUrl && pages < 4) {
    const resp = await fetch(nextUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) {
      throw new Error(`Could not read Spotify playlist (${resp.status}). Is it public or yours?`);
    }
    const data = await resp.json();
    for (const row of data.items || []) {
      const tr = row?.track;
      if (!tr?.uri || !tr?.name || !tr?.artists?.length) continue;
      const artist = tr.artists.map((a) => a.name).join(' & ');
      const cleanTitle = tr.name
        .replace(/\s*-\s*(remaster|remastered|radio edit|single version|mono|stereo).*$/i, '')
        .trim();
      const verifiedYear = resolveVerifiedReleaseYear(cleanTitle, artist, tr.album?.release_date);
      tracks.push({
        id: `sp_${tr.id || tracks.length + 1}`,
        year: verifiedYear,
        artist,
        title: cleanTitle || tr.name,
        spotifyUri: tr.uri,
        artistAliases: tr.artists.length > 1 ? [tr.artists[0].name] : [],
        titleAliases: [],
      });
    }
    nextUrl = data.next || null;
    pages += 1;
  }

  if (tracks.length < 15) {
    throw new Error(`Playlist only had ${tracks.length} playable tracks (need at least 15).`);
  }
  return tracks;
}
