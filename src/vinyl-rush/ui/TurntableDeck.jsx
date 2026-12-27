/* ============================================================================
   VINYL RUSH — 80S NEON SPINNING TURNTABLE DECK (100% SPOILER-FREE!)
   - Displays a glowing spinning vinyl record with animated neon equalizer bars
   - NEVER displays track title, artist, album art, or release year during
     listening/counter phases — even for the Host!
   - Compact Guest Speaker Strip when Host plays over loudspeakers in-room,
     freeing up phone screen height for the timeline & guess controls!
   - Supports Spotify Connect speaker/device picking on mobile browsers!
   ============================================================================ */

import React from 'react';

const EQ_BARS = [0.45, 0.88, 0.62, 1.0, 0.72, 0.94, 0.55, 0.82, 0.68, 0.9, 0.5, 0.78];

export default function TurntableDeck({
  round,
  isPlayingAudio,
  audioLoading = false,
  canControlPlayback,
  audioSourceLabel,
  audioError,
  positionSec = 0,
  durationSec = 0,
  isShortPreview = false,
  decadeHint = null,
  compactGuestSpeaker = false,
  guestAudioStatus = 'offline',
  guestAudioBlocked = false,
  spotifyConnectMode = false,
  spotifyDevices = [],
  selectedSpotifyDeviceId = '',
  onSelectSpotifyDevice,
  onRefreshSpotifyDevices,
  onUnlockGuestAudio,
  onPlayToggle,
  onRestart,
  onSeekForward,
  onJumpChorus,
}) {
  const fmt = (s) => {
    const sec = Math.max(0, Math.floor(s || 0));
    const m = Math.floor(sec / 60);
    const r = sec % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  };

  // Sleek compact banner for friends' phones in Host Speaker (In-Room) mode!
  if (compactGuestSpeaker) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-fuchsia-500/35 bg-gradient-to-r from-[#170d2e]/95 via-[#0f0921]/95 to-[#0b1929]/95 px-3.5 py-2.5 shadow-[0_0_28px_rgba(236,72,153,0.16)]">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 animate-[spin_6s_linear_infinite] items-center justify-center rounded-full border-2 border-fuchsia-400/60 bg-[#090612] shadow-[0_0_18px_rgba(236,72,153,0.35)]">
            <div className="pointer-events-none absolute inset-1.5 rounded-full border border-cyan-400/25" />
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 text-[10px] font-black text-white">
              ?
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-black text-white">Mystery Track #{round}</span>
              <span className="rounded-full border border-cyan-400/40 bg-cyan-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                🔊 Host Speaker
              </span>
              {decadeHint && (
                <span className="rounded-full border border-amber-300/60 bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-black text-amber-200">
                  💡 {decadeHint}s
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Listen to the room speaker &amp; place the song on the timeline below.
            </p>
          </div>
        </div>

        {/* Active guest can optionally nudge Host's speaker (replay / skip forward) */}
        {canControlPlayback && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRestart}
              title="Ask Host speaker to restart track"
              className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:border-cyan-400/60 cursor-pointer"
            >
              ↺ 0:00
            </button>
            <button
              type="button"
              onClick={onSeekForward}
              title="Ask Host speaker to skip forward"
              className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 hover:border-cyan-400/60 cursor-pointer"
            >
              ⏩ Skip
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-fuchsia-500/35 bg-gradient-to-br from-[#140c29]/95 via-[#0c081c]/95 to-[#0b1929]/95 p-4 shadow-[0_0_50px_rgba(236,72,153,0.18)] backdrop-blur-xl sm:p-5">
      {/* Subtle 80s neon horizon glow */}
      <div
        className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full opacity-35 blur-3xl"
        style={{ background: 'radial-gradient(circle, #EC4899 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #22D3EE 0%, transparent 70%)' }}
      />

      <div className="relative flex flex-row items-center gap-3.5 sm:gap-5">
        {/* Spinning Holographic Neon Vinyl (compact on mobile, grand on desktop!) */}
        <div className="relative flex shrink-0 items-center justify-center">
          <div
            className={`relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-fuchsia-400/55 bg-[#090612] shadow-[0_0_32px_rgba(236,72,153,0.4)] transition-transform sm:h-36 sm:w-36 ${
              isPlayingAudio ? 'animate-[spin_5s_linear_infinite]' : ''
            }`}
          >
            <div className="pointer-events-none absolute inset-2.5 rounded-full border border-cyan-400/20 sm:inset-3" />
            <div className="pointer-events-none absolute inset-4 rounded-full border border-fuchsia-400/25 sm:inset-6" />
            <div className="pointer-events-none absolute hidden rounded-full border border-violet-400/20 sm:inset-9 sm:block" />
            <div
              className="pointer-events-none absolute inset-0 rounded-full opacity-40"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(34,211,238,0.45) 45deg, transparent 90deg, transparent 180deg, rgba(236,72,153,0.5) 225deg, transparent 270deg)',
              }}
            />
            <div className="relative flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-amber-300/70 bg-gradient-to-br from-fuchsia-600 via-purple-700 to-cyan-600 text-center shadow-inner sm:h-16 sm:w-16">
              <span className="font-mono text-[7px] font-black uppercase tracking-widest text-amber-200 sm:text-[9px]">
                #{round}
              </span>
              <span className="text-sm font-black leading-none text-white sm:text-lg">?</span>
              <div className="absolute h-2 w-2 rounded-full border border-slate-400 bg-[#090612] sm:h-2.5 sm:w-2.5" />
            </div>
          </div>

          {/* Tonearm */}
          <div
            className={`pointer-events-none absolute -right-1.5 top-1.5 h-16 w-1 origin-top rounded-full bg-gradient-to-b from-slate-200 to-amber-300 shadow transition-transform duration-500 sm:-right-2 sm:top-2 sm:h-24 sm:w-1.5 ${
              isPlayingAudio ? 'rotate-[22deg]' : 'rotate-[4deg]'
            }`}
          >
            <div className="absolute -left-1 -top-1 h-3 w-3 rounded-full border-2 border-cyan-300 bg-slate-900 sm:-left-1.5 sm:-top-1.5 sm:h-4 sm:w-4" />
          </div>
        </div>

        {/* Info + Equalizer */}
        <div className="min-w-0 flex-1 text-left">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-cyan-400/40 bg-cyan-400/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-200">
              {audioSourceLabel}
            </span>
            {decadeHint && (
              <span className="rounded-full border border-amber-300/60 bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-200">
                💡 {decadeHint}s
              </span>
            )}
          </div>

          <h2 className="mt-1.5 bg-gradient-to-r from-fuchsia-300 via-white to-cyan-300 bg-clip-text text-lg font-black tracking-tight text-transparent sm:text-2xl">
            Mystery Track #{round}
          </h2>
          <p className="mt-0.5 hidden text-xs text-slate-300/85 sm:block">
            Title, artist &amp; year stay hidden for everyone (including the Host!).
          </p>

          {/* Animated Neon Equalizer */}
          <div className="mt-2 flex h-6 items-end gap-1 sm:mt-3 sm:h-8">
            {EQ_BARS.map((h, i) => (
              <span
                key={i}
                style={{
                  height: isPlayingAudio ? `${Math.round(h * 100)}%` : '22%',
                  animationDelay: `${i * 90}ms`,
                }}
                className={`w-1.5 rounded-full transition-all duration-300 ${
                  i % 3 === 0
                    ? 'bg-fuchsia-400'
                    : i % 3 === 1
                      ? 'bg-cyan-400'
                      : 'bg-amber-300'
                } ${isPlayingAudio ? 'animate-pulse' : 'opacity-40'}`}
              />
            ))}
            {durationSec > 0 && (
              <span className="ml-2 font-mono text-[11px] text-slate-400">
                {fmt(positionSec)} / {fmt(durationSec)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Guest 1-tap Audio Unlock (for iOS Safari / mobile browsers blocking autoplay in Remote Mode!) */}
      {guestAudioBlocked && (
        <button
          type="button"
          onClick={onUnlockGuestAudio}
          className="mt-3 w-full rounded-xl bg-gradient-to-r from-cyan-400 to-fuchsia-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 cursor-pointer sm:w-auto"
        >
          🔊 Tap to Enable Live Room Audio
        </button>
      )}

      {guestAudioStatus === 'connecting' && (
        <p className="mt-2 text-[11px] font-semibold text-cyan-300">
          📡 Connecting to Host&apos;s live stereo audio stream...
        </p>
      )}

      {/* Playback Controls (Full-width responsive grid on mobile, inline row on desktop!) */}
      <div className="relative mt-3.5 grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
        <button
          type="button"
          disabled={!canControlPlayback || audioLoading}
          onClick={onPlayToggle}
          className={`col-span-2 rounded-xl px-4 py-2.5 text-xs font-black tracking-wide shadow-lg transition sm:col-span-1 sm:py-2 ${
            canControlPlayback && !audioLoading
              ? 'cursor-pointer bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 text-slate-950 hover:brightness-110 active:scale-95'
              : 'cursor-not-allowed border border-slate-700 bg-slate-900/70 text-slate-500'
          }`}
        >
          {audioLoading ? '⏳ Loading...' : isPlayingAudio ? '⏸ Pause' : '▶ Spin Track'}
        </button>

        <button
          type="button"
          disabled={!canControlPlayback}
          onClick={onRestart}
          className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-2.5 text-xs font-bold text-slate-200 transition hover:border-cyan-400/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer sm:px-3 sm:py-2"
        >
          ↺ 0:00
        </button>

        <button
          type="button"
          disabled={!canControlPlayback}
          onClick={onSeekForward}
          className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-2.5 text-xs font-bold text-cyan-200 transition hover:border-cyan-400/60 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer sm:px-3 sm:py-2"
        >
          ⏩ {isShortPreview ? '+10s' : '+20s'}
        </button>

        <button
          type="button"
          disabled={!canControlPlayback}
          onClick={onJumpChorus}
          className="col-span-4 rounded-xl border border-fuchsia-400/35 bg-fuchsia-500/10 px-3 py-2 text-xs font-bold text-fuchsia-200 transition hover:border-fuchsia-400 hover:bg-fuchsia-500/20 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer sm:col-span-1"
        >
          🎤 Jump to {isShortPreview ? '0:12' : '0:45'}
        </button>
      </div>

      {/* Host Mobile Spotify Connect Speaker Picker */}
      {spotifyConnectMode && (
        <div className="relative mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-400/25 bg-black/30 px-3 py-2 text-[11px]">
          <span className="font-bold text-emerald-300">🔊 Spotify Output:</span>
          {spotifyDevices.length > 0 ? (
            <select
              value={selectedSpotifyDeviceId}
              onChange={(e) => onSelectSpotifyDevice?.(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0a0816] px-2 py-1 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none"
            >
              {spotifyDevices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.type}){d.isActive ? ' · Active' : ''}
                </option>
              ))}
            </select>
          ) : (
            <span className="flex-1 text-slate-300">
              Open Spotify app once (tap Play/Pause) so your phone/speaker appears.
            </span>
          )}
          <button
            type="button"
            onClick={onRefreshSpotifyDevices}
            className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
          >
            ↻ Refresh
          </button>
        </div>
      )}

      {audioError && (
        <p className="relative mt-2.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-[11px] font-semibold text-rose-200">
          {audioError}
        </p>
      )}
    </div>
  );
}
