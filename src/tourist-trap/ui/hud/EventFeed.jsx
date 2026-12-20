/* ============================================================================
   TOURIST TRAP — SYSTEM EVENT LOG
   The trip's system events (dice rolls, purchases, fees, cards, jail,
   headlines, trades, auctions), newest first. Shown only in the Ledger tab,
   beside the Transaction History: the Chat tab is for player messages.
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';

const TONES = {
  good: 'text-[#A7F3D0]',
  bad: 'text-[#FECACA]',
  event: 'text-[#FDE68A]',
  move: 'text-[#C4B5FD]',
  info: 'text-[#CBD5E1]',
};

const SHOWN = 200;

export function FeedRow({ game, entry }) {
  const p = entry.playerId ? game.players.find((pl) => pl.id === entry.playerId) : null;
  return (
    <li className="flex gap-2">
      <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: p ? playerColorHex(p.color) : '#5EEAD4' }} aria-hidden="true" />
      <span className={TONES[entry.tone] || TONES.info}>
        <span className="mr-1 font-mono text-[10px] text-[#64748B]">R{entry.round}</span>
        {entry.text}
      </span>
    </li>
  );
}

/** The whole system event log, newest first (turn markers left out). */
export default function EventFeed({ game }) {
  const rows = game.log.filter((e) => e.kind !== 'turn');
  const shown = rows.slice(-SHOWN).reverse();
  if (!shown.length) return <p className="py-4 text-center text-xs text-[#64748B]">Nothing has happened yet. Roll the dice!</p>;
  return (
    <ol className="tt-scroll max-h-80 space-y-1 overflow-y-auto pr-1 text-[12.5px] leading-snug" aria-label="Trip log, newest first">
      {shown.map((e) => (
        <FeedRow key={e.seq} game={game} entry={e} />
      ))}
    </ol>
  );
}
