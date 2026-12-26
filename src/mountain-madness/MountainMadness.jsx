/* ============================================================================
   MOUNTAIN MADNESS — MAIN ENTRY COMPONENT (`#mountain-madness`)
   - Live-switchable 3D Monument Valley Mountain (default, lazy) <-> 2D Map
   - Interactive shrinking physical Deck Stack on the right side
   - Discreet multi-card Secret Pocket (combo Double ×2 + Give-Minus / Shield!)
   - Real-time playable 3D Castle Throne Room when you reach Circle 47!
   - Solo vs Bots, Local 2–4P Pass-and-Play, and Firebase Online Rooms
   ============================================================================ */

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TOTAL_TILES } from './data/mountainConfig.js';
import { chooseBotAction, createMountainGame, mountainReducer } from './engine/mountainEngine.js';
import { mountainAudio } from './audio/mountainAudio.js';
import { useMountainOnline } from './hooks/useMountainOnline.js';
import { useMountainPwa } from './hooks/useMountainPwa.js';
import { buildMMInviteUrl, readMMRoomCodeFromUrl } from './net/mountainRoomApi.js';
import Board2D from './ui/Board2D.jsx';
import DeckStack from './ui/DeckStack.jsx';
import DrawnCardOverlay from './ui/DrawnCardOverlay.jsx';
import MountainLobby from './ui/MountainLobby.jsx';
import { MountainMonogram } from './ui/MountainLogo.jsx';
import SecretPocket from './ui/SecretPocket.jsx';

const Board3D = lazy(() => import('./ui/Board3D.jsx'));
const ThroneRoom3D = lazy(() => import('./ui/ThroneRoom3D.jsx'));

