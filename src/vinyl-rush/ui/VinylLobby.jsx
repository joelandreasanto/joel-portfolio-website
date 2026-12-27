/* ============================================================================
   VINYL RUSH — NEON 80S DISCO PRIVATE ROOM LOBBY & HOST SPOTIFY SETUP
   - Mobile-first invite-link join flow (friends tap link or scan QR -> name -> join!)
   - Host Speaker Party Mode (music plays on Host's phone/loudspeaker only,
     friends' phones stay silent & streamlined for timeline placement!)
   ============================================================================ */

import React, { useState } from 'react';
import {
  DEFAULT_WIN_TARGET,
  VINYL_MASTER_DECK,
  WIN_TARGETS,
} from '../data/vinylTracks.js';
import { buildVRInviteUrl, normalizeVRCode } from '../net/vinylRoomApi.js';
import { getSpotifyRedirectUri, isMobileBrowser } from '../audio/spotifyHost.js';
import { VinylRushMonogram } from './VinylLogo.jsx';
import QrCodeSvg from './QrCodeSvg.jsx';

const SAVED_NAME_KEY = 'vinyl-rush:player-name';

function loadSavedName(hasInitialRoomCode) {
  try {
    const saved = localStorage.getItem(SAVED_NAME_KEY);
    if (saved) return saved;
  } catch {
    // ignore
  }
  return hasInitialRoomCode ? '' : 'Joel';
}

