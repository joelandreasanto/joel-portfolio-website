/* ============================================================================
   FORMULA FRENZY — GAME INITIALIZATION
   ============================================================================ */

import { CARS } from '../data/cars.js';
import { STEWARDS_DECK } from '../data/stewardsDeck.js';
import { TEAM_RADIO_DECK } from '../data/teamRadioDeck.js';
import { DRIVER_COLORS } from '../config/theme.js';
import {
  DEFAULT_SETTINGS,
  START_LIGHT_MAX_HOLD_MS,
  START_LIGHT_MIN_HOLD_MS,
} from '../config/rules.js';
import { FORMULA_BOARD } from './boardBuilder.js';
import { hashSeed, nextRng, shuffleArray } from './rng.js';
import { makeNotes } from './banking.js';
import { createInitialWeather } from './weather.js';

export function createGame({ seats, settings = {}, seed = Date.now() }) {
  const mergedSettings = { ...DEFAULT_SETTINGS, ...settings };
  let rngSeed = hashSeed(seed);

  const stewardsShuffle = shuffleArray(STEWARDS_DECK, rngSeed);
  rngSeed = stewardsShuffle.seed;

  const radioShuffle = shuffleArray(TEAM_RADIO_DECK, rngSeed);
  rngSeed = radioShuffle.seed;

  // Deterministic initial weather timer
  const initWeather = createInitialWeather(rngSeed);
  rngSeed = initWeather.seed;

  // Deterministic random hold time between light 5 and LIGHTS OUT
  const holdRoll = nextRng(rngSeed);
  rngSeed = holdRoll.seed;
  const startHoldMs = Math.round(
    START_LIGHT_MIN_HOLD_MS +
      holdRoll.value * (START_LIGHT_MAX_HOLD_MS - START_LIGHT_MIN_HOLD_MS)
  );

  const players = seats.map((seat, idx) => {
    const colorObj = DRIVER_COLORS.find((c) => c.id === seat.color) || DRIVER_COLORS[idx % DRIVER_COLORS.length];
    const carObj = CARS.find((c) => c.id === seat.car) || CARS[idx % CARS.length];
    const startCash = mergedSettings.startingCash;

    return {
      id: seat.id || `p${idx + 1}`,
      name: (seat.name || `Driver ${idx + 1}`).trim(),
      isBot: Boolean(seat.isBot),
      car: carObj.id,
      color: colorObj.id,
      colorHex: colorObj.hex,
      cash: startCash,
      notes: makeNotes(startCash),
      position: 0,
      laps: 0,
      championshipPoints: 0,
      inPit: false,
      pitAttempts: 0,
      pitReason: null,
      appealCards: 0,
      wetTyres: false,
      skipTurns: 0,
      consecutiveDoubles: 0,
      bankrupt: false,
      lastReactionMs: null,
      jumpStarted: false,
      stats: {
        trackFeesEarned: 0,
        trackFeesPaid: 0,
        finesPaid: 0,
        circuitsBought: 0,
        upgradesBuilt: 0,
        cardsDrawn: 0,
      },
    };
  });

  const startPhase = mergedSettings.startLights ? 'startLights' : 'playing';

  return {
    version: 1,
    seq: 1,
    seed: rngSeed,
    settings: mergedSettings,
    phase: startPhase, // 'startLights' | 'playing' | 'finished'
    round: 1,
    board: FORMULA_BOARD,
    players,
    currentTurnIndex: 0,
    turnPhase: 'preRoll', // 'preRoll' | 'rolled' | 'skipped'
    pending: [], // manual decision queue
    ownership: {}, // { [tileIndex]: { ownerId, level, mortgaged } }
    paddockPot: 0,
    fastestLapAwarded: {}, // { [lapNumber]: playerId }
    lastDice: null, // { seq, playerId, d1, d2, strategyFace, total, isDoubles, rainReduced, aquaplaned }
    lastMove: null, // { playerId, from, to, path, isJump, seq }
    walk: null, // { playerId, remaining: number[], diceTotal, passStart } for manual step-by-step
    weather: initWeather.weather,
    decks: {
      stewards: stewardsShuffle.items,
      stewardsDiscard: [],
      teamRadio: radioShuffle.items,
      teamRadioDiscard: [],
    },
    startLights: {
      holdMs: startHoldMs,
      results: {},
      gridOrder: [],
      resolved: !mergedSettings.startLights,
    },
    callout: {
      text: mergedSettings.startLights
        ? 'Drivers to the grid! Watch the five red lights.'
        : `Lights out! ${players[0]?.name} leads off the line.`,
      tone: 'accent',
      seq: 1,
    },
    trades: [], // open trade offers
    chat: [], // room chat messages
    winnerId: null,
    log: [
      {
        seq: 1,
        text: `Race initialized (${mergedSettings.mode === 'championship' ? `${mergedSettings.targetLaps}-lap Championship` : 'Last Driver Standing'}).`,
        tone: 'info',
      },
    ],
  };
}
