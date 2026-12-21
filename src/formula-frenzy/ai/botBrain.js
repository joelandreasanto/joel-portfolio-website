/* ============================================================================
   FORMULA FRENZY — CALM AI DRIVER BRAIN
   Returns one action per call so bots respect table pacing and card-read pauses.
   ============================================================================ */

import { AUCTION_BID_INCREMENT, PIT_REPAIR_BAIL } from '../config/rules.js';
import {
  canDowngradeTile,
  canMortgageTile,
  canUpgradeTile,
  getActivePlayer,
  getOwnedTiles,
  getPlayerById,
} from '../engine/selectors.js';

export function chooseBotAction(state) {
  if (!state || state.phase !== 'playing') return null;

  // 1. Pending decision?
  const top = state.pending[0];
  if (top) {
    // 10-second live auction frenzy: any eligible bot willing to outbid can jump in!
    if (top.kind === 'auction') {
      const tile = state.board[top.tileIndex];
      const minBid = top.highBidderId ? top.highBid + AUCTION_BID_INCREMENT : top.reserve;
      const willingBots = (top.bidders || [])
        .map((id) => getPlayerById(state, id))
        .filter((b) => {
          if (!b || !b.isBot || b.bankrupt || b.id === top.highBidderId) return false;
          // Each bot has a deterministic valuation cap between 78% and 102% of list price
          const personality = 0.78 + ((b.name.charCodeAt(0) % 7) * 0.04);
          const cap = Math.min(b.cash - 110, Math.round(tile.price * personality));
          return minBid <= cap;
        });

      if (willingBots.length > 0) {
        const chosen = willingBots[state.seq % willingBots.length];
        const bumpStep = minBid + 20 <= chosen.cash - 120 && state.seq % 3 === 0 ? 15 : 0;
        const bidAmt = Math.round((minBid + bumpStep) / 5) * 5;
        return { type: 'PLACE_BID', playerId: chosen.id, amount: bidAmt };
      }
      // In headless bot-only games, resolve immediately once no bot wants to bid higher
      const hasEligibleHuman = (top.bidders || []).some((id) => {
        const pl = getPlayerById(state, id);
        return pl && !pl.isBot && !pl.bankrupt;
      });
      if (!hasEligibleHuman) {
        return { type: 'RESOLVE_AUCTION' };
      }
      return null;
    }

    const p = getPlayerById(state, top.playerId);
    if (!p || !p.isBot) return null;

    if (top.kind === 'cardReveal') {
      return { type: 'ACKNOWLEDGE_CARD' };
    }

    if (top.kind === 'buyOffer') {
      // Keep at least $120 cushion early, unless it's a fuel depot or cheap track
      const reserve = p.cash > 450 ? 120 : 60;
      if (p.cash >= top.price + reserve || (top.price <= 150 && p.cash >= top.price + 20)) {
        return { type: 'BUY_PROPERTY' };
      }
      return { type: 'DECLINE_PROPERTY' };
    }

    if (top.kind === 'wetTyresOffer') {
      if (p.cash >= top.cost + 80) {
        return { type: 'BUY_WET_TYRES' };
      }
      return { type: 'SKIP_WET_TYRES' };
    }

    if (top.kind === 'debt') {
      if (p.cash >= 0) return { type: 'RESOLVE_DEBT' };
      const owned = getOwnedTiles(state, p.id);
      const downgradable = owned.find((t) => canDowngradeTile(state, p.id, t.index));
      if (downgradable) return { type: 'DOWNGRADE_TILE', tileIndex: downgradable.index, playerId: p.id };
      const mortgagable = owned.find((t) => canMortgageTile(state, p.id, t.index));
      if (mortgagable) return { type: 'MORTGAGE_TILE', tileIndex: mortgagable.index, playerId: p.id };
      return { type: 'DECLARE_BANKRUPTCY' };
    }
  }

  // Respond to open trade offers addressed to any bot
  const incomingTrade = (state.trades || []).find((tr) => {
    const target = getPlayerById(state, tr.toId);
    return target && target.isBot && !target.bankrupt;
  });
  if (incomingTrade) {
    const bot = getPlayerById(state, incomingTrade.toId);
    const offeredVal =
      incomingTrade.offerCash +
      incomingTrade.offerTiles.reduce((s, idx) => s + (state.board[idx]?.price || 0), 0);
    const requestedVal =
      incomingTrade.requestCash +
      incomingTrade.requestTiles.reduce((s, idx) => s + (state.board[idx]?.price || 0), 0);
    if (offeredVal >= requestedVal * 0.92 && bot.cash >= incomingTrade.requestCash) {
      return { type: 'ACCEPT_TRADE', tradeId: incomingTrade.id };
    }
    return { type: 'REJECT_TRADE', tradeId: incomingTrade.id };
  }

  const active = getActivePlayer(state);
  if (!active || !active.isBot) return null;

  if (state.turnPhase === 'skipped') {
    return { type: 'END_TURN' };
  }

  if (state.turnPhase === 'preRoll') {
    if (active.inPit) {
      if (active.appealCards > 0) return { type: 'USE_APPEAL_CARD' };
      if (active.cash >= PIT_REPAIR_BAIL + 180) return { type: 'PAY_PIT_BAIL' };
    }
    return { type: 'ROLL_DICE' };
  }

  if (state.turnPhase === 'rolled') {
    // Consider upgrading one owned full set if cash buffer is healthy
    const owned = getOwnedTiles(state, active.id);
    for (const tile of owned) {
      if (canUpgradeTile(state, active.id, tile.index) && active.cash >= tile.upgradeCost + 260) {
        return { type: 'UPGRADE_TILE', tileIndex: tile.index, playerId: active.id };
      }
    }
    return { type: 'END_TURN' };
  }

  return null;
}

/**
 * Simulated human-like reaction time (ms) for bots during the 5-light start sequence.
 */
export function rollBotStartReaction(rngValue) {
  // ~8% chance a bot jumps the start!
  if (rngValue < 0.08) {
    return { jumpStart: true, reactionMs: null };
  }
  const reactionMs = Math.round(235 + ((rngValue - 0.08) / 0.92) * 320);
  return { jumpStart: false, reactionMs };
}
