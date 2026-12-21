/* ============================================================================
   FORMULA FRENZY — 8 SCULPTED CAR TOKENS (BADGE-FREE SILHOUETTES)
   ============================================================================ */

export const CARS = [
  {
    id: 'modern-formula',
    name: 'Modern Formula',
    era: '2020s Open-Wheel',
    short: 'Modern GP',
    desc: 'Low sculpted nose, halo cockpit, wide front and rear wings.',
  },
  {
    id: 'classic-formula',
    name: 'Classic 60s Formula',
    era: '1960s Grand Prix',
    short: '60s Cigar',
    desc: 'Narrow cigar fuselage, exposed wheels and open cockpit.',
  },
  {
    id: 'f40',
    name: 'F40 Twin-Turbo',
    era: '1987 Supercar',
    short: 'F40',
    desc: 'Low Italian wedge with signature tall integrated rear wing.',
  },
  {
    id: '250-gto',
    name: '250 GTO',
    era: '1962 GT Berlinetta',
    short: '250 GTO',
    desc: 'Long sculpted bonnet, flowing fastback roof and Kamm tail.',
  },
  {
    id: '917k',
    name: '917K Endurance',
    era: '1970 Prototype',
    short: '917K',
    desc: 'Tear-drop endurance canopy with swept short-tail twin fins.',
  },
  {
    id: '911-classic',
    name: '911 Classic',
    era: '1973 Coupe',
    short: '911 Classic',
    desc: 'Unmistakable sloping roofline, proud fenders and ducktail.',
  },
  {
    id: 'zonda-cinque',
    name: 'Zonda Cinque',
    era: '2009 Hypercar',
    short: 'Zonda',
    desc: 'Cab-forward tear-drop cockpit, roof intake scoop and GT wing.',
  },
  {
    id: 'countach',
    name: 'Countach Wedge',
    era: '1974 Supercar',
    short: 'Countach',
    desc: 'Razor-sharp wedge profile, angular arches and signature V-wing.',
  },
];

export const CARS_BY_ID = Object.fromEntries(CARS.map((c) => [c.id, c]));

export const DEFAULT_BOT_NAMES = [
  'Niki',
  'Ayrton',
  'Alain',
  'Jochen',
  'Michele',
  'Stirling',
];
