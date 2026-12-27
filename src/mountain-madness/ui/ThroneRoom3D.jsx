/* ============================================================================
   MOUNTAIN MADNESS — 4-ROOM INTERCONNECTED CASTLE FINALE UI
   - Live room checklist showing all 4 connected rooms (Great Hall, West Armory,
     East Library, South Hearth) + checked item counts per room!
   - Full 360° Free-Look (drag anywhere to look around, pinch/scroll zoom,
     1st/3rd POV toggle) + Bottom-Left Virtual Thumbstick on mobile!
   - Clear banner when the randomized secret mechanism opens the hidden North
     passage behind the Throne into the Secret Treasure Chamber!
   ============================================================================ */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { THRONE_PROPS, THRONE_ROOMS, TOTAL_TILES } from '../data/mountainConfig.js';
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
  const [firstPerson, setFirstPerson] = useState(false);

  const joyBaseRef = useRef(null);
  const joyPointerIdRef = useRef(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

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

  useEffect(() => {
    worldRef.current?.setFirstPerson(firstPerson);
  }, [firstPerson]);

  const roomProgress = useMemo(() => {
    const set = new Set(inspectedPropIds);
    return THRONE_ROOMS.map((room) => {
      const items = THRONE_PROPS.filter((p) => p.room === room);
      const checked = items.filter((p) => set.has(p.id)).length;
      const short = room.replace('West ', '').replace('East ', '').replace('South ', '');
      return { room, short, checked, total: items.length };
    });
  }, [inspectedPropIds]);

  const updateJoystick = (clientX, clientY) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.5 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0.5 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: kx, y: ky });
    worldRef.current?.setMoveVector(kx / maxR, -ky / maxR);
  };

  const handleJoyDown = (e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerIdRef.current = e.pointerId;
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    worldRef.current?.setMoveVector(0, 0);
  };

  const closestRival = [...rivals].sort((a, b) => b.tile - a.tile)[0];

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#221c18] select-none">
      <div ref={mountRef} className="h-full w-full touch-none cursor-grab active:cursor-grabbing" />

      {/* Top Castle Navigation & 4-Room Progress Bar */}
      <div className="pointer-events-none absolute left-3 right-3 top-[calc(env(safe-area-inset-top)+3.6rem)] z-10 flex flex-wrap items-start justify-between gap-2 lg:left-4 lg:right-4 lg:top-4">
        <div className="pointer-events-auto max-w-lg rounded-2xl border border-amber-300/40 bg-slate-950/82 px-3 py-2 text-xs text-slate-100 shadow-xl backdrop-blur-md lg:px-4 lg:py-2.5">
          {secretDoorOpen ? (
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">🗝️</span>
              <div>
                <p className="font-black text-amber-300">
                  SECRET PASSAGE OPENED BEHIND THE THRONE!
                </p>
                <p className="text-[11px] text-amber-100/90">
                  Walk North through the glowing Great Hall doorway into the Secret Treasure Chamber &amp; claim the Crown to win!
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span>🏰</span>
                <p className="font-bold text-amber-200">
                  {currentRoom} · Find the Hidden Switch ({inspectedPropIds.length}/{THRONE_PROPS.length})
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {roomProgress.map((rp) => {
                  const active = currentRoom === rp.room;
                  const done = rp.checked === rp.total;
                  return (
                    <span
                      key={rp.room}
                      className={`rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold ${
                        done
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                          : active
                            ? 'border-amber-300/70 bg-amber-400/20 text-amber-200'
                            : 'border-white/15 bg-white/5 text-slate-300'
                      }`}
                    >
                      {rp.short} {rp.checked}/{rp.total}
                    </span>
                  );
                })}
              </div>
              <p className="hidden text-[10px] text-slate-300 sm:block">
                Walk through the wide West, East &amp; South archways to check torches, books, armor, portraits &amp; hearth for the secret passage!
              </p>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 lg:gap-2">
          <button
            type="button"
            onClick={() => setFirstPerson((v) => !v)}
            className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold shadow-lg backdrop-blur cursor-pointer lg:px-3 lg:py-2 lg:text-xs ${
              firstPerson
                ? 'border-amber-300 bg-amber-400 text-slate-950'
                : 'border-slate-600/80 bg-slate-950/80 text-amber-200 hover:border-amber-300'
            }`}
          >
            {firstPerson ? '👁️ 1st POV' : '🎥 3rd POV'}
          </button>

          {closestRival && (
            <div className="hidden rounded-xl border border-rose-400/45 bg-rose-950/80 px-3 py-2 text-xs font-semibold text-rose-200 shadow-lg backdrop-blur sm:block">
              {closestRival.inThroneRoom
                ? `⚠️ ${closestRival.name} is ALSO hunting the Castle!`
                : `🏃 ${closestRival.name}: Tile ${closestRival.tile}/${TOTAL_TILES - 1}`}
            </div>
          )}

          {onPeekMountain && (
            <button
              type="button"
              onClick={onPeekMountain}
              className="hidden rounded-xl border border-slate-600/80 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-slate-200 backdrop-blur hover:border-sky-400 cursor-pointer lg:inline-flex"
            >
              Peek Outside
            </button>
          )}
        </div>
      </div>

      {/* Latest Discovery Feedback Toast */}
      {lastMessage && (
        <div className="pointer-events-none absolute left-1/2 top-[calc(env(safe-area-inset-top)+9.5rem)] z-10 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl border border-amber-300/35 bg-slate-950/86 px-3.5 py-1.5 text-center text-[11px] font-medium text-amber-100 shadow-lg backdrop-blur lg:top-28 lg:text-xs">
          {lastMessage}
        </div>
      )}

      {/* Bottom-Left Virtual Thumbstick (Mobile) */}
      <div className="pointer-events-auto absolute bottom-[calc(env(safe-area-inset-bottom)+1.15rem)] left-4 z-20 flex flex-col items-center gap-1.5 lg:hidden">
        <div
          ref={joyBaseRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          className="relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-amber-300/40 bg-slate-950/55 shadow-2xl backdrop-blur-md"
        >
          <span className="pointer-events-none absolute top-2 text-[10px] font-bold text-amber-200/55">▲</span>
          <span className="pointer-events-none absolute bottom-2 text-[10px] font-bold text-amber-200/55">▼</span>
          <span className="pointer-events-none absolute left-2.5 text-[10px] font-bold text-amber-200/55">◀</span>
          <span className="pointer-events-none absolute right-2.5 text-[10px] font-bold text-amber-200/55">▶</span>
          <div
            style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
            className="pointer-events-none h-12 w-12 rounded-full border-2 border-amber-200/80 bg-gradient-to-br from-amber-300/85 to-amber-500/75 shadow-lg"
          />
        </div>
        <span className="pointer-events-none rounded-full bg-slate-950/70 px-2 py-0.5 text-[9px] font-semibold text-slate-300 backdrop-blur">
          Move · Drag screen to look
        </span>
      </div>

      {/* Bottom-Right Thumb-Friendly Inspect / Claim Treasure Button (Mobile) */}
      <div className="pointer-events-auto absolute bottom-[calc(env(safe-area-inset-bottom)+1.6rem)] right-4 z-20 flex flex-col items-end gap-2 lg:hidden">
        {nearCrown ? (
          <button
            type="button"
            onClick={() => onClaimCrown?.()}
            className="rounded-2xl bg-gradient-to-r from-amber-300 to-yellow-400 px-5 py-3.5 text-xs font-black text-slate-950 shadow-[0_0_28px_rgba(251,191,36,0.65)] active:scale-95"
          >
            👑 Claim {relic.name}!
          </button>
        ) : nearestProp ? (
          <button
            type="button"
            onClick={() => onInspectProp?.(nearestProp.id)}
            className="max-w-[190px] rounded-2xl bg-amber-400 px-4 py-3 text-xs font-extrabold text-slate-950 shadow-xl active:scale-95"
          >
            🔍 Check {nearestProp.label}
          </button>
        ) : (
          <div className="rounded-xl border border-white/15 bg-slate-950/72 px-3 py-2 text-[10px] font-semibold text-slate-300 backdrop-blur">
            Walk close to inspect
          </div>
        )}
      </div>

      {/* Desktop Bottom Control & Interaction Bar */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 hidden w-full max-w-xl -translate-x-1/2 flex-col items-center gap-2 px-4 lg:flex">
        <div className="pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-slate-950/85 px-4 py-3 shadow-2xl backdrop-blur-md">
          <div className="text-xs text-slate-300">
            <span className="font-semibold text-white">Drag</span> to look 360° ·{' '}
            <span className="font-semibold text-white">WASD</span> or{' '}
            <span className="font-semibold text-white">Click</span> to explore all 4 rooms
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
              Check {nearestProp.label} (E)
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
