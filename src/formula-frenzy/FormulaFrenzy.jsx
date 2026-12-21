import React, { Suspense, lazy, useEffect, useState } from 'react';
import './styles/formulaFrenzy.css';
import { useDocumentBranding } from './hooks/useDocumentBranding.js';
import {
  clearSavedGame,
  createGame,
  loadSavedGame,
  useFormulaFrenzyGame,
} from './hooks/useFormulaFrenzyGame.js';
import { useOnlineRoom } from './hooks/useOnlineRoom.js';
import { readInviteCodeFromUrl } from './net/roomApi.js';
import { soundEngine } from './audio/soundEngine.js';
import { FFMonogram } from './ui/brand/FFMonogram.jsx';
import { Lobby } from './ui/lobby/Lobby.jsx';
import { StartLightsOverlay } from './ui/start/StartLightsOverlay.jsx';
import { Board2D } from './ui/board/Board2D.jsx';
import { DriverPanel } from './ui/hud/DriverPanel.jsx';
import { ActionBar } from './ui/hud/ActionBar.jsx';
import { DecisionModal } from './ui/hud/DecisionModal.jsx';
import { TileInspector } from './ui/hud/TileInspector.jsx';
import { PodiumModal } from './ui/hud/PodiumModal.jsx';
import { CurrentTileCard } from './ui/hud/CurrentTileCard.jsx';
import { DiceRollOverlay } from './ui/hud/DiceRollOverlay.jsx';
import { PortfolioModal } from './ui/hud/PortfolioModal.jsx';
import { FinancialHUD } from './ui/hud/FinancialHUD.jsx';
import { TradeModal } from './ui/trade/TradeModal.jsx';
import { ChatPanel } from './ui/chat/ChatPanel.jsx';

const Board3D = lazy(() => import('./ui/world/Board3D.jsx'));

