/* ============================================================================
   MOUNTAIN MADNESS — LOBBY (SOLO VS BOTS, LOCAL 2–4P & FIREBASE ONLINE ROOMS)
   ============================================================================ */

import React, { useState } from 'react';
import { CLIMBER_ROSTER } from '../data/mountainConfig.js';
import { buildMMInviteUrl, normalizeMMCode } from '../net/mountainRoomApi.js';
import { MountainMonogram } from './MountainLogo.jsx';

export default function MountainLobby({
  initialRoomCode = '',
  online,
  pwa,
  onStartOffline,
}) {
  const [tab, setTab] = useState(initialRoomCode ? 'online' : 'offline');
  const [offlineMode, setOfflineMode] = useState('solo'); // 'solo' | 'local'
  const [botCount, setBotCount] = useState(2);
  const [localCount, setLocalCount] = useState(2);
  const [myName, setMyName] = useState('Climber');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [onlineBots, setOnlineBots] = useState(0);
  const [copied, setCopied] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const handleCopyInvite = async () => {
    if (!online.roomCode) return;
    try {
      await navigator.clipboard.writeText(buildMMInviteUrl(online.roomCode));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  // Online Waiting Room Lobby
  if (online.roomCode && !online.isPlaying) {
    const inviteUrl = buildMMInviteUrl(online.roomCode);
    const maxExtraBots = Math.max(0, 4 - online.membersList.length);
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#25234a_0%,#0d1321_65%)] text-slate-100">
        <div className="mx-auto max-w-2xl px-5 py-10">
          <div className="flex items-center justify-between">
            <a
              href="#games"
              className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
            >
              ← Games Hub
            </a>
            <button
              type="button"
              onClick={online.leaveRoom}
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300"
            >
              Leave Room
            </button>
          </div>

          <div className="mt-8 rounded-2xl border border-sky-400/30 bg-slate-900/80 p-6 shadow-2xl backdrop-blur">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-sky-300">
                Base Camp Online Room
              </p>
              <h1 className="mt-2 font-mono text-4xl font-extrabold tracking-[0.22em] text-white">
                {online.roomCode}
              </h1>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2 text-xs text-slate-300"
              />
              <button
                type="button"
                onClick={handleCopyInvite}
                className="rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-300"
              >
                {copied ? 'Copied!' : 'Copy Invite Link'}
              </button>
            </div>

            {online.error && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-rose-500/45 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
                <span>{online.error}</span>
                <button type="button" onClick={online.clearError} className="ml-2">✕</button>
              </div>
            )}

            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Seated Climbers ({online.membersList.length}/4)
              </p>
              <div className="mt-2 space-y-2">
                {online.membersList.map((m, idx) => {
                  const av = CLIMBER_ROSTER.find((a) => a.id === m.avatarId) || CLIMBER_ROSTER[idx % 4];
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-white">
                        <span
                          className="inline-block h-3 w-3 rounded-full"
                          style={{ backgroundColor: av.color }}
                        />
                        {m.name}
                        {m.id === online.uid && (
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
                            You
                          </span>
                        )}
                      </span>
                      <span className="text-slate-400">Ready</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {online.isHost ? (
              <div className="mt-6 space-y-3">
                {maxExtraBots > 0 && (
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2 text-xs">
                    <span className="text-slate-300">Add AI Bot Climbers</span>
                    <div className="flex gap-1">
                      {Array.from({ length: maxExtraBots + 1 }).map((_, n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setOnlineBots(n)}
                          className={`rounded-lg border px-2.5 py-1 font-mono font-bold ${
                            onlineBots === n
                              ? 'border-sky-400 bg-sky-400/20 text-sky-200'
                              : 'border-slate-800 bg-slate-900 text-slate-400'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => online.startOnlineMatch(onlineBots)}
                  className="w-full rounded-xl bg-gradient-to-r from-sky-400 to-rose-400 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110"
                >
                  Begin Mountain Climb!
                </button>
              </div>
            ) : (
              <p className="mt-6 text-center text-xs text-slate-400">
                Waiting for the room host to start the climb...
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(circle_at_top,#2a244d_0%,#0f1624_62%)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-slate-100">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-5 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a
            href="#games"
            className="rounded-lg border border-slate-800 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
          >
            ← Back to Games
          </a>
          <div className="flex items-center gap-2">
            {pwa && !pwa.isStandalone && pwa.canNativeInstall && (
              <button
                type="button"
                onClick={() => pwa.promptInstall()}
                className="rounded-full border border-emerald-400/50 bg-emerald-400/15 px-3 py-1 text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-400/25 cursor-pointer"
              >
                ⬇ Install App
              </button>
            )}
            {pwa && !pwa.isStandalone && !pwa.canNativeInstall && pwa.isIos && (
              <button
                type="button"
                onClick={() => setShowIosGuide((v) => !v)}
                className="rounded-full border border-sky-400/45 bg-sky-400/15 px-3 py-1 text-[11px] font-bold text-sky-200 transition hover:bg-sky-400/25 cursor-pointer"
              >
                ⬇ Add to Home Screen
              </button>
            )}
            <span className="hidden rounded-full border border-sky-400/35 bg-sky-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-300 sm:inline-block">
              3D Climb · Throne Room Finale · Online
            </span>
          </div>
        </div>

        {showIosGuide && pwa?.isIos && !pwa.isStandalone && (
          <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-sky-400/40 bg-slate-900/90 px-4 py-3 text-xs text-slate-200 shadow-lg backdrop-blur">
            <div>
              <p className="font-bold text-sky-200">Install Mountain Madness on iPhone / iPad</p>
              <p className="mt-1 text-slate-300">
                1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar · 2. Scroll down and tap{' '}
                <strong>Add to Home Screen</strong> · 3. Launch it full-screen from your Home Screen.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close install tip"
            >
              ✕
            </button>
          </div>
        )}

        {/* Hero */}
        <div className="mt-7 text-center">
          <div className="mx-auto inline-flex rounded-2xl border border-sky-400/35 bg-slate-900/80 p-3 shadow-[0_0_40px_rgba(56,189,248,0.18)]">
            <MountainMonogram size={52} />
          </div>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Mountain Madness
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300/85">
            Zigzag up a towering Monument-Valley peak through mine shafts, hinged trapdoors, and a
            3/4-altitude sea of clouds. Secretly pocket <strong className="text-amber-200">Double ×2</strong>{' '}
            &amp; <strong className="text-rose-300">Give-Minus</strong> cards, then hunt the hidden
            Royal Relic inside the real-time 3D Summit Castle!
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="mt-7 flex justify-center">
          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/90 p-1">
            <button
              type="button"
              onClick={() => setTab('offline')}
              className={`rounded-lg px-5 py-2 text-xs font-bold transition ${
                tab === 'offline' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Solo &amp; Local
            </button>
            <button
              type="button"
              onClick={() => setTab('online')}
              className={`rounded-lg px-5 py-2 text-xs font-bold transition ${
                tab === 'online' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Online Rooms
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 shadow-2xl backdrop-blur">
          {tab === 'offline' ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOfflineMode('solo')}
                  className={`rounded-xl border p-4 text-left transition ${
                    offlineMode === 'solo'
                      ? 'border-sky-400 bg-sky-400/12'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="text-sm font-bold text-white">Solo vs AI Climbers</div>
                  <div className="mt-1 text-xs text-slate-400">
                    Race 1–3 mischievous AI climbers up the peak
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setOfflineMode('local')}
                  className={`rounded-xl border p-4 text-left transition ${
                    offlineMode === 'local'
                      ? 'border-rose-400 bg-rose-400/12'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="text-sm font-bold text-white">Local Pass &amp; Play</div>
                  <div className="mt-1 text-xs text-slate-400">
                    2–4 players with poker-face Secret Pocket hide/peek
                  </div>
                </button>
              </div>

              {offlineMode === 'solo' ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="mm-name" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Your Name
                    </label>
                    <input
                      id="mm-name"
                      type="text"
                      maxLength={18}
                      value={myName}
                      onChange={(e) => setMyName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      AI Rivals
                    </p>
                    <div className="mt-1.5 grid grid-cols-3 gap-2">
                      {[1, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setBotCount(n)}
                          className={`rounded-xl border py-2 text-xs font-bold ${
                            botCount === n
                              ? 'border-sky-400 bg-sky-400/20 text-sky-200'
                              : 'border-slate-800 bg-slate-950 text-slate-400'
                          }`}
                        >
                          {n} Bot{n > 1 ? 's' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Human Climbers
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {[2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setLocalCount(n)}
                        className={`rounded-xl border py-2.5 text-xs font-bold ${
                          localCount === n
                            ? 'border-rose-400 bg-rose-400/20 text-rose-200'
                            : 'border-slate-800 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {n} Players
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (offlineMode === 'solo') {
                    const players = [
                      { id: 'p0', name: myName.trim() || 'You', isBot: false, avatar: CLIMBER_ROSTER[0] },
                    ];
                    for (let i = 1; i <= botCount; i += 1) {
                      players.push({
                        id: `bot_${i}`,
                        name: CLIMBER_ROSTER[i].name,
                        isBot: true,
                        avatar: CLIMBER_ROSTER[i],
                      });
                    }
                    onStartOffline({ mode: 'solo', players });
                  } else {
                    const players = Array.from({ length: localCount }, (_, idx) => ({
                      id: `p${idx}`,
                      name: `Climber ${idx + 1}`,
                      isBot: false,
                      avatar: CLIMBER_ROSTER[idx],
                    }));
                    onStartOffline({ mode: 'local', players });
                  }
                }}
                className="w-full rounded-xl bg-gradient-to-r from-sky-400 to-rose-400 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
              >
                Start Climbing the Mountain!
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {!online.available && (
                <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                  Firebase config not found in this build. Solo and Local Pass &amp; Play work fully offline.
                </div>
              )}
              {online.error && (
                <div className="flex items-center justify-between rounded-xl border border-rose-500/45 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
                  <span>{online.error}</span>
                  <button type="button" onClick={online.clearError} className="ml-2">✕</button>
                </div>
              )}
              <div>
                <label htmlFor="mm-online-name" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Your Climber Name
                </label>
                <input
                  id="mm-online-name"
                  type="text"
                  maxLength={18}
                  value={myName}
                  onChange={(e) => setMyName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div>
                    <h2 className="text-sm font-bold text-white">Create Private Room</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Get a 5-character code &amp; invite link for up to 4 climbers.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!online.available || online.busy}
                    onClick={() => online.createRoom({ playerName: myName })}
                    className="mt-4 w-full rounded-xl bg-sky-400 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-sky-300 disabled:opacity-50"
                  >
                    {online.busy ? 'Creating...' : 'Create Room'}
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div>
                    <h2 className="text-sm font-bold text-white">Join by Room Code</h2>
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(normalizeMMCode(e.target.value))}
                      placeholder="e.g. M8K4Q"
                      className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-center font-mono text-sm font-bold uppercase tracking-[0.24em] text-sky-200 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!online.available || online.busy || joinCode.length < 4}
                    onClick={() => online.joinRoom({ code: joinCode, playerName: myName })}
                    className="mt-4 w-full rounded-xl border border-sky-400/60 bg-sky-400/15 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-400/25 disabled:opacity-50"
                  >
                    {online.busy ? 'Joining...' : 'Join Climb'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
