/* ============================================================================
   FORMULA FRENZY — RULE CONSTANTS
   Single source of truth for every tunable number in the rulebook.
   ============================================================================ */

export const BOARD_SIZE = 48;

/** Physical banknote denominations, largest first. */
export const DENOMINATIONS = [500, 100, 50, 20, 10, 5, 1];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

export const STARTING_CASH_OPTIONS = [1000, 1250, 1500, 2000, 2500];
export const TARGET_LAP_OPTIONS = [8, 10, 15, 20];

export const DEFAULT_SETTINGS = {
  mode: 'classic', // 'classic' (last driver standing) | 'championship' (fixed laps + points)
  targetLaps: 10,
  strategyDie: true, // optional 3rd Strategy / DRS die
  weather: true, // smooth clear -> overcast -> rain -> drying cycle
  startLights: true, // 5-light start reaction sequence
  manualStep: true, // human drivers can step forward section-by-section (or click Drive All)
  liveAuctions: true, // 10-second live bidding frenzy at 50% reserve when a driver declines
  startingCash: 1500,
  botSpeed: 'relaxed', // 'relaxed' | 'fast'
};

/** Start / Finish Grid (Tile 0). */
export const START_BONUS = 200;
export const START_EXACT_MULTIPLIER = 2; // $400 when landing directly on Start / Finish

/** Pit Lane Repair Box (Tile 12). */
export const PIT_TILE_INDEX = 12;
export const PADDOCK_TILE_INDEX = 24;
export const GRAVEL_TILE_INDEX = 36;

export const PIT_REPAIR_BAIL = 50;
export const MAX_PIT_ATTEMPTS = 3;
export const MAX_CONSECUTIVE_DOUBLES = 3; // speeding in the pit lane / reckless driving -> Pit Lane

/** Scrutineering / Regulatory fines (go into the Paddock Club pot). */
export const WEIGHBRIDGE_FINE = 150; // Parc Ferme Weighbridge
export const COST_CAP_AUDIT_FINE = 100; // Cost Cap Audit (or 10% of cash, whichever is lower/capped cleanly)

/** Weather / Rain system. */
export const WEATHER_STAGES = ['clear', 'overcast', 'rain', 'drying'];
export const WEATHER_MIN_ROUNDS_CLEAR = 3;
export const WEATHER_RAIN_DURATION = 2;
export const WET_TYRES_FEE = 50;
export const RAIN_GRIP_PENALTY = 1; // -1 tile movement during rain without wet tyres (min 1)
export const RAIN_AQUAPLANE_FINE = 40; // rolling doubles in rain without wet tyres pays this into Paddock Club
export const RAIN_UTILITY_MULTIPLIER = 1.5; // +50% on Fuel Depots and Tyre Factory during rain

/** Optional 3rd Die: Strategy / DRS Die. */
export const STRATEGY_DIE_FACES = [
  { id: 'slip1', label: '+1', short: '+1', steps: 1, desc: 'Slipstream: +1 section' },
  { id: 'slip2', label: '+2', short: '+2', steps: 2, desc: 'Tow & Slipstream: +2 sections' },
  { id: 'slip3', label: '+3', short: '+3', steps: 3, desc: 'Full DRS Boost: +3 sections' },
  { id: 'drs', label: 'DRS', short: 'DRS', steps: 0, desc: 'DRS Zone: jump to next unowned circuit (or +4)' },
  { id: 'pit', label: 'PIT', short: 'PIT', steps: 0, desc: 'Pit Bonus: free Wet Tyres in rain or +$30 tyre rebate' },
  { id: 'blank', label: '—', short: '·', steps: 0, desc: 'No extra effect' },
  { id: 'blank', label: '—', short: '·', steps: 0, desc: 'No extra effect' },
  { id: 'blank', label: '—', short: '·', steps: 0, desc: 'No extra effect' },
];

/** Championship Points rules. */
export const LAP_COMPLETE_POINTS = 10;
export const FASTEST_LAP_BONUS_POINTS = 5;
export const NET_WORTH_POINTS_DIVISOR = 100;

/** Start Lights sequence (5 red lights + random hold). */
export const START_LIGHT_STEP_MS = 850;
export const START_LIGHT_MIN_HOLD_MS = 650;
export const START_LIGHT_MAX_HOLD_MS = 2200;
export const START_REACTION_TIMEOUT_MS = 4500;

/** Keys assigned to local pass-and-play seats during Start Lights. */
export const LOCAL_REACTION_KEYS = ['Space', 'KeyP', 'KeyQ', 'KeyM', 'KeyZ', 'KeyV'];
export const LOCAL_REACTION_KEY_LABELS = ['SPACE', 'P', 'Q', 'M', 'Z', 'V'];

export const LOG_LIMIT = 200;
export const CHAT_LIMIT = 120;
export const TRADE_MAX_ROUNDS = 3;
export const AUCTION_DURATION_MS = 10000;
export const AUCTION_BID_INCREMENT = 5;
