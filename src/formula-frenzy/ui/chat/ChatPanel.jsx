import React, { useState } from 'react';

const QUICK_EMOTES = ['🏁', '🌧️', '🔥', '⛽', '👏', '💥'];

export function ChatPanel({ state, localPlayerId, dispatch }) {
  const [text, setText] = useState('');
  const active = state.players[state.currentTurnIndex];
  const sender =
    (localPlayerId ? state.players.find((p) => p.id === localPlayerId) : null) ||
    state.players.find((p) => !p.isBot) ||
    active;

  const send = (msg) => {
    const clean = msg.trim();
    if (!clean || !sender) return;
    dispatch({ type: 'SEND_CHAT', playerId: sender.id, name: sender.name, text: clean });
    setText('');
  };

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5 overflow-y-auto max-h-44 pr-1 text-xs">
        {(state.chat || []).length === 0 ? (
          <div className="text-[11px] text-[#64748B] py-2">No radio chatter yet.</div>
        ) : (
          (state.chat || []).slice(-25).map((m) => (
            <div key={m.id} className="rounded-lg bg-[#0D111A] border border-[#1E2533] px-2.5 py-1.5">
              <span className="font-semibold mr-1.5" style={{ color: m.colorHex }}>
                {m.name}:
              </span>
              <span className="text-[#E2E8F0]">{m.text}</span>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-1">
        {QUICK_EMOTES.map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => send(em)}
            className="rounded-lg border border-[#242B37] bg-[#0D111A] hover:border-[#5EEAD4]/50 px-2 py-1 text-xs cursor-pointer"
          >
            {em}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className="flex gap-1.5"
      >
        <input
          type="text"
          maxLength={180}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Team radio message…"
          className="flex-1 rounded-xl border border-[#242B37] bg-[#0D111A] px-3 py-1.5 text-xs text-[#F8FAFC] focus:border-[#5EEAD4] focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-xl bg-[#5EEAD4] hover:bg-[#2DD4BF] px-3 py-1.5 text-xs font-semibold text-[#0B0E14] cursor-pointer"
        >
          Send
        </button>
      </form>
    </div>
  );
}
