import React from 'react';
import { formatMoney } from '../../engine/banking.js';
import { getStandings } from '../../engine/selectors.js';
import { CarSilhouetteIcon } from '../board/CarSilhouetteIcon.jsx';

export function PodiumModal({ state, onBackToLobby }) {
  if (state.phase !== 'finished') return null;
  const standings = getStandings(state);
  const champion = standings[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/90 backdrop-blur-md p-4">
      <div className="w-full max-w-xl rounded-3xl border border-[#2A303B] bg-[#131720] p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-[0.26em] text-[#5EEAD4]">
            Checkered Flag · Final Classification
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#F8FAFC]">
            {champion?.player.name} Wins Formula Frenzy!
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Completed after {state.round} rounds ·{' '}
            {state.settings.mode === 'championship'
              ? `${state.settings.targetLaps}-Lap Championship`
              : 'Last Driver Standing'}
          </p>
        </div>

        <div className="space-y-2.5">
          {standings.map((row, idx) => (
            <div
              key={row.player.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                idx === 0
                  ? 'border-[#FBBF24]/60 bg-[#FBBF24]/10'
                  : 'border-[#242B37] bg-[#0E121A]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-7 text-center font-mono text-sm font-bold text-[#94A3B8]">
                  P{idx + 1}
                </span>
                <CarSilhouetteIcon carId={row.player.car} color={row.player.colorHex} size={28} />
                <div>
                  <div className="text-sm font-semibold text-[#F8FAFC]">{row.player.name}</div>
                  <div className="text-[11px] text-[#94A3B8]">
                    Lap {row.player.laps} · {row.ownedCount} properties · Fees earned {formatMoney(row.player.stats.trackFeesEarned)}
                  </div>
                </div>
              </div>

              <div className="text-right font-mono">
                {state.settings.mode === 'championship' && (
                  <div className="text-sm font-bold text-[#FBBF24]">{row.totalScore} pts</div>
                )}
                <div className="text-xs text-[#5EEAD4]">{formatMoney(row.netWorth)}</div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onBackToLobby}
          className="w-full rounded-2xl bg-[#F43F5E] hover:bg-[#FB7185] py-3 text-sm font-semibold text-white transition cursor-pointer"
        >
          Return to Race Lobby
        </button>
      </div>
    </div>
  );
}
