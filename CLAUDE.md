# CLAUDE.md: joelsanto.ch context

Context for any AI session (Claude, Gemini, Antigravity) working on Joel Santo's website repo,
its copy, the CV or the Tourist Trap game. Merged on 2026-12-21 from Claude's project notes and
Joel's Gemini notebook exports (Website & Projects, Studium Admin, content fixes).

**This repository is PUBLIC.** Never commit a street address, phone number, personal email,
date of birth, grades or GPA, salary expectations, application trackers, family or partner
details, passwords or API secrets: not in this file, not in code, not in commit messages.

When facts conflict, the order of trust is: Joel's latest word > this file > the live code >
older CV drafts (the `.docx` CVs still contain Gemini errors, listed in section 2.6).

Private details (contact data, grades, personal notes) live in `CLAUDE.local.md` next to this
file. It is gitignored and exists only on Joel's PC: read it when present, never commit it,
never copy its content into tracked files.

---

## 1. Who Joel is and what the site is for

- **Joel Santo**, Zurich area, Switzerland. GitHub `joelandreasanto`. Write his name as
  **Joel** (never "Joël").
- Second-year BSc Informatics student at the University of Zurich (UZH), also enrolled at
  ETH Zurich since 09/2026 (ETH modules every semester until the degree). Brings several years
  of Swiss business, banking-compliance and research digitization work alongside the degree.
- **Primary purpose of joelsanto.ch:** an employer-facing portfolio and interactive CV.
  It also hosts creative work (photography, drone video, travels), projects (Tourist Trap) and
  a protected private area.
- **Current goal:** a project-based **Summer 2027 tech internship** (Software Engineering, Data
  or AI), Zurich / Zug area or remote within Switzerland. Also looking for side jobs /
  working-student roles from January 2027:
  - From 11 January 2027 (semester break): 10-60 %.
  - From mid-February 2027 (semester): at most 40 %.
  - 20-30 % is always preferred (especially during the semester), 30 % is close to the
    practical maximum, 40 % is the absolute maximum.
  - It fulfils the mandatory UZH Informatics internship (IfI): at least **12 consecutive weeks
    at 100 %** (target 12-14 weeks, about 7 June to mid-September 2027, at most 1 week overlap
    with the fall semester), a defined project scope with milestones, a company supervisor, a
    short final report (max 3 pages) plus a UZH presentation, and an official work reference
    (*Arbeitszeugnis*).
  - Areas of interest, in order: Full-Stack, Frontend, Cybersecurity, AI/Data, Web/Mobile,
    Systems Engineering. Pure backend is least preferred.
- **Long-term:** finish the BSc (Summer 2028), then a specialised Master's, with interest in the
  ETH Zurich / EPFL Joint Master in Cyber Security (or related CS / AI tracks).
- Swiss citizen. On CVs write "Swiss Citizen (CH & EU/EFTA)" / "Schweizer Bürger
  (CH & EU/EFTA)" (Joel's preferred short form, no longer wording).

### How to position him
- Emphasise connective, lateral thinking, fast ramp-up into unfamiliar problems, structured
  workflow and process design, composure in high-pressure regulated environments, and the
  bridge between real business operations and software.
- Never frame him as a senior engineer, never inflate university assignments into production
  systems, never use generic AI buzzwords.

---

## 2. Verified CV facts (ground truth)

### 2.1 Education
- **University of Zurich (UZH)** since `09/2025`, **also enrolled at ETH Zurich** since
  `09/2026` (not earlier): BSc
  Informatics, **Major Software Systems, Minor Neuroinformatics**, expected Summer 2028. (Year 1
  had a different minor, Computational Science. Always show Software Systems +
  Neuroinformatics.) He takes ETH modules every semester until the degree is done.
  - ETH modules Fall 2026 (HS 2026): Introduction to Neuroinformatics and Neuromorphic
    Engineering I, exams in February 2027.
  - Core coursework: Software Construction, Algorithms & Data Structures (C++), Computer
    Networks & Distributed Systems, Theoretical Computer Science, Neuroinformatics (ETH),
    Neuromorphic Engineering I (ETH), Foundations of Computing I & II, Informatics I (Python),
    Mathematics I & II, Statistics & Probability, People-Oriented Computing, Business
    Administration I & II, Informatics & Economics.
  - Spring 2027 (before the internship): Software Engineering (+ Lab), Database Systems,
    Introduction to AI. Foundations of Cybersecurity is part of the updated Software Systems
    curriculum.
- **Kantonale Maturitätsschule für Erwachsene (KME), Zurich**, `08/2022 - 07/2024`: Swiss
  Matura (adult Matura), focus Physics & Applied Mathematics.
- **KV Zürich Business School**, `08/2019 - 07/2020`: Federal Vocational Baccalaureate (BM2),
  Economics.
- **Kaufmann EFZ (E-Profil, MEM industry)**: see Schmiedewerk Stooss below.

### 2.2 Experience
- **UBS Switzerland AG, Zurich**, `10/2024 - 08/2025`: Client Manager Private Clients
  (Credit Suisse Integration, 100 %). Client advisory by phone and in branches, cross-team
  interface coordination during the CS-UBS migration, complex operational cases under strict
  quality, risk and compliance standards, onboarding and advising new team members.
- **ETH Zurich, Entomological Collection**, `03-06/2021 & 02-05/2022`: Digitization & 3D
  Imaging Assistant (civil service). Operated imaging stations (photo documentation /
  *Fotodokumentation*), database transcription, data quality checks and georeferencing of
  historical specimen archives (2021 and 2022). Set up and operated the
  DISC3D optical 3D scanner **in the 2022 stint only**. In English never list it as just
  "Civil Servant".
- **SVA Zürich (via Job Impuls AG)**, `10/2021 - 02/2022`: Claims Processing Clerk, income
  supplements (100 %, temporary). Analysed, verified and processed statutory benefit claims.
- **Schmiedewerk Stooss AG, Hedingen**, `08/2015 - 07/2019`: Commercial Apprentice
  (Kaufmann EFZ, E-Profil, MEM) after a 1-year pre-apprenticeship. Rotations through **Sales,
  Accounting, Logistics, Archive and Reception** in an international industrial company. Daily
  order management, master-data upkeep, hands-on SAP Business One. **Never mention HR /
  Personal / Human Resources.**
- **Other stations (short side notes, no bullets):** Rekrutenschule, Swiss Armed Forces
  (`07/2020 - 11/2020`), as infantry soldier (*Infanterist*), the first 4 weeks were driver
  training (categories C1 / D1). **Shown** on the site and on every CV version (one line, it
  also explains the 2020 gap). Denner Partner Dottikon, retail
  (`08/2021 - 09/2021`): a one-line side note at most under "Other stations" / "Weitere
  Stationen", never as a full experience entry.

### 2.3 University project (keep it modest)
- **Software Construction: Team Project (3-person team)**, UZH, `09/2026 - 12/2026`.
  The course is finished (exam written in December 2026, result pending: never say "passed").
  One bullet only: coordinated the 3-person team and managed GitLab repository setup,
  branching and merge workflows across the semester assignments. Do **not** claim the
  interpreter, testing framework or Python/Java stack VM work. List it below or less
  prominently than real employment (UBS, ETH, SVA).

### 2.4 Skills
- **Programming:** Python (primary), C++ (basic coursework). **No Java** (barely touched, not
  interview-defensible).
- **Tools:** Git & GitLab (branching, merge requests, repo management), VS Code,
  SAP Business One, Microsoft 365, Adobe Lightroom / Photoshop / Premiere Pro.
