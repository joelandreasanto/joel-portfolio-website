/* ============================================================================
   TOURIST TRAP — NATURAL DISASTERS & WEATHER GROUNDING (Section 4)
   Rare events rolled at the start of each round (see RARE_DISASTER_CHANCE).
   The card-driven versions live in the two decks.
   ============================================================================ */

/** Site damage: owners pay a repair fee per VIP upgrade tier on affected sites. */
export const SITE_DAMAGE_EVENTS = [
  {
    id: 'severe-storm',
    title: 'Severe Storm',
    icon: '⛈️',
    regions: ['northAmerica', 'oceania', 'asia', 'europe', 'southAmerica'],
    feePerTier: 30,
    headline: 'A severe storm rips through {region}: repairs cost $30 per upgrade tier.',
  },
  {
    id: 'flash-flood',
    title: 'Flash Flood',
    icon: '🌊',
    regions: ['asia', 'europe', 'africa', 'southAmerica'],
    feePerTier: 40,
    headline: 'Rivers burst their banks in {region}: repairs cost $40 per upgrade tier.',
  },
  {
    id: 'earthquake',
    title: 'Earthquake',
    icon: '🫨',
    regions: ['asia', 'southAmerica', 'northAmerica', 'europe', 'africa', 'oceania'],
    feePerTier: 50,
    headline: 'An earthquake shakes {region}: repairs cost $50 per upgrade tier.',
  },
];

/** Weather grounding: travelers standing in the region are grounded. */
export const GROUNDING_EVENTS = [
  {
    id: 'severe-blizzard',
    title: 'Severe Blizzard',
    icon: '🌨️',
    regions: ['europe', 'northAmerica'],
    weather: 'storm',
    headline: 'A severe blizzard closes airports across {region}: travelers there skip 1 turn.',
  },
  {
    id: 'hurricane-warning',
    title: 'Hurricane Warning',
    icon: '🌀',
    regions: ['northAmerica', 'oceania', 'asia'],
    weather: 'hurricane',
    headline: 'A hurricane makes landfall in {region}: travelers there are grounded for 2 turns.',
  },
];

/** Grounding rules per weather kind. */
export const WEATHER_GROUNDING = {
  storm: { label: 'Storm', skip: 1, charterAfter: null },
  blizzard: { label: 'Alpine Blizzard', skip: 1, charterAfter: null },
  hurricane: { label: 'Tropical Hurricane', skip: 2, charterAfter: 1 },
  embassy: { label: 'Lost Passport at the Embassy', skip: 1, charterAfter: null },
};
