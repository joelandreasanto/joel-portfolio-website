/* ============================================================================
   CHRISTMAS GIFT — ACT 2 UI WRAPPER (3D PRESENT UNWRAP -> PARIS TRANSITION)
   ============================================================================ */

import React, { useEffect, useRef, useState } from 'react';
import { createGiftBoxWorld } from '../world/giftBoxScene.js';
import { giftAudio } from '../giftAudio.js';

export default function GiftUnwrapStage({ onUnwrapped, onBackToHub }) {
  const mountRef = useRef(null);
  const worldRef = useRef(null);
  const doneCbRef = useRef(onUnwrapped);
  const [opening, setOpening] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    doneCbRef.current = onUnwrapped;
  }, [onUnwrapped]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const world = createGiftBoxWorld(el, {
      onUnwrapFinished: () => {
        setFadingOut(true);
        setTimeout(() => doneCbRef.current?.(), 650);
      },
    });
    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    giftAudio.unlock();
    giftAudio.playGiftUnwrap();
    worldRef.current?.triggerUnwrap();
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !opening) {
        e.preventDefault();
        handleOpen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090d1b] text-slate-100 select-none">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top Bar */}
      <div className="pointer-events-none absolute left-6 right-6 top-6 z-20 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToHub}
          className="pointer-events-auto rounded-xl border border-slate-700/70 bg-slate-950/75 px-3.5 py-2 text-xs font-medium text-slate-300 backdrop-blur hover:border-amber-300/45 hover:text-white cursor-pointer"
        >
          ← Private Hub
        </button>
        <div className="rounded-full border border-amber-300/35 bg-slate-950/70 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200 backdrop-blur">
          ★★★ All Clues Solved
        </div>
      </div>

      {/* Bottom Prompt */}
      <div
        className={`pointer-events-none absolute bottom-10 left-1/2 z-20 flex w-full max-w-md -translate-x-1/2 flex-col items-center px-5 text-center transition-opacity duration-500 ${
          opening ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <p className="font-serif text-2xl font-medium text-white drop-shadow">
          Your Christmas Present Awaits
        </p>
        <p className="mt-1.5 text-xs text-slate-300/90">
          Swipe on your trackpad to admire it — then untie the golden ribbon.
        </p>
        <button
          type="button"
          onClick={handleOpen}
          className="pointer-events-auto mt-5 rounded-2xl bg-gradient-to-r from-amber-300 via-rose-300 to-amber-200 px-8 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_0_35px_rgba(251,191,36,0.45)] transition hover:scale-[1.03] hover:brightness-105 active:scale-95 cursor-pointer"
        >
          ✨ Untie Ribbon &amp; Open
        </button>
      </div>

      {/* Warm Golden Cross-Fade into Paris */}
      <div
        className={`pointer-events-none fixed inset-0 z-30 bg-[radial-gradient(circle_at_center,#fef3c7_0%,#f59e0b_45%,#090d1b_100%)] transition-opacity duration-700 ${
          fadingOut ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
