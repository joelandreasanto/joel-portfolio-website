/* ============================================================================
   TOURIST TRAP — DECK A: BOARDING PASS (22 cards, teal stub, Section 6)
   Movement, transit, shortcuts, weather & border chaos.
   `effect` descriptors are executed by engine/cardEffects.js.
   ============================================================================ */

const telefericoPass = (n) => ({
  id: `bp-teleferico-${n}`,
  no: n,
  title: 'La Paz Teleférico Pass',
  text: 'Keep this pass. Glide across the aerial gondola from any corner to the opposite station.',
  keepable: 'teleferico',
  effect: { type: 'keep', card: 'teleferico' },
});

const diplomaticImmunity = (n) => ({
  id: `bp-immunity-${n - 4}`,
  no: n,
  title: 'Diplomatic Immunity',
  text: 'Keep this card. Free escape from Foreign Jail, or scrub 1 Red Flag from your Passport.',
  keepable: 'immunity',
  effect: { type: 'keep', card: 'immunity' },
});

export const BOARDING_PASS_DECK = [
  telefericoPass(1),
  telefericoPass(2),
  telefericoPass(3),
  telefericoPass(4),
  diplomaticImmunity(5),
  diplomaticImmunity(6),
  {
    id: 'bp-business-class',
    no: 7,
    title: 'Business Class Upgrade',
    text: 'Fly directly to the nearest Airport Hub.',
    effect: { type: 'advanceToNearest', target: 'airport' },
  },
  {
    id: 'bp-overbooked',
    no: 8,
    title: 'Overbooked Flight',
    text: 'Collect a $200 airline voucher, then move back 3 tiles.',
    effect: { type: 'collectThenMoveBack', amount: 200, steps: 3 },
  },
  {
    id: 'bp-festival-parade',
    no: 9,
    title: 'Local Festival Parade',
    text: 'Advance to the next Attraction. If it is unowned, you may buy it at 20% off.',
    effect: { type: 'advanceToNextAttraction', discount: 0.2 },
  },
  {
    id: 'bp-lost-passport',
    no: 10,
    title: 'Lost Passport',
    text: 'Head to the Embassy: pay $150 and skip your next turn.',
    effect: { type: 'payAndSkip', amount: 150, skip: 1, to: 'bank' },
  },
  {
    id: 'bp-souvenir-bust',
    no: 11,
    title: 'Customs "Souvenir" Bust',
    text: 'Go directly to Foreign Jail and add 1 Red Flag to your Passport.',
    effect: { type: 'goToJail', redFlag: 'Customs "souvenir" bust' },
  },
  {
    id: 'bp-hurricane',
    no: 12,
    title: 'Tropical Hurricane',
    text: 'Grounded at your current tile: skip 2 turns (or pay a $150 emergency charter after 1 turn).',
    effect: { type: 'ground', weather: 'hurricane' },
  },
  {
    id: 'bp-blizzard',
    no: 13,
    title: 'Alpine Blizzard',
    text: 'Flights cancelled: skip 1 turn at your current tile.',
    effect: { type: 'ground', weather: 'blizzard' },
  },
  {
    id: 'bp-missed-train',
    no: 14,
    title: 'Missed Train Connection',
    text: 'Move back 2 tiles.',
    effect: { type: 'moveBack', steps: 2 },
  },
  {
    id: 'bp-vip-chauffeur',
    no: 15,
    title: 'VIP Chauffeur',
    text: 'Advance directly to the highest-tier unowned attraction (or Departure Gate if none).',
    effect: { type: 'vipChauffeur' },
  },
  {
    id: 'bp-swap-itineraries',
    no: 16,
    title: 'Swap Itineraries',
    text: 'Swap board positions with any other player of your choice.',
    effect: { type: 'swapPositions' },
  },
  {
    id: 'bp-night-bus',
    no: 17,
    title: 'Express Night Bus',
    text: 'Advance 5 tiles immediately (ignore intermediate tiles).',
    effect: { type: 'advanceSteps', steps: 5, ignoreIntermediate: true },
  },
  {
    id: 'bp-paperwork-error',
    no: 18,
    title: 'Border Paperwork Error',
    text: 'Return to the nearest Border Control / Departure Gate (no bonus).',
    effect: { type: 'returnToBorder' },
  },
  {
    id: 'bp-spontaneous-detour',
    no: 19,
    title: 'Spontaneous Detour',
    text: 'Roll 1d6 and move backward that many tiles.',
    effect: { type: 'rollBack' },
  },
  {
    id: 'bp-standby-seat',
    no: 20,
    title: 'Standby Seat Luck',
    text: 'Fly directly to Singapore Changi (SIN). Collect $200 if you pass Departure Gate.',
    effect: { type: 'flyToAirport', airport: 'SIN' },
  },
  {
    id: 'bp-free-shuttle',
    no: 21,
    title: 'Free Shuttle',
    text: 'Advance to the nearest Utility (Telecom or Baggage Desk).',
    effect: { type: 'advanceToNearest', target: 'utility' },
  },
  {
    id: 'bp-red-eye',
    no: 22,
    title: 'Red-Eye Sprint',
    text: 'Take an immediate extra roll after resolving this tile.',
    effect: { type: 'extraRoll' },
  },
];
