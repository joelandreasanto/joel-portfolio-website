/* ============================================================================
   TOURIST TRAP — LOBBY (Section 9)
   Solo & local pass-and-play: trip settings (board, house rules, starting
   cash) and 2–6 travelers (human or AI bot, unique token and color each).
   Private rooms: create one from these settings, join one by its code, or
   rejoin the room this browser last sat in. The card is always shown; until
   Firebase is set up it explains the .env.local keys instead.
   ============================================================================ */

import { useState } from 'react';
import { DEPARTURE_BONUS, DEPARTURE_EXACT_MULTIPLIER, MAX_PLAYERS, MIN_PLAYERS } from '../../config/rules.js';
import { PLAYER_COLORS, playerColorHex } from '../../config/theme.js';
import { TOKENS } from '../../data/tokens.js';
import { onlineAvailable } from '../../net/firebaseConfig.js';
import { BOT_NAMES, sanitizeSettings } from '../../net/roomModel.js';
import TokenBadge from '../board/TokenPiece.jsx';
import { JSMonogram, TTMonogram } from '../brand/Monogram.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import OnlinePanel from '../online/OnlinePanel.jsx';
import { ColorSwatches, TokenSelect } from './SeatPickers.jsx';
import TripSettings from './TripSettings.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

let seatKeyCounter = 0;
const nextSeatKey = () => {
  seatKeyCounter += 1;
  return `seat-${Date.now().toString(36)}-${seatKeyCounter}`;
};

function defaultSeats() {
  return [
    { key: nextSeatKey(), name: '', isBot: false, token: 'biplane', color: 'teal' },
    { key: nextSeatKey(), name: BOT_NAMES[0], isBot: true, token: 'tuk-tuk', color: 'coral' },
    { key: nextSeatKey(), name: BOT_NAMES[1], isBot: true, token: 'hot-air-balloon', color: 'amber' },
  ];
}

/** Restores the last lobby from prefs, dropping anything that no longer validates. */
function initialSetup(saved) {
  const settings = sanitizeSettings(saved?.settings);
  let seats = defaultSeats();
  const raw = saved?.seats;
  if (Array.isArray(raw) && raw.length >= MIN_PLAYERS && raw.length <= MAX_PLAYERS) {
    const tokens = new Set();
    const colors = new Set();
    const ok = raw.every((seat) => {
      const valid = TOKENS.some((t) => t.id === seat.token) && PLAYER_COLORS.some((c) => c.key === seat.color) && !tokens.has(seat.token) && !colors.has(seat.color);
      tokens.add(seat.token);
      colors.add(seat.color);
      return valid;
    });
    if (ok) seats = raw.map((seat) => ({ key: nextSeatKey(), name: String(seat.name || '').slice(0, 18), isBot: Boolean(seat.isBot), token: seat.token, color: seat.color }));
  }
  return { settings, seats };
}

/* ------------------------------------------------------------- seats */

