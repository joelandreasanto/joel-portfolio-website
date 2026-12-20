/* ============================================================================
   TOURIST TRAP — SEASONAL GLOBAL EVENTS (Section 4)
   Every full 10-minute day/night cycle (or every 5 rounds, whichever comes
   first) one headline activates for 1 full round. Modifiers are read by
   engine/selectors.js; `effect` is the exact rule change shown on the
   in-game event banner.
   ============================================================================ */

export const SEASONAL_EVENTS = [
  {
    id: 'european-peak-summer',
    title: 'European Peak Summer',
    headline: 'Heatwave crowds pack Europe: attraction tickets +25%.',
    effect: 'Europe attraction tickets +25% for 1 round',
    icon: '☀️',
    modifier: { type: 'attractionRent', regions: ['europe'], factor: 1.25 },
  },
  {
    id: 'monsoon-season',
    title: 'Monsoon Season',
    headline: 'Rains sweep South & Southeast Asia: attraction tickets −25%.',
    effect: 'South & Southeast Asia attraction tickets −25% for 1 round',
    icon: '🌧️',
    modifier: { type: 'attractionRent', subregions: ['southSeAsia'], factor: 0.75 },
  },
  {
    id: 'airline-fuel-surcharge',
    title: 'Airline Fuel Surcharge',
    headline: 'Oil spikes overnight: Airport Hub fees doubled.',
    effect: 'Airport Hub fees and Fast-Travel fares doubled for 1 round',
    icon: '⛽',
    modifier: { type: 'airportFees', factor: 2 },
  },
  {
    id: 'global-tourism-boom',
    title: 'Global Tourism Boom',
    headline: 'Record travel demand: Departure Gate bonus raised to $300.',
    effect: 'Departure Gate allowance $300 ($600 for an exact landing) for 1 round',
    icon: '📈',
    modifier: { type: 'departureBonus' },
  },
  {
    id: 'volcanic-ash-cloud',
    title: 'Volcanic Ash Cloud',
    headline: 'An eruption grounds jets: Airport Fast-Travel suspended this round.',
    effect: 'Airport Fast-Travel suspended for 1 round',
    icon: '🌋',
    modifier: { type: 'fastTravelSuspended' },
  },
  {
    id: 'currency-crash',
    title: 'Currency Crash',
    headline: 'Exchange rates collapse: all Fine / Fee tiles 50% off.',
    effect: 'All fine and fee tiles 50% off for 1 round',
    icon: '📉',
    modifier: { type: 'fineTiles', factor: 0.5 },
  },
];

export const SEASONAL_EVENTS_BY_ID = Object.fromEntries(SEASONAL_EVENTS.map((e) => [e.id, e]));
