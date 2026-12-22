/* ============================================================================
   COBBLECREST — LOBBY (GAME MODE + SELECTABLE PLAZA PLAY RADIUS + SOLO/ONLINE)
   ============================================================================ */

import React, { useState } from 'react';
import { PLAY_RADII } from '../data/townLayout.js';
import { TOWN_MODES } from '../engine/townModes.js';
import { TownMonogram } from './TownLogo.jsx';

export default function TownLobby({ initialRoomCode = '', online, onStartSolo, onBackToHub }) {
  const [playerName, setPlayerName] = useState('Joel');
  const [selectedMode, setSelectedMode] = useState('tag');
  const [selectedRadiusId, setSelectedRadiusId] = useState('medium');
  const [botCount, setBotCount] = useState(4);
  const [joinCode, setJoinCode] = useState(initialRoomCode);

  const radiusObj = PLAY_RADII.find((r) => r.id === selectedRadiusId) || PLAY_RADII[1];

  return (
    <div className="min-h-screen bg-[#0c101b] text-slate-100">
      <div className="mx-auto max-w-5xl px-5 py-8 space-y-7">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="flex items-center gap-3.5">
            <TownMonogram size={48} />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">Cobblecrest</h1>
              <p className="text-xs text-slate-400">
                3D Multi-District Town Playground · Enterable Buildings · Day/Night/Rain · 5 Game Modes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToHub}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            ← Games Hub
          </button>
        </div>

        {/* 1. Choose Game Mode */}
        <section className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
            1. Choose Your Game Mode
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {TOWN_MODES.map((m) => {
              const active = selectedMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-400/12 shadow-lg'
                      : 'border-slate-800 bg-slate-900/65 hover:border-slate-600'
                  }`}
                >
                  <div className="text-2xl">{m.icon}</div>
                  <div className="mt-1.5 text-sm font-bold text-white">{m.name}</div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-400">{m.summary}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Choose Selectable Play Radius centered on Grand Main Plaza */}
        <section className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
            2. Play Area Radius (Centered on Main Plaza &amp; Gothic Church)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {PLAY_RADII.map((r) => {
              const active = selectedRadiusId === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRadiusId(r.id)}
                  className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                    active
                      ? 'border-sky-400 bg-sky-400/12 shadow-lg'
                      : 'border-slate-800 bg-slate-900/65 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{r.label}</span>
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                      {r.radius}m · {r.playersHint}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-400">{r.desc}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Solo vs Bots OR Live Firebase Room with Friends */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Solo / Bot Playground */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
            <div className="text-sm font-bold text-white">Play Solo (with AI Town Bots)</div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs text-slate-400">
                <span>Your Name</span>
                <input
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs text-slate-400">
                <span>AI Bots ({botCount})</span>
                <input
                  type="range"
                  min="0"
                  max="7"
                  value={botCount}
                  onChange={(e) => setBotCount(Number(e.target.value))}
                  className="mt-2.5 w-full accent-amber-400"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() =>
                onStartSolo({
                  playerName: playerName.trim() || 'Joel',
                  modeId: selectedMode,
                  playRadius: radiusObj.radius,
                  botCount,
                })
              }
              className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
            >
              Enter Cobblecrest ({radiusObj.label}) →
            </button>
          </div>

          {/* Live Online Room with Friends */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">Live Room with Friends</span>
              <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                {online.available ? 'Firebase Ready' : 'Offline Mode'}
              </span>
            </div>
            {online.error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {online.error}
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={5}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="5-CHAR CODE"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs uppercase tracking-widest text-white focus:border-sky-400 focus:outline-none"
              />
              <button
                type="button"
                disabled={!online.available || online.busy || joinCode.trim().length !== 5}
                onClick={() =>
                  online.joinRoom({
                    code: joinCode,
                    playerName: playerName.trim() || 'Guest',
                  })
                }
                className="rounded-xl border border-sky-400/50 bg-sky-400/15 px-4 py-2 text-xs font-bold text-sky-200 hover:bg-sky-400/25 disabled:opacity-40 cursor-pointer"
              >
                Join Room
              </button>
            </div>
            <button
              type="button"
              disabled={!online.available || online.busy}
              onClick={() =>
                online.createRoom({
                  hostName: playerName.trim() || 'Joel',
                  modeId: selectedMode,
                  playRadius: radiusObj.radius,
                })
              }
              className="w-full rounded-xl border border-amber-400/40 bg-amber-400/10 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-400/20 disabled:opacity-40 cursor-pointer"
            >
              {online.busy ? 'Connecting...' : 'Create Private Room & Get Code'}
            </button>
          </div>
        </div>

        {/* Quick Controls Guide */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/45 px-5 py-3.5 text-[11px] text-slate-400 flex flex-wrap gap-x-6 gap-y-1.5">
          <span><strong className="text-slate-200">WASD / Arrows</strong> Move &amp; Turn</span>
          <span><strong className="text-slate-200">Mouse Drag / Lock</strong> Look Around</span>
          <span><strong className="text-slate-200">Space</strong> Jump</span>
          <span><strong className="text-slate-200">Shift</strong> Sprint</span>
          <span><strong className="text-slate-200">E</strong> Open / Close Doors</span>
          <span><strong className="text-slate-200">V</strong> 1st / 3rd Person</span>
          <span><strong className="text-slate-200">Hold F / Click</strong> Draw Bow (Feel-Aim)</span>
        </div>
      </div>
    </div>
  );
}
