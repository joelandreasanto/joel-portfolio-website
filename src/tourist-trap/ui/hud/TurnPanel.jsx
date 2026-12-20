/* ============================================================================
   TOURIST TRAP — TURN PANEL
   Roll / end turn and every decision prompt: buy, Payment Drawer, Brass Flight
   Die, Teleférico, Border Control, Souvenir Duty, Clinic, Fast-Travel, Swap
   Itineraries, Emergency Charter, Foreign Jail and the live auction, plus a
   notice when trade offers are waiting for the viewer.

   Patch 4A: every choice names its trigger at the top and shows ownership
   and the immediate cost on each button (ChoiceButton); the hand-walked
   move (Step / Walk to the destination / Auto-Move); the active card draw,
   the face-up card with its Continue button and the taxi / exchange fare
   (Roll for Fare, then Pay); End Turn waits for the traveler.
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
import { CARD_BY_ID } from '../../engine/cardEffects.js';
import { motionPath } from '../../engine/movement.js';
import { cardActionLabel, fareCopy, tilePreview, tileTitle } from '../../engine/previews.js';
import { playerColorHex } from '../../config/theme.js';
import { bailAmount, cashOfPlayer, departureBonus, keepCount, redFlagCount, tileAt } from '../../engine/selectors.js';
import { incomingOffers } from '../../engine/trading.js';
import AuctionPanel from '../auction/AuctionPanel.jsx';
import { GlyphIcon } from '../board/LandmarkGlyph.jsx';
import Button from '../common/Button.jsx';
import ChoiceButton from '../common/ChoiceButton.jsx';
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
      const flight = d.face === 'flight';
      const go = tilePreview(game, player.id, d.target);
      const stay = tilePreview(game, player.id, d.from, { diceTotal: d.diceTotal });
      const passes = d.target < d.from;
      return (
        <Prompt kicker={flight ? '✈️ Brass Flight Die · Flight face' : '🚕 Brass Flight Die · Express Taxi face'} title={`${flight ? 'Fly' : 'Hop'} ahead or stay?`}>
          <div className="mt-2 space-y-2">
            <ChoiceButton
              primary
              label={`${flight ? 'Fly' : 'Hop'} to ${tileTitle(target)}`}
              detail={`${go.summary}${passes ? ` · passes Departure Gate (+${money(departureBonus(game))})` : ''}`}
              tone={go.tone}
              onClick={() => decide('go')}
            />
            <ChoiceButton label={`Stay on ${tileTitle(here)}`} detail={stay.summary} tone={stay.tone} onClick={() => decide('stay')} />
          </div>
          <span className="mt-2 block text-xs text-[#94A3B8]">Only the tile you finish on takes effect.</span>
        </Prompt>
      );
    }

    case 'teleferico': {
      const dest = tileAt(game, d.to);
      const station = tileAt(game, d.station);
      const hasPass = keepCount(player, 'teleferico') > 0;
      const rideDetail = `${tileTitle(dest)} · opposite station, no fee there · no Start allowance`;
      return (
        <Prompt kicker="🚡 La Paz Teleférico · you landed on a station" title="Ride the gondola or stay?">
          <div className="mt-2 space-y-2">
            {hasPass && <ChoiceButton primary label={`Ride to ${tileTitle(dest)} with your Pass`} detail={`${rideDetail} · free with the Pass`} tone="good" onClick={() => decide('ride-pass')} />}
            <ChoiceButton
              primary={!hasPass}
              disabled={cash < d.fare}
              label={`Ride to ${tileTitle(dest)} · ${money(d.fare)} fare`}
              detail={cash < d.fare ? `You need ${money(d.fare)} in cash` : rideDetail}
              tone="fee"
              onClick={() => decide('ride-pay')}
            />
            <ChoiceButton label={`Stay on ${tileTitle(station)}`} detail={tilePreview(game, player.id, d.station).summary} tone="free" onClick={() => decide('stay')} />
          </div>
        </Prompt>
      );
    }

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

    case 'fastTravel': {
      const from = tileAt(game, d.from);
      return (
        <Prompt kicker={`✈️ Airport Hub · you landed on your own hub ${from.code}`} title={`Fast-Travel to another of your hubs for ${money(d.fee)}?`}>
          <div className="mt-2 space-y-2">
            {d.options.map((i) => (
              <ChoiceButton
                key={i}
                disabled={cash < d.fee}
                label={`Fly to ${tileTitle(tileAt(game, i))}`}
                detail={`Owned by you · ${money(d.fee)} boarding fee · no Start allowance`}
                tone="fee"
                onClick={() => decide('fly', i)}
              />
            ))}
            <ChoiceButton label={`Stay at ${tileTitle(from)}`} detail="Owned by you · no fee" tone="own" onClick={() => decide('stay')} />
          </div>
          <span className="mt-2 block text-xs text-[#94A3B8]">
            Own {FAST_TRAVEL_MIN_HUBS}+ hubs to fly between your own airports for {money(FAST_TRAVEL_FEE)} · once per turn · No Start bonus
          </span>
        </Prompt>
      );
    }

    case 'swap':
      return (
        <Prompt kicker="🔀 Swap Itineraries card" title="Who do you swap board positions with?">
          <div className="mt-2 space-y-2">
            {d.options.map((id) => {
              const other = game.players.find((p) => p.id === id);
              const there = tilePreview(game, player.id, other.position);
              return (
                <ChoiceButton
                  key={id}
                  label={
                    <>
                      <span style={{ color: playerColorHex(other.color) }}>●</span> Swap with {other.name}
                    </>
                  }
                  detail={`You move to ${tileTitle(tileAt(game, other.position))} · ${there.summary} (no fee on a swap)`}
                  tone={there.tone}
                  onClick={() => decide('swap', id)}
                />
              );
            })}
          </div>
        </Prompt>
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

    case 'drawCard': {
      const pass = d.deck === 'boardingPass';
      return (
        <Prompt
          kicker={pass ? '🎫 Boarding Pass tile' : '📔 Travel Diary tile'}
          title={`Draw a ${pass ? 'Boarding Pass' : 'Travel Diary'} card`}
          actions={
            <Button variant="primary" onClick={() => decide('draw')}>
              {pass ? '🎫' : '📔'} Draw the card
            </Button>
          }
        >
          Click the glowing deck on the board, or draw here.
        </Prompt>
      );
    }

    case 'card': {
      const card = CARD_BY_ID[d.cardId];
      if (!card) return null;
      return (
        <Prompt
          kicker={d.deck === 'boardingPass' ? '🎫 Boarding Pass' : '📔 Travel Diary'}
          title={card.title}
          actions={
            <Button variant="primary" onClick={() => decide('continue')}>
              {cardActionLabel(game, player.id, card)}
            </Button>
          }
        >
          {card.text}
        </Prompt>
      );
    }

    case 'fare':
      return <FarePrompt game={game} d={d} decide={decide} />;

    default:
      return null;
  }
}

function FarePrompt({ game, d, decide }) {
  const copy = fareCopy(game, d);
  return (
    <Prompt
      kicker={copy.kicker}
      title={d.rolled ? `Fare: ${money(d.rolled.fee)}` : copy.title}
      tone="warn"
      actions={
        d.rolled ? (
          <Button variant="primary" onClick={() => decide('pay')}>
            Pay {money(d.rolled.fee)}
          </Button>
        ) : (
          <Button variant="primary" onClick={() => decide('roll')}>
            🎲 Roll for Fare
          </Button>
        )
      }
    >
      {d.rolled ? `Rolled ${d.rolled.dice.join(' + ')} → ${copy.formula.replace(/^\S+/, String(d.rolled.pips))} = ${money(d.rolled.fee)}.` : copy.story}
    </Prompt>
  );
}

/** Patch 4A: the hand-walked dice move. */
function StepControls({ game, player, dispatch, autoMove, onSetAutoMove }) {
  const path = motionPath(game);
  if (!path.length) return null;
  const dest = path[path.length - 1];
  const preview = tilePreview(game, player.id, dest, { diceTotal: game.turn.motion?.diceTotal });
  const by = player.id;
  return (
    <Prompt kicker={`🚶 Walk your roll · ${path.length} tile${path.length === 1 ? '' : 's'} to go`} title={`Destination: ${tileTitle(tileAt(game, dest))}`}>
      <span className="block text-xs text-[#CBD5E1]">{preview.summary}</span>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => dispatch({ type: 'STEP', by })} title="Space or → also steps">
          Step ▶ <span className="hidden font-mono text-[10px] opacity-70 sm:inline">Space</span>
        </Button>
        {path.length > 1 && (
          <Button variant="secondary" onClick={() => dispatch({ type: 'STEP', by, all: true })} title="Enter also walks all the way">
            Walk to {tileAt(game, dest).short} <span className="hidden font-mono text-[10px] opacity-70 sm:inline">Enter</span>
          </Button>
        )}
      </div>
      <p className="mt-2 text-[11px] text-[#94A3B8]">Or click the next tile (or the glowing destination) on the board.</p>
      {onSetAutoMove && (
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
          <input type="checkbox" checked={autoMove} onChange={(e) => onSetAutoMove(e.target.checked)} className="h-4 w-4 accent-[#5EEAD4]" />
          Auto-Move (walk every roll automatically)
        </label>
      )}
    </Prompt>
  );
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
export default function TurnPanel({ game, dispatch, onOpenDrawer, onInspect, handoffTo, viewerId, onOpenTrades, isMine = (p) => !p.isBot, seatStatus = null, autoMove = false, onSetAutoMove = null }) {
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
    body = (
      <div className="space-y-2">
        <RollControls game={game} player={current} dispatch={dispatch} />
        {onSetAutoMove && (
          <label className="flex cursor-pointer items-center justify-center gap-2 text-xs text-[#94A3B8]">
            <input type="checkbox" checked={autoMove} onChange={(e) => onSetAutoMove(e.target.checked)} className="h-3.5 w-3.5 accent-[#5EEAD4]" />
            Auto-Move
          </label>
        )}
      </div>
    );
  } else if (game.turn.phase === 'moving') {
    body = <StepControls game={game} player={current} dispatch={dispatch} autoMove={autoMove} onSetAutoMove={onSetAutoMove} />;
  } else if (game.turn.phase === 'postRoll') {
    const here = tileAt(game, current.position);
    body = (
      <div className="space-y-2">
        <p className="text-center text-xs text-[#94A3B8]">
          Standing on <span className="font-semibold text-[#E2E8F0]">{tileTitle(here)}</span>. Take your time: inspect the board, upgrade VIP tiers, mortgage or propose a trade.
        </p>
        <Button variant="primary" size="lg" className="w-full" onClick={() => dispatch({ type: 'END_TURN', by: current.id })}>
          End turn ⏭
        </Button>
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
