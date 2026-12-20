/* ============================================================================
   TOURIST TRAP — TRADE & OFFER TABLE (Section 3)
   Any traveler may propose a deal at any time, whoever's turn it is. A side
   can hold Attractions / Hubs / Utilities, cash, keepable cards (Teleférico
   Pass, Diplomatic Immunity) and Free-Stay Vouchers for the giver's own
   sites. Rules of the table:
     · an offer stays open 1–3 rounds (chosen by its sender), counted in full
       rounds after the one it was made in, then lapses;
     · one open offer per sender → recipient; a new one replaces the old;
     · the recipient accepts, declines or counters (a counter replaces it);
     · sites in a set with VIP tiers cannot change hands; mortgages travel
       with the site;
     · offers withdraw themselves when a site, card or traveler they name is
       gone; cash is checked when the offer is made and when it is accepted;
     · a voucher is void once its site changes owner and cannot be passed on.
   ============================================================================ */

import { TRADE_OFFER_DEFAULT_ROUNDS, TRADE_OFFER_MAX_ROUNDS, VOUCHER_MAX_USES } from '../config/rules.js';
import { RuleError, cashOf, getPlayer, payExact } from './banking.js';
import { botQuip } from './chat.js';
import { bumpStat, fmt, log, nextSeq, recordTransaction } from './ledger.js';
import { isOwnable, keepCount, ownerOf, setLevel, tileAt } from './selectors.js';

export const KEEP_CARD_KINDS = ['teleferico', 'immunity'];
export const KEEP_CARD_LABELS = { teleferico: 'Teleférico Pass', immunity: 'Diplomatic Immunity' };

/** How long a declined or expired proposal is remembered (bots do not repeat it). */
export const TRADE_MEMORY_ROUNDS = 3;

export function emptySide() {
  return { tiles: [], cash: 0, cards: { teleferico: 0, immunity: 0 }, vouchers: [] };
}

function count(value, what) {
  const n = Math.floor(Number(value) || 0);
  if (n < 0) throw new RuleError(`${what} cannot be negative`);
  return n;
}

/** Cleans one side of an offer coming from the UI or a bot. */
export function normalizeSide(raw) {
  const tiles = [...new Set((raw?.tiles || []).map(Number).filter(Number.isInteger))].sort((a, b) => a - b);
  const cards = {};
  for (const kind of KEEP_CARD_KINDS) cards[kind] = count(raw?.cards?.[kind], 'Cards');
  const uses = new Map();
  for (const v of raw?.vouchers || []) {
    const i = Number(v?.tileIndex);
    if (!Number.isInteger(i)) continue;
    uses.set(i, (uses.get(i) || 0) + count(v?.uses, 'Voucher visits'));
  }
  const vouchers = [...uses]
    .filter(([, n]) => n > 0)
    .map(([tileIndex, n]) => ({ tileIndex, uses: n }))
    .sort((a, b) => a.tileIndex - b.tileIndex);
  return { tiles, cash: count(raw?.cash, 'Cash'), cards, vouchers };
}

export function sideIsEmpty(side) {
  return !side.tiles.length && !side.cash && !side.vouchers.length && KEEP_CARD_KINDS.every((k) => !side.cards[k]);
}

/** Whether a site may be put on the table at all (owner aside). */
export function tradeBlockReason(g, index) {
  const tile = g.board.tiles[index];
  if (!tile || !isOwnable(tile)) return 'Only attractions, hubs and utilities can be traded';
  if (tile.kind === 'attraction' && setLevel(g, tile.setId) > 0) return `Sell the VIP tiers on ${tile.name}’s set before trading it`;
  return null;
}

