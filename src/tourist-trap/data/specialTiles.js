/* ============================================================================
   TOURIST TRAP — CORNERS & SPECIAL NON-ATTRACTION TILES (Section 2)
   ============================================================================ */

export const CORNERS = {
  departureGate: {
    kind: 'departureGate',
    name: 'Departure Gate',
    short: 'Departure Gate',
    glyph: 'departure',
    description: 'Passing or landing here collects your $200 travel allowance.',
  },
  foreignJail: {
    kind: 'foreignJail',
    name: 'Foreign Jail',
    short: 'Foreign Jail',
    subtitle: 'Just Visiting',
    glyph: 'jail',
    description:
      'Detained for contraband or violations. Escape by rolling doubles, paying bail ($50 + $25 per Red Flag) or using Diplomatic Immunity. Landing here normally means you are just visiting.',
  },
  airportLounge: {
    kind: 'airportLounge',
    name: 'Airport Lounge',
    short: 'Airport Lounge',
    subtitle: 'Jackpot Pool',
    glyph: 'lounge',
    description: 'Collect every dollar sitting in the Lounge jackpot pool from fines, fees and scams.',
  },
  customsBust: {
    kind: 'customsBust',
    name: 'Customs Bust',
    short: 'Customs Bust',
    subtitle: 'Go to Foreign Jail',
    glyph: 'customs',
    description: 'Busted at customs. Go straight to Foreign Jail without collecting the Departure Gate bonus.',
  },
  telefericoNorth: {
    kind: 'teleferico',
    station: 'north',
    name: 'Teleférico Station North',
    short: 'Teleférico N',
    glyph: 'gondola',
    description:
      'Pay $50 or use a Teleférico Pass to glide across the aerial gondola to Teleférico Station South, then finish any remaining dice steps.',
  },
  telefericoSouth: {
    kind: 'teleferico',
    station: 'south',
    name: 'Teleférico Station South',
    short: 'Teleférico S',
    glyph: 'gondola',
    description:
      'Pay $50 or use a Teleférico Pass to glide across the aerial gondola to Teleférico Station North, then finish any remaining dice steps.',
  },
};

/** Corner order per board shape. Index k sits at tile k × tilesPerSide. */
export const CORNER_ORDER = {
  4: ['departureGate', 'foreignJail', 'airportLounge', 'customsBust'],
  6: ['departureGate', 'foreignJail', 'telefericoNorth', 'airportLounge', 'customsBust', 'telefericoSouth'],
};

export const BORDER_CONTROL = {
  kind: 'borderControl',
  name: 'Border Control',
  short: 'Border Control',
  glyph: 'passport',
  description:
    'Pay a $50 fast-track visa fee, or roll 4+ on 1d6 to pass free (5+ if your Passport carries any Red Flags). A failed roll costs $100 + $25 per Red Flag.',
};

export const UTILITIES = [
  {
    kind: 'utility',
    id: 'telecom',
    name: 'Global Telecom / Roaming eSIM',
    short: 'Roaming eSIM',
    glyph: 'signal',
    tagline: 'Forgot to switch off data roaming',
  },
  {
    kind: 'utility',
    id: 'baggage',
    name: 'Budget Airline Baggage Desk',
    short: 'Baggage Desk',
    glyph: 'suitcase',
    tagline: 'Carry-on is 400g overweight',
  },
];

export const FINE_TILES = [
  {
    kind: 'taxi',
    id: 'taxi',
    name: 'Broken-Meter Taxi / Tuk-Tuk',
    short: 'Broken-Meter Taxi',
    glyph: 'taxi',
    description: 'Fee = 2d6 × $10 × regional factor (×0.5 Africa, ×1 Asia / S. America, ×2 N. America / Oceania, ×3 Europe).',
  },
  {
    kind: 'currencyExchange',
    id: 'currency-exchange',
    name: 'Airport Currency Exchange',
    short: 'Currency Exchange',
    glyph: 'exchange',
    description: 'Roll 1d6 × $15 bad-rate loss.',
  },
  {
    kind: 'souvenirDuty',
    id: 'souvenir-duty',
    name: 'Customs Souvenir Duty',
    short: 'Souvenir Duty',
    glyph: 'duty',
    description: 'Pay a flat $120 or 10% of your current cash, your choice (+$25 per Red Flag).',
  },
  {
    kind: 'clinic',
    id: 'clinic',
    name: 'Tropical Clinic / Emergency Medevac',
    short: 'Tropical Clinic',
    glyph: 'medevac',
    description: 'Pay the $150 hospital bill, or get airlifted back to Departure Gate with no bonus.',
  },
];

export const CARD_TILES = {
  boardingPass: {
    kind: 'card',
    deck: 'boardingPass',
    name: 'Boarding Pass',
    short: 'Boarding Pass',
    glyph: 'ticket',
    description: 'Draw a teal Boarding Pass: movement, transit, shortcuts, weather and border chaos.',
  },
  travelDiary: {
    kind: 'card',
    deck: 'travelDiary',
    name: 'Travel Diary',
    short: 'Travel Diary',
    glyph: 'postcard',
    description: 'Draw a gold Travel Diary postcard: scams, disasters, windfalls and stories.',
  },
};
