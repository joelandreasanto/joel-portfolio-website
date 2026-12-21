/* ============================================================================
   3D CHESS — LOBBY (SOLO VS AI, LOCAL 2P & FIREBASE PRIVATE ROOMS)
   ============================================================================ */

import React, { useState } from 'react';
import { buildChessInviteUrl, normalizeChessCode } from '../net/chessRoomApi.js';

const DIFFICULTIES = [
  { id: 'casual', label: 'Casual', desc: 'Relaxed tactics, forgiving play' },
  { id: 'club', label: 'Club', desc: 'Balanced positional play' },
  { id: 'grandmaster', label: 'Master', desc: 'Deep lookahead & sharp traps' },
];

export default function ChessLobby({
  initialRoomCode = '',
  online,
  onStartLocal,
  onStartAI,
}) {
  const [tab, setTab] = useState(initialRoomCode ? 'online' : 'offline');
  const [offlineMode, setOfflineMode] = useState('ai'); // 'ai' | 'local'
  const [difficulty, setDifficulty] = useState('club');
  const [side, setSide] = useState('w'); // 'w' | 'b' | 'random'

  const [playerName, setPlayerName] = useState('Player');
  const [hostSide, setHostSide] = useState('w');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = async () => {
    if (!online.roomCode) return;
    try {
      await navigator.clipboard.writeText(buildChessInviteUrl(online.roomCode));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  // Waiting room once host has created a room and is waiting for opponent
  if (online.roomCode && !online.bothSeated) {
    const inviteUrl = buildChessInviteUrl(online.roomCode);
    return (
      <div className="min-h-screen bg-[#0a0d14] text-slate-100">
        <div className="mx-auto flex max-w-2xl flex-col px-5 py-10">
          <div className="flex items-center justify-between">
            <a
              href="#games"
              className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              ← Games Hub
            </a>
            <button
              type="button"
              onClick={online.leaveRoom}
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
            >
              Leave Room
            </button>
          </div>

          <div className="mt-10 rounded-2xl border border-amber-400/25 bg-slate-900/80 p-7 text-center shadow-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-300">
              Private Chess Room Ready
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold tracking-[0.2em] text-white">
              {online.roomCode}
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              You are seated as{' '}
              <span className="font-semibold text-amber-200">
                {online.myColor === 'b' ? 'Black Obsidian' : 'White Marble'}
              </span>
              . Share the code or invite link with a friend to begin immediately.
            </p>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-xs text-slate-300 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyInvite}
                className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
              >
                {copied ? 'Copied!' : 'Copy Invite Link'}
              </button>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-amber-400" />
              <span>Waiting for opponent to join room {online.roomCode}...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#1e1b2e_0%,#0a0d14_65%)] text-slate-100">
      <div className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
        <div className="flex items-center justify-between">
          <a
            href="#games"
            className="rounded-lg border border-slate-800 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
          >
            ← Back to Games
          </a>
          <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            3D &amp; 2D · Online Rooms
          </span>
        </div>

        {/* Hero */}
        <div className="mt-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/40 bg-gradient-to-br from-slate-800 to-slate-950 text-4xl text-amber-300 shadow-[0_0_35px_rgba(245,158,11,0.2)]">
            ♞
          </div>
          <h1 className="mt-4 font-serif text-4xl font-bold tracking-tight text-white sm:text-5xl">
            3D Wizard&apos;s Chess
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
            Carved marble and obsidian statues battle live on the squares where they stand. Switch
            between the candlelit 3D hall and a crisp 2D tactical board at any moment.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="mt-8 flex justify-center">
          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/90 p-1">
            <button
              type="button"
              onClick={() => setTab('offline')}
              className={`rounded-lg px-5 py-2 text-xs font-semibold transition ${
                tab === 'offline'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Solo &amp; Local
            </button>
            <button
              type="button"
              onClick={() => setTab('online')}
              className={`rounded-lg px-5 py-2 text-xs font-semibold transition ${
                tab === 'online'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Online Rooms
            </button>
          </div>
        </div>

        {/* Card */}
        <div className="mt-6 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-6 shadow-2xl backdrop-blur">
          {tab === 'offline' ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Match Mode
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setOfflineMode('ai')}
                    className={`rounded-xl border p-4 text-left transition ${
                      offlineMode === 'ai'
                        ? 'border-amber-400/70 bg-amber-500/10'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-sm font-bold text-white">Solo vs AI</div>
                    <div className="mt-1 text-xs text-slate-400">
                      Challenge the built-in chess engine
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfflineMode('local')}
                    className={`rounded-xl border p-4 text-left transition ${
                      offlineMode === 'local'
                        ? 'border-amber-400/70 bg-amber-500/10'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-sm font-bold text-white">Local 2-Player</div>
                    <div className="mt-1 text-xs text-slate-400">
                      Pass-and-play on the same screen
                    </div>
                  </button>
                </div>
              </div>

              {offlineMode === 'ai' && (
                <>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      AI Strength
                    </p>
                    <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                      {DIFFICULTIES.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDifficulty(d.id)}
                          className={`rounded-xl border p-3 text-left transition ${
                            difficulty === d.id
                              ? 'border-amber-400/70 bg-amber-500/10'
                              : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                          }`}
                        >
                          <div className="text-xs font-bold text-white">{d.label}</div>
                          <div className="mt-1 text-[11px] leading-snug text-slate-400">
                            {d.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Play As
                    </p>
                    <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                      {[
                        { id: 'w', label: '♔ White' },
                        { id: 'random', label: '🎲 Random' },
                        { id: 'b', label: '♚ Black' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSide(opt.id)}
                          className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                            side === opt.id
                              ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                              : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  if (offlineMode === 'ai') {
                    const resolved = side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
                    onStartAI({ difficulty, playerColor: resolved });
                  } else {
                    onStartLocal();
                  }
                }}
                className="w-full rounded-xl bg-amber-500 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400"
              >
                {offlineMode === 'ai' ? 'Enter 3D Hall vs AI' : 'Start Local 2-Player Match'}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {!online.available && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                  Firebase environment keys are not configured in this build, so online rooms are
                  currently unavailable. Solo vs AI and Local 2-Player work fully offline.
                </div>
              )}

              {online.error && (
                <div className="flex items-center justify-between rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  <span>{online.error}</span>
                  <button
                    type="button"
                    onClick={online.clearError}
                    className="ml-3 text-rose-300 hover:text-white"
                  >
                    ✕
                  </button>
                </div>
              )}

              <div>
                <label
                  htmlFor="chess-player-name"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Your Name
                </label>
                <input
                  id="chess-player-name"
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter display name"
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Create Private Room */}
                <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div>
                    <h2 className="text-sm font-bold text-white">Create Private Room</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Generates a 5-letter room code and direct invite link.
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'w', label: 'White' },
                        { id: 'random', label: 'Random' },
                        { id: 'b', label: 'Black' },
                      ].map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setHostSide(s.id)}
                          className={`rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                            hostSide === s.id
                              ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!online.available || online.busy}
                    onClick={() => online.createRoom({ playerName, hostSide })}
                    className="mt-4 w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {online.busy ? 'Creating...' : 'Create Room'}
                  </button>
                </div>

                {/* Join Private Room */}
                <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div>
                    <h2 className="text-sm font-bold text-white">Join Room by Code</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Enter the 5-character code from your opponent.
                    </p>
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(normalizeChessCode(e.target.value))}
                      placeholder="e.g. K7M4P"
                      className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-center font-mono text-sm font-bold uppercase tracking-[0.25em] text-amber-200 placeholder-slate-600 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!online.available || online.busy || joinCode.length < 4}
                    onClick={() => online.joinRoom({ code: joinCode, playerName })}
                    className="mt-4 w-full rounded-xl border border-amber-400/60 bg-amber-500/15 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {online.busy ? 'Joining...' : 'Join Match'}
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
