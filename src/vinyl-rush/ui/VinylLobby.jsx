/* ============================================================================
   VINYL RUSH — NEON 80S DISCO PRIVATE ROOM LOBBY & HOST SPOTIFY SETUP
   ============================================================================ */

import React, { useState } from 'react';
import {
  DEFAULT_WIN_TARGET,
  VINYL_MASTER_DECK,
  WIN_TARGETS,
} from '../data/vinylTracks.js';
import { buildVRInviteUrl, normalizeVRCode } from '../net/vinylRoomApi.js';
import { getSpotifyRedirectUri } from '../audio/spotifyHost.js';
import { VinylRushMonogram } from './VinylLogo.jsx';

export default function VinylLobby({
  initialRoomCode = '',
  online,
  spotifyConnected,
  spotifyClientId,
  onChangeSpotifyClientId,
  onConnectSpotify,
  onDisconnectSpotify,
  spotifyError,
  customDeckInfo,
  onImportPlaylist,
  onClearCustomDeck,
  importingPlaylist,
  onStartLocal,
}) {
  const [playerName, setPlayerName] = useState('Joel');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [winTarget, setWinTarget] = useState(DEFAULT_WIN_TARGET);
  const [localNames, setLocalNames] = useState(['Joel', 'Guest']);
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [showSpotifySetup, setShowSpotifySetup] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const inRoomLobby = Boolean(online.roomCode && !online.isPlaying);

  const handleCopyInvite = async () => {
    if (!online.roomCode) return;
    try {
      await navigator.clipboard.writeText(buildVRInviteUrl(online.roomCode));
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#080514] px-4 py-8 text-slate-100">
      {/* 80s Synthwave Neon Background Glows & Grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 18% 15%, rgba(236,72,153,0.22) 0%, transparent 45%), radial-gradient(circle at 82% 20%, rgba(34,211,238,0.18) 0%, transparent 48%), radial-gradient(circle at 50% 88%, rgba(168,85,247,0.2) 0%, transparent 52%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            href="#games"
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-cyan-400/50 hover:text-white"
          >
            ← Back to Games Hub
          </a>
          <span className="rounded-full border border-fuchsia-400/40 bg-fuchsia-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-fuchsia-200">
            {customDeckInfo
              ? `Custom Deck · ${customDeckInfo.count} Tracks`
              : `Master Library · ${VINYL_MASTER_DECK.length} Verified Hits (1955–2024)`}
          </span>
        </div>

        {/* Hero Branding */}
        <div className="flex flex-col items-center text-center">
          <VinylRushMonogram size={68} />
          <h1 className="mt-3 bg-gradient-to-r from-fuchsia-400 via-amber-200 to-cyan-300 bg-clip-text text-4xl font-black uppercase tracking-[0.14em] text-transparent sm:text-5xl">
            Vinyl Rush
          </h1>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            Private-room timeline music challenge. Guess the release year to slot each mystery track
            in chronological order, earn tokens for exact years or artist + title, and hit the
            10-second buzzer to steal a rival&apos;s card.
          </p>
        </div>

        {/* ===================== ACTIVE PRIVATE ROOM LOBBY ===================== */}
        {inRoomLobby ? (
          <div className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-fuchsia-400/40 bg-[#120b26]/90 p-6 shadow-[0_0_50px_rgba(236,72,153,0.2)] backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                  Private Disco Room
                </p>
                <div className="mt-1 flex items-center gap-3">
                  <span className="font-mono text-3xl font-black tracking-[0.2em] text-white">
                    {online.roomCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="rounded-xl border border-cyan-400/45 bg-cyan-400/15 px-3 py-1.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/25 cursor-pointer"
                  >
                    {copiedInvite ? '✓ Invite Copied!' : 'Copy Invite Link ↗'}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={online.leaveRoom}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-rose-400/50 hover:text-rose-200 cursor-pointer"
              >
                Leave Room
              </button>
            </div>

            {/* Seated Players */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Players in Room ({online.members.length}/8)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {online.members.map((m, idx) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-white"
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="truncate">{m.name}</span>
                    {idx === 0 && (
                      <span className="ml-auto rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-black text-amber-300">
                        HOST
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Win Target Picker (Host controlled, synced live!) */}
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">
                  Cards in Order to Win
                </span>
                <span className="font-mono text-xs font-black text-amber-300">
                  First to {online.roomWinTarget} Cards
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-6 gap-1.5">
                {WIN_TARGETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={!online.isHost}
                    onClick={() => online.setWinTarget(n)}
                    className={`rounded-xl border py-2 font-mono text-xs font-black transition ${
                      online.roomWinTarget === n
                        ? 'border-fuchsia-400 bg-fuchsia-500/30 text-white shadow-[0_0_16px_rgba(236,72,153,0.35)]'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                    } ${online.isHost ? 'cursor-pointer' : 'cursor-default opacity-80'}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {online.error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                {online.error}
              </p>
            )}

            {online.isHost ? (
              <button
                type="button"
                onClick={() =>
                  online.startOnlineMatch({
                    winTarget: online.roomWinTarget,
                    customDeck: customDeckInfo?.tracks || null,
                  })
                }
                className="w-full rounded-2xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 py-3.5 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_0_30px_rgba(236,72,153,0.45)] transition hover:brightness-110 cursor-pointer"
              >
                Start Vinyl Rush ({online.members.length}{' '}
                {online.members.length === 1 ? 'Player' : 'Players'}) →
              </button>
            ) : (
              <p className="rounded-xl border border-cyan-400/30 bg-cyan-400/10 py-3 text-center text-xs font-semibold text-cyan-200">
                Waiting for the Host to drop the needle...
              </p>
            )}
          </div>
        ) : (
          /* ===================== CREATE / JOIN PRIVATE ROOM ===================== */
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Online Private Room Card */}
            <div className="flex flex-col justify-between rounded-3xl border border-fuchsia-400/35 bg-[#120b26]/90 p-6 shadow-[0_0_45px_rgba(236,72,153,0.16)] backdrop-blur-xl">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black text-white">Private Online Room</h2>
                  <span className="rounded-full border border-cyan-400/40 bg-cyan-400/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                    Remote Friends · Up to 8P
                  </span>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Your DJ Name
                  </label>
                  <input
                    type="text"
                    maxLength={18}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Your name..."
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm font-semibold text-white placeholder-slate-500 focus:border-fuchsia-400 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Win Target (Ordered Cards)
                    </label>
                    <span className="font-mono text-xs font-bold text-amber-300">
                      {winTarget} Cards
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                    {WIN_TARGETS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setWinTarget(n)}
                        className={`rounded-xl border py-1.5 font-mono text-xs font-black transition cursor-pointer ${
                          winTarget === n
                            ? 'border-fuchsia-400 bg-fuchsia-500/30 text-white'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!online.available || online.busy}
                  onClick={() => online.createRoom({ playerName, winTarget })}
                  className="w-full rounded-2xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  {online.busy ? 'Creating Room...' : 'Create Private Room'}
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-1 border-t border-white/10" />
                  <span className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    or join a friend&apos;s room
                  </span>
                  <div className="flex-1 border-t border-white/10" />
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeVRCode(e.target.value))}
                    placeholder="ROOM CODE"
                    className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-mono text-sm font-black uppercase tracking-[0.18em] text-cyan-200 placeholder-slate-600 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!online.available || online.busy || joinCode.length < 4}
                    onClick={() => online.joinRoom({ code: joinCode, playerName })}
                    className="rounded-xl border border-cyan-400/50 bg-cyan-400/20 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-cyan-100 transition hover:bg-cyan-400/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    Join
                  </button>
                </div>

                {online.error && (
                  <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                    {online.error}
                  </p>
                )}
              </div>
            </div>

            {/* Right Column: Rules + Quick Local / Solo Practice */}
            <div className="flex flex-col justify-between gap-4">
              <div className="rounded-3xl border border-cyan-400/25 bg-[#0f0a21]/85 p-5 backdrop-blur-xl">
                <h2 className="text-sm font-black uppercase tracking-wider text-cyan-300">
                  How Vinyl Rush Works
                </h2>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                  <li>
                    <strong className="text-white">1. Listen &amp; Guess the Year:</strong> Type the
                    year you think the track dropped — it automatically slots into your timeline!
                  </li>
                  <li>
                    <strong className="text-white">2. Earn Bonus Tokens (No Buying Cards):</strong>{' '}
                    Get <strong className="text-amber-300">+1 Token</strong> for the exact release
                    year, and <strong className="text-cyan-300">+1 Token</strong> for getting{' '}
                    <em>both</em> Artist &amp; Title right (minor typos forgiven!).
                  </li>
                  <li>
                    <strong className="text-white">3. 10-Second Counter-Guess:</strong> Your guess
                    appears on every screen. First rival to hit the buzzer (costs 1 Token) places a
                    counter-guess in a different gap — if you missed and they nailed it, they{' '}
                    <strong className="text-fuchsia-300">steal the card!</strong>
                  </li>
                  <li>
                    <strong className="text-white">4. Extra Token Moves:</strong> Spend 1 Token on
                    your turn for a <strong>Decade Hint</strong> or to <strong>Skip / Re-Spin</strong>{' '}
                    an unfamiliar track.
                  </li>
                </ul>
              </div>

              {/* Solo / Local Pass-and-Play Card */}
              <div className="rounded-3xl border border-white/10 bg-[#0f0a21]/80 p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-white">Quick Solo / Local Test</h3>
                  <span className="text-[10px] font-semibold text-slate-400">Same Device</span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {localNames.map((nm, idx) => (
                    <input
                      key={idx}
                      type="text"
                      maxLength={16}
                      value={nm}
                      onChange={(e) => {
                        const copy = [...localNames];
                        copy[idx] = e.target.value;
                        setLocalNames(copy);
                      }}
                      className="w-28 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  ))}
                  {localNames.length < 4 && (
                    <button
                      type="button"
                      onClick={() => setLocalNames((prev) => [...prev, `Player ${prev.length + 1}`])}
                      className="rounded-lg border border-dashed border-white/20 px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
                    >
                      + Add
                    </button>
                  )}
                  {localNames.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLocalNames((prev) => prev.slice(0, -1))}
                      className="rounded-lg border border-white/10 px-2 py-1.5 text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
                    >
                      −
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onStartLocal({
                      names: localNames.map((n, i) => n.trim() || `Player ${i + 1}`),
                      winTarget,
                      customDeck: customDeckInfo?.tracks || null,
                    })
                  }
                  className="mt-3 w-full rounded-xl border border-white/15 bg-white/10 py-2.5 text-xs font-extrabold text-white transition hover:border-cyan-400/60 hover:bg-cyan-400/15 cursor-pointer"
                >
                  Start Local Session ({winTarget} Cards to Win)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================== HOST SPOTIFY FULL-SONG & PLAYLIST PANEL ===================== */}
        <div className="rounded-3xl border border-emerald-400/30 bg-[#0b1519]/90 p-5 backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setShowSpotifySetup((v) => !v)}
            className="flex w-full items-center justify-between text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-lg">
                🎧
              </span>
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-emerald-300">
                  Host Full-Song Spotify Mode {spotifyConnected ? '· ✓ Connected' : '· Optional'}
                </p>
                <p className="text-[11px] text-slate-300">
                  Authorize your own Spotify locally to play full-length ad-free tracks &amp; stream
                  live to all remote players in your room (zero spoilers even for you!).
                </p>
              </div>
            </div>
            <span className="font-mono text-sm font-bold text-emerald-300">
              {showSpotifySetup ? '−' : '+'}
            </span>
          </button>

          {showSpotifySetup && (
            <div className="mt-4 space-y-4 border-t border-white/10 pt-4 text-xs">
              {!spotifyConnected ? (
                <div className="space-y-3">
                  <p className="leading-relaxed text-slate-300">
                    Your token stays strictly in <strong>your</strong> browser (PKCE OAuth) —
                    strangers can never use your account. Uses the same Redirect URI as Spotify Lab:{' '}
                    <code className="rounded bg-black/50 px-1.5 py-0.5 text-emerald-300">
                      {getSpotifyRedirectUri()}
                    </code>
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={spotifyClientId}
                      onChange={(e) => onChangeSpotifyClientId(e.target.value)}
                      placeholder="Your Spotify Client ID..."
                      className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => onConnectSpotify(online.roomCode)}
                      className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-slate-950 transition hover:bg-emerald-300 cursor-pointer"
                    >
                      Authorize Host Spotify
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5">
                    <span className="font-semibold text-emerald-200">
                      ✓ Host Spotify Premium authorized locally (spoiler-masked turntable ready!)
                    </span>
                    <button
                      type="button"
                      onClick={onDisconnectSpotify}
                      className="rounded-lg border border-white/15 bg-black/30 px-2.5 py-1 text-[11px] text-slate-300 hover:text-rose-300 cursor-pointer"
                    >
                      Disconnect
                    </button>
                  </div>

                  {/* Optional Custom Spotify Playlist Importer (e.g. Official Hitster Playlist!) */}
                  <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                    <p className="font-bold text-white">
                      Optional: Load a Spotify Playlist (e.g. Official Hitster Playlist)
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      We automatically cross-check tracks against our verified offline release-year
                      table so Spotify remaster dates never ruin the timeline!
                    </p>
                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={playlistUrl}
                        onChange={(e) => setPlaylistUrl(e.target.value)}
                        placeholder="https://open.spotify.com/playlist/..."
                        className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={importingPlaylist || !playlistUrl.trim()}
                        onClick={() => onImportPlaylist(playlistUrl)}
                        className="rounded-xl border border-cyan-400/50 bg-cyan-400/20 px-4 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-400/30 disabled:opacity-40 cursor-pointer"
                      >
                        {importingPlaylist ? 'Importing...' : 'Load Playlist'}
                      </button>
                    </div>
                    {customDeckInfo && (
                      <div className="mt-2 flex items-center justify-between text-[11px] text-cyan-200">
                        <span>✓ Loaded {customDeckInfo.count} playlist tracks!</span>
                        <button
                          type="button"
                          onClick={onClearCustomDeck}
                          className="text-rose-300 underline cursor-pointer"
                        >
                          Use Built-In Master Library
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {spotifyError && (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  {spotifyError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-400">
                <span>
                  Client ID stays saved locally in this browser once pasted (only needed again on a
                  new browser/device).
                </span>
                <a
                  href="https://developer.spotify.com/dashboard"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 font-semibold text-emerald-200 transition hover:border-emerald-300 hover:bg-emerald-500/20 hover:text-white"
                >
                  Spotify Developer Dashboard ↗
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
