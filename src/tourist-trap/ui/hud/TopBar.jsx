/* ============================================================================
   TOURIST TRAP — TOP BAR
   Wordmark, round, world clock (6 min day / 4 min night), live seasonal
   headline, Lounge pool and trip controls. In an online room it also shows
   the room code and connection, only the host can end the trip, and
   "Leave" keeps your seat.
   Patch 4A: the gear opens the Live Settings (every table option, mid-game,
   bot pace included) and "?" the quick rules cheat-sheet.
   ============================================================================ */

import { useState } from 'react';
import { DAY_LENGTH_MS, NIGHT_LENGTH_MS, SEASONAL_EVERY_ROUNDS } from '../../config/rules.js';
import { activeEvent, departureBonus, worldPhase } from '../../engine/selectors.js';
import { portfolioHref } from '../../net/roomCodes.js';
import { TTMonogram } from '../brand/Monogram.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import RulesPopover from '../help/RulesPopover.jsx';
import SoundControl from './SoundControl.jsx';

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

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

/**
 * @param {object} props
 * @param {object|null} [props.online] online room: { code, connected, isOwner, botSpeed, onSetBotSpeed }
 */
export default function TopBar({ game, prefs, onSetPref, onExit, onEndTrip, onOpenSettings, online = null }) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const phase = worldPhase(game);
  const ev = activeEvent(game);
  const botSpeed = online ? online.botSpeed : prefs.botSpeed;
  const canEnd = !online || online.isOwner;
  return (
    <header className="relative z-30 flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4 border-b border-[#2A303B] bg-[#0B0D11]/95 px-3 py-2 backdrop-blur sm:px-4">
      <div className="flex items-center gap-2.5">
        <a href={portfolioHref()} className="rounded-lg border border-[#2A303B] px-2 py-1 text-xs text-[#94A3B8] hover:border-[#5EEAD4]/60 hover:text-white" title="Back to joelsanto.ch">
          ←<span className="hidden sm:inline"> Portfolio</span>
          <span className="sr-only sm:hidden">Back to the portfolio</span>
        </a>
        <div className="flex items-center gap-2">
          <TTMonogram size={30} className="shrink-0" />
          <div className="leading-none">
            <span className="hidden text-sm font-extrabold tracking-[0.14em] text-[#F1F5F9] sm:block">TOURIST TRAP</span>
            <span className="sr-only sm:hidden">Tourist Trap</span>
            <MicroLabel tone="dim" className="whitespace-nowrap">
              Round {game.turn.round}
            </MicroLabel>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs tabular-nums ${phase.isDay ? 'border-[#FCD34D]/40 text-[#FDE68A]' : 'border-[#818CF8]/40 text-[#C7D2FE]'}`}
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

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {online && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs ${online.connected ? 'border-[#2A303B] text-[#CBD5E1]' : 'border-[#FBBF24]/50 text-[#FDE68A]'}`}
            title={online.connected ? `Online room ${online.code}` : 'Connection lost: reconnecting…'}
          >
            <span className={`h-2 w-2 rounded-full ${online.connected ? 'bg-[#4ADE80]' : 'tt-pulse bg-[#FBBF24]'}`} aria-hidden="true" />
            <span className="tracking-[0.2em]">{online.code}</span>
            <span className="sr-only">{online.connected ? 'connected' : 'reconnecting'}</span>
          </span>
        )}
        <SoundControl prefs={prefs} onSetPref={onSetPref} />
        <span className="whitespace-nowrap rounded-full border border-[#E8B75A]/40 bg-[#2B2210] px-2.5 py-1 font-mono text-xs text-[#E8B75A]" title="Airport Lounge jackpot pool">
          🛋️ ${game.loungePool.toLocaleString('en-US')}
        </span>
        <RulesPopover gateBonus={departureBonus(game)} />
        <button
          type="button"
          onClick={onOpenSettings}
          className="tt-tap inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2A303B] px-2 py-1 text-xs text-[#CBD5E1] hover:border-[#5EEAD4]/60 hover:text-white"
          title={`Live settings: Auto-Move, Owner Tile Glow, hologram labels, bots (${botSpeed === 'fast' ? 'fast' : 'relaxed'}), shadows and audio`}
          aria-label="Live settings"
        >
          <GearIcon />
          <span className="hidden md:inline">Settings</span>
        </button>
        <Button size="sm" variant="ghost" onClick={onExit} title={online ? 'Leave the table: your seat is kept, rejoin with the room link' : 'Back to the lobby (the trip is saved)'}>
          {online ? 'Leave' : 'Lobby'}
        </Button>
        {game.status === 'playing' &&
          canEnd &&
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
