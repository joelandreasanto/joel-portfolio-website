/* ============================================================================
   TOURIST TRAP — SHUFFLED LANDMARK REGISTRY (47 core landmarks, Section 5)
   priceTier: 1 = budget (near Departure Gate) → 5 = luxury (near Finish).
   biome: 3D biome patch stitched behind the tile (Phase 4).
   ambience: biome soundscape key (Phase 5).
   glyph: 2D tile icon key (ui/board/LandmarkGlyph.jsx).

   Patch 3: every pool holds at least 6 landmarks (the 72-tile Marathon
   draws 6 per side, one side per region). Cliffs of Dover made way for the
   Sagrada Família; Stonehenge and the Sydney Opera House joined. The ids
   `sagrada_familia` and `stonehenge` are spelled as requested (they are
   also the .glb file names that scripts/sync-models.mjs matches).
   ============================================================================ */

export const REGIONS = ['africa', 'asia', 'oceania', 'southAmerica', 'northAmerica', 'europe'];

export const LANDMARKS = [
  // ── Africa & Middle East (8) ────────────────────────────────────────────
  { id: 'el-jem', no: 1, name: 'El Jem Amphitheatre', short: 'El Jem', country: 'Tunisia', flag: '🇹🇳', region: 'africa', subregion: 'northAfrica', priceTier: 1, biome: 'desertDunes', ambience: 'desertWind', glyph: 'arena', blurb: 'A Roman colosseum rising out of an olive-country town.' },
  { id: 'deadvlei', no: 2, name: 'Deadvlei', short: 'Deadvlei', country: 'Namibia', flag: '🇳🇦', region: 'africa', subregion: 'southernAfrica', priceTier: 2, biome: 'redClayPan', ambience: 'desertWind', glyph: 'deadTree', blurb: 'Orange dunes ring a white clay pan of 900-year-old black camelthorn trees.', feature: 'orangeDunesDeadTrees' },
  { id: 'kilimanjaro', no: 4, name: 'Mount Kilimanjaro', short: 'Kilimanjaro', country: 'Tanzania', flag: '🇹🇿', region: 'africa', subregion: 'eastAfrica', priceTier: 3, biome: 'savannaGorge', ambience: 'savanna', glyph: 'flatPeak', blurb: "Africa's snow-capped roof floating above the savanna." },
  { id: 'ait-benhaddou', no: 5, name: 'Ait Benhaddou', short: 'Ait Benhaddou', country: 'Morocco', flag: '🇲🇦', region: 'africa', subregion: 'northAfrica', priceTier: 1, biome: 'desertDunes', ambience: 'desertWind', glyph: 'kasbah', blurb: 'A mud-brick ksar on the old caravan road to the Sahara.' },
  { id: 'baalbek', no: 6, name: 'Baalbek', short: 'Baalbek', country: 'Lebanon', flag: '🇱🇧', region: 'africa', subregion: 'middleEast', priceTier: 1, biome: 'desertDunes', ambience: 'desertWind', glyph: 'columns', blurb: 'Six giant columns of the Temple of Jupiter in the Bekaa Valley.' },
  { id: 'petra', no: 7, name: 'Petra', short: 'Petra', country: 'Jordan', flag: '🇯🇴', region: 'africa', subregion: 'middleEast', priceTier: 4, biome: 'redClayPan', ambience: 'desertWind', glyph: 'facade', blurb: 'The Treasury, carved straight into rose-red sandstone.' },
  { id: 'giza', no: 8, name: 'Pyramids of Giza & Sphinx', short: 'Giza', country: 'Egypt', flag: '🇪🇬', region: 'africa', subregion: 'northAfrica', priceTier: 5, biome: 'desertDunes', ambience: 'desertWind', glyph: 'pyramid', blurb: 'The last standing wonder of the ancient world, guarded by the Sphinx.' },
  { id: 'luxor', no: 9, name: 'Luxor Temple', short: 'Luxor', country: 'Egypt', flag: '🇪🇬', region: 'africa', subregion: 'northAfrica', priceTier: 2, biome: 'desertDunes', ambience: 'desertWind', glyph: 'obelisk', blurb: 'Pharaonic pylons and an obelisk glowing on the east bank of the Nile.' },

  // ── Asia (9) ────────────────────────────────────────────────────────────
  { id: 'ha-long-bay', no: 10, name: 'Ha Long Bay', short: 'Ha Long Bay', country: 'Vietnam', flag: '🇻🇳', region: 'asia', subregion: 'southSeAsia', priceTier: 3, biome: 'limestoneSea', ambience: 'ocean', glyph: 'karst', blurb: 'Two thousand limestone islets rising from emerald water.' },
  { id: 'angkor-wat', no: 11, name: 'Angkor Wat', short: 'Angkor Wat', country: 'Cambodia', flag: '🇰🇭', region: 'asia', subregion: 'southSeAsia', priceTier: 4, biome: 'mossyJungle', ambience: 'jungle', glyph: 'templeTowers', blurb: 'Lotus-bud towers mirrored in the moat at sunrise.' },
  { id: 'mehrangarh', no: 12, name: 'Mehrangarh Fort', short: 'Mehrangarh', country: 'Jodhpur, India', flag: '🇮🇳', region: 'asia', subregion: 'southSeAsia', priceTier: 1, biome: 'sandstoneFort', ambience: 'plaza', glyph: 'fortress', blurb: 'A cliff-top fortress above the blue city of Jodhpur.' },
  { id: 'golden-temple', no: 13, name: 'Golden Temple', short: 'Golden Temple', country: 'Amritsar, India', flag: '🇮🇳', region: 'asia', subregion: 'southSeAsia', priceTier: 2, biome: 'sandstoneFort', ambience: 'plaza', glyph: 'goldenDome', blurb: 'Harmandir Sahib shimmering on its sacred pool.' },
  { id: 'sigiriya', no: 14, name: 'Sigiriya Rock', short: 'Sigiriya', country: 'Sri Lanka', flag: '🇱🇰', region: 'asia', subregion: 'southSeAsia', priceTier: 1, biome: 'mossyJungle', ambience: 'jungle', glyph: 'monolith', blurb: 'The Lion Rock fortress towering over the jungle canopy.' },
  { id: 'great-wall', no: 15, name: 'Great Wall', short: 'Great Wall', country: 'China', flag: '🇨🇳', region: 'asia', subregion: 'eastAsia', priceTier: 5, biome: 'cherryBlossomPeak', ambience: 'alpine', glyph: 'greatWall', blurb: 'Watchtowers snaking over misty ridgelines for thousands of miles.' },
  { id: 'fushimi-inari', no: 16, name: 'Fushimi Inari Gates', short: 'Fushimi Inari', country: 'Japan', flag: '🇯🇵', region: 'asia', subregion: 'eastAsia', priceTier: 3, biome: 'cherryBlossomPeak', ambience: 'jungle', glyph: 'torii', blurb: 'Ten thousand vermilion torii gates climbing Mount Inari.' },
  { id: 'himeji', no: 17, name: 'Himeji Castle', short: 'Himeji', country: 'Japan', flag: '🇯🇵', region: 'asia', subregion: 'eastAsia', priceTier: 3, biome: 'cherryBlossomPeak', ambience: 'plaza', glyph: 'japaneseCastle', blurb: 'The White Heron castle amid a sea of cherry blossoms.' },
  { id: 'mt-fuji', no: 18, name: 'Mt. Fuji & Chureito Pagoda', short: 'Mt. Fuji', country: 'Japan', flag: '🇯🇵', region: 'asia', subregion: 'eastAsia', priceTier: 4, biome: 'cherryBlossomPeak', ambience: 'alpine', glyph: 'fujiPagoda', blurb: 'The five-storey pagoda framing a perfect snow cone.' },

  // ── Oceania & Pacific (6) ───────────────────────────────────────────────
  { id: 'rapa-nui', no: 19, name: 'Moai of Rapa Nui', short: 'Rapa Nui', country: 'Easter Island', flag: '🇨🇱', region: 'oceania', subregion: 'pacific', priceTier: 2, biome: 'volcanicGrass', ambience: 'ocean', glyph: 'moai', blurb: 'Stone ancestors standing watch on volcanic grassland.' },
  { id: 'twelve-apostles', no: 20, name: 'Twelve Apostles', short: '12 Apostles', country: 'Australia', flag: '🇦🇺', region: 'oceania', subregion: 'australia', priceTier: 2, biome: 'turquoiseFjordReef', ambience: 'ocean', glyph: 'seaStacks', blurb: 'Limestone sea stacks battered by the Southern Ocean.' },
  { id: 'uluru', no: 21, name: 'Uluru', short: 'Uluru', country: 'Australia', flag: '🇦🇺', region: 'oceania', subregion: 'australia', priceTier: 4, biome: 'redOutback', ambience: 'desertWind', glyph: 'outbackRock', blurb: 'The sacred monolith that glows red at sunset.', feature: 'sunsetGlow' },
  { id: 'milford-sound', no: 22, name: 'Milford Sound', short: 'Milford Sound', country: 'New Zealand', flag: '🇳🇿', region: 'oceania', subregion: 'newZealand', priceTier: 3, biome: 'turquoiseFjordReef', ambience: 'alpine', glyph: 'fjord', blurb: 'Mitre Peak plunging into a rain-fed fjord.' },
  { id: 'sydney-opera-house', no: 46, name: 'Sydney Opera House', short: 'Opera House', country: 'Australia', flag: '🇦🇺', region: 'oceania', subregion: 'australia', priceTier: 4, biome: 'coastalBay', ambience: 'ocean', glyph: 'operaHouse', blurb: 'White concrete sails unfurled over Sydney Harbour.' },
  { id: 'bora-bora', no: 23, name: 'Mount Otemanu / Bora Bora', short: 'Bora Bora', country: 'French Polynesia', flag: '🇵🇫', region: 'oceania', subregion: 'pacific', priceTier: 5, biome: 'turquoiseFjordReef', ambience: 'ocean', glyph: 'lagoonPeak', blurb: 'An emerald peak above an impossibly turquoise lagoon.' },

  // ── South & Central America (6) ─────────────────────────────────────────
  { id: 'chichen-itza', no: 24, name: 'Chichen Itza', short: 'Chichen Itza', country: 'Mexico', flag: '🇲🇽', region: 'southAmerica', subregion: 'centralAmerica', priceTier: 3, biome: 'rainforestTepui', ambience: 'jungle', glyph: 'stepPyramid', blurb: 'El Castillo, where a serpent of shadow descends at the equinox.' },
  { id: 'cristo-redentor', no: 26, name: 'Cristo Redentor', short: 'Cristo Redentor', country: 'Brazil', flag: '🇧🇷', region: 'southAmerica', subregion: 'southAmerica', priceTier: 4, biome: 'rainforestTepui', ambience: 'plaza', glyph: 'christ', blurb: 'Arms wide open above Rio from the summit of Corcovado.' },
  { id: 'fitz-roy', no: 28, name: 'Mount Fitz Roy', short: 'Fitz Roy', country: 'Patagonia', flag: '🇦🇷', region: 'southAmerica', subregion: 'southAmerica', priceTier: 2, biome: 'glacialSpires', ambience: 'alpine', glyph: 'spires', blurb: 'Granite spires torn by Patagonian wind.' },
  { id: 'machu-picchu', no: 29, name: 'Machu Picchu', short: 'Machu Picchu', country: 'Peru', flag: '🇵🇪', region: 'southAmerica', subregion: 'southAmerica', priceTier: 5, biome: 'mistyAndes', ambience: 'jungle', glyph: 'terraces', blurb: 'The Inca citadel in the clouds below Huayna Picchu.' },
  { id: 'arequipa', no: 30, name: 'Plaza de Armas Arequipa', short: 'Arequipa', country: 'Peru', flag: '🇵🇪', region: 'southAmerica', subregion: 'southAmerica', priceTier: 1, biome: 'mistyAndes', ambience: 'plaza', glyph: 'cathedral', blurb: 'The White City cathedral beneath the Misti volcano.' },
  { id: 'isla-del-sol', no: 31, name: 'Isla del Sol', short: 'Isla del Sol', country: 'Bolivia', flag: '🇧🇴', region: 'southAmerica', subregion: 'southAmerica', priceTier: 1, biome: 'mistyAndes', ambience: 'ocean', glyph: 'island', blurb: 'Birthplace of the sun on high-altitude Lake Titicaca.' },

  // ── North America (6) ───────────────────────────────────────────────────
  { id: 'lake-louise', no: 32, name: 'Lake Louise / Banff', short: 'Lake Louise', country: 'Canada', flag: '🇨🇦', region: 'northAmerica', subregion: 'northAmerica', priceTier: 2, biome: 'glacialLake', ambience: 'alpine', glyph: 'lakePeaks', blurb: 'Glacier-fed turquoise under the Victoria Glacier.' },
  { id: 'yellowstone', no: 33, name: 'Yellowstone', short: 'Yellowstone', country: 'USA', flag: '🇺🇸', region: 'northAmerica', subregion: 'northAmerica', priceTier: 2, biome: 'geothermalBasin', ambience: 'savanna', glyph: 'geyser', blurb: 'Old Faithful and a basin of erupting steaming geysers.', feature: 'steamingGeysers' },
  { id: 'empire-state', no: 34, name: 'Empire State Building', short: 'Empire State', country: 'New York, USA', flag: '🇺🇸', region: 'northAmerica', subregion: 'northAmerica', priceTier: 4, biome: 'coastalBay', ambience: 'plaza', glyph: 'empireState', blurb: 'Manhattan’s stepped Art Deco limestone skyscraper and illuminated spire.' },
  { id: 'grand-canyon', no: 35, name: 'Grand Canyon', short: 'Grand Canyon', country: 'USA', flag: '🇺🇸', region: 'northAmerica', subregion: 'northAmerica', priceTier: 4, biome: 'layeredRedCanyon', ambience: 'desertWind', glyph: 'canyon', blurb: 'Two billion years of rock layered in red and gold.' },
  { id: 'golden-gate', no: 36, name: 'Golden Gate Bridge', short: 'Golden Gate', country: 'USA', flag: '🇺🇸', region: 'northAmerica', subregion: 'northAmerica', priceTier: 4, biome: 'coastalBay', ambience: 'ocean', glyph: 'suspensionBridge', blurb: 'International Orange towers piercing the fog.' },
  { id: 'statue-of-liberty', no: 37, name: 'Statue of Liberty', short: 'Liberty', country: 'USA', flag: '🇺🇸', region: 'northAmerica', subregion: 'northAmerica', priceTier: 5, biome: 'coastalBay', ambience: 'ocean', glyph: 'torchStatue', blurb: 'Lady Liberty lifting her torch over New York Harbor.' },

  // ── Europe (9) ──────────────────────────────────────────────────────────
  { id: 'sagrada_familia', no: 38, name: 'Sagrada Família', short: 'Sagrada Família', country: 'Barcelona, Spain', flag: '🇪🇸', region: 'europe', subregion: 'southernEurope', priceTier: 4, biome: 'mediterraneanStone', ambience: 'plaza', glyph: 'sagrada', blurb: "Gaudí's basilica, its stone spires still climbing over Barcelona." },
  { id: 'stonehenge', no: 47, name: 'Stonehenge', short: 'Stonehenge', country: 'Wiltshire, UK', flag: '🇬🇧', region: 'europe', subregion: 'westernEurope', priceTier: 2, biome: 'chalkDowns', ambience: 'savanna', glyph: 'trilithon', blurb: 'A ring of sarsen trilithons aligned with the midsummer sunrise.' },
  { id: 'mont-saint-michel', no: 39, name: 'Mont-Saint-Michel', short: 'Mont-St-Michel', country: 'France', flag: '🇫🇷', region: 'europe', subregion: 'westernEurope', priceTier: 3, biome: 'whiteCliffsSea', ambience: 'ocean', glyph: 'tidalAbbey', blurb: 'An abbey island cut off twice a day by racing tides.', feature: 'tidalIsland' },
  { id: 'neuschwanstein', no: 40, name: 'Neuschwanstein Castle', short: 'Neuschwanstein', country: 'Germany', flag: '🇩🇪', region: 'europe', subregion: 'centralEurope', priceTier: 3, biome: 'alpineSnow', ambience: 'alpine', glyph: 'fairytaleCastle', blurb: "King Ludwig II's fairy-tale castle above the Bavarian Alps." },
  { id: 'acropolis', no: 41, name: 'Acropolis', short: 'Acropolis', country: 'Greece', flag: '🇬🇷', region: 'europe', subregion: 'southernEurope', priceTier: 4, biome: 'mediterraneanStone', ambience: 'plaza', glyph: 'columns', blurb: 'The Parthenon crowning the sacred rock of Athens.' },
  { id: 'colosseum', no: 42, name: 'Colosseum', short: 'Colosseum', country: 'Italy', flag: '🇮🇹', region: 'europe', subregion: 'southernEurope', priceTier: 5, biome: 'mediterraneanStone', ambience: 'plaza', glyph: 'arena', blurb: "Rome's Flavian amphitheatre, still roaring after 2,000 years." },
  { id: 'ponte-vecchio', no: 43, name: 'Ponte Vecchio', short: 'Ponte Vecchio', country: 'Florence, Italy', flag: '🇮🇹', region: 'europe', subregion: 'southernEurope', priceTier: 2, biome: 'mediterraneanStone', ambience: 'plaza', glyph: 'archBridge', blurb: 'Goldsmith shops hanging over the Arno.' },
  { id: 'st-peters', no: 44, name: "St. Peter's Basilica", short: "St. Peter's", country: 'Vatican', flag: '🇻🇦', region: 'europe', subregion: 'southernEurope', priceTier: 5, biome: 'mediterraneanStone', ambience: 'plaza', glyph: 'basilicaDome', blurb: "Michelangelo's dome, lit by flickering rooftop candles at night.", feature: 'rooftopCandles' },
  { id: 'matterhorn', no: 45, name: 'Matterhorn', short: 'Matterhorn', country: 'Switzerland', flag: '🇨🇭', region: 'europe', subregion: 'centralEurope', priceTier: 4, biome: 'alpineSnow', ambience: 'alpine', glyph: 'matterhorn', blurb: 'The pyramid peak of the Alps above Zermatt.' },
];

