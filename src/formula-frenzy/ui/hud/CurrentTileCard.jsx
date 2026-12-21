import React, { useState } from 'react';
import { calculateLandingFee, getPlayerById } from '../../engine/selectors.js';
import { formatMoney } from '../../engine/banking.js';

/**
 * Compact collapsible Current Tile card pinned to the top-left corner of the
 * board (both 3D and 2D), inspired by Tourist Trap's CurrentTileCard.
 */
export function CurrentTileCard({ state, animPositions, onInspect }) {
  const [collapsed, setCollapsed] = useState(false);

  const active = state.players[state.currentTurnIndex];
  if (!active) return null;
  const tileIdx = animPositions?.[active.id] ?? active.position;
  const tile = state.board[tileIdx];
  if (!tile) return null;

  const own = tile.ownable ? state.ownership[tileIdx] : null;
  const owner = own?.ownerId ? getPlayerById(state, own.ownerId) : null;

  let summary = tile.shortName;
  let summaryClass = 'text-[#94A3B8]';

  if (tile.ownable) {
    if (!owner) {
      summary = `For sale · ${formatMoney(tile.price)}`;
      summaryClass = 'text-[#5EEAD4]';
    } else if (owner.id === active.id) {
      summary = own.mortgaged ? 'Your track (mortgaged)' : 'Your track';
      summaryClass = 'text-[#A5B4FC]';
    } else if (own.mortgaged) {
      summary = 'Mortgaged · No fee';
      summaryClass = 'text-[#94A3B8]';
    } else {
      const fee = calculateLandingFee(state, tileIdx, state.lastDice?.total || 7);
      summary = `Fee due · ${formatMoney(fee)}`;
      summaryClass = 'text-[#FCA5A5]';
    }
  } else if (tile.type === 'start') {
    summary = 'Grid · +$200 pass / +$400 exact';
    summaryClass = 'text-[#86EFAC]';
  } else if (tile.type === 'pitLane') {
    summary = active.inPit ? 'In Mandatory Repair' : 'Pit Wall · Just visiting';
    summaryClass = active.inPit ? 'text-[#FDE68A]' : 'text-[#94A3B8]';
  } else if (tile.type === 'paddockClub') {
    summary = `Pot · ${formatMoney(state.paddockPot)}`;
    summaryClass = 'text-[#5EEAD4]';
  } else if (tile.type === 'gravelTrap') {
    summary = 'Tow straight to Pit Lane';
    summaryClass = 'text-[#FCA5A5]';
  } else if (tile.type === 'fine') {
    summary = `Fine · ${formatMoney(tile.fineAmount)}`;
    summaryClass = 'text-[#FCA5A5]';
  } else if (tile.type === 'stewards') {
    summary = 'Draw Race Control card';
    summaryClass = 'text-[#FDA4AF]';
  } else if (tile.type === 'teamRadio') {
    summary = 'Draw Team Radio card';
    summaryClass = 'text-[#FDE68A]';
  }

  if (collapsed) {
    return (
      <div className="pointer-events-auto absolute top-3 left-3 z-20 flex items-center gap-2 rounded-full border border-[#2A303B] bg-[#0B0E14]/90 px-3 py-1.5 backdrop-blur-md shadow-lg">
        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: active.colorHex }} />
        <button
          type="button"
          onClick={() => onInspect?.(tileIdx)}
          className="max-w-[140px] truncate text-xs font-medium text-[#F1F5F9] hover:text-[#5EEAD4] cursor-pointer"
        >
          {tile.name}
        </button>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title="Expand current section"
          className="rounded-md px-1 text-[11px] font-mono text-[#94A3B8] hover:text-white cursor-pointer"
        >
          +
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto absolute top-3 left-3 z-20 w-[min(48vw,232px)] rounded-2xl border border-[#2A303B] bg-[#0B0E14]/90 backdrop-blur-md p-3 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: active.colorHex }} />
          <span className="truncate font-mono text-[9px] uppercase tracking-[0.16em] text-[#94A3B8]">
            {active.name} is on
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Collapse"
          className="rounded-md px-1.5 py-0.5 text-[11px] font-mono text-[#94A3B8] hover:text-white cursor-pointer"
        >
          –
        </button>
      </div>

      <button
        type="button"
        onClick={() => onInspect?.(tileIdx)}
        className="mt-1.5 block w-full text-left group cursor-pointer"
        title="Inspect section details"
      >
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: tile.color }} />
          <span className="truncate text-sm font-semibold text-[#F8FAFC] group-hover:text-[#5EEAD4] transition">
            {tile.name}
          </span>
          <span className="ml-auto font-mono text-[10px] text-[#64748B]">#{tile.index}</span>
        </div>

        {tile.country && (
          <div className="text-[11px] text-[#94A3B8] truncate">{tile.country}</div>
        )}

        {tile.ownable && (
          <div className="mt-0.5 text-[11px] text-[#CBD5E1] truncate">
            Owner:{' '}
            {owner ? (
              <span className="font-medium" style={{ color: owner.colorHex }}>
                {owner.name}
              </span>
            ) : (
              <span className="text-[#94A3B8]">None</span>
            )}
          </div>
        )}

        <div className={`mt-0.5 text-[11px] font-medium ${summaryClass}`}>{summary}</div>
      </button>
    </div>
  );
}
