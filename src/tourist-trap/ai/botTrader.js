/* ============================================================================
   TOURIST TRAP — BOT TRADER
   How bots read the Trade & Offer Table. A bot scores a deal by how much its
   holdings are worth to it before and after (full color sets count almost
   double, hubs and utilities grow with each one owned), the cash it keeps
   above its safety reserve, cards and vouchers, minus part of whatever extra
   the deal hands a rival (e.g. completing their set). Bots accept a fair-plus
   deal, counter once with a cash ask, and on their own turn propose at most
   the deals that complete one of their sets. Pure: never mutates state.
   ============================================================================ */

import { cashOf } from '../engine/banking.js';
import { KEEP_CARD_KINDS, emptySide, incomingOffers, offerProblem, outgoingOffers, recentlyTried } from '../engine/trading.js';
import { ownedIndices, ownerOf, playerById, rentFor, setLevel, tileAt } from '../engine/selectors.js';

const FULL_SET_FACTOR = 1.9;
const PARTIAL_SET_STEP = 0.12; // each extra tile of a set already owned
const HUB_STEP = 0.2;
const UTILITY_STEP = 0.4;
const MORTGAGED_FACE = 0.55; // a mortgaged site is worth its equity plus a little
const RIVAL_WEIGHT = 0.5; // share of a rival's synergy gain a bot holds against a deal
const RESERVE_PENALTY = 0.5; // extra weight on every dollar that dips below the reserve
const VOUCHER_USE_WEIGHT = 0.6; // expected share of a voucher visit actually used
const CARD_VALUE = { teleferico: 50, immunity: 70 };
const BOT_OFFER_ROUNDS = 2;

const roundUp = (value, step = 10) => Math.ceil(value / step) * step;

function tileFace(g, index) {
  const tile = tileAt(g, index);
  return tile.price * (g.ownership[index]?.mortgaged ? MORTGAGED_FACE : 1);
}

/** What a set of holdings is worth to whoever holds it, synergies included. */
export function strategicValue(g, owned) {
  let value = 0;
  for (const set of g.board.sets) {
    const mine = set.tileIndices.filter((i) => owned.has(i));
    if (!mine.length) continue;
    const face = mine.reduce((sum, i) => sum + tileFace(g, i), 0);
    const factor = mine.length === set.tileIndices.length ? FULL_SET_FACTOR : 1 + PARTIAL_SET_STEP * (mine.length - 1);
    value += face * factor;
  }
  const hubs = [...owned].filter((i) => tileAt(g, i).kind === 'airport');
  const utilities = [...owned].filter((i) => tileAt(g, i).kind === 'utility');
  if (hubs.length) value += hubs.reduce((s, i) => s + tileFace(g, i), 0) * (1 + HUB_STEP * (hubs.length - 1));
  if (utilities.length) value += utilities.reduce((s, i) => s + tileFace(g, i), 0) * (1 + UTILITY_STEP * (utilities.length - 1));
  return value;
}

function holdingsAfter(before, out, incoming) {
  const after = new Set([...before].filter((i) => !out.includes(i)));
  incoming.forEach((i) => after.add(i));
  return after;
}

function cardsValue(p, cards) {
  return KEEP_CARD_KINDS.reduce((sum, kind) => {
    const bonus = kind === 'immunity' ? 20 * p.redFlags.length : 0;
    return sum + (cards[kind] || 0) * (CARD_VALUE[kind] + bonus);
  }, 0);
}

function vouchersValue(g, vouchers) {
  return vouchers.reduce((sum, v) => sum + v.uses * rentFor(g, v.tileIndex, { diceTotal: 7 }) * VOUCHER_USE_WEIGHT, 0);
}

/** Money that leaves `p` below its reserve weighs more. */
function cashValue(p, delta, reserve) {
  const before = cashOf(p);
  const after = before + delta;
  const belowBefore = Math.max(0, reserve - before);
  const belowAfter = Math.max(0, reserve - after);
  return delta - RESERVE_PENALTY * (belowAfter - belowBefore);
}

/**
 * Net value of a deal to `botId` (who may be sender or recipient).
 * @returns {{net:number, volume:number}}
 */
export function tradeValue(g, botId, offer, reserve) {
  const meIsFrom = offer.from === botId;
  const out = meIsFrom ? offer.give : offer.get; // what I hand over
  const inc = meIsFrom ? offer.get : offer.give; // what I receive
  const me = playerById(g, botId);
  const rivalId = meIsFrom ? offer.to : offer.from;

  const mineBefore = new Set(ownedIndices(g, botId));
  const rivalBefore = new Set(ownedIndices(g, rivalId));
  const myGain = strategicValue(g, holdingsAfter(mineBefore, out.tiles, inc.tiles)) - strategicValue(g, mineBefore);
  const rivalGain = strategicValue(g, holdingsAfter(rivalBefore, inc.tiles, out.tiles)) - strategicValue(g, rivalBefore);
  // Only the rival's synergy (beyond the face value of what they receive) counts against the deal.
  const rivalFace = out.tiles.reduce((s, i) => s + tileFace(g, i), 0) - inc.tiles.reduce((s, i) => s + tileFace(g, i), 0);
  const rivalSynergy = Math.max(0, rivalGain - rivalFace);

  const net =
    myGain -
    RIVAL_WEIGHT * rivalSynergy +
    cashValue(me, inc.cash - out.cash, reserve) +
    cardsValue(me, inc.cards) -
    cardsValue(me, out.cards) +
    vouchersValue(g, inc.vouchers) -
    vouchersValue(g, out.vouchers);

  const volume =
    [...out.tiles, ...inc.tiles].reduce((s, i) => s + tileAt(g, i).price, 0) +
    out.cash +
    inc.cash +
    cardsValue(me, out.cards) +
    cardsValue(me, inc.cards);
  return { net, volume };
}

