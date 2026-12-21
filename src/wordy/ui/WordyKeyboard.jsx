/* ============================================================================
   WORDY — INTERACTIVE ON-SCREEN QWERTY KEYBOARD
   ============================================================================ */

import React from 'react';

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

const KEY_STYLES = {
  correct: 'border-lime-400/70 bg-lime-600 text-slate-950 font-bold shadow-[0_0_12px_rgba(132,204,22,0.3)]',
  present: 'border-amber-400/70 bg-amber-500 text-slate-950 font-bold',
  absent: 'border-zinc-800 bg-zinc-900/90 text-zinc-500',
  idle: 'border-emerald-900/70 bg-[#18211C] text-emerald-50 hover:border-lime-400/50 hover:bg-[#202D26]',
};

export default function WordyKeyboard({ keyStates = {}, onChar, onBackspace, onEnter, disabled = false }) {
  return (
    <div className="mx-auto w-full max-w-xl select-none space-y-1.5">
      {ROWS.map((row, rIdx) => (
        <div key={rIdx} className="flex justify-center gap-1 sm:gap-1.5">
          {row.map((key) => {
            const isAction = key === 'ENTER' || key === 'BACK';
            const state = !isAction ? keyStates[key] || 'idle' : 'idle';
            const cls = isAction
              ? 'border-lime-500/35 bg-[#1B2620] px-2.5 text-[11px] font-bold tracking-wide text-lime-200 hover:border-lime-400/70 hover:bg-[#23322A] sm:px-3.5'
              : `${KEY_STYLES[state]} min-w-[28px] flex-1 sm:min-w-[36px]`;

            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (key === 'ENTER') onEnter?.();
                  else if (key === 'BACK') onBackspace?.();
                  else onChar?.(key);
                }}
                className={`flex h-11 items-center justify-center rounded-lg border text-sm font-semibold transition active:scale-95 disabled:opacity-50 sm:h-12 ${cls}`}
              >
                {key === 'BACK' ? '⌫' : key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
