/* ============================================================================
   MOUNTAIN MADNESS — ILLUSTRATED MONUMENT-VALLEY 2D ELEVATION ZIGZAG MAP
   ============================================================================ */

import React from 'react';
import { MOUNTAIN_TILES, TOTAL_TILES } from '../data/mountainConfig.js';

export default function Board2D({ game }) {
  const pathD = MOUNTAIN_TILES.map((t, i) => `${i === 0 ? 'M' : 'L'} ${t.x2d} ${t.y2d}`).join(' ');

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#1a1c3b] via-[#3d2e59] via-45% to-[#1f3b4d] p-4">
      <svg
        viewBox="0 0 100 100"
        className="h-full max-h-[82vh] w-full max-w-[680px] drop-shadow-[0_24px_50px_rgba(0,0,0,0.45)]"
      >
        <defs>
          <linearGradient id="mm2d_mtn" x1="50" y1="8" x2="50" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="28%" stopColor="#e2d5e8" />
            <stop offset="65%" stopColor="#d99a8b" />
            <stop offset="100%" stopColor="#6ea895" />
          </linearGradient>
        </defs>

        {/* Distant twin alpine silhouettes */}
        <polygon points="0,95 22,38 45,95" fill="#2c355c" opacity="0.55" />
        <polygon points="56,95 80,34 100,95" fill="#293154" opacity="0.55" />

        {/* Narrowing Hero Mountain Silhouette */}
        <polygon points="50,7 94,96 6,96" fill="url(#mm2d_mtn)" />

        {/* Pastel Summit Castle atop Circle 47 */}
        <g transform="translate(45, 2.2)">
          <rect x="1.5" y="4" width="7" height="5" rx="0.6" fill="#f8f2ea" />
          <polygon points="1.5,4 3,1 4.5,4" fill="#38bdf8" />
          <polygon points="5.5,4 7,1 8.5,4" fill="#38bdf8" />
          <polygon points="3.5,3.5 5,0 6.5,3.5" fill="#fb7185" />
          <rect x="4.1" y="6.4" width="1.8" height="2.6" rx="0.8" fill="#fbbf24" />
        </g>

        {/* 3/4 Altitude Misty Cloud Belt */}
        <g opacity="0.72">
          <ellipse cx="26" cy="31" rx="16" ry="3.2" fill="#ffffff" />
          <ellipse cx="52" cy="33" rx="22" ry="3.6" fill="#f0f9ff" />
          <ellipse cx="76" cy="30.5" rx="15" ry="3.0" fill="#ffffff" />
        </g>

        {/* Special shortcut & trapdoor connector arcs */}
        {MOUNTAIN_TILES.map((t) => {
          if (!t.special || t.special.target === undefined) return null;
          const dest = MOUNTAIN_TILES[t.special.target];
          const stroke = t.special.type === 'catapult' ? '#34d399' : '#fb7185';
          return (
            <line
              key={`link-${t.index}`}
              x1={t.x2d}
              y1={t.y2d}
              x2={dest.x2d}
              y2={dest.y2d}
              stroke={stroke}
              strokeWidth="0.65"
              strokeDasharray="1.4 1.2"
              opacity="0.72"
            />
          );
        })}

        {/* Zigzag trail spine */}
        <path
          d={pathD}
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.05"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.65"
        />

        {/* 120 Circular Stepping Tiles */}
        {MOUNTAIN_TILES.map((t) => {
          const sp = t.special;
          let fill = t.index === TOTAL_TILES - 1 ? '#fde047' : '#fff7ed';
          let glyph =
            t.index === 0 ? 'GO' : t.index === TOTAL_TILES - 1 ? '★' : t.index % 10 === 0 ? String(t.index) : '';
          if (sp?.type === 'trapdoor') { fill = '#fb7185'; glyph = '⬇'; }
          else if (sp?.type === 'catapult') { fill = '#34d399'; glyph = '⬆'; }
          else if (sp?.type === 'mystery_door') { fill = '#2dd4bf'; glyph = '?'; }
          else if (sp?.type === 'tailwind') { fill = '#38bdf8'; glyph = '≈'; }
          else if (sp?.type === 'boulder') { fill = '#a78bfa'; glyph = '●'; }

          return (
            <g key={t.index}>
              <circle
                cx={t.x2d}
                cy={t.y2d}
                r={t.index === TOTAL_TILES - 1 ? 2.1 : sp ? 1.38 : 1.02}
                fill={fill}
                stroke="#0f172a"
                strokeWidth="0.28"
              />
              {glyph && (
                <text
                  x={t.x2d}
                  y={t.y2d + 0.42}
                  textAnchor="middle"
                  fontSize={sp ? '1.35' : '1.0'}
                  fontWeight="800"
                  fill="#0f172a"
                >
                  {glyph}
                </text>
              )}
            </g>
          );
        })}

        {/* Live Climber Pins */}
        {game.players.map((pl, idx) => {
          const tile = MOUNTAIN_TILES[pl.tile] || MOUNTAIN_TILES[0];
          const offsetX = (idx - (game.players.length - 1) / 2) * 2.1;
          return (
            <g key={pl.id} transform={`translate(${tile.x2d + offsetX}, ${tile.y2d - 2.2})`}>
              <circle r="2.2" fill={pl.color} stroke="#ffffff" strokeWidth="0.6" />
              <text
                y="-3"
                textAnchor="middle"
                fontSize="2.2"
                fontWeight="800"
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth="0.35"
                paintOrder="stroke"
              >
                {pl.name}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Legend Pill */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-2 rounded-xl border border-white/15 bg-slate-950/75 px-3 py-1.5 text-[10px] font-semibold text-slate-200 backdrop-blur">
        <span className="text-teal-300">? Portal (±3)</span>
        <span className="text-emerald-300">⬆ Catapult</span>
        <span className="text-rose-300">⬇ Trapdoor</span>
        <span className="text-sky-300">≈ Updraft</span>
      </div>
    </div>
  );
}
