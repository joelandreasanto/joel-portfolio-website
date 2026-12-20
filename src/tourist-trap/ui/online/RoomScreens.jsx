/* ============================================================================
   TOURIST TRAP — ROOM SCREENS
   The full-screen moments around a room: connecting, boarding, the "take a
   seat" card for someone who opened an invite link, and clear dead ends
   (room not found, trip departed, room full, other version, no setup) with
   a way back to the lobby.
   ============================================================================ */

import { useState } from 'react';
import { playerColorHex } from '../../config/theme.js';
import { NAME_MAX, cleanName, sanitizeIdentity } from '../../net/roomModel.js';
import { portfolioHref } from '../../net/roomCodes.js';
import TokenBadge from '../board/TokenPiece.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import { ColorSwatches, TokenSelect } from '../lobby/SeatPickers.jsx';

const NONE = new Set();

const ERROR_TITLES = {
  'not-found': 'Room not found',
  departed: 'This trip has departed',
  full: 'This room is full',
  version: 'A newer version is out',
  unavailable: 'Online rooms aren’t available',
  removed: 'Your seat was freed',
  closed: 'Room closed',
  'auth/operation-not-allowed': 'Online rooms aren’t switched on',
  'auth/admin-restricted-operation': 'Online rooms aren’t switched on',
};

/** Network-type failures are worth another try; dead ends are not. */
const RETRYABLE = (code) => !['not-found', 'departed', 'full', 'version', 'unavailable', 'removed', 'closed'].includes(code);

function Shell({ code, children }) {
  return (
    <div className="tt-root flex min-h-screen flex-col bg-[#0B0D11] text-[#F1F5F9]">
      <header className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-6">
        <a href={portfolioHref()} className="shrink-0 whitespace-nowrap rounded-lg border border-[#2A303B] px-2.5 py-1 text-xs text-[#94A3B8] hover:border-[#5EEAD4]/60 hover:text-white">
          ← Portfolio
        </a>
        {code && <MicroLabel tone="dim">Room {code}</MicroLabel>}
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="tt-fade-in w-full max-w-md rounded-2xl border border-[#2A303B] bg-[#181C22] p-5 sm:p-6">{children}</div>
      </main>
    </div>
  );
}

/** "Connecting…" style screen with the waiting dots. */
export function RoomBusy({ code, title, message }) {
  return (
    <Shell code={code}>
      <MicroLabel tone="accent">Tourist Trap · online</MicroLabel>
      <h1 className="mt-1 flex items-center gap-3 text-xl font-bold text-[#F1F5F9]">
        {title}
        <span className="tt-dots inline-flex gap-1" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </h1>
      {message && <p className="mt-2 text-sm text-[#94A3B8]">{message}</p>}
    </Shell>
  );
}

/** A room problem with a way out (and a retry when it might be temporary). */
export function RoomProblem({ code, error, onBack, onRetry, children = null }) {
  const kind = error?.code ?? 'unknown';
  return (
    <Shell code={code}>
      <MicroLabel tone="accent">Tourist Trap · online</MicroLabel>
      <h1 className="mt-1 text-xl font-bold text-[#F1F5F9]">{ERROR_TITLES[kind] ?? 'Connection problem'}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{error?.message ?? 'Something went wrong with the online room.'}</p>
      {children && <div className="mt-4">{children}</div>}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="primary" onClick={onBack}>
          Back to the lobby
        </Button>
        {RETRYABLE(kind) && onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
        {kind === 'version' && (
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Reload page
          </Button>
        )}
      </div>
    </Shell>
  );
}

/** Someone opened an invite link: pick a name and a look, then sit down. */
export function SeatForm({ code, initial, onJoin, onBack }) {
  const start = sanitizeIdentity(initial, '');
  const [name, setName] = useState(cleanName(initial?.name));
  const [token, setToken] = useState(start.token);
  const [color, setColor] = useState(start.color);
  const [error, setError] = useState(null);

  const submit = (e) => {
    e.preventDefault();
    const clean = cleanName(name);
    if (!clean) {
      setError('Pick a name so the table knows who you are.');
      return;
    }
    onJoin({ name: clean, token, color });
  };

  return (
    <Shell code={code}>
      <form onSubmit={submit}>
        <MicroLabel tone="accent">You’re invited</MicroLabel>
        <h1 className="mt-1 text-xl font-bold text-[#F1F5F9]">
          Join room <span className="font-mono tracking-[0.2em] text-[#5EEAD4]">{code}</span>
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">Choose how the table sees you. If someone already has your token or color, you get the next free one.</p>

        <div className="mt-4 flex items-center gap-3">
          <TokenBadge token={token} color={playerColorHex(color)} size={40} />
          <label className="block min-w-0 flex-1">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-[#94A3B8]">Your name</span>
            <input
              value={name}
              maxLength={NAME_MAX}
              onChange={(e) => setName(e.target.value)}
              placeholder="How friends see you"
              autoComplete="nickname"
              className="w-full rounded-lg border border-[#2A303B] bg-[#0F1217] px-2.5 py-2 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#5EEAD4]/60 focus:outline-none"
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <TokenSelect value={token} taken={NONE} onChange={setToken} label="Your token" className="basis-full sm:basis-auto" />
          <ColorSwatches value={color} taken={NONE} onChange={setColor} label="Your color" />
        </div>
        {error && <p className="mt-3 rounded-lg bg-[#2A1517] px-3 py-1.5 text-xs text-[#FCA5A5]">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button type="submit" variant="primary">
            Take a seat
          </Button>
          <Button variant="ghost" onClick={onBack}>
            Not now
          </Button>
        </div>
      </form>
    </Shell>
  );
}
