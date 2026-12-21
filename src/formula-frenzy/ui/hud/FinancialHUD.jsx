import React from 'react';
import { CIRCUIT_SETS } from '../../config/economy.js';
import { formatMoney } from '../../engine/banking.js';
import {
  getActivePlayer,
  getOwnedTiles,
  getPlayerById,
  getPlayerNetWorth,
  ownsFullSet,
} from '../../engine/selectors.js';

/**
 * Compact Tourist-Trap-style Financial Summary Bar showing Cash,
 * Portfolio Worth (tracks + upgrades), Net Worth, and Complete Sets.
 */
export function FinancialHUD({ state, localPlayerId = null, onOpenPortfolio }) {
  const active = getActivePlayer(state);
  const viewer =
    (localPlayerId ? getPlayerById(state, localPlayerId) : null) ||
    (active && !active.isBot ? active : state.players.find((p) => !p.isBot)) ||
    active;

  if (!viewer) return null;

  const netWorth = getPlayerNetWorth(state, viewer.id);
  const portfolioWorth = Math.max(0, netWorth - viewer.cash);
  const ownedCount = getOwnedTiles(state, viewer.id).length;
  const completeSets = Object.keys(CIRCUIT_SETS).filter((id) => ownsFullSet(state, viewer.id, id)).length;

  return (
    <div className="rounded-2xl border border-[#242B37] bg-[#121620] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: viewer.colorHex }} />
        <span className="text-xs font-semibold text-[#F8FAFC]">{viewer.name}</span>
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">Summary</span>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div>
          <span className="text-[10px] font-mono uppercase text-[#64748B] block">Cash</span>
          <span className={`font-mono font-semibold ${viewer.cash < 0 ? 'text-[#F43F5E]' : 'text-[#5EEAD4]'}`}>
            {formatMoney(viewer.cash)}
          </span>
        </div>

        <div className="h-6 w-px bg-[#232A38]" />

        <div>
          <span className="text-[10px] font-mono uppercase text-[#64748B] block">Portfolio</span>
          <span className="font-mono font-semibold text-[#E2E8F0]">{formatMoney(portfolioWorth)}</span>
        </div>

        <div className="h-6 w-px bg-[#232A38]" />

        <div>
          <span className="text-[10px] font-mono uppercase text-[#64748B] block">Net Worth</span>
          <span className="font-mono font-semibold text-[#FBBF24]">{formatMoney(netWorth)}</span>
        </div>

        <div className="h-6 w-px bg-[#232A38]" />

        <button
          type="button"
          onClick={onOpenPortfolio}
          className="rounded-xl border border-[#2A303B] bg-[#171E2B] hover:border-[#5EEAD4]/60 px-3 py-1 text-left transition cursor-pointer"
        >
          <span className="text-[10px] font-mono uppercase text-[#64748B] block">Holdings</span>
          <span className="font-mono text-[11px] font-semibold text-[#5EEAD4]">
            {ownedCount} tracks · {completeSets} sets
          </span>
        </button>
      </div>
    </div>
  );
}