- **CS concepts:** OOP, algorithms & data structures, networking (TCP/IP), testing & debugging.
- **Never list** React, HTML, CSS, TypeScript, Tailwind, Next.js or SQL as his skills: the
  website was AI-built from his design direction, and Database Systems is only in Spring 2027.
- **Languages:** German (native), English (fluent, C2), French (B1-B2), Italian (A2).
- **Interests:** badminton (trains 2-3 times a week since late 2025), volleyball (about once
  a week), tennis (summer), chess, photography & videography (incl. drone), alpine hiking,
  music (large library, prog rock / prog metal), travel.

### 2.5 Public contact and links
- Website `joelsanto.ch`, `linkedin.com/in/joel-andrea-santo`, `github.com/joelandreasanto`.
- **Contact email is undecided.** `hello@joelsanto.ch` (used on the site now) is a
  **placeholder that is not connected** to any inbox. Joel has not decided between showing his
  real address, a new dedicated address, or keeping `hello@` as a front forwarded via
  Infomaniak. Do not change it, and do not put his real address in tracked files, until he
  decides.
- The site's CV view hides the street address, mobile number and date of birth and shows only
  "Zurich Area", the email, LinkedIn and GitHub.

### 2.6 Known errors in the `.docx` CV drafts (do not copy them)
- Java listed as a skill (EN and DE). Remove it.
- C++ "algorithms" wording: use "C++ (basic coursework)" / "C++ (Grundlagen im Studium)".
- Software Construction overhyped (interpreter, OOP/testing system, stack VM). Use 2.3.
- Stooss rotations include "HR" / "Personal". Wrong: Sales, Accounting, Logistics, Archive,
  Reception.
- DISC3D scanner implied for both ETH stints. It was 2022 only.
- Denner and the Rekrutenschule belong only in the short "Other stations" side note (2.2).

### 2.7 Current CVs (December 2026)
- Four internship CVs (CH with photo, INT / Tech without), EN and DE, as `.docx` + `.pdf`.
- Six side-job / working-student CVs (office, working student, retail / security; EN and DE).
- All ten were corrected on 2026-12-21 and match section 2: no Java, C++ as basic
  coursework, Stooss with Archive and no HR, DISC3D 2022 only, ETH since 09/2026 with
  Neuromorphic Engineering I, Software Construction kept modest, Database Systems only as
  Spring 2027, side-job availability from 11 January / mid-February. Paths and the backup
  folder (`_backup_2026-12-21`) are in `CLAUDE.local.md`.
- Edit them with Word itself (keeps the layout), export page 1 to PDF, check it stays one
  page, and replace the files in place with the same names.
- Website, GitHub and Tourist Trap are not on the CVs yet. Add them once the site is live
  and reviewed.

---

## 3. Writing rules for any copy on the site

1. **Bilingual parity:** every content change goes into both `EN` and `DE`.
2. **Swiss German:** always `ss`, never `ß` (gross, Strasse, Grüsse). Modern, clean Swiss
   engineering German, nothing stiff ("aufmerksam geworden", "Knobeln", "bin ich es gewohnt").
3. **No em-dashes (`—`) and no semicolons** in body copy and bullets. Plain ASCII hyphens
   only, never non-breaking hyphens (`U+2011`), which broke PDFs and copy-paste before.
4. **Short and scannable.** Joel dislikes walls of text.
5. **No AI fluff**, buzzwords or superlatives ("passionate innovator" etc.). Grounded, direct.
6. **Zero fabricated skills or achievements.** Keep dates, titles and stack claims consistent
   with section 2.
7. Avoid semester numbers that go stale: "2nd-year BSc Computer Science student" /
   "Informatikstudent im 2. Studienjahr".
8. Upcoming or applied events (hackathons) must be visibly marked "Planned / Applied" /
   "Geplant / Beworben".

---

## 4. Working with Joel

- Windows 11, VS Code, PowerShell. **Always `npm.cmd` / `npx.cmd`**, never `npm` / `npx`.
- **Every shell command in its own code block** so he can copy-paste one at a time.
- Be literal about UI steps: name the exact button and menu, in the language the UI shows
  (his Firebase console is German). Vague directions frustrate him.
- Values clean modular code, high visual polish (especially 3D), zero guesswork. When he must
  edit by hand, give complete self-contained replacements.
- Big work goes in phases or patches; show the planned file structure and decisions. No
  placeholder TODOs for the current step.
- He usually wants work finished end to end. Commit and push only when he asks.
- He checks visuals himself; skip headless screenshots unless asked.
- Mindful of Claude usage limits: keep edits scoped, avoid needless full-file rewrites,
  verify builds.
- He uses Gemini (Pro) too. Treat Gemini tips as input and check them (example: `npx
  gltf-transform` is an empty placeholder; the real CLI is `@gltf-transform/cli`).
- Ask him when facts conflict or are missing instead of guessing.

---

## 5. Repo, stack and deployment

| What | Value |
|---|---|
| Local repo | `C:\Users\joela\Desktop\Work and School\Projects\Sites\joel-portfolio` |
| GitHub | `joelandreasanto/joel-portfolio-website` (public), branch `main` |
| Live site | `https://joelsanto.ch` (`www` redirects); game at `/#tourist-trap` |
| Hosting | Vercel (free tier), project `joel-portfolio-website`, preset Vite, auto-deploy on push to `main` |
| Domain / DNS | Infomaniak: `A @ -> 216.198.79.1`, `CNAME www -> cname.vercel-dns.com` |

- **Stack:** React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite` in `vite.config.js`,
  `@import "tailwindcss";` in `src/index.css`), oxlint, plain JS/JSX (no TypeScript).
  Inline SVG icons, no icon library.
- **npm dependencies added by the game:** `firebase@^13.5.1`, `three@^0.187.0` (both lazy
  chunks). The portfolio itself loads Three.js r128 from a CDN (`window.THREE`); a "Multiple
  instances of Three.js" warning is harmless.
- **Scripts:** `npm.cmd run dev` (localhost:5173), `npm.cmd run build`, `npm.cmd run lint`,
  `npm.cmd run preview`.
- The Board3D chunk (~700 kB) triggers Vite's 500 kB warning. Expected; leave
  `vite.config.js` alone.
- `git status` often shows `src/FamilyTree.jsx` (and others) as modified from CRLF line
  endings only; `git diff --ignore-cr-at-eol` is empty, nothing to commit.
- `node_modules` has Windows-only native bindings (rolldown): a Linux VM that mounts the folder
  cannot run `vite build`. Build on the PC or in a separate clone.
- `.env.local` (repo root, gitignored by `*.local`) holds the Firebase web config. The same five
  `VITE_FIREBASE_*` variables are set in Vercel (Production + Preview); changing them there
  needs a redeploy.
- The root `README.md` is still the Vite template. Game docs:
  `src/tourist-trap/README.md` (~50 KB).

---

## 6. The website (`src/App.jsx`)

### 6.1 Rules
- `App.jsx` is one big file (~4,300 lines). It handles hash routes at the top level:
  `#private` / `#family` -> `FamilyTree.jsx`, `#tourist-trap` (or `?room=CODE` without
  `#formula-frenzy` / `#chess-3d` / `#mountain-madness` / `#cobblecrest`) -> `TouristTrap.jsx`,
  `#formula-frenzy` -> `FormulaFrenzy.jsx`, `#chess-3d` -> `Chess3D.jsx`,
  `#wordy` -> `Wordy.jsx`, `#mountain-madness` -> `MountainMadness.jsx`,
  `#cobblecrest` -> `Cobblecrest.jsx`, `#vinyl-rush` -> `VinylRush.jsx`, `#volleyball` -> `VolleyballTrainer.jsx`,
  `#games` -> `GamesHub.jsx` inside `PortfolioApp`.
