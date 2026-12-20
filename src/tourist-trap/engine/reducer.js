/* ============================================================================
   TOURIST TRAP — GAME REDUCER
   gameReducer(state, action) → new state. Pure: the input state is never
   mutated (each action works on a copy-on-write draft). Invalid actions
   return the previous state with `lastError` set.

   Turn flow:  preRoll ─ROLL→ [moving ─STEP…→] resolving ─(queue empty)→ postRoll ─END_TURN→ next
   Doubles / Red-Eye Sprint send resolving back to preRoll.
   Patch 4A: a roll without Auto-Move waits in 'moving' while the traveler
   walks the path tile by tile (STEP); the turn never ends by itself, only
   with END_TURN; card tiles ask for an active draw, the drawn card waits
   for Continue, and the taxi / exchange fare is rolled before it is billed.
   Anytime actions (any traveler, any turn): EXCHANGE, UPGRADE_SET,
   SELL_UPGRADE, MORTGAGE, UNMORTGAGE, LEGAL_FIXER, IMMUNITY_SCRUB, the Trade
   & Offer Table (PROPOSE / RESPOND / WITHDRAW_TRADE), PLACE_BID during a live
   auction and CHAT. A live auction is a front decision closed by the clock.
   ============================================================================ */

import {
  BORDER_FAIL_FINE,
  BORDER_PASS_ROLL,
  BORDER_PASS_ROLL_FLAGGED,
  EMERGENCY_CHARTER_FEE,
  MAX_CONSECUTIVE_DOUBLES,
  RED_FLAG_SURCHARGE,
} from '../config/rules.js';
import {
  RuleError,
  cashOf,
  exchangeBills,
  getPlayer,
  payWithBills,
} from './banking.js';
import { oppositeIndex } from './boardGenerator.js';
import { auctionDue, closeAuction, placeBid, startAuction } from './auction.js';
import { CARD_BY_ID, drawCard, resolveCard } from './cardEffects.js';
import { botQuip, postChat } from './chat.js';
import { canDeclareBankruptcy, checkGameOver, declareBankruptcy, endTrip } from './debt.js';
import { frontDecision, pushDecision, requestPayment } from './decisions.js';
import { requestBail, releaseFromJail, resolveJailRoll, sendToJail, releaseWithImmunity } from './jail.js';
import { bumpStat, log, nextSeq, fmt } from './ledger.js';
import {
  advanceTo,
  fastTravel,
  recordMove,
  rideTeleferico,
  startDiceMotion,
  stepMotion,
  teleport,
} from './movement.js';
import { immunityScrub, legalFixer, spendKeepCard } from './passport.js';
import { grantTile, mortgageTile, sellUpgrade, unmortgageTile, upgradeSet } from './properties.js';
import { roll2d6, rollD6, rollFlightDie } from './rng.js';
import { forwardDistance, keepCount, ownerOf, redFlagCount, tileAt } from './selectors.js';
import { resolveFare, resolveTile } from './tileEffects.js';
import { proposeTrade, pruneTrades, pruneVouchers, respondTrade, withdrawTrade } from './trading.js';
import { roundStart, tickClock } from './worldEvents.js';

export function freshTurn(current, round) {
  return {
    current,
    round,
    phase: 'preRoll',
    rolls: 0,
    doublesCount: 0,
    rollAgain: false,
    bonusRolls: 0,
    telefericoUsed: false,
    fastTravelUsed: false,
    motion: null,
    autoMove: true,
    lastFeeRoll: null,
    lastUtilityRoll: null,
    lastBorderRoll: null,
  };
}

const current = (g) => g.players[g.turn.current];

/* ── Turn sequencing ────────────────────────────────────────────────────── */

function skipGroundedTurn(g, p) {
  p.skipTurns -= 1;
  if (p.grounded) p.grounded.skipped += 1;
  bumpStat(g, p.id, 'turnsGrounded');
  log(g, `${p.name} is grounded and skips this turn${p.skipTurns ? ` (${p.skipTurns} more)` : ''}.`, { playerId: p.id, tone: 'bad' });
  if (p.skipTurns <= 0) p.grounded = null;
  endTurn(g);
}

