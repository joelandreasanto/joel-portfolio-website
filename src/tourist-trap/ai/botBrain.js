/* ============================================================================
   TOURIST TRAP — AI BOT BRAIN
   chooseBotAction(state) returns the next action a bot wants to take, or null
   when no bot needs to act. Pure: it never mutates state. Bots pay with the
   Exact-Match solver, raise funds before going bankrupt, build VIP tiers on
   full sets, and weigh every optional move (✈️/🚕, Teleférico, Fast-Travel,
   pass glides, swaps) by the value of the tile or position it leads to.
   Off-turn they bid in live auctions (botBidder) and answer trade offers;
   on their own turn they may propose a set-completing deal (botTrader).
   ============================================================================ */

import { exactMatch } from '../engine/banking.js';
import { botBidAction } from './botBidder.js';
import { botProposal, botTradeReply } from './botTrader.js';
import { oppositeIndex } from '../engine/boardGenerator.js';
import { canDeclareBankruptcy, liquidationStep } from '../engine/debt.js';
import {
  bailAmount,
  cashOfPlayer,
  currentPlayer,
  departureBonus,
  keepCount,
  ownedIndices,
  ownerOf,
  ownsFullSet,
  redFlagCount,
  rentFor,
  setById,
  setLevel,
  tileAt,
  unmortgageCheck,
  upgradeCheck,
} from '../engine/selectors.js';

const DICE_ODDS = [0, 0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1].map((n) => n / 36);

function reserveFor(g, p) {
  let maxRent = 0;
  for (const key of Object.keys(g.ownership)) {
    const i = Number(key);
    if (g.ownership[i].owner === p.id) continue;
    maxRent = Math.max(maxRent, rentFor(g, i, { diceTotal: 7 }));
  }
  return 120 + Math.min(450, Math.round(maxRent * 0.6));
}

const unownedShare = (g) =>
  g.board.attractionIndices.filter((i) => ownerOf(g, i) === null).length / g.board.attractionIndices.length;

/** Rough value of coming to rest on a tile (positive = good for `p`). */
function tileScore(g, p, index) {
  const tile = tileAt(g, index);
  const owner = ownerOf(g, index);
  const cash = cashOfPlayer(p);
  switch (tile.kind) {
    case 'attraction':
    case 'airport':
    case 'utility': {
      if (owner === null) return cash > tile.price + 60 ? 25 + tile.price * 0.25 : 5;
      if (owner === p.id) return 5;
      return -rentFor(g, index, { diceTotal: 7 });
    }
    case 'airportLounge':
      return g.loungePool * 0.9;
    case 'customsBust':
      return unownedShare(g) > 0.3 ? -120 : -30;
    case 'taxi':
      return -70;
    case 'currencyExchange':
      return -50;
    case 'souvenirDuty':
      return -110;
    case 'clinic':
      return -90;
    case 'borderControl':
      return -45;
    case 'card':
      return 5;
    default:
      return 0;
  }
}

/** Expected value of the next 2d6 roll from `from`. */
function positionValue(g, p, from) {
  let ev = 0;
  for (let s = 2; s <= 12; s += 1) {
    const i = (from + s) % g.board.size;
    ev += DICE_ODDS[s] * (tileScore(g, p, i) + (from + s >= g.board.size ? departureBonus(g) * 0.5 : 0));
  }
  return ev;
}

function payAction(g, p, d) {
  if (cashOfPlayer(p) >= d.amount) {
    return { type: 'PAY', by: p.id, decisionId: d.id, bills: exactMatch(p.wallet, d.amount) };
  }
  if (d.optional) return { type: 'CANCEL_PAYMENT', by: p.id, decisionId: d.id };
  if (canDeclareBankruptcy(g, p.id, d)) return { type: 'DECLARE_BANKRUPTCY', by: p.id, decisionId: d.id };
  const step = liquidationStep(g, p.id);
  if (step) return { ...step, by: p.id };
  return { type: 'DECLARE_BANKRUPTCY', by: p.id, decisionId: d.id };
}

function wantsToBuy(g, p, index, price) {
  const tile = tileAt(g, index);
  const cash = cashOfPlayer(p);
  if (cash < price) return false;
  const after = cash - price;
  let floor = Math.min(reserveFor(g, p), 260);
  if (tile.kind === 'attraction') {
    const set = setById(g, tile.setId);
    const mine = set.tileIndices.filter((i) => ownerOf(g, i) === p.id).length;
    const theirs = set.tileIndices.filter((i) => ownerOf(g, i) !== null && ownerOf(g, i) !== p.id);
    if (mine === set.size - 1) floor = 20; // completes my set
    else if (theirs.length && new Set(theirs.map((i) => ownerOf(g, i))).size === 1 && theirs.length === set.size - 1) floor = 60; // block
  }
  if (tile.kind === 'airport') floor = Math.min(floor, 120);
  if (tile.kind === 'utility') floor = Math.max(floor, 220);
  return after >= floor;
}

