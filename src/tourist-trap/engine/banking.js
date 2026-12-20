/* ============================================================================
   TOURIST TRAP — TACTILE BANKING (Section 3)
   Players hold physical bills ($1 $5 $10 $20 $50 $100 $500). Paying means
   handing over bills that reach or exceed the amount; the bank returns exact
   change and pays the recipient. Bills can be broken or combined at any time.
   A wallet / bill selection is a plain { [denomination]: count } object.
   ============================================================================ */

import { DENOMINATIONS } from '../config/rules.js';
import { recordTransaction } from './ledger.js';

export class RuleError extends Error {
  constructor(message) {
    super(message);
    this.name = 'RuleError';
  }
}

export function emptyBills() {
  return Object.fromEntries(DENOMINATIONS.map((d) => [d, 0]));
}

export function billsTotal(bills) {
  if (!bills) return 0;
  return DENOMINATIONS.reduce((sum, d) => sum + d * (bills[d] || 0), 0);
}

export function billsCount(bills) {
  if (!bills) return 0;
  return DENOMINATIONS.reduce((sum, d) => sum + (bills[d] || 0), 0);
}

export function normalizeBills(bills) {
  const out = emptyBills();
  for (const d of DENOMINATIONS) {
    const n = Math.floor(Number(bills?.[d]) || 0);
    if (n < 0) throw new RuleError('Bill counts cannot be negative');
    out[d] = n;
  }
  return out;
}

/** Fewest-bills breakdown of an amount (the bank's change & payout rule). */
export function greedyBills(amount) {
  const out = emptyBills();
  let rest = Math.round(amount);
  for (const d of DENOMINATIONS) {
    out[d] = Math.floor(rest / d);
    rest -= out[d] * d;
  }
  return out;
}

/** Starting stack: a spread of small bills for tactile paying, the rest in 100s / 500s. */
export function startingWallet(cash) {
  const smalls = { 50: 4, 20: 8, 10: 8, 5: 10, 1: 10 }; // $500 in small bills
  const smallTotal = billsTotal(smalls);
  if (cash < smallTotal + 100) return greedyBills(cash);
  const wallet = normalizeBills(smalls);
  let rest = cash - smallTotal;
  // Keep at least $500 in $100 bills; anything beyond goes into $500 notes.
  wallet[500] = Math.max(0, Math.floor((rest - 500) / 500));
  rest -= wallet[500] * 500;
  wallet[100] = Math.floor(rest / 100);
  rest -= wallet[100] * 100;
  addBills(wallet, greedyBills(rest));
  return wallet;
}

export function hasBills(wallet, bills) {
  return DENOMINATIONS.every((d) => (wallet[d] || 0) >= (bills[d] || 0));
}

export function addBills(wallet, bills) {
  for (const d of DENOMINATIONS) wallet[d] = (wallet[d] || 0) + (bills[d] || 0);
}

export function removeBills(wallet, bills) {
  if (!hasBills(wallet, bills)) throw new RuleError('You do not hold those bills');
  for (const d of DENOMINATIONS) wallet[d] -= bills[d] || 0;
}

/**
 * Exact-Match solver: the fewest bills from `wallet` that sum exactly to
 * `amount`; if no exact combination exists, the smallest possible overpay.
 * Returns null when the wallet cannot cover the amount at all.
 */
export function exactMatch(wallet, amount) {
  const target = Math.round(amount);
  if (target <= 0) return emptyBills();
  const total = billsTotal(wallet);
  if (total < target) return null;
  const cap = Math.min(total, target + DENOMINATIONS[0] - 1);

  // Bounded knapsack via binary splitting, minimizing bill count per sum.
  const items = [];
  for (const d of DENOMINATIONS) {
    let c = wallet[d] || 0;
    let k = 1;
    while (c > 0) {
      const take = Math.min(k, c);
      items.push({ d, k: take, value: d * take });
      c -= take;
      k *= 2;
    }
  }
  const INF = 1e9;
  const dp = new Int32Array(cap + 1).fill(INF);
  dp[0] = 0;
  const taken = items.map(() => new Uint8Array(cap + 1));
  items.forEach((item, i) => {
    for (let s = cap; s >= item.value; s -= 1) {
      const candidate = dp[s - item.value] + item.k;
      if (candidate < dp[s]) {
        dp[s] = candidate;
        taken[i][s] = 1;
      }
    }
  });
  let best = -1;
  for (let s = target; s <= cap; s += 1) {
    if (dp[s] < INF) {
      best = s;
      break;
    }
  }
  if (best < 0) return null;
  const out = emptyBills();
  let s = best;
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (taken[i][s]) {
      out[items[i].d] += items[i].k;
      s -= items[i].value;
    }
  }
  return out;
}

