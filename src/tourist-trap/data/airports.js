/* ============================================================================
   TOURIST TRAP — 6 CONTINENTAL AIRPORT HUBS (Section 2)
   One hub is centered on every hexagon side (4 on the square board, always
   including SIN, which the Standby Seat Luck card flies to).
   ============================================================================ */

export const AIRPORTS = [
  { id: 'CAI', code: 'CAI', name: 'Cairo International', city: 'Cairo', region: 'africa', blurb: 'Gateway to the Nile and the Sahara.' },
  { id: 'SIN', code: 'SIN', name: 'Singapore Changi', city: 'Singapore', region: 'asia', blurb: 'Home of the Jewel: a glass dome around an indoor rain vortex.', feature: 'jewelDome' },
  { id: 'SYD', code: 'SYD', name: 'Sydney Kingsford Smith', city: 'Sydney', region: 'oceania', blurb: 'Down Under arrivals beside Botany Bay.' },
  { id: 'GRU', code: 'GRU', name: 'São Paulo Guarulhos', city: 'São Paulo', region: 'southAmerica', blurb: "South America's busiest crossroads." },
  { id: 'JFK', code: 'JFK', name: 'New York JFK', city: 'New York', region: 'northAmerica', blurb: 'Six terminals, one skyline.' },
  { id: 'ZRH', code: 'ZRH', name: 'Zurich Airport', city: 'Zurich', region: 'europe', blurb: 'Punctual departures between lake and Alps.' },
];

export const AIRPORTS_BY_ID = Object.fromEntries(AIRPORTS.map((a) => [a.id, a]));

/** Hub that must appear on every board (Boarding Pass #20, Standby Seat Luck). */
export const REQUIRED_SQUARE_HUB = 'SIN';
