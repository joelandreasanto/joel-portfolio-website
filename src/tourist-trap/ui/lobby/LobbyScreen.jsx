/* ============================================================================
   TOURIST TRAP — LOBBY (Section 9, solo & local pass-and-play)
   Board shape and side length with a live preview, rule toggles, starting
   cash and 2–6 travelers (human or AI bot, unique token and color each).
   Online rooms arrive in Phase 3; Live Auctions in Phase 2.
   ============================================================================ */

import { useMemo, useState } from 'react';
import {
  BOARD_SHAPES,
  CYCLE_LENGTH_MS,
  DEFAULT_SETTINGS,
  DEPARTURE_BONUS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  SEASONAL_EVERY_ROUNDS,
  SIDE_LENGTHS,
  STARTING_CASH_OPTIONS,
} from '../../config/rules.js';
import { PLAYER_COLORS, pickSetColors, playerColorHex } from '../../config/theme.js';
import { TOKENS } from '../../data/tokens.js';
import { startingWallet } from '../../engine/banking.js';
import { boardLayout, boardSummary } from '../../engine/boardGenerator.js';
import { computeBoardGeometry } from '../../engine/geometry.js';
import TokenBadge from '../board/TokenPiece.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import BillTray from '../wallet/BillTray.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

const BOT_NAMES = ['Nomad Nia', 'Jetlag Jules', 'Backpack Bea', 'Layover Leo', 'Duty-Free Dex', 'Postcard Pia'];

const RULE_TOGGLES = [
  { key: 'flightDie', label: 'Brass Flight Die (d8)', hint: 'A third die: +1 to +3 steps, ✈️ fly to the next unowned attraction or 🚕 hop to the next hub or card tile.' },
  { key: 'seasonalEvents', label: 'Seasonal Global Events', hint: `World headlines every ${SEASONAL_EVERY_ROUNDS} rounds or ${CYCLE_LENGTH_MS / 60000} minutes, whichever comes first.` },
  { key: 'exactMatch', label: 'Exact-Match Quick Pay', hint: 'One tap picks the fewest bills that cover a payment.' },
];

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
  const settings = { ...DEFAULT_SETTINGS };
  if (saved?.settings) {
    const s = saved.settings;
    if (BOARD_SHAPES.some((b) => b.sides === s.sides)) settings.sides = s.sides;
    if (SIDE_LENGTHS.some((l) => l.tilesPerSide === s.tilesPerSide)) settings.tilesPerSide = s.tilesPerSide;
    if (STARTING_CASH_OPTIONS.includes(s.startingCash)) settings.startingCash = s.startingCash;
    for (const t of RULE_TOGGLES) if (typeof s[t.key] === 'boolean') settings[t.key] = s[t.key];
  }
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

/* ------------------------------------------------------------- preview */

const PREVIEW_COLORS = { corner: '#5EEAD4', airport: '#818CF8', special: '#3B4352' };

function BoardPreview({ sides, tilesPerSide }) {
  const { geo, layout, setColors } = useMemo(() => {
    const l = boardLayout(sides, tilesPerSide);
    const sets = new Set(l.map((t) => t.setRank).filter((r) => r !== null)).size;
    return { geo: computeBoardGeometry(sides, tilesPerSide), layout: l, setColors: pickSetColors(sets) };
  }, [sides, tilesPerSide]);
  const { minX, maxX, minY, maxY } = geo.bounds;
  const pad = 0.04;
  const view = `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`;
  return (
    <svg viewBox={view} className="h-full w-full" role="img" aria-label={`${sides}-sided board with ${geo.size} tiles`}>
      <polygon points={geo.outer.map((p) => p.join(',')).join(' ')} fill="#0F1217" stroke="#232833" strokeWidth="0.01" />
      {geo.tiles.map((t) => {
        const info = layout[t.index];
        const fill = info.kind === 'attraction' ? setColors[info.setRank].hex : PREVIEW_COLORS[info.kind];
        return (
          <polygon
            key={t.index}
            points={t.polygon.map((p) => p.join(',')).join(' ')}
            fill={fill}
            fillOpacity={info.kind === 'special' ? 1 : 0.85}
            stroke="#0B0D11"
            strokeWidth="0.012"
            strokeLinejoin="round"
          />
        );
      })}
      <text x="0" y="0.02" textAnchor="middle" fontSize="0.13" fontWeight="800" letterSpacing="0.02" fill="#F1F5F9">
        {geo.size}
      </text>
      <text x="0" y="0.13" textAnchor="middle" fontSize="0.055" fontFamily="ui-monospace, monospace" letterSpacing="0.012" fill="#94A3B8">
        TILES
      </text>
    </svg>
  );
}

