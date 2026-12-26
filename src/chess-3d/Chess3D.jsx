/* ============================================================================
   3D CHESS — MAIN ENTRY COMPONENT (`#chess-3d`)
   - Live switchable 3D Stone Hall (default, lazy-loaded) and 2D Tactical Board
   - Solo vs AI, Local 2-Player, and Firebase Online Rooms (`chess_rooms/{CODE}`)
   - Live on-board Wizard's Chess captures, Promotion modal, SAN Move History,
     Captured Pieces + Material Advantage, Sound toggle, and Room Chat.
   ============================================================================ */

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyChessMove,
  createInitialChessState,
  getLegalMovesForSquare,
  getMaterialAdvantage,
} from './engine/chessEngine.js';
import { chooseChessBotMove } from './ai/chessBot.js';
import { chessAudio } from './audio/chessAudio.js';
import { useChessOnline } from './hooks/useChessOnline.js';
import { buildChessInviteUrl, readChessRoomCodeFromUrl } from './net/chessRoomApi.js';
import Board2D from './ui/Board2D.jsx';
import ChessLobby from './ui/ChessLobby.jsx';
import PromotionModal from './ui/PromotionModal.jsx';

const Board3D = lazy(() => import('./ui/Board3D.jsx'));

const CAPTURED_GLYPHS = {
  w: { q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

const PIECE_SORT = { q: 1, r: 2, b: 3, n: 4, p: 5 };

function sortCaptured(list) {
  return [...list].sort((a, b) => (PIECE_SORT[a.type] || 9) - (PIECE_SORT[b.type] || 9));
}

export default function Chess3D() {
  const initialRoomCode = useMemo(() => readChessRoomCodeFromUrl(), []);
  const online = useChessOnline();

  // Offline session state
  const [offlineSession, setOfflineSession] = useState(null); // null | { mode: 'ai'|'local', difficulty, playerColor }
  const [localState, setLocalState] = useState(() => createInitialChessState());
  const [undoStack, setUndoStack] = useState([]);

  // View & interaction state
  const [viewMode, setViewMode] = useState('3d'); // '3d' | '2d'
  const [board2DPersp, setBoard2DPersp] = useState('w');
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [pendingPromo, setPendingPromo] = useState(null); // { from, to, color }
  const [muted, setMuted] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [slainCheckmateSeq, setSlainCheckmateSeq] = useState(null);

  const historyScrollRef = useRef(null);

  const isOnlineMatch = Boolean(online.roomCode && online.bothSeated);
  const activeState = isOnlineMatch ? online.gameState : localState;
  const inMatch = isOnlineMatch || offlineSession !== null;

  // Determine which color the local user can move right now
  const myControllableColor = useMemo(() => {
    if (isOnlineMatch) return online.myColor;
    if (!offlineSession) return null;
    if (offlineSession.mode === 'ai') return offlineSession.playerColor;
    return activeState.turn; // local 2P controls both sides
  }, [isOnlineMatch, online.myColor, offlineSession, activeState.turn]);

  const isGameOver =
    activeState.status === 'checkmate' ||
    activeState.status === 'stalemate' ||
    activeState.status === 'draw' ||
    activeState.status === 'resigned';

  const awaitingKingSlay = Boolean(
    viewMode === '3d' &&
      activeState.status === 'checkmate' &&
      slainCheckmateSeq !== activeState.seq
  );

  // Safety fallback in case the browser tab was backgrounded during the 3D King execution
  useEffect(() => {
    if (!awaitingKingSlay) return undefined;
    const seq = activeState.seq;
    const timer = setTimeout(() => setSlainCheckmateSeq(seq), 5200);
    return () => clearTimeout(timer);
  }, [awaitingKingSlay, activeState.seq]);

  const canHumanAct = !isGameOver && myControllableColor === activeState.turn;

  // Browser tab branding
  useEffect(() => {
    const prevTitle = document.title;
    document.title = '3D Chess · Joel Santo';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  // Auto-scroll move history to latest move
  useEffect(() => {
    if (historyScrollRef.current) {
      historyScrollRef.current.scrollTop = historyScrollRef.current.scrollHeight;
    }
  }, [activeState.history.length]);

  // AI move scheduler (with calm board-game pacing; waits extra after a shatter capture!)
  const aiTurnActive =
    !isOnlineMatch &&
    offlineSession?.mode === 'ai' &&
    !isGameOver &&
    localState.turn !== offlineSession.playerColor;
  const aiDifficulty = offlineSession?.difficulty || 'club';
  const lastMoveWasCapture = Boolean(localState.history[localState.history.length - 1]?.captured);

  useEffect(() => {
    if (!aiTurnActive) return undefined;
    const delay = lastMoveWasCapture ? 1450 : 620;
    const timer = setTimeout(() => {
      const botMove = chooseChessBotMove(localState, aiDifficulty);
      if (!botMove) return;
      setLocalState((prev) => applyChessMove(prev, botMove));
    }, delay);
    return () => clearTimeout(timer);
  }, [aiTurnActive, aiDifficulty, lastMoveWasCapture, localState]);

  const legalMovesForSelection = useMemo(() => {
    if (!selectedSquare || !canHumanAct) return [];
    return getLegalMovesForSquare(activeState, selectedSquare.r, selectedSquare.c);
  }, [selectedSquare, canHumanAct, activeState]);

  const commitMove = useCallback(
    (move) => {
      setSelectedSquare(null);
      setPendingPromo(null);
      if (isOnlineMatch) {
        online.sendMove(move);
      } else {
        setUndoStack((prev) => [...prev.slice(-30), localState]);
        setLocalState((prev) => applyChessMove(prev, move));
      }
    },
    [isOnlineMatch, online, localState]
  );

  const handleSquareClick = useCallback(
    (r, c) => {
      if (!canHumanAct) return;

      // If a square is already selected, check if (r,c) is a legal destination
      if (selectedSquare) {
        if (selectedSquare.r === r && selectedSquare.c === c) {
          setSelectedSquare(null);
          return;
        }
        const matching = legalMovesForSelection.filter((m) => m.to.r === r && m.to.c === c);
        if (matching.length > 0) {
          if (matching.some((m) => m.promotion)) {
            setPendingPromo({
              from: selectedSquare,
              to: { r, c },
              color: activeState.turn,
            });
            return;
          }
          commitMove(matching[0]);
          return;
        }
      }

      // Otherwise select own piece
      const clickedPiece = activeState.board[r][c];
      if (clickedPiece && clickedPiece.color === activeState.turn) {
        setSelectedSquare({ r, c });
      } else {
        setSelectedSquare(null);
      }
    },
    [canHumanAct, selectedSquare, legalMovesForSelection, activeState.board, activeState.turn, commitMove]
  );

  const handleStartAI = ({ difficulty, playerColor }) => {
    setLocalState(createInitialChessState());
    setUndoStack([]);
    setSelectedSquare(null);
    setPendingPromo(null);
    setBoard2DPersp(playerColor);
    setOfflineSession({ mode: 'ai', difficulty, playerColor });
  };

  const handleStartLocal = () => {
    setLocalState(createInitialChessState());
    setUndoStack([]);
    setSelectedSquare(null);
    setPendingPromo(null);
    setBoard2DPersp('w');
    setOfflineSession({ mode: 'local', difficulty: null, playerColor: 'w' });
  };

  const handleUndoOffline = () => {
    if (isOnlineMatch || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    setLocalState(prev);
    setSelectedSquare(null);
    setPendingPromo(null);
  };

  const handleResign = () => {
    if (isGameOver) return;
    if (isOnlineMatch) {
      online.resign();
    } else {
      const loser = offlineSession?.mode === 'ai' ? offlineSession.playerColor : localState.turn;
      setLocalState((prev) => ({
        ...prev,
        status: 'resigned',
        winner: loser === 'w' ? 'b' : 'w',
        resignedBy: loser,
      }));
    }
  };

  const handleNewOfflineMatch = () => {
    setLocalState(createInitialChessState());
    setUndoStack([]);
    setSelectedSquare(null);
    setPendingPromo(null);
  };

  const handleBackToLobby = () => {
    setSelectedSquare(null);
    setPendingPromo(null);
    if (isOnlineMatch) {
      online.leaveRoom();
    } else {
      setOfflineSession(null);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    chessAudio.setMuted(next);
  };

  const handleCopyCode = async () => {
    if (!online.roomCode) return;
    try {
      await navigator.clipboard.writeText(buildChessInviteUrl(online.roomCode));
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    online.postChat(chatInput);
    setChatInput('');
  };

  if (!inMatch) {
    return (
      <ChessLobby
        initialRoomCode={initialRoomCode}
        online={online}
        onStartAI={handleStartAI}
        onStartLocal={handleStartLocal}
      />
    );
  }

  // Derived labels & move pairs
  const whiteName = isOnlineMatch
    ? online.seats.w?.name || 'White'
    : offlineSession?.mode === 'ai'
      ? offlineSession.playerColor === 'w'
        ? 'You'
        : `AI (${offlineSession.difficulty})`
      : 'White Player';

  const blackName = isOnlineMatch
    ? online.seats.b?.name || 'Black'
    : offlineSession?.mode === 'ai'
      ? offlineSession.playerColor === 'b'
        ? 'You'
        : `AI (${offlineSession.difficulty})`
      : 'Black Player';

  const perspective = isOnlineMatch
    ? online.myColor || 'w'
    : offlineSession?.mode === 'ai'
      ? offlineSession.playerColor
      : board2DPersp;

  const matDiff = getMaterialAdvantage(activeState.board);
  const movePairs = [];
  for (let i = 0; i < activeState.history.length; i += 2) {
    movePairs.push({
      num: Math.floor(i / 2) + 1,
      w: activeState.history[i],
      b: activeState.history[i + 1] || null,
    });
  }

  let statusTitle = activeState.turn === 'w' ? `${whiteName} to move` : `${blackName} to move`;
  let statusBadgeClass = 'border-slate-700 bg-slate-900 text-slate-200';
  if (activeState.status === 'check') {
    statusTitle = `Check! ${activeState.turn === 'w' ? whiteName : blackName} must respond`;
    statusBadgeClass = 'border-rose-500/60 bg-rose-500/15 text-rose-200';
  } else if (activeState.status === 'checkmate') {
    if (awaitingKingSlay) {
      statusTitle = 'Checkmate! Slaying the King...';
      statusBadgeClass = 'border-rose-400/75 bg-rose-500/20 text-amber-200';
    } else {
      statusTitle = `Checkmate — ${activeState.winner === 'w' ? whiteName : blackName} wins!`;
      statusBadgeClass = 'border-amber-400/70 bg-amber-500/20 text-amber-200';
    }
  } else if (activeState.status === 'resigned') {
    statusTitle = `${activeState.winner === 'w' ? whiteName : blackName} wins by resignation`;
    statusBadgeClass = 'border-amber-400/70 bg-amber-500/20 text-amber-200';
  } else if (activeState.status === 'stalemate' || activeState.status === 'draw') {
    statusTitle = `Draw (${activeState.drawReason || 'Stalemate'})`;
    statusBadgeClass = 'border-sky-400/60 bg-sky-500/15 text-sky-200';
  } else if (aiTurnActive) {
    statusTitle = 'AI is thinking...';
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0a0d14] text-slate-100 lg:h-screen lg:overflow-hidden">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950/90 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleBackToLobby}
            className="rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            ← {isOnlineMatch ? 'Leave Room' : 'Lobby'}
          </button>
          <span className="font-serif text-base font-bold tracking-wide text-amber-200">
            ♞ 3D Chess
          </span>
          {isOnlineMatch && (
            <button
              type="button"
              onClick={handleCopyCode}
              title="Copy room invite link"
              className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-bold text-amber-200 transition hover:bg-amber-500/20"
            >
              Room {online.roomCode} {copiedCode ? '✓' : '↗'}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3D / 2D Mode Switch */}
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                viewMode === '3d'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              3D Hall
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                viewMode === '2d'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              2D Board
            </button>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            className="rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            {muted ? '🔇 Muted' : '🔊 Sound'}
          </button>

          {!isOnlineMatch && (
            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndoOffline}
              className="rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Undo
            </button>
          )}

          {!isGameOver ? (
            <button
              type="button"
              onClick={handleResign}
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
            >
              Resign
            </button>
          ) : isOnlineMatch ? (
            online.isHost && (
              <button
                type="button"
                onClick={online.startRematch}
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
              >
                Rematch (Swap Sides)
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={handleNewOfflineMatch}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
            >
              New Match
            </button>
          )}
        </div>
      </header>

      {/* Main Layout: Board + Tactical Sidebar */}
      <div className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden">
        {/* Board Viewport */}
        <main className="relative min-h-[60vh] flex-1 lg:min-h-0">
          {viewMode === '3d' ? (
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-[#0c0f16] text-sm text-slate-400">
                  Lighting the Stone Hall...
                </div>
              }
            >
              <Board3D
                state={activeState}
                perspective={perspective}
                selectedSquare={selectedSquare}
                legalMoves={legalMovesForSelection}
                onSquareClick={handleSquareClick}
                onCheckmateSlain={(seq) => setSlainCheckmateSeq(seq)}
                onFallback2D={() => setViewMode('2d')}
              />
            </Suspense>
          ) : (
            <Board2D
              state={activeState}
              perspective={board2DPersp}
              selectedSquare={selectedSquare}
              legalMoves={legalMovesForSelection}
              onSquareClick={handleSquareClick}
              onToggleFlip={() => setBoard2DPersp((p) => (p === 'w' ? 'b' : 'w'))}
            />
          )}
        </main>

        {/* Right Side Panel */}
        <aside className="flex w-full flex-col border-t border-slate-800/90 bg-slate-950/95 lg:w-80 lg:border-l lg:border-t-0 xl:w-96">
          {/* Status Banner */}
          <div className="border-b border-slate-800/90 p-3.5">
            <div className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${statusBadgeClass}`}>
              {statusTitle}
            </div>
            {online.error && (
              <p className="mt-2 text-xs text-rose-400">{online.error}</p>
            )}
          </div>

          {/* Players & Captured Material */}
          <div className="space-y-2.5 border-b border-slate-800/90 p-3.5 text-xs">
            {[
              {
                color: 'b',
                name: blackName,
                captured: sortCaptured(activeState.captured.b),
                adv: matDiff < 0 ? `+${-matDiff}` : '',
                active: !isGameOver && activeState.turn === 'b',
              },
              {
                color: 'w',
                name: whiteName,
                captured: sortCaptured(activeState.captured.w),
                adv: matDiff > 0 ? `+${matDiff}` : '',
                active: !isGameOver && activeState.turn === 'w',
              },
            ].map((pl) => (
              <div
                key={pl.color}
                className={`rounded-xl border p-2.5 transition ${
                  pl.active
                    ? 'border-amber-400/55 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block h-3 w-3 rounded-full border ${
                        pl.color === 'w'
                          ? 'border-slate-400 bg-amber-50'
                          : 'border-slate-600 bg-slate-900'
                      }`}
                    />
                    <span className="font-semibold text-slate-100">{pl.name}</span>
                    {isOnlineMatch && online.myColor === pl.color && (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                        You
                      </span>
                    )}
                  </div>
                  {pl.adv && (
                    <span className="font-mono text-[11px] font-bold text-amber-300">
                      {pl.adv}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex min-h-[20px] flex-wrap items-center gap-0.5 text-base leading-none text-slate-300">
                  {pl.captured.length === 0 ? (
                    <span className="text-[11px] text-slate-600">No captures yet</span>
                  ) : (
                    pl.captured.map((cap, idx) => (
                      <span key={`${cap.id}-${idx}`}>
                        {CAPTURED_GLYPHS[cap.color][cap.type]}
                      </span>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* SAN Move History */}
          <div className="flex min-h-[160px] flex-1 flex-col overflow-hidden p-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Move History
              </h2>
              <span className="text-[11px] text-slate-500">
                {activeState.history.length} ply
              </span>
            </div>
            <div
              ref={historyScrollRef}
              className="mt-2 flex-1 overflow-y-auto rounded-xl border border-slate-800/80 bg-slate-900/50 p-2 font-mono text-xs"
            >
              {movePairs.length === 0 ? (
                <p className="py-6 text-center font-sans text-xs text-slate-500">
                  Click any White statue to make the opening move.
                </p>
              ) : (
                <div className="space-y-1">
                  {movePairs.map((row) => (
                    <div
                      key={row.num}
                      className="grid grid-cols-[2.2rem_1fr_1fr] items-center rounded px-1.5 py-0.5 odd:bg-slate-800/30"
                    >
                      <span className="text-slate-500">{row.num}.</span>
                      <span className={row.w.captured ? 'font-bold text-rose-300' : 'text-slate-200'}>
                        {row.w.san}
                      </span>
                      <span
                        className={
                          row.b?.captured ? 'font-bold text-rose-300' : 'text-slate-300'
                        }
                      >
                        {row.b ? row.b.san : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Online Room Chat */}
          {isOnlineMatch && (
            <div className="flex h-52 flex-col border-t border-slate-800/90 p-3.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Hall Chat
              </h2>
              <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto rounded-xl border border-slate-800/80 bg-slate-900/50 p-2 text-xs">
                {online.chat.length === 0 ? (
                  <p className="py-4 text-center text-[11px] text-slate-500">
                    Say hello to your opponent.
                  </p>
                ) : (
                  online.chat.map((msg) => (
                    <div key={msg.id} className="leading-snug">
                      <span className="font-semibold text-amber-300">{msg.name}: </span>
                      <span className="text-slate-200">{msg.text}</span>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendChat} className="mt-2 flex gap-1.5">
                <input
                  type="text"
                  maxLength={220}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
                >
                  Send
                </button>
              </form>
            </div>
          )}
        </aside>
      </div>

      {pendingPromo && (
        <PromotionModal
          color={pendingPromo.color}
          onSelect={(pieceType) =>
            commitMove({
              from: pendingPromo.from,
              to: pendingPromo.to,
              promotion: pieceType,
            })
          }
          onCancel={() => setPendingPromo(null)}
        />
      )}
    </div>
  );
}
