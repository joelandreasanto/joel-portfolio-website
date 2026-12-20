/* ============================================================================
   TOURIST TRAP — BOT BIDDER (Live Auctions)
   Each bot has a ceiling for the site under the hammer: what it adds to the
   bot's holdings (set synergies included) at a discount, plus a blocking
   premium when one rival is a single site away from the full set, capped by
   cash above a small reserve. The bot with the most headroom raises the top
   bid by a step; bots never bid against themselves, and a bot that declined
   the site sits the auction out (the opening bid is the 50% reserve). Pure.
   ============================================================================ */

import { cashOf } from '../engine/banking.js';
import { canBid, minimumBid } from '../engine/auction.js';
import { ownedIndices, ownerOf, setById, tileAt } from '../engine/selectors.js';
import { strategicValue } from './botTrader.js';

const AUCTION_DISCOUNT = 0.85; // auctions are where bargains are found
const BLOCK_PREMIUM = 0.3;
const OPENING_SHARE = 0.3;
const RAISE_SHARE = 0.15;
const MIN_RAISE = 10;

const roundTo5 = (v) => Math.max(5, Math.round(v / 5) * 5);

export function auctionCeiling(g, bot, tileIndex, reserve) {
  const tile = tileAt(g, tileIndex);
  const owned = new Set(ownedIndices(g, bot.id));
  const withTile = new Set(owned).add(tileIndex);
  let worth = (strategicValue(g, withTile) - strategicValue(g, owned)) * AUCTION_DISCOUNT;
  if (tile.kind === 'attraction') {
    const set = setById(g, tile.setId);
    const others = set.tileIndices.filter((i) => i !== tileIndex).map((i) => ownerOf(g, i));
    const rival = others[0];
    if (rival && rival !== bot.id && others.every((o) => o === rival)) worth += tile.price * BLOCK_PREMIUM;
  }
  const spendable = cashOf(bot) - Math.min(reserve, 200);
  return Math.floor(Math.min(worth, spendable));
}

/** The next bot bid in the running auction, or null if no bot wants to raise. */
export function botBidAction(g, reserveOf) {
  const a = g.auction;
  if (!a) return null;
  const min = minimumBid(g);
  let best = null;
  for (const p of g.players) {
    if (!p.isBot || p.id === a.highBidder || !canBid(g, p.id)) continue;
    const ceiling = auctionCeiling(g, p, a.tileIndex, reserveOf(p));
    if (ceiling < min) continue;
    if (!best || ceiling > best.ceiling) best = { p, ceiling };
  }
  if (!best) return null;
  const tile = tileAt(g, a.tileIndex);
  const target = a.highBidder
    ? a.highBid + Math.max(MIN_RAISE, roundTo5(a.highBid * RAISE_SHARE))
    : Math.max(min, roundTo5(tile.price * OPENING_SHARE));
  const amount = Math.max(min, Math.min(best.ceiling, target));
  return { type: 'PLACE_BID', by: best.p.id, amount };
}
