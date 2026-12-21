/* ============================================================================
   FORMULA FRENZY — ECONOMY, UPGRADE TIERS & FEE CURVES
   Player-facing copy calls fees "Track Fees", "Depot Fees" and "Tech Fees".
   ============================================================================ */

export const UPGRADE_TIERS = [
  { level: 0, name: 'Base Circuit', short: 'Base' },
  { level: 1, name: 'Grandstands', short: 'Stands' },
  { level: 2, name: 'Hospitality Paddock', short: 'Paddock' },
  { level: 3, name: 'Night Floodlights', short: 'Lights' },
  { level: 4, name: 'Grand Prix Status', short: 'GP' },
];

export const MAX_UPGRADE_LEVEL = 4;

/** 8 color-coded circuit tiers (3 tracks per tier = 24 circuits). */
export const CIRCUIT_SETS = {
  desert: {
    id: 'desert',
    name: 'Desert & Twilight',
    color: '#D97706',
    soft: 'rgba(217, 119, 6, 0.18)',
    upgradeCost: 50,
  },
  asia: {
    id: 'asia',
    name: 'Asia-Pacific',
    color: '#06B6D4',
    soft: 'rgba(6, 182, 212, 0.18)',
    upgradeCost: 50,
  },
  americas: {
    id: 'americas',
    name: 'Americas',
    color: '#EC4899',
    soft: 'rgba(236, 72, 153, 0.18)',
    upgradeCost: 100,
  },
  legends: {
    id: 'legends',
    name: 'Motorsport Legends',
    color: '#F97316',
    soft: 'rgba(249, 115, 22, 0.18)',
    upgradeCost: 100,
  },
  heritage: {
    id: 'heritage',
    name: 'European Heritage',
    color: '#EF4444',
    soft: 'rgba(239, 68, 68, 0.18)',
    upgradeCost: 150,
  },
  technical: {
    id: 'technical',
    name: 'Fast & Technical',
    color: '#EAB308',
    soft: 'rgba(234, 179, 8, 0.18)',
    upgradeCost: 150,
  },
  speed: {
    id: 'speed',
    name: 'Temples of Speed',
    color: '#10B981',
    soft: 'rgba(16, 185, 129, 0.18)',
    upgradeCost: 200,
  },
  crown: {
    id: 'crown',
    name: 'Crown Jewels',
    color: '#6366F1',
    soft: 'rgba(99, 102, 241, 0.22)',
    upgradeCost: 200,
  },
};

export const FUEL_DEPOT_PRICE = 200;
export const FUEL_DEPOT_FEES = [0, 25, 50, 100, 200]; // indexed by count owned (1..4)

export const UTILITY_PRICE = 150;
export const UTILITY_MULTIPLIERS = [0, 4, 10]; // indexed by count owned (1..2)

export const MORTGAGE_RATE = 0.5;
export const UNMORTGAGE_RATE = 0.55;

export function getMortgageValue(price) {
  return Math.round((price * MORTGAGE_RATE) / 5) * 5;
}

export function getUnmortgageCost(price) {
  return Math.round((price * UNMORTGAGE_RATE) / 5) * 5;
}

/**
 * Compute Track Fee for a circuit tile.
 * - Full set with 0 upgrades doubles the base fee.
 * - Upgrades 1..4 use the circuit's explicit fee ladder.
 */
export function getCircuitTrackFee(tile, upgradeLevel, ownsFullSet) {
  const ladder = tile.fees;
  if (!ladder) return 0;
  if (upgradeLevel <= 0) {
    return ownsFullSet ? ladder[0] * 2 : ladder[0];
  }
  return ladder[Math.min(upgradeLevel, MAX_UPGRADE_LEVEL)];
}
