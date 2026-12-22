/* ============================================================================
   MOUNTAIN MADNESS — FIREBASE ONLINE ROOM HOOK
   Subscribes to `mm_rooms/{CODE}` and deterministically replays actions
   through `mountainReducer`.
   ============================================================================ */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CLIMBER_ROSTER } from '../data/mountainConfig.js';
import { createMountainGame, mountainReducer } from '../engine/mountainEngine.js';
import {
  createMMRoom,
  joinMMRoom,
  mmOnlineAvailable,
  sendMMChat,
  setMMRoomCodeInUrl,
  startMMOnlineGame,
  submitMMAction,
  subscribeMMRoom,
} from '../net/mountainRoomApi.js';

export function useMountainOnline() {
  const [roomCode, setRoomCode] = useState('');
  const [uid, setUid] = useState('');
  const [roomData, setRoomData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!roomCode) return undefined;
    let active = true;
    let unsub = null;

    subscribeMMRoom(
      roomCode,
      (val, myUid) => {
        if (!active) return;
        setUid(myUid);
        setRoomData(val);
      },
      (err) => {
        if (!active) return;
        setError(err?.message || 'Lost connection to Mountain Madness room.');
      }
    )
      .then((cleanup) => {
        if (active) unsub = cleanup;
        else cleanup();
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Could not connect to room.');
      });

    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, [roomCode]);

  const membersList = useMemo(() => {
    const raw = roomData?.members || {};
    return Object.entries(raw)
      .map(([id, m]) => ({ id, ...m }))
      .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  }, [roomData]);

  const isHost = Boolean(roomData?.meta?.ownerUid && roomData.meta.ownerUid === uid);
  const isPlaying = roomData?.meta?.status === 'playing' && Boolean(roomData?.game);

  const gameState = useMemo(() => {
    const g = roomData?.game;
    if (!g || !g.seats) return null;
    const players = g.seats.map((s, idx) => ({
      id: s.id,
      name: s.name,
      isBot: Boolean(s.isBot),
      avatar: CLIMBER_ROSTER.find((a) => a.id === s.avatarId) || CLIMBER_ROSTER[idx % CLIMBER_ROSTER.length],
    }));
    let st = createMountainGame({ seed: g.seed, players });
    const logObj = roomData?.log || {};
    const keys = Object.keys(logObj).sort();
    for (const k of keys) {
      const entry = logObj[k];
      if (!entry?.a) continue;
      try {
        const act = JSON.parse(entry.a);
        st = mountainReducer(st, act);
      } catch {
        // ignore malformed log entry
      }
    }
    return st;
  }, [roomData]);

  const chat = useMemo(() => {
    const raw = roomData?.chat || {};
    return Object.entries(raw)
      .map(([id, msg]) => ({ id, ...msg }))
      .sort((a, b) => (a.t || 0) - (b.t || 0))
      .slice(-50);
  }, [roomData]);

  const createRoom = useCallback(async ({ playerName }) => {
    setBusy(true);
    setError('');
    try {
      const res = await createMMRoom({ playerName });
      setUid(res.uid);
      setRoomCode(res.code);
      setMMRoomCodeInUrl(res.code);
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
      const res = await joinMMRoom({ code, playerName });
      setUid(res.uid);
      setRoomCode(res.code);
      setMMRoomCodeInUrl(res.code);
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
    setMMRoomCodeInUrl('');
  }, []);

  const startOnlineMatch = useCallback(
    async (botFillCount = 0) => {
      if (!roomCode || !isHost) return;
      const seats = membersList.map((m, idx) => ({
        id: m.id,
        name: m.name,
        isBot: false,
        avatarId: m.avatarId || CLIMBER_ROSTER[idx % CLIMBER_ROSTER.length].id,
      }));
      const totalBots = Math.min(4 - seats.length, Math.max(seats.length < 2 ? 1 : 0, botFillCount));
      for (let b = 0; b < totalBots; b += 1) {
        const av = CLIMBER_ROSTER[(seats.length) % CLIMBER_ROSTER.length];
        seats.push({
          id: `bot_${b}`,
          name: av.name,
          isBot: true,
          avatarId: av.id,
        });
      }
      try {
        await startMMOnlineGame(roomCode, {
          seats,
          seed: Math.floor(Math.random() * 900000) + 100000,
        });
      } catch (err) {
        setError(err?.message || 'Could not start online match.');
      }
    },
    [roomCode, isHost, membersList]
  );

  const dispatchOnline = useCallback(
    async (action) => {
      if (!roomCode || !gameState) return;
      try {
        await submitMMAction(roomCode, gameState.seq, action);
      } catch (err) {
        setError(err?.message || 'Could not send move.');
      }
    },
    [roomCode, gameState]
  );

  const postChat = useCallback(
    async (text) => {
      if (!roomCode) return;
      const me = membersList.find((m) => m.id === uid);
      try {
        await sendMMChat(roomCode, me?.name || 'Climber', text);
      } catch {
        // non-fatal
      }
    },
    [roomCode, membersList, uid]
  );

  return {
    available: mmOnlineAvailable,
    roomCode,
    uid,
    isHost,
    isPlaying,
    membersList,
    gameState,
    chat,
    busy,
    error,
    clearError: () => setError(''),
    createRoom,
    joinRoom,
    leaveRoom,
    startOnlineMatch,
    dispatchOnline,
    postChat,
  };
}
