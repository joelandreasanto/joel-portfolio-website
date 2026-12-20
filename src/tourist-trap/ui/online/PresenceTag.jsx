/* ============================================================================
   TOURIST TRAP — PRESENCE TAG
   Whether an online traveler is connected: a status dot that always comes
   with words (never color alone). Compact mode drops the word "Online" and
   keeps it for screen readers.
   ============================================================================ */

const STATES = {
  online: { dot: 'bg-[#4ADE80]', text: 'text-[#86EFAC]' },
  away: { dot: 'tt-pulse bg-[#FBBF24]', text: 'text-[#FDE68A]' },
  autopilot: { dot: 'bg-[#94A3B8]', text: 'text-[#CBD5E1]' },
};

const TITLES = {
  online: 'Connected',
  away: 'Lost connection: their seat waits for them',
  autopilot: 'Away: the autopilot rolls and pays for them until they return',
};

/**
 * @param {object} props
 * @param {boolean} props.online
 * @param {boolean} [props.autopilot]  away long enough for the autopilot to take over
 * @param {string} [props.awayLabel]   wording while offline (waiting room: "Offline")
 * @param {boolean} [props.compact]
 */
export default function PresenceTag({ online, autopilot = false, awayLabel = 'Reconnecting', compact = false }) {
  const state = online ? 'online' : autopilot ? 'autopilot' : 'away';
  const label = state === 'online' ? 'Online' : state === 'autopilot' ? 'Autopilot' : awayLabel;
  const style = STATES[state];
  const hideWord = compact && state === 'online';
  return (
    <span className={`inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider ${style.text}`} title={TITLES[state]}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />
      <span className={hideWord ? 'sr-only' : ''}>{label}</span>
    </span>
  );
}