/** Ways to break one bill (UI Exchange Desk). */
const MIXED_BREAKS = {
  500: { 100: 3, 50: 3, 20: 2, 10: 1 },
  100: { 50: 1, 20: 2, 10: 1 },
  50: { 20: 2, 5: 2 },
  20: { 10: 1, 5: 2 },
  10: { 5: 1, 1: 5 },
  5: { 1: 5 },
};

export function breakOptions(denomination) {
  const options = [];
  if (MIXED_BREAKS[denomination]) options.push({ label: 'Mixed', bills: normalizeBills(MIXED_BREAKS[denomination]) });
  for (const d of DENOMINATIONS) {
    if (d >= denomination || denomination % d !== 0) continue;
    const n = denomination / d;
    if (n > 25) continue;
    options.push({ label: `${n} × $${d}`, bills: normalizeBills({ [d]: n }) });
  }
  return options;
}

/* ── Money movement on the draft game state ─────────────────────────────── */

export function getPlayer(g, playerId) {
  const p = g.players.find((pl) => pl.id === playerId);
  if (!p) throw new RuleError(`Unknown player ${playerId}`);
  return p;
}

export function cashOf(player) {
  return billsTotal(player.wallet);
}

const party = (to) => (typeof to === 'string' ? { kind: 'player', id: to } : to);

/** Delivers `amount` to a recipient: a player (as bills), the Lounge pool or the bank. */
function deliver(g, to, amount) {
  if (to.kind === 'player') addBills(getPlayer(g, to.id).wallet, greedyBills(amount));
  else if (to.kind === 'pool') g.loungePool += amount;
}

/** Bank / pool → player payout. */
export function credit(g, playerId, amount, { from = { kind: 'bank' }, category = 'bonus', reason = '' } = {}) {
  const value = Math.round(amount);
  if (value <= 0) return;
  if (from.kind === 'pool') g.loungePool -= value;
  addBills(getPlayer(g, playerId).wallet, greedyBills(value));
  recordTransaction(g, { from, to: { kind: 'player', id: playerId }, amount: value, category, reason });
}

/**
 * Pays `amount` with the bills the payer chose. The bank returns exact change.
 * @returns {number} change returned
 */
export function payWithBills(g, payerId, rawBills, amount, to, { category = 'fee', reason = '', tileIndex = null } = {}) {
  const value = Math.round(amount);
  const payer = getPlayer(g, payerId);
  const bills = normalizeBills(rawBills);
  const handed = billsTotal(bills);
  if (handed < value) throw new RuleError(`Those bills cover ${handed} of ${value}`);
  removeBills(payer.wallet, bills);
  const change = handed - value;
  if (change > 0) addBills(payer.wallet, greedyBills(change));
  const recipient = party(to);
  deliver(g, recipient, value);
  recordTransaction(g, { from: { kind: 'player', id: payerId }, to: recipient, amount: value, category, reason, tileIndex });
  return change;
}

/** Pays using the Exact-Match selection (bots, forced settlements, liquidation). */
export function payExact(g, payerId, amount, to, meta) {
  const payer = getPlayer(g, payerId);
  const bills = exactMatch(payer.wallet, amount);
  if (!bills) throw new RuleError('Not enough cash');
  return payWithBills(g, payerId, bills, amount, to, meta);
}

/** Anytime currency exchange: break or combine bills of equal total value. */
export function exchangeBills(g, playerId, give, receive) {
  const player = getPlayer(g, playerId);
  const giveBills = normalizeBills(give);
  const receiveBills = normalizeBills(receive);
  if (billsTotal(giveBills) !== billsTotal(receiveBills) || billsTotal(giveBills) === 0) {
    throw new RuleError('An exchange must swap bills of equal total value');
  }
  removeBills(player.wallet, giveBills);
  addBills(player.wallet, receiveBills);
}
