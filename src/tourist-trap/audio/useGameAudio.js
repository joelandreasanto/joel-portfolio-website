/* ============================================================================
   TOURIST TRAP — GAME AUDIO HOOK
   Runs once in GameTable (solo, pass-and-play and online alike):
   - unlocks Web Audio on the first tap or key press and follows the tab's
     visibility (hidden tab = suspended audio);
   - applies the volume / mute / ambience preferences;
   - turns engine changes into Foley (gameCues.js) and token hops into brass
     clinks, gondola hums, jail sirens and flight chimes;
   - crossfades the soundscape to the biome under the followed traveler,
     with night variations;
   - a light buzz on phones for your turn and your own dice roll.
   ============================================================================ */

import { useEffect, useRef } from 'react';
import { worldPhase } from '../engine/selectors.js';
import { STEP_KINDS } from '../hooks/useAnimatedPositions.js';
import { setAmbience, soundscapeOf, stopAmbience } from './ambient.js';
import { setBusLevels, setHidden, setMasterVolume, setMuted, setParked, unlockAudio } from './audioEngine.js';
import { cuesFor, readMarks } from './gameCues.js';
import { playSound } from './playSound.js';

export const DEFAULT_VOLUME = 0.7;
const SETTLE_MS = 900; // a traveler must rest this long before the soundscape follows
const GONDOLA_S = 2.6;
const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'keydown', 'touchend'];

const coarsePointer = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches);

function buzz(pattern) {
  if (coarsePointer() && typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* not allowed here */
    }
  }
}

/** Sound preferences with their defaults filled in. */
export function soundPrefs(prefs) {
  return {
    volume: typeof prefs.soundVolume === 'number' ? prefs.soundVolume : DEFAULT_VOLUME,
    sfxVolume: typeof prefs.sfxVolume === 'number' ? prefs.sfxVolume : 1,
    ambienceVolume: typeof prefs.ambienceVolume === 'number' ? prefs.ambienceVolume : 0.8,
    muted: Boolean(prefs.soundMuted),
    ambience: prefs.ambience !== false,
  };
}

/**
 * @param {object} args
 * @param {object} args.game engine state
 * @param {Record<string, {index:number, kind:string, step:number}>} args.display animated positions
 * @param {string|null} args.followId traveler whose tile sets the soundscape
 * @param {(p:object) => boolean} args.isMine seats played on this device
 * @param {object} args.prefs player preferences
 */
export function useGameAudio({ game, display, followId, isMine, prefs }) {
  const { volume, muted, ambience, sfxVolume, ambienceVolume } = soundPrefs(prefs);

  useEffect(() => setMasterVolume(volume), [volume]);
  useEffect(() => setBusLevels({ sfx: sfxVolume, ambient: ambienceVolume }), [sfxVolume, ambienceVolume]);
  useEffect(() => setMuted(muted), [muted]);

  // Unlock on the first gesture (and resume after iOS interruptions); follow the tab.
  useEffect(() => {
    setParked(false);
    const unlock = () => unlockAudio();
    // The tap on "Start the trip" (or "Resume") still counts as a gesture right after it.
    if (typeof navigator !== 'undefined' && navigator.userActivation?.isActive) unlock();
    const options = { capture: true, passive: true };
    UNLOCK_EVENTS.forEach((e) => window.addEventListener(e, unlock, options));
    const onVisibility = () => setHidden(document.visibilityState === 'hidden');
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      UNLOCK_EVENTS.forEach((e) => window.removeEventListener(e, unlock, options));
      document.removeEventListener('visibilitychange', onVisibility);
      stopAmbience();
      setParked(true);
    };
  }, []);

  /* --------------------------------------------------- engine events */
  const marks = useRef(null);
  const timers = useRef(new Set());
  const latest = useRef({ game, isMine, muted });
  useEffect(() => {
    latest.current = { game, isMine, muted };
  });
  const seq = game.seq;
  useEffect(() => {
    const { game: g, isMine: mine, muted: silent } = latest.current;
    const prev = marks.current;
    marks.current = readMarks(g);
    if (!prev) return; // the first look only takes bookmarks: no replay of history
    const { now, afterMove, delayMs, myRoll } = cuesFor(g, prev, mine);
    now.forEach(([name, options], i) => {
      if (i === 0) playSound(name, options);
      else schedule(timers.current, () => playSound(name, options), i * 70);
    });
    afterMove.forEach(([name, options], i) => {
      schedule(timers.current, () => playSound(name, options), delayMs + 60 + i * 110);
    });
    if (!silent && myRoll) buzz(12);
    if (!silent && afterMove.some(([name]) => name === 'turn')) schedule(timers.current, () => buzz([18, 60, 18]), delayMs + 60);
  }, [seq]);
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  /* ------------------------------------------------------ token hops */
  const lastDisplay = useRef(display);
  useEffect(() => {
    const before = lastDisplay.current;
    lastDisplay.current = display;
    if (before === display) return;
    const { game: g } = latest.current;
    g.players.forEach((p, seat) => {
      const d = display[p.id];
      const b = before[p.id];
      if (!d || !b || d.step === b.step) return;
      const landed = d.index === p.position;
      if (STEP_KINDS.has(d.kind)) {
        playSound('clink', { pitch: 0.86 + seat * 0.07, gain: landed ? 0.95 : 0.55, ring: landed ? 1.7 : 1 });
      } else if (d.kind === 'gondola') {
        playSound('gondola', { duration: GONDOLA_S });
      } else if (d.kind === 'flight') {
        playSound('chime');
      } else if (d.kind === 'jail') {
        playSound('stinger', { kind: 'jail' });
      } else {
        playSound('clink', { pitch: 0.86 + seat * 0.07, gain: 0.5, ring: 1.4 });
      }
    });
  }, [display]);

  /* ------------------------------------------------------- soundscape */
  const followed = game.players.find((p) => p.id === followId) ?? null;
  const tileIndex = followed ? (display[followed.id]?.index ?? followed.position) : null;
  const scape = ambience ? soundscapeOf(tileIndex === null ? null : game.board.tiles[tileIndex], game.board) : null;
  const night = !worldPhase(game).isDay;
  const firstScape = useRef(true);
  useEffect(() => {
    const wait = firstScape.current ? 0 : SETTLE_MS;
    firstScape.current = false;
    const t = setTimeout(() => setAmbience(scape, night), wait);
    return () => clearTimeout(t);
  }, [scape, night]);
}

function schedule(set, fn, ms) {
  const id = setTimeout(() => {
    set.delete(id);
    fn();
  }, ms);
  set.add(id);
}