function beginTurn(g) {
  const p = current(g);
  g.turn.phase = 'preRoll';
  if (p.skipTurns > 0) {
    const gr = p.grounded;
    if (gr && gr.charterAfter !== null && gr.skipped >= gr.charterAfter && cashOf(p) >= EMERGENCY_CHARTER_FEE) {
      g.turn.phase = 'resolving';
      pushDecision(g, { type: 'charter', playerId: p.id, fee: EMERGENCY_CHARTER_FEE, turnsLeft: p.skipTurns });
      return;
    }
    skipGroundedTurn(g, p);
    return;
  }
  log(g, `${p.name}'s turn.`, { playerId: p.id, tone: 'info', kind: 'turn' });
}

export function beginFirstTurn(g) {
  roundStart(g);
  beginTurn(g);
}

function endTurn(g) {
  const n = g.players.length;
  const from = g.turn.current;
  for (let step = 1; step <= n; step += 1) {
    const idx = (from + step) % n;
    if (g.players[idx].bankrupt) continue;
    const wrapped = from + step >= n;
    const round = g.turn.round + (wrapped ? 1 : 0);
    g.turn = freshTurn(idx, round);
    if (wrapped) roundStart(g);
    beginTurn(g);
    return;
  }
}

/** Moves the turn state machine forward once nothing is waiting. */
function settle(g) {
  for (let guard = 0; guard < 500; guard += 1) {
    if (g.status === 'over') return;
    const front = frontDecision(g);
    if (front && front.type === 'payment' && front.amount === 0) {
      g.pending.shift();
      withFollowUps(g, () => runEffects(g, front.effects));
      continue;
    }
    const p = current(g);
    if (p.bankrupt && !g.pending.length) {
      endTurn(g);
      continue;
    }
    if (!g.pending.length && g.turn.phase === 'resolving') {
      const free = !p.inJail && p.skipTurns === 0;
      if (g.turn.rollAgain && free) {
        g.turn.phase = 'preRoll';
      } else if (g.turn.bonusRolls > 0 && free) {
        g.turn.bonusRolls -= 1;
        g.turn.rollAgain = false;
        g.turn.phase = 'preRoll';
        log(g, `${p.name} takes a Red-Eye Sprint extra roll.`, { playerId: p.id, tone: 'good' });
      } else {
        g.turn.phase = 'postRoll';
      }
    }
    return;
  }
}

/**
 * Runs `fn` so that every decision it creates is queued *ahead* of the
 * decisions already waiting (depth-first resolution of follow-ups).
 */
function withFollowUps(g, fn) {
  const waiting = g.pending;
  g.pending = [];
  try {
    fn();
  } finally {
    g.pending = g.pending.concat(waiting);
  }
}

/* ── Payment effects ────────────────────────────────────────────────────── */

function runEffects(g, effects) {
  for (const e of effects || []) {
    switch (e.type) {
      case 'grantTile':
        grantTile(g, e.playerId, e.index, e.paid);
        break;
      case 'telefericoRide':
        rideTeleferico(g, e.playerId, e.to, false);
        break;
      case 'fastTravel':
        fastTravel(g, e.playerId, e.to);
        break;
      case 'releaseFromJail':
        releaseFromJail(g, e.playerId, e.how);
        break;
      case 'startDiceMotion':
        startDiceMotion(g, e.playerId, { steps: e.steps, diceTotal: e.diceTotal, face: e.face });
        break;
      case 'charter': {
        const p = getPlayer(g, e.playerId);
        p.skipTurns = 0;
        p.grounded = null;
        g.turn.phase = 'preRoll';
        log(g, `🛩️ ${p.name} books an emergency charter and flies out of the storm.`, { playerId: p.id, tone: 'good' });
        break;
      }
      default:
        break;
    }
  }
}

const BIG_FEE = 150; // visitor fees from here on get a bot reaction

