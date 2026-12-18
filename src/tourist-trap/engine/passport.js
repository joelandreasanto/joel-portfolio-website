/* ============================================================================
   TOURIST TRAP — PASSPORT: VISA STAMPS & RED FLAGS (Section 4)
   Tab 1 shows a visa stamp for every attraction currently owned.
   Tab 2 lists Red Flags; each adds +$25 to bail / customs fines and raises
   Border Control's free-pass roll from 4+ to 5+. A $100 Legal Fixer (anytime)
   or a Diplomatic Immunity card scrubs one flag.
   ============================================================================ */

import { LEGAL_FIXER_FEE } from '../config/rules.js';
import { getPlayer, payWithBills, RuleError } from './banking.js';
import { log, bumpStat } from './ledger.js';
import { ownedIndices, tileAt } from './selectors.js';

export function addRedFlag(g, playerId, reason) {
  const p = getPlayer(g, playerId);
  p.redFlags.push({ reason, round: g.turn.round });
  bumpStat(g, playerId, 'redFlagsTotal');
  log(g, `🚩 ${p.name} gets a Red Flag: ${reason}.`, { playerId, tone: 'bad' });
}

function scrubOldestFlag(p) {
  if (!p.redFlags.length) throw new RuleError('No Red Flags to scrub');
  return p.redFlags.shift();
}

/** Removes one keepable card from a player and returns it to its deck's discard pile. */
export function spendKeepCard(g, playerId, card) {
  const p = getPlayer(g, playerId);
  const i = p.keepCards.findIndex((c) => c.card === card);
  if (i < 0) throw new RuleError('You do not hold that card');
  const [spent] = p.keepCards.splice(i, 1);
  g.decks[spent.deck].discard.push(spent.cardId);
  return spent;
}

export function legalFixer(g, playerId, bills) {
  const p = getPlayer(g, playerId);
  if (!p.redFlags.length) throw new RuleError('No Red Flags to scrub');
  payWithBills(g, playerId, bills, LEGAL_FIXER_FEE, { kind: 'bank' }, { category: 'fee', reason: 'Legal Fixer' });
  const flag = scrubOldestFlag(p);
  log(g, `${p.name} pays a Legal Fixer to scrub a Red Flag (${flag.reason}).`, { playerId, tone: 'info' });
}

export function immunityScrub(g, playerId) {
  const p = getPlayer(g, playerId);
  if (!p.redFlags.length) throw new RuleError('No Red Flags to scrub');
  spendKeepCard(g, playerId, 'immunity');
  const flag = scrubOldestFlag(p);
  log(g, `${p.name} burns Diplomatic Immunity to scrub a Red Flag (${flag.reason}).`, { playerId, tone: 'info' });
}

/** Visa stamps for Passport tab 1: every owned attraction. */
export function visaStamps(g, playerId) {
  return ownedIndices(g, playerId, 'attraction').map((i) => {
    const tile = tileAt(g, i);
    return {
      index: i,
      landmarkId: tile.landmarkId,
      name: tile.name,
      short: tile.short,
      country: tile.country,
      flag: tile.flag,
      region: tile.region,
      glyph: tile.glyph,
      since: g.ownership[i].since,
      level: g.ownership[i].level,
    };
  });
}
