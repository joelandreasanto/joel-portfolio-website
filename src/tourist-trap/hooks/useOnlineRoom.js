/* ============================================================================
   TOURIST TRAP — ONLINE ROOM HOOK (Section 9, Phase 3)
   Everything one browser does in a private room: connect and sign in,
   take or reclaim a seat, follow the room (owner, settings, members, bots,
   presence), run the waiting room, start the trip, and keep the game in
   sync through the shared log (net/tableSync.js).

   Roles, worked out by every browser from the same data:
   • Room owner: the creator. Edits settings and bot seats, starts and can
     end the trip, sets the bot pace. If they stay offline, the next
     traveler takes the role over.
   • Table host: the owner's tab while it is in the foreground, otherwise
     the first seated traveler with a visible tab. It adds the bots' moves,
     the world-clock ticks and the snapshots to the log, and runs the
     autopilot for travelers who dropped out.
   Each traveler can only move their own seat.
   ============================================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS } from '../config/rules.js';
import { chooseAutopilotAction, chooseBotAction } from '../ai/botBrain.js';
import { createGame } from '../engine/createGame.js';
import { OnlineError, getOnlineClient, toOnlineError } from '../net/firebaseClient.js';
import { joinPresence } from '../net/presence.js';
import { AUCTION_TICK_MS, AWAY_GRACE_MS, OWNER_CLAIM_MS, TABLE_TICK_MS } from '../net/protocol.js';
import * as api from '../net/roomApi.js';
import { inviteUrl } from '../net/roomCodes.js';
import { forgetRoom, rememberRoom } from '../net/roomMemory.js';
import { botsList, buildSeats, membersList, pickTableHost, presenceByUid, sanitizeSettings } from '../net/roomModel.js';
import { createTableSync } from '../net/tableSync.js';
import { botActionDelay, createPacingMemory } from './botPacing.js';

const AWAY_CHECK_MS = 5000;
const BOT_RETRY_MS = 1500;
const NO_SEATS = {};
const DEAD_ENDS = new Set(['not-found', 'departed', 'full', 'version', 'removed', 'closed']);

/**
 * @param {object} opts
 * @param {string} opts.code          room code from the address bar
 * @param {object} opts.wish          preferred { name, token, color } for a new seat
 * @param {boolean} opts.autoJoin     take a seat straight away (the lobby already asked for a name)
 * @param {(identity: object) => void} opts.onIdentity  remembers the seat identity for next time
 * @param {() => void} opts.onLeave   back to the local lobby
 */
