/* ============================================================================
   TOURIST TRAP — TURN PANEL
   Roll / end turn and every decision prompt: buy, Payment Drawer, Brass Flight
   Die, Teleférico, Border Control, Souvenir Duty, Clinic, Fast-Travel, Swap
   Itineraries, Emergency Charter, Foreign Jail and the live auction, plus a
   notice when trade offers are waiting for the viewer.
   ============================================================================ */

import { FULL_SET_MULTIPLIER, UTILITY_MULTIPLIERS, VIP_TIERS } from '../../config/economy.js';
import {
  AUCTION_DURATION_MS,
  BORDER_FAIL_FINE,
  BORDER_PASS_ROLL,
  BORDER_PASS_ROLL_FLAGGED,
  FAST_TRAVEL_FEE,
  FAST_TRAVEL_MIN_HUBS,
  MAX_JAIL_ATTEMPTS,
  RED_FLAG_SURCHARGE,
} from '../../config/rules.js';
import { auctionReserve } from '../../engine/auction.js';
import { playerColorHex } from '../../config/theme.js';
import { bailAmount, cashOfPlayer, keepCount, redFlagCount, tileAt } from '../../engine/selectors.js';
import { incomingOffers } from '../../engine/trading.js';
import AuctionPanel from '../auction/AuctionPanel.jsx';
import { GlyphIcon } from '../board/LandmarkGlyph.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

