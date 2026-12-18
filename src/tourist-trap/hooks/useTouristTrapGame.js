/* ============================================================================
   TOURIST TRAP — GAME HOOK
   Wraps the pure reducer for React: start / resume / exit, autosave to
   localStorage, the world-clock ticker and the bot turn scheduler.
   ============================================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createGame, STATE_VERSION } from '../engine/createGame.js';
import { gameReducer } from '../engine/reducer.js';
import { chooseBotAction } from '../ai/botBrain.js';

const SAVE_KEY = 'tourist-trap:save:v1';
const PREFS_KEY = 'tourist-trap:prefs:v1';
export const HOP_MS = 115;
const BOT_DELAY = { relaxed: 900, fast: 320 };
const TICK_MS = 1000;

function readJSON(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJSON(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or disabled: the game keeps running in memory */
  }
}

function loadSave() {
  const saved = readJSON(SAVE_KEY);
  if (!saved || saved.version !== STATE_VERSION || !saved.board || !Array.isArray(saved.players)) return null;
  return saved;
}

export function useTouristTrapGame() {
  const [game, setGame] = useState(null);
  const [savedGame, setSavedGame] = useState(() => loadSave());
  const [prefs, setPrefs] = useState(() => ({ botSpeed: 'relaxed', ...(readJSON(PREFS_KEY) || {}) }));
  const gameRef = useRef(game);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  const dispatch = useCallback((action) => {
    setGame((g) => (g ? gameReducer(g, action) : g));
  }, []);

  const startGame = useCallback((settings, seats) => {
    const g = createGame(settings, seats);
    setGame(g);
    setSavedGame(g);
    writeJSON(SAVE_KEY, g);
  }, []);

  const resumeGame = useCallback(() => {
    const saved = loadSave();
    if (saved) setGame(saved);
  }, []);

  const exitToLobby = useCallback(() => {
    const g = gameRef.current;
    if (g) {
      writeJSON(SAVE_KEY, g.status === 'over' ? null : g);
      setSavedGame(g.status === 'over' ? null : g);
    }
    setGame(null);
  }, []);

  const discardSave = useCallback(() => {
    writeJSON(SAVE_KEY, null);
    setSavedGame(null);
  }, []);

  const setPref = useCallback((key, value) => {
    setPrefs((p) => {
      const next = { ...p, [key]: value };
      writeJSON(PREFS_KEY, next);
      return next;
    });
  }, []);

  // Autosave (debounced) so a refresh resumes the trip.
  useEffect(() => {
    if (!game) return undefined;
    const t = setTimeout(() => {
      writeJSON(SAVE_KEY, game.status === 'over' ? null : game);
    }, 400);
    return () => clearTimeout(t);
  }, [game]);

  // World clock: 6 min day / 4 min night, only while the tab is visible.
  const playing = game?.status === 'playing';
  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      dispatch({ type: 'TICK', ms: TICK_MS });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [playing, dispatch]);

  // Bot scheduler: keyed on the engine sequence so clock ticks never reset it.
  const lastMoveSeen = useRef(0);
  const lastCardSeen = useRef(0);
  const seq = game?.seq ?? 0;
  const errorAt = game?.lastError?.at ?? 0;
  useEffect(() => {
    const g = gameRef.current;
    if (!g || g.status !== 'playing') return undefined;
    const action = chooseBotAction(g);
    if (!action) return undefined;
    const base = BOT_DELAY[prefs.botSpeed] ?? BOT_DELAY.relaxed;
    let wait = action.type === 'PAY' || action.type === 'EXCHANGE' ? base * 0.6 : base;
    const fresh = g.moves.filter((m) => m.seq > lastMoveSeen.current);
    if (fresh.length) {
      wait += fresh.reduce((sum, m) => sum + (m.kind === 'walk' || m.kind === 'back' || m.kind === 'bus' ? m.path.length * HOP_MS : 450), 0);
      lastMoveSeen.current = fresh[fresh.length - 1].seq;
    }
    if (g.lastCard && g.lastCard.seq > lastCardSeen.current) {
      wait += prefs.botSpeed === 'fast' ? 500 : 1400; // time to read the drawn card
      lastCardSeen.current = g.lastCard.seq;
    }
    const id = setTimeout(() => dispatch(action), wait);
    return () => clearTimeout(id);
  }, [seq, errorAt, prefs.botSpeed, dispatch]);

  return useMemo(
    () => ({ game, savedGame, prefs, dispatch, startGame, resumeGame, exitToLobby, discardSave, setPref }),
    [game, savedGame, prefs, dispatch, startGame, resumeGame, exitToLobby, discardSave, setPref],
  );
}
