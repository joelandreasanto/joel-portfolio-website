/* ============================================================================
   SPOTIFY LAB — 100% CLIENT-SIDE ZIP + JSON DEEP ANALYTICS & LIVE MERGE
   - Parses Spotify Extended Streaming History `.zip` or `.json` files in memory
     (pure-JS PKZIP Central Directory + `DecompressionStream('deflate-raw')`)
   - Strips sensitive metadata (`ip_addr`, user agent) completely!
   - Computes rich analytics: Top Tracks, Top Concept Albums, Duration-Weighted
     Artists, Artist Yearly Arcs, Listening Streaks, Peak Day, Day-of-Week
     Rhythm, Completion vs Skip %, Shuffle %, Platforms & Discovery per Year!
   - Supports live deduplicated merging of Spotify `/me/player/recently-played`
     streams right into the IndexedDB history!
   ============================================================================ */

const IDB_NAME = 'joel-spotify-lab-v1';
const IDB_STORE = 'datasets';
const IDB_KEY = 'extended-history';

export const SPOTIFY_SCHEMA_VERSION = 2;

async function inflateRawBytes(compressedBytes) {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(compressedBytes);
  writer.close();
  const outBuf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(outBuf);
}

export async function extractJsonTextsFromZip(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const len = bytes.length;

  const searchStart = Math.max(0, len - 65557);
  let eocdOffset = -1;
  for (let i = len - 22; i >= searchStart; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Invalid ZIP archive (End of Central Directory not found).');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');

  let ptr = cdOffset;
  const targets = [];

  for (let i = 0; i < totalEntries && ptr + 46 <= len; i += 1) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;

    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);

    const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    const lower = name.toLowerCase();
    if (
      !lower.endsWith('.json') ||
      lower.includes('__macosx/') ||
      lower.split('/').pop().startsWith('._')
    ) {
      continue;
    }

    if (localHeaderOffset + 30 > len) continue;
    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;

    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > len) continue;

    targets.push({ name, method, slice: bytes.subarray(dataStart, dataEnd) });
  }

  const results = [];
  for (const item of targets) {
    if (item.method === 0) {
      results.push({ name: item.name, text: decoder.decode(item.slice) });
    } else if (item.method === 8) {
      const inflated = await inflateRawBytes(item.slice);
      results.push({ name: item.name, text: decoder.decode(inflated) });
    }
  }
  return results;
}

function normalizePlatform(raw) {
  const s = String(raw || '').toLowerCase();
  if (!s) return 'Other';
  if (s.includes('windows')) return 'Windows';
  if (s.includes('ios') || s.includes('iphone') || s.includes('ipad')) return 'iOS';
  if (s.includes('android')) return 'Android';
  if (s.includes('os x') || s.includes('mac')) return 'macOS';
  if (s.includes('web')) return 'Web';
  if (s.includes('sonos') || s.includes('cast') || s.includes('tv')) return 'Speaker / TV';
  return 'Other';
}

function computeStreakStats(dayMsMap) {
  const days = Array.from(dayMsMap.keys()).sort();
  if (days.length === 0) {
    return { longestStreak: 0, activeDays: 0, peakDay: null };
  }

  let longestStreak = 1;
  let curStreak = 1;
  let prevTime = new Date(`${days[0]}T00:00:00Z`).getTime();

  let peakDate = days[0];
  let peakMs = dayMsMap.get(days[0]) || 0;

  for (let i = 1; i < days.length; i += 1) {
    const d = days[i];
    const ms = dayMsMap.get(d) || 0;
    if (ms > peakMs) {
      peakMs = ms;
      peakDate = d;
    }
    const curTime = new Date(`${d}T00:00:00Z`).getTime();
    const diffDays = Math.round((curTime - prevTime) / 86400000);
    if (diffDays === 1) {
      curStreak += 1;
      if (curStreak > longestStreak) longestStreak = curStreak;
    } else if (diffDays > 1) {
      curStreak = 1;
    }
    prevTime = curTime;
  }

  return {
    longestStreak,
    activeDays: days.length,
    peakDay: { date: peakDate, hours: +(peakMs / 3600000).toFixed(1) },
  };
}

