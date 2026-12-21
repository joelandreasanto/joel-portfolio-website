import React, { useMemo, useState } from 'react';
import { getOwnedTiles, getPlayerById } from '../../engine/selectors.js';
import { formatMoney } from '../../engine/banking.js';

export function TradeModal({ open, onClose, state, localPlayerId, dispatch }) {
  const active = state.players[state.currentTurnIndex];
  const me = useMemo(
    () => (localPlayerId ? getPlayerById(state, localPlayerId) : active),
    [state, localPlayerId, active]
  );

  const rivals = useMemo(
    () => state.players.filter((p) => !p.bankrupt && p.id !== me?.id),
    [state.players, me]
  );

  const [targetId, setTargetId] = useState(() => rivals[0]?.id || '');
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerTiles, setOfferTiles] = useState([]);
  const [requestTiles, setRequestTiles] = useState([]);

  if (!open || !me) return null;

  const resolvedTargetId = rivals.some((r) => r.id === targetId) ? targetId : rivals[0]?.id || '';
  const target = getPlayerById(state, resolvedTargetId);

  const myTradable = getOwnedTiles(state, me.id).filter((t) => (state.ownership[t.index]?.level || 0) === 0);
  const theirTradable = target
    ? getOwnedTiles(state, target.id).filter((t) => (state.ownership[t.index]?.level || 0) === 0)
    : [];

  const toggleIdx = (list, setter, idx) => {
    setter(list.includes(idx) ? list.filter((x) => x !== idx) : [...list, idx]);
  };

  const openTrades = state.trades || [];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!target) return;
    dispatch({
      type: 'PROPOSE_TRADE',
      fromId: me.id,
      toId: target.id,
      offerCash: Number(offerCash) || 0,
      requestCash: Number(requestCash) || 0,
      offerTiles,
      requestTiles,
    });
    setOfferCash(0);
    setRequestCash(0);
    setOfferTiles([]);
    setRequestTiles([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-[#2A303B] bg-[#131720] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#5EEAD4]">Paddock Trade Table</div>
            <h3 className="text-lg font-semibold text-[#F8FAFC]">Trade Circuits & Budget</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-xs text-[#94A3B8] hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Open Offers */}
        {openTrades.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-[#94A3B8]">Open Offers</div>
            {openTrades.map((tr) => {
              const fromP = getPlayerById(state, tr.fromId);
              const toP = getPlayerById(state, tr.toId);
              const canRespond = !toP?.isBot && (!localPlayerId || localPlayerId === tr.toId);
              return (
                <div
                  key={tr.id}
                  className="rounded-2xl border border-[#2A303B] bg-[#0D111A] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-[#F8FAFC]">
                      {fromP?.name} → {toP?.name}
                    </div>
                    <div className="text-[#CBD5E1]">
                      Offers: {tr.offerCash > 0 ? formatMoney(tr.offerCash) : ''}{' '}
                      {tr.offerTiles.map((idx) => state.board[idx]?.name).join(', ') || (tr.offerCash === 0 ? 'Nothing' : '')}
                    </div>
                    <div className="text-[#94A3B8]">
                      Wants: {tr.requestCash > 0 ? formatMoney(tr.requestCash) : ''}{' '}
                      {tr.requestTiles.map((idx) => state.board[idx]?.name).join(', ') || (tr.requestCash === 0 ? 'Nothing' : '')}
                    </div>
                  </div>
                  {canRespond && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'REJECT_TRADE', tradeId: tr.id })}
                        className="rounded-lg border border-[#334155] px-3 py-1.5 text-xs text-[#CBD5E1] cursor-pointer"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'ACCEPT_TRADE', tradeId: tr.id })}
                        className="rounded-lg bg-[#5EEAD4] px-3 py-1.5 text-xs font-semibold text-[#0B0E14] cursor-pointer"
                      >
                        Accept
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* New Offer Builder */}
        {target && !me.isBot && (
          <form onSubmit={handleSubmit} className="space-y-4 border-t border-[#222938] pt-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#94A3B8]">Trade Partner</span>
              <select
                value={resolvedTargetId}
                onChange={(e) => {
                  setTargetId(e.target.value);
                  setRequestTiles([]);
                }}
                className="rounded-xl border border-[#2A303B] bg-[#0D111A] px-3 py-1.5 text-xs text-[#F8FAFC]"
              >
                {rivals.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({formatMoney(r.cash)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* You Offer */}
              <div className="rounded-2xl border border-[#222938] bg-[#0D111A] p-3.5 space-y-3">
                <div className="text-xs font-semibold text-[#5EEAD4]">{me.name} Offers</div>
                <div>
                  <label className="text-[11px] text-[#94A3B8]">Cash (max {formatMoney(me.cash)})</label>
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, me.cash)}
                    step={10}
                    value={offerCash}
                    onChange={(e) => setOfferCash(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#2A303B] bg-[#141925] px-2.5 py-1.5 text-xs font-mono text-[#F8FAFC]"
                  />
                </div>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {myTradable.length === 0 ? (
                    <div className="text-[11px] text-[#64748B]">No unupgraded properties to offer.</div>
                  ) : (
                    myTradable.map((t) => (
                      <label key={t.index} className="flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={offerTiles.includes(t.index)}
                          onChange={() => toggleIdx(offerTiles, setOfferTiles, t.index)}
                          className="accent-[#5EEAD4]"
                        />
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
                        <span>{t.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              {/* You Request */}
              <div className="rounded-2xl border border-[#222938] bg-[#0D111A] p-3.5 space-y-3">
                <div className="text-xs font-semibold text-[#F43F5E]">{target.name} Gives</div>
                <div>
                  <label className="text-[11px] text-[#94A3B8]">Cash (max {formatMoney(target.cash)})</label>
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, target.cash)}
                    step={10}
                    value={requestCash}
                    onChange={(e) => setRequestCash(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#2A303B] bg-[#141925] px-2.5 py-1.5 text-xs font-mono text-[#F8FAFC]"
                  />
                </div>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {theirTradable.length === 0 ? (
                    <div className="text-[11px] text-[#64748B]">No unupgraded properties available.</div>
                  ) : (
                    theirTradable.map((t) => (
                      <label key={t.index} className="flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requestTiles.includes(t.index)}
                          onChange={() => toggleIdx(requestTiles, setRequestTiles, t.index)}
                          className="accent-[#F43F5E]"
                        />
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
                        <span>{t.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#5EEAD4] hover:bg-[#2DD4BF] py-2.5 text-xs font-semibold text-[#0B0E14] transition cursor-pointer"
            >
              Send Trade Proposal
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
