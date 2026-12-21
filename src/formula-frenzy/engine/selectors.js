/* ============================================================================
   FORMULA FRENZY — PURE SELECTORS
   ============================================================================ */

import {
  FUEL_DEPOT_FEES,
  MAX_UPGRADE_LEVEL,
  UTILITY_MULTIPLIERS,
  getCircuitTrackFee,
  getMortgageValue,
  getUnmortgageCost,
} from '../config/economy.js';
import { NET_WORTH_POINTS_DIVISOR, RAIN_UTILITY_MULTIPLIER } from '../config/rules.js';

export function getActivePlayer(state) {
  return state.players[state.currentTurnIndex] || null;
}

export function getPlayerById(state, id) {
  return state.players.find((p) => p.id === id) || null;
}

export function getAlivePlayers(state) {
  return state.players.filter((p) => !p.bankrupt);
}

export function getOwnedTiles(state, playerId) {
  return state.board.filter((tile) => state.ownership[tile.index]?.ownerId === playerId);
}

export function getSetTiles(state, setId) {
  return state.board.filter((t) => t.type === 'circuit' && t.set === setId);
}

export function ownsFullSet(state, playerId, setId) {
  const tiles = getSetTiles(state, setId);
  if (!tiles.length) return false;
  return tiles.every((t) => {
    const own = state.ownership[t.index];
    return own && own.ownerId === playerId && !own.mortgaged;
  });
}

export function countOwnedByType(state, playerId, type) {
  return state.board.filter((t) => {
    if (t.type !== type) return false;
    const own = state.ownership[t.index];
    return own && own.ownerId === playerId && !own.mortgaged;
  }).length;
}

export function calculateLandingFee(state, tileIndex, diceTotal = 7) {
  const tile = state.board[tileIndex];
  const own = state.ownership[tileIndex];
  if (!tile || !own || !own.ownerId || own.mortgaged) return 0;

  const isRain = state.weather.stage === 'rain';

  if (tile.type === 'circuit') {
    const full = ownsFullSet(state, own.ownerId, tile.set);
    return getCircuitTrackFee(tile, own.level || 0, full);
  }

  if (tile.type === 'fuelDepot') {
    const count = countOwnedByType(state, own.ownerId, 'fuelDepot');
    const base = FUEL_DEPOT_FEES[Math.min(count, 4)] || 25;
    return isRain ? Math.round(base * RAIN_UTILITY_MULTIPLIER) : base;
  }

  if (tile.type === 'utility') {
    const count = countOwnedByType(state, own.ownerId, 'utility');
    const mult = UTILITY_MULTIPLIERS[Math.min(count, 2)] || 4;
    const base = Math.max(2, diceTotal) * mult;
    return isRain && tile.rainBonus ? Math.round(base * RAIN_UTILITY_MULTIPLIER) : base;
  }

  return 0;
}

export function canUpgradeTile(state, playerId, tileIndex) {
  const tile = state.board[tileIndex];
  const own = state.ownership[tileIndex];
  const player = getPlayerById(state, playerId);
  if (!tile || tile.type !== 'circuit' || !own || !player) return false;
  if (own.ownerId !== playerId || own.mortgaged) return false;
  if ((own.level || 0) >= MAX_UPGRADE_LEVEL) return false;
  if (!ownsFullSet(state, playerId, tile.set)) return false;
  if (player.cash < tile.upgradeCost) return false;

  // Even-building rule across the 3-circuit set
  const setTiles = getSetTiles(state, tile.set);
  const minLevel = Math.min(...setTiles.map((t) => state.ownership[t.index]?.level || 0));
  return (own.level || 0) <= minLevel;
}

export function canDowngradeTile(state, playerId, tileIndex) {
  const tile = state.board[tileIndex];
  const own = state.ownership[tileIndex];
  if (!tile || tile.type !== 'circuit' || !own) return false;
  if (own.ownerId !== playerId || (own.level || 0) <= 0) return false;
  const setTiles = getSetTiles(state, tile.set);
  const maxLevel = Math.max(...setTiles.map((t) => state.ownership[t.index]?.level || 0));
  return (own.level || 0) >= maxLevel;
}

export function canMortgageTile(state, playerId, tileIndex) {
  const tile = state.board[tileIndex];
  const own = state.ownership[tileIndex];
  if (!tile || !tile.ownable || !own) return false;
  if (own.ownerId !== playerId || own.mortgaged) return false;
  if (tile.type === 'circuit') {
    const setTiles = getSetTiles(state, tile.set);
    if (setTiles.some((t) => (state.ownership[t.index]?.level || 0) > 0)) return false;
  }
  return true;
}

export function canUnmortgageTile(state, playerId, tileIndex) {
  const tile = state.board[tileIndex];
  const own = state.ownership[tileIndex];
  const player = getPlayerById(state, playerId);
  if (!tile || !tile.ownable || !own || !player) return false;
  if (own.ownerId !== playerId || !own.mortgaged) return false;
  return player.cash >= getUnmortgageCost(tile.price);
}

export function getPlayerNetWorth(state, playerId) {
  const p = getPlayerById(state, playerId);
  if (!p) return 0;
  let total = p.cash;
  for (const tile of state.board) {
    const own = state.ownership[tile.index];
    if (!own || own.ownerId !== playerId) continue;
    total += own.mortgaged ? getMortgageValue(tile.price) : tile.price;
    if (tile.type === 'circuit' && own.level > 0) {
      total += own.level * tile.upgradeCost;
    }
  }
  return total;
}

export function getPlayerChampionshipScore(state, playerId) {
  const p = getPlayerById(state, playerId);
  if (!p) return 0;
  const netWorth = getPlayerNetWorth(state, playerId);
  return p.championshipPoints + Math.floor(Math.max(0, netWorth) / NET_WORTH_POINTS_DIVISOR);
}

export function getStandings(state) {
  return [...state.players]
    .map((p) => {
      const netWorth = getPlayerNetWorth(state, p.id);
      const totalScore = getPlayerChampionshipScore(state, p.id);
      const ownedCount = getOwnedTiles(state, p.id).length;
      return {
        player: p,
        netWorth,
        totalScore,
        ownedCount,
      };
    })
    .sort((a, b) => {
      if (a.player.bankrupt !== b.player.bankrupt) return a.player.bankrupt ? 1 : -1;
      if (state.settings.mode === 'championship') {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      }
      return b.netWorth - a.netWorth;
    });
}
