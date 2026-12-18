/* ============================================================================
   TOURIST TRAP — RULE CONSTANTS
   Every tunable number of the rulebook lives here. Engine modules import from
   this file only; nothing is hard-coded elsewhere.
   ============================================================================ */

/** Physical banknote denominations, largest first. */
export const DENOMINATIONS = [500, 100, 50, 20, 10, 5, 1];

/** Board configuration options (Section 2). */
export const BOARD_SHAPES = [
  { sides: 6, label: '6-Sided Hexagon', sublabel: 'Grand Tour' },
  { sides: 4, label: '4-Sided Square', sublabel: 'Classic' },
];

export const SIDE_LENGTHS = [
  { tilesPerSide: 8, label: 'Compact' },
  { tilesPerSide: 10, label: 'Standard' },
  { tilesPerSide: 12, label: 'Grand Marathon' },
];

/** Attraction counts per board shape and side length (Section 2). */
export const ATTRACTION_COUNTS = {
  6: { 8: 24, 10: 36, 12: 42 },
  4: { 8: 16, 10: 24, 12: 28 },
};

/**
 * Continental draw quotas per attraction count (Section 5):
 * at least 2–3 Oceania, balanced Africa / Asia / Americas, extra Europe slots.
 */
export const CONTINENTAL_QUOTAS = {
  16: { africa: 3, asia: 3, oceania: 2, southAmerica: 2, northAmerica: 2, europe: 4 },
  24: { africa: 4, asia: 4, oceania: 2, southAmerica: 4, northAmerica: 4, europe: 6 },
  28: { africa: 5, asia: 5, oceania: 3, southAmerica: 4, northAmerica: 4, europe: 7 },
  36: { africa: 7, asia: 7, oceania: 3, southAmerica: 6, northAmerica: 5, europe: 8 },
  42: { africa: 8, asia: 8, oceania: 4, southAmerica: 8, northAmerica: 6, europe: 8 },
};

/** Lobby defaults (Section 9). Live Auctions arrive with Phase 2. */
export const DEFAULT_SETTINGS = {
  sides: 6,
  tilesPerSide: 10,
  flightDie: true,
  seasonalEvents: true,
  exactMatch: true,
  startingCash: 1500,
};

export const STARTING_CASH_OPTIONS = [1000, 1250, 1500, 1750, 2000, 2500, 3000];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

/** Departure Gate (Section 2). */
export const DEPARTURE_BONUS = 200;
export const DEPARTURE_BONUS_BOOM = 300;

/** Foreign Jail (Section 2). */
export const BAIL_BASE = 50;
export const RED_FLAG_SURCHARGE = 25; // added to bail & customs fines per Red Flag
export const MAX_JAIL_ATTEMPTS = 3; // after the 3rd failed doubles roll, bail is due and you move
export const MAX_CONSECUTIVE_DOUBLES = 3;

/** Teleférico stations (Section 2, hexagon only). */
export const TELEFERICO_FARE = 50;

/** Border Control (Section 2, hexagon only). */
export const BORDER_VISA_FEE = 50;
export const BORDER_PASS_ROLL = 4; // 4+ on 1d6 passes free
export const BORDER_PASS_ROLL_FLAGGED = 5; // 5+ with any Red Flags
export const BORDER_FAIL_FINE = 100; // approved fix: failed roll = $100 + $25 per Red Flag

/** Airport Hubs (Section 2). */
export const FAST_TRAVEL_MIN_HUBS = 3;
export const FAST_TRAVEL_FEE = 50;

/** Non-ownable fine / fee tiles (Section 2). Cash goes into the Lounge pool. */
export const TAXI_FEE_PER_PIP = 10; // 2d6 × $10 × regional factor
export const TAXI_REGIONAL_FACTOR = {
  africa: 0.5,
  asia: 1.0,
  southAmerica: 1.0,
  northAmerica: 2.0,
  oceania: 2.0,
  europe: 3.0,
};
export const EXCHANGE_LOSS_PER_PIP = 15; // 1d6 × $15
export const SOUVENIR_DUTY_FLAT = 120;
export const SOUVENIR_DUTY_PERCENT = 0.1;
export const CLINIC_BILL = 150;

/** Passport (Section 4). */
export const LEGAL_FIXER_FEE = 100;

/** Seasonal events (Section 4). */
export const SEASONAL_EVERY_ROUNDS = 5;
export const DAY_LENGTH_MS = 6 * 60 * 1000;
export const NIGHT_LENGTH_MS = 4 * 60 * 1000;
export const CYCLE_LENGTH_MS = DAY_LENGTH_MS + NIGHT_LENGTH_MS;

/** Natural disasters & weather grounding (Section 4). */
export const RARE_DISASTER_CHANCE = 0.08; // rolled at the start of every round from round 2
export const HURRICANE_SKIP_TURNS = 2;
export const BLIZZARD_SKIP_TURNS = 1;
export const STORM_SKIP_TURNS = 1;
export const EMERGENCY_CHARTER_FEE = 150;

/** Brass Flight Die faces (Section 3). */
export const FLIGHT_DIE_FACES = [
  { id: 'one', label: '1', steps: 1 },
  { id: 'two', label: '2', steps: 2 },
  { id: 'three', label: '3', steps: 3 },
  { id: 'flight', label: '✈️', steps: 0 },
  { id: 'taxi', label: '🚕', steps: 0 },
  { id: 'blank', label: '—', steps: 0 },
  { id: 'blank', label: '—', steps: 0 },
  { id: 'blank', label: '—', steps: 0 },
];

/** Ledger caps keep saved games small. */
export const LOG_LIMIT = 250;
export const LEDGER_LIMIT = 1500;