/** Stats for the Trip Receipt ("rent" = visitor fees: tickets, hubs, utilities). */
function recordPaymentStats(g, d) {
  const payer = getPlayer(g, d.playerId);
  if (d.category === 'rent' && d.to.kind === 'player') {
    payer.stats.rentPaid += d.amount;
    const owner = g.players.find((p) => p.id === d.to.id);
    if (owner) owner.stats.rentCollected += d.amount;
    if (d.amount >= BIG_FEE) {
      botQuip(g, payer.id, 'payFee');
      if (owner) botQuip(g, owner.id, 'collectFee');
    }
  }
  if (d.scam) {
    payer.stats.scammedCount += 1;
    payer.stats.scammedAmount += d.amount;
    botQuip(g, payer.id, 'scammed');
  }
  if (d.category === 'fine') payer.stats.finesPaid += d.amount;
  if (d.category === 'repair') payer.stats.disasterRepairs += d.amount;
}

/* ── Validation helpers ─────────────────────────────────────────────────── */

function assertActive(g, by) {
  const p = getPlayer(g, by);
  if (p.bankrupt) throw new RuleError(`${p.name} is out of the game`);
  return p;
}

function assertTurn(g, by, phase) {
  const p = current(g);
  if (by && by !== p.id) throw new RuleError(`It is ${p.name}'s turn`);
  if (phase && g.turn.phase !== phase) throw new RuleError('That move is not available right now');
  if (g.pending.length) throw new RuleError('Finish the open decision first');
  return p;
}

function takeFront(g, decisionId, by) {
  const d = frontDecision(g);
  if (!d || d.id !== decisionId) throw new RuleError('That decision is no longer open');
  if (by && by !== d.playerId) throw new RuleError('That decision belongs to another traveler');
  g.pending.shift();
  return d;
}

/* ── Rolling ────────────────────────────────────────────────────────────── */

function doRoll(g, p, autoMove) {
  g.turn.autoMove = autoMove;
  const r = roll2d6(g);
  const face = g.settings.flightDie ? rollFlightDie(g) : null;
  const steps = r.total + (face ? face.steps : 0);
  g.turn.rolls += 1;
  g.turn.phase = 'resolving';
  g.lastRoll = { seq: nextSeq(g), playerId: p.id, dice: r.dice, total: r.total, doubles: r.doubles, face };
  const faceText = face ? ` + ${face.label}` : '';
  log(g, `🎲 ${p.name} rolls ${r.dice.join(' + ')}${faceText}${r.doubles ? ' (doubles!)' : ''}.`, { playerId: p.id, tone: 'info', kind: 'roll' });

  if (p.inJail) {
    resolveJailRoll(g, p.id, r, steps, face);
    return;
  }
  g.turn.doublesCount = r.doubles ? g.turn.doublesCount + 1 : 0;
  g.turn.rollAgain = r.doubles;
  if (g.turn.doublesCount >= MAX_CONSECUTIVE_DOUBLES) {
    // A dice "speeding" penalty: straight to Foreign Jail, no allowance and no Red Flag.
    sendToJail(g, p.id, `speeding: ${MAX_CONSECUTIVE_DOUBLES} doubles in a row`);
    return;
  }
  startDiceMotion(g, p.id, { steps, diceTotal: r.total, face });
}

/* ── Decisions ──────────────────────────────────────────────────────────── */

