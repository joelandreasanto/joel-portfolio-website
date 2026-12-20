/* ============================================================================
   TOURIST TRAP — CHOICE BUTTON (Patch 4A)
   A two-line button for choice prompts: what you do on the first line, and
   exactly what it costs on the second ("Owned by Nia · Pay $80 ticket"), so
   no option ever walks a traveler into a surprise fee.
   ============================================================================ */

const TONES = {
  fee: 'text-[#FCA5A5]',
  risk: 'text-[#FDE68A]',
  buy: 'text-[#5EEAD4]',
  good: 'text-[#86EFAC]',
  own: 'text-[#A5B4FC]',
  free: 'text-[#94A3B8]',
};

/**
 * @param {object} props
 * @param {React.ReactNode} props.label the action
 * @param {string} [props.detail] ownership and immediate cost
 * @param {keyof typeof TONES} [props.tone] colours the detail line
 * @param {boolean} [props.primary]
 */
export default function ChoiceButton({ label, detail, tone = 'free', primary = false, disabled = false, onClick, className = '' }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70 disabled:cursor-not-allowed disabled:opacity-40 ${
        primary ? 'border-[#5EEAD4]/60 bg-[#5EEAD4]/[0.12] hover:bg-[#5EEAD4]/20' : 'border-[#2A303B] bg-[#1E2229] hover:border-[#5EEAD4]/60'
      } ${className}`}
    >
      <span className="text-sm font-semibold text-[#F1F5F9]">{label}</span>
      {detail && <span className={`mt-0.5 text-xs leading-snug ${TONES[tone] ?? TONES.free}`}>{detail}</span>}
    </button>
  );
}
