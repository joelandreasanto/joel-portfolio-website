/* ============================================================================
   TOURIST TRAP — CARD DECKS (Section 6)
   44 cards: 22 Boarding Pass (teal stub) + 22 Travel Diary (gold postcard).
   Keepable cards (Teleférico Pass ×2, Diplomatic Immunity ×2) stay with the
   player until used, then return to the discard pile.
   Patch 4A: drawing is a two-step story. Landing offers the draw
   ('drawCard'); the drawn card is shown face up ('card') and only takes
   effect once the traveler presses Continue.
   ============================================================================ */

import { BOARDING_PASS_DECK, RETIRED_BOARDING_PASS } from '../data/boardingPassDeck.js';
import { TRAVEL_DIARY_DECK } from '../data/travelDiaryDeck.js';
import { credit, getPlayer } from './banking.js';
import { pushDecision, requestPayment } from './decisions.js';
import { log, bumpStat, nextSeq, fmt } from './ledger.js';
import { sendToJail } from './jail.js';
import { advanceTo, advanceSteps, moveBack } from './movement.js';
import { addRedFlag } from './passport.js';
import { shuffle, rollD6 } from './rng.js';
import {
  alivePlayers,
  backwardDistance,
  countOwned,
  forwardDistance,
  nextIndexWhere,
  ownerOf,
  tileAt,
  upgradeLevelsOwned,
} from './selectors.js';
import { resolveTile } from './tileEffects.js';
import { groundPlayer } from './worldEvents.js';

export const DECKS = {
  boardingPass: BOARDING_PASS_DECK,
  travelDiary: TRAVEL_DIARY_DECK,
};

export const CARD_BY_ID = Object.fromEntries(
  [
    ...[...BOARDING_PASS_DECK, ...RETIRED_BOARDING_PASS].map((c) => [c.id, { ...c, deck: 'boardingPass' }]),
    ...TRAVEL_DIARY_DECK.map((c) => [c.id, { ...c, deck: 'travelDiary' }]),
  ],
);

export function buildDecks(g) {
  return {
    boardingPass: { draw: shuffle(g, BOARDING_PASS_DECK.map((c) => c.id)), discard: [] },
    travelDiary: { draw: shuffle(g, TRAVEL_DIARY_DECK.map((c) => c.id)), discard: [] },
  };
}

/**
 * Patch 4A: landing on a card tile only asks the traveler to draw
 * (a 'drawCard' decision); they click the glowing deck to take the card.
 */
export function offerCardDraw(g, playerId, deck) {
  pushDecision(g, { type: 'drawCard', playerId, deck });
}

/**
 * Takes the top card and shows it face up. Its effect waits for the
 * traveler to read it and press Continue (the 'card' decision, see
 * resolveCard), so no payment ever opens over an unread card.
 */
export function drawCard(g, playerId, deck) {
  const pile = g.decks[deck];
  if (!pile.draw.length) {
    pile.draw = shuffle(g, pile.discard);
    pile.discard = [];
  }
  const player = getPlayer(g, playerId);
  if (!pile.draw.length) {
    log(g, `${player.name} finds the deck empty: every card is held by travelers.`, { playerId });
    return;
  }
  const cardId = pile.draw.shift();
  const card = CARD_BY_ID[cardId];
  g.lastCard = { seq: nextSeq(g), deck, cardId, playerId };
  bumpStat(g, playerId, 'cardsDrawn');
  log(g, `${deck === 'boardingPass' ? '🎫' : '📔'} ${player.name} draws “${card.title}”.`, { playerId, tone: 'event', kind: 'card' });
  pushDecision(g, { type: 'card', playerId, deck, cardId });
}

/** The traveler has read the card: carry it out (keepable cards go to their hand). */
export function resolveCard(g, playerId, cardId) {
  const card = CARD_BY_ID[cardId];
  if (!card) return;
  applyCard(g, playerId, card);
  if (!card.keepable) g.decks[card.deck].discard.push(cardId);
}

