/* ============================================================================
   SPOTIFY LAB — 100% CLIENT-SIDE ZIP + JSON PARSER & INDEXEDDB CACHE
   - Reads Spotify Extended Streaming History `.zip` archives directly in the
     browser via the native Web Streams `DecompressionStream('deflate-raw')`
     API (zero external dependencies, zero server uploads, strips `ip_addr`).
   - Also supports selecting/dropping raw `.json` files directly.
   - Persists the processed, privacy-stripped analytics summary in IndexedDB
     so large histories load instantaneously on subsequent visits.
   ============================================================================ */

const IDB_NAME = 'joel-spotify-lab-v1';
const IDB_STORE = 'datasets';
const IDB_KEY = 'extended-history';

/**
 * Inflate a raw-deflate compressed byte slice using the browser/Node Web Streams API.
 */
async function inflateRawBytes(compressedBytes) {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(compressedBytes);
  writer.close();
  const outBuf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(outBuf);
}

/**
 * Extract all `.json` files inside a standard PKZIP `.zip` ArrayBuffer
 * (including nested folders like `Spotify Extended Streaming History/*.json`).
 * Reads exact sizes/offsets from the Central Directory so Data-Descriptor (bit 3)
 * ZIP entries exported by Spotify/Java/Python work reliably.
 */
export async function extractJsonTextsFromZip(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const len = bytes.length;

  // 1. Locate End of Central Directory record (signature 0x06054b50)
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

  // 2. Walk Central Directory entries (signature 0x02014b50)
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

    targets.push({
      name,
      method,
      slice: bytes.subarray(dataStart, dataEnd),
    });
  }

  // 3. Decompress matching `.json` files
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

/**
 * Parse any mix of Spotify `.zip` archives and/or `.json` streaming history files
 * (supports both Extended Streaming History `Streaming_History_Audio_*.json`
 * and 1-year Account Data `StreamingHistory_music_*.json`).
 * Strips sensitive metadata (`ip_addr`, user agent, etc.) completely.
 */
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
  const artistSet = new Set();
  const hourlyMs = Array.from({ length: 24 }, () => 0);
  const yearlyMap = new Map();

  let totalEvents = 0;
  let totalMsAll = 0;
  let totalSkips = 0;
  let filesParsed = 0;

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
      const skipped = Boolean(row.skipped) || (ms > 0 && ms < 30000);
      if (skipped) totalSkips += 1;

      // Ignore sub-15s accidental clicks for duration/play totals, but count real listens (>= 15s)
      if (ms < 15000) continue;

      totalEvents += 1;
      totalMsAll += ms;
      artistSet.add(artist);

      const tsRaw = row.ts || row.endTime;
      let hour = 18;
      let year = null;
      if (tsRaw) {
        const dt = new Date(tsRaw);
        if (!Number.isNaN(dt.getTime())) {
          hour = dt.getHours();
          year = dt.getFullYear();
        }
      }
      hourlyMs[hour] += ms;
      if (year && year >= 2006 && year <= 2035) {
        const yEntry = yearlyMap.get(year) || { year, ms: 0, plays: 0 };
        yEntry.ms += ms;
        yEntry.plays += 1;
        yearlyMap.set(year, yEntry);
      }

      const key = `${artist}|||${track}`;
      const album = row.master_metadata_album_album_name || '';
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
        });
      } else {
        existing.plays += 1;
        existing.totalMs += ms;
        existing.ms = Math.round(existing.totalMs / existing.plays);
        existing.genre = existing.ms >= 360000 ? 'Long-Form / Epic' : 'Standard Track';
        if (skipped) existing.skips += 1;
        if (!existing.album && album) existing.album = album;
      }
    }

    if (fileHadAudio) filesParsed += 1;
  }

  const tracks = Array.from(trackMap.values());
  if (tracks.length === 0) {
    throw new Error('No valid Spotify audio listening entries were found.');
  }

  const yearly = Array.from(yearlyMap.values())
    .sort((a, b) => a.year - b.year)
    .map((y) => ({
      year: y.year,
      hours: +(y.ms / 3600000).toFixed(1),
      plays: y.plays,
    }));

  const yearRange =
    yearly.length >= 2
      ? `${yearly[0].year}–${yearly[yearly.length - 1].year}`
      : yearly.length === 1
        ? String(yearly[0].year)
        : 'Custom';

  return {
    tracks,
    hourlyMs,
    yearly,
    meta: {
      totalEvents,
      totalHours: +(totalMsAll / 3600000).toFixed(1),
      totalSkips,
      uniqueArtists: artistSet.size,
      uniqueTracks: tracks.length,
      yearRange,
      filesParsed,
      savedAt: new Date().toISOString(),
    },
  };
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
    // Ignore storage quota / private-browsing IndexedDB restrictions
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
