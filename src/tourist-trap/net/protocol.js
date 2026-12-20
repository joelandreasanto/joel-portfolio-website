/* ============================================================================
   TOURIST TRAP — ONLINE TABLE PROTOCOL
   How a room keeps every screen on the same game without shipping the whole
   state around: the engine is a deterministic reducer (seeded RNG inside the
   state), so the room stores a snapshot plus an append-only log of accepted
   actions, and every browser replays that log through the same reducer.

     rooms/{CODE}/meta        owner, status (lobby | playing), settings, version
     rooms/{CODE}/members     who is in the room: name, token, color, lastSeen
     rooms/{CODE}/bots        bot seats the owner added in the waiting room
     rooms/{CODE}/presence    one entry per open tab (removed on disconnect)
     rooms/{CODE}/game        trip id + which member sits in which seat
     rooms/{CODE}/snap        { n, s }: full state (JSON) after log entry n
     rooms/{CODE}/log/eNNNN   { a, by, h }: action JSON, author, state checksum

   A log slot is claimed with a transaction that only succeeds if the slot is
   empty, so two moves can never both become entry n: the loser re-checks
   its move against the new state and tries the next slot. States and
   actions travel as JSON strings, because the database would otherwise drop
   empty arrays and nulls and reorder keys.
   ============================================================================ */

import { billsTotal } from '../engine/banking.js';
import { STATE_VERSION } from '../engine/createGame.js';

/** Bump when a change to the engine would make old logs replay differently. */
export const PROTOCOL_VERSION = 1;
/** Rooms only open for browsers running the same engine and protocol. */
export const ROOM_VERSION = `${STATE_VERSION}.${PROTOCOL_VERSION}`;

/** The table host writes a fresh snapshot after this many log entries... */
export const SNAPSHOT_EVERY = 50;
/** ...but not more often than this (clock ticks are log entries too). */
export const SNAPSHOT_MIN_GAP_MS = 20000;
/** World-clock tick written by the table host while nothing is under the hammer. */
export const TABLE_TICK_MS = 2000;
/** Tick during a live auction, so the countdown and the hammer stay sharp. */
export const AUCTION_TICK_MS = 1000;
/** A seated traveler offline this long gets the autopilot until they return. */
export const AWAY_GRACE_MS = 45000;
/** A room owner offline this long hands the owner role to the next member. */
export const OWNER_CLAIM_MS = 45000;
/** How many times a move is re-checked and retried when another move took its slot. */
export const APPEND_RETRIES = 5;
/** Longest wait for the log to catch up before the table resyncs from the snapshot. */
export const CATCH_UP_TIMEOUT_MS = 8000;
/** Hard cap on one encoded action (checked again by the security rules). */
export const MAX_ACTION_CHARS = 4000;

const ENTRY_PREFIX = 'e';
const ENTRY_DIGITS = 8;

/** Log keys sort by their index as plain strings: e00000001, e00000002, ... */
export const entryKey = (n) => `${ENTRY_PREFIX}${String(n).padStart(ENTRY_DIGITS, '0')}`;

export function entryIndex(key) {
  const n = Number(String(key).slice(ENTRY_PREFIX.length));
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function encodeAction(action) {
  const text = JSON.stringify(action);
  if (text.length > MAX_ACTION_CHARS) throw new Error('That move is too large to send');
  return text;
}

export function decodeAction(text) {
  const action = JSON.parse(text);
  if (!action || typeof action.type !== 'string') throw new Error('Unreadable log entry');
  return action;
}

export const encodeState = (g) => JSON.stringify(g);

export function decodeState(text) {
  const g = JSON.parse(text);
  if (!g || !Array.isArray(g.players) || !g.board) throw new Error('Unreadable snapshot');
  return g;
}

/** 32-bit FNV-1a over a string, as base 36. */
function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/**
 * A short fingerprint of the parts of the state every move touches. The
 * author of a log entry stores it; every replaying browser compares it, so a
 * table that drifted apart notices at once and reloads the snapshot.
 */
export function stateChecksum(g) {
  const parts = [g.seq, g.rng, g.status, g.turn.round, g.turn.current, g.turn.phase, g.world.clockMs, g.loungePool, g.pending.length, g.trades.length];
  for (const p of g.players) parts.push(p.position, billsTotal(p.wallet), p.bankrupt ? 1 : 0, p.keepCards.length, p.redFlags.length);
  return fnv1a(parts.join('|'));
}