- **No game code in `App.jsx`.** Games and interactive trainers live in their own folders (`src/tourist-trap/`,
  `src/formula-frenzy/`, `src/chess-3d/`, `src/wordy/`, `src/mountain-madness/`,
  `src/cobblecrest/`, `src/vinyl-rush/`, `src/volleyball-trainer/`, `src/games/GamesHub.jsx`); App only lazy-loads them and links to the Games Hub from
  the sidebar (`Games` / `Spiele`), `HomePage` action bar and Command Palette (plus a subtle sidebar-only `Volley Trainer` link).
- Keep the existing design language unless asked to redesign. No heavy UI libraries without
  asking.

### 6.2 Design system
- Dark modern tech / Swiss minimal: `bg-gray-950`, charcoal and slate surfaces, subtle glass
  borders. Accent: dual-tone aquamarine / teal `#2DD4BF` and `#8DF7E7` (hover `#5EEAD4`).
- **JS monogram:** modern sans-serif curves, barless `J`, about 50 % overlap, fused lower bow,
  flat-cut tips, dual-tone translucent aquamarine. Inline SVG favicon in `index.html`, used in
  the header and LinkedIn banner. The game has its own TT (π-style) monogram.
- EN / DE switcher, `Ctrl+K` / `Cmd+K` command palette (jump to pages, toggle language, open
  the 3D Park), AI Guide button.
- Media folders: About Me portrait in `public/media/profile.png`. Photo & Video gallery uses a 2-stage pipeline: drop raw 20-60 MB edits into gitignored `media-originals/<category>/` (starters: `automotive`, `drone`, `landscape`, `urban`, `astro`, `life`, or any custom folder; `Title,_Location.ext` or `Title__Location.ext` auto-splits title and location), run `npm.cmd run gallery:optimize` (`scripts/optimize-gallery.mjs` using `sharp`) to generate crisp 2400px q90 `.webp` + 1600px q86 `.thumb.webp` + `manifest.json` dimensions into `src/assets/gallery/<category>/` (rendered in a shuffled, zero-crop editorial spread layout via `import.meta.glob`). Large 4K drone videos (> 25 MB) are linked via `src/assets/gallery/videos.json` (YouTube/Vimeo/direct MP4 embeds).

### 6.3 Sections
1. **Home:** routes to Employers, Projects, Arts, Travels, About, Contact, 3D Park.
2. **For Employers:** recruiter view with the bilingual, privacy-safe CV (section 2), UZH + ETH
   education, hackathons in order, Preview / Print CV.
3. **Projects:** filterable showcase of shipped and in-progress builds.
4. **Arts:** photography and drone videography gallery.
5. **About Me:** minimal profile with portrait (bio is still a placeholder).
6. **Contact:** direct links (`mailto:hello@joelsanto.ch` placeholder, LinkedIn, GitHub) and a
   contact form whose UI exists (`handleSubmit` in `App.jsx`) but which sends nothing yet.
   Web3Forms was the intended service.
7. **Travels:** Three.js Earth globe with cratered moon, pinch zoom, world-atlas topojson
   canvas textures, dark ocean, no floating dots. All of Indonesia and Malaysia; only England
   highlighted inside the UK.
8. **3D Park (`src/park/`, lazy-loaded in `App.jsx`):** far-stretching golden-hour Japanese/Chinese-inspired
   Zen park powered by `three@^0.187.0` (`ACESFilmicToneMapping`, `PCFShadowMap`), preserving the
   central 3-tier stone & lotus fountain plaza, 5 radial flagstone avenues, grand circular outer ring
   promenade, koi & lotus ponds, raked Karesansui rock gardens, carved Tōrō stone lanterns, Sakura/Maple/
   Niwaki/Bamboo trees (strictly zero trees on paths), and drifting cherry petals. Realistic matching
   2-3 story landmarks: ETH-inspired classical University Hall with forecourt, symmetrical wings & oxidized-copper
   cupola without ETH signage (Employers); 2-story clear Glass Gallery Pavilion displaying Joel's real optimized portfolio
   photos inside (Photo & Video); Kengo Kuma-style Zen Timber & Glass Design Atelier + rotating brass
   armillary (Projects); curved-roof modern glass Airport Terminal with departures board, ATC tower,
   jetbridge airliner & cruising sky jet (Travels); 3-story historic *Alte Post* with sandstone arcade,
   terracotta mansard roof, live ticking clock gable & Swiss yellow postbox (Contact); and the South Zen
   Reflecting Pool, sculpted bronze figure, orbiting armillary & Torii arch (About Me).

### 6.4 Private section (`src/FamilyTree.jsx`)
- Small "Private" link with a lock at the bottom of the left sidebar -> `#private`
  (`#family` also works).
- Because the repo is public, family data is **AES-GCM encrypted in the browser** with a key
  derived from Joel's password. In production `ENCRYPTED_FAMILY_DATA` holds the ciphertext and
  `DEFAULT_FAMILY_DATA = []` must stay empty. Never commit plaintext family data or the password.
- **Private Hub** after unlock:
  - **Family Tree:** SVG pan / zoom canvas (wheel, drag, pinch, Reset View), umber William
    Morris-style wallpaper with era gradient, glowing circular nodes, one Bio Drawer layout for
    everyone (header with dates, birthplace and clickable relations, geographic history,
    personal and career history).
  - **Spotify Lab (`src/spotify-lab/SpotifyLabView.jsx`, `zipHistoryParser.js`, `listenbrainzSync.js`, `spotifyAuth.js`, `api/listenbrainz.js`, wired into `src/FamilyTree.jsx`):** client-side music analytics, Year Filtering, optional **Merge Song Versions** consolidation toggle (combines Remaster/Live/Acoustic/Deluxe/Edit releases into one unified weighted song across all metrics) & 24/7 auto-logging for Joel's ~15,000-song library. Supports whole-page drag-and-drop AND file-picker upload of either the raw Spotify Extended Streaming History `.zip` (pure-JS browser ZIP reader, zero npm deps, strips `ip_addr`) or `.json` files, cached privately in IndexedDB (`joel-spotify-lab-v1`, **schema v4**: chronologically stitches pause/resume-split Spotify rows to recover true per-track runtimes via 5s-bucketed `trackdone` clustering + official live `duration_ms`, and computes pause-proof **decimal full-plays** `totalMs / durationMs` across All Time & every year so song lengths, play counts, Epic Index & Avg Track Length KPI are immune to Spotify's pause-splitting!). Features instant **Year Filtering (`All Time | 2026 | 2025 | ...`)** driving all 5 views: **Overview & Artists** (Top 25 duration-weighted artists with clickable **Artist Deep-Dive**, clickable Yearly Hours + Discovery count, Day-of-Week rhythm, Epic Index, 24h Clock, Longest Streak, Peak Day & Completion/Shuffle rates), **Top Songs & Albums** (Top 25 Songs + Top 25 Albums + Platforms), **Library Explorer** (live search & sort across all tracks), **Playlist Staging** (with 1-click private Spotify playlist export), and **24/7 & Live Sync** combining a 100% free zero-API-key **ListenBrainz 24/7 Auto-Log Bridge** (`listenbrainzSync.js` + zero-secret `/api/listenbrainz` Vercel CORS proxy — official Spotify->ListenBrainz sync with unlimited paginated catch-up merged automatically into IndexedDB; replaced Last.fm after Last.fm put API keys behind Pro) alongside optional **Direct Spotify PKCE OAuth 2.0** (playlist export & live 50-track API).
  - **Christmas Gift (`src/christmas-gift/`, lazy-loaded in `src/FamilyTree.jsx` Private Hub):** 3-act interactive experience: (1) 3-clue memory treasure hunt (`giftVault.js` with SHA-256 answer verification & AES-256-GCM encrypted card — zero plaintext personal text in the public repo), (2) interactive 3D wrapped gift box unwrapping (`world/giftBoxScene.js`), and (3) elevated nighttime Paris hotel balcony (`world/parisBalconyScene.js`) with a true-proportion 330m sparkling Eiffel Tower (rotating searchlight beams + periodic twinkle show), Seine/Haussmann skyline, Christmas Star, laptop-trackpad controls, synthesized Parisian music-box audio (`giftAudio.js`), and a balcony figure holding red & white roses.

