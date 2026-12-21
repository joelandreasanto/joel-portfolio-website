# Tourist Trap

A world-tourism board game for joelsanto.ch. Everything lives in `src/tourist-trap/`;
`src/App.jsx` only lazy-loads `TouristTrap.jsx` for the `#tourist-trap` hash route and for
room invite links (`?room=CODE`).

**Status: all five phases built.** Phase 5 (Procedural Audio & Polish) on top of Phase 4
(3D World), Phase 3 (Firebase Realtime Multiplayer), Phase 2 (Social, Trading & Trip
Receipt) and Phase 1 (Core Engine, Data & 2D Board). The board is a live-switchable 3D
World Table or 2D Tactical Board, every sound is synthesized live with the Web Audio API,
and the game wears its own TT (π) monogram. Private online rooms with a room code and
invite link, plus solo against AI bots and local pass-and-play, which need no Firebase. The
npm dependencies are the official `firebase` SDK, downloaded only when someone opens an
online room, and `three` (Three.js), downloaded only when the 3D table is first shown.

## Run it

```powershell
npm.cmd install            # once: brings in the firebase and three packages
npm.cmd run dev
# open http://localhost:5173/#tourist-trap
```

Without a Firebase config the lobby simply leaves online rooms out (an invite link then says
online rooms are not set up on this site). See **Online rooms: Firebase setup** below.

Headless balance and rules check (all six board configs, bots only, trades in every game,
Live Auctions in every other game, invariants after every action):

```powershell
node src/tourist-trap/dev/simulate.js 60
```

Online room test against the local Firebase emulators (optional, needs a Java JDK 21+):
three accounts create and join a room, the security rules are probed, a fast trip is played
with a reload mid-game, and every browser must end on the identical state.

```powershell
npx.cmd firebase-tools@14 emulators:exec --only auth,database --project demo-tourist-trap --config src/tourist-trap/net/firebase.emulator.json "node src/tourist-trap/dev/onlineRoomTest.js"
```

## Folder map

```
TouristTrap.jsx            entry point: lobby ↔ game table ↔ online room
config/
  rules.js                 every rule number (fees, rolls, clock, bonus …)
  economy.js               VIP tiers, price/ticket-fee curves, mortgage, hubs, utilities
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
  botChatter.js            bot chat quips and the quick chat emotes
engine/                    pure JavaScript, no React
  createGame.js            new match from lobby settings and seats
  reducer.js               gameReducer(state, action): the only way state changes
  boardGenerator.js        parametric 4|6 × 8|10|12 board, set stitching, lobby preview
  geometry.js              tile polygons for any board (shared by the 2D board and the 3D world)
  banking.js               physical bills, change, Exact-Match solver, exchange desk
  decisions.js             pending-decision queue (buy, pay, flight die, gondola …)
  movement.js              resumable dice motion, Departure Gate, Teleférico, Fast-Travel
  properties.js            buying, visitor fees, Free-Stay Vouchers, VIP upgrades, mortgages
  tileEffects.js           what every tile does on landing
  cardEffects.js           deck building, drawing and every card effect
  passport.js              visa stamps, Red Flags, Legal Fixer, Diplomatic Immunity
  jail.js                  Foreign Jail, bail and escape rolls
  worldEvents.js           world clock, seasonal headlines, natural disasters
  debt.js                  liquidation, bankruptcy, standings, game over
  trading.js               Trade & Offer Table: offers, counters, expiry, vouchers
  auction.js               Live Auctions on declined sites
  chat.js                  Room Chat messages and rate-limited bot quips
  awards.js                Trip Receipt travel awards
  migrate.js               brings older saves up to the current state version
  selectors.js             read-only queries used by the engine, bots and UI
  ledger.js                event log, transaction ledger, stats, sequence numbers
  rng.js                   seeded mulberry32 dice and shuffles
ai/
  botBrain.js              chooseBotAction(state): one action per call; autopilot for absent players
  botTrader.js             how bots value, answer, counter and propose trades
  botBidder.js             how bots bid in live auctions
net/                       online rooms (Firebase Realtime Database)
  firebaseConfig.js        reads the VITE_FIREBASE_* env vars; online on/off
  firebaseClient.js        lazy-loads the SDK, anonymous sign-in, error codes
  roomCodes.js             room codes, invite links, ?room= in the address bar
  roomModel.js             pure room helpers: seats, identities, table host
  roomApi.js               create, join, waiting room edits, start, leave, hand-over
  presence.js              onDisconnect() presence and last-seen stamps
  tableSync.js             shared action log: append, replay, verify, snapshot, prune
  protocol.js              log format, timings, state checksum
  roomMemory.js            remembers your room for refresh and Rejoin
  database.rules.json      security rules to paste into the Firebase console
  firebase.emulator.json   emulator config for local testing (uses the same rules)
world/                     the 3D World Table (plain Three.js, no React)
  createWorld.js           renderer, scene, frame loop; the API Board3D talks to
  layout.js                board geometry in world units, sites fanned out behind the tiles
  camera.js                Overview orbit, 3rd-person and 1st-person views
  sky/                     8-stage day/night, sky dome, sun/moon key light, stars, cratered moon,
                           env.js image-based lighting (PMREM)
  board/                   printed tiles, owner bands, pennants, VIP kiosks, Ownership Map overlay
  centerpiece/             sunken garden park, brass atlas globe, deck pedestals
  teleferico.js            La Paz Teleférico towers, cable and gondola cabin
  terrain/                 Patch 3: ground.js (one height and colour function for the whole
                           outer world, continent horizons), wonders.js (8 heightmap natural
                           wonders), noise.js
  biomes/                  the outer world's ground mesh, water ring, organic trees (trees.js),
                           hilltop towns, soft clouds
  landmarks/               47 procedural landmarks (by continent), airports, corners, tile
                           props; towering.js fits each one inside its tile's pie wedge;
                           plinths.js the bases and contact shadows (Patch 4B)
  nightLights.js           lanterns, runway lights, beacons, searchlights
  tokens/                  8 brass token models, hops, flights, gondola rides, map pins
  roam.js                  within-tile free roam (WASD, click-to-move, joystick)
  emotes.js                floating Tile Emotes
  batching.js              bakes everything static into a few merged draws
  materials.js  textures.js  procedural materials and canvas textures
audio/                     procedural Web Audio (no sound files)
  audioEngine.js           one AudioContext: buses, limiter, hall reverb, noise, unlock, mute
  sfx.js                   Foley: dice, brass clink, banknotes, stamp, PA chime, gondola, stingers
  voices.js                ambient voices: birds, gulls, frogs, cicadas, pigeons, chatter …
  ambient.js               8 biome soundscapes, the tile → soundscape map, crossfades
  gameCues.js              which engine changes make which sound (pure)
  playSound.js             plays a cue by name, with a minimum gap per cue
  useGameAudio.js          the hook GameTable runs: unlock, prefs, cues, soundscape
hooks/
  useTouristTrapGame.js    autosave, world-clock ticker, bot scheduler (solo / local)
  useOnlineRoom.js         the online room: connection, waiting room, table, roles
  useAnimatedPositions.js  hop-by-hop token positions, shared by the 2D and 3D boards
  botPacing.js             how long bots take per action (shared by both hooks)
  useDocumentBranding.js   game title, TT favicon and dark toolbar while the game is open
  useTurnAlert.js          "● Your turn" in the tab title while the tab is in the background
ui/                        React components (Tailwind, portfolio design system)
  GameTable.jsx            in-game layout, the 2D / 3D switch and every modal
  world/                   Board3D (lazy 3D shell and its controls), joystick, error boundary
  lobby/                   lobby, trip settings, token and color pickers
  online/                  online panel, waiting room, invite card, seat form, presence
  board/  hud/  wallet/  passport/  property/  cards/  common/
  trade/                   Trade & Offer Table, Trades tab, offer summary
  auction/                 live auction panel
  chat/                    Room Chat (with the system event feed)
  ledger/                  Transaction History
  receipt/                 Trip Receipt and the Net Worth Over Time chart
  brand/                   TT (π) and JS monograms, favicon markup
styles/touristTrap.css     tt- scoped animations (respects reduced motion)
dev/simulate.js            headless bot-vs-bot simulation with invariant checks
dev/onlineRoomTest.js      multi-browser room test against the Firebase emulators
```

