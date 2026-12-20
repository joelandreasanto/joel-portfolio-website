/* ============================================================================
   TOURIST TRAP — DECK A: BOARDING PASS (22 cards, teal stub, Section 6)
   Movement, transit, shortcuts, weather & border chaos.
   Patch 4A rebalance: two Teleférico Passes (was four), the Night Bus and the
   Hotel Shuttle make way for a mandatory Machu Picchu flight, a screening
   fee, a miles cash-out and a paid extra roll, so draws vary more. Every
   movement card is an order, never an "if you want".
   `text` is the full story printed on the card (Patch 1 copy, verbatim);
   `effect` descriptors are executed by engine/cardEffects.js.
   ============================================================================ */

const telefericoPass = (n) => ({
  id: `bp-teleferico-${n}`,
  no: n,
  title: 'La Paz Teleférico Pass',
  text: 'You scored a VIP Mi Teleférico commuter pass high above the Andes. Use this card at any corner to glide across the aerial gondola to the opposite station—no Start bonus.',
  keepable: 'teleferico',
  effect: { type: 'keep', card: 'teleferico' },
});

// Ids stay as they were before Patch 4A (bp-immunity-1 / -2), so saved trips keep their cards.
const diplomaticImmunity = (n) => ({
  id: `bp-immunity-${n - 2}`,
  no: n,
  title: 'Diplomatic Immunity',
  text: 'You befriended a charming consulate attaché at a rooftop bar. Keep this card to walk straight out of Foreign Jail for free, or scrub 1 Red Flag from your Passport.',
  keepable: 'immunity',
  effect: { type: 'keep', card: 'immunity' },
});

