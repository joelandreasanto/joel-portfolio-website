/* ============================================================================
   TOURIST TRAP — 2D TILE
   Draws one board tile from the shared geometry. Content sits in the tile's
   local frame (local +y points outward, color band on the inner edge). Tiles
   on the far sides of the board turn their text and glyphs in place, so every
   label reads upright on screen.
   ============================================================================ */

import { memo } from 'react';
import {
  BORDER_PASS_ROLL,
  BORDER_VISA_FEE,
  CLINIC_BILL,
  EXCHANGE_LOSS_PER_PIP,
  SOUVENIR_DUTY_FLAT,
  SOUVENIR_DUTY_PERCENT,
  TAXI_FEE_PER_PIP,
  TELEFERICO_FARE,
} from '../../config/rules.js';
import { PALETTE } from '../../config/theme.js';
import { GlyphPaths } from './LandmarkGlyph.jsx';

const KIND_ACCENTS = {
  airport: '#7DD3FC',
  utility: '#A5B4FC',
  taxi: '#FCA5A5',
  currencyExchange: '#FCA5A5',
  souvenirDuty: '#FCA5A5',
  clinic: '#FCA5A5',
  borderControl: '#FCD34D',
  departureGate: PALETTE.accent,
  foreignJail: '#F87171',
  airportLounge: '#E8B75A',
  customsBust: '#F87171',
  teleferico: '#C4B5FD',
};

const CHAR_WIDTH = 0.56;

/** Splits `text` into ≤ 2 lines and picks a font size that fits `maxWidth`. */
function fitLines(text, maxWidth, maxSize, minSize = 4.5) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const widthAt = (s, size) => s.length * size * CHAR_WIDTH;
  let size = maxSize;
  if (widthAt(text, size) <= maxWidth) return { lines: [text], size };
  if (words.length > 1) {
    let best = null;
    for (let i = 1; i < words.length; i += 1) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const longest = Math.max(a.length, b.length);
      if (!best || longest < best.longest) best = { lines: [a, b], longest };
    }
    size = Math.max(minSize, Math.min(maxSize, maxWidth / (best.longest * CHAR_WIDTH)));
    return { lines: best.lines, size };
  }
  size = Math.max(minSize, Math.min(maxSize, maxWidth / (text.length * CHAR_WIDTH)));
  return { lines: [text], size };
}

/** Normalizes degrees to (-180, 180]; tiles beyond ±90° would show upside-down text. */
const isUpsideDown = (deg) => Math.abs(((((deg + 180) % 360) + 360) % 360) - 180) > 90.5;

/** Half-turn about a point on the tile's center line (keeps the element where it is). */
const turnAbout = (flip, y) => (flip ? `rotate(180 0 ${y})` : undefined);

