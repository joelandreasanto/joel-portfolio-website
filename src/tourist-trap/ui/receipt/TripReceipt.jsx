/* ============================================================================
   TOURIST TRAP — TRIP RECEIPT (Section 10)
   The end-of-game summary as a vintage thermal receipt: winner banner, final
   net-worth rankings, the four travel awards and trip totals, followed by
   the Net Worth Over Time chart.
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import { formatAwardValue, tripAwards } from '../../engine/awards.js';
import TokenBadge from '../board/TokenPiece.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import Modal from '../common/Modal.jsx';
import NetWorthChart from './NetWorthChart.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

function Line({ label, children }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="shrink-0 uppercase tracking-wider opacity-70">{label}</span>
      <span className="tt-receipt-leader" aria-hidden="true" />
      <span className="min-w-0 text-right font-semibold">{children}</span>
    </div>
  );
}

function Dot({ player }) {
  return <span className="inline-block h-2 w-2 shrink-0 rounded-full ring-1 ring-[#2B2418]/30" style={{ background: playerColorHex(player.color) }} aria-hidden="true" />;
}

function Rule() {
  return <div className="tt-receipt-rule my-3" role="presentation" />;
}

const FINISH = { lastStanding: 'Last traveler standing', ended: 'Trip ended early · ranked by net worth' };

export default function TripReceipt({ open, onClose, game, onNewTrip }) {
  if (!open) return null;
  const byId = (id) => game.players.find((p) => p.id === id);
  const winner = byId(game.winner);
  const standings = game.finalStandings || [];
  const awards = tripAwards(game);
  const sum = (key) => game.players.reduce((s, p) => s + (p.stats[key] || 0), 0);
  const departed = new Date(game.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  const shape = game.settings.sides === 6 ? 'Grand Tour Hexagon' : 'Classic Square';

  return (
    <Modal open={open} onClose={onClose} kicker="End of trip" title="Trip Receipt" width="max-w-2xl">
      <div className="space-y-6">
        <div className="mx-auto max-w-md px-1 pt-3">
          <article className="tt-receipt rounded-sm px-5 pb-6 pt-5 font-mono text-[12px] leading-relaxed shadow-xl shadow-black/40 sm:px-7">
            <header className="text-center">
              <p className="text-lg font-extrabold tracking-[0.3em]">TOURIST TRAP</p>
              <p className="text-[11px] tracking-[0.35em] opacity-70">TRIP RECEIPT</p>
            </header>
            <Rule />
            <div className="space-y-0.5">
              <Line label="Trip no.">{game.id.toUpperCase()}</Line>
              <Line label="Departed">{departed}</Line>
              <Line label="Board">
                {shape} · {game.board.size} tiles
              </Line>
              <Line label="Rounds">{game.turn.round}</Line>
              <Line label="Travelers">{game.players.length}</Line>
            </div>
            <p className="mt-1 text-center text-[11px] opacity-70">{FINISH[game.endReason] || ''}</p>
            <Rule />

            {winner && (
              <div className="flex items-center justify-center gap-3 py-1">
                <TokenBadge token={winner.token} color={playerColorHex(winner.color)} size={44} active />
                <div>
                  <span className="tt-stamp-in inline-block -rotate-6 rounded border-2 border-[#9B2C2C] px-2 py-0.5 text-[11px] font-bold tracking-[0.3em] text-[#9B2C2C]">WINNER</span>
                  <p className="mt-1 text-base font-bold">{winner.name}</p>
                </div>
              </div>
            )}
            <Rule />

            <p className="mb-1 text-[11px] font-bold tracking-[0.25em]">FINAL NET WORTH</p>
            <ol className="space-y-0.5">
              {standings.map((s) => {
                const p = byId(s.id);
                return (
                  <li key={s.id} className="flex items-baseline gap-2">
                    <span className="w-5 shrink-0 opacity-60">{s.place}.</span>
                    <Dot player={p} />
                    <span className="min-w-0 truncate">{s.name}</span>
                    <span className="tt-receipt-leader" aria-hidden="true" />
                    <span className="shrink-0 font-semibold">{s.bankrupt ? `BANKRUPT R${s.round}` : money(s.worth)}</span>
                  </li>
                );
              })}
            </ol>
            <Rule />

            <p className="mb-1 text-[11px] font-bold tracking-[0.25em]">TRAVEL AWARDS</p>
            <ul className="space-y-2">
              {awards.map((a) => (
                <li key={a.id}>
                  <div className="flex items-baseline gap-2">
                    <span aria-hidden="true">{a.icon}</span>
                    <span className="font-bold">{a.title}</span>
                  </div>
                  <p className="pl-6 text-[11px] opacity-70">{a.blurb}</p>
                  <div className="flex items-baseline gap-2 pl-6">
                    {a.winners.length ? (
                      <>
                        <span className="flex min-w-0 flex-wrap items-center gap-x-2">
                          {a.winners.map((id) => (
                            <span key={id} className="inline-flex items-center gap-1">
                              <Dot player={byId(id)} />
                              {byId(id).name}
                            </span>
                          ))}
                          {a.winners.length > 1 && <span className="opacity-60">(tie)</span>}
                        </span>
                        <span className="tt-receipt-leader" aria-hidden="true" />
                        <span className="shrink-0 font-semibold">{formatAwardValue(a, a.best)}</span>
                      </>
                    ) : (
                      <span className="opacity-60">Unclaimed this trip</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <Rule />

            <div className="space-y-0.5">
              <Line label="Deals made">{sum('tradesMade') / 2}</Line>
              <Line label="Auctions won">{sum('auctionsWon')}</Line>
              <Line label="Lounge jackpots">{sum('jackpotsWon')}</Line>
              <Line label="Visitor fees paid">{money(sum('rentCollected'))}</Line>
            </div>
            <Rule />
            <div className="tt-barcode" aria-hidden="true" />
            <p className="mt-2 text-center text-[11px] tracking-[0.2em] opacity-70">THANK YOU FOR TRAVELING</p>
          </article>
        </div>

        <section className="rounded-2xl border border-[#2A303B] bg-[#14171D] p-3">
          <MicroLabel>Net worth over time</MicroLabel>
          <div className="mt-2">
            <NetWorthChart game={game} />
          </div>
        </section>

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Back to the board
          </Button>
          <Button variant="primary" onClick={onNewTrip}>
            Plan a new trip
          </Button>
        </div>
      </div>
    </Modal>
  );
}
