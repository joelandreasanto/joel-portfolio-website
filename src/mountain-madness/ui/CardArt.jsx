/* ============================================================================
   MOUNTAIN MADNESS — BESPOKE ILLUSTRATED PLAYABLE CARD ARTWORK
   Monument-Valley × Smooth-Moves pastel card faces for every card type!
   ============================================================================ */

import React from 'react';

function CardIllustration({ kind, accent }) {
  if (kind === 'move') {
    return (
      <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
        <path d="M12 72L58 14L108 72H12Z" fill={accent} fillOpacity="0.22" />
        <path d="M22 68L58 24L96 68" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M34 62L66 50L48 38L64 26" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="34" cy="62" r="4" fill="#FFFBEB" />
        <circle cx="66" cy="50" r="4" fill="#FFFBEB" />
        <circle cx="48" cy="38" r="4" fill="#FFFBEB" />
        <circle cx="64" cy="26" r="5" fill="#FDE047" />
      </svg>
    );
  }
  if (kind === 'back') {
    return (
      <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
        <path d="M18 22L102 68" stroke="#FB7185" strokeWidth="4" strokeLinecap="round" strokeDasharray="6 6" />
        <circle cx="38" cy="30" r="9" fill="#FDA4AF" />
        <circle cx="66" cy="48" r="11" fill="#FB7185" />
        <circle cx="90" cy="62" r="7" fill="#F43F5E" />
        <path d="M84 52L96 66L78 68" stroke="#FFF1F2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === 'switch') {
    return (
      <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
        <path d="M26 30H88M88 30L74 18M88 30L74 42" stroke="#C4B5FD" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M94 56H32M32 56L46 44M32 56L46 68" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="24" cy="30" r="7" fill="#FB7185" />
        <circle cx="96" cy="56" r="7" fill="#34D399" />
      </svg>
    );
  }
  if (kind === 'give_minus') {
    return (
      <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
        <ellipse cx="60" cy="32" rx="28" ry="15" fill="#F43F5E" fillOpacity="0.28" stroke="#FB7185" strokeWidth="3" />
        <path d="M62 24L48 48H62L54 70L76 42H62L62 24Z" fill="#FDE047" stroke="#FB7185" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === 'double') {
    return (
      <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
        <polygon points="44,14 50,32 68,36 52,48 56,66 44,55 32,66 36,48 20,36 38,32" fill="#FBBF24" />
        <polygon points="82,22 86,34 98,37 88,45 90,57 82,50 74,57 76,45 66,37 78,34" fill="#FEF08A" />
      </svg>
    );
  }
  // shield
  return (
    <svg viewBox="0 0 120 84" className="h-20 w-28" fill="none" aria-hidden="true">
      <path
        d="M60 12L90 22V44C90 60 76 70 60 76C44 70 30 60 30 44V22L60 12Z"
        fill="#5EEAD4"
        fillOpacity="0.24"
        stroke="#5EEAD4"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M48 44L56 52L74 34" stroke="#F0FDFA" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function CardArt({ card, doubleArmed = false }) {
  if (!card) return null;
  const effectiveVal =
    card.kind === 'move' || card.kind === 'back' || card.kind === 'give_minus'
      ? card.value * (doubleArmed ? 2 : 1)
      : card.value;

  const badgeText =
    card.kind === 'move'
      ? `+${effectiveVal}`
      : card.kind === 'back' || card.kind === 'give_minus'
        ? `${effectiveVal}`
        : card.kind === 'double'
          ? '×2'
          : card.kind === 'switch'
            ? '⇄'
            : '🛡️';

  return (
    <div
      className="relative mx-auto flex w-56 flex-col items-center justify-between overflow-hidden rounded-3xl border-2 bg-gradient-to-b from-[#1d273c] via-[#141c2e] to-[#0f1523] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      style={{ borderColor: card.accent || '#38BDF8' }}
    >
      {/* Top Row: Category & Corner Badge */}
      <div className="flex w-full items-center justify-between">
        <span
          className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950"
          style={{ backgroundColor: card.accent || '#38BDF8' }}
        >
          {card.pocketable ? 'Special' : card.kind === 'switch' ? 'Chaos' : card.kind === 'back' ? 'Hazard' : 'Climb'}
        </span>
        <span className="font-mono text-xl font-black text-white">{badgeText}</span>
      </div>

      {/* Custom Illustrated Centerpiece */}
      <div className="my-3 flex items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2">
        <CardIllustration kind={card.kind} accent={card.accent} />
      </div>

      {/* Title & Description */}
      <div className="text-center">
        <h3 className="text-lg font-extrabold tracking-tight text-white">
          {card.title}
          {doubleArmed && (card.kind === 'move' || card.kind === 'back' || card.kind === 'give_minus') && (
            <span className="ml-1.5 rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-black text-slate-950">
              ×2!
            </span>
          )}
        </h3>
        <p className="mt-1 text-xs leading-snug text-slate-300">{card.subtitle}</p>
      </div>
    </div>
  );
}
