/* ============================================================================
   TOURIST TRAP — TOP BAR
   Wordmark, round, world clock (6 min day / 4 min night), live seasonal
   headline, Lounge pool, bot pace and trip controls.
   ============================================================================ */

import { useState } from 'react';
import { DAY_LENGTH_MS, NIGHT_LENGTH_MS, SEASONAL_EVERY_ROUNDS } from '../../config/rules.js';
import { activeEvent, worldPhase } from '../../engine/selectors.js';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';

const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function NextHeadline({ rounds }) {
  return (
    <span className="hidden text-xs text-[#64748B] sm:inline" title="Or sooner, when the world clock completes a day-night cycle">
      Next headline within {rounds} round{rounds === 1 ? '' : 's'}
    </span>
  );
}

export default function TopBar({ game, prefs, onSetPref, onExit, onEndTrip }) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const phase = worldPhase(game);
  const ev = activeEvent(game);
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#2A303B] bg-[#0B0D11]/95 px-3 py-2 backdrop-blur sm:px-4">
      <div className="flex items-center gap-2.5">
        <a href="#" className="rounded-lg border border-[#2A303B] px-2 py-1 text-xs text-[#94A3B8] hover:border-[#5EEAD4]/60 hover:text-white" title="Back to joelsanto.ch">
          ← Portfolio
        </a>
        <div className="leading-none">
          <span className="block text-sm font-extrabold tracking-[0.14em] text-[#F1F5F9]">TOURIST TRAP</span>
          <MicroLabel tone="dim">Round {game.turn.round}</MicroLabel>
        </div>
      </div>

      <div className="flex flex-1 flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${phase.isDay ? 'border-[#FCD34D]/40 text-[#FDE68A]' : 'border-[#818CF8]/40 text-[#C7D2FE]'}`}
          title={`World clock: ${DAY_LENGTH_MS / 60000} minutes of day, ${NIGHT_LENGTH_MS / 60000} minutes of night`}
        >
          <span aria-hidden="true">{phase.isDay ? '☀️' : '🌙'}</span>
          {phase.isDay ? 'Day' : 'Night'} · {mmss(phase.msLeftInPhase)}
        </span>
        {ev ? (
          <span className="tt-fade-in inline-flex items-center gap-1.5 rounded-full border border-[#FBBF24]/50 bg-[#FBBF24]/10 px-2.5 py-1 text-xs text-[#FDE68A]" title={ev.headline}>
            <span aria-hidden="true">{ev.icon}</span>
            <span className="font-semibold">{ev.title}</span>
            <span className="hidden text-[#FDE68A]/80 md:inline">· {ev.headline}</span>
          </span>
        ) : (
          game.settings.seasonalEvents && <NextHeadline rounds={Math.max(1, SEASONAL_EVERY_ROUNDS - (game.turn.round - game.world.lastEventRound))} />
        )}
      </div>

      <div className="flex items-center gap-2">
        <span className="rounded-full border border-[#E8B75A]/40 bg-[#2B2210] px-2.5 py-1 font-mono text-xs text-[#E8B75A]" title="Airport Lounge jackpot pool">
          🛋️ ${game.loungePool.toLocaleString('en-US')}
        </span>
        <button
          type="button"
          onClick={() => onSetPref('botSpeed', prefs.botSpeed === 'fast' ? 'relaxed' : 'fast')}
          className="rounded-lg border border-[#2A303B] px-2 py-1 text-xs text-[#CBD5E1] hover:border-[#5EEAD4]/60"
          title="Bot pace"
        >
          {prefs.botSpeed === 'fast' ? '⏩ Fast bots' : '▶ Relaxed bots'}
        </button>
        <Button size="sm" variant="ghost" onClick={onExit} title="Back to the lobby (the trip is saved)">
          Lobby
        </Button>
        {game.status === 'playing' &&
          (confirmEnd ? (
            <span className="flex items-center gap-1">
              <Button size="sm" variant="danger" onClick={() => { setConfirmEnd(false); onEndTrip(); }}>
                End & rank
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmEnd(false)}>
                Keep playing
              </Button>
            </span>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setConfirmEnd(true)} title="End the trip now and rank travelers by net worth">
              End trip
            </Button>
          ))}
      </div>
    </header>
  );
}
