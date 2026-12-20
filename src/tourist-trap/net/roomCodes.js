/* ============================================================================
   TOURIST TRAP — ROOM CODES & INVITE LINKS (Section 9)
   Private rooms use 4–6 character codes from an alphabet without look-alike
   characters (no 0/O, 1/I). New rooms get 5 characters (33.5 million codes).
   Invite links carry the code as ?room=CODE; the game keeps it in the
   address bar while you are in the room, so a refresh rejoins and the
   address bar itself is a working invite.
   ============================================================================ */

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_MIN = 4;
export const ROOM_CODE_MAX = 6;
const ROOM_CODE_PATTERN = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_MIN},${ROOM_CODE_MAX}}$`);
const ROOM_PARAM = 'room';
const GAME_HASH = '#tourist-trap';

/** A fresh random room code. */
export function makeRoomCode(length = ROOM_CODE_LENGTH) {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  // 256 is a multiple of the 32-letter alphabet, so every letter is equally likely.
  return Array.from(bytes, (b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join('');
}

/** Uppercases typed input and drops spaces and dashes ("ab-c d" → "ABCD"). */
export function normalizeRoomCode(raw) {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[\s-]+/g, '')
    .slice(0, ROOM_CODE_MAX + 4);
}

export const isRoomCode = (code) => ROOM_CODE_PATTERN.test(String(code ?? ''));

/** The room code in the current address (?room=CODE), or null. */
export function roomCodeFromLocation(loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc) return null;
  const code = normalizeRoomCode(new URLSearchParams(loc.search).get(ROOM_PARAM));
  return isRoomCode(code) ? code : null;
}

/** The shareable invite link for a room. */
export function inviteUrl(code) {
  const { origin, pathname } = window.location;
  return `${origin}${pathname}?${ROOM_PARAM}=${code}${GAME_HASH}`;
}

/** Puts the room code into (or takes it out of) the address bar without reloading. */
export function setRoomInLocation(code) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (code) url.searchParams.set(ROOM_PARAM, code);
  else url.searchParams.delete(ROOM_PARAM);
  url.hash = GAME_HASH;
  window.history.replaceState(window.history.state, '', url.toString());
}

/** Link back to the portfolio that also leaves any room in the address. */
export function portfolioHref() {
  if (typeof window === 'undefined') return '#';
  return new URLSearchParams(window.location.search).has(ROOM_PARAM) ? `${window.location.pathname}#` : '#';
}
