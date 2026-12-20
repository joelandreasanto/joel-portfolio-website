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

/**
 * Attraction counts per board shape and side length (Patch 3 rebalance):
 * every side carries the same mix, so a side is one continent's worth of
 * sites. Hexagon: 48 tiles = 24 sites, 60 = 30 sites (10 sets of 3), 72 = 36.
 */
export const ATTRACTION_COUNTS = {
  6: { 8: 24, 10: 30, 12: 36 },
  4: { 8: 16, 10: 20, 12: 24 },
};

/**
 * Patch 3: each side of the board belongs to one macro-region, in this
 * order from the Departure Gate, matching its Airport Hub and the 3D far
 * horizon behind it. Landmarks are drawn only from their own side's pool.
 */
export const REGION_SIDE_ORDER = ['africa', 'asia', 'oceania', 'southAmerica', 'northAmerica', 'europe'];

/**
 * Action / fee tiles on each board (Patch 3). Two Broken-Meter Taxis always
 * stand on opposite sides (the pair with the widest gap between regional
 * factors), both utilities are always in, the listed fines fill their slots
 * and Card tiles (Boarding Pass and Travel Diary, alternating) take every
 * slot left over. Hexagon Standard: 10 cards + 2 taxis + 2 utilities + 4
 * fines = 18 (3 per side).
 */
export const ACTION_TILE_PLAN = {
  6: {
    8: { taxis: 2, fines: ['currencyExchange', 'borderControl'] },
    10: { taxis: 2, fines: ['currencyExchange', 'souvenirDuty', 'clinic', 'borderControl'] },
    12: { taxis: 2, fines: ['currencyExchange', 'souvenirDuty', 'clinic', 'borderControl'] },
  },
  4: {
    8: { taxis: 2, fines: ['currencyExchange'] },
    10: { taxis: 2, fines: ['currencyExchange', 'souvenirDuty', 'clinic'] },
    12: { taxis: 2, fines: ['currencyExchange', 'souvenirDuty', 'clinic'] },
  },
};

/** Lobby defaults (Section 9). */
export const DEFAULT_SETTINGS = {
  sides: 6,
  tilesPerSide: 10,
  flightDie: true,
  seasonalEvents: true,
  liveAuctions: false,
  exactMatch: true,
  startingCash: 1500,
};

export const STARTING_CASH_OPTIONS = [1000, 1250, 1500, 1750, 2000, 2500, 3000];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

/** Departure Gate (Section 2). Passing pays the allowance; landing exactly on it pays double. */
export const DEPARTURE_BONUS = 200;
export const DEPARTURE_BONUS_BOOM = 300;
export const DEPARTURE_EXACT_MULTIPLIER = 2;

/** Foreign Jail (Section 2). */
export const BAIL_BASE = 50;
export const RED_FLAG_SURCHARGE = 25; // added to bail & customs fines per Red Flag
export const MAX_JAIL_ATTEMPTS = 3; // after the 3rd failed doubles roll, bail is due and you move
export const MAX_CONSECUTIVE_DOUBLES = 3; // a speeding penalty: Foreign Jail, no Red Flag, no allowance

/**
 * Teleférico stations (Section 2, hexagon only). The gondola runs only when a
 * traveler lands on a station (fare or Pass), or plays a Teleférico Pass from
 * any corner at the start of their turn. The shortcut never pays the Start
 * allowance, even when it crosses Departure Gate.
 */
export const TELEFERICO_FARE = 50;

/** Border Control (Section 2, hexagon only). */
export const BORDER_VISA_FEE = 50;
export const BORDER_PASS_ROLL = 4; // 4+ on 1d6 passes free
export const BORDER_PASS_ROLL_FLAGGED = 5; // 5+ with any Red Flags
export const BORDER_FAIL_FINE = 100; // approved fix: failed roll = $100 + $25 per Red Flag

/**
 * Airport Hubs (Section 2). Fast-Travel: own 3+ hubs (3 of 6 on the hexagon,
 * 3 of 4 on the square), land on one of them and fly to another hub you own,
 * at most once per turn, with no Start allowance.
 */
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

/** Trade & Offer Table (Section 3). An offer stays open for 1–3 rounds, chosen by its sender. */
export const TRADE_OFFER_MAX_ROUNDS = 3;
export const TRADE_OFFER_DEFAULT_ROUNDS = 3;
export const VOUCHER_MAX_USES = 5; // Free-Stay Voucher: up to 5 free visits to one site

/**
 * Live Auctions (Section 3, lobby toggle, Off by default). The traveler who
 * declined the site sits the auction out, and bidding opens at a reserve of
 * 50% of the list price, rounded to the nearest $5.
 */
export const AUCTION_DURATION_MS = 10 * 1000;
export const AUCTION_START_BID = 10; // floor for the reserve on very cheap sites
export const AUCTION_RESERVE_SHARE = 0.5;
export const AUCTION_RESERVE_STEP = 5;

/** Room Chat (Section 3). */
export const CHAT_LIMIT = 150;
export const CHAT_MAX_LENGTH = 200;
export const BOT_CHAT_GAP = 30; // engine events between two quips from the same bot

/** Ledger caps keep saved games small. */
export const LOG_LIMIT = 250;
export const LEDGER_LIMIT = 1500;