## Architecture

- **One reducer.** UI and bots dispatch plain actions (`ROLL`, `DECIDE`, `PAY`, `EXCHANGE`,
  `UPGRADE_SET`, `MORTGAGE`, `END_TURN`, `PROPOSE_TRADE`, `RESPOND_TRADE`, `WITHDRAW_TRADE`,
  `PLACE_BID`, `CHAT`, …), each with `by` = acting player id. An invalid action throws a
  `RuleError` inside the engine and comes back as `lastError` with the previous state
  untouched. Every accepted action advances `seq`; a clock `TICK` only does when it closes
  a live auction.
- **Anytime actions.** Exchanging bills, upgrades, mortgages, the Legal Fixer, trading and
  chat work whatever the turn. A live auction is a front decision that blocks the turn
  until the world clock runs its 10 seconds out.
- **Decisions queue.** Anything that waits for a player is an object in `state.pending`;
  the front one is active. Payments carry follow-up `effects` (grant the tile, ride the
  gondola, leave jail …) that run once the bills are handed over.
- **Physical money.** Wallets hold bill counts per denomination. Paying means placing bills
  on the counter; the bank returns change in the fewest bills. Exact-Match finds the
  fewest-bill combination that covers the amount. The Exchange Desk breaks or combines
  bills at any time, even on other travelers' turns.
- **Deterministic.** All randomness comes from the seeded RNG stored in the state, so a
  saved game resumes exactly and the simulation is reproducible.
- **Saves.** The whole state of a solo or local trip autosaves to `localStorage`
  (`tourist-trap:save:v1`) as plain JSON; online trips live in the room instead. It carries a `version`; `engine/migrate.js`
  upgrades Phase 1 saves (version 1) when they load. Lobby choices, bot pace, bot mute,
  the chat's event filter, the board view, camera and shadow choices and the sound settings
  (volume, mute, soundscapes) are kept in `tourist-trap:prefs:v1`.

## 3D World Table

The **2D / 3D** switch at the top right of the board flips instantly between the 3D World
Table and the 2D Tactical Board. Desktops open on 3D; phones and touch screens open on 2D
(lighter, and easier for trading), and the choice is remembered. Both views play the same
hop-by-hop moves from one shared queue, so a switch mid-move lands on the same tile. Once
built, the 3D table stays loaded with its render loop stopped while 2D is shown, and it
also pauses while the browser tab is in the background.

- **Cameras.** *Overview* shows the whole table (Patch 4B: drag or one finger to pan,
  scroll or pinch to zoom, two fingers to rotate and tilt, Shift-drag to orbit, and the
  rotate / tilt pad at the bottom right). *Globe* (Patch 6) stands on top of the park's
  atlas globe and looks outward (see Patch 6 below). *3rd Person* stands just behind and above your brass
  token, looking past it at your tile's monument. *1st Person* puts you at the token's eye
  level (the token itself is hidden), so the monuments tower overhead. Both ground views
  follow the token as it hops and turn to each new tile's monument (drag to look around).
  In the overview each token carries a map pin in its traveler's colour, the current
  traveler's bobbing, because at true scale a token is tiny next to a monument. A saved
  "Street view" choice from before Patch 2 opens as 3rd Person.
- **Free roam and emotes.** While your token waits, stroll it around its tile with WASD or
  the arrow keys, a click (or tap) on your own tile, or the joystick on touch screens. The
  emote bar (📸 👏 😱 Scammed! 💸 ✈️) floats a bubble above your token. Clicking any other
  tile opens the tile inspector, as on the 2D board.