/** Problems with the assets `ownerId` puts on the table, or null. */
function sideProblem(g, ownerId, side, checkCash) {
  const p = getPlayer(g, ownerId);
  for (const i of side.tiles) {
    const blocked = tradeBlockReason(g, i);
    if (blocked) return blocked;
    if (ownerOf(g, i) !== ownerId) return `${p.name} no longer owns ${tileAt(g, i).name}`;
  }
  for (const kind of KEEP_CARD_KINDS) {
    if (side.cards[kind] > keepCount(p, kind)) return `${p.name} does not hold ${side.cards[kind] > 1 ? `${side.cards[kind]} × ` : 'a '}${KEEP_CARD_LABELS[kind]}`;
  }
  for (const v of side.vouchers) {
    const tile = g.board.tiles[v.tileIndex];
    if (!tile || !isOwnable(tile)) return 'Vouchers are only for owned sites';
    if (ownerOf(g, v.tileIndex) !== ownerId) return `${p.name} no longer owns ${tile.name} to issue a voucher`;
    if (side.tiles.includes(v.tileIndex)) return `A voucher for ${tile.name} would be void once the site changes hands`;
    if (v.uses < 1 || v.uses > VOUCHER_MAX_USES) return `A voucher covers 1–${VOUCHER_MAX_USES} free visits`;
  }
  if (checkCash && side.cash > cashOf(p)) return `${p.name} does not have ${fmt(side.cash)} in cash right now`;
  return null;
}

/**
 * Why an offer cannot go ahead, or null.
 * @param {{checkCash?: boolean}} opts cash is only checked on propose / accept
 */
export function offerProblem(g, offer, { checkCash = true } = {}) {
  if (offer.from === offer.to) return 'Pick another traveler';
  const from = getPlayer(g, offer.from);
  const to = getPlayer(g, offer.to);
  if (from.bankrupt || to.bankrupt) return 'That traveler is out of the trip';
  if (sideIsEmpty(offer.give) && sideIsEmpty(offer.get)) return 'Put something on the table first';
  if (offer.give.cash > 0 && offer.get.cash > 0) return 'Put cash on one side only';
  return sideProblem(g, offer.from, offer.give, checkCash) || sideProblem(g, offer.to, offer.get, checkCash);
}

/* ── Describing offers (log, ledger, UI) ────────────────────────────────── */

export function sideParts(g, side) {
  const parts = side.tiles.map((i) => tileAt(g, i).short);
  if (side.cash) parts.push(fmt(side.cash));
  for (const kind of KEEP_CARD_KINDS) {
    const n = side.cards[kind];
    if (n) parts.push(n > 1 ? `${n} × ${KEEP_CARD_LABELS[kind]}` : KEEP_CARD_LABELS[kind]);
  }
  for (const v of side.vouchers) parts.push(`${v.uses} free visit${v.uses === 1 ? '' : 's'} to ${tileAt(g, v.tileIndex).short}`);
  return parts;
}

export function describeSide(g, side) {
  const parts = sideParts(g, side);
  return parts.length ? parts.join(' + ') : 'nothing';
}

/** Canonical key of the sites an offer moves (bots use it to avoid repeating a rejected deal). */
export function offerKey(offer) {
  return `${offer.from}>${offer.to}:${offer.give.tiles.join('.')}|${offer.get.tiles.join('.')}`;
}

/** Last round in which an offer can still be accepted. */
export const offerLastRound = (offer) => offer.createdRound + offer.rounds;
/** Full rounds an offer stays open after the current one (0 = this is its last round). */
export const roundsLeft = (g, offer) => Math.max(0, offerLastRound(offer) - g.turn.round);

export const incomingOffers = (g, playerId) => g.trades.filter((t) => t.to === playerId);
export const outgoingOffers = (g, playerId) => g.trades.filter((t) => t.from === playerId);

/* ── Actions ────────────────────────────────────────────────────────────── */

function removeOffer(g, id) {
  g.trades = g.trades.filter((t) => t.id !== id);
}

function remember(g, offer) {
  g.tradeMemory.push({ key: offerKey(offer), from: offer.from, to: offer.to, round: g.turn.round });
}

export function recentlyTried(g, offer) {
  const key = offerKey(offer);
  return g.tradeMemory.some((m) => m.key === key);
}