function decide(g, p, d) {
  const by = p.id;
  const cash = cashOfPlayer(p);
  const reserve = reserveFor(g, p);
  switch (d.type) {
    case 'payment':
      return payAction(g, p, d);
    case 'buy':
      return { type: 'DECIDE', by, decisionId: d.id, choice: wantsToBuy(g, p, d.tileIndex, d.price) ? 'buy' : 'decline' };
    case 'flightDie': {
      const stay = tileScore(g, p, d.from);
      const passes = d.target < d.from ? departureBonus(g) : 0;
      const go = tileScore(g, p, d.target) + passes;
      return { type: 'DECIDE', by, decisionId: d.id, choice: go > stay ? 'go' : 'stay' };
    }
    case 'teleferico': {
      const n = g.board.size;
      const noRide = tileScore(g, p, (d.station + d.remaining) % n);
      const ride = tileScore(g, p, (d.to + d.remaining) % n);
      if (keepCount(p, 'teleferico') > 0 && ride > noRide + 10) return { type: 'DECIDE', by, decisionId: d.id, choice: 'ride-pass' };
      if (cash >= d.fare + reserve && ride > noRide + d.fare) return { type: 'DECIDE', by, decisionId: d.id, choice: 'ride-pay' };
      return { type: 'DECIDE', by, decisionId: d.id, choice: 'stay' };
    }
    case 'border': {
      const flagged = redFlagCount(p) > 0;
      const choice = flagged && cash >= d.fee + reserve / 2 ? 'pay' : 'roll';
      return { type: 'DECIDE', by, decisionId: d.id, choice };
    }
    case 'duty':
      return { type: 'DECIDE', by, decisionId: d.id, choice: d.percent < d.flat ? 'percent' : 'flat' };
    case 'clinic':
      return { type: 'DECIDE', by, decisionId: d.id, choice: cash >= d.bill + reserve ? 'pay' : 'airlift' };
    case 'fastTravel': {
      const here = positionValue(g, p, d.from);
      let best = null;
      let bestValue = here + d.fee;
      for (const target of d.options) {
        const v = positionValue(g, p, target);
        if (v > bestValue) {
          best = target;
          bestValue = v;
        }
      }
      if (best !== null && cash >= d.fee + reserve) return { type: 'DECIDE', by, decisionId: d.id, choice: 'fly', target: best };
      return { type: 'DECIDE', by, decisionId: d.id, choice: 'stay' };
    }
    case 'swap': {
      let best = d.options[0];
      let bestValue = -Infinity;
      for (const id of d.options) {
        const other = g.players.find((pl) => pl.id === id);
        const v = positionValue(g, p, other.position);
        if (v > bestValue) {
          best = id;
          bestValue = v;
        }
      }
      return { type: 'DECIDE', by, decisionId: d.id, choice: 'swap', target: best };
    }
    case 'charter':
      return { type: 'DECIDE', by, decisionId: d.id, choice: cash >= d.fee + reserve + 150 ? 'pay' : 'stay' };
    // Patch 4A story steps: draw, read and carry out the card; roll the meter, then pay.
    case 'drawCard':
      return { type: 'DECIDE', by, decisionId: d.id, choice: 'draw' };
    case 'card':
      return { type: 'DECIDE', by, decisionId: d.id, choice: 'continue' };
    case 'fare':
      return { type: 'DECIDE', by, decisionId: d.id, choice: d.rolled ? 'pay' : 'roll' };
    default:
      return null;
  }
}

function preRollAction(g, p) {
  const by = p.id;
  const cash = cashOfPlayer(p);
  if (p.inJail) {
    const early = unownedShare(g) > 0.3;
    if (early && keepCount(p, 'immunity') > 0) return { type: 'USE_IMMUNITY_JAIL', by };
    if (early && cash >= bailAmount(p) + reserveFor(g, p)) return { type: 'PAY_BAIL', by };
    return { type: 'ROLL', by };
  }
  if (g.turn.rolls === 0 && !g.turn.telefericoUsed && keepCount(p, 'teleferico') > 0 && tileAt(g, p.position).isCorner) {
    const target = oppositeIndex(g.board, p.position);
    if (positionValue(g, p, target) > positionValue(g, p, p.position) + 35) return { type: 'USE_TELEFERICO_PASS', by };
  }
  return { type: 'ROLL', by };
}

