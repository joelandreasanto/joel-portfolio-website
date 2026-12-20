/* ============================================================================
   TOURIST TRAP — NET WORTH OVER TIME (Section 10, Trip Receipt)
   Small multiples, one panel per traveler on a shared scale: their line in
   their player color over faint context lines for everyone else. Player
   colors are chosen in the lobby, and some pairs (coral/rose, sky/violet)
   are too close to tell apart on one chart, so each traveler gets a named
   panel instead. A linked crosshair reads every traveler at one round
   (pointer or arrow keys), and a table view lists every value.
   Data: g.history, a net-worth snapshot at the start of every round plus a
   final one when the trip ends.
   ============================================================================ */

import { useEffect, useMemo, useRef, useState } from 'react';
import { playerColorHex } from '../../config/theme.js';

const PANEL_HEIGHT = 112;
const MARGIN = { top: 10, right: 46, bottom: 18, left: 36 };
const SURFACE = '#14171D';
const GRID = '#232833';
const CONTEXT = '#3B4352';
const GAP = 12;

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const compact = (n) => (n >= 1000 ? `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}K` : `$${n}`);

function niceCeil(value) {
  if (value <= 0) return 100;
  const mag = 10 ** Math.floor(Math.log10(value));
  // Steps whose halves are round too, so the mid gridline reads cleanly ($0 · $3K · $6K).
  for (const m of [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10]) if (m * mag >= value) return m * mag;
  return 10 * mag;
}

function useWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => setWidth(Math.round(entries[0].contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

const pointLabel = (pt) => (pt.final ? 'End of trip' : `Round ${pt.round}`);

function Panel({ player, players, points, yMax, width, hover, setHover }) {
  const color = playerColorHex(player.color);
  const plotW = Math.max(40, width - MARGIN.left - MARGIN.right);
  const plotH = PANEL_HEIGHT - MARGIN.top - MARGIN.bottom;
  const n = points.length;
  const x = (i) => MARGIN.left + (n <= 1 ? plotW : (i / (n - 1)) * plotW);
  const y = (v) => MARGIN.top + plotH - (Math.max(0, v) / yMax) * plotH;
  const path = (id) => points.map((pt, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(pt.worth[id] ?? 0).toFixed(1)}`).join('');
  const area = `${path(player.id)}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
  const last = points[n - 1];
  const endValue = last.worth[player.id] ?? 0;
  const out = player.bankrupt;

  const indexAt = (clientX, el) => {
    const rect = el.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * width;
    const t = (px - MARGIN.left) / plotW;
    return Math.max(0, Math.min(n - 1, Math.round(t * (n - 1))));
  };
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const from = hover ?? n - 1;
    setHover(Math.max(0, Math.min(n - 1, from + (e.key === 'ArrowLeft' ? -1 : 1))));
  };

  return (
    <figure className="min-w-0">
      <figcaption className="mb-0.5 flex items-center justify-between gap-2 px-0.5 text-xs">
        <span className="flex min-w-0 items-center gap-1.5 text-[#CBD5E1]">
          <svg width="14" height="4" aria-hidden="true">
            <line x1="1" y1="2" x2="13" y2="2" stroke={color} strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="truncate font-medium">{player.name}</span>
        </span>
        <span className="font-mono text-[11px] text-[#94A3B8]">{out ? `out R${player.bankruptRound}` : money(endValue)}</span>
      </figcaption>
      <div
        tabIndex={0}
        role="img"
        aria-label={`${player.name}: net worth ${out ? `fell to zero in round ${player.bankruptRound}` : `ended at ${money(endValue)}`}. Use the arrow keys to read every round.`}
        className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/60"
        onPointerMove={(e) => setHover(indexAt(e.clientX, e.currentTarget))}
        onPointerLeave={() => setHover(null)}
        onFocus={() => setHover(n - 1)}
        onBlur={() => setHover(null)}
        onKeyDown={onKeyDown}
      >
        <svg width={width} height={PANEL_HEIGHT} className="block touch-none select-none" style={{ background: SURFACE }}>
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={MARGIN.left} x2={MARGIN.left + plotW} y1={y(yMax * f)} y2={y(yMax * f)} stroke={GRID} strokeWidth="1" />
              <text x={MARGIN.left - 6} y={y(yMax * f)} dy="0.32em" textAnchor="end" fontSize="10" fill="#64748B" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {compact(yMax * f)}
              </text>
            </g>
          ))}
          <text x={MARGIN.left} y={PANEL_HEIGHT - 4} fontSize="10" fill="#64748B">
            R{points[0].round}
          </text>
          <text x={MARGIN.left + plotW} y={PANEL_HEIGHT - 4} fontSize="10" fill="#64748B" textAnchor="end">
            {last.final ? 'End' : `R${last.round}`}
          </text>

          {players
            .filter((p) => p.id !== player.id)
            .map((p) => (
              <path key={p.id} d={path(p.id)} fill="none" stroke={CONTEXT} strokeWidth="1" strokeLinejoin="round" strokeLinecap="round" />
            ))}
          <path d={area} fill={color} fillOpacity="0.1" stroke="none" />
          <path d={path(player.id)} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x(n - 1)} cy={y(endValue)} r="4" fill={color} stroke={SURFACE} strokeWidth="2" />
          <text x={x(n - 1) + 8} y={y(endValue)} dy="0.32em" fontSize="10" fill="#CBD5E1" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {out ? 'out' : compact(endValue)}
          </text>

          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={MARGIN.top} y2={MARGIN.top + plotH} stroke="#94A3B8" strokeWidth="1" />
              <circle cx={x(hover)} cy={y(points[hover].worth[player.id] ?? 0)} r="4" fill={color} stroke={SURFACE} strokeWidth="2" />
            </g>
          )}
        </svg>
      </div>
    </figure>
  );
}

