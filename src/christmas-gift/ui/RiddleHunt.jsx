/* ============================================================================
   CHRISTMAS GIFT — ACT 1: MINI SCHNITZELJAGD (3 PERSONAL MEMORY RIDDLES)
   - Q1 & Q2: 4-option memory choices
   - Q3: Case-insensitive typed answer
   - Verifies answers via SHA-256 and decrypts the AES-256-GCM Christmas card
     once all 3 stars are lit!
   ============================================================================ */

import React, { useMemo, useState } from 'react';
import {
  GIFT_RIDDLES,
  decryptGiftMessage,
  normalizeAnswer,
  verifyRiddleAnswer,
} from '../giftVault.js';
import { giftAudio } from '../giftAudio.js';

export default function RiddleHunt({ onComplete, onBackToHub }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState('');
  const [checking, setChecking] = useState(false);
  const [solvedFlash, setSolvedFlash] = useState(false);

  // Subtle twinkling snow/starfield backdrop seeds
  const stars = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        left: `${((i * 37 + 11) % 97) + 1}%`,
        top: `${((i * 53 + 7) % 94) + 2}%`,
        size: i % 5 === 0 ? 3 : i % 2 === 0 ? 2 : 1.5,
        opacity: 0.25 + ((i * 19) % 60) / 100,
      })),
    []
  );

  const current = GIFT_RIDDLES[step];

  const handleAttempt = async (rawCandidate) => {
    if (checking || solvedFlash) return;
    const candidate = (rawCandidate || '').trim();
    if (!candidate) {
      setFeedback('Type your answer first ✨');
      return;
    }

    setChecking(true);
    setFeedback('');
    try {
      const ok = await verifyRiddleAnswer(current, candidate);
      if (!ok) {
        giftAudio.playWrongGuess();
        setFeedback(current.wrongHint || 'Not quite that one — try another memory ✨');
        setChecking(false);
        return;
      }

      const nextAnswers = [...answers, normalizeAnswer(candidate)];
      giftAudio.playRiddleSolved(step);
      setSolvedFlash(true);

      if (step + 1 < GIFT_RIDDLES.length) {
        setTimeout(() => {
          setAnswers(nextAnswers);
          setStep((s) => s + 1);
          setTyped('');
          setFeedback('');
          setSolvedFlash(false);
          setChecking(false);
        }, 680);
      } else {
        const decrypted = await decryptGiftMessage(nextAnswers);
        setTimeout(() => {
          onComplete?.(decrypted);
        }, 780);
      }
    } catch {
      setFeedback('Could not verify right now — please try again.');
      setChecking(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-screen flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,#1c2142_0%,#0b1020_62%,#060812_100%)] px-5 py-10 text-slate-100">
      {/* Subtle Starfield */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {stars.map((s, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-amber-100"
            style={{
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              opacity: s.opacity,
              boxShadow: s.size >= 3 ? '0 0 8px rgba(253, 230, 138, 0.75)' : 'none',
            }}
          />
        ))}
      </div>

      {/* Top Back Button */}
      <div className="absolute left-6 top-6 z-20">
        <button
          type="button"
          onClick={onBackToHub}
          className="rounded-xl border border-slate-700/70 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-300 backdrop-blur transition hover:border-amber-300/45 hover:text-white cursor-pointer"
        >
          ← Private Hub
        </button>
      </div>

      {/* Main Card */}
      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-amber-300/25 bg-slate-950/75 p-7 shadow-[0_30px_90px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-9">
        {/* Progress Stars */}
        <div className="flex items-center justify-center gap-3">
          {GIFT_RIDDLES.map((r, idx) => {
            const lit = idx < step || (idx === step && solvedFlash);
            const active = idx === step;
            return (
              <div
                key={r.id}
                className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm transition-all duration-500 ${
                  lit
                    ? 'border-amber-300 bg-amber-300/25 text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.45)] scale-110'
                    : active
                      ? 'border-rose-300/60 bg-rose-400/15 text-rose-200'
                      : 'border-slate-700 bg-slate-900/70 text-slate-500'
                }`}
              >
                {lit ? '★' : idx + 1}
              </div>
            );
          })}
        </div>

        <p className="mt-5 text-center text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-300/85">
          Christmas Treasure Hunt · Clue {step + 1} of {GIFT_RIDDLES.length}
        </p>

        <h1 className="mt-3 text-center font-serif text-2xl font-medium leading-snug text-white sm:text-[26px]">
          {current.question}
        </h1>

        <p className="mt-2 text-center text-xs text-slate-400">
          {current.type === 'choice'
            ? 'Choose the memory that unlocks the next Christmas star.'
            : 'Type your answer below to unlock your present.'}
        </p>

        {/* Options or Typed Input */}
        {current.type === 'choice' ? (
          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {current.options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={checking || solvedFlash}
                onClick={() => handleAttempt(opt)}
                className="group rounded-2xl border border-slate-700/80 bg-slate-900/75 px-4 py-3.5 text-left text-sm font-medium text-slate-100 transition hover:-translate-y-0.5 hover:border-amber-300/60 hover:bg-amber-300/10 hover:text-amber-100 disabled:opacity-60 cursor-pointer"
              >
                <span className="flex items-center justify-between">
                  <span>{opt}</span>
                  <span className="text-xs text-amber-300/60 opacity-0 transition group-hover:opacity-100">
                    ✦
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAttempt(typed);
            }}
            className="mt-7 space-y-3"
          >
            <input
              type="text"
              autoFocus
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                setFeedback('');
              }}
              placeholder="Type your answer..."
              className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-3.5 text-center text-base text-white placeholder-slate-500 focus:border-amber-300 focus:outline-none"
            />
            <button
              type="submit"
              disabled={checking || solvedFlash}
              className="w-full rounded-2xl bg-gradient-to-r from-amber-300 via-rose-300 to-amber-200 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
            >
              {solvedFlash ? '✨ Present Unlocked!' : 'Unlock My Present ✨'}
            </button>
          </form>
        )}

        {/* Feedback / Solved Flash */}
        <div className="mt-5 min-h-[24px] text-center text-xs">
          {solvedFlash ? (
            <span className="font-semibold text-amber-200">
              ★ Yes! {step + 1 === GIFT_RIDDLES.length ? 'All three stars lit — preparing your gift...' : 'Star unlocked!'}
            </span>
          ) : feedback ? (
            <span className="text-rose-300">{feedback}</span>
          ) : (
            <span className="text-slate-500">
              Each star brings you closer to tonight&apos;s surprise.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
