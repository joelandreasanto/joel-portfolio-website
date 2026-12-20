/* ============================================================================
   TOURIST TRAP — CARD REVEAL
   The freshly drawn card: a teal Boarding Pass stub or a warm gold Travel
   Diary postcard. Non-blocking; tap or wait to dismiss. A high-contrast
   player header pill on top says at a glance whose card it is (with a YOU
   badge when it is the traveler on this device).
   ============================================================================ */

import { useEffect } from 'react';
import { CARD_BY_ID } from '../../engine/cardEffects.js';
import { PlayerHeaderPill } from '../common/PlayerIdentity.jsx';

function BoardingPassCard({ card, player, isYou }) {
  return (
    <div className="flex w-[min(92vw,440px)] overflow-hidden rounded-2xl border border-[#5EEAD4]/50 bg-gradient-to-br from-[#0E2C29] via-[#0F1F22] to-[#0B1416] shadow-[0_20px_60px_-15px_rgba(94,234,212,0.45)]">
      <div className="flex-1 p-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-[#5EEAD4]">Boarding Pass</span>
          <span className="font-mono text-[10px] text-[#5EEAD4]/70">No. {String(card.no).padStart(2, '0')}</span>
        </div>
        <PlayerHeaderPill player={player} isYou={isYou} className="mt-2" />
        <h3 className="mt-2.5 text-lg font-bold leading-tight text-[#F1F5F9]">{card.title}</h3>
        <p className="mt-1.5 text-sm leading-snug text-[#CBD5E1]">{card.text}</p>
        {card.keepable && <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#5EEAD4]">Keep until used</p>}
      </div>
      <div className="relative flex w-24 flex-col items-center justify-center gap-1 border-l-2 border-dashed border-[#5EEAD4]/40 bg-[#5EEAD4]/[0.06] px-2 text-center">
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#94A3B8]">Gate</span>
        <span className="font-mono text-xl font-bold text-[#5EEAD4]">TT</span>
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#94A3B8]">Seat</span>
        <span className="font-mono text-sm font-bold text-[#F1F5F9]">{card.no}A</span>
        <div className="mt-1 flex h-6 items-end gap-[2px]" aria-hidden="true">
          {[3, 5, 2, 6, 4, 6, 2, 5, 3, 6, 4].map((h, i) => (
            <span key={i} className="w-[2px] bg-[#5EEAD4]/70" style={{ height: h * 4 }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function TravelDiaryCard({ card, player, isYou }) {
  return (
    <div className="relative w-[min(92vw,440px)] overflow-hidden rounded-xl border border-[#C9A25B] bg-[#F3E3C0] p-4 text-[#3B2A10] shadow-[0_20px_60px_-15px_rgba(232,183,90,0.55)]">
      <div className="absolute right-3 top-3 flex h-14 w-12 items-center justify-center rounded-sm border-2 border-dashed border-[#B8892E] bg-[#E8B75A]/40 text-2xl" aria-hidden="true">
        📔
      </div>
      <div className="absolute right-12 top-10 h-14 w-14 rounded-full border-2 border-[#8A5A1E]/40" aria-hidden="true" />
      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-[#8A5A1E]">Travel Diary · No. {String(card.no).padStart(2, '0')}</span>
      <div className="mt-2 max-w-[78%]">
        <PlayerHeaderPill player={player} isYou={isYou} surface="light" />
      </div>
      <h3 className="mt-2.5 max-w-[78%] font-serif text-xl font-bold italic leading-tight">{card.title}</h3>
      <p className="mt-2 font-serif text-[15px] italic leading-snug">“{card.text}”</p>
    </div>
  );
}

/**
 * @param {object} props
 * @param {object|null} props.player the traveler who drew the card
 * @param {boolean} [props.isYou] the card concerns the traveler on this device
 */
export default function CardReveal({ lastCard, player, isYou = false, onDismiss }) {
  // Keyed on the draw's sequence number: every engine update clones the state
  // (a new lastCard object each clock tick), which must not restart the timer.
  const drawSeq = lastCard?.seq ?? 0;
  useEffect(() => {
    if (!drawSeq) return undefined;
    // Longer stories need a little longer on screen.
    const t = setTimeout(onDismiss, 7500);
    return () => clearTimeout(t);
  }, [drawSeq, onDismiss]);

  if (!lastCard) return null;
  const card = CARD_BY_ID[lastCard.cardId];
  if (!card) return null;
  return (
    <button
      type="button"
      onClick={onDismiss}
      className="tt-card-in pointer-events-auto absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 text-left focus:outline-none"
      aria-label={`${player?.name ?? 'A traveler'}${isYou ? ' (you)' : ''} drew ${card.title}. Tap to dismiss.`}
    >
      {lastCard.deck === 'boardingPass' ? <BoardingPassCard card={card} player={player} isYou={isYou} /> : <TravelDiaryCard card={card} player={player} isYou={isYou} />}
    </button>
  );
}
