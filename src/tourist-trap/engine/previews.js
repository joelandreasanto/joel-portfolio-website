/* ============================================================================
   TOURIST TRAP — TILE PREVIEWS (Patch 4A, read-only)
   What a traveler would face on a tile, in one short line, so no choice
   ever hides a fee: "Owned by Nia · Pay $80 ticket", "Unowned · Available
   to buy ($240)", "Broken-meter fare · 2d6 × $10 × 1.5". Used on every
   choice button (Teleférico, Brass Flight Die, Fast-Travel, swaps), by the
   Current Tile card and by the 3D street-view hologram labels.
   ============================================================================ */

import { VIP_TIERS, UTILITY_MULTIPLIERS } from '../config/economy.js';
import { BORDER_VISA_FEE, EXCHANGE_LOSS_PER_PIP, TAXI_FEE_PER_PIP, TAXI_REGIONAL_FACTOR } from '../config/rules.js';
import { REGION_STYLES } from '../config/theme.js';
import { landmarkTarget } from './cardEffects.js';
import { countOwned, fineFactor, freeStayVoucher, isOwnable, nextIndexWhere, ownershipOf, playerById, rentFor, tileAt, upgradeLevelsOwned } from './selectors.js';
import { clinicBill, souvenirDutyQuote } from './tileEffects.js';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const times = (f) => (f === 1 ? '' : ` × ${Math.round(f * 100) / 100}`);

/**
 * @param {object} g engine state
 * @param {string|null} playerId who would stand there (null: a neutral look)
 * @param {number} index tile
 * @param {{ diceTotal?: number }} [ctx] a known dice total prices a utility exactly
 * @returns {{ summary:string, label:string, owner:object|null, cost:number|null, tone:'free'|'own'|'buy'|'fee'|'risk'|'good' }}
 *   summary: the one-line preview; label: the fee or effect alone (compact cards, holograms)
 */
export function tilePreview(g, playerId, index, { diceTotal = 0 } = {}) {
  const tile = tileAt(g, index);
  const player = playerId ? playerById(g, playerId) : null;
  if (isOwnable(tile)) {
    const own = ownershipOf(g, index);
    if (!own) return { summary: `Unowned · Available to buy (${money(tile.price)})`, label: `For sale · ${money(tile.price)}`, owner: null, cost: tile.price, tone: 'buy' };
    const owner = playerById(g, own.owner);
    const by = `Owned by ${owner && owner.id === playerId ? 'you' : (owner?.name ?? 'a traveler')}`;
    if (owner && owner.id === playerId) return { summary: `${by} · no fee`, label: 'Your site · no fee', owner, cost: 0, tone: 'own' };
    if (own.mortgaged) return { summary: `${by} · mortgaged, free visit`, label: 'Mortgaged · free visit', owner, cost: 0, tone: 'free' };
    if (playerId && freeStayVoucher(g, index, playerId)) return { summary: `${by} · Free-Stay Voucher, no fee`, label: 'Voucher · no fee', owner, cost: 0, tone: 'free' };
    if (tile.kind === 'utility') {
      const mult = UTILITY_MULTIPLIERS[countOwned(g, own.owner, 'utility')];
      if (diceTotal) return { summary: `${by} · Pay ${money(diceTotal * mult)} utility fee`, label: `Fee ${money(diceTotal * mult)}`, owner, cost: diceTotal * mult, tone: 'fee' };
      return { summary: `${by} · Pay 2d6 × ${mult} utility fee`, label: `Fee 2d6 × ${mult}`, owner, cost: null, tone: 'fee' };
    }
    const fee = rentFor(g, index);
    const what = tile.kind === 'airport' ? 'hub fee' : `${VIP_TIERS[own.level || 0].short} ticket`;
    return { summary: `${by} · Pay ${money(fee)} ${what}`, label: `${tile.kind === 'airport' ? 'Hub fee' : 'Ticket'} ${money(fee)}`, owner, cost: fee, tone: 'fee' };
  }
  const f = fineFactor(g);
  switch (tile.kind) {
    case 'card':
      return { summary: `${tile.deck === 'boardingPass' ? 'Boarding Pass' : 'Travel Diary'} · draw a card`, label: 'Draw a card', owner: null, cost: null, tone: 'risk' };
    case 'taxi': {
      const factor = TAXI_REGIONAL_FACTOR[tile.zone] ?? 1;
      return { summary: `Broken-meter fare · 2d6 × $${TAXI_FEE_PER_PIP}${times(factor * f)}`, label: `Fare 2d6 × $${TAXI_FEE_PER_PIP}${times(factor * f)}`, owner: null, cost: null, tone: 'risk' };
    }
    case 'currencyExchange':
      return { summary: `Bad exchange rate · lose 1d6 × $${EXCHANGE_LOSS_PER_PIP}${times(f)}`, label: `Lose 1d6 × $${EXCHANGE_LOSS_PER_PIP}${times(f)}`, owner: null, cost: null, tone: 'risk' };
    case 'souvenirDuty': {
      const q = player ? souvenirDutyQuote(g, player) : null;
      return {
        summary: q ? `Souvenir Duty · ${money(q.flat)} or 10% (${money(q.percent)})` : 'Souvenir Duty · flat fee or 10% of cash',
        label: 'Duty: flat or 10%',
        owner: null,
        cost: q ? Math.min(q.flat, q.percent) : null,
        tone: 'fee',
      };
    }
    case 'clinic':
      return { summary: `Tropical Clinic · ${money(clinicBill(g))} bill or airlift`, label: `Bill ${money(clinicBill(g))}`, owner: null, cost: clinicBill(g), tone: 'fee' };
    case 'borderControl':
      return { summary: `Border Control · ${money(BORDER_VISA_FEE)} visa or roll`, label: `Visa ${money(BORDER_VISA_FEE)} or roll`, owner: null, cost: BORDER_VISA_FEE, tone: 'risk' };
    case 'customsBust':
      return { summary: 'Customs Bust · straight to Foreign Jail', label: 'Go to Foreign Jail', owner: null, cost: null, tone: 'risk' };
    case 'airportLounge':
      return g.loungePool > 0
        ? { summary: `Airport Lounge · collect the ${money(g.loungePool)} jackpot`, label: `Jackpot ${money(g.loungePool)}`, owner: null, cost: 0, tone: 'good' }
        : { summary: 'Airport Lounge · the jackpot pool is empty', label: 'Pool empty', owner: null, cost: 0, tone: 'free' };
    case 'departureGate':
      return { summary: 'Departure Gate · no fee', label: 'No fee', owner: null, cost: 0, tone: 'free' };
    case 'foreignJail':
      return { summary: 'Foreign Jail · just visiting, no fee', label: 'Just visiting', owner: null, cost: 0, tone: 'free' };
    case 'teleferico':
      return { summary: 'Teleférico station · no fee (gondola ride offered)', label: 'Gondola station', owner: null, cost: 0, tone: 'free' };
    default:
      return { summary: 'No fee', label: 'No fee', owner: null, cost: 0, tone: 'free' };
  }
}

