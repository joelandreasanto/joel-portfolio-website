/* ============================================================================
   TOURIST TRAP — OWNERSHIP MAP LEGEND
   Compact key for the Ownership Map: each traveler's color with the number
   of sites they own, plus what is still for sale. Patch 4A: set-progress
   pips for every color set ("2/3 owned" for the traveler on this screen).
   Patch 4C: collapsible. Folded it is a small chip under the board toolbar
   (each traveler's color and site count) so it never covers the board;
   open or folded is remembered (prefs.ownershipLegendOpen, folded by default).
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import { isOwnable } from '../../engine/selectors.js';
import SetPips from '../common/SetPips.jsx';

/**
 * @param {object} props
 * @param {object} props.game
 * @param {string|null} [props.viewerId] counts "2/3 owned" for this traveler
 * @param {boolean} [props.open] show the full key (otherwise a small chip)
 * @param {(open:boolean) => void} [props.onToggle]
 */
export default function OwnershipLegend({ game, viewerId = null, open = false, onToggle }) {
  const counts = {};
  let unowned = 0;
  for (const tile of game.board.tiles) {
    if (!isOwnable(tile)) continue;
    const own = game.ownership[tile.index];
    if (own) counts[own.owner] = (counts[own.owner] || 0) + 1;
    else unowned += 1;
  }
  const rows = game.players.filter((p) => !p.bankrupt || counts[p.id]);
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onToggle?.(true)}
        aria-expanded="false"
        title="Show the Ownership Map key"
        className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#2A303B] bg-[#0B0D11]/85 px-2.5 py-1 text-[11px] text-[#94A3B8] backdrop-blur hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70"
      >
        <span className="font-mono text-[9px] uppercase tracking-[0.18em]">Key</span>
        {rows.map((p) => (
          <span key={p.id} className="flex items-center gap-0.5" title={`${p.name}: ${counts[p.id] || 0} sites`}>
            <span className="h-2 w-2 rounded-sm" style={{ background: playerColorHex(p.color) }} aria-hidden="true" />
            <span className="font-mono text-[10px] text-[#CBD5E1]">{counts[p.id] || 0}</span>
          </span>
        ))}
        <span aria-hidden="true">▾</span>
      </button>
    );
  }
  return (
    <div className="tt-fade-in pointer-events-auto w-52 rounded-xl border border-[#2A303B] bg-[#0B0D11]/85 px-2.5 py-2 text-[11px] backdrop-blur" aria-label="Ownership Map legend">
      <div className="mb-1 flex items-center justify-between">
        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#64748B]">Ownership map</p>
        <button
          type="button"
          onClick={() => onToggle?.(false)}
          aria-expanded="true"
          title="Fold the key away"
          className="-mr-1 rounded px-1.5 text-[#94A3B8] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70"
        >
          ▴ <span className="font-mono text-[9px] uppercase tracking-[0.18em]">Fold</span>
        </button>
      </div>
      <ul className="space-y-0.5">
        {rows.map((p) => (
          <li key={p.id} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: playerColorHex(p.color) }} aria-hidden="true" />
            <span className="max-w-[7.5rem] truncate text-[#E2E8F0]">{p.name}</span>
            <span className="ml-auto pl-2 font-mono text-[#94A3B8]">{counts[p.id] || 0}</span>
          </li>
        ))}
        <li className="flex items-center gap-1.5 border-t border-[#2A303B] pt-0.5 text-[#64748B]">
          <span className="h-2.5 w-2.5 shrink-0 rounded-sm border border-[#3B4352]" aria-hidden="true" />
          For sale
          <span className="ml-auto pl-2 font-mono">{unowned}</span>
        </li>
      </ul>
      <p className="mb-1 mt-2 font-mono text-[9px] uppercase tracking-[0.18em] text-[#64748B]">Color sets{viewerId ? ' · yours ringed' : ''}</p>
      <ul className="tt-scroll max-h-32 space-y-0.5 overflow-y-auto pr-1">
        {game.board.sets.map((set) => (
          <li key={set.id} className="flex items-center gap-1.5" title={set.name}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: set.color.hex }} aria-hidden="true" />
            <SetPips game={game} set={set} playerId={viewerId} size={8} />
          </li>
        ))}
      </ul>
    </div>
  );
}
