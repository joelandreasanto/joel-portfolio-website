/* ============================================================================
   TOURIST TRAP — PRIVATE ROOMS CARD (lobby, Section 9)
   Create a private room from the lobby's current settings (a 5-character
   code plus a one-click copyable ?room=CODE invite link in the room lobby),
   join a friend's room by its code, or rejoin the room this browser last sat
   in. Always shown: when this build has no Firebase config the same card
   carries a setup callout with the exact VITE_FIREBASE_* keys for
   .env.local, and solo / pass-and-play stay fully playable.
   ============================================================================ */

import { useRef, useState } from 'react';
import { getOnlineClient } from '../../net/firebaseClient.js';
import { createRoom } from '../../net/roomApi.js';
import { ROOM_CODE_MAX, isRoomCode, normalizeRoomCode } from '../../net/roomCodes.js';
import { forgetRoom, recallRoom, rememberRoom } from '../../net/roomMemory.js';
import { NAME_MAX, cleanName, sanitizeIdentity } from '../../net/roomModel.js';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import FirebaseSetupCallout from './FirebaseSetupCallout.jsx';

const inputClass =
  'w-full min-w-0 rounded-lg border border-[#2A303B] bg-[#0F1217] px-2.5 py-2 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#5EEAD4]/60 focus:outline-none';

/** Name, token and color to sit down with: the last online seat, else the lobby's first human seat. */
function defaultIdentity(prefs, seats) {
  const firstHuman = seats.find((s) => !s.isBot);
  const saved = prefs?.online;
  return sanitizeIdentity({
    name: saved?.name || firstHuman?.name || '',
    token: saved?.token || firstHuman?.token,
    color: saved?.color || firstHuman?.color,
  });
}

/**
 * @param {object} props
 * @param {object} props.settings  the lobby's current trip settings (become the room's)
 * @param {object[]} props.seats   the lobby's seats (the first human seat lends its look)
 * @param {object} props.prefs
 * @param {(key: string, value: unknown) => void} props.onSetPref
 * @param {(code: string, opts: { autoJoin: boolean }) => void} props.onEnterRoom
 * @param {boolean} [props.available] this build has a Firebase config
 */
export default function OnlinePanel({ settings, seats, prefs, onSetPref, onEnterRoom, available = true }) {
  const [name, setName] = useState(() => prefs?.online?.name || seats.find((s) => !s.isBot)?.name || '');
  const [codeInput, setCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [lastRoom, setLastRoom] = useState(() => (available ? recallRoom() : null));
  const [nudge, setNudge] = useState(false);
  const calloutRef = useRef(null);

  /** Without Firebase keys the buttons point at the setup callout instead. */
  const needsSetup = () => {
    if (available) return false;
    setNudge(true);
    setError('Private rooms need the Firebase keys below first. Solo and pass-and-play work right now.');
    calloutRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return true;
  };

  const identity = () => {
    const base = defaultIdentity(prefs, seats);
    return { ...base, name: cleanName(name) };
  };

  const create = async () => {
    if (needsSetup()) return;
    const me = identity();
    if (!me.name) {
      setError('Enter your name first, so your friends know who’s hosting.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const client = await getOnlineClient();
      const code = await createRoom(client, { settings, identity: me });
      onSetPref('online', me);
      rememberRoom(code);
      onEnterRoom(code, { autoJoin: false });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const join = (e) => {
    e.preventDefault();
    if (needsSetup()) return;
    const code = normalizeRoomCode(codeInput);
    const me = identity();
    if (!isRoomCode(code)) {
      setError('Room codes have 4–6 letters and digits, like K7QF2.');
      return;
    }
    if (!me.name) {
      setError('Enter your name first.');
      return;
    }
    setError(null);
    onSetPref('online', me);
    onEnterRoom(code, { autoJoin: true });
  };

  const dismissLast = () => {
    forgetRoom(lastRoom.code);
    setLastRoom(null);
  };

  return (
    <section className="tt-fade-in rounded-2xl border border-[#2A303B] bg-[#181C22] p-4 sm:p-5" aria-labelledby="tt-online-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <MicroLabel tone="accent">
          <span id="tt-online-title">🌐 Private rooms · play online</span>
        </MicroLabel>
        <span className="text-xs text-[#64748B]">Everyone plays on their own device</span>
      </div>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#94A3B8]">
        Create a private room with the trip settings below: you get a room code and an invite link to copy in one click. Friends join with the code or the link, and a refresh or a dropped connection
        puts you straight back in your seat. Add bots to fill the table.
      </p>

      {lastRoom && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#5EEAD4]/40 bg-[#5EEAD4]/[0.06] px-3 py-2">
          <span className="min-w-0 flex-1 text-sm text-[#CBD5E1]">
            You have a seat in room <span className="font-mono font-semibold tracking-[0.2em] text-[#5EEAD4]">{lastRoom.code}</span>
          </span>
          <Button size="sm" variant="ghost" onClick={dismissLast}>
            Dismiss
          </Button>
          <Button size="sm" variant="primary" onClick={() => onEnterRoom(lastRoom.code, { autoJoin: false })}>
            Rejoin
          </Button>
        </div>
      )}

      <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-end">
        <label className="block">
          <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-[#94A3B8]">Your name</span>
          <input value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} placeholder="How friends see you" className={inputClass} autoComplete="nickname" />
        </label>
        <Button variant="primary" onClick={create} disabled={busy} className="md:mb-px">
          {busy ? 'Opening room…' : 'Create private room'}
        </Button>
        <form onSubmit={join} className="flex items-end gap-2">
          <label className="block min-w-0 flex-1">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-[#94A3B8]">Or join with a code</span>
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(normalizeRoomCode(e.target.value))}
              maxLength={ROOM_CODE_MAX + 2}
              placeholder="K7QF2"
              aria-label="Room code"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className={`${inputClass} font-mono uppercase tracking-[0.25em]`}
            />
          </label>
          <Button type="submit" variant="secondary" disabled={busy}>
            Join private room
          </Button>
        </form>
      </div>
      {error && <p className={`tt-fade-in mt-2 rounded-lg px-3 py-1.5 text-xs ${available ? 'bg-[#2A1517] text-[#FCA5A5]' : 'bg-[#2A1F10] text-[#FDE68A]'}`}>{error}</p>}
      {!available && (
        <div ref={calloutRef} className="mt-3 scroll-mt-4">
          <FirebaseSetupCallout highlight={nudge} />
        </div>
      )}
    </section>
  );
}