export function proposeTrade(g, { by, to, give, get, rounds = TRADE_OFFER_DEFAULT_ROUNDS, counterOf = null }) {
  const span = Math.floor(Number(rounds));
  if (!(span >= 1 && span <= TRADE_OFFER_MAX_ROUNDS)) throw new RuleError(`An offer stays open for 1–${TRADE_OFFER_MAX_ROUNDS} rounds`);
  let original = null;
  if (counterOf) {
    original = g.trades.find((t) => t.id === counterOf);
    if (!original || original.to !== by || original.from !== to) throw new RuleError('That offer is no longer open');
  }
  const offer = {
    id: `t${nextSeq(g)}`,
    from: by,
    to,
    give: normalizeSide(give),
    get: normalizeSide(get),
    rounds: span,
    createdRound: g.turn.round,
    counterOf: original ? original.id : null,
    seq: g.seq,
  };
  const problem = offerProblem(g, offer, { checkCash: true });
  if (problem) throw new RuleError(problem);

  const from = getPlayer(g, by);
  const recipient = getPlayer(g, to);
  if (original) {
    removeOffer(g, original.id);
    remember(g, original);
  }
  const replaced = g.trades.find((t) => t.from === by && t.to === to);
  if (replaced) removeOffer(g, replaced.id);
  g.trades.push(offer);
  const deal = `${describeSide(g, offer.give)} for ${describeSide(g, offer.get)}`;
  const text = original
    ? `📨 ${from.name} counters ${recipient.name}’s offer: ${deal}.`
    : `📨 ${from.name} ${replaced ? 'sends a new offer to' : 'offers'} ${recipient.name}${replaced ? ':' : ''} ${deal}.`;
  log(g, text, {
    playerId: by,
    tone: 'info',
    kind: 'trade',
  });
  return offer;
}

export function withdrawTrade(g, { by, tradeId }) {
  const offer = g.trades.find((t) => t.id === tradeId);
  if (!offer) throw new RuleError('That offer is no longer open');
  if (offer.from !== by) throw new RuleError('Only the sender can withdraw an offer');
  removeOffer(g, offer.id);
  log(g, `${getPlayer(g, by).name} withdraws their offer to ${getPlayer(g, offer.to).name}.`, { playerId: by, kind: 'trade' });
}

export function respondTrade(g, { by, tradeId, response }) {
  const offer = g.trades.find((t) => t.id === tradeId);
  if (!offer) throw new RuleError('That offer is no longer open');
  if (offer.to !== by) throw new RuleError('Only the recipient can answer this offer');
  if (response === 'decline') {
    removeOffer(g, offer.id);
    remember(g, offer);
    log(g, `🙅 ${getPlayer(g, by).name} declines ${getPlayer(g, offer.from).name}’s offer.`, { playerId: by, kind: 'trade' });
    botQuip(g, by, 'dealDeclined');
    return;
  }
  if (response !== 'accept') throw new RuleError('Accept or decline the offer');
  const problem = offerProblem(g, offer, { checkCash: true });
  if (problem) throw new RuleError(problem);
  executeTrade(g, offer);
}

function moveTiles(g, indices, newOwner) {
  for (const i of indices) {
    g.ownership[i].owner = newOwner;
    g.ownership[i].since = g.turn.round;
  }
}

function moveCards(giver, receiver, cards) {
  for (const kind of KEEP_CARD_KINDS) {
    for (let n = 0; n < cards[kind]; n += 1) {
      const i = giver.keepCards.findIndex((c) => c.card === kind);
      receiver.keepCards.push(...giver.keepCards.splice(i, 1));
    }
  }
}

function issueVouchers(g, issuerId, holderId, vouchers) {
  for (const v of vouchers) {
    g.vouchers.push({ id: `v${nextSeq(g)}`, tileIndex: v.tileIndex, issuerId, holderId, uses: v.uses, round: g.turn.round });
  }
}