- **Day and night.** The engine's world clock drives the sky: 6 minutes of day and 4 of
  night, in eight stages that flow into each other (Dawn, Morning, Noon, Golden Hour,
  Sunset, Civil Twilight, Deep Night, Pre-Dawn; a chip at the top left names the current
  one). Sky, fog, hemisphere fill, exposure and the night glow all follow smooth curves
  between the stages. One key light glides from the sun to the moon and casts the shadows
  (**Shadows: High / Off**; Off by default on touch screens). The moon is a cratered sphere
  with the real near side (maria, rayed Tycho) and a real phase that advances every night;
  the night is as bright as the moon is full. Lanterns, runway lights, palace windows,
  beacons, searchlights and St. Peter's rooftop candles ramp up through dusk and down at
  dawn.
- **The table.** Printed ivory tiles in two layouts (Patch 3): bold names and prices in the
  Overview (512 px on a tile's long side), a finer "Street View" print with the country
  under the name in 3rd and 1st person (1024 px; 512 on touch screens), 1024 px corners; the
  Departure Gate prints "Pass $200" and "Land exactly $400"), with owner colour bands and
  pennants, VIP kiosks (tiers 1–3) and a gilded pavilion (tier 4), a MORTGAGED stamp. With
  the **Ownership Map** on, the 3D overview tints and outlines every owned tile in its
  owner's colour (fainter and dashed when mortgaged) and dims the rest, like the 2D board;
  the overlay fades away at street level, where the pennants stay. The sunken garden park
  sits four warm stone terraces down: a compass-rose mosaic and the rotating atlas globe on
  a sculpted plinth, radiating stone paths, curved boxwood hedges, flower beds, benches, lit
  bollards and lanterns, cypress and olive clusters in the pit's corners, and the two deck pedestals
  whose stacks shrink as cards are drawn; the La Paz Teleférico across the pit (hexagon:
  between the two stations; square: both diagonals) with a gondola cabin that carries
  riders.
- **The world.** 47 procedural landmarks, the airports with runways and airliners, corner
  buildings and small tile props. Every tile owns the pie wedge between the rays from the
  board centre through the ends of its outer edge, and everything it puts in the world stays
  inside that wedge, in four depth zones: small props at the tile edge, monuments behind
  them, the eight natural wonders as heightmap mountains far back, and a 360° continent
  horizon (see Patch 3 below). The ground is one continuous terrain, coloured by each tile's
  biome round its site and by its continent further out. Nothing grows between the board
  edge and a monument: trees grow in groves inside each wedge, on the horizon and on the
  wonders' own flanks (Fuji's cherry blossoms, the pines round Lake Louise). Textures are painted on canvases at load time, with bump and roughness
  maps for sandstone, marble, chalk, alpine rock, park stone and snow, and scrolling water
  normals; there are no image files.
- **Without WebGL** (or if the 3D chunk can't load) the switch greys out 3D with the reason
  and the game stays on the 2D board.

Notes:

- The 3D table and Three.js (from npm, r187) form one lazy chunk (about 190 KB gzipped),
  separate from the portfolio's CDN copy of Three.js (r128). Vite reports that chunk as larger than 500 KB; that is
  expected. Coming to the game from a portfolio page that already loaded the CDN copy logs
  a harmless "Multiple instances of Three.js" warning.
- Roaming is local to each screen: in an online room the others see your token on its
  tile, not where you strolled within it. Emotes travel as Room Chat emote messages, so
  everyone sees them and the chat keeps a record.
- Shadows use `THREE.PCFShadowMap` with `shadow.radius`: three r187 removed
  `PCFSoftShadowMap` (it now only warns and falls back), and plain PCF is the soft filter.
  The shadow box follows the camera's focus (the monument band from above, about 24 units
  round your token at street level) at 4096 px on desktops and 2048 px on touch screens.
- Dev builds expose the table as `window.__touristTrapWorld` (for example
  `__touristTrapWorld.snapshot({ clockMs: 470000, frames: 2 })` renders the night, and
  `__touristTrapWorld.stats()` shows the draw calls and the current pixel ratio).

### Performance

- **Static batching** (`world/batching.js`). Everything that never moves (landmarks, the
  pit, Teleférico towers and cables) is baked into merged meshes: plain painted parts that
  differ only in colour share one vertex-coloured material per finish, everything else
  merges per material. Vertex-coloured materials (Patch 2: Fuji's snow line, the organic
  trees) keep their own colours when baked. Trees are instanced, one draw per species and
  variant.
- **Shadows on demand.** The sun's shadow map is redrawn every frame only while a token
  hops, flies or rides; otherwise about 12 times a second, which is plenty for a sun that
  crosses the sky in 6 minutes. Most frames skip the whole shadow pass.
- **Adaptive resolution.** If frames average slower than 40 fps over 2 seconds, the pixel
  ratio steps down by a quarter (never below 1) and never goes back to a step that was too
  slow; it steps back up when there is room.
- **Nothing renders unseen.** The loop stops while the board is scrolled off screen (phones
  scroll down to the panels), while the 2D board is shown and while the tab is hidden.

## Sound

Every sound is synthesized live with the Web Audio API (`audio/`); the game ships no audio
files. Sound starts on the first tap or key press at the table (browsers forbid it before),
and the context is suspended while muted or while the tab is hidden.

- **Controls.** The speaker in the top bar mutes and unmutes (also the **M** key); its caret
  opens the master volume and the biome soundscapes switch. Saved on this device.
- **Foley.** Dice clatter on every roll, a brass clink for each hop of a travel piece (a
  fuller ring when it lands), banknote rustle for payments, a heavy passport stamp when a
  site is bought, a Red Flag is stamped or the auction hammer falls, the airport PA chime
  (ding-dong-ding) for flights and world headlines, the Teleférico's cable hum during a
  gondola ride, and stingers: a deflating wah-wah for scams, an "uh-oh" for Red Flags, a
  two-tone siren for Foreign Jail, a rumble for disasters and a low bell for bankruptcy.
  The Lounge jackpot rustles and rings; the end of the trip plays a four-note chime.
