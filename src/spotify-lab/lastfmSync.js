/* ============================================================================
   SPOTIFY LAB — 24/7 HANDS-OFF LAST.FM SCROBBLE BRIDGE (ZERO BACKEND)
   - Spotify natively connects to Last.fm (1-click in Last.fm Settings) and
     silently logs EVERY single song you play 24/7 across all devices with
     NO 50-track limit and NO server/cron cost.
   - Last.fm's `user.getrecenttracks` JSON endpoint natively supports browser
     CORS and paginates 200 tracks/page from any Unix timestamp (`from=...`)
     up to now, so even after months away, opening Spotify Lab pulls every
     single missing play and merges it cleanly into IndexedDB.
   - Credentials (username + public Last.fm API key) stay ONLY in localStorage.
   ============================================================================ */

const LS_LASTFM_CONFIG = 'joel-spotify-lastfm:v1';
const LASTFM_ENDPOINT = 'https://ws.audioscrobbler.com/2.0/';

export function loadLastFmConfig() {
  try {
    const raw = localStorage.getItem(LS_LASTFM_CONFIG);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.username || !parsed?.apiKey) return null;
    return {
      username: String(parsed.username).trim(),
      apiKey: String(parsed.apiKey).trim(),
    };
  } catch {
    return null;
  }
}

export function saveLastFmConfig({ username, apiKey }) {
  const clean = {
    username: String(username || '').trim(),
    apiKey: String(apiKey || '').trim(),
  };
  if (!clean.username || !clean.apiKey) {
    throw new Error('Please enter both your Last.fm Username and API Key.');
  }
  try {
    localStorage.setItem(LS_LASTFM_CONFIG, JSON.stringify(clean));
  } catch {
    // Ignore storage errors
  }
  return clean;
}

export function clearLastFmConfig() {
  try {
    localStorage.removeItem(LS_LASTFM_CONFIG);
  } catch {
    // Ignore
  }
}

function normalizeTrackList(raw) {
  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
}

function extractCoverImage(images) {
  if (!Array.isArray(images)) return '';
  const preferred =
    images.find((img) => img?.size === 'medium' && img['#text']) ||
    images.find((img) => img?.size === 'large' && img['#text']) ||
    images.find((img) => img?.['#text']);
  return preferred?.['#text'] || '';
}

/**
 * Fetches Live Now Playing + all completed Last.fm scrobbles strictly after
 * `sinceIso` (paginated at 200 tracks/page, up to `maxPages` = 5,000 tracks
 * per sync click so even months of listening catch up automatically!).
 */
export async function fetchLastFmScrobblesSince({
  username,
  apiKey,
  sinceIso = '',
  maxPages = 25,
  onProgress,
}) {
  const user = String(username || '').trim();
  const key = String(apiKey || '').trim();
  if (!user || !key) {
    throw new Error('Missing Last.fm username or API key.');
  }

  let fromUnix = 0;
  if (sinceIso) {
    const parsedMs = Date.parse(sinceIso);
    if (!Number.isNaN(parsedMs) && parsedMs > 0) {
      fromUnix = Math.floor(parsedMs / 1000) + 1;
    }
  }

  let nowPlaying = null;
  const scrobbles = [];
  let totalPages = 1;
  let totalAvailable = 0;

  for (let page = 1; page <= totalPages && page <= maxPages; page += 1) {
    onProgress?.(
      totalPages > 1
        ? `Pulling 24/7 Last.fm log (page ${page} / ${Math.min(totalPages, maxPages)})...`
        : 'Checking Last.fm 24/7 log...'
    );

    const params = new URLSearchParams({
      method: 'user.getrecenttracks',
      user,
      api_key: key,
      limit: '200',
      page: String(page),
      format: 'json',
    });
    if (fromUnix > 0) {
      params.set('from', String(fromUnix));
    }

    const res = await fetch(`${LASTFM_ENDPOINT}?${params.toString()}`);
    const data = await res.json().catch(() => ({}));

    if (!res.ok || data?.error) {
      throw new Error(
        data?.message || `Last.fm API returned HTTP ${res.status}. Double-check your username and API key.`
      );
    }

    const attr = data?.recenttracks?.['@attr'] || {};
    totalPages = Math.max(1, Number(attr.totalPages || 1));
    totalAvailable = Number(attr.total || 0);

    const items = normalizeTrackList(data?.recenttracks?.track);
    for (const item of items) {
      const artist = item?.artist?.['#text'] || item?.artist?.name || '';
      const track = item?.name || '';
      const album = item?.album?.['#text'] || '';
      const image = extractCoverImage(item?.image);
      if (!artist || !track) continue;

      if (item?.['@attr']?.nowplaying === 'true') {
        if (!nowPlaying) {
          nowPlaying = { artist, track, album, image, isPlaying: true, source: 'Last.fm' };
        }
        continue;
      }

      const uts = Number(item?.date?.uts || 0);
      if (!uts) continue;
      scrobbles.push({
        playedAt: new Date(uts * 1000).toISOString(),
        artist,
        track,
        album,
        image,
      });
    }

    if (items.length === 0) break;
  }

  // Sort oldest -> newest so newest timestamp & streaks advance cleanly
  scrobbles.sort((a, b) => Date.parse(a.playedAt) - Date.parse(b.playedAt));

  return {
    nowPlaying,
    scrobbles,
    totalAvailable,
    capped: totalPages > maxPages,
  };
}
