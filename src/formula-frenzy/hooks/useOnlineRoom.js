import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PACE } from '../config/pacing.js';
import { createGame } from '../engine/createGame.js';
import { gameReducer } from '../engine/reducer.js';
import { chooseBotAction } from '../ai/botBrain.js';
import { soundEngine } from '../audio/soundEngine.js';
import {
  addFFRoomBot,
  appendFFRoomAction,
  createFFRoom,
  joinFFRoom,
  removeFFRoomBot,
  startFFRoomMatch,
  subscribeFFRoom,
  updateFFMemberSeat,
  updateFFRoomSettings,
} from '../net/roomApi.js';

const RAIN_MAX_WALL_MS = 115 * 1000;
const DRYING_MAX_WALL_MS = 35 * 1000;

/**
 * Online room hook: manages Firebase waiting room + deterministic action-log
 * replay of a live Formula Frenzy match across multiple browsers.
 */
export function useOnlineRoom() {
  const [roomCode, setRoomCode] = useState(null);
  const [uid, setUid] = useState(null);
  const [roomData, setRoomData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [isRollingAnim, setIsRollingAnim] = useState(false);
  const [seenMoveSeq, setSeenMoveSeq] = useState(0);
  const [activeAnim, setActiveAnim] = useState(null);
  const singleStepSeqRef = useRef(0);

  useEffect(() => {
    if (!roomCode) return undefined;
    let active = true;
    let unsub = null;

    subscribeFFRoom(
      roomCode,
      (data, myUid) => {
        if (!active) return;
        setUid(myUid);
        setRoomData(data);
      },
      (err) => {
        if (!active) return;
        setError(err?.message || 'Lost connection to room.');
      }
    )
      .then((res) => {
        if (!active) {
          res.unsub();
          return;
        }
        unsub = res.unsub;
        setUid(res.uid);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Could not connect to online room.');
      });

    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, [roomCode]);

  const isOwner = Boolean(uid && roomData?.meta?.ownerUid === uid);

  const gameState = useMemo(() => {
    if (!roomData || roomData.meta?.status !== 'playing' || !roomData.game) return null;
    let st = createGame({
      seats: roomData.game.seats,
      settings: roomData.game.settings,
      seed: roomData.game.seed,
    });
    const entries = Object.entries(roomData.log || {}).sort(([a], [b]) => (a < b ? -1 : 1));
    for (const [, entry] of entries) {
      if (!entry?.a) continue;
      try {
        const action = JSON.parse(entry.a);
        st = gameReducer(st, action);
      } catch {
        // ignore malformed entry
      }
    }
    return { ...st, isTableHost: isOwner };
  }, [roomData, isOwner]);

  // Zero-backward-bump animation on multi-step moves
  const move = gameState?.lastMove;
  if (move && move.seq > seenMoveSeq) {
    setSeenMoveSeq(move.seq);
    const steps = move.path || [move.to];
    if (steps.length > 1 && !move.isJump) {
      setActiveAnim({ seq: move.seq, playerId: move.playerId, path: [move.from, ...steps], cursor: 0 });
    } else {
      setActiveAnim(null);
    }
  }

  useEffect(() => {
    if (!move || move.seq <= singleStepSeqRef.current) return;
    singleStepSeqRef.current = move.seq;
    if ((move.path || [move.to]).length === 1) {
      soundEngine.playCarStep();
    }
  }, [move]);

  useEffect(() => {
    if (!activeAnim) return undefined;
    const isLast = activeAnim.cursor >= activeAnim.path.length - 1;
    if (isLast) {
      const doneId = setTimeout(() => setActiveAnim(null), 60);
      return () => clearTimeout(doneId);
    }
    const id = setTimeout(() => {
      soundEngine.playCarStep();
      setActiveAnim((cur) => (cur ? { ...cur, cursor: cur.cursor + 1 } : null));
    }, activeAnim.cursor === 0 ? 140 : PACE.hopMs);
    return () => clearTimeout(id);
  }, [activeAnim]);

  const isMovingAnim = Boolean(activeAnim);

  const animPositions = useMemo(() => {
    const map = Object.fromEntries((gameState?.players || []).map((p) => [p.id, p.position]));
    if (activeAnim) {
      map[activeAnim.playerId] = activeAnim.path[Math.min(activeAnim.cursor, activeAnim.path.length - 1)];
    }
    return map;
  }, [gameState?.players, activeAnim]);

  const dispatchOnline = useCallback(
    (action) => {
      if (!roomCode || !uid) return;
      if (action.type === 'ROLL_DICE') {
        if (isRollingAnim || isMovingAnim) return;
        soundEngine.playDiceRoll();
        setIsRollingAnim(true);
        setTimeout(() => {
          setIsRollingAnim(false);
          appendFFRoomAction(roomCode, uid, action).catch((e) => setError(e.message));
        }, PACE.diceSettleMs);
        return;
      }
      if (action.type === 'BUY_PROPERTY') soundEngine.playAcquire();
      if (action.type === 'PLACE_BID') soundEngine.playBid();
      if (action.type === 'RESOLVE_AUCTION') soundEngine.playAuctionSold();
      if (action.type === 'ACKNOWLEDGE_CARD') soundEngine.playCard();
      appendFFRoomAction(roomCode, uid, action).catch((e) => setError(e.message));
    },
    [roomCode, uid, isRollingAnim, isMovingAnim]
  );

  // Table host enforces 2-min wall-clock rain cap
  useEffect(() => {
    if (!isOwner || !gameState || gameState.phase !== 'playing' || !gameState.settings.weather) return undefined;
    if (gameState.weather.stage === 'rain') {
      const id = setTimeout(() => dispatchOnline({ type: 'CLEAR_RAIN_TIMEOUT' }), RAIN_MAX_WALL_MS);
      return () => clearTimeout(id);
    }
    if (gameState.weather.stage === 'drying') {
      const id = setTimeout(() => dispatchOnline({ type: 'CLEAR_RAIN_TIMEOUT' }), DRYING_MAX_WALL_MS);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [isOwner, gameState, dispatchOnline]);

  // Only the room owner runs AI bot turns in online rooms
  useEffect(() => {
    if (!isOwner || !gameState || gameState.phase !== 'playing' || isRollingAnim || isMovingAnim) return undefined;
    const nextAction = chooseBotAction(gameState);
    if (!nextAction) return undefined;

    const speed = gameState.settings.botSpeed || 'relaxed';
    const isCardAck = nextAction.type === 'ACKNOWLEDGE_CARD';
    const isAuctionBid = nextAction.type === 'PLACE_BID';
    const delay = isCardAck
      ? PACE.cardRead[speed]
      : isAuctionBid
        ? 950 + (gameState.seq % 4) * 320
        : PACE.botDelay[speed];
    const id = setTimeout(() => {
      dispatchOnline(nextAction);
    }, delay);
    return () => clearTimeout(id);
  }, [isOwner, gameState, isRollingAnim, isMovingAnim, dispatchOnline]);

  const createRoom = async (opts) => {
    setBusy(true);
    setError('');
    try {
      const res = await createFFRoom(opts);
      setUid(res.uid);
      setRoomCode(res.code);
    } catch (err) {
      setError(err?.message || 'Could not create room.');
    } finally {
      setBusy(false);
    }
  };

  const joinRoom = async (opts) => {
    setBusy(true);
    setError('');
    try {
      const res = await joinFFRoom(opts);
      setUid(res.uid);
      setRoomCode(res.code);
    } catch (err) {
      setError(err?.message || 'Could not join room.');
    } finally {
      setBusy(false);
    }
  };

  const leaveRoom = () => {
    setRoomCode(null);
    setRoomData(null);
    setError('');
  };

  return {
    roomCode,
    uid,
    isOwner,
    roomData,
    gameState,
    error,
    busy,
    isRollingAnim,
    isMovingAnim,
    animPositions,
    createRoom,
    joinRoom,
    leaveRoom,
    dispatchOnline,
    updateSeat: (patch) => roomCode && uid && updateFFMemberSeat(roomCode, uid, patch),
    updateSettings: (s) => roomCode && isOwner && updateFFRoomSettings(roomCode, s),
    addBot: (k, b) => roomCode && isOwner && addFFRoomBot(roomCode, k, b),
    removeBot: (k) => roomCode && isOwner && removeFFRoomBot(roomCode, k),
    startMatch: () => roomCode && isOwner && roomData && startFFRoomMatch(roomCode, roomData),
  };
}
