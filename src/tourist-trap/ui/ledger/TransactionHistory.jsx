/* ============================================================================
   TOURIST TRAP — TRANSACTION HISTORY (Section 3, Financial HUD)
   Scrollable live ledger of every money movement: purchases, visitor fees,
   scams, fines, trades and bank payouts, newest first. Filter by kind or to
   the viewer's own entries, where money in and out is signed.
   ============================================================================ */

import { useState } from 'react';
import { playerColorHex } from '../../config/theme.js';
import MicroLabel from '../common/MicroLabel.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const SHOWN = 200;

/** Ledger categories ("rent" is the code name for visitor fees: tickets, hubs, utilities). */
const CATEGORY_LABELS = {
  purchase: 'Purchase',
  upgrade: 'VIP upgrade',
  unmortgage: 'Mortgage lifted',
  rent: 'Visitor fee',
  scam: 'Scam',
  fine: 'Fine',
  fee: 'Fee',
  repair: 'Repairs',
  trade: 'Trade',
  bonus: 'Allowance',
  jackpot: 'Jackpot',
  mortgage: 'Mortgage',
  sellback: 'Sell-back',
  card: 'Card',
  bankruptcy: 'Bankruptcy',
};

const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'purchases', label: 'Purchases', test: (c) => c === 'purchase' || c === 'upgrade' || c === 'unmortgage' },
  { id: 'fees', label: 'Ticket & hub fees', test: (c) => c === 'rent' },
  { id: 'scams', label: 'Scams', test: (c) => c === 'scam' },
  { id: 'fines', label: 'Fines & fees', test: (c) => c === 'fine' || c === 'fee' || c === 'repair' },
  { id: 'trades', label: 'Trades', test: (c) => c === 'trade' },
  { id: 'payouts', label: 'Payouts & other', test: (c) => ['bonus', 'jackpot', 'mortgage', 'sellback', 'card', 'bankruptcy'].includes(c) },
];

function Party({ game, party }) {
  if (party.kind === 'player') {
    const p = game.players.find((pl) => pl.id === party.id);
    return (
      <span className="inline-flex items-center gap-1 text-[#CBD5E1]">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: p ? playerColorHex(p.color) : '#64748B' }} aria-hidden="true" />
        {p?.name ?? 'Traveler'}
      </span>
    );
  }
  return <span className="text-[#94A3B8]">{party.kind === 'pool' ? 'Lounge pool' : 'Bank'}</span>;
}

export default function TransactionHistory({ game, viewerId }) {
  const [filter, setFilter] = useState('all');
  const [mine, setMine] = useState(false);
  const test = FILTERS.find((f) => f.id === filter).test;
  const involves = (e) => (e.from.kind === 'player' && e.from.id === viewerId) || (e.to.kind === 'player' && e.to.id === viewerId);
  const rows = game.ledger.filter((e) => test(e.category) && (!mine || involves(e)));
  const shown = rows.slice(-SHOWN).reverse();

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full border px-2 py-0.5 text-[11px] transition-colors ${filter === f.id ? 'border-[#5EEAD4] bg-[#5EEAD4]/10 text-[#5EEAD4]' : 'border-[#2A303B] text-[#94A3B8] hover:text-white'}`}
          >
            {f.label}
          </button>
        ))}
      </div>
      {viewerId && (
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#94A3B8]">
          <input type="checkbox" className="h-3.5 w-3.5 accent-[#5EEAD4]" checked={mine} onChange={(e) => setMine(e.target.checked)} />
          Only my transactions
        </label>
      )}

      {shown.length === 0 ? (
        <p className="py-4 text-center text-xs text-[#64748B]">Nothing here yet.</p>
      ) : (
        <ol className="tt-scroll max-h-80 divide-y divide-[#1E2229] overflow-y-auto pr-1">
          {shown.map((e) => {
            const out = mine && e.from.kind === 'player' && e.from.id === viewerId;
            const inc = mine && e.to.kind === 'player' && e.to.id === viewerId;
            const amountClass = out ? 'text-[#FCA5A5]' : inc ? 'text-[#A7F3D0]' : 'text-[#F1F5F9]';
            return (
              <li key={e.seq} className="flex items-start gap-2 py-1.5 text-xs">
                <span className="w-7 shrink-0 pt-px font-mono text-[10px] text-[#64748B]">R{e.round}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5">
                    <MicroLabel tone="dim">{CATEGORY_LABELS[e.category] || e.category}</MicroLabel>
                    <Party game={game} party={e.from} />
                    <span className="text-[#64748B]">→</span>
                    <Party game={game} party={e.to} />
                  </div>
                  <p className="truncate text-[#94A3B8]" title={e.reason}>
                    {e.reason}
                  </p>
                </div>
                <span className={`shrink-0 font-mono tabular-nums ${amountClass}`}>
                  {e.amount ? `${out ? '−' : inc ? '+' : ''}${money(e.amount)}` : 'swap'}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {rows.length > SHOWN && <p className="text-center text-[10px] text-[#64748B]">Showing the latest {SHOWN} of {rows.length}.</p>}
    </div>
  );
}
