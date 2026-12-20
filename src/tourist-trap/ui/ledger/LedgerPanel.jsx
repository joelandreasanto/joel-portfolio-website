/* ============================================================================
   TOURIST TRAP — LEDGER TAB
   Everything the system records, in one place: the Trip log (dice rolls,
   purchases, visitor fees, cards, jail, headlines, trades, auctions) and the
   Transaction History of every money movement. The Chat tab keeps only what
   travelers actually say.
   ============================================================================ */

import { useState } from 'react';
import EventFeed from '../hud/EventFeed.jsx';
import TransactionHistory from './TransactionHistory.jsx';

const VIEWS = [
  { id: 'log', label: 'Trip log' },
  { id: 'money', label: 'Transactions' },
];

export default function LedgerPanel({ game, viewerId }) {
  const [view, setView] = useState('log');
  return (
    <div className="space-y-2">
      <div className="flex gap-1 rounded-lg border border-[#2A303B] bg-[#0F1217] p-0.5" role="group" aria-label="Ledger view">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => setView(v.id)}
            className={`flex-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${view === v.id ? 'bg-[#1E2229] text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-white'}`}
          >
            {v.label}
          </button>
        ))}
      </div>
      {view === 'log' ? <EventFeed game={game} /> : <TransactionHistory game={game} viewerId={viewerId} />}
    </div>
  );
}