export default function VinylLobby({
  initialRoomCode = '',
  online,
  roomAudioMode = 'speaker',
  onChangeRoomAudioMode,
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
  const [playerName, setPlayerName] = useState(() => loadSavedName(Boolean(initialRoomCode)));
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [winTarget, setWinTarget] = useState(DEFAULT_WIN_TARGET);
  const [localNames, setLocalNames] = useState(['Joel', 'Guest']);
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [showSpotifySetup, setShowSpotifySetup] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const [showFullLobbyFromInvite, setShowFullLobbyFromInvite] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const isMobile = isMobileBrowser();
  const inRoomLobby = Boolean(online.roomCode && !online.isPlaying);
  const isInviteFastJoin = Boolean(initialRoomCode && !inRoomLobby && !showFullLobbyFromInvite);

  const updatePlayerName = (val) => {
    setPlayerName(val);
    try {
      if (val.trim()) localStorage.setItem(SAVED_NAME_KEY, val.trim());
    } catch {
      // ignore
    }
  };

  const inviteUrl = online.roomCode ? buildVRInviteUrl(online.roomCode) : '';

  const handleShareOrCopyInvite = async () => {
    if (!online.roomCode) return;
    if (typeof navigator !== 'undefined' && navigator.share && isMobile) {
      try {
        await navigator.share({
          title: `Join Vinyl Rush · Room ${online.roomCode}`,
          text: `Join my Vinyl Rush room (${online.roomCode})!`,
          url: inviteUrl,
        });
        return;
      } catch {
        // user cancelled or unavailable -> fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      // ignore
    }
  };

  const cleanPlayerName = playerName.trim();

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#080514] px-3.5 py-5 text-slate-100 sm:px-4 sm:py-8">
      {/* 80s Synthwave Neon Background Glows & Grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 18% 15%, rgba(236,72,153,0.22) 0%, transparent 45%), radial-gradient(circle at 82% 20%, rgba(34,211,238,0.18) 0%, transparent 48%), radial-gradient(circle at 50% 88%, rgba(168,85,247,0.2) 0%, transparent 52%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl space-y-5 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a
            href="#games"
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-400/50 hover:text-white"
          >
            ← Games Hub
          </a>
          <span className="rounded-full border border-fuchsia-400/40 bg-fuchsia-500/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-fuchsia-200">
            {customDeckInfo
              ? `Custom Deck · ${customDeckInfo.count} Tracks`
              : `${VINYL_MASTER_DECK.length} Verified Hits (1955–2024)`}
          </span>
        </div>

        {/* Hero Branding */}
        <div className="flex flex-col items-center text-center">
          <VinylRushMonogram size={isInviteFastJoin ? 52 : 64} />
          <h1 className="mt-2.5 bg-gradient-to-r from-fuchsia-400 via-amber-200 to-cyan-300 bg-clip-text text-3xl font-black uppercase tracking-[0.14em] text-transparent sm:text-5xl">
            Vinyl Rush
          </h1>
          {!isInviteFastJoin && (
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              Hitster-style music timeline party game. Host plays over a loudspeaker or streams
              online — everyone else just places songs in chronological order on their phone.
            </p>
          )}
        </div>

        {/* ===================== FAST INVITE-LINK JOIN CARD (PHONES!) ===================== */}
        {isInviteFastJoin ? (
          <div className="mx-auto max-w-md space-y-4 rounded-3xl border-2 border-cyan-400/50 bg-[#120b26]/95 p-5 shadow-[0_0_50px_rgba(34,211,238,0.2)] backdrop-blur-xl sm:p-6">
            <div className="text-center">
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.22em] text-cyan-300">
                You&apos;re Invited to Room
              </p>
              <p className="mt-1 font-mono text-4xl font-black tracking-[0.22em] text-white">
                {joinCode}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cleanPlayerName || joinCode.length < 4) return;
                online.joinRoom({ code: joinCode, playerName: cleanPlayerName });
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Your Name
                </label>
                <input
                  type="text"
                  maxLength={18}
                  autoFocus
                  required
                  value={playerName}
                  onChange={(e) => updatePlayerName(e.target.value)}
                  placeholder="Enter your name..."
                  className="mt-1.5 w-full rounded-2xl border-2 border-white/15 bg-black/45 px-4 py-3 text-base font-bold text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={!online.available || online.busy || !cleanPlayerName || joinCode.length < 4}
                className="w-full rounded-2xl bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 py-3.5 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.4)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                {online.busy ? 'Joining Room...' : `Join Room ${joinCode} →`}
              </button>
            </form>

            {online.error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                {online.error}
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowFullLobbyFromInvite(true)}
              className="w-full pt-1 text-center text-xs font-semibold text-slate-400 underline hover:text-white cursor-pointer"
            >
              Or host your own room instead
            </button>
          </div>
        ) : inRoomLobby ? (
          /* ===================== ACTIVE PRIVATE ROOM LOBBY ===================== */
          <div className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-fuchsia-400/40 bg-[#120b26]/90 p-4 shadow-[0_0_50px_rgba(236,72,153,0.2)] backdrop-blur-xl sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                  Private Disco Room
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-3xl font-black tracking-[0.2em] text-white">
                    {online.roomCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleShareOrCopyInvite}
                    className="rounded-xl border border-cyan-400/45 bg-cyan-400/15 px-3 py-1.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/25 cursor-pointer"
                  >
                    {copiedInvite ? '✓ Link Copied!' : isMobile ? 'Share Link ↗' : 'Copy Link ↗'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQr((v) => !v)}
                    className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:border-fuchsia-400/50 cursor-pointer"
                  >
                    {showQr ? 'Hide QR' : 'Show QR'}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={online.leaveRoom}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-rose-400/50 hover:text-rose-200 cursor-pointer"
              >
                Leave
              </button>
            </div>

            {/* Instant Camera-Scan QR Code for Friends in the Room */}
            {showQr && inviteUrl && (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-cyan-400/25 bg-black/30 p-3.5 sm:flex-row sm:justify-center sm:gap-5">
                <QrCodeSvg value={inviteUrl} size={140} />
                <div className="text-center sm:text-left">
                  <p className="text-xs font-black uppercase tracking-wider text-cyan-200">
                    Scan to Join on Any Phone
                  </p>
                  <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-slate-300">
                    Friends point their camera at this QR code (or open{' '}
                    <span className="font-mono text-white">joelsanto.ch/#vinyl-rush</span> and enter{' '}
                    <span className="font-mono font-bold text-cyan-300">{online.roomCode}</span>).
                  </p>
                </div>
              </div>
            )}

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

            {/* Host Audio Mode Picker (Speaker Party vs Remote Online!) */}
            {online.isHost && (
              <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 sm:p-4">
                <p className="text-xs font-bold text-slate-200">How Will Everyone Listen?</p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => onChangeRoomAudioMode?.('speaker')}
                    className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                      roomAudioMode === 'speaker'
                        ? 'border-cyan-400 bg-cyan-400/15 shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                        : 'border-white/10 bg-white/5 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-white">🔊 Host Speaker (In-Room)</span>
                      {roomAudioMode === 'speaker' && (
                        <span className="rounded bg-cyan-400/25 px-1.5 py-0.5 text-[9px] font-black text-cyan-200">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-300">
                      Music plays only on your phone/loudspeaker. Friends&apos; phones stay silent —
                      they just place songs on their timeline!
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeRoomAudioMode?.('remote')}
                    className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                      roomAudioMode === 'remote'
                        ? 'border-fuchsia-400 bg-fuchsia-500/15 shadow-[0_0_20px_rgba(236,72,153,0.2)]'
                        : 'border-white/10 bg-white/5 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-white">📡 Remote Online Audio</span>
                      {roomAudioMode === 'remote' && (
                        <span className="rounded bg-fuchsia-400/25 px-1.5 py-0.5 text-[9px] font-black text-fuchsia-200">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-300">
                      Everyone plays in different locations — stream tab audio (PC) or play clips on
                      each player&apos;s device.
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* Custom Win Target Picker (Host controlled, synced live!) */}
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 sm:p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Cards in Order to Win</span>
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
                    audioMode: roomAudioMode,
                  })
                }
                className="w-full rounded-2xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 py-3.5 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_0_30px_rgba(236,72,153,0.45)] transition hover:brightness-110 active:scale-[0.99] cursor-pointer"
              >
                Start Vinyl Rush ({online.members.length}{' '}
                {online.members.length === 1 ? 'Player' : 'Players'}) →
              </button>
            ) : (
              <p className="rounded-xl border border-cyan-400/30 bg-cyan-400/10 py-3 text-center text-xs font-semibold text-cyan-200">
                You&apos;re in! Waiting for the Host to drop the needle...
              </p>
            )}
          </div>
        ) : (
          /* ===================== CREATE / JOIN PRIVATE ROOM ===================== */
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Online Private Room Card */}
            <div className="flex flex-col justify-between rounded-3xl border border-fuchsia-400/35 bg-[#120b26]/90 p-5 shadow-[0_0_45px_rgba(236,72,153,0.16)] backdrop-blur-xl sm:p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-black text-white">Play on Phones / Online</h2>
                  <span className="rounded-full border border-cyan-400/40 bg-cyan-400/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                    Up to 8 Players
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
                    onChange={(e) => updatePlayerName(e.target.value)}
                    placeholder="Enter your name..."
                    className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-base font-semibold text-white placeholder-slate-500 focus:border-fuchsia-400 focus:outline-none sm:text-sm"
                  />
                </div>

                {/* Join Existing Room */}
                <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/5 p-3">
                  <label className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                    Joining a Friend&apos;s Room?
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={joinCode}
                      onChange={(e) => setJoinCode(normalizeVRCode(e.target.value))}
                      placeholder="CODE"
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/45 px-3 py-2.5 font-mono text-base font-black uppercase tracking-[0.18em] text-cyan-200 placeholder-slate-600 focus:border-cyan-400 focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      disabled={!online.available || online.busy || joinCode.length < 4 || !cleanPlayerName}
                      onClick={() => online.joinRoom({ code: joinCode, playerName: cleanPlayerName })}
                      className="shrink-0 rounded-xl border border-cyan-400/50 bg-cyan-400/20 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-cyan-100 transition hover:bg-cyan-400/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      Join
                    </button>
                  </div>
                </div>

                <div className="relative flex items-center">
                  <div className="flex-1 border-t border-white/10" />
                  <span className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    or host a new room
                  </span>
                  <div className="flex-1 border-t border-white/10" />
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
                        className={`rounded-xl border py-2 font-mono text-xs font-black transition cursor-pointer ${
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
                  disabled={!online.available || online.busy || !cleanPlayerName}
                  onClick={() => online.createRoom({ playerName: cleanPlayerName, winTarget })}
                  className="w-full rounded-2xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  {online.busy ? 'Creating Room...' : 'Host New Private Room'}
                </button>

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
                    <strong className="text-white">1. Listen &amp; Place on Your Timeline:</strong>{' '}
                    Tap any slot directly on your timeline OR type the release year to auto-slot it!
                  </li>
                  <li>
                    <strong className="text-white">2. Earn Bonus Tokens:</strong> Get{' '}
                    <strong className="text-amber-300">+1 Token</strong> for the exact release year,
                    and <strong className="text-cyan-300">+1 Token</strong> for guessing{' '}
                    <em>both</em> Artist &amp; Title right (typos forgiven).
                  </li>
                  <li>
                    <strong className="text-white">3. 10-Second Counter-Guess:</strong> First rival
                    to buzz in (-1 Token) taps or types a different slot — if the active player
                    missed, they <strong className="text-fuchsia-300">steal the card!</strong>
                  </li>
                  <li>
                    <strong className="text-white">4. Speaker Party Mode:</strong> Host plays music
                    over a Bluetooth speaker from their phone while everyone else plays silently on
                    their own screen.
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
                      className="w-28 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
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
                      className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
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
        {!isInviteFastJoin && (
          <div className="rounded-3xl border border-emerald-400/30 bg-[#0b1519]/90 p-4 backdrop-blur-xl sm:p-5">
            <button
              type="button"
              onClick={() => setShowSpotifySetup((v) => !v)}
              className="flex w-full items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-lg">
                  🎧
                </span>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-emerald-300">
                    Host Full-Song Spotify Mode {spotifyConnected ? '· ✓ Connected' : '· Optional'}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {isMobile
                      ? 'Plays full ad-free songs through your phone Spotify app / Bluetooth speaker (or skip this to use instant built-in 30s previews!).'
                      : 'Authorize your own Spotify locally to play full-length ad-free tracks & stream live to remote players.'}
                  </p>
                </div>
              </div>
              <span className="ml-2 font-mono text-sm font-bold text-emerald-300">
                {showSpotifySetup ? '−' : '+'}
              </span>
            </button>

            {showSpotifySetup && (
              <div className="mt-4 space-y-4 border-t border-white/10 pt-4 text-xs">
                {!spotifyConnected ? (
                  <div className="space-y-3">
                    <p className="leading-relaxed text-slate-300">
                      Your token stays strictly in <strong>your</strong> browser (PKCE OAuth) —
                      strangers can never use your account. Redirect URI:{' '}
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
                        className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 font-mono text-base text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none sm:text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => onConnectSpotify(online.roomCode)}
                        className="rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-black text-slate-950 transition hover:bg-emerald-300 cursor-pointer"
                      >
                        Authorize Host Spotify
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5">
                      <span className="font-semibold text-emerald-200">
                        {isMobile
                          ? '✓ Host Spotify authorized (uses Spotify Connect on your phone/speaker!)'
                          : '✓ Host Spotify Premium authorized locally (spoiler-masked turntable ready!)'}
                      </span>
                      <button
                        type="button"
                        onClick={onDisconnectSpotify}
                        className="rounded-lg border border-white/15 bg-black/30 px-2.5 py-1 text-[11px] text-slate-300 hover:text-rose-300 cursor-pointer"
                      >
                        Disconnect
                      </button>
                    </div>

                    {/* Optional Custom Spotify Playlist Importer */}
                    <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                      <p className="font-bold text-white">
                        Optional: Load a Spotify Playlist (e.g. Official Hitster Playlist)
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Cross-checked against our verified offline release-year table so remaster
                        dates never ruin the timeline.
                      </p>
                      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={playlistUrl}
                          onChange={(e) => setPlaylistUrl(e.target.value)}
                          placeholder="https://open.spotify.com/playlist/..."
                          className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-base text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:text-xs"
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
                  <span>Client ID stays saved locally in this browser once pasted.</span>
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
        )}
      </div>
    </div>
  );
}
