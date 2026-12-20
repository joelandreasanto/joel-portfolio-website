/* ============================================================================
   TOURIST TRAP — PORTFOLIO PANEL
   Owned sites grouped by color set with VIP Ticket upgrade controls
   (whole set moves one tier at a time), sell-backs and mortgages.

   Patch 3: every owned card carries Mortgage (+$X) / Unmortgage (-$Y), or
   "Sell VIP tiers first" with Sell VIP (+$Z) when the set's tiers block the
   mortgage (MortgageActions.jsx, shared with the Tile Inspector).
   Patch 4A: set-progress pips (who holds each site of the set, "2/3 owned").
   ============================================================================ */

import { MAX_VIP_LEVEL, VIP_TIERS } from '../../config/economy.js';
import { cashOfPlayer, ownedIndices, ownsFullSet, sellUpgradeCheck, setLevel, upgradeCheck } from '../../engine/selectors.js';
import { GlyphIcon } from '../board/LandmarkGlyph.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import SetPips from '../common/SetPips.jsx';
import MortgageActions from './MortgageActions.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

function SiteRow({ game, index, playerId, canAct, onMortgage, onUnmortgage, onSellUpgrade, onInspect }) {
  const tile = game.board.tiles[index];
  const own = game.ownership[index];
  return (
    <li className="flex items-center gap-2 py-1">
      <button type="button" onClick={() => onInspect(index)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm text-[#CBD5E1] hover:text-white">
        <GlyphIcon glyph={tile.glyph} className="h-4 w-4 shrink-0 text-[#94A3B8]" />
        <span className={`truncate ${own.mortgaged ? 'text-[#64748B] line-through' : ''}`}>
          {tile.flag ? `${tile.flag} ` : ''}
          {tile.kind === 'airport' ? `${tile.code} · ${tile.city}` : tile.short}
        </span>
      </button>
      {canAct && <MortgageActions game={game} playerId={playerId} index={index} onMortgage={onMortgage} onUnmortgage={onUnmortgage} onSellUpgrade={onSellUpgrade} />}
    </li>
  );
}

export default function PortfolioPanel({ game, playerId, canAct, onUpgrade, onSellUpgrade, onMortgage, onUnmortgage, onInspect }) {
  const player = game.players.find((p) => p.id === playerId);
  const owned = ownedIndices(game, playerId);
  if (!player) return null;
  if (!owned.length) return <p className="py-2 text-sm text-[#64748B]">No sites yet. Land on an unowned attraction, hub or utility to buy it.</p>;

  const cash = cashOfPlayer(player);
  const sets = game.board.sets.filter((s) => s.tileIndices.some((i) => game.ownership[i]?.owner === playerId));
  const others = owned.filter((i) => game.board.tiles[i].kind !== 'attraction');
  const rowProps = { game, playerId, canAct, onMortgage, onUnmortgage, onSellUpgrade, onInspect };

  return (
    <div className="space-y-3">
      {sets.map((set) => {
        const mine = set.tileIndices.filter((i) => game.ownership[i]?.owner === playerId);
        const full = ownsFullSet(game, playerId, set.id);
        const level = full ? setLevel(game, set.id) : 0;
        const up = upgradeCheck(game, playerId, set.id);
        const down = sellUpgradeCheck(game, playerId, set.id);
        return (
          <div key={set.id} className="rounded-xl border border-[#2A303B] bg-[#14171D] p-2.5">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm" style={{ background: set.color.hex }} />
              <span className="flex-1 text-sm font-medium text-[#F1F5F9]">{set.name}</span>
              <MicroLabel tone={full ? 'accent' : 'dim'}>{full ? VIP_TIERS[level].short : `${mine.length}/${set.size} owned`}</MicroLabel>
            </div>
            <div className="mt-1">
              <SetPips game={game} set={set} playerId={playerId} />
            </div>
            {full && (
              <div className="mt-1.5 flex items-center gap-1">
                {VIP_TIERS.map((t) => (
                  <span key={t.level} title={t.name} className={`h-1.5 flex-1 rounded-full ${t.level <= level ? (level === MAX_VIP_LEVEL ? 'bg-[#E9CF8F]' : 'bg-[#5EEAD4]') : 'bg-[#2A303B]'}`} />
                ))}
              </div>
            )}
            <ul className="mt-1">
              {mine.map((i) => (
                <SiteRow key={i} index={i} {...rowProps} />
              ))}
            </ul>
            {full && canAct && (
              <div className="mt-1 flex flex-wrap gap-2 border-t border-[#2A303B] pt-2">
                {level < MAX_VIP_LEVEL && (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={!up.ok || cash < up.cost}
                    title={up.ok ? undefined : up.reason}
                    onClick={() => onUpgrade(set.id, up.cost)}
                  >
                    {VIP_TIERS[level + 1].short} · {up.ok ? money(up.cost) : '—'}
                  </Button>
                )}
                {level > 0 && (
                  <Button size="sm" variant="ghost" disabled={!down.ok} onClick={() => onSellUpgrade(set.id)}>
                    Sell tier +{money(down.refund)}
                  </Button>
                )}
                {!up.ok && level < MAX_VIP_LEVEL && <span className="self-center text-[11px] text-[#64748B]">{up.reason}</span>}
              </div>
            )}
          </div>
        );
      })}
      {others.length > 0 && (
        <div className="rounded-xl border border-[#2A303B] bg-[#14171D] p-2.5">
          <MicroLabel>Hubs & utilities</MicroLabel>
          <ul className="mt-1">
            {others.map((i) => (
              <SiteRow key={i} index={i} {...rowProps} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