function ShapeIcon({ sides }) {
  const pts = [];
  for (let k = 0; k < sides; k += 1) {
    const a = Math.PI / 2 - Math.PI / sides + (k * 2 * Math.PI) / sides;
    pts.push(`${12 + Math.cos(a) * 9.5},${12 + Math.sin(a) * 9.5}`);
  }
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0" aria-hidden="true">
      <polygon points={pts.join(' ')} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------ controls */

function OptionCard({ selected, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-xl border px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70 ${
        selected ? 'border-[#5EEAD4]/70 bg-[#5EEAD4]/[0.08] text-[#F1F5F9]' : 'border-[#2A303B] bg-[#14171D] text-[#CBD5E1] hover:border-[#3B4352]'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#2A303B] bg-[#14171D] px-3 py-2.5 hover:border-[#3B4352]">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-[#F1F5F9]">{label}</span>
        <span className="mt-0.5 block text-xs leading-snug text-[#94A3B8]">{hint}</span>
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden="true"
        className="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-[#2A303B] transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-[#94A3B8] after:transition-transform peer-checked:bg-[#5EEAD4]/80 peer-checked:after:translate-x-4 peer-checked:after:bg-[#0B0D11] peer-focus-visible:ring-2 peer-focus-visible:ring-[#5EEAD4]/70"
      />
    </label>
  );
}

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
        <select
          value={seat.token}
          onChange={(e) => onChange({ token: e.target.value })}
          aria-label={`Traveler ${index + 1} token`}
          className="min-w-0 basis-full rounded-lg border border-[#2A303B] bg-[#0F1217] px-2 py-1 text-xs text-[#CBD5E1] focus:border-[#5EEAD4]/60 focus:outline-none sm:basis-auto"
        >
          {TOKENS.map((t) => (
            <option key={t.id} value={t.id} disabled={takenTokens.has(t.id)}>
              {t.name}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={`Traveler ${index + 1} color`}>
          {PLAYER_COLORS.map((c) => {
            const taken = takenColors.has(c.key);
            const active = seat.color === c.key;
            return (
              <button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={c.name}
                title={taken ? `${c.name} (taken)` : c.name}
                disabled={taken}
                onClick={() => onChange({ color: c.key })}
                className={`h-5 w-5 rounded-full border-2 transition-transform disabled:cursor-not-allowed disabled:opacity-20 ${active ? 'scale-110 border-white' : 'border-transparent hover:scale-110'}`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
        </div>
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

export default function LobbyScreen({ savedGame, prefs, onSetPref, onStart, onResume, onDiscard }) {
  const [initial] = useState(() => initialSetup(prefs?.lobby));
  const [settings, setSettings] = useState(initial.settings);
  const [seats, setSeats] = useState(initial.seats);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const summary = boardSummary(settings.sides, settings.tilesPerSide);
  const wallet = useMemo(() => startingWallet(settings.startingCash), [settings.startingCash]);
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
          <MicroLabel tone="dim" className="hidden sm:inline">Solo vs bots · local pass-and-play</MicroLabel>
        </header>

        <div className="text-center sm:text-left">
          <MicroLabel tone="accent">A world-tourism board game</MicroLabel>
          <h1 className="mt-1 text-4xl font-extrabold tracking-[0.12em] text-[#F1F5F9] sm:text-5xl">TOURIST TRAP</h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-[#94A3B8] sm:mx-0">
            Roll around a Grand Tour drawn from 45 real landmarks, buy whole color routes, upgrade them through VIP Ticket Tiers and pay every fee in physical bills.
            The last solvent traveler wins.
          </p>
        </div>

        {savedGame && <SavedTripBanner savedGame={savedGame} onResume={onResume} onDiscard={onDiscard} />}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          {/* ------------------------------------------------ board & rules */}
          <section className="min-w-0 space-y-4 rounded-2xl border border-[#2A303B] bg-[#181C22] p-4 sm:p-5">
            <div>
              <MicroLabel>Board shape</MicroLabel>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {BOARD_SHAPES.map((b) => (
                  <OptionCard key={b.sides} selected={settings.sides === b.sides} onClick={() => set({ sides: b.sides })} className="flex items-center gap-2.5">
                    <ShapeIcon sides={b.sides} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{b.label}</span>
                      <span className="block text-xs text-[#94A3B8]">
                        {b.sublabel}
                        {b.sides === DEFAULT_SETTINGS.sides ? ' · default' : ''}
                      </span>
                    </span>
                  </OptionCard>
                ))}
              </div>
            </div>

            <div>
              <MicroLabel>Side length</MicroLabel>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {SIDE_LENGTHS.map((l) => {
                  const s = boardSummary(settings.sides, l.tilesPerSide);
                  return (
                    <OptionCard key={l.tilesPerSide} selected={settings.tilesPerSide === l.tilesPerSide} onClick={() => set({ tilesPerSide: l.tilesPerSide })}>
                      <span className="block font-mono text-lg font-bold leading-none">{l.tilesPerSide}</span>
                      <span className="mt-1 block text-xs font-medium">{l.label}</span>
                      <span className="block text-[11px] text-[#94A3B8]">
                        {s.size} tiles · {s.attractions} sites
                      </span>
                    </OptionCard>
                  );
                })}
              </div>
            </div>

            <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="mx-auto aspect-square w-full max-w-[260px]">
                <BoardPreview sides={settings.sides} tilesPerSide={settings.tilesPerSide} />
              </div>
              <ul className="space-y-1.5 text-sm text-[#CBD5E1]">
                <li className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-[#5EEAD4]" aria-hidden="true" />
                  {settings.sides} corners{settings.sides === 6 ? ' incl. 2 Teleférico stations' : ''}
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-gradient-to-r from-[#C8734F] via-[#47B36E] to-[#B567D6]" aria-hidden="true" />
                  {summary.attractions} landmarks in {summary.sets} color routes
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-[#818CF8]" aria-hidden="true" />
                  {summary.airports} airport hubs{settings.sides === 4 ? ' (Singapore always in)' : ''}
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-[#3B4352]" aria-hidden="true" />
                  {summary.size - settings.sides - summary.attractions - summary.airports} utilities, customs & card tiles
                </li>
                <li className="pt-1 text-xs text-[#64748B]">Landmarks are drawn fresh and shuffled every trip.</li>
              </ul>
            </div>

            <div className="space-y-2">
              <MicroLabel>House rules</MicroLabel>
              {RULE_TOGGLES.map((t) => (
                <Toggle key={t.key} label={t.label} hint={t.hint} checked={settings[t.key]} onChange={(v) => set({ [t.key]: v })} />
              ))}
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <MicroLabel>Starting cash</MicroLabel>
                <span className="font-mono text-sm font-semibold text-[#5EEAD4]">{money(settings.startingCash)}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {STARTING_CASH_OPTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={settings.startingCash === c}
                    onClick={() => set({ startingCash: c })}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors ${
                      settings.startingCash === c ? 'border-[#5EEAD4]/70 bg-[#5EEAD4]/[0.1] text-[#5EEAD4]' : 'border-[#2A303B] bg-[#14171D] text-[#CBD5E1] hover:border-[#3B4352]'
                    }`}
                  >
                    {money(c)}
                    {c === DEFAULT_SETTINGS.startingCash ? ' ★' : ''}
                  </button>
                ))}
              </div>
              <div className="mt-3 rounded-xl border border-dashed border-[#2A303B] bg-[#0F1217] p-2.5">
                <MicroLabel tone="dim">Each traveler’s starting bills</MicroLabel>
                <div className="mt-2">
                  <BillTray bills={wallet} noteWidth={50} />
                </div>
              </div>
            </div>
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
                <li>🎲 Roll two dice{settings.flightDie ? ' plus the brass Flight Die' : ''}. Passing Departure Gate pays {money(DEPARTURE_BONUS)}.</li>
                <li>🏛️ Buy landmarks, own a whole color route, then upgrade it from Basic Ticket to All-Inclusive VIP.</li>
                <li>💵 Hand over real bills and get exact change. Break or combine notes at the Exchange Desk any time.</li>
                <li>🛂 Dodge Customs and Foreign Jail, collect Passport stamps and weather the world’s headlines.</li>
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
          <span>
            Tourist Trap · by{' '}
            <a href="#" className="font-medium text-[#94A3B8] hover:text-[#5EEAD4]">
              Joël Santo
            </a>
          </span>
          <span className="font-mono uppercase tracking-[0.18em]">Saved on this device</span>
        </footer>
      </div>
    </div>
  );
}
