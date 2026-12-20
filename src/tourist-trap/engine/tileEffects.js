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
import { credit, cashOf, getPlayer } from './banking.js';
import { drawCard } from './cardEffects.js';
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
      drawCard(g, playerId, tile.deck);
      return;

    case 'taxi': {
      const r = roll2d6(g);
      const factor = TAXI_REGIONAL_FACTOR[tile.zone] ?? 1;
      const fee = Math.round(r.total * TAXI_FEE_PER_PIP * factor * fineFactor(g));
      g.turn.lastFeeRoll = { dice: r.dice, label: 'Taxi meter' };
      log(
        g,
        `🚕 The meter is "broken" in ${REGION_STYLES[tile.zone].short}: ${r.dice.join(' + ')} × $${TAXI_FEE_PER_PIP} × ${factor} = ${fmt(fee)}.`,
        { playerId, tone: 'bad' },
      );
      requestPayment(g, {
        playerId,
        amount: fee,
        to: { kind: 'pool' },
        category: 'scam',
        scam: true,
        reason: 'Broken-Meter Taxi / Tuk-Tuk',
      });
      return;
    }

    case 'currencyExchange': {
      const d = rollD6(g);
      const loss = Math.round(d * EXCHANGE_LOSS_PER_PIP * fineFactor(g));
      g.turn.lastFeeRoll = { dice: [d], label: 'Exchange rate' };
      log(g, `💱 Terrible exchange rate: ${d} × $${EXCHANGE_LOSS_PER_PIP} = ${fmt(loss)} lost.`, { playerId, tone: 'bad' });
      requestPayment(g, {
        playerId,
        amount: loss,
        to: { kind: 'pool' },
        category: 'scam',
        scam: true,
        reason: 'Airport Currency Exchange bad rate',
      });
      return;
    }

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