function executeTrade(g, offer) {
  const from = getPlayer(g, offer.from);
  const to = getPlayer(g, offer.to);
  removeOffer(g, offer.id);
  // The ledger line reads from the paying side: "what I gave for what I got".
  const fromView = `${describeSide(g, offer.give)} for ${describeSide(g, offer.get)}`;
  const toView = `${describeSide(g, offer.get)} for ${describeSide(g, offer.give)}`;
  // Cash goes through the bank as clearing house: exact-match bills out, change back.
  if (offer.give.cash > 0) {
    payExact(g, from.id, offer.give.cash, { kind: 'player', id: to.id }, { category: 'trade', reason: `Trade with ${to.name}: ${fromView}` });
  } else if (offer.get.cash > 0) {
    payExact(g, to.id, offer.get.cash, { kind: 'player', id: from.id }, { category: 'trade', reason: `Trade with ${from.name}: ${toView}` });
  } else {
    recordTransaction(g, {
      from: { kind: 'player', id: from.id },
      to: { kind: 'player', id: to.id },
      amount: 0,
      category: 'trade',
      reason: `Trade with ${to.name}: ${fromView}`,
      keepZero: true,
    });
  }
  moveTiles(g, offer.give.tiles, to.id);
  moveTiles(g, offer.get.tiles, from.id);
  moveCards(from, to, offer.give.cards);
  moveCards(to, from, offer.get.cards);
  issueVouchers(g, from.id, to.id, offer.give.vouchers);
  issueVouchers(g, to.id, from.id, offer.get.vouchers);
  bumpStat(g, from.id, 'tradesMade');
  bumpStat(g, to.id, 'tradesMade');
  log(g, `🤝 Deal! ${from.name} gets ${describeSide(g, offer.get)} and ${to.name} gets ${describeSide(g, offer.give)}.`, {
    playerId: from.id,
    tone: 'good',
    kind: 'trade',
  });
  botQuip(g, to.id, 'dealDone');
}

/* ── Housekeeping ───────────────────────────────────────────────────────── */

/** Drops spent vouchers and voids those whose site changed owner or whose holder left. */
export function pruneVouchers(g) {
  const keep = [];
  for (const v of g.vouchers) {
    if (v.uses <= 0) continue;
    const holder = getPlayer(g, v.holderId);
    if (holder.bankrupt) continue;
    if (ownerOf(g, v.tileIndex) !== v.issuerId) {
      log(g, `🎟️ ${holder.name}’s Free-Stay Voucher for ${tileAt(g, v.tileIndex).short} is void: the site changed hands.`, {
        playerId: holder.id,
        kind: 'trade',
      });
      continue;
    }
    keep.push(v);
  }
  g.vouchers = keep;
}

/** Withdraws offers whose sites, cards or travelers are gone. */
export function pruneTrades(g) {
  const keep = [];
  for (const offer of g.trades) {
    const problem = offerProblem(g, offer, { checkCash: false });
    if (problem) {
      log(g, `📭 ${getPlayer(g, offer.from).name}’s offer to ${getPlayer(g, offer.to).name} is withdrawn: ${problem}.`, {
        playerId: offer.from,
        kind: 'trade',
      });
      continue;
    }
    keep.push(offer);
  }
  g.trades = keep;
}

/** Start of a round: lapse old offers and forget old rejections. */
export function expireTrades(g) {
  const round = g.turn.round;
  const keep = [];
  for (const offer of g.trades) {
    if (round > offerLastRound(offer)) {
      remember(g, offer);
      log(g, `⌛ ${getPlayer(g, offer.from).name}’s offer to ${getPlayer(g, offer.to).name} expired.`, { playerId: offer.from, kind: 'trade' });
    } else keep.push(offer);
  }
  g.trades = keep;
  g.tradeMemory = g.tradeMemory.filter((m) => round - m.round <= TRADE_MEMORY_ROUNDS);
}
