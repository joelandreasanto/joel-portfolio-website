/* ============================================================================
   TOURIST TRAP — SEAT PICKERS
   The brass token dropdown and the enamel color swatches for a seat. Tokens
   and colors someone else already holds are disabled. Shared by the local
   lobby's seat rows and the online waiting room.
   ============================================================================ */

import { PLAYER_COLORS } from '../../config/theme.js';
import { TOKENS } from '../../data/tokens.js';

/**
 * @param {object} props
 * @param {string} props.value   token id
 * @param {Set<string>} props.taken  token ids held by other seats
 * @param {(id: string) => void} props.onChange
 * @param {string} props.label   accessible name
 */
export function TokenSelect({ value, taken, onChange, label, className = '' }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className={`min-w-0 rounded-lg border border-[#2A303B] bg-[#0F1217] px-2 py-1 text-xs text-[#CBD5E1] focus:border-[#5EEAD4]/60 focus:outline-none ${className}`}
    >
      {TOKENS.map((t) => (
        <option key={t.id} value={t.id} disabled={taken.has(t.id)}>
          {t.name}
        </option>
      ))}
    </select>
  );
}

/**
 * @param {object} props
 * @param {string} props.value   color key
 * @param {Set<string>} props.taken  color keys held by other seats
 * @param {(key: string) => void} props.onChange
 * @param {string} props.label   accessible name of the group
 */
export function ColorSwatches({ value, taken, onChange, label }) {
  return (
    <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={label}>
      {PLAYER_COLORS.map((c) => {
        const isTaken = taken.has(c.key);
        const active = value === c.key;
        return (
          <button
            key={c.key}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={c.name}
            title={isTaken ? `${c.name} (taken)` : c.name}
            disabled={isTaken}
            onClick={() => onChange(c.key)}
            className={`h-5 w-5 rounded-full border-2 transition-transform disabled:cursor-not-allowed disabled:opacity-20 ${active ? 'scale-110 border-white' : 'border-transparent hover:scale-110'}`}
            style={{ backgroundColor: c.hex }}
          />
        );
      })}
    </div>
  );
}
