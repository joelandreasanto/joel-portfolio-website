/* ============================================================================
   WORDY — MAIN ENTRY COMPONENT (`#wordy`)
   Emerald-lime & golden-amber word puzzle studio:
   - Classic Mode (5–8 letters with statistically calibrated tight try budgets)
   - Crossword Mode (3–5 intersecting varying-length words solved simultaneously)
   ============================================================================ */

import React, { useCallback, useEffect, useState } from 'react';
import { SUPPORTED_LENGTHS } from './data/wordLists.js';
import { LENGTH_PROFILES } from './engine/wordyEngine.js';
import ClassicGame from './ui/ClassicGame.jsx';
import CrosswordGame from './ui/CrosswordGame.jsx';
import { WordyMonogram } from './ui/WordyLogo.jsx';

const STATS_KEY = 'wordy:stats:v1';

function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { played: 0, won: 0, streak: 0, bestStreak: 0 };
    const parsed = JSON.parse(raw);
    return {
      played: Number(parsed.played) || 0,
      won: Number(parsed.won) || 0,
      streak: Number(parsed.streak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
    };
  } catch {
    return { played: 0, won: 0, streak: 0, bestStreak: 0 };
  }
}

export default function Wordy() {
  const [stats, setStats] = useState(loadStats);
  const [activeSession, setActiveSession] = useState(null); // null | { mode: 'classic'|'crossword', ... }

  // Lobby config state
  const [classicLen, setClassicLen] = useState(5);
  const [strictMode, setStrictMode] = useState(false);

  const [cwCount, setCwCount] = useState(4);
  const [cwMinLen, setCwMinLen] = useState(5);
  const [cwMaxLen, setCwMaxLen] = useState(7);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Wordy · Joel Santo';
    return () => {
      document.title = prev;
    };
  }, []);

  const recordResult = useCallback((didWin) => {
    setStats((prev) => {
      const nextStreak = didWin ? prev.streak + 1 : 0;
      const next = {
        played: prev.played + 1,
        won: prev.won + (didWin ? 1 : 0),
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
      };
      try {
        localStorage.setItem(STATS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const winRate = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
  const estDistinct = Math.min(cwCount, cwMaxLen - cwMinLen + 1);
  const estBase = cwCount === 3 ? 6 : cwCount === 4 ? 7 : 8;
  const estMaxTries = estBase + (estDistinct - 1) * 2 + (cwMinLen >= 7 ? 1 : 0);

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(circle_at_top,#16261B_0%,#0B100D_62%)] text-emerald-50">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-emerald-950/90 bg-[#0B100D]/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          {activeSession ? (
            <button
              type="button"
              onClick={() => setActiveSession(null)}
              className="rounded-lg border border-emerald-900 bg-[#141D18] px-3 py-1.5 text-xs font-medium text-emerald-200 transition hover:border-lime-400/50 hover:text-white"
            >
              ← Modes
            </button>
          ) : (
            <a
              href="#games"
              className="rounded-lg border border-emerald-900 bg-[#141D18] px-3 py-1.5 text-xs font-medium text-emerald-200 transition hover:border-lime-400/50 hover:text-white"
            >
              ← Games Hub
            </a>
          )}
          <div className="flex items-center gap-2">
            <WordyMonogram size={28} />
            <span className="text-base font-extrabold tracking-tight text-white">Wordy</span>
          </div>
        </div>

        {/* Compact Career Stats */}
        <div className="flex items-center gap-3 font-mono text-[11px] text-emerald-200/75">
          <span>
            Played <strong className="text-white">{stats.played}</strong>
          </span>
          <span>
            Win <strong className="text-lime-300">{winRate}%</strong>
          </span>
          <span>
            Streak <strong className="text-amber-300">{stats.streak}</strong>
          </span>
        </div>
      </header>

      {/* Active Game or Mode Selector Lobby */}
      {activeSession?.mode === 'classic' ? (
        <ClassicGame
          length={activeSession.length}
          strictMode={activeSession.strictMode}
          onRecordResult={recordResult}
          onBackToLobby={() => setActiveSession(null)}
        />
      ) : activeSession?.mode === 'crossword' ? (
        <CrosswordGame
          wordCount={activeSession.wordCount}
          minLen={activeSession.minLen}
          maxLen={activeSession.maxLen}
          onRecordResult={recordResult}
          onBackToLobby={() => setActiveSession(null)}
        />
      ) : (
        <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 sm:py-12">
          {/* Hero */}
          <div className="text-center">
            <div className="mx-auto inline-flex rounded-2xl border border-lime-400/35 bg-[#121D16] p-3 shadow-[0_0_40px_rgba(132,204,22,0.16)]">
              <WordyMonogram size={48} />
            </div>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Wordy
            </h1>
            <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-emerald-200/75">
              Tight, thinking-first word deduction. Play classic single words from 5 to 8 letters
              with calibrated try limits, or tackle simultaneous intersecting Crosswords.
            </p>
          </div>

          <div className="mt-9 grid gap-6 md:grid-cols-2">
            {/* CROWN JEWEL: CROSSWORD WORDY */}
            <section className="flex flex-col justify-between rounded-2xl border border-lime-400/45 bg-gradient-to-b from-[#16251C] to-[#101814] p-6 shadow-[0_20px_55px_rgba(0,0,0,0.45)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-lime-400/45 bg-lime-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime-200">
                    Crown Jewel · Multi-Word
                  </span>
                  <span className="font-mono text-xs text-amber-300">
                    ~{estBase}–{estMaxTries} tries
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-bold text-white">Crossword Wordy</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-200/75">
                  Multiple words of random lengths arranged like a real Scrabble crossword. Solve
                  all of them simultaneously under one tight try budget — confirmed green tiles
                  lock across intersecting words!
                </p>

                {/* Word Count Selector */}
                <div className="mt-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/70">
                    Intersecting Words
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {[
                      { n: 3, label: '3 Words' },
                      { n: 4, label: '4 Words' },
                      { n: 5, label: '5 Words' },
                    ].map((opt) => (
                      <button
                        key={opt.n}
                        type="button"
                        onClick={() => setCwCount(opt.n)}
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          cwCount === opt.n
                            ? 'border-lime-400 bg-lime-500/20 text-lime-200'
                            : 'border-emerald-900 bg-[#0E1511] text-emerald-300/70 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Word Length Range Selector */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/70">
                      Min Length
                    </p>
                    <div className="mt-1.5 grid grid-cols-4 gap-1">
                      {SUPPORTED_LENGTHS.map((len) => (
                        <button
                          key={`min-${len}`}
                          type="button"
                          onClick={() => {
                            setCwMinLen(len);
                            if (len > cwMaxLen) setCwMaxLen(len);
                          }}
                          className={`rounded-lg border py-1.5 font-mono text-xs font-bold transition ${
                            cwMinLen === len
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-emerald-900 bg-[#0E1511] text-emerald-300/70 hover:text-white'
                          }`}
                        >
                          {len}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/70">
                      Max Length
                    </p>
                    <div className="mt-1.5 grid grid-cols-4 gap-1">
                      {SUPPORTED_LENGTHS.map((len) => (
                        <button
                          key={`max-${len}`}
                          type="button"
                          onClick={() => {
                            setCwMaxLen(len);
                            if (len < cwMinLen) setCwMinLen(len);
                          }}
                          className={`rounded-lg border py-1.5 font-mono text-xs font-bold transition ${
                            cwMaxLen === len
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-emerald-900 bg-[#0E1511] text-emerald-300/70 hover:text-white'
                          }`}
                        >
                          {len}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setActiveSession({
                    mode: 'crossword',
                    wordCount: cwCount,
                    minLen: cwMinLen,
                    maxLen: cwMaxLen,
                  })
                }
                className="mt-6 w-full rounded-xl bg-lime-400 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-lime-500/20 transition hover:bg-lime-300"
              >
                Start {cwCount}-Word Crossword ({cwMinLen}–{cwMaxLen} Letters)
              </button>
            </section>

            {/* CLASSIC VARYING-LENGTH MODE */}
            <section className="flex flex-col justify-between rounded-2xl border border-emerald-900/80 bg-[#111915]/90 p-6 shadow-xl">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    Single Word · 5–8 Letters
                  </span>
                  <span className="font-mono text-xs text-lime-300">
                    {LENGTH_PROFILES[classicLen].tries} tries
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-bold text-white">Classic Wordy</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-200/75">
                  Calibrated harder than standard 6-try Wordle so every guess demands real thought.
                </p>

                {/* Length Picker with Statistical Rationale */}
                <div className="mt-5 grid grid-cols-2 gap-2">
                  {SUPPORTED_LENGTHS.map((len) => {
                    const prof = LENGTH_PROFILES[len];
                    const selected = classicLen === len;
                    return (
                      <button
                        key={len}
                        type="button"
                        onClick={() => setClassicLen(len)}
                        className={`rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-lime-400 bg-lime-500/15'
                            : 'border-emerald-900/90 bg-[#0E1511] hover:border-emerald-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{prof.label}</span>
                          <span className="font-mono text-[11px] font-bold text-amber-300">
                            {prof.tries} tries
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] text-emerald-200/65">
                          {prof.difficulty}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 rounded-xl border border-emerald-900/70 bg-[#0D1410] px-3 py-2 text-[11px] leading-relaxed text-emerald-200/75">
                  {LENGTH_PROFILES[classicLen].rationale}
                </p>

                {/* Optional Strict Mode */}
                <button
                  type="button"
                  onClick={() => setStrictMode((v) => !v)}
                  className={`mt-3 flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    strictMode
                      ? 'border-amber-400/65 bg-amber-500/15 text-amber-200'
                      : 'border-emerald-900 bg-[#0E1511] text-emerald-300/70 hover:text-white'
                  }`}
                >
                  <span>Strict Mode (must reuse revealed clues)</span>
                  <span className="font-mono text-[11px]">{strictMode ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  setActiveSession({
                    mode: 'classic',
                    length: classicLen,
                    strictMode,
                  })
                }
                className="mt-6 w-full rounded-xl border border-lime-400/70 bg-lime-500/20 py-3 text-sm font-extrabold text-lime-200 transition hover:bg-lime-500/30"
              >
                Play {classicLen}-Letter Classic ({LENGTH_PROFILES[classicLen].tries} Tries)
              </button>
            </section>
          </div>
        </main>
      )}
    </div>
  );
}
