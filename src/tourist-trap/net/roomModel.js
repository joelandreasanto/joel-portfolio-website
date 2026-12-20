/* ============================================================================
   TOURIST TRAP — ROOM MODEL (pure)
   Everything about a room that can be worked out from its data alone:
   cleaning what other browsers wrote, the seating order, who is online, who
   runs the table (bots, clock, snapshots) and which seats need the
   autopilot. No Firebase in here, so it is easy to reason about and test.
   ============================================================================ */

import { BOARD_SHAPES, DEFAULT_SETTINGS, MAX_PLAYERS, SIDE_LENGTHS, STARTING_CASH_OPTIONS } from '../config/rules.js';
import { PLAYER_COLORS } from '../config/theme.js';
import { TOKENS } from '../data/tokens.js';

export const NAME_MAX = 18;
export const BOT_NAMES = ['Nomad Nia', 'Jetlag Jules', 'Backpack Bea', 'Layover Leo', 'Duty-Free Dex', 'Postcard Pia'];
const RULE_KEYS = ['flightDie', 'seasonalEvents', 'liveAuctions', 'exactMatch'];

/** Lobby settings with anything unknown or out of range replaced by the default. */
export function sanitizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const out = { ...DEFAULT_SETTINGS };
  if (BOARD_SHAPES.some((b) => b.sides === s.sides)) out.sides = s.sides;
  if (SIDE_LENGTHS.some((l) => l.tilesPerSide === s.tilesPerSide)) out.tilesPerSide = s.tilesPerSide;
  if (STARTING_CASH_OPTIONS.includes(s.startingCash)) out.startingCash = s.startingCash;
  for (const key of RULE_KEYS) if (typeof s[key] === 'boolean') out[key] = s[key];
  return out;
}

export const cleanName = (raw) =>
  String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX);

const validToken = (id) => TOKENS.some((t) => t.id === id);
const validColor = (key) => PLAYER_COLORS.some((c) => c.key === key);

/** A member's or bot's identity, cleaned. */
export function sanitizeIdentity(raw, fallbackName = 'Traveler') {
  return {
    name: cleanName(raw?.name) || fallbackName,
    token: validToken(raw?.token) ? raw.token : TOKENS[0].id,
    color: validColor(raw?.color) ? raw.color : PLAYER_COLORS[0].key,
  };
}

export const freeToken = (taken, preferred) => (preferred && !taken.has(preferred) && validToken(preferred) ? preferred : TOKENS.find((t) => !taken.has(t.id))?.id ?? TOKENS[0].id);
export const freeColor = (taken, preferred) =>
  preferred && !taken.has(preferred) && validColor(preferred) ? preferred : PLAYER_COLORS.find((c) => !taken.has(c.key))?.key ?? PLAYER_COLORS[0].key;

/** Members in join order (the room owner first), skipping malformed records. */
export function membersList(raw) {
  if (!raw || typeof raw !== 'object') return [];
  return Object.entries(raw)
    .filter(([, m]) => m && typeof m.name === 'string' && typeof m.joinedAt === 'number')
    .map(([uid, m]) => ({ uid, ...sanitizeIdentity(m), joinedAt: m.joinedAt, lastSeen: typeof m.lastSeen === 'number' ? m.lastSeen : null }))
    .sort((a, b) => a.joinedAt - b.joinedAt || (a.uid < b.uid ? -1 : 1));
}

/** Bot seats in the order the owner added them. */
export function botsList(raw) {
  if (!raw || typeof raw !== 'object') return [];
  return Object.entries(raw)
    .filter(([, b]) => b && typeof b.order === 'number')
    .map(([key, b]) => ({ key, ...sanitizeIdentity(b, 'Bot'), order: b.order }))
    .sort((a, b) => a.order - b.order);
}

/**
 * The seats for createGame: members in join order (owner first), then bots.
 * Two people who picked the same token or color at the same moment are
 * sorted out here: the earlier seat keeps it, the later one gets the next
 * free one. Returns the seats plus the member uid behind each seat.
 */
export function buildSeats(members, bots) {
  const takenTokens = new Set();
  const takenColors = new Set();
  const seats = [];
  const uids = [];
  for (const m of members.slice(0, MAX_PLAYERS)) {
    const token = freeToken(takenTokens, m.token);
    const color = freeColor(takenColors, m.color);
    takenTokens.add(token);
    takenColors.add(color);
    seats.push({ name: m.name, isBot: false, token, color });
    uids.push(m.uid);
  }
  for (const b of bots) {
    if (seats.length >= MAX_PLAYERS) break;
    const token = freeToken(takenTokens, b.token);
    const color = freeColor(takenColors, b.color);
    takenTokens.add(token);
    takenColors.add(color);
    seats.push({ name: b.name, isBot: true, token, color });
    uids.push(null);
  }
  return { seats, uids };
}

/** A new bot seat that clashes with nobody already in the room. */
export function nextBot(members, bots) {
  const used = [...members, ...bots];
  const names = new Set(used.map((s) => s.name));
  const tokens = new Set(used.map((s) => s.token));
  const colors = new Set(used.map((s) => s.color));
  const order = bots.reduce((max, b) => Math.max(max, b.order), 0) + 1;
  return {
    name: BOT_NAMES.find((n) => !names.has(n)) || `Bot ${order}`,
    token: freeToken(tokens),
    color: freeColor(colors),
    order,
  };
}

/** Identity for someone joining: their wish where it is still free, else the next free pick. */
export function identityFor(wish, members, bots, selfUid) {
  const others = [...members.filter((m) => m.uid !== selfUid), ...bots];
  const tokens = new Set(others.map((s) => s.token));
  const colors = new Set(others.map((s) => s.color));
  return {
    name: cleanName(wish?.name) || `Traveler ${members.length + 1}`,
    token: freeToken(tokens, wish?.token),
    color: freeColor(colors, wish?.color),
  };
}

/* ── presence ───────────────────────────────────────────────────────────── */

/**
 * Per member: online (any tab connected) and visible (any of those tabs in
 * the foreground). presence/{uid}/{connectionId} = { at, visible }.
 */
export function presenceByUid(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [uid, conns] of Object.entries(raw)) {
    if (!conns || typeof conns !== 'object') continue;
    const list = Object.values(conns).filter(Boolean);
    if (!list.length) continue;
    out[uid] = { online: true, visible: list.some((c) => c.visible !== false) };
  }
  return out;
}

/**
 * The table host: the browser that adds bot moves, clock ticks and
 * snapshots to the log. The room owner when their tab is in the foreground,
 * otherwise the first seated, connected traveler with a visible tab, then
 * the first connected one at all. Everyone computes the same answer from the
 * same data, so no election is needed; if two browsers briefly disagree the
 * log's one-move-per-slot rule keeps the table consistent.
 */
export function pickTableHost({ ownerUid, order, presence }) {
  const online = order.filter((uid) => presence[uid]?.online);
  if (!online.length) return null;
  const visible = online.filter((uid) => presence[uid].visible);
  if (visible.includes(ownerUid)) return ownerUid;
  return visible[0] ?? (online.includes(ownerUid) ? ownerUid : online[0]);
}

/** True when a member counts as gone for `graceMs` (offline since `offlineSince`). */
export const awayLongEnough = (offlineSince, now, graceMs) => offlineSince !== null && now - offlineSince >= graceMs;