function resolveDecision(g, d, action) {
  const p = getPlayer(g, d.playerId);
  const choice = action.choice;
  switch (d.type) {
    case 'buy': {
      if (choice === 'buy') {
        if (cashOf(p) < d.price) throw new RuleError('Not enough cash: sell or mortgage first');
        const tile = tileAt(g, d.tileIndex);
        requestPayment(g, {
          playerId: p.id,
          amount: d.price,
          to: { kind: 'bank' },
          category: 'purchase',
          reason: `${tile.name}${d.discount ? ` (${Math.round(d.discount * 100)}% festival discount)` : ''}`,
          optional: true,
          cancelTo: d,
          effects: [{ type: 'grantTile', playerId: p.id, index: d.tileIndex, paid: d.price }],
        });
      } else if (choice === 'decline') {
        log(g, `${p.name} passes on ${tileAt(g, d.tileIndex).name}.`, { playerId: p.id });
        if (g.settings.liveAuctions) startAuction(g, d.tileIndex, p.id);
      } else throw new RuleError('Choose buy or decline');
      return;
    }

    case 'flightDie': {
      if (choice === 'go') {
        const kind = d.face === 'flight' ? 'flight' : 'taxi';
        advanceTo(g, p.id, d.target, { kind, collectStart: true });
        if (d.face === 'flight') bumpStat(g, p.id, 'airportFlights');
        log(g, `${d.face === 'flight' ? '✈️' : '🚕'} ${p.name} hops ahead to ${tileAt(g, d.target).name}.`, { playerId: p.id, tone: 'move' });
        resolveTile(g, p.id, { arrivedBy: 'flightDie', diceTotal: d.diceTotal });
      } else if (choice === 'stay') {
        resolveTile(g, p.id, { arrivedBy: 'dice', diceTotal: d.diceTotal });
      } else throw new RuleError('Choose go or stay');
      return;
    }

    case 'teleferico': {
      if (choice === 'ride-pass') {
        if (keepCount(p, 'teleferico') < 1) throw new RuleError('No Teleférico Pass in hand');
        spendKeepCard(g, p.id, 'teleferico');
        rideTeleferico(g, p.id, d.to, true);
      } else if (choice === 'ride-pay') {
        if (cashOf(p) < d.fare) throw new RuleError('Not enough cash for the fare');
        requestPayment(g, {
          playerId: p.id,
          amount: d.fare,
          to: { kind: 'bank' },
          category: 'fee',
          reason: 'La Paz Teleférico fare',
          optional: true,
          cancelTo: d,
          effects: [{ type: 'telefericoRide', playerId: p.id, to: d.to }],
        });
      } else if (choice !== 'stay') throw new RuleError('Choose ride or stay');
      return;
    }

    case 'border': {
      if (choice === 'pay') {
        if (cashOf(p) < d.fee) throw new RuleError('Not enough cash: try the roll');
        requestPayment(g, {
          playerId: p.id,
          amount: d.fee,
          to: { kind: 'pool' },
          category: 'fee',
          reason: 'Border Control fast-track visa',
          optional: true,
          cancelTo: d,
        });
      } else if (choice === 'roll') {
        const need = redFlagCount(p) > 0 ? BORDER_PASS_ROLL_FLAGGED : BORDER_PASS_ROLL;
        const die = rollD6(g);
        g.turn.lastBorderRoll = { die, need };
        g.turn.lastFeeRoll = { dice: [die], label: `Border Control (${need}+)` };
        if (die >= need) {
          log(g, `🛂 ${p.name} rolls a ${die} (needs ${need}+) and is waved through Border Control.`, { playerId: p.id, tone: 'good' });
        } else {
          const fine = BORDER_FAIL_FINE + RED_FLAG_SURCHARGE * redFlagCount(p);
          log(g, `🛂 ${p.name} rolls a ${die} (needs ${need}+): secondary inspection fine ${fmt(fine)}.`, { playerId: p.id, tone: 'bad' });
          requestPayment(g, {
            playerId: p.id,
            amount: fine,
            to: { kind: 'pool' },
            category: 'fine',
            reason: 'Border Control secondary inspection',
          });
        }
      } else throw new RuleError('Choose pay or roll');
      return;
    }

    case 'duty': {
      if (choice !== 'flat' && choice !== 'percent') throw new RuleError('Choose flat or percent');
      const amount = choice === 'flat' ? d.flat : d.percent;
      requestPayment(g, {
        playerId: p.id,
        amount,
        to: { kind: 'pool' },
        category: 'fine',
        reason: `Customs Souvenir Duty (${choice === 'flat' ? 'flat rate' : '10% of cash'})`,
      });
      return;
    }

    case 'clinic': {
      if (choice === 'pay') {
        if (cashOf(p) < d.bill) throw new RuleError('Not enough cash: take the medevac');
        requestPayment(g, {
          playerId: p.id,
          amount: d.bill,
          to: { kind: 'pool' },
          category: 'fee',
          reason: 'Tropical Clinic hospital bill',
        });
      } else if (choice === 'airlift') {
        teleport(g, p.id, g.board.corners.departureGate, 'flight');
        log(g, `🚁 ${p.name} is airlifted back to Departure Gate (no bonus).`, { playerId: p.id, tone: 'move' });
      } else throw new RuleError('Choose pay or airlift');
      return;
    }

    case 'fastTravel': {
      if (choice === 'fly') {
        if (!d.options.includes(action.target)) throw new RuleError('Pick one of your own Airport Hubs');
        if (ownerOf(g, action.target) !== p.id || ownerOf(g, d.from) !== p.id) throw new RuleError('You no longer own both hubs');
        if (cashOf(p) < d.fee) throw new RuleError('Not enough cash for the boarding fee');
        requestPayment(g, {
          playerId: p.id,
          amount: d.fee,
          to: { kind: 'bank' },
          category: 'fee',
          reason: `Fast-Travel boarding fee to ${tileAt(g, action.target).code}`,
          optional: true,
          cancelTo: d,
          effects: [{ type: 'fastTravel', playerId: p.id, to: action.target }],
        });
      } else if (choice !== 'stay') throw new RuleError('Choose fly or stay');
      return;
    }

    case 'swap': {
      if (!d.options.includes(action.target)) throw new RuleError('Pick another traveler');
      const other = getPlayer(g, action.target);
      const mine = p.position;
      p.position = other.position;
      other.position = mine;
      recordMove(g, p.id, [p.position], 'swap');
      recordMove(g, other.id, [other.position], 'swap');
      log(g, `🔀 ${p.name} swaps itineraries with ${other.name}.`, { playerId: p.id, tone: 'move' });
      return;
    }

    case 'drawCard': {
      if (choice !== 'draw') throw new RuleError('Draw the card');
      drawCard(g, p.id, d.deck);
      return;
    }

    case 'card': {
      if (choice !== 'continue') throw new RuleError('Read the card, then continue');
      resolveCard(g, p.id, d.cardId);
      return;
    }

    case 'fare':
      resolveFare(g, d, choice);
      return;

    case 'charter': {
      if (choice === 'pay') {
        if (cashOf(p) < d.fee) throw new RuleError('Not enough cash for the charter');
        requestPayment(g, {
          playerId: p.id,
          amount: d.fee,
          to: { kind: 'bank' },
          category: 'fee',
          reason: 'Emergency charter flight',
          optional: true,
          cancelTo: d,
          effects: [{ type: 'charter', playerId: p.id }],
        });
      } else if (choice === 'stay') {
        skipGroundedTurn(g, p);
      } else throw new RuleError('Choose pay or stay');
      return;
    }

    default:
      throw new RuleError(`Unknown decision ${d.type}`);
  }
}

