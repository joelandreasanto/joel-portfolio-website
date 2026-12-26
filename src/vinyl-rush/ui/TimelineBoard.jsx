/* ============================================================================
   VINYL RUSH — INTERACTIVE CHRONOLOGICAL TIMELINE BOARD
   - Displays the active player's chronological cards with live glowing gap
     highlight showing EXACTLY where their typed year places the mystery card!
   - Also supports clicking a gap directly (or showing locked active guess +
     counter-guess preview during the 10-second Steal window!).
   ============================================================================ */

import React from 'react';
import { formatGapRange } from '../engine/vinylEngine.js';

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
}) {
  const slotsCount = timeline.length + 1;

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0d0920]/85 p-4 shadow-xl backdrop-blur-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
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

      {/* Horizontal scrollable timeline cards & live gaps */}
      <div className="flex items-stretch gap-1.5 overflow-x-auto pb-2 pt-1">
        {Array.from({ length: slotsCount }).map((_, gapIdx) => {
          const cardAfter = timeline[gapIdx] || null;
          const isLocked = lockedGapIndex === gapIdx;
          const isPreview = previewGapIndex === gapIdx && !isLocked;
          const isCounter = counterGapIndex === gapIdx;
          const isDisabled = disabledGapIndex === gapIdx;
          const clickable = Boolean(onSelectGap) && !isDisabled;

          return (
            <React.Fragment key={`slot_${gapIdx}`}>
              {/* Gap Slot Indicator */}
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onSelectGap?.(gapIdx)}
                title={formatGapRange(timeline, gapIdx)}
                className={`flex min-w-[54px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-dashed px-2 py-2.5 text-center transition-all ${
                  isCounter
                    ? 'min-w-[82px] border-amber-300 bg-amber-400/25 shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                    : isLocked
                      ? 'min-w-[82px] border-fuchsia-400 bg-fuchsia-500/25 shadow-[0_0_24px_rgba(236,72,153,0.4)]'
                      : isPreview
                        ? 'min-w-[84px] border-cyan-300 bg-cyan-400/20 shadow-[0_0_22px_rgba(34,211,238,0.4)]'
                        : isDisabled
                          ? 'border-slate-800 bg-slate-950/30 opacity-40 cursor-not-allowed'
                          : clickable
                            ? 'border-slate-700/80 bg-slate-900/40 hover:border-cyan-400/70 hover:bg-cyan-400/10 cursor-pointer'
                            : 'border-slate-800/70 bg-slate-950/25 cursor-default'
                }`}
              >
                {isCounter ? (
                  <>
                    <span className="text-[9px] font-black uppercase tracking-wider text-amber-200">
                      ⚡ STEAL
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-black text-white">
                      {counterYear || '?'}
                    </span>
                  </>
                ) : isLocked ? (
                  <>
                    <span className="text-[9px] font-black uppercase tracking-wider text-fuchsia-200">
                      GUESS
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-black text-white">
                      {lockedYear}
                    </span>
                  </>
                ) : isPreview ? (
                  <>
                    <span className="text-[9px] font-black uppercase tracking-wider text-cyan-200">
                      PLACES HERE
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-black text-white">
                      {previewYear || '?'}
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-[10px] font-bold text-slate-500">
                    {gapIdx === 0 ? '◀' : gapIdx === slotsCount - 1 ? '▶' : '+'}
                  </span>
                )}
              </button>

              {/* Chronological Card */}
              {cardAfter && (
                <div className="flex w-32 shrink-0 flex-col justify-between rounded-2xl border border-white/15 bg-gradient-to-b from-[#1e153d] to-[#120d26] p-3 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-lg font-black tracking-tight text-amber-300">
                      {cardAfter.year}
                    </span>
                    {cardAfter.isStarter && (
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[8px] font-bold uppercase text-slate-300">
                        Start
                      </span>
                    )}
                  </div>
                  <div className="mt-2 space-y-0.5">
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
