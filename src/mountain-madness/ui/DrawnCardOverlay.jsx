/* ============================================================================
   MOUNTAIN MADNESS — CENTER-SCREEN ILLUSTRATED CARD & UNO COUNTER OVERLAY
   - Shows every drawn card with a tactile 650ms flip-in
   - Handles Uno-Style Minus Counter-Stacking (`phase === 'counter_chain'`):
     Target player can counter with Minus + Double ×2 cards from their pocket
     (multiplying the entire running sum!) or block with Shield or take the hit!
   ============================================================================ */

import React, { useEffect, useState } from 'react';
import { MAX_POCKET_SIZE } from '../engine/mountainEngine.js';
import CardArt from './CardArt.jsx';

export default function DrawnCardOverlay({
  phase,
  activeCard,
  attackChain,
  players = [],
  currentPlayer,
  canAct,
  canCounter,
  rivals = [],
  onResolveCard,
  onPocketCard,
  onPlaySpecial,
  onChooseTarget,
  onCounterStack,
  onCounterShield,
  onAcceptCounterHit,
}) {
  const isCounterPhase = phase === 'counter_chain' && Boolean(attackChain);
  const isCardPhase =
    Boolean(activeCard) &&
    (phase === 'card_reveal' || phase === 'card_choice' || phase === 'choose_target');

  const cardUid = activeCard?.uid || '';
  const [settledUid, setSettledUid] = useState('');
  const [selectedCounterUids, setSelectedCounterUids] = useState([]);
  const [counterTargetId, setCounterTargetId] = useState('');
  const flipped = Boolean(cardUid && settledUid === cardUid);

  useEffect(() => {
    if (!isCardPhase || !cardUid) return undefined;
    const t = setTimeout(() => setSettledUid(cardUid), 80);
    return () => clearTimeout(t);
  }, [isCardPhase, cardUid]);

  useEffect(() => {
    if (!isCardPhase || !canAct || phase !== 'card_reveal' || !flipped) return undefined;
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        onResolveCard?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCardPhase, canAct, phase, flipped, onResolveCard]);

  // =========================================================================
  // UNO-STYLE COUNTER-STACKING OVERLAY (`phase === 'counter_chain'`)
  // =========================================================================
  if (isCounterPhase) {
    const responder = players.find((p) => p.id === attackChain.targetId);
    const attacker = players.find((p) => p.id === attackChain.attackerId);
    const respRivals = players.filter((p) => p.id !== responder?.id);
    const defaultBounceId =
      respRivals.find((r) => r.id === attackChain.attackerId)?.id || respRivals[0]?.id || '';
    const effectiveNextTargetId =
      respRivals.some((r) => r.id === counterTargetId) ? counterTargetId : defaultBounceId;

    const stackableCards = (responder?.pocket || []).filter(
      (c) => c.kind === 'give_minus' || c.kind === 'double'
    );
    const hasShield = Boolean(responder?.shielded || (responder?.pocket || []).some((c) => c.kind === 'shield'));
    const validSelected = selectedCounterUids.filter((uid) => stackableCards.some((c) => c.uid === uid));

    // Preview exact Uno math if responder plays the selected cards!
    let previewBase = attackChain.baseMinus;
    let previewMult = attackChain.multiplier;
    for (const uid of validSelected) {
      const c = stackableCards.find((x) => x.uid === uid);
      if (c?.kind === 'give_minus') previewBase += Math.abs(c.value);
      if (c?.kind === 'double') previewMult *= 2;
    }
    const currentDrop = attackChain.baseMinus * attackChain.multiplier;
    const previewDrop = previewBase * previewMult;

    const toggleCounterCard = (uid) => {
      setSelectedCounterUids((prev) =>
        prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]
      );
    };

    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4">
        <div className="pointer-events-auto flex w-full max-w-sm flex-col items-center rounded-3xl border-2 border-rose-400/65 bg-slate-950/92 p-5 shadow-[0_30px_90px_rgba(0,0,0,0.82)] backdrop-blur-md">
          <div className="rounded-full bg-rose-500/20 border border-rose-400/40 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-rose-300">
            ⚡ Uno Minus Chain!
          </div>

          <div className="mt-2 text-center">
            <div className="font-mono text-4xl font-black text-rose-400">-{currentDrop} Tiles</div>
            <div className="mt-0.5 font-mono text-xs text-amber-300">
              (-{attackChain.baseMinus} × {attackChain.multiplier}) hurled by {attacker?.name} →{' '}
              <strong className="text-white">{responder?.name}</strong>
            </div>
          </div>

          {/* Stack History Pills */}
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {attackChain.cardsPlayed.map((cp, idx) => (
              <span
                key={`${cp.by}_${idx}`}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300"
              >
                {cp.by}: <strong className="text-amber-200">{cp.label}</strong>
              </span>
            ))}
          </div>

          {canCounter ? (
            <div className="mt-4 w-full space-y-3">
              {stackableCards.length > 0 && (
                <div className="space-y-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3">
                  <p className="text-[11px] font-bold text-amber-200">
                    Counter-Stack from your Secret Pocket (select Minus &amp;/or ×2):
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {stackableCards.map((c) => {
                      const picked = validSelected.includes(c.uid);
                      return (
                        <button
                          key={c.uid}
                          type="button"
                          onClick={() => toggleCounterCard(c.uid)}
                          className={`rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition cursor-pointer ${
                            picked
                              ? 'border-amber-300 bg-amber-400 text-slate-950 shadow'
                              : 'border-slate-700 bg-slate-900/90 text-white hover:border-amber-400/60'
                          }`}
                        >
                          {c.title}
                        </button>
                      );
                    })}
                  </div>

                  {validSelected.length > 0 && respRivals.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
                      <span className="text-slate-300">Bounce to:</span>
                      {respRivals.map((rv) => (
                        <button
                          key={rv.id}
                          type="button"
                          onClick={() => setCounterTargetId(rv.id)}
                          className={`rounded-lg border px-2 py-0.5 font-bold cursor-pointer ${
                            effectiveNextTargetId === rv.id
                              ? 'border-rose-400 bg-rose-500/30 text-white'
                              : 'border-slate-700 bg-slate-900 text-slate-400'
                          }`}
                        >
                          {rv.name} (Tile {rv.tile})
                        </button>
                      ))}
                    </div>
                  )}

                  {validSelected.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onCounterStack?.(validSelected, effectiveNextTargetId);
                        setSelectedCounterUids([]);
                      }}
                      className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-rose-400 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
                    >
                      🔥 Counter-Stack! Send -{previewDrop} Tiles (-{previewBase} × {previewMult}) →
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-2">
                {hasShield && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCounterUids([]);
                      onCounterShield?.();
                    }}
                    className="w-full rounded-xl bg-teal-400 py-2.5 text-xs font-extrabold text-slate-950 shadow hover:bg-teal-300 cursor-pointer"
                  >
                    🛡️ Block Entire Chain with Pitons Shield!
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCounterUids([]);
                    onAcceptCounterHit?.();
                  }}
                  className="w-full rounded-xl border border-rose-400/50 bg-rose-500/20 py-2.5 text-xs font-extrabold text-rose-100 hover:bg-rose-500/30 cursor-pointer"
                >
                  Accept Hit — Slide Back -{currentDrop} Tiles
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-center text-xs text-slate-300">
              Waiting for <strong>{responder?.name}</strong> to counter or take -{currentDrop} tiles...
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!isCardPhase) return null;

  const isBotCard = Boolean(currentPlayer?.isBot);
  const mult = currentPlayer?.doubleArmed ? 2 : 1;
  const effSteps = activeCard.value * mult;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4">
      <div
        className="pointer-events-auto flex w-full max-w-xs flex-col items-center rounded-3xl border border-white/15 bg-slate-950/90 p-5 shadow-[0_30px_90px_rgba(0,0,0,0.75)] backdrop-blur-md transition-all duration-700 ease-out"
        style={{
          opacity: flipped ? 1 : 0,
          transform: flipped
            ? 'translateY(0px) scale(1) rotateY(0deg)'
            : 'translateY(26px) scale(0.86) rotateY(55deg)',
        }}
      >
        <div className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-200">
          <span
            className="inline-block h-3 w-3 rounded-full"
            style={{ backgroundColor: currentPlayer?.color || '#38BDF8' }}
          />
          <span>{currentPlayer?.name} drew a card!</span>
        </div>

        <button
          type="button"
          disabled={!canAct || phase !== 'card_reveal'}
          onClick={canAct && phase === 'card_reveal' ? onResolveCard : undefined}
          className={
            canAct && phase === 'card_reveal'
              ? 'cursor-pointer transition hover:scale-[1.03] active:scale-95'
              : 'cursor-default'
          }
        >
          <CardArt card={activeCard} doubleArmed={Boolean(currentPlayer?.doubleArmed)} />
        </button>

        {canAct && phase === 'card_reveal' && (
          <button
            type="button"
            onClick={onResolveCard}
            className="mt-4 w-full rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 cursor-pointer"
          >
            {effSteps > 0 ? `Climb +${effSteps} Tiles →` : `Slide Back ${effSteps} Tiles`}
          </button>
        )}

        {canAct && phase === 'card_choice' && (
          <div className="mt-4 flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={onPlaySpecial}
              className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              Play Right Now
            </button>
            {currentPlayer.pocket.length < MAX_POCKET_SIZE && (
              <button
                type="button"
                onClick={onPocketCard}
                className="w-full rounded-xl border border-sky-400/60 bg-sky-500/15 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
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
                ? 'Choose who you MUST switch tiles with:'
                : 'Choose who to hurl this Minus at:'}
            </p>
            {rivals.map((rv) => (
              <button
                key={rv.id}
                type="button"
                onClick={() => onChooseTarget?.(rv.id)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:border-rose-400 hover:bg-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: rv.color }}
                  />
                  {rv.name}
                  {rv.shielded && <span className="text-[10px]">🛡️</span>}
                </span>
                <span className="font-mono text-[11px] text-amber-300">Tile {rv.tile}</span>
              </button>
            ))}
          </div>
        )}

        {!canAct && (
          <p className="mt-3 text-center text-[11px] text-slate-400">
            {isBotCard
              ? `${currentPlayer?.name} is about to move...`
              : `Waiting for ${currentPlayer?.name}...`}
          </p>
        )}
      </div>
    </div>
  );
}
