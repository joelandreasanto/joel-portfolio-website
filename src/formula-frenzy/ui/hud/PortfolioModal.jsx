import React, { useState } from 'react';
import {
  CIRCUIT_SETS,
  UPGRADE_TIERS,
  getMortgageValue,
  getUnmortgageCost,
} from '../../config/economy.js';
import { formatMoney } from '../../engine/banking.js';
import {
  canDowngradeTile,
  canMortgageTile,
  canUnmortgageTile,
  canUpgradeTile,
  getActivePlayer,
  getPlayerById,
  getPlayerNetWorth,
  ownsFullSet,
} from '../../engine/selectors.js';
import { CarSilhouetteIcon } from '../board/CarSilhouetteIcon.jsx';

/**
 * Clean Portfolio & Garage Overview Modal:
 * - Inspect every driver's owned circuits grouped by the 8 3-track color sets
 * - Clearly shows `X / 3` progress toward full buildable sets
 * - 1-click Upgrade / Sell Upgrade / Mortgage / Unmortgage right from the modal
 * - Also summarizes owned Fuel Depots (X / 4) and Technical Utilities (X / 2)
 */
export function PortfolioModal({ open, onClose, state, localPlayerId = null, dispatch, onInspectTile }) {
  const active = getActivePlayer(state);
  const defaultId = localPlayerId || active?.id || state.players[0]?.id;
  const [selectedId, setSelectedId] = useState(defaultId);

  if (!open) return null;

  const viewedPlayer = getPlayerById(state, selectedId) || active || state.players[0];
  if (!viewedPlayer) return null;

  const canManageHere =
    active &&
    !active.isBot &&
    viewedPlayer.id === active.id &&
    (!localPlayerId || localPlayerId === active.id);

  const setIds = Object.keys(CIRCUIT_SETS);
  const fuelDepots = state.board.filter((t) => t.type === 'fuelDepot');
  const utilities = state.board.filter((t) => t.type === 'utility');

  const ownedFuelCount = fuelDepots.filter((t) => state.ownership[t.index]?.ownerId === viewedPlayer.id).length;
  const ownedUtilCount = utilities.filter((t) => state.ownership[t.index]?.ownerId === viewedPlayer.id).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-3xl border border-[#2A303B] bg-[#121620] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="border-b border-[#222938] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#5EEAD4]">
              Circuit Portfolio & Sets
            </div>
            <h3 className="text-lg font-semibold text-[#F8FAFC]">
              {viewedPlayer.name}&apos;s Holdings · Net Worth {formatMoney(getPlayerNetWorth(state, viewedPlayer.id))}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#2A303B] bg-[#18202D] px-3 py-1.5 text-xs text-[#CBD5E1] hover:text-white cursor-pointer"
          >
            Close ✕
          </button>
        </div>

        {/* Driver Switcher Tabs */}
        <div className="border-b border-[#1E2533] px-6 py-2.5 flex flex-wrap items-center gap-2 bg-[#0E121B]">
          {state.players.map((p) => {
            const isSel = p.id === viewedPlayer.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition cursor-pointer ${
                  isSel
                    ? 'border-[#5EEAD4]/70 bg-[#5EEAD4]/15 text-[#F8FAFC] font-semibold'
                    : 'border-[#242B37] bg-[#131823] text-[#94A3B8] hover:text-[#E2E8F0]'
                }`}
              >
                <CarSilhouetteIcon carId={p.car} color={p.colorHex} size={18} />
                <span>{p.name}</span>
                <span className="font-mono text-[10px] text-[#5EEAD4]">{formatMoney(p.cash)}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Sets Grid */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 8 Circuit Sets (3 tracks each) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {setIds.map((setId) => {
              const meta = CIRCUIT_SETS[setId];
              const setTiles = state.board.filter((t) => t.type === 'circuit' && t.set === setId);
              const ownedInSet = setTiles.filter((t) => state.ownership[t.index]?.ownerId === viewedPlayer.id);
              const complete = ownsFullSet(state, viewedPlayer.id, setId);

              return (
                <div
                  key={setId}
                  className={`rounded-2xl border p-4 space-y-2.5 ${
                    complete
                      ? 'border-[#5EEAD4]/55 bg-[#122026]'
                      : 'border-[#232A38] bg-[#0D111A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: meta.color }} />
                      <span className="text-xs font-semibold text-[#F8FAFC]">{meta.name}</span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                        complete
                          ? 'bg-[#5EEAD4]/20 text-[#5EEAD4] font-semibold'
                          : 'bg-[#19202D] text-[#94A3B8]'
                      }`}
                    >
                      {ownedInSet.length}/3 {complete ? '· READY TO BUILD' : ''}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {setTiles.map((tile) => {
                      const own = state.ownership[tile.index];
                      const owner = own?.ownerId ? getPlayerById(state, own.ownerId) : null;
                      const isMine = owner?.id === viewedPlayer.id;

                      const allowUp = canManageHere && isMine && canUpgradeTile(state, viewedPlayer.id, tile.index);
                      const allowDown = canManageHere && isMine && canDowngradeTile(state, viewedPlayer.id, tile.index);
                      const allowMort = canManageHere && isMine && canMortgageTile(state, viewedPlayer.id, tile.index);
                      const allowUnmort = canManageHere && isMine && canUnmortgageTile(state, viewedPlayer.id, tile.index);

                      return (
                        <div
                          key={tile.index}
                          className={`rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                            isMine
                              ? 'border-[#2E394B] bg-[#151C28]'
                              : 'border-[#1C222E] bg-[#0B0E15] opacity-65'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onInspectTile?.(tile.index);
                              onClose();
                            }}
                            className="text-left hover:text-[#5EEAD4] cursor-pointer"
                          >
                            <div className="font-medium text-[#F1F5F9]">
                              {tile.name}
                              {own?.mortgaged && (
                                <span className="ml-1.5 text-[10px] font-mono text-[#F43F5E]">(Mortgaged)</span>
                              )}
                            </div>
                            <div className="text-[10px] text-[#94A3B8]">
                              {isMine
                                ? `${UPGRADE_TIERS[own?.level || 0]?.name} · Upgrade $${tile.upgradeCost}`
                                : owner
                                  ? `Owned by ${owner.name}`
                                  : `Unowned · $${tile.price}`}
                            </div>
                          </button>

                          {isMine && canManageHere && (
                            <div className="flex items-center gap-1.5">
                              {allowUp && (
                                <button
                                  type="button"
                                  onClick={() => dispatch({ type: 'UPGRADE_TILE', tileIndex: tile.index })}
                                  className="rounded-lg bg-[#5EEAD4] px-2 py-1 text-[10px] font-semibold text-[#0B0E14] cursor-pointer"
                                >
                                  + Build (${tile.upgradeCost})
                                </button>
                              )}
                              {allowDown && (
                                <button
                                  type="button"
                                  onClick={() => dispatch({ type: 'DOWNGRADE_TILE', tileIndex: tile.index })}
                                  className="rounded-lg border border-[#F59E0B]/50 px-2 py-1 text-[10px] text-[#FDE68A] cursor-pointer"
                                >
                                  Sell
                                </button>
                              )}
                              {allowMort && (
                                <button
                                  type="button"
                                  onClick={() => dispatch({ type: 'MORTGAGE_TILE', tileIndex: tile.index })}
                                  className="rounded-lg border border-[#334155] px-2 py-1 text-[10px] text-[#CBD5E1] cursor-pointer"
                                >
                                  Mort +${getMortgageValue(tile.price)}
                                </button>
                              )}
                              {allowUnmort && (
                                <button
                                  type="button"
                                  onClick={() => dispatch({ type: 'UNMORTGAGE_TILE', tileIndex: tile.index })}
                                  className="rounded-lg border border-[#5EEAD4]/50 px-2 py-1 text-[10px] text-[#5EEAD4] cursor-pointer"
                                >
                                  Lift -${getUnmortgageCost(tile.price)}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Fuel Depots & Technical Utilities */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#232A38] bg-[#0D111A] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#38BDF8]">Fuel & Energy Depots</span>
                <span className="font-mono text-[10px] text-[#94A3B8]">{ownedFuelCount}/4 owned</span>
              </div>
              <div className="space-y-1.5">
                {fuelDepots.map((tile) => {
                  const own = state.ownership[tile.index];
                  const owner = own?.ownerId ? getPlayerById(state, own.ownerId) : null;
                  const isMine = owner?.id === viewedPlayer.id;
                  return (
                    <div
                      key={tile.index}
                      className={`rounded-xl border px-3 py-1.5 flex items-center justify-between text-xs ${
                        isMine ? 'border-[#38BDF8]/40 bg-[#12202B]' : 'border-[#1C222E] opacity-60'
                      }`}
                    >
                      <span className="text-[#F1F5F9]">{tile.name}</span>
                      <span className="text-[10px] text-[#94A3B8]">
                        {isMine ? (own?.mortgaged ? 'Mortgaged' : 'Owned') : owner ? owner.name : `$${tile.price}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#232A38] bg-[#0D111A] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#C084FC]">Technical Utilities</span>
                <span className="font-mono text-[10px] text-[#94A3B8]">{ownedUtilCount}/2 owned</span>
              </div>
              <div className="space-y-1.5">
                {utilities.map((tile) => {
                  const own = state.ownership[tile.index];
                  const owner = own?.ownerId ? getPlayerById(state, own.ownerId) : null;
                  const isMine = owner?.id === viewedPlayer.id;
                  return (
                    <div
                      key={tile.index}
                      className={`rounded-xl border px-3 py-1.5 flex items-center justify-between text-xs ${
                        isMine ? 'border-[#C084FC]/40 bg-[#1F152B]' : 'border-[#1C222E] opacity-60'
                      }`}
                    >
                      <span className="text-[#F1F5F9]">{tile.name}</span>
                      <span className="text-[10px] text-[#94A3B8]">
                        {isMine ? (own?.mortgaged ? 'Mortgaged' : 'Owned') : owner ? owner.name : `$${tile.price}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
