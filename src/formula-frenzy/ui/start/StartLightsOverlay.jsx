import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LOCAL_REACTION_KEY_LABELS,
  LOCAL_REACTION_KEYS,
  START_LIGHT_STEP_MS,
  START_REACTION_TIMEOUT_MS,
} from '../../config/rules.js';
import { rollBotStartReaction } from '../../ai/botBrain.js';
import { nextRng } from '../../engine/rng.js';
import { soundEngine } from '../../audio/soundEngine.js';
import { CarSilhouetteIcon } from '../board/CarSilhouetteIcon.jsx';

/**
 * 5-Red-Light F1-style start gantry sequence.
 * - Lights 1..5 illuminate one by one.
 * - After a deterministic random hold, LIGHTS OUT!
 * - Each human driver presses their assigned key (or clicks their button).
 * - Pressing before lights out = JUMP START (skips round 1!).
 * - Fastest valid reaction takes Pole Position and rolls first.
 */
export function StartLightsOverlay({ state, dispatch, localPlayerId = null }) {
  const [litCount, setLitCount] = useState(0);
  const [lightsOut, setLightsOut] = useState(false);
  const lightsOutAtRef = useRef(null);
  const reportedRef = useRef(new Set());

  const humanSeats = useMemo(
    () =>
      state.players
        .filter((p) => !p.isBot && (!localPlayerId || p.id === localPlayerId))
        .map((p, idx) => ({
          ...p,
          keyCode: LOCAL_REACTION_KEYS[idx % LOCAL_REACTION_KEYS.length],
          keyLabel: LOCAL_REACTION_KEY_LABELS[idx % LOCAL_REACTION_KEY_LABELS.length],
        })),
    [state.players, localPlayerId]
  );

  // Schedule the 5 red gantry lights + deterministic hold + LIGHTS OUT + bot reactions
  useEffect(() => {
    const timers = [];
    for (let i = 1; i <= 5; i += 1) {
      timers.push(
        setTimeout(() => {
          setLitCount(i);
          soundEngine.playStartBeep();
        }, i * START_LIGHT_STEP_MS)
      );
    }

    const outDelay = 5 * START_LIGHT_STEP_MS + (state.startLights.holdMs || 1200);
    timers.push(
      setTimeout(() => {
        setLitCount(0);
        setLightsOut(true);
        lightsOutAtRef.current = performance.now();
        soundEngine.playLightsOut();
      }, outDelay)
    );

    // Only simulate bots locally in offline mode OR if we are the online table host
    const runBotsHere = !localPlayerId || state.isTableHost;
    if (runBotsHere) {
      let botSeed = (state.seed ^ 0x9e3779b9) >>> 0;
      state.players
        .filter((p) => p.isBot)
        .forEach((bot) => {
          const r = nextRng(botSeed);
          botSeed = r.seed;
          const result = rollBotStartReaction(r.value);
          if (result.jumpStart) {
            const earlyDelay = Math.max(4 * START_LIGHT_STEP_MS, outDelay - 320);
            timers.push(
              setTimeout(() => {
                if (reportedRef.current.has(bot.id)) return;
                reportedRef.current.add(bot.id);
                dispatch({ type: 'START_REACTION', playerId: bot.id, reactionMs: null, jumpStart: true });
              }, earlyDelay)
            );
          } else {
            timers.push(
              setTimeout(() => {
                if (reportedRef.current.has(bot.id)) return;
                reportedRef.current.add(bot.id);
                dispatch({
                  type: 'START_REACTION',
                  playerId: bot.id,
                  reactionMs: result.reactionMs,
                  jumpStart: false,
                });
              }, outDelay + result.reactionMs)
            );
          }
        });

      timers.push(
        setTimeout(() => {
          dispatch({ type: 'START_TIMEOUT' });
        }, outDelay + START_REACTION_TIMEOUT_MS)
      );
    }

    return () => timers.forEach((id) => clearTimeout(id));
  }, [state.startLights.holdMs, state.seed, state.players, state.isTableHost, localPlayerId, dispatch]);

  const triggerPlayer = (playerId) => {
    if (reportedRef.current.has(playerId)) return;
    reportedRef.current.add(playerId);
    if (!lightsOut || lightsOutAtRef.current === null) {
      dispatch({ type: 'START_REACTION', playerId, reactionMs: null, jumpStart: true });
    } else {
      const ms = Math.max(1, Math.round(performance.now() - lightsOutAtRef.current));
      dispatch({ type: 'START_REACTION', playerId, reactionMs: ms, jumpStart: false });
    }
  };

  // Global keyboard listener for all local human drivers
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.repeat) return;
      const seat = humanSeats.find((h) => h.keyCode === e.code);
      if (seat) {
        e.preventDefault();
        triggerPlayer(seat.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const results = state.startLights.results || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/92 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl rounded-3xl border border-[#2A303B] bg-[#131720] p-6 sm:p-8 shadow-2xl space-y-7">
        <div className="text-center space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-[0.26em] text-[#F43F5E]">
            Starting Grid Reaction Test
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#F8FAFC]">
            {lightsOut ? 'LIGHTS OUT! GO!' : litCount === 0 ? 'Drivers to the Grid…' : 'Wait for Lights Out…'}
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Fastest reaction starts Pole Position. Pressing while red lights are on triggers a Jump Start (skip Round 1).
          </p>
        </div>

        {/* 5-Pod F1 Start Gantry */}
        <div className="mx-auto max-w-md rounded-2xl border border-[#2A303B] bg-[#0B0D12] p-5 shadow-inner">
          <div className="grid grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map((pod) => {
              const on = litCount >= pod;
              return (
                <div
                  key={pod}
                  className="flex flex-col items-center gap-2 rounded-xl bg-[#161A23] border border-[#262C37] py-3"
                >
                  <div className="w-5 h-5 rounded-full bg-[#1F2430] border border-[#2E3545]" />
                  <div
                    className={`w-7 h-7 rounded-full border transition-all duration-100 ${
                      on
                        ? 'bg-[#EF4444] border-[#FCA5A5] ff-start-light-on'
                        : lightsOut
                          ? 'bg-[#10B981]/25 border-[#34D399]/60'
                          : 'bg-[#1F2430] border-[#2E3545]'
                    }`}
                  />
                  <div
                    className={`w-7 h-7 rounded-full border transition-all duration-100 ${
                      on
                        ? 'bg-[#EF4444] border-[#FCA5A5] ff-start-light-on'
                        : lightsOut
                          ? 'bg-[#10B981]/25 border-[#34D399]/60'
                          : 'bg-[#1F2430] border-[#2E3545]'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Human Reaction Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {humanSeats.map((seat) => {
            const res = results[seat.id];
            return (
              <button
                key={seat.id}
                type="button"
                disabled={Boolean(res)}
                onClick={() => triggerPlayer(seat.id)}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                  res?.jumpStart
                    ? 'border-[#EF4444]/60 bg-[#EF4444]/10'
                    : res
                      ? 'border-[#34D399]/60 bg-[#34D399]/10'
                      : lightsOut
                        ? 'border-[#5EEAD4] bg-[#5EEAD4]/15 hover:bg-[#5EEAD4]/25 cursor-pointer'
                        : 'border-[#2A303B] bg-[#1A1F2B] hover:border-[#475569] cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3">
                  <CarSilhouetteIcon carId={seat.car} color={seat.colorHex} size={30} />
                  <div>
                    <div className="text-sm font-semibold text-[#F8FAFC]">{seat.name}</div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {res?.jumpStart
                        ? 'JUMP START (Skip Round 1)'
                        : res
                          ? `Reaction: ${res.reactionMs} ms`
                          : `Press [${seat.keyLabel}] or Tap`}
                    </div>
                  </div>
                </div>
                <kbd className="rounded-lg border border-[#334155] bg-[#0F131A] px-2.5 py-1 font-mono text-xs text-[#E2E8F0]">
                  {seat.keyLabel}
                </kbd>
              </button>
            );
          })}
        </div>

        {/* All Drivers Status Strip */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {state.players.map((p) => {
            const res = results[p.id];
            return (
              <div
                key={p.id}
                className="inline-flex items-center gap-2 rounded-full border border-[#2A303B] bg-[#0F131B] px-3 py-1 text-[11px]"
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.colorHex }} />
                <span className="text-[#CBD5E1]">{p.name}</span>
                <span className="font-mono text-[#94A3B8]">
                  {res ? (res.jumpStart ? 'JUMP!' : `${res.reactionMs}ms`) : '…'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
