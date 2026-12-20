/* ============================================================================
   TOURIST TRAP — RESPONSIVE 2D TACTICAL BOARD
   SVG board drawn from engine/geometry.js. Supports wheel / pinch zoom, drag
   to pan, and animates travelers hopping tile-by-tile along each recorded
   move as bold teardrop map pins with their initials (pulse ring on the
   active traveler, fanned out when several share a tile). The hop-by-hop
   display positions come from GameTable (hooks/useAnimatedPositions.js),
   shared with the 3D world so both views always show the same spot.
   With the Ownership Map on, every owned tile is tinted and outlined in its
   owner's color (the legend is drawn by GameTable, shared with 3D).
   Patch 4A: a roll walked by hand lights its path (numbered steps) and
   pulses the destination; clicking one of those tiles walks there. The
   deck to draw from pulses in the centre and takes the click.
   ============================================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PALETTE, playerColorHex } from '../../config/theme.js';
import { computeBoardGeometry } from '../../engine/geometry.js';
import { departureBonus } from '../../engine/selectors.js';
import { HOP_MS } from '../../hooks/botPacing.js';
import { STEP_KINDS } from '../../hooks/useAnimatedPositions.js';
import BoardCenter from './BoardCenter.jsx';
import { GlyphPaths } from './LandmarkGlyph.jsx';
import MapPin from './MapPin.jsx';
import { pinOffsets } from './pinLayout.js';
import Tile2D from './Tile2D.jsx';

const S = 500; // normalized geometry → SVG user units
const MARGIN = 26;

function usePanZoom(baseBox) {
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const pointers = useRef(new Map());
  const pinch = useRef(null);
  const gestureMoved = useRef(false);
  const svgRef = useRef(null);

  const clamp = useCallback(
    (v) => {
      const k = Math.min(4, Math.max(1, v.k));
      const maxX = (baseBox.w - baseBox.w / k) / 2;
      const maxY = (baseBox.h - baseBox.h / k) / 2;
      return { k, x: Math.max(-maxX, Math.min(maxX, v.x)), y: Math.max(-maxY, Math.min(maxY, v.y)) };
    },
    [baseBox],
  );

  const box = useMemo(() => {
    const w = baseBox.w / view.k;
    const h = baseBox.h / view.k;
    return { x: baseBox.cx + view.x - w / 2, y: baseBox.cy + view.y - h / 2, w, h };
  }, [baseBox, view]);

  const toUser = useCallback(
    (clientX, clientY) => {
      const rect = svgRef.current.getBoundingClientRect();
      const scale = Math.min(rect.width / box.w, rect.height / box.h);
      const offX = (rect.width - box.w * scale) / 2;
      const offY = (rect.height - box.h * scale) / 2;
      return { x: box.x + (clientX - rect.left - offX) / scale, y: box.y + (clientY - rect.top - offY) / scale, scale };
    },
    [box],
  );

  const zoomAt = useCallback(
    (factor, clientX, clientY) => {
      setView((v) => {
        const k = Math.min(4, Math.max(1, v.k * factor));
        if (clientX === undefined) return clamp({ ...v, k });
        const p = toUser(clientX, clientY);
        const cx = baseBox.cx + v.x;
        const cy = baseBox.cy + v.y;
        const ratio = v.k / k;
        return clamp({ k, x: p.x - (p.x - cx) * ratio - baseBox.cx, y: p.y - (p.y - cy) * ratio - baseBox.cy });
      });
    },
    [baseBox, clamp, toUser],
  );

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const handlers = {
    onPointerDown: (e) => {
      if (pointers.current.size === 0) gestureMoved.current = false;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: false });
      if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()];
        pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) };
      }
    },
    onPointerMove: (e) => {
      const prev = pointers.current.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) {
        prev.moved = true;
        gestureMoved.current = true;
      }
      if (pointers.current.size === 2 && pinch.current) {
        pointers.current.set(e.pointerId, { ...prev, x: e.clientX, y: e.clientY });
        const [a, b] = [...pointers.current.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch.current.dist > 0) zoomAt(dist / pinch.current.dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
        pinch.current.dist = dist;
        return;
      }
      if (view.k > 1 && prev.moved) {
        const rect = svgRef.current.getBoundingClientRect();
        const scale = Math.min(rect.width / box.w, rect.height / box.h);
        setView((v) => clamp({ ...v, x: v.x - dx / scale, y: v.y - dy / scale }));
      }
      pointers.current.set(e.pointerId, { ...prev, x: e.clientX, y: e.clientY });
    },
    onPointerUp: (e) => {
      pointers.current.delete(e.pointerId);
      if (pointers.current.size < 2) pinch.current = null;
    },
    onPointerCancel: (e) => {
      pointers.current.delete(e.pointerId);
      pinch.current = null;
    },
  };

  const wasDrag = useCallback(() => gestureMoved.current, []);
  return { svgRef, box, view, handlers, zoomAt, reset: () => setView({ k: 1, x: 0, y: 0 }), wasDrag };
}

/**
 * @param {object} props
 * @param {object} props.game engine state
 * @param {Record<string,{index:number,kind:string,step:number}>} props.display animated token positions
 * @param {number|null} props.selectedTile
 * @param {(index:number)=>void} props.onSelectTile
 * @param {boolean} [props.ownershipMap] tint owned tiles in their owner's color
 * @param {number[]} [props.path] tiles still ahead of a hand-walked roll (last = destination)
 * @param {'boardingPass'|'travelDiary'|null} [props.drawDeck] the deck waiting to be drawn from
 * @param {(deck:string)=>void} [props.onDeckClick]
 */
