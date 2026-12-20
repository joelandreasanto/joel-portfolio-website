/* ============================================================================
   TOURIST TRAP — PAYMENT DRAWER (Section 3)
   Tap bills onto the counter until they reach or exceed the amount; the bank
   returns exact change. Optional "Exact Match" quick-pay (lobby toggle).

   Patch 3: when the bill is more than the cash in hand, the Raise Cash list
   (RaiseCash.jsx) offers every sellable VIP tier and mortgageable site
   right here, one click each, so nobody has to leave the drawer to pay.
   ============================================================================ */

import { useMemo, useState } from 'react';
import { DENOMINATIONS } from '../../config/rules.js';
import { billsTotal, emptyBills, exactMatch, greedyBills } from '../../engine/banking.js';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import Modal from '../common/Modal.jsx';
import BillTray from './BillTray.jsx';
import RaiseCash from './RaiseCash.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

function DrawerBody({ amount, reason, recipientLabel, payerName, wallet, exactMatchEnabled, optional, onPay, onCancel, canBankrupt, onBankrupt, onOpenPortfolio, raiseCash = null }) {
  const [counter, setCounter] = useState(emptyBills);
  const handed = billsTotal(counter);
  const cash = billsTotal(wallet);
  const remaining = useMemo(() => {
    const out = {};
    for (const d of DENOMINATIONS) out[d] = (wallet[d] || 0) - (counter[d] || 0);
    return out;
  }, [wallet, counter]);
  const change = Math.max(0, handed - amount);
  const covered = handed >= amount;
  const short = cash < amount;

  const add = (d) => {
    if (covered || remaining[d] <= 0) return;
    setCounter((c) => ({ ...c, [d]: (c[d] || 0) + 1 }));
  };
  const remove = (d) => setCounter((c) => ({ ...c, [d]: Math.max(0, (c[d] || 0) - 1) }));
  const quick = () => {
    const pick = exactMatch(wallet, amount);
    if (pick) setCounter(pick);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-[#2A303B] bg-[#0F1217] px-4 py-3">
        <div>
          <MicroLabel>{payerName} owes {recipientLabel}</MicroLabel>
          <p className="mt-0.5 text-3xl font-bold tracking-tight text-[#F1F5F9]">{money(amount)}</p>
          <p className="mt-0.5 text-xs text-[#94A3B8]">{reason}</p>
        </div>
        <div className="text-right">
          <MicroLabel>On the counter</MicroLabel>
          <p className={`text-xl font-semibold ${covered ? 'text-[#5EEAD4]' : 'text-[#CBD5E1]'}`}>{money(handed)}</p>
          <p className="text-xs text-[#94A3B8]">{covered ? (change ? `Bank returns ${money(change)} change` : 'Exact amount') : `${money(amount - handed)} to go`}</p>
        </div>
      </div>

      <div className="min-h-[76px] rounded-xl border border-dashed border-[#2A303B] bg-[#14171D] p-3">
        <div className="mb-2 flex items-center justify-between">
          <MicroLabel tone="dim">Counter · tap a bill to take it back</MicroLabel>
          {handed > 0 && (
            <button type="button" className="text-xs text-[#94A3B8] hover:text-white" onClick={() => setCounter(emptyBills())}>
              Clear
            </button>
          )}
        </div>
        <BillTray bills={counter} onBillClick={remove} noteWidth={62} emptyText="Tap bills below to place them here" />
        {change > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#2A303B] pt-2">
            <MicroLabel tone="accent">Change</MicroLabel>
            <BillTray bills={greedyBills(change)} noteWidth={46} />
          </div>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <MicroLabel>Your bills · {money(cash - handed)} left</MicroLabel>
          {exactMatchEnabled && !short && (
            <Button size="sm" variant="ghost" onClick={quick}>
              ⚡ Exact Match
            </Button>
          )}
        </div>
        <BillTray bills={remaining} onBillClick={add} isDisabled={() => covered} noteWidth={70} emptyText="Your wallet is empty" />
      </div>

      {short && (
        <div className="rounded-xl border border-[#7F1D1D] bg-[#2A1517] p-3 text-sm text-[#FECACA]">
          <p className="font-semibold">You are {money(amount - cash)} short.</p>
          <p className="mt-1 text-xs text-[#FCA5A5]">
            Sell VIP tiers back to the bank or mortgage sites to raise the cash{canBankrupt ? ', or declare bankruptcy.' : '.'}
          </p>
          {raiseCash && <RaiseCash game={raiseCash.game} playerId={raiseCash.playerId} missing={amount - cash} onMortgage={raiseCash.onMortgage} onSellUpgrade={raiseCash.onSellUpgrade} />}
          <div className="mt-3 flex flex-wrap gap-2">
            {onOpenPortfolio && (
              <Button size="sm" variant="secondary" onClick={onOpenPortfolio}>
                Open portfolio
              </Button>
            )}
            {canBankrupt && (
              <Button size="sm" variant="danger" onClick={onBankrupt}>
                Declare bankruptcy
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2 border-t border-[#2A303B] pt-3">
        {optional && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button variant="primary" size="lg" disabled={!covered} onClick={() => onPay(counter)}>
          Pay {money(amount)}
        </Button>
      </div>
    </div>
  );
}

export default function PaymentDrawer({ open, decisionKey, onClose, ...props }) {
  return (
    <Modal open={open} onClose={props.optional ? props.onCancel : onClose} kicker="Payment Drawer" title={props.title || 'Settle up'} placement="sheet" width="max-w-xl" dismissable={Boolean(props.optional || onClose)}>
      {/* key resets the counter whenever a new payment opens */}
      <DrawerBody key={decisionKey} {...props} />
    </Modal>
  );
}
