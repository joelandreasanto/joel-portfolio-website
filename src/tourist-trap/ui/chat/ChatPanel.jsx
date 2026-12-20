/* ============================================================================
   TOURIST TRAP — ROOM CHAT (Section 3)
   Only what travelers actually say: messages and emotes with player color
   tags (bot quips included, mutable as a viewer preference). System events
   (rolls, buys, fees, cards, jail) live in the Ledger tab's Trip log. The
   tab shows an unread badge when someone writes (GameTable).
   ============================================================================ */

import { useEffect, useRef, useState } from 'react';
import { CHAT_MAX_LENGTH } from '../../config/rules.js';
import { playerColorHex } from '../../config/theme.js';
import { CHAT_EMOTES } from '../../data/botChatter.js';
import Button from '../common/Button.jsx';

const FEED_LIMIT = 120;

function NameTag({ player }) {
  const color = playerColorHex(player.color);
  return (
    <span className="mr-1.5 inline-flex items-center rounded-md px-1.5 py-px text-[11px] font-semibold" style={{ color, background: `${color}1F` }}>
      {player.name}
      {player.isBot && <span className="ml-1 font-mono text-[8px] uppercase tracking-wider opacity-70">bot</span>}
    </span>
  );
}

function ChatRow({ game, message }) {
  const p = game.players.find((pl) => pl.id === message.playerId);
  return (
    <li className="rounded-lg bg-[#14171D] px-2 py-1.5">
      <NameTag player={p} />
      <span className={message.kind === 'emote' ? 'align-middle text-xl leading-none' : 'text-[13px] text-[#F1F5F9]'}>{message.text}</span>
    </li>
  );
}

function Switch({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#94A3B8]">
      <input type="checkbox" className="h-3.5 w-3.5 accent-[#5EEAD4]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export default function ChatPanel({ game, viewer, canChat, prefs, onSetPref, onSend, showAs }) {
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);
  const muteBots = Boolean(prefs.muteBots);

  const feed = game.chat.filter((m) => !(muteBots && m.bot)).slice(-FEED_LIMIT);
  const lastSeq = feed.length ? feed[feed.length - 1].seq : 0;

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [lastSeq]);

  const send = (text) => {
    const clean = text.trim();
    if (!clean || !canChat) return;
    onSend(clean);
    setDraft('');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="text-[11px] text-[#64748B]">Rolls, buys and fees are in the Ledger tab.</span>
        <Switch checked={muteBots} onChange={(v) => onSetPref('muteBots', v)} label="Mute bots" />
      </div>

      <ol ref={listRef} className="tt-scroll max-h-72 min-h-[8rem] space-y-1 overflow-y-auto pr-1 text-[12.5px] leading-snug" aria-live="polite">
        {feed.length === 0 && <li className="py-6 text-center text-xs text-[#64748B]">No messages yet. Say hello to your fellow travelers!</li>}
        {feed.map((m) => (
          <ChatRow key={m.seq} game={game} message={m} />
        ))}
      </ol>

      {viewer ? (
        <form
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <div className="flex gap-1.5">
            <input
              value={draft}
              maxLength={CHAT_MAX_LENGTH}
              disabled={!canChat}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={canChat ? `Message the room${showAs ? ` as ${viewer.name}` : ''}…` : 'Chat closes when the trip ends'}
              className="min-w-0 flex-1 rounded-lg border border-[#2A303B] bg-[#0F1217] px-3 py-1.5 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#5EEAD4]/70 focus:outline-none disabled:opacity-50"
              aria-label="Chat message"
            />
            <Button type="submit" size="sm" variant="primary" disabled={!canChat || !draft.trim()}>
              Send
            </Button>
          </div>
          <div className="flex gap-1">
            {CHAT_EMOTES.map((emote) => (
              <button
                key={emote}
                type="button"
                disabled={!canChat}
                onClick={() => send(emote)}
                className="rounded-lg border border-[#2A303B] bg-[#14171D] px-2 py-0.5 text-base transition-transform hover:scale-110 disabled:opacity-40"
                aria-label={`Send ${emote}`}
              >
                {emote}
              </button>
            ))}
          </div>
        </form>
      ) : (
        <p className="text-xs text-[#64748B]">Only travelers in the trip can chat.</p>
      )}
    </div>
  );
}
