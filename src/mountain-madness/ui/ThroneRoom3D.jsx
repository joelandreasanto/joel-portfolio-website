/* ============================================================================
   MOUNTAIN MADNESS — REAL-TIME 3D CASTLE THRONE ROOM OVERLAY
   Renders when the local player reaches Circle 47! Runs independently of other
   players' turn clock while showing live alerts of rivals climbing right behind.
   ============================================================================ */

import React, { useEffect, useRef, useState } from 'react';
import { TOTAL_TILES } from '../data/mountainConfig.js';
import { createThroneRoomWorld } from '../world/throneRoomScene.js';

export default function ThroneRoom3D({
  player,
  relic,
  relicPropId,
  inspectedPropIds = [],
  rivals = [],
  lastMessage = '',
  onInspectProp,
  onPeekMountain,
}) {
  const mountRef = useRef(null);
  const worldRef = useRef(null);
  const inspectRef = useRef(onInspectProp);
  const initialPlayerRef = useRef(player);
  const initialInspectedRef = useRef(inspectedPropIds);

  const [warmth, setWarmth] = useState(0.2);
  const [nearestProp, setNearestProp] = useState(null);

  useEffect(() => {
    inspectRef.current = onInspectProp;
  }, [onInspectProp]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const world = createThroneRoomWorld(el, {
      player: initialPlayerRef.current,
      relicPropId,
      inspectedPropIds: initialInspectedRef.current,
      onInspectProp: (id) => inspectRef.current?.(id),
      onProximityUpdate: ({ warmth: w, nearestProp: np }) => {
        setWarmth(w);
        setNearestProp(np);
      },
    });
    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, [relicPropId]);

  useEffect(() => {
    worldRef.current?.updateInspected(inspectedPropIds);
  }, [inspectedPropIds]);

  const closestRival = [...rivals].sort((a, b) => b.tile - a.tile)[0];
  const warmthLabel =
    warmth > 0.78
      ? '🔥 Blazing Hot!'
      : warmth > 0.52
        ? '🌤️ Getting Warm!'
        : warmth > 0.28
          ? '🍃 Lukewarm'
          : '❄️ Ice Cold';

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#241c3b]">
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

      {/* Top Castle Throne Room Banner */}
      <div className="pointer-events-none absolute left-4 right-4 top-4 z-10 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto rounded-2xl border border-amber-300/45 bg-slate-950/80 px-4 py-2.5 text-xs text-slate-100 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="text-lg">{relic.icon}</span>
            <div>
              <p className="font-bold text-amber-200">
                Summit Throne Room — Find the {relic.name}!
              </p>
              <p className="text-[11px] text-slate-300">
                Move freely with WASD / Arrows or click anywhere. Beware cheeky decoy trapdoors!
              </p>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {closestRival && (
            <div className="rounded-xl border border-rose-400/45 bg-rose-950/80 px-3 py-2 text-xs font-semibold text-rose-200 shadow-lg backdrop-blur">
              {closestRival.inThroneRoom
                ? `⚠️ ${closestRival.name} is ALSO in the Throne Room!`
                : `🏃 ${closestRival.name} is on Circle ${closestRival.tile}/${TOTAL_TILES - 1}`}
            </div>
          )}
          {onPeekMountain && (
            <button
              type="button"
              onClick={onPeekMountain}
              className="rounded-xl border border-slate-600/80 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-slate-200 backdrop-blur hover:border-sky-400"
            >
              Peek Outside
            </button>
          )}
        </div>
      </div>

      {/* Bottom Real-Time Warm/Cold Radar & Inspect Action */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4">
        {lastMessage && (
          <div className="rounded-xl border border-sky-400/35 bg-slate-950/85 px-3.5 py-1.5 text-xs font-medium text-sky-100 backdrop-blur">
            {lastMessage}
          </div>
        )}

        <div className="pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-300/35 bg-slate-950/85 px-4 py-3 shadow-2xl backdrop-blur-md">
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-300">Relic Aura</span>
              <span className="text-amber-200">{warmthLabel}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${Math.round(warmth * 100)}%`,
                  background:
                    warmth > 0.75
                      ? 'linear-gradient(90deg, #fbbf24, #fb7185)'
                      : 'linear-gradient(90deg, #38bdf8, #34d399, #fbbf24)',
                }}
              />
            </div>
          </div>

          {nearestProp ? (
            <button
              type="button"
              onClick={() => onInspectProp?.(nearestProp.id)}
              className="shrink-0 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300"
            >
              Inspect {nearestProp.label.split(' ')[0]} (E)
            </button>
          ) : (
            <span className="shrink-0 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-[11px] text-slate-400">
              Walk to a prop
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
