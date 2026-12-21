/* ============================================================================
   FORMULA FRENZY — 48-TILE CIRCUIT RING DEFINITION
   4 corners + 24 circuits + 4 fuel depots + 2 utilities + 2 fines + 12 cards.
   ============================================================================ */

import { FUEL_DEPOT_PRICE, UTILITY_PRICE } from '../config/economy.js';
import { COST_CAP_AUDIT_FINE, WEIGHBRIDGE_FINE } from '../config/rules.js';

export const SPECIAL_TILES = {
  start: {
    id: 'start',
    type: 'start',
    name: 'Start / Finish',
    shortName: 'GRID',
    prop: 'gantry',
    note: 'Pass for $200 lap prize. Land directly on the grid for $400.',
  },
  pitLane: {
    id: 'pit-lane',
    type: 'pitLane',
    name: 'Pit Lane',
    shortName: 'PIT LANE',
    prop: 'pitBox',
    note: 'Just visiting at the Pit Wall, or serving a Mandatory Repair. Switch to Wet Tyres in rain for $50.',
  },
  paddockClub: {
    id: 'paddock-club',
    type: 'paddockClub',
    name: 'Paddock Club',
    shortName: 'PADDOCK',
    prop: 'hospitality',
    note: 'Collect the pooled regulatory and repair fines when you land here.',
  },
  gravelTrap: {
    id: 'gravel-trap',
    type: 'gravelTrap',
    name: 'Gravel Trap',
    shortName: 'GRAVEL',
    prop: 'crane',
    note: 'Off into the gravel! Recovery crane tows you straight to Pit Lane for repairs.',
  },
  fuelNorth: {
    id: 'fuel-north',
    type: 'fuelDepot',
    name: 'North Refinery',
    shortName: 'Fuel North',
    price: FUEL_DEPOT_PRICE,
    prop: 'gasStation',
    note: 'Scaling Fuel Hub: $25 / $50 / $100 / $200 depending on depots owned (+50% in rain).',
  },
  fuelTrack: {
    id: 'fuel-track',
    type: 'fuelDepot',
    name: 'Trackside Fuel Bay',
    shortName: 'Fuel Bay',
    price: FUEL_DEPOT_PRICE,
    prop: 'gasStation',
    note: 'Scaling Fuel Hub: $25 / $50 / $100 / $200 depending on depots owned (+50% in rain).',
  },
  fuelAlpine: {
    id: 'fuel-alpine',
    type: 'fuelDepot',
    name: 'Alpine Bio-Fuel',
    shortName: 'Alpine Fuel',
    price: FUEL_DEPOT_PRICE,
    prop: 'gasStation',
    note: 'Scaling Fuel Hub: $25 / $50 / $100 / $200 depending on depots owned (+50% in rain).',
  },
  fuelHarbour: {
    id: 'fuel-harbour',
    type: 'fuelDepot',
    name: 'Harbour Fuel Terminal',
    shortName: 'Harbour Fuel',
    price: FUEL_DEPOT_PRICE,
    prop: 'gasStation',
    note: 'Scaling Fuel Hub: $25 / $50 / $100 / $200 depending on depots owned (+50% in rain).',
  },
  tyreFactory: {
    id: 'tyre-factory',
    type: 'utility',
    name: 'Tyre Factory',
    shortName: 'Tyre Factory',
    price: UTILITY_PRICE,
    prop: 'tyreStack',
    rainBonus: true,
    note: 'Technical Utility: pay 4x dice roll (10x if both utilities owned). +50% during Rain.',
  },
  windTunnel: {
    id: 'wind-tunnel',
    type: 'utility',
    name: 'Wind Tunnel',
    shortName: 'Wind Tunnel',
    price: UTILITY_PRICE,
    prop: 'windTunnel',
    rainBonus: false,
    note: 'Technical Utility: pay 4x dice roll (10x if both utilities owned).',
  },
  weighbridge: {
    id: 'weighbridge',
    type: 'fine',
    name: 'Parc Fermé Weighbridge',
    shortName: 'Weighbridge',
    fineAmount: WEIGHBRIDGE_FINE,
    prop: 'scales',
    note: 'Car underweight at scrutineering. Pay $150 to the Paddock Club pot.',
  },
  costCap: {
    id: 'cost-cap',
    type: 'fine',
    name: 'Cost Cap Audit',
    shortName: 'Cost Cap',
    fineAmount: COST_CAP_AUDIT_FINE,
    prop: 'audit',
    note: 'Accounting breach on development spend. Pay $100 to the Paddock Club pot.',
  },
};

