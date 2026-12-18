/* ============================================================================
   TOURIST TRAP — EVENT FEED
   Compact live feed of the latest system events (the full Transaction
   History ledger and Room Chat arrive with Phase 2).
   ============================================================================ */

import { useEffect, useRef } from 'react';
import { playerColorHex } from '../../config/theme.js';

const TONES = {
  good: 'text-[#A7F3D0]',
  bad: 'text-[#FECACA]',
  event: 'text-[#FDE68A]',
  move: 'text-[#C4B5FD]',
  info: 'text-[#CBD5E1]',
};

export default function EventFeed({ game, limit = 40 }) {
  const ref = useRef(null);
  const entries = game.log.filter((e) => e.kind !== 'turn').slice(-limit);
  const lastSeq = entries.length ? entries[entries.length - 1].seq : 0;
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [lastSeq]);
  const colorOf = (id) => {
    const p = game.players.find((pl) => pl.id === id);
    return p ? playerColorHex(p.color) : '#2A303B';
  };
  return (
    <ol ref={ref} className="tt-scroll max-h-72 space-y-1 overflow-y-auto pr-1 text-[12.5px] leading-snug">
      {entries.map((e) => (
        <li key={e.seq} className="flex gap-2">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: e.playerId ? colorOf(e.playerId) : '#5EEAD4' }} />
          <span className={TONES[e.tone] || TONES.info}>
            <span className="mr-1 font-mono text-[10px] text-[#64748B]">R{e.round}</span>
            {e.text}
          </span>
        </li>
      ))}
    </ol>
  );
}
