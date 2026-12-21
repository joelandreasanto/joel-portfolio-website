import React from 'react';
import {
  UPGRADE_TIERS,
  getMortgageValue,
  getUnmortgageCost,
} from '../../config/economy.js';
import {
  canDowngradeTile,
  canMortgageTile,
  canUnmortgageTile,
  canUpgradeTile,
  getActivePlayer,
  getPlayerById,
} from '../../engine/selectors.js';

export function TileInspector({ state, tileIndex, dispatch, onClose, localPlayerId = null }) {
  if (tileIndex === null || tileIndex === undefined) return null;
  const tile = state.board[tileIndex];
  if (!tile) return null;

  const own = state.ownership[tileIndex];
  const owner = own?.ownerId ? getPlayerById(state, own.ownerId) : null;
  const active = getActivePlayer(state);
  const canManage =
    active &&
    !active.isBot &&
    owner?.id === active.id &&
    (!localPlayerId || localPlayerId === active.id);

  const allowUpgrade = canManage && canUpgradeTile(state, active.id, tileIndex);
  const allowDowngrade = canManage && canDowngradeTile(state, active.id, tileIndex);
  const allowMortgage = canManage && canMortgageTile(state, active.id, tileIndex);
  const allowUnmortgage = canManage && canUnmortgageTile(state, active.id, tileIndex);

  return (
    <div className="rounded-2xl border border-[#242B37] bg-[#121620] p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: tile.color }} />
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
              Section #{tile.index} · {tile.setName || tile.type}
            </span>
          </div>
          <h3 className="text-base font-semibold text-[#F8FAFC] mt-0.5">{tile.name}</h3>
          {tile.country && (
            <div className="text-[11px] text-[#94A3B8]">
              {tile.country} · {tile.lengthKm} km
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-2 py-1 text-xs text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
        >
          ✕
        </button>
      </div>

      <p className="text-xs text-[#CBD5E1] leading-relaxed">{tile.note}</p>

      {tile.ownable && (
        <div className="rounded-xl border border-[#222938] bg-[#0C1018] p-3 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-[#94A3B8]">Status</span>
            <span className="font-medium text-[#F8FAFC]">
              {owner ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: owner.colorHex }} />
                  {owner.name} {own.mortgaged ? '(Mortgaged)' : ''}
                </span>
              ) : (
                `Unowned ($${tile.price})`
              )}
            </span>
          </div>

          {tile.type === 'circuit' && (
            <>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Upgrade Tier</span>
                <span className="font-mono text-[#FBBF24]">
                  {UPGRADE_TIERS[own?.level || 0]?.name}
                </span>
              </div>
              <div className="border-t border-[#1E2533] pt-1.5 mt-1.5 space-y-0.5">
                {UPGRADE_TIERS.map((tier) => (
                  <div
                    key={tier.level}
                    className={`flex justify-between text-[11px] ${
                      (own?.level || 0) === tier.level && owner ? 'text-[#5EEAD4] font-semibold' : 'text-[#94A3B8]'
                    }`}
                  >
                    <span>{tier.name}</span>
                    <span className="font-mono">${tile.fees[tier.level]}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {canManage && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          {allowUpgrade && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'UPGRADE_TILE', tileIndex })}
              className="rounded-xl bg-[#5EEAD4] hover:bg-[#2DD4BF] py-2 text-xs font-semibold text-[#0B0E14] cursor-pointer"
            >
              Upgrade (${tile.upgradeCost})
            </button>
          )}
          {allowDowngrade && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'DOWNGRADE_TILE', tileIndex })}
              className="rounded-xl border border-[#F59E0B]/50 bg-[#F59E0B]/15 py-2 text-xs font-medium text-[#FDE68A] cursor-pointer"
            >
              Sell Upgrade (+${Math.round(tile.upgradeCost * 0.5)})
            </button>
          )}
          {allowMortgage && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'MORTGAGE_TILE', tileIndex })}
              className="rounded-xl border border-[#334155] bg-[#1A2130] py-2 text-xs text-[#CBD5E1] cursor-pointer"
            >
              Mortgage (+${getMortgageValue(tile.price)})
            </button>
          )}
          {allowUnmortgage && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'UNMORTGAGE_TILE', tileIndex })}
              className="rounded-xl border border-[#5EEAD4]/50 bg-[#5EEAD4]/15 py-2 text-xs font-semibold text-[#5EEAD4] cursor-pointer"
            >
              Unmortgage (-${getUnmortgageCost(tile.price)})
            </button>
          )}
        </div>
      )}
    </div>
  );
}
