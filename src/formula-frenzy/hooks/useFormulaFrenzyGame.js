import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { PACE } from '../config/pacing.js';
import { FORMULA_BOARD } from '../engine/boardBuilder.js';
import { createGame } from '../engine/createGame.js';
import { gameReducer } from '../engine/reducer.js';
import { chooseBotAction } from '../ai/botBrain.js';
import { soundEngine } from '../audio/soundEngine.js';

// Bumped to v2 so stale pre-patch saves never inject old track coordinates!
const SAVE_KEY = 'formula-frenzy:save:v2';
const RAIN_MAX_WALL_MS = 115 * 1000; // Rain clears within ~2 minutes max on wall clock
const DRYING_MAX_WALL_MS = 35 * 1000;

export function loadSavedGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === 1 && Array.isArray(parsed.players)) {
      // ALWAYS rehydrate live track geometry so 2D & 3D coordinates can never go stale!
      return {
        ...parsed,
        board: FORMULA_BOARD,
        weather: {
          stage: parsed.weather?.stage || 'clear',
          turnsRemaining:
            typeof parsed.weather?.turnsRemaining === 'number' ? parsed.weather.turnsRemaining : 4,
        },
      };
    }
  } catch {
    // ignore corrupted save
  }
  return null;
}

export function clearSavedGame() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Manages Formula Frenzy match state, autosave (without stale board geometry),
 * zero-backward-bump section stepping, hard 2-minute rain wall-clock cap,
 * and calm AI pacing.
 */
export function useFormulaFrenzyGame(initialState) {
  const [state, rawDispatch] = useReducer(gameReducer, initialState);
  const [isRollingAnim, setIsRollingAnim] = useState(false);

  // Zero-backward-bump animation: tracks { seq, playerId, steps, cursor }
  // Updated smoothly in render via `seenMoveSeq` so Render 1 NEVER jumps to `move.to`!
  const [seenMoveSeq, setSeenMoveSeq] = useState(initialState?.lastMove?.seq || 0);
  const [activeAnim, setActiveAnim] = useState(null); // { seq, playerId, path, cursor, isJump }

  const timersRef = useRef([]);
  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  // Synchronous derived transition on new multi-step move -> ZERO backward jump on Render 1!
  const move = state?.lastMove;
  if (move && move.seq > seenMoveSeq) {
    setSeenMoveSeq(move.seq);
    const steps = move.path || [move.to];
    if (steps.length > 1 && !move.isJump) {
      // Hold at `move.from` for the first beat, then step cleanly forward through `steps`!
      setActiveAnim({ seq: move.seq, playerId: move.playerId, path: [move.from, ...steps], cursor: 0, isJump: false });
    } else {
      // Single-step manual move or direct jump: let Three.js glide forward immediately!
      setActiveAnim(null);
    }
  }

  // Play car rev-blip on single-step moves too
  const singleStepSeqRef = useRef(initialState?.lastMove?.seq || 0);
  useEffect(() => {
    if (!move || move.seq <= singleStepSeqRef.current) return;
    singleStepSeqRef.current = move.seq;
    const steps = move.path || [move.to];
    if (steps.length === 1) {
      soundEngine.playCarStep();
    }
  }, [move]);

  // Step through multi-tile auto moves smoothly forward
  useEffect(() => {
    if (!activeAnim) return undefined;
    const isLast = activeAnim.cursor >= activeAnim.path.length - 1;
    if (isLast) {
      const doneId = setTimeout(() => setActiveAnim(null), 60);
      return () => clearTimeout(doneId);
    }
    const id = setTimeout(() => {
      soundEngine.playCarStep();
      setActiveAnim((cur) => (cur ? { ...cur, cursor: cur.cursor + 1 } : null));
    }, activeAnim.cursor === 0 ? 140 : PACE.hopMs);
    return () => clearTimeout(id);
  }, [activeAnim]);

  const isMovingAnim = Boolean(activeAnim);

  const animPositions = useMemo(() => {
    const map = Object.fromEntries((state?.players || []).map((p) => [p.id, p.position]));
    if (activeAnim) {
      map[activeAnim.playerId] = activeAnim.path[Math.min(activeAnim.cursor, activeAnim.path.length - 1)];
    }
    return map;
  }, [state?.players, activeAnim]);

  // Save lightweight match state (omit redundant static `board` geometry)
  useEffect(() => {
    if (!state) return;
    try {
      const { board: _omitBoard, ...serializable } = state;
      localStorage.setItem(SAVE_KEY, JSON.stringify(serializable));
    } catch {
      // ignore storage quota
    }
  }, [state]);

  // Hard wall-clock cap on Rain (~2 min max) & Drying (~35s max)
  const gamePhase = state?.phase;
  const weatherEnabled = state?.settings?.weather;
  const weatherStage = state?.weather?.stage;
  useEffect(() => {
    if (gamePhase !== 'playing' || !weatherEnabled) return undefined;
    if (weatherStage === 'rain') {
      const id = setTimeout(() => rawDispatch({ type: 'CLEAR_RAIN_TIMEOUT' }), RAIN_MAX_WALL_MS);
      return () => clearTimeout(id);
    }
    if (weatherStage === 'drying') {
      const id = setTimeout(() => rawDispatch({ type: 'CLEAR_RAIN_TIMEOUT' }), DRYING_MAX_WALL_MS);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [gamePhase, weatherEnabled, weatherStage]);

  // Wrapped dispatch with calm dice tumble feel and motorsport audio foley
  const dispatch = useCallback(
    (action) => {
      if (action.type === 'ROLL_DICE') {
        if (isRollingAnim || isMovingAnim) return;
        soundEngine.playDiceRoll();
        setIsRollingAnim(true);
        const id = setTimeout(() => {
          setIsRollingAnim(false);
          rawDispatch(action);
        }, PACE.diceSettleMs);
        timersRef.current.push(id);
        return;
      }
      if (action.type === 'BUY_PROPERTY') soundEngine.playAcquire();
      if (action.type === 'PLACE_BID') soundEngine.playBid();
      if (action.type === 'RESOLVE_AUCTION') soundEngine.playAuctionSold();
      if (action.type === 'ACKNOWLEDGE_CARD') soundEngine.playCard();
      rawDispatch(action);
    },
    [isRollingAnim, isMovingAnim]
  );

  // Relaxed AI bot scheduler (waits for dice tumble + car motion + long card read pause!)
  useEffect(() => {
    if (!state || state.phase !== 'playing' || isRollingAnim || isMovingAnim) return undefined;
    const nextAction = chooseBotAction(state);
    if (!nextAction) return undefined;

    const speed = state.settings.botSpeed || 'relaxed';
    const isCardAck = nextAction.type === 'ACKNOWLEDGE_CARD';
    const isAuctionBid = nextAction.type === 'PLACE_BID';
    const delay = isCardAck
      ? PACE.cardRead[speed]
      : isAuctionBid
        ? 950 + (state.seq % 4) * 320
        : PACE.botDelay[speed];

    const id = setTimeout(() => {
      dispatch(nextAction);
    }, delay);

    return () => clearTimeout(id);
  }, [state, isRollingAnim, isMovingAnim, dispatch]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  return {
    state,
    dispatch,
    isRollingAnim,
    isMovingAnim,
    animPositions,
  };
}

export { createGame };