export default function Board2D({ game, display, selectedTile, onSelectTile, ownershipMap = false, path = [], drawDeck = null, onDeckClick }) {
  const { board } = game;
  const geometry = useMemo(() => computeBoardGeometry(board.sides, board.tilesPerSide), [board.sides, board.tilesPerSide]);

  const geos = useMemo(
    () =>
      geometry.tiles.map((t) => ({
        polygon: t.polygon.map(([x, y]) => [x * S, y * S]),
        center: [t.center[0] * S, t.center[1] * S],
        angle: t.angle,
        w: t.width * S,
        h: t.height * S,
        outward: t.outward,
        tangent: t.tangent,
        isCorner: t.isCorner,
      })),
    [geometry],
  );

  const baseBox = useMemo(() => {
    const { minX, maxX, minY, maxY } = geometry.bounds;
    const w = (maxX - minX) * S + MARGIN * 2;
    const h = (maxY - minY) * S + MARGIN * 2;
    return { w, h, cx: ((minX + maxX) / 2) * S, cy: ((minY + maxY) / 2) * S };
  }, [geometry]);

  const { svgRef, box, view, handlers, zoomAt, reset, wasDrag } = usePanZoom(baseBox);

  const outerPoints = geometry.outer.map(([x, y]) => `${x * S * 1.025},${y * S * 1.025}`).join(' ');
  const innerPolygon = geometry.inner.map(([x, y]) => [x * S, y * S]);
  const innerApothem = (1 - geometry.depth) * S;
  const tokenSize = Math.min(geometry.edge, geometry.depth) * S * (board.sides === 6 ? 0.52 : 0.4);
  const pinR = tokenSize * 0.5;
  const current = game.players[game.turn.current];
  const gateBonus = departureBonus(game);
  const setColorById = useMemo(() => Object.fromEntries(board.sets.map((s) => [s.id, s.color.hex])), [board.sets]);

  const colorOf = useMemo(() => Object.fromEntries(game.players.map((p) => [p.id, playerColorHex(p.color)])), [game.players]);

  // Group travelers by displayed tile; each pin gets its offset on that tile.
  const byTile = new Map();
  for (const p of game.players) {
    if (p.bankrupt) continue;
    const idx = display[p.id]?.index ?? p.position;
    if (!byTile.has(idx)) byTile.set(idx, []);
    byTile.get(idx).push(p);
  }
  const pins = [];
  for (const [idx, players] of byTile) {
    const offsets = pinOffsets(players.length, pinR);
    players.forEach((p, i) => pins.push({ p, idx, offset: offsets[i] }));
  }
  // The active traveler's pin is drawn last, on top of everyone else's.
  const activeId = game.status === 'playing' && !current.bankrupt ? current.id : null;
  pins.sort((a, b) => (a.p.id === activeId) - (b.p.id === activeId) || a.offset[1] - b.offset[1]);

  const stations = board.stations;
  const handleSelect = useCallback(
    (index) => {
      if (wasDrag()) return;
      onSelectTile?.(index);
    },
    [onSelectTile, wasDrag],
  );

  return (
    <div className="tt-board relative h-full w-full select-none">
      <svg
        ref={svgRef}
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        className={`h-full w-full ${view.k > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
        style={{ touchAction: view.k > 1 ? 'none' : 'pan-y' }}
        preserveAspectRatio="xMidYMid meet"
        {...handlers}
        role="img"
        aria-label="Tourist Trap board"
      >
        <polygon points={outerPoints} fill="#0F1217" stroke="#232833" strokeWidth="2" />
        <BoardCenter game={game} innerApothem={innerApothem} innerPolygon={innerPolygon} drawDeck={drawDeck} onDeckClick={onDeckClick} />

        {board.tiles.map((tile) => {
          const own = game.ownership[tile.index] || null;
          return (
            <Tile2D
              key={tile.index}
              tile={tile}
              geo={geos[tile.index]}
              ownership={own}
              ownerColor={own ? colorOf[own.owner] : null}
              ownershipMap={ownershipMap}
              setColor={tile.setId ? setColorById[tile.setId] : null}
              isHighlighted={!current.bankrupt && current.position === tile.index}
              isSelected={selectedTile === tile.index}
              pathStep={path.indexOf(tile.index) + 1}
              isDestination={path.length > 0 && path[path.length - 1] === tile.index}
              loungePool={game.loungePool}
              gateBonus={gateBonus}
              onSelect={handleSelect}
            />
          );
        })}

        {stations && (
          <g style={{ pointerEvents: 'none' }}>
            <line
              x1={geos[stations.north].center[0]}
              y1={geos[stations.north].center[1]}
              x2={geos[stations.south].center[0]}
              y2={geos[stations.south].center[1]}
              stroke="#C4B5FD"
              strokeOpacity="0.45"
              strokeWidth="1.6"
              strokeDasharray="7 5"
            />
            {/* the cabin shuttles along the cable: ±45% of the span around its midpoint */}
            <g
              className="tt-gondola-glide"
              style={{
                '--tt-glide-x': `${(geos[stations.south].center[0] - geos[stations.north].center[0]) * 0.45}px`,
                '--tt-glide-y': `${(geos[stations.south].center[1] - geos[stations.north].center[1]) * 0.45}px`,
              }}
            >
              <GlyphPaths
                glyph="gondola"
                x={(geos[stations.north].center[0] + geos[stations.south].center[0]) / 2}
                y={(geos[stations.north].center[1] + geos[stations.south].center[1]) / 2}
                size={26}
                color="#C4B5FD"
              />
            </g>
          </g>
        )}

        {pins.map(({ p, idx, offset }) => {
          const geo = geos[idx];
          const x = geo.center[0] + offset[0];
          const y = geo.center[1] + offset[1];
          const d = display[p.id];
          const hop = d && STEP_KINDS.has(d.kind);
          return (
            <g
              key={p.id}
              style={{
                transform: `translate(${x}px, ${y}px)`,
                transition: `transform ${hop ? HOP_MS * 0.9 : 420}ms cubic-bezier(.3,.7,.4,1)`,
                pointerEvents: 'none',
              }}
            >
              <g key={d?.step} className={hop ? 'tt-token-hop' : 'tt-token-land'}>
                <MapPin name={p.name} color={colorOf[p.id]} r={pinR} active={p.id === activeId} dimmed={p.inJail} />
              </g>
            </g>
          );
        })}
      </svg>

      <div className="absolute bottom-2 right-2 flex flex-col gap-1">
        {[
          ['+', () => zoomAt(1.3), 'Zoom in'],
          ['−', () => zoomAt(1 / 1.3), 'Zoom out'],
          ['⟲', reset, 'Reset view'],
        ].map(([label, fn, aria]) => (
          <button
            key={aria}
            type="button"
            onClick={fn}
            aria-label={aria}
            className="h-8 w-8 rounded-lg border border-[#2A303B] bg-[#181C22]/90 text-sm text-[#CBD5E1] backdrop-blur hover:border-[#5EEAD4]/60 hover:text-white"
          >
            {label}
          </button>
        ))}
      </div>
      <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-[#0B0D11]/70 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B]" style={{ color: PALETTE.textDim }}>
        {board.size} tiles · scroll / pinch to zoom
      </span>
    </div>
  );
}