function Label({ text, y, maxWidth, maxSize, color, weight = 600, mono = false, anchorTop = true, flip = false }) {
  const { lines, size } = fitLines(text, maxWidth, maxSize);
  const lineHeight = size * 1.08;
  const startY = anchorTop ? y + size * 0.85 : y - (lines.length - 1) * lineHeight;
  const visualCenter = startY + ((lines.length - 1) * lineHeight) / 2 - size * 0.35;
  return (
    <text
      transform={turnAbout(flip, visualCenter)}
      textAnchor="middle"
      fill={color}
      fontSize={size}
      fontWeight={weight}
      fontFamily={mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit'}
      letterSpacing={mono ? size * 0.06 : 0}
      style={{ pointerEvents: 'none' }}
    >
      {lines.map((line, i) => (
        <tspan key={line + i} x="0" y={startY + i * lineHeight}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function priceLabel(tile) {
  if (typeof tile.price === 'number') return `$${tile.price}`;
  return null;
}

function cornerSubtitle(tile, loungePool, gateBonus) {
  if (tile.kind === 'departureGate') return `Allowance $${gateBonus}`;
  if (tile.kind === 'foreignJail') return 'Just Visiting';
  if (tile.kind === 'airportLounge') return loungePool > 0 ? `Pool $${loungePool.toLocaleString('en-US')}` : 'Jackpot Pool';
  if (tile.kind === 'customsBust') return 'Go to Jail';
  if (tile.kind === 'teleferico') return `Gondola $${TELEFERICO_FARE}`;
  return '';
}

function specialSubtitle(tile) {
  switch (tile.kind) {
    case 'taxi':
      return `2d6 × $${TAXI_FEE_PER_PIP}`;
    case 'currencyExchange':
      return `1d6 × $${EXCHANGE_LOSS_PER_PIP}`;
    case 'souvenirDuty':
      return `$${SOUVENIR_DUTY_FLAT} / ${Math.round(SOUVENIR_DUTY_PERCENT * 100)}%`;
    case 'clinic':
      return `$${CLINIC_BILL}`;
    case 'borderControl':
      return `$${BORDER_VISA_FEE} or ${BORDER_PASS_ROLL}+`;
    case 'card':
      return 'Draw a card';
    default:
      return '';
  }
}

function Tile2D({ tile, geo, ownership, ownerColor, setColor, isHighlighted, isSelected, loungePool, gateBonus = 200, onSelect }) {
  const { polygon, center, angle, w, h } = geo;
  const points = polygon.map((p) => p.join(',')).join(' ');
  const isAttraction = tile.kind === 'attraction';
  const accent = isAttraction ? setColor : tile.kind === 'card' ? (tile.deck === 'boardingPass' ? PALETTE.boardingPass : PALETTE.travelDiary) : KIND_ACCENTS[tile.kind] || PALETTE.textMuted;
  const level = ownership?.level || 0;
  const mortgaged = Boolean(ownership?.mortgaged);
  const fill = tile.isCorner ? '#161A20' : '#1A1E25';
  const flip = isUpsideDown(angle);

  let content;
  if (tile.isCorner) {
    const size = Math.min(w, h);
    content = (
      <g transform={`translate(${center[0]} ${center[1]}) rotate(${flip ? angle + 180 : angle})`}>
        <GlyphPaths glyph={tile.glyph} x={0} y={-size * 0.16} size={size * 0.38} color={accent} strokeWidth={1.5} />
        <Label text={tile.short} y={size * 0.06} maxWidth={size * 0.92} maxSize={size * 0.12} color={PALETTE.textPrimary} weight={700} />
        <Label text={cornerSubtitle(tile, loungePool, gateBonus)} y={size * 0.3} maxWidth={size * 0.9} maxSize={size * 0.085} color={accent} weight={500} mono />
      </g>
    );
  } else {
    const top = -h / 2;
    const bandH = h * 0.19;
    const glyphSize = Math.min(w * 0.62, h * 0.3);
    content = (
      <g transform={`translate(${center[0]} ${center[1]}) rotate(${angle})`}>
        {isAttraction ? (
          <>
            <rect x={-w / 2 + 0.8} y={top + 0.8} width={w - 1.6} height={bandH} fill={setColor} rx={1.2} />
            {level > 0 && (
              <g>
                {Array.from({ length: level }, (_, i) => (
                  <circle
                    key={i}
                    cx={(i - (level - 1) / 2) * Math.min(w * 0.18, 7)}
                    cy={top + 0.8 + bandH / 2}
                    r={Math.min(w * 0.06, 2.4)}
                    fill={level === 4 ? '#FFE8A3' : '#0B0D11'}
                    stroke={level === 4 ? '#B8892E' : 'none'}
                    strokeWidth={0.6}
                  />
                ))}
              </g>
            )}
            {level === 4 && (
              <rect x={-w / 2 + 0.8} y={top + 0.8} width={w - 1.6} height={h - 1.6} fill="none" stroke="#E9CF8F" strokeWidth={1.3} rx={1.2} />
            )}
          </>
        ) : (
          <rect x={-w / 2 + 0.8} y={top + 0.8} width={w - 1.6} height={bandH * 0.42} fill={accent} opacity={0.85} rx={1} />
        )}
        <Label
          text={tile.kind === 'airport' ? tile.code : tile.short}
          y={top + bandH + h * 0.03}
          maxWidth={w * 0.9}
          maxSize={tile.kind === 'airport' ? Math.min(w * 0.28, 11) : Math.min(w * 0.2, 9)}
          color={PALETTE.textPrimary}
          weight={tile.kind === 'airport' ? 800 : 600}
          mono={tile.kind === 'airport'}
          flip={flip}
        />
        <g transform={turnAbout(flip, h * 0.1)}>
          <GlyphPaths glyph={tile.glyph} x={0} y={h * 0.1} size={glyphSize} color={isAttraction ? PALETTE.textSecondary : accent} strokeWidth={1.5} />
        </g>
        <Label
          text={priceLabel(tile) || specialSubtitle(tile)}
          y={h / 2 - h * 0.11}
          maxWidth={w * 0.9}
          maxSize={Math.min(w * 0.19, 8)}
          color={priceLabel(tile) ? PALETTE.textMuted : accent}
          weight={500}
          mono
          anchorTop={false}
          flip={flip}
        />
        {ownership && <rect x={-w / 2 + 0.8} y={h / 2 - h * 0.075} width={w - 1.6} height={h * 0.075 - 0.8} fill={ownerColor} rx={1} />}
        {mortgaged && (
          <g opacity={0.9}>
            <rect x={-w / 2 + 0.8} y={top + 0.8} width={w - 1.6} height={h - 1.6} fill="#0B0D11" opacity={0.55} rx={1.2} />
            <text
              transform={turnAbout(flip, h * 0.02 - Math.min(w * 0.15, 7) * 0.35)}
              textAnchor="middle"
              y={h * 0.02}
              fontSize={Math.min(w * 0.15, 7)}
              fill="#FCA5A5"
              fontWeight={700}
              letterSpacing={0.6}
              style={{ pointerEvents: 'none' }}
            >
              MORTGAGED
            </text>
          </g>
        )}
      </g>
    );
  }

  return (
    <g className="tt-tile cursor-pointer" onClick={() => onSelect?.(tile.index)} role="button" aria-label={tile.name}>
      <polygon
        points={points}
        fill={fill}
        stroke={isSelected ? PALETTE.accent : isHighlighted ? '#3B4352' : PALETTE.border}
        strokeWidth={isSelected ? 2.2 : 1}
        strokeLinejoin="round"
      />
      {isHighlighted && <polygon points={points} fill={PALETTE.accent} opacity={0.07} style={{ pointerEvents: 'none' }} />}
      {content}
    </g>
  );
}

export default memo(Tile2D);