- **Soundscapes.** Soft background audio follows the tile of your traveler (or of the
  current traveler when watching) and crossfades over about 3 seconds once the token has
  come to rest (Patch 4A changes the families below: see its section). Patch 3 groups
  the sites into five families, with the wind everywhere about 75 % quieter than before: *coastal* surf with an occasional gull (Bora Bora, Ha Long Bay,
  the Twelve Apostles, the Golden Gate), *rainforest* birds, running water and insects
  (Angkor Wat, Machu Picchu, Iguazú, Angel Falls, Victoria Falls), a quiet warm *desert*
  breeze over a low resonance (Giza, Luxor, Petra, Deadvlei, Uluru, Baalbek), a light
  *alpine* breeze with a mountain stream (Matterhorn, Lake Louise, Mt. Fuji, Fitz Roy,
  Milford Sound) and a *historic* murmur with a far church bell (Colosseum, St. Peter's,
  Ponte Vecchio, Acropolis). Airports and the terminal tiles get a murmuring hall with a
  soft announcement chime, and sides without a site soundscape a savanna breeze. Other
  landmarks follow their `ambience` in `data/landmarks.js`; tiles without one take their
  side's continent. At night the birds go quiet and crickets and frogs take over.
- **Levels** were set by rendering every sound offline (`OfflineAudioContext`): the
  soundscapes sit at about the same soft loudness, well under the Foley, and a limiter on
  the master keeps bursts from clipping.
- **Phones** get a light buzz for your turn and your own roll where the browser supports
  vibration, and on iPhones the ring/silent switch mutes the game like any web page.

## Brand and polish