function SeatRow({ seat, index, seats, canRemove, onChange, onRemove }) {
  const takenTokens = new Set(seats.filter((s) => s.key !== seat.key).map((s) => s.token));
  const takenColors = new Set(seats.filter((s) => s.key !== seat.key).map((s) => s.color));
  const color = playerColorHex(seat.color);
  const setBot = (isBot) => {
    if (isBot === seat.isBot) return;
    const usedNames = new Set(seats.map((s) => s.name));
    const botName = BOT_NAMES.find((n) => !usedNames.has(n)) || `Bot ${index + 1}`;
    const wasBotName = BOT_NAMES.includes(seat.name) || /^Bot \d+$/.test(seat.name);
    onChange({ isBot, name: isBot ? (seat.name && !wasBotName ? seat.name : botName) : wasBotName ? '' : seat.name });
  };
  return (
    <li className="rounded-xl border border-[#2A303B] bg-[#14171D] p-2.5">
      <div className="flex items-center gap-2">
        <TokenBadge token={seat.token} color={color} size={26} />
        <input
          value={seat.name}
          maxLength={18}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder={seat.isBot ? `Bot ${index + 1}` : `Traveler ${index + 1}`}
          aria-label={`Traveler ${index + 1} name`}
          className="min-w-0 flex-1 rounded-lg border border-[#2A303B] bg-[#0F1217] px-2.5 py-1.5 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#5EEAD4]/60 focus:outline-none"
        />
        <div className="flex shrink-0 rounded-lg border border-[#2A303B] bg-[#0F1217] p-0.5 text-xs" role="group" aria-label="Seat type">
          {[
            [false, 'Human'],
            [true, 'Bot'],
          ].map(([val, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={seat.isBot === val}
              onClick={() => setBot(val)}
              className={`rounded-md px-2 py-1 font-medium transition-colors ${seat.isBot === val ? 'bg-[#1E2229] text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove traveler ${index + 1}`}
          className="shrink-0 rounded-lg p-1.5 text-[#64748B] hover:bg-[#1E2229] hover:text-[#FCA5A5] disabled:invisible"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <TokenSelect
          value={seat.token}
          taken={takenTokens}
          onChange={(token) => onChange({ token })}
          label={`Traveler ${index + 1} token`}
          className="basis-full sm:basis-auto"
        />
        <ColorSwatches value={seat.color} taken={takenColors} onChange={(color) => onChange({ color })} label={`Traveler ${index + 1} color`} />
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ main */

function SavedTripBanner({ savedGame, onResume, onDiscard }) {
  const [confirm, setConfirm] = useState(false);
  const { sides, tilesPerSide } = savedGame.settings;
  const alive = savedGame.players.filter((p) => !p.bankrupt);
  return (
    <section className="tt-fade-in flex flex-wrap items-center gap-3 rounded-2xl border border-[#5EEAD4]/40 bg-[#5EEAD4]/[0.06] px-4 py-3">
      <div className="flex -space-x-2">
        {alive.slice(0, 6).map((p) => (
          <TokenBadge key={p.id} token={p.token} color={playerColorHex(p.color)} size={22} />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <MicroLabel tone="accent">Trip in progress</MicroLabel>
        <p className="text-sm text-[#CBD5E1]">
          Round {savedGame.turn.round} · {sides === 6 ? 'Hexagon' : 'Square'} {sides * tilesPerSide} tiles · {alive.length} travelers left
        </p>
      </div>
      <div className="flex gap-2">
        {confirm ? (
          <>
            <Button size="sm" variant="danger" onClick={onDiscard}>
              Discard trip
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
              Keep it
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="ghost" onClick={() => setConfirm(true)}>
              Discard
            </Button>
            <Button size="sm" variant="primary" onClick={onResume}>
              Resume trip
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

export default function LobbyScreen({ savedGame, prefs, onSetPref, onStart, onResume, onDiscard, onEnterRoom }) {
  const [initial] = useState(() => initialSetup(prefs?.lobby));
  const [settings, setSettings] = useState(initial.settings);
  const [seats, setSeats] = useState(initial.seats);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const humans = seats.filter((s) => !s.isBot).length;

  const set = (patch) => setSettings((s) => ({ ...s, ...patch }));
  const updateSeat = (key, patch) => setSeats((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const removeSeat = (key) => setSeats((list) => (list.length > MIN_PLAYERS ? list.filter((s) => s.key !== key) : list));
  const addSeat = () =>
    setSeats((list) => {
      if (list.length >= MAX_PLAYERS) return list;
      const token = TOKENS.find((t) => !list.some((s) => s.token === t.id)).id;
      const color = PLAYER_COLORS.find((c) => !list.some((s) => s.color === c.key)).key;
      const name = BOT_NAMES.find((n) => !list.some((s) => s.name === n)) || `Bot ${list.length + 1}`;
      return [...list, { key: nextSeatKey(), name, isBot: true, token, color }];
    });

  const start = () => {
    if (savedGame && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    const cleanSeats = seats.map((s, i) => ({
      name: s.name.trim() || (s.isBot ? `Bot ${i + 1}` : `Traveler ${i + 1}`),
      isBot: s.isBot,
      token: s.token,
      color: s.color,
    }));
    onSetPref('lobby', { settings, seats: cleanSeats.map((s, i) => ({ ...s, name: seats[i].name.trim() })) });
    onStart(settings, cleanSeats);
  };

  return (
    <div className="tt-root min-h-screen bg-[#0B0D11] text-[#F1F5F9]">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-10 pt-4 sm:px-6">
        <header className="flex items-center justify-between gap-3">
          <a href="#" className="shrink-0 whitespace-nowrap rounded-lg border border-[#2A303B] px-2.5 py-1 text-xs text-[#94A3B8] hover:border-[#5EEAD4]/60 hover:text-white">
            ← Portfolio
          </a>
          <MicroLabel tone="dim" className="hidden sm:inline">
            Solo vs bots · local pass-and-play · private rooms
          </MicroLabel>
        </header>

        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:gap-5 sm:text-left">
          <TTMonogram size={76} className="shrink-0 drop-shadow-[0_0_24px_rgba(94,234,212,0.22)]" />
          <div className="min-w-0">
            <MicroLabel tone="accent">A world-tourism board game</MicroLabel>
            <h1 className="mt-1 text-4xl font-extrabold tracking-[0.12em] text-[#F1F5F9] sm:text-5xl">TOURIST TRAP</h1>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-[#94A3B8] sm:mx-0">
              Roll around a Grand Tour drawn from 45 real landmarks, buy whole color routes, upgrade them through VIP Ticket Tiers and pay every fee in physical bills.
              The last solvent traveler wins.
            </p>
          </div>
        </div>

        {savedGame && <SavedTripBanner savedGame={savedGame} onResume={onResume} onDiscard={onDiscard} />}

        <OnlinePanel settings={settings} seats={seats} prefs={prefs} onSetPref={onSetPref} onEnterRoom={onEnterRoom} available={onlineAvailable} />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          {/* ------------------------------------------------ board & rules */}
          <section className="min-w-0 rounded-2xl border border-[#2A303B] bg-[#181C22] p-4 sm:p-5">
            <TripSettings settings={settings} onChange={set} />
          </section>

          {/* ------------------------------------------------------ seats */}
          <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#2A303B] bg-[#181C22] p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <MicroLabel>
                Travelers · {seats.length}/{MAX_PLAYERS}
              </MicroLabel>
              <span className="text-xs text-[#64748B]">{humans > 1 ? 'Pass-and-play: hand the device over each turn' : humans === 1 ? 'You vs bots' : 'Bots only: watch the trip'}</span>
            </div>
            <ul className="space-y-2">
              {seats.map((seat, i) => (
                <SeatRow
                  key={seat.key}
                  seat={seat}
                  index={i}
                  seats={seats}
                  canRemove={seats.length > MIN_PLAYERS}
                  onChange={(patch) => updateSeat(seat.key, patch)}
                  onRemove={() => removeSeat(seat.key)}
                />
              ))}
            </ul>
            {seats.length < MAX_PLAYERS && (
              <Button variant="secondary" onClick={addSeat} className="w-full border-dashed">
                + Add traveler
              </Button>
            )}

            <div className="rounded-xl border border-[#2A303B] bg-[#14171D] p-3">
              <MicroLabel tone="dim">How a trip works</MicroLabel>
              <ul className="mt-2 space-y-1.5 text-xs leading-snug text-[#CBD5E1]">
                <li>
                  🎲 Roll two dice{settings.flightDie ? ' plus the brass Flight Die' : ''}. Passing Departure Gate pays {money(DEPARTURE_BONUS)}, landing on it pays{' '}
                  {money(DEPARTURE_BONUS * DEPARTURE_EXACT_MULTIPLIER)}. Three doubles in a row: Foreign Jail.
                </li>
                <li>🏛️ Buy landmarks, own a whole color route, then upgrade it from Basic Ticket to All-Inclusive VIP.</li>
                <li>💵 Hand over real bills and get exact change. Break or combine notes at the Exchange Desk any time.</li>
                <li>🛂 Dodge Customs and Foreign Jail, collect Passport stamps and weather the world’s headlines.</li>
                <li>🤝 Trade sites, cash, cards and free-visit vouchers with anyone at any time, whoever’s turn it is.</li>
              </ul>
            </div>

            <div className="mt-auto space-y-2">
              {confirmReplace && (
                <p className="tt-fade-in rounded-lg bg-[#2A1F10] px-3 py-2 text-xs text-[#FDE68A]">Starting a new trip replaces the saved one. Tap again to confirm.</p>
              )}
              <Button variant="primary" size="lg" className="w-full" onClick={start}>
                {confirmReplace ? 'Replace saved trip and depart' : 'Start the trip'}
              </Button>
            </div>
          </section>
        </div>

        <footer className="flex flex-col items-center justify-between gap-2 border-t border-[#2A303B] pt-4 text-xs text-[#64748B] sm:flex-row">
          <a href="#" className="group inline-flex items-center gap-2" title="joelsanto.ch">
            <JSMonogram size={22} className="shrink-0 opacity-90 transition-opacity group-hover:opacity-100" />
            <span>
              Tourist Trap · by <span className="font-medium text-[#94A3B8] group-hover:text-[#5EEAD4]">Joel Santo</span>
            </span>
          </a>
          <span className="font-mono uppercase tracking-[0.18em]">Saved on this device</span>
        </footer>
      </div>
    </div>
  );
}
