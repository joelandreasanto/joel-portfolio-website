/* ============================================================================
   TOURIST TRAP — BOARD CENTERPIECE (2D)
   Atlas-grid table center with the wordmark, Lounge jackpot pool, dice tray,
   the two deck pedestals and the live seasonal headline. In Phase 4 this
   becomes the sunken conversation pit with the brass meridian globe.
   Patch 4A: the deck a traveler must draw from glows and takes the click.
   ============================================================================ */

import { CYCLE_LENGTH_MS, DAY_LENGTH_MS } from '../../config/rules.js';
import { PALETTE } from '../../config/theme.js';
import { activeEvent, worldPhase } from '../../engine/selectors.js';
import { DiceGroup } from '../hud/DiceTray.jsx';
import { GlyphPaths } from './LandmarkGlyph.jsx';

function DeckPile({ x, y, w, label, count, kind, glow = false, onClick }) {
  const isPass = kind === 'boardingPass';
  const h = w * 0.62;
  const color = isPass ? PALETTE.boardingPass : PALETTE.travelDiary;
  const layers = Math.min(4, Math.max(1, Math.ceil(count / 6)));
  return (
    <g
      transform={`translate(${x} ${y})`}
      onClick={glow ? () => onClick?.(kind) : undefined}
      style={{ cursor: glow ? 'pointer' : undefined }}
      role={glow ? 'button' : undefined}
      aria-label={glow ? `Draw a ${isPass ? 'Boarding Pass' : 'Travel Diary'} card` : undefined}
    >
      {glow && (
        <rect
          className="tt-deck-glow"
          x={-w / 2 - w * 0.12}
          y={-h / 2 - w * 0.12}
          width={w * 1.24 + 6}
          height={h + w * 0.24 + 6}
          rx={w * 0.12}
          fill={color}
          fillOpacity={0.18}
          stroke={color}
          strokeWidth={2.2}
        />
      )}
      {Array.from({ length: layers }, (_, i) => (
        <rect
          key={i}
          x={-w / 2 + (layers - 1 - i) * 2.2}
          y={-h / 2 + (layers - 1 - i) * 2.2}
          width={w}
          height={h}
          rx={w * 0.06}
          fill={isPass ? '#0F2A27' : '#2B2210'}
          stroke={color}
          strokeOpacity={0.35 + i * 0.15}
          strokeWidth={1.1}
        />
      ))}
      {isPass ? (
        <line x1={-w * 0.18} x2={-w * 0.18} y1={-h / 2 + 4} y2={h / 2 - 4} stroke={color} strokeDasharray="3 3" strokeOpacity="0.6" />
      ) : (
        <rect x={w * 0.22} y={-h / 2 + 6} width={w * 0.18} height={h * 0.3} fill="none" stroke={color} strokeOpacity="0.7" strokeDasharray="2 1.5" />
      )}
      <GlyphPaths glyph={isPass ? 'ticket' : 'postcard'} x={isPass ? w * 0.12 : -w * 0.12} y={-h * 0.05} size={h * 0.42} color={color} />
      <text y={h / 2 + w * 0.13} textAnchor="middle" fontSize={w * 0.095} fill={color} fontFamily="ui-monospace, monospace" letterSpacing={1.2} fontWeight={700}>
        {label}
      </text>
      <text y={h / 2 + w * 0.25} textAnchor="middle" fontSize={w * 0.08} fill={PALETTE.textDim} fontFamily="ui-monospace, monospace">
        {count} IN DECK
      </text>
    </g>
  );
}

const DAY_SHARE = DAY_LENGTH_MS / CYCLE_LENGTH_MS;

/** Pie slice of the cycle dial from t0 to t1 (0 = top, clockwise). */
function arc(r, t0, t1, large) {
  const pt = (t) => {
    const a = t * Math.PI * 2 - Math.PI / 2;
    return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  };
  return `M0 0 L${pt(t0)} A${r} ${r} 0 ${large} 1 ${pt(t1)} Z`;
}

