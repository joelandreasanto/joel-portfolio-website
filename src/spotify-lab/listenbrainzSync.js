/* ============================================================================
   SPOTIFY LAB — 100% FREE 24/7 LISTENBRAINZ AUTO-LOG BRIDGE (ZERO API KEY!)
   - ListenBrainz (MetaBrainz / MusicBrainz) is 100% free & open-source with an
     official 1-click "Connect Spotify" auto-importer — NO Pro subscription,
     NO API key, NO 50-track limit!
   - Fetches both `playing-now` and paginated `listens` (`count=100` per page,
     up to 5,000 tracks per sync click) strictly newer than `sinceIso`.
   - Uses our own zero-secret `/api/listenbrainz` proxy when deployed (falling
     back cleanly to direct `api.listenbrainz.org` on local Vite dev!).
   ============================================================================ */

const LS_LB_USER = 'joel-spotify-listenbrainz-user:v1';
const DIRECT_BASE = 'https://api.listenbrainz.org/1/user';

export function loadListenBrainzUser() {
  try {
    return (localStorage.getItem(LS_LB_USER) || '').trim();
  } catch {
    return '';
  }
}

export function saveListenBrainzUser(username) {
  const clean = String(username || '').trim();
  if (!clean) throw new Error('Please enter your ListenBrainz username.');
  try {
    localStorage.setItem(LS_LB_USER, clean);
  } catch {
    // Ignore storage errors
  }
  return clean;
}

export function clearListenBrainzUser() {
  try {
    localStorage.removeItem(LS_LB_USER);
  } catch {
    // Ignore
  }
}

async function fetchLbJson(username, endpoint, queryParams = {}) {
  const params = new URLSearchParams(queryParams);
  const qs = params.toString();

  // Try direct API first (works cleanly on localhost + CORS-enabled browsers)
  const directUrl = `${DIRECT_BASE}/${encodeURIComponent(username)}/${endpoint}${qs ? `?${qs}` : ''}`;
  try {
    const res = await fetch(directUrl, { headers: { Accept: 'application/json' } });
    if (res.ok) return await res.json();
    if (res.status === 404) {
      throw new Error(`ListenBrainz user "${username}" not found. Double-check your exact username.`);
    }
  } catch (err) {
    if (err?.message?.includes('not found')) throw err;
    // Fall through to same-origin Vercel serverless proxy if CORS blocked!
  }

  const proxyParams = new URLSearchParams({ user: username, endpoint, ...queryParams });
  const proxyRes = await fetch(`/api/listenbrainz?${proxyParams.toString()}`);
  const data = await proxyRes.json().catch(() => ({}));
  if (!proxyRes.ok) {
    throw new Error(data?.error || `ListenBrainz API error (HTTP ${proxyRes.status}).`);
  }
  return data;
}

/**
 * Fetches Live Now Playing + all completed ListenBrainz listens strictly after
 * `sinceIso` (paginated 100/page walking backward with `max_ts` down to `min_ts`,
 * up to 50 pages = 5,000 listens per click!).
 */
export async function fetchListenBrainzSince({
  username,
  sinceIso = '',
  maxPages = 50,
  onProgress,
}) {
  const user = String(username || '').trim();
  if (!user) throw new Error('Missing ListenBrainz username.');

  let minTs = 0;
  if (sinceIso) {
    const parsedMs = Date.parse(sinceIso);
    if (!Number.isNaN(parsedMs) && parsedMs > 0) {
      minTs = Math.floor(parsedMs / 1000) + 1;
    }
  }

  // 1. Live Now Playing (optional, ignore errors)
  let nowPlaying = null;
  try {
    const npData = await fetchLbJson(user, 'playing-now');
    const npItem = npData?.payload?.listens?.[0];
    const meta = npItem?.track_metadata;
    if (meta?.track_name && meta?.artist_name) {
      nowPlaying = {
        track: meta.track_name,
        artist: meta.artist_name,
        album: meta.release_name || '',
        image: '',
        isPlaying: true,
        source: 'ListenBrainz 24/7',
      };
    }
  } catch {
    // Ignore now-playing fetch errors
  }

  // 2. Paginated completed listens (newest -> oldest via `max_ts` until `minTs` reached!)
  const scrobbles = [];
  let maxTs = null;
  let capped = false;

  for (let page = 1; page <= maxPages; page += 1) {
    onProgress?.(
      page === 1
        ? `Checking ListenBrainz 24/7 log for @${user}...`
        : `Pulling 24/7 listens (${scrobbles.length.toLocaleString()} fetched, page ${page})...`
    );

    const q = { count: '100' };
    if (maxTs !== null) q.max_ts = String(maxTs);

    const data = await fetchLbJson(user, 'listens', q);
    const items = data?.payload?.listens || [];
    if (items.length === 0) break;

    let hitOlderThanMin = false;
    let oldestTsInBatch = null;

    for (const item of items) {
      const ts = Number(item?.listened_at || 0);
      if (!ts) continue;
      if (oldestTsInBatch === null || ts < oldestTsInBatch) oldestTsInBatch = ts;
      if (minTs > 0 && ts < minTs) {
        hitOlderThanMin = true;
        continue;
      }

      const meta = item?.track_metadata || {};
      const artist = meta.artist_name || '';
      const track = meta.track_name || '';
      if (!artist || !track) continue;

      const durationMs = Number(meta.additional_info?.duration_ms || 0);
      scrobbles.push({
        playedAt: new Date(ts * 1000).toISOString(),
        artist,
        track,
        album: meta.release_name || '',
        durationMs,
      });
    }

    if (hitOlderThanMin || items.length < 100 || oldestTsInBatch === null) break;
    maxTs = oldestTsInBatch;
    if (page === maxPages) capped = true;
  }

  // Sort oldest -> newest so timestamps advance cleanly
  scrobbles.sort((a, b) => Date.parse(a.playedAt) - Date.parse(b.playedAt));

  return { nowPlaying, scrobbles, capped };
}