---

## 7. Tourist Trap (`src/tourist-trap/`)

A world-travel board game in the spirit of property-trading games, with its own rules, names
and art. Solo vs AI bots, local pass-and-play, and private online rooms. Live switch between a
3D World Table (Three.js) and a 2D Tactical Board (SVG). Original spec:
`TOURIST_TRAP_SPEC.md` (not in the repo; 5-phase roadmap, all phases built).

### 7.1 Gameplay essentials
- Parametric board: square or hexagon (4 or 6 sides) x 8, 10 or 12 tiles per side. Hex 60:
  30 attractions (10 sets of 3) + action / fee tiles (card tiles, two taxis / tuk-tuks on
  opposite sides, utilities Roaming eSIM and Baggage Desk, Currency Exchange, Souvenir Duty,
  Tropical Clinic, Border Control).
- Each side is locked to a macro-region (Africa/MENA, South & East Asia, Oceania, South &
  Central America, North America, Europe) so sets match their airport hub and 3D horizon.
  45+ landmarks (Cliffs of Dover retired; Sagrada Família, Stonehenge, Santorini, Sydney Opera
  House, Ponte Vecchio among the additions).
- Boarding Pass (teal) and Travel Diary (gold) decks, seasonal events, disasters, trading table
  (offers expire after 1-3 rounds), live auctions on declined sites, room chat, tile emotes,
  Trip Receipt with travel awards, physical banknotes with change.
- Approved spec fixes: hex corners 0 Departure Gate, 10 Foreign Jail, 20 Teleférico N,
  30 Airport Lounge, 40 Customs Bust, 50 Teleférico S. Border Control is a mid-side tile on hex
  only. Square 8/12 boards have two 2-tile sets. Square boards use 4 of 6 airport hubs
  (SIN always). Seasonal events every 5 rounds or 10 min of world clock. Mortgage 50 %.
  Passing the Departure Gate pays $200, landing exactly on it $400.
- Player-facing text says **ticket fees / hub fees / utility fees**, never "rent" (code keeps
  `rent` internally).
- Movement cards are orders, not offers. Only airport hub travel, Teleférico and Swap
  Itineraries keep a choice. Flight Die faces move the traveler automatically.
- Sound must stay calm: no constant wind or noise beds; wind only with gentle shore waves.

### 7.2 Code layout
```
TouristTrap.jsx   entry: lobby <-> table <-> online room
config/           rules.js, economy.js, theme.js, pacing.js (every table timing)
data/             landmarks, airports, special tiles, both decks, seasonal events, tokens, bot chatter
engine/           pure JS: createGame, reducer (only way state changes), boardGenerator, geometry,
                  banking, decisions, movement, properties, tileEffects, cardEffects, passport, jail,
                  worldEvents, debt, trading, auction, chat, awards, migrate, selectors, ledger, rng
ai/               botBrain, botTrader, botBidder
net/              Firebase rooms + database.rules.json + firebase.emulator.json
world/            plain Three.js: createWorld, layout, camera, scale, sky/, board/, centerpiece/,
                  terrain/, biomes/, landmarks/ (by continent + kit, natural, placement, plinths,
                  towering, specials), tokens/, teleferico, nightLights, roam, emotes, batching
audio/            synthesized Web Audio only (no sound files)
hooks/  ui/  styles/
dev/              simulate.js (headless bot games + invariants), onlineRoomTest.js (emulators)
```
- One reducer; actions carry `by`; invalid actions throw `RuleError` -> `lastError`, state
  untouched; every accepted action bumps `state.seq`. Pending decisions queue in
  `state.pending`. Deterministic seeded RNG. Saves in `localStorage`
  (`tourist-trap:save:v1`, migrated by `engine/migrate.js`), prefs in `tourist-trap:prefs:v1`.
- `createWorld(container, game, callbacks)` API: `update`, `setView`, `setActive`, `nudge`,
  `snapshot`, `dispose`. `Board3D.jsx` is lazy with an error boundary falling back to 2D.
- **Everything 3D is procedural.** The old `.glb` pipeline (`public/models/`, `models:sync`,
  loaders, `pads.js`) was removed in Patch 4B: the 3D table fetches nothing.