/* ── Action dispatcher ──────────────────────────────────────────────────── */

/** Bookkeeping after every state change: lapsed offers, the game-over check, the turn machine. */
function afterChange(g) {
  g.pending = g.pending.filter((d) => {
    if (!getPlayer(g, d.playerId).bankrupt) return true;
    if (d.type === 'card' && !CARD_BY_ID[d.cardId]?.keepable) g.decks[d.deck].discard.push(d.cardId); // never lose a drawn card
    return false;
  });
  pruneVouchers(g);
  pruneTrades(g);
  checkGameOver(g);
  settle(g);
}

/** Advances the world clock; returns true when that closed a live auction. */
function applyTick(g, ms) {
  if (g.status !== 'playing') return false;
  tickClock(g, ms);
  if (!auctionDue(g)) return false;
  closeAuction(g);
  afterChange(g);
  return true;
}

function applyAction(g, action) {
  if (g.status === 'over') throw new RuleError('This trip is over');

  switch (action.type) {
    case 'ROLL': {
      const p = assertTurn(g, action.by, 'preRoll');
      // Bots, the autopilot and older clients send no flag: they walk in one go.
      withFollowUps(g, () => doRoll(g, p, action.autoMove !== false));
      break;
    }

    case 'PAY_BAIL': {
      const p = assertTurn(g, action.by, 'preRoll');
      requestBail(g, p.id);
      break;
    }

    case 'USE_IMMUNITY_JAIL': {
      const p = assertTurn(g, action.by, 'preRoll');
      releaseWithImmunity(g, p.id);
      break;
    }

    case 'USE_TELEFERICO_PASS': {
      const p = assertTurn(g, action.by, 'preRoll');
      if (g.turn.rolls > 0) throw new RuleError('Glide at the start of your turn, before rolling');
      if (p.inJail) throw new RuleError('Not from inside Foreign Jail');
      if (g.turn.telefericoUsed) throw new RuleError('Only one gondola ride per turn');
      if (!tileAt(g, p.position).isCorner) throw new RuleError('Stand on a corner to glide');
      if (keepCount(p, 'teleferico') < 1) throw new RuleError('No Teleférico Pass in hand');
      spendKeepCard(g, p.id, 'teleferico');
      const target = oppositeIndex(g.board, p.position);
      const from = p.position;
      teleport(g, p.id, target, 'gondola');
      g.turn.telefericoUsed = true;
      bumpStat(g, p.id, 'gondolaRides');
      log(g, `🚡 ${p.name} glides from ${tileAt(g, from).short} to ${tileAt(g, target).short} with a Teleférico Pass.`, {
        playerId: p.id,
        tone: 'move',
      });
      break;
    }

    case 'STEP': {
      // Walk the open dice move: one tile, `steps` tiles, or straight `to` a tile on the path.
      const p = assertTurn(g, action.by, 'moving');
      const m = g.turn.motion;
      if (!m) throw new RuleError('Nothing to walk');
      let steps = Number.isInteger(action.steps) ? action.steps : 1;
      if (Number.isInteger(action.to)) steps = forwardDistance(g, p.position, action.to);
      if (action.all) steps = m.remaining;
      if (steps < 1 || steps > m.remaining) throw new RuleError(`Walk 1 to ${m.remaining} tile${m.remaining === 1 ? '' : 's'} ahead`);
      withFollowUps(g, () => stepMotion(g, steps));
      break;
    }

    case 'END_TURN': {
      assertTurn(g, action.by, 'postRoll');
      endTurn(g);
      break;
    }

    case 'DECIDE': {
      const d = takeFront(g, action.decisionId, action.by);
      if (d.type === 'payment') throw new RuleError('Use the Payment Drawer');
      if (d.type === 'auction') throw new RuleError('Place a bid instead');
      withFollowUps(g, () => resolveDecision(g, d, action));
      break;
    }

    case 'PAY': {
      const d = frontDecision(g);
      if (!d || d.id !== action.decisionId || d.type !== 'payment') throw new RuleError('No such payment is open');
      if (action.by && action.by !== d.playerId) throw new RuleError('That payment belongs to another traveler');
      let to = d.to;
      if (to.kind === 'player' && getPlayer(g, to.id).bankrupt) to = { kind: 'bank' };
      payWithBills(g, d.playerId, action.bills, d.amount, to, { category: d.category, reason: d.reason, tileIndex: d.tileIndex });
      g.pending.shift();
      recordPaymentStats(g, d);
      if (d.to.kind === 'player' && d.category === 'rent' && Number.isInteger(d.tileIndex)) {
        // Patch 4A: "Nomad Nia paid $80 to jojoooo at Petra" (the action callout reads this line).
        const site = tileAt(g, d.tileIndex);
        log(g, `💸 ${getPlayer(g, d.playerId).name} paid ${fmt(d.amount)} to ${getPlayer(g, d.to.id).name} at ${site.kind === 'airport' ? site.code : site.short}.`, {
          playerId: d.playerId,
          tone: 'bad',
          kind: 'payment',
        });
      } else if (d.to.kind === 'player') {
        log(g, `💸 ${getPlayer(g, d.playerId).name} pays ${getPlayer(g, d.to.id).name} ${fmt(d.amount)}: ${d.reason}.`, {
          playerId: d.playerId,
          tone: 'bad',
          kind: 'payment',
        });
      } else {
        log(g, `💸 ${getPlayer(g, d.playerId).name} pays ${fmt(d.amount)}${d.to.kind === 'pool' ? ' into the Lounge pool' : ''}: ${d.reason}.`, {
          playerId: d.playerId,
          tone: d.category === 'purchase' || d.category === 'upgrade' ? 'info' : 'bad',
          kind: 'payment',
        });
      }
      withFollowUps(g, () => runEffects(g, d.effects));
      break;
    }

    case 'CANCEL_PAYMENT': {
      const d = takeFront(g, action.decisionId, action.by);
      if (d.type !== 'payment' || !d.optional) throw new RuleError('This payment cannot be cancelled');
      if (d.cancelTo) g.pending.unshift(d.cancelTo);
      break;
    }

    case 'DECLARE_BANKRUPTCY': {
      const d = frontDecision(g);
      if (!d || d.id !== action.decisionId) throw new RuleError('That payment is no longer open');
      if (!canDeclareBankruptcy(g, d.playerId, d)) throw new RuleError('You can still raise enough by selling or mortgaging');
      g.pending.shift();
      let creditor = d.to;
      if (creditor.kind === 'player' && getPlayer(g, creditor.id).bankrupt) creditor = { kind: 'bank' };
      declareBankruptcy(g, d.playerId, creditor);
      break;
    }

    case 'EXCHANGE':
      assertActive(g, action.by);
      exchangeBills(g, action.by, action.give, action.receive);
      break;

    case 'UPGRADE_SET':
      assertActive(g, action.by);
      upgradeSet(g, action.by, action.setId, action.bills);
      break;

    case 'SELL_UPGRADE':
      assertActive(g, action.by);
      sellUpgrade(g, action.by, action.setId);
      break;

    case 'MORTGAGE':
      assertActive(g, action.by);
      mortgageTile(g, action.by, action.tileIndex);
      break;

    case 'UNMORTGAGE':
      assertActive(g, action.by);
      unmortgageTile(g, action.by, action.tileIndex, action.bills);
      break;

    case 'LEGAL_FIXER':
      assertActive(g, action.by);
      legalFixer(g, action.by, action.bills);
      break;

    case 'IMMUNITY_SCRUB':
      assertActive(g, action.by);
      immunityScrub(g, action.by);
      break;

    case 'PROPOSE_TRADE':
      assertActive(g, action.by);
      proposeTrade(g, action);
      break;

    case 'RESPOND_TRADE':
      assertActive(g, action.by);
      respondTrade(g, action);
      break;

    case 'WITHDRAW_TRADE':
      assertActive(g, action.by);
      withdrawTrade(g, action);
      break;

    case 'PLACE_BID':
      assertActive(g, action.by);
      placeBid(g, action.by, action.amount);
      break;

    case 'CHAT':
      postChat(g, action.by, action.text);
      break;

    case 'END_TRIP':
      endTrip(g);
      break;

    default:
      throw new RuleError(`Unknown action ${action.type}`);
  }

  afterChange(g);
}

/**
 * Copy-on-write draft. The board never changes after generation and log /
 * ledger / history / move / chat entries are append-only and never mutated,
 * so they are shared; everything else is deep-cloned.
 */
function draftOf(state) {
  const { board, log: logEntries, ledger, history, moves, chat, ...rest } = state;
  const g = structuredClone(rest);
  g.board = board;
  g.log = logEntries.slice();
  g.ledger = ledger.slice();
  g.history = history.slice();
  g.moves = moves.slice();
  g.chat = chat.slice();
  return g;
}

export function gameReducer(state, action) {
  if (!state) return state;
  const g = draftOf(state);
  if (action.type === 'TICK') {
    // Clock ticks keep the last rule message on screen and only advance the
    // sequence when they change the game (the hammer falling on an auction).
    if (applyTick(g, action.ms)) nextSeq(g);
    return g;
  }
  g.lastError = null;
  try {
    applyAction(g, action);
  } catch (err) {
    if (err instanceof RuleError) {
      return { ...state, lastError: { message: err.message, action: action.type, at: Date.now() } };
    }
    throw err;
  }
  // Every accepted action advances the sequence, even one that only resolves a
  // decision silently, so observers (bot scheduler, autosave) can key on it.
  nextSeq(g);
  return g;
}