function GameTable({
  state,
  dispatch,
  isRollingAnim,
  isMovingAnim,
  animPositions,
  localPlayerId = null,
  roomCode = null,
  onExitToLobby,
}) {
  const [viewMode, setViewMode] = useState('3d'); // '3d' | '2d'
  const [ownershipGlow, setOwnershipGlow] = useState(true);
  const [selectedTileIndex, setSelectedTileIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [portfolioOpen, setPortfolioOpen] = useState(false);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [feedTab, setFeedTab] = useState('log'); // 'log' | 'chat'

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const raining = state.settings.weather && state.weather.stage === 'rain';
    soundEngine.setRainAmbience(raining && !muted);
    return () => soundEngine.setRainAmbience(false);
  }, [state.settings.weather, state.weather.stage, muted]);

  const openTradesCount = (state.trades || []).length;

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9] flex flex-col">
      {/* Compact Header */}
      <header className="border-b border-[#212733] bg-[#0F131B]/95 backdrop-blur-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FFMonogram size={34} />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-[#F8FAFC]">Formula Frenzy</span>
              {roomCode && (
                <span className="rounded-full border border-[#5EEAD4]/50 bg-[#5EEAD4]/15 px-2 py-0.5 font-mono text-[10px] text-[#5EEAD4]">
                  ROOM {roomCode}
                </span>
              )}
            </div>
            <div className="text-[10px] font-mono text-[#94A3B8]">
              {state.settings.mode === 'championship'
                ? `${state.settings.targetLaps}-Lap Championship`
                : 'Last Driver Standing'}{' '}
              · Round {state.round}
            </div>
          </div>
        </div>

        {/* Live Callout Ticker */}
        {state.callout?.text && (
          <div
            key={state.callout.seq}
            className="hidden lg:block max-w-md truncate rounded-full border border-[#2A303B] bg-[#141A25] px-3.5 py-1 text-xs text-[#E2E8F0] ff-callout"
          >
            {state.callout.text}
          </div>
        )}

        {/* Controls: 3D/2D Switch, Trade, Sound, Games Hub, Lobby */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-[#2A303B] bg-[#141923] p-0.5 text-[11px] font-mono">
            {['3d', '2d'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`rounded-md px-2.5 py-1 uppercase transition cursor-pointer ${
                  viewMode === mode
                    ? 'bg-[#F43F5E] text-white font-semibold'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPortfolioOpen(true)}
            className="rounded-lg border border-[#2A303B] bg-[#161B26] px-3 py-1.5 text-xs text-[#CBD5E1] hover:border-[#5EEAD4]/50 hover:text-[#5EEAD4] transition cursor-pointer"
          >
            Portfolio
          </button>

          <button
            type="button"
            onClick={() => setTradeOpen(true)}
            className="relative rounded-lg border border-[#2A303B] bg-[#161B26] px-3 py-1.5 text-xs text-[#CBD5E1] hover:border-[#5EEAD4]/50 hover:text-[#5EEAD4] transition cursor-pointer"
          >
            Trade
            {openTradesCount > 0 && (
              <span className="ml-1.5 rounded-full bg-[#5EEAD4] px-1.5 py-px font-mono text-[10px] font-bold text-[#0B0E14]">
                {openTradesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="rounded-lg border border-[#2A303B] bg-[#161B26] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:text-[#5EEAD4] transition cursor-pointer"
            title={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? '🔇' : '🔊'}
          </button>

          <a
            href="#games"
            className="rounded-lg border border-[#2A303B] bg-[#161B26] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:text-[#5EEAD4] transition"
          >
            Hub
          </a>

          <button
            type="button"
            onClick={onExitToLobby}
            className="rounded-lg border border-[#2A303B] bg-[#161B26] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:border-[#F43F5E]/50 hover:text-[#FDA4AF] transition cursor-pointer"
          >
            Lobby
          </button>
        </div>
      </header>

      {/* Main Layout: 3D / 2D Circuit Board + Side Telemetry Column */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-4 p-4 max-w-[1680px] w-full mx-auto">
        <div className="xl:col-span-8 flex flex-col gap-3">
          {state.callout?.text && (
            <div
              key={`m-${state.callout.seq}`}
              className="lg:hidden rounded-xl border border-[#2A303B] bg-[#141A25] px-3.5 py-2 text-xs text-[#E2E8F0] ff-callout"
            >
              {state.callout.text}
            </div>
          )}

          <div className="relative flex-1 min-h-[460px]">
            {viewMode === '3d' ? (
              <Suspense
                fallback={
                  <div className="w-full h-full min-h-[460px] rounded-3xl border border-[#242B37] bg-[#0B0F17] flex items-center justify-center text-xs font-mono text-[#94A3B8]">
                    Loading 3D Alpine Circuit…
                  </div>
                }
              >
                <Board3D
                  state={state}
                  animPositions={animPositions}
                  onSelectTile={setSelectedTileIndex}
                  ownershipGlow={ownershipGlow}
                  onToggleOwnershipGlow={() => setOwnershipGlow((g) => !g)}
                  onFallback2D={() => setViewMode('2d')}
                />
              </Suspense>
            ) : (
              <Board2D
                state={state}
                animPositions={animPositions}
                selectedTileIndex={selectedTileIndex}
                onSelectTile={setSelectedTileIndex}
                ownershipGlow={ownershipGlow}
                onToggleOwnershipGlow={() => setOwnershipGlow((g) => !g)}
              />
            )}

            {/* Collapsible Top-Left Current Section Card (always visible over 3D and 2D) */}
            <CurrentTileCard
              state={state}
              animPositions={animPositions}
              onInspect={setSelectedTileIndex}
            />

            {/* Center-Screen Tactile Dice Roll Overlay */}
            <DiceRollOverlay state={state} isRollingAnim={isRollingAnim} />
          </div>

          <FinancialHUD
            state={state}
            localPlayerId={localPlayerId}
            onOpenPortfolio={() => setPortfolioOpen(true)}
          />

          <ActionBar
            state={state}
            dispatch={dispatch}
            isRollingAnim={isRollingAnim}
            isMovingAnim={isMovingAnim}
            localPlayerId={localPlayerId}
          />
        </div>

        <aside className="xl:col-span-4 flex flex-col gap-3">
          <DriverPanel state={state} />

          <TileInspector
            state={state}
            tileIndex={selectedTileIndex}
            dispatch={dispatch}
            onClose={() => setSelectedTileIndex(null)}
            localPlayerId={localPlayerId}
          />

          {/* Race Control Log / Room Chat */}
          <div className="rounded-2xl border border-[#242B37] bg-[#121620] p-3.5 flex-1 min-h-[180px] flex flex-col">
            <div className="flex items-center gap-2 mb-2.5">
              {[
                { id: 'log', label: 'Race Log' },
                { id: 'chat', label: `Team Radio (${(state.chat || []).length})` },
              ].map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setFeedTab(tb.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-mono transition cursor-pointer ${
                    feedTab === tb.id
                      ? 'bg-[#1D2534] text-[#5EEAD4]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {tb.label}
                </button>
              ))}
            </div>

            {feedTab === 'log' ? (
              <div className="space-y-1.5 overflow-y-auto max-h-56 pr-1 text-xs">
                {state.log.slice(0, 30).map((entry, idx) => (
                  <div
                    key={`${entry.seq}-${idx}`}
                    className="rounded-lg bg-[#0D111A] border border-[#1E2533] px-2.5 py-1.5 text-[#CBD5E1]"
                  >
                    {entry.text}
                  </div>
                ))}
              </div>
            ) : (
              <ChatPanel state={state} localPlayerId={localPlayerId} dispatch={dispatch} />
            )}
          </div>
        </aside>
      </div>

      {state.phase === 'startLights' && (
        <StartLightsOverlay state={state} dispatch={dispatch} localPlayerId={localPlayerId} />
      )}
      <DecisionModal
        state={state}
        dispatch={dispatch}
        isMovingAnim={isMovingAnim}
        localPlayerId={localPlayerId}
      />
      <PortfolioModal
        open={portfolioOpen}
        onClose={() => setPortfolioOpen(false)}
        state={state}
        localPlayerId={localPlayerId}
        dispatch={dispatch}
        onInspectTile={setSelectedTileIndex}
      />
      <TradeModal
        open={tradeOpen}
        onClose={() => setTradeOpen(false)}
        state={state}
        localPlayerId={localPlayerId}
        dispatch={dispatch}
      />
      <PodiumModal
        state={state}
        onBackToLobby={() => {
          clearSavedGame();
          onExitToLobby();
        }}
      />
    </div>
  );
}

function OfflineSession({ initialState, onExitToLobby }) {
  const { state, dispatch, isRollingAnim, isMovingAnim, animPositions } = useFormulaFrenzyGame(initialState);
  return (
    <GameTable
      state={state}
      dispatch={dispatch}
      isRollingAnim={isRollingAnim}
      isMovingAnim={isMovingAnim}
      animPositions={animPositions}
      onExitToLobby={onExitToLobby}
    />
  );
}

export default function FormulaFrenzy() {
  useDocumentBranding();
  const [savedGame, setSavedGame] = useState(() => loadSavedGame());
  const [activeOfflineMatch, setActiveOfflineMatch] = useState(null);
  const [initialInviteCode] = useState(() => readInviteCodeFromUrl());
  const online = useOnlineRoom();

  // Active Firebase Online Match
  if (online.roomCode && online.gameState) {
    return (
      <GameTable
        state={online.gameState}
        dispatch={online.dispatchOnline}
        isRollingAnim={online.isRollingAnim}
        isMovingAnim={online.isMovingAnim}
        animPositions={online.animPositions}
        localPlayerId={online.uid}
        roomCode={online.roomCode}
        onExitToLobby={() => online.leaveRoom()}
      />
    );
  }

  // Active Offline / Pass-and-Play Match
  if (activeOfflineMatch) {
    return (
      <OfflineSession
        key={activeOfflineMatch.seed}
        initialState={activeOfflineMatch}
        onExitToLobby={() => {
          setSavedGame(loadSavedGame());
          setActiveOfflineMatch(null);
        }}
      />
    );
  }

  return (
    <Lobby
      savedGame={savedGame}
      online={online}
      initialInviteCode={initialInviteCode}
      onResume={() => {
        if (savedGame) setActiveOfflineMatch(savedGame);
      }}
      onStartNew={({ seats, settings }) => {
        clearSavedGame();
        const match = createGame({ seats, settings, seed: Date.now() });
        setActiveOfflineMatch(match);
      }}
    />
  );
}
