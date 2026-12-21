import React, { useMemo, useState } from 'react';
import { FORMULA_BOARD } from '../../engine/boardBuilder.js';
import {
  PIT_LANE_SAMPLES,
  TRACK_RIBBON_POINTS,
  sampleTrack,
} from '../../engine/trackSpline.js';
import { BOARD_SIZE } from '../../config/rules.js';
import { WEATHER_META } from '../../config/theme.js';

const TRACK_HALF_W = 5.2;

function buildSectionPolygon(index) {
  const steps = 4;
  const left = [];
  const right = [];
  for (let i = 0; i <= steps; i += 1) {
    const s = (index + i / steps) / BOARD_SIZE;
    const p = sampleTrack(s);
    left.push([p.x + p.nx * TRACK_HALF_W, p.z + p.nz * TRACK_HALF_W]);
    right.push([p.x - p.nx * TRACK_HALF_W, p.z - p.nz * TRACK_HALF_W]);
  }
  const ring = [...left, ...right.reverse()];
  return ring.map(([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`).join(' ');
}

function buildEdgeStroke(index, sideSign, offset = TRACK_HALF_W + 0.9) {
  const pts = [];
  for (let i = 0; i <= 4; i += 1) {
    const s = (index + i / 4) / BOARD_SIZE;
    const p = sampleTrack(s);
    pts.push(`${(p.x + p.nx * sideSign * offset).toFixed(1)},${(p.z + p.nz * sideSign * offset).toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Clean, crisp, zero-overlap 2D Motorsport Circuit Map.
 * Uses native SVG `transform="translate(x, z) rotate(deg)"` so every car token
 * and driver pin aligns with exact precision on the circuit spline.
 */
export function Board2D({
  state,
  animPositions,
  selectedTileIndex,
  onSelectTile,
  ownershipGlow = true,
  onToggleOwnershipGlow,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [showPins, setShowPins] = useState(true);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  // Always use live FORMULA_BOARD geometry (never stale serialized coordinates!)
  const sectionGeos = useMemo(
    () =>
      FORMULA_BOARD.map((tile) => ({
        tile,
        poly: buildSectionPolygon(tile.index),
        outerEdge: buildEdgeStroke(tile.index, tile.geo.outSign, TRACK_HALF_W + 1.15),
      })),
    []
  );

  const lowerSections = useMemo(() => sectionGeos.filter((s) => !s.tile.geo.isBridgeOver), [sectionGeos]);
  const upperSections = useMemo(() => sectionGeos.filter((s) => s.tile.geo.isBridgeOver), [sectionGeos]);

  const fullTrackPath = useMemo(() => {
    const pts = TRACK_RIBBON_POINTS.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' L ');
    return `M ${pts} Z`;
  }, []);

  const bridgeRibbonPath = useMemo(() => {
    const pts = TRACK_RIBBON_POINTS.filter((p) => p.isBridgeOver);
    if (pts.length < 2) return '';
    return `M ${pts.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' L ')}`;
  }, []);

  const pitPath = useMemo(
    () => `M ${PIT_LANE_SAMPLES.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' L ')}`,
    []
  );

  const playersByTile = useMemo(() => {
    const map = {};
    for (const p of state.players) {
      if (p.bankrupt) continue;
      const idx = animPositions?.[p.id] ?? p.position;
      if (!map[idx]) map[idx] = [];
      map[idx].push(p);
    }
    return map;
  }, [state.players, animPositions]);

  const walkRemainingSet = useMemo(
    () => new Set(state.walk?.remaining || []),
    [state.walk]
  );

  const isRain = state.settings.weather && state.weather.stage === 'rain';
  const weatherMeta = WEATHER_META[state.weather.stage] || WEATHER_META.clear;
  const hoveredTile = hoveredIdx !== null ? FORMULA_BOARD[hoveredIdx] : null;
  const activePlayer = state.players[state.currentTurnIndex];

  const renderSection = ({ tile, poly, outerEdge }) => {
    const own = state.ownership[tile.index];
    const owner = own?.ownerId ? state.players.find((p) => p.id === own.ownerId) : null;
    const isSelected = selectedTileIndex === tile.index;
    const isHovered = hoveredIdx === tile.index;
    const isWalkTarget = walkRemainingSet.has(tile.index);

    const baseFill =
      tile.type === 'start'
        ? '#182C2A'
        : tile.type === 'pitLane'
          ? '#292217'
          : tile.type === 'gravelTrap'
            ? '#2D1A1F'
            : tile.type === 'paddockClub'
              ? '#172730'
              : '#19202B';

    return (
      <g
        key={tile.index}
        onClick={() => onSelectTile(tile.index)}
        onMouseEnter={() => setHoveredIdx(tile.index)}
        onMouseLeave={() => setHoveredIdx(null)}
        className="cursor-pointer"
      >
        <polygon
          points={poly}
          fill={isSelected || isHovered ? '#283344' : baseFill}
          stroke={isSelected ? '#5EEAD4' : '#2C3544'}
          strokeWidth={isSelected ? 0.95 : 0.45}
        />

        {/* Subtle Ownership Glow wash when enabled */}
        {ownershipGlow && owner && (
          <polygon
            points={poly}
            fill={owner.colorHex}
            fillOpacity={own?.mortgaged ? 0.1 : 0.28}
            className="pointer-events-none"
          />
        )}

        {/* Crisp color-tier band ONLY on circuits & ownable hubs (clean, never chaotic) */}
        {tile.ownable && (
          <polyline
            points={outerEdge}
            fill="none"
            stroke={tile.color}
            strokeWidth={tile.type === 'circuit' ? 1.8 : 1.3}
            opacity={own?.mortgaged ? 0.35 : 0.88}
          />
        )}

        {/* Walk-path preview dot during manual stepping */}
        {isWalkTarget && (
          <circle
            cx={tile.geo.mid.x}
            cy={tile.geo.mid.z}
            r="1.9"
            fill="#5EEAD4"
            opacity="0.75"
            className="pointer-events-none"
          />
        )}

        {/* Clean upgrade stars on owned circuits */}
        {own?.level > 0 && (
          <g transform={`translate(${tile.geo.mid.x.toFixed(1)}, ${tile.geo.mid.z.toFixed(1)})`}>
            {Array.from({ length: own.level }).map((_, k) => (
              <circle
                key={k}
                cx={(k - (own.level - 1) / 2) * 2.0}
                cy={-2.2}
                r="0.85"
                fill={own.level === 4 ? '#F43F5E' : '#FBBF24'}
              />
            ))}
          </g>
        )}

        {/* Subtle minimal marker for special tiles on their clean verge anchor */}
        {(tile.type === 'start' ||
          tile.type === 'pitLane' ||
          tile.type === 'paddockClub' ||
          tile.type === 'gravelTrap' ||
          tile.type === 'fuelDepot' ||
          tile.type === 'utility') && (
          <g transform={`translate(${tile.geo.propAnchor.x.toFixed(1)}, ${tile.geo.propAnchor.z.toFixed(1)})`}>
            <circle
              cx="0"
              cy="0"
              r="3.1"
              fill="#0E131B"
              stroke={owner ? owner.colorHex : tile.color}
              strokeWidth="0.9"
            />
            <text
              x="0"
              y="1.1"
              textAnchor="middle"
              fill={owner ? owner.colorHex : tile.color}
              fontSize="2.7"
              fontFamily="monospace"
              fontWeight="700"
            >
              {tile.type === 'start'
                ? 'GO'
                : tile.type === 'pitLane'
                  ? 'PIT'
                  : tile.type === 'paddockClub'
                    ? 'VIP'
                    : tile.type === 'gravelTrap'
                      ? 'TOW'
                      : tile.type === 'fuelDepot'
                        ? 'F'
                        : tile.id === 'tyre-factory'
                          ? 'T'
                          : 'W'}
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <div className="relative w-full h-full min-h-[460px] max-h-[78vh] flex items-center justify-center overflow-hidden rounded-3xl border border-[#242B37] bg-[#0B0F17] shadow-2xl">
      <svg
        viewBox="-168 -106 336 212"
        className="w-full h-full max-h-[78vh] select-none"
        role="img"
        aria-label="Formula Frenzy 2D circuit telemetry map"
      >
        <defs>
          <filter id="ff2d-bridge-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="3.2" stdDeviation="2.4" floodColor="#000000" floodOpacity="0.88" />
          </filter>
        </defs>

        {/* Minimal Dark Telemetry Background */}
        <rect x="-168" y="-106" width="336" height="212" fill="#0B0F17" />

        {/* Subtle Alpine Ridge North + Rolling Hills South */}
        <path
          d="M-168,-82 L-134,-94 L-96,-80 L-58,-96 L-20,-82 L18,-98 L58,-82 L98,-95 L136,-80 L168,-90"
          fill="none"
          stroke="#475569"
          strokeWidth="0.9"
          strokeOpacity="0.35"
        />
        <path
          d="M-168,94 Q-110,82 -52,92 Q8,102 68,88 Q122,78 168,92"
          fill="none"
          stroke="#10B981"
          strokeWidth="0.9"
          strokeOpacity="0.28"
        />

        {/* Track Outer Shoulder */}
        <path
          d={fullTrackPath}
          fill="none"
          stroke="#06080D"
          strokeWidth={TRACK_HALF_W * 2 + 4.0}
          strokeLinejoin="round"
        />
        <path
          d={fullTrackPath}
          fill="none"
          stroke="#334155"
          strokeWidth={TRACK_HALF_W * 2 + 1.2}
          strokeOpacity="0.45"
          strokeLinejoin="round"
        />

        {/* Parallel Pit Lane along South Main Straight */}
        <path d={pitPath} fill="none" stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round" />
        <path
          d={pitPath}
          fill="none"
          stroke="#F59E0B"
          strokeWidth="0.7"
          strokeDasharray="2.5 2.5"
          strokeOpacity="0.75"
        />

        {/* Lower Track Sections (including Underpass) */}
        <g>{lowerSections.map(renderSection)}</g>

        {/* Bridge Cast Shadow & Deck */}
        {bridgeRibbonPath && (
          <g filter="url(#ff2d-bridge-shadow)">
            <path
              d={bridgeRibbonPath}
              fill="none"
              stroke="#0F172A"
              strokeWidth={TRACK_HALF_W * 2 + 3.2}
              strokeLinecap="butt"
            />
            <path
              d={bridgeRibbonPath}
              fill="none"
              stroke="#94A3B8"
              strokeWidth={TRACK_HALF_W * 2 + 2.2}
              strokeOpacity="0.4"
              strokeLinecap="butt"
            />
          </g>
        )}

        {/* Upper Bridge Overpass Sections */}
        <g>{upperSections.map(renderSection)}</g>

        {/* Crisp Exact-Position Car Markers & Optional Driver Pins (native SVG transform!) */}
        {Object.entries(playersByTile).map(([tileIdxStr, group]) => {
          const tile = FORMULA_BOARD[Number(tileIdxStr)];
          if (!tile) return null;
          const { mid } = tile.geo;
          // Angle in degrees so arrow pointing RIGHT (+x) faces along (tx, tz)
          const angleDeg = (Math.atan2(mid.tz, mid.tx) * 180) / Math.PI;

          return group.map((player, k) => {
            const laneOffset = group.length === 1 ? 0 : (k - (group.length - 1) / 2) * 3.0;
            const cx = mid.x + mid.nx * laneOffset;
            const cz = mid.z + mid.nz * laneOffset;
            const isCurrent = activePlayer?.id === player.id;

            return (
              <g key={player.id} className="pointer-events-none">
                {/* Directional Racing Car Arrow Marker right on the track spline */}
                <g transform={`translate(${cx.toFixed(1)} ${cz.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`}>
                  {isCurrent && (
                    <circle
                      cx="0"
                      cy="0"
                      r="5.6"
                      fill={player.colorHex}
                      fillOpacity="0.22"
                      stroke={player.colorHex}
                      strokeWidth="0.9"
                    />
                  )}
                  <polygon
                    points="4.8,0 -3.2,-2.6 -1.8,0 -3.2,2.6"
                    fill={player.colorHex}
                    stroke="#0B0E14"
                    strokeWidth="0.7"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Crisp Driver Pin Tag floating cleanly above the car */}
                {showPins && (
                  <g transform={`translate(${cx.toFixed(1)} ${(cz - 7.4 - k * 5.2).toFixed(1)})`}>
                    <rect
                      x="-13"
                      y="-4.2"
                      width="26"
                      height="6.4"
                      rx="3.2"
                      fill="#0B0E14"
                      fillOpacity="0.92"
                      stroke={player.colorHex}
                      strokeWidth="0.7"
                    />
                    <text
                      x="0"
                      y="0.2"
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="3.2"
                      fontFamily="system-ui, sans-serif"
                      fontWeight="700"
                    >
                      {player.name.slice(0, 7)}
                    </text>
                  </g>
                )}
              </g>
            );
          });
        })}

        {/* Subtle Rain Streaks when raining */}
        {isRain && (
          <g className="pointer-events-none" opacity="0.35">
            {Array.from({ length: 22 }).map((_, i) => {
              const rx = -152 + ((i * 31) % 304);
              const ry = -90 + ((i * 41) % 180);
              return (
                <line
                  key={i}
                  x1={rx}
                  y1={ry}
                  x2={rx - 6}
                  y2={ry + 14}
                  stroke="#38BDF8"
                  strokeWidth="0.7"
                  strokeLinecap="round"
                  className="ff-rain-drop"
                  style={{ animationDelay: `${(i % 8) * 110}ms` }}
                />
              );
            })}
          </g>
        )}
      </svg>

      {/* Top-Right Collapsible 2D View Controls (Ownership Glow & Driver Pins) */}
      <div className="absolute top-3 right-3 z-20">
        {panelCollapsed ? (
          <button
            type="button"
            onClick={() => setPanelCollapsed(false)}
            className="flex items-center gap-2 rounded-full border border-[#2A303B] bg-[#0B0E14]/90 px-3 py-1.5 text-[11px] font-mono text-[#E2E8F0] backdrop-blur-md shadow-lg cursor-pointer"
          >
            <span>2D View</span>
            {ownershipGlow && <span className="h-2 w-2 rounded-full bg-[#5EEAD4]" />}
            <span className="text-[#94A3B8]">+</span>
          </button>
        ) : (
          <div className="w-52 rounded-2xl border border-[#2A303B] bg-[#0B0E14]/90 backdrop-blur-md p-2.5 shadow-xl space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">2D Map View</span>
              <button
                type="button"
                onClick={() => setPanelCollapsed(true)}
                className="rounded px-1 text-[11px] font-mono text-[#94A3B8] hover:text-white cursor-pointer"
              >
                –
              </button>
            </div>
            {onToggleOwnershipGlow && (
              <button
                type="button"
                onClick={onToggleOwnershipGlow}
                className={`w-full flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                  ownershipGlow
                    ? 'border-[#5EEAD4]/60 bg-[#5EEAD4]/15 text-[#5EEAD4]'
                    : 'border-[#262E3D] bg-[#141923] text-[#94A3B8]'
                }`}
              >
                <span>Ownership Glow</span>
                <span className="font-mono text-[10px]">{ownershipGlow ? 'ON' : 'OFF'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowPins((p) => !p)}
              className={`w-full flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                showPins
                  ? 'border-[#5EEAD4]/60 bg-[#5EEAD4]/15 text-[#5EEAD4]'
                  : 'border-[#262E3D] bg-[#141923] text-[#94A3B8]'
              }`}
            >
              <span>Driver Pins</span>
              <span className="font-mono text-[10px]">{showPins ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom-Left Clean Hover Tooltip (never collides with top-left CurrentTileCard) */}
      {hoveredTile && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-xl border border-[#2A303B] bg-[#0B0E14]/92 backdrop-blur-md px-3.5 py-2 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: hoveredTile.color }} />
            <span className="text-xs font-semibold text-[#F8FAFC]">
              #{hoveredTile.index} {hoveredTile.name}
            </span>
            {hoveredTile.country && (
              <span className="text-[10px] font-mono text-[#94A3B8]">{hoveredTile.country}</span>
            )}
          </div>
          <div className="mt-0.5 text-[11px] text-[#94A3B8]">
            {hoveredTile.ownable
              ? state.ownership[hoveredTile.index]?.ownerId
                ? `Owned by ${state.players.find((p) => p.id === state.ownership[hoveredTile.index].ownerId)?.name}`
                : `For Sale · $${hoveredTile.price}`
              : hoveredTile.shortName}
          </div>
        </div>
      )}

      {/* Bottom-Right Docked Telemetry Strip (Paddock Pot, Round, Weather — zero map overlap!) */}
      <div className="pointer-events-none absolute bottom-3 right-3 z-20 flex items-center gap-2.5 rounded-full border border-[#2A303B] bg-[#0B0E14]/90 px-3.5 py-1.5 text-[11px] font-mono backdrop-blur-md shadow-lg">
        <span className="text-[#94A3B8]">R{state.round}</span>
        <span className="text-[#334155]">|</span>
        <span className="text-[#5EEAD4]">Pot ${state.paddockPot}</span>
        <span className="text-[#334155]">|</span>
        <span style={{ color: weatherMeta.color }}>{weatherMeta.short}</span>
      </div>
    </div>
  );
}
