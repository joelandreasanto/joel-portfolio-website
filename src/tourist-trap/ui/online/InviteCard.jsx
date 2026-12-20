/* ============================================================================
   TOURIST TRAP — INVITE CARD (Section 9: room codes + shareable links)
   The room code in large type and the invite link (?room=CODE), each one
   tap to copy, plus the phone's share sheet where the browser has one.
   ============================================================================ */

import { useRef, useState } from 'react';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';

const COPIED_MS = 1800;

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Older browsers and non-secure origins: fall back to a hidden textarea.
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy failed');
}

export default function InviteCard({ code, invite }) {
  const [copied, setCopied] = useState(null); // 'code' | 'link' | 'failed'
  const timer = useRef(null);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copy = async (text, what) => {
    clearTimeout(timer.current);
    try {
      await copyText(text);
      setCopied(what);
    } catch {
      setCopied('failed');
    }
    timer.current = setTimeout(() => setCopied(null), COPIED_MS);
  };

  const share = () => {
    navigator.share({ title: 'Tourist Trap', text: `Join my Tourist Trap room ${code}`, url: invite }).catch(() => {});
  };

  return (
    <section className="tt-fade-in grid gap-4 rounded-2xl border border-[#5EEAD4]/40 bg-[#5EEAD4]/[0.05] p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:p-5">
      <div>
        <MicroLabel tone="accent">Room code</MicroLabel>
        <button
          type="button"
          onClick={() => copy(code, 'code')}
          className="mt-1 block rounded-lg font-mono text-4xl font-extrabold tracking-[0.3em] text-[#F1F5F9] hover:text-[#5EEAD4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70"
          title="Copy the room code"
          aria-label={`Room code ${code.split('').join(' ')}, copy`}
        >
          {code}
        </button>
        <span className="mt-0.5 block h-4 text-[11px] text-[#5EEAD4]" aria-live="polite">
          {copied === 'code' ? 'Code copied' : ''}
        </span>
      </div>
      <div className="min-w-0">
        <MicroLabel>Invite link</MicroLabel>
        <div className="mt-1 flex flex-wrap gap-2">
          <input
            readOnly
            value={invite}
            onFocus={(e) => e.target.select()}
            aria-label="Invite link"
            className="min-w-0 flex-1 basis-56 rounded-lg border border-[#2A303B] bg-[#0F1217] px-2.5 py-2 font-mono text-xs text-[#CBD5E1] focus:border-[#5EEAD4]/60 focus:outline-none"
          />
          <Button variant="primary" onClick={() => copy(invite, 'link')}>
            {copied === 'link' ? 'Copied ✓' : 'Copy link'}
          </Button>
          {canShare && (
            <Button variant="secondary" onClick={share}>
              Share…
            </Button>
          )}
        </div>
        <p className="mt-2 text-xs leading-snug text-[#94A3B8]" aria-live="polite">
          {copied === 'failed'
            ? 'Couldn’t copy here: select the link above and copy it by hand.'
            : 'Friends open the link, or type the code in the lobby, and pick a name. Start once everyone is seated.'}
        </p>
      </div>
    </section>
  );
}