function Prompt({ kicker, title, children, actions, tone = 'accent' }) {
  return (
    <div className={`tt-fade-in rounded-xl border p-3 ${tone === 'warn' ? 'border-[#FBBF24]/40 bg-[#FBBF24]/[0.06]' : 'border-[#5EEAD4]/35 bg-[#5EEAD4]/[0.05]'}`}>
      {kicker && <MicroLabel tone="accent">{kicker}</MicroLabel>}
      {title && <p className="mt-0.5 text-base font-semibold text-[#F1F5F9]">{title}</p>}
      {children && <div className="mt-1 text-sm text-[#CBD5E1]">{children}</div>}
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

function Waiting({ player, text }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-[#2A303B] bg-[#14171D] px-3 py-3 text-sm text-[#94A3B8]">
      <span className="tt-dots inline-flex gap-1" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span>
        <span className="font-semibold" style={{ color: playerColorHex(player.color) }}>
          {player.name}
        </span>{' '}
        {text}
      </span>
    </div>
  );
}

function DecisionPrompt({ game, d, player, decide, onOpenDrawer, onInspect }) {
  const cash = cashOfPlayer(player);
  switch (d.type) {
    case 'payment': {
      const to = d.to.kind === 'player' ? game.players.find((p) => p.id === d.to.id)?.name : d.to.kind === 'pool' ? 'the Lounge pool' : 'the bank';
      return (
        <Prompt
          kicker="Payment due"
          title={`${money(d.amount)} to ${to}`}
          tone={d.category === 'purchase' || d.optional ? 'accent' : 'warn'}
          actions={
            <Button variant="primary" onClick={onOpenDrawer}>
              Open Payment Drawer
            </Button>
          }
        >
          {d.reason}
          {cash < d.amount && <span className="mt-1 block text-[#FCA5A5]">You are {money(d.amount - cash)} short: raise funds or declare bankruptcy.</span>}
        </Prompt>
      );
    }

    case 'buy': {
      const tile = tileAt(game, d.tileIndex);
      const rent = tile.kind === 'attraction' ? tile.rents[0] : null; // the Basic Ticket fee
      return (
        <Prompt
          kicker={d.discount ? 'Festival discount · 20% off' : 'For sale'}
          title={
            <button type="button" className="flex items-center gap-2 text-left hover:text-[#5EEAD4]" onClick={() => onInspect(d.tileIndex)}>
              <GlyphIcon glyph={tile.glyph} className="h-5 w-5 text-[#5EEAD4]" />
              {tile.flag ? `${tile.flag} ` : ''}
              {tile.name}
            </button>
          }
          actions={
            <>
              <Button variant="primary" disabled={cash < d.price} onClick={() => decide('buy')}>
                Buy for {money(d.price)}
              </Button>
              <Button variant="ghost" onClick={() => decide('decline')}>
                Pass
              </Button>
            </>
          }
        >
          {tile.kind === 'attraction' && `${VIP_TIERS[0].name} fee ${money(rent)} per visitor · ${money(rent * FULL_SET_MULTIPLIER)} with the full set. `}
          {tile.kind === 'airport' && `Hub fees grow with every hub you own; ${FAST_TRAVEL_MIN_HUBS}+ unlocks Fast-Travel. `}
          {tile.kind === 'utility' && `Fee = dice roll × ${UTILITY_MULTIPLIERS[1]} (× ${UTILITY_MULTIPLIERS[2]} with both utilities). `}
          {cash < d.price && <span className="text-[#FCA5A5]">Not enough cash: mortgage or sell tiers first.</span>}
          {game.settings.liveAuctions && (
            <span className="mt-1 block text-xs text-[#94A3B8]">
              Pass and it goes to a {AUCTION_DURATION_MS / 1000}-second live auction for the other travelers, opening at {money(auctionReserve(tile))} (50% of list). You can’t bid on a site you passed on.
            </span>
          )}
        </Prompt>
      );
    }

    case 'flightDie': {
      const target = tileAt(game, d.target);
      const here = tileAt(game, d.from);
      return (
        <Prompt
          kicker={d.face === 'flight' ? '✈️ Brass Flight Die' : '🚕 Express Taxi'}
          title={`${d.face === 'flight' ? 'Fly' : 'Hop'} ahead to ${target.name}?`}
          actions={
            <>
              <Button variant="primary" onClick={() => decide('go')}>
                {d.face === 'flight' ? 'Fly there' : 'Hop there'}
              </Button>
              <Button variant="ghost" onClick={() => decide('stay')}>
                Stay at {here.short}
              </Button>
            </>
          }
        >
          {d.target < d.from ? 'You will pass Departure Gate on the way. ' : ''}
          Only the tile you finish on takes effect.
        </Prompt>
      );
    }

    case 'teleferico':
      return (
        <Prompt
          kicker="🚡 La Paz Teleférico"
          title={`Ride the gondola across to ${tileAt(game, d.to).name}?`}
          actions={
            <>
              {keepCount(player, 'teleferico') > 0 && (
                <Button variant="primary" onClick={() => decide('ride-pass')}>
                  Use Teleférico Pass
                </Button>
              )}
              <Button variant={keepCount(player, 'teleferico') > 0 ? 'secondary' : 'primary'} disabled={cash < d.fare} onClick={() => decide('ride-pay')}>
                Ride for {money(d.fare)}
              </Button>
              <Button variant="ghost" onClick={() => decide('stay')}>
                Stay here
              </Button>
            </>
          }
        >
          You landed on the station, so you may ride across to the opposite station.
          <span className="mt-1.5 block rounded-lg border border-[#FBBF24]/35 bg-[#FBBF24]/[0.07] px-2 py-1 text-xs font-medium text-[#FDE68A]">
            No $200 Start allowance: shortcuts bypass customs, even across Departure Gate.
          </span>
        </Prompt>
      );

    case 'border': {
      const flags = redFlagCount(player);
      const need = flags ? BORDER_PASS_ROLL_FLAGGED : BORDER_PASS_ROLL;
      return (
        <Prompt
          kicker="🛂 Border Control"
          title="Fast-track visa or take your chances?"
          tone="warn"
          actions={
            <>
              <Button variant="primary" disabled={cash < d.fee} onClick={() => decide('pay')}>
                Pay {money(d.fee)} visa
              </Button>
              <Button variant="secondary" onClick={() => decide('roll')}>
                Roll 1d6 (need {need}+)
              </Button>
            </>
          }
        >
          A failed roll means secondary inspection: {money(BORDER_FAIL_FINE + RED_FLAG_SURCHARGE * flags)}.
        </Prompt>
      );
    }

    case 'duty':
      return (
        <Prompt
          kicker="🎁 Customs Souvenir Duty"
          title="How would you like to pay?"
          tone="warn"
          actions={
            <>
              <Button variant="secondary" onClick={() => decide('flat')}>
                Flat {money(d.flat)}
              </Button>
              <Button variant="secondary" onClick={() => decide('percent')}>
                10% of cash · {money(d.percent)}
              </Button>
            </>
          }
        />
      );

    case 'clinic':
      return (
        <Prompt
          kicker="🏥 Tropical Clinic"
          title="Pay the hospital bill or take the medevac?"
          tone="warn"
          actions={
            <>
              <Button variant="secondary" disabled={cash < d.bill} onClick={() => decide('pay')}>
                Pay {money(d.bill)}
              </Button>
              <Button variant="secondary" onClick={() => decide('airlift')}>
                Airlift to Departure Gate (no bonus)
              </Button>
            </>
          }
        />
      );

    case 'fastTravel':
      return (
        <Prompt
          kicker="✈️ Airport Fast-Travel"
          title={`Fly to another of your hubs for ${money(d.fee)}?`}
          actions={
            <>
              {d.options.map((i) => (
                <Button key={i} variant="secondary" disabled={cash < d.fee} onClick={() => decide('fly', i)}>
                  Fly to {tileAt(game, i).code}
                </Button>
              ))}
              <Button variant="ghost" onClick={() => decide('stay')}>
                Stay
              </Button>
            </>
          }
        >
          <span className="text-xs text-[#94A3B8]">
            Own {FAST_TRAVEL_MIN_HUBS}+ hubs to fly between your own airports for {money(FAST_TRAVEL_FEE)} · once per turn · No Start bonus
          </span>
        </Prompt>
      );

    case 'swap':
      return (
        <Prompt
          kicker="🔀 Swap Itineraries"
          title="Who do you swap board positions with?"
          actions={d.options.map((id) => {
            const other = game.players.find((p) => p.id === id);
            return (
              <Button key={id} variant="secondary" onClick={() => decide('swap', id)}>
                <span style={{ color: playerColorHex(other.color) }}>●</span> {other.name} · {tileAt(game, other.position).short}
              </Button>
            );
          })}
        />
      );

    case 'charter':
      return (
        <Prompt
          kicker="🌀 Grounded by a hurricane"
          title={`Book an emergency charter for ${money(d.fee)}?`}
          tone="warn"
          actions={
            <>
              <Button variant="primary" disabled={cash < d.fee} onClick={() => decide('pay')}>
                Charter out now
              </Button>
              <Button variant="ghost" onClick={() => decide('stay')}>
                Stay grounded ({d.turnsLeft} turn{d.turnsLeft === 1 ? '' : 's'})
              </Button>
            </>
          }
        />
      );

    default:
      return null;
  }
}

function RollControls({ game, player, dispatch }) {
  const by = player.id;
  const t = game.turn;
  const tile = tileAt(game, player.position);
  if (player.inJail) {
    const bail = bailAmount(player);
    return (
      <Prompt
        kicker="⛓ Foreign Jail"
        title={`Attempt ${player.jailAttempts + 1} of ${MAX_JAIL_ATTEMPTS}`}
        tone="warn"
        actions={
          <>
            <Button variant="primary" onClick={() => dispatch({ type: 'ROLL', by })}>
              🎲 Roll for doubles
            </Button>
            <Button variant="secondary" disabled={cashOfPlayer(player) < bail} onClick={() => dispatch({ type: 'PAY_BAIL', by })}>
              Pay bail {money(bail)}
            </Button>
            {keepCount(player, 'immunity') > 0 && (
              <Button variant="secondary" onClick={() => dispatch({ type: 'USE_IMMUNITY_JAIL', by })}>
                🛡️ Diplomatic Immunity
              </Button>
            )}
          </>
        }
      >
        Roll doubles to walk free. After a 3rd miss bail is due and you move by that roll.
      </Prompt>
    );
  }
  const canGlide = t.rolls === 0 && !t.telefericoUsed && tile.isCorner && keepCount(player, 'teleferico') > 0;
  const label = t.rolls === 0 ? 'Roll the dice' : t.rollAgain ? 'Doubles! Roll again' : 'Red-Eye Sprint: roll again';
  return (
    <div className="space-y-2">
      <Button variant="primary" size="lg" className="w-full" onClick={() => dispatch({ type: 'ROLL', by })}>
        🎲 {label}
      </Button>
      {canGlide && (
        <Button variant="secondary" className="w-full" onClick={() => dispatch({ type: 'USE_TELEFERICO_PASS', by })}>
          🚡 Glide to the opposite corner with a Teleférico Pass · no Start bonus
        </Button>
      )}
    </div>
  );
}

function OffersNotice({ count, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/10 px-3 py-2 text-left text-sm text-[#C7D2FE] hover:border-[#818CF8]/70"
    >
      <span>
        📨 {count} trade offer{count === 1 ? '' : 's'} waiting for you
      </span>
      <span className="text-xs font-medium">Review →</span>
    </button>
  );
}

/** Waiting text for someone else's seat; online seats also say when their traveler is away. */
function waitingText(seatStatus, player, text) {
  const seat = seatStatus?.[player.id];
  if (!seat || seat.online) return text;
  return seat.autopilot ? 'is away: the autopilot keeps their seat moving…' : `${text.replace(/…$/, '')} (reconnecting…)`;
}

/**
 * @param {object} props
 * @param {(player: object) => boolean} [props.isMine] seats this device plays (default: every human)
 * @param {object} [props.seatStatus] online rooms: presence per seat
 */
export default function TurnPanel({ game, dispatch, onOpenDrawer, onInspect, handoffTo, viewerId, onOpenTrades, isMine = (p) => !p.isBot, seatStatus = null }) {
  const front = game.pending[0];
  const current = game.players[game.turn.current];
  const waitingOffers = viewerId ? incomingOffers(game, viewerId).length : 0;

  let body;
  if (front && front.type === 'auction') {
    body = <AuctionPanel game={game} dispatch={dispatch} onInspect={onInspect} isMine={isMine} />;
  } else if (front) {
    const owner = game.players.find((p) => p.id === front.playerId);
    if (!isMine(owner)) body = <Waiting player={owner} text={waitingText(seatStatus, owner, 'is deciding…')} />;
    else {
      const decide = (choice, target) => dispatch({ type: 'DECIDE', by: owner.id, decisionId: front.id, choice, target });
      body = <DecisionPrompt game={game} d={front} player={owner} decide={decide} onOpenDrawer={onOpenDrawer} onInspect={onInspect} />;
    }
  } else if (!isMine(current)) {
    body = <Waiting player={current} text={waitingText(seatStatus, current, game.turn.phase === 'postRoll' ? 'is managing their portfolio…' : 'is on the move…')} />;
  } else if (game.turn.phase === 'preRoll') {
    body = <RollControls game={game} player={current} dispatch={dispatch} />;
  } else if (game.turn.phase === 'postRoll') {
    body = (
      <div className="space-y-2">
        <Button variant="primary" size="lg" className="w-full" onClick={() => dispatch({ type: 'END_TURN', by: current.id })}>
          End turn
        </Button>
        <p className="text-center text-xs text-[#64748B]">Upgrade full sets, mortgage or exchange bills any time before you hand over.</p>
      </div>
    );
  } else {
    body = <Waiting player={current} text="is moving…" />;
  }

  return (
    <div className="space-y-2">
      {handoffTo && (
        <div className="rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/10 px-3 py-2 text-sm text-[#C7D2FE]">
          Pass the device to <span className="font-semibold">{handoffTo}</span>.
        </div>
      )}
      {body}
      {game.lastError && <p className="tt-fade-in rounded-lg bg-[#2A1517] px-3 py-1.5 text-xs text-[#FCA5A5]">{game.lastError.message}</p>}
      {waitingOffers > 0 && <OffersNotice count={waitingOffers} onOpen={onOpenTrades} />}
    </div>
  );
}