- **TT monogram** (`ui/brand/`): two pillars under one sleek architectural crossbar that
  reads as π, on the same dark-slate tile with the same two aquamarine gradients and
  screen-blended glow as the JS monogram of joelsanto.ch. It heads the lobby and the room
  lobby, sits in the top bar and becomes the browser tab's favicon while the game is open
  (the portfolio's JS favicon and title come back on the way out). The lobby footer carries
  the JS monogram credit, "Tourist Trap · by Joel Santo".
- **Your turn in the background.** When this device has to act while the tab is hidden, the
  tab title reads "● Your turn" (or the traveler's name in pass-and-play).
- **Touch.** A compact two-row top bar on phones, no tap flash or double-tap zoom delay on
  controls, larger tab rows, no iOS zoom when a text field gets focus, dialogs that lock
  the page behind them and respect the home-indicator area, and the stroll joystick only in
  street view.

## Online rooms

**Playing.** In the lobby, enter a name and choose **Create private room**. The room gets a
5-character code (letters and digits without look-alikes such as O/0 and I/1; 4–6 are
accepted when joining) and an invite link, `https://joelsanto.ch/?room=CODE#tourist-trap`,
to copy or share. Friends open the link or type the code, pick a name, token and color, and
wait in the waiting room, where everyone sees the trip settings and who is online. The room
owner (whoever created it) sets the board and rules, adds bots, removes absent travelers and
starts the trip, for 2–6 travelers in all. Newcomers can join only before the start.

**Refresh and reconnect.** Each browser signs in anonymously, so it keeps the same
traveler. A refresh, a dropped connection or a closed tab lands back in the same seat; while
you are in a room its code stays in the address bar, and the lobby offers **Rejoin** for 7
days. Presence uses `onDisconnect()`: the others see you as online, away or on autopilot.

**Who does what.**
- Each browser plays its own seat: the table offers you only your own moves.
- The **room owner** also controls bot pace and **End trip**. If the owner has been offline
  for 45 seconds, the next online traveler takes the room over.
- One browser, the **table host**, advances the world clock (auctions, seasonal headlines),
  plays the bots and writes snapshots. It is the owner while their tab is visible, else the
  next visible traveler, so the table keeps moving when someone switches tabs.
- **Autopilot.** A traveler away for 45 seconds or more is played cautiously so the trip
  never stalls: it rolls, ends turns, pays what is owed and settles forced choices, but never
  buys, trades, bids or chats. Coming back hands the seat straight back.

**How the state stays in sync.** The engine is deterministic, so the room stores the actions
rather than the board. Each move is appended to a shared log in its numbered slot with a
transaction (whoever writes slot n first wins; a move that loses its slot is checked again
against the new state and retried). Every browser replays the same log through the same
reducer and compares a checksum after every entry; any drift reloads from the latest
snapshot. A snapshot of the full state is written every 50 moves (at most every 20 seconds,
and always at the end), and older log entries are pruned, so a late or refreshed tab loads
one snapshot plus a short tail.

**Database layout** (`rooms/{CODE}`): `meta` (owner, status, settings, bot pace),
`members/{uid}` (name, token, color, last seen), `bots`, `presence/{uid}`, `game` (which
account sits in which seat), `snap` (latest snapshot) and `log` (the action log). States
and actions are stored as JSON strings, because the Realtime Database drops empty arrays
and nulls. `net/database.rules.json` lets only signed-in members read a room, only the
owner change its settings, only each traveler write their own record and presence, and the
log accept new entries only from members, each signed with their own uid and never rewritten.
Rooms are meant for friends: the rules keep outsiders out, and the table trusts the browsers
of the people in the room.

### Online rooms: Firebase setup

The Firebase web config is public by design (it ends up in every browser); the security
rules are what protect the data. Keep it out of git anyway: `.env.local` is already ignored
by the `*.local` pattern.

1. **Project.** In the [Firebase console](https://console.firebase.google.com/), create a
   project (Google Analytics is not needed). The free Spark plan is enough.
2. **Anonymous sign-in.** Security › Authentication › **Sign-in method** › enable
   **Anonymous**.
3. **Database.** Databases & Storage › **Realtime Database** › **Create database**. Pick a
   location close to your players (for example `europe-west1`) and start in **Locked mode**.
4. **Rules.** On the database's **Rules** tab, replace everything with the contents of
   `src/tourist-trap/net/database.rules.json` and **Publish**.
5. **Web app.** Project settings › General › **Your apps** › add a Web app (`</>`), any
   nickname, no Hosting. Copy the values from the `firebaseConfig` it shows.
6. **Local config.** Create `.env.local` in the repo root (next to `package.json`):

   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.europe-west1.firebasedatabase.app
   VITE_FIREBASE_PROJECT_ID=your-project
   VITE_FIREBASE_APP_ID=1:...:web:...
   ```

   The database URL is shown at the top of the Realtime Database data page. Restart
   `npm.cmd run dev` after changing the file.
7. **Live site.** In Vercel: the project › Settings › **Environment Variables**, add the
   same five names and values (Production and Preview), then redeploy. Vite builds them into
   the bundle, so a redeploy is what switches online rooms on.

**Trying it alone.** Use two different browsers, or a normal and a private window: two tabs
of the same browser share one anonymous account and therefore one seat.

**Local emulators instead of a project** (dev only): run the command below in a second
terminal and start the dev server with `VITE_FIREBASE_EMULATOR=true` in `.env.local`. It
uses the same security rules and needs no Firebase account.

```powershell
npx.cmd firebase-tools@14 emulators:start --only auth,database --project demo-tourist-trap --config src/tourist-trap/net/firebase.emulator.json
```

**Housekeeping.** A finished room stays in the database (a few hundred KB at most, the
Spark plan stores 1 GB). An owner leaving an empty waiting room deletes it. To clear old
rooms, delete the `rooms` node on the Realtime Database data page between game nights.
Optionally, Authentication settings can clean up anonymous accounts older than 30 days.

## Glossary: "rent" in code

Players never see the word rent: attractions charge **ticket fees** (the VIP Ticket ladder),
hubs charge **hub fees** and utilities **utility fees**, together "visitor fees". The code
keeps the short internal name `rent` for all three: `rentFor()`, `rentLadder()`,
`tile.rents`, the ledger category `rent` and the stats `rentCollected` / `rentPaid` (the
Tycoon award). The seasonal modifier type `attractionRent` scales ticket fees.

## Rule decisions

Approved fixes to contradictions in the spec:

1. Hexagon corners at 0 / 10 / 20 / 30 / 40 / 50 (scaled by side length): Departure Gate,
   Foreign Jail, Teleférico North, Airport Lounge, Customs Bust, Teleférico South. Border
   Control is a regular mid-side tile on the hexagon only.
2. Square 8 and Square 12 have two 2-tile sets (budget end and luxury end); all other sets
   have 3 tiles.
3. The Teleférico Pass replaces the $50 fare on the hexagon. On any board, at the start of
   your turn on a corner, it glides you to the opposite corner (no tile effect there), then
   you roll. Patch 1: a ride never pays the Start allowance.
4. A failed Border Control roll costs $100 + $25 per Red Flag, paid into the Lounge pool.
5. Square boards use 4 of the 6 hubs, always including Singapore Changi (SIN).
6. Economy numbers the spec leaves open are original values in `config/economy.js`
   (mortgage = 50% of price, lifting it costs +10%).
7. Seasonal headlines fire every 5 rounds or every 10 minutes of world clock, whichever
   comes first.
8. Phase 1 ended with a simple standings screen; Phase 2 replaced it with the Trip Receipt.
   Online rooms came with Phase 3, the 3D World Table with Phase 4.

Phase 2 rules (approved with the Phase 2 plan):

- **Offers** stay open for 1–3 rounds, chosen by the sender (3 by default), counted as full
  rounds after the one the offer was made in. One open offer per sender and recipient; a new
  one replaces the old. The recipient accepts, declines or counters, and a counter replaces
  the offer it answers.
- **What can be traded:** attractions, hubs and utilities (not sites in a set with VIP
  tiers: sell the tiers first), cash on one side, Teleférico Passes, Diplomatic Immunity and
  Free-Stay Vouchers. Mortgaged sites keep their mortgage. Cash moves through the bank with
  exact-match bills and change, like every other payment.
- **Free-Stay Vouchers** give 1–5 free visits to a site the issuer owns. They cannot be
  passed on and are void as soon as the site changes owner.
- **Offers withdraw themselves** when a site, card or traveler they name is gone; cash is
  checked when the offer is made and when it is accepted.
- **Live Auctions** (lobby toggle, Off by default) cover any declined attraction, hub or
  utility: 10 seconds on the world clock, opening at the reserve (50% of list price, rounded
  to $5). The traveler who declined the site sits the auction out; bids are capped by cash.
  The best bid its bidder can still cover wins and is paid through the Payment Drawer; with
  no bid at the reserve the site stays unowned (see Patch 1 below).
- **Bots** answer offers (accept a fair-plus deal, counter once with a cash ask), propose
  set-completing deals on their own turn and bid in auctions. Their chat quips use no game
  randomness, are rate-limited and can be muted.
- **Awards** (ties share): Most Scammed Tourist by money lost to scams, Most Wanted by Red
  Flags received, Frequent Flyer by flights, Fast-Travel hops and gondola rides, Tycoon by
  visitor fees collected.

Phase 5 readings of the spec:

- **Which tile sets the soundscape.** Your traveler's tile; when this screen plays nobody
  (bots only, or you went bankrupt) the current traveler's. Airports, Departure Gate, the
  Airport Lounge, Customs, Border Control and the airport desks sound like a terminal, the
  Teleférico stations like alpine wind, every other special tile like its side's
  continent.
- **Sound starts on.** Volume 70 %, soundscapes on; the mute button is one tap away and the
  choice is remembered.

Phase 4 readings of the spec:

- **Moon phases.** The moon starts at the real phase of the day the trip was created and
  moves on one eighth of a lunation per world day (10 minutes), so a long trip shows the
  phases in order instead of the same moon for hours.
- **Tile Emotes** reuse the quick-chat emotes, so they work in online rooms with no new
  action; only travelers who can chat can emote.
- **Map pins** over the tokens in the overview keep travelers findable at realistic scale;
  street view hides them.

Patch 1 (gameplay, cards, multiplayer and UI pass):

- **Teleférico.** The gondola is offered only when you land on a station (pay $50 or use a
  Pass), or at the start of your turn on any corner with a Pass. Passing a station offers
  nothing. Rides never pay the Start allowance, and the prompt says so.
- **Airport Fast Travel.** Only between your own hubs, once you own 3 or more; $50, once
  per turn, no Start allowance. The hub panel and the prompt state the rule.
- **Doubles.** A third double in a row sends you to Foreign Jail without a Red Flag.
- **Auctions.** Off by default; reserve 50% of list price rounded to $5; the decliner sits
  out; if nobody who may bid can cover the reserve the auction is skipped and the site stays
  unowned.
- **Cards.** All 44 Boarding Pass and Travel Diary texts follow the patch verbatim. The card
  shows who drew it (avatar pill, YOU badge) and closes after 7.5 seconds.
- **Table UI.** Seasonal headline banner (about 6 s, closable), ticket-fee toasts (about
  4.5 s), Chat holds only player messages with an unread badge, game events live in the
  Ledger tab, trade chips show cost basis (bought price + upgrades), the right panel
  collapses to a slim rail (Roll/End, cash, expand), 2D map pins with initials (the active
  traveler pulses, shared tiles fan out), and an Ownership map toggle (`prefs.ownershipMap`,
  shared with the 3D table later) tints sites by owner with a legend.
- **Private rooms** are always listed in the lobby; without Firebase keys the card shows
  the `.env.local` setup steps instead of hiding the feature.
- **3D table.** Untouched in this patch; Patch 2 caught it up (Departure Gate text and the
  Ownership Map in 3D).

Patch 2 (3D realism; its optional .glb pipeline was removed in Patch 4B):

- **Scale.** Tokens at 50 % of their Phase 4 size; pennants at about 58 % and kiosks at
  about 62 %. Monuments 2.5–3.5 times taller, each with its own factor
  (`landmarks/towering.js`). Natural forms (mountains, cliffs, falls) may also stretch up
  to 1.9 times vertically where their neighbours leave no width; buildings and statues
  stretch little or not at all. A monument that needs room steps back from the board (up
  to 17 units), and the ring is deeper to hold them (46 units; 54 on the square board).
- **Facing.** Every site faces the board centre. The Statue of Liberty faced away and now
  faces the board. Giza, Rapa Nui and the Golden Gate were made more compact so they keep
  their height on a narrow site.
- **Mt. Fuji** is a lathe-turned concave volcano with a crater, gullies and a ragged snow
  line. The five-storey Chureito pagoda stands in front on the Arakurayama hill, among
  cherry trees.
- **Sightlines.** No trees between the board edge and any monument (a clear corridor from
  each tile to its monument, plus its footprint). The board-edge lanterns moved to the tile
  boundaries for the same reason. Neighbouring monuments can still overlap a little at
  street level; that is the price of the 3× heights on a 60-tile board.
- **Cameras.** Overview / 3rd Person / 1st Person (`prefs.camera3d`: `overview`, `third`,
  `first`; the old `street` value reads as `third`). The touch joystick shows in both ground
  views. The overview opens a little closer than in Phase 4.
- **Sky.** Eight stages at 0 / 55 / 180 / 300 / 350 / 376 / 428 / 575 s of the 600 s cycle
  (Dawn … Pre-Dawn), still 6 minutes of day and 4 of night. Moonlight scales with the lit
  fraction of the moon (a new moon leaves about 8 % of full-moon light). The environment
  map never drops below a moonlit blue, so brass and the globe are never black.
- **Ownership Map in 3D.** Overview only (it fades out as the camera goes to street level).
  Owned: owner tint 36 % plus an outline; mortgaged: 16 % and a dashed outline; other
  tiles dimmed, matching the 2D board.

Patch 3 (world layout, terrain, audio, mortgage UX):

- **Board.** Twice as wide in 3D (outer apothem 48), with tokens, pennants and kiosks at
  their Patch 2 size. Hexagon 60 = 30 attractions (10 sets of 3) + 6 corners + 6 hubs + 18 action
  tiles, 3 per side: 10 cards (5 Boarding Pass, 5 Travel Diary), 2 taxis on opposite
  sides, 2 utilities and the 4 fee tiles (Currency Exchange, Souvenir Duty, Clinic, Border
  Control). Compact 48 = 24 attractions and 12 action tiles; Marathon 72 = 36 and 24. The
  taxis go on the opposite pair of sides with the widest gap in regional factor (on the
  hexagon, Asia ×1 and North America ×2). The square boards follow the same plan scaled
  down (`config/rules.js` ACTION_TILE_PLAN).
- **Continents.** Each side is one region, in the order Africa/MENA → Asia → Oceania →
  South & Central America → North America → Europe; landmarks shuffle only inside their
  region's pool. Cliffs of Dover is now **Sagrada Família** (`sagrada_familia`); Europe
  gains **Stonehenge** (`stonehenge`) and Oceania the **Sydney Opera House** (the Marathon
  board needs six Oceania sites). Old saves that still hold Dover keep it.
- **Pie wedges and zones.** Zone 1 (0.9–5.5 units from the board edge): the apron and the
  small props of the card, fee, taxi and utility tiles. Zone 2 (from 6): monuments. Zone 3
  (30–118): the natural wonders. Zone 4 (from 128): the horizon. A small-prop tile's wedge
  behind Zone 1 is split 50/50 at its centreline between its two neighbours, hard-clamped
  at that line; airports and corners use Zones 1–2 and share only Zone 3.
- **Natural wonders.** Mt. Fuji, the Matterhorn, Lake Louise, Fitz Roy, the Grand Canyon,
  Uluru, Yosemite and Kilimanjaro are heightmap terrain at the back of Zone 3, as wide as
  their wedge allows, their height solved for 28–38° slopes (Half Dome's face and the
  canyon walls stay sheer on purpose), shaded rock / snow / grass by slope and height.
- **Horizon.** One 360° ring blended across the corners: Saharan dunes and desert mesas;
  terraced hills and karst peaks; the red outback ridge giving way to the Pacific and its
  islands; Amazon canopy, a winding river and the Andes; red-rock plateaus rising into pine
  ranges; rolling fields, a walled hilltop town with spires and the Alps.
- **Ground and park.** One continuous vertex-coloured terrain and a water ring replace the
  pads, sand circles and blue rectangles; pools on the monuments feather into the ground.
  The park's hedges are solid, closed-ended and flush on the lawn; its corner trees stand on
  the garden floor inside the pit wall. Clouds are soft sprites.
- **Props.** The customs corner is a booth with a hinged boom that lifts 0–75°; the red
  beacon halo that bled over neighbouring tiles is gone and beacon halos are smaller. Taxi
  tiles show a parked tuk-tuk at the tile edge.
- **Cameras and text.** In 3rd and 1st person you can turn round and round past 360°. The
  overview opens framing the board and its monument band and zooms out to the horizon.
  Tile prints switch between the bold Overview layout and the fine Street View layout.
- **Mortgages.** Every owned card in the Portfolio and the Tile Inspector (2D or 3D click)
  carries `Mortgage (+$X)` / `Unmortgage (-$Y)`; when VIP tiers block a mortgage it says
  "Sell VIP tiers first" with a `Sell VIP (+$Z)` button. When a payment is more than your
  cash, the Payment Drawer lists everything you can sell or mortgage under **Raise Cash**,
  one click each.

House-rule readings used by the engine:

- **Money routing.** Fine and fee tiles, Border Control fines, bail, card scams and card
  fines go to the Lounge pool. Purchases, VIP upgrades, repairs, the Legal Fixer, embassy
  fees, charters, gondola fares and Fast-Travel fees go to the bank.
- **Departure Gate.** Any forward move that passes it pays the $200 allowance; landing on it
  exactly (dice or card advance) pays $400. Backward moves never pay, and neither do the
  Teleférico or Fast Travel. The Express Night Bus skips the tiles it passes but still pays.
- **VIP tiers.** A full set moves up or down one tier at a time as a whole; tiers sell back
  at 50%. A set with a mortgaged site cannot be upgraded.
- **Swap Itineraries** swaps board positions only (no tile effect) and skips jailed players.
- **Bankruptcy.** Owing another traveler hands them your cash, sites and keepable cards;
  owing the bank or the pool returns your sites to the market.
- **End trip** (top bar) ranks everyone by net worth.

## Patch 4A: gameplay feel, transparency, audio and tokens

- **Manual movement.** Auto-Move (HUD checkbox and Live Settings) is off by default: after a
  roll the path ahead is highlighted on both boards with step numbers and the destination
  pulses gold. Step with Space / → / ↑, walk the rest with Enter, or click the next tile or
  the destination. The engine's `STEP` action (`steps`, `to` or `all`) walks the open
  motion; bots and autopilot seats always walk all of it. A roll sent with
  `autoMove: true` (or by an older client) moves at once as before.
- **The turn never snaps on.** End Turn ⏭ waits in the bottom dock and the turn panel.
  The dice tumble large over the board for 1.5 s; bots act about every 0.8 s (Fast Bots:
  0.3 s, in Live Settings) and pause to read a drawn card. A 2-second callout names every
  money move ("Nomad Nia paid $80 to jojoooo at Petra") and +$X / −$X chips float beside
  the wallet, the roster and the collapsed rail.
- **Active cards.** Landing on a card tile pauses the turn: the deck pulses (2D centre,
  the 3D pedestal, or the Draw button). The card is shown first, with a Continue / Pay
  button that names its effect, and only then does any payment open. Tuk-Tuk and Currency
  Exchange open a fare slip that explains the formula and the regional multiplier, then
  Roll for Fare, the result, and Pay.
- **Boarding Pass deck.** Movement cards are orders, not offers. Teleférico Pass ×2 (was
  ×4) and Immunity ×2; Night Bus and Free Shuttle are gone, replaced by Bucket-List Flight
  (fly to Machu Picchu), Secondary Screening, Miles Cash-Out and Seat 1A. Retired cards in
  old saves still resolve.
- **Transparent choices.** Teleférico, Airport, Fast Travel and Swap prompts show what
  triggered them, and every button shows the destination's owner and what it costs.
- **Always visible:** the Current Tile card (top left), set pips ("2/3 owned") in the
  Portfolio and the ownership legend, a `?` rules popover and the Live Settings gear
  (Auto-Move, Owner Tile Glow, hologram labels, Fast Bots, shadows, volumes).
- **Owner Tile Glow** (off by default) now tints owned tiles in every 3D view as well.
  **Hologram labels** float over nearby tiles in the 3D street views.
- **Sound.** The constant wind is gone; only the coast keeps a light sea breeze under the
  waves and gulls. New families: *traffic* on Tuk-Tuk / taxi tiles (cars, horns,
  tuk-tuks) and *temple* (gong and wind chimes) at Giza, Luxor, Petra, Baalbek, El Jem,
  Aït Benhaddou, the Golden Temple and Fushimi Inari; Deadvlei, Uluru and the Grand Canyon
  get a still desert. Every soundscape is louder than in Patch 3 (Live Settings has
  separate effects and soundscape sliders). New cues: a shaken-then-thrown dice rattle, a
  card flip, a coin chime when money comes in, a horn on landing at a taxi and the
  terminal chime on arriving at an airport.
- **Tokens.** Sporty Motorcycle, SBB Train Wagon and Alfa Romeo Stelvio Quadrifoglio join
  the brass set; the Classic Vespa is rebuilt in finer detail.

## Patch 4B: smooth stylized 3D, true proportions, lighting and camera

- **No model files.** The optional `.glb` pipeline is gone: no glTF or Draco loader, no
  `public/models/` manifest, no `models:sync` script. Every landmark, tree and prop is
  procedural, so the 3D table never fetches anything.
- **Smooth stylized surfaces.** Painted stone, marble and sandstone are smooth game-style
  finishes with a light bump (fine canvas detail is kept only on park stone and roofs).
  Landmarks stay split by continent (`world/landmarks/africa.js`, `asia.js`, `oceania.js`,
  `americas.js`, `europe.js`, plus `specials.js` for corners, airports and taxis) and are
  fitted to their wedge at their true proportions: no more stretching or pushing back.
  Each one stands on a plinth that suits its setting (stone terrace, sand, lawn, shore or
  rock outcrop) with a soft contact shadow (`world/landmarks/plinths.js`).
- **Rebuilt landmarks.** Sagrada Família: a Latin cross with pitched nave, aisle and
  transept roofs, an apse, three stepped portal façades, twelve parabolic apostle spires,
  the four evangelists, Mary's star and the tall central Jesus spire with its cross.
  Colosseum: a true ellipse with three arcaded storeys and the attic, the broken outer
  ring stepping down on one side, the inner ring, cavea terraces, the arena floor and the
  hypogeum. Golden Gate: Art Deco towers that step in as they rise, parabolic main cables
  with suspenders, anchorages and a deck that runs along the tile edge. Departure Gate: a
  sleek terminal with a parabolic arch, curved canopy, pillars, glass hall, departures
  totem and a paved plaza. Teleférico: slim tubular masts and rounded glass-and-metal
  cabins. Mountains are smooth radial peaks whose slope is capped at a natural angle
  (`kit.peak`, cone / concave / horn / dome profiles): the Matterhorn is a true pyramidal
  horn, Corcovado, Huayna Picchu, Mitre Peak and Otemanu keep their own shapes.
- **Three distance tiers.** Tier 1 at the tile edge: small props (the parked tuk-tuk, the
  customs booth with its vertical barrier, crisp runway markings). Tier 2 at one showcase
  distance behind every tile: all monuments, castles included. Tier 3 in the continent
  horizons: the big natural icons rise at their real slopes, Mt. Fuji (about 31° near the
  summit, a concave cone with a snow line) behind the Chureito Pagoda and El Misti behind
  Arequipa, among the Sahara dunes, Amazon canopy and river, red-rock canyons, the walled
  hilltop town and the Alps. Biome patches round each site end in crisp edges and the
  ground carries a little relief and colour mottling.
- **Night.** No monument glows as a whole any more (Golden Gate, Christ the Redeemer,
  Luxor, the Golden Temple): only real lights glow (lamps, windows, beacons, candles), and
  façades get a gentle warm uplight wash.
- **Board.** Corner tiles lay their text out inside the corner slab's own shape, so the
  Departure Gate's lines fit. Ownership pennants are 50 % larger, with a swallow-tail
  banner. Owner Tile Glow (Live Settings, off by default) is a soft owner-coloured tint and
  a feathered border on owned tiles. Hologram labels (Live Settings) float upright just
  above each nearby tile's outer edge and face inward, towards the centre park, in 3rd and
  1st person.
- **Overview camera without right-click.** Left-drag or one finger pans the table (no
  longer tied to the globe; you can pan out over the horizon), the wheel and a pinch zoom
  smoothly, two fingers twist to rotate and slide up or down to tilt, and Shift + drag
  orbits. A compact pad at the bottom right rotates and tilts (click or hold; Enter and
  Space work too). A middle- or right-drag still orbits for mouse users who prefer it.
- **Centre park.** A gravel promenade now circles the hedges with flower borders, clipped
  topiary in planters where the paths cross it, benches and park lamps, an avenue of
  broadleaf and cherry trees behind the benches, mixed groves with open glades out to the
  pit wall and a few cherries inside the hedge ring; all instanced or baked, and all inside
  the pit wall.
- **Moon.** Half the old size (about 2.5° across), with a recrafted surface: ragged maria,
  fine regolith grain and about 1,400 craters with a power-law size spread that read as
  soft bowls and rims at the terminator instead of dark dots; fresh craters brighten their
  rims and ejecta, and Tycho, Copernicus, Kepler and Aristarchus keep their rays.

## Patch 6: Globe cameras and view resets

- **Globe view, 3D** (`prefs.camera3d: 'globe'`). The camera is anchored just above the
  top of the atlas globe in the sunken park and looks outward at the ring of tiles,
  monuments and horizons. Only the look changes: turn round and round (past 360°, as
  often as you like), look up or down, rise up the y-axis (up to 9 units above the globe)
  and zoom (field of view 16°–80°). Drag or one finger turns and looks, the wheel or a
  pinch zooms, a twist turns. Keys: ← → turn, ↑ ↓ look, Shift + ↑ ↓ (or Page Up / Down)
  rise and sink, + / − zoom; WASD still strolls your token. A pad at the bottom right
  does the same (hold to keep going). The view starts facing the side at the top of the
  overview and glides there from any other camera along a raised path. It keeps the
  overview's bold tile print and map pins.
- **Globe view, 2D** (`prefs.camera2d: 'globe'`, next to *Flat* at the top left of the
  2D board). The same idea on the Tactical Board: you stand on the board centre and look
  outward, so the very same SVG board tilts away with a little CSS perspective (a real
  eye position above the centre, `ui/board/useGlobeView2D.js`). Same controls and keys,
  its own pad; tiles stay clickable. *Flat* is the classic top-down board.
- **Resets.** Picking the camera that is already showing (Overview, Globe, 3rd Person,
  1st Person, Flat or Globe in 2D), or the 2D / 3D switch that is already on, sends that
  view back to its starting pose; the ⟲ buttons do the same. Globe views turn back the
  short way, so a reset never unwinds the spins.
- **Hand-walked rolls.** In a Globe view the arrow keys steer the camera, so Space takes
  a step (Enter still walks the whole way).

## Balance note

With trading, bots complete color routes and build VIP tiers, so matches finish: in the
360-game simulation about 4 in 5 ended by bankruptcy inside 150 rounds (Phase 1, without
trading: about 1 in 5). Hexagon 12 is the longest board. **End trip** still ranks everyone
by net worth at any time.
