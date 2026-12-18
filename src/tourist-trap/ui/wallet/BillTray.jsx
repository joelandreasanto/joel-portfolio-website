/* ============================================================================
   TOURIST TRAP — BILL TRAY
   A player's physical bills as stacked notes with counts. Tappable when used
   inside the Payment Drawer or the Exchange Desk.
   ============================================================================ */

import { DENOMINATIONS } from '../../config/rules.js';
import Banknote from './Banknote.jsx';

export default function BillTray({ bills, onBillClick, isDisabled, showEmpty = false, noteWidth = 70, emptyText = 'No bills', className = '' }) {
  const visible = DENOMINATIONS.filter((d) => showEmpty || (bills[d] || 0) > 0);
  if (!visible.length) return <p className="py-3 text-center text-xs text-[#64748B]">{emptyText}</p>;
  return (
    <div className={`flex flex-wrap gap-x-3 gap-y-3 ${className}`}>
      {visible.map((d) => {
        const count = bills[d] || 0;
        const disabled = count === 0 || (isDisabled ? isDisabled(d) : false);
        const layers = Math.min(3, count);
        return (
          <div key={d} className="relative" style={{ paddingRight: (layers - 1) * 3, paddingTop: (layers - 1) * 3 }}>
            {Array.from({ length: Math.max(0, layers - 1) }, (_, i) => (
              <span
                key={i}
                className="absolute rounded-[6px] border border-black/20"
                style={{
                  left: (i + 1) * 3,
                  top: (layers - 2 - i) * 3,
                  width: noteWidth,
                  height: (noteWidth * 58) / 120,
                  background: 'rgba(241,245,249,0.12)',
                }}
              />
            ))}
            <Banknote
              denomination={d}
              width={noteWidth}
              muted={count === 0}
              onClick={onBillClick && !disabled ? () => onBillClick(d) : undefined}
              title={`$${d} × ${count}`}
            />
            <span className="absolute -right-1.5 -top-1.5 min-w-[22px] rounded-full border border-[#2A303B] bg-[#0B0D11] px-1.5 py-0.5 text-center font-mono text-[10px] font-semibold text-[#F1F5F9]">
              ×{count}
            </span>
          </div>
        );
      })}
    </div>
  );
}
