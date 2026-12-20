/* ============================================================================
   TOURIST TRAP — COLLAPSED SIDEBAR RAIL (desktop)
   When the right panel is folded away the board takes almost the whole
   screen, and this slim rail keeps the essentials in reach: Expand, the
   turn's main action (Roll / End turn, or a nudge to open a decision) and
   the viewer's cash, with badges for unread chat and waiting offers.
   ============================================================================ */

import CashDeltas from './CashDeltas.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

function RailButton({ onClick, label, title, tone = 'ghost', disabled = false, children, badge = 0 }) {
  const tones = {
    primary: 'border-[#5EEAD4] bg-[#5EEAD4] text-[#0B0D11] shadow-[0_0_20px_-4px_rgba(94,234,212,0.7)] hover:bg-[#7FF0DF]',
    warn: 'border-[#FBBF24]/70 bg-[#FBBF24]/15 text-[#FDE68A] hover:bg-[#FBBF24]/25',
    ghost: 'border-[#2A303B] bg-[#14171D] text-[#CBD5E1] hover:border-[#5EEAD4]/60 hover:text-white',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={`relative flex w-[52px] flex-col items-center gap-0.5 rounded-xl border px-1 py-2 text-[10px] font-semibold leading-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70 disabled:cursor-default disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
      <span>{label}</span>
      {badge > 0 && (
        <span className="absolute -right-1 -top-1 min-w-[1rem] rounded-full bg-[#818CF8] px-1 text-[10px] font-bold leading-4 text-[#0B0D11]">{badge}</span>
      )}
    </button>
  );
}

/**
 * @param {object} props
 * @param {() => void} props.onExpand
 * @param {{ label: string, title: string, icon: string, tone: string, onClick: () => void }|null} props.primary
 * @param {number|null} props.cash the viewer's cash (null when nobody plays from this device)
 * @param {string|null} [props.cashOwner] whose cash it is (a new owner restarts the delta chips)
 * @param {number} [props.chatUnread]
 * @param {number} [props.offersWaiting]
 */
export default function SidebarRail({ onExpand, primary, cash, cashOwner = null, chatUnread = 0, offersWaiting = 0 }) {
  return (
    <nav className="flex h-full flex-col items-center gap-2 py-1" aria-label="Collapsed table panel">
      <RailButton onClick={onExpand} label="Expand" title="Expand the side panel" badge={chatUnread + offersWaiting}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
      </RailButton>
      {primary ? (
        <RailButton onClick={primary.onClick} label={primary.label} title={primary.title} tone={primary.tone}>
          <span className="text-base leading-none" aria-hidden="true">
            {primary.icon}
          </span>
        </RailButton>
      ) : (
        <RailButton label="Roll" title="Not your move yet" disabled>
          <span className="text-base leading-none" aria-hidden="true">
            🎲
          </span>
        </RailButton>
      )}
      {cash !== null && (
        <div className="flex w-[52px] flex-col items-center gap-0.5 rounded-xl border border-[#2A303B] bg-[#0F1217] px-0.5 py-2 text-center" title="Your cash">
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#64748B]">Cash</span>
          <span className="relative whitespace-nowrap font-mono text-[10px] font-semibold leading-tight tracking-tight text-[#5EEAD4]">
            {money(cash)}
            <CashDeltas key={cashOwner ?? 'none'} value={cash} size="sm" className="left-1/2 bottom-full mb-1 -translate-x-1/2" />
          </span>
        </div>
      )}
    </nav>
  );
}
