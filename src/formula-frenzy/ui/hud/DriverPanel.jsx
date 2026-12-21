import React from 'react';
import { formatMoney } from '../../engine/banking.js';
import { getOwnedTiles, getPlayerChampionshipScore } from '../../engine/selectors.js';
import { CarSilhouetteIcon } from '../board/CarSilhouetteIcon.jsx';

export function DriverPanel({ state }) {
  const active = state.players[state.currentTurnIndex];

  return (
    <div className="rounded-2xl border border-[#242B37] bg-[#121620] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
          Drivers · Round {state.round}
        </span>
        {state.settings.mode === 'championship' && (
          <span className="text-[10px] font-mono text-[#5EEAD4]">
            Target {state.settings.targetLaps} Laps
          </span>
        )}
      </div>

      <div className="space-y-2">
        {state.players.map((p) => {
          const isTurn = active?.id === p.id && state.phase === 'playing';
          const owned = getOwnedTiles(state, p.id);
          const pts = getPlayerChampionshipScore(state, p.id);

          return (
            <div
              key={p.id}
              className={`rounded-xl border p-2.5 transition ${
                p.bankrupt
                  ? 'border-[#242B37]/50 bg-[#0D1017] opacity-45'
                  : isTurn
                    ? 'border-[#5EEAD4]/60 bg-[#18212E]'
                    : 'border-[#222834] bg-[#0F131B]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <CarSilhouetteIcon carId={p.car} color={p.colorHex} size={24} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-semibold text-[#F8FAFC]">{p.name}</span>
                      {p.isBot && (
                        <span className="rounded bg-[#1E2634] px-1 py-px text-[9px] font-mono text-[#94A3B8]">
                          AI
                        </span>
                      )}
                      {isTurn && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#5EEAD4]" title="Current turn" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#94A3B8]">
                      <span>Lap {p.laps}</span>
                      <span>·</span>
                      <span>{owned.length} tracks</span>
                      {state.settings.mode === 'championship' && (
                        <>
                          <span>·</span>
                          <span className="text-[#FBBF24] font-mono">{pts} pts</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className={`text-xs font-mono font-semibold ${p.cash < 0 ? 'text-[#F43F5E]' : 'text-[#5EEAD4]'}`}>
                    {p.bankrupt ? 'OUT' : formatMoney(p.cash)}
                  </div>
                  <div className="flex justify-end gap-1 mt-0.5">
                    {p.inPit && (
                      <span className="rounded bg-[#F59E0B]/20 px-1 text-[9px] font-mono text-[#F59E0B]">
                        PIT
                      </span>
                    )}
                    {p.wetTyres && (
                      <span className="rounded bg-[#38BDF8]/20 px-1 text-[9px] font-mono text-[#38BDF8]">
                        WET
                      </span>
                    )}
                    {p.appealCards > 0 && (
                      <span className="rounded bg-[#5EEAD4]/20 px-1 text-[9px] font-mono text-[#5EEAD4]">
                        PASS×{p.appealCards}
                      </span>
                    )}
                    {p.skipTurns > 0 && (
                      <span className="rounded bg-[#F43F5E]/20 px-1 text-[9px] font-mono text-[#F43F5E]">
                        SKIP
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