function SkyDial({ x, y, r, game }) {
  const phase = worldPhase(game);
  const a = phase.cycleProgress * Math.PI * 2 - Math.PI / 2;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#0F1217" stroke={PALETTE.border} />
      <path d={arc(r, 0, DAY_SHARE, 1)} fill="#F5D06A" opacity="0.16" />
      <path d={arc(r, DAY_SHARE, 1, 0)} fill="#334155" opacity="0.55" />
      <circle cx={Math.cos(a) * r * 0.72} cy={Math.sin(a) * r * 0.72} r={r * 0.2} fill={phase.isDay ? '#FCD34D' : '#E2E8F0'} />
      <text y={r + r * 0.55} textAnchor="middle" fontSize={r * 0.42} fill={PALETTE.textMuted} fontFamily="ui-monospace, monospace" letterSpacing={1}>
        {phase.isDay ? 'DAY' : 'NIGHT'}
      </text>
    </g>
  );
}

export default function BoardCenter({ game, innerApothem, innerPolygon, drawDeck = null, onDeckClick }) {
  const A = innerApothem;
  const ev = activeEvent(game);
  const points = innerPolygon.map((p) => p.join(',')).join(' ');
  const shape = game.board.sides === 6 ? 'GRAND TOUR HEXAGON' : 'CLASSIC SQUARE';
  const deckW = A * 0.34;
  const bp = game.decks.boardingPass.draw.length;
  const td = game.decks.travelDiary.draw.length;
  return (
    <g>
      <defs>
        <radialGradient id="tt-center-glow" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#152029" />
          <stop offset="100%" stopColor="#0D1015" />
        </radialGradient>
        <clipPath id="tt-center-clip">
          <polygon points={points} />
        </clipPath>
      </defs>
      <polygon points={points} fill="url(#tt-center-glow)" stroke={PALETTE.border} />
      <g clipPath="url(#tt-center-clip)" opacity="0.18" stroke={PALETTE.accent} fill="none" strokeWidth="0.8">
        {[0.25, 0.5, 0.75, 1, 1.25].map((k) => (
          <ellipse key={`lat${k}`} cx="0" cy="0" rx={A * 1.3} ry={A * 0.3 * k} />
        ))}
        {[0.2, 0.45, 0.7, 0.95, 1.2].map((k) => (
          <ellipse key={`lon${k}`} cx="0" cy="0" rx={A * k} ry={A * 1.3} />
        ))}
      </g>

      <text y={-A * 0.56} textAnchor="middle" fontSize={A * 0.05} fill={PALETTE.accent} fontFamily="ui-monospace, monospace" letterSpacing={A * 0.012}>
        {shape}
      </text>
      <text y={-A * 0.42} textAnchor="middle" fontSize={A * 0.15} fontWeight={800} fill={PALETTE.textPrimary} letterSpacing={A * 0.012}>
        TOURIST TRAP
      </text>
      <g transform={`translate(0 ${-A * 0.29})`}>
        <rect x={-A * 0.3} y={-A * 0.055} width={A * 0.6} height={A * 0.11} rx={A * 0.055} fill="#2B2210" stroke={PALETTE.travelDiary} strokeOpacity="0.6" />
        <text textAnchor="middle" dominantBaseline="central" fontSize={A * 0.052} fill={PALETTE.travelDiary} fontWeight={700} fontFamily="ui-monospace, monospace" letterSpacing={1}>
          LOUNGE POOL ${game.loungePool.toLocaleString('en-US')}
        </text>
      </g>

      <DiceGroup roll={game.lastRoll} flightDie={game.settings.flightDie} size={A * 0.14} y={-A * 0.06} />

      <DeckPile x={-A * 0.36} y={A * 0.28} w={deckW} label="BOARDING PASS" count={bp} kind="boardingPass" glow={drawDeck === 'boardingPass'} onClick={onDeckClick} />
      <DeckPile x={A * 0.36} y={A * 0.28} w={deckW} label="TRAVEL DIARY" count={td} kind="travelDiary" glow={drawDeck === 'travelDiary'} onClick={onDeckClick} />
      <SkyDial x={0} y={A * 0.24} r={A * 0.06} game={game} />

      {ev && (
        <g transform={`translate(0 ${A * 0.6})`} className="tt-fade-in">
          <rect x={-A * 0.62} y={-A * 0.07} width={A * 1.24} height={A * 0.14} rx={A * 0.03} fill="#0B0D11" stroke={PALETTE.warning} strokeOpacity="0.6" />
          <text textAnchor="middle" dominantBaseline="central" fontSize={A * 0.05} fill="#FDE68A" fontWeight={700}>
            {ev.icon} {ev.title.toUpperCase()} · THIS ROUND
          </text>
        </g>
      )}
    </g>
  );
}