/** Retired from the draw; kept so saved trips that drew them still render and sound right. */
export const RETIRED_LANDMARKS = [
  { id: 'cliffs-of-dover', name: 'Cliffs of Dover', short: 'Dover', country: 'England', flag: '🇬🇧', region: 'europe', subregion: 'westernEurope', priceTier: 1, biome: 'whiteCliffsSea', ambience: 'ocean', glyph: 'chalkCliffs' },
  { id: 'yosemite', name: 'Yosemite Half Dome', short: 'Half Dome', country: 'USA', flag: '🇺🇸', region: 'northAmerica', subregion: 'northAmerica', priceTier: 3, biome: 'glacialLake', ambience: 'alpine', glyph: 'halfDome' },
  { id: 'victoria-falls', name: 'Victoria Falls', short: 'Victoria Falls', country: 'Zambia / Zimbabwe', flag: '🇿🇲', region: 'africa', subregion: 'southernAfrica', priceTier: 3, biome: 'savannaGorge', ambience: 'waterfall', glyph: 'waterfall' },
  { id: 'angel-falls', name: 'Angel Falls / Salto Ángel', short: 'Angel Falls', country: 'Venezuela', flag: '🇻🇪', region: 'southAmerica', subregion: 'southAmerica', priceTier: 2, biome: 'rainforestTepui', ambience: 'waterfall', glyph: 'waterfall' },
  { id: 'iguazu', name: 'Iguazu Falls', short: 'Iguazu', country: 'Argentina / Brazil', flag: '🇦🇷', region: 'southAmerica', subregion: 'southAmerica', priceTier: 3, biome: 'rainforestTepui', ambience: 'waterfall', glyph: 'waterfall' },
  { id: 'niagara-falls', name: 'Niagara Falls', short: 'Niagara Falls', country: 'Canada / USA', flag: '🇨🇦', region: 'northAmerica', subregion: 'northAmerica', priceTier: 3, biome: 'coastalBay', ambience: 'waterfall', glyph: 'waterfall' },
];

export const LANDMARKS_BY_ID = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));

/** Subregions affected by the Monsoon Season headline (South / SE Asia). */
export const MONSOON_SUBREGIONS = ['southSeAsia'];