/** A tile's display name: airports by code and city, everything else by its short name. */
export const tileTitle = (tile) => (tile.kind === 'airport' ? `${tile.code} ${tile.city}` : tile.short || tile.name);

/**
 * The Continue button of a drawn card says what pressing it does, so a
 * movement card reads as an order ("Fly to Machu Picchu") and a fee as a fee.
 */
export function cardActionLabel(g, playerId, card) {
  const e = card.effect;
  const player = playerById(g, playerId);
  const from = player ? player.position : 0;
  const nameAt = (index) => (index === null || index === undefined ? null : tileTitle(tileAt(g, index)));
  switch (e.type) {
    case 'keep':
      return 'Keep the card';
    case 'advanceToNearest': {
      const target = nameAt(nextIndexWhere(g, from, (t) => t.kind === e.target));
      return target ? `${e.target === 'airport' ? 'Fly' : 'Ride'} to ${target}` : 'Continue';
    }
    case 'advanceToNextAttraction': {
      const target = nameAt(nextIndexWhere(g, from, (t) => t.kind === 'attraction'));
      return target ? `Parade to ${target}` : 'Continue';
    }
    case 'flyToAirport': {
      const hub = g.board.tiles.find((t) => t.kind === 'airport' && t.airportId === e.airport);
      return hub ? `Fly to ${hub.code}` : 'Continue';
    }
    case 'flyToLandmark':
      return `Fly to ${nameAt(landmarkTarget(g, from, e)) ?? 'your flight'}`;
    case 'vipChauffeur':
      return 'Ride with the chauffeur';
    case 'advanceSteps':
      return `Advance ${e.steps} tiles`;
    case 'moveBack':
      return `Go back ${e.steps} tiles`;
    case 'collectThenMoveBack':
      return `Collect ${money(e.amount)} · back ${e.steps} tiles`;
    case 'returnToBorder':
      return 'Head back to the border';
    case 'rollBack':
      return 'Roll for the detour';
    case 'goToJail':
      return 'Go to Foreign Jail';
    case 'ground':
      return 'Hunker down';
    case 'payAndSkip':
      return `Pay ${money(e.amount)} · skip a turn`;
    case 'swapPositions':
      return 'Choose who to swap with';
    case 'extraRoll':
      return 'Continue · extra roll';
    case 'collect':
      return `Collect ${money(e.amount)}`;
    case 'collectPerOwned':
      return `Collect ${money(e.base + e.per * countOwned(g, playerId, e.kind))}`;
    case 'collectFromEach':
      return `Collect ${money(e.amount)} from each traveler`;
    case 'pay':
      return `Continue · pay ${money(e.amount)}`;
    case 'payThenExtraRoll':
      return `Pay ${money(e.amount)} · extra roll`;
    case 'payPerAttraction': {
      const n = countOwned(g, playerId, 'attraction');
      return n ? `Continue · pay ${money(n * e.amount)}` : 'Continue (nothing to pay)';
    }
    case 'payPerUpgradeLevel': {
      const levels = upgradeLevelsOwned(g, playerId);
      return levels ? `Continue · pay ${money(levels * e.amount)}` : 'Continue (nothing to pay)';
    }
    default:
      return 'Continue';
  }
}

/** The story of a Broken-Meter Taxi / Tuk-Tuk or Currency Exchange fare, before any bill opens. */
export function fareCopy(game, d) {
  const taxi = d.kind === 'taxi';
  const tile = tileAt(game, d.tileIndex);
  const region = tile?.zone ? (REGION_STYLES[tile.zone]?.label ?? tile.zone) : null;
  const formula = `${d.dice === 2 ? '2d6' : '1d6'} × $${d.perPip}${taxi ? ` × ${d.factor} ${region ? `(${region} multiplier)` : 'regional multiplier'}` : ''}${d.eventFactor !== 1 ? ` × ${d.eventFactor} headline` : ''}`;
  return {
    kicker: taxi ? '🚕 Broken-Meter Tuk-Tuk / Taxi' : '💱 Airport Currency Exchange',
    title: taxi ? 'The driver claims the meter broke' : 'A very “special” tourist rate',
    story: taxi
      ? `Roll to determine your fare × the Regional Multiplier: ${formula}.`
      : `The booth’s rate is… creative. Roll to see how much you lose in the swap: ${formula}.`,
    formula,
  };
}

