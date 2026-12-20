/* ============================================================================
   TOURIST TRAP — SEGMENTED CONTROL
   A small floating pill group for the board overlays (2D / 3D, camera mode,
   shadows). Each option is a toggle button with aria-pressed.
   ============================================================================ */

/**
 * @param {object} props
 * @param {string} props.label accessible name of the group
 * @param {{id:string, label:string, title?:string, disabled?:boolean}[]} props.options
 * @param {string} props.value selected option id
 * @param {(id:string)=>void} props.onChange
 * @param {string} [props.prefix] small caption shown before the options
 */
export default function SegmentedControl({ label, options, value, onChange, prefix }) {
  return (
    <div role="group" aria-label={label} className="flex items-center rounded-xl border border-[#2A303B] bg-[#0B0D11]/80 p-0.5 backdrop-blur">
      {prefix && <span className="hidden px-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B] sm:inline">{prefix}</span>}
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          title={o.title ?? (prefix ? `${prefix}: ${o.label}` : undefined)}
          disabled={o.disabled}
          onClick={() => onChange(o.id)}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70 disabled:cursor-not-allowed disabled:opacity-40 ${
            value === o.id ? 'bg-[#1E2229] text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-white'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
