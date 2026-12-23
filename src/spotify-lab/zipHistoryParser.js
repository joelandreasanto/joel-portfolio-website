/* ============================================================================
   SPOTIFY LAB — 100% CLIENT-SIDE ZIP + JSON DEEP ANALYTICS (SCHEMA v3)
   - Parses Spotify Extended Streaming History `.zip` or `.json` files in memory
     (pure-JS PKZIP Central Directory + `DecompressionStream('deflate-raw')`)
   - Strips sensitive metadata (`ip_addr`, user agent) completely!
   - Full **Per-Year Breakdown** (`byYear` on tracks/albums/hours/weekdays/
     streaks/platforms) so clicking ANY year (`All Time | 2026 | 2025 | ...`)
     instantly recomputes EVERY chart, KPI, Top Artists, Songs & Albums!
   - Supports deduplicated live merging from BOTH:
     1. **Last.fm 24/7 Scrobbler** (`mergeLastFmScrobbles`) — unlimited history!
     2. **Spotify PKCE Recently Played** (`mergeLiveRecentlyPlayed`) — exact ms!
   ============================================================================ */

const IDB_NAME = 'joel-spotify-lab-v1';
const IDB_STORE = 'datasets';
const IDB_KEY = 'extended-history';

export const SPOTIFY_SCHEMA_VERSION = 3;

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
  if (s.includes('last.fm')) return 'Last.fm 24/7';
  if (s.includes('spotify live')) return 'Spotify Live';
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

function makeEmptyYearBucket() {
  return {
    hourlyMs: Array.from({ length: 24 }, () => 0),
    weekdayMs: Array.from({ length: 7 }, () => 0),
    dayMs: new Map(),
    platformMs: new Map(),
    rawPlays: 0,
    completed: 0,
    shuffle: 0,
    skips: 0,
    events: 0,
    totalMs: 0,
  };
}

