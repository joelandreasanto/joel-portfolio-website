/* ============================================================================
   SPOTIFY LAB — DURATION-WEIGHTED ANALYTICS + YEAR FILTER + 24/7 AUTO-LOG
   - Native `.zip` / `.json` drag-and-drop & file picker (100% browser-local)
   - Instant Year Filtering (`All Time | 2026 | 2025 | ...`) driving EVERY view
   - 24/7 Hands-Off Auto-Log via Last.fm's built-in Spotify Scrobbling bridge
     (unlimited tracks, zero 50-track cap, zero backend secrets, auto-catches
     up months of listening whenever you open Spotify Lab) + optional Direct
     Spotify PKCE OAuth 2.0 for 1-click Private Playlist Export!
   ============================================================================ */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearListenBrainzUser,
  fetchListenBrainzSince,
  loadListenBrainzUser,
  saveListenBrainzUser,
} from './listenbrainzSync.js';
import {
  clearSpotifyAuth,
  completeSpotifyCallbackIfPresent,
  exportStagedTracksToPlaylist,
  fetchCurrentlyPlaying,
  fetchRecentlyPlayed,
  fetchSpotifyProfile,
  getSpotifyRedirectUri,
  loadSavedClientId,
  loadSpotifyAuth,
  startSpotifyPkceLogin,
} from './spotifyAuth.js';
import {
  SPOTIFY_SCHEMA_VERSION,
  clearCachedSpotifyHistory,
  loadCachedSpotifyHistory,
  mergeLastFmScrobbles,
  mergeLiveRecentlyPlayed,
  parseSpotifyHistoryFiles,
  saveCachedSpotifyHistory,
} from './zipHistoryParser.js';

const DEMO_SPOTIFY_STREAMS = [
  { artist: 'Tool', track: 'Lateralus', album: 'Lateralus', genre: 'Long-Form / Epic', ms: 564000, totalMs: 564000 * 52, plays: 52, skips: 1, hour: 22 },
  { artist: 'Porcupine Tree', track: 'Anesthetize', album: 'Fear of a Blank Planet', genre: 'Long-Form / Epic', ms: 1062000, totalMs: 1062000 * 31, plays: 31, skips: 0, hour: 21 },
  { artist: 'Opeth', track: 'Ghost of Perdition', album: 'Ghost Reveries', genre: 'Long-Form / Epic', ms: 629000, totalMs: 629000 * 44, plays: 44, skips: 2, hour: 23 },
  { artist: 'Pink Floyd', track: 'Echoes', album: 'Meddle', genre: 'Long-Form / Epic', ms: 1412000, totalMs: 1412000 * 22, plays: 22, skips: 0, hour: 20 },
  { artist: 'Dream Theater', track: 'Octavarium', album: 'Octavarium', genre: 'Long-Form / Epic', ms: 1440000, totalMs: 1440000 * 19, plays: 19, skips: 0, hour: 19 },
  { artist: 'Steven Wilson', track: 'The Raven That Refused to Sing', album: 'The Raven That Refused to Sing', genre: 'Long-Form / Epic', ms: 477000, totalMs: 477000 * 38, plays: 38, skips: 1, hour: 22 },
  { artist: 'Haken', track: 'Crystallised', album: 'Restoration', genre: 'Long-Form / Epic', ms: 1163000, totalMs: 1163000 * 21, plays: 21, skips: 0, hour: 21 },
  { artist: 'Kendrick Lamar', track: 'HUMBLE.', album: 'DAMN.', genre: 'Standard Track', ms: 177000, totalMs: 177000 * 94, plays: 94, skips: 14, hour: 14 },
  { artist: 'Tame Impala', track: 'The Less I Know The Better', album: 'Currents', genre: 'Standard Track', ms: 216000, totalMs: 216000 * 88, plays: 88, skips: 8, hour: 16 },
  { artist: 'The Weeknd', track: 'Blinding Lights', album: 'After Hours', genre: 'Standard Track', ms: 200000, totalMs: 200000 * 98, plays: 98, skips: 16, hour: 13 },
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function formatPlays(n) {
  const num = Number(n || 0);
  const rounded = Math.round(num * 10) / 10;
  return Number.isInteger(rounded) ? rounded.toLocaleString() : rounded.toFixed(1);
}

/**
 * Strips common Spotify live / remaster / acoustic / deluxe / edition suffixes
 * so multiple releases or live recordings of the same song consolidate cleanly
 * when the user toggles "Consolidate Song Versions" ON.
 */
function canonicalTrackName(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  // Strip parenthetical or bracketed version tags (Live, Remaster, Acoustic, Edit, Demo, Deluxe, Mono/Stereo, Year, etc.)
  const parenTagRe =
    /\s*[([]([^)\]]*\b(live|remaster\w*|acoustic|deluxe|anniversary|radio\s*edit|single\s*version|album\s*version|original\s*mix|demo|edit|version|mono|stereo|remix|session|unplugged|instrumental|reissue|bonus|mix|mtv|bbc|recorded\s+at|from\s+the)\b[^)\]]*)[)\]]\s*/gi;
  // Strip trailing " - Live...", " - 2011 Remaster...", " - Acoustic...", etc.
  const dashTagRe =
    /\s*[-–—]\s*((19|20)\d{2}\s*)?(live\b|remaster\w*|acoustic\b|deluxe\b|anniversary\b|radio\s*edit\b|single\s*version\b|album\s*version\b|demo\b|mono\b|stereo\b|remix\b|unplugged\b|instrumental\b|reissue\b|version\b|edit\b|session\b).*$/i;

  let prev = '';
  for (let i = 0; i < 4 && s !== prev; i += 1) {
    prev = s;
    s = s.replace(parenTagRe, ' ').replace(dashTagRe, '').replace(/\s+/g, ' ').trim();
  }
  return s || String(raw || '').trim();
}

function consolidateTrackList(list) {
  const map = new Map();
  for (const t of list) {
    const cleanName = canonicalTrackName(t.track);
    const key = `${t.artist.toLowerCase()}|||${cleanName.toLowerCase()}`;
    const tLen = t.durationMs || t.ms || 228000;
    const tMs = t.totalMs || tLen * t.plays;
    const tPlays = Number(t.plays || 0);
    const tRaw = Number(t.rawPlays || Math.round(tPlays));
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        ...t,
        track: cleanName,
        durationMs: tLen,
        ms: tLen,
        totalMs: tMs,
        plays: tPlays,
        rawPlays: tRaw,
        skips: t.skips || 0,
        mergedCount: 1,
        // Keep shortest non-live album name when merging!
        _isOriginal: cleanName.toLowerCase() === t.track.toLowerCase(),
      });
    } else {
      existing.totalMs += tMs;
      existing.plays = +(existing.plays + tPlays).toFixed(2);
      existing.rawPlays = (existing.rawPlays || 0) + tRaw;
      existing.skips = (existing.skips || 0) + (t.skips || 0);
      existing.durationMs = Math.round(existing.totalMs / Math.max(0.01, existing.plays));
      existing.ms = existing.durationMs;
      existing.genre = existing.durationMs >= 360000 ? 'Long-Form / Epic' : 'Standard Track';
      existing.mergedCount += 1;
      const incomingIsOriginal = cleanName.toLowerCase() === t.track.toLowerCase();
      if (!existing._isOriginal && incomingIsOriginal) {
        existing._isOriginal = true;
        if (t.album) existing.album = t.album;
      }
    }
  }
  return Array.from(map.values());
}

