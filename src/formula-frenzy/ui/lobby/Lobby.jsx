import React, { useState } from 'react';
import { CARS, DEFAULT_BOT_NAMES } from '../../data/cars.js';
import { DRIVER_COLORS } from '../../config/theme.js';
import {
  DEFAULT_SETTINGS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  STARTING_CASH_OPTIONS,
  TARGET_LAP_OPTIONS,
} from '../../config/rules.js';
import { FFMonogram } from '../brand/FFMonogram.jsx';
import { CarSilhouetteIcon } from '../board/CarSilhouetteIcon.jsx';
import { OnlineLobbyPanel } from '../online/OnlineLobbyPanel.jsx';

export function Lobby({ savedGame, onResume, onStartNew, online, initialInviteCode = '' }) {
  const [tab, setTab] = useState(initialInviteCode || online?.roomCode ? 'online' : 'local');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [seats, setSeats] = useState([
    { id: 'p1', name: 'Joel', isBot: false, car: 'modern-formula', color: 'rosso' },
    { id: 'p2', name: DEFAULT_BOT_NAMES[0], isBot: true, car: 'f40', color: 'teal' },
    { id: 'p3', name: DEFAULT_BOT_NAMES[1], isBot: true, car: '917k', color: 'papaya' },
    { id: 'p4', name: DEFAULT_BOT_NAMES[2], isBot: true, car: 'zonda-cinque', color: 'alpine' },
  ]);

  const addSeat = () => {
    if (seats.length >= MAX_PLAYERS) return;
    const idx = seats.length;
    setSeats([
      ...seats,
      {
        id: `p${idx + 1}`,
        name: DEFAULT_BOT_NAMES[idx % DEFAULT_BOT_NAMES.length],
        isBot: true,
        car: CARS[idx % CARS.length].id,
        color: DRIVER_COLORS[idx % DRIVER_COLORS.length].id,
      },
    ]);
  };

  const removeSeat = (id) => {
    if (seats.length <= MIN_PLAYERS) return;
    setSeats(seats.filter((s) => s.id !== id));
  };

  const updateSeat = (id, patch) => {
    setSeats(seats.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9] px-4 sm:px-6 py-8">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <FFMonogram size={48} />
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC]">
                Formula Frenzy
              </h1>
              <p className="text-xs text-[#94A3B8]">
                48-section figure-8 circuit · 24 real tracks · Start lights · Weather & Strategy Die
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="#games"
              className="rounded-xl border border-[#2A303B] bg-[#151922] px-3.5 py-2 text-xs text-[#CBD5E1] hover:border-[#5EEAD4]/50 hover:text-[#5EEAD4] transition"
            >
              ← Games Hub
            </a>
            {savedGame && (
              <button
                type="button"
                onClick={onResume}
                className="rounded-xl border border-[#5EEAD4]/50 bg-[#5EEAD4]/15 px-4 py-2 text-xs font-semibold text-[#5EEAD4] hover:bg-[#5EEAD4]/25 transition"
              >
                Resume Race (Round {savedGame.round})
              </button>
            )}
          </div>
        </div>

        {/* Mode Switcher: Solo / Local vs Private Online Room */}
        <div className="inline-flex rounded-2xl border border-[#242B37] bg-[#131720] p-1">
          {[
            { id: 'local', label: 'Solo & Pass-and-Play' },
            { id: 'online', label: online?.roomCode ? `Online Room (${online.roomCode})` : 'Private Online Rooms' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                tab === item.id ? 'bg-[#F43F5E] text-white' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'online' ? (
          <OnlineLobbyPanel online={online} initialInviteCode={initialInviteCode} />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Drivers & Cars */}
          <div className="lg:col-span-7 rounded-3xl border border-[#242B37] bg-[#131720] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[#E2E8F0]">
                  Starting Grid ({seats.length}/{MAX_PLAYERS})
                </h2>
                <p className="text-xs text-[#94A3B8]">Mix human players (local pass-and-play) and AI drivers.</p>
              </div>
              {seats.length < MAX_PLAYERS && (
                <button
                  type="button"
                  onClick={addSeat}
                  className="rounded-xl border border-[#2A303B] bg-[#1B212E] px-3 py-1.5 text-xs font-medium text-[#5EEAD4] hover:border-[#5EEAD4]/50 transition"
                >
                  + Add Driver
                </button>
              )}
            </div>

            <div className="space-y-3">
              {seats.map((seat) => {
                const colorHex = DRIVER_COLORS.find((c) => c.id === seat.color)?.hex || '#EF4444';
                return (
                  <div
                    key={seat.id}
                    className="rounded-2xl border border-[#242B37] bg-[#0E121A] p-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#161B26] border border-[#262E3D] flex items-center justify-center shrink-0">
                        <CarSilhouetteIcon carId={seat.car} color={colorHex} size={32} />
                      </div>
                      <input
                        type="text"
                        maxLength={16}
                        value={seat.name}
                        onChange={(e) => updateSeat(seat.id, { name: e.target.value })}
                        className="w-full rounded-lg border border-[#262E3D] bg-[#141923] px-2.5 py-1.5 text-sm text-[#F8FAFC] focus:border-[#5EEAD4] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateSeat(seat.id, { isBot: !seat.isBot })}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono transition ${
                          seat.isBot
                            ? 'border-[#334155] bg-[#1A202C] text-[#94A3B8]'
                            : 'border-[#5EEAD4]/50 bg-[#5EEAD4]/15 text-[#5EEAD4]'
                        }`}
                      >
                        {seat.isBot ? 'AI Bot' : 'Human'}
                      </button>

                      <select
                        value={seat.car}
                        onChange={(e) => updateSeat(seat.id, { car: e.target.value })}
                        className="rounded-lg border border-[#262E3D] bg-[#141923] px-2 py-1 text-xs text-[#E2E8F0] focus:border-[#5EEAD4] focus:outline-none"
                      >
                        {CARS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1">
                        {DRIVER_COLORS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            title={c.name}
                            onClick={() => updateSeat(seat.id, { color: c.id })}
                            className={`w-4 h-4 rounded-full transition ${
                              seat.color === c.id ? 'ring-2 ring-white ring-offset-1 ring-offset-[#0E121A]' : 'opacity-65 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>

                      {seats.length > MIN_PLAYERS && (
                        <button
                          type="button"
                          onClick={() => removeSeat(seat.id)}
                          className="ml-1 rounded-lg px-2 py-1 text-xs text-[#64748B] hover:text-[#F43F5E]"
                          title="Remove driver"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Race Settings */}
          <div className="lg:col-span-5 rounded-3xl border border-[#242B37] bg-[#131720] p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#E2E8F0]">Race Rules</h2>

              {/* Win Mode */}
              <div className="space-y-1.5">
                <label className="text-xs text-[#94A3B8]">Race Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'classic', title: 'Last Standing', sub: 'Classic bankruptcy' },
                    { id: 'championship', title: 'Championship', sub: 'Fixed laps + points' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSettings({ ...settings, mode: m.id })}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        settings.mode === m.id
                          ? 'border-[#F43F5E] bg-[#F43F5E]/15 text-[#F8FAFC]'
                          : 'border-[#262E3D] bg-[#0E121A] text-[#94A3B8]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{m.title}</div>
                      <div className="text-[10px] opacity-80">{m.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {settings.mode === 'championship' && (
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8]">Target Laps</label>
                  <div className="flex gap-2">
                    {TARGET_LAP_OPTIONS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSettings({ ...settings, targetLaps: n })}
                        className={`flex-1 rounded-lg border py-1.5 text-xs font-mono ${
                          settings.targetLaps === n
                            ? 'border-[#5EEAD4] bg-[#5EEAD4]/15 text-[#5EEAD4]'
                            : 'border-[#262E3D] bg-[#0E121A] text-[#94A3B8]'
                        }`}
                      >
                        {n} Laps
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Starting Cash */}
              <div className="space-y-1.5">
                <label className="text-xs text-[#94A3B8]">Starting Budget</label>
                <div className="flex flex-wrap gap-1.5">
                  {STARTING_CASH_OPTIONS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setSettings({ ...settings, startingCash: amt })}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-mono ${
                        settings.startingCash === amt
                          ? 'border-[#5EEAD4] bg-[#5EEAD4]/15 text-[#5EEAD4]'
                          : 'border-[#262E3D] bg-[#0E121A] text-[#94A3B8]'
                      }`}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-2 pt-1">
                {[
                  {
                    key: 'startLights',
                    label: '5-Light Start Reaction Sequence',
                    desc: 'Fastest reaction takes Pole; jump-starters skip Round 1.',
                  },
                  {
                    key: 'manualStep',
                    label: 'Manual Section-by-Section Driving',
                    desc: 'Step forward one section at a time with → / Space (or click Drive All).',
                  },
                  {
                    key: 'strategyDie',
                    label: 'Optional 3rd Strategy / DRS Die',
                    desc: 'Adds slipstream (+1..+3), DRS jump and Pit bonus faces.',
                  },
                  {
                    key: 'weather',
                    label: 'Dynamic Track Rain',
                    desc: 'Rain slows slick tyres (-1), aquaplanes doubles and boosts Fuel/Tyre fees.',
                  },
                  {
                    key: 'liveAuctions',
                    label: 'Live Paddock Auctions',
                    desc: 'Declined circuits go to live bidding starting at 50% reserve.',
                  },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#242B37] bg-[#0E121A] p-3 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-medium text-[#E2E8F0]">{opt.label}</div>
                      <div className="text-[11px] text-[#94A3B8]">{opt.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(settings[opt.key])}
                      onChange={(e) => setSettings({ ...settings, [opt.key]: e.target.checked })}
                      className="mt-1 h-4 w-4 accent-[#F43F5E]"
                    />
                  </label>
                ))}
              </div>

              {/* Bot Pacing */}
              <div className="flex items-center justify-between rounded-xl border border-[#242B37] bg-[#0E121A] px-3 py-2.5">
                <span className="text-xs text-[#94A3B8]">Bot Table Pacing</span>
                <div className="inline-flex rounded-lg bg-[#161B26] p-0.5 text-[11px]">
                  {['relaxed', 'fast'].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setSettings({ ...settings, botSpeed: spd })}
                      className={`rounded-md px-2.5 py-1 capitalize ${
                        settings.botSpeed === spd ? 'bg-[#5EEAD4] text-[#0B0E14] font-semibold' : 'text-[#94A3B8]'
                      }`}
                    >
                      {spd}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartNew({ seats, settings })}
              className="w-full rounded-2xl bg-[#F43F5E] hover:bg-[#FB7185] py-3.5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-[#F43F5E]/25 transition cursor-pointer"
            >
              Start Grand Prix →
            </button>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
