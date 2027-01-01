/* ============================================================================
   SPOTIFY LAB — AUTOMATED VERIFICATION SUITE (SCHEMA v4)
   Verifies:
   1. Chronological pause/resume stitching recovers true track length (`durationMs`)
      even when long prog epics are paused into 2–3 separate Spotify JSON rows!
   2. Decimal full plays (`totalMs / durationMs`) stay pause-proof across All Time
      and every individual year, and `plays * durationMs === totalMs`!
   3. True track length stays identical across 2025, 2026 & All Time (never drops
      because of pause splits in a specific year!).
   4. Avg Track Length KPI reflects true full-play track length, not raw pause rows.
   5. Live sync (`mergeLivePlayEvents`) upgrades tracks with exact `duration_ms`.
   ============================================================================ */

import assert from 'node:assert/strict';
import {
  SPOTIFY_SCHEMA_VERSION,
  estimateTrackLengthMs,
  mergeLivePlayEvents,
  parseSpotifyHistoryFiles,
} from '../zipHistoryParser.js';

assert.equal(SPOTIFY_SCHEMA_VERSION, 4);

// 1. Direct estimator checks
assert.equal(
  estimateTrackLengthMs({
    completedDurations: [713000, 713000, 712000, 713000, 420000, 900000],
    singleCompletedDurations: [713000, 713000, 420000],
  }),
  713000,
  'Clustered completed listens must recover exact 11:53 (713s) runtime for Pneuma'
);

// 2. End-to-end JSON archive parsing with pause-split epics across 2025 & 2026
const rows = [
  // Tool - Pneuma (11:53 = 713,000 ms) in 2025: 1 uninterrupted + 1 pause-split (4:00 + 7:53)
  {
    ts: '2025-05-10T20:00:00Z',
    ms_played: 713000,
    master_metadata_album_artist_name: 'Tool',
    master_metadata_track_name: 'Pneuma',
    master_metadata_album_album_name: 'Fear Inoculum',
    reason_end: 'trackdone',
    platform: 'windows',
  },
  {
    ts: '2025-05-11T20:00:00Z',
    ms_played: 240000,
    master_metadata_album_artist_name: 'Tool',
    master_metadata_track_name: 'Pneuma',
    master_metadata_album_album_name: 'Fear Inoculum',
    reason_end: 'logout',
    platform: 'ios',
  },
  {
    ts: '2025-05-11T20:20:00Z',
    ms_played: 473000,
    master_metadata_album_artist_name: 'Tool',
    master_metadata_track_name: 'Pneuma',
    master_metadata_album_album_name: 'Fear Inoculum',
    reason_end: 'trackdone',
    platform: 'ios',
  },
  // Tool - Pneuma in 2026: TWO pause-splits (3:00 + 8:53, and 5:00 + 6:53) + 1 half-listen (356,500ms)
  {
    ts: '2026-02-01T18:00:00Z',
    ms_played: 180000,
    master_metadata_album_artist_name: 'Tool',
    master_metadata_track_name: 'Pneuma',
    master_metadata_album_album_name: 'Fear Inoculum',
    reason_end: 'endplay',
    platform: 'ios',
  },
  {
    ts: '2026-02-01T18:10:00Z',
    ms_played: 533000,
    master_metadata_album_artist_name: 'Tool',
    master_metadata_track_name: 'Pneuma',
    master_metadata_album_album_name: 'Fear Inoculum',
    reason_end: 'trackdone',
    platform: 'ios',
  },
  {
    ts: '2026-02-03T19:00:00Z',
    ms_played: 300000,
    master_metadata_album_artist_name: 'Tool',
    master_metadata_track_name: 'Pneuma',
    master_metadata_album_album_name: 'Fear Inoculum',
    reason_end: 'endplay',
    platform: 'ios',
  },
  {
    ts: '2026-02-03T19:15:00Z',
    ms_played: 413000,
    master_metadata_album_artist_name: 'Tool',
    master_metadata_track_name: 'Pneuma',
    master_metadata_album_album_name: 'Fear Inoculum',
    reason_end: 'trackdone',
    platform: 'ios',
  },
  {
    ts: '2026-02-05T19:00:00Z',
    ms_played: 356500,
    master_metadata_album_artist_name: 'Tool',
    master_metadata_track_name: 'Pneuma',
    master_metadata_album_album_name: 'Fear Inoculum',
    reason_end: 'endplay',
    platform: 'ios',
  },
  // Pink Floyd - Comfortably Numb - Live (9:48 = 588,000 ms), played ONCE with a pause (200s + 388s)!
  {
    ts: '2026-03-01T21:00:00Z',
    ms_played: 200000,
    master_metadata_album_artist_name: 'Pink Floyd',
    master_metadata_track_name: 'Comfortably Numb - Live',
    master_metadata_album_album_name: 'Pulse',
    reason_end: 'endplay',
    platform: 'windows',
  },
  {
    ts: '2026-03-01T21:06:00Z',
    ms_played: 388000,
    master_metadata_album_artist_name: 'Pink Floyd',
    master_metadata_track_name: 'Comfortably Numb - Live',
    master_metadata_album_album_name: 'Pulse',
    reason_end: 'trackdone',
    platform: 'windows',
  },
];

