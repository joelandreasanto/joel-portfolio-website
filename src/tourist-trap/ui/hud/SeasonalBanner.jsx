/* ============================================================================
   TOURIST TRAP — SEASONAL EVENT BANNER (Section 4)
   When a new Seasonal Global Event activates, a prominent banner slides in at
   the top of the board for ~5.5 seconds: the event icon, a bold headline and
   the exact rule change. Dismiss it early with ×. The top bar keeps a small
   chip for the rest of the round.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { activeEvent } from '../../engine/selectors.js';
import { PACE } from '../../config/pacing.js';

const SHOW_MS = PACE.seasonalBannerMs;

export default function SeasonalBanner({ game }) {
  const ev = activeEvent(game);
  const eventSeq = ev ? game.world.activeEvent.seq : 0;
  const [dismissed, setDismissed] = useState(0);

  useEffect(() => {
    if (!eventSeq) return undefined;
    const t = setTimeout(() => setDismissed(eventSeq), SHOW_MS);
    return () => clearTimeout(t);
  }, [eventSeq]);

  if (!ev || dismissed === eventSeq) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-12 z-30 flex justify-center px-2 sm:top-14">
      <div
        key={eventSeq}
        role="status"
        aria-live="polite"
        className="tt-banner-in pointer-events-auto relative w-[min(100%,560px)] overflow-hidden rounded-2xl border border-[#FBBF24]/60 bg-gradient-to-r from-[#2B1F08] via-[#1F1A10] to-[#2B1F08] px-4 py-3 shadow-[0_18px_50px_-12px_rgba(251,191,36,0.55)]"
      >
        <div className="flex items-center gap-3 pr-6">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FBBF24]/15 text-3xl ring-1 ring-[#FBBF24]/40" aria-hidden="true">
            {ev.icon}
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-[#FBBF24]/80">Global event · this round</p>
            <p className="text-lg font-extrabold uppercase leading-tight tracking-[0.08em] text-[#FDE68A] sm:text-xl">{ev.title}</p>
            <p className="mt-0.5 text-sm leading-snug text-[#FEF3C7]">{ev.effect ?? ev.headline}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(eventSeq)}
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg text-lg leading-none text-[#FDE68A]/80 hover:bg-[#FBBF24]/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FBBF24]/70"
          aria-label="Dismiss the event banner"
        >
          ×
        </button>
        <span className="tt-banner-timer absolute bottom-0 left-0 h-0.5 bg-[#FBBF24]/70" style={{ animationDuration: `${SHOW_MS}ms` }} aria-hidden="true" />
      </div>
    </div>
  );
}
