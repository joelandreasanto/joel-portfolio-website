/* ============================================================================
   FORMULA FRENZY — PHYSICAL BANKNOTE WALLET & CHANGE MAKER
   ============================================================================ */

import { DENOMINATIONS } from '../config/rules.js';

export function makeNotes(amount) {
  let rem = Math.max(0, Math.round(amount));
  const notes = {};
  for (const d of DENOMINATIONS) {
    notes[d] = Math.floor(rem / d);
    rem %= d;
  }
  return notes;
}

export function sumNotes(notes) {
  return DENOMINATIONS.reduce((acc, d) => acc + d * (notes?.[d] || 0), 0);
}

/**
 * Return a human-readable bill breakdown for a payment/receipt (for tactile board feel).
 */
export function breakdownBills(amount) {
  const notes = makeNotes(amount);
  return DENOMINATIONS.filter((d) => notes[d] > 0).map((d) => ({ denom: d, count: notes[d] }));
}

export function formatMoney(amount) {
  const abs = Math.abs(Math.round(amount));
  return `${amount < 0 ? '-' : ''}$${abs.toLocaleString('en-US')}`;
}