function finalizePlatforms(map, totalMs) {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, ms]) => ({
      name,
      hours: +(ms / 3600000).toFixed(1),
      pct: Math.round((ms / Math.max(1, totalMs)) * 100),
    }));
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
  const artistYearMs = new Map();
  const hourlyMs = Array.from({ length: 24 }, () => 0);
  const weekdayMs = Array.from({ length: 7 }, () => 0);
  const yearlyMap = new Map();
  const yearDetailsMap = new Map();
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

  const getYearDetail = (yr) => {
    let yd = yearDetailsMap.get(yr);
    if (!yd) {
      yd = makeEmptyYearBucket();
      yearDetailsMap.set(yr, yd);
    }
    return yd;
  };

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
      const tsRaw = row.ts || row.endTime || '';
      let hour = 18;
      let year = null;
      let wd = 0;
      let isoDay = '';
      if (tsRaw) {
        const dt = new Date(tsRaw);
        if (!Number.isNaN(dt.getTime())) {
          hour = dt.getHours();
          year = dt.getFullYear();
          wd = (dt.getDay() + 6) % 7;
          isoDay = dt.toISOString().slice(0, 10);
        }
      }
      const validYear = year && year >= 2006 && year <= 2035 ? year : null;
      const yd = validYear ? getYearDetail(validYear) : null;

      totalRawPlays += 1;
      if (yd) yd.rawPlays += 1;

      const skipped = Boolean(row.skipped) || row.reason_end === 'fwdbtn' || (ms > 0 && ms < 30000);
      if (skipped) {
        totalSkips += 1;
        if (yd) yd.skips += 1;
      }
      if (row.reason_end === 'trackdone' || (!skipped && ms >= 30000)) {
        completedCount += 1;
        if (yd) yd.completed += 1;
      }
      if (row.shuffle) {
        shuffleCount += 1;
        if (yd) yd.shuffle += 1;
      }

      if (ms < 15000) continue;

      totalEvents += 1;
      totalMsAll += ms;
      if (tsRaw && tsRaw > latestTimestamp) latestTimestamp = tsRaw;

      const plat = normalizePlatform(row.platform);
      platformMsMap.set(plat, (platformMsMap.get(plat) || 0) + ms);
      hourlyMs[hour] += ms;
      if (isoDay) {
        weekdayMs[wd] += ms;
        dayMsMap.set(isoDay, (dayMsMap.get(isoDay) || 0) + ms);
      }

      if (yd) {
        yd.events += 1;
        yd.totalMs += ms;
        yd.hourlyMs[hour] += ms;
        if (isoDay) {
          yd.weekdayMs[wd] += ms;
          yd.dayMs.set(isoDay, (yd.dayMs.get(isoDay) || 0) + ms);
        }
        yd.platformMs.set(plat, (yd.platformMs.get(plat) || 0) + ms);
      }

      if (validYear) {
        const yEntry = yearlyMap.get(validYear) || { year: validYear, ms: 0, plays: 0, newArtists: 0 };
        yEntry.ms += ms;
        yEntry.plays += 1;
        yearlyMap.set(validYear, yEntry);

        const prevFirst = artistFirstYear.get(artist);
        if (!prevFirst || validYear < prevFirst) artistFirstYear.set(artist, validYear);

        let aym = artistYearMs.get(artist);
        if (!aym) {
          aym = new Map();
          artistYearMs.set(artist, aym);
        }
        aym.set(validYear, (aym.get(validYear) || 0) + ms);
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
      let existing = trackMap.get(key);
      if (!existing) {
        existing = {
          artist,
          track,
          album,
          genre: ms >= 360000 ? 'Long-Form / Epic' : 'Standard Track',
          ms,
          totalMs: ms,
          plays: 1,
          skips: skipped ? 1 : 0,
          hour,
          firstYear: validYear,
          lastYear: validYear,
          byYear: {},
        };
        trackMap.set(key, existing);
      } else {
        existing.plays += 1;
        existing.totalMs += ms;
        existing.ms = Math.round(existing.totalMs / existing.plays);
        existing.genre = existing.ms >= 360000 ? 'Long-Form / Epic' : 'Standard Track';
        if (skipped) existing.skips += 1;
        if (!existing.album && album) existing.album = album;
        if (validYear) {
          if (!existing.firstYear || validYear < existing.firstYear) existing.firstYear = validYear;
          if (!existing.lastYear || validYear > existing.lastYear) existing.lastYear = validYear;
        }
      }

      if (validYear) {
        const yk = String(validYear);
        const yb = existing.byYear[yk] || { ms: 0, plays: 0, skips: 0 };
        yb.ms += ms;
        yb.plays += 1;
        if (skipped) yb.skips += 1;
        existing.byYear[yk] = yb;
      }
    }

    if (fileHadAudio) filesParsed += 1;
  }

  const tracks = Array.from(trackMap.values());
  if (tracks.length === 0) {
    throw new Error('No valid Spotify audio listening entries were found.');
  }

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

  // Build compact per-year detail slices for instant Year Filtering!
  const yearDetails = {};
  for (const [yr, yd] of yearDetailsMap.entries()) {
    const st = computeStreakStats(yd.dayMs);
    yearDetails[String(yr)] = {
      hourlyMs: yd.hourlyMs,
      weekdayMs: yd.weekdayMs,
      platforms: finalizePlatforms(yd.platformMs, yd.totalMs),
      totalHours: +(yd.totalMs / 3600000).toFixed(1),
      totalEvents: yd.events,
      totalSkips: yd.skips,
      completionRate: Math.round((yd.completed / Math.max(1, yd.rawPlays)) * 100),
      shuffleRate: Math.round((yd.shuffle / Math.max(1, yd.rawPlays)) * 100),
      avgTrackMin: +(yd.totalMs / Math.max(1, yd.events) / 60000).toFixed(1),
      longestStreak: st.longestStreak,
      activeDays: st.activeDays,
      peakDay: st.peakDay,
    };
  }

  const albums = Array.from(albumMap.values())
    .sort((a, b) => b.totalMs - a.totalMs)
    .slice(0, 40)
    .map((a) => ({
      artist: a.artist,
      album: a.album,
      hours: +(a.totalMs / 3600000).toFixed(1),
      plays: a.plays,
    }));

  const artistTotals = Array.from(artistYearMs.entries())
    .map(([artist, ym]) => {
      let tot = 0;
      for (const v of ym.values()) tot += v;
      return { artist, tot, ym };
    })
    .sort((a, b) => b.tot - a.tot)
    .slice(0, 60);

  const artistArcs = {};
  for (const item of artistTotals) {
    artistArcs[item.artist] = {
      firstYear: artistFirstYear.get(item.artist) || null,
      years: Array.from(item.ym.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([yr, ms]) => ({ year: yr, hours: +(ms / 3600000).toFixed(1) })),
    };
  }

  const platforms = finalizePlatforms(platformMsMap, totalMsAll);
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
    yearDetails,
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
 * Unified deduplicated live event merger used by BOTH Last.fm 24/7 Scrobble Sync
 * AND Spotify PKCE Recently Played! Updates `tracks`, `byYear`, `yearly`,
 * `yearDetails`, `hourlyMs`, `weekdayMs`, and `meta` cleanly!
 */
