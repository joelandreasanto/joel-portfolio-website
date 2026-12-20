/* ============================================================================
   TOURIST TRAP — FINANCIAL HUD (Section 3)
   Current Cash (liquid bills) · Portfolio Value (base value + VIP upgrades
   − mortgages) · Net Worth, the bill tray, keepable cards and vouchers, and
   the always-open Exchange Desk, Passport and Trade & Offer Table. (The
   Transaction History lives in the Ledger tab.)
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import { cashOfPlayer, keepCount, portfolioValue, vouchersHeldBy } from '../../engine/selectors.js';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import BillTray from '../wallet/BillTray.jsx';
import CashDeltas from './CashDeltas.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

export default function FinancialHUD({ game, playerId, humans, onSwitchViewer, onOpenExchange, onOpenPassport, onOpenTrade, locked }) {
  const p = game.players.find((pl) => pl.id === playerId);
  if (!p) {
    return <p className="text-sm text-[#64748B]">All travelers are bots: sit back and watch the trip.</p>;
  }
  const cash = cashOfPlayer(p);
  const portfolio = portfolioValue(game, p.id);
  const tele = keepCount(p, 'teleferico');
  const imm = keepCount(p, 'immunity');
  const vouchers = vouchersHeldBy(game, p.id).reduce((n, v) => n + v.uses, 0);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <MicroLabel>
          Wallet · <span style={{ color: playerColorHex(p.color) }}>{p.name}</span>
        </MicroLabel>
        {humans.length > 1 && (
          <select
            value={p.id}
            disabled={locked}
            onChange={(e) => onSwitchViewer(e.target.value)}
            className="rounded-lg border border-[#2A303B] bg-[#0F1217] px-2 py-1 text-xs text-[#CBD5E1] disabled:opacity-50"
            aria-label="Show wallet of"
            title={locked ? 'Locked to the traveler who must act' : 'Show another traveler’s wallet'}
          >
            {humans.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#2A303B] bg-[#0F1217] p-2">
          <MicroLabel tone="dim">Cash</MicroLabel>
          <p className="relative inline-block font-mono text-base font-semibold text-[#5EEAD4]">
            {money(cash)}
            <CashDeltas key={p.id} value={cash} className="left-0 bottom-full mb-0.5" />
          </p>
        </div>
        <div className="rounded-xl border border-[#2A303B] bg-[#0F1217] p-2">
          <MicroLabel tone="dim">Portfolio</MicroLabel>
          <p className="font-mono text-base font-semibold text-[#F1F5F9]">{money(portfolio)}</p>
        </div>
        <div className="rounded-xl border border-[#2A303B] bg-[#0F1217] p-2">
          <MicroLabel tone="dim">Net worth</MicroLabel>
          <p className="font-mono text-base font-semibold text-[#F1F5F9]">{money(cash + portfolio)}</p>
        </div>
      </div>
      <BillTray bills={p.wallet} noteWidth={58} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={onOpenExchange} disabled={p.bankrupt}>
          💱 Exchange desk
        </Button>
        <Button size="sm" variant="secondary" onClick={() => onOpenPassport(p.id)}>
          🛂 Passport {p.redFlags.length ? `· 🚩${p.redFlags.length}` : ''}
        </Button>
        <Button size="sm" variant="secondary" onClick={onOpenTrade} disabled={p.bankrupt || game.status !== 'playing'}>
          🤝 Trade
        </Button>
        {tele > 0 && <span className="rounded-full border border-[#5EEAD4]/40 px-2 py-0.5 text-xs text-[#5EEAD4]">🚡 Teleférico Pass ×{tele}</span>}
        {imm > 0 && <span className="rounded-full border border-[#5EEAD4]/40 px-2 py-0.5 text-xs text-[#5EEAD4]">🛡️ Diplomatic Immunity ×{imm}</span>}
        {vouchers > 0 && (
          <span className="rounded-full border border-[#E8B75A]/40 px-2 py-0.5 text-xs text-[#F2D394]" title="Free visits from Free-Stay Vouchers (see the Trades tab)">
            🎟️ {vouchers} free visit{vouchers === 1 ? '' : 's'}
          </span>
        )}
      </div>
    </div>
  );
}
