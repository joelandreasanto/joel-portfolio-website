/* ============================================================================
   TOURIST TRAP — RAISE CASH (Patch 3)
   Shown inside the Payment Drawer when a payment is more than the cash in
   hand: every sellable VIP Ticket Tier and every site the bank will take a
   mortgage on, each one click away, with a running tally of what is still
   missing. Sites whose set still carries VIP tiers are listed as blocked
   ("Sell VIP tiers first"). The drawer's own Pay button lights up as soon
   as the cash covers the bill.
   ============================================================================ */

import { raiseCashOptions } from '../../engine/selectors.js';
import { GlyphIcon } from '../board/LandmarkGlyph.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const siteName = (tile) => (tile.kind === 'airport' ? `${tile.code} · ${tile.city}` : tile.short);

/**
 * @param {object} props
 * @param {object} props.game
 * @param {string} props.playerId the payer
 * @param {number} props.missing how much cash is still missing
 * @param {(index:number)=>void} props.onMortgage
 * @param {(setId:string)=>void} props.onSellUpgrade
 */
export default function RaiseCash({ game, playerId, missing, onMortgage, onSellUpgrade }) {
  const { vip, mortgages, blocked, total } = raiseCashOptions(game, playerId);
  const tiles = game.board.tiles;
  const nothing = !vip.length && !mortgages.length;
  return (
    <section aria-label="Raise Cash" className="mt-3 rounded-lg border border-[#2A303B] bg-[#14171D] p-2.5 text-[#CBD5E1]">
      <div className="flex items-center justify-between gap-2">
        <MicroLabel tone="accent">Raise Cash</MicroLabel>
        <span className="text-[11px] text-[#94A3B8]">{nothing ? 'Nothing left to sell or mortgage' : `Up to ${money(total)} available`}</span>
      </div>
      {vip.length > 0 && (
        <>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">VIP Ticket Tiers</p>
          <ul className="mt-1 space-y-1">
            {vip.map((v) => (
              <li key={v.setId} className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: v.color }} />
                <span className="min-w-0 flex-1 truncate">
                  {v.name} · tier {v.level}
                </span>
                <Button size="sm" variant="secondary" onClick={() => onSellUpgrade(v.setId)}>
                  Sell VIP (+{money(v.refund)})
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
      {mortgages.length > 0 && (
        <>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Mortgage a site</p>
          <ul className="mt-1 max-h-48 space-y-1 overflow-y-auto pr-1">
            {mortgages.map((m) => (
              <li key={m.index} className="flex items-center gap-2 text-sm">
                <GlyphIcon glyph={tiles[m.index].glyph} className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                <span className="min-w-0 flex-1 truncate">
                  {tiles[m.index].flag ? `${tiles[m.index].flag} ` : ''}
                  {siteName(tiles[m.index])}
                </span>
                <Button size="sm" variant="secondary" onClick={() => onMortgage(m.index)}>
                  Mortgage (+{money(m.value)})
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
      {blocked.length > 0 && (
        <p className="mt-2 text-[11px] leading-snug text-[#FDE68A]">Sell VIP tiers first to mortgage {blocked.map((i) => siteName(tiles[i])).join(', ')}.</p>
      )}
      {!nothing && missing > 0 && total < missing && <p className="mt-2 text-[11px] text-[#FCA5A5]">Even everything here leaves you {money(missing - total)} short.</p>}
    </section>
  );
}
