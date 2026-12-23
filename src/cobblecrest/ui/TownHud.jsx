/* ============================================================================
   COBBLECREST — IN-GAME TRANSLUCENT HUD OVERLAY
   - Mode switcher, Play Radius switcher, Day/Night/Rain, Camera (`V`) & Mouse Lock
   - Hide & Seek 2.0-second circular Gaze-Lock Ring right at screen center!
   - Bow & Arrow organic feel-draw tension bar (zero cheat crosshair!)
   - Interactive `[E] Open / Close Door` prompt when near any enterable doorway!
   ============================================================================ */

import React, { useState } from 'react';
import { PLAY_RADII } from '../data/townLayout.js';
import { TOWN_MODES } from '../engine/townModes.js';

export default function TownHud({
  hud,
  skyPhase,
  timeMode,
  isRaining,
  isHostOrSolo,
  onSelectMode,
  onSelectRadius,
  onTimeMode,
  onToggleRain,
  onToggleCam,
  onLockMouse,
}) {
  const [controlsOpen, setControlsOpen] = useState(false);
  const modeInfo = TOWN_MODES.find((m) => m.id === hud.modeId) || TOWN_MODES[0];
  const mins = Math.floor((hud.roundTime || 0) / 60);
  const secs = String((hud.roundTime || 0) % 60).padStart(2, '0');

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3.5">
      {/* Top Row: Objective Pill (Left) + Sky/Rain/Mode Controls (Right) */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto rounded-2xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 backdrop-blur-md shadow-xl max-w-xs">
          <div className="flex items-center gap-2 text-xs font-extrabold text-white">
            <span>{modeInfo.icon}</span>
            <span>{modeInfo.name}</span>
            {hud.modeId !== 'roam' && (
              <span className="ml-auto rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                {mins}:{secs}
              </span>
            )}
          </div>
          <div className="mt-1 text-[11px] text-slate-300">
            {hud.modeId === 'tag' && (
              <span>
                IT: <strong className="text-rose-300">{hud.itName}</strong>
                {hud.isMeIt ? ' (Chase & touch someone!)' : ' (Run & slam doors!)'}
              </span>
            )}
            {hud.modeId === 'hide' && (
              <span>
                {hud.hideCountdown > 0
                  ? `Hiders scattering: ${hud.hideCountdown}s left...`
                  : `Caught ${hud.caughtCount} / ${hud.totalHiders} · Center Hider 2s to catch!`}
              </span>
            )}
            {hud.modeId === 'archer' && (
              <span>Hold <strong>F</strong> or <strong>Click</strong> to draw bow · Release to shoot</span>
            )}
            {hud.modeId === 'ctf' && (
              <span className="flex items-center gap-3 font-mono">
                <span className="text-rose-400">RED {hud.teamScores?.red || 0}</span>
                <span className="text-slate-500">vs</span>
                <span className="text-sky-400">BLUE {hud.teamScores?.blue || 0}</span>
              </span>
            )}
            {hud.modeId === 'roam' && (
              <span>
                Alt: {hud.myAltitude}m · Relics: <strong className="text-amber-300">{hud.relicsFound || 0}/{hud.totalRelics || 12}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Right Controls: Time of Day, Rain, Camera & Quick Mode/Radius */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-slate-950/75 p-1 backdrop-blur-md text-[11px]">
            {['auto', 'sunrise', 'day', 'sunset', 'night'].map((tm) => (
              <button
                key={tm}
                type="button"
                onClick={() => onTimeMode(tm)}
                className={`rounded-lg px-2 py-1 font-semibold capitalize transition cursor-pointer ${
                  timeMode === tm ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {tm === 'auto' ? `Auto (${skyPhase})` : tm}
              </button>
            ))}
            <button
              type="button"
              onClick={onToggleRain}
              className={`rounded-lg px-2 py-1 font-semibold transition cursor-pointer ${
                isRaining ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {isRaining ? '🌧️ Rain ON' : '☁️ Rain'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setControlsOpen((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold backdrop-blur cursor-pointer ${
                controlsOpen
                  ? 'border-amber-400/60 bg-amber-400/20 text-amber-200'
                  : 'border-white/10 bg-slate-950/75 text-slate-200 hover:border-amber-400/50'
              }`}
            >
              {controlsOpen ? '✕ Hide Keys' : '? Controls'}
            </button>
            <button
              type="button"
              onClick={onToggleCam}
              className="rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold text-slate-200 backdrop-blur hover:border-amber-400/50 cursor-pointer"
            >
              Cam: {hud.cameraMode === 'first' ? '1st Person' : '3rd Person'} (V)
            </button>
            <button
              type="button"
              onClick={onLockMouse}
              className="rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold text-sky-200 backdrop-blur hover:border-sky-400/50 cursor-pointer"
            >
              {hud.pointerLocked ? 'Mouse Locked (Esc)' : 'Lock Mouse Look'}
            </button>
          </div>

          {controlsOpen && (
            <div className="w-64 rounded-2xl border border-amber-300/35 bg-slate-950/90 p-3 text-[11px] text-slate-200 shadow-2xl backdrop-blur-md space-y-1.5">
              <div className="font-bold uppercase tracking-wider text-amber-300 text-[10px]">
                Key Controls Legend
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Move</span>
                <span className="font-mono text-white">W A S D / ↑ ↓</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Turn Left / Right</span>
                <span className="font-mono text-white">← → / Mouse</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Aim / Cam Up &amp; Down</span>
                <span className="font-mono text-amber-200">Q (Up) · R (Down)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Jump / Sprint</span>
                <span className="font-mono text-white">Space · Shift</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Open / Close Doors</span>
                <span className="font-mono text-white">E</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">1st / 3rd Person Cam</span>
                <span className="font-mono text-white">V</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Bow Draw &amp; Shoot</span>
                <span className="font-mono text-emerald-300">Hold F / Click</span>
              </div>
            </div>
          )}

          {isHostOrSolo && (
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-slate-950/75 p-1 backdrop-blur-md text-[10px]">
              {TOWN_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMode(m.id)}
                  className={`rounded-md px-2 py-1 font-bold cursor-pointer ${
                    hud.modeId === m.id ? 'bg-white text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.icon} {m.name.split(' ')[0]}
                </button>
              ))}
              <span className="mx-0.5 text-slate-600">|</span>
              {PLAY_RADII.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectRadius(r.radius)}
                  className={`rounded-md px-1.5 py-1 font-mono font-bold cursor-pointer ${
                    hud.playRadius === r.radius ? 'bg-sky-400 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {r.radius}m
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Center Screen: Live Banner, Hide & Seek 2s Gaze-Lock Ring, and Bow Tension Meter */}
      <div className="flex flex-col items-center justify-center gap-3">
        {hud.banner && (
          <div className="rounded-2xl border border-amber-300/40 bg-slate-950/85 px-5 py-2 text-xs font-extrabold text-amber-200 shadow-2xl backdrop-blur">
            {hud.banner}
          </div>
        )}

        {/* Hide & Seek 2.0-second Center-Screen Fixation Ring */}
        {hud.modeId === 'hide' && hud.gazeProgress > 0.02 && (
          <div className="flex flex-col items-center gap-1.5">
            <svg width="76" height="76" viewBox="0 0 76 76">
              <circle cx="38" cy="38" r="30" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="5" />
              <circle
                cx="38"
                cy="38"
                r="30"
                fill="none"
                stroke="#a78bfa"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={188.5}
                strokeDashoffset={188.5 * (1 - hud.gazeProgress)}
                transform="rotate(-90 38 38)"
              />
            </svg>
            <span className="rounded-full bg-violet-500/80 px-3 py-0.5 text-[11px] font-bold text-white">
              Spotting {hud.gazeTargetName}... {Math.round(hud.gazeProgress * 100)}%
            </span>
          </div>
        )}

        {/* Bow & Arrow Feel-Draw Tension Gauge (NO target reticle!) */}
        {hud.modeId === 'archer' && hud.bowCharge > 0.02 && (
          <div className="mt-16 flex flex-col items-center gap-1">
            <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-900/80 border border-amber-400/40">
              <div
                className="h-full bg-gradient-to-r from-amber-300 to-rose-400"
                style={{ width: `${Math.round(hud.bowCharge * 100)}%` }}
              />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
              Bow Tension
            </span>
          </div>
        )}
      </div>

      {/* Bottom Row: Door Prompt (Center) + Compact Leaderboard (Left) */}
      <div className="flex items-end justify-between gap-3">
        <div className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 backdrop-blur-md text-[11px] min-w-[165px]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Town Players
          </div>
          <div className="space-y-0.5">
            {(hud.leaderboard || []).slice(0, 6).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 truncate text-slate-200">
                  <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                  {p.name}
                  {p.isIt && <span className="text-[9px] font-extrabold text-rose-400">IT</span>}
                </span>
                <span className="font-mono text-amber-300">{p.score}</span>
              </div>
            ))}
          </div>
        </div>

        {hud.nearDoor && (
          <div className="rounded-xl border border-amber-300/50 bg-slate-950/88 px-4 py-2 text-xs font-bold text-amber-200 shadow-xl backdrop-blur">
            Press <kbd className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-slate-950">E</kbd>{' '}
            to {hud.nearDoor.isOpen ? 'Close' : 'Open'} · {hud.nearDoor.buildingName}
          </div>
        )}

        <div className="flex flex-col items-end gap-2">
          {/* Crisp Live Town Mini-Map showing Plaza, Canal, Bridges, Cathedral, Castle & Play Radius */}
          <div className="rounded-2xl border border-white/15 bg-slate-950/82 p-2 backdrop-blur-md shadow-xl">
            <svg width="132" height="132" viewBox="-205 -205 410 410" className="block rounded-xl bg-[#161c29]">
              {/* Willow Park */}
              <rect x="-111" y="41" width="66" height="54" rx="8" fill="#214d3b" />
              <circle cx="-72" cy="66" r="10" fill="#0ea5e9" opacity="0.7" />
              {/* Town Canal */}
              <rect x="57" y="-205" width="14" height="410" fill="#0284c7" opacity="0.82" />
              {/* 3 Bridges */}
              <rect x="54" y="-83" width="20" height="10" fill="#cbd5e1" />
              <rect x="54" y="-5" width="20" height="10" fill="#cbd5e1" />
              <rect x="54" y="63" width="20" height="10" fill="#94a3b8" />
              {/* Main Avenues */}
              <line x1="-185" y1="0" x2="185" y2="0" stroke="#475569" strokeWidth="10" />
              <line x1="-160" y1="-78" x2="170" y2="-78" stroke="#475569" strokeWidth="8" />
              <line x1="-160" y1="68" x2="170" y2="68" stroke="#475569" strokeWidth="8" />
              <line x1="-24" y1="-155" x2="-24" y2="145" stroke="#475569" strokeWidth="7" />
              <line x1="24" y1="-155" x2="24" y2="145" stroke="#475569" strokeWidth="7" />
              <line x1="112" y1="-140" x2="112" y2="130" stroke="#475569" strokeWidth="9" />
              {/* Grand Main Plaza */}
              <rect x="-26" y="-24" width="52" height="48" rx="6" fill="#4b5563" />
              {/* Hero Landmarks: Cathedral (N), Castle Hill (NW), Town Hall (W) */}
              <rect x="-12" y="-62" width="24" height="36" rx="3" fill="#f59e0b" opacity="0.85" />
              <rect x="-126" y="-124" width="52" height="52" rx="6" fill="#a78bfa" opacity="0.55" />
              <rect x="-48" y="-28" width="16" height="20" rx="2" fill="#fb7185" opacity="0.8" />
              {/* Playable Radius Circle */}
              <circle
                cx="0"
                cy="0"
                r={hud.playRadius || 128}
                fill="none"
                stroke="#fbbf24"
                strokeWidth="5"
                strokeDasharray="10 8"
              />
              {/* Live Town Actors */}
              {(hud.miniActors || []).map((a) =>
                a.hideDot ? null : (
                  <circle
                    key={a.id}
                    cx={a.x}
                    cy={a.z}
                    r={a.isMe ? 11 : 7}
                    fill={a.isMe ? '#ffffff' : a.color}
                    stroke={a.isMe ? '#f59e0b' : '#0f172a'}
                    strokeWidth={a.isMe ? 5 : 2}
                  />
                )
              )}
            </svg>
            <div className="mt-1 flex items-center justify-between px-1 text-[9px] font-mono text-slate-400">
              <span>N ↑ · Relics {hud.relicsFound || 0}/{hud.totalRelics || 12}</span>
              <span className="text-amber-300">R {hud.playRadius}m</span>
            </div>
          </div>
          <div className="hidden sm:block rounded-xl border border-white/10 bg-slate-950/65 px-3 py-1.5 text-[10px] text-slate-400 backdrop-blur">
            WASD/Arrows Move · Drag Look · Space Jump · Shift Sprint · E Doors · V Cam
          </div>
        </div>
      </div>
    </div>
  );
}
