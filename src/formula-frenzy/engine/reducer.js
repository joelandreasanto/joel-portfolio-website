/* ============================================================================
   FORMULA FRENZY — SINGLE PURE GAME REDUCER
   Every state mutation goes through gameReducer(state, action).
   Every accepted action bumps state.seq for deterministic replay & online sync.
   ============================================================================ */

import {
  AUCTION_BID_INCREMENT,
  BOARD_SIZE,
  CHAT_LIMIT,
  MAX_CONSECUTIVE_DOUBLES,
  MAX_PIT_ATTEMPTS,
  PIT_REPAIR_BAIL,
  RAIN_AQUAPLANE_FINE,
  RAIN_GRIP_PENALTY,
  STRATEGY_DIE_FACES,
  TRADE_MAX_ROUNDS,
} from '../config/rules.js';
import { getMortgageValue, getUnmortgageCost } from '../config/economy.js';
import { rollDie } from './rng.js';
import {
  canDowngradeTile,
  canMortgageTile,
  canUnmortgageTile,
  canUpgradeTile,
  getActivePlayer,
  getAlivePlayers,
  getPlayerById,
} from './selectors.js';
import { finalizeStartGrid, recordStartReaction } from './startLights.js';
import { advanceWeatherOnTurn, forceWeatherStage } from './weather.js';
import {
  adjustCash,
  appendLog,
  beginManualWalk,
  movePlayerOnTrack,
  sendPlayerToPit,
  stepManualWalk,
  updatePlayer,
} from './movement.js';
import { applyRevealedCard } from './cardEffects.js';

function bump(state) {
  return { ...state, seq: state.seq + 1 };
}

function advanceToNextTurn(state) {
  const alive = getAlivePlayers(state);
  if (alive.length <= 1) {
    return {
      ...state,
      phase: 'finished',
      winnerId: alive[0]?.id || null,
      pending: [],
    };
  }

  const count = state.players.length;
  let nextIdx = state.currentTurnIndex;
  let wrappedRound = false;

  for (let i = 0; i < count; i += 1) {
    nextIdx = (nextIdx + 1) % count;
    if (nextIdx === 0) wrappedRound = true;
    if (!state.players[nextIdx].bankrupt) break;
  }

  let next = {
    ...state,
    currentTurnIndex: nextIdx,
    lastDice: null,
    walk: null,
  };

  if (wrappedRound) {
    next = {
      ...next,
      round: next.round + 1,
      trades: (next.trades || []).filter((tr) => tr.expiresRound >= next.round + 1),
    };
  }

  // Advance weather reliably every turn so rain ALWAYS clears on schedule!
  next = advanceWeatherOnTurn(next);

  const nextDriver = next.players[nextIdx];
  if (nextDriver.skipTurns > 0) {
    next = {
      ...next,
      turnPhase: 'skipped',
    };
    return appendLog(
      next,
      `${nextDriver.name} serves a 1-round penalty (${nextDriver.jumpStarted ? 'Jump Start' : 'Barrier Contact'}).`,
      'danger'
    );
  }

  return {
    ...next,
    turnPhase: 'preRoll',
  };
}