/**
 * Exact 48-tile circuit ring order (0..47).
 * Quarter 1 (0..11): Start/Finish -> Desert & Asia-Pacific
 * Quarter 2 (12..23): Pit Lane -> Americas & Motorsport Legends
 * Quarter 3 (24..35): Paddock Club -> European Heritage & Fast/Technical
 * Quarter 4 (36..47): Gravel Trap -> Temples of Speed & Crown Jewels
 */
export const TRACK_RING_SLOTS = [
  // Quarter 1 (0..11)
  { kind: 'special', ref: 'start' },
  { kind: 'circuit', ref: 'sakhir' },
  { kind: 'card', deck: 'teamRadio', id: 'radio-1' },
  { kind: 'circuit', ref: 'lusail' },
  { kind: 'special', ref: 'weighbridge' },
  { kind: 'circuit', ref: 'abu-dhabi' },
  { kind: 'special', ref: 'fuelNorth' },
  { kind: 'circuit', ref: 'melbourne' },
  { kind: 'card', deck: 'stewards', id: 'stewards-1' },
  { kind: 'circuit', ref: 'shanghai' },
  { kind: 'card', deck: 'teamRadio', id: 'radio-2' },
  { kind: 'circuit', ref: 'singapore' },

  // Quarter 2 (12..23)
  { kind: 'special', ref: 'pitLane' },
  { kind: 'circuit', ref: 'montreal' },
  { kind: 'card', deck: 'stewards', id: 'stewards-2' },
  { kind: 'special', ref: 'tyreFactory' },
  { kind: 'circuit', ref: 'austin' },
  { kind: 'circuit', ref: 'mexico-city' },
  { kind: 'special', ref: 'fuelTrack' },
  { kind: 'circuit', ref: 'laguna-seca' },
  { kind: 'card', deck: 'teamRadio', id: 'radio-3' },
  { kind: 'circuit', ref: 'bathurst' },
  { kind: 'card', deck: 'stewards', id: 'stewards-3' },
  { kind: 'circuit', ref: 'le-mans' },

  // Quarter 3 (24..35)
  { kind: 'special', ref: 'paddockClub' },
  { kind: 'circuit', ref: 'zandvoort' },
  { kind: 'card', deck: 'teamRadio', id: 'radio-4' },
  { kind: 'circuit', ref: 'spielberg' },
  { kind: 'circuit', ref: 'hungaroring' },
  { kind: 'card', deck: 'stewards', id: 'stewards-4' },
  { kind: 'special', ref: 'fuelAlpine' },
  { kind: 'circuit', ref: 'interlagos' },
  { kind: 'card', deck: 'teamRadio', id: 'radio-5' },
  { kind: 'special', ref: 'windTunnel' },
  { kind: 'circuit', ref: 'imola' },
  { kind: 'circuit', ref: 'barcelona' },

  // Quarter 4 (36..47)
  { kind: 'special', ref: 'gravelTrap' },
  { kind: 'circuit', ref: 'silverstone' },
  { kind: 'card', deck: 'stewards', id: 'stewards-5' },
  { kind: 'circuit', ref: 'suzuka' },
  { kind: 'circuit', ref: 'monza' },
  { kind: 'card', deck: 'teamRadio', id: 'radio-6' },
  { kind: 'special', ref: 'fuelHarbour' },
  { kind: 'circuit', ref: 'nurburgring' },
  { kind: 'card', deck: 'stewards', id: 'stewards-6' },
  { kind: 'circuit', ref: 'spa' },
  { kind: 'special', ref: 'costCap' },
  { kind: 'circuit', ref: 'monaco' },
];