export const BOARDING_PASS_DECK = [
  telefericoPass(1),
  telefericoPass(2),
  diplomaticImmunity(3),
  diplomaticImmunity(4),
  {
    id: 'bp-business-class',
    no: 5,
    title: 'Business Class Upgrade',
    text: 'A gate agent smiles and tears up your economy stub—welcome to Seat 1A! Fly directly to the nearest Airport Hub.',
    effect: { type: 'advanceToNearest', target: 'airport' },
  },
  {
    id: 'bp-overbooked',
    no: 6,
    title: 'Overbooked Flight',
    text: 'The airline begs for volunteers to take the next plane. Pocket a $200 cash voucher, but get bumped back 3 tiles.',
    effect: { type: 'collectThenMoveBack', amount: 200, steps: 3 },
  },
  {
    id: 'bp-festival-parade',
    no: 7,
    title: 'Local Festival Parade',
    text: 'Drummers and confetti flood the avenue, sweeping you along with the crowd. Advance to the next Attraction—if it\'s unowned, buy it at 20% off!',
    effect: { type: 'advanceToNextAttraction', discount: 0.2 },
  },
  {
    id: 'bp-machu-picchu',
    no: 8,
    title: 'Bucket-List Flight',
    text: 'The airline\'s "surprise destination" raffle names you the winner, and the destination is not up for debate. Fly directly to Machu Picchu (collect the allowance if you pass Departure Gate). Not on this trip? You fly to South America\'s priciest attraction instead.',
    effect: { type: 'flyToLandmark', landmark: 'machu-picchu', fallbackRegion: 'southAmerica' },
  },
  {
    id: 'bp-lost-passport',
    no: 9,
    title: 'Lost Passport',
    text: 'You left your passport in the seatback pocket of a night bus. Head to the Embassy for emergency papers—pay $150 and skip your next turn.',
    effect: { type: 'payAndSkip', amount: 150, skip: 1, to: 'bank' },
  },
  {
    id: 'bp-souvenir-bust',
    no: 10,
    title: 'Customs "Souvenir" Bust',
    text: 'Border police x-ray your backpack and find some very questionable \'herbal tea\' from the market. Go directly to Foreign Jail and add 1 Red Flag to your Passport!',
    effect: { type: 'goToJail', redFlag: 'Customs "souvenir" bust' },
  },
  {
    id: 'bp-hurricane',
    no: 11,
    title: 'Tropical Hurricane',
    text: 'Palm trees are bent sideways and every runway is underwater. You\'re grounded at your current tile—skip 2 turns (or pay $150 for an emergency charter after 1 turn).',
    effect: { type: 'ground', weather: 'hurricane' },
  },
  {
    id: 'bp-blizzard',
    no: 12,
    title: 'Alpine Blizzard',
    text: 'Whiteout conditions shut down the mountain passes and regional trains. Hunker down at your current tile and skip 1 turn.',
    effect: { type: 'ground', weather: 'blizzard' },
  },
  {
    id: 'bp-missed-train',
    no: 13,
    title: 'Missed Train Connection',
    text: 'Your connecting train departed 45 seconds before you reached Platform 9. Trudge back 2 tiles.',
    effect: { type: 'moveBack', steps: 2 },
  },
  {
    id: 'bp-vip-chauffeur',
    no: 14,
    title: 'VIP Chauffeur',
    text: 'A black sedan with tinted windows pulls up holding a sign with your name on it. Advance directly to the highest-tier unowned attraction (or Departure Gate if all are owned).',
    effect: { type: 'vipChauffeur' },
  },
  {
    id: 'bp-swap-itineraries',
    no: 15,
    title: 'Swap Itineraries',
    text: 'A chaotic booking-agency mix-up swapped your reservation with another traveler\'s. Trade board positions with any other player of your choice.',
    effect: { type: 'swapPositions' },
  },
  {
    id: 'bp-secondary-screening',
    no: 16,
    title: 'Random Secondary Screening',
    text: 'Security swabs your shoes, your laptop and, somehow, your sandwich. You miss the boarding call: pay a $50 rebooking fee into the Lounge Pool.',
    effect: { type: 'pay', amount: 50, to: 'pool' },
  },
  {
    id: 'bp-paperwork-error',
    no: 17,
    title: 'Border Paperwork Error',
    text: 'Your arrival stamp is upside down and the officer is not amused. Return to the nearest Border Control or Departure Gate with no allowance.',
    effect: { type: 'returnToBorder' },
  },
  {
    id: 'bp-spontaneous-detour',
    no: 18,
    title: 'Spontaneous Detour',
    text: 'A local swears the \'real\' hidden viewpoint is just back the way you came. Roll 1d6 and move backward that many tiles.',
    effect: { type: 'rollBack' },
  },
  {
    id: 'bp-standby-seat',
    no: 19,
    title: 'Standby Seat Luck',
    text: 'Last call for Singapore! You sprint to the gate and snag the final seat—fly directly to Singapore Changi (SIN) and collect $200 if you pass Departure Gate.',
    effect: { type: 'flyToAirport', airport: 'SIN' },
  },
  {
    id: 'bp-miles-cash-out',
    no: 20,
    title: 'Frequent-Flyer Miles Cash-Out',
    text: 'Fourteen years of hoarded miles finally buy something besides a luggage tag. Collect $50, plus $50 for every Airport Hub you own.',
    effect: { type: 'collectPerOwned', base: 50, per: 50, kind: 'airport' },
  },
  {
    id: 'bp-seat-1a',
    no: 21,
    title: 'Seat 1A Bidding War',
    text: 'The gate agent auctions the last lie-flat seat and you blink first. Pay $60 to the bank, then take an immediate extra roll.',
    effect: { type: 'payThenExtraRoll', amount: 60, to: 'bank' },
  },
  {
    id: 'bp-red-eye',
    no: 22,
    title: 'Red-Eye Sprint',
    text: 'Three double espressos at the terminal kick in all at once. Take an immediate extra roll after resolving this tile!',
    effect: { type: 'extraRoll' },
  },
];

/**
 * Patch 4A: cards taken out of the deck. Saved trips may still hold them in a
 * draw pile, so they stay readable (engine/cardEffects.js CARD_BY_ID).
 */
export const RETIRED_BOARDING_PASS = [
  telefericoPass(3),
  telefericoPass(4),
  {
    id: 'bp-night-bus',
    no: 17,
    title: 'Express Night Bus',
    text: 'You somehow slept through six border towns on a rattling sleeper coach. Advance 5 tiles immediately, ignoring everything in between.',
    effect: { type: 'advanceSteps', steps: 5, ignoreIntermediate: true },
  },
  {
    id: 'bp-free-shuttle',
    no: 21,
    title: 'Free Hotel Shuttle',
    text: 'You hop on a suspiciously crowded courtesy van. Advance to the nearest Utility (Global Telecom or Baggage Desk).',
    effect: { type: 'advanceToNearest', target: 'utility' },
  },
];
