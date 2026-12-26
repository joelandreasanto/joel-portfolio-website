/* ============================================================================
   VINYL RUSH — 80S NEON SPINNING TURNTABLE DECK (100% SPOILER-FREE!)
   - Displays a glowing spinning vinyl record with animated neon equalizer bars
   - NEVER displays track title, artist, album art, or release year during
     listening/counter phases — even for the Host!
   - Controls: Play/Pause, Restart, +20s, Jump to Chorus (+45s), Volume,
     plus Live Broadcast / Audio Mode status badge!
   ============================================================================ */

import React from 'react';

const EQ_BARS = [0.45, 0.88, 0.62, 1.0, 0.72, 0.94, 0.55, 0.82, 0.68, 0.9, 0.5, 0.78];

export default function TurntableDeck({
  round,
  isPlayingAudio,
  canControlPlayback,
  audioSourceLabel,
  audioError,
  positionSec = 0,
  durationSec = 0,
  decadeHint = null,
  guestAudioStatus = 'offline',
  guestAudioBlocked = false,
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

  return (
    <div className="relative overflow-hidden rounded-3xl border border-fuchsia-500/35 bg-gradient-to-br from-[#140c29]/95 via-[#0c081c]/95 to-[#0b1929]/95 p-5 shadow-[0_0_50px_rgba(236,72,153,0.18)] backdrop-blur-xl">
      {/* Subtle 80s neon horizon glow */}
      <div
        className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full opacity-35 blur-3xl"
        style={{ background: 'radial-gradient(circle, #EC4899 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #22D3EE 0%, transparent 70%)' }}
      />

      <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
        {/* Spinning Holographic Neon Vinyl */}
        <div className="relative flex shrink-0 items-center justify-center">
          <div
            className={`relative flex h-36 w-36 items-center justify-center rounded-full border-4 border-fuchsia-400/55 bg-[#090612] shadow-[0_0_38px_rgba(236,72,153,0.4)] transition-transform sm:h-40 sm:w-40 ${
              isPlayingAudio ? 'animate-[spin_5s_linear_infinite]' : ''
            }`}
          >
            {/* Vinyl microgrooves */}
            <div className="pointer-events-none absolute inset-3 rounded-full border border-cyan-400/20" />
            <div className="pointer-events-none absolute inset-6 rounded-full border border-fuchsia-400/25" />
            <div className="pointer-events-none absolute inset-9 rounded-full border border-violet-400/20" />
            {/* Holographic sheen */}
            <div
              className="pointer-events-none absolute inset-0 rounded-full opacity-40"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(34,211,238,0.45) 45deg, transparent 90deg, transparent 180deg, rgba(236,72,153,0.5) 225deg, transparent 270deg)',
              }}
            />
            {/* Mystery Center Label (ZERO SPOILERS!) */}
            <div className="relative flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-amber-300/70 bg-gradient-to-br from-fuchsia-600 via-purple-700 to-cyan-600 text-center shadow-inner">
              <span className="font-mono text-[9px] font-black uppercase tracking-widest text-amber-200">
                SPIN #{round}
              </span>
              <span className="text-lg font-black leading-none text-white">?</span>
              <div className="absolute h-2.5 w-2.5 rounded-full border border-slate-400 bg-[#090612]" />
            </div>
          </div>

          {/* Tonearm */}
          <div
            className={`pointer-events-none absolute -right-2 top-2 h-24 w-1.5 origin-top rounded-full bg-gradient-to-b from-slate-200 to-amber-300 shadow transition-transform duration-500 ${
              isPlayingAudio ? 'rotate-[22deg]' : 'rotate-[4deg]'
            }`}
          >
            <div className="absolute -left-1.5 -top-1.5 h-4 w-4 rounded-full border-2 border-cyan-300 bg-slate-900" />
          </div>
        </div>

        {/* Center Info + Controls */}
        <div className="flex flex-1 flex-col items-center text-center sm:items-start sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="rounded-full border border-cyan-400/40 bg-cyan-400/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-200">
              {audioSourceLabel}
            </span>
            {decadeHint && (
              <span className="rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-200">
                💡 Decade Hint: {decadeHint}s
              </span>
            )}
          </div>

          <h2 className="mt-2 bg-gradient-to-r from-fuchsia-300 via-white to-cyan-300 bg-clip-text text-xl font-black tracking-tight text-transparent sm:text-2xl">
            Mystery Track #{round}
          </h2>
          <p className="mt-0.5 text-xs text-slate-300/85">
            Listen closely — title, artist &amp; year stay hidden for everyone (including the Host!).
          </p>

          {/* Animated Neon Equalizer */}
          <div className="mt-3 flex h-8 items-end gap-1">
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

          {/* Guest 1-tap Audio Unlock (for iOS Safari / mobile browsers blocking autoplay!) */}
          {guestAudioBlocked && (
            <button
              type="button"
              onClick={onUnlockGuestAudio}
              className="mt-3 rounded-xl bg-gradient-to-r from-cyan-400 to-fuchsia-500 px-4 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
            >
              🔊 Tap to Enable Live Room Audio
            </button>
          )}

          {guestAudioStatus === 'connecting' && (
            <p className="mt-2 text-[11px] font-semibold text-cyan-300">
              📡 Connecting to Host's live stereo audio stream...
            </p>
          )}

          {/* Playback Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <button
              type="button"
              disabled={!canControlPlayback}
              onClick={onPlayToggle}
              className={`rounded-xl px-4 py-2 text-xs font-black tracking-wide shadow-lg transition ${
                canControlPlayback
                  ? 'cursor-pointer bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 text-slate-950 hover:brightness-110 active:scale-95'
                  : 'cursor-not-allowed border border-slate-700 bg-slate-900/70 text-slate-500'
              }`}
            >
              {isPlayingAudio ? '⏸ Pause' : '▶ Spin Track'}
            </button>

            <button
              type="button"
              disabled={!canControlPlayback}
              onClick={onRestart}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-cyan-400/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              ↺ 0:00
            </button>

            <button
              type="button"
              disabled={!canControlPlayback}
              onClick={onSeekForward}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-cyan-200 transition hover:border-cyan-400/60 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              ⏩ +20s
            </button>

            <button
              type="button"
              disabled={!canControlPlayback}
              onClick={onJumpChorus}
              className="rounded-xl border border-fuchsia-400/35 bg-fuchsia-500/10 px-3 py-2 text-xs font-bold text-fuchsia-200 transition hover:border-fuchsia-400 hover:bg-fuchsia-500/20 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              🎤 Jump to 0:45
            </button>
          </div>

          {audioError && (
            <p className="mt-2.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-[11px] font-semibold text-rose-200">
              {audioError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
