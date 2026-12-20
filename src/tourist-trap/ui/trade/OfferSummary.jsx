/* ============================================================================
   TOURIST TRAP — OFFER SUMMARY
   Shows what each side of a trade puts on the table: sites (with their color
   set and cost basis: original purchase price + VIP upgrades invested),
   cash, keepable cards and Free-Stay Vouchers.
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import { costBasis, setById, siteLabel } from '../../engine/selectors.js';
import { KEEP_CARD_KINDS, KEEP_CARD_LABELS, sideIsEmpty } from '../../engine/trading.js';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const CARD_ICONS = { teleferico: '🚡', immunity: '🛡️' };

/** Colored swatch that identifies a site (set color, or a hub / utility mark). */
export function SiteSwatch({ game, index }) {
  const tile = game.board.tiles[index];
  if (tile.kind === 'attraction') {
    return <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: setById(game, tile.setId).color.hex }} aria-hidden="true" />;
  }
  return <span aria-hidden="true">{tile.kind === 'airport' ? '✈️' : '⚡'}</span>;
}

/** "Bought $260 · Upgrades $150 · Total $410" (hubs and utilities carry no upgrades). */
export function CostBasis({ game, index, compact = false, className = '' }) {
  const basis = costBasis(game, index);
  if (!basis) return null;
  const tile = game.board.tiles[index];
  const parts =
    tile.kind === 'attraction'
      ? [`Bought ${money(basis.bought)}`, `${compact ? 'Upg' : 'Upgrades'} ${money(basis.upgrades)}`, `Total ${money(basis.total)}`]
      : [`Bought ${money(basis.bought)}`];
  return <span className={`block font-mono text-[10px] leading-tight text-[#94A3B8] ${className}`}>{parts.join(' · ')}</span>;
}

function Chip({ children, tone = 'default' }) {
  const tones = {
    default: 'border-[#2A303B] bg-[#0F1217] text-[#CBD5E1]',
    cash: 'border-[#5EEAD4]/35 bg-[#5EEAD4]/[0.06] text-[#5EEAD4]',
    gold: 'border-[#E8B75A]/40 bg-[#E8B75A]/[0.07] text-[#F2D394]',
  };
  return <span className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2 py-0.5 text-xs ${tones[tone]}`}>{children}</span>;
}

export function SideChips({ game, side }) {
  if (sideIsEmpty(side)) return <span className="text-xs text-[#64748B]">Nothing</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {side.tiles.map((i) => {
        const tile = game.board.tiles[i];
        return (
          <span key={`t${i}`} className="inline-flex max-w-full flex-col gap-0.5 rounded-lg border border-[#2A303B] bg-[#0F1217] px-2 py-1 text-xs text-[#CBD5E1]">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <SiteSwatch game={game} index={i} />
              <span className="truncate">{siteLabel(tile)}</span>
              {game.ownership[i]?.mortgaged && <span className="font-mono text-[9px] uppercase text-[#64748B]">mortgaged</span>}
            </span>
            <CostBasis game={game} index={i} />
          </span>
        );
      })}
      {side.cash > 0 && <Chip tone="cash">💵 {money(side.cash)}</Chip>}
      {KEEP_CARD_KINDS.filter((k) => side.cards[k] > 0).map((k) => (
        <Chip key={k} tone="gold">
          {CARD_ICONS[k]} {KEEP_CARD_LABELS[k]}
          {side.cards[k] > 1 ? ` ×${side.cards[k]}` : ''}
        </Chip>
      ))}
      {side.vouchers.map((v) => (
        <Chip key={`v${v.tileIndex}`} tone="gold">
          🎟️ {v.uses} free visit{v.uses === 1 ? '' : 's'} · {siteLabel(game.board.tiles[v.tileIndex])}
        </Chip>
      ))}
    </div>
  );
}

function PartyName({ player, viewerId }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
      <span className="h-2 w-2 rounded-full" style={{ background: playerColorHex(player.color) }} aria-hidden="true" />
      {player.id === viewerId ? 'You give' : `${player.name} gives`}
    </span>
  );
}

export default function OfferSummary({ game, offer, viewerId }) {
  const from = game.players.find((p) => p.id === offer.from);
  const to = game.players.find((p) => p.id === offer.to);
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="min-w-0 space-y-1">
        <PartyName player={from} viewerId={viewerId} />
        <SideChips game={game} side={offer.give} />
      </div>
      <div className="min-w-0 space-y-1">
        <PartyName player={to} viewerId={viewerId} />
        <SideChips game={game} side={offer.get} />
      </div>
    </div>
  );
}
