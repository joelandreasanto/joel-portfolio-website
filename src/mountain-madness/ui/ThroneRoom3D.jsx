/* ============================================================================
   MOUNTAIN MADNESS — GRAND MULTI-ROOM CASTLE HALL FINALE UI
   - Zero hot/cold aura, zero setback trapdoors!
   - Explore the Great Hall, Armory, Hearth & Upper Library Balcony up close
     until you trigger the hidden mechanism (torch/book/armor/portrait) that
     slides open the secret stone door to the Summit Crown!
   ============================================================================ */

import React, { useEffect, useRef, useState } from 'react';
import { THRONE_PROPS, TOTAL_TILES } from '../data/mountainConfig.js';
import { createThroneRoomWorld } from '../world/throneRoomScene.js';

export default function ThroneRoom3D({
  player,
  relic,
  secretDoorOpen = false,
  inspectedPropIds = [],
  rivals = [],
  lastMessage = '',
  onInspectProp,
  onClaimCrown,
  onPeekMountain,
}) {
  const mountRef = useRef(null);
  const worldRef = useRef(null);
  const inspectRef = useRef(onInspectProp);
  const claimRef = useRef(onClaimCrown);
  const initialPlayerRef = useRef(player);
  const initialInspectedRef = useRef(inspectedPropIds);
  const initialDoorRef = useRef(secretDoorOpen);

  const [nearestProp, setNearestProp] = useState(null);
  const [nearCrown, setNearCrown] = useState(false);
  const [currentRoom, setCurrentRoom] = useState('Great Hall');

  useEffect(() => {
    inspectRef.current = onInspectProp;
    claimRef.current = onClaimCrown;
  }, [onInspectProp, onClaimCrown]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const world = createThroneRoomWorld(el, {
      player: initialPlayerRef.current,
      secretDoorOpen: initialDoorRef.current,
      inspectedPropIds: initialInspectedRef.current,
      onInspectProp: (id) => inspectRef.current?.(id),
      onClaimCrown: () => claimRef.current?.(),
      onProximityUpdate: ({ nearestProp: np, nearCrown: nc, currentRoom: cr }) => {
        setNearestProp(np);
        setNearCrown(nc);
        if (cr) setCurrentRoom(cr);
      },
    });
    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  useEffect(() => {
    worldRef.current?.updateState(inspectedPropIds, secretDoorOpen);
  }, [inspectedPropIds, secretDoorOpen]);

  const closestRival = [...rivals].sort((a, b) => b.tile - a.tile)[0];

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#161321] select-none">
      <div ref={mountRef} className="h-full w-full touch-none cursor-pointer" />

      {/* Top Medieval Castle Banner */}
      <div className="pointer-events-none absolute left-3 right-3 top-[calc(env(safe-area-inset-top)+3.6rem)] z-10 flex flex-wrap items-start justify-between gap-2 lg:left-4 lg:right-4 lg:top-4">
        <div className="pointer-events-auto max-w-md rounded-2xl border border-amber-300/40 bg-slate-950/82 px-4 py-2.5 text-xs text-slate-100 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{secretDoorOpen ? '👑' : '🏰'}</span>
            <div>
              <p className="font-bold text-amber-200">
                {secretDoorOpen
                  ? 'Secret Door Opened Behind the Throne! Run Inside & Claim the Crown!'
                  : `Summit Castle · ${currentRoom} (${inspectedPropIds.length}/${THRONE_PROPS.length} checked)`}
              </p>
              <p className="text-[11px] text-slate-300">
                {secretDoorOpen
                  ? 'Head north past the High Throne into the Secret Vault to reach the Summit Crown!'
                  : 'Walk close to torches, books, armor, portraits & statues (including up the Grand Stairs!) to find the hidden door latch.'}
              </p>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {closestRival && (
            <div className="rounded-xl border border-rose-400/45 bg-rose-950/80 px-3 py-2 text-xs font-semibold text-rose-200 shadow-lg backdrop-blur">
              {closestRival.inThroneRoom
                ? `⚠️ ${closestRival.name} is ALSO searching the Castle!`
                : `🏃 ${closestRival.name} is on Tile ${closestRival.tile}/${TOTAL_TILES - 1}`}
            </div>
          )}
          {onPeekMountain && (
            <button
              type="button"
              onClick={onPeekMountain}
              className="rounded-xl border border-slate-600/80 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-slate-200 backdrop-blur hover:border-sky-400 cursor-pointer"
            >
              Peek Outside
            </button>
          )}
        </div>
      </div>

      {/* Bottom Close-Proximity Interaction Bar (NO hot/cold radar!) */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 flex w-full max-w-lg -translate-x-1/2 flex-col items-center gap-2 px-4">
        {lastMessage && (
          <div className="rounded-xl border border-amber-300/35 bg-slate-950/88 px-3.5 py-1.5 text-center text-xs font-medium text-amber-100 backdrop-blur">
            {lastMessage}
          </div>
        )}

        <div className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/15 bg-slate-950/85 px-3.5 py-2.5 shadow-2xl backdrop-blur-md sm:flex-nowrap sm:gap-3 sm:px-4 sm:py-3">
          <div className="text-xs text-slate-300">
            <span className="font-semibold text-white">Tap / Click</span> or{' '}
            <span className="font-semibold text-white">WASD</span> to explore
            <span className="ml-2 hidden text-slate-400 sm:inline">· Hall · Armory · Hearth · Upper Library</span>
          </div>

          {nearCrown ? (
            <button
              type="button"
              onClick={() => onClaimCrown?.()}
              className="shrink-0 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 px-4 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
            >
              👑 Claim {relic.name}! (E)
            </button>
          ) : nearestProp ? (
            <button
              type="button"
              onClick={() => onInspectProp?.(nearestProp.id)}
              className="shrink-0 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300 cursor-pointer"
            >
              Inspect {nearestProp.label} (E)
            </button>
          ) : (
            <span className="shrink-0 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-[11px] text-slate-400">
              Walk close to inspect
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
