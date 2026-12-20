/* ============================================================================
   TOURIST TRAP — WAITING ROOM (Section 9: private rooms)
   Before departure: the invite card, the trip settings (the room host edits,
   everyone else sees them live), and the travelers with who is connected.
   Each traveler picks their own name, token and color; the host adds or
   removes bots, frees seats of people who left, and starts the trip.
   ============================================================================ */

import { useState } from 'react';
import { MAX_PLAYERS } from '../../config/rules.js';
import { playerColorHex } from '../../config/theme.js';
import { NAME_MAX, cleanName } from '../../net/roomModel.js';
import { portfolioHref } from '../../net/roomCodes.js';
import TokenBadge from '../board/TokenPiece.jsx';
import { JSMonogram, TTMonogram } from '../brand/Monogram.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import { ColorSwatches, TokenSelect } from '../lobby/SeatPickers.jsx';
import TripSettings from '../lobby/TripSettings.jsx';
import InviteCard from './InviteCard.jsx';
import PresenceTag from './PresenceTag.jsx';

function Tag({ children, tone = 'muted' }) {
  const styles = tone === 'accent' ? 'bg-[#5EEAD4]/15 text-[#5EEAD4]' : tone === 'gold' ? 'bg-[#E8B75A]/15 text-[#E8B75A]' : 'bg-[#1E2229] text-[#94A3B8]';
  return <span className={`rounded px-1 font-mono text-[9px] uppercase tracking-wider ${styles}`}>{children}</span>;
}

