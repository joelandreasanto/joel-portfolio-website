/* ============================================================================
   TOURIST TRAP — LIVE AUCTIONS (Section 3, lobby toggle, Off by default)
   Declining an unowned site starts a 10-second bidding war on the world
   clock. Anti-cheese rules: the traveler who declined sits it out (no
   passing at list price to grab the site cheaper), and bidding opens at a
   reserve of 50% of the list price, rounded to the nearest $5. Bids must
   beat the top bid and cannot exceed the bidder's cash. When the hammer
   falls the best bid its bidder can still cover wins; the winner pays the
   bank through the Payment Drawer and receives the site. With no bid at or
   above the reserve the site stays unowned.
   ============================================================================ */

import { AUCTION_DURATION_MS, AUCTION_RESERVE_SHARE, AUCTION_RESERVE_STEP, AUCTION_START_BID } from '../config/rules.js';
import { RuleError, cashOf, getPlayer } from './banking.js';
import { botQuip } from './chat.js';
import { frontDecision, pushDecision, removeDecision, requestPayment } from './decisions.js';
import { bumpStat, fmt, log, nextSeq } from './ledger.js';
import { alivePlayers, tileAt } from './selectors.js';

/** The opening (reserve) bid for a site: 50% of its list price, to the nearest $5. */
export function auctionReserve(tile) {
  const half = Math.round((tile.price * AUCTION_RESERVE_SHARE) / AUCTION_RESERVE_STEP) * AUCTION_RESERVE_STEP;
  return Math.max(AUCTION_START_BID, half);
}

/** Travelers allowed to bid in the running auction (everyone still in the trip but the decliner). */
export function auctionBidders(g) {
  const a = g.auction;
  if (!a) return [];
  return alivePlayers(g).filter((p) => p.id !== a.decliner);
}

export const canBid = (g, playerId) => auctionBidders(g).some((p) => p.id === playerId);

export function startAuction(g, tileIndex, declinerId) {
  const tile = tileAt(g, tileIndex);
  const reserve = auctionReserve(tile);
  const decliner = getPlayer(g, declinerId);
  const bidders = alivePlayers(g).filter((p) => p.id !== declinerId);
  if (!bidders.some((p) => cashOf(p) >= reserve)) {
    log(g, `🔨 No other traveler can cover the ${fmt(reserve)} reserve: ${tile.name} stays on the market.`, { tone: 'info', kind: 'auction' });
    return;
  }
  const id = `a${nextSeq(g)}`;
  g.auction = {
    id,
    tileIndex,
    decliner: declinerId,
    reserve,
    startedAt: g.world.clockMs,
    endsAt: g.world.clockMs + AUCTION_DURATION_MS,
    highBid: 0,
    highBidder: null,
    bids: [],
  };
  pushDecision(g, { type: 'auction', playerId: declinerId, tileIndex, auctionId: id });
  log(
    g,
    `🔨 Live auction! ${tile.name} goes under the hammer: bidding opens at the ${fmt(reserve)} reserve (50% of list), ${AUCTION_DURATION_MS / 1000} seconds on the clock. ${decliner.name} passed on it and sits this one out.`,
    { tone: 'event', kind: 'auction' },
  );
}

/** The lowest bid the table accepts right now. */
export function minimumBid(g) {
  const a = g.auction;
  if (!a) return AUCTION_START_BID;
  if (a.highBidder) return a.highBid + 1;
  return a.reserve ?? auctionReserve(tileAt(g, a.tileIndex));
}

export const auctionMsLeft = (g) => (g.auction ? Math.max(0, g.auction.endsAt - g.world.clockMs) : 0);
export const auctionDue = (g) => Boolean(g.auction) && g.world.clockMs >= g.auction.endsAt;

export function placeBid(g, playerId, rawAmount) {
  const a = g.auction;
  const front = frontDecision(g);
  if (!a || !front || front.type !== 'auction' || front.auctionId !== a.id) throw new RuleError('No auction is running');
  if (auctionDue(g)) throw new RuleError('The hammer has already fallen');
  const p = getPlayer(g, playerId);
  if (p.bankrupt) throw new RuleError(`${p.name} is out of the trip`);
  if (a.decliner === playerId) throw new RuleError('You passed on this site at list price, so you sit this auction out');
  if (a.highBidder === playerId) throw new RuleError('You already hold the top bid');
  const amount = Math.floor(Number(rawAmount));
  if (!Number.isFinite(amount)) throw new RuleError('Enter a bid');
  const min = minimumBid(g);
  if (amount < min) throw new RuleError(a.highBidder ? `Bid at least ${fmt(min)}` : `Bid at least the ${fmt(min)} reserve`);
  if (amount > cashOf(p)) throw new RuleError(`Bids are capped by your cash (${fmt(cashOf(p))})`);
  a.highBid = amount;
  a.highBidder = playerId;
  a.bids.push({ playerId, amount, at: g.world.clockMs, seq: g.seq });
}

/** Hammer falls: settle the sale (or not) and hand the turn back. */
export function closeAuction(g) {
  const a = g.auction;
  if (!a) return;
  g.auction = null;
  const front = frontDecision(g);
  if (front && front.type === 'auction') removeDecision(g, front.id);
  else g.pending = g.pending.filter((d) => d.type !== 'auction');
  const tile = tileAt(g, a.tileIndex);

  // Best bid first; a bidder who can no longer cover their bid is passed over.
  // Bids below the reserve or from the decliner never count (older saves).
  const reserve = a.reserve ?? 0;
  const ranked = a.bids.filter((b) => b.amount >= reserve && b.playerId !== a.decliner).sort((x, y) => y.amount - x.amount || x.seq - y.seq);
  const passedOver = new Set();
  let win = null;
  for (const bid of ranked) {
    const p = getPlayer(g, bid.playerId);
    if (!p.bankrupt && cashOf(p) >= bid.amount) {
      win = bid;
      break;
    }
    passedOver.add(p.name);
  }
  if (!win) {
    log(g, `🔨 No bid met the ${fmt(reserve || auctionReserve(tile))} reserve: ${tile.name} stays unowned.`, { tone: 'info', kind: 'auction' });
    return;
  }
  const winner = getPlayer(g, win.playerId);
  const skipped = passedOver.size ? ` (${[...passedOver].join(', ')} could no longer cover their bid)` : '';
  log(g, `🔨 Sold! ${winner.name} wins ${tile.name} for ${fmt(win.amount)}${skipped}.`, { playerId: winner.id, tone: 'good', kind: 'auction' });
  bumpStat(g, winner.id, 'auctionsWon');
  requestPayment(g, {
    playerId: winner.id,
    amount: win.amount,
    to: { kind: 'bank' },
    category: 'purchase',
    reason: `${tile.name} (live auction)`,
    front: true,
    effects: [{ type: 'grantTile', playerId: winner.id, index: a.tileIndex, paid: win.amount }],
  });
  botQuip(g, winner.id, 'auctionWin');
}
