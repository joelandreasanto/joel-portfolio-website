/* ============================================================================
   TOURIST TRAP — ANIMATED TOKEN POSITIONS (shared by the 2D and 3D boards)
   Plays every recorded move segment (state.moves) as hop-by-hop display
   positions: dice walks, buses and taxis step tile by tile at HOP_MS, every
   other move (flight, gondola, jail, swap, fast-travel …) lands in one beat.
   When the queue runs dry the display settles on the true positions, which
   covers loaded games, swaps and anything skipped.
   Patch 4C: slower, board-game hops (config/pacing.js), and a piece only
   starts to move once the dice have settled.
   ============================================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PACE } from '../config/pacing.js';
import { HOP_MS } from './botPacing.js';

/** Move kinds that walk the track tile by tile. */
export const STEP_KINDS = new Set(['walk', 'back', 'bus', 'taxi']);

/** Pause after a one-beat move (flight, gondola, teleport …). */
export const JUMP_MS = PACE.jumpMs;

/**
 * @param {object} game engine state
 * @returns {Record<string, {index:number, kind:string, step:number, from:number}>}
 *   per player: displayed tile, how it got there, a counter that changes on
 *   every hop, and the tile it came from.
 */
export function useAnimatedPositions(game) {
  const actual = useMemo(() => Object.fromEntries(game.players.map((p) => [p.id, p.position])), [game.players]);
  const [display, setDisplay] = useState(() =>
    Object.fromEntries(game.players.map((p) => [p.id, { index: p.position, kind: 'idle', step: 0, from: p.position }])),
  );
  const queue = useRef([]);
  const timer = useRef(null);
  const lastSeq = useRef(game.moves.length ? game.moves[game.moves.length - 1].seq : 0);
  // When the newest roll was first seen: moves wait until its dice have settled.
  const roll = useRef({ seq: game.lastRoll?.seq ?? 0, at: 0 });
  const actualRef = useRef(actual);
  useEffect(() => {
    actualRef.current = actual;
  }, [actual]);

  const pump = useCallback(function step() {
    const next = queue.current.shift();
    if (!next) {
      timer.current = null;
      setDisplay((d) => {
        let out = d;
        for (const [id, index] of Object.entries(actualRef.current)) {
          if (!d[id] || d[id].index !== index) {
            if (out === d) out = { ...d };
            out[id] = { index, kind: 'teleport', step: (d[id]?.step || 0) + 1, from: d[id]?.index ?? index };
          }
        }
        return out;
      });
      return;
    }
    setDisplay((d) => ({
      ...d,
      [next.playerId]: { index: next.index, kind: next.kind, step: (d[next.playerId]?.step || 0) + 1, from: d[next.playerId]?.index ?? next.index },
    }));
    timer.current = setTimeout(step, STEP_KINDS.has(next.kind) ? HOP_MS : JUMP_MS);
  }, []);

  useEffect(() => {
    const rollSeq = game.lastRoll?.seq ?? 0;
    if (rollSeq > roll.current.seq) roll.current = { seq: rollSeq, at: Date.now() };
    const fresh = game.moves.filter((m) => m.seq > lastSeq.current);
    if (fresh.length) {
      lastSeq.current = fresh[fresh.length - 1].seq;
      for (const m of fresh) {
        if (STEP_KINDS.has(m.kind)) m.path.forEach((index) => queue.current.push({ playerId: m.playerId, index, kind: m.kind }));
        else queue.current.push({ playerId: m.playerId, index: m.path[m.path.length - 1], kind: m.kind });
      }
    }
    if (timer.current) return;
    const settle = roll.current.at + PACE.diceSettleMs - Date.now();
    if (fresh.length && settle > 0) timer.current = setTimeout(pump, settle);
    else pump();
  }, [game.moves, game.lastRoll, actual, pump]);

  useEffect(() => () => clearTimeout(timer.current), []);
  return display;
}
