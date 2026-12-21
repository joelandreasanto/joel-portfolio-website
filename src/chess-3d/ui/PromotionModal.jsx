/* ============================================================================
   3D CHESS — PAWN PROMOTION MODAL (PALACE STAUNTON SVG ICONS)
   ============================================================================ */

import React from 'react';
import ChessPieceSvg from './ChessPieceSvg.jsx';

const PROMO_OPTIONS = [
  { type: 'q', label: 'Queen' },
  { type: 'r', label: 'Rook' },
  { type: 'b', label: 'Bishop' },
  { type: 'n', label: 'Knight' },
];

export default function PromotionModal({ color = 'w', onSelect, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Promote pawn"
    >
      <div className="w-full max-w-sm rounded-2xl border border-amber-400/35 bg-slate-900 p-5 shadow-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300/90">
          Pawn Promotion
        </p>
        <h3 className="mt-1 font-serif text-lg font-bold text-slate-100">
          Choose your promoted statue
        </h3>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {PROMO_OPTIONS.map((opt) => (
            <button
              key={opt.type}
              type="button"
              onClick={() => onSelect(opt.type)}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/70 px-4 py-4 text-slate-100 transition hover:border-amber-400/70 hover:bg-slate-800"
            >
              <span className="h-12 w-12">
                <ChessPieceSvg type={opt.type} color={color} />
              </span>
              <span className="text-sm font-medium text-slate-200">{opt.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="mt-4 w-full rounded-lg border border-slate-700 py-2 text-xs font-medium text-slate-400 transition hover:border-slate-500 hover:text-slate-200"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
