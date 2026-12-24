/* ============================================================================
   CHRISTMAS GIFT — ACT 3 UI: PARIS HOTEL BALCONY + ROSES CHRISTMAS CARD
   - Full-screen nighttime Paris view from the balcony
   - Effortless laptop trackpad controls (2-finger swipe to look, WASD/Arrows
     or click floor to step, click roses or press E/Space to open card)
   - Displays Joel's AES-256-GCM decrypted Christmas message when she accepts
     the red & white roses, triggering the Eiffel Tower sparkle finale!
   ============================================================================ */

import React, { useEffect, useRef, useState } from 'react';
import { createParisBalconyWorld } from '../world/parisBalconyScene.js';
import { giftAudio } from '../giftAudio.js';

export default function ParisBalconyStage({ messageData, onBackToHub, onReplay }) {
  const mountRef = useRef(null);
  const worldRef = useRef(null);

  const [nearRoses, setNearRoses] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [hasAcceptedRoses, setHasAcceptedRoses] = useState(false);
  const [isSparkling, setIsSparkling] = useState(true);
  const [musicOn, setMusicOn] = useState(true);
  const [showHelp, setShowHelp] = useState(true);

  const openRosesCard = () => {
    giftAudio.unlock();
    giftAudio.playRosesReveal();
    worldRef.current?.triggerSparkleShow();
    setHasAcceptedRoses(true);
    setCardOpen(true);
  };

  const openRosesRef = useRef(openRosesCard);
  useEffect(() => {
    openRosesRef.current = openRosesCard;
  });

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const world = createParisBalconyWorld(el, {
      onNearRosesChange: (flag) => setNearRoses(flag),
      onRosesClick: () => openRosesRef.current?.(),
      onSparkleChange: (active) => {
        setIsSparkling(active);
        if (active) giftAudio.playSparkleBurst();
      },
    });
    worldRef.current = world;
    giftAudio.startWaltz();
    return () => {
      giftAudio.stopWaltz();
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    giftAudio.setMuted(!next);
    if (next) giftAudio.startWaltz();
  };

  const handleSparkleBtn = () => {
    giftAudio.unlock();
    giftAudio.playSparkleBurst();
    worldRef.current?.triggerSparkleShow();
  };

  const lines = messageData?.lines || [];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#070b1a] text-slate-100 select-none">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top Subtle Floating Bar */}
      <div className="pointer-events-none absolute left-5 right-5 top-5 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToHub}
            className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3.5 py-2 text-xs font-medium text-slate-300 backdrop-blur-md transition hover:border-amber-300/45 hover:text-white cursor-pointer"
          >
            ← Private Hub
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2 text-xs font-medium text-slate-300 backdrop-blur-md transition hover:border-amber-300/45 hover:text-white cursor-pointer"
          >
            🎁 Replay Gift
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {isSparkling && (
            <div className="rounded-full border border-amber-300/45 bg-amber-400/15 px-3 py-1.5 text-[11px] font-semibold text-amber-200 shadow-lg backdrop-blur-md">
              ✨ Eiffel Tower Sparkling
            </div>
          )}
          <button
            type="button"
            onClick={toggleMusic}
            className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-amber-300/45 cursor-pointer"
          >
            {musicOn ? '🎵 Music Box' : '🔇 Muted'}
          </button>
          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-2.5 py-2 text-xs font-medium text-slate-300 backdrop-blur-md hover:text-white cursor-pointer"
            title="Toggle controls guide"
          >
            ?
          </button>
        </div>
      </div>

      {/* Gentle Trackpad Controls Hint (Top-Left below bar, collapsible) */}
      {showHelp && !cardOpen && (
        <div className="pointer-events-auto absolute left-5 top-[4.4rem] z-20 max-w-xs rounded-2xl border border-amber-200/20 bg-slate-950/70 px-4 py-3 text-[11px] leading-relaxed text-slate-300 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-amber-200">Paris · Christmas Night</span>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Hide hint"
            >
              ✕
            </button>
          </div>
          <p className="mt-1">
            <strong className="text-white">2-finger trackpad swipe</strong> (or drag) to look around &amp; up at the Eiffel Tower.
          </p>
          <p className="mt-0.5">
            <strong className="text-white">WASD / Arrows</strong> or <strong className="text-white">click balcony</strong> to step around.
          </p>
          <p className="mt-0.5 text-rose-200">
            Click the bouquet of roses (or press <strong>Space</strong>) when close!
          </p>
        </div>
      )}

      {/* Bottom Action & Interaction Pill Bar */}
      {!cardOpen && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 z-20 flex w-full max-w-xl -translate-x-1/2 flex-col items-center gap-2.5 px-4">
          {/* Glowing Roses Prompt */}
          <button
            type="button"
            onClick={() => {
              if (nearRoses || hasAcceptedRoses) openRosesCard();
              else {
                worldRef.current?.lookAtRoses();
                openRosesCard();
              }
            }}
            className={`pointer-events-auto rounded-2xl px-6 py-3 text-xs font-extrabold shadow-2xl backdrop-blur-md transition hover:scale-[1.03] active:scale-95 cursor-pointer ${
              nearRoses
                ? 'bg-gradient-to-r from-rose-400 via-amber-300 to-rose-300 text-slate-950 shadow-[0_0_32px_rgba(251,113,133,0.55)]'
                : 'border border-rose-300/45 bg-slate-950/80 text-rose-100 hover:border-amber-300/60'
            }`}
          >
            {hasAcceptedRoses
              ? '🌹 Read Christmas Card Again'
              : nearRoses
                ? '💐 Accept Red & White Roses & Read Card (Space)'
                : '🌹 Step Over to the Red & White Roses'}
          </button>

          {/* Compact Scenic Controls */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-amber-200/20 bg-slate-950/75 p-1.5 text-xs shadow-xl backdrop-blur-md">
            <button
              type="button"
              onClick={handleSparkleBtn}
              className="rounded-full bg-amber-400/15 px-3.5 py-1.5 font-semibold text-amber-200 transition hover:bg-amber-400/25 cursor-pointer"
            >
              ✨ Sparkle Eiffel Tower
            </button>
            <button
              type="button"
              onClick={() => worldRef.current?.gazeAtEiffel()}
              className="rounded-full px-3.5 py-1.5 font-medium text-slate-200 transition hover:bg-slate-800 cursor-pointer"
            >
              🗼 View Tower &amp; Star
            </button>
            <button
              type="button"
              onClick={() => worldRef.current?.lookAtRoses()}
              className="rounded-full px-3.5 py-1.5 font-medium text-slate-200 transition hover:bg-slate-800 cursor-pointer"
            >
              💐 Look at Roses
            </button>
          </div>
        </div>
      )}

      {/* Romantic Christmas Card Modal (Decrypted Message Overlay) */}
      {cardOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/55 p-5 backdrop-blur-sm"
          onClick={() => setCardOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-3xl border border-amber-300/40 bg-[linear-gradient(155deg,rgba(24,18,34,0.94)_0%,rgba(12,16,32,0.97)_100%)] p-8 text-center shadow-[0_32px_100px_rgba(0,0,0,0.85)] sm:p-10"
          >
            {/* Rose & Star Crest */}
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-rose-300/35 bg-rose-500/15 px-4 py-1.5 text-sm">
              <span>🌹</span>
              <span className="text-amber-200">★</span>
              <span>🤍</span>
            </div>

            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.26em] text-amber-300/85">
              Paris · Christmas 2026
            </p>

            <div className="mt-6 space-y-5 font-serif">
              {lines.map((line, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'text-xl leading-relaxed text-amber-50 sm:text-2xl'
                      : 'text-lg italic tracking-wide text-rose-200 sm:text-xl'
                  }
                >
                  {line}
                </p>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCardOpen(false);
                  worldRef.current?.gazeAtEiffel();
                  worldRef.current?.triggerSparkleShow();
                }}
                className="rounded-2xl bg-gradient-to-r from-amber-300 via-rose-300 to-amber-200 px-6 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-105 cursor-pointer"
              >
                ✨ Enjoy Nighttime Paris Together
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
