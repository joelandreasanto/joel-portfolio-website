/* ============================================================================
   MOUNTAIN MADNESS — CENTER-SCREEN ANIMATED CARD REVEAL OVERLAY
   Ensures players ALWAYS clearly see the illustrated card drawn (by you OR
   by bots) before any climber steps tile-by-tile!
   ============================================================================ */

import React, { useEffect, useState } from 'react';
import { MAX_POCKET_SIZE } from '../engine/mountainEngine.js';
import CardArt from './CardArt.jsx';

export default function DrawnCardOverlay({
  phase,
  activeCard,
  currentPlayer,
  canAct,
  rivals = [],
  onResolveCard,
  onPocketCard,
  onPlaySpecial,
  onChooseTarget,
}) {
  const isVisible =
    Boolean(activeCard) &&
    (phase === 'card_reveal' || phase === 'card_choice' || phase === 'choose_target');

  const cardUid = activeCard?.uid || '';
  const [settledUid, setSettledUid] = useState('');
  const flipped = Boolean(cardUid && settledUid === cardUid);

  // Smooth tactile card flip-in over ~650ms so drawing always feels physical & unhurried
  useEffect(() => {
    if (!isVisible || !cardUid) return undefined;
    const t = setTimeout(() => setSettledUid(cardUid), 80);
    return () => clearTimeout(t);
  }, [isVisible, cardUid]);

  // Allow pressing Space or Enter to confirm a revealed normal Move/Back card after flip settles!
  useEffect(() => {
    if (!isVisible || !canAct || phase !== 'card_reveal' || !flipped) return undefined;
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        onResolveCard?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isVisible, canAct, phase, flipped, onResolveCard]);

  if (!isVisible) return null;

  const isBotCard = Boolean(currentPlayer?.isBot);
  const mult = currentPlayer?.doubleArmed ? 2 : 1;
  const effSteps = activeCard.value * mult;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4">
      <div
        className="pointer-events-auto flex w-full max-w-xs flex-col items-center rounded-3xl border border-white/15 bg-slate-950/90 p-5 shadow-[0_30px_90px_rgba(0,0,0,0.75)] backdrop-blur-md transition-all duration-700 ease-out"
        style={{
          opacity: flipped ? 1 : 0,
          transform: flipped ? 'translateY(0px) scale(1) rotateY(0deg)' : 'translateY(26px) scale(0.86) rotateY(55deg)',
        }}
      >
        {/* Who drew this card */}
        <div className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-200">
          <span
            className="inline-block h-3 w-3 rounded-full"
            style={{ backgroundColor: currentPlayer?.color || '#38BDF8' }}
          />
          <span>
            {currentPlayer?.name} drew a card!
          </span>
        </div>

        {/* Full Custom Illustrated Card */}
        <button
          type="button"
          disabled={!canAct || phase !== 'card_reveal'}
          onClick={canAct && phase === 'card_reveal' ? onResolveCard : undefined}
          className={canAct && phase === 'card_reveal' ? 'cursor-pointer transition hover:scale-[1.03] active:scale-95' : 'cursor-default'}
        >
          <CardArt card={activeCard} doubleArmed={Boolean(currentPlayer?.doubleArmed)} />
        </button>

        {/* Action Buttons depending on phase */}
        {canAct && phase === 'card_reveal' && (
          <button
            type="button"
            onClick={onResolveCard}
            className="mt-4 w-full rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
          >
            {effSteps > 0
              ? `Walk +${effSteps} Circles →`
              : `Slide Back ${effSteps} Circles`}
          </button>
        )}

        {canAct && phase === 'card_choice' && (
          <div className="mt-4 flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={onPlaySpecial}
              className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
            >
              Play Right Now
            </button>
            {currentPlayer.pocket.length < MAX_POCKET_SIZE && (
              <button
                type="button"
                onClick={onPocketCard}
                className="w-full rounded-xl border border-sky-400/60 bg-sky-500/15 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
              >
                🤫 Tuck Secretly &amp; Draw Next
              </button>
            )}
          </div>
        )}

        {canAct && phase === 'choose_target' && (
          <div className="mt-4 w-full space-y-1.5">
            <p className="text-center text-[11px] font-semibold text-rose-200">
              {activeCard.kind === 'switch'
                ? 'Choose who you MUST switch with:'
                : 'Choose who to send backwards:'}
            </p>
            {rivals.map((rv) => (
              <button
                key={rv.id}
                type="button"
                onClick={() => onChooseTarget?.(rv.id)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:border-rose-400 hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: rv.color }}
                  />
                  {rv.name}
                  {rv.shielded && <span className="text-[10px]">🛡️</span>}
                </span>
                <span className="font-mono text-[11px] text-amber-300">Circle {rv.tile}</span>
              </button>
            ))}
          </div>
        )}

        {!canAct && (
          <p className="mt-3 text-center text-[11px] text-slate-400">
            {isBotCard ? `${currentPlayer?.name} is about to move...` : `Waiting for ${currentPlayer?.name}...`}
          </p>
        )}
      </div>
    </div>
  );
}
