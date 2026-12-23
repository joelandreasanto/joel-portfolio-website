/* ============================================================================
   SPOTIFY LAB — SUPERCHARGED DURATION-WEIGHTED ANALYTICS + LIVE PKCE SYNC
   - Native `.zip` / `.json` drag-and-drop & file picker (100% browser-local)
   - 5 Deep Views:
     1. Overview & Artists (Top 25 duration-weighted artists vs. play-count rank,
        interactive clickable Artist Deep-Dive drawer with yearly arc & top tracks,
        Listening by Year + Discovery count, Day-of-Week rhythm, Epic Index & 24h Clock)
     2. Top Tracks & Albums (Top 25 Songs + Top 25 Concept Albums + Peak Day + Platforms)
     3. Library Explorer (live instant search & sort across all ~15,000 tracks!)
     4. Playlist Staging (filter, stage, and 1-click Export to Spotify when connected!)
     5. Live Spotify Sync (real browser PKCE OAuth 2.0: Now Playing + auto-merge
        Recently Played 50 tracks directly into IndexedDB without duplicates!)
   ============================================================================ */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

export default function SpotifyLabView({ onBackToHub, onLock }) {
  const [dataset, setDataset] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'tracks' | 'explorer' | 'staging' | 'live'
  const [selectedArtist, setSelectedArtist] = useState('');

  // Explorer & Staging filters
  const [explorerQuery, setExplorerQuery] = useState('');
  const [explorerSort, setExplorerSort] = useState('hours'); // 'hours' | 'plays' | 'length' | 'skips'
  const [minMinutes, setMinMinutes] = useState(6);
  const [stageQuery, setStageQuery] = useState('');
  const [stagedTracks, setStagedTracks] = useState([]);
  const [playlistTitle, setPlaylistTitle] = useState('Spotify Lab Epics');
  const [exportStatus, setExportStatus] = useState('');

  // Live PKCE OAuth state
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

  const streams = dataset?.tracks || DEMO_SPOTIFY_STREAMS;
  const isDemo = !dataset;
  const needsRescanForV2 = Boolean(dataset && (dataset.schemaVersion || 1) < SPOTIFY_SCHEMA_VERSION);

  // Sync live Spotify profile, Now Playing & Recently Played into IndexedDB!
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
          await saveCachedSpotifyHistory(merged);
          setLiveStatus(`Connected as ${me.display_name}! Merged ${added} brand-new play(s) into your IndexedDB history.`);
        } else {
          setLiveStatus(`Connected as ${me.display_name}! Checked last ${recent.length} plays — your history is completely up to date.`);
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

  // Load cached IndexedDB dataset + complete PKCE callback if returning from Spotify!
  useEffect(() => {
    let active = true;
    (async () => {
      const cached = await loadCachedSpotifyHistory();
      if (active && cached?.tracks?.length) {
        setDataset(cached);
        if (cached.meta) {
          setUploadStatus(
            `Restored ${cached.meta.totalEvents.toLocaleString()} streams (${cached.meta.totalHours.toLocaleString()}h · ${cached.meta.yearRange}) from local IndexedDB.`
          );
        }
      }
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

  // Automatically pull live Now Playing & Recently Played when authenticated
  useEffect(() => {
    if (!auth?.accessToken) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (active) runLiveSync();
    });
    return () => {
      active = false;
    };
  }, [auth?.accessToken, runLiveSync]);

  const ingestFiles = useCallback(async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setIsParsing(true);
    setUploadStatus('Reading Spotify archive locally in your browser...');
    try {
      const parsed = await parseSpotifyHistoryFiles(files, (msg) => setUploadStatus(msg));
      setDataset(parsed);
      await saveCachedSpotifyHistory(parsed);
      setUploadStatus(
        `Loaded ${parsed.meta.totalEvents.toLocaleString()} streams (${parsed.meta.totalHours.toLocaleString()}h across ${parsed.meta.uniqueTracks.toLocaleString()} unique tracks, ${parsed.meta.yearRange}) from ${parsed.meta.filesParsed} JSON file(s). Saved privately in IndexedDB.`
      );
    } catch (err) {
      setUploadStatus(err?.message || 'Could not read Spotify archive.');
    } finally {
      setIsParsing(false);
    }
  }, []);

  const handleFileUpload = async (e) => {
    await ingestFiles(e.target.files);
    e.target.value = '';
  };

  const handleClearSaved = async () => {
    await clearCachedSpotifyHistory();
    setDataset(null);
    setSelectedArtist('');
    setUploadStatus('Cleared local IndexedDB cache and returned to Demo Dataset.');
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

  // Selected Artist Deep-Dive data
  const artistDeepDive = useMemo(() => {
    if (!selectedArtist) return null;
    const tracks = streams
      .filter((s) => s.artist === selectedArtist)
      .sort((a, b) => (b.totalMs || b.ms * b.plays) - (a.totalMs || a.ms * a.plays))
      .slice(0, 12);
    const arc = dataset?.artistArcs?.[selectedArtist] || null;
    return { artist: selectedArtist, tracks, arc };
  }, [selectedArtist, streams, dataset]);

  // Top 25 Songs (Hours vs Plays)
  const topTracks = useMemo(() => {
    return [...streams]
      .sort((a, b) => (b.totalMs || b.ms * b.plays) - (a.totalMs || a.ms * a.plays))
      .slice(0, 25)
      .map((s, idx) => ({
        ...s,
        rank: idx + 1,
        hours: +((s.totalMs || s.ms * s.plays) / 3600000).toFixed(1),
        avgMin: +(s.ms / 60000).toFixed(1),
      }));
  }, [streams]);

  // Top 25 Concept Albums (from v2 parser or computed on the fly)
  const topAlbums = useMemo(() => {
    if (dataset?.albums?.length) return dataset.albums.slice(0, 25);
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
      .map((a) => ({ artist: a.artist, album: a.album, hours: +(a.totalMs / 3600000).toFixed(1), plays: a.plays }));
  }, [dataset, streams]);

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

  // 24h Clock
  const hourlyClock = useMemo(() => {
    const hrs = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      hours: dataset?.hourlyMs ? dataset.hourlyMs[h] / 3600000 : 0,
    }));
    if (!dataset?.hourlyMs) {
      streams.forEach((s) => {
        const h = Math.max(0, Math.min(23, s.hour ?? 18));
        hrs[h].hours += (s.totalMs || s.ms * s.plays) / 3600000;
      });
    }
    const maxH = Math.max(0.1, ...hrs.map((x) => x.hours));
    return hrs.map((x) => ({ ...x, pct: Math.round((x.hours / maxH) * 100) }));
  }, [streams, dataset]);

  // Day-of-Week Rhythm
  const weekdayBars = useMemo(() => {
    const arr = dataset?.weekdayMs || [1, 1, 1, 1, 1.3, 1.6, 1.4];
    const hrs = arr.map((ms, idx) => ({
      label: WEEKDAYS[idx],
      hours: dataset?.weekdayMs ? +(ms / 3600000).toFixed(1) : +ms.toFixed(1),
    }));
    const maxH = Math.max(0.1, ...hrs.map((x) => x.hours));
    return hrs.map((x) => ({ ...x, pct: Math.round((x.hours / maxH) * 100) }));
  }, [dataset]);

  // Full Library Explorer (Search + Sort across all ~15,000 tracks!)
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

  const meta = dataset?.meta || null;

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
            <h1 className="text-lg font-semibold tracking-tight text-slate-100 flex items-center gap-2">
              <span className="text-[#5EEAD4]">♪</span>
              <span>Spotify Lab</span>
              {profile && (
                <span className="rounded-full bg-emerald-400/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  Live: {profile.display_name}
                </span>
              )}
            </h1>
            <p className="text-[11px] text-slate-400">
              {isDemo
                ? 'Demo Dataset — Drag & drop your Spotify .zip anywhere on this page'
                : `Extended Streaming History (${meta?.yearRange || 'Custom'}${meta?.liveSyncedCount ? ` + ${meta.liveSyncedCount} live plays` : ''} · 100% Local)`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-6 space-y-6">
        {uploadStatus && (
          <div className="px-4 py-2.5 rounded-xl bg-teal-500/10 border border-teal-400/25 text-xs text-teal-200">
            {uploadStatus}
          </div>
        )}

        {needsRescanForV2 && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>New Deep Analytics Unlocked!</strong> Re-drop your Spotify <code>.zip</code> once to populate Top Albums, Artist Yearly Arcs, Listening Streaks, Peak Day &amp; Platform Breakdown.
            </span>
          </div>
        )}

        {/* Live Now Playing Strip when connected via PKCE! */}
        {nowPlaying?.item && (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {nowPlaying.item.album?.images?.[2]?.url && (
                <img
                  src={nowPlaying.item.album.images[2].url}
                  alt=""
                  className="w-10 h-10 rounded-lg object-cover"
                />
              )}
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  {nowPlaying.is_playing ? '● Now Playing Live on Spotify' : '❚❚ Paused on Spotify'}
                </div>
                <div className="text-sm font-semibold text-white truncate">
                  {nowPlaying.item.name} —{' '}
                  <span className="text-slate-300">
                    {nowPlaying.item.artists?.map((a) => a.name).join(', ')}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={syncingLive}
              onClick={runLiveSync}
              className="rounded-xl bg-emerald-400/20 border border-emerald-400/40 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-400/30 cursor-pointer"
            >
              {syncingLive ? 'Syncing...' : '↻ Sync Recent Plays'}
            </button>
          </div>
        )}

        {/* Rich KPI Strip */}
        {meta && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Total Listening</div>
              <div className="text-lg font-semibold font-mono text-[#5EEAD4]">
                {meta.totalHours.toLocaleString()}h
              </div>
              <div className="text-[10px] text-slate-500">{meta.yearRange}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Completed Streams</div>
              <div className="text-lg font-semibold font-mono text-white">
                {meta.totalEvents.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500">
                {meta.completionRate ? `${meta.completionRate}% finished` : `${meta.totalSkips.toLocaleString()} skips`}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Unique Artists</div>
              <div className="text-lg font-semibold font-mono text-white">
                {meta.uniqueArtists.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500">{meta.uniqueTracks.toLocaleString()} tracks</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Avg Track Length</div>
              <div className="text-lg font-semibold font-mono text-amber-300">
                {meta.avgTrackMin || '—'} min
              </div>
              <div className="text-[10px] text-slate-500">
                {typeof meta.shuffleRate === 'number' ? `${meta.shuffleRate}% shuffle` : 'Duration weighted'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Longest Streak</div>
              <div className="text-lg font-semibold font-mono text-sky-300">
                {meta.longestStreak ? `${meta.longestStreak}d` : '—'}
              </div>
              <div className="text-[10px] text-slate-500">
                {meta.activeDays ? `${meta.activeDays.toLocaleString()} active days` : 'Re-drop .zip'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/65 px-3.5 py-3">
              <div className="text-[10px] text-slate-400">Biggest Day Ever</div>
              <div className="text-lg font-semibold font-mono text-rose-300">
                {meta.peakDay ? `${meta.peakDay.hours}h` : '—'}
              </div>
              <div className="text-[10px] text-slate-500">{meta.peakDay?.date || 'Re-drop .zip'}</div>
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
            { id: 'live', label: auth ? '● Live Spotify Sync' : 'Connect Live Spotify' },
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
                <div className="mb-4">
                  <h2 className="text-sm font-semibold text-slate-100">
                    Duration-Weighted Top 25 Artists (Click any artist to inspect!)
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Green rank delta = artists undervalued by Spotify&apos;s play-count ranking due to longer songs.
                  </p>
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
                            <span className="text-slate-500">{a.plays} plays</span>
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
                        Artist Deep-Dive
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
                          return artistDeepDive.arc.years.map((y) => (
                            <div key={y.year} className="flex-1 flex flex-col items-center gap-1">
                              <div
                                className="w-full rounded-t bg-sky-400/80"
                                style={{ height: `${Math.max(8, Math.round((y.hours / maxY) * 60))}px` }}
                                title={`${y.year}: ${y.hours}h`}
                              />
                              <span className="text-[9px] font-mono text-slate-500">{String(y.year).slice(2)}</span>
                            </div>
                          ));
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
                          {((t.totalMs || t.ms * t.plays) / 3600000).toFixed(1)}h · {t.plays}×
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Yearly + Discovery, Day of Week, Epic Index & 24h Clock */}
            <div className="space-y-5">
              {dataset?.yearly?.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                  <h2 className="text-sm font-semibold text-slate-100 mb-1">Yearly Hours &amp; Discovery</h2>
                  <p className="text-xs text-slate-400 mb-3">Hours listened + brand-new artists discovered each year.</p>
                  <div className="space-y-2">
                    {(() => {
                      const maxY = Math.max(0.1, ...dataset.yearly.map((y) => y.hours));
                      return dataset.yearly.map((y) => (
                        <div key={y.year} className="flex items-center gap-2 text-xs">
                          <span className="w-9 font-mono text-slate-400">{y.year}</span>
                          <div className="flex-1 h-2.5 rounded-full bg-slate-950 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-sky-400/85"
                              style={{ width: `${Math.round((y.hours / maxY) * 100)}%` }}
                            />
                          </div>
                          <span className="w-12 text-right font-mono text-slate-200">{y.hours}h</span>
                          {typeof y.newArtists === 'number' && (
                            <span className="w-12 text-right font-mono text-[10px] text-emerald-400">
                              +{y.newArtists}
                            </span>
                          )}
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <h2 className="text-sm font-semibold text-slate-100 mb-1">Day-of-Week Rhythm</h2>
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
                <h2 className="text-sm font-semibold text-slate-100 mb-1">24h Listening Clock</h2>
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
              <h2 className="text-sm font-semibold text-white mb-1">Top 25 Songs (by Total Hours)</h2>
              <p className="text-xs text-slate-400 mb-4">True time invested — long epics shine alongside repeats.</p>
              <div className="divide-y divide-slate-800/70">
                {topTracks.map((t) => (
                  <div key={`${t.artist}_${t.track}`} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-100 truncate">
                        <span className="font-mono text-slate-500 mr-2">#{t.rank}</span>
                        {t.track}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {t.artist} {t.album ? `· ${t.album}` : ''}
                      </div>
                    </div>
                    <div className="text-right font-mono text-[11px] shrink-0">
                      <div className="text-[#5EEAD4]">{t.hours}h</div>
                      <div className="text-[10px] text-slate-500">
                        {t.plays}× · {t.avgMin}m
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <h2 className="text-sm font-semibold text-white mb-1">Top 25 Albums (by Listening Hours)</h2>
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
                        <span className="text-slate-500 ml-2">{a.plays}×</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {dataset?.platforms?.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                  <h2 className="text-sm font-semibold text-white mb-3">Listening Platforms</h2>
                  <div className="space-y-2">
                    {dataset.platforms.map((p) => (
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
                placeholder="Search any artist, song, or album across your entire library..."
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
                  <div className="flex items-center gap-4 font-mono text-[11px] shrink-0">
                    <span className="text-[#5EEAD4]">
                      {((t.totalMs || t.ms * t.plays) / 3600000).toFixed(1)}h
                    </span>
                    <span className="text-slate-400">{t.plays}×</span>
                    <span className="text-amber-300 w-12 text-right">{(t.ms / 60000).toFixed(1)}m</span>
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
                <h2 className="text-sm font-semibold text-white">Rule-Based Playlist Staging</h2>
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
                          {t.artist} · {(t.ms / 60000).toFixed(1)} min · {t.plays} plays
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
                  {auth ? 'Export Private Playlist to Spotify' : 'Connect Live Spotify to Export'}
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

        {/* TAB 5: REAL WORKING LIVE SPOTIFY PKCE OAUTH 2.0 CONNECTOR */}
        {activeTab === 'live' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-4">
              <h2 className="text-sm font-semibold text-white">
                Live Spotify Connection (Browser PKCE OAuth 2.0 — Zero Backend)
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Connect your real Spotify account to show <strong>Now Playing</strong> live, pull your{' '}
                <strong>last 50 played tracks</strong>, and automatically merge every new listen into your local
                IndexedDB history (deduplicated by timestamp!).
              </p>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-[11px] text-slate-300 space-y-1.5">
                <div className="font-semibold text-[#5EEAD4]">One-time 2-minute setup:</div>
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
                <div>3. Check <strong>Web API</strong>, save, and paste your <strong>Client ID</strong> below (stays only in your browser).</div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                  Spotify Client ID
                </label>
                <input
                  type="text"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  placeholder="Paste Client ID from Spotify Developer Dashboard..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#5EEAD4] focus:outline-none"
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
                    Connect Live Spotify Account →
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={syncingLive}
                      onClick={runLiveSync}
                      className="px-4 py-2.5 rounded-xl bg-[#5EEAD4] text-slate-950 text-xs font-bold hover:bg-teal-300 disabled:opacity-40 cursor-pointer"
                    >
                      {syncingLive ? 'Syncing...' : '↻ Sync Recent 50 Plays Now'}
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

              <p className="text-[11px] text-slate-500 leading-relaxed">
                <strong>Note on 24/7 background recording:</strong> Spotify&apos;s API exposes your last 50 played
                tracks at a time. Opening Spotify Lab once every ~1–2 days captures everything automatically! If you
                later want 100% hands-off 24/7 recording while your browser is closed, we can wire a tiny free Vercel
                Cron job or Last.fm scrobble bridge.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-6 space-y-3">
              <h2 className="text-sm font-semibold text-white">
                Recently Played Live Feed ({recentItems.length})
              </h2>
              {recentItems.length === 0 ? (
                <p className="text-xs text-slate-500 italic">
                  Connect your Spotify account on the left to see your live listening stream and auto-merge new plays
                  into your history.
                </p>
              ) : (
                <div className="divide-y divide-slate-800/80 max-h-[420px] overflow-y-auto text-xs">
                  {recentItems.map((it) => (
                    <div key={it.played_at} className="py-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-100 truncate">{it.track?.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {it.track?.artists?.map((a) => a.name).join(', ')}
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-slate-500 shrink-0">
                        {new Date(it.played_at).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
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
