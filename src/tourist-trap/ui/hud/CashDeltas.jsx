/* ============================================================================
   TOURIST TRAP — FLOATING CASH DELTAS (Patch 4A)
   Animated +$X / −$X chips that float up beside a wallet figure whenever
   the cash behind it changes. Drop it inside a `relative` box next to the
   number it explains.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { PACE } from '../../config/pacing.js';

const LIFE_MS = PACE.cashDeltaMs;
const money = (n) => `$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;

let nextId = 1;

/**
 * @param {object} props
 * @param {number} props.value the cash figure being watched
 * @param {string} [props.className] placement of the chip column
 * @param {'sm'|'md'} [props.size]
 */
export default function CashDeltas({ value, className = 'left-full top-0 ml-1.5', size = 'md' }) {
  const [last, setLast] = useState(value);
  const [chips, setChips] = useState([]);
  if (value !== last) {
    const delta = value - last;
    setLast(value);
    setChips((list) => [...list.slice(-2), { id: nextId++, delta }]);
  }

  const newest = chips.length ? chips[chips.length - 1].id : 0;
  useEffect(() => {
    if (!newest) return undefined;
    // Older chips have finished floating by then: clear everything up to the newest.
    const t = setTimeout(() => setChips((list) => list.filter((c) => c.id > newest)), LIFE_MS);
    return () => clearTimeout(t);
  }, [newest]);

  if (!chips.length) return null;
  return (
    <span className={`pointer-events-none absolute z-10 flex flex-col items-start gap-0.5 ${className}`} aria-live="polite">
      {chips.map((c) => (
        <span
          key={c.id}
          className={`tt-cash-float whitespace-nowrap rounded-full px-1.5 font-mono font-extrabold shadow ${size === 'sm' ? 'text-[10px] leading-4' : 'text-xs leading-5'} ${
            c.delta > 0 ? 'bg-[#4ADE80] text-[#052E16]' : 'bg-[#FB7185] text-[#3B0712]'
          }`}
        >
          {c.delta > 0 ? '+' : '−'}
          {money(c.delta)}
        </span>
      ))}
    </span>
  );
}
