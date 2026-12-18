/* ============================================================================
   TOURIST TRAP — ANYTIME CURRENCY EXCHANGE DESK (Section 3)
   Break a bill into smaller ones or combine bills into larger ones at any
   time, even during other players' turns.
   ============================================================================ */

import { useMemo, useState } from 'react';
import { DENOMINATIONS } from '../../config/rules.js';
import { billsCount, billsTotal, breakOptions, emptyBills, greedyBills } from '../../engine/banking.js';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import Modal from '../common/Modal.jsx';
import Banknote from './Banknote.jsx';
import BillTray from './BillTray.jsx';

function BreakTab({ wallet, onExchange }) {
  const [picked, setPicked] = useState(null);
  const breakable = DENOMINATIONS.filter((d) => d > 1 && (wallet[d] || 0) > 0);
  return (
    <div className="space-y-4">
      <div>
        <MicroLabel>Pick a bill to break</MicroLabel>
        <div className="mt-2 flex flex-wrap gap-3">
          {breakable.length ? (
            breakable.map((d) => <Banknote key={d} denomination={d} width={72} selected={picked === d} onClick={() => setPicked(d)} />)
          ) : (
            <p className="text-sm text-[#64748B]">Nothing to break: you only hold $1 bills.</p>
          )}
        </div>
      </div>
      {picked && (
        <div className="tt-fade-in">
          <MicroLabel>Break ${picked} into</MicroLabel>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {breakOptions(picked).map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  onExchange({ [picked]: 1 }, opt.bills);
                  setPicked((wallet[picked] || 0) > 1 ? picked : null);
                }}
                className="rounded-xl border border-[#2A303B] bg-[#1E2229] p-2 text-left hover:border-[#5EEAD4]/60"
              >
                <span className="text-sm font-medium text-[#F1F5F9]">{opt.label}</span>
                <BillTray bills={opt.bills} noteWidth={38} className="mt-2" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CombineTab({ wallet, onExchange }) {
  const [counter, setCounter] = useState(emptyBills);
  const total = billsTotal(counter);
  const remaining = useMemo(() => {
    const out = {};
    for (const d of DENOMINATIONS) out[d] = (wallet[d] || 0) - (counter[d] || 0);
    return out;
  }, [wallet, counter]);
  const largestPicked = DENOMINATIONS.find((d) => (counter[d] || 0) > 0) || 0;
  const targets = DENOMINATIONS.filter((d) => d > largestPicked && total > 0 && total % d === 0);
  const fewest = greedyBills(total);
  const canSimplify = total > 0 && billsCount(fewest) < billsCount(counter);

  const commit = (receive) => {
    onExchange(counter, receive);
    setCounter(emptyBills());
  };

  return (
    <div className="space-y-4">
      <div className="min-h-[70px] rounded-xl border border-dashed border-[#2A303B] bg-[#14171D] p-3">
        <MicroLabel tone="dim">Selected · ${total}</MicroLabel>
        <BillTray
          bills={counter}
          onBillClick={(d) => setCounter((c) => ({ ...c, [d]: c[d] - 1 }))}
          noteWidth={56}
          className="mt-2"
          emptyText="Tap bills below to select them"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {targets.map((d) => (
          <Button key={d} size="sm" variant="primary" onClick={() => commit({ [d]: total / d })}>
            Combine into {total / d} × ${d}
          </Button>
        ))}
        {canSimplify && !targets.length && (
          <Button size="sm" variant="primary" onClick={() => commit(fewest)}>
            Combine into fewest bills
          </Button>
        )}
        {total > 0 && !targets.length && !canSimplify && <p className="text-xs text-[#64748B]">These bills are already as compact as they get.</p>}
      </div>
      <div>
        <MicroLabel>Your bills</MicroLabel>
        <BillTray bills={remaining} onBillClick={(d) => setCounter((c) => ({ ...c, [d]: (c[d] || 0) + 1 }))} noteWidth={64} className="mt-2" />
      </div>
    </div>
  );
}

export default function ExchangeDesk({ open, onClose, wallet, playerName, onExchange }) {
  const [tab, setTab] = useState('break');
  return (
    <Modal open={open} onClose={onClose} kicker="Currency Exchange Desk" title={`${playerName}'s wallet`} width="max-w-xl">
      <div className="mb-4 inline-flex rounded-xl border border-[#2A303B] bg-[#0F1217] p-1">
        {[
          ['break', 'Break a bill'],
          ['combine', 'Combine bills'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg px-3 py-1.5 text-sm ${tab === id ? 'bg-[#1E2229] text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-white'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'break' ? <BreakTab wallet={wallet} onExchange={onExchange} /> : <CombineTab wallet={wallet} onExchange={onExchange} />}
      <p className="mt-4 text-xs text-[#64748B]">The exchange desk is open around the clock, even during other travelers' turns. No fees.</p>
    </Modal>
  );
}
