/* ============================================================================
   FORMULA FRENZY — WEATHER / RAIN CYCLE (RELIABLE AUTO-CLEARING)
   Cycles cleanly by turns so rain ALWAYS arrives dramatically and ALWAYS clears:
   - Clear Sky (10-14 turns) -> Overcast (3 turns) -> Track Rain (5 turns) -> Drying (3 turns) -> Clear Sky
   Tracks `turnsRemaining` so the HUD can tell drivers exactly when rain will clear!
   ============================================================================ */

import { nextRng } from './rng.js';

export const WEATHER_TURN_DURATIONS = {
  clear: [10, 14], // min..max turns
  overcast: [3, 3],
  rain: [4, 6], // guaranteed to clear after 4-6 turns (~1 to 1.5 rounds)!
  drying: [3, 3],
};

export function createInitialWeather(seed) {
  const r = nextRng(seed);
  const [lo, hi] = WEATHER_TURN_DURATIONS.clear;
  return {
    seed: r.seed,
    weather: {
      stage: 'clear',
      turnsRemaining: lo + Math.floor(r.value * (hi - lo + 1)),
    },
  };
}

function nextDuration(stage, seed) {
  const [lo, hi] = WEATHER_TURN_DURATIONS[stage] || [4, 4];
  const r = nextRng(seed);
  return {
    seed: r.seed,
    turns: lo + Math.floor(r.value * (hi - lo + 1)),
  };
}

/**
 * Called at the end of EVERY turn (never stuck waiting for a bankrupt player 0!).
 */
export function advanceWeatherOnTurn(state) {
  if (!state.settings.weather) return state;

  const currentStage = state.weather?.stage || 'clear';
  const curRemaining =
    typeof state.weather?.turnsRemaining === 'number' ? state.weather.turnsRemaining : 4;

  const dec = curRemaining - 1;
  if (dec > 0) {
    return {
      ...state,
      weather: {
        stage: currentStage,
        turnsRemaining: dec,
      },
    };
  }

  let nextStage = 'clear';
  let banner = null;

  if (currentStage === 'clear') {
    nextStage = 'overcast';
    banner = 'Dark clouds gather over the Alpine peaks. Rain is approaching.';
  } else if (currentStage === 'overcast') {
    nextStage = 'rain';
    banner = 'Track Rain! Grip drops (-1 section without Wet Tyres). Fuel Depots & Tyre Factory pay +50%.';
  } else if (currentStage === 'rain') {
    nextStage = 'drying';
    banner = 'The rain has stopped! A dry racing line is forming across the circuit.';
  } else {
    nextStage = 'clear';
    banner = 'Clear skies return over the valley. Wet tyres come off.';
  }

  const dur = nextDuration(nextStage, state.seed);
  const players =
    nextStage === 'clear'
      ? state.players.map((p) => (p.wetTyres ? { ...p, wetTyres: false } : p))
      : state.players;

  const nextState = {
    ...state,
    seed: dur.seed,
    players,
    weather: {
      stage: nextStage,
      turnsRemaining: dur.turns,
    },
  };

  if (banner) {
    return {
      ...nextState,
      callout: { text: banner, tone: nextStage === 'rain' ? 'rain' : 'info', seq: state.seq + 1 },
      log: [{ seq: state.seq + 1, text: banner, tone: nextStage === 'rain' ? 'rain' : 'info' }, ...state.log].slice(
        0,
        200
      ),
    };
  }
  return nextState;
}

export function forceWeatherStage(state, stage) {
  const dur = nextDuration(stage, state.seed);
  const players =
    stage === 'clear'
      ? state.players.map((p) => (p.wetTyres ? { ...p, wetTyres: false } : p))
      : state.players;

  return {
    ...state,
    seed: dur.seed,
    players,
    weather: {
      stage,
      turnsRemaining: dur.turns,
    },
  };
}