export async function parseSpotifyHistoryFiles(fileList, onProgress) {
  const files = Array.from(fileList || []);
  const jsonPayloads = [];

  for (const file of files) {
    const lower = (file.name || '').toLowerCase();
    if (lower.endsWith('.zip') || file.type === 'application/zip' || file.type === 'application/x-zip-compressed') {
      onProgress?.(`Unzipping ${file.name} locally in your browser...`);
      const buf = await file.arrayBuffer();
      const extracted = await extractJsonTextsFromZip(buf);
      jsonPayloads.push(...extracted);
    } else if (lower.endsWith('.json') || file.type === 'application/json') {
      onProgress?.(`Reading ${file.name}...`);
      const text = await file.text();
      jsonPayloads.push({ name: file.name, text });
    }
  }

  if (jsonPayloads.length === 0) {
    throw new Error('No .json streaming history files found inside the selected file(s).');
  }

  const trackMap = new Map();
  const albumMap = new Map();
  const artistFirstYear = new Map();
  const artistYearMs = new Map(); // artist -> Map<year, ms>
  const hourlyMs = Array.from({ length: 24 }, () => 0);
  const weekdayMs = Array.from({ length: 7 }, () => 0); // 0=Mon..6=Sun
  const yearlyMap = new Map();
  const dayMsMap = new Map();
  const platformMsMap = new Map();

  let totalEvents = 0;
  let totalRawPlays = 0;
  let totalMsAll = 0;
  let totalSkips = 0;
  let completedCount = 0;
  let shuffleCount = 0;
  let filesParsed = 0;
  let latestTimestamp = '';

  for (let idx = 0; idx < jsonPayloads.length; idx += 1) {
    const item = jsonPayloads[idx];
    onProgress?.(`Analyzing file ${idx + 1} / ${jsonPayloads.length}: ${item.name.split('/').pop()}`);

    let parsed;
    try {
      parsed = JSON.parse(item.text);
    } catch {
      continue;
    }
    if (!Array.isArray(parsed)) continue;

    let fileHadAudio = false;
    for (const row of parsed) {
      if (!row || typeof row !== 'object') continue;
      const ms = Number(row.ms_played ?? row.msPlayed ?? 0);
      const artist = row.master_metadata_album_artist_name || row.artistName;
      const track = row.master_metadata_track_name || row.trackName;
      if (!artist || !track) continue;

      fileHadAudio = true;
      totalRawPlays += 1;
      const skipped = Boolean(row.skipped) || row.reason_end === 'fwdbtn' || (ms > 0 && ms < 30000);
      if (skipped) totalSkips += 1;
      if (row.reason_end === 'trackdone' || (!skipped && ms >= 30000)) completedCount += 1;
      if (row.shuffle) shuffleCount += 1;

      if (ms < 15000) continue;

      totalEvents += 1;
      totalMsAll += ms;

      const plat = normalizePlatform(row.platform);
      platformMsMap.set(plat, (platformMsMap.get(plat) || 0) + ms);

      const tsRaw = row.ts || row.endTime || '';
      if (tsRaw && tsRaw > latestTimestamp) latestTimestamp = tsRaw;

      let hour = 18;
      let year = null;
      if (tsRaw) {
        const dt = new Date(tsRaw);
        if (!Number.isNaN(dt.getTime())) {
          hour = dt.getHours();
          year = dt.getFullYear();
          const wd = (dt.getDay() + 6) % 7; // Mon=0 .. Sun=6
          weekdayMs[wd] += ms;
          const isoDay = dt.toISOString().slice(0, 10);
          dayMsMap.set(isoDay, (dayMsMap.get(isoDay) || 0) + ms);
        }
      }
      hourlyMs[hour] += ms;

      if (year && year >= 2006 && year <= 2035) {
        const yEntry = yearlyMap.get(year) || { year, ms: 0, plays: 0, newArtists: 0 };
        yEntry.ms += ms;
        yEntry.plays += 1;
        yearlyMap.set(year, yEntry);

        const prevFirst = artistFirstYear.get(artist);
        if (!prevFirst || year < prevFirst) artistFirstYear.set(artist, year);

        let aym = artistYearMs.get(artist);
        if (!aym) {
          aym = new Map();
          artistYearMs.set(artist, aym);
        }
        aym.set(year, (aym.get(year) || 0) + ms);
      }

      const album = row.master_metadata_album_album_name || '';
      if (album) {
        const aKey = `${artist}|||${album}`;
        const existingAlb = albumMap.get(aKey);
        if (!existingAlb) {
          albumMap.set(aKey, { artist, album, totalMs: ms, plays: 1 });
        } else {
          existingAlb.totalMs += ms;
          existingAlb.plays += 1;
        }
      }

      const key = `${artist}|||${track}`;
      const existing = trackMap.get(key);
      if (!existing) {
        trackMap.set(key, {
          artist,
          track,
          album,
          genre: ms >= 360000 ? 'Long-Form / Epic' : 'Standard Track',
          ms,
          totalMs: ms,
          plays: 1,
          skips: skipped ? 1 : 0,
          hour,
          firstYear: year || null,
          lastYear: year || null,
        });
      } else {
        existing.plays += 1;
        existing.totalMs += ms;
        existing.ms = Math.round(existing.totalMs / existing.plays);
        existing.genre = existing.ms >= 360000 ? 'Long-Form / Epic' : 'Standard Track';
        if (skipped) existing.skips += 1;
        if (!existing.album && album) existing.album = album;
        if (year) {
          if (!existing.firstYear || year < existing.firstYear) existing.firstYear = year;
          if (!existing.lastYear || year > existing.lastYear) existing.lastYear = year;
        }
      }
    }

    if (fileHadAudio) filesParsed += 1;
  }

  const tracks = Array.from(trackMap.values());
  if (tracks.length === 0) {
    throw new Error('No valid Spotify audio listening entries were found.');
  }

  // Attribute each artist's discovery year to `yearlyMap`
  for (const fy of artistFirstYear.values()) {
    const ye = yearlyMap.get(fy);
    if (ye) ye.newArtists += 1;
  }

  const yearly = Array.from(yearlyMap.values())
    .sort((a, b) => a.year - b.year)
    .map((y) => ({
      year: y.year,
      hours: +(y.ms / 3600000).toFixed(1),
      plays: y.plays,
      newArtists: y.newArtists,
    }));

  const albums = Array.from(albumMap.values())
    .sort((a, b) => b.totalMs - a.totalMs)
    .slice(0, 40)
    .map((a) => ({
      artist: a.artist,
      album: a.album,
      hours: +(a.totalMs / 3600000).toFixed(1),
      plays: a.plays,
    }));

  // Keep yearly arcs for the top 45 artists by total hours so Artist Deep-Dive is instant!
  const artistTotals = Array.from(artistYearMs.entries())
    .map(([artist, ym]) => {
      let tot = 0;
      for (const v of ym.values()) tot += v;
      return { artist, tot, ym };
    })
    .sort((a, b) => b.tot - a.tot)
    .slice(0, 45);

  const artistArcs = {};
  for (const item of artistTotals) {
    artistArcs[item.artist] = {
      firstYear: artistFirstYear.get(item.artist) || null,
      years: Array.from(item.ym.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([yr, ms]) => ({ year: yr, hours: +(ms / 3600000).toFixed(1) })),
    };
  }

  const platforms = Array.from(platformMsMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, ms]) => ({
      name,
      hours: +(ms / 3600000).toFixed(1),
      pct: Math.round((ms / Math.max(1, totalMsAll)) * 100),
    }));

  const streaks = computeStreakStats(dayMsMap);
  const yearRange =
    yearly.length >= 2
      ? `${yearly[0].year}–${yearly[yearly.length - 1].year}`
      : yearly.length === 1
        ? String(yearly[0].year)
        : 'Custom';

  return {
    schemaVersion: SPOTIFY_SCHEMA_VERSION,
    tracks,
    albums,
    artistArcs,
    hourlyMs,
    weekdayMs,
    yearly,
    platforms,
    liveSeenTimestamps: [],
    meta: {
      totalEvents,
      totalHours: +(totalMsAll / 3600000).toFixed(1),
      totalSkips,
      completionRate: Math.round((completedCount / Math.max(1, totalRawPlays)) * 100),
      shuffleRate: Math.round((shuffleCount / Math.max(1, totalRawPlays)) * 100),
      avgTrackMin: +(totalMsAll / Math.max(1, totalEvents) / 60000).toFixed(1),
      uniqueArtists: artistFirstYear.size,
      uniqueTracks: tracks.length,
      yearRange,
      filesParsed,
      latestTimestamp,
      liveSyncedCount: 0,
      longestStreak: streaks.longestStreak,
      activeDays: streaks.activeDays,
      peakDay: streaks.peakDay,
      savedAt: new Date().toISOString(),
    },
  };
}

