/* ============================================================================
   MOUNTAIN MADNESS — INTERACTIVE PHYSICAL SHRINKING DECK STACK (RIGHT SIDE)
   - Physically shrinks layer-by-layer as cards are drawn from the stack!
   - Click / pull the top card to flip & draw; auto-reshuffles when depleted!
   - Handles discreet pocketable card choices (Play Now vs Tuck Secretly)
     and target selection for Mandatory Switch & Give-Minus cards.
   ============================================================================ */

import React from 'react';

export default function DeckStack({
  deckCount,
  discardCount,
  reshuffleCount,
  phase,
  activeCard,
  canAct,
  currentPlayer,
  onDraw,
}) {
  // Visual thickness of the card staple (1 to 10 visible stacked layers!)
  const layers = Math.max(1, Math.min(10, Math.ceil(deckCount / 4.5)));
  const canPull = canAct && phase === 'draw';

  return (
    <div className="flex flex-col items-center rounded-2xl border border-sky-400/25 bg-[#121926]/90 p-4 shadow-xl">
      <div className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-sky-200/80">
        <span>Card Stack</span>
        <span className="font-mono text-amber-300">
          {deckCount} left {reshuffleCount > 0 ? `· ↻${reshuffleCount}` : ''}
        </span>
      </div>

      {/* Physical Shrinking Stacked Deck Visual */}
      <div className="relative my-5 flex h-40 w-32 items-center justify-center">
        {Array.from({ length: layers }).map((_, idx) => {
          const isTop = idx === layers - 1;
          const offset = (layers - 1 - idx) * 3;
          return (
            <button
              key={idx}
              type="button"
              disabled={!isTop || !canPull}
              onClick={isTop && canPull ? onDraw : undefined}
              style={{
                transform: `translate(${offset * 0.55}px, ${offset}px)`,
                zIndex: idx + 1,
              }}
              className={`absolute inset-0 flex flex-col items-center justify-between rounded-2xl border-2 p-3 text-center transition-all duration-200 ${
                isTop
                  ? canPull
                    ? 'cursor-pointer border-sky-300/80 bg-gradient-to-br from-[#1f2e47] via-[#1a2438] to-[#2c1f35] shadow-[0_14px_30px_rgba(56,189,248,0.28)] hover:-translate-y-2 hover:border-amber-300 active:scale-95'
                    : 'cursor-default border-slate-700 bg-gradient-to-br from-[#192233] to-[#131926] opacity-75'
                  : 'pointer-events-none border-slate-700/80 bg-[#172030]'
              }`}
            >
              {isTop && (
                <>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-sky-300/80">
                    Mountain
                  </span>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-2xl">
                    {currentPlayer?.doubleArmed ? '✨' : '⛰️'}
                  </div>
                  <span className="text-[11px] font-extrabold text-amber-200">
                    {canPull
                      ? currentPlayer?.doubleArmed
                        ? 'Pull (×2 Ready!)'
                        : 'Draw Card'
                      : deckCount === 0
                        ? 'Auto-Shuffle'
                        : 'Waiting...'}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>

      <div className="w-full text-center text-[11px] text-slate-400">
        Discard pile: <span className="font-mono text-slate-300">{discardCount}</span> · Auto-reshuffles at 0
      </div>

      {activeCard && (phase === 'card_reveal' || phase === 'card_choice' || phase === 'choose_target') && (
        <div className="mt-3 w-full rounded-xl border border-sky-400/35 bg-sky-500/10 px-3 py-2 text-center text-[11px] font-semibold text-sky-200">
          Card flipped on board: <strong className="text-white">{activeCard.title}</strong>
        </div>
      )}
    </div>
  );
}
