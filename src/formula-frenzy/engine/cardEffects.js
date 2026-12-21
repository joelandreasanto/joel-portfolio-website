/* ============================================================================
   FORMULA FRENZY — STEWARDS & TEAM RADIO CARD DRAW + EXECUTION
   Cards always pause in a manual `cardReveal` modal so players read them first.
   ============================================================================ */

import { BOARD_SIZE } from '../config/rules.js';
import { shuffleArray } from './rng.js';
import { getOwnedTiles, getPlayerById } from './selectors.js';
import { forceWeatherStage } from './weather.js';
import { adjustCash, appendLog, movePlayerOnTrack, sendPlayerToPit, updatePlayer } from './movement.js';

export function drawCardFromDeck(state, playerId, deckKey) {
  const discardKey = deckKey === 'stewards' ? 'stewardsDiscard' : 'teamRadioDiscard';
  let deck = [...state.decks[deckKey]];
  let discard = [...state.decks[discardKey]];
  let seed = state.seed;

  if (deck.length === 0) {
    const reshuffled = shuffleArray(discard, seed);
    deck = reshuffled.items;
    seed = reshuffled.seed;
    discard = [];
  }

  const [card, ...rest] = deck;
  if (!card) return state;

  let next = updatePlayer(state, playerId, (p) => ({
    ...p,
    stats: { ...p.stats, cardsDrawn: p.stats.cardsDrawn + 1 },
  }));

  next = {
    ...next,
    seed,
    decks: {
      ...next.decks,
      [deckKey]: rest,
      [discardKey]: [...discard, card],
    },
    pending: [
      {
        kind: 'cardReveal',
        playerId,
        card,
      },
      ...next.pending,
    ],
  };

  const player = getPlayerById(next, playerId);
  return appendLog(
    next,
    `${player?.name} draws ${deckKey === 'stewards' ? 'Race Control' : 'Team Radio'}: "${card.title}".`,
    deckKey === 'stewards' ? 'danger' : 'warn'
  );
}

