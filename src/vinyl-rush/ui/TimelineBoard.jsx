/* ============================================================================
   VINYL RUSH — INTERACTIVE CHRONOLOGICAL TIMELINE BOARD (MOBILE-OPTIMIZED)
   - Touch-first horizontal timeline: tap ANY gap directly to place a card,
     OR type a release year below to auto-highlight & auto-scroll to that gap!
   - Smoothly centers the active/preview/locked/counter slot on phone screens.
   ============================================================================ */

import React, { useEffect, useRef } from 'react';
import { formatGapRange } from '../engine/vinylEngine.js';

function shortGapLabel(timeline, gapIdx) {
  const left = gapIdx > 0 ? timeline[gapIdx - 1].year : null;
  const right = gapIdx < timeline.length ? timeline[gapIdx].year : null;
  if (left === null && right === null) return 'Place';
  if (left === null) return `< ${right}`;
  if (right === null) return `> ${left}`;
  if (left === right) return `${left}`;
  return `${String(left).slice(-2)}–${String(right).slice(-2)}`;
}

export default function TimelineBoard({
  ownerName,
  ownerColor,
  timeline = [],
  winTarget = 10,
  previewGapIndex = null,
  previewYear = null,
  lockedGapIndex = null,
  lockedYear = null,
  counterGapIndex = null,
  counterYear = null,
  onSelectGap = null,
  disabledGapIndex = null,
  interactiveHint = '',
}) {
  const slotsCount = timeline.length + 1;
  const slotRefs = useRef({});

  const focusSlot =
    counterGapIndex !== null
      ? counterGapIndex
      : lockedGapIndex !== null
        ? lockedGapIndex
        : previewGapIndex;

  useEffect(() => {
    if (focusSlot === null || focusSlot === undefined) return;
    const el = slotRefs.current[focusSlot];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [focusSlot]);

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0d0920]/85 p-3.5 shadow-xl backdrop-blur-md sm:p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-3 w-3 rounded-full shadow"
            style={{ backgroundColor: ownerColor || '#EC4899' }}
          />
          <span className="text-xs font-extrabold uppercase tracking-wider text-white">
            {ownerName}&apos;s Timeline
          </span>
        </div>
        <span className="rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-fuchsia-200">
          {timeline.length} / {winTarget} Cards
        </span>
      </div>

      {interactiveHint && (
        <p className="mb-2 text-[11px] font-medium text-cyan-200/85">{interactiveHint}</p>
      )}

      {/* Horizontal touch-scrollable timeline cards & live tap-to-place gaps */}
      <div className="flex snap-x items-stretch gap-1.5 overflow-x-auto pb-2 pt-1">
        {Array.from({ length: slotsCount }).map((_, gapIdx) => {
          const cardAfter = timeline[gapIdx] || null;
          const isLocked = lockedGapIndex === gapIdx;
          const isPreview = previewGapIndex === gapIdx && !isLocked;
          const isCounter = counterGapIndex === gapIdx;
          const isDisabled = disabledGapIndex === gapIdx;
          const clickable = Boolean(onSelectGap) && !isDisabled;
          const shortRange = shortGapLabel(timeline, gapIdx);

          return (
            <React.Fragment key={`slot_${gapIdx}`}>
              {/* Gap Slot Button */}
              <button
                ref={(node) => {
                  slotRefs.current[gapIdx] = node;
                }}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onSelectGap?.(gapIdx)}
                title={formatGapRange(timeline, gapIdx)}
                className={`flex min-w-[60px] shrink-0 snap-center flex-col items-center justify-center rounded-2xl border-2 border-dashed px-2 py-2.5 text-center transition-all active:scale-95 ${
                  isCounter
                    ? 'min-w-[88px] border-amber-300 bg-amber-400/25 shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                    : isLocked
                      ? 'min-w-[88px] border-fuchsia-400 bg-fuchsia-500/25 shadow-[0_0_24px_rgba(236,72,153,0.4)]'
                      : isPreview
                        ? 'min-w-[90px] border-cyan-300 bg-cyan-400/20 shadow-[0_0_22px_rgba(34,211,238,0.4)]'
                        : isDisabled
                          ? 'border-slate-800 bg-slate-950/30 opacity-35 cursor-not-allowed'
                          : clickable
                            ? 'border-cyan-500/45 bg-cyan-950/25 hover:border-cyan-300 hover:bg-cyan-400/15 cursor-pointer'
                            : 'border-slate-800/70 bg-slate-950/25 cursor-default'
                }`}
              >
                {isCounter ? (
                  <>
                    <span className="text-[9px] font-black uppercase tracking-wider text-amber-200">
                      ⚡ STEAL
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-black text-white">
                      {counterYear || shortRange}
                    </span>
                  </>
                ) : isLocked ? (
                  <>
                    <span className="text-[9px] font-black uppercase tracking-wider text-fuchsia-200">
                      GUESS
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-black text-white">
                      {lockedYear || shortRange}
                    </span>
                  </>
                ) : isPreview ? (
                  <>
                    <span className="text-[9px] font-black uppercase tracking-wider text-cyan-200">
                      PLACES HERE
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-black text-white">
                      {previewYear || shortRange}
                    </span>
                  </>
                ) : clickable ? (
                  <>
                    <span className="text-sm font-black leading-none text-cyan-300">+</span>
                    <span className="mt-1 font-mono text-[10px] font-bold text-slate-300">
                      {shortRange}
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-[10px] font-bold text-slate-600">
                    {gapIdx === 0 ? '◀' : gapIdx === slotsCount - 1 ? '▶' : '+'}
                  </span>
                )}
              </button>

              {/* Chronological Card */}
              {cardAfter && (
                <div className="flex w-24 shrink-0 snap-center flex-col justify-between rounded-2xl border border-white/15 bg-gradient-to-b from-[#1e153d] to-[#120d26] p-2.5 shadow-lg sm:w-32 sm:p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-base font-black tracking-tight text-amber-300 sm:text-lg">
                      {cardAfter.year}
                    </span>
                    {cardAfter.isStarter && (
                      <span className="rounded bg-white/10 px-1 py-0.5 text-[8px] font-bold uppercase text-slate-300">
                        Start
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 space-y-0.5">
                    <p className="line-clamp-2 text-[11px] font-bold leading-tight text-white">
                      {cardAfter.title}
                    </p>
                    <p className="truncate text-[10px] text-cyan-200/80">{cardAfter.artist}</p>
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
