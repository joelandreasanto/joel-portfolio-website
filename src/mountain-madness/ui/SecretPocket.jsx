/* ============================================================================
   MOUNTAIN MADNESS — DISCREET MULTI-CARD SECRET POCKET
   Holds up to 4 pocketable special cards (Double ×2, Give-Minus, Pitons Shield,
   plus future special cards!). Includes a poker-face Hide/Peek toggle so friends
   in local pass-and-play cannot spot your secret combos.
   ============================================================================ */

import React, { useState } from 'react';
import { MAX_POCKET_SIZE } from '../engine/mountainEngine.js';

export default function SecretPocket({
  player,
  canPlayPocket,
  isLocalPassAndPlay = false,
  onPlayPocketCard,
}) {
  const [revealed, setRevealed] = useState(!isLocalPassAndPlay);
  const cards = player?.pocket || [];

  return (
    <div className="rounded-2xl border border-amber-400/25 bg-[#121926]/90 p-3.5 shadow-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200/90">
            🤫 Secret Pocket ({cards.length}/{MAX_POCKET_SIZE})
          </p>
          <p className="text-[10px] text-slate-400">
            Combine ×2 + Give-Minus, or ×2 + your next draw!
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRevealed((v) => !v)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-amber-400/60 hover:text-amber-200"
        >
          {revealed ? 'Hide' : 'Peek'}
        </button>
      </div>

      {!revealed ? (
        <div className="mt-3 rounded-xl border border-dashed border-slate-700 bg-slate-950/60 py-3 text-center text-xs text-slate-400">
          {cards.length === 0
            ? 'Pocket empty (hidden from rivals)'
            : `${cards.length} hidden special card${cards.length > 1 ? 's' : ''} tucked safely`}
        </div>
      ) : cards.length === 0 ? (
        <div className="mt-3 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 py-3 text-center text-[11px] text-slate-500">
          Draw Double ×2, Give-Minus, or Shield to tuck cards here secretly.
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {cards.map((card) => (
            <button
              key={card.uid}
              type="button"
              disabled={!canPlayPocket}
              onClick={() => onPlayPocketCard?.(card.uid)}
              className="flex flex-col items-start rounded-xl border p-2.5 text-left transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55"
              style={{
                borderColor: `${card.accent}66`,
                backgroundColor: `${card.accent}14`,
              }}
            >
              <span className="text-xs font-extrabold text-white">{card.title}</span>
              <span className="mt-0.5 text-[10px] leading-snug text-slate-300">
                {card.kind === 'double'
                  ? 'Arm ×2 now'
                  : card.kind === 'give_minus'
                    ? 'Pass to next in line'
                    : 'Equip shield'}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
