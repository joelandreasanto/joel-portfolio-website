/* ============================================================================
   TOURIST TRAP — ECONOMY TABLES
   Original price / rent / upgrade numbers. The spec defines the shape of the
   economy (tiers, multipliers, fees); this file defines the curve. Tune here.
   ============================================================================ */

/** VIP Ticket Upgrade Ladder (Section 3). Level 0 is the Basic Ticket. */
export const VIP_TIERS = [
  { level: 0, name: 'Basic Ticket', short: 'Basic' },
  { level: 1, name: 'Audio Guide', short: 'Audio' },
  { level: 2, name: 'Guided Tour', short: 'Guided' },
  { level: 3, name: 'Fast-Track Pass', short: 'Fast-Track' },
  { level: 4, name: 'All-Inclusive VIP Package', short: 'VIP' },
];
export const MAX_VIP_LEVEL = VIP_TIERS.length - 1;

/** Attraction price curve endpoints (budget near Start → luxury near Finish). */
const PRICE_MIN = 60;
const PRICE_MAX = 400;
const PRICE_CURVE = 1.15;
const LAST_IN_SET_PREMIUM = 20;

/** Base rent as share of price, then multipliers of base rent per ladder step. */
const BASE_RENT_SHARE = 0.085;
export const FULL_SET_MULTIPLIER = 2; // "base rent, doubled when full set owned"
const LEVEL_RENT_MULTIPLIERS = [null, 5, 13, 30, 42]; // Audio Guide … VIP Package

/** Upgrade cost per tile for one ladder step. */
const UPGRADE_MIN = 50;
const UPGRADE_MAX = 200;

/** Mortgages: borrow 50% of value, lift for +10% interest. */
export const MORTGAGE_SHARE = 0.5;
export const UNMORTGAGE_INTEREST = 0.1;
/** Selling a VIP step back to the bank refunds half its cost. */
export const UPGRADE_SELLBACK_SHARE = 0.5;

/** Airport Hubs: price and rent by number of hubs the owner holds. */
export const AIRPORT_PRICE = 200;
export const AIRPORT_RENTS = [0, 25, 50, 100, 200, 300, 400];

/** Utilities: fee = dice roll × multiplier (one owned vs both owned). */
export const UTILITY_PRICE = 150;
export const UTILITY_MULTIPLIERS = [0, 5, 12];

const roundTo = (value, step) => Math.round(value / step) * step;
const ceilTo = (value, step) => Math.ceil(value / step) * step;

/**
 * Price sheet for one attraction tile.
 * @param {number} setRank 0-based rank of the color set along the board
 * @param {number} setCount total number of color sets on this board
 * @param {number} indexInSet 0-based position of the tile within its set
 * @param {number} setSize 2 or 3
 */
export function attractionPriceSheet(setRank, setCount, indexInSet, setSize) {
  const t = setCount <= 1 ? 0 : setRank / (setCount - 1);
  const setBase = roundTo(PRICE_MIN + (PRICE_MAX - PRICE_MIN) * Math.pow(t, PRICE_CURVE), 10);
  const price = indexInSet === setSize - 1 ? setBase + LAST_IN_SET_PREMIUM : setBase;
  const baseRent = Math.max(4, roundTo(price * BASE_RENT_SHARE, 2));
  const rents = [baseRent, ...LEVEL_RENT_MULTIPLIERS.slice(1).map((m) => roundTo(baseRent * m, 5))];
  const upgradeCost = roundTo(UPGRADE_MIN + (UPGRADE_MAX - UPGRADE_MIN) * t, 25);
  return {
    price,
    rents, // rents[0] = Basic Ticket (×2 with full set), rents[1..4] = ladder
    upgradeCost,
    mortgageValue: roundTo(price * MORTGAGE_SHARE, 5),
  };
}

export function unmortgageCost(mortgageValue) {
  return ceilTo(mortgageValue * (1 + UNMORTGAGE_INTEREST), 5);
}

export function airportPriceSheet() {
  return { price: AIRPORT_PRICE, mortgageValue: roundTo(AIRPORT_PRICE * MORTGAGE_SHARE, 5) };
}

export function utilityPriceSheet() {
  return { price: UTILITY_PRICE, mortgageValue: roundTo(UTILITY_PRICE * MORTGAGE_SHARE, 5) };
}
