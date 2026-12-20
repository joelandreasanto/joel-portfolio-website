/* ============================================================================
   TOURIST TRAP — TABLE SYNC (Section 9: live state sync)
   Keeps one browser's copy of a room's game identical to everyone else's:
   load the latest snapshot, replay the log after it through the reducer,
   then follow new entries as they arrive. Moves are checked against the
   current state and appended to the next free log slot; if another move got
   there first, the move is checked again on top of it and retried. Each
   entry's checksum is compared after replay, and any drift reloads the
   snapshot. The table host also writes snapshots and prunes the log behind
   them, so a refresh or late rejoin only replays a short tail.
   ============================================================================ */

import { gameReducer } from '../engine/reducer.js';
import { OnlineError, toOnlineError } from './firebaseClient.js';
import {
  APPEND_RETRIES,
  CATCH_UP_TIMEOUT_MS,
  SNAPSHOT_EVERY,
  SNAPSHOT_MIN_GAP_MS,
  decodeAction,
  decodeState,
  encodeAction,
  encodeState,
  entryIndex,
  entryKey,
  stateChecksum,
} from './protocol.js';
import { roomRef } from './roomApi.js';

const DESYNC_WINDOW_MS = 60000;
const DESYNC_LIMIT = 3;

/**
 * @param {object} opts
 * @param {object} opts.client  from getOnlineClient()
 * @param {string} opts.code    room code
 * @param {(view: { game: object, n: number }) => void} opts.onChange  after every applied entry or reload
 * @param {(kind: 'desync' | 'error', err?: Error) => void} opts.onTrouble  when the table cannot follow the room
 */