- 3D look target (Joel's words): a mix of Townscaper, Monument Valley and Ori. Detailed and
  beautiful, correct shapes and **real size contrasts** (Eiffel > Liberty), big real-size
  mountains, dunes that read as dunes, dense smaller-tree forests. Heavier rendering is fine.

### 7.3 Online rooms (Firebase, live since 2026-12-21)
- Firebase project `tourist-trap-32070` (on Joel's second Google account), Realtime Database
  `europe-west1`, Anonymous sign-in, rules from `net/database.rules.json`, Spark plan.
- Sync = deterministic replay of an append-only action log `rooms/{CODE}/log/eNNNNNNNN`
  (transaction per slot, checksum per entry, snapshot every 50 entries). Room owner = creator,
  handed over after 45 s offline. A "table host" writes ticks, bots and autopilot.
- 5-character room codes, invite link `?room=CODE#tourist-trap`. Two tabs of one browser = one
  seat; test with two browsers. Without the env vars, online rooms hide and solo / local work.

### 7.4 Checks
```powershell
node src/tourist-trap/dev/simulate.js 60
```
```powershell
npm.cmd run build
```
```powershell
npm.cmd run lint
```
Emulator room test (Java 21+, use firebase-tools@14):
```powershell
npx.cmd firebase-tools@14 emulators:exec --only auth,database --project demo-tourist-trap --config src/tourist-trap/net/firebase.emulator.json "node src/tourist-trap/dev/onlineRoomTest.js"
```

### 7.5 History (all on `main`)
Phase 1 core + 2D (`0e13fa0`), Phase 2 trading / auctions / chat / receipt, Phase 3 online
rooms, Phase 4 3D world, Phase 5 audio / logo / mobile / perf, Patches 1-3 (gameplay, 3D
realism, layout and terrain), Patch 4A manual stepping, cards, fares, tokens (`300c5c5`),
Patch 4B stylized 3D and camera, calm pacing pass, Patch 5A real scale and horizons, Patch 6
Globe camera in 3D and 2D plus click-again view resets (`6d73beb`), **Patch 7 (2026-12-27):**
permanent 6-continent true-proportion horizon anchors (`world/terrain/wonderIds.js`, `ground.js`:
Kilimanjaro behind Sahara -> Serengeti, upgraded concave Mt. Fuji with Hoei notch behind karst
hills, compact Outback + Uluru giving way to turquoise reef & wide Pacific islands, foreground
Amazon rainforest + meandering river + Andes/Fitz Roy, Half Dome + Rockies, Matterhorn + Alps);
**Dynamic Hero Stages** (`world/landmarks/landmarks.js` + `createWorld.js` + `nightLights.js`:
1 centered spacious stage per continent side so only the most recently landed attraction per
side is raised at true-to-life scale, opening on Turn 1 with each side's highest-price
architectural landmark, smooth 1.15s vanish / 1.45s rise with biome-blended apron & arrival
beam, plus bespoke foreground vantage / diorama models in `natural.js` for all 7 formerly
wonder-only sites); spacious modern international airports with realistic parallel single
runways (`world/landmarks/specials.js`); strict zero-trees-on-tiles exclusion across
`biomeRing.js` & `landmarks.js`; and a **360° interactive 3D turntable preview** inside
`ui/property/TileInspector.jsx` (`LandmarkPreview3D.jsx`, never alters shared board stages).

---

## 8. Other games, projects and plans

### 8.1 Games Hub (`src/games/GamesHub.jsx`, `#games`) & Formula Frenzy (`src/formula-frenzy/`, `#formula-frenzy`)
- **Games Hub (`#games`):** added on 2026-12-21 with an animated aerial figure-8 circuit canvas backdrop and Home-style glass cards linking to **Formula Frenzy**, **Tourist Trap**, **3D Chess**, **Wordy**, and **Mountain Madness**.
- **Formula Frenzy (Phases 1-3 committed & pushed in `cef0df2`, 2026-12-21):** Monopoly-inspired motorsport board game with its own **FF** tire-skid monogram (`ui/brand/FFMonogram.jsx`), live-switchable **3D Alpine Circuit World** and **2D Tactical Circuit**, calm Web Audio foley, and Firebase online rooms.
  - **Shared spline (`engine/trackSpline.js`):** 48 equal-length track sections along a wide-radius level-banked (`bank = 0`) asymmetric Grand Prix spline (~1,123u lap) with smooth elevation inclines/declines, a 9.6u-clearance diagonal overpass bridge, and dedicated Pit Complex precinct (`z = 54..72`). Saves (`formula-frenzy:save:v2`) strip static board geometry and always rehydrate live `FORMULA_BOARD` so 2D/3D positions never drift.
  - **Roster (legal-safe geographic/historic names, no F1/FIA/sponsor marks):** 24 real circuits in 8 sets of 3 (Sakhir, Lusail, Abu Dhabi; Melbourne, Shanghai, Singapore; Montreal, Austin, Mexico City; Laguna Seca, Mount Panorama, Le Mans; Zandvoort, Spielberg, Hungaroring; Interlagos, Imola, Barcelona; Silverstone, Suzuka, Monza; Nürburgring, Spa, Monaco), 4 scaling Fuel Depots, 2 Technical Utilities (Tyre Factory, Wind Tunnel), 2 Scrutineering Fines, 12 Card tiles (Race Control / Stewards + Team Radio), and 4 corners (Start/Finish, Pit Lane, Paddock Club, Gravel Trap).
  - **Mechanics & HUD:** 5-light F1-style Start Lights reaction sequence, zero-backward-bump calm stepping (`520ms`) + **Manual Section-by-Section Driving** (`→` / `Space` + `Drive All`), longer clickable bot cards (`8.5s`), **FinancialHUD** bar (Cash, Portfolio Worth, Net Worth, Holdings) + **PortfolioModal** (`X/3` set progress & 1-click build/mortgage), **10-Second Live Bidding Frenzy** on declined properties (50% reserve, decliner excluded, strict 10s countdown, ON by default), center-screen `DiceRollOverlay`, collapsible top-left `CurrentTileCard`, collapsible top-right View panel (**Ownership Glow** + **Driver Pins** + Sky + Shadows), optional Strategy/DRS die, auto-clearing Rain (both turn-counted 4-6t AND hard 2-minute wall-clock cap), Trading, **Team Radio** chat, refined race-car throttle-blip Web Audio (`soundEngine.js`), and AI bots.
  - **3D & 2D Worlds (`world/` & `ui/board/Board2D.jsx`):** unified zero-clipping Alpine terrain with towering north snow-capped peaks, dense multi-tone pine forests, South-East Alpine lake + wooden pier & sailboat, South-West Swiss chalet village with glowing evening windows, and gently spinning ridge wind turbines (`terrain.js`); tight realistic cross-section (`trackMesh.js`: asphalt -> red/white kerbs -> green verge 6.1..9.5u -> forward-guarded zero-bowtie TecPro barricade wall at 9.8u -> perimeter stands & tidy Pit Complex); readable corner signboards + compact sculpted trackside miniatures centered at 7.8u on the green strip (`tracksideProps.js`); 8 resculpted curved-spline 3D race cars at 1.18x scale (`carModels.js`); GLSL atmospheric sky dome, bump-mapped cratered Moon, 1,600 stars & 3D rain (`skyAndWeather.js`); 24 night stadium floodlights + chasing Pit LEDs (`nightLights.js`); unbounded infinite 360°+ look-around in 1st/3rd Person + auto-reset on camera click + floating 3D Driver Map Pins (`createWorld.js`); clean zero-overlap 2D telemetry map (`Board2D.jsx`).
  - **Firebase Online Rooms (`net/` + `hooks/useOnlineRoom.js` + `ui/online/OnlineLobbyPanel.jsx`):** uses the same `VITE_FIREBASE_*` env vars and `tourist-trap-32070` project under a separate `ff_rooms/{CODE}` root node (invite links `?room=CODE#formula-frenzy`). Unified security rules live in `src/tourist-trap/net/database.rules.json` (covers `rooms`, `ff_rooms`, and `chess_rooms` — must be pasted into Firebase Console -> Realtime Database -> Regeln once to activate `ff_rooms` and `chess_rooms` live).
  - **Checks:** `node src/formula-frenzy/dev/simulate.js 60` (60/60 matches passing invariants across Classic, Championship, Start Lights, Strategy Die, Rain, and Live Auctions), `npm.cmd run lint` (0 errors), `npm.cmd run build`.
- **3D Chess (`src/chess-3d/`, `#chess-3d`, shipped on `main`, 2026-12-21):**
  - **Engine & AI (`engine/chessEngine.js`, `ai/chessBot.js`):** complete FIDE rules (castling with attack validation, en passant, promotion, check/checkmate/stalemate, 50-move rule, threefold repetition, insufficient material, SAN notation, stable `piece.id` per piece for 3D animations) + alpha-beta minimax AI with piece-square tables (`casual`, `club`, `grandmaster`).
  - **Live On-Board Wizard's Chess Castle Hall (`world/palaceHall.js`, `world/pieceModels.js`, `world/captureSequence.js`, `world/createChessWorld.js`):**
    - **Expanded Medieval Castle Hall (`68 × 112 × 30`):** calm low-contrast honed limestone floor (never clashes with the chessboard), dressed ashlar castle stone walls, Gothic vaulted ceiling ribs & heraldic banners, 10 tall Gothic arched windows (5 East, 5 West) framed by thick swept-back crimson damask curtains that meet tightly at top center and sweep outward to waist tie-backs, massive closed iron-studded oak double doors at both far ends (North & South), grand central wrought-iron & gold candle chandelier (auto-hides cleanly in steep/Top-Down angles so it never blocks the board!) + 2 distant nave chandeliers along the long hall, and 16 wall-mounted iron torches.
    - **Camera & Dramatic Shadows:** unbounded 360°+ orbit with upward tilt (`pitch` down to `-0.24`, rising gaze toward chandelier/ceiling), wider zoom-out (`distance` up to `44`), dual shadow-casting window sun/moon + overhead candle lights, and realistic Day (54%) / Sunset (12%) / Night (24%) / Sunrise (10%) window lighting cycle (`Auto / Rise / Day / Set / Night` controls).
    - **High-Contrast Board & Distinct Silhouettes:** beveled ivory Carrara marble vs deep obsidian 8×8 tiles over a dark-brass grout substrate with brass A-H/1-8 coordinates on all 4 edges; resculpted pieces with unmistakable Bishop (slim pointed diagonal split-mitre cleft + crozier) vs Queen (taller wide 8-pointed spiked gold coronet crown, pearl orbs, velvet cap & jeweled scepter).
    - **Enhanced Live Captures & Checkmate King Execution:** defender turns & braces before impact, blade/staff swing whoosh, piece-specific kill strikes, impact flash light, camera impact shake, 36 faceted marble/obsidian/gold shards, and 10 rising marble dust puffs. On checkmate in 3D, the figure delivering mate (direct, promoted, castled, or discovered) marches up to the checkmated King and shatters it in an amplified royal execution (`56` gold/stone shards, triple shockwave) before finishing the match.
  - **2D/3D UI, Audio & Firebase Online Rooms (`Chess3D.jsx`, `ui/Board3D.jsx`, `ui/Board2D.jsx`, `ui/ChessPieceSvg.jsx`, `ui/ChessLobby.jsx`, `ui/PromotionModal.jsx`, `audio/chessAudio.js`, `net/chessRoomApi.js`, `hooks/useChessOnline.js`):** live-switchable 3D Palace Hall (lazy, default) <-> walnut-and-brass 2D Tactical Board with bespoke palace Staunton SVG pieces and dedicated coordinate rails, Solo vs AI, Local 2-Player, Private Firebase rooms (`chess_rooms/{CODE}`, 5-char codes, `?room=CODE#chess-3d` invite links, rematch with side swap, Hall Chat), synthesized Web Audio, SAN Move History, Captured Pieces & Material Advantage.
  - **Checks:** `node src/chess-3d/dev/verifyChess.js` (opening 20, Scholar's Mate, castling, en passant, 40-ply AI match), `npm.cmd run lint` (0 errors, 0 new warnings), `npm.cmd run build`.
- **Wordy (`src/wordy/`, `#wordy`, shipped on `main`, 2026-12-21):**
  - **Theme & Branding:** Emerald-lime (`#84CC16`) & warm golden-amber (`#EAB308`) palette on dark forest charcoal, with bespoke interlocking tile `WordyMonogram` (`ui/WordyLogo.jsx`).
  - **Classic Mode (`ui/ClassicGame.jsx`, `engine/wordyEngine.js`, `data/wordLists.js`):** 3,873 curated everyday English words across lengths 5 (`1,998`), 6 (`846`), 7 (`521`), and 8 (`508`) plus anti-gibberish phonotactic validation; statistically calibrated hard-but-fair try budgets (`5 letters -> 5 tries`, `6 letters -> 5 tries`, `7 letters -> 6 tries`, `8 letters -> 6 tries`), optional Strict Mode, and local stats (`wordy:stats:v1`).
  - **Crossword Mode (`ui/CrosswordGame.jsx`, `engine/crosswordGen.js`):** procedural connected Scrabble/crossword generator placing `3`, `4`, or `5` intersecting words of random lengths inside the player's chosen `[minLen, maxLen]` range (5–8). Solved simultaneously under one tight dynamically calibrated try pool (`base(count) + (distinctLengths - 1) * 2 + longWordBonus`): guesses evaluate simultaneously on all unsolved words of that exact length AND lock confirmed Green letters directly onto the shared crossword grid to unlock crossing words (`Tab` cycles unsolved words).
  - **Checks:** `node src/wordy/dev/verifyWordy.js` (word bank hygiene, duplicate-letter Wordle scoring, Strict Mode, 50/50 connected Crosswords), `npm.cmd run lint`, `npm.cmd run build`.
- **Mountain Madness (`src/mountain-madness/`, `#mountain-madness`, shipped on `main`, 2026-12-22):**
  - **Aesthetic & Theme:** Ori and the Will of the Wisps × Monument Valley × WarioWare: Smooth Moves pastel alpine palette (`#38BDF8` sky blue + `#FB7185` coral), bespoke `MountainMonogram` (`ui/MountainLogo.jsx`), solid sealed wider narrowing mountain (`halfWidth 44 -> 7.6`, `height 118`, ONE seamless sculpted continuous mesh with grounded back/side alpine buttresses and ZERO floating sub-cones or random floor arches), **120 circular stepping tiles** with single-vertex outer hairpin turns (zero stacked turn tiles!) flanked by glowing nighttime alpine torches, ONE soaring animated right-side waterfall emerging **above the clouds** right beneath the Summit Citadel (`y = 113.8`) and cascading **downward** through the mist into a bioluminescent alpine lake + winding downstream river, arched wooden footbridge, alpine watermill with spinning waterwheel, lake pier & bobbing sailboat, cozy pastel alpine village hamlet (glowing dusk/night windows), rotating hillside windmill, expansive sculpted rolling alpine valley terrain (`r = 465`, zero empty horizon void) with ~115 clustered pines/blossom/Ori spirit trees, 90 Ori spirit wisps, Base Camp tent, 3/4-altitude sea of clouds (`84..96`), and a grand 7-spire fairytale Summit Citadel with Ori rose window (`119`).
  - **Realistic 5-Minute Day/Night Cycle, Sky & Camera (`world/skyCycle.js`, `world/mountainScene.js`):** continuous 9-keyframe cosine-interpolated sky & celestial arc (zero light/shadow snaps across Deep Night -> Pre-Dawn -> Sunrise -> Morning -> High Day -> Golden Hour -> Sunset -> Blue-Hour Dusk -> Night; Day = 300s, total 530s) with **3,600 multi-tinted stars**, delicate crescent moon, sculpted vertex-colored **snow-capped distant alpine mountain ranges** at `385 & 545u`, wide zoom out to `245u`, and **3rd Person 360° POV** camera (unbounded 360° look-around + vertical look up/down via mouse/touchpad drag, 2-finger horizontal touchpad swipe, or `← → ↑ ↓` Arrow keys).
  - **Tactile Card Reveals, Turn-Order Minus Counter-Chains, Tile-by-Tile Stepping, Auto-Transparent Clouds & Strict Turn Lockout (`engine/mountainEngine.js`, `world/mountainScene.js`, `ui/DrawnCardOverlay.jsx`):** weighted 60-card bell-curve deck (`+1..+10` peaking at `+4/+5`, plus Minus `-2..-5`, `×2`, `Switch`, `Shield`) calling every stepping spot a **Tile**; **Turn-Order Stackable Minus Counter-Chains (`phase: 'counter_chain'`)** that always pass straight to the next climber in turn order (never target-picking, and zero trademarked card-game names) where targets stack Minus & `×2` cards to multiply the running sum (e.g. `-(2 + 4) × 2 = -12` tiles) or block with Shield; strict animation lockout (`isAnimatingMove`) that stays mounted & pauses cleanly across instant `3D <-> 2D` toggles so bots never stall; mobile top pill always displays the active turn climber's own tile; **My Climber** camera always centered directly on your own figurine; **proximity-fading transparent clouds**; reliable Trapdoors/Catapults/±3 Portals triggered on both regular moves AND **Alpine Rain** slips (truly occasional 14–38s showers every 175–295s); and full **Castle Sanctuary** (climbers inside the Castle cannot be swapped out by Switch Places or hit by mountain attacks).
  - **4-Room Interconnected Castle Finale (`world/throneRoomScene.js`, `data/mountainConfig.js`, `ui/ThroneRoom3D.jsx`, `net/mountainRoomApi.js`, pushed `095c6bb`):** 4 interconnected Gothic halls (`Great Hall`, `West Armory`, `East Library`, `South Hearth`) linked by wide illuminated archways with overhead room signs, 14 clear 100%-reachable medieval curiosities (live 4-room checklist pill bar, close-range amber focus highlight & subtle green checked rings), atomic `runTransaction` online inspection sync so simultaneous clicks never collide, full 360° free-look orbit & `1st / 3rd POV` toggle, and mobile virtual thumbstick + drag-to-look. Finding the randomized Secret Mechanism slides open the North stone wall & Throne revealing the glowing Secret Treasure Chamber & Summit Crown to claim victory.
  - **Modes, Online & Installable Full-Screen Mobile PWA (`net/mountainRoomApi.js`, `hooks/useMountainOnline.js`, `hooks/useMountainPwa.js`, `ui/MountainLobby.jsx`, `public/manifest-mountain-madness.webmanifest`, `public/sw.js`, `public/icons/mountain-madness-*.png`):** Solo vs 1–3 AI bots, Local 2–4 Player pass-and-play (with Hide/Peek Secret Pocket privacy), Firebase Online Rooms (`mm_rooms/{CODE}`, `?room=CODE#mountain-madness`, rules added to `src/tourist-trap/net/database.rules.json`), and installable full-screen mobile PWA (`#mountain-madness` dynamically activates the Mountain Madness manifest, Apple touch icons, and network-first `/sw.js` without affecting `joelsanto.ch`; true 100% edge-to-edge mobile full-screen HUD with top-right compact Draw stack, bottom-left Secret Pocket mini-squares `×2`/`-4`/`🛡️`, on-demand Standings/Feed/Chat sheet, crisp up-to-2.5× DPR rendering, wide `[9, 340]` orbit & `[3.5, 55]` 3rd-person pinch-zoom, and Android/iOS install UI).
  - **Checks:** `node src/mountain-madness/dev/verifyMountain.js` (120 proud tiles, single outer turns, 12 interior ±3 Portals, Catapults, Rain slips, `card_reveal`, 30/30 full matches), `npm.cmd run lint`, `npm.cmd run build`.
- **Cobblecrest (`src/cobblecrest/`, `#cobblecrest`, shipped & overhauled on `main`, 2026-12-23):**
  - **High-FPS Terraced 440m × 440m European Alpine City (`data/townLayout.js`, `world/cathedralBuilder.js`, `world/interiorBuilder.js`, `world/townArchitecture.js`, `world/townBuilder.js`, `world/townSky.js`, `world/characterRig.js`):** ~152 handcrafted buildings batched via `mergeGeometries` by material (~35 GPU draw calls for silky 60 FPS!). Natural multi-level topography: **High Main Plaza Plateau (`+4.2m`)** overlooking lower rooftops & **220m–560m towering snow-capped Alps**, **Crownwatch Castle Hill (`+10.2m`)**, asymmetric Old Town & Modern terraces (`+2.2m/+2.0m/+1.8m`) linked by **15 wide cobbled City Stairways** down to the `0m` **flowing Town Canal (3 arched bridges & moored rowboats)**, Willow Pond Park & South Dockyards. **14 deeply enterable furnished multi-room buildings** (non-intersecting parallel switchback staircases, room dividers, pews/altar/bells in 52m Bordeaux/Sagrada-inspired **Cathédrale Saint-Aurèle**, Council Chamber in Old Town Hall, Great Hall & fireplace in Castle Keep, Bakery oven, Tavern bar/barrels, Bookshop shelves, Inn beds, Modern café/gallery sculptures, Warehouse pallets & antique parked Tramcar) + 138 irregular varied exterior buildings with narrow cut-through alleys & vaulted stone alley arches, **strict doorway/building tree-clearance guard**, **100% stuck-proof collision-filtered spawns & waypoints**, **12 Discoverable Town Relics**, realistic Day/Sunset Alpenglow/Starry Night/Sunrise & 3D Rain.
  - **Selectable Play Area Radius (centered on Main Plaza) & Live Mini-Map:** Compact Old Town (`68m`), Town Core & Castle (`128m`), and Full Alpine City (`192m`), visualized with a subtle luminous ground ring + a crisp live SVG Mini-Map in the HUD showing avenues, canal, bridges, landmarks, play radius & players.
  - **5 Playable Modes, Smooth Ramp Physics, Long-Range Sky-Aim Bow & Collapsible Controls HUD (`world/townPhysics.js`, `world/townBuilder.js`, `world/createTownWorld.js`, `ui/TownHUD.jsx`, `engine/townModes.js`, `audio/townAudio.js`):** fixed terrace-wall stair blocking ("stuck in mud"), added anti-stuck escape & blur key-clear (no auto-spinning), grounded city stairways & eliminated cliff-overhanging road slabs; balanced Mouse+Keyboard AND Pure-Keyboard steering (`WASD`/Arrows, `Q`/`R` pitch Up/Down up to 70° skyward, `Space` jump, `Shift` sprint, `E` doors, `V` 1st/3rd person cam, collapsible `? Controls` legend HUD), high-power 48–108 m/s longbow arcs with visible glowing trails, AI bots + Firebase rooms (`town_rooms/{CODE}`), across **Free Roam**, **Tag / Catch**, **Hide & Seek**, **Bow & Arrow**, and **Capture the Flag**.
  - **Checks:** `node src/cobblecrest/dev/verifyTown.js`, `npm.cmd run lint`, `npm.cmd run build`.
- **Vinyl Rush (`src/vinyl-rush/`, `#vinyl-rush`, built 2026-12-27):**
  - Hitster-inspired 80s neon disco timeline music party game for private online rooms (`vr_rooms/{CODE}`, `?room=CODE#vinyl-rush`) plus local test sessions, linked from `GamesHub.jsx`.
  - **Master Song Library (`data/vinylTracks.js`):** 230+ classic hits (1955–2024) with verified original release years (never Spotify remaster dates) plus `resolveVerifiedReleaseYear()` fallback when importing custom Spotify playlists (e.g. official Hitster Spotify playlists).
  - **Engine & Fuzzy Matching (`engine/vinylEngine.js`, `engine/fuzzyMatch.js`):** selectable win target (`6, 8, 10, 12, 15, 20` ordered cards), year-as-placement auto-slotting (boundary ties valid), `+1 Token` for exact release year, `+1 Token` for BOTH Artist & Title (Levenshtein typo-tolerant & accent/punctuation/prefix insensitive), **10-second atomic First-to-Buzz Counter-Guess / Steal** (costs 1 Token, must pick a different gap), plus Decade Hint & Re-Spin token powers (no buying free cards).
  - **Full-Length Remote Audio & Phone Speaker Party Mode (`audio/spotifyHost.js`, `audio/webrtcBroadcast.js`, `audio/fallbackAudio.js`, `ui/qrEncoder.js`, `ui/QrCodeSvg.jsx`):** Host can choose **🔊 Host Speaker (In-Room)** (default on phones: music plays only on Host's phone/loudspeaker while friends' phones stay silent with a compact now-spinning bar, auto-scrolling tap-to-place timeline slots where typing an exact year is optional, fast `?room=CODE` invite join card, Web Share + scannable ISO 18004 QR code, Screen Wake Lock, prefetched iOS-safe previews, and **Spotify Connect** device control on mobile browsers where Web Playback SDK is unsupported) OR **📡 Remote Online Audio** (desktop Spotify Web Playback SDK with `navigator.mediaSession` masked + P2P WebRTC stereo broadcast over `vr_rooms/{CODE}/rtc/`).
  - **Checks:** `node src/vinyl-rush/dev/verifyVinyl.js`, `npx.cmd oxlint src/vinyl-rush`, `npm.cmd run build`.
- **Volley Trainer (`src/volleyball-trainer/VolleyballTrainer.jsx`, `#volleyball`, shipped on `main`, 2026-12-23):**
  - Public ASVZ Volleyball System & Rotation Simulator linked subtly from the left Sidebar (`Volley Trainer`, intentionally NOT on the Start/Home page), bilingual DE (Swiss `ss`) / EN synced live with the portfolio language switcher.
  - Covers all 4 ASVZ systems (**Läufer 1**, **6-2 unspezialisiert** with front-setter Pos 2 switch except when back-setter is on Pos 1, **6-2 spezialisiert**, and **5-1** across all 6 rotations R1–R6 + ASVZ Kompensation defense lanes), optional **Libera** toggle (OFF by default), **2D SVG** & **3D Canvas** courts (orbit/zoom/presets, toggleable Labels & Zones), true pointer **Drag & Drop** from Sideline directly onto both 2D & 3D courts plus tap-to-place, **Two-Stage Autocheck** (exact FIVB overlap lines + tactical zone feedback), **Rally Animation** (up to 5 exchanges honoring modern FIVB ball-toss switch rule AND ASVZ K2 backup-setter rule whenever the active Setter must dig in Pos 1 -> Pos 2/P2 or Pos 3/M sets instead of self-setting!), **5-Step Scrubber**, **Role Perspective**, and **Quiz Mode**.

### 8.2 Other project concepts (for the Projects tab)

- **Braingain:** multi-puzzle mobile collection (Wordle-style, Sudoku, logic riddles) with
  shared XP, weekly leagues, friend boards and streaks.
- **Friends with Challenges:** social accountability / challenge app.
- **Focus-tool concepts:** "anti-shame" self-destructing launchpad (3 daily tasks, midnight
  auto-archive, "Pick For Me" 10-min timer), silent body-double rooms, a time-blindness
  transition pacer, a "dopamine menu".
- **2027 hackathon plan** (all planned / applied, mark them so):
  - Jan: MIT iQuHACK (online) or Global Game Jam @ ETH (CAB F21)
  - 12-14 Feb: Hack Winterthur (ZHAW), check against the exam session (25 Jan - 19 Feb)
  - 8-12 Mar: Snakemake Workshop & Hackathon @ PSI, Villigen
  - 17-19 Mar: START Hack, St. Gallen
  - Later picks: Hack Apertus (St. Gallen, 13-14 May), VIScon (ETH, mid-Oct), UZH.ai
    (late Oct), Junction (Helsinki) or hackaTUM (Munich) in Nov

---

## 9. Open items (as of 2026-12-21)

Done on 2026-12-21 (website commit waiting for Joel's review before push): Software
Construction cut to one modest bullet and moved last, ETH bullets by year, Java removed,
C++ as basic coursework, hackathons marked Planned / Applied, print CV fix (CV portal +
print CSS), ETH enrolment and NE I on the site CV, Projects page with honest "how it was
made" notes, About Me bio draft, AI-assistance credits and updated privacy text in the legal
modal. All ten CV files fixed (2.7).

Website:
1. Joel reviews the About Me bio draft and the new Projects texts, then push.
2. Check the CV print in the real browser print preview (expected: complete 1-2 pages).
3. Decide and set the public contact email (2.5).
4. **Contact form:** wire it up (Web3Forms or similar) once the address is decided. Until then
   its "sent" message points to the unconnected `hello@` address.
5. Replace the root `README.md` (Vite template) with a short project readme.
6. Optional later Projects entries from section 8 (Friends with Challenges, focus tools).

Tourist Trap:
7. **Patches 7-9 (2026-12-27):** Expanded outer world to `horizonOuter = 560` (`skyRadius = 1150`, `far = 3000`), dedicated `116×116` high-resolution sculpted horizon peak meshes (`world/terrain/horizonPeaks.js`) pushed far back for all 6 continents (**Mount Kilimanjaro**, **Mount Fuji**, **Uluru & Kata Tjuta**, **Cerro Fitz Roy**, **Lake Louise & Victoria Glacier with turquoise lake** replacing Half Dome, and **Matterhorn**), retired Yosemite Half Dome into `RETIRED_LANDMARKS` and added **Niagara Falls** + lively erupting **Yellowstone** geysers, fixed Africa border elevation (strictly flat Zones 1-2) and replaced sawtooth dunes with C∞ smooth wind-sculpted Sahara erg dunes + open-front permanent Namib/Deadvlei amphitheater (46 dead camelthorns) + wide Serengeti savanna with acacia groves, removed radial wedge tree alleys (`inWedge`) so the Amazon and continental forests are continuous and continent-coherent with strict slope/height guards (zero trees climbing Guilin karst spires) and realistic tree-to-mountain scaling, added midground scenery (North America straight Rockies Highway, Europe patchwork countryside + lane + cottages, Oceania coastal beach/lagoon), clamped Hero Stage pads clear of airports, upgraded modern international airports and foreground specials, and added 360° 3D tile preview cards in `TileInspector.jsx`.
8. Remaining optional 3D sculpt polish: Sigiriya, Iguazu, Sydney Opera House from low angles.
9. Play a full online game between two browsers on the live site.
10. Optional: an in-game Credits modal (only needed again if outside assets ever return).

Formula Frenzy, Games Hub & 3D Chess:
11. Games Hub (`#games`) and Formula Frenzy (`#formula-frenzy`) were pushed in `cef0df2`. Further Formula Frenzy polish planned later.
12. **3D Chess** (`#chess-3d`) and **Wordy** (`#wordy`) are committed & pushed on `main` — further polish / optional hangman-style visual tries tracker in Wordy planned later.
13. Firebase Console Realtime Database rules (`src/tourist-trap/net/database.rules.json` covering `rooms`, `ff_rooms`, `chess_rooms`, `mm_rooms`, `town_rooms`, and `vr_rooms`) were published live by Joel on 2026-12-27.
14. **All 6 online games** (`tourist-trap`, `formula-frenzy`, `chess-3d`, `mountain-madness`, `cobblecrest`, `vinyl-rush`) fixed for Firebase child-path security rules (`36b3c4b`); **Mountain Madness** 4-room Castle Finale (`095c6bb`), **3D Chess** checkmate King execution, **Vinyl Rush** (`#vinyl-rush` + Spotify Developer Dashboard link), **Spotify Lab**, and **Cobblecrest** are all committed & pushed on `main`.

---

## 10. Notes for AI sessions on this repo

- **Cross-AI handoff (Antigravity / Claude / Gemini):** append concise remarks to `CLAUDE.md` whenever meaningful work, architectural decisions or new features are done so orchestration between AI tools stays in sync.
- Check `git status` and `git log` before large edits; this file may lag the code.
- A Remote Control session on the PC is the simplest way to build, run, commit and push.
  Folder access alone (Linux VM view) can read and edit but cannot run Vite or delete files
  without extra permission.
- Headless 3D render tests: puppeteer-core + Chrome with `--use-gl=angle
  --use-angle=swiftshader --enable-unsafe-swiftshader`; dev builds expose
  `window.__touristTrapWorld`. Test harness files are cloud-only, never ship them.
- three r187 dropped `PCFSoftShadowMap`: use `PCFShadowMap` + `shadow.radius`.
- Firebase CLI: if it can't see the project, log out and log in with the account that owns it.
