/* ============================================================================
   COBBLECREST — MAIN ENTRY COMPONENT (`#cobblecrest`)
   3D Multi-District Town Playground (Old Town, Gothic Church, Hillside Castle,
   Parks, Modern Quarter, Industrial Yard) with 5 Playable Modes & Firebase Rooms!
   ============================================================================ */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { townAudio } from './audio/townAudio.js';
import { useTownOnline } from './hooks/useTownOnline.js';
import { buildTownInviteUrl, readTownRoomCodeFromUrl } from './net/townRoomApi.js';
import TownHud from './ui/TownHud.jsx';
import TownLobby from './ui/TownLobby.jsx';
import { TownMonogram } from './ui/TownLogo.jsx';
import { createTownWorld } from './world/createTownWorld.js';

export default function Cobblecrest() {
  const initialRoomCode = useMemo(() => readTownRoomCodeFromUrl(), []);
  const online = useTownOnline();

  const [session, setSession] = useState(null); // { playerName, modeId, playRadius, botCount }
  const [skyPhase, setSkyPhase] = useState('Day');
  const [timeMode, setTimeMode] = useState('auto');
  const [isRaining, setIsRaining] = useState(false);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hud, setHud] = useState({
    modeId: 'roam',
    playRadius: 128,
    cameraMode: 'third',
    pointerLocked: false,
    roundTime: 0,
    hideCountdown: 0,
    banner: '',
    nearDoor: null,
    bowCharge: 0,
    gazeProgress: 0,
    gazeTargetName: '',
    teamScores: { red: 0, blue: 0 },
    leaderboard: [],
    myAltitude: 0,
  });

  const mountRef = useRef(null);
  const worldRef = useRef(null);
  const lastArrowTsRef = useRef(0);

  const isOnlineActive = Boolean(online.roomCode && online.roomData?.meta);
  const inWorld = Boolean(session || isOnlineActive);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Cobblecrest 3D Town · Joel Santo';
    return () => {
      document.title = prev;
    };
  }, []);

  // Mount & dispose the live 3D town engine
  const activePlayerId = isOnlineActive ? online.uid : 'local';
  const activePlayerName = isOnlineActive
    ? online.roomData?.players?.[online.uid]?.name || 'Player'
    : session?.playerName || 'Joel';
  const initialModeId = isOnlineActive
    ? online.roomData?.meta?.modeId || 'tag'
    : session?.modeId || 'roam';
  const initialRadius = isOnlineActive
    ? online.roomData?.meta?.playRadius || 128
    : session?.playRadius || 128;
  const initialBots = isOnlineActive ? 2 : session?.botCount ?? 4;

  useEffect(() => {
    if (!inWorld || !mountRef.current) return undefined;
    const world = createTownWorld(mountRef.current, {
      playerId: activePlayerId,
      playerName: activePlayerName,
      modeId: initialModeId,
      playRadius: initialRadius,
      botCount: initialBots,
      isOnline: isOnlineActive,
      onHudUpdate: (nextHud) => setHud(nextHud),
      onPhaseChange: (ph) => setSkyPhase(ph),
      onLocalPose: (pose) => online.sendPose(pose),
      onDoorToggle: (doorId, isOpen) => online.sendDoor(doorId, isOpen),
      onShootArrow: (arrowData) => online.sendArrow(arrowData),
    });
    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
    // Mount once per entered session; live mode/radius/remote changes sync via dedicated effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inWorld, activePlayerId, isOnlineActive]);

  // Sync Firebase remote players, swinging doors, arrows & host mode/radius changes live!
  useEffect(() => {
    const w = worldRef.current;
    if (!w || !isOnlineActive || !online.roomData) return;
    w.syncRemotePlayers(online.roomData.players);
    w.applyRemoteDoors(online.roomData.doors);
    const la = online.roomData.lastArrow;
    if (la && la.ts && la.ts !== lastArrowTsRef.current) {
      lastArrowTsRef.current = la.ts;
      w.spawnRemoteArrow(la);
    }
  }, [isOnlineActive, online.roomData]);

  const handleLeave = () => {
    if (isOnlineActive) online.leaveRoom();
    setSession(null);
  };

  const handleCopyInvite = async () => {
    if (!online.roomCode) return;
    try {
      await navigator.clipboard.writeText(buildTownInviteUrl(online.roomCode));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (!inWorld) {
    return (
      <TownLobby
        initialRoomCode={initialRoomCode}
        online={online}
        onStartSolo={(cfg) => setSession(cfg)}
        onBackToHub={() => {
          window.location.hash = '#games';
        }}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0c101b] text-slate-100">
      {/* Slim Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950/95 px-4 py-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleLeave}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white cursor-pointer"
          >
            ← {isOnlineActive ? 'Leave Room' : 'Lobby'}
          </button>
          <TownMonogram size={26} />
          <span className="text-sm font-extrabold tracking-tight text-white">Cobblecrest</span>
          {isOnlineActive && (
            <button
              type="button"
              onClick={handleCopyInvite}
              className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 font-mono text-xs font-bold text-amber-200 hover:bg-amber-400/20 cursor-pointer"
            >
              Room {online.roomCode} {copied ? '✓' : '↗'}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            townAudio.setMuted(next);
          }}
          className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
        >
          {muted ? '🔇 Muted' : '🔊 Sound'}
        </button>
      </header>

      {/* Fullscreen 3D Town Viewport + Translucent HUD */}
      <main className="relative flex-1 overflow-hidden">
        <div ref={mountRef} className="h-full w-full" />
        <TownHud
          hud={hud}
          skyPhase={skyPhase}
          timeMode={timeMode}
          isRaining={isRaining}
          isHostOrSolo={!isOnlineActive || online.isHost}
          onSelectMode={(nextMode) => {
            worldRef.current?.setMode(nextMode);
            if (isOnlineActive && online.isHost) online.updateMeta({ modeId: nextMode });
          }}
          onSelectRadius={(nextR) => {
            worldRef.current?.setPlayRadius(nextR);
            if (isOnlineActive && online.isHost) online.updateMeta({ playRadius: nextR });
          }}
          onTimeMode={(tm) => {
            setTimeMode(tm);
            worldRef.current?.setTimeMode(tm);
          }}
          onToggleRain={() => {
            const next = !isRaining;
            setIsRaining(next);
            worldRef.current?.setRaining(next);
          }}
          onToggleCam={() => worldRef.current?.toggleCameraMode()}
          onLockMouse={() => worldRef.current?.requestPointerLock()}
        />
      </main>
    </div>
  );
}
