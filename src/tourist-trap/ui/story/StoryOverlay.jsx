/* ============================================================================
   TOURIST TRAP — STORY OVERLAY (Patch 4A)
   The board-level foreground for the moments that tell a story before any
   money moves:
     • a card tile: a banner asks for the draw while the matching deck
       pulses (2D centre and the 3D stone pedestal are clickable too);
     • the drawn card, face up, until Continue (CardReveal);
     • the Broken-Meter Tuk-Tuk / Currency Exchange: a themed slip that
       explains the formula and the regional multiplier, Roll for Fare,
       the result, then Pay (only then does the Payment Drawer open).
   Screens that only watch (bots, other seats online) see the same story
   with a waiting note instead of the buttons.
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import { cardActionLabel, fareCopy } from '../../engine/previews.js';
import { CARD_BY_ID } from '../../engine/cardEffects.js';
import CardReveal from '../cards/CardReveal.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

function Die({ value }) {
  return (
    <svg viewBox="-12 -12 24 24" className="tt-die-land h-10 w-10 drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]" aria-label={`die ${value}`}>
      <rect x="-11" y="-11" width="22" height="22" rx="4.5" fill="#F4EFE4" stroke="#C9BFA8" strokeWidth="0.8" />
      {(PIPS[value] || []).map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x * 5.5} cy={y * 5.5} r="2" fill="#1F2937" />
      ))}
    </svg>
  );
}

function FareSlip({ game, d, owner, onDecide }) {
  const copy = fareCopy(game, d);
  const taxi = d.kind === 'taxi';
  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#05070A]/45 p-3">
      <div
        role="dialog"
        aria-label={copy.kicker}
        className="tt-card-in pointer-events-auto w-[min(92vw,420px)] overflow-hidden rounded-2xl border border-[#FBBF24]/50 bg-[#14110A] shadow-[0_20px_60px_-15px_rgba(251,191,36,0.45)]"
      >
        <div
          className="h-3 w-full"
          aria-hidden="true"
          style={{
            background: taxi
              ? 'repeating-linear-gradient(90deg,#111 0 12px,#FACC15 12px 24px)'
              : 'repeating-linear-gradient(90deg,#14532D 0 10px,#4ADE80 10px 12px)',
          }}
        />
        <div className="p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#FBBF24]">{copy.kicker}</p>
          <p className="mt-1 text-xs" style={{ color: playerColorHex(owner.color) }}>
            {owner.name}
          </p>
          <h3 className="mt-1 text-lg font-bold leading-tight text-[#F8FAFC]">{d.rolled ? `The fare: ${money(d.rolled.fee)}` : copy.title}</h3>
          {d.rolled ? (
            <div className="mt-3 flex items-center gap-3">
              {d.rolled.dice.map((v, i) => (
                <Die key={i} value={v} />
              ))}
              <span className="font-mono text-sm text-[#FDE68A]">
                {d.rolled.pips} × ${d.perPip}
                {taxi && d.factor !== 1 ? ` × ${d.factor}` : ''}
                {d.eventFactor !== 1 ? ` × ${d.eventFactor}` : ''} = <span className="text-base font-bold text-white">{money(d.rolled.fee)}</span>
              </span>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm leading-snug text-[#E2E8F0]">{copy.story}</p>
              <p className="mt-2 rounded-lg border border-[#FBBF24]/30 bg-[#FBBF24]/[0.07] px-2 py-1 font-mono text-xs text-[#FDE68A]">{copy.formula}</p>
            </>
          )}
          <div className="mt-4">
            {onDecide ? (
              <button
                type="button"
                autoFocus
                onClick={() => onDecide(d.rolled ? 'pay' : 'roll')}
                className="w-full rounded-xl bg-[#FBBF24] px-4 py-2.5 text-sm font-bold text-[#1A1206] hover:bg-[#FCD34D] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                {d.rolled ? `Pay ${money(d.rolled.fee)}` : '🎲 Roll for Fare'}
              </button>
            ) : (
              <p className="text-center text-xs text-[#94A3B8]">{d.rolled ? `${owner.name} is paying the fare…` : `${owner.name} is rolling for the fare…`}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DrawBanner({ d, owner, onDecide }) {
  const pass = d.deck === 'boardingPass';
  return (
    <div className="pointer-events-none absolute inset-x-0 top-14 z-30 flex justify-center px-2">
      <div
        className={`tt-toast-in pointer-events-auto flex items-center gap-3 rounded-2xl border px-3.5 py-2 shadow-xl backdrop-blur ${
          pass ? 'border-[#5EEAD4]/60 bg-[#0E2C29]/95' : 'border-[#E8B75A]/60 bg-[#2B2210]/95'
        }`}
      >
        <span className="text-xl" aria-hidden="true">
          {pass ? '🎫' : '📔'}
        </span>
        <span className="text-sm text-[#E2E8F0]">
          {onDecide ? (
            <>
              <span className="font-semibold">{pass ? 'Boarding Pass!' : 'Travel Diary!'}</span> Click the glowing deck to draw
            </>
          ) : (
            <>
              <span className="font-semibold" style={{ color: playerColorHex(owner.color) }}>
                {owner.name}
              </span>{' '}
              is drawing a {pass ? 'Boarding Pass' : 'Travel Diary'} card…
            </>
          )}
        </span>
        {onDecide && (
          <button
            type="button"
            onClick={() => onDecide('draw')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold text-[#0B0D11] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${pass ? 'bg-[#5EEAD4] hover:bg-[#7FF0DF]' : 'bg-[#E8B75A] hover:bg-[#F2C978]'}`}
          >
            Draw
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * @param {object} props
 * @param {object} props.game
 * @param {(player:object)=>boolean} props.isMine seats this device plays
 * @param {(action:object)=>void} props.dispatch
 */
export default function StoryOverlay({ game, isMine, dispatch }) {
  const d = game.pending[0];
  if (!d || game.status !== 'playing') return null;
  if (d.type !== 'card' && d.type !== 'fare' && d.type !== 'drawCard') return null;
  const owner = game.players.find((p) => p.id === d.playerId);
  if (!owner) return null;
  const mine = isMine(owner);
  const decide = mine ? (choice) => dispatch({ type: 'DECIDE', by: owner.id, decisionId: d.id, choice }) : null;
  if (d.type === 'drawCard') return <DrawBanner d={d} owner={owner} onDecide={decide} />;
  if (d.type === 'fare') return <FareSlip game={game} d={d} owner={owner} onDecide={decide} />;
  const card = CARD_BY_ID[d.cardId];
  return (
    <CardReveal
      cardId={d.cardId}
      deck={d.deck}
      player={owner}
      isYou={mine}
      actionLabel={card ? cardActionLabel(game, owner.id, card) : 'Continue'}
      onContinue={decide ? () => decide('continue') : null}
    />
  );
}
