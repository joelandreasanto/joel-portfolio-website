/* ============================================================================
   TOURIST TRAP — TRADE & OFFER TABLE (Section 3)
   Compose a deal with any traveler at any time: sites, cash, keepable cards
   and Free-Stay Vouchers on either side, open for 1–3 rounds. Also used to
   counter an incoming offer (prefilled with the offer, sides swapped). The
   engine's own offer check runs live, so the button only lights up when the
   deal can go through.
   ============================================================================ */

import { useState } from 'react';
import { TRADE_OFFER_DEFAULT_ROUNDS, TRADE_OFFER_MAX_ROUNDS, VOUCHER_MAX_USES } from '../../config/rules.js';
import { playerColorHex } from '../../config/theme.js';
import { cashOfPlayer, keepCount, ownedIndices, siteLabel } from '../../engine/selectors.js';
import { KEEP_CARD_KINDS, KEEP_CARD_LABELS, emptySide, normalizeSide, offerProblem, tradeBlockReason } from '../../engine/trading.js';
import TokenBadge from '../board/TokenPiece.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import Modal from '../common/Modal.jsx';
import { CostBasis, SiteSwatch } from './OfferSummary.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const CARD_ICONS = { teleferico: '🚡', immunity: '🛡️' };

function copySide(side) {
  return { tiles: [...side.tiles], cash: side.cash, cards: { ...side.cards }, vouchers: side.vouchers.map((v) => ({ ...v })) };
}

function Stepper({ value, min, max, onChange, label }) {
  return (
    <span className="inline-flex items-center rounded-lg border border-[#2A303B] bg-[#0F1217]">
      <button type="button" className="px-2 py-1 text-[#94A3B8] hover:text-white disabled:opacity-30" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`Fewer ${label}`}>
        −
      </button>
      <span className="min-w-[1.5rem] text-center font-mono text-xs text-[#F1F5F9]">{value}</span>
      <button type="button" className="px-2 py-1 text-[#94A3B8] hover:text-white disabled:opacity-30" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`More ${label}`}>
        +
      </button>
    </span>
  );
}

