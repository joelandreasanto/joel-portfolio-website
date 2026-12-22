/* ============================================================================
   COBBLECREST — ONLINE ROOM REACT HOOK
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import {
  createTownRoom,
  joinTownRoom,
  leaveTownRoom,
  publishArrowShot,
  publishDoorToggle,
  publishPlayerPose,
  subscribeTownRoom,
  townOnlineAvailable,
  updateTownRoomMeta,
} from '../net/townRoomApi.js';

export function useTownOnline() {
  const [roomCode, setRoomCode] = useState('');
  const [uid, setUid] = useState('');
  const [roomData, setRoomData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!roomCode) return undefined;
    let active = true;
    let unsub = null;
    subscribeTownRoom(roomCode, (data) => {
      if (active) setRoomData(data);
    })
      .then((fn) => {
        if (!active) fn();
        else unsub = fn;
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Room sync failed.');
      });
    return () => {
      active = false;
      unsub?.();
    };
  }, [roomCode]);

  const createRoom = useCallback(async ({ hostName, modeId, playRadius }) => {
    setBusy(true);
    setError('');
    try {
      const res = await createTownRoom({ hostName, modeId, playRadius });
      setUid(res.uid);
      setRoomCode(res.code);
      return res;
    } catch (err) {
      setError(err?.message || 'Could not create online room.');
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  const joinRoom = useCallback(async ({ code, playerName }) => {
    setBusy(true);
    setError('');
    try {
      const res = await joinTownRoom({ code, playerName });
      setUid(res.uid);
      setRoomCode(res.code);
      return res;
    } catch (err) {
      setError(err?.message || 'Could not join online room.');
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  const leaveRoom = useCallback(async () => {
    const c = roomCode;
    const u = uid;
    setRoomCode('');
    setRoomData(null);
    await leaveTownRoom(c, u);
  }, [roomCode, uid]);

  const sendPose = useCallback(
    (pose) => {
      if (roomCode && uid) publishPlayerPose(roomCode, uid, pose);
    },
    [roomCode, uid]
  );

  const sendDoor = useCallback(
    (doorId, isOpen) => {
      if (roomCode) publishDoorToggle(roomCode, doorId, isOpen);
    },
    [roomCode]
  );

  const sendArrow = useCallback(
    (arrowData) => {
      if (roomCode && uid) publishArrowShot(roomCode, uid, arrowData);
    },
    [roomCode, uid]
  );

  const updateMeta = useCallback(
    (patch) => {
      if (roomCode) updateTownRoomMeta(roomCode, patch);
    },
    [roomCode]
  );

  return {
    available: townOnlineAvailable,
    roomCode,
    uid,
    roomData,
    isHost: Boolean(uid && roomData?.meta?.hostUid === uid),
    busy,
    error,
    createRoom,
    joinRoom,
    leaveRoom,
    sendPose,
    sendDoor,
    sendArrow,
    updateMeta,
  };
}
