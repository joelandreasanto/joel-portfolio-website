/* ============================================================================
   TOURIST TRAP — SET-PROGRESS PIPS (Patch 4A)
   One pip per site of a color set: filled in the owner's color when owned
   (yours carry a bright ring), hollow while still for sale, with "2/3
   owned" beside it. Used by the Portfolio and the Ownership legend.
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';

/**
 * @param {object} props
 * @param {object} props.game
 * @param {object} props.set a board color set ({ tileIndices, size, color })
 * @param {string|null} [props.playerId] whose progress the count shows
 * @param {boolean} [props.showCount]
 * @param {number} [props.size] pip diameter in px
 */
export default function SetPips({ game, set, playerId = null, showCount = true, size = 9 }) {
  const mine = playerId ? set.tileIndices.filter((i) => game.ownership[i]?.owner === playerId).length : 0;
  return (
    <span className="inline-flex items-center gap-1" aria-label={playerId ? `${mine} of ${set.size} owned` : undefined}>
      {set.tileIndices.map((i) => {
        const own = game.ownership[i];
        const owner = own ? game.players.find((p) => p.id === own.owner) : null;
        const color = owner ? playerColorHex(owner.color) : null;
        const yours = owner && owner.id === playerId;
        return (
          <span
            key={i}
            title={`${game.board.tiles[i].short}: ${owner ? `${owner.name}${own.mortgaged ? ' (mortgaged)' : ''}` : 'for sale'}`}
            className="inline-block rounded-full"
            style={{
              width: size,
              height: size,
              background: color ?? 'transparent',
              border: `1.5px solid ${color ?? set.color.hex}`,
              opacity: own?.mortgaged ? 0.45 : 1,
              boxShadow: yours ? `0 0 0 1.5px #0B0D11, 0 0 0 3px ${color}` : undefined,
            }}
          />
        );
      })}
      {showCount && playerId && (
        <span className={`ml-0.5 font-mono text-[10px] ${mine === set.size ? 'text-[#5EEAD4]' : 'text-[#94A3B8]'}`}>
          {mine}/{set.size} owned
        </span>
      )}
    </span>
  );
}