/**
 * Merges live plays fetched from Spotify `GET /v1/me/player/recently-played`
 * directly into an existing dataset (deduplicated by `played_at` timestamp!).
 */
export function mergeLiveRecentlyPlayed(dataset, liveItems) {
  if (!dataset || !Array.isArray(liveItems) || liveItems.length === 0) {
    return { dataset, added: 0 };
  }

  const seen = new Set(dataset.liveSeenTimestamps || []);
  const latestExport = dataset.meta?.latestTimestamp || '';

  const trackMap = new Map();
  for (const t of dataset.tracks || []) {
    trackMap.set(`${t.artist}|||${t.track}`, { ...t });
  }
  const hourlyMs = [...(dataset.hourlyMs || Array.from({ length: 24 }, () => 0))];
  const weekdayMs = [...(dataset.weekdayMs || Array.from({ length: 7 }, () => 0))];
  const yearlyMap = new Map();
  for (const y of dataset.yearly || []) {
    yearlyMap.set(y.year, { ...y, ms: Math.round(y.hours * 3600000) });
  }

  let added = 0;
  let addedMs = 0;

  for (const item of liveItems) {
    const playedAt = item?.played_at;
    const tr = item?.track;
    if (!playedAt || !tr || !tr.name || !tr.artists?.[0]?.name) continue;
    if (seen.has(playedAt)) continue;
    if (latestExport && playedAt <= latestExport) continue;

    seen.add(playedAt);
    added += 1;
    const ms = Number(tr.duration_ms || 180000);
    addedMs += ms;

    const artist = tr.artists[0].name;
    const track = tr.name;
    const album = tr.album?.name || '';
    const dt = new Date(playedAt);
    const hour = Number.isNaN(dt.getTime()) ? 18 : dt.getHours();
    const year = Number.isNaN(dt.getTime()) ? new Date().getFullYear() : dt.getFullYear();
    const wd = Number.isNaN(dt.getTime()) ? 0 : (dt.getDay() + 6) % 7;

    hourlyMs[hour] += ms;
    weekdayMs[wd] += ms;

    const ye = yearlyMap.get(year) || { year, ms: 0, plays: 0, newArtists: 0 };
    ye.ms += ms;
    ye.plays += 1;
    yearlyMap.set(year, ye);

    const key = `${artist}|||${track}`;
    const existing = trackMap.get(key);
    if (!existing) {
      trackMap.set(key, {
        artist,
        track,
        album,
        genre: ms >= 360000 ? 'Long-Form / Epic' : 'Standard Track',
        ms,
        totalMs: ms,
        plays: 1,
        skips: 0,
        hour,
        firstYear: year,
        lastYear: year,
      });
    } else {
      existing.plays += 1;
      existing.totalMs += ms;
      existing.ms = Math.round(existing.totalMs / existing.plays);
      existing.lastYear = Math.max(existing.lastYear || year, year);
    }
  }

  if (added === 0) return { dataset, added: 0 };

  const nextTracks = Array.from(trackMap.values());
  const nextYearly = Array.from(yearlyMap.values())
    .sort((a, b) => a.year - b.year)
    .map((y) => ({
      year: y.year,
      hours: +(y.ms / 3600000).toFixed(1),
      plays: y.plays,
      newArtists: y.newArtists || 0,
    }));

  const nextDataset = {
    ...dataset,
    tracks: nextTracks,
    hourlyMs,
    weekdayMs,
    yearly: nextYearly,
    liveSeenTimestamps: Array.from(seen).slice(-500),
    meta: {
      ...(dataset.meta || {}),
      totalEvents: (dataset.meta?.totalEvents || 0) + added,
      totalHours: +((dataset.meta?.totalHours || 0) + addedMs / 3600000).toFixed(1),
      uniqueTracks: nextTracks.length,
      liveSyncedCount: (dataset.meta?.liveSyncedCount || 0) + added,
      lastLiveSync: new Date().toISOString(),
    },
  };

  return { dataset: nextDataset, added };
}

function openSpotifyDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadCachedSpotifyHistory() {
  try {
    const db = await openSpotifyDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveCachedSpotifyHistory(dataset) {
  try {
    const db = await openSpotifyDb();
    if (!db) return;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataset, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota errors
  }
}

export async function clearCachedSpotifyHistory() {
  try {
    const db = await openSpotifyDb();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}
