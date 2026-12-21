/* ============================================================================
   WORDY — CROWN JEWEL: SIMULTANEOUS INTERSECTING CROSSWORD WORDLE
   - 3, 4, or 5 varying-length words intersecting on a true Scrabble/crossword grid
   - Shared hard-but-fair attempt pool calibrated to word count & length diversity
   - Submitting a guess evaluates simultaneously on the active word AND all other
     unsolved words of the same length, while locking any confirmed GREEN letters
     straight onto the shared crossword grid to unlock crossing words!
   - Full keyboard support (A–Z, Backspace, Enter, Tab to cycle unsolved words)
   ============================================================================ */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { validateWordyGuess } from '../data/wordLists.js';
import { generateCrosswordPuzzle } from '../engine/crosswordGen.js';
import { computeKeyboardStates, scoreGuess } from '../engine/wordyEngine.js';
import WordyKeyboard from './WordyKeyboard.jsx';

const MINI_MARK_CLS = {
  correct: 'bg-lime-500 text-slate-950 border-lime-400',
  present: 'bg-amber-500 text-slate-950 border-amber-400',
  absent: 'bg-[#1D2521] text-zinc-400 border-zinc-800',
};

export default function CrosswordGame({
  wordCount = 4,
  minLen = 5,
  maxLen = 8,
  onRecordResult,
  onBackToLobby,
}) {
  const [puzzle, setPuzzle] = useState(() =>
    generateCrosswordPuzzle({ wordCount, minLen, maxLen })
  );
  const [selectedWordId, setSelectedWordId] = useState(() => puzzle.words[0]?.id || '');
  const [triesUsed, setTriesUsed] = useState(0);
  const [wordGuesses, setWordGuesses] = useState({}); // { [wordId]: [{ guess, marks }] }
  const [solvedIds, setSolvedIds] = useState({}); // { [wordId]: true }
  const [lockedCells, setLockedCells] = useState({}); // { ["r,c"]: 'A' } (confirmed Greens!)
  const [currentInput, setCurrentInput] = useState('');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState('playing'); // 'playing' | 'won' | 'lost'

  const activeWord = useMemo(
    () => puzzle.words.find((w) => w.id === selectedWordId) || puzzle.words[0],
    [puzzle.words, selectedWordId]
  );

  const solvedCount = Object.keys(solvedIds).length;
  const triesLeft = Math.max(0, puzzle.maxTries - triesUsed);

  // Keyboard colors reflect the currently selected word's exact Wordle history + locked greens!
  const activeKeyStates = useMemo(() => {
    if (!activeWord) return {};
    const rows = wordGuesses[activeWord.id] || [];
    const base = computeKeyboardStates(rows);
    for (const cell of activeWord.cells) {
      const ch = lockedCells[`${cell.r},${cell.c}`];
      if (ch) base[ch] = 'correct';
    }
    return base;
  }, [activeWord, wordGuesses, lockedCells]);

  // Select next unsolved word cleanly
  const selectNextUnsolved = useCallback(
    (nextSolvedMap, afterId = selectedWordId) => {
      const idx = puzzle.words.findIndex((w) => w.id === afterId);
      for (let step = 1; step <= puzzle.words.length; step += 1) {
        const cand = puzzle.words[(idx + step) % puzzle.words.length];
        if (!nextSolvedMap[cand.id]) {
          setSelectedWordId(cand.id);
          setCurrentInput('');
          return;
        }
      }
    },
    [puzzle.words, selectedWordId]
  );

  const handleSelectWord = useCallback(
    (wordId) => {
      if (wordId === selectedWordId) return;
      setSelectedWordId(wordId);
      setCurrentInput('');
      setNotice('');
    },
    [selectedWordId]
  );

  const handleCellClick = useCallback(
    (r, c) => {
      const info = puzzle.cellMap[`${r},${c}`];
      if (!info || info.wordRefs.length === 0) return;
      // If clicking an intersection cell, toggle between its Across and Down words!
      const refIds = info.wordRefs.map((ref) => ref.wordId);
      const curIdx = refIds.indexOf(selectedWordId);
      if (curIdx !== -1 && refIds.length > 1) {
        handleSelectWord(refIds[(curIdx + 1) % refIds.length]);
      } else {
        const firstUnsolved = refIds.find((id) => !solvedIds[id]);
        handleSelectWord(firstUnsolved || refIds[0]);
      }
    },
    [puzzle.cellMap, selectedWordId, solvedIds, handleSelectWord]
  );

  const handleChar = useCallback(
    (ch) => {
      if (status !== 'playing' || !activeWord || solvedIds[activeWord.id]) return;
      setNotice('');
      setCurrentInput((prev) => (prev.length < activeWord.length ? prev + ch : prev));
    },
    [status, activeWord, solvedIds]
  );

  const handleBackspace = useCallback(() => {
    if (status !== 'playing') return;
    setNotice('');
    setCurrentInput((prev) => prev.slice(0, -1));
  }, [status]);

  const handleSubmit = useCallback(() => {
    if (status !== 'playing' || !activeWord) return;
    if (solvedIds[activeWord.id]) {
      selectNextUnsolved(solvedIds);
      return;
    }

    const valid = validateWordyGuess(currentInput, activeWord.length);
    if (!valid.ok) {
      setNotice(valid.reason);
      return;
    }

    const guess = valid.word;
    const nextGuesses = { ...wordGuesses };
    const nextSolved = { ...solvedIds };
    const nextLocked = { ...lockedCells };

    // Evaluate simultaneously on activeWord AND every other unsolved word with the same length!
    const targetsToScore = puzzle.words.filter(
      (w) => !nextSolved[w.id] && w.length === activeWord.length
    );

    let newlySolvedCount = 0;
    let newlyLockedCount = 0;

    for (const w of targetsToScore) {
      const marks = scoreGuess(guess, w.word);
      nextGuesses[w.id] = [...(nextGuesses[w.id] || []), { guess, marks }];

      // Lock any confirmed GREEN letters directly onto the shared Crossword grid!
      for (let i = 0; i < w.cells.length; i += 1) {
        if (marks[i] === 'correct') {
          const k = `${w.cells[i].r},${w.cells[i].c}`;
          if (!nextLocked[k]) {
            nextLocked[k] = w.cells[i].letter;
            newlyLockedCount += 1;
          }
        }
      }

      if (marks.every((m) => m === 'correct')) {
        nextSolved[w.id] = true;
        newlySolvedCount += 1;
      }
    }

    // Bonus: if every cell of ANY crossing word is now locked green, auto-solve it!
    for (const w of puzzle.words) {
      if (!nextSolved[w.id] && w.cells.every((cell) => nextLocked[`${cell.r},${cell.c}`])) {
        nextSolved[w.id] = true;
        newlySolvedCount += 1;
      }
    }

    const nextTriesUsed = triesUsed + 1;
    setWordGuesses(nextGuesses);
    setSolvedIds(nextSolved);
    setLockedCells(nextLocked);
    setTriesUsed(nextTriesUsed);
    setCurrentInput('');

    const allSolved = Object.keys(nextSolved).length >= puzzle.words.length;
    if (allSolved) {
      setStatus('won');
      setNotice('');
      onRecordResult?.(true);
    } else if (nextTriesUsed >= puzzle.maxTries) {
      setStatus('lost');
      setNotice('');
      onRecordResult?.(false);
    } else {
      if (targetsToScore.length > 1) {
        setNotice(
          `Scored across ${targetsToScore.length} words of length ${activeWord.length}${
            newlyLockedCount > 0 ? ` · ${newlyLockedCount} tile${newlyLockedCount > 1 ? 's' : ''} locked!` : ''
          }`
        );
      } else if (newlySolvedCount > 0) {
        setNotice(`Solved ${activeWord.id}! Intersecting letters locked into crossing words.`);
      } else {
        setNotice('');
      }
      if (nextSolved[activeWord.id]) {
        selectNextUnsolved(nextSolved, activeWord.id);
      }
    }
  }, [
    status,
    activeWord,
    solvedIds,
    currentInput,
    wordGuesses,
    lockedCells,
    puzzle.words,
    puzzle.maxTries,
    triesUsed,
    onRecordResult,
    selectNextUnsolved,
  ]);

  // Physical keyboard support (+ Tab to cycle unsolved words!)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        selectNextUnsolved(solvedIds);
      } else if (e.key === 'Enter') {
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
  }, [handleChar, handleBackspace, handleSubmit, selectNextUnsolved, solvedIds]);

  const handleNewCrossword = () => {
    const next = generateCrosswordPuzzle({ wordCount, minLen, maxLen });
    setPuzzle(next);
    setSelectedWordId(next.words[0]?.id || '');
    setTriesUsed(0);
    setWordGuesses({});
    setSolvedIds({});
    setLockedCells({});
    setCurrentInput('');
    setNotice('');
    setStatus('playing');
  };

  // Map active word's cells for live typing preview on the crossword board
  const activeCellIndexMap = useMemo(() => {
    const m = {};
    if (!activeWord) return m;
    for (const cell of activeWord.cells) {
      m[`${cell.r},${cell.c}`] = cell.idx;
    }
    return m;
  }, [activeWord]);

  // Compute responsive tile pixel size based on grid dimensions
  const maxDim = Math.max(puzzle.rows, puzzle.cols);
  const cellDim = maxDim >= 13 ? 32 : maxDim >= 10 ? 38 : 44;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-4">
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-900/70 bg-[#111815]/90 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-lime-400/40 bg-lime-500/15 px-3 py-1 font-bold text-lime-200">
            Crossword · {puzzle.words.length} Words ({minLen}–{maxLen} letters)
          </span>
          <span
            className={`rounded-full border px-3 py-1 font-mono font-bold ${
              triesLeft <= 2 && status === 'playing'
                ? 'border-rose-400/60 bg-rose-500/15 text-rose-200'
                : 'border-amber-400/35 bg-amber-500/10 text-amber-200'
            }`}
          >
            Tries left: {triesLeft} / {puzzle.maxTries}
          </span>
          <span className="rounded-full border border-emerald-800/80 bg-[#16201C] px-3 py-1 font-mono text-emerald-200">
            Solved: {solvedCount} / {puzzle.words.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNewCrossword}
            className="rounded-lg border border-lime-400/40 bg-lime-500/10 px-3 py-1.5 font-semibold text-lime-200 transition hover:bg-lime-500/20"
          >
            ↻ New Crossword
          </button>
          <button
            type="button"
            onClick={onBackToLobby}
            className="rounded-lg border border-emerald-900 bg-[#16201C] px-3 py-1.5 font-medium text-emerald-200/80 transition hover:text-white"
          >
            Settings
          </button>
        </div>
      </div>

      {/* Win / Loss / Feedback Notice */}
      <div className="mt-2.5 min-h-[34px] text-center">
        {notice && status === 'playing' && (
          <span className="inline-block rounded-lg border border-amber-400/40 bg-amber-500/12 px-3.5 py-1 text-xs font-semibold text-amber-200">
            {notice}
          </span>
        )}
        {status === 'won' && (
          <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-xl border border-lime-400/60 bg-lime-500/15 px-4 py-2 text-sm font-semibold text-lime-200">
            <span>
              Crossword conquered in {triesUsed}/{puzzle.maxTries} tries!
            </span>
            <button
              type="button"
              onClick={handleNewCrossword}
              className="rounded-lg bg-lime-400 px-3.5 py-1 text-xs font-bold text-slate-950 hover:bg-lime-300"
            >
              Play Next Crossword →
            </button>
          </div>
        )}
        {status === 'lost' && (
          <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-200">
            <span>
              Out of tries ({solvedCount}/{puzzle.words.length} solved) — missed words revealed in amber below.
            </span>
            <button
              type="button"
              onClick={handleNewCrossword}
              className="rounded-lg bg-amber-400 px-3.5 py-1 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              Try Fresh Crossword →
            </button>
          </div>
        )}
      </div>

      {/* Main Split: Intersecting Crossword Canvas + Per-Word History Panel */}
      <div className="mt-3 grid flex-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
        {/* Left: Live Intersecting Scrabble/Crossword Board */}
        <div className="flex flex-col items-center justify-between rounded-2xl border border-emerald-900/70 bg-[#101714]/90 p-4 shadow-xl">
          <div className="mb-2 flex w-full items-center justify-between text-xs text-emerald-200/70">
            <span>
              Active:{' '}
              <strong className="font-mono text-lime-300">
                {activeWord.id} ({activeWord.length} letters · {activeWord.dir === 'A' ? 'Across →' : 'Down ↓'})
              </strong>
            </span>
            <span className="hidden text-[11px] text-emerald-300/50 sm:inline">
              Click any word or press Tab to switch
            </span>
          </div>

          <div className="my-auto overflow-x-auto py-2">
            <div
              className="mx-auto grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${puzzle.cols}, ${cellDim}px)`,
                gridTemplateRows: `repeat(${puzzle.rows}, ${cellDim}px)`,
              }}
            >
              {Array.from({ length: puzzle.rows }).map((_, r) =>
                Array.from({ length: puzzle.cols }).map((__, c) => {
                  const k = `${r},${c}`;
                  const info = puzzle.cellMap[k];
                  if (!info) {
                    return <div key={k} className="pointer-events-none" />;
                  }

                  const isIntersection = info.wordRefs.length > 1;
                  const activeIdx = activeCellIndexMap[k];
                  const isInActive = activeIdx !== undefined;
                  const isAnySolved = info.wordRefs.some((ref) => solvedIds[ref.wordId]);
                  const lockedLetter = lockedCells[k];
                  const typedChar =
                    isInActive && status === 'playing' && !solvedIds[activeWord.id]
                      ? currentInput[activeIdx] || ''
                      : '';
                  const isCursor =
                    isInActive &&
                    status === 'playing' &&
                    !solvedIds[activeWord.id] &&
                    activeIdx === currentInput.length;

                  const revealedOnLoss = status === 'lost' && !lockedLetter ? info.letter : '';
                  const displayChar = typedChar || lockedLetter || revealedOnLoss;
                  const isGhostedLock = !typedChar && Boolean(lockedLetter);

                  let cellCls = 'border-emerald-900/80 bg-[#17211C] text-emerald-100';
                  if (isAnySolved || lockedLetter) {
                    cellCls = 'border-lime-400/80 bg-lime-500/85 text-slate-950 font-extrabold';
                  }
                  if (revealedOnLoss) {
                    cellCls = 'border-amber-400/75 bg-amber-500/25 text-amber-200 font-bold';
                  }
                  if (isInActive) {
                    cellCls =
                      isAnySolved || lockedLetter
                        ? 'border-lime-200 bg-lime-400 text-slate-950 font-extrabold ring-2 ring-lime-300/60'
                        : 'border-lime-400 bg-[#1E2E26] text-white ring-1 ring-lime-400/45';
                  }
                  if (isCursor) {
                    cellCls = 'border-amber-300 bg-[#25382E] text-white ring-2 ring-amber-300/70';
                  }

                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleCellClick(r, c)}
                      className={`relative flex select-none items-center justify-center rounded-lg border-2 font-mono text-base font-bold uppercase transition ${cellCls}`}
                    >
                      {info.startNumber && (
                        <span
                          className={`pointer-events-none absolute left-0.5 top-0.5 text-[9px] font-bold leading-none ${
                            isAnySolved || lockedLetter ? 'text-slate-950/75' : 'text-lime-300/85'
                          }`}
                        >
                          {info.startNumber}
                        </span>
                      )}
                      {isIntersection && (
                        <span
                          title="Intersection square"
                          className={`pointer-events-none absolute bottom-0.5 right-0.5 h-1.5 w-1.5 rounded-full ${
                            isAnySolved || lockedLetter ? 'bg-slate-950/50' : 'bg-amber-400/85'
                          }`}
                        />
                      )}
                      <span className={isGhostedLock && isInActive && !isAnySolved ? 'opacity-85' : ''}>
                        {displayChar}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] text-emerald-200/60">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-amber-400" /> Intersection cell
            </span>
            <span>·</span>
            <span>Confirmed greens auto-lock across crossing words</span>
          </div>
        </div>

        {/* Right: Simultaneous Word Cards & Wordle Row Histories */}
        <div className="flex flex-col gap-2.5 overflow-y-auto rounded-2xl border border-emerald-900/70 bg-[#101714]/90 p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-emerald-300/75">
            <span>Words in Crossword</span>
            <span className="font-normal normal-case text-emerald-300/55">
              Same-length words score together
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {puzzle.words.map((w) => {
              const isSelected = w.id === activeWord.id;
              const isSolved = Boolean(solvedIds[w.id]);
              const rows = wordGuesses[w.id] || [];
              const knownPattern = w.cells
                .map((cell) => lockedCells[`${cell.r},${cell.c}`] || '·')
                .join('');

              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleSelectWord(w.id)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    isSolved
                      ? 'border-lime-400/50 bg-lime-500/10'
                      : isSelected
                        ? 'border-lime-400 bg-[#192820] shadow-[0_0_20px_rgba(132,204,22,0.12)]'
                        : 'border-emerald-900/80 bg-[#141D19] hover:border-emerald-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-emerald-950 px-1.5 py-0.5 font-mono font-bold text-lime-300">
                        {w.id}
                      </span>
                      <span className="font-medium text-emerald-100">
                        {w.dir === 'A' ? 'Across' : 'Down'} · {w.length} letters
                      </span>
                    </div>
                    {isSolved ? (
                      <span className="font-mono text-[11px] font-bold text-lime-300">
                        ✓ {w.word}
                      </span>
                    ) : status === 'lost' ? (
                      <span className="font-mono text-[11px] font-bold text-amber-300">
                        {w.word}
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] tracking-widest text-emerald-300/75">
                        {knownPattern}
                      </span>
                    )}
                  </div>

                  {/* Mini Wordle rows for this word */}
                  {rows.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {rows.slice(-4).map((r, rIdx) => (
                        <div key={rIdx} className="flex gap-1">
                          {r.guess.split('').map((ch, cIdx) => (
                            <span
                              key={cIdx}
                              className={`flex h-6 w-6 items-center justify-center rounded border font-mono text-xs font-bold ${MINI_MARK_CLS[r.marks[cIdx]]}`}
                            >
                              {ch}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Keyboard */}
      <div className="mt-4">
        <WordyKeyboard
          keyStates={activeKeyStates}
          onChar={handleChar}
          onBackspace={handleBackspace}
          onEnter={handleSubmit}
          disabled={status !== 'playing'}
        />
      </div>
    </div>
  );
}