function Readout({ point, players }) {
  const rows = players.map((p) => ({ p, v: point.worth[p.id] ?? 0 })).sort((a, b) => b.v - a.v);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-[#2A303B] bg-[#0F1217] px-3 py-1.5 text-xs" aria-live="polite">
      <span className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">{pointLabel(point)}</span>
      {rows.map(({ p, v }) => (
        <span key={p.id} className="inline-flex items-center gap-1.5">
          <svg width="12" height="4" aria-hidden="true">
            <line x1="1" y1="2" x2="11" y2="2" stroke={playerColorHex(p.color)} strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="font-mono font-semibold tabular-nums text-[#F1F5F9]">{money(v)}</span>
          <span className="text-[#94A3B8]">{p.name}</span>
        </span>
      ))}
    </div>
  );
}

function HistoryTable({ points, players }) {
  return (
    <div className="tt-scroll max-h-64 overflow-auto rounded-lg border border-[#2A303B]">
      <table className="w-full text-left text-xs">
        <caption className="sr-only">Net worth of every traveler by round</caption>
        <thead className="sticky top-0 bg-[#181C22] text-[#94A3B8]">
          <tr>
            <th scope="col" className="px-2 py-1.5 font-medium">
              Round
            </th>
            {players.map((p) => (
              <th key={p.id} scope="col" className="px-2 py-1.5 text-right font-medium">
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums text-[#CBD5E1]">
          {points.map((pt) => (
            <tr key={pt.i} className="border-t border-[#1E2229]">
              <th scope="row" className="px-2 py-1 font-normal text-[#94A3B8]">
                {pt.final ? 'End' : pt.round}
              </th>
              {players.map((p) => (
                <td key={p.id} className="px-2 py-1 text-right">
                  {money(pt.worth[p.id] ?? 0)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function NetWorthChart({ game }) {
  const ref = useRef(null);
  const width = useWidth(ref);
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const players = game.players;
  const points = useMemo(() => game.history.map((h, i) => ({ i, round: h.round, final: Boolean(h.final), worth: h.worth })), [game.history]);
  const yMax = useMemo(() => niceCeil(Math.max(0, ...points.flatMap((pt) => Object.values(pt.worth)))), [points]);

  if (points.length < 2) return <p className="text-xs text-[#64748B]">The trip was too short to chart.</p>;
  const cols = width >= 600 && players.length > 4 ? 3 : width >= 380 ? 2 : 1;
  const panelW = Math.floor((width - GAP * (cols - 1)) / cols);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-[#94A3B8]">Same scale in every panel · hover or use the arrow keys to compare a round</p>
        <button type="button" onClick={() => setTable((v) => !v)} className="shrink-0 rounded-lg border border-[#2A303B] px-2 py-1 text-xs text-[#CBD5E1] hover:border-[#5EEAD4]/60 hover:text-white" aria-pressed={table}>
          {table ? 'Show chart' : 'Show table'}
        </button>
      </div>
      {table && <HistoryTable points={points} players={players} />}
      {!table && <Readout point={points[hover ?? points.length - 1]} players={players} />}
      {/* Kept mounted (only hidden) so the width observer stays attached. */}
      <div ref={ref} className={table ? 'hidden' : 'grid'} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: GAP }}>
        {width > 0 && players.map((p) => <Panel key={p.id} player={p} players={players} points={points} yMax={yMax} width={panelW} hover={hover} setHover={setHover} />)}
      </div>
    </div>
  );
}