/** One side of the table: the assets `owner` puts in. */
function SidePicker({ game, owner, side, onChange, title }) {
  const [voucherTile, setVoucherTile] = useState('');
  const [voucherUses, setVoucherUses] = useState(1);
  const owned = ownedIndices(game, owner.id);
  const cash = cashOfPlayer(owner);
  const voucherChoices = owned.filter((i) => !side.tiles.includes(i) && !side.vouchers.some((v) => v.tileIndex === i));
  const toggleTile = (i) => {
    const has = side.tiles.includes(i);
    onChange({
      ...side,
      tiles: has ? side.tiles.filter((t) => t !== i) : [...side.tiles, i],
      vouchers: side.vouchers.filter((v) => v.tileIndex !== i),
    });
  };
  const setCash = (raw) => {
    const n = Math.max(0, Math.min(cash, Math.floor(Number(raw) || 0)));
    onChange({ ...side, cash: n });
  };
  const addVoucher = () => {
    const i = Number(voucherTile);
    if (voucherTile === '' || !voucherChoices.includes(i)) return;
    onChange({ ...side, vouchers: [...side.vouchers, { tileIndex: i, uses: voucherUses }] });
    setVoucherTile('');
    setVoucherUses(1);
  };

  return (
    <div className="min-w-0 space-y-3 rounded-xl border border-[#2A303B] bg-[#14171D] p-3">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: playerColorHex(owner.color) }} aria-hidden="true" />
        <span className="text-sm font-semibold text-[#F1F5F9]">{title}</span>
      </div>

      <div>
        <MicroLabel tone="dim">Sites</MicroLabel>
        {owned.length ? (
          <div className="mt-1 flex flex-wrap gap-1">
            {owned.map((i) => {
              const tile = game.board.tiles[i];
              const blocked = tradeBlockReason(game, i);
              const on = side.tiles.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  disabled={Boolean(blocked)}
                  title={blocked || undefined}
                  aria-pressed={on}
                  onClick={() => toggleTile(i)}
                  className={`inline-flex max-w-full flex-col items-start gap-0.5 rounded-lg border px-2 py-1 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                    on ? 'border-[#5EEAD4] bg-[#5EEAD4]/15 text-[#F1F5F9]' : 'border-[#2A303B] bg-[#0F1217] text-[#CBD5E1] hover:border-[#3B4352]'
                  }`}
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <SiteSwatch game={game} index={i} />
                    <span className="truncate">{siteLabel(tile)}</span>
                    {game.ownership[i].mortgaged && <span className="font-mono text-[9px] uppercase text-[#64748B]">mtg</span>}
                    {blocked && <span className="font-mono text-[9px] uppercase text-[#64748B]">VIP</span>}
                  </span>
                  <CostBasis game={game} index={i} compact />
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-1 text-xs text-[#64748B]">No sites.</p>
        )}
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-2">
          <MicroLabel tone="dim">Cash</MicroLabel>
          <span className="text-[11px] text-[#64748B]">holds {money(cash)}</span>
        </div>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="text-sm text-[#94A3B8]">$</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={cash}
            step={10}
            value={side.cash || ''}
            placeholder="0"
            onChange={(e) => setCash(e.target.value)}
            className="w-24 rounded-lg border border-[#2A303B] bg-[#0F1217] px-2 py-1 font-mono text-sm text-[#F1F5F9] focus:border-[#5EEAD4]/70 focus:outline-none"
            aria-label={`${title}: cash`}
          />
          {[50, 100].map((step) => (
            <button key={step} type="button" disabled={side.cash + step > cash} onClick={() => setCash(side.cash + step)} className="rounded-lg border border-[#2A303B] px-2 py-1 text-xs text-[#94A3B8] hover:text-white disabled:opacity-30">
              +{step}
            </button>
          ))}
        </div>
      </div>

      {KEEP_CARD_KINDS.some((k) => keepCount(owner, k) > 0) && (
        <div>
          <MicroLabel tone="dim">Keepable cards</MicroLabel>
          <div className="mt-1 space-y-1">
            {KEEP_CARD_KINDS.filter((k) => keepCount(owner, k) > 0).map((k) => (
              <div key={k} className="flex items-center justify-between gap-2 text-xs text-[#CBD5E1]">
                <span>
                  {CARD_ICONS[k]} {KEEP_CARD_LABELS[k]}
                </span>
                <Stepper value={side.cards[k]} min={0} max={keepCount(owner, k)} label={KEEP_CARD_LABELS[k]} onChange={(n) => onChange({ ...side, cards: { ...side.cards, [k]: n } })} />
              </div>
            ))}
          </div>
        </div>
      )}

      {owned.length > 0 && (
        <div>
          <MicroLabel tone="dim">Free-Stay Vouchers</MicroLabel>
          {side.vouchers.length > 0 && (
            <ul className="mt-1 space-y-1">
              {side.vouchers.map((v) => (
                <li key={v.tileIndex} className="flex items-center justify-between gap-2 text-xs text-[#F2D394]">
                  <span className="truncate">
                    🎟️ {v.uses} free visit{v.uses === 1 ? '' : 's'} · {siteLabel(game.board.tiles[v.tileIndex])}
                  </span>
                  <button type="button" className="text-[#94A3B8] hover:text-white" onClick={() => onChange({ ...side, vouchers: side.vouchers.filter((x) => x.tileIndex !== v.tileIndex) })}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          {voucherChoices.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <select
                value={voucherTile}
                onChange={(e) => setVoucherTile(e.target.value)}
                className="min-w-0 max-w-[11rem] flex-1 rounded-lg border border-[#2A303B] bg-[#0F1217] px-2 py-1 text-xs text-[#CBD5E1]"
                aria-label={`${title}: voucher site`}
              >
                <option value="">Voucher for…</option>
                {voucherChoices.map((i) => (
                  <option key={i} value={i}>
                    {siteLabel(game.board.tiles[i])}
                  </option>
                ))}
              </select>
              <Stepper value={voucherUses} min={1} max={VOUCHER_MAX_USES} label="visits" onChange={setVoucherUses} />
              <Button size="sm" variant="secondary" disabled={voucherTile === ''} onClick={addVoucher}>
                Add
              </Button>
            </div>
          )}
          <p className="mt-1 text-[11px] leading-snug text-[#64748B]">The holder visits that site without paying the fee, {VOUCHER_MAX_USES} times at most. Void if the site changes hands.</p>
        </div>
      )}
    </div>
  );
}

function TradeTableBody({ game, viewerId, initial, onSubmit, onClose }) {
  const viewer = game.players.find((p) => p.id === viewerId);
  const partners = game.players.filter((p) => p.id !== viewerId && !p.bankrupt);
  const counter = initial?.counter || null;
  const [partnerId, setPartnerId] = useState(counter ? counter.from : initial?.partnerId && partners.some((p) => p.id === initial.partnerId) ? initial.partnerId : partners[0]?.id);
  const [give, setGive] = useState(() => (counter ? copySide(counter.get) : emptySide()));
  const [get, setGet] = useState(() => (counter ? copySide(counter.give) : emptySide()));
  const [rounds, setRounds] = useState(counter ? counter.rounds : TRADE_OFFER_DEFAULT_ROUNDS);
  const partner = partners.find((p) => p.id === partnerId);
  const hotSeat = game.players.filter((p) => !p.isBot && !p.bankrupt).length > 1;

  let problem = 'Pick a traveler to trade with';
  if (partner) {
    try {
      problem = offerProblem(game, { from: viewerId, to: partner.id, give: normalizeSide(give), get: normalizeSide(get) });
    } catch (err) {
      problem = err.message;
    }
  }

  const choosePartner = (id) => {
    setPartnerId(id);
    setGet(emptySide());
  };
  const send = () => {
    if (problem) return;
    onSubmit({ type: 'PROPOSE_TRADE', by: viewerId, to: partner.id, give, get, rounds, counterOf: counter ? counter.id : null });
    onClose();
  };

  if (!viewer || !partners.length) return <p className="text-sm text-[#94A3B8]">There is nobody left to trade with.</p>;

  return (
    <div className="space-y-4">
      <div>
        <MicroLabel>{counter ? 'Countering' : 'Trade with'}</MicroLabel>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {partners.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={Boolean(counter) && p.id !== partnerId}
              onClick={() => choosePartner(p.id)}
              aria-pressed={p.id === partnerId}
              className={`flex items-center gap-1.5 rounded-xl border px-2 py-1 text-sm transition-colors disabled:opacity-30 ${
                p.id === partnerId ? 'border-[#5EEAD4] bg-[#5EEAD4]/10 text-[#F1F5F9]' : 'border-[#2A303B] bg-[#14171D] text-[#CBD5E1] hover:border-[#3B4352]'
              }`}
            >
              <TokenBadge token={p.token} color={playerColorHex(p.color)} size={18} />
              {p.name}
              {p.isBot && <span className="font-mono text-[9px] uppercase text-[#64748B]">bot</span>}
            </button>
          ))}
        </div>
      </div>

      {partner && (
        <div className="grid gap-3 md:grid-cols-2">
          <SidePicker key={`give-${viewerId}`} game={game} owner={viewer} side={give} onChange={setGive} title={hotSeat ? `You (${viewer.name}) give` : 'You give'} />
          <SidePicker key={`get-${partner.id}`} game={game} owner={partner} side={get} onChange={setGet} title={`${partner.name} gives`} />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2A303B] pt-3">
        <div className="flex items-center gap-2">
          <MicroLabel tone="dim">Open for</MicroLabel>
          <div className="flex rounded-lg border border-[#2A303B] bg-[#0F1217] p-0.5" role="radiogroup" aria-label="Offer open for">
            {Array.from({ length: TRADE_OFFER_MAX_ROUNDS }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rounds === n}
                onClick={() => setRounds(n)}
                className={`rounded-md px-2.5 py-1 text-xs ${rounds === n ? 'bg-[#1E2229] text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-white'}`}
              >
                {n} round{n === 1 ? '' : 's'}
              </button>
            ))}
          </div>
        </div>
        <span className="text-[11px] text-[#64748B]">Lapses when round {game.turn.round + rounds + 1} begins.</span>
      </div>

      {problem && <p className="rounded-lg bg-[#14171D] px-3 py-2 text-xs text-[#FCA5A5]">{problem}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" disabled={Boolean(problem)} onClick={send}>
          {counter ? 'Send counter-offer' : 'Send offer'}
        </Button>
      </div>
    </div>
  );
}

export default function TradeTable({ open, onClose, game, viewerId, initial, onSubmit }) {
  return (
    <Modal open={open} onClose={onClose} kicker={initial?.counter ? 'Counter-offer' : 'Anytime trading'} title="Trade & Offer Table" width="max-w-3xl">
      {open && <TradeTableBody game={game} viewerId={viewerId} initial={initial} onSubmit={onSubmit} onClose={onClose} />}
    </Modal>
  );
}