export function mergeLivePlayEvents(dataset, normalizedEvents) {
  if (!dataset || !Array.isArray(normalizedEvents) || normalizedEvents.length === 0) {
    return { dataset, added: 0 };
  }

  const seen = new Set(dataset.liveSeenTimestamps || []);
  const latestExport = dataset.meta?.latestTimestamp || '';
  const latestExportMs = latestExport ? Date.parse(latestExport) : NaN;

  const trackMap = new Map();
  for (const t of dataset.tracks || []) {
    trackMap.set(`${t.artist.toLowerCase()}|||${t.track.toLowerCase()}`, {
      ...t,
      byYear: { ...(t.byYear || {}) },
    });
  }

  const hourlyMs = [...(dataset.hourlyMs || Array.from({ length: 24 }, () => 0))];
  const weekdayMs = [...(dataset.weekdayMs || Array.from({ length: 7 }, () => 0))];
  const yearlyMap = new Map();
  for (const y of dataset.yearly || []) {
    yearlyMap.set(y.year, { ...y, ms: Math.round(y.hours * 3600000) });
  }
  const yearDetails = { ...(dataset.yearDetails || {}) };

  let added = 0;
  let addedMs = 0;
  let newestTs = dataset.meta?.lastLiveEventTs || latestExport || '';

  for (const ev of normalizedEvents) {
    if (!ev?.playedAt || !ev.artist || !ev.track) continue;
    // Deduplicate by exact playedAt ISO string (rounded to nearest minute key for cross-source safety)
    const dedupeKey = `${ev.playedAt.slice(0, 16)}|${ev.artist.toLowerCase()}|${ev.track.toLowerCase()}`;
    if (seen.has(dedupeKey) || seen.has(ev.playedAt)) continue;
    const evMs = Date.parse(ev.playedAt);
    if (!Number.isNaN(latestExportMs) && !Number.isNaN(evMs) && evMs <= latestExportMs) continue;

    seen.add(dedupeKey);
    added += 1;
    if (!newestTs || (!Number.isNaN(evMs) && (Number.isNaN(Date.parse(newestTs)) || evMs > Date.parse(newestTs)))) {
      newestTs = ev.playedAt;
    }

    const lookupKey = `${ev.artist.toLowerCase()}|||${ev.track.toLowerCase()}`;
    const existing = trackMap.get(lookupKey);
    // Use exact `durationMs` if provided (Spotify API), else match known duration from library, else 3.8 min
    const ms = Number(ev.durationMs) || (existing?.ms > 20000 ? existing.ms : 228000);
    addedMs += ms;

    const dt = new Date(ev.playedAt);
    const hour = Number.isNaN(dt.getTime()) ? 18 : dt.getHours();
    const year = Number.isNaN(dt.getTime()) ? new Date().getFullYear() : dt.getFullYear();
    const wd = Number.isNaN(dt.getTime()) ? 0 : (dt.getDay() + 6) % 7;
    const yk = String(year);

    hourlyMs[hour] += ms;
    weekdayMs[wd] += ms;

    const ye = yearlyMap.get(year) || { year, ms: 0, plays: 0, newArtists: 0 };
    ye.ms += ms;
    ye.plays += 1;
    yearlyMap.set(year, ye);

    // Update per-year slice cleanly!
    const prevYd = yearDetails[yk] || {
      hourlyMs: Array.from({ length: 24 }, () => 0),
      weekdayMs: Array.from({ length: 7 }, () => 0),
      platforms: [],
      totalHours: 0,
      totalEvents: 0,
      totalSkips: 0,
      completionRate: 100,
      shuffleRate: 0,
      avgTrackMin: 3.8,
      longestStreak: 1,
      activeDays: 1,
      peakDay: null,
    };
    const nextEvents = prevYd.totalEvents + 1;
    const nextHours = +(prevYd.totalHours + ms / 3600000).toFixed(1);
    const nextYd = {
      ...prevYd,
      hourlyMs: [...prevYd.hourlyMs],
      weekdayMs: [...prevYd.weekdayMs],
      totalEvents: nextEvents,
      totalHours: nextHours,
      avgTrackMin: +((nextHours * 60) / Math.max(1, nextEvents)).toFixed(1),
    };
    nextYd.hourlyMs[hour] += ms;
    nextYd.weekdayMs[wd] += ms;
    yearDetails[yk] = nextYd;

    if (!existing) {
      trackMap.set(lookupKey, {
        artist: ev.artist,
        track: ev.track,
        album: ev.album || '',
        genre: ms >= 360000 ? 'Long-Form / Epic' : 'Standard Track',
        ms,
        totalMs: ms,
        plays: 1,
        skips: 0,
        hour,
        firstYear: year,
        lastYear: year,
        byYear: { [yk]: { ms, plays: 1, skips: 0 } },
      });
    } else {
      existing.plays += 1;
      existing.totalMs += ms;
      existing.ms = Math.round(existing.totalMs / existing.plays);
      existing.lastYear = Math.max(existing.lastYear || year, year);
      if (!existing.album && ev.album) existing.album = ev.album;
      const yb = existing.byYear[yk] || { ms: 0, plays: 0, skips: 0 };
      existing.byYear[yk] = { ms: yb.ms + ms, plays: yb.plays + 1, skips: yb.skips };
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

  const yearRange =
    nextYearly.length >= 2
      ? `${nextYearly[0].year}–${nextYearly[nextYearly.length - 1].year}`
      : dataset.meta?.yearRange || 'Custom';

  const nextDataset = {
    ...dataset,
    tracks: nextTracks,
    hourlyMs,
    weekdayMs,
    yearly: nextYearly,
    yearDetails,
    liveSeenTimestamps: Array.from(seen).slice(-8000),
    meta: {
      ...(dataset.meta || {}),
      totalEvents: (dataset.meta?.totalEvents || 0) + added,
      totalHours: +((dataset.meta?.totalHours || 0) + addedMs / 3600000).toFixed(1),
      uniqueTracks: nextTracks.length,
      yearRange,
      liveSyncedCount: (dataset.meta?.liveSyncedCount || 0) + added,
      lastLiveEventTs: newestTs,
      lastLiveSync: new Date().toISOString(),
    },
  };

  return { dataset: nextDataset, added };
}

export function mergeLiveRecentlyPlayed(dataset, liveItems) {
  const events = (liveItems || [])
    .filter((it) => it?.played_at && it?.track?.name && it?.track?.artists?.[0]?.name)
    .map((it) => ({
      playedAt: it.played_at,
      artist: it.track.artists[0].name,
      track: it.track.name,
      album: it.track.album?.name || '',
      durationMs: Number(it.track.duration_ms || 0),
      source: 'Spotify Live',
    }));
  return mergeLivePlayEvents(dataset, events);
}

export function mergeLastFmScrobbles(dataset, scrobbles, sourceLabel = '24/7 Log') {
  const events = (scrobbles || [])
    .filter((sc) => sc?.playedAt && sc.artist && sc.track)
    .map((sc) => ({
      playedAt: sc.playedAt,
      artist: sc.artist,
      track: sc.track,
      album: sc.album || '',
      durationMs: Number(sc.durationMs || 0), // Exact ms when provided (ListenBrainz), else matched to library!
      source: sourceLabel,
    }));
  return mergeLivePlayEvents(dataset, events);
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
