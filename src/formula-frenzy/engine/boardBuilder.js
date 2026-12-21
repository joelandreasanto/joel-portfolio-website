/* ============================================================================
   FORMULA FRENZY — 48-TILE CIRCUIT BOARD BUILDER
   Merges TRACK_RING_SLOTS, CIRCUITS, SPECIAL_TILES and TRACK_SECTIONS.
   ============================================================================ */

import { CIRCUIT_SETS } from '../config/economy.js';
import { CIRCUITS_BY_ID } from '../data/circuits.js';
import { SPECIAL_TILES, TRACK_RING_SLOTS } from '../data/specialTiles.js';
import { TRACK_SECTIONS } from './trackSpline.js';

export function buildBoard() {
  return TRACK_RING_SLOTS.map((slot, index) => {
    const geo = TRACK_SECTIONS[index];

    if (slot.kind === 'circuit') {
      const c = CIRCUITS_BY_ID[slot.ref];
      const setMeta = CIRCUIT_SETS[c.set];
      return {
        index,
        id: c.id,
        type: 'circuit',
        name: c.name,
        shortName: c.name,
        country: c.country,
        set: c.set,
        setName: setMeta.name,
        color: setMeta.color,
        price: c.price,
        upgradeCost: setMeta.upgradeCost,
        fees: c.fees,
        lengthKm: c.lengthKm,
        prop: c.prop,
        note: c.note,
        ownable: true,
        geo,
      };
    }

    if (slot.kind === 'card') {
      const isStewards = slot.deck === 'stewards';
      return {
        index,
        id: slot.id,
        type: isStewards ? 'stewards' : 'teamRadio',
        deck: slot.deck,
        name: isStewards ? 'Race Control' : 'Team Radio',
        shortName: isStewards ? 'Stewards' : 'Radio',
        color: isStewards ? '#F43F5E' : '#F59E0B',
        prop: isStewards ? 'stewardFlag' : 'radioAntenna',
        note: isStewards
          ? 'Draw a Race Control / Stewards card: grid drops, scrutineering fines or rulings.'
          : 'Draw a Team Radio / Paddock card: slipstreams, sponsor bonuses or strategy calls.',
        ownable: false,
        geo,
      };
    }

    const sp = SPECIAL_TILES[slot.ref];
    const ownable = sp.type === 'fuelDepot' || sp.type === 'utility';
    const color =
      sp.type === 'fuelDepot'
        ? '#38BDF8'
        : sp.type === 'utility'
          ? '#A855F7'
          : sp.type === 'fine'
            ? '#FB7185'
            : '#5EEAD4';

    return {
      index,
      ...sp,
      color,
      ownable,
      geo,
    };
  });
}

export const FORMULA_BOARD = buildBoard();
