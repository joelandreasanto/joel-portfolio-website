/* ============================================================================
   TOURIST TRAP — INCOME TOASTS
   When another traveler lands on one of your sites (attraction, hub or
   utility) and pays the visitor fee, a toast pops up over the board for
   ~4.5 seconds: "Nomad Nia landed on Petra and paid you $220", with the
   payer's color dot and a green +$220 pill. Click to dismiss early.
   Reads new "rent" entries from the ledger, so it works the same for bots,
   pass-and-play and online rooms.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { playerColorHex } from '../../config/theme.js';
import { PACE } from '../../config/pacing.js';

const SHOW_MS = PACE.incomeToastMs;
const MAX_TOASTS = 3;
const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

const lastSeq = (ledger) => (ledger.length ? ledger[ledger.length - 1].seq : 0);

function siteName(game, entry) {
  const tile = Number.isInteger(entry.tileIndex) ? game.board.tiles[entry.tileIndex] : null;
  if (tile) return tile.kind === 'airport' ? `${tile.code} ${tile.city}` : tile.name;
  // Older ledger entries carry no site: recover it from "… at <site> (owned by …)".
  const m = /at (.+) \(owned by/.exec(entry.reason || '');
  return m ? m[1] : 'your site';
}

/** Visitor fees paid to this device's seats since ledger sequence `since`, oldest first. */
function incomeSince(game, since, isMine) {
  const out = [];
  for (let i = game.ledger.length - 1; i >= 0 && game.ledger[i].seq > since; i -= 1) {
    const e = game.ledger[i];
    if (e.category !== 'rent' || e.to.kind !== 'player' || e.from.kind !== 'player') continue;
    const owner = game.players.find((p) => p.id === e.to.id);
    const payer = game.players.find((p) => p.id === e.from.id);
    if (!owner || !payer || !isMine(owner) || owner.id === payer.id) continue;
    out.unshift({ key: `r${e.seq}`, payer, owner, amount: e.amount, site: siteName(game, e) });
  }
  return out;
}

function Toast({ toast, namedOwner, onDismiss }) {
  const { key } = toast;
  useEffect(() => {
    const t = setTimeout(() => onDismiss(key), SHOW_MS);
    return () => clearTimeout(t);
  }, [onDismiss, key]);
  const color = playerColorHex(toast.payer.color);
  return (
    <button
      type="button"
      onClick={() => onDismiss(key)}
      className="tt-toast-in pointer-events-auto flex w-[min(100%,460px)] items-center gap-3 rounded-2xl border border-[#4ADE80]/45 bg-[#0F1A14]/95 px-3.5 py-2.5 text-left shadow-[0_14px_40px_-12px_rgba(74,222,128,0.5)] backdrop-blur focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4ADE80]/70"
      aria-label={`${toast.payer.name} paid ${namedOwner ? toast.owner.name : 'you'} ${money(toast.amount)} at ${toast.site}. Dismiss.`}
    >
      <span className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-[#0B0D11]" style={{ background: color, boxShadow: `0 0 10px ${color}` }} aria-hidden="true" />
      <span className="min-w-0 flex-1 text-sm leading-snug text-[#E2E8F0]">
        <span className="font-bold" style={{ color }}>
          {toast.payer.name}
        </span>{' '}
        landed on <span className="font-semibold text-white">{toast.site}</span> and paid{' '}
        {namedOwner ? <span className="font-semibold text-white">{toast.owner.name}</span> : 'you'} <span className="font-bold text-white">{money(toast.amount)}</span>
      </span>
      <span className="shrink-0 rounded-full bg-[#4ADE80] px-2.5 py-1 font-mono text-sm font-extrabold text-[#052E16]">+{money(toast.amount)}</span>
    </button>
  );
}

/**
 * @param {object} props
 * @param {object} props.game
 * @param {(player: object) => boolean} props.isMine seats this device plays
 * @param {boolean} props.namedOwner say "paid Ada" instead of "paid you" (pass-and-play with several humans)
 */
export default function IncomeToasts({ game, isMine, namedOwner = false }) {
  const newest = lastSeq(game.ledger);
  const [seen, setSeen] = useState(newest); // fees already in the ledger when the table opened stay quiet
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((key) => setToasts((list) => list.filter((x) => x.key !== key)), []);

  if (newest > seen) {
    const fresh = incomeSince(game, seen, isMine);
    setSeen(newest);
    if (fresh.length) setToasts((list) => [...list, ...fresh].slice(-MAX_TOASTS));
  }

  if (!toasts.length) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-14 z-30 flex flex-col items-center gap-2 px-2" aria-live="polite">
      {toasts.map((t) => (
        <Toast key={t.key} toast={t} namedOwner={namedOwner} onDismiss={dismiss} />
      ))}
    </div>
  );
}
