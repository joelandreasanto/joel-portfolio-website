/* ============================================================================
   TOURIST TRAP — TRADES TAB
   The viewer's side of the Trade & Offer Table: offers waiting for them
   (accept / counter / decline), their own open offers (withdraw), the rest
   of the public table, and the Free-Stay Vouchers they hold or issued.
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import { siteLabel, vouchersHeldBy, vouchersIssuedBy } from '../../engine/selectors.js';
import { incomingOffers, offerProblem, outgoingOffers, roundsLeft } from '../../engine/trading.js';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import OfferSummary from './OfferSummary.jsx';

function expiry(game, offer) {
  const left = roundsLeft(game, offer);
  return left === 0 ? 'Last round to answer' : `Open ${left} more round${left === 1 ? '' : 's'}`;
}

function Name({ game, id }) {
  const p = game.players.find((pl) => pl.id === id);
  return (
    <span className="inline-flex items-center gap-1 font-medium text-[#F1F5F9]">
      <span className="h-2 w-2 rounded-full" style={{ background: playerColorHex(p.color) }} aria-hidden="true" />
      {p.name}
    </span>
  );
}

function OfferCard({ game, offer, viewerId, header, children }) {
  return (
    <li className="tt-fade-in space-y-2 rounded-xl border border-[#2A303B] bg-[#14171D] p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[#94A3B8]">
        <span>{header}</span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">{expiry(game, offer)}</span>
      </div>
      <OfferSummary game={game} offer={offer} viewerId={viewerId} />
      {children}
    </li>
  );
}

export default function TradeInbox({ game, viewerId, canAct, onNewOffer, onCounter, onRespond, onWithdraw }) {
  const incoming = viewerId ? incomingOffers(game, viewerId) : [];
  const outgoing = viewerId ? outgoingOffers(game, viewerId) : [];
  const others = game.trades.filter((t) => t.from !== viewerId && t.to !== viewerId);
  const held = viewerId ? vouchersHeldBy(game, viewerId) : [];
  const issued = viewerId ? vouchersIssuedBy(game, viewerId) : [];
  const partners = game.players.filter((p) => p.id !== viewerId && !p.bankrupt);
  const empty = !incoming.length && !outgoing.length && !others.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <MicroLabel>Trade & Offer Table</MicroLabel>
        {viewerId && (
          <Button size="sm" variant="primary" disabled={!canAct || !partners.length} onClick={() => onNewOffer(null)}>
            🤝 New offer
          </Button>
        )}
      </div>

      {empty && (
        <p className="text-sm leading-relaxed text-[#64748B]">
          No open offers. Propose a deal to anyone, whoever’s turn it is: sites, cash, Teleférico Passes, Diplomatic Immunity or free-visit vouchers. Offers stay open for up to 3 rounds.
        </p>
      )}

      {incoming.length > 0 && (
        <section className="space-y-2">
          <MicroLabel tone="accent">Waiting for you · {incoming.length}</MicroLabel>
          <ul className="space-y-2">
            {incoming.map((offer) => {
              const problem = offerProblem(game, offer, { checkCash: true });
              return (
                <OfferCard
                  key={offer.id}
                  game={game}
                  offer={offer}
                  viewerId={viewerId}
                  header={
                    <>
                      <Name game={game} id={offer.from} /> {offer.counterOf ? 'counters your offer' : 'makes you an offer'}
                    </>
                  }
                >
                  {problem && <p className="text-xs text-[#FCA5A5]">{problem}</p>}
                  {canAct && (
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="primary" disabled={Boolean(problem)} onClick={() => onRespond(offer, 'accept')}>
                        Accept
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => onCounter(offer)}>
                        Counter
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => onRespond(offer, 'decline')}>
                        Decline
                      </Button>
                    </div>
                  )}
                </OfferCard>
              );
            })}
          </ul>
        </section>
      )}

      {outgoing.length > 0 && (
        <section className="space-y-2">
          <MicroLabel>Your open offers</MicroLabel>
          <ul className="space-y-2">
            {outgoing.map((offer) => (
              <OfferCard
                key={offer.id}
                game={game}
                offer={offer}
                viewerId={viewerId}
                header={
                  <>
                    Waiting for <Name game={game} id={offer.to} />
                  </>
                }
              >
                {canAct && (
                  <Button size="sm" variant="ghost" onClick={() => onWithdraw(offer)}>
                    Withdraw
                  </Button>
                )}
              </OfferCard>
            ))}
          </ul>
        </section>
      )}

      {others.length > 0 && (
        <section className="space-y-2">
          <MicroLabel tone="dim">Elsewhere on the table</MicroLabel>
          <ul className="space-y-2">
            {others.map((offer) => (
              <OfferCard
                key={offer.id}
                game={game}
                offer={offer}
                viewerId={viewerId}
                header={
                  <>
                    <Name game={game} id={offer.from} /> → <Name game={game} id={offer.to} />
                  </>
                }
              />
            ))}
          </ul>
        </section>
      )}

      {(held.length > 0 || issued.length > 0) && (
        <section className="space-y-1.5 border-t border-[#2A303B] pt-3">
          <MicroLabel>Free-Stay Vouchers</MicroLabel>
          <ul className="space-y-1 text-xs">
            {held.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-1 text-[#F2D394]">
                🎟️ You visit {siteLabel(game.board.tiles[v.tileIndex])} free {v.uses}× more <span className="text-[#64748B]">· from</span>{' '}
                <Name game={game} id={v.issuerId} />
              </li>
            ))}
            {issued.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-1 text-[#CBD5E1]">
                🎟️ <Name game={game} id={v.holderId} /> visits your {siteLabel(game.board.tiles[v.tileIndex])} free {v.uses}× more
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
