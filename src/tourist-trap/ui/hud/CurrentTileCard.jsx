/* ============================================================================
   TOURIST TRAP — CURRENT TILE CARD (Patch 4A)
   A compact card pinned to a corner of the board: the tile the active
   traveler stands on right now (name, country, owner, and its fee or
   effect), so nobody loses track of where they landed, even deep in the
   3D street view. Tap it to open the full Tile Inspector.
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import { tilePreview, tileTitle } from '../../engine/previews.js';
import { isOwnable } from '../../engine/selectors.js';
import { GlyphIcon } from '../board/LandmarkGlyph.jsx';

const TONE_TEXT = {
  fee: 'text-[#FCA5A5]',
  risk: 'text-[#FDE68A]',
  buy: 'text-[#5EEAD4]',
  good: 'text-[#86EFAC]',
  own: 'text-[#A5B4FC]',
  free: 'text-[#94A3B8]',
};

/**
 * @param {object} props
 * @param {object} props.game
 * @param {string|null} props.playerId the traveler to follow (the active one)
 * @param {number|null} props.index the tile their token stands on (animated position)
 * @param {(index:number)=>void} props.onInspect
 * @param {string} [props.className] placement over the board
 */
export default function CurrentTileCard({ game, playerId, index, onInspect, className = '' }) {
  if (index === null || index === undefined || !playerId) return null;
  const player = game.players.find((p) => p.id === playerId);
  const tile = game.board.tiles[index];
  if (!player || !tile) return null;
  const preview = tilePreview(game, playerId, index);
  const own = isOwnable(tile) ? game.ownership[index] : null;
  const owner = own ? game.players.find((p) => p.id === own.owner) : null;
  const place = tile.kind === 'airport' ? tile.name : tile.country || null;
  return (
    <button
      type="button"
      onClick={() => onInspect(index)}
      className={`pointer-events-auto absolute z-20 w-[min(46vw,220px)] rounded-xl border border-[#2A303B] bg-[#0B0D11]/88 px-2.5 py-2 text-left shadow-[0_10px_28px_-12px_rgba(0,0,0,0.8)] backdrop-blur hover:border-[#5EEAD4]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70 ${className}`}
      title="Open the tile inspector"
      aria-label={`${player.name} is on ${tile.name}. ${preview.summary}. Open the tile inspector.`}
    >
      <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-[#64748B]">
        <span className="h-2 w-2 rounded-full" style={{ background: playerColorHex(player.color) }} aria-hidden="true" />
        <span className="truncate">{player.name} is on</span>
      </span>
      <span className="mt-1 flex items-center gap-1.5">
        <GlyphIcon glyph={tile.glyph} className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
        <span className="truncate text-sm font-semibold text-[#F1F5F9]">
          {tile.flag ? `${tile.flag} ` : ''}
          {tileTitle(tile)}
        </span>
      </span>
      {place && <span className="block truncate text-[11px] text-[#94A3B8]">{place}</span>}
      {isOwnable(tile) && (
        <span className="mt-0.5 block truncate text-[11px] text-[#CBD5E1]">
          {owner ? (
            <>
              Owner: <span style={{ color: playerColorHex(owner.color) }}>{owner.name}</span>
              {own.mortgaged ? ' · mortgaged' : ''}
            </>
          ) : (
            'Owner: none (for sale)'
          )}
        </span>
      )}
      <span className={`mt-0.5 block text-[11px] font-medium leading-snug ${TONE_TEXT[preview.tone] ?? TONE_TEXT.free}`}>{preview.label}</span>
    </button>
  );
}