export function useOnlineRoom({ code, wish, autoJoin, onIdentity, onLeave }) {
  const [client, setClient] = useState(null);
  const [stage, setStage] = useState('connecting'); // connecting | seat | joining | room | error
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null); // a refused waiting-room action, shown inline
  const [meta, setMeta] = useState(undefined); // undefined while loading, null when the room is gone
  const [membersRaw, setMembersRaw] = useState(null);
  const [botsRaw, setBotsRaw] = useState(null);
  const [presenceRaw, setPresenceRaw] = useState(null);
  const [gameInfo, setGameInfo] = useState(null);
  const [serverOffset, setServerOffset] = useState(0);
  const [connected, setConnected] = useState(true);
  const [view, setView] = useState(null); // { game, n } from the table sync
  const [trouble, setTrouble] = useState(null); // 'desync' or a message when the table cannot follow
  const [localError, setLocalError] = useState(null);
  const [starting, setStarting] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [botRetry, setBotRetry] = useState(0);

  const syncRef = useRef(null);
  const presenceRef = useRef(null);
  const leavingRef = useRef(false);
  const tickBusy = useRef(false);
  const retryTimer = useRef(null);
  const pacing = useRef(createPacingMemory());
  const mountArgs = useRef({ wish, autoJoin });
  const callbacks = useRef({ onIdentity, onLeave });
  useEffect(() => {
    callbacks.current = { onIdentity, onLeave };
  });

  const fail = useCallback((err) => {
    if (leavingRef.current) return;
    setError(toOnlineError(err));
    setStage('error');
  }, []);

  /* ── connect, look the room up, take or reclaim a seat ────────────────── */

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const c = await getOnlineClient();
        if (cancelled) return;
        setClient(c);
        const info = await api.inspectRoom(c, code);
        if (cancelled) return;
        if (info.member) {
          rememberRoom(code);
          setStage('room');
          return;
        }
        if (info.meta.status !== 'lobby') throw new OnlineError('departed', 'This trip has already departed. Ask the host to open a new room.');
        const { wish: w, autoJoin: auto } = mountArgs.current;
        if (!auto || !w?.name) {
          setStage('seat');
          return;
        }
        setStage('joining');
        const identity = await api.takeSeat(c, code, w);
        if (cancelled) return;
        callbacks.current.onIdentity?.(identity);
        rememberRoom(code);
        setStage('room');
      } catch (err) {
        if (cancelled) return;
        if (err?.code === 'not-found' || err?.code === 'departed') forgetRoom(code);
        fail(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, fail]);

  const join = useCallback(
    async (identity) => {
      if (!client) return;
      setStage('joining');
      try {
        const fixed = await api.takeSeat(client, code, identity);
        callbacks.current.onIdentity?.(fixed);
        rememberRoom(code);
        setStage('room');
      } catch (err) {
        if (err?.code === 'departed') forgetRoom(code);
        fail(err);
      }
    },
    [client, code, fail],
  );

  /* ── follow the room ──────────────────────────────────────────────────── */

  useEffect(() => {
    if (stage !== 'room' || !client) return undefined;
    const { fb } = client;
    const removed = () => fail(new OnlineError('removed', 'You’re no longer seated in this room.'));
    const watch = (sub, set, onDenied = fail) =>
      fb.onValue(
        api.roomRef(client, code, sub),
        (snap) => set(snap.val()),
        (err) => onDenied(err),
      );
    const offs = [
      watch('meta', setMeta),
      watch('members', setMembersRaw, removed),
      watch('bots', setBotsRaw, removed),
      watch('presence', setPresenceRaw, removed),
      watch('game', setGameInfo, removed),
      fb.onValue(fb.ref(client.db, '.info/serverTimeOffset'), (snap) => setServerOffset(Number(snap.val()) || 0)),
    ];
    const presence = joinPresence(client, code, setConnected);
    presenceRef.current = presence;
    return () => {
      offs.forEach((off) => off());
      presence.stop();
      if (presenceRef.current === presence) presenceRef.current = null;
    };
  }, [stage, client, code, fail]);

  // The owner closed the room, or this seat was freed by the owner.
  useEffect(() => {
    if (stage !== 'room' || !client) return;
    if (meta === null) fail(new OnlineError('closed', 'The host closed this room.'));
    else if (membersRaw && !membersRaw[client.uid]) fail(new OnlineError('removed', 'You’re no longer seated in this room.'));
  }, [stage, client, meta, membersRaw, fail]);

  /* ── the trip: snapshot + log replay ──────────────────────────────────── */

  const gameId = meta?.status === 'playing' && gameInfo?.id ? gameInfo.id : null;
  useEffect(() => {
    if (!client || !gameId) return undefined;
    const sync = createTableSync({
      client,
      code,
      onChange: setView,
      onTrouble: (kind, err) => setTrouble(kind === 'desync' ? 'desync' : err?.message || 'The connection to the table was lost.'),
    });
    syncRef.current = sync;
    sync.start().catch((err) => setTrouble(toOnlineError(err).message));
    return () => {
      sync.stop();
      if (syncRef.current === sync) syncRef.current = null;
      setView(null);
      setTrouble(null);
    };
  }, [client, code, gameId]);

  /* ── derived room state ───────────────────────────────────────────────── */

  const me = client?.uid ?? null;
  const members = useMemo(() => membersList(membersRaw), [membersRaw]);
  const bots = useMemo(() => botsList(botsRaw), [botsRaw]);
  const presence = useMemo(() => presenceByUid(presenceRaw), [presenceRaw]);
  const settings = useMemo(() => sanitizeSettings(meta?.settings), [meta?.settings]);
  const ownerUid = meta?.ownerUid ?? null;
  const isOwner = Boolean(me) && ownerUid === me;
  const status = meta?.status ?? null;
  const botSpeed = meta?.botSpeed === 'fast' ? 'fast' : 'relaxed';
  const game = view?.game ?? null;
  const n = view?.n ?? 0;
  const seatUids = gameInfo?.seats ?? NO_SEATS;
  const localPlayerId = useMemo(() => Object.keys(seatUids).find((id) => seatUids[id] === me) ?? null, [seatUids, me]);
  const players = game?.players;
  const order = useMemo(() => (players ? players.map((p) => seatUids[p.id]).filter(Boolean) : members.map((m) => m.uid)), [players, seatUids, members]);
  const tableHost = pickTableHost({ ownerUid, order, presence });
  const isTableHost = Boolean(me) && tableHost === me;
  const anyVisible = Object.values(presence).some((p) => p.visible);
  const playing = game?.status === 'playing';

  // Re-evaluate "away" every few seconds while anyone is offline.
  const someoneOffline = members.some((m) => !presence[m.uid]?.online);
  useEffect(() => {
    if (!someoneOffline) return undefined;
    const id = setInterval(() => setNow(Date.now()), AWAY_CHECK_MS);
    return () => clearInterval(id);
  }, [someoneOffline]);

  /** How long a member has been offline (0 while connected), from the server's lastSeen stamp. */
  const awayFor = useCallback(
    (uid) => {
      if (presence[uid]?.online) return 0;
      const m = members.find((x) => x.uid === uid);
      const since = m?.lastSeen ?? m?.joinedAt;
      return typeof since === 'number' ? Math.max(0, now - (since - serverOffset)) : 0;
    },
    [presence, members, now, serverOffset],
  );

  const seatStatus = useMemo(() => {
    const out = {};
    if (!players) return out;
    for (const p of players) {
      const uid = seatUids[p.id];
      if (!uid) continue;
      const online = Boolean(presence[uid]?.online);
      out[p.id] = { uid, online, autopilot: !online && !p.bankrupt && awayFor(uid) >= AWAY_GRACE_MS, owner: uid === ownerUid, host: uid === tableHost };
    }
    return out;
  }, [players, seatUids, presence, awayFor, ownerUid, tableHost]);
  // A string key keeps the list's identity stable between renders that do not change it.
  const autopilotKey = Object.keys(seatStatus)
    .filter((id) => seatStatus[id].autopilot)
    .join(',');
  const autopilotIds = useMemo(() => (autopilotKey ? autopilotKey.split(',') : []), [autopilotKey]);

  /* ── owner hand-over ──────────────────────────────────────────────────── */

  useEffect(() => {
    if (stage !== 'room' || !client || !ownerUid || isOwner || presence[ownerUid]?.online) return;
    const ownerStillSeated = members.some((m) => m.uid === ownerUid);
    if (ownerStillSeated && awayFor(ownerUid) < OWNER_CLAIM_MS) return;
    const heir = order.find((uid) => uid !== ownerUid && presence[uid]?.online);
    if (heir === client.uid) api.claimOwnership(client, code).catch(() => {});
  }, [stage, client, code, ownerUid, isOwner, presence, members, order, awayFor]);

  /* ── table host duties: clock, bots + autopilot, snapshots ────────────── */

  const auctionOn = Boolean(game?.auction);
  useEffect(() => {
    if (!isTableHost || !playing || !anyVisible) return undefined;
    const ms = auctionOn ? AUCTION_TICK_MS : TABLE_TICK_MS;
    const id = setInterval(() => {
      const sync = syncRef.current;
      if (!sync || tickBusy.current) return;
      tickBusy.current = true;
      sync.submit({ type: 'TICK', ms }, { strict: true }).finally(() => {
        tickBusy.current = false;
      });
    }, ms);
    return () => clearInterval(id);
  }, [isTableHost, playing, auctionOn, anyVisible]);

  const seq = game?.seq ?? -1;
  useEffect(() => {
    if (!isTableHost || !playing) return undefined;
    const g = syncRef.current?.game;
    if (!g) return undefined;
    const pick = (state) => chooseBotAction(state) ?? autopilotIds.map((id) => chooseAutopilotAction(state, id)).find(Boolean) ?? null;
    const action = pick(g);
    if (!action) return undefined;
    const wait = botActionDelay(g, action, botSpeed, pacing.current);
    const id = setTimeout(async () => {
      const sync = syncRef.current;
      const live = sync?.game;
      if (!live || live.seq !== g.seq) return;
      const next = pick(live);
      if (!next) return;
      const res = await sync.submit(next, { strict: true });
      if (!res.ok) {
        clearTimeout(retryTimer.current);
        retryTimer.current = setTimeout(() => setBotRetry((r) => r + 1), BOT_RETRY_MS);
      }
    }, wait);
    return () => clearTimeout(id);
    // Keyed on seq (not the whole state) so clock ticks never reset the bot timer.
  }, [isTableHost, playing, seq, botSpeed, autopilotIds, botRetry]);

  useEffect(() => () => clearTimeout(retryTimer.current), []);

  const over = game?.status === 'over';
  useEffect(() => {
    if (isTableHost && n > 0) syncRef.current?.maybeSnapshot({ force: over });
  }, [isTableHost, n, over]);

  /* ── the player's own moves ───────────────────────────────────────────── */

  const dispatch = useCallback(
    async (action) => {
      const sync = syncRef.current;
      if (!sync || !sync.game || action.type === 'TICK') return;
      const refuse = (message) => setLocalError({ message, action: action.type, at: Date.now(), seq: sync.game.seq });
      if (action.type === 'END_TRIP') {
        if (!isOwner) return refuse('Only the room host can end the trip for everyone.');
      } else if (!localPlayerId || action.by !== localPlayerId) {
        return refuse('You can only move your own traveler.');
      }
      const res = await sync.submit(action);
      if (!res.ok && res.error) setLocalError({ message: res.error.message, action: action.type, at: Date.now(), seq: syncRef.current?.game?.seq ?? -1 });
    },
    [isOwner, localPlayerId],
  );

  // Rule messages are local to this browser and clear with the next accepted move.
  const viewGame = useMemo(() => (game && localError && localError.seq === game.seq ? { ...game, lastError: localError } : game), [game, localError]);

  /* ── waiting room ─────────────────────────────────────────────────────── */

  const attempt = useCallback(
    async (fn) => {
      try {
        setNotice(null);
        await fn();
      } catch (err) {
        setNotice(toOnlineError(err).message);
      }
    },
    [],
  );

  const seats = members.length + bots.length;
  const startProblem =
    seats < MIN_PLAYERS ? `A trip needs at least ${MIN_PLAYERS} travelers: add a bot or wait for a friend.` : seats > MAX_PLAYERS ? `A trip takes at most ${MAX_PLAYERS} travelers.` : null;

  const lobby = useMemo(
    () => ({
      setIdentity: (patch) =>
        attempt(async () => {
          await api.updateMyIdentity(client, code, patch);
          const mine = members.find((m) => m.uid === client.uid);
          if (mine) callbacks.current.onIdentity?.({ name: mine.name, token: mine.token, color: mine.color, ...patch });
        }),
      setSettings: (next) => attempt(() => api.updateSettings(client, code, next)),
      addBot: () => attempt(() => api.addBot(client, code, members, bots)),
      removeBot: (key) => attempt(() => api.removeBot(client, code, key)),
      removeMember: (uid) => attempt(() => api.removeMember(client, code, uid)),
      start: () =>
        attempt(async () => {
          if (startProblem) throw new OnlineError('seats', startProblem);
          setStarting(true);
          try {
            const { seats: tableSeats, uids } = buildSeats(members, bots);
            await api.startTrip(client, code, createGame(settings, tableSeats), uids);
          } finally {
            setStarting(false);
          }
        }),
    }),
    [attempt, client, code, members, bots, settings, startProblem],
  );

  const setRoomBotSpeed = useCallback((speed) => attempt(() => api.setBotSpeed(client, code, speed)), [attempt, client, code]);

  /* ── leaving ──────────────────────────────────────────────────────────── */

  const leave = useCallback(async () => {
    leavingRef.current = true;
    try {
      await presenceRef.current?.stop();
      if (client && stage === 'room' && status === 'lobby') await api.leaveWaitingRoom(client, code, { isOwner, members });
    } catch {
      /* leaving never blocks: the server cleans up presence on its own */
    }
    // Keep "Rejoin" on offer for a seat in a running trip; drop it once the
    // room is a dead end or was left on purpose before departure.
    if (stage === 'room' && status === 'playing' && localPlayerId && game?.status !== 'over') rememberRoom(code);
    else if (stage === 'room' || DEAD_ENDS.has(error?.code)) forgetRoom(code);
    callbacks.current.onLeave?.();
  }, [client, stage, status, code, isOwner, members, localPlayerId, game?.status, error?.code]);

  const decoratedMembers = useMemo(
    () =>
      members.map((m) => ({
        ...m,
        online: Boolean(presence[m.uid]?.online),
        isOwner: m.uid === ownerUid,
        isMe: m.uid === me,
      })),
    [members, presence, ownerUid, me],
  );

  return {
    stage,
    error,
    notice,
    code,
    invite: inviteUrl(code),
    me,
    connected,
    trouble,
    join,
    leave,
    room: {
      status,
      settings,
      botSpeed,
      ownerUid,
      isOwner,
      members: decoratedMembers,
      bots,
      tableHost,
      isTableHost,
      startProblem,
      starting,
    },
    lobby,
    setBotSpeed: setRoomBotSpeed,
    game: viewGame,
    localPlayerId,
    seatStatus,
    dispatch,
  };
}
