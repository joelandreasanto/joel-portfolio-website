/* ============================================================================
   TOURIST TRAP — TRIP SETTINGS (Section 9 lobby settings)
   Board shape and side length with a live preview, the house-rule toggles
   and starting cash with the bills each traveler receives. Shared by the
   local lobby and the online waiting room, where only the room owner can
   change them (readOnly for everyone else).
   ============================================================================ */

import { useMemo } from 'react';
import {
  AUCTION_DURATION_MS,
  AUCTION_START_BID,
  BOARD_SHAPES,
  CYCLE_LENGTH_MS,
  DEFAULT_SETTINGS,
  SEASONAL_EVERY_ROUNDS,
  SIDE_LENGTHS,
  STARTING_CASH_OPTIONS,
} from '../../config/rules.js';
import { pickSetColors } from '../../config/theme.js';
import { startingWallet } from '../../engine/banking.js';
import { boardLayout, boardSummary } from '../../engine/boardGenerator.js';
import { computeBoardGeometry } from '../../engine/geometry.js';
import MicroLabel from '../common/MicroLabel.jsx';
import BillTray from '../wallet/BillTray.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

const RULE_TOGGLES = [
  { key: 'flightDie', label: 'Brass Flight Die (d8)', hint: 'A third die: +1 to +3 steps, ✈️ flies you on to the next unowned attraction, 🚕 takes you on to the next hub or card tile (no choice, like a card).' },
  { key: 'seasonalEvents', label: 'Seasonal Global Events', hint: `World headlines every ${SEASONAL_EVERY_ROUNDS} rounds or ${CYCLE_LENGTH_MS / 60000} minutes, whichever comes first.` },
  {
    key: 'liveAuctions',
    label: 'Live Auctions on Declined Sites',
    hint: `Pass on a site and everyone gets a ${AUCTION_DURATION_MS / 1000}-second bidding war for it, starting at $${AUCTION_START_BID}.`,
  },
  { key: 'exactMatch', label: 'Exact-Match Quick Pay', hint: 'One tap picks the fewest bills that cover a payment.' },
];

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

function OptionCard({ selected, onClick, disabled = false, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`rounded-xl border px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70 disabled:cursor-default ${disabled && !selected ? 'opacity-50' : ''} ${
        selected ? 'border-[#5EEAD4]/70 bg-[#5EEAD4]/[0.08] text-[#F1F5F9]' : 'border-[#2A303B] bg-[#14171D] text-[#CBD5E1] hover:border-[#3B4352]'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function Toggle({ checked, onChange, label, hint, disabled = false }) {
  return (
    <label className={`flex items-start gap-3 rounded-xl border border-[#2A303B] bg-[#14171D] px-3 py-2.5 ${disabled ? 'cursor-default' : 'cursor-pointer hover:border-[#3B4352]'}`}>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-[#F1F5F9]">{label}</span>
        <span className="mt-0.5 block text-xs leading-snug text-[#94A3B8]">{hint}</span>
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden="true"
        className="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-[#2A303B] transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-[#94A3B8] after:transition-transform peer-checked:bg-[#5EEAD4]/80 peer-checked:after:translate-x-4 peer-checked:after:bg-[#0B0D11] peer-focus-visible:ring-2 peer-focus-visible:ring-[#5EEAD4]/70"
      />
    </label>
  );
}

/* ------------------------------------------------------------------ main */

/**
 * @param {object} props
 * @param {object} props.settings   current lobby settings
 * @param {(patch: object) => void} props.onChange  merges a change into the settings
 * @param {boolean} [props.readOnly] show the settings without letting them change
 */
export default function TripSettings({ settings, onChange, readOnly = false }) {
  const summary = boardSummary(settings.sides, settings.tilesPerSide);
  const wallet = useMemo(() => startingWallet(settings.startingCash), [settings.startingCash]);
  const set = (patch) => {
    if (!readOnly) onChange(patch);
  };

  return (
    <div className="space-y-4">
      <div>
        <MicroLabel>Board shape</MicroLabel>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {BOARD_SHAPES.map((b) => (
            <OptionCard key={b.sides} selected={settings.sides === b.sides} disabled={readOnly} onClick={() => set({ sides: b.sides })} className="flex items-center gap-2.5">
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
              <OptionCard key={l.tilesPerSide} selected={settings.tilesPerSide === l.tilesPerSide} disabled={readOnly} onClick={() => set({ tilesPerSide: l.tilesPerSide })}>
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
            {summary.actionTiles} action tiles: {summary.cardTiles} cards, {summary.taxis} taxis, {summary.utilities} utilities, {summary.fines} fees
          </li>
          <li className="pt-1 text-xs text-[#64748B]">Each side is one continent: its landmarks are drawn fresh and shuffled within that region every trip.</li>
        </ul>
      </div>

      <div className="space-y-2">
        <MicroLabel>House rules</MicroLabel>
        {RULE_TOGGLES.map((t) => (
          <Toggle key={t.key} label={t.label} hint={t.hint} checked={settings[t.key]} disabled={readOnly} onChange={(v) => set({ [t.key]: v })} />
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
              disabled={readOnly}
              onClick={() => set({ startingCash: c })}
              className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors ${
                settings.startingCash === c ? 'border-[#5EEAD4]/70 bg-[#5EEAD4]/[0.1] text-[#5EEAD4]' : 'border-[#2A303B] bg-[#14171D] text-[#CBD5E1] hover:border-[#3B4352] disabled:opacity-50 disabled:hover:border-[#2A303B]'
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
    </div>
  );
}
