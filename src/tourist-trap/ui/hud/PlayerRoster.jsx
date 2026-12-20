/* ============================================================================
   TOURIST TRAP — PLAYER ROSTER
   Every traveler at a glance: cash, net worth, status, keepable cards and
   Red Flags. Tap a traveler to open their Passport, or 🤝 to offer a trade.
   In online rooms each human seat also shows whether its traveler is
   connected, reconnecting or away on autopilot.
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import { cashOfPlayer, keepCount, netWorth } from '../../engine/selectors.js';
import CashDeltas from './CashDeltas.jsx';
import TokenBadge from '../board/TokenPiece.jsx';
import PresenceTag from '../online/PresenceTag.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

export default function PlayerRoster({ game, viewerId, onOpenPassport, onOfferTrade, seatStatus = null }) {
  const currentId = game.players[game.turn.current].id;
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      {game.players.map((p) => {
        const isCurrent = p.id === currentId && game.status === 'playing';
        const color = playerColorHex(p.color);
        const tele = keepCount(p, 'teleferico');
        const imm = keepCount(p, 'immunity');
        const canTrade = Boolean(onOfferTrade) && viewerId && p.id !== viewerId && !p.bankrupt && game.status === 'playing';
        return (
          <li key={p.id} className="flex items-stretch gap-1">
            <button
              type="button"
              onClick={() => onOpenPassport(p.id)}
              className={`flex w-full items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition-colors ${
                isCurrent ? 'border-[#5EEAD4]/60 bg-[#5EEAD4]/[0.07]' : 'border-[#2A303B] bg-[#14171D] hover:border-[#3B4352]'
              } ${p.bankrupt ? 'opacity-45' : ''}`}
              title="Open passport"
            >
              <TokenBadge token={p.token} color={color} size={22} active={isCurrent} dimmed={p.bankrupt} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold" style={{ color }}>
                    {p.name}
                  </span>
                  {p.isBot && <span className="rounded bg-[#1E2229] px-1 font-mono text-[9px] uppercase tracking-wider text-[#94A3B8]">Bot</span>}
                  {p.id === viewerId && !p.isBot && <span className="rounded bg-[#5EEAD4]/15 px-1 font-mono text-[9px] uppercase tracking-wider text-[#5EEAD4]">You</span>}
                  {seatStatus?.[p.id] && !p.bankrupt && <PresenceTag online={seatStatus[p.id].online} autopilot={seatStatus[p.id].autopilot} compact />}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#94A3B8]">
                  {p.bankrupt ? (
                    <span className="text-[#F87171]">Bankrupt · round {p.bankruptRound}</span>
                  ) : (
                    <>
                      <span className="relative font-mono text-[#F1F5F9]">
                        {money(cashOfPlayer(p))}
                        <CashDeltas value={cashOfPlayer(p)} size="sm" className="left-full top-1/2 ml-1 -translate-y-1/2" />
                      </span>
                      <span>NW {money(netWorth(game, p.id))}</span>
                      {p.inJail && <span className="text-[#F87171]">⛓ Jail</span>}
                      {p.skipTurns > 0 && <span className="text-[#FBBF24]">⛔ Grounded {p.skipTurns}</span>}
                      {tele > 0 && <span title="Teleférico Pass">🚡{tele > 1 ? `×${tele}` : ''}</span>}
                      {imm > 0 && <span title="Diplomatic Immunity">🛡️{imm > 1 ? `×${imm}` : ''}</span>}
                      {p.redFlags.length > 0 && <span title="Red Flags">🚩{p.redFlags.length}</span>}
                    </>
                  )}
                </div>
              </div>
            </button>
            {canTrade && (
              <button
                type="button"
                onClick={() => onOfferTrade(p.id)}
                className="shrink-0 rounded-xl border border-[#2A303B] bg-[#14171D] px-2 text-sm hover:border-[#5EEAD4]/60"
                title={`Offer ${p.name} a trade`}
                aria-label={`Offer ${p.name} a trade`}
              >
                🤝
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
