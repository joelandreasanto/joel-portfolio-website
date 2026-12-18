# Tourist Trap

A world-tourism board game for joelsanto.ch. Everything lives in `src/tourist-trap/`;
`src/App.jsx` only lazy-loads `TouristTrap.jsx` for the `#tourist-trap` hash route.

**Status: Phase 1 (Core Engine, Data & 2D Board).** Solo against AI bots and local
pass-and-play. No new npm dependencies.

## Run it

```powershell
npm.cmd run dev
# open http://localhost:5173/#tourist-trap
```

Headless balance and rules check (all six board configs, bots only, invariants after
every action):

```powershell
node src/tourist-trap/dev/simulate.js 60
```

## Folder map

```
TouristTrap.jsx            entry point: lobby ↔ game table
config/
  rules.js                 every rule number (fees, rolls, clock, bonus …)
  economy.js               VIP tiers, price/rent curves, mortgage, hubs, utilities
  theme.js                 portfolio palette, set colors, player colors, banknotes
data/
  landmarks.js             the 45-landmark registry
  airports.js              6 airport hubs (SIN always on the square board)
  specialTiles.js          corners, Border Control, utilities, fine and card tiles
  boardingPassDeck.js      22 teal Boarding Pass cards
  travelDiaryDeck.js       22 gold Travel Diary cards
  seasonalEvents.js        global headlines and their rule modifiers
  disasters.js             site damage and weather groundings
  tokens.js                8 brass tokens
engine/                    pure JavaScript, no React
  createGame.js            new match from lobby settings and seats
  reducer.js               gameReducer(state, action): the only way state changes
  boardGenerator.js        parametric 4|6 × 8|10|12 board, set stitching, lobby preview
  geometry.js              tile polygons for any board (shared with the Phase 4 3D world)
  banking.js               physical bills, change, Exact-Match solver, exchange desk
  decisions.js             pending-decision queue (buy, pay, flight die, gondola …)
  movement.js              resumable dice motion, Departure Gate, Teleférico, Fast-Travel
  properties.js            buying, rent, VIP upgrades, mortgages
  tileEffects.js           what every tile does on landing
  cardEffects.js           deck building, drawing and every card effect
  passport.js              visa stamps, Red Flags, Legal Fixer, Diplomatic Immunity
  jail.js                  Foreign Jail, bail and escape rolls
  worldEvents.js           world clock, seasonal headlines, natural disasters
  debt.js                  liquidation, bankruptcy, standings, game over
  selectors.js             read-only queries used by the engine, bots and UI
  ledger.js                event log, transaction ledger, stats, sequence numbers
  rng.js                   seeded mulberry32 dice and shuffles
ai/botBrain.js             chooseBotAction(state): one action per call
hooks/useTouristTrapGame.js  autosave, world-clock ticker, bot scheduler
ui/                        React components (Tailwind, portfolio design system)
  GameTable.jsx            in-game layout and every modal
  lobby/  board/  hud/  wallet/  passport/  property/  cards/  common/
styles/touristTrap.css     tt- scoped animations (respects reduced motion)
dev/simulate.js            headless bot-vs-bot simulation with invariant checks
```

## Architecture

- **One reducer.** UI and bots dispatch plain actions (`ROLL`, `DECIDE`, `PAY`, `EXCHANGE`,
  `UPGRADE_SET`, `MORTGAGE`, `END_TURN`, …), each with `by` = acting player id. An invalid
  action throws a `RuleError` inside the engine and comes back as `lastError` with the
  previous state untouched. Every accepted action advances `seq`.
- **Decisions queue.** Anything that waits for a player is an object in `state.pending`;
  the front one is active. Payments carry follow-up `effects` (grant the tile, ride the
  gondola, leave jail …) that run once the bills are handed over.
- **Physical money.** Wallets hold bill counts per denomination. Paying means placing bills
  on the counter; the bank returns change in the fewest bills. Exact-Match finds the
  fewest-bill combination that covers the amount. The Exchange Desk breaks or combines
  bills at any time, even on other travelers' turns.
- **Deterministic.** All randomness comes from the seeded RNG stored in the state, so a
  saved game resumes exactly and the simulation is reproducible.
- **Saves.** The whole state autosaves to `localStorage` (`tourist-trap:save:v1`) and is
  plain JSON, ready for Phase 3 Firebase sync. Lobby choices and bot pace are kept in
  `tourist-trap:prefs:v1`.

## Rule decisions

Approved fixes to contradictions in the spec:

1. Hexagon corners at 0 / 10 / 20 / 30 / 40 / 50 (scaled by side length): Departure Gate,
   Foreign Jail, Teleférico North, Airport Lounge, Customs Bust, Teleférico South. Border
   Control is a regular mid-side tile on the hexagon only.
2. Square 8 and Square 12 have two 2-tile sets (budget end and luxury end); all other sets
   have 3 tiles.
3. The Teleférico Pass replaces the $50 fare on the hexagon. On any board, at the start of
   your turn on a corner, it glides you to the opposite corner (no tile effect there), then
   you roll.
4. A failed Border Control roll costs $100 + $25 per Red Flag, paid into the Lounge pool.
5. Square boards use 4 of the 6 hubs, always including Singapore Changi (SIN).
6. Economy numbers the spec leaves open are original values in `config/economy.js`
   (mortgage = 50% of price, lifting it costs +10%).
7. Seasonal headlines fire every 5 rounds or every 10 minutes of world clock, whichever
   comes first.
8. Phase 1 ends with a simple standings screen. The Trip Receipt, auctions, trading, chat
   and rooms arrive in their phases.

House-rule readings used by the engine:

- **Money routing.** Fine and fee tiles, Border Control fines, bail, card scams and card
  fines go to the Lounge pool. Purchases, VIP upgrades, repairs, the Legal Fixer, embassy
  fees, charters, gondola fares and Fast-Travel fees go to the bank.
- **Departure Gate.** Any forward move that passes or lands on it pays the allowance unless
  the effect says otherwise; backward moves never pay. The Express Night Bus skips the
  tiles it passes but still pays the allowance.
- **VIP tiers.** A full set moves up or down one tier at a time as a whole; tiers sell back
  at 50%. A set with a mortgaged site cannot be upgraded.
- **Swap Itineraries** swaps board positions only (no tile effect) and skips jailed players.
- **Bankruptcy.** Owing another traveler hands them your cash, sites and keepable cards;
  owing the bank or the pool returns your sites to the market.
- **End trip** (top bar) ranks everyone by net worth.

## Phase 1 note

Without the Phase 2 Trade Table nobody can complete a color route except by luck, so
many bot-only games run long: in the 360-game simulation about 1 in 5 ended by bankruptcy
inside 150 rounds. Use **End trip** to finish and rank by net worth.
