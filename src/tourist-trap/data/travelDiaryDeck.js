/* ============================================================================
   TOURIST TRAP — DECK B: TRAVEL DIARY (22 cards, warm gold postcard, Section 6)
   Scams, disasters, windfalls & stories. `text` is the full story printed
   on the card (Patch 1 copy, verbatim).
   `to`: 'pool' = Airport Lounge jackpot pool, 'bank' = leaves the game.
   Fines, fees and scams feed the pool; repairs go to the bank.
   ============================================================================ */

export const TRAVEL_DIARY_DECK = [
  {
    id: 'td-camera-jackpot',
    no: 1,
    title: 'Travel Insurance Camera Jackpot',
    text: 'Your stolen camera claim actually got approved without a 6-month email war—collect a massive $350 payout!',
    effect: { type: 'collect', amount: 350 },
  },
  {
    id: 'td-shoe-shine',
    no: 2,
    title: 'Istanbul Shoe-Shine Scam',
    text: 'A friendly guy drops his brush right in front of you. You hand it back; he insists on shining your sneakers as a \'thank you\'—then demands a $30 donation.',
    effect: { type: 'pay', amount: 30, to: 'pool', scam: true },
  },
  {
    id: 'td-cousins-tailor',
    no: 3,
    title: 'Tuk-Tuk "Cousin\'s Tailor" Detour',
    text: 'Your driver ignores your hotel and drops you at his \'cousin\'s silk emporium.\' Buy an overpriced, itchy suit just to escape—pay $100.',
    effect: { type: 'pay', amount: 100, to: 'pool', scam: true },
  },
  {
    id: 'td-monk-bracelet',
    no: 4,
    title: 'Fake Monk Bracelet',
    text: 'Someone slips a \'lucky\' bead bracelet onto your wrist with a warm smile and refuses to let go until you donate $50.',
    effect: { type: 'pay', amount: 50, to: 'pool', scam: true },
  },
  {
    id: 'td-decimal-mistake',
    no: 5,
    title: 'Currency Decimal Mistake',
    text: 'You misread the zeros on the exchange rate and accidentally tipped $120 instead of $12. Pay $100 into the Airport Lounge Pool.',
    effect: { type: 'pay', amount: 100, to: 'pool' },
  },
  {
    id: 'td-resort-fee',
    no: 6,
    title: 'Hidden Resort Fee',
    text: 'At checkout, your \'all-inclusive\' hotel unveils a mandatory towel, Wi-Fi, and oxygen tax. Pay $35 per Attraction you own.',
    effect: { type: 'payPerAttraction', amount: 35, to: 'pool', scam: true },
  },
  {
    id: 'td-ticket-inspector',
    no: 7,
    title: 'Train Ticket Inspector',
    text: 'You assumed nobody checked tickets on regional trains. The inspector disagrees—pay an $80 fine and add 1 Red Flag to your Passport.',
    effect: { type: 'pay', amount: 80, to: 'pool', redFlag: 'Ticket dodging on a regional train' },
  },
  {
    id: 'td-dumpling-vlog',
    no: 8,
    title: 'Viral Dumpling Vlog',
    text: 'Your midnight clip of a hidden $2 dumpling alley hits 2 million views. The local tourism board pays you a $100 licensing fee!',
    effect: { type: 'collect', amount: 100 },
  },
  {
    id: 'td-eu261',
    no: 9,
    title: 'EU261 Flight Delay Payout',
    text: 'Your flight was delayed 4 hours and the EU compensation claim actually landed in your bank account—collect $250!',
    effect: { type: 'collect', amount: 250 },
  },
  {
    id: 'td-drone-shot',
    no: 10,
    title: 'Viral Sunset Drone Shot',
    text: 'Your golden-hour drone shot goes mega-viral and everyone wants a print. Collect $50 from every other player.',
    effect: { type: 'collectFromEach', amount: 50 },
  },
  {
    id: 'td-lounge-heist',
    no: 11,
    title: 'Airport Lounge Buffet Heist',
    text: 'You talked your way into a First-Class lounge and lived off free espresso and champagne for 6 hours. Collect $75 in saved meal money.',
    effect: { type: 'collect', amount: 75 },
  },
  {
    id: 'td-vat-refund',
    no: 12,
    title: 'Duty-Free VAT Refund',
    text: 'For once, the customs stamp desk was actually open before boarding. Collect $150!',
    effect: { type: 'collect', amount: 150 },
  },
  {
    id: 'td-flash-flood',
    no: 13,
    title: 'Flash Flood Damage',
    text: 'A sudden coastal storm washes out the boardwalks at your tourist sites. Pay $40 per VIP upgrade level you own for emergency repairs.',
    effect: { type: 'payPerUpgradeLevel', amount: 40, to: 'bank', disaster: true },
  },
  {
    id: 'td-roof-leak',
    no: 14,
    title: 'Monsoon Roof Leak',
    text: 'Torrential rain pours straight through the souvenir shop roofs. Pay $25 per Attraction you own for repairs.',
    effect: { type: 'payPerAttraction', amount: 25, to: 'bank', disaster: true },
  },
  {
    id: 'td-street-food',
    no: 15,
    title: 'Street Food Roulette',
    text: 'That lukewarm roadside skewer was a gamble you definitely lost. Pay $75 at the tourist clinic.',
    effect: { type: 'pay', amount: 75, to: 'pool' },
  },
  {
    id: 'td-pickpocket',
    no: 16,
    title: 'Pickpocket on the Metro',
    text: 'The subway car gets mysteriously packed right before the doors close—and your pocket feels lighter. Pay $90 into the Lounge Pool.',
    effect: { type: 'pay', amount: 90, to: 'pool', scam: true },
  },
  {
    id: 'td-airport-water',
    no: 17,
    title: 'Overpriced Airport Water',
    text: 'You forgot to empty your bottle before security and had to buy a tiny water at the gate. Pay $20 into the Lounge Pool.',
    effect: { type: 'pay', amount: 20, to: 'pool', scam: true },
  },
  {
    id: 'td-lost-luggage',
    no: 18,
    title: 'Lost Luggage Reimbursement',
    text: 'Your suitcase took a solo vacation to Reykjavik for three days. The airline pays you $125 for replacement clothes.',
    effect: { type: 'collect', amount: 125 },
  },
  {
    id: 'td-haggling',
    no: 19,
    title: 'Souvenir Haggling Masterclass',
    text: 'You walked away from the bazaar stall three times and got the real local price. Collect $80 in saved cash.',
    effect: { type: 'collect', amount: 80 },
  },
  {
    id: 'td-tour-guide-fine',
    no: 20,
    title: 'Unlicensed Tour Guide Fine',
    text: 'Municipal police catch you leading a group without a local guide badge. Pay $60 and add 1 Red Flag to your Passport.',
    effect: { type: 'pay', amount: 60, to: 'pool', redFlag: 'Unlicensed tour guiding' },
  },
  {
    id: 'td-dinner-split',
    no: 21,
    title: 'Group Dinner Split Drama',
    text: 'You put the whole restaurant bill on your card and finally chased everyone down on Splitwise. Collect $35 from every other player.',
    effect: { type: 'collectFromEach', amount: 35 },
  },
  {
    id: 'td-blog-sponsorship',
    no: 22,
    title: 'Travel Blog Sponsorship',
    text: 'A luggage brand loves your itinerary posts and wires you a $200 sponsorship bonus!',
    effect: { type: 'collect', amount: 200 },
  },
];