/**
 * Where a "fly to <landmark>" card sends you: that landmark when it is on this
 * board, else the priciest attraction of `fallbackRegion`, else the next attraction.
 */
export function landmarkTarget(g, from, effect) {
  const exact = g.board.tiles.find((t) => t.kind === 'attraction' && t.landmarkId === effect.landmark);
  if (exact) return exact.index;
  const regional = g.board.tiles.filter((t) => t.kind === 'attraction' && t.region === effect.fallbackRegion).sort((a, b) => b.price - a.price)[0];
  if (regional) return regional.index;
  return nextIndexWhere(g, from, (t) => t.kind === 'attraction');
}

const arrive = (g, playerId, extra = {}) => resolveTile(g, playerId, { arrivedBy: 'card', ...extra });

function paymentCategory(effect) {
  if (effect.scam) return 'scam';
  if (effect.redFlag) return 'fine';
  if (effect.disaster) return 'repair';
  return 'card';
}

export function applyCard(g, playerId, card) {
  const e = card.effect;
  const player = getPlayer(g, playerId);
  const to = { kind: e.to || 'bank' };

  switch (e.type) {
    case 'keep':
      player.keepCards.push({ card: e.card, cardId: card.id, deck: card.deck });
      log(g, `${player.name} keeps “${card.title}” for later.`, { playerId, tone: 'good' });
      return;

    case 'advanceToNearest': {
      const target = nextIndexWhere(g, player.position, (t) => t.kind === e.target);
      if (target === null) return;
      advanceTo(g, playerId, target, { kind: e.target === 'airport' ? 'flight' : 'walk' });
      if (e.target === 'airport') bumpStat(g, playerId, 'airportFlights');
      arrive(g, playerId);
      return;
    }

    case 'collectThenMoveBack':
      credit(g, playerId, e.amount, { category: 'card', reason: card.title });
      moveBack(g, playerId, e.steps);
      arrive(g, playerId);
      return;

    case 'advanceToNextAttraction': {
      const target = nextIndexWhere(g, player.position, (t) => t.kind === 'attraction');
      if (target === null) return;
      advanceTo(g, playerId, target, { kind: 'walk' });
      arrive(g, playerId, { discount: ownerOf(g, target) === null ? e.discount : 0 });
      return;
    }

    case 'payAndSkip':
      requestPayment(g, { playerId, amount: e.amount, to, category: 'fee', reason: `${card.title}: Embassy fees` });
      groundPlayer(g, playerId, 'embassy');
      return;

    case 'goToJail':
      sendToJail(g, playerId, card.title);
      if (e.redFlag) addRedFlag(g, playerId, e.redFlag);
      return;

    case 'ground':
      groundPlayer(g, playerId, e.weather);
      return;

    case 'moveBack':
      moveBack(g, playerId, e.steps);
      arrive(g, playerId);
      return;

    case 'vipChauffeur': {
      const unowned = g.board.attractionIndices.filter((i) => ownerOf(g, i) === null);
      if (!unowned.length) {
        advanceTo(g, playerId, g.board.corners.departureGate, { kind: 'walk' });
        log(g, `No unowned attractions left: the chauffeur drops ${player.name} at Departure Gate.`, { playerId });
        arrive(g, playerId);
        return;
      }
      const best = unowned.sort((a, b) => {
        const ta = tileAt(g, a);
        const tb = tileAt(g, b);
        return (
          tb.priceTier - ta.priceTier ||
          tb.price - ta.price ||
          forwardDistance(g, player.position, a) - forwardDistance(g, player.position, b)
        );
      })[0];
      advanceTo(g, playerId, best, { kind: 'walk' });
      arrive(g, playerId);
      return;
    }

    case 'swapPositions': {
      const options = alivePlayers(g)
        .filter((p) => p.id !== playerId && !p.inJail)
        .map((p) => p.id);
      if (!options.length) {
        log(g, `No traveler is free to swap itineraries with ${player.name}.`, { playerId });
        return;
      }
      pushDecision(g, { type: 'swap', playerId, options });
      return;
    }

    case 'advanceSteps':
      advanceSteps(g, playerId, e.steps, { kind: 'bus' });
      arrive(g, playerId);
      return;

    case 'returnToBorder': {
      const candidates = [g.board.corners.departureGate];
      if (g.board.borderIndex !== null) candidates.push(g.board.borderIndex);
      const target = candidates.sort(
        (a, b) => backwardDistance(g, player.position, a) - backwardDistance(g, player.position, b),
      )[0];
      moveBack(g, playerId, backwardDistance(g, player.position, target));
      arrive(g, playerId);
      return;
    }

    case 'rollBack': {
      const d = rollD6(g);
      g.turn.lastFeeRoll = { dice: [d], label: 'Detour' };
      log(g, `${player.name} rolls a ${d} and detours backward.`, { playerId });
      moveBack(g, playerId, d);
      arrive(g, playerId);
      return;
    }

    case 'flyToAirport': {
      const target = g.board.tiles.find((t) => t.kind === 'airport' && t.airportId === e.airport)?.index;
      if (target === undefined) return;
      advanceTo(g, playerId, target, { kind: 'flight' });
      bumpStat(g, playerId, 'airportFlights');
      arrive(g, playerId);
      return;
    }

    case 'extraRoll':
      if (g.players[g.turn.current].id === playerId && !player.inJail) g.turn.bonusRolls += 1;
      return;

    case 'flyToLandmark': {
      const target = landmarkTarget(g, player.position, e);
      if (target === null) return;
      advanceTo(g, playerId, target, { kind: 'flight' });
      bumpStat(g, playerId, 'airportFlights');
      arrive(g, playerId);
      return;
    }

    case 'collectPerOwned': {
      const amount = e.base + e.per * countOwned(g, playerId, e.kind);
      credit(g, playerId, amount, { category: 'card', reason: card.title });
      log(g, `${player.name} collects ${fmt(amount)}.`, { playerId, tone: 'good' });
      return;
    }

    case 'payThenExtraRoll':
      requestPayment(g, { playerId, amount: e.amount, to, category: 'card', reason: card.title });
      if (g.players[g.turn.current].id === playerId && !player.inJail) g.turn.bonusRolls += 1;
      return;

    case 'collect':
      credit(g, playerId, e.amount, { category: 'card', reason: card.title });
      log(g, `${player.name} collects ${fmt(e.amount)}.`, { playerId, tone: 'good' });
      return;

    case 'pay':
      if (e.redFlag) addRedFlag(g, playerId, e.redFlag);
      requestPayment(g, { playerId, amount: e.amount, to, category: paymentCategory(e), scam: e.scam, reason: card.title });
      return;

    case 'payPerAttraction': {
      const n = countOwned(g, playerId, 'attraction');
      if (!n) {
        log(g, `${player.name} owns no attractions: nothing to pay.`, { playerId });
        return;
      }
      requestPayment(g, {
        playerId,
        amount: n * e.amount,
        to,
        category: paymentCategory(e),
        scam: e.scam,
        reason: `${card.title} (${n} × ${fmt(e.amount)})`,
      });
      return;
    }

    case 'payPerUpgradeLevel': {
      const levels = upgradeLevelsOwned(g, playerId);
      if (!levels) {
        log(g, `${player.name} has no VIP upgrades: no flood damage to repair.`, { playerId });
        return;
      }
      requestPayment(g, {
        playerId,
        amount: levels * e.amount,
        to,
        category: paymentCategory(e),
        reason: `${card.title} (${levels} × ${fmt(e.amount)})`,
      });
      return;
    }

    case 'collectFromEach':
      alivePlayers(g)
        .filter((p) => p.id !== playerId)
        .forEach((p) => {
          requestPayment(g, {
            playerId: p.id,
            amount: e.amount,
            to: { kind: 'player', id: playerId },
            category: 'card',
            reason: `${card.title} (owed to ${player.name})`,
          });
        });
      return;

    default:
      return;
  }
}
