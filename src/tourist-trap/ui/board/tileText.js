/* ============================================================================
   TOURIST TRAP — TILE TEXT
   What a tile prints: price, special-tile fee line, corner subtitle and the
   accent colour per tile kind. Shared by the 2D board and the 3D tile faces.
   ============================================================================ */

import {
  BORDER_PASS_ROLL,
  BORDER_VISA_FEE,
  CLINIC_BILL,
  DEPARTURE_EXACT_MULTIPLIER,
  EXCHANGE_LOSS_PER_PIP,
  SOUVENIR_DUTY_FLAT,
  SOUVENIR_DUTY_PERCENT,
  TAXI_FEE_PER_PIP,
  TAXI_REGIONAL_FACTOR,
  TELEFERICO_FARE,
} from '../../config/rules.js';
import { PALETTE } from '../../config/theme.js';

export const KIND_ACCENTS = {
  airport: '#7DD3FC',
  utility: '#A5B4FC',
  taxi: '#FCA5A5',
  currencyExchange: '#FCA5A5',
  souvenirDuty: '#FCA5A5',
  clinic: '#FCA5A5',
  borderControl: '#FCD34D',
  departureGate: PALETTE.accent,
  foreignJail: '#F87171',
  airportLounge: '#E8B75A',
  customsBust: '#F87171',
  teleferico: '#C4B5FD',
};

export function priceLabel(tile) {
  if (typeof tile.price === 'number') return `$${tile.price}`;
  return null;
}

export function cornerSubtitle(tile, loungePool, gateBonus) {
  // Patch 2: both amounts, as on the 2D board (passing pays the allowance, an exact landing pays double).
  if (tile.kind === 'departureGate') return `$${gateBonus} · Land $${gateBonus * DEPARTURE_EXACT_MULTIPLIER}`;
  if (tile.kind === 'foreignJail') return 'Just Visiting';
  if (tile.kind === 'airportLounge') return loungePool > 0 ? `Pool $${loungePool.toLocaleString('en-US')}` : 'Jackpot Pool';
  if (tile.kind === 'customsBust') return 'Go to Jail';
  if (tile.kind === 'teleferico') return `Gondola $${TELEFERICO_FARE}`;
  return '';
}

export function specialSubtitle(tile) {
  switch (tile.kind) {
    case 'taxi':
      // Patch 3: the side's regional factor is part of the fare, so it is printed too.
      return `2d6 × $${TAXI_FEE_PER_PIP} × ${TAXI_REGIONAL_FACTOR[tile.zone] ?? 1}`;
    case 'currencyExchange':
      return `1d6 × $${EXCHANGE_LOSS_PER_PIP}`;
    case 'souvenirDuty':
      return `$${SOUVENIR_DUTY_FLAT} / ${Math.round(SOUVENIR_DUTY_PERCENT * 100)}%`;
    case 'clinic':
      return `$${CLINIC_BILL}`;
    case 'borderControl':
      return `$${BORDER_VISA_FEE} or ${BORDER_PASS_ROLL}+`;
    case 'card':
      return 'Draw a card';
    default:
      return '';
  }
}
