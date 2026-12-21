/* ============================================================================
   FORMULA FRENZY — HEADLESS BOT-VS-BOT SIMULATION & INVARIANT CHECK
   Run: node src/formula-frenzy/dev/simulate.js 40
   ============================================================================ */

import { createGame } from '../engine/createGame.js';
import { gameReducer } from '../engine/reducer.js';
import { chooseBotAction, rollBotStartReaction } from '../ai/botBrain.js';
import { nextRng } from '../engine/rng.js';
import { BOARD_SIZE } from '../config/rules.js';

const matchCount = Number(process.argv[2] || 60);
let passed = 0;
let classicFinished = 0;
let champFinished = 0;
let auctionsRun = 0;
let rainStartedCount = 0;
let rainClearedCount = 0;
let totalActions = 0;

function assertInvariants(state, matchIdx) {
  if (state.board.length !== BOARD_SIZE) {
    throw new Error(`Match ${matchIdx}: expected ${BOARD_SIZE} tiles, got ${state.board.length}`);
  }
  for (const p of state.players) {
    if (p.position < 0 || p.position >= BOARD_SIZE) {
      throw new Error(`Match ${matchIdx}: invalid position ${p.position} for ${p.name}`);
    }
    if (Number.isNaN(p.cash)) {
      throw new Error(`Match ${matchIdx}: NaN cash for ${p.name}`);
    }
  }
  if (state.paddockPot < 0 || Number.isNaN(state.paddockPot)) {
    throw new Error(`Match ${matchIdx}: invalid paddockPot ${state.paddockPot}`);
  }
}

for (let i = 0; i < matchCount; i += 1) {
  const isChamp = i % 2 === 0;
  const seats = [
    { id: 'p1', name: 'Niki', isBot: true, car: 'modern-formula', color: 'rosso' },
    { id: 'p2', name: 'Ayrton', isBot: true, car: 'f40', color: 'teal' },
    { id: 'p3', name: 'Alain', isBot: true, car: '917k', color: 'papaya' },
    { id: 'p4', name: 'Jochen', isBot: true, car: 'countach', color: 'alpine' },
  ];

  let state = createGame({
    seats,
    seed: 1000 + i * 7919,
    settings: {
      mode: isChamp ? 'championship' : 'classic',
      targetLaps: 6,
      strategyDie: i % 3 !== 0,
      weather: i % 4 !== 0,
      startLights: i % 2 === 0,
      liveAuctions: i % 2 === 1,
      startingCash: 1250,
    },
  });

  // Resolve start lights deterministically
  if (state.phase === 'startLights') {
    let s = (state.seed ^ 0x517cc1b7) >>> 0;
    for (const p of state.players) {
      const r = nextRng(s);
      s = r.seed;
      const res = rollBotStartReaction(r.value);
      state = gameReducer(state, {
        type: 'START_REACTION',
        playerId: p.id,
        reactionMs: res.reactionMs,
        jumpStart: res.jumpStart,
      });
    }
    if (state.phase !== 'playing') {
      throw new Error(`Match ${i}: startLights did not transition to playing`);
    }
  }

  let guard = 0;
  const maxSteps = 2200;
  while (state.phase === 'playing' && guard < maxSteps) {
    const action = chooseBotAction(state);
    if (!action) {
      throw new Error(`Match ${i}: bot stalled at seq ${state.seq}, turnPhase=${state.turnPhase}, pending=${JSON.stringify(state.pending)}`);
    }
    const prevSeq = state.seq;
    const prevStage = state.weather?.stage;
    if (action.type === 'PLACE_BID') auctionsRun += 1;
    state = gameReducer(state, action);
    if (prevStage !== 'rain' && state.weather?.stage === 'rain') rainStartedCount += 1;
    if (prevStage === 'rain' && state.weather?.stage !== 'rain') rainClearedCount += 1;
    if (state.seq === prevSeq) {
      throw new Error(`Match ${i}: action ${action.type} did not advance seq at ${prevSeq}`);
    }
    assertInvariants(state, i);
    guard += 1;
    totalActions += 1;
  }

  if (state.phase === 'finished') {
    if (isChamp) champFinished += 1;
    else classicFinished += 1;
  }
  passed += 1;
}

if (rainStartedCount === 0 || rainClearedCount === 0) {
  throw new Error(`Weather rain cycle check failed: started=${rainStartedCount}, cleared=${rainClearedCount}`);
}

console.log(
  `Formula Frenzy simulation OK: ${passed}/${matchCount} matches passed invariants (${totalActions} total actions; ${auctionsRun} auction bids; rain cycles: ${rainStartedCount} started / ${rainClearedCount} cleared; finished: ${champFinished} championship, ${classicFinished} classic).`
);