export function applyRevealedCard(state, playerId, card) {
  const player = getPlayerById(state, playerId);
  if (!player || !card?.effect) return state;
  const eff = card.effect;
  const diceTotal = state.lastDice?.total || 7;

  switch (eff.kind) {
    case 'moveRel':
      return movePlayerOnTrack(state, playerId, {
        steps: eff.steps,
        passStart: eff.steps > 0,
        diceTotal,
      });

    case 'goToPit':
      return sendPlayerToPit(state, playerId, card.title);

    case 'payPot': {
      let next = updatePlayer(state, playerId, (p) => ({
        ...p,
        stats: { ...p.stats, finesPaid: p.stats.finesPaid + eff.amount },
      }));
      next = { ...next, paddockPot: next.paddockPot + eff.amount };
      next = adjustCash(next, playerId, -eff.amount, null, card.title);
      return appendLog(next, `${player.name} pays $${eff.amount} (${card.title}).`, 'danger');
    }

    case 'fineAndBack': {
      let next = updatePlayer(state, playerId, (p) => ({
        ...p,
        stats: { ...p.stats, finesPaid: p.stats.finesPaid + eff.amount },
      }));
      next = { ...next, paddockPot: next.paddockPot + eff.amount };
      next = adjustCash(next, playerId, -eff.amount, null, card.title);
      return movePlayerOnTrack(next, playerId, { steps: eff.steps, passStart: false, diceTotal });
    }

    case 'skipTurn': {
      const next = updatePlayer(state, playerId, (p) => ({
        ...p,
        skipTurns: p.skipTurns + eff.turns,
      }));
      return appendLog(next, `${player.name} will skip their next turn (${card.title}).`, 'danger');
    }

    case 'keepAppeal': {
      const next = updatePlayer(state, playerId, (p) => ({
        ...p,
        appealCards: p.appealCards + 1,
      }));
      return appendLog(next, `${player.name} keeps a free Pit Lane pass (${card.title}).`, 'accent');
    }

    case 'setWeather': {
      if (!state.settings.weather) {
        return appendLog(state, `Weather is disabled; ${card.title} has no effect.`, 'info');
      }
      const next = forceWeatherStage(state, eff.weather);
      return appendLog(next, `Rain hits the circuit immediately! (${card.title})`, 'rain');
    }

    case 'clearWeatherAndCollect': {
      let next = state.settings.weather ? forceWeatherStage(state, 'clear') : state;
      next = adjustCash(next, playerId, eff.amount);
      return appendLog(next, `${player.name} collects $${eff.amount} as clear skies return.`, 'accent');
    }

    case 'payPerUpgrade': {
      const owned = getOwnedTiles(state, playerId);
      const totalUpgrades = owned.reduce((acc, t) => acc + (state.ownership[t.index]?.level || 0), 0);
      const totalDue = totalUpgrades * eff.perUpgrade;
      if (totalDue <= 0) {
        return appendLog(state, `${player.name} has no upgrades to audit ($0 due).`, 'info');
      }
      let next = { ...state, paddockPot: state.paddockPot + totalDue };
      next = adjustCash(next, playerId, -totalDue, null, card.title);
      return appendLog(next, `${player.name} pays $${totalDue} for ${totalUpgrades} circuit upgrades.`, 'danger');
    }

    case 'collectBank': {
      const next = adjustCash(state, playerId, eff.amount);
      return appendLog(next, `${player.name} collects $${eff.amount} (${card.title}).`, 'accent');
    }

    case 'collectAndPoints': {
      let next = updatePlayer(state, playerId, (p) => ({
        ...p,
        championshipPoints: p.championshipPoints + eff.points,
      }));
      next = adjustCash(next, playerId, eff.amount);
      return appendLog(
        next,
        `${player.name} collects $${eff.amount} and +${eff.points} Championship pts!`,
        'accent'
      );
    }

    case 'grantWetTyres': {
      let next = updatePlayer(state, playerId, { wetTyres: true });
      next = adjustCash(next, playerId, eff.bonus || 0);
      return appendLog(next, `${player.name} mounts fresh Wet Tyres + $${eff.bonus || 0}!`, 'accent');
    }

    case 'collectEach': {
      let next = state;
      let total = 0;
      for (const rival of state.players) {
        if (rival.id === playerId || rival.bankrupt) continue;
        next = adjustCash(next, rival.id, -eff.amount, playerId, card.title);
        total += eff.amount;
      }
      return appendLog(next, `${player.name} collects $${total} total from rival drivers!`, 'accent');
    }

    case 'collectPerCircuit': {
      const count = getOwnedTiles(state, playerId).filter((t) => t.type === 'circuit').length;
      const amount = Math.max(eff.minAmount || 0, count * eff.perCircuit);
      const next = adjustCash(state, playerId, amount);
      return appendLog(next, `${player.name} collects $${amount} TV dividend (${count} circuits).`, 'accent');
    }

    case 'moveToIndex':
      return movePlayerOnTrack(state, playerId, {
        targetIndex: eff.index,
        passStart: eff.passStart !== false,
        isJump: true,
        diceTotal,
      });

    case 'moveToTile': {
      const target = state.board.find((t) => t.id === eff.tileId);
      if (!target) return state;
      return movePlayerOnTrack(state, playerId, {
        targetIndex: target.index,
        passStart: eff.passStart !== false,
        isJump: true,
        diceTotal,
      });
    }

    case 'moveToType': {
      const from = player.position;
      let targetIdx = null;
      for (let step = 1; step <= BOARD_SIZE; step += 1) {
        const idx = (from + step) % BOARD_SIZE;
        if (state.board[idx].type === eff.tileType) {
          targetIdx = idx;
          break;
        }
      }
      if (targetIdx === null) return state;
      return movePlayerOnTrack(state, playerId, {
        targetIndex: targetIdx,
        passStart: eff.passStart !== false,
        isJump: true,
        diceTotal,
      });
    }

    default:
      return state;
  }
}
