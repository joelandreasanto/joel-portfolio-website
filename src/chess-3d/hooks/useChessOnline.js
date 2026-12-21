/* ============================================================================
   3D CHESS — ONLINE ROOM HOOK
   Subscribes to Firebase `chess_rooms/{CODE}` and deterministically replays
   the move log through `applyChessMove`.
   ============================================================================ */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { applyChessMove, createInitialChessState } from '../engine/chessEngine.js';
import {
  chessOnlineAvailable,
  createChessRoom,
  joinChessRoom,
  requestChessRematch,
  sendChessChat,
  setChessRoomCodeInUrl,
  submitChessMove,
  submitChessResign,
  subscribeChessRoom,
} from '../net/chessRoomApi.js';

export function useChessOnline() {
  const [roomCode, setRoomCode] = useState('');
  const [uid, setUid] = useState('');
  const [roomData, setRoomData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!roomCode) return undefined;
    let active = true;
    let unsub = null;

    subscribeChessRoom(
      roomCode,
      (val, myUid) => {
        if (!active) return;
        setUid(myUid);
        setRoomData(val);
      },
      (err) => {
        if (!active) return;
        setError(err?.message || 'Connection to chess room lost.');
      }
    )
      .then((cleanup) => {
        if (active) unsub = cleanup;
        else cleanup();
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Could not connect to chess room.');
      });

    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, [roomCode]);

  const seats = useMemo(() => roomData?.seats || {}, [roomData]);
  const myColor = seats.w?.uid === uid ? 'w' : seats.b?.uid === uid ? 'b' : null;
  const isHost = Boolean(roomData?.meta?.ownerUid && roomData.meta.ownerUid === uid);
  const bothSeated = Boolean(seats.w?.uid && seats.b?.uid);

  const gameState = useMemo(() => {
    let st = createInitialChessState();
    const movesObj = roomData?.moves || {};
    const keys = Object.keys(movesObj).sort();
    for (const k of keys) {
      const m = movesObj[k];
      if (!m) continue;
      st = applyChessMove(st, {
        from: { r: m.fr, c: m.fc },
        to: { r: m.tr, c: m.tc },
        promotion: m.promo || undefined,
      });
    }
    const resignedBy = roomData?.meta?.resignedBy;
    if (resignedBy === 'w' || resignedBy === 'b') {
      st = {
        ...st,
        status: 'resigned',
        winner: resignedBy === 'w' ? 'b' : 'w',
        resignedBy,
      };
    }
    return st;
  }, [roomData?.moves, roomData?.meta?.resignedBy]);

  const chat = useMemo(() => {
    const raw = roomData?.chat || {};
    return Object.entries(raw)
      .map(([id, msg]) => ({ id, ...msg }))
      .sort((a, b) => (a.t || 0) - (b.t || 0))
      .slice(-60);
  }, [roomData?.chat]);

  const createRoom = useCallback(async ({ playerName, hostSide }) => {
    setBusy(true);
    setError('');
    try {
      const res = await createChessRoom({ playerName, hostSide });
      setUid(res.uid);
      setRoomCode(res.code);
      setChessRoomCodeInUrl(res.code);
      return res;
    } catch (err) {
      setError(err?.message || 'Failed to create room.');
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  const joinRoom = useCallback(async ({ code, playerName }) => {
    setBusy(true);
    setError('');
    try {
      const res = await joinChessRoom({ code, playerName });
      setUid(res.uid);
      setRoomCode(res.code);
      setChessRoomCodeInUrl(res.code);
      return res;
    } catch (err) {
      setError(err?.message || 'Failed to join room.');
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  const leaveRoom = useCallback(() => {
    setRoomCode('');
    setRoomData(null);
    setError('');
    setChessRoomCodeInUrl('');
  }, []);

  const sendMove = useCallback(
    async (move) => {
      if (!roomCode) return;
      try {
        await submitChessMove(roomCode, gameState.seq, move);
      } catch (err) {
        setError(err?.message || 'Could not submit move.');
      }
    },
    [roomCode, gameState.seq]
  );

  const resign = useCallback(async () => {
    if (!roomCode || !myColor) return;
    try {
      await submitChessResign(roomCode, myColor);
    } catch (err) {
      setError(err?.message || 'Could not resign.');
    }
  }, [roomCode, myColor]);

  const startRematch = useCallback(async () => {
    if (!roomCode || !isHost) return;
    try {
      await requestChessRematch(roomCode, roomData?.meta?.matchId || 1, true, roomData?.seats);
    } catch (err) {
      setError(err?.message || 'Could not start rematch.');
    }
  }, [roomCode, isHost, roomData]);

  const postChat = useCallback(
    async (text) => {
      if (!roomCode) return;
      const myName = (myColor && seats[myColor]?.name) || 'Player';
      try {
        await sendChessChat(roomCode, myName, text);
      } catch {
        // non-fatal
      }
    },
    [roomCode, myColor, seats]
  );

  return {
    available: chessOnlineAvailable,
    roomCode,
    uid,
    myColor,
    isHost,
    bothSeated,
    seats,
    roomData,
    gameState,
    chat,
    busy,
    error,
    clearError: () => setError(''),
    createRoom,
    joinRoom,
    leaveRoom,
    sendMove,
    resign,
    startRematch,
    postChat,
  };
}
