/* ============================================================================
   TOURIST TRAP — LIVE AUCTION PANEL (Section 3)
   Shown in the turn panel while a declined site is under the hammer: the
   site, its 50% reserve, a 10-second countdown on the world clock, the top
   bid and recent bids, and a bid row for every human traveler allowed to
   bid (one on solo, one each in pass-and-play). The traveler who passed on
   the site sits it out. Bids are capped by the bidder's cash.
   ============================================================================ */

import { useState } from 'react';
import { AUCTION_DURATION_MS } from '../../config/rules.js';
import { playerColorHex } from '../../config/theme.js';
import { auctionMsLeft, auctionReserve, canBid, minimumBid } from '../../engine/auction.js';
import { cashOfPlayer } from '../../engine/selectors.js';
import { GlyphIcon } from '../board/LandmarkGlyph.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

function quickBids(game, cash) {
  const a = game.auction;
  const min = minimumBid(game);
  const base = a.highBidder ? a.highBid : 0;
  const price = game.board.tiles[a.tileIndex].price;
  const steps = a.highBidder ? [min, base + 10, base + 50, base + 100] : [min, min + 25, min + 50, Math.round((price * 0.75) / 5) * 5];
  return [...new Set(steps)].filter((v) => v >= min && v <= cash).sort((x, y) => x - y);
}

function BidRow({ game, player, showName, dispatch, closed }) {
  const [custom, setCustom] = useState('');
  const a = game.auction;
  const cash = cashOfPlayer(player);
  const leading = a.highBidder === player.id;
  const min = minimumBid(game);
  const options = quickBids(game, cash);
  const bid = (amount) => {
    dispatch({ type: 'PLACE_BID', by: player.id, amount });
    setCustom('');
  };
  const customValue = Math.floor(Number(custom) || 0);
  return (
    <div className="space-y-1.5 rounded-lg border border-[#2A303B] bg-[#0F1217] p-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 text-[#CBD5E1]">
          {showName && (
            <>
              <span className="h-2 w-2 rounded-full" style={{ background: playerColorHex(player.color) }} aria-hidden="true" />
              <span className="font-medium">{player.name}</span>
            </>
          )}
          {!showName && <span>Your bid</span>}
        </span>
        <span className="font-mono text-[#64748B]">cash {money(cash)}</span>
      </div>
      {player.id === a.decliner ? (
        <p className="text-xs text-[#94A3B8]">You passed on this site at list price, so you sit this auction out.</p>
      ) : leading ? (
        <p className="text-xs text-[#5EEAD4]">You hold the top bid. Wait for the hammer or a rival.</p>
      ) : cash < min ? (
        <p className="text-xs text-[#64748B]">Bids are capped by your cash: you can’t beat {money(min - 1)}.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          {options.map((v) => (
            <Button key={v} size="sm" variant={v === min ? 'primary' : 'secondary'} disabled={closed} onClick={() => bid(v)}>
              {money(v)}
            </Button>
          ))}
          <span className="inline-flex items-center gap-1">
            <input
              type="number"
              inputMode="numeric"
              min={min}
              max={cash}
              value={custom}
              placeholder={String(min)}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && customValue >= min && customValue <= cash && !closed) bid(customValue);
              }}
              className="w-20 rounded-lg border border-[#2A303B] bg-[#14171D] px-2 py-1 font-mono text-xs text-[#F1F5F9] focus:border-[#5EEAD4]/70 focus:outline-none"
              aria-label={`${player.name}: custom bid`}
            />
            <Button size="sm" variant="secondary" disabled={closed || customValue < min || customValue > cash} onClick={() => bid(customValue)}>
              Bid
            </Button>
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * @param {object} props
 * @param {(player: object) => boolean} [props.isMine] seats that bid from this device (default: every human)
 */
export default function AuctionPanel({ game, dispatch, onInspect, isMine = (p) => !p.isBot }) {
  const a = game.auction;
  if (!a) return null;
  const tile = game.board.tiles[a.tileIndex];
  const msLeft = auctionMsLeft(game);
  const seconds = Math.ceil(msLeft / 1000);
  const leader = a.highBidder ? game.players.find((p) => p.id === a.highBidder) : null;
  const humans = game.players.filter((p) => isMine(p) && !p.bankrupt);
  const bidders = humans.filter((p) => canBid(game, p.id));
  const shownRows = bidders.length ? bidders : humans; // a lone decliner sees why they can't bid
  const decliner = game.players.find((p) => p.id === a.decliner);
  const reserve = a.reserve ?? auctionReserve(tile);
  const recent = a.bids.slice(-4).reverse();
  const closed = msLeft <= 0;

  return (
    <div className="tt-fade-in space-y-2.5 rounded-xl border border-[#E8B75A]/45 bg-[#E8B75A]/[0.06] p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <MicroLabel tone="accent">🔨 Live auction</MicroLabel>
          <button type="button" className="mt-0.5 flex items-center gap-2 text-left text-base font-semibold text-[#F1F5F9] hover:text-[#5EEAD4]" onClick={() => onInspect(a.tileIndex)}>
            <GlyphIcon glyph={tile.glyph} className="h-5 w-5 shrink-0 text-[#E8B75A]" />
            <span className="truncate">
              {tile.flag ? `${tile.flag} ` : ''}
              {tile.name}
            </span>
          </button>
          <p className="text-xs text-[#94A3B8]">
            List price {money(tile.price)} · Reserve {money(reserve)} (50%)
          </p>
        </div>
        <div className="text-right">
          <span className={`font-mono text-2xl font-semibold ${seconds <= 3 ? 'text-[#FCA5A5]' : 'text-[#F2D394]'}`} aria-live="polite">
            {seconds}s
          </span>
        </div>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-[#2A303B]" role="progressbar" aria-label="Time left" aria-valuemin={0} aria-valuemax={AUCTION_DURATION_MS / 1000} aria-valuenow={seconds}>
        <div className="h-full rounded-full bg-[#E8B75A] transition-[width] duration-1000 ease-linear" style={{ width: `${(msLeft / AUCTION_DURATION_MS) * 100}%` }} />
      </div>

      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-[#94A3B8]">{leader ? 'Top bid' : 'Opening bid (reserve)'}</span>
        <span className="font-mono text-lg font-semibold text-[#F1F5F9]">
          {money(leader ? a.highBid : minimumBid(game))}
          {leader && (
            <span className="ml-2 inline-flex items-center gap-1 font-sans text-xs font-normal text-[#CBD5E1]">
              <span className="h-2 w-2 rounded-full" style={{ background: playerColorHex(leader.color) }} aria-hidden="true" />
              {leader.name}
            </span>
          )}
        </span>
      </div>

      {recent.length > 1 && (
        <ol className="space-y-0.5 text-[11px] text-[#94A3B8]">
          {recent.slice(1).map((b) => {
            const p = game.players.find((pl) => pl.id === b.playerId);
            return (
              <li key={b.seq} className="flex justify-between">
                <span>{p.name}</span>
                <span className="font-mono">{money(b.amount)}</span>
              </li>
            );
          })}
        </ol>
      )}

      {shownRows.map((h) => (
        <BidRow key={h.id} game={game} player={h} showName={shownRows.length > 1} dispatch={dispatch} closed={closed} />
      ))}
      <p className="text-[11px] text-[#64748B]">
        Highest bid when the clock runs out buys the site from the bank. {decliner ? `${decliner.name} passed on it and can’t bid. ` : ''}No bid at or above the reserve: it stays unowned.
      </p>
    </div>
  );
}
