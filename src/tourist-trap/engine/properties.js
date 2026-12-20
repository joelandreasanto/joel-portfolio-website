/* ============================================================================
   TOURIST TRAP — ATTRACTIONS, HUBS & UTILITIES
   Buying, visitor fees (ticket fees at attractions, hub and utility fees;
   the code calls them "rent"), Free-Stay Vouchers, the VIP Ticket Upgrade
   Ladder (whole set moves one tier at a time: "upgrade evenly across the
   set"), selling upgrades back and mortgages.
   ============================================================================ */

import { VIP_TIERS } from '../config/economy.js';
import { credit, getPlayer, payWithBills, RuleError } from './banking.js';
import { botQuip } from './chat.js';
import { pushDecision, requestPayment } from './decisions.js';
import { bumpStat, log, fmt } from './ledger.js';
import { roll2d6 } from './rng.js';
import {
  ownershipOf,
  rentFor,
  tileAt,
  setById,
  upgradeCheck,
  sellUpgradeCheck,
  mortgageCheck,
  unmortgageCheck,
  fastTravelTargets,
  fastTravelFee,
  cashOfPlayer,
  ownsFullSet,
  freeStayVoucher,
} from './selectors.js';

/**
 * Hands a site to its buyer. `paid` is what they paid the bank (list price,
 * festival discount or winning auction bid): the site's cost basis, which
 * stays with it through trades so offers can show what it originally cost.
 */
export function grantTile(g, playerId, index, paid) {
  const tile = tileAt(g, index);
  const price = Number.isFinite(paid) ? Math.round(paid) : tile.price;
  g.ownership[index] = { owner: playerId, level: 0, mortgaged: false, since: g.turn.round, paid: price };
  log(g, `🛂 ${getPlayer(g, playerId).name} acquires ${tile.name}${tile.flag ? ` ${tile.flag}` : ''}.`, { playerId, tone: 'good' });
  botQuip(g, playerId, tile.kind === 'attraction' && ownsFullSet(g, playerId, tile.setId) ? 'setComplete' : 'bought');
}

/** Spends one visit of a Free-Stay Voucher, if the visitor holds one for this site. */
function redeemVoucher(g, playerId, index) {
  const v = freeStayVoucher(g, index, playerId);
  if (!v) return false;
  v.uses -= 1;
  bumpStat(g, playerId, 'vouchersUsed');
  const left = v.uses ? ` (${v.uses} visit${v.uses === 1 ? '' : 's'} left)` : ' (last visit)';
  log(g, `🎟️ ${getPlayer(g, playerId).name} shows a Free-Stay Voucher at ${tileAt(g, index).name}: no fee${left}.`, { playerId, tone: 'good' });
  return true;
}

/** Landing on an ownable tile: offer purchase, charge the visitor fee, or offer Fast-Travel. */
export function landOnOwnable(g, playerId, index, ctx) {
  const tile = tileAt(g, index);
  const own = ownershipOf(g, index);
  const player = getPlayer(g, playerId);

  if (!own) {
    const discount = ctx.discount || 0;
    const price = Math.round(tile.price * (1 - discount));
    pushDecision(g, { type: 'buy', playerId, tileIndex: index, price, discount });
    return;
  }

  if (own.owner === playerId) {
    if (tile.kind === 'airport' && !g.turn.fastTravelUsed) {
      const targets = fastTravelTargets(g, playerId, index);
      if (targets.length && cashOfPlayer(player) >= fastTravelFee(g)) {
        pushDecision(g, { type: 'fastTravel', playerId, from: index, options: targets, fee: fastTravelFee(g) });
      }
    }
    return;
  }

  const owner = getPlayer(g, own.owner);
  if (own.mortgaged) {
    log(g, `${tile.name} is mortgaged: ${player.name} visits free.`, { playerId, tone: 'info' });
    return;
  }

  if (redeemVoucher(g, playerId, index)) return;

  let diceTotal = ctx.diceTotal || 0;
  if (tile.kind === 'utility' && (!diceTotal || ctx.arrivedBy !== 'dice')) {
    const r = roll2d6(g);
    diceTotal = r.total;
    g.turn.lastUtilityRoll = r;
    log(g, `${player.name} rolls ${r.dice.join(' + ')} for the ${tile.short} fee.`, { playerId, tone: 'info' });
  }
  const rent = rentFor(g, index, { diceTotal });
  if (rent <= 0) return;
  const what =
    tile.kind === 'attraction'
      ? `${VIP_TIERS[own.level].name} at ${tile.name}`
      : tile.kind === 'airport'
        ? `Hub fee at ${tile.name}`
        : `Utility fee at ${tile.name}`;
  requestPayment(g, {
    playerId,
    amount: rent,
    to: { kind: 'player', id: owner.id },
    category: 'rent',
    reason: `${what} (owned by ${owner.name})`,
    tileIndex: index,
  });
}

export function upgradeSet(g, playerId, setId, bills) {
  const check = upgradeCheck(g, playerId, setId);
  if (!check.ok) throw new RuleError(check.reason);
  const set = setById(g, setId);
  payWithBills(g, playerId, bills, check.cost, { kind: 'bank' }, {
    category: 'upgrade',
    reason: `${VIP_TIERS[check.nextLevel].name} for ${set.name}`,
  });
  set.tileIndices.forEach((i) => {
    g.ownership[i].level = check.nextLevel;
  });
  log(g, `✨ ${getPlayer(g, playerId).name} upgrades ${set.name} to ${VIP_TIERS[check.nextLevel].name} (${fmt(check.cost)}).`, {
    playerId,
    tone: 'good',
  });
}

export function sellUpgrade(g, playerId, setId) {
  const check = sellUpgradeCheck(g, playerId, setId);
  if (!check.ok) throw new RuleError(check.reason);
  const set = setById(g, setId);
  set.tileIndices.forEach((i) => {
    g.ownership[i].level = check.nextLevel;
  });
  credit(g, playerId, check.refund, { category: 'sellback', reason: `Sold back a VIP tier on ${set.name}` });
  log(g, `${getPlayer(g, playerId).name} sells a VIP tier on ${set.name} back to the bank for ${fmt(check.refund)}.`, { playerId });
}

export function mortgageTile(g, playerId, index) {
  const check = mortgageCheck(g, playerId, index);
  if (!check.ok) throw new RuleError(check.reason);
  g.ownership[index].mortgaged = true;
  credit(g, playerId, check.value, { category: 'mortgage', reason: `Mortgaged ${tileAt(g, index).name}` });
  log(g, `${getPlayer(g, playerId).name} mortgages ${tileAt(g, index).name} for ${fmt(check.value)}.`, { playerId });
}

export function unmortgageTile(g, playerId, index, bills) {
  const check = unmortgageCheck(g, playerId, index);
  if (!check.ok) throw new RuleError(check.reason);
  payWithBills(g, playerId, bills, check.cost, { kind: 'bank' }, {
    category: 'unmortgage',
    reason: `Lifted mortgage on ${tileAt(g, index).name}`,
  });
  g.ownership[index].mortgaged = false;
  log(g, `${getPlayer(g, playerId).name} lifts the mortgage on ${tileAt(g, index).name} (${fmt(check.cost)}).`, { playerId });
}
