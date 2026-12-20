/* ============================================================================
   TOURIST TRAP — ROOM CHAT (Section 3)
   Player messages and bot quips live in g.chat; the system event feed stays
   in g.log and the Chat panel interleaves the two by sequence number.
   Bot quips use no game RNG, so muting or chatter never changes a match.
   ============================================================================ */

import { BOT_CHAT_GAP, CHAT_LIMIT, CHAT_MAX_LENGTH } from '../config/rules.js';
import { BOT_LINES, CHAT_EMOTES } from '../data/botChatter.js';
import { RuleError, getPlayer } from './banking.js';
import { nextSeq } from './ledger.js';

/** Big moments a bot always comments on (still spaced out a little). */
const MAJOR_TRIGGERS = new Set(['setComplete', 'bankrupt', 'auctionWin', 'jackpot']);
const GAP_AFTER_ANY_BOT = { major: 3, minor: 10 };

export function cleanChatText(raw) {
  return String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, CHAT_MAX_LENGTH);
}

function pushChat(g, entry) {
  g.chat.push({ seq: nextSeq(g), round: g.turn.round, ...entry });
  if (g.chat.length > CHAT_LIMIT) g.chat.splice(0, g.chat.length - CHAT_LIMIT);
}

/** A traveler's message (travelers who are out of the trip may still chat). */
export function postChat(g, playerId, rawText) {
  const p = getPlayer(g, playerId);
  const text = cleanChatText(rawText);
  if (!text) throw new RuleError('Type a message first');
  pushChat(g, { playerId: p.id, text, bot: false, kind: CHAT_EMOTES.includes(text) ? 'emote' : 'text' });
}

function lastWhere(list, test) {
  for (let i = list.length - 1; i >= 0; i -= 1) if (test(list[i])) return list[i];
  return null;
}

/**
 * Lets a bot react in the chat. Minor triggers are thinned out and each bot
 * waits BOT_CHAT_GAP engine events between quips.
 */
export function botQuip(g, playerId, trigger) {
  const p = g.players.find((pl) => pl.id === playerId);
  if (!p || !p.isBot) return;
  if (p.bankrupt && trigger !== 'bankrupt') return;
  const lines = BOT_LINES[trigger];
  if (!lines || !lines.length) return;
  const major = MAJOR_TRIGGERS.has(trigger);
  const lastBot = lastWhere(g.chat, (m) => m.bot);
  if (lastBot && g.seq - lastBot.seq < (major ? GAP_AFTER_ANY_BOT.major : GAP_AFTER_ANY_BOT.minor)) return;
  if (!major) {
    const mine = lastWhere(g.chat, (m) => m.playerId === p.id);
    if (mine && g.seq - mine.seq < BOT_CHAT_GAP) return;
    if ((g.seq + p.seat) % 2 !== 0) return;
  }
  // Cycle through the lines of each trigger so a bot rarely repeats itself.
  const said = g.chat.filter((m) => m.trigger === trigger).length;
  const text = lines[(said + p.seat * 3) % lines.length];
  pushChat(g, { playerId: p.id, text, bot: true, kind: 'text', trigger });
}