function RemoveButton({ label, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="shrink-0 rounded-lg p-1.5 text-[#64748B] hover:bg-[#1E2229] hover:text-[#FCA5A5]">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

/** The traveler's own seat: name (saved on blur or Enter), token and color. */
function MySeatEditor({ member, others, onChange }) {
  const [name, setName] = useState(member.name);
  const takenTokens = new Set(others.map((s) => s.token));
  const takenColors = new Set(others.map((s) => s.color));
  const commitName = () => {
    const clean = cleanName(name);
    if (!clean) setName(member.name);
    else if (clean !== member.name) onChange({ name: clean });
  };
  return (
    <div className="mt-2 space-y-2">
      <input
        value={name}
        maxLength={NAME_MAX}
        onChange={(e) => setName(e.target.value)}
        onBlur={commitName}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        aria-label="Your name"
        className="w-full rounded-lg border border-[#2A303B] bg-[#0F1217] px-2.5 py-1.5 text-sm text-[#F1F5F9] focus:border-[#5EEAD4]/60 focus:outline-none"
      />
      <div className="flex flex-wrap items-center gap-2">
        <TokenSelect value={member.token} taken={takenTokens} onChange={(token) => onChange({ token })} label="Your token" className="basis-full sm:basis-auto" />
        <ColorSwatches value={member.color} taken={takenColors} onChange={(color) => onChange({ color })} label="Your color" />
      </div>
    </div>
  );
}

export default function RoomLobby({ room }) {
  const { code, invite, notice, lobby, leave } = room;
  const { settings, isOwner, members, bots, startProblem, starting, ownerUid } = room.room;
  const [confirmLeave, setConfirmLeave] = useState(false);
  const owner = members.find((m) => m.uid === ownerUid);
  const seatCount = members.length + bots.length;
  const everyone = [...members, ...bots];

  return (
    <div className="tt-root min-h-screen bg-[#0B0D11] text-[#F1F5F9]">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-10 pt-4 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <a href={portfolioHref()} className="shrink-0 whitespace-nowrap rounded-lg border border-[#2A303B] px-2.5 py-1 text-xs text-[#94A3B8] hover:border-[#5EEAD4]/60 hover:text-white">
            ← Portfolio
          </a>
          <div className="flex items-center gap-2">
            {confirmLeave ? (
              <>
                <span className="text-xs text-[#94A3B8]">{isOwner && members.length > 1 ? 'Leave and hand the room to the next traveler?' : 'Leave this room?'}</span>
                <Button size="sm" variant="danger" onClick={leave}>
                  Leave room
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmLeave(false)}>
                  Stay
                </Button>
              </>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setConfirmLeave(true)}>
                Leave room
              </Button>
            )}
          </div>
        </header>

        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:gap-4 sm:text-left">
          <TTMonogram size={60} className="shrink-0 drop-shadow-[0_0_20px_rgba(94,234,212,0.2)]" />
          <div>
            <MicroLabel tone="accent">Private room · waiting to depart</MicroLabel>
            <h1 className="mt-1 text-3xl font-extrabold tracking-[0.12em] text-[#F1F5F9] sm:text-4xl">TOURIST TRAP</h1>
          </div>
        </div>

        <InviteCard code={code} invite={invite} />

        {notice && <p className="tt-fade-in rounded-lg bg-[#2A1517] px-3 py-2 text-sm text-[#FCA5A5]">{notice}</p>}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <section className="min-w-0 rounded-2xl border border-[#2A303B] bg-[#181C22] p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <MicroLabel>Trip settings</MicroLabel>
              <span className="text-xs text-[#64748B]">{isOwner ? 'You’re the host: changes show up for everyone' : `Set by ${owner?.name ?? 'the host'}`}</span>
            </div>
            <TripSettings settings={settings} readOnly={!isOwner} onChange={(patch) => lobby.setSettings({ ...settings, ...patch })} />
          </section>

          <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#2A303B] bg-[#181C22] p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <MicroLabel>
                Travelers · {seatCount}/{MAX_PLAYERS}
              </MicroLabel>
              <span className="text-xs text-[#64748B]">{members.length === 1 ? 'Waiting for friends to join' : `${members.length} people in the room`}</span>
            </div>

            <ul className="space-y-2">
              {members.map((m) => (
                <li key={m.uid} className={`rounded-xl border p-2.5 ${m.isMe ? 'border-[#5EEAD4]/40 bg-[#5EEAD4]/[0.04]' : 'border-[#2A303B] bg-[#14171D]'}`}>
                  <div className="flex items-center gap-2">
                    <TokenBadge token={m.token} color={playerColorHex(m.color)} size={26} dimmed={!m.online} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold" style={{ color: playerColorHex(m.color) }}>
                          {m.name}
                        </span>
                        {m.isOwner && <Tag tone="gold">Host</Tag>}
                        {m.isMe && <Tag tone="accent">You</Tag>}
                      </div>
                      <PresenceTag online={m.online} awayLabel="Offline" />
                    </div>
                    {isOwner && !m.isMe && !m.online && <RemoveButton label={`Free ${m.name}’s seat`} onClick={() => lobby.removeMember(m.uid)} />}
                  </div>
                  {m.isMe && <MySeatEditor key={m.name} member={m} others={everyone.filter((s) => s !== m)} onChange={lobby.setIdentity} />}
                </li>
              ))}
              {bots.map((b) => (
                <li key={b.key} className="flex items-center gap-2 rounded-xl border border-[#2A303B] bg-[#14171D] p-2.5">
                  <TokenBadge token={b.token} color={playerColorHex(b.color)} size={26} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold" style={{ color: playerColorHex(b.color) }}>
                    {b.name}
                  </span>
                  <Tag>Bot</Tag>
                  {isOwner && <RemoveButton label={`Remove ${b.name}`} onClick={() => lobby.removeBot(b.key)} />}
                </li>
              ))}
            </ul>

            {isOwner && seatCount < MAX_PLAYERS && (
              <Button variant="secondary" onClick={lobby.addBot} className="w-full border-dashed">
                + Add a bot
              </Button>
            )}

            <div className="rounded-xl border border-[#2A303B] bg-[#14171D] p-3 text-xs leading-snug text-[#CBD5E1]">
              <MicroLabel tone="dim">At an online table</MicroLabel>
              <ul className="mt-2 space-y-1.5">
                <li>📱 Everyone plays their own traveler on their own device; trades, bids and chat work across the table.</li>
                <li>🔄 Refreshing or losing signal is fine: reopen the link and you’re back in your seat.</li>
                <li>🤖 If someone stays away, an autopilot rolls and pays for them (it never buys or trades) until they return.</li>
              </ul>
            </div>

            <div className="mt-auto space-y-2">
              {isOwner ? (
                <>
                  {startProblem && <p className="text-xs text-[#FDE68A]">{startProblem}</p>}
                  <Button variant="primary" size="lg" className="w-full" onClick={lobby.start} disabled={Boolean(startProblem) || starting}>
                    {starting ? 'Boarding…' : 'Start the trip'}
                  </Button>
                </>
              ) : (
                <p className="flex items-center justify-center gap-2 rounded-xl border border-[#2A303B] bg-[#14171D] px-3 py-3 text-sm text-[#94A3B8]">
                  <span className="tt-dots inline-flex gap-1" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  Waiting for {owner?.name ?? 'the host'} to start the trip
                </p>
              )}
            </div>
          </section>
        </div>

        <footer className="flex flex-col items-center justify-between gap-2 border-t border-[#2A303B] pt-4 text-xs text-[#64748B] sm:flex-row">
          <span className="inline-flex items-center gap-2">
            <JSMonogram size={22} className="shrink-0 opacity-90" />
            Tourist Trap · by Joel Santo
          </span>
          <span className="font-mono uppercase tracking-[0.18em]">Room {code}</span>
        </footer>
      </div>
    </div>
  );
}
