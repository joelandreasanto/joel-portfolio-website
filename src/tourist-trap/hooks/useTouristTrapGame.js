/* ============================================================================
   TOURIST TRAP — GAME HOOK
   Wraps the pure reducer for React for solo and pass-and-play trips: start /
   resume / exit, autosave to localStorage (older saves are migrated), the
   world-clock ticker (which also lets the hammer fall on live auctions), the
   bot scheduler and the player's preferences. Online rooms run through
   useOnlineRoom instead and share the preferences from here.
   ============================================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createGame } from '../engine/createGame.js';
import { migrateSave } from '../engine/migrate.js';
import { gameReducer } from '../engine/reducer.js';
import { chooseBotAction } from '../ai/botBrain.js';
import { botActionDelay, createPacingMemory } from './botPacing.js';

const SAVE_KEY = 'tourist-trap:save:v1';
const PREFS_KEY = 'tourist-trap:prefs:v1';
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
  return migrateSave(readJSON(SAVE_KEY));
}

export function useTouristTrapGame() {
  const [game, setGame] = useState(null);
  const [savedGame, setSavedGame] = useState(() => loadSave());
  const [prefs, setPrefs] = useState(() => ({
    botSpeed: 'relaxed',
    muteBots: false,
    ownershipMap: false, // board toolbar: tint owned tiles by owner (2D now; the 3D overview reads it too)
    ownershipLegendOpen: false, // Patch 4C: the Ownership Map key starts folded to a small chip
    sidebarCollapsed: false, // right panel folded to a slim rail (desktop)
    soundVolume: 0.7,
    soundMuted: false,
    ambience: true,
    // Patch 4A Live Settings
    autoMove: false, // off: walk each roll tile by tile
    holoLabels: true, // street-view hologram labels in the 3D ground views
    sfxVolume: 1,
    ambienceVolume: 0.8,
    ...(readJSON(PREFS_KEY) || {}),
  }));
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
  const pacing = useRef(createPacingMemory());
  const seq = game?.seq ?? 0;
  const errorAt = game?.lastError?.at ?? 0;
  useEffect(() => {
    const g = gameRef.current;
    if (!g || g.status !== 'playing') return undefined;
    const action = chooseBotAction(g);
    if (!action) return undefined;
    const wait = botActionDelay(g, action, prefs.botSpeed, pacing.current);
    const id = setTimeout(() => dispatch(action), wait);
    return () => clearTimeout(id);
  }, [seq, errorAt, prefs.botSpeed, dispatch]);

  return useMemo(
    () => ({ game, savedGame, prefs, dispatch, startGame, resumeGame, exitToLobby, discardSave, setPref }),
    [game, savedGame, prefs, dispatch, startGame, resumeGame, exitToLobby, discardSave, setPref],
  );
}
