/* ============================================================================
   TOURIST TRAP — PENDING DECISION QUEUE
   Everything that waits for a player (buy?, pay, Border Control, d8 flight,
   Teleférico, charter …) is a decision object in g.pending. The front item
   is the active one; follow-ups that must happen "right now" go to the front.
   ============================================================================ */

import { nextSeq } from './ledger.js';

export function frontDecision(g) {
  return g.pending[0] || null;
}

function makeDecision(g, decision) {
  return { id: `d${nextSeq(g)}`, ...decision };
}

/** Queue a decision behind the current ones. */
export function pushDecision(g, decision) {
  const d = makeDecision(g, decision);
  g.pending.push(d);
  return d;
}

/** Queue a decision that must be handled before anything already waiting. */
export function pushDecisionFront(g, decision) {
  const d = makeDecision(g, decision);
  g.pending.unshift(d);
  return d;
}

export function removeDecision(g, id) {
  const i = g.pending.findIndex((d) => d.id === id);
  if (i >= 0) g.pending.splice(i, 1);
}

export function removeDecisionsFor(g, playerId) {
  g.pending = g.pending.filter((d) => d.playerId !== playerId);
}

/**
 * Requests a payment through the Payment Drawer.
 * @param {object} req
 * @param {string} req.playerId payer
 * @param {number} req.amount
 * @param {{kind:'player'|'bank'|'pool', id?:string}} req.to
 * @param {string} req.category ledger category (rent = visitor fee, fee, fine, scam, purchase, repair, …)
 * @param {string} req.reason human-readable reason
 * @param {object[]} [req.effects] applied by the reducer once paid
 * @param {boolean} [req.optional] optional payments can be cancelled
 * @param {object|null} [req.cancelTo] decision restored when an optional payment is cancelled
 * @param {boolean} [req.front] queue at the front
 * @param {number} [req.tileIndex] site the payment is about (visitor fees)
 * @returns {object|null} the decision, or null when nothing is owed
 */
export function requestPayment(g, req) {
  const amount = Math.max(0, Math.round(req.amount));
  const decision = {
    type: 'payment',
    playerId: req.playerId,
    amount,
    to: req.to,
    category: req.category,
    reason: req.reason,
    effects: req.effects || [],
    optional: Boolean(req.optional),
    cancelTo: req.cancelTo || null,
    scam: Boolean(req.scam),
    tileIndex: Number.isInteger(req.tileIndex) ? req.tileIndex : null,
  };
  if (amount === 0) {
    // Nothing owed: effects still apply immediately via a zero-value payment the reducer settles.
    decision.free = true;
  }
  return req.front ? pushDecisionFront(g, decision) : pushDecision(g, decision);
}
