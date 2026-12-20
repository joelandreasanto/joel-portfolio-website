/* ============================================================================
   TOURIST TRAP — TRIP RECEIPT AWARDS (Section 10)
   Fun travel awards computed from the per-player stats. Ties share an award;
   an award nobody earned (all zero) is shown as unclaimed.
   ============================================================================ */

export const AWARDS = [
  {
    id: 'scammed',
    icon: '😱',
    title: 'Most Scammed Tourist',
    blurb: 'Lost the most to taxi meters and other tourist traps',
    value: (p) => p.stats.scammedAmount,
    format: 'money',
  },
  {
    id: 'wanted',
    icon: '🚩',
    title: 'Most Wanted',
    blurb: 'Collected the most Red Flags',
    value: (p) => p.stats.redFlagsTotal,
    format: 'count',
    unit: ['Red Flag', 'Red Flags'],
  },
  {
    id: 'flyer',
    icon: '✈️',
    title: 'Frequent Flyer',
    blurb: 'Most flights and gondola rides',
    value: (p) => p.stats.airportFlights + p.stats.gondolaRides,
    format: 'count',
    unit: ['ride', 'rides'],
  },
  {
    id: 'tycoon',
    icon: '🎟️',
    title: 'Tycoon',
    blurb: 'Most fees collected from visitors',
    value: (p) => p.stats.rentCollected,
    format: 'money',
  },
];

/** [{...award, best, winners: playerId[]}] for every award, travelers who went bankrupt included. */
export function tripAwards(g) {
  return AWARDS.map((award) => {
    const best = Math.max(0, ...g.players.map((p) => award.value(p) || 0));
    const winners = best > 0 ? g.players.filter((p) => (award.value(p) || 0) === best).map((p) => p.id) : [];
    return { ...award, best, winners };
  });
}

export function formatAwardValue(award, value) {
  if (award.format === 'money') return `$${Math.round(value).toLocaleString('en-US')}`;
  const [one, many] = award.unit;
  return `${value} ${value === 1 ? one : many}`;
}
