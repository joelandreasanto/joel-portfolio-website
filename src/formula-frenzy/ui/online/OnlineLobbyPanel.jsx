import React, { useState } from 'react';
import { CARS, DEFAULT_BOT_NAMES } from '../../data/cars.js';
import { DRIVER_COLORS } from '../../config/theme.js';
import { DEFAULT_SETTINGS, MAX_PLAYERS, TARGET_LAP_OPTIONS } from '../../config/rules.js';
import { onlineAvailable } from '../../net/firebaseClient.js';
import { buildInviteUrl, normalizeRoomCode } from '../../net/roomApi.js';
import { CarSilhouetteIcon } from '../board/CarSilhouetteIcon.jsx';

export function OnlineLobbyPanel({ online, initialInviteCode = '' }) {
  const [name, setName] = useState('Joel');
  const [car, setCar] = useState('modern-formula');
  const [color, setColor] = useState('rosso');
  const [joinCode, setJoinCode] = useState(initialInviteCode);
  const [copied, setCopied] = useState(false);

  if (!onlineAvailable) {
    return (
      <div className="rounded-3xl border border-[#242B37] bg-[#131720] p-6 text-center space-y-2">
        <div className="text-sm font-semibold text-[#F8FAFC]">Online Rooms Unavailable in This Build</div>
        <p className="text-xs text-[#94A3B8]">
          Add the 5 <code className="text-[#5EEAD4]">VITE_FIREBASE_*</code> variables to <code className="text-[#5EEAD4]">.env.local</code> or Vercel to enable private rooms. Solo & pass-and-play work offline.
        </p>
      </div>
    );
  }

  // Waiting Room View
  if (online.roomCode && online.roomData) {
    const members = Object.entries(online.roomData.members || {});
    const bots = Object.entries(online.roomData.bots || {});
    const totalSeats = members.length + bots.length;
    const settings = { ...DEFAULT_SETTINGS, ...(online.roomData.meta?.settings || {}) };
    const inviteUrl = buildInviteUrl(online.roomCode);

    const handleAddBot = () => {
      if (totalSeats >= MAX_PLAYERS) return;
      const idx = bots.length + 1;
      online.addBot(`b${Date.now().toString().slice(-3)}`, {
        name: DEFAULT_BOT_NAMES[idx % DEFAULT_BOT_NAMES.length],
        car: CARS[(totalSeats) % CARS.length].id,
        color: DRIVER_COLORS[(totalSeats) % DRIVER_COLORS.length].id,
        order: idx,
      });
    };

    const copyLink = () => {
      navigator.clipboard?.writeText(inviteUrl).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      });
    };

    return (
      <div className="rounded-3xl border border-[#242B37] bg-[#131720] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#5EEAD4]">Private Online Paddock</div>
            <h2 className="text-2xl font-mono font-bold tracking-widest text-[#F8FAFC]">{online.roomCode}</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="rounded-xl border border-[#5EEAD4]/50 bg-[#5EEAD4]/15 px-3.5 py-2 text-xs font-semibold text-[#5EEAD4] cursor-pointer"
            >
              {copied ? 'Invite Link Copied!' : 'Copy Invite Link'}
            </button>
            <button
              type="button"
              onClick={online.leaveRoom}
              className="rounded-xl border border-[#2A303B] bg-[#191F2B] px-3 py-2 text-xs text-[#94A3B8] hover:text-white cursor-pointer"
            >
              Leave
            </button>
          </div>
        </div>

        {online.error && (
          <div className="rounded-xl border border-[#F43F5E]/60 bg-[#F43F5E]/10 px-3.5 py-2 text-xs text-[#FDA4AF]">
            {online.error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Seats List */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#E2E8F0]">
                Drivers ({totalSeats}/{MAX_PLAYERS})
              </span>
              {online.isOwner && totalSeats < MAX_PLAYERS && (
                <button
                  type="button"
                  onClick={handleAddBot}
                  className="rounded-lg border border-[#2A303B] bg-[#1B2230] px-2.5 py-1 text-xs text-[#5EEAD4] cursor-pointer"
                >
                  + Add AI Bot
                </button>
              )}
            </div>

            {members.map(([memberUid, m]) => {
              const isMe = memberUid === online.uid;
              const hex = DRIVER_COLORS.find((c) => c.id === m.color)?.hex || '#EF4444';
              return (
                <div
                  key={memberUid}
                  className="rounded-2xl border border-[#242B37] bg-[#0E121A] p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <CarSilhouetteIcon carId={m.car} color={hex} size={28} />
                    <div>
                      <div className="text-xs font-semibold text-[#F8FAFC]">
                        {m.name} {isMe && <span className="text-[#5EEAD4]">(You)</span>}{' '}
                        {memberUid === online.roomData.meta?.ownerUid && (
                          <span className="rounded bg-[#F43F5E]/20 px-1.5 py-px text-[9px] font-mono text-[#FDA4AF]">
                            HOST
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#94A3B8]">
                        {CARS.find((c) => c.id === m.car)?.name}
                      </div>
                    </div>
                  </div>

                  {isMe && (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={m.car}
                        onChange={(e) => online.updateSeat({ car: e.target.value })}
                        className="rounded-lg border border-[#262E3D] bg-[#141923] px-2 py-1 text-[11px] text-[#E2E8F0]"
                      >
                        {CARS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      {DRIVER_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => online.updateSeat({ color: c.id })}
                          className={`w-3.5 h-3.5 rounded-full ${m.color === c.id ? 'ring-2 ring-white' : 'opacity-60'}`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {bots.map(([botKey, b]) => {
              const hex = DRIVER_COLORS.find((c) => c.id === b.color)?.hex || '#5EEAD4';
              return (
                <div
                  key={botKey}
                  className="rounded-2xl border border-[#242B37] bg-[#0E121A] p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <CarSilhouetteIcon carId={b.car} color={hex} size={28} />
                    <div>
                      <div className="text-xs font-semibold text-[#CBD5E1]">
                        {b.name} <span className="rounded bg-[#1E2634] px-1 text-[9px] font-mono">AI</span>
                      </div>
                      <div className="text-[10px] text-[#94A3B8]">
                        {CARS.find((c) => c.id === b.car)?.name}
                      </div>
                    </div>
                  </div>
                  {online.isOwner && (
                    <button
                      type="button"
                      onClick={() => online.removeBot(botKey)}
                      className="text-xs text-[#64748B] hover:text-[#F43F5E] px-2 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Host Settings & Start */}
          <div className="lg:col-span-5 rounded-2xl border border-[#242B37] bg-[#0E121A] p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-3 text-xs">
              <div className="font-semibold uppercase tracking-wider text-[#E2E8F0]">Room Rules</div>

              <div className="grid grid-cols-2 gap-1.5">
                {['classic', 'championship'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={!online.isOwner}
                    onClick={() => online.updateSettings({ ...settings, mode: m })}
                    className={`rounded-lg border py-1.5 capitalize ${
                      settings.mode === m
                        ? 'border-[#F43F5E] bg-[#F43F5E]/15 text-white'
                        : 'border-[#262E3D] text-[#94A3B8]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {settings.mode === 'championship' && (
                <div className="flex gap-1.5">
                  {TARGET_LAP_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={!online.isOwner}
                      onClick={() => online.updateSettings({ ...settings, targetLaps: n })}
                      className={`flex-1 rounded-lg border py-1 font-mono text-[11px] ${
                        settings.targetLaps === n
                          ? 'border-[#5EEAD4] bg-[#5EEAD4]/15 text-[#5EEAD4]'
                          : 'border-[#262E3D] text-[#94A3B8]'
                      }`}
                    >
                      {n}L
                    </button>
                  ))}
                </div>
              )}

              {[
                { key: 'startLights', label: '5-Light Start Reaction' },
                { key: 'strategyDie', label: 'Strategy / DRS 3rd Die' },
                { key: 'weather', label: 'Dynamic Rain' },
                { key: 'liveAuctions', label: 'Live Auctions' },
              ].map((t) => (
                <label key={t.key} className="flex items-center justify-between text-[#CBD5E1]">
                  <span>{t.label}</span>
                  <input
                    type="checkbox"
                    disabled={!online.isOwner}
                    checked={Boolean(settings[t.key])}
                    onChange={(e) => online.updateSettings({ ...settings, [t.key]: e.target.checked })}
                    className="accent-[#F43F5E]"
                  />
                </label>
              ))}
            </div>

            {online.isOwner ? (
              <button
                type="button"
                disabled={totalSeats < 2}
                onClick={() => online.startMatch()}
                className={`w-full rounded-xl py-3 text-xs font-semibold transition ${
                  totalSeats >= 2
                    ? 'bg-[#F43F5E] hover:bg-[#FB7185] text-white cursor-pointer'
                    : 'bg-[#212733] text-[#64748B] cursor-not-allowed'
                }`}
              >
                {totalSeats < 2 ? 'Need at least 2 drivers' : 'Start Online Grand Prix →'}
              </button>
            ) : (
              <div className="rounded-xl border border-[#242B37] bg-[#141923] py-2.5 text-center text-xs text-[#94A3B8]">
                Waiting for host to start the race…
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Create or Join Room Form
  const colorHex = DRIVER_COLORS.find((c) => c.id === color)?.hex || '#EF4444';

  return (
    <div className="rounded-3xl border border-[#242B37] bg-[#131720] p-6 space-y-5">
      <div>
        <div className="text-[10px] font-mono uppercase tracking-widest text-[#5EEAD4]">Firebase Online Rooms</div>
        <h2 className="text-lg font-semibold text-[#F8FAFC]">Play Online with Friends</h2>
        <p className="text-xs text-[#94A3B8]">
          Private 5-character rooms with invite links, deterministic replay and latency-fair start lights.
        </p>
      </div>

      {online.error && (
        <div className="rounded-xl border border-[#F43F5E]/60 bg-[#F43F5E]/10 px-3.5 py-2 text-xs text-[#FDA4AF]">
          {online.error}
        </div>
      )}

      {/* Driver Setup */}
      <div className="rounded-2xl border border-[#242B37] bg-[#0E121A] p-4 flex flex-wrap items-center gap-3">
        <CarSilhouetteIcon carId={car} color={colorHex} size={34} />
        <input
          type="text"
          maxLength={16}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your driver name"
          className="rounded-xl border border-[#262E3D] bg-[#141923] px-3 py-2 text-xs text-[#F8FAFC] w-40"
        />
        <select
          value={car}
          onChange={(e) => setCar(e.target.value)}
          className="rounded-xl border border-[#262E3D] bg-[#141923] px-3 py-2 text-xs text-[#E2E8F0]"
        >
          {CARS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1.5">
          {DRIVER_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setColor(c.id)}
              className={`w-4 h-4 rounded-full ${color === c.id ? 'ring-2 ring-white' : 'opacity-65'}`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#242B37] bg-[#0E121A] p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="text-sm font-semibold text-[#F8FAFC]">Host a Private Room</div>
            <p className="text-xs text-[#94A3B8]">Get a 5-character code and invite link to share.</p>
          </div>
          <button
            type="button"
            disabled={online.busy}
            onClick={() => online.createRoom({ name, car, color })}
            className="w-full rounded-xl bg-[#F43F5E] hover:bg-[#FB7185] py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            {online.busy ? 'Creating…' : 'Create Private Room'}
          </button>
        </div>

        <div className="rounded-2xl border border-[#242B37] bg-[#0E121A] p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="text-sm font-semibold text-[#F8FAFC]">Join with Room Code</div>
            <p className="text-xs text-[#94A3B8]">Enter the 5-character code from the room host.</p>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
              placeholder="ABCDE"
              className="w-32 rounded-xl border border-[#262E3D] bg-[#141923] px-3 py-2 font-mono text-xs uppercase tracking-widest text-[#F8FAFC]"
            />
            <button
              type="button"
              disabled={online.busy || joinCode.length < 4}
              onClick={() => online.joinRoom({ code: joinCode, name, car, color })}
              className="flex-1 rounded-xl bg-[#5EEAD4] hover:bg-[#2DD4BF] py-2 text-xs font-semibold text-[#0B0E14] disabled:opacity-45 cursor-pointer"
            >
              Join Room
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
