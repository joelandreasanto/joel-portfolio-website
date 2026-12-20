/* ============================================================================
   TOURIST TRAP — PRESENCE (Section 9: onDisconnect presence)
   Each open tab registers one connection under presence/{uid}/{id}. The
   server removes it by itself when the tab closes, crashes or loses the
   network (onDisconnect), and stamps members/{uid}/lastSeen at that moment.
   Tabs also report whether they are in the foreground, so the table host
   role goes to a browser that is not being throttled in the background.
   On reconnect the entry is written again, which is what makes a dropped
   connection or a refresh seamless.
   ============================================================================ */

import { roomRef } from './roomApi.js';

const isVisible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden';

/**
 * @param {object} client from getOnlineClient()
 * @param {string} code room code
 * @param {(connected: boolean) => void} onConnection called when the link to the server drops or returns
 * @returns {{ stop: () => Promise<void> }}
 */
export function joinPresence(client, code, onConnection) {
  const { fb, db, uid } = client;
  const connRef = fb.push(roomRef(client, code, `presence/${uid}`));
  const lastSeenRef = roomRef(client, code, `members/${uid}/lastSeen`);
  let stopped = false;
  let connected = false;

  const write = () => fb.set(connRef, { at: fb.serverTimestamp(), visible: isVisible() }).catch(() => {});

  const offConnected = fb.onValue(fb.ref(db, '.info/connected'), (snap) => {
    if (stopped) return;
    connected = snap.val() === true;
    onConnection?.(connected);
    if (!connected) return;
    // Arm the server-side cleanup first, then announce this tab.
    fb.onDisconnect(connRef)
      .remove()
      .then(() => fb.onDisconnect(lastSeenRef).set(fb.serverTimestamp()))
      .then(write)
      .catch(() => {});
  });

  const onVisibility = () => {
    if (!stopped && connected) fb.update(connRef, { visible: isVisible() }).catch(() => {});
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);

  return {
    async stop() {
      if (stopped) return;
      stopped = true;
      offConnected();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
      await Promise.all([fb.onDisconnect(connRef).cancel(), fb.onDisconnect(lastSeenRef).cancel()]).catch(() => {});
      await fb.remove(connRef).catch(() => {});
      await fb.set(lastSeenRef, fb.serverTimestamp()).catch(() => {});
    },
  };
}
