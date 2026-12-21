/* ============================================================================
   TOURIST TRAP — ACTION CALLOUTS (Patch 4A)
   A calm banner (about 4 seconds, Patch 4C) over the board whenever a traveler or bot acts:
   "Nomad Nia paid $80 to jojoooo at Petra", "Ada draws “Lost Passport”",
   "Bot 2 acquires Petra". Reads new entries of the trip log, so it works
   the same for bots, pass-and-play and online rooms. Rolls are left to the
   dice overlay. Patch 4C: the dice passing to the next traveler gets a
   banner of its own, like a turn changing hands at a real table. A burst of actions is
   queued and shown a little faster so the banner never falls behind.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { PACE } from '../../config/pacing.js';
import { playerColorHex } from '../../config/theme.js';

const SHOW_MS = PACE.calloutMs;
const QUICK_MS = PACE.calloutQueuedMs;
const MAX_QUEUE = 5;
const SKIP_KINDS = new Set(['roll']);

const lastSeq = (log) => (log.length ? log[log.length - 1].seq : 0);

const TONE_RING = {
  good: 'border-[#4ADE80]/50',
  bad: 'border-[#FB7185]/50',
  event: 'border-[#FBBF24]/50',
  move: 'border-[#A78BFA]/50',
  info: 'border-[#2A303B]',
};

export default function ActionCallout({ game }) {
  const newest = lastSeq(game.log);
  const [seen, setSeen] = useState(newest); // what was in the log when the table opened stays quiet
  const [queue, setQueue] = useState([]);
  if (newest > seen) {
    const fresh = game.log.filter((e) => e.seq > seen && !SKIP_KINDS.has(e.kind));
    setSeen(newest);
    if (fresh.length) setQueue((q) => [...q, ...fresh].slice(-MAX_QUEUE));
  }

  const head = queue[0] ?? null;
  const ms = queue.length > 1 ? QUICK_MS : SHOW_MS;
  const headSeq = head?.seq ?? 0;
  useEffect(() => {
    if (!headSeq) return undefined;
    const t = setTimeout(() => setQueue((q) => (q[0]?.seq === headSeq ? q.slice(1) : q)), ms);
    return () => clearTimeout(t);
  }, [headSeq, ms]);

  if (!head) return null;
  const player = head.playerId ? game.players.find((p) => p.id === head.playerId) : null;
  const color = player ? playerColorHex(player.color) : '#5EEAD4';
  return (
    <div className="pointer-events-none absolute inset-x-0 top-11 z-20 flex justify-center px-2" aria-live="polite">
      <div
        key={head.seq}
        className={`tt-callout flex max-w-[min(94%,520px)] items-center gap-2 rounded-xl border bg-[#0B0D11]/90 px-3 py-1.5 text-[13px] leading-snug text-[#E2E8F0] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)] backdrop-blur ${TONE_RING[head.tone] ?? TONE_RING.info}`}
        style={{ '--tt-callout-ms': `${ms}ms` }}
      >
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} aria-hidden="true" />
        <span>{head.kind === 'turn' ? `🎲 ${head.text}` : head.text}</span>
      </div>
    </div>
  );
}