function managementAction(g, p) {
  const by = p.id;
  const cash = cashOfPlayer(p);
  const reserve = reserveFor(g, p);

  // Lift mortgages inside full sets first, then anything when flush.
  const mortgaged = ownedIndices(g, p.id).filter((i) => g.ownership[i].mortgaged);
  mortgaged.sort((a, b) => {
    const sa = tileAt(g, a).setId && ownsFullSet(g, p.id, tileAt(g, a).setId) ? 0 : 1;
    const sb = tileAt(g, b).setId && ownsFullSet(g, p.id, tileAt(g, b).setId) ? 0 : 1;
    return sa - sb;
  });
  for (const i of mortgaged) {
    const check = unmortgageCheck(g, p.id, i);
    if (check.ok && cash - check.cost >= reserve + 150) {
      return { type: 'UNMORTGAGE', by, tileIndex: i, bills: exactMatch(p.wallet, check.cost) };
    }
  }

  // Build VIP tiers evenly, most expensive full set first.
  const sets = g.board.sets.filter((s) => ownsFullSet(g, p.id, s.id)).sort((a, b) => b.rank - a.rank);
  for (const set of sets) {
    const check = upgradeCheck(g, p.id, set.id);
    if (check.ok && cash - check.cost >= reserve && setLevel(g, set.id) < 4) {
      return { type: 'UPGRADE_SET', by, setId: set.id, bills: exactMatch(p.wallet, check.cost) };
    }
  }

  // Clean the Passport when wealthy.
  if (redFlagCount(p) >= 3 && keepCount(p, 'immunity') > 0) return { type: 'IMMUNITY_SCRUB', by };
  if (redFlagCount(p) >= 2 && cash >= reserve + 400) return { type: 'LEGAL_FIXER', by, bills: exactMatch(p.wallet, 100) };

  return { type: 'END_TURN', by };
}

/**
 * The next bot action, or null when no bot needs to act. Priority: a decision
 * a bot owns, a bid in the live auction, an answer to an offer addressed to a
 * bot, then the current bot's own turn (a proposal before managing assets).
 */
export function chooseBotAction(g) {
  if (!g || g.status !== 'playing') return null;
  const reserveOf = (p) => reserveFor(g, p);
  const front = g.pending[0];
  if (front && front.type === 'auction') {
    const bid = botBidAction(g, reserveOf);
    if (bid) return bid;
  } else if (front) {
    const owner = g.players.find((pl) => pl.id === front.playerId);
    if (owner && owner.isBot && !owner.bankrupt) return decide(g, owner, front);
  }
  const reply = botTradeReply(g, reserveOf);
  if (reply) return reply;
  if (front) return null;
  const p = currentPlayer(g);
  if (!p.isBot || p.bankrupt) return null;
  if (g.turn.phase === 'preRoll') return preRollAction(g, p);
  if (g.turn.phase === 'moving') return { type: 'STEP', by: p.id, all: true };
  if (g.turn.phase === 'postRoll') return botProposal(g, p, reserveOf) || managementAction(g, p);
  return null;
}

/** Choices the autopilot never makes with someone else's money. */
const AUTOPILOT_CAUTIOUS = { buy: 'decline', fastTravel: 'stay', charter: 'stay', teleferico: 'stay' };

/**
 * Online rooms: keeps the seat of a traveler who dropped out moving until
 * they return. It only does what the trip cannot go on without (roll, end
 * the turn, settle what is due, answer forced decisions) and is cautious
 * with their money: it passes on purchases, paid rides and charters, and
 * never trades, bids, upgrades or chats on their behalf.
 */
export function chooseAutopilotAction(g, playerId) {
  if (!g || g.status !== 'playing') return null;
  const p = g.players.find((pl) => pl.id === playerId);
  if (!p || p.bankrupt) return null;
  const front = g.pending[0];
  if (front) {
    if (front.type === 'auction' || front.playerId !== playerId) return null;
    const cautious = AUTOPILOT_CAUTIOUS[front.type];
    if (cautious) return { type: 'DECIDE', by: p.id, decisionId: front.id, choice: cautious };
    return decide(g, p, front);
  }
  if (currentPlayer(g).id !== playerId) return null;
  if (g.turn.phase === 'preRoll') return { type: 'ROLL', by: p.id };
  if (g.turn.phase === 'moving') return { type: 'STEP', by: p.id, all: true };
  if (g.turn.phase === 'postRoll') return { type: 'END_TURN', by: p.id };
  return null;
}