export default function MountainMadness() {
  const initialRoomCode = useMemo(() => readMMRoomCodeFromUrl(), []);
  const online = useMountainOnline();
  const pwa = useMountainPwa();

  const [offlineMode, setOfflineMode] = useState(null); // null | 'solo' | 'local'
  const [localGame, setLocalGame] = useState(null);

  const [viewMode, setViewMode] = useState('3d'); // '3d' | '2d'
  const [isAnimatingMove, setIsAnimatingMove] = useState(false);
  const [peekingOutside, setPeekingOutside] = useState(false);
  const [muted, setMuted] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [mobilePocketPeek, setMobilePocketPeek] = useState(false);

  // Occasional Rare Short Alpine Rain (10–60 seconds; every 10s all climbers outside Castle slip 1 circle!)
  const [rainSecondsLeft, setRainSecondsLeft] = useState(0);
  const [rainTickCounter, setRainTickCounter] = useState(0);

  const isOnlineMatch = Boolean(online.roomCode && online.isPlaying && online.gameState);
  const game = isOnlineMatch ? online.gameState : localGame;
  const inMatch = Boolean(game);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Mountain Madness · Joel Santo';
    const unlockAudio = () => mountainAudio.unlock();
    window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
    return () => {
      document.title = prev;
      window.removeEventListener('pointerdown', unlockAudio);
    };
  }, []);

  const dispatchGame = useCallback(
    (action) => {
      if (isOnlineMatch) {
        online.dispatchOnline(action);
      } else {
        setLocalGame((prev) => (prev ? mountainReducer(prev, action) : prev));
      }
    },
    [isOnlineMatch, online]
  );

  // Determine which player is "me" (for Secret Pocket privacy & Throne Room control)
  const myPlayer = useMemo(() => {
    if (!game) return null;
    if (isOnlineMatch) return game.players.find((p) => p.id === online.uid) || null;
    if (offlineMode === 'solo') return game.players[0] || null;
    return game.players[game.turnIndex] || game.players[0] || null;
  }, [game, isOnlineMatch, online.uid, offlineMode]);

  const currentPlayer = game ? game.players[game.turnIndex] : null;
  const counterResponder =
    game?.phase === 'counter_chain' && game.attackChain
      ? game.players.find((p) => p.id === game.attackChain.targetId) || null
      : null;

  // Determine whether the 3D mountain view is currently visible (used so 2D / Throne Room never get locked by 3D animations!)
  const showThroneRoomNow = Boolean(
    myPlayer?.inThroneRoom && game?.phase !== 'finished' && !peekingOutside
  );
  const mountain3DActive = Boolean(inMatch && !showThroneRoomNow && viewMode === '3d');
  const effectiveAnimating = mountain3DActive && isAnimatingMove;

  // Strict animation lockout: NO move can start until the previous climber's hops/hazards finish!
  const canActTurn = Boolean(
    game &&
      !effectiveAnimating &&
      game.phase !== 'finished' &&
      game.phase !== 'counter_chain' &&
      currentPlayer &&
      !currentPlayer.isBot &&
      (!isOnlineMatch || currentPlayer.id === online.uid)
  );

  const canCounterTurn = Boolean(
    game &&
      !effectiveAnimating &&
      game.phase === 'counter_chain' &&
      counterResponder &&
      !counterResponder.isBot &&
      (!isOnlineMatch || counterResponder.id === online.uid)
  );

  // Play victory sound once when game finishes
  const gameWinnerId = game?.winnerId || null;
  useEffect(() => {
    if (gameWinnerId) {
      mountainAudio.playVictory();
    }
  }, [gameWinnerId]);

  // Keep stable refs so async timers (rain, bot turns, castle exploration) NEVER reset on unrelated renders!
  const dispatchRef = useRef(dispatchGame);
  const latestGameRef = useRef(game);
  useEffect(() => {
    dispatchRef.current = dispatchGame;
  }, [dispatchGame]);
  useEffect(() => {
    latestGameRef.current = game;
  }, [game]);

  // Bot turn & Counter-Chain autopilot — STRICTLY waits for `effectiveAnimating`,
  // and is keyed ONLY on turn/phase/card/chain so Castle ticks & Rain slips NEVER stall bots!
  const botTurnActive = Boolean(
    game &&
      !effectiveAnimating &&
      game.phase !== 'finished' &&
      ((game.phase === 'counter_chain' && counterResponder?.isBot) ||
        (game.phase !== 'counter_chain' && currentPlayer?.isBot)) &&
      (!isOnlineMatch || online.isHost)
  );
  const botTurnKey = botTurnActive && game
    ? `${game.turnIndex}|${game.phase}|${game.activeCard?.uid || ''}|${game.attackChain?.targetId || ''}|${game.attackChain?.cardsPlayed?.length || 0}`
    : '';
  const botPhase = game?.phase || '';

  useEffect(() => {
    if (!botTurnKey) return undefined;
    const delay =
      botPhase === 'card_reveal'
        ? 3000
        : botPhase === 'counter_chain'
          ? 2200
          : botPhase === 'draw'
            ? 1350
            : 1900;
    const timer = setTimeout(() => {
      const snap = latestGameRef.current;
      if (!snap || snap.phase === 'finished') return;
      const act = chooseBotAction(snap);
      if (act) {
        if (act.type === 'DRAW_CARD') mountainAudio.playCardFlip();
        dispatchRef.current(act);
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [botTurnKey, botPhase]);

  // Occasional Short Alpine Rain Scheduler (random 10..60s duration, slips everyone -1 tile per 10s!)
  // Uses dispatchRef so player clicks/draws NEVER reset the dry countdown timer!
  const rainControllerActive = Boolean(
    inMatch && game?.phase !== 'finished' && (!isOnlineMatch || online.isHost)
  );
  const isRaining = rainSecondsLeft > 0;

  useEffect(() => {
    if (!rainControllerActive) return undefined;
    if (isRaining) {
      let elapsedSec = 0;
      const interval = setInterval(() => {
        elapsedSec += 1;
        setRainTickCounter(elapsedSec);
        if (elapsedSec % 10 === 0) {
          dispatchRef.current({ type: 'SLIP_ALL_RAIN' });
        }
        setRainSecondsLeft((prev) => Math.max(0, prev - 1));
      }, 1000);
      return () => clearInterval(interval);
    }

    // Truly occasional dry stretch (175–295 seconds, ~3–5 min) before a brief 14–38s alpine rain shower
    const dryWaitMs = (175 + Math.floor(Math.random() * 121)) * 1000;
    const timer = setTimeout(() => {
      const durationSec = 14 + Math.floor(Math.random() * 25); // brief 14..38 seconds (1–3 slip ticks)
      setRainTickCounter(0);
      setRainSecondsLeft(durationSec);
    }, dryWaitMs);
    return () => clearTimeout(timer);
  }, [rainControllerActive, isRaining]);

  // Independent real-time bot exploration inside the 3D Castle Throne Room!
  // Ticks ALL bots currently inside the castle without ever resetting mountain turn timers.
  const botsInThroneKey = useMemo(() => {
    if (!game || game.phase === 'finished') return '';
    if (isOnlineMatch && !online.isHost) return '';
    return game.players
      .filter((p) => p.isBot && p.inThroneRoom)
      .map((p) => p.id)
      .join(',');
  }, [game, isOnlineMatch, online.isHost]);

  useEffect(() => {
    if (!botsInThroneKey) return undefined;
    const ids = botsInThroneKey.split(',').filter(Boolean);
    const timer = setInterval(() => {
      for (const botId of ids) {
        dispatchRef.current({ type: 'BOT_THRONE_TICK', playerId: botId });
      }
    }, 3400);
    return () => clearInterval(timer);
  }, [botsInThroneKey]);

  const handleStartOffline = ({ mode, players }) => {
    setOfflineMode(mode);
    setPeekingOutside(false);
    setLocalGame(createMountainGame({ players, seed: Math.floor(Math.random() * 900000) + 1000 }));
  };

  const handleRematch = () => {
    if (isOnlineMatch) {
      if (online.isHost) online.startOnlineMatch(0);
    } else if (localGame) {
      setPeekingOutside(false);
      const players = localGame.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        avatar: { color: p.color, cloak: p.cloak, hat: p.hat, accent: p.accent, name: p.name },
      }));
      setLocalGame(createMountainGame({ players, seed: Math.floor(Math.random() * 900000) + 1000 }));
    }
  };

  const handleLeave = () => {
    setPeekingOutside(false);
    if (isOnlineMatch) online.leaveRoom();
    else {
      setLocalGame(null);
      setOfflineMode(null);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    mountainAudio.setMuted(next);
  };

  const handleCopyRoom = async () => {
    if (!online.roomCode) return;
    try {
      await navigator.clipboard.writeText(buildMMInviteUrl(online.roomCode));
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  if (!inMatch) {
    return (
      <MountainLobby
        initialRoomCode={initialRoomCode}
        online={online}
        pwa={pwa}
        onStartOffline={handleStartOffline}
      />
    );
  }

  // Should we show the Real-Time 3D Castle Throne Room right now?
  const showThroneRoom = showThroneRoomNow;
  const winnerPlayer = game.winnerId ? game.players.find((p) => p.id === game.winnerId) : null;
  const activePillPlayer = game.phase === 'finished' ? winnerPlayer : currentPlayer;
  const rivalsOfCurrent = game.players.filter((p) => p.id !== currentPlayer?.id);
  const canDrawNow = canActTurn && game.phase === 'draw';
  const canPlayPocketNow = Boolean(
    myPlayer && canActTurn && game.phase === 'draw' && currentPlayer?.id === myPlayer.id
  );
  const mobilePocketVisible = offlineMode !== 'local' || mobilePocketPeek;

  const shortPocketLabel = (card) => {
    if (card.kind === 'double') return '×2';
    if (card.kind === 'give_minus') return `-${Math.abs(card.value)}`;
    if (card.kind === 'shield') return '🛡️';
    return card.title?.slice(0, 4) || '?';
  };

  return (
    <div className="relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#0d1321] text-slate-100">
      {/* Desktop Top Bar (hidden on mobile — phones get true 100% edge-to-edge full screen!) */}
      <header className="hidden flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950/90 px-4 py-2.5 lg:flex">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleLeave}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
          >
            ← {isOnlineMatch ? 'Leave Room' : 'Lobby'}
          </button>
          <div className="flex items-center gap-2">
            <MountainMonogram size={26} />
            <span className="text-sm font-extrabold tracking-tight text-white">
              Mountain Madness
            </span>
          </div>
          {isOnlineMatch && (
            <button
              type="button"
              onClick={handleCopyRoom}
              className="rounded-lg border border-sky-400/35 bg-sky-400/10 px-2.5 py-1 font-mono text-xs font-bold text-sky-200 hover:bg-sky-400/20"
            >
              Room {online.roomCode} {copiedCode ? '✓' : '↗'}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {myPlayer?.inThroneRoom && game.phase !== 'finished' && (
            <button
              type="button"
              onClick={() => setPeekingOutside((v) => !v)}
              className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 shadow hover:bg-amber-300"
            >
              {peekingOutside ? '🏰 Return to 3D Throne Room' : '🏔️ Peek Mountain'}
            </button>
          )}

          {!showThroneRoom && (
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                  viewMode === '3d' ? 'bg-sky-400 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                3D Peak
              </button>
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                  viewMode === '2d' ? 'bg-sky-400 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                2D Map
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={toggleMute}
            className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
          >
            {muted ? '🔇 Muted' : '🔊 Sound'}
          </button>

          {game.phase === 'finished' && (!isOnlineMatch || online.isHost) && (
            <button
              type="button"
              onClick={handleRematch}
              className="rounded-lg bg-gradient-to-r from-sky-400 to-rose-400 px-3.5 py-1.5 text-xs font-extrabold text-slate-950"
            >
              Climb Again
            </button>
          )}
        </div>
      </header>

      {/* Main Split: 100% Full-Screen Viewport on Mobile, Split Sidebar on Desktop */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <main className="relative h-full w-full flex-1 overflow-hidden">
          {/* Keep Board3D mounted while on the mountain so switching 3D <-> 2D is instant with zero WebGL rebuild lag! */}
          {!showThroneRoom && (
            <div className={viewMode === '3d' ? 'h-full w-full' : 'hidden'}>
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center bg-[#101828] text-sm text-sky-200">
                    Sculpting the Mountain...
                  </div>
                }
              >
                <Board3D
                  game={game}
                  focusPlayerId={myPlayer?.id}
                  isRaining={isRaining}
                  active={viewMode === '3d'}
                  onAnimatingChange={setIsAnimatingMove}
                  onFallback2D={() => setViewMode('2d')}
                />
              </Suspense>
            </div>
          )}

          {showThroneRoom ? (
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-[#241c3b] text-sm text-amber-200">
                  Opening Castle Throne Room...
                </div>
              }
            >
              <ThroneRoom3D
                player={myPlayer}
                relic={game.throneRoom.relic}
                secretDoorOpen={Boolean(game.throneRoom.secretDoorOpenByPlayer?.[myPlayer.id])}
                inspectedPropIds={game.throneRoom.inspectedByPlayer[myPlayer.id] || []}
                rivals={game.players.filter((p) => p.id !== myPlayer.id)}
                lastMessage={game.lastEvent?.text || ''}
                onInspectProp={(propId) =>
                  dispatchGame({ type: 'INSPECT_THRONE_PROP', playerId: myPlayer.id, propId })
                }
                onClaimCrown={() =>
                  dispatchGame({ type: 'CLAIM_CASTLE_CROWN', playerId: myPlayer.id })
                }
                onPeekMountain={() => setPeekingOutside(true)}
              />
            </Suspense>
          ) : viewMode === '2d' ? (
            <Board2D game={game} />
          ) : null}

          {/* ===================== MOBILE FULL-SCREEN FLOATING HUD ===================== */}
          {/* Top-Left Compact Controls & Turn Pill */}
          <div className="pointer-events-none absolute left-3 right-24 top-[calc(env(safe-area-inset-top)+0.65rem)] z-20 flex flex-wrap items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={handleLeave}
              aria-label="Back to Lobby"
              className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-950/78 text-sm font-bold text-slate-200 shadow-lg backdrop-blur-md active:scale-95"
            >
              ←
            </button>

            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              className="pointer-events-auto flex h-9 items-center gap-1.5 rounded-xl border border-sky-300/30 bg-slate-950/78 px-2.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-md active:scale-95"
            >
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: activePillPlayer?.color || '#38BDF8' }}
              />
              <span className="max-w-[92px] truncate">
                {activePillPlayer?.name}
              </span>
              <span className="font-mono text-[10px] text-sky-300">
                {activePillPlayer
                  ? activePillPlayer.inThroneRoom
                    ? '🏰 Castle'
                    : `${activePillPlayer.tile}/${TOTAL_TILES - 1}`
                  : ''}
              </span>
              <span className="text-slate-400">🏆</span>
            </button>

            {!showThroneRoom && (
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === '3d' ? '2d' : '3d'))}
                className="pointer-events-auto flex h-9 items-center rounded-xl border border-white/15 bg-slate-950/78 px-2.5 text-[11px] font-extrabold text-sky-200 shadow-lg backdrop-blur-md active:scale-95"
              >
                {viewMode === '3d' ? '2D' : '3D'}
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-950/78 text-sm shadow-lg backdrop-blur-md active:scale-95"
            >
              {muted ? '🔇' : '🔊'}
            </button>

            {myPlayer?.inThroneRoom && game.phase !== 'finished' && (
              <button
                type="button"
                onClick={() => setPeekingOutside((v) => !v)}
                className="pointer-events-auto flex h-9 items-center rounded-xl bg-amber-400 px-2.5 text-[11px] font-black text-slate-950 shadow-lg active:scale-95"
              >
                {peekingOutside ? '🏰 Castle' : '🏔️ Peak'}
              </button>
            )}
          </div>

          {/* Top-Right Compact Interactive Draw Card Stack (Mobile) */}
          {!showThroneRoom && game.phase !== 'finished' && (
            <div className="pointer-events-auto absolute right-3 top-[calc(env(safe-area-inset-top)+0.65rem)] z-20 lg:hidden">
              <button
                type="button"
                disabled={!canDrawNow}
                onClick={() => {
                  if (!canDrawNow) return;
                  mountainAudio.playCardFlip();
                  if (game.deck.length === 0) mountainAudio.playShuffle();
                  dispatchGame({ type: 'DRAW_CARD' });
                }}
                aria-label="Draw Card"
                className={`relative flex h-[76px] w-[62px] flex-col items-center justify-between rounded-2xl border-2 p-1.5 text-center shadow-2xl backdrop-blur-md transition active:scale-95 ${
                  canDrawNow
                    ? 'border-sky-300 bg-gradient-to-br from-[#233654]/95 via-[#1b2740]/95 to-[#35213f]/95 shadow-[0_0_24px_rgba(56,189,248,0.48)] ring-2 ring-sky-400/45'
                    : 'border-slate-700/80 bg-slate-950/75 opacity-75'
                }`}
              >
                {/* Deck Count Pill */}
                <span className="absolute -left-2 -top-2 rounded-full border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300 shadow">
                  {game.deck.length}
                </span>
                <span className="text-[8px] font-extrabold uppercase tracking-wider text-sky-200/90">
                  {currentPlayer?.doubleArmed ? '×2 ON' : 'DECK'}
                </span>
                <span className="text-xl leading-none">
                  {currentPlayer?.doubleArmed ? '✨' : '⛰️'}
                </span>
                <span
                  className={`text-[9px] font-black uppercase tracking-wide ${
                    canDrawNow ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  {canDrawNow ? 'Draw' : 'Wait'}
                </span>
              </button>
            </div>
          )}

          {/* Bottom-Left Compact Secret Pocket Mini-Squares (Mobile) */}
          {!showThroneRoom && game.phase !== 'finished' && myPlayer && myPlayer.pocket.length > 0 && (
            <div className="pointer-events-auto absolute bottom-[calc(env(safe-area-inset-bottom)+3.9rem)] left-3 z-20 flex items-center gap-1.5 lg:hidden">
              {offlineMode === 'local' && (
                <button
                  type="button"
                  onClick={() => setMobilePocketPeek((v) => !v)}
                  className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-amber-300/45 bg-slate-950/85 px-2 text-xs font-extrabold text-amber-200 shadow-xl backdrop-blur-md active:scale-95"
                >
                  {mobilePocketVisible ? '🙈' : `🤫 ${myPlayer.pocket.length}`}
                </button>
              )}

              {mobilePocketVisible &&
                myPlayer.pocket.map((card) => (
                  <button
                    key={card.uid}
                    type="button"
                    disabled={!canPlayPocketNow}
                    onClick={() => dispatchGame({ type: 'PLAY_POCKET_CARD', cardUid: card.uid })}
                    title={card.title}
                    style={{
                      borderColor: `${card.accent}AA`,
                      backgroundColor: 'rgba(15, 23, 42, 0.88)',
                    }}
                    className={`flex h-11 min-w-11 flex-col items-center justify-center rounded-xl border-2 px-2 font-mono text-sm font-black text-white shadow-xl backdrop-blur-md transition active:scale-95 ${
                      canPlayPocketNow
                        ? 'ring-2 ring-amber-300/35'
                        : 'opacity-70'
                    }`}
                  >
                    <span style={{ color: card.accent }}>{shortPocketLabel(card)}</span>
                  </button>
                ))}
            </div>
          )}

          {/* Unmistakable Hazard / Shield Toast Banner */}
          {!showThroneRoom &&
            game.phase !== 'finished' &&
            (game.lastEvent?.hazardKind === 'shield_trapdoor' ||
              game.lastEvent?.kind === 'shield_block' ||
              game.lastEvent?.hasHazard ||
              effectiveAnimating) && (
              <div className="pointer-events-none absolute left-1/2 top-[calc(env(safe-area-inset-top)+3.5rem)] z-20 max-w-[calc(100%-6rem)] -translate-x-1/2 truncate rounded-xl border border-amber-300/40 bg-slate-950/85 px-3.5 py-1.5 text-[11px] font-bold text-amber-100 shadow-xl backdrop-blur lg:top-3 lg:max-w-none lg:text-xs">
                {game.lastEvent?.text || 'Climber moving...'}
              </div>
            )}

          {/* Rare Alpine Rain HUD Banner */}
          {!showThroneRoom && isRaining && game.phase !== 'finished' && (
            <div className="pointer-events-none absolute left-3 top-[calc(env(safe-area-inset-top)+3.6rem)] z-20 flex items-center gap-1.5 rounded-xl border border-sky-300/45 bg-slate-950/82 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 shadow-xl backdrop-blur lg:top-3 lg:px-3.5 lg:py-2 lg:text-xs">
              <span>🌧️ {rainSecondsLeft}s</span>
              <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                -{10 - (rainTickCounter % 10)}s
              </span>
            </div>
          )}

          {/* Mobile On-Demand Slide-Up Sheet (Standings + Climb Feed + Online Room Chat) */}
          {mobileSheetOpen && (
            <div
              className="fixed inset-0 z-40 flex items-end bg-slate-950/65 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileSheetOpen(false)}
            >
              <div
                className="max-h-[76dvh] w-full overflow-y-auto rounded-t-3xl border-t border-sky-300/25 bg-[#0d1321] p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MountainMonogram size={22} />
                    <span className="text-sm font-extrabold text-white">Climb Status</span>
                    {isOnlineMatch && (
                      <button
                        type="button"
                        onClick={handleCopyRoom}
                        className="rounded-lg border border-sky-400/35 bg-sky-400/10 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-200"
                      >
                        {online.roomCode} {copiedCode ? '✓' : '↗'}
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileSheetOpen(false)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-300"
                  >
                    Done
                  </button>
                </div>

                {/* Standings */}
                <div className="space-y-1.5">
                  {[...game.players]
                    .sort((a, b) => b.tile - a.tile)
                    .map((pl) => {
                      const pct = Math.round((pl.tile / (TOTAL_TILES - 1)) * 100);
                      const isTurn = pl.id === currentPlayer?.id && game.phase !== 'finished';
                      return (
                        <div
                          key={pl.id}
                          className={`rounded-xl border px-3 py-2 text-xs ${
                            isTurn
                              ? 'border-sky-400/60 bg-sky-400/10'
                              : 'border-slate-800 bg-slate-950/60'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 font-semibold text-white">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: pl.color }}
                              />
                              {pl.name}
                              {pl.shielded && <span>🛡️</span>}
                              {pl.inThroneRoom && (
                                <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                  🏰 Castle
                                </span>
                              )}
                            </span>
                            <span className="font-mono text-[11px] text-slate-300">
                              Tile {pl.tile}/{TOTAL_TILES - 1}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%`, backgroundColor: pl.color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>

                {/* Recent Climb Feed */}
                <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3 text-[11px]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Climb Feed
                  </p>
                  <div className="mt-1.5 max-h-28 space-y-1 overflow-y-auto text-slate-300">
                    {[...game.log].reverse().slice(0, 8).map((line, i) => (
                      <p key={i} className="leading-snug">
                        • {line}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Online Chat */}
                {isOnlineMatch && (
                  <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Base Camp Radio
                    </p>
                    <div className="mt-1.5 max-h-24 space-y-1 overflow-y-auto text-[11px]">
                      {online.chat.map((m) => (
                        <div key={m.id}>
                          <span className="font-bold text-sky-300">{m.name}: </span>
                          <span className="text-slate-200">{m.text}</span>
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!chatInput.trim()) return;
                        online.postChat(chatInput);
                        setChatInput('');
                      }}
                      className="mt-2 flex gap-1.5"
                    >
                      <input
                        type="text"
                        maxLength={220}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Chat..."
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950"
                      >
                        Send
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Center-Screen Animated Illustrated Card Reveal Overlay */}
          {!showThroneRoom && game.phase !== 'finished' && (
            <DrawnCardOverlay
              phase={game.phase}
              activeCard={game.activeCard}
              attackChain={game.attackChain}
              players={game.players}
              currentPlayer={currentPlayer}
              canAct={canActTurn}
              canCounter={canCounterTurn}
              rivals={rivalsOfCurrent}
              onResolveCard={() => dispatchGame({ type: 'RESOLVE_DRAWN_CARD' })}
              onPocketCard={() => {
                mountainAudio.playPocket();
                dispatchGame({ type: 'POCKET_DRAWN_CARD' });
              }}
              onPlaySpecial={() => dispatchGame({ type: 'PLAY_DRAWN_SPECIAL' })}
              onChooseTarget={(targetId) => dispatchGame({ type: 'RESOLVE_TARGET', targetId })}
              onCounterStack={(cardUids) =>
                dispatchGame({ type: 'COUNTER_STACK', cardUids })
              }
              onCounterShield={() => dispatchGame({ type: 'COUNTER_SHIELD' })}
              onAcceptCounterHit={() => dispatchGame({ type: 'ACCEPT_COUNTER_HIT' })}
            />
          )}

          {/* Winner Celebration Overlay */}
          {winnerPlayer && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-3xl border border-amber-300/50 bg-gradient-to-b from-slate-900 to-slate-950 p-7 text-center shadow-2xl">
                <div className="text-5xl">{game.throneRoom.relic.icon}</div>
                <p className="mt-3 text-xs font-bold uppercase tracking-[0.25em] text-amber-300">
                  Summit Conquered!
                </p>
                <h2 className="mt-1 text-3xl font-extrabold text-white">
                  {winnerPlayer.name} Wins!
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Found the <strong className="text-amber-200">{game.throneRoom.relic.name}</strong>{' '}
                  inside the Castle Throne Room above the clouds!
                </p>
                <div className="mt-6 flex justify-center gap-3">
                  {(!isOnlineMatch || online.isHost) && (
                    <button
                      type="button"
                      onClick={handleRematch}
                      className="rounded-xl bg-gradient-to-r from-sky-400 to-rose-400 px-5 py-2.5 text-xs font-extrabold text-slate-950"
                    >
                      Play Again
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLeave}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-xs font-bold text-slate-200"
                  >
                    Back to Lobby
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Right Interactive Sidebar (Desktop only — mobile uses floating compact full-screen HUD!) */}
        <aside className="hidden w-full flex-col gap-3 overflow-y-auto border-t border-slate-800/90 bg-[#0d1321] p-3.5 lg:flex lg:w-80 lg:border-l lg:border-t-0 xl:w-96">
          {/* Active Turn Banner */}
          <div className="rounded-xl border border-sky-400/30 bg-slate-900/90 px-3.5 py-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">
                {game.phase === 'finished'
                  ? `🏆 ${winnerPlayer?.name || 'Winner'} conquered the peak!`
                  : `${currentPlayer?.name}'s Turn`}
              </span>
              {currentPlayer?.doubleArmed && (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  ×2 ARMED
                </span>
              )}
            </div>
            {game.lastEvent?.text && (
              <p className="mt-1 text-[11px] leading-snug text-slate-300">{game.lastEvent.text}</p>
            )}
          </div>

          {/* Interactive Shrinking Physical Card Stack */}
          <DeckStack
            deckCount={game.deck.length}
            discardCount={game.discard.length}
            reshuffleCount={game.reshuffleCount}
            phase={game.phase}
            activeCard={game.activeCard}
            canAct={canActTurn}
            currentPlayer={currentPlayer}
            rivals={rivalsOfCurrent}
            onDraw={() => {
              mountainAudio.playCardFlip();
              if (game.deck.length === 0) mountainAudio.playShuffle();
              dispatchGame({ type: 'DRAW_CARD' });
            }}
            onPocketCard={() => {
              mountainAudio.playPocket();
              dispatchGame({ type: 'POCKET_DRAWN_CARD' });
            }}
            onPlaySpecial={() => dispatchGame({ type: 'PLAY_DRAWN_SPECIAL' })}
            onChooseTarget={(targetId) => dispatchGame({ type: 'RESOLVE_TARGET', targetId })}
          />

          {/* Discreet Multi-Card Secret Pocket */}
          {myPlayer && (
            <SecretPocket
              player={myPlayer}
              canPlayPocket={canActTurn && game.phase === 'draw' && currentPlayer?.id === myPlayer.id}
              isLocalPassAndPlay={offlineMode === 'local'}
              onPlayPocketCard={(cardUid) =>
                dispatchGame({ type: 'PLAY_POCKET_CARD', cardUid })
              }
            />
          )}

          {/* Climber Altitude Leaderboard (Notice: pockets stay discreet!) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Mountain Altitude (0 → {TOTAL_TILES - 1})
            </p>
            <div className="mt-2 space-y-1.5">
              {[...game.players]
                .sort((a, b) => b.tile - a.tile)
                .map((pl) => {
                  const pct = Math.round((pl.tile / (TOTAL_TILES - 1)) * 100);
                  const isTurn = pl.id === currentPlayer?.id && game.phase !== 'finished';
                  return (
                    <div
                      key={pl.id}
                      className={`rounded-xl border px-2.5 py-2 ${
                        isTurn
                          ? 'border-sky-400/60 bg-sky-400/10'
                          : 'border-slate-800 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 font-semibold text-white">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: pl.color }}
                          />
                          {pl.name}
                          {pl.shielded && <span title="Pitons Shield">🛡️</span>}
                          {pl.inThroneRoom && (
                            <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              🏰 Inside Castle
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-[11px] text-slate-300">
                          Tile {pl.tile}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: pl.color }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Trail Feed */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3 text-[11px]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Climb Feed
            </p>
            <div className="mt-1.5 max-h-28 space-y-1 overflow-y-auto text-slate-300">
              {[...game.log].reverse().slice(0, 8).map((line, i) => (
                <p key={i} className="leading-snug">
                  • {line}
                </p>
              ))}
            </div>
          </div>

          {/* Online Room Chat */}
          {isOnlineMatch && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Base Camp Radio
              </p>
              <div className="mt-1.5 max-h-24 space-y-1 overflow-y-auto text-[11px]">
                {online.chat.map((m) => (
                  <div key={m.id}>
                    <span className="font-bold text-sky-300">{m.name}: </span>
                    <span className="text-slate-200">{m.text}</span>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatInput.trim()) return;
                  online.postChat(chatInput);
                  setChatInput('');
                }}
                className="mt-2 flex gap-1.5"
              >
                <input
                  type="text"
                  maxLength={220}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Chat..."
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-sky-400 px-3 py-1 text-xs font-bold text-slate-950"
                >
                  Send
                </button>
              </form>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
