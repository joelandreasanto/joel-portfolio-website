/* ============================================================================
   VINYL RUSH — DRAMATIC NEON DISCO REVEAL CARD & WINNER OVERLAY
   ============================================================================ */

import React from 'react';

export default function RevealModal({
  resolution,
  winnerPlayer = null,
  canAdvance,
  onNextRound,
  onRematch,
  onLeave,
}) {
  if (!resolution && !winnerPlayer) return null;
  const tr = resolution?.track;

  const activeGuessText =
    resolution?.activeGuess?.year !== null && resolution?.activeGuess?.year !== undefined
      ? `${resolution.activeGuess.year}`
      : resolution?.activeGapLabel || 'timeline slot';

  const counterGuessText =
    resolution?.counterGuess?.year !== null && resolution?.counterGuess?.year !== undefined
      ? `${resolution.counterGuess.year}`
      : resolution?.counterGapLabel || 'different slot';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06040f]/82 p-3.5 backdrop-blur-md sm:p-4">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-fuchsia-400/55 bg-gradient-to-b from-[#1a0f35] via-[#110a24] to-[#0a0717] p-5 text-center shadow-[0_0_70px_rgba(236,72,153,0.35)] sm:p-6">
        {winnerPlayer ? (
          <div className="mb-4 rounded-2xl border border-amber-300/60 bg-gradient-to-r from-amber-400/20 via-fuchsia-500/20 to-cyan-400/20 px-4 py-3">
            <div className="text-3xl">🏆💿</div>
            <p className="mt-1 font-mono text-[10px] font-black uppercase tracking-[0.26em] text-amber-300">
              Vinyl Rush Champion!
            </p>
            <h2 className="mt-0.5 text-2xl font-black text-white">{winnerPlayer.name} Wins!</h2>
          </div>
        ) : (
          <p className="font-mono text-[10px] font-black uppercase tracking-[0.24em] text-cyan-300">
            Track Reveal
          </p>
        )}

        {/* Revealed Song Card */}
        {tr && (
          <div className="mt-2 rounded-2xl border border-white/15 bg-black/35 p-4">
            <div className="bg-gradient-to-r from-amber-300 via-fuchsia-300 to-cyan-300 bg-clip-text font-mono text-5xl font-black tracking-tight text-transparent">
              {tr.year}
            </div>
            <h3 className="mt-2 text-lg font-extrabold text-white">{tr.title}</h3>
            <p className="text-sm font-medium text-cyan-200">{tr.artist}</p>
          </div>
        )}

        {/* Outcome Headline */}
        {resolution && (
          <>
            <p
              className={`mt-4 text-sm font-extrabold ${
                resolution.stealSuccess
                  ? 'text-amber-300'
                  : resolution.activeGapValid
                    ? 'text-emerald-300'
                    : 'text-rose-300'
              }`}
            >
              {resolution.headline}
            </p>

            {/* Detailed Bonus & Guess Breakdown */}
            <div className="mt-3 space-y-1.5 text-left text-xs">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span className="text-slate-300">
                  {resolution.activePlayerName} placed{' '}
                  <strong className="font-mono text-white">{activeGuessText}</strong>
                </span>
                <span
                  className={`shrink-0 font-bold ${
                    resolution.activeGapValid ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {resolution.activeGapValid ? '✓ Slot Correct' : '✕ Wrong Slot'}
                </span>
              </div>

              {resolution.exactYearHit && (
                <div className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-2 text-amber-200">
                  <span>🎯 Exact Release Year!</span>
                  <span className="font-mono font-black">+1 Token</span>
                </div>
              )}

              {(resolution.activeGuess?.artist || resolution.activeGuess?.title) && (
                <div
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                    resolution.bothArtistTitleOk
                      ? 'border-cyan-400/45 bg-cyan-400/15 text-cyan-100'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  <span>
                    🎤 Artist {resolution.artistOk ? '✓' : '✕'} · Title {resolution.titleOk ? '✓' : '✕'}
                  </span>
                  <span className="font-mono font-black">
                    {resolution.bothArtistTitleOk ? '+1 Token' : 'Need both'}
                  </span>
                </div>
              )}

              {resolution.challengerName && resolution.counterGuess && (
                <div
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                    resolution.stealSuccess
                      ? 'border-amber-300/60 bg-amber-400/20 text-amber-100'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  <span>
                    ⚡ {resolution.challengerName} countered{' '}
                    <strong className="font-mono">{counterGuessText}</strong>
                  </span>
                  <span className="shrink-0 font-bold">
                    {resolution.stealSuccess
                      ? `STOLE CARD${resolution.challengerExactYear ? ' +1 Token' : ''}!`
                      : 'No Steal'}
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex justify-center gap-2.5">
          {winnerPlayer ? (
            <>
              {canAdvance && (
                <button
                  type="button"
                  onClick={onRematch}
                  className="rounded-xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 px-5 py-3 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
                >
                  Spin Again (Rematch)
                </button>
              )}
              <button
                type="button"
                onClick={onLeave}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-bold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Back to Lobby
              </button>
            </>
          ) : canAdvance ? (
            <button
              type="button"
              onClick={onNextRound}
              className="w-full rounded-xl bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-lg hover:brightness-110 active:scale-[0.99] cursor-pointer"
            >
              Spin Next Vinyl →
            </button>
          ) : (
            <p className="text-xs text-slate-400">
              Waiting for Host / active player to spin next vinyl...
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
