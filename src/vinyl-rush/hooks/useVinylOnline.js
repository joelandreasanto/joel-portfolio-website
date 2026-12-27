/* ============================================================================
   VINYL RUSH — REACT HOOK FOR FIREBASE PRIVATE ROOMS (`vr_rooms/{CODE}`)
   ============================================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createVinylGame, vinylReducer } from '../engine/vinylEngine.js';
import {
  createVRRoom,
  joinVRRoom,
  sendVRChat,
  sendVRPlaybackCommand,
  setVRRoomCodeInUrl,
  startVROnlineGame,
  submitVRAction,
  subscribeVRRoom,
  updateVRWinTarget,
  vrOnlineAvailable,
} from '../net/vinylRoomApi.js';

export function useVinylOnline() {
  const [roomCode, setRoomCode] = useState('');
  const [uid, setUid] = useState('');
  const [roomData, setRoomData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const unsubRef = useRef(null);

  const leaveRoom = useCallback(() => {
    unsubRef.current?.();
    unsubRef.current = null;
    setRoomCode('');
    setRoomData(null);
    setError('');
    setVRRoomCodeInUrl('');
  }, []);

  const attachRoom = useCallback(async (code) => {
    unsubRef.current?.();
    setRoomCode(code);
    setVRRoomCodeInUrl(code);
    const unsub = await subscribeVRRoom(
      code,
      (val, myUid) => {
        setUid(myUid);
        setRoomData(val);
      },
      (err) => setError(err?.message || 'Room connection error.')
    );
    unsubRef.current = unsub;
  }, []);

  useEffect(() => () => unsubRef.current?.(), []);

  const createRoom = useCallback(
    async ({ playerName, winTarget }) => {
      setBusy(true);
      setError('');
      try {
        const res = await createVRRoom({ playerName, winTarget });
        setUid(res.uid);
        await attachRoom(res.code);
      } catch (err) {
        setError(err?.message || 'Could not create private room.');
      } finally {
        setBusy(false);
      }
    },
    [attachRoom]
  );

  const joinRoom = useCallback(
    async ({ code, playerName }) => {
      setBusy(true);
      setError('');
      try {
        const res = await joinVRRoom({ code, playerName });
        setUid(res.uid);
        await attachRoom(res.code);
      } catch (err) {
        setError(err?.message || 'Could not join private room.');
      } finally {
        setBusy(false);
      }
    },
    [attachRoom]
  );

  const members = useMemo(() => {
    const raw = roomData?.members || {};
    return Object.entries(raw)
      .map(([id, m]) => ({ id, ...m }))
      .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  }, [roomData?.members]);

  const isHost = Boolean(uid && roomData?.meta?.ownerUid === uid);
  const isPlaying = roomData?.meta?.status === 'playing' && Boolean(roomData?.game);
  const roomWinTarget = Number(roomData?.meta?.winTarget) || 10;

  const rawGame = roomData?.game;
  const rawLog = roomData?.log;

  const gameState = useMemo(() => {
    if (!rawGame) return null;
    const { seed, seats, winTarget, customDeck } = rawGame;
    let st = createVinylGame({ players: seats, seed, winTarget, customDeck });
    const logObj = rawLog || {};
    const keys = Object.keys(logObj).sort();
    for (const k of keys) {
      try {
        const action = JSON.parse(logObj[k].a);
        st = vinylReducer(st, action);
      } catch {
        // ignore malformed log
      }
    }
    return st;
  }, [rawGame, rawLog]);

  const setWinTarget = useCallback(
    async (target) => {
      if (!roomCode || !isHost) return;
      try {
        await updateVRWinTarget(roomCode, target);
      } catch (err) {
        setError(err?.message || 'Could not update win target.');
      }
    },
    [roomCode, isHost]
  );

  const startOnlineMatch = useCallback(
    async ({ winTarget, customDeck = null, audioMode = 'speaker' } = {}) => {
      if (!roomCode || !isHost) return;
      setError('');
      const seats = members.map((m) => ({
        id: m.id,
        name: m.name,
        color: m.color,
      }));
      if (seats.length < 1) return;
      const seed = Math.floor(Math.random() * 900000) + 1000;
      try {
        await startVROnlineGame(roomCode, {
          seats,
          seed,
          winTarget: winTarget || roomWinTarget,
          customDeck,
          audioMode,
        });
      } catch (err) {
        setError(err?.message || 'Could not start match.');
      }
    },
    [roomCode, isHost, members, roomWinTarget]
  );

  const dispatchOnline = useCallback(
    async (action) => {
      if (!roomCode || !gameState) return false;
      try {
        return await submitVRAction(roomCode, gameState.seq, action);
      } catch (err) {
        setError(err?.message || 'Could not sync move.');
        return false;
      }
    },
    [roomCode, gameState]
  );

  const sendPlaybackCmd = useCallback(
    async (cmd) => {
      if (!roomCode) return;
      try {
        await sendVRPlaybackCommand(roomCode, cmd);
      } catch {
        // ignore
      }
    },
    [roomCode]
  );

  const postChat = useCallback(
    async (text) => {
      if (!roomCode || !uid) return;
      const me = members.find((m) => m.id === uid);
      try {
        await sendVRChat(roomCode, me?.name || 'DJ', text);
      } catch {
        // ignore
      }
    },
    [roomCode, uid, members]
  );

  const chat = useMemo(() => {
    const raw = roomData?.chat || {};
    return Object.entries(raw)
      .map(([id, m]) => ({ id, ...m }))
      .sort((a, b) => (a.t || 0) - (b.t || 0))
      .slice(-40);
  }, [roomData?.chat]);

  return {
    available: vrOnlineAvailable,
    roomCode,
    uid,
    members,
    isHost,
    isPlaying,
    roomWinTarget,
    gameAudioMode: rawGame?.audioMode || 'remote',
    gameState,
    playbackCmd: roomData?.playbackCmd || null,
    rtcLive: Boolean(roomData?.rtc?.live?.active),
    chat,
    busy,
    error,
    createRoom,
    joinRoom,
    setWinTarget,
    startOnlineMatch,
    dispatchOnline,
    sendPlaybackCmd,
    postChat,
    leaveRoom,
  };
}