export function createTableSync({ client, code, onChange, onTrouble }) {
  const { fb, uid } = client;
  const logRef = roomRef(client, code, 'log');
  const snapRef = roomRef(client, code, 'snap');

  let g = null; // the replayed game state
  let n = 0; // log entries applied so far
  let latestSnapN = 0; // index of the newest snapshot in the room
  let stopped = false;
  let failed = false;
  let offLog = null;
  let offSnap = null;
  let reloading = null;
  let chain = Promise.resolve();
  let snapBusy = false;
  let snapWrittenAt = 0;
  const buffer = new Map();
  const waiters = new Set();
  let desyncs = [];

  const emit = () => {
    if (!stopped && g) onChange?.({ game: g, n });
  };

  function settleWaiters(force = false) {
    for (const w of waiters) {
      if (force || n >= w.k) {
        clearTimeout(w.timer);
        waiters.delete(w);
        w.resolve();
      }
    }
  }

  /** Resolves once entry k is applied (or the table reloaded because it never came). */
  function waitFor(k) {
    if (n >= k || stopped) return Promise.resolve();
    return new Promise((resolve) => {
      const w = { k, resolve };
      w.timer = setTimeout(() => {
        waiters.delete(w);
        reload('catch-up').then(resolve, resolve);
      }, CATCH_UP_TIMEOUT_MS);
      waiters.add(w);
    });
  }

  /** Replays one entry; false when it does not fit this state (drift). */
  function applyEntry(entry) {
    try {
      const action = decodeAction(entry.a);
      const next = gameReducer(g, action);
      if (action.type !== 'TICK' && next.seq === g.seq) return false; // a logged move must be legal here
      if (entry.h && entry.h !== stateChecksum(next)) return false;
      g = next;
      n += 1;
      return true;
    } catch {
      return false;
    }
  }

  function drain() {
    let changed = false;
    while (buffer.has(n + 1)) {
      const entry = buffer.get(n + 1);
      buffer.delete(n + 1);
      if (!applyEntry(entry)) {
        if (changed) emit();
        reload('desync');
        return;
      }
      changed = true;
    }
    if (buffer.size && Math.min(...buffer.keys()) > n + 1) {
      // Entries before the ones we hold were pruned: we fell too far behind.
      reload('gap');
      return;
    }
    if (changed) {
      emit();
      settleWaiters();
    }
  }

  function follow() {
    offLog?.();
    buffer.clear();
    const q = fb.query(logRef, fb.orderByKey(), fb.startAfter(entryKey(n)));
    offLog = fb.onChildAdded(
      q,
      (child) => {
        const k = entryIndex(child.key);
        if (k === null || k <= n) return;
        buffer.set(k, child.val());
        drain();
      },
      (err) => fail('error', err),
    );
  }

  async function loadSnapshot() {
    const snap = await fb.get(snapRef);
    if (!snap.exists()) throw new OnlineError('no-snapshot', 'This room has no trip on the table.');
    const value = snap.val();
    return { n: Number(value.n) || 0, g: decodeState(value.s) };
  }

  function fail(kind, err) {
    if (failed || stopped) return;
    failed = true;
    offLog?.();
    offLog = null;
    settleWaiters(true);
    onTrouble?.(kind, err ? toOnlineError(err) : undefined);
  }

  /** Throws away the local copy and rebuilds it from the latest snapshot + log. */
  function reload(reason) {
    if (reloading || failed || stopped) return reloading ?? Promise.resolve();
    if (reason === 'desync') {
      const now = Date.now();
      desyncs = [...desyncs.filter((t) => now - t < DESYNC_WINDOW_MS), now];
      if (desyncs.length >= DESYNC_LIMIT) {
        fail('desync');
        return Promise.resolve();
      }
    }
    offLog?.();
    offLog = null;
    reloading = loadSnapshot()
      .then((s) => {
        if (stopped) return;
        g = s.g;
        n = s.n;
        emit();
        follow();
      })
      .catch((err) => fail('error', err))
      .finally(() => {
        reloading = null;
        settleWaiters();
      });
    return reloading;
  }

  async function attempt(action, tries, strict) {
    if (stopped || failed) return { ok: false, error: { message: 'You’re no longer connected to this table.' } };
    if (reloading) await reloading;
    const base = g;
    const at = n;
    const next = gameReducer(base, action);
    if (action.type !== 'TICK' && next.seq === base.seq) return { ok: false, error: next.lastError };
    const entry = { a: encodeAction(action), by: uid, h: stateChecksum(next), t: fb.serverTimestamp() };
    let result;
    try {
      result = await fb.runTransaction(fb.child(logRef, entryKey(at + 1)), (current) => (current === null ? entry : undefined), { applyLocally: false });
    } catch (err) {
      return { ok: false, error: { message: toOnlineError(err).message } };
    }
    await waitFor(at + 1);
    if (result.committed) return { ok: true };
    if (strict) return { ok: false, conflict: true };
    if (tries + 1 >= APPEND_RETRIES) return { ok: false, error: { message: 'The table is busy right now. Try that again.' } };
    return attempt(action, tries + 1, false);
  }

  return {
    /** Loads the snapshot, replays the log and starts following the room. */
    async start() {
      const s = await loadSnapshot();
      if (stopped) return;
      g = s.g;
      n = s.n;
      latestSnapN = s.n;
      emit();
      follow();
      offSnap = fb.onValue(fb.child(snapRef, 'n'), (snap) => {
        if (typeof snap.val() === 'number') latestSnapN = snap.val();
      });
    },

    stop() {
      stopped = true;
      offLog?.();
      offSnap?.();
      settleWaiters(true);
    },

    /**
     * Checks a move against the current state and appends it to the log.
     * Moves from one browser are sent one at a time, in order. A player's
     * move that lost its slot is re-checked and retried; with `strict` (bot
     * moves and clock ticks from the table host) it is dropped instead, and
     * the host decides again on the new state.
     * @returns {Promise<{ ok: boolean, conflict?: boolean, error?: { message: string } }>}
     */
    submit(action, { strict = false } = {}) {
      const run = chain.then(() => attempt(action, 0, strict));
      chain = run.catch(() => {});
      return run;
    },

    /**
     * Table host only: writes a fresh snapshot when enough entries piled up
     * (or right away with force, e.g. when the trip ends), then prunes the
     * log up to the previous snapshot. Readers that just loaded that one
     * still find every entry they need.
     */
    async maybeSnapshot({ force = false } = {}) {
      if (snapBusy || stopped || failed || !g) return;
      const due = force ? n > latestSnapN : n - latestSnapN >= SNAPSHOT_EVERY && Date.now() - snapWrittenAt >= SNAPSHOT_MIN_GAP_MS;
      if (!due) return;
      snapBusy = true;
      const at = n;
      const previous = latestSnapN;
      try {
        await fb.set(snapRef, { n: at, s: encodeState(g), by: uid, t: fb.serverTimestamp() });
        snapWrittenAt = Date.now();
        latestSnapN = Math.max(latestSnapN, at);
        if (previous > 0) {
          const first = await fb.get(fb.query(logRef, fb.orderByKey(), fb.limitToFirst(1)));
          let from = previous + 1;
          first.forEach((child) => {
            from = entryIndex(child.key) ?? from;
          });
          const prune = {};
          for (let k = from; k <= previous; k += 1) prune[entryKey(k)] = null;
          if (Object.keys(prune).length) await fb.update(logRef, prune);
        }
      } catch {
        /* a snapshot is an optimisation: the next one tries again */
      } finally {
        snapBusy = false;
      }
    },

    get game() {
      return g;
    },
    get index() {
      return n;
    },
  };
}
