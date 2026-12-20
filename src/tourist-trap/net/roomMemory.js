/* ============================================================================
   TOURIST TRAP — LAST ROOM
   Remembers the room this browser last sat in, so the lobby can offer
   "Rejoin room ABCDE" after the tab was closed or the traveler stepped out
   of a trip. Forgotten when they leave a waiting room for good, when the
   trip ends or when the room is gone.
   ============================================================================ */

import { isRoomCode } from './roomCodes.js';

const KEY = 'tourist-trap:room:v1';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function rememberRoom(code) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    /* storage disabled: nothing to remember */
  }
}

export function forgetRoom(code) {
  try {
    const last = recallRoom();
    if (!code || last?.code === code) window.localStorage.removeItem(KEY);
  } catch {
    /* storage disabled */
  }
}

/** The last room ({ code, at }) if it is recent enough to be worth offering. */
export function recallRoom() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) || 'null');
    if (!raw || !isRoomCode(raw.code) || typeof raw.at !== 'number' || Date.now() - raw.at > MAX_AGE_MS) return null;
    return raw;
  } catch {
    return null;
  }
}
