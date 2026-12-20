/* ============================================================================
   TOURIST TRAP — TILE RESOLUTION
   What happens when a traveler comes to rest on a tile (Section 2).
   ============================================================================ */

import {
  TAXI_FEE_PER_PIP,
  TAXI_REGIONAL_FACTOR,
  EXCHANGE_LOSS_PER_PIP,
  SOUVENIR_DUTY_FLAT,
  SOUVENIR_DUTY_PERCENT,
  RED_FLAG_SURCHARGE,
  CLINIC_BILL,
  BORDER_VISA_FEE,
  TELEFERICO_FARE,
} from '../config/rules.js';
import { REGION_STYLES } from '../config/theme.js';
import { RuleError, credit, cashOf, getPlayer } from './banking.js';
import { offerCardDraw } from './cardEffects.js';
import { botQuip } from './chat.js';
import { pushDecision, requestPayment } from './decisions.js';
import { log, bumpStat, fmt } from './ledger.js';
import { sendToJail } from './jail.js';
import { landOnOwnable } from './properties.js';
import { roll2d6, rollD6 } from './rng.js';
import { fineFactor, keepCount, redFlagCount, tileAt } from './selectors.js';

export function souvenirDutyQuote(g, player) {
  const surcharge = RED_FLAG_SURCHARGE * redFlagCount(player);
  const f = fineFactor(g);
  return {
    flat: Math.round((SOUVENIR_DUTY_FLAT + surcharge) * f),
    percent: Math.round((Math.round(cashOf(player) * SOUVENIR_DUTY_PERCENT) + surcharge) * f),
  };
}

export function clinicBill(g) {
  return Math.round(CLINIC_BILL * fineFactor(g));
}

/**
 * Patch 4A: the Broken-Meter Taxi / Tuk-Tuk and the Currency Exchange tell
 * their story first. The 'fare' decision explains the formula (dice × rate ×
 * regional multiplier × headline factor); the traveler presses Roll for
 * Fare, reads the result and only then opens the bill with Pay.
 */
export function fareQuote(g, playerId, tile) {
  const taxi = tile.kind === 'taxi';
  return {
    type: 'fare',
    playerId,
    kind: taxi ? 'taxi' : 'exchange',
    tileIndex: tile.index,
    zone: tile.zone ?? null,
    dice: taxi ? 2 : 1,
    perPip: taxi ? TAXI_FEE_PER_PIP : EXCHANGE_LOSS_PER_PIP,
    factor: taxi ? (TAXI_REGIONAL_FACTOR[tile.zone] ?? 1) : 1,
    eventFactor: fineFactor(g),
    rolled: null,
  };
}

/** Roll for Fare, then Pay: the two steps of a 'fare' decision. */
export function resolveFare(g, d, choice) {
  const player = getPlayer(g, d.playerId);
  if (!d.rolled) {
    if (choice !== 'roll') throw new RuleError('Roll for the fare first');
    const dice = d.dice === 2 ? roll2d6(g).dice : [rollD6(g)];
    const pips = dice.reduce((a, b) => a + b, 0);
    const fee = Math.round(pips * d.perPip * d.factor * d.eventFactor);
    g.turn.lastFeeRoll = { dice, label: d.kind === 'taxi' ? 'Taxi meter' : 'Exchange rate' };
    if (d.kind === 'taxi') {
      log(g, `🚕 The meter is "broken" in ${REGION_STYLES[d.zone]?.short ?? 'town'}: ${dice.join(' + ')} × $${d.perPip} × ${d.factor} = ${fmt(fee)}.`, { playerId: player.id, tone: 'bad' });
    } else {
      log(g, `💱 Terrible exchange rate for ${player.name}: ${dice[0]} × $${d.perPip} = ${fmt(fee)} lost.`, { playerId: player.id, tone: 'bad' });
    }
    const next = { ...d, rolled: { dice, pips, fee } };
    delete next.id; // a fresh decision id: the table sees a new step of the story
    pushDecision(g, next);
    return;
  }
  if (choice !== 'pay') throw new RuleError('Pay the fare to continue');
  requestPayment(g, {
    playerId: player.id,
    amount: d.rolled.fee,
    to: { kind: 'pool' },
    category: 'scam',
    scam: true,
    reason: d.kind === 'taxi' ? 'Broken-Meter Taxi / Tuk-Tuk' : 'Airport Currency Exchange bad rate',
  });
}

/**
 * Landing on a Teleférico station (hexagon only) offers the gondola to the
 * opposite station: pay the fare or spend a Teleférico Pass. Once per turn.
 */
function offerTeleferico(g, player, index) {
  const stations = g.board.stations;
  if (!stations || g.turn.telefericoUsed) return;
  if (g.players[g.turn.current].id !== player.id) return;
  if (keepCount(player, 'teleferico') < 1 && cashOf(player) < TELEFERICO_FARE) return;
  pushDecision(g, {
    type: 'teleferico',
    playerId: player.id,
    station: index,
    to: index === stations.north ? stations.south : stations.north,
    remaining: 0,
    fare: TELEFERICO_FARE,
  });
}

/**
 * Resolves the tile the player stands on.
 * @param {{ arrivedBy?: string, diceTotal?: number, discount?: number }} ctx
 */
export function resolveTile(g, playerId, ctx = {}) {
  const player = getPlayer(g, playerId);
  const index = player.position;
  const tile = tileAt(g, index);

  switch (tile.kind) {
    case 'departureGate':
    case 'foreignJail':
      return;

    case 'teleferico':
      offerTeleferico(g, player, index);
      return;

    case 'airportLounge': {
      const pot = g.loungePool;
      if (pot > 0) {
        credit(g, playerId, pot, { from: { kind: 'pool' }, category: 'jackpot', reason: 'Airport Lounge jackpot pool' });
        bumpStat(g, playerId, 'jackpotsWon');
        bumpStat(g, playerId, 'jackpotTotal', pot);
        log(g, `🛋️ ${player.name} relaxes in the Airport Lounge and scoops the ${fmt(pot)} jackpot!`, { playerId, tone: 'good' });
        if (pot >= 150) botQuip(g, playerId, 'jackpot');
      } else {
        log(g, `${player.name} relaxes in the Airport Lounge (the jackpot pool is empty).`, { playerId });
      }
      return;
    }

    case 'customsBust':
      sendToJail(g, playerId, 'Customs Bust');
      return;

    case 'borderControl':
      pushDecision(g, { type: 'border', playerId, fee: BORDER_VISA_FEE });
      return;

    case 'attraction':
    case 'airport':
    case 'utility':
      landOnOwnable(g, playerId, index, ctx);
      return;

    case 'card':
      offerCardDraw(g, playerId, tile.deck);
      return;

    case 'taxi':
    case 'currencyExchange':
      pushDecision(g, fareQuote(g, playerId, tile));
      return;

    case 'souvenirDuty': {
      const quote = souvenirDutyQuote(g, player);
      pushDecision(g, { type: 'duty', playerId, ...quote });
      return;
    }

    case 'clinic':
      pushDecision(g, { type: 'clinic', playerId, bill: clinicBill(g) });
      return;

    default:
      return;
  }
}
