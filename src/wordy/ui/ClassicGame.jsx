/* ============================================================================
   WORDY — CLASSIC MODE (5 TO 8 LETTERS, STATISTICALLY CALIBRATED TRIES)
   ============================================================================ */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { pickRandomWord, validateWordyGuess } from '../data/wordLists.js';
import {
  LENGTH_PROFILES,
  computeKeyboardStates,
  getClassicTryBudget,
  scoreGuess,
  validateStrictMode,
} from '../engine/wordyEngine.js';
import WordyKeyboard from './WordyKeyboard.jsx';

const TILE_MARK_CLS = {
  correct: 'border-lime-400 bg-lime-500 text-slate-950 shadow-[0_0_16px_rgba(132,204,22,0.28)]',
  present: 'border-amber-400 bg-amber-500 text-slate-950',
  absent: 'border-zinc-800 bg-[#1B211E] text-zinc-400',
};

export default function ClassicGame({ length = 5, strictMode = false, onRecordResult, onBackToLobby }) {
  const maxTries = getClassicTryBudget(length);
  const profile = LENGTH_PROFILES[length] || LENGTH_PROFILES[5];

  const [target, setTarget] = useState(() => pickRandomWord(length));
  const [rows, setRows] = useState([]); // { guess, marks }
  const [current, setCurrent] = useState('');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState('playing'); // 'playing' | 'won' | 'lost'

  const keyStates = useMemo(() => computeKeyboardStates(rows), [rows]);

  const showNotice = useCallback((msg) => {
    setNotice(msg);
  }, []);

  const handleChar = useCallback(
    (ch) => {
      if (status !== 'playing') return;
      setNotice('');
      setCurrent((prev) => (prev.length < length ? prev + ch : prev));
    },
    [status, length]
  );

  const handleBackspace = useCallback(() => {
    if (status !== 'playing') return;
    setNotice('');
    setCurrent((prev) => prev.slice(0, -1));
  }, [status]);

  const handleSubmit = useCallback(() => {
    if (status !== 'playing') return;
    const valid = validateWordyGuess(current, length);
    if (!valid.ok) {
      showNotice(valid.reason);
      return;
    }
    if (strictMode) {
      const strictCheck = validateStrictMode(valid.word, rows);
      if (!strictCheck.ok) {
        showNotice(strictCheck.reason);
        return;
      }
    }

    const marks = scoreGuess(valid.word, target);
    const nextRows = [...rows, { guess: valid.word, marks }];
    setRows(nextRows);
    setCurrent('');
    setNotice('');

    const isWin = marks.every((m) => m === 'correct');
    if (isWin) {
      setStatus('won');
      onRecordResult?.(true);
    } else if (nextRows.length >= maxTries) {
      setStatus('lost');
      onRecordResult?.(false);
    }
  }, [status, current, length, strictMode, rows, target, maxTries, showNotice, onRecordResult]);

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleChar(e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleChar, handleBackspace, handleSubmit]);

  const handleNextWord = () => {
    const exclude = new Set([target]);
    setTarget(pickRandomWord(length, exclude));
    setRows([]);
    setCurrent('');
    setNotice('');
    setStatus('playing');
  };

  const triesLeft = Math.max(0, maxTries - rows.length);
  const tileSizeCls =
    length >= 8
      ? 'h-10 w-10 text-lg sm:h-12 sm:w-12 sm:text-xl'
      : length === 7
        ? 'h-11 w-11 text-lg sm:h-13 sm:w-13 sm:text-xl'
        : 'h-12 w-12 text-xl sm:h-14 sm:w-14 sm:text-2xl';

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-between px-4 py-5">
      {/* Top Info Pill */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        <span className="rounded-full border border-lime-400/35 bg-lime-500/10 px-3 py-1 font-semibold text-lime-200">
          {profile.label} · {profile.difficulty}
        </span>
        <span className="rounded-full border border-emerald-800/70 bg-[#141C18] px-3 py-1 font-mono text-emerald-100">
          Tries left: {triesLeft} / {maxTries}
        </span>
        {strictMode && (
          <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 font-semibold text-amber-200">
            Strict Mode
          </span>
        )}
      </div>

      {/* Notice / Result Banner */}
      <div className="mt-3 min-h-[36px] w-full max-w-md text-center">
        {notice && (
          <div className="inline-block rounded-lg border border-amber-400/45 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-200">
            {notice}
          </div>
        )}
        {status === 'won' && (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-lime-400/50 bg-lime-500/15 px-4 py-2.5 text-sm font-semibold text-lime-200">
            <span>
              Solved <strong className="font-mono tracking-widest text-white">{target}</strong> in{' '}
              {rows.length}/{maxTries}!
            </span>
            <button
              type="button"
              onClick={handleNextWord}
              className="rounded-lg bg-lime-400 px-3.5 py-1 text-xs font-bold text-slate-950 transition hover:bg-lime-300"
            >
              Next Word →
            </button>
          </div>
        )}
        {status === 'lost' && (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-rose-500/45 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-200">
            <span>
              Out of tries — word was{' '}
              <strong className="font-mono tracking-widest text-white">{target}</strong>
            </span>
            <button
              type="button"
              onClick={handleNextWord}
              className="rounded-lg bg-amber-400 px-3.5 py-1 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
            >
              Try Another →
            </button>
          </div>
        )}
      </div>

      {/* Classic Wordle Tile Matrix */}
      <div className="my-5 flex flex-col gap-1.5 sm:gap-2">
        {Array.from({ length: maxTries }).map((_, rIdx) => {
          const submitted = rows[rIdx];
          const isActiveRow = !submitted && rIdx === rows.length && status === 'playing';
          return (
            <div key={rIdx} className="flex justify-center gap-1.5 sm:gap-2">
              {Array.from({ length }).map((__, cIdx) => {
                const ch = submitted ? submitted.guess[cIdx] : isActiveRow ? current[cIdx] || '' : '';
                const mark = submitted ? submitted.marks[cIdx] : null;
                const cls = mark
                  ? TILE_MARK_CLS[mark]
                  : isActiveRow && ch
                    ? 'border-lime-400/70 bg-[#1A261F] text-white'
                    : isActiveRow
                      ? 'border-emerald-800/90 bg-[#121A16] text-white'
                      : 'border-emerald-950/90 bg-[#101613] text-zinc-600';

                return (
                  <div
                    key={cIdx}
                    className={`flex select-none items-center justify-center rounded-xl border-2 font-mono font-bold uppercase transition-all duration-200 ${tileSizeCls} ${cls}`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Keyboard + Bottom Switch */}
      <div className="w-full space-y-3">
        <WordyKeyboard
          keyStates={keyStates}
          onChar={handleChar}
          onBackspace={handleBackspace}
          onEnter={handleSubmit}
          disabled={status !== 'playing'}
        />
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onBackToLobby}
            className="text-xs text-emerald-300/65 underline-offset-4 transition hover:text-lime-300 hover:underline"
          >
            Change word length or switch to Crossword Mode
          </button>
        </div>
      </div>
    </div>
  );
}