export default function SpotifyLabView({ onBackToHub, onLock }) {
  const [dataset, setDataset] = useState(null);
  const [cacheLoaded, setCacheLoaded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'tracks' | 'explorer' | 'staging' | 'live'
  const [selectedYear, setSelectedYear] = useState('all'); // 'all' | '2026' | '2025' | ...
  const [consolidateVersions, setConsolidateVersions] = useState(false);
  const [selectedArtist, setSelectedArtist] = useState('');

  // Explorer & Staging filters
  const [explorerQuery, setExplorerQuery] = useState('');
  const [explorerSort, setExplorerSort] = useState('hours'); // 'hours' | 'plays' | 'length' | 'skips'
  const [minMinutes, setMinMinutes] = useState(6);
  const [stageQuery, setStageQuery] = useState('');
  const [stagedTracks, setStagedTracks] = useState([]);
  const [playlistTitle, setPlaylistTitle] = useState('Spotify Lab Epics');
  const [exportStatus, setExportStatus] = useState('');

  // 24/7 Free ListenBrainz Auto-Log state (ZERO API Key / ZERO Pro Paywall!)
  const [lbUser, setLbUser] = useState(() => loadListenBrainzUser());
  const [lbUserInput, setLbUserInput] = useState(() => loadListenBrainzUser());
  const [lbNowPlaying, setLbNowPlaying] = useState(null);
  const [lbRecent, setLbRecent] = useState([]);
  const [lbStatus, setLbStatus] = useState('');
  const [syncingLb, setSyncingLb] = useState(false);

  // Direct Spotify PKCE OAuth state
  const [clientId, setClientId] = useState(() => loadSavedClientId());
  const [auth, setAuth] = useState(() => loadSpotifyAuth());
  const [profile, setProfile] = useState(null);
  const [nowPlaying, setNowPlaying] = useState(null);
  const [recentItems, setRecentItems] = useState([]);
  const [liveStatus, setLiveStatus] = useState('');
  const [syncingLive, setSyncingLive] = useState(false);

  const dragDepthRef = useRef(0);
  const datasetRef = useRef(null);

  useEffect(() => {
    datasetRef.current = dataset;
  }, [dataset]);

  const isDemo = !dataset;
  const needsRescanForLatest = Boolean(dataset && (dataset.schemaVersion || 1) < SPOTIFY_SCHEMA_VERSION);
  const hasYearFilterData = Boolean(dataset?.yearDetails && Object.keys(dataset.yearDetails).length > 0);

  // Available years descending for the Year Filter bar
  const availableYears = useMemo(() => {
    if (!dataset?.yearly?.length) return [];
    return [...dataset.yearly]
      .map((y) => String(y.year))
      .sort((a, b) => Number(b) - Number(a));
  }, [dataset]);

  // Effective selectedYear falls back cleanly to 'all' if dataset changes
  const activeYear =
    selectedYear !== 'all' && availableYears.includes(selectedYear) && hasYearFilterData ? selectedYear : 'all';

  // Scoped tracks for the selected year (or All Time), preserving TRUE track length across all years!
  const rawScopedStreams = useMemo(() => {
    const raw = dataset?.tracks || DEMO_SPOTIFY_STREAMS;
    if (activeYear === 'all') return raw;
    const out = [];
    for (const t of raw) {
      const yb = t.byYear?.[activeYear];
      if (!yb || yb.ms <= 0) continue;
      const trueLenMs = t.durationMs || t.ms || 228000;
      const effPlays = t.durationMs ? +(yb.ms / trueLenMs).toFixed(2) : yb.plays;
      out.push({
        ...t,
        durationMs: trueLenMs,
        ms: trueLenMs,
        totalMs: yb.ms,
        plays: effPlays,
        rawPlays: yb.rawPlays || Math.round(yb.plays || 0),
        skips: yb.skips || 0,
      });
    }
    return out;
  }, [dataset, activeYear]);

  const streams = useMemo(
    () => (consolidateVersions ? consolidateTrackList(rawScopedStreams) : rawScopedStreams),
    [rawScopedStreams, consolidateVersions]
  );

  const mergedVersionCount = consolidateVersions ? Math.max(0, rawScopedStreams.length - streams.length) : 0;

  // Sync 24/7 ListenBrainz Listens into IndexedDB (100% free, unlimited catch-up, zero API key!)
  const runListenBrainzSync = useCallback(async (overrideUser = '', overrideDataset = null) => {
    const user = (overrideUser || loadListenBrainzUser() || '').trim();
    if (!user) return;

    setSyncingLb(true);
    setLbStatus(`Connecting to ListenBrainz 24/7 log (@${user})...`);
    try {
      const cur = overrideDataset !== null ? overrideDataset : datasetRef.current;
      const sinceIso = cur?.meta?.lastLiveEventTs || cur?.meta?.latestTimestamp || '';
      const res = await fetchListenBrainzSince({
        username: user,
        sinceIso,
        maxPages: 50,
        onProgress: (msg) => setLbStatus(msg),
      });

      setLbNowPlaying(res.nowPlaying);
      if (res.scrobbles.length > 0) {
        setLbRecent([...res.scrobbles].reverse().slice(0, 60));
      }

      if (cur && res.scrobbles.length > 0) {
        const { dataset: merged, added } = mergeLastFmScrobbles(cur, res.scrobbles, 'ListenBrainz 24/7');
        if (added > 0) {
          setDataset(merged);
          datasetRef.current = merged;
          await saveCachedSpotifyHistory(merged);
          setLbStatus(
            `24/7 Sync complete (@${user}): merged ${added.toLocaleString()} new listen(s) into your permanent IndexedDB log!${res.capped ? ' Click Sync again to pull even older plays.' : ''}`
          );
        } else {
          setLbStatus(
            `24/7 Sync (@${user}): checked ${res.scrobbles.length.toLocaleString()} listen(s) — your complete log is 100% up to date.`
          );
        }
      } else if (cur) {
        setLbStatus(
          `24/7 Sync (@${user}): no new listens since your last update — your log is 100% up to date.`
        );
      } else {
        setLbStatus(
          `24/7 Sync connected (@${user})! Found ${res.scrobbles.length.toLocaleString()} listen(s). Drop your Spotify .zip anytime to merge your full historical archive.`
        );
      }
    } catch (err) {
      setLbStatus(err?.message || 'ListenBrainz 24/7 sync failed.');
    } finally {
      setSyncingLb(false);
    }
  }, []);

  // Sync live Spotify PKCE profile, Now Playing & Recently Played into IndexedDB
  const runLiveSync = useCallback(async () => {
    setSyncingLive(true);
    setLiveStatus('Syncing live Spotify listening data...');
    try {
      const [me, playing, recent] = await Promise.all([
        fetchSpotifyProfile(),
        fetchCurrentlyPlaying().catch(() => null),
        fetchRecentlyPlayed(50),
      ]);
      setProfile(me);
      setNowPlaying(playing);
      setRecentItems(recent);

      const cur = datasetRef.current;
      if (cur && recent.length > 0) {
        const { dataset: merged, added } = mergeLiveRecentlyPlayed(cur, recent);
        if (added > 0) {
          setDataset(merged);
          datasetRef.current = merged;
          await saveCachedSpotifyHistory(merged);
          setLiveStatus(
            `Connected as ${me.display_name}! Merged ${added} brand-new play(s) into your IndexedDB history.`
          );
        } else {
          setLiveStatus(
            `Connected as ${me.display_name}! Checked last ${recent.length} plays — your history is completely up to date.`
          );
        }
      } else {
        setLiveStatus(`Connected as ${me.display_name}! Pulled ${recent.length} recent plays.`);
      }
    } catch (err) {
      setLiveStatus(err?.message || 'Live Spotify sync failed.');
    } finally {
      setSyncingLive(false);
    }
  }, []);

  // Load cached IndexedDB dataset + complete PKCE callback if returning from Spotify
  useEffect(() => {
    let active = true;
    (async () => {
      const cached = await loadCachedSpotifyHistory();
      if (active && cached?.tracks?.length) {
        setDataset(cached);
        datasetRef.current = cached;
        if (cached.meta) {
          setUploadStatus(
            `Restored ${cached.meta.totalEvents.toLocaleString()} streams (${cached.meta.totalHours.toLocaleString()}h · ${cached.meta.yearRange}) from local IndexedDB.`
          );
        }
      }
      if (active) setCacheLoaded(true);

      try {
        const cbAuth = await completeSpotifyCallbackIfPresent();
        if (active && cbAuth) {
          setAuth(cbAuth);
          setActiveTab('live');
        }
      } catch (err) {
        if (active) {
          setLiveStatus(err?.message || 'Spotify login callback failed.');
          setActiveTab('live');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Auto-sync ListenBrainz 24/7 log once IndexedDB cache has finished restoring
  useEffect(() => {
    if (!cacheLoaded || !lbUser) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (active) runListenBrainzSync(lbUser);
    });
    return () => {
      active = false;
    };
  }, [cacheLoaded, lbUser, runListenBrainzSync]);

  // Auto-sync Spotify PKCE when authenticated
  useEffect(() => {
    if (!cacheLoaded || !auth?.accessToken) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (active) runLiveSync();
    });
    return () => {
      active = false;
    };
  }, [cacheLoaded, auth?.accessToken, runLiveSync]);

  const ingestFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList || []);
      if (files.length === 0) return;

      setIsParsing(true);
      setUploadStatus('Reading Spotify archive locally in your browser...');
      try {
        const parsed = await parseSpotifyHistoryFiles(files, (msg) => setUploadStatus(msg));
        setDataset(parsed);
        datasetRef.current = parsed;
        setSelectedYear('all');
        await saveCachedSpotifyHistory(parsed);
        setUploadStatus(
          `Loaded ${parsed.meta.totalEvents.toLocaleString()} streams (${parsed.meta.totalHours.toLocaleString()}h across ${parsed.meta.uniqueTracks.toLocaleString()} unique tracks, ${parsed.meta.yearRange}) from ${parsed.meta.filesParsed} JSON file(s). Year Filtering & Deep Analytics unlocked!`
        );

        // Immediately stitch in any 24/7 ListenBrainz listens logged after the .zip's final date!
        const user = loadListenBrainzUser();
        if (user) {
          runListenBrainzSync(user, parsed);
        }
      } catch (err) {
        setUploadStatus(err?.message || 'Could not read Spotify archive.');
      } finally {
        setIsParsing(false);
      }
    },
    [runListenBrainzSync]
  );

  const handleFileUpload = async (e) => {
    await ingestFiles(e.target.files);
    e.target.value = '';
  };

  const handleClearSaved = async () => {
    await clearCachedSpotifyHistory();
    setDataset(null);
    datasetRef.current = null;
    setSelectedYear('all');
    setSelectedArtist('');
    setUploadStatus('Cleared local IndexedDB cache and returned to Demo Dataset.');
  };

  const handleConnectLb = async (e) => {
    e.preventDefault();
    try {
      const saved = saveListenBrainzUser(lbUserInput);
      setLbUser(saved);
      await runListenBrainzSync(saved);
    } catch (err) {
      setLbStatus(err?.message || 'Could not save ListenBrainz username.');
    }
  };

  const handleDisconnectLb = () => {
    clearListenBrainzUser();
    setLbUser('');
    setLbNowPlaying(null);
    setLbRecent([]);
    setLbStatus('Disconnected ListenBrainz 24/7 bridge. Your local IndexedDB history remains intact.');
  };

  // Drag & Drop handlers
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  };
  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) await ingestFiles(e.dataTransfer.files);
  };

  // Scoped KPI metadata (All Time vs. Selected Year)
  const scopedMeta = useMemo(() => {
    if (!dataset?.meta) return null;
    if (activeYear === 'all') {
      return {
        ...dataset.meta,
        uniqueTracks: streams.length,
      };
    }
    const yd = dataset.yearDetails?.[activeYear];
    if (!yd) return dataset.meta;
    const uniqueArtistsSet = new Set();
    for (const s of streams) uniqueArtistsSet.add(s.artist);
    return {
      ...yd,
      uniqueArtists: uniqueArtistsSet.size,
      uniqueTracks: streams.length,
      yearRange: activeYear,
      liveSyncedCount: dataset.meta.liveSyncedCount || 0,
    };
  }, [dataset, activeYear, streams]);

  // Top 25 Duration-Weighted Artists vs. Play-Count Rank Delta
  const artistStats = useMemo(() => {
    const map = new Map();
    streams.forEach((s) => {
      const totalMs = s.totalMs || s.ms * s.plays;
      if (!map.has(s.artist)) {
        map.set(s.artist, { artist: s.artist, totalMs: 0, plays: 0, trackCount: 0 });
      }
      const entry = map.get(s.artist);
      entry.totalMs += totalMs;
      entry.plays += s.plays;
      entry.trackCount += 1;
    });
    const list = Array.from(map.values());
    const byPlays = [...list].sort((a, b) => b.plays - a.plays);
    const byHours = [...list].sort((a, b) => b.totalMs - a.totalMs);

    return byHours.slice(0, 25).map((item, idx) => {
      const playRank = byPlays.findIndex((x) => x.artist === item.artist) + 1;
      const hourRank = idx + 1;
      const avgMin = +(item.totalMs / Math.max(1, item.plays) / 60000).toFixed(1);
      return {
        ...item,
        hours: +(item.totalMs / 3600000).toFixed(1),
        avgMin,
        hourRank,
        playRank,
        rankDelta: playRank - hourRank,
      };
    });
  }, [streams]);

  // Selected Artist Deep-Dive data (scoped tracks + full multi-year arc!)
  const artistDeepDive = useMemo(() => {
    if (!selectedArtist) return null;
    const tracks = streams
      .filter((s) => s.artist === selectedArtist)
      .sort((a, b) => (b.totalMs || b.ms * b.plays) - (a.totalMs || a.ms * a.plays))
      .slice(0, 12);
    if (tracks.length === 0) return null;
    const arc = dataset?.artistArcs?.[selectedArtist] || null;
    return { artist: selectedArtist, tracks, arc };
  }, [selectedArtist, streams, dataset]);

  // Top 25 Songs (Hours vs Pause-Proof Full Plays & True Song Length)
  const topTracks = useMemo(() => {
    return [...streams]
      .sort((a, b) => (b.totalMs || b.ms * b.plays) - (a.totalMs || a.ms * a.plays))
      .slice(0, 25)
      .map((s, idx) => {
        const lenMs = s.durationMs || s.ms;
        return {
          ...s,
          rank: idx + 1,
          hours: +((s.totalMs || lenMs * s.plays) / 3600000).toFixed(1),
          avgMin: +(lenMs / 60000).toFixed(1),
        };
      });
  }, [streams]);

  // Top 25 Albums (recomputed directly from scoped streams when filtering by year!)
  const topAlbums = useMemo(() => {
    if (activeYear === 'all' && dataset?.albums?.length) return dataset.albums.slice(0, 25);
    const map = new Map();
    for (const s of streams) {
      if (!s.album) continue;
      const k = `${s.artist}|||${s.album}`;
      const e = map.get(k) || { artist: s.artist, album: s.album, totalMs: 0, plays: 0 };
      e.totalMs += s.totalMs || s.ms * s.plays;
      e.plays += s.plays;
      map.set(k, e);
    }
    return Array.from(map.values())
      .sort((a, b) => b.totalMs - a.totalMs)
      .slice(0, 25)
      .map((a) => ({
        artist: a.artist,
        album: a.album,
        hours: +(a.totalMs / 3600000).toFixed(1),
        plays: a.plays,
      }));
  }, [dataset, streams, activeYear]);

  // Epic Index buckets
  const epicBuckets = useMemo(() => {
    const buckets = [
      { label: '< 3m', hours: 0 },
      { label: '3–5m', hours: 0 },
      { label: '5–8m', hours: 0 },
      { label: '8–12m', hours: 0 },
      { label: '12m+', hours: 0 },
    ];
    streams.forEach((s) => {
      const mins = s.ms / 60000;
      const hrs = (s.totalMs || s.ms * s.plays) / 3600000;
      const idx = mins < 3 ? 0 : mins < 5 ? 1 : mins < 8 ? 2 : mins < 12 ? 3 : 4;
      buckets[idx].hours += hrs;
    });
    const maxH = Math.max(0.1, ...buckets.map((b) => b.hours));
    return buckets.map((b) => ({ ...b, hours: +b.hours.toFixed(1), pct: Math.round((b.hours / maxH) * 100) }));
  }, [streams]);

  // Scoped 24h Clock
  const hourlyClock = useMemo(() => {
    const srcHourly =
      activeYear !== 'all' ? dataset?.yearDetails?.[activeYear]?.hourlyMs : dataset?.hourlyMs;
    const hrs = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      hours: srcHourly ? srcHourly[h] / 3600000 : 0,
    }));
    if (!srcHourly) {
      streams.forEach((s) => {
        const h = Math.max(0, Math.min(23, s.hour ?? 18));
        hrs[h].hours += (s.totalMs || s.ms * s.plays) / 3600000;
      });
    }
    const maxH = Math.max(0.1, ...hrs.map((x) => x.hours));
    return hrs.map((x) => ({ ...x, pct: Math.round((x.hours / maxH) * 100) }));
  }, [streams, dataset, activeYear]);

  // Scoped Day-of-Week Rhythm
  const weekdayBars = useMemo(() => {
    const srcWeekday =
      activeYear !== 'all' ? dataset?.yearDetails?.[activeYear]?.weekdayMs : dataset?.weekdayMs;
    const arr = srcWeekday || [1, 1, 1, 1, 1.3, 1.6, 1.4];
    const hrs = arr.map((ms, idx) => ({
      label: WEEKDAYS[idx],
      hours: srcWeekday ? +(ms / 3600000).toFixed(1) : +ms.toFixed(1),
    }));
    const maxH = Math.max(0.1, ...hrs.map((x) => x.hours));
    return hrs.map((x) => ({ ...x, pct: Math.round((x.hours / maxH) * 100) }));
  }, [dataset, activeYear]);

  // Scoped Platforms
  const scopedPlatforms = useMemo(() => {
    if (activeYear !== 'all') return dataset?.yearDetails?.[activeYear]?.platforms || [];
    return dataset?.platforms || [];
  }, [dataset, activeYear]);

  // Full Library Explorer (Search + Sort across scoped tracks)
  const explorerResults = useMemo(() => {
    const q = explorerQuery.trim().toLowerCase();
    const filtered = q
      ? streams.filter(
          (s) =>
            s.track.toLowerCase().includes(q) ||
            s.artist.toLowerCase().includes(q) ||
            (s.album || '').toLowerCase().includes(q)
        )
      : streams;

    return [...filtered]
      .sort((a, b) => {
        if (explorerSort === 'plays') return b.plays - a.plays;
        if (explorerSort === 'length') return b.ms - a.ms;
        if (explorerSort === 'skips') return (b.skips || 0) - (a.skips || 0);
        return (b.totalMs || b.ms * b.plays) - (a.totalMs || a.ms * a.plays);
      })
      .slice(0, 150);
  }, [streams, explorerQuery, explorerSort]);

  // Playlist Staging Candidates
  const stagingCandidates = useMemo(() => {
    const q = stageQuery.trim().toLowerCase();
    return streams
      .filter((s) => {
        if (s.ms / 60000 < minMinutes) return false;
        if (!q) return true;
        return s.track.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q);
      })
      .sort((a, b) => (b.totalMs || b.ms * b.plays) - (a.totalMs || a.ms * a.plays))
      .slice(0, 120);
  }, [streams, minMinutes, stageQuery]);

  const toggleStageTrack = (t) => {
    const key = `${t.artist} - ${t.track}`;
    setStagedTracks((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleExportPlaylist = async () => {
    setExportStatus('Creating private playlist on Spotify...');
    try {
      const res = await exportStagedTracksToPlaylist(playlistTitle, stagedTracks);
      setExportStatus(`Created "${res.name}" with ${res.count} tracks on your Spotify account!`);
    } catch (err) {
      setExportStatus(err?.message || 'Could not export playlist.');
    }
  };

  // Unified Live Now Playing banner (Spotify PKCE takes priority, else Last.fm 24/7!)
  const activeNowPlaying = useMemo(() => {
    if (nowPlaying?.item) {
      return {
        track: nowPlaying.item.name,
        artist: nowPlaying.item.artists?.map((a) => a.name).join(', ') || '',
        image: nowPlaying.item.album?.images?.[2]?.url || '',
        isPlaying: Boolean(nowPlaying.is_playing),
        source: 'Spotify Live',
      };
    }
    if (lbNowPlaying) {
      return lbNowPlaying;
    }
    return null;
  }, [nowPlaying, lbNowPlaying]);

  // Unified recent live feed for Tab 5
  const unifiedFeed = useMemo(() => {
    const rows = [];
    for (const sc of lbRecent) {
      rows.push({
        key: `lb_${sc.playedAt}_${sc.track}`,
        track: sc.track,
        artist: sc.artist,
        playedAt: sc.playedAt,
        source: '24/7 Log',
      });
    }
    for (const it of recentItems) {
      rows.push({
        key: `sp_${it.played_at}_${it.track?.name}`,
        track: it.track?.name || '',
        artist: it.track?.artists?.map((a) => a.name).join(', ') || '',
        playedAt: it.played_at,
        source: 'Spotify API',
      });
    }
    rows.sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt));
    // Deduplicate visual rows within the same minute
    const out = [];
    const seen = new Set();
    for (const r of rows) {
      const sig = `${String(r.playedAt).slice(0, 16)}|${r.track.toLowerCase()}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      out.push(r);
      if (out.length >= 80) break;
    }
    return out;
  }, [lbRecent, recentItems]);

  const anyLiveConnected = Boolean(lbUser || auth);

  return (
    <div
      className="relative min-h-screen w-screen bg-[#0E1218] text-slate-100 flex flex-col"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Full-Screen Drag & Drop Overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6 pointer-events-none">
          <div className="max-w-md w-full rounded-3xl border-2 border-dashed border-[#5EEAD4] bg-[#5EEAD4]/10 p-10 text-center space-y-2 shadow-2xl">
            <div className="text-3xl">🎵</div>
            <div className="text-lg font-semibold text-slate-100">Drop your Spotify .zip or JSON files</div>
            <p className="text-xs text-slate-300">Unzipped 100% locally in your browser — nothing is ever uploaded.</p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-300 hover:text-white hover:border-[#5EEAD4]/40 cursor-pointer"
          >
            ← Private Hub
          </button>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-[#5EEAD4]">♪</span>
              <span>Spotify Lab</span>
              {lbUser && (
                <span className="rounded-full bg-emerald-400/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  ● 24/7 Log: @{lbUser}
                </span>
              )}
              {profile && (
                <span className="rounded-full bg-sky-400/15 border border-sky-400/30 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                  Spotify: {profile.display_name}
                </span>
              )}
            </h1>
            <p className="text-[11px] text-slate-400">
              {isDemo
                ? 'Demo Dataset — Drag & drop your Spotify .zip anywhere on this page'
                : `Extended Streaming History (${dataset.meta?.yearRange || 'Custom'}${dataset.meta?.liveSyncedCount ? ` + ${dataset.meta.liveSyncedCount.toLocaleString()} live plays` : ''} · 100% Local)`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lbUser && (
            <button
              type="button"
              disabled={syncingLb}
              onClick={() => runListenBrainzSync()}
              className="px-3 py-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
            >
              {syncingLb ? 'Syncing 24/7...' : '↻ Sync 24/7 Log'}
            </button>
          )}
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#5EEAD4]/35 bg-[#5EEAD4]/15 text-xs font-medium text-[#5EEAD4] hover:bg-[#5EEAD4]/25 cursor-pointer">
            <span>{isParsing ? 'Parsing...' : 'Upload .zip / JSON'}</span>
            <input
              type="file"
              accept=".zip,.json,application/zip,application/x-zip-compressed,application/json"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          {!isDemo && (
            <button
              type="button"
              onClick={handleClearSaved}
              className="px-3 py-2 rounded-xl border border-slate-800 bg-slate-900/80 text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
            >
              Clear Cache
            </button>
          )}
          <button
            type="button"
            onClick={onLock}
            className="px-3 py-2 rounded-xl border border-slate-800 bg-slate-900/80 text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            Lock
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-6 space-y-5">
        {uploadStatus && (
          <div className="px-4 py-2.5 rounded-xl bg-teal-500/10 border border-teal-400/25 text-xs text-teal-200">
            {uploadStatus}
          </div>
        )}

        {needsRescanForLatest && (
          <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>One-Time Re-Import for True Song Lengths &amp; Pause-Proof Plays:</strong> Re-drop your Spotify{' '}
              <code>.zip</code> once (~2 seconds) to stitch pause-split streams, recover real track runtimes across
              all years, and switch play counts to accurate decimal full-plays.
            </span>
          </div>
        )}

        {/* Unified Live Now Playing Strip */}
        {activeNowPlaying && (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {activeNowPlaying.image && (
                <img
                  src={activeNowPlaying.image}
                  alt=""
                  className="w-10 h-10 rounded-lg object-cover"
                />
              )}
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  {activeNowPlaying.isPlaying
                    ? `● Now Playing Live (${activeNowPlaying.source})`
                    : `❚❚ Paused (${activeNowPlaying.source})`}
                </div>
                <div className="text-sm font-semibold text-white truncate">
                  {activeNowPlaying.track} —{' '}
                  <span className="text-slate-300">{activeNowPlaying.artist}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={syncingLb || syncingLive}
              onClick={() => {
                if (lbUser) runListenBrainzSync();
                if (auth) runLiveSync();
              }}
              className="rounded-xl bg-emerald-400/20 border border-emerald-400/40 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-400/30 cursor-pointer"
            >
              {syncingLb || syncingLive ? 'Syncing...' : '↻ Refresh Live'}
            </button>
          </div>
        )}

        {/* Instant Year Filter Pill Bar + Song Version Consolidation Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800/90 bg-slate-900/50 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {availableYears.length > 0 && (
              <>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1.5">
                  Year Filter:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedYear('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    activeYear === 'all'
                      ? 'bg-[#5EEAD4] text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  All Time
                </button>
                {availableYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    disabled={!hasYearFilterData}
                    onClick={() => setSelectedYear(yr)}
                    title={
                      hasYearFilterData
                        ? `Filter all Spotify Lab views to ${yr}`
                        : 'Re-drop your .zip once to unlock per-year filtering'
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition ${
                      !hasYearFilterData
                        ? 'bg-slate-900 text-slate-600 cursor-not-allowed'
                        : activeYear === yr
                          ? 'bg-[#5EEAD4] text-slate-950 font-bold cursor-pointer'
                          : 'bg-slate-800/80 text-slate-300 hover:text-white cursor-pointer'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setConsolidateVersions((v) => !v)}
            title="Combines Remasters, Live, Acoustic, Deluxe & Edit versions of the same song into one unified track across all stats"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
              consolidateVersions
                ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <span>{consolidateVersions ? '● Merge Song Versions: ON' : '○ Merge Song Versions: OFF'}</span>
            {consolidateVersions && mergedVersionCount > 0 && (
              <span className="rounded bg-amber-400/25 px-1.5 py-0.5 font-mono text-[10px] text-amber-100">
                -{mergedVersionCount.toLocaleString()} dupes
              </span>
            )}
          </button>
        </div>

        {/* Rich KPI Strip (automatically scoped to All Time or Selected Year!) */}
        {scopedMeta && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">
                {activeYear === 'all' ? 'Total Listening' : `${activeYear} Listening`}
              </div>
              <div className="text-lg font-semibold font-mono text-[#5EEAD4]">
                {scopedMeta.totalHours.toLocaleString()}h
              </div>
              <div className="text-[10px] text-slate-500">{scopedMeta.yearRange}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Full Plays</div>
              <div className="text-lg font-semibold font-mono text-white">
                {scopedMeta.totalEvents.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500">
                {scopedMeta.rawEvents && scopedMeta.rawEvents !== scopedMeta.totalEvents
                  ? `${scopedMeta.rawEvents.toLocaleString()} raw rows`
                  : scopedMeta.completionRate
                    ? `${scopedMeta.completionRate}% finished`
                    : `${(scopedMeta.totalSkips || 0).toLocaleString()} skips`}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Unique Artists</div>
              <div className="text-lg font-semibold font-mono text-white">
                {scopedMeta.uniqueArtists.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500">{scopedMeta.uniqueTracks.toLocaleString()} tracks</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Avg Track Length</div>
              <div className="text-lg font-semibold font-mono text-amber-300">
                {scopedMeta.avgTrackMin || '—'} min
              </div>
              <div className="text-[10px] text-slate-500">
                {typeof scopedMeta.shuffleRate === 'number' ? `${scopedMeta.shuffleRate}% shuffle` : 'Duration weighted'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Longest Streak</div>
              <div className="text-lg font-semibold font-mono text-sky-300">
                {scopedMeta.longestStreak ? `${scopedMeta.longestStreak}d` : '—'}
              </div>
              <div className="text-[10px] text-slate-500">
                {scopedMeta.activeDays ? `${scopedMeta.activeDays.toLocaleString()} active days` : 'Re-drop .zip'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">
                {activeYear === 'all' ? 'Biggest Day Ever' : `Biggest Day (${activeYear})`}
              </div>
              <div className="text-lg font-semibold font-mono text-rose-300">
                {scopedMeta.peakDay ? `${scopedMeta.peakDay.hours}h` : '—'}
              </div>
              <div className="text-[10px] text-slate-500">{scopedMeta.peakDay?.date || 'Re-drop .zip'}</div>
            </div>
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800/80 pb-3">
          {[
            { id: 'overview', label: 'Overview & Artists' },
            { id: 'tracks', label: 'Top Songs & Albums' },
            { id: 'explorer', label: `Library Explorer (${streams.length.toLocaleString()})` },
            { id: 'staging', label: 'Playlist Staging' },
            { id: 'live', label: anyLiveConnected ? '● 24/7 & Live Sync' : 'Setup 24/7 Auto-Log' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#5EEAD4]/15 text-[#5EEAD4] border border-[#5EEAD4]/35'
                  : 'bg-slate-900/60 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW & CLICKABLE ARTIST DEEP-DIVE */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-5">
              {/* Clickable Top 25 Artists */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      Duration-Weighted Top 25 Artists{' '}
                      <span className="text-[#5EEAD4] font-mono">
                        ({activeYear === 'all' ? 'All Time' : activeYear})
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Click any artist to inspect. Green rank delta = undervalued by Spotify&apos;s play-count ranking.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {artistStats.map((a) => {
                    const maxHrs = Math.max(0.1, artistStats[0]?.hours || 1);
                    const barPct = Math.round((a.hours / maxHrs) * 100);
                    const isSel = selectedArtist === a.artist;
                    return (
                      <button
                        key={a.artist}
                        type="button"
                        onClick={() => setSelectedArtist(isSel ? '' : a.artist)}
                        className={`w-full text-left rounded-xl p-2 transition cursor-pointer ${
                          isSel ? 'bg-[#5EEAD4]/10 border border-[#5EEAD4]/35' : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-slate-500 font-mono w-6">#{a.hourRank}</span>
                            <span className="font-medium text-slate-100 truncate">{a.artist}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0 font-mono">
                              avg {a.avgMin}m
                            </span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                            <span className="text-[#5EEAD4]">{a.hours}h</span>
                            <span className="text-slate-500">{formatPlays(a.plays)} plays</span>
                            <span
                              className={`w-10 text-right ${
                                a.rankDelta > 0
                                  ? 'text-emerald-400'
                                  : a.rankDelta < 0
                                    ? 'text-rose-400'
                                    : 'text-slate-500'
                              }`}
                            >
                              {a.rankDelta > 0 ? `+${a.rankDelta}` : a.rankDelta === 0 ? '±0' : a.rankDelta}
                            </span>
                          </div>
                        </div>
                        <div className="mt-1.5 h-2 rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-teal-500 to-[#5EEAD4]"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Inline Artist Deep-Dive Panel when an artist is clicked */}
              {artistDeepDive && (
                <div className="rounded-2xl border border-[#5EEAD4]/35 bg-slate-900/90 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[#5EEAD4] font-bold">
                        Artist Deep-Dive ({activeYear === 'all' ? 'All Time' : activeYear})
                      </div>
                      <h3 className="text-base font-bold text-white">
                        {artistDeepDive.artist}
                        {artistDeepDive.arc?.firstYear && (
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            · First listened in {artistDeepDive.arc.firstYear}
                          </span>
                        )}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedArtist('')}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Close ✕
                    </button>
                  </div>

                  {artistDeepDive.arc?.years?.length > 0 && (
                    <div>
                      <div className="text-[11px] text-slate-400 mb-2">Hours per Year</div>
                      <div className="flex items-end gap-1.5 h-20">
                        {(() => {
                          const maxY = Math.max(0.1, ...artistDeepDive.arc.years.map((y) => y.hours));
                          return artistDeepDive.arc.years.map((y) => {
                            const isYrMatch = activeYear === String(y.year);
                            return (
                              <div key={y.year} className="flex-1 flex flex-col items-center gap-1">
                                <div
                                  className={`w-full rounded-t ${isYrMatch ? 'bg-[#5EEAD4]' : 'bg-sky-400/75'}`}
                                  style={{ height: `${Math.max(8, Math.round((y.hours / maxY) * 60))}px` }}
                                  title={`${y.year}: ${y.hours}h`}
                                />
                                <span
                                  className={`text-[9px] font-mono ${isYrMatch ? 'text-[#5EEAD4] font-bold' : 'text-slate-500'}`}
                                >
                                  {String(y.year).slice(2)}
                                </span>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  )}

                  <div className="divide-y divide-slate-800/80 text-xs">
                    {artistDeepDive.tracks.map((t, i) => (
                      <div key={t.track} className="py-1.5 flex items-center justify-between gap-2">
                        <span className="truncate text-slate-200">
                          <span className="text-slate-500 font-mono mr-2">#{i + 1}</span>
                          {t.track}
                        </span>
                        <span className="font-mono text-[11px] text-[#5EEAD4] shrink-0">
                          {((t.totalMs || t.ms * t.plays) / 3600000).toFixed(1)}h · {formatPlays(t.plays)}× ·{' '}
                          {((t.durationMs || t.ms) / 60000).toFixed(1)}m
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Yearly + Discovery (clickable!), Day of Week, Epic Index & 24h Clock */}
            <div className="space-y-5">
              {dataset?.yearly?.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                  <h2 className="text-sm font-semibold text-slate-100 mb-1">Yearly Hours &amp; Discovery</h2>
                  <p className="text-xs text-slate-400 mb-3">
                    Click any year to filter all charts. Green = brand-new artists discovered.
                  </p>
                  <div className="space-y-1.5">
                    {(() => {
                      const maxY = Math.max(0.1, ...dataset.yearly.map((y) => y.hours));
                      return dataset.yearly.map((y) => {
                        const yStr = String(y.year);
                        const isYr = activeYear === yStr;
                        return (
                          <button
                            key={y.year}
                            type="button"
                            disabled={!hasYearFilterData}
                            onClick={() => setSelectedYear(isYr ? 'all' : yStr)}
                            className={`w-full flex items-center gap-2 text-xs rounded-lg px-1.5 py-1 transition ${
                              isYr
                                ? 'bg-[#5EEAD4]/15 border border-[#5EEAD4]/40'
                                : hasYearFilterData
                                  ? 'hover:bg-slate-800/60 cursor-pointer'
                                  : ''
                            }`}
                          >
                            <span className={`w-9 font-mono text-left ${isYr ? 'text-[#5EEAD4] font-bold' : 'text-slate-400'}`}>
                              {y.year}
                            </span>
                            <div className="flex-1 h-2.5 rounded-full bg-slate-950 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${isYr ? 'bg-[#5EEAD4]' : 'bg-sky-400/85'}`}
                                style={{ width: `${Math.round((y.hours / maxY) * 100)}%` }}
                              />
                            </div>
                            <span className="w-12 text-right font-mono text-slate-200">{y.hours}h</span>
                            {typeof y.newArtists === 'number' && (
                              <span className="w-11 text-right font-mono text-[10px] text-emerald-400">
                                +{y.newArtists}
                              </span>
                            )}
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <h2 className="text-sm font-semibold text-slate-100 mb-1">
                  Day-of-Week Rhythm ({activeYear === 'all' ? 'All Time' : activeYear})
                </h2>
                <p className="text-xs text-slate-400 mb-3">Total hours across Monday–Sunday.</p>
                <div className="flex items-end gap-2 h-24 pt-2">
                  {weekdayBars.map((d) => (
                    <div key={d.label} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-t bg-violet-400/80"
                        style={{ height: `${Math.max(8, d.pct * 0.72)}px` }}
                        title={`${d.label}: ${d.hours}h`}
                      />
                      <span className="text-[10px] font-mono text-slate-400">{d.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <h2 className="text-sm font-semibold text-slate-100 mb-1">Epic Index (Track Length)</h2>
                <p className="text-xs text-slate-400 mb-3">Hours bucketed by average track length.</p>
                <div className="space-y-2">
                  {epicBuckets.map((b) => (
                    <div key={b.label} className="flex items-center gap-3 text-xs">
                      <span className="w-11 font-mono text-slate-400">{b.label}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-slate-950 overflow-hidden">
                        <div className="h-full rounded-full bg-amber-400/80" style={{ width: `${b.pct}%` }} />
                      </div>
                      <span className="w-12 text-right font-mono text-slate-300">{b.hours}h</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <h2 className="text-sm font-semibold text-slate-100 mb-1">
                  24h Listening Clock ({activeYear === 'all' ? 'All Time' : activeYear})
                </h2>
                <div className="flex items-end gap-1 h-24 pt-2">
                  {hourlyClock.map((h) => (
                    <div
                      key={h.hour}
                      className="flex-1 bg-[#5EEAD4]/75 rounded-t-sm"
                      style={{ height: `${Math.max(6, h.pct)}%` }}
                      title={`${String(h.hour).padStart(2, '0')}:00 — ${h.hours.toFixed(1)}h`}
                    />
                  ))}
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-2">
                  <span>00:00</span>
                  <span>06:00</span>
                  <span>12:00</span>
                  <span>18:00</span>
                  <span>23:00</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TOP SONGS & CONCEPT ALBUMS + PLATFORMS */}
        {activeTab === 'tracks' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="text-sm font-semibold text-white mb-1">
                Top 25 Songs ({activeYear === 'all' ? 'All Time' : activeYear})
              </h2>
              <p className="text-xs text-slate-400 mb-4">True time invested — long epics shine alongside repeats.</p>
              <div className="divide-y divide-slate-800/70">
                {topTracks.map((t) => (
                  <div key={`${t.artist}_${t.track}`} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-100 truncate">
                        <span className="font-mono text-slate-500 mr-2">#{t.rank}</span>
                        {t.track}
                        {t.mergedCount > 1 && (
                          <span className="ml-1.5 rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                            {t.mergedCount} vers.
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {t.artist} {t.album ? `· ${t.album}` : ''}
                      </div>
                    </div>
                    <div
                      className="text-right font-mono text-[11px] shrink-0"
                      title={`${formatPlays(t.plays)} full plays${t.rawPlays ? ` (${t.rawPlays} Spotify rows)` : ''} · ${t.avgMin} min track`}
                    >
                      <div className="text-[#5EEAD4]">{t.hours}h</div>
                      <div className="text-[10px] text-slate-500">
                        {formatPlays(t.plays)}× · {t.avgMin}m
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <h2 className="text-sm font-semibold text-white mb-1">
                  Top 25 Albums ({activeYear === 'all' ? 'All Time' : activeYear})
                </h2>
                <p className="text-xs text-slate-400 mb-4">Your most-listened full records &amp; concept albums.</p>
                <div className="divide-y divide-slate-800/70 max-h-[520px] overflow-y-auto pr-1">
                  {topAlbums.map((a, idx) => (
                    <div key={`${a.artist}_${a.album}`} className="py-2 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-100 truncate">
                          <span className="font-mono text-slate-500 mr-2">#{idx + 1}</span>
                          {a.album}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{a.artist}</div>
                      </div>
                      <div className="text-right font-mono text-[11px] shrink-0">
                        <span className="text-amber-300">{a.hours}h</span>
                        <span className="text-slate-500 ml-2">{formatPlays(a.plays)}×</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {scopedPlatforms.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                  <h2 className="text-sm font-semibold text-white mb-3">
                    Listening Platforms ({activeYear === 'all' ? 'All Time' : activeYear})
                  </h2>
                  <div className="space-y-2">
                    {scopedPlatforms.map((p) => (
                      <div key={p.name} className="flex items-center gap-3 text-xs">
                        <span className="w-24 text-slate-300">{p.name}</span>
                        <div className="flex-1 h-2 rounded-full bg-slate-950 overflow-hidden">
                          <div className="h-full bg-emerald-400/80" style={{ width: `${p.pct}%` }} />
                        </div>
                        <span className="w-20 text-right font-mono text-slate-300">
                          {p.pct}% ({p.hours}h)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: FULL SEARCHABLE LIBRARY EXPLORER */}
        {activeTab === 'explorer' && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={explorerQuery}
                onChange={(e) => setExplorerQuery(e.target.value)}
                placeholder={`Search any artist, song, or album (${activeYear === 'all' ? 'All Time' : activeYear})...`}
                className="flex-1 min-w-[240px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-[#5EEAD4] focus:outline-none"
              />
              <div className="flex items-center gap-1.5 text-xs">
                {[
                  { id: 'hours', label: 'Most Hours' },
                  { id: 'plays', label: 'Most Plays' },
                  { id: 'length', label: 'Longest Epics' },
                  { id: 'skips', label: 'Most Skipped' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setExplorerSort(s.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      explorerSort === s.id
                        ? 'bg-[#5EEAD4] text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-800/70 max-h-[540px] overflow-y-auto text-xs">
              {explorerResults.map((t) => (
                <div key={`${t.artist}___${t.track}`} className="py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-100 truncate">{t.track}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {t.artist} {t.album ? `· ${t.album}` : ''}
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-4 font-mono text-[11px] shrink-0"
                    title={`${formatPlays(t.plays)} full plays${t.rawPlays ? ` (${t.rawPlays} Spotify rows)` : ''}`}
                  >
                    <span className="text-[#5EEAD4]">
                      {((t.totalMs || t.ms * t.plays) / 3600000).toFixed(1)}h
                    </span>
                    <span className="text-slate-400">{formatPlays(t.plays)}×</span>
                    <span className="text-amber-300 w-12 text-right">
                      {((t.durationMs || t.ms) / 60000).toFixed(1)}m
                    </span>
                    <span className="text-rose-400/80 w-14 text-right">{t.skips || 0} skip</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: PLAYLIST STAGING + 1-CLICK SPOTIFY EXPORT */}
        {activeTab === 'staging' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-white">
                  Rule-Based Playlist Staging ({activeYear === 'all' ? 'All Time' : activeYear})
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                  <input
                    type="text"
                    value={stageQuery}
                    onChange={(e) => setStageQuery(e.target.value)}
                    placeholder="Filter artist/track..."
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <span>Min Length:</span>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    step="1"
                    value={minMinutes}
                    onChange={(e) => setMinMinutes(Number(e.target.value))}
                    className="accent-[#5EEAD4]"
                  />
                  <span className="font-mono text-[#5EEAD4] w-9">{minMinutes}m+</span>
                </div>
              </div>
              <div className="divide-y divide-slate-800/80 max-h-96 overflow-y-auto">
                {stagingCandidates.map((t) => {
                  const key = `${t.artist} - ${t.track}`;
                  const isStaged = stagedTracks.includes(key);
                  return (
                    <div key={key} className="py-2 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="text-slate-100 font-medium truncate">{t.track}</div>
                        <div className="text-slate-400 truncate">
                          {t.artist} · {((t.durationMs || t.ms) / 60000).toFixed(1)} min · {formatPlays(t.plays)} plays
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleStageTrack(t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                          isStaged
                            ? 'bg-[#5EEAD4]/20 text-[#5EEAD4] border border-[#5EEAD4]/40'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {isStaged ? 'Staged' : '+ Stage'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-white">Staged Queue ({stagedTracks.length})</h2>
                <input
                  type="text"
                  value={playlistTitle}
                  onChange={(e) => setPlaylistTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  placeholder="Playlist title..."
                />
                {stagedTracks.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No tracks staged yet.</p>
                ) : (
                  <ul className="space-y-1 text-xs text-slate-300 max-h-56 overflow-y-auto">
                    {stagedTracks.map((item) => (
                      <li key={item} className="truncate">
                        • {item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="space-y-2">
                {exportStatus && <p className="text-[11px] text-teal-300">{exportStatus}</p>}
                <button
                  type="button"
                  disabled={!auth || stagedTracks.length === 0}
                  onClick={handleExportPlaylist}
                  className="w-full py-2.5 rounded-xl bg-[#5EEAD4] text-slate-950 text-xs font-bold hover:bg-teal-300 disabled:opacity-40 cursor-pointer"
                >
                  {auth ? 'Export Private Playlist to Spotify' : 'Connect Spotify PKCE to Export'}
                </button>
                {stagedTracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setStagedTracks([])}
                    className="w-full py-2 rounded-xl border border-slate-700 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    Clear Queue
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: 24/7 HANDS-OFF AUTO-LOG (LAST.FM) + DIRECT SPOTIFY PKCE */}
        {activeTab === 'live' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* CARD A: 24/7 HANDS-OFF LISTENBRAINZ AUTO-LOG (100% FREE, ZERO API KEY!) */}
              <div className="rounded-2xl border border-emerald-400/35 bg-slate-900/75 p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Recommended · 100% Free &amp; Open-Source · No API Key Needed
                    </div>
                    <h2 className="text-sm font-semibold text-white mt-0.5">
                      24/7 Hands-Off Auto-Log (ListenBrainz Bridge)
                    </h2>
                  </div>
                  {lbUser && (
                    <span className="rounded-full bg-emerald-400/15 border border-emerald-400/35 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      Active
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  <strong>ListenBrainz</strong> (free non-profit by MusicBrainz) connects directly to Spotify in 1 click
                  and silently logs <strong>every single song 24/7</strong> with <strong>no 50-track limit</strong>,{' '}
                  <strong>no Pro subscription</strong>, and <strong>no API key</strong>. Opening Spotify Lab automatically
                  pulls every missing play since your <code>.zip</code> ended and merges it into your Year-Filterable timeline.
                </p>

                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 text-[11px] text-slate-300 space-y-1.5">
                  <div className="font-semibold text-emerald-300">One-time 1-minute setup:</div>
                  <div>
                    1. Create a free account at{' '}
                    <a
                      href="https://listenbrainz.org/login/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-300 underline"
                    >
                      listenbrainz.org/login
                    </a>{' '}
                    (uses a free MusicBrainz account).
                  </div>
                  <div>
                    2. Open{' '}
                    <a
                      href="https://listenbrainz.org/settings/music-services/details/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-300 underline"
                    >
                      listenbrainz.org/settings/music-services/details
                    </a>{' '}
                    and click <strong>Connect to Spotify</strong> (toggle &quot;Record listens&quot;).
                  </div>
                  <div>
                    3. Type your <strong>ListenBrainz Username</strong> below and hit Connect — that&apos;s it!
                  </div>
                </div>

                <form onSubmit={handleConnectLb} className="space-y-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                      ListenBrainz Username
                    </label>
                    <input
                      type="text"
                      value={lbUserInput}
                      onChange={(e) => setLbUserInput(e.target.value)}
                      placeholder="Your exact ListenBrainz username..."
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-emerald-400 focus:outline-none"
                    />
                  </div>

                  {lbStatus && (
                    <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
                      {lbStatus}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={syncingLb || !lbUserInput.trim()}
                      className="px-4 py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold hover:bg-emerald-300 disabled:opacity-40 cursor-pointer"
                    >
                      {syncingLb
                        ? 'Syncing 24/7 Log...'
                        : lbUser
                          ? '↻ Save & Sync 24/7 Log Now'
                          : 'Connect & Sync 24/7 Log →'}
                    </button>
                    {lbUser && (
                      <button
                        type="button"
                        onClick={handleDisconnectLb}
                        className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs text-slate-300 hover:text-rose-300 cursor-pointer"
                      >
                        Disconnect
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {/* CARD B: OPTIONAL DIRECT SPOTIFY PKCE OAUTH 2.0 (FOR PLAYLIST EXPORT) */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-4">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Optional · Direct Spotify API
                  </div>
                  <h2 className="text-sm font-semibold text-white mt-0.5">
                    Direct Spotify Connection (Playlist Export &amp; Last 50 Plays)
                  </h2>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Optional browser-only Spotify OAuth 2.0 connection. Useful if you want{' '}
                  <strong>1-click Private Playlist Export</strong> from the Playlist Staging tab or direct live playback
                  detection from Spotify&apos;s API.
                </p>

                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-[11px] text-slate-300 space-y-1.5">
                  <div className="font-semibold text-[#5EEAD4]">Optional Spotify App Setup:</div>
                  <div>
                    1. Open{' '}
                    <a
                      href="https://developer.spotify.com/dashboard"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#5EEAD4] underline"
                    >
                      developer.spotify.com/dashboard
                    </a>{' '}
                    and click <strong>Create App</strong>.
                  </div>
                  <div>
                    2. Set <strong>Redirect URI</strong> to:{' '}
                    <code className="text-amber-300">{getSpotifyRedirectUri()}</code>
                  </div>
                  <div>
                    3. Check <strong>Web API</strong>, save, and paste your <strong>Client ID</strong> below.
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                    Spotify Client ID
                  </label>
                  <input
                    type="text"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    placeholder="Paste Client ID from Spotify Developer Dashboard..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#5EEAD4] focus:outline-none"
                  />
                </div>

                {liveStatus && (
                  <div className="rounded-xl border border-teal-400/25 bg-teal-500/10 px-3.5 py-2 text-xs text-teal-200">
                    {liveStatus}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {!auth ? (
                    <button
                      type="button"
                      disabled={!clientId.trim()}
                      onClick={() => startSpotifyPkceLogin(clientId)}
                      className="px-4 py-2.5 rounded-xl bg-[#5EEAD4] text-slate-950 text-xs font-bold hover:bg-teal-300 disabled:opacity-40 cursor-pointer"
                    >
                      Connect Spotify Account →
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={syncingLive}
                        onClick={runLiveSync}
                        className="px-4 py-2.5 rounded-xl bg-[#5EEAD4] text-slate-950 text-xs font-bold hover:bg-teal-300 disabled:opacity-40 cursor-pointer"
                      >
                        {syncingLive ? 'Syncing...' : '↻ Sync Recent 50 Plays'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          clearSpotifyAuth();
                          setAuth(null);
                          setProfile(null);
                          setNowPlaying(null);
                          setRecentItems([]);
                          setLiveStatus('Disconnected Spotify session.');
                        }}
                        className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs text-slate-300 hover:text-rose-300 cursor-pointer"
                      >
                        Disconnect
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Unified Recently Synced Live Feed */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
              <h2 className="text-sm font-semibold text-white">
                Recently Synced Live Plays ({unifiedFeed.length})
              </h2>
              {unifiedFeed.length === 0 ? (
                <p className="text-xs text-slate-500 italic">
                  Connect your 24/7 ListenBrainz Auto-Log above (or Direct Spotify) to see your live listening stream
                  and auto-merge every new play into your permanent timeline.
                </p>
              ) : (
                <div className="divide-y divide-slate-800/80 max-h-[380px] overflow-y-auto text-xs">
                  {unifiedFeed.map((it) => (
                    <div key={it.key} className="py-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-100 truncate">{it.track}</div>
                        <div className="text-[11px] text-slate-400 truncate">{it.artist}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="rounded px-1.5 py-0.5 text-[9px] font-mono bg-slate-800 text-slate-400">
                          {it.source}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {new Date(it.playedAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
