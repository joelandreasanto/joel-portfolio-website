/* ============================================================================
   TOURIST TRAP — DEBT, BANKRUPTCY & END OF TRIP
   A traveler who cannot cover a payment must raise funds (sell VIP tiers back,
   mortgage). Only when even full liquidation falls short may they declare
   bankruptcy. Owed to a player → that player inherits cash, sites and
   keepable cards. Owed to the bank / pool → sites return to the market.
   ============================================================================ */

import { UPGRADE_SELLBACK_SHARE } from '../config/economy.js';
import { addBills, billsTotal, emptyBills, getPlayer, greedyBills } from './banking.js';
import { botQuip } from './chat.js';
import { removeDecisionsFor } from './decisions.js';
import { log, recordTransaction, fmt } from './ledger.js';
import {
  alivePlayers,
  cashOfPlayer,
  liquidationValue,
  netWorth,
  ownedIndices,
  setById,
  setLevel,
  tileAt,
  ownsFullSet,
} from './selectors.js';

export function canDeclareBankruptcy(g, playerId, decision) {
  if (!decision || decision.type !== 'payment' || decision.playerId !== playerId || decision.optional) return false;
  const p = getPlayer(g, playerId);
  return cashOfPlayer(p) + liquidationValue(g, playerId) < decision.amount;
}

/** Next asset-raising step for a cash-strapped player, or null if nothing is left. */
export function liquidationStep(g, playerId) {
  const owned = ownedIndices(g, playerId);
  // 1) Sell VIP tiers back, highest tier first (cheapest set first on ties).
  const upgradedSets = [...new Set(owned.map((i) => tileAt(g, i).setId).filter(Boolean))]
    .filter((id) => ownsFullSet(g, playerId, id) && setLevel(g, id) > 0)
    .sort((a, b) => setLevel(g, b) - setLevel(g, a) || setById(g, a).rank - setById(g, b).rank);
  if (upgradedSets.length) return { type: 'SELL_UPGRADE', playerId, setId: upgradedSets[0] };
  // 2) Mortgage: lone attractions first, then utilities, hubs, and full sets last.
  const candidates = owned.filter((i) => !g.ownership[i].mortgaged);
  if (!candidates.length) return null;
  const weight = (i) => {
    const t = tileAt(g, i);
    if (t.kind === 'attraction') return ownsFullSet(g, playerId, t.setId) ? 3 : 0;
    if (t.kind === 'utility') return 1;
    return 2;
  };
  candidates.sort((a, b) => weight(a) - weight(b) || tileAt(g, a).mortgageValue - tileAt(g, b).mortgageValue);
  return { type: 'MORTGAGE', playerId, tileIndex: candidates[0] };
}

export function declareBankruptcy(g, playerId, creditor) {
  const p = getPlayer(g, playerId);
  // Sell any remaining VIP tiers to the bank first.
  let upgradeCash = 0;
  for (const i of ownedIndices(g, playerId, 'attraction')) {
    const own = g.ownership[i];
    if (own.level > 0) {
      upgradeCash += Math.round(tileAt(g, i).upgradeCost * UPGRADE_SELLBACK_SHARE) * own.level;
      own.level = 0;
    }
  }
  const cash = billsTotal(p.wallet) + upgradeCash;
  p.wallet = emptyBills();
  const owned = ownedIndices(g, playerId);

  if (creditor.kind === 'player') {
    const heir = getPlayer(g, creditor.id);
    addBills(heir.wallet, greedyBills(cash));
    owned.forEach((i) => {
      g.ownership[i].owner = heir.id;
      g.ownership[i].since = g.turn.round;
    });
    heir.keepCards.push(...p.keepCards);
    recordTransaction(g, { from: { kind: 'player', id: playerId }, to: creditor, amount: cash, category: 'bankruptcy', reason: 'Bankruptcy settlement' });
    log(g, `💼 ${p.name} goes bankrupt. ${heir.name} inherits ${fmt(cash)} and ${owned.length} site${owned.length === 1 ? '' : 's'}.`, {
      playerId,
      tone: 'bad',
    });
  } else {
    if (creditor.kind === 'pool') g.loungePool += cash;
    owned.forEach((i) => delete g.ownership[i]);
    p.keepCards.forEach((c) => g.decks[c.deck].discard.push(c.cardId));
    recordTransaction(g, { from: { kind: 'player', id: playerId }, to: creditor, amount: cash, category: 'bankruptcy', reason: 'Bankruptcy settlement' });
    log(g, `💼 ${p.name} goes bankrupt. Their sites return to the market.`, { playerId, tone: 'bad' });
  }

  botQuip(g, playerId, 'bankrupt');
  p.keepCards = [];
  p.bankrupt = true;
  p.bankruptRound = g.turn.round;
  p.inJail = false;
  p.skipTurns = 0;
  p.grounded = null;
  removeDecisionsFor(g, playerId);
  // Their offers, bids and vouchers lapse in the reducer's housekeeping pass.
  checkGameOver(g);
}

export function standings(g) {
  const alive = alivePlayers(g)
    .map((p) => ({ id: p.id, name: p.name, worth: netWorth(g, p.id), bankrupt: false }))
    .sort((a, b) => b.worth - a.worth);
  const out = g.players
    .filter((p) => p.bankrupt)
    .map((p) => ({ id: p.id, name: p.name, worth: 0, bankrupt: true, round: p.bankruptRound }))
    .sort((a, b) => b.round - a.round);
  return [...alive, ...out].map((s, i) => ({ ...s, place: i + 1 }));
}

function finish(g, reason) {
  g.status = 'over';
  g.turn.phase = 'gameOver';
  g.pending = [];
  g.trades = [];
  g.auction = null;
  g.endReason = reason;
  g.finalStandings = standings(g);
  g.winner = g.finalStandings[0]?.id ?? null;
  g.history.push({ round: g.turn.round, final: true, worth: Object.fromEntries(g.players.map((p) => [p.id, netWorth(g, p.id)])) });
  const winner = g.players.find((p) => p.id === g.winner);
  log(g, `🏁 Trip over: ${winner ? winner.name : 'nobody'} wins${reason === 'ended' ? ' on net worth' : ''}!`, { tone: 'event', kind: 'gameOver' });
}

export function checkGameOver(g) {
  if (g.status === 'over') return true;
  if (alivePlayers(g).length <= 1) {
    finish(g, 'lastStanding');
    return true;
  }
  return false;
}

/** Ends the trip early; travelers are ranked by net worth. */
export function endTrip(g) {
  if (g.status === 'over') return;
  finish(g, 'ended');
}
