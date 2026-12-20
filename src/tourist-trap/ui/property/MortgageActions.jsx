/* ============================================================================
   TOURIST TRAP — MORTGAGE ACTIONS (Patch 3)
   The same one-click buttons wherever an owned site shows up (Portfolio
   cards and the Tile Inspector, from the 2D board or a 3D click):
     Mortgage (+$X)      the bank lends the site's mortgage value
     Unmortgage (-$Y)    buy it back (opens the Payment Drawer for the bills)
   and, when the set's VIP Ticket Tiers stand in the way, the hint
   "Sell VIP tiers first" with a Sell VIP (+$Z) button that sells one tier
   of the whole set back to the bank.
   ============================================================================ */

import { cashOfPlayer, mortgageCheck, sellUpgradeCheck, unmortgageCheck, vipBlocksMortgage } from '../../engine/selectors.js';
import Button from '../common/Button.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

/**
 * @param {object} props
 * @param {object} props.game
 * @param {string} props.playerId the viewer (the site's owner)
 * @param {number} props.index tile index
 * @param {(index:number)=>void} props.onMortgage
 * @param {(index:number, cost:number)=>void} props.onUnmortgage
 * @param {(setId:string)=>void} props.onSellUpgrade
 * @param {boolean} [props.stacked] hint under the buttons instead of beside them
 */
export default function MortgageActions({ game, playerId, index, onMortgage, onUnmortgage, onSellUpgrade, stacked = false }) {
  const tile = game.board.tiles[index];
  const own = game.ownership[index];
  if (!own || own.owner !== playerId) return null;
  const player = game.players.find((p) => p.id === playerId);

  if (own.mortgaged) {
    const u = unmortgageCheck(game, playerId, index);
    const short = !player || cashOfPlayer(player) < u.cost;
    return (
      <Button size="sm" variant="ghost" disabled={!u.ok || short} title={short ? `You need ${money(u.cost)} in cash` : undefined} onClick={() => onUnmortgage(index, u.cost)}>
        Unmortgage (-{money(u.cost)})
      </Button>
    );
  }

  if (vipBlocksMortgage(game, playerId, index)) {
    const sell = sellUpgradeCheck(game, playerId, tile.setId);
    return (
      <span className={`flex ${stacked ? 'flex-col items-end' : 'flex-wrap items-center justify-end'} gap-1.5`}>
        <span className="text-[11px] text-[#FDE68A]">Sell VIP tiers first</span>
        <Button size="sm" variant="ghost" disabled={!sell.ok} title="Sells one VIP Ticket Tier of the whole set back to the bank" onClick={() => onSellUpgrade(tile.setId)}>
          Sell VIP (+{money(sell.refund ?? 0)})
        </Button>
      </span>
    );
  }

  const m = mortgageCheck(game, playerId, index);
  return (
    <Button size="sm" variant="ghost" disabled={!m.ok} title={m.ok ? undefined : m.reason} onClick={() => onMortgage(index)}>
      Mortgage (+{money(m.ok ? m.value : tile.mortgageValue)})
    </Button>
  );
}