const acceptThreshold = (volume) => Math.max(15, Math.round(volume * 0.05));

/** Swaps the two sides of an offer (for a counter-offer). */
function mirrored(offer) {
  return {
    give: { ...offer.get, cards: { ...offer.get.cards }, vouchers: offer.get.vouchers.map((v) => ({ ...v })), tiles: [...offer.get.tiles] },
    get: { ...offer.give, cards: { ...offer.give.cards }, vouchers: offer.give.vouchers.map((v) => ({ ...v })), tiles: [...offer.give.tiles] },
  };
}

/** Accept, decline or counter an offer addressed to `bot`. */
export function replyToOffer(g, bot, offer, reserve) {
  const respond = (response) => ({ type: 'RESPOND_TRADE', by: bot.id, tradeId: offer.id, response });
  if (offerProblem(g, offer, { checkCash: true })) return respond('decline');
  const { net, volume } = tradeValue(g, bot.id, offer, reserve);
  const threshold = acceptThreshold(volume);
  if (net >= threshold) return respond('accept');
  if (offer.counterOf) return respond('decline'); // one counter per negotiation

  // Counter once, asking for the shortfall in cash.
  const extra = roundUp(threshold - net + 5);
  const proposer = playerById(g, offer.from);
  if (extra > Math.max(300, volume)) return respond('decline');
  const { give, get } = mirrored(offer);
  if (give.cash > 0) {
    const left = give.cash - extra;
    give.cash = Math.max(0, left);
    if (left < 0) get.cash = -left;
  } else get.cash += extra;
  if (get.cash > cashOf(proposer)) return respond('decline');
  const counter = { from: bot.id, to: offer.from, give, get };
  if (recentlyTried(g, counter)) return respond('decline');
  return { type: 'PROPOSE_TRADE', by: bot.id, to: offer.from, give, get, rounds: offer.rounds, counterOf: offer.id };
}

/** The first offer addressed to a bot, answered. */
export function botTradeReply(g, reserveOf) {
  for (const bot of g.players) {
    if (!bot.isBot || bot.bankrupt) continue;
    const offer = incomingOffers(g, bot.id)[0];
    if (offer) return replyToOffer(g, bot, offer, reserveOf(bot));
  }
  return null;
}

/** Sites the rival `otherId` would need from `bot` to complete one of their sets. */
function sweetenerTiles(g, botId, otherId, exclude) {
  const out = [];
  for (const set of g.board.sets) {
    if (setLevel(g, set.id) > 0 || set.id === exclude) continue;
    const theirs = set.tileIndices.filter((i) => ownerOf(g, i) === otherId).length;
    const mine = set.tileIndices.filter((i) => ownerOf(g, i) === botId);
    if (mine.length === 1 && theirs === set.tileIndices.length - 1) out.push(mine[0]);
  }
  return out;
}

/**
 * A deal `bot` would like to send on its own turn: the missing piece of one
 * of its sets, as a site swap that completes a set for both, or for cash.
 */
export function botProposal(g, bot, reserveOf) {
  if (outgoingOffers(g, bot.id).length) return null;
  const cash = cashOf(bot);
  const reserve = reserveOf(bot);
  const candidates = [];
  for (const set of g.board.sets) {
    const size = set.tileIndices.length;
    const mine = set.tileIndices.filter((i) => ownerOf(g, i) === bot.id);
    if (mine.length !== size - 1) continue;
    const missing = set.tileIndices.find((i) => ownerOf(g, i) !== bot.id);
    const otherId = ownerOf(g, missing);
    const other = otherId && playerById(g, otherId);
    if (!other || other.bankrupt) continue;
    candidates.push({ set, missing, other });
  }
  candidates.sort((a, b) => b.set.rank - a.set.rank);

  for (const { set, missing, other } of candidates) {
    const options = [];
    for (const tile of sweetenerTiles(g, bot.id, other.id, set.id)) {
      options.push({ give: { ...emptySide(), tiles: [tile] }, get: { ...emptySide(), tiles: [missing] } });
    }
    const budget = cash - reserve;
    const cashOffer = roundUp(tileAt(g, missing).price * 1.5);
    if (budget >= cashOffer) options.push({ give: { ...emptySide(), cash: cashOffer }, get: { ...emptySide(), tiles: [missing] } });

    for (const opt of options) {
      const offer = { from: bot.id, to: other.id, ...opt };
      if (recentlyTried(g, offer)) continue;
      if (offerProblem(g, offer, { checkCash: true })) continue;
      // A bot partner wants at least its own threshold: add cash so it is likely to say yes.
      if (other.isBot) {
        const theirs = tradeValue(g, other.id, offer, reserveOf(other));
        const short = acceptThreshold(theirs.volume) - theirs.net;
        if (short > 0) {
          const total = roundUp(offer.give.cash + short + 5);
          if (total > budget) continue;
          offer.give = { ...offer.give, cash: total };
        }
      }
      const mine = tradeValue(g, bot.id, offer, reserve);
      if (mine.net < acceptThreshold(mine.volume)) continue;
      return { type: 'PROPOSE_TRADE', by: bot.id, to: other.id, give: offer.give, get: offer.get, rounds: BOT_OFFER_ROUNDS };
    }
  }
  return null;
}
