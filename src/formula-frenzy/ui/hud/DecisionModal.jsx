import React, { useEffect, useRef, useState } from 'react';
import { UPGRADE_TIERS } from '../../config/economy.js';
import { AUCTION_BID_INCREMENT, AUCTION_DURATION_MS } from '../../config/rules.js';
import { soundEngine } from '../../audio/soundEngine.js';
import { formatMoney } from '../../engine/banking.js';
import { getPlayerById } from '../../engine/selectors.js';

/**
 * 10-Second Live Bidding Frenzy Modal (exact Tourist Trap style):
 * - Starts at 50% reserve of list price
 * - Strictly lasts 10.0 seconds with live countdown bar
 * - Declining player is excluded and cannot bid
 * - All eligible human drivers can place +$5, +$20, +$50 bids live while AI bots compete!
 */
function LiveAuctionModal({ state, auction, dispatch, localPlayerId }) {
  const tile = state.board[auction.tileIndex];
  const decliner = getPlayerById(state, auction.declinerId);
  const highBidder = auction.highBidderId ? getPlayerById(state, auction.highBidderId) : null;
  const minBid = auction.highBidderId ? auction.highBid + AUCTION_BID_INCREMENT : auction.reserve;

  const [remainingMs, setRemainingMs] = useState(AUCTION_DURATION_MS);
  const resolvedRef = useRef(false);
  const lastSecRef = useRef(10);

  // Strict 10-second live countdown from the moment this auction opens
  useEffect(() => {
    resolvedRef.current = false;
    const startedAt = performance.now();
    const timer = setInterval(() => {
      const left = Math.max(0, AUCTION_DURATION_MS - (performance.now() - startedAt));
      setRemainingMs(left);
      const sec = Math.ceil(left / 1000);
      if (sec <= 3 && sec > 0 && sec !== lastSecRef.current) {
        lastSecRef.current = sec;
        soundEngine.playAuctionTick();
      }
      if (left <= 0 && !resolvedRef.current) {
        resolvedRef.current = true;
        clearInterval(timer);
        // In offline mode or as online table host, resolve the auction!
        if (!localPlayerId || state.isTableHost) {
          dispatch({ type: 'RESOLVE_AUCTION' });
        }
      }
    }, 60);
    return () => clearInterval(timer);
  }, [auction.openedAtSeq, localPlayerId, state.isTableHost, dispatch]);

  const eligibleHumans = (auction.bidders || [])
    .map((id) => getPlayerById(state, id))
    .filter((p) => p && !p.isBot && !p.bankrupt && (!localPlayerId || p.id === localPlayerId));

  const pct = Math.max(0, Math.min(100, (remainingMs / AUCTION_DURATION_MS) * 100));
  const secsLabel = (remainingMs / 1000).toFixed(1);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-3xl border border-[#F59E0B]/70 bg-[#17140E] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#F59E0B]/20 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#FDE68A]">
            10s Live Bidding Frenzy
          </span>
          <span className={`font-mono text-lg font-bold ${remainingMs <= 3000 ? 'text-[#F43F5E]' : 'text-[#FBBF24]'}`}>
            {secsLabel}s
          </span>
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-2 w-full rounded-full bg-[#262117] overflow-hidden">
          <div
            className="h-full transition-all duration-75"
            style={{
              width: `${pct}%`,
              backgroundColor: remainingMs <= 3000 ? '#F43F5E' : '#F59E0B',
            }}
          />
        </div>

        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold text-[#F8FAFC]">{tile.name}</h3>
            <div className="text-xs text-[#94A3B8]">
              List {formatMoney(tile.price)} · Opens at 50% ({formatMoney(auction.reserve)})
            </div>
          </div>
          {decliner && (
            <span className="rounded-lg border border-[#332B1D] bg-[#0F0D09] px-2 py-1 text-[10px] text-[#94A3B8]">
              {decliner.name} declined (excluded)
            </span>
          )}
        </div>

        {/* Current High Bid Box */}
        <div className="rounded-2xl border border-[#2C2519] bg-[#0F0D09] p-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
              {highBidder ? 'Highest Bid' : 'Starting Reserve'}
            </div>
            <div className="text-2xl font-mono font-bold text-[#5EEAD4]">
              {highBidder ? formatMoney(auction.highBid) : formatMoney(auction.reserve)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">Leading</div>
            <div className="text-sm font-semibold" style={{ color: highBidder?.colorHex || '#94A3B8' }}>
              {highBidder ? highBidder.name : 'No bids yet'}
            </div>
          </div>
        </div>

        {/* Live Bid Buttons for Eligible Human Drivers */}
        {eligibleHumans.length > 0 ? (
          <div className="space-y-2.5">
            {eligibleHumans.map((h) => {
              const isLeading = auction.highBidderId === h.id;
              return (
                <div
                  key={h.id}
                  className="rounded-xl border border-[#2A2318] bg-[#12100B] p-2.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: h.colorHex }} />
                    <span className="font-semibold text-[#F8FAFC]">{h.name}</span>
                    <span className="font-mono text-[11px] text-[#94A3B8]">({formatMoney(h.cash)})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isLeading ? (
                      <span className="rounded-lg bg-[#5EEAD4]/15 px-2.5 py-1 text-[11px] font-semibold text-[#5EEAD4]">
                        You lead!
                      </span>
                    ) : (
                      [0, 15, 45].map((extra) => {
                        const amt = minBid + extra;
                        const label = extra === 0 ? `Bid $${amt}` : `+$${extra + AUCTION_BID_INCREMENT} ($${amt})`;
                        const ok = h.cash >= amt && remainingMs > 0;
                        return (
                          <button
                            key={extra}
                            type="button"
                            disabled={!ok}
                            onClick={() => dispatch({ type: 'PLACE_BID', playerId: h.id, amount: amt })}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                              ok
                                ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B0E14] cursor-pointer'
                                : 'bg-[#262117] text-[#64748B] cursor-not-allowed'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center font-mono text-xs text-[#94A3B8] py-1">
            {decliner && (!localPlayerId || localPlayerId === decliner.id)
              ? 'You declined this property — watching rivals bid for 10s…'
              : 'Rival drivers are bidding…'}
          </div>
        )}
      </div>
    </div>
  );
}

export function DecisionModal({ state, dispatch, isMovingAnim, localPlayerId = null }) {
  if (isMovingAnim || !state.pending.length) return null;
  const top = state.pending[0];

  if (top.kind === 'auction') {
    return (
      <LiveAuctionModal
        key={top.openedAtSeq}
        state={state}
        auction={top}
        dispatch={dispatch}
        localPlayerId={localPlayerId}
      />
    );
  }

  const driver = getPlayerById(state, top.playerId);
  if (!driver) return null;

  const isLocalOwner = !localPlayerId || localPlayerId === top.playerId;
  if ((driver.isBot || !isLocalOwner) && top.kind !== 'cardReveal') return null;

  if (top.kind === 'cardReveal') {
    const isStewards = top.card.deck === 'stewards';
    const canClickDismiss = !localPlayerId || isLocalOwner || (driver.isBot && state.isTableHost !== false);
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        onClick={() => {
          if (canClickDismiss && driver.isBot) {
            dispatch({ type: 'ACKNOWLEDGE_CARD' });
          }
        }}
      >
        <div
          onClick={(e) => {
            e.stopPropagation();
            if (canClickDismiss) {
              dispatch({ type: 'ACKNOWLEDGE_CARD' });
            }
          }}
          className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl space-y-4 transition ${
            canClickDismiss ? 'cursor-pointer hover:scale-[1.01]' : ''
          } ${
            isStewards
              ? 'border-[#F43F5E]/60 bg-[#1B1218]'
              : 'border-[#F59E0B]/60 bg-[#1B1710]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest ${
                isStewards ? 'bg-[#F43F5E]/20 text-[#FDA4AF]' : 'bg-[#F59E0B]/20 text-[#FDE68A]'
              }`}
            >
              {isStewards ? 'Race Control · Stewards' : 'Team Radio · Paddock'}
            </span>
            <span className="text-xs text-[#94A3B8]">{driver.name}</span>
          </div>

          <h3 className="text-xl font-semibold text-[#F8FAFC]">{top.card.title}</h3>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">{top.card.text}</p>

          {driver.isBot || !isLocalOwner ? (
            <div className="pt-2 flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
              <span>{driver.name} drew this card</span>
              {canClickDismiss && <span className="text-[#5EEAD4]">Click card to continue</span>}
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dispatch({ type: 'ACKNOWLEDGE_CARD' });
              }}
              className={`w-full rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer ${
                isStewards
                  ? 'bg-[#F43F5E] hover:bg-[#FB7185] text-white'
                  : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B0E14]'
              }`}
            >
              Carry Out Ruling →
            </button>
          )}
        </div>
      </div>
    );
  }

  if (top.kind === 'buyOffer') {
    const tile = state.board[top.tileIndex];
    const canAfford = driver.cash >= top.price;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
        <div className="w-full max-w-md rounded-3xl border border-[#2A303B] bg-[#131823] p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white"
              style={{ backgroundColor: `${tile.color}33`, color: tile.color, border: `1px solid ${tile.color}66` }}
            >
              {tile.setName || (tile.type === 'fuelDepot' ? 'Fuel Depot Hub' : 'Technical Utility')}
            </span>
            <span className="font-mono text-xs text-[#94A3B8]">Section #{tile.index}</span>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-[#F8FAFC]">{tile.name}</h3>
            {tile.country && (
              <div className="text-xs text-[#94A3B8]">
                {tile.country} · {tile.lengthKm} km
              </div>
            )}
            <p className="mt-1.5 text-xs text-[#CBD5E1] leading-relaxed">{tile.note}</p>
          </div>

          {tile.type === 'circuit' && (
            <div className="rounded-xl border border-[#222938] bg-[#0D111A] p-3 space-y-1 text-xs">
              {UPGRADE_TIERS.map((tier) => (
                <div key={tier.level} className="flex justify-between text-[#94A3B8]">
                  <span>{tier.name}</span>
                  <span className="font-mono text-[#E2E8F0]">${tile.fees[tier.level]}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl bg-[#0D111A] border border-[#222938] px-3.5 py-2.5 text-xs">
            <span className="text-[#94A3B8]">Purchase Price</span>
            <span className="font-mono text-base font-semibold text-[#5EEAD4]">{formatMoney(top.price)}</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => dispatch({ type: 'DECLINE_PROPERTY' })}
              className="rounded-xl border border-[#334155] bg-[#1A202D] hover:bg-[#232B3C] py-2.5 text-xs font-medium text-[#CBD5E1] transition cursor-pointer"
            >
              {state.settings.liveAuctions ? 'Decline → 10s Auction' : 'Pass'}
            </button>
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => dispatch({ type: 'BUY_PROPERTY' })}
              className={`rounded-xl py-2.5 text-xs font-semibold transition ${
                canAfford
                  ? 'bg-[#5EEAD4] hover:bg-[#2DD4BF] text-[#0B0E14] cursor-pointer'
                  : 'bg-[#1F2633] text-[#64748B] cursor-not-allowed'
              }`}
            >
              {canAfford ? `Acquire (${formatMoney(top.price)})` : 'Insufficient Cash'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (top.kind === 'wetTyresOffer') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
        <div className="w-full max-w-sm rounded-3xl border border-[#38BDF8]/50 bg-[#101926] p-6 shadow-2xl space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-widest text-[#38BDF8]">Pit Wall Strategy Call</div>
          <h3 className="text-lg font-semibold text-[#F8FAFC]">Box for Wet Tyres?</h3>
          <p className="text-xs text-[#CBD5E1] leading-relaxed">
            You are passing Pit Lane with wet weather active. Fitting Wet Tyres for <strong>${top.cost}</strong> removes the -1 rain grip penalty and prevents aquaplaning until clear skies return.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => dispatch({ type: 'SKIP_WET_TYRES' })}
              className="rounded-xl border border-[#334155] bg-[#172131] py-2.5 text-xs text-[#CBD5E1] cursor-pointer"
            >
              Stay on Slicks
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'BUY_WET_TYRES' })}
              className="rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] py-2.5 text-xs font-semibold text-[#0B0E14] cursor-pointer"
            >
              Fit Wets (${top.cost})
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (top.kind === 'debt') {
    const cleared = driver.cash >= 0;
    return (
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-lg rounded-2xl border border-[#F43F5E]/70 bg-[#1D1218]/96 backdrop-blur-md p-4 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#FDA4AF]">
              Budget Deficit ({driver.name}): {formatMoney(driver.cash)}
            </div>
            <div className="text-[11px] text-[#CBD5E1]">
              {cleared
                ? 'Deficit cleared! Click below to stay in the race.'
                : 'Open Portfolio or click your owned circuits to sell upgrades or mortgage properties.'}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cleared ? (
              <button
                type="button"
                onClick={() => dispatch({ type: 'RESOLVE_DEBT' })}
                className="rounded-xl bg-[#5EEAD4] px-3.5 py-2 text-xs font-semibold text-[#0B0E14] cursor-pointer"
              >
                Continue Race
              </button>
            ) : (
              <button
                type="button"
                onClick={() => dispatch({ type: 'DECLARE_BANKRUPTCY' })}
                className="rounded-xl bg-[#F43F5E] hover:bg-[#FB7185] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Retire (Bankrupt)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