export function gameReducer(state, action) {
  if (!state || !action?.type) return state;

  // Wall-clock rain cap (~2 min max rain so rain NEVER drags on!)
  if (action.type === 'CLEAR_RAIN_TIMEOUT') {
    if (!state.settings.weather) return state;
    if (state.weather?.stage === 'rain') {
      const next = forceWeatherStage(bump(state), 'drying');
      return appendLog(next, 'The rain shower passes over the peaks. A dry racing line forms.', 'info');
    }
    if (state.weather?.stage === 'drying') {
      const next = forceWeatherStage(bump(state), 'clear');
      return appendLog(next, 'Clear skies return over the valley. Wet tyres come off.', 'info');
    }
    return state;
  }

  // Room Chat works in any phase
  if (action.type === 'SEND_CHAT') {
    const text = String(action.text || '').trim().slice(0, 180);
    if (!text) return state;
    const sender = getPlayerById(state, action.playerId);
    let next = bump(state);
    return {
      ...next,
      chat: [
        ...(next.chat || []),
        {
          id: `c-${next.seq}`,
          playerId: action.playerId || null,
          name: sender?.name || action.name || 'Spectator',
          colorHex: sender?.colorHex || '#5EEAD4',
          text,
          seq: next.seq,
        },
      ].slice(-CHAT_LIMIT),
    };
  }

  // Start Lights Phase
  if (action.type === 'START_REACTION') {
    return bump(recordStartReaction(state, action));
  }
  if (action.type === 'START_TIMEOUT') {
    if (state.phase !== 'startLights') return state;
    return bump(finalizeStartGrid(state));
  }

  if (state.phase !== 'playing') return state;

  const active = getActivePlayer(state);
  if (!active) return state;

  switch (action.type) {
    case 'PAY_PIT_BAIL': {
      if (!active.inPit || state.turnPhase !== 'preRoll' || state.pending.length > 0) return state;
      if (active.cash < PIT_REPAIR_BAIL) return state;
      let next = bump(state);
      next = updatePlayer(next, active.id, {
        inPit: false,
        pitAttempts: 0,
        pitReason: null,
      });
      next = { ...next, paddockPot: next.paddockPot + PIT_REPAIR_BAIL };
      next = adjustCash(next, active.id, -PIT_REPAIR_BAIL, null, 'Pit Lane repair release');
      return appendLog(next, `${active.name} pays $${PIT_REPAIR_BAIL} to exit Pit Lane and rejoin the track.`, 'info');
    }

    case 'USE_APPEAL_CARD': {
      if (!active.inPit || active.appealCards <= 0 || state.turnPhase !== 'preRoll') return state;
      let next = bump(state);
      next = updatePlayer(next, active.id, (p) => ({
        ...p,
        inPit: false,
        pitAttempts: 0,
        pitReason: null,
        appealCards: p.appealCards - 1,
      }));
      return appendLog(next, `${active.name} uses a Steward Appeal pass to leave Pit Lane free!`, 'accent');
    }

    case 'STEP_FORWARD': {
      if (!state.walk || state.pending.length > 0) return state;
      return stepManualWalk(bump(state));
    }

    case 'FINISH_WALK': {
      if (!state.walk || state.pending.length > 0) return state;
      const { playerId, remaining, diceTotal, passStart } = state.walk;
      const next = { ...bump(state), walk: null };
      return movePlayerOnTrack(next, playerId, {
        steps: remaining.length,
        diceTotal,
        passStart,
      });
    }

    case 'ROLL_DICE': {
      if (state.turnPhase !== 'preRoll' || state.pending.length > 0 || state.walk) return state;

      let next = bump(state);
      const r1 = rollDie(next.seed, 6);
      const r2 = rollDie(r1.seed, 6);
      let seed = r2.seed;

      let strategyFace = null;
      if (next.settings.strategyDie) {
        const r3 = rollDie(seed, STRATEGY_DIE_FACES.length);
        seed = r3.seed;
        strategyFace = STRATEGY_DIE_FACES[r3.value - 1];
      }

      const d1 = r1.value;
      const d2 = r2.value;
      const isDoubles = d1 === d2;
      const baseTotal = d1 + d2;
      const isRain = next.settings.weather && next.weather.stage === 'rain';
      const noWetsInRain = isRain && !active.wetTyres;

      next = { ...next, seed };

      // Pit Lane escape roll
      if (active.inPit) {
        if (isDoubles) {
          next = updatePlayer(next, active.id, {
            inPit: false,
            pitAttempts: 0,
            pitReason: null,
            consecutiveDoubles: 0,
          });
          next = {
            ...next,
            turnPhase: 'rolled',
            lastDice: {
              seq: next.seq,
              playerId: active.id,
              d1,
              d2,
              strategyFace: null,
              total: baseTotal,
              isDoubles: true,
              rainReduced: false,
              aquaplaned: false,
            },
          };
          next = appendLog(next, `${active.name} rolls doubles (${d1}+${d2}) and rejoins from Pit Lane!`, 'accent');
          return movePlayerOnTrack(next, active.id, { steps: baseTotal, diceTotal: baseTotal });
        }

        const attempts = active.pitAttempts + 1;
        if (attempts >= MAX_PIT_ATTEMPTS) {
          next = updatePlayer(next, active.id, {
            inPit: false,
            pitAttempts: 0,
            pitReason: null,
          });
          next = {
            ...next,
            turnPhase: 'rolled',
            paddockPot: next.paddockPot + PIT_REPAIR_BAIL,
            lastDice: {
              seq: next.seq,
              playerId: active.id,
              d1,
              d2,
              strategyFace: null,
              total: baseTotal,
              isDoubles: false,
              rainReduced: false,
              aquaplaned: false,
            },
          };
          next = adjustCash(next, active.id, -PIT_REPAIR_BAIL, null, 'Mandatory Pit Lane release fee');
          next = appendLog(next, `${active.name} pays $${PIT_REPAIR_BAIL} on 3rd Pit Lane attempt and moves ${baseTotal}.`, 'warn');
          return movePlayerOnTrack(next, active.id, { steps: baseTotal, diceTotal: baseTotal });
        }

        next = updatePlayer(next, active.id, { pitAttempts: attempts });
        next = {
          ...next,
          turnPhase: 'rolled',
          lastDice: {
            seq: next.seq,
            playerId: active.id,
            d1,
            d2,
            strategyFace: null,
            total: baseTotal,
            isDoubles: false,
            rainReduced: false,
            aquaplaned: false,
          },
        };
        return appendLog(
          next,
          `${active.name} rolls ${d1}+${d2} (no doubles) and stays in Pit Lane (${attempts}/${MAX_PIT_ATTEMPTS}).`,
          'info'
        );
      }

      // Aquaplane in rain on doubles without wet tyres
      if (isDoubles && noWetsInRain) {
        const rainSteps = Math.max(1, baseTotal - RAIN_GRIP_PENALTY);
        next = updatePlayer(next, active.id, { consecutiveDoubles: 0 });
        next = {
          ...next,
          turnPhase: 'rolled',
          paddockPot: next.paddockPot + RAIN_AQUAPLANE_FINE,
          lastDice: {
            seq: next.seq,
            playerId: active.id,
            d1,
            d2,
            strategyFace,
            total: rainSteps,
            isDoubles: false,
            rainReduced: true,
            aquaplaned: true,
          },
        };
        next = adjustCash(next, active.id, -RAIN_AQUAPLANE_FINE, null, 'Aquaplane in Rain');
        next = appendLog(
          next,
          `Aquaplane! ${active.name} rolled doubles on slicks in the rain (-$${RAIN_AQUAPLANE_FINE}, no bonus roll).`,
          'rain'
        );
        return movePlayerOnTrack(next, active.id, { steps: rainSteps, diceTotal: baseTotal });
      }

      // 3 consecutive doubles -> Pit Lane speeding penalty
      const doublesStreak = isDoubles ? active.consecutiveDoubles + 1 : 0;
      if (doublesStreak >= MAX_CONSECUTIVE_DOUBLES) {
        next = {
          ...next,
          lastDice: {
            seq: next.seq,
            playerId: active.id,
            d1,
            d2,
            strategyFace,
            total: baseTotal,
            isDoubles: true,
            rainReduced: false,
            aquaplaned: false,
          },
        };
        return sendPlayerToPit(next, active.id, '3x Doubles: Reckless Speeding');
      }

      // Calculate effective steps with Strategy Die & Rain grip
      let extraSteps = strategyFace?.steps || 0;
      let bonusDrsJump = false;

      if (strategyFace?.id === 'pit') {
        if (isRain && !active.wetTyres) {
          next = updatePlayer(next, active.id, { wetTyres: true });
          next = appendLog(next, `Strategy Die [PIT]: ${active.name} mounts Wet Tyres free!`, 'accent');
        } else {
          next = adjustCash(next, active.id, 30);
          next = appendLog(next, `Strategy Die [PIT]: ${active.name} earns a $30 tyre rebate.`, 'accent');
        }
      } else if (strategyFace?.id === 'drs') {
        bonusDrsJump = true;
      }

      const rainPenalty = noWetsInRain && !(strategyFace?.id === 'pit' && isRain) ? RAIN_GRIP_PENALTY : 0;
      let finalSteps = Math.max(1, baseTotal + extraSteps - rainPenalty);

      next = updatePlayer(next, active.id, { consecutiveDoubles: doublesStreak });
      next = {
        ...next,
        turnPhase: isDoubles ? 'preRoll' : 'rolled',
        lastDice: {
          seq: next.seq,
          playerId: active.id,
          d1,
          d2,
          strategyFace,
          total: finalSteps,
          isDoubles,
          rainReduced: rainPenalty > 0,
          aquaplaned: false,
        },
      };

      // Handle DRS jump to next unowned circuit (or +4 sections)
      if (bonusDrsJump) {
        const afterBase = (active.position + finalSteps) % BOARD_SIZE;
        let drsTarget = null;
        for (let step = 1; step <= BOARD_SIZE; step += 1) {
          const idx = (afterBase + step) % BOARD_SIZE;
          const t = next.board[idx];
          if (t.type === 'circuit' && !next.ownership[idx]?.ownerId) {
            drsTarget = idx;
            break;
          }
        }
        if (drsTarget !== null) {
          next = appendLog(
            next,
            `DRS Open! ${active.name} surges ahead to unowned ${next.board[drsTarget].name}.`,
            'accent'
          );
          return movePlayerOnTrack(next, active.id, {
            targetIndex: drsTarget,
            passStart: true,
            isJump: true,
            diceTotal: baseTotal,
          });
        }
        finalSteps += 4;
      }

      if (!active.isBot && next.settings.manualStep) {
        return beginManualWalk(next, active.id, { steps: finalSteps, diceTotal: baseTotal, passStart: true });
      }

      return movePlayerOnTrack(next, active.id, { steps: finalSteps, diceTotal: baseTotal });
    }

    case 'BUY_PROPERTY': {
      const top = state.pending[0];
      if (!top || top.kind !== 'buyOffer') return state;
      const buyer = getPlayerById(state, top.playerId);
      const tile = state.board[top.tileIndex];
      if (!buyer || !tile || buyer.cash < tile.price) return state;

      let next = bump(state);
      next = {
        ...next,
        pending: next.pending.slice(1),
        ownership: {
          ...next.ownership,
          [tile.index]: { ownerId: buyer.id, level: 0, mortgaged: false },
        },
      };
      next = updatePlayer(next, buyer.id, (p) => ({
        ...p,
        cash: p.cash - tile.price,
        stats: { ...p.stats, circuitsBought: p.stats.circuitsBought + 1 },
      }));
      return appendLog(next, `${buyer.name} acquires ${tile.name} for $${tile.price}!`, 'accent');
    }

    case 'DECLINE_PROPERTY': {
      const top = state.pending[0];
      if (!top || top.kind !== 'buyOffer') return state;
      const tile = state.board[top.tileIndex];
      const buyer = getPlayerById(state, top.playerId);
      let next = bump(state);
      const restPending = next.pending.slice(1);

      // Start 10-second Live Bidding Frenzy (decliner excluded, opens at 50% reserve)
      const eligible = getAlivePlayers(next).filter((p) => p.id !== top.playerId);
      if (next.settings.liveAuctions && eligible.length > 0 && tile) {
        const reserve = Math.max(10, Math.round((tile.price * 0.5) / 5) * 5);
        next = {
          ...next,
          pending: [
            {
              kind: 'auction',
              tileIndex: tile.index,
              declinerId: top.playerId,
              bidders: eligible.map((p) => p.id),
              highBid: 0,
              highBidderId: null,
              reserve,
              openedAtSeq: next.seq,
            },
            ...restPending,
          ],
        };
        return appendLog(
          next,
          `${buyer?.name} declines ${tile.name}. 10-second live auction opens at $${reserve}!`,
          'warn'
        );
      }

      next = { ...next, pending: restPending };
      return appendLog(next, `${buyer?.name} passes on ${tile?.name}.`, 'info');
    }

    case 'PLACE_BID': {
      const top = state.pending[0];
      if (!top || top.kind !== 'auction') return state;
      const bidderId = action.playerId;
      if (!bidderId || bidderId === top.declinerId || !top.bidders.includes(bidderId)) return state;
      if (top.highBidderId === bidderId) return state;

      const bidder = getPlayerById(state, bidderId);
      const amount = Math.round(Number(action.amount));
      const minRequired = top.highBidderId ? top.highBid + AUCTION_BID_INCREMENT : top.reserve;
      if (!bidder || bidder.bankrupt || amount < minRequired || bidder.cash < amount) return state;

      let next = bump(state);
      next = {
        ...next,
        pending: [
          {
            ...top,
            highBid: amount,
            highBidderId: bidderId,
          },
          ...next.pending.slice(1),
        ],
      };
      return appendLog(next, `${bidder.name} bids $${amount} for ${next.board[top.tileIndex].name}!`, 'info');
    }

    case 'RESOLVE_AUCTION': {
      const top = state.pending[0];
      if (!top || top.kind !== 'auction') return state;
      let next = bump(state);
      const tile = next.board[top.tileIndex];

      if (!top.highBidderId) {
        next = { ...next, pending: next.pending.slice(1) };
        return appendLog(next, `10s up — no bids placed for ${tile.name}.`, 'info');
      }

      const winner = getPlayerById(next, top.highBidderId);
      if (!winner || winner.bankrupt || winner.cash < top.highBid) {
        next = { ...next, pending: next.pending.slice(1) };
        return appendLog(next, `Auction voided — ${tile.name} remains unowned.`, 'info');
      }

      next = {
        ...next,
        pending: next.pending.slice(1),
        ownership: {
          ...next.ownership,
          [tile.index]: { ownerId: winner.id, level: 0, mortgaged: false },
        },
      };
      next = updatePlayer(next, winner.id, (p) => ({
        ...p,
        cash: p.cash - top.highBid,
        stats: { ...p.stats, circuitsBought: p.stats.circuitsBought + 1 },
      }));
      return appendLog(next, `SOLD! ${winner.name} wins ${tile.name} for $${top.highBid}!`, 'accent');
    }

    case 'PROPOSE_TRADE': {
      const { fromId, toId, offerCash = 0, requestCash = 0, offerTiles = [], requestTiles = [] } = action;
      const fromP = getPlayerById(state, fromId);
      const toP = getPlayerById(state, toId);
      if (!fromP || !toP || fromP.bankrupt || toP.bankrupt || fromId === toId) return state;
      if (offerCash < 0 || requestCash < 0 || fromP.cash < offerCash) return state;
      if (offerCash === 0 && requestCash === 0 && offerTiles.length === 0 && requestTiles.length === 0) return state;

      // Ensure offered/requested tiles are owned and have no upgrades
      const validOffer = offerTiles.every((idx) => {
        const own = state.ownership[idx];
        return own && own.ownerId === fromId && (own.level || 0) === 0;
      });
      const validReq = requestTiles.every((idx) => {
        const own = state.ownership[idx];
        return own && own.ownerId === toId && (own.level || 0) === 0;
      });
      if (!validOffer || !validReq) return state;

      let next = bump(state);
      const trade = {
        id: `tr-${next.seq}`,
        fromId,
        toId,
        offerCash: Math.round(offerCash),
        requestCash: Math.round(requestCash),
        offerTiles,
        requestTiles,
        expiresRound: next.round + TRADE_MAX_ROUNDS,
      };
      next = { ...next, trades: [...(next.trades || []), trade] };
      return appendLog(next, `${fromP.name} sent a trade offer to ${toP.name}.`, 'info');
    }

    case 'ACCEPT_TRADE': {
      const trade = (state.trades || []).find((t) => t.id === action.tradeId);
      if (!trade) return state;
      const fromP = getPlayerById(state, trade.fromId);
      const toP = getPlayerById(state, trade.toId);
      if (!fromP || !toP || fromP.cash < trade.offerCash || toP.cash < trade.requestCash) return state;

      let next = bump(state);
      const nextOwnership = { ...next.ownership };
      for (const idx of trade.offerTiles) {
        if (!nextOwnership[idx] || nextOwnership[idx].ownerId !== trade.fromId) return state;
        nextOwnership[idx] = { ...nextOwnership[idx], ownerId: trade.toId };
      }
      for (const idx of trade.requestTiles) {
        if (!nextOwnership[idx] || nextOwnership[idx].ownerId !== trade.toId) return state;
        nextOwnership[idx] = { ...nextOwnership[idx], ownerId: trade.fromId };
      }

      const netToFrom = trade.requestCash - trade.offerCash;
      next = updatePlayer(next, trade.fromId, (p) => ({ ...p, cash: p.cash + netToFrom }));
      next = updatePlayer(next, trade.toId, (p) => ({ ...p, cash: p.cash - netToFrom }));
      next = {
        ...next,
        ownership: nextOwnership,
        trades: next.trades.filter((t) => t.id !== trade.id),
      };
      return appendLog(next, `Trade completed between ${fromP.name} and ${toP.name}!`, 'accent');
    }

    case 'REJECT_TRADE': {
      const trade = (state.trades || []).find((t) => t.id === action.tradeId);
      if (!trade) return state;
      let next = bump(state);
      next = { ...next, trades: next.trades.filter((t) => t.id !== trade.id) };
      const toP = getPlayerById(next, trade.toId);
      return appendLog(next, `${toP?.name} declined a trade offer.`, 'info');
    }

    case 'ACKNOWLEDGE_CARD': {
      const top = state.pending[0];
      if (!top || top.kind !== 'cardReveal') return state;
      let next = bump(state);
      next = { ...next, pending: next.pending.slice(1) };
      return applyRevealedCard(next, top.playerId, top.card);
    }

    case 'BUY_WET_TYRES': {
      const top = state.pending[0];
      if (!top || top.kind !== 'wetTyresOffer') return state;
      const driver = getPlayerById(state, top.playerId);
      if (!driver || driver.cash < top.cost) return state;
      let next = bump(state);
      next = { ...next, pending: next.pending.slice(1) };
      next = updatePlayer(next, driver.id, (p) => ({
        ...p,
        cash: p.cash - top.cost,
        wetTyres: true,
      }));
      return appendLog(next, `${driver.name} pits for Wet Tyres (-$${top.cost}). Full grip in rain!`, 'rain');
    }

    case 'SKIP_WET_TYRES': {
      const top = state.pending[0];
      if (!top || top.kind !== 'wetTyresOffer') return state;
      const driver = getPlayerById(state, top.playerId);
      let next = bump(state);
      next = { ...next, pending: next.pending.slice(1) };
      return appendLog(next, `${driver?.name} stays out on slick tyres.`, 'info');
    }

    case 'UPGRADE_TILE': {
      const { tileIndex } = action;
      const playerId = action.playerId || active.id;
      if (!canUpgradeTile(state, playerId, tileIndex)) return state;
      const tile = state.board[tileIndex];
      const own = state.ownership[tileIndex];
      const nextLevel = (own.level || 0) + 1;
      let next = bump(state);
      next = {
        ...next,
        ownership: {
          ...next.ownership,
          [tileIndex]: { ...own, level: nextLevel },
        },
      };
      next = updatePlayer(next, playerId, (p) => ({
        ...p,
        cash: p.cash - tile.upgradeCost,
        stats: { ...p.stats, upgradesBuilt: p.stats.upgradesBuilt + 1 },
      }));
      const owner = getPlayerById(next, playerId);
      return appendLog(next, `${owner?.name} upgrades ${tile.name} to Tier ${nextLevel} (-$${tile.upgradeCost}).`, 'accent');
    }

    case 'DOWNGRADE_TILE': {
      const { tileIndex } = action;
      const playerId = action.playerId || active.id;
      if (!canDowngradeTile(state, playerId, tileIndex)) return state;
      const tile = state.board[tileIndex];
      const own = state.ownership[tileIndex];
      const refund = Math.round(tile.upgradeCost * 0.5);
      let next = bump(state);
      next = {
        ...next,
        ownership: {
          ...next.ownership,
          [tileIndex]: { ...own, level: own.level - 1 },
        },
      };
      next = updatePlayer(next, playerId, (p) => ({ ...p, cash: p.cash + refund }));
      return appendLog(next, `Sold 1 upgrade on ${tile.name} for $${refund}.`, 'info');
    }

    case 'MORTGAGE_TILE': {
      const { tileIndex } = action;
      const playerId = action.playerId || active.id;
      if (!canMortgageTile(state, playerId, tileIndex)) return state;
      const tile = state.board[tileIndex];
      const own = state.ownership[tileIndex];
      const value = getMortgageValue(tile.price);
      let next = bump(state);
      next = {
        ...next,
        ownership: {
          ...next.ownership,
          [tileIndex]: { ...own, mortgaged: true },
        },
      };
      next = updatePlayer(next, playerId, (p) => ({ ...p, cash: p.cash + value }));
      return appendLog(next, `Mortgaged ${tile.name} for $${value}.`, 'info');
    }

    case 'UNMORTGAGE_TILE': {
      const { tileIndex } = action;
      const playerId = action.playerId || active.id;
      if (!canUnmortgageTile(state, playerId, tileIndex)) return state;
      const tile = state.board[tileIndex];
      const own = state.ownership[tileIndex];
      const cost = getUnmortgageCost(tile.price);
      let next = bump(state);
      next = {
        ...next,
        ownership: {
          ...next.ownership,
          [tileIndex]: { ...own, mortgaged: false },
        },
      };
      next = updatePlayer(next, playerId, (p) => ({ ...p, cash: p.cash - cost }));
      return appendLog(next, `Lifted mortgage on ${tile.name} for $${cost}.`, 'accent');
    }

    case 'RESOLVE_DEBT': {
      const top = state.pending[0];
      if (!top || top.kind !== 'debt') return state;
      const debtor = getPlayerById(state, top.playerId);
      if (!debtor || debtor.cash < 0) return state;
      let next = bump(state);
      next = { ...next, pending: next.pending.slice(1) };
      return appendLog(next, `${debtor.name} cleared their deficit and stays in the race!`, 'accent');
    }

    case 'DECLARE_BANKRUPTCY': {
      const top = state.pending[0];
      if (!top || top.kind !== 'debt') return state;
      const debtor = getPlayerById(state, top.playerId);
      if (!debtor) return state;

      let next = bump(state);
      const nextOwnership = { ...next.ownership };
      for (const [idxStr, own] of Object.entries(nextOwnership)) {
        if (own.ownerId !== debtor.id) continue;
        if (top.creditorId && top.creditorId !== debtor.id) {
          nextOwnership[idxStr] = { ...own, ownerId: top.creditorId, level: 0 };
        } else {
          delete nextOwnership[idxStr];
        }
      }

      next = {
        ...next,
        ownership: nextOwnership,
        pending: next.pending.filter((d) => d.playerId !== debtor.id),
      };
      next = updatePlayer(next, debtor.id, { cash: 0, bankrupt: true });
      next = appendLog(next, `${debtor.name} retires from the race (bankrupt).`, 'danger');

      if (debtor.id === active.id) {
        return advanceToNextTurn(next);
      }
      const alive = getAlivePlayers(next);
      if (alive.length <= 1) {
        return { ...next, phase: 'finished', winnerId: alive[0]?.id || null, pending: [] };
      }
      return next;
    }

    case 'END_TURN': {
      if (state.pending.length > 0 || state.walk) return state;

      if (state.turnPhase === 'skipped') {
        let next = bump(state);
        next = updatePlayer(next, active.id, (p) => ({
          ...p,
          skipTurns: Math.max(0, p.skipTurns - 1),
          jumpStarted: false,
        }));
        return advanceToNextTurn(next);
      }

      if (state.turnPhase !== 'rolled') return state;
      let next = bump(state);
      next = updatePlayer(next, active.id, { consecutiveDoubles: 0 });
      return advanceToNextTurn(next);
    }

    default:
      return state;
  }
}