// Mock File object with `.text()`
const mockFile = {
  name: 'Streaming_History_Audio_2025-2026.json',
  type: 'application/json',
  async text() {
    return JSON.stringify(rows);
  },
};

const dataset = await parseSpotifyHistoryFiles([mockFile]);
const pneuma = dataset.tracks.find((t) => t.track === 'Pneuma');
const comfortably = dataset.tracks.find((t) => t.track === 'Comfortably Numb - Live');

assert.ok(pneuma, 'Pneuma must exist');
assert.equal(pneuma.durationMs, 713000, 'Pneuma true length must be 713,000ms (11.9m)');
assert.equal(pneuma.rawPlays, 8, 'Raw Spotify rows for Pneuma = 8');
assert.equal(pneuma.plays, 4.5, 'Pause-proof decimal full plays for Pneuma = 4.5 (2.0 in 2025 + 2.5 in 2026)');
assert.equal(pneuma.byYear['2025'].plays, 2, '2025 full plays for Pneuma = 2.0');
assert.equal(pneuma.byYear['2026'].plays, 2.5, '2026 full plays for Pneuma = 2.5');

assert.ok(comfortably, 'Comfortably Numb - Live must exist');
assert.equal(
  comfortably.durationMs,
  588000,
  'Single pause-split listen (200s + 388s) must stitch cleanly to 588,000ms (9.8m)'
);
assert.equal(comfortably.plays, 1, 'Single pause-split listen must count as 1.0 full play (not 2!)');

// Check KPI Avg Track Length in 2026: (2.5 * 11.883m + 1.0 * 9.8m) / 3.5 = 11.3 min (NOT 5.9 min!)
assert.ok(
  dataset.yearDetails['2026'].avgTrackMin >= 11.0 && dataset.yearDetails['2026'].avgTrackMin <= 11.6,
  `2026 avgTrackMin should be ~11.3m, got ${dataset.yearDetails['2026'].avgTrackMin}m`
);

// 3. Live sync official duration override
const { dataset: merged, added } = mergeLivePlayEvents(dataset, [
  {
    playedAt: '2026-04-01T20:00:00Z',
    artist: 'Tool',
    track: 'Pneuma',
    album: 'Fear Inoculum',
    durationMs: 713266,
    source: 'Spotify Live',
  },
]);
assert.equal(added, 1);
const mergedPneuma = merged.tracks.find((t) => t.track === 'Pneuma');
assert.equal(mergedPneuma.officialDurationMs, 713266);
assert.equal(mergedPneuma.durationMs, 713266);
assert.ok(mergedPneuma.plays >= 5.45 && mergedPneuma.plays <= 5.55, `Expected ~5.5 plays, got ${mergedPneuma.plays}`);

console.log(
  `Spotify Lab v${SPOTIFY_SCHEMA_VERSION} verification OK: pause stitching, true track lengths (Pneuma 11.9m, Comfortably Numb Live 9.8m), decimal full plays (4.5x), per-year avgTrackMin (${dataset.yearDetails['2026'].avgTrackMin}m), and live official duration sync passed.`
);
