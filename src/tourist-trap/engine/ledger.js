/* ============================================================================
   TOURIST TRAP — EVENT LOG, TRANSACTION LEDGER & PLAYER STATS
   The log drives the live event feed; the ledger records every money
   movement (Phase 2 renders it as the Transaction History); the stats feed
   the end-of-game Trip Receipt awards.
   ============================================================================ */

import { LOG_LIMIT, LEDGER_LIMIT } from '../config/rules.js';

export function emptyStats() {
  return {
    rentCollected: 0,
    rentPaid: 0,
    scammedCount: 0,
    scammedAmount: 0,
    finesPaid: 0,
    redFlagsTotal: 0,
    gondolaRides: 0,
    airportFlights: 0,
    jailVisits: 0,
    cardsDrawn: 0,
    gatePasses: 0,
    jackpotsWon: 0,
    jackpotTotal: 0,
    disasterRepairs: 0,
    turnsGrounded: 0,
    tradesMade: 0,
    auctionsWon: 0,
    vouchersUsed: 0,
  };
}

export function nextSeq(g) {
  g.seq += 1;
  return g.seq;
}

/**
 * Adds an entry to the event feed.
 * @param {'info'|'good'|'bad'|'event'|'move'} tone
 */
export function log(g, text, { playerId = null, tone = 'info', kind = 'event' } = {}) {
  g.log.push({ seq: nextSeq(g), round: g.turn.round, text, playerId, tone, kind });
  if (g.log.length > LOG_LIMIT) g.log.splice(0, g.log.length - LOG_LIMIT);
}

/**
 * Records a money movement (or, with keepZero, a cash-free trade summary).
 * @param {{kind:'player'|'bank'|'pool', id?:string}} from
 * @param {{kind:'player'|'bank'|'pool', id?:string}} to
 * @param {number|null} [tileIndex] the site a visitor fee was paid at (drives the income toast)
 */
export function recordTransaction(g, { from, to, amount, category, reason, keepZero = false, tileIndex = null }) {
  if (!amount && !keepZero) return;
  const entry = { seq: nextSeq(g), round: g.turn.round, from, to, amount, category, reason };
  if (Number.isInteger(tileIndex)) entry.tileIndex = tileIndex;
  g.ledger.push(entry);
  if (g.ledger.length > LEDGER_LIMIT) g.ledger.splice(0, g.ledger.length - LEDGER_LIMIT);
}

export function bumpStat(g, playerId, key, by = 1) {
  const p = g.players.find((pl) => pl.id === playerId);
  if (p) p.stats[key] = (p.stats[key] || 0) + by;
}

export function playerName(g, playerId) {
  return g.players.find((p) => p.id === playerId)?.name ?? 'Someone';
}

export const fmt = (amount) => `$${Math.round(amount).toLocaleString('en-US')}`;
