/* ============================================================================
   VINYL RUSH — AUTOMATED VERIFICATION SUITE
   Verifies:
   1. Master library integrity (200+ verified unique tracks, valid years 1955–2024)
   2. Offline release-year lookup overrides Spotify remaster dates cleanly
   3. Fuzzy Artist & Title matching (case, accents, punctuation, missing 's', typos,
      AND requires BOTH artist & title for the +1 bonus token!)
   4. Year-as-placement auto-gap slotting + Hitster boundary-tie rule
   5. Exact release year +1 token, Artist+Title +1 token, Decade Hint, Re-Spin
   6. 10-second Counter-Guess window: first-to-buzz atomic claim, different-gap
      enforcement, and successful Steal onto challenger's timeline!
   7. Custom win targets (6..20) and 30 full simulated multi-player matches!
   ============================================================================ */

import assert from 'node:assert/strict';
import {
  VINYL_MASTER_DECK,
  WIN_TARGETS,
  resolveVerifiedReleaseYear,
} from '../data/vinylTracks.js';
import { evaluateArtistTitleBonus, isFuzzyFieldMatch } from '../engine/fuzzyMatch.js';
import {
  createVinylGame,
  getGapIndexForYear,
  isGapValidForYear,
  vinylReducer,
} from '../engine/vinylEngine.js';
import {
  computeFormatBits,
  computeReedSolomonEc,
  encodeQrMatrix,
} from '../ui/qrEncoder.js';

// 1. Master track library hygiene
assert.ok(VINYL_MASTER_DECK.length >= 200, `Expected >=200 curated tracks, got ${VINYL_MASTER_DECK.length}`);
const seenIds = new Set();
for (const tr of VINYL_MASTER_DECK) {
  assert.ok(!seenIds.has(tr.id), `Duplicate track id: ${tr.id}`);
  seenIds.add(tr.id);
  assert.ok(tr.year >= 1950 && tr.year <= 2025, `Unexpected year ${tr.year} on ${tr.title}`);
  assert.ok(tr.artist.length > 0 && tr.title.length > 0);
}

// 2. Verified offline year overrides Spotify remaster dates!
assert.equal(
  resolveVerifiedReleaseYear('Bohemian Rhapsody - Remastered 2011', 'Queen', '2011-01-01'),
  1975,
  'Must override Spotify remaster year 2011 with verified original year 1975'
);
assert.equal(
  resolveVerifiedReleaseYear('Take On Me', 'a-ha', '2015-05-01'),
  1985,
  'Must override remaster date for Take On Me with 1985'
);

// 3. Fuzzy Artist & Title Matching (case-insensitive, missing 's', minor typos, BOTH required!)
assert.equal(isFuzzyFieldMatch('the beatle', 'The Beatles', ['Beatles']), true, 'Missing s should pass');
assert.equal(isFuzzyFieldMatch('BEATLES', 'The Beatles', ['Beatles']), true);
assert.equal(isFuzzyFieldMatch('celine dion', 'Céline Dion'), true, 'Accent stripping should pass');
assert.equal(isFuzzyFieldMatch('bohemian rapsody', 'Bohemian Rhapsody'), true, 'Single missing letter should pass');
assert.equal(isFuzzyFieldMatch('totally wrong', 'Bohemian Rhapsody'), false);

const queenTrack = VINYL_MASTER_DECK.find((t) => t.title === 'Bohemian Rhapsody');
assert.equal(evaluateArtistTitleBonus('queen', 'bohemian rapsody', queenTrack).bothOk, true);
assert.equal(evaluateArtistTitleBonus('queen', '', queenTrack).bothOk, false, 'Artist alone must NOT award bonus');
assert.equal(evaluateArtistTitleBonus('', 'bohemian rhapsody', queenTrack).bothOk, false, 'Title alone must NOT award bonus');

// 4. Year-as-placement auto-gap & boundary tie validity
const tl = [{ year: 1978 }, { year: 1994 }, { year: 2012 }];
assert.equal(getGapIndexForYear(tl, 1970), 0);
assert.equal(getGapIndexForYear(tl, 1986), 1);
assert.equal(getGapIndexForYear(tl, 2005), 2);
assert.equal(getGapIndexForYear(tl, 2022), 3);
assert.equal(isGapValidForYear(tl, 1, 1994), true, 'Boundary tie with right card must count as valid');
assert.equal(isGapValidForYear(tl, 2, 1994), true, 'Boundary tie with left card must count as valid');
assert.equal(isGapValidForYear(tl, 0, 1990), false);

// 5. Exact Year + Artist & Title bonus tokens (+2 total!), then Counter-Guess Steal!
let st = createVinylGame({
  seed: 42,
  winTarget: 6,
  players: [
    { id: 'p0', name: 'Joel', color: '#EC4899' },
    { id: 'p1', name: 'Alex', color: '#22D3EE' },
  ],
});
assert.equal(st.winTarget, 6);
assert.equal(st.players[0].timeline.length, 1);
assert.equal(st.players[0].tokens, 2);

// Force known timeline & current track for deterministic assertion
st.players[0].timeline = [{ id: 's0', year: 1990, artist: 'A', title: 'B', isStarter: true }];
st.currentTrack = queenTrack; // 1975 Queen - Bohemian Rhapsody

// Joel nails exact year (1975) AND artist+title -> enters 10s counter_window, nobody challenges -> +2 tokens & keeps card!
st = vinylReducer(st, {
  type: 'SUBMIT_GUESS',
  playerId: 'p0',
  year: 1975,
  artist: 'queen',
  title: 'bohemian rapsody',
  now: 1000,
});
assert.equal(st.phase, 'counter_window');
assert.equal(st.counterWindowEndsAt, 11000);
st = vinylReducer(st, { type: 'CLOSE_COUNTER_WINDOW' });
assert.equal(st.phase, 'reveal');
assert.equal(st.lastResolution.activeGapValid, true);
assert.equal(st.lastResolution.exactYearHit, true);
assert.equal(st.lastResolution.bothArtistTitleOk, true);
assert.equal(st.players[0].tokens, 4, '2 start + 1 exact year + 1 artist&title = 4 tokens');
assert.equal(st.players[0].timeline.length, 2);

// Next round: Alex guesses WRONG gap (before 1985 for a 2019 song), Joel buzzes in first (-1 token) and STEALS it!
st = vinylReducer(st, { type: 'NEXT_ROUND' });
assert.equal(st.turnIndex, 1);
st.players[1].timeline = [{ id: 's1', year: 1995, artist: 'X', title: 'Y', isStarter: true }];
const blindingLights = VINYL_MASTER_DECK.find((t) => t.title === 'Blinding Lights'); // 2019
st.currentTrack = blindingLights;

st = vinylReducer(st, {
  type: 'SUBMIT_GUESS',
  playerId: 'p1',
  year: 1982, // wrong gap (0: before 1995)
  artist: '',
  title: '',
  now: 2000,
});
assert.equal(st.phase, 'counter_window');
st = vinylReducer(st, { type: 'CLAIM_COUNTER', playerId: 'p0' });
assert.equal(st.phase, 'counter_input');
assert.equal(st.counterClaimerId, 'p0');
assert.equal(st.players[0].tokens, 3, 'Buzzing in must cost 1 token');

// Attempting to counter in the SAME gap (gap 0) must be rejected
const sameGapTry = vinylReducer(st, { type: 'SUBMIT_COUNTER', playerId: 'p0', year: 1988 });
assert.equal(sameGapTry.phase, 'counter_input', 'Counter-guess in same gap must be rejected');

// Countering in a DIFFERENT gap (gap 1: after 1995) with exact year 2019 steals the card AND earns +1 exact-year token!
st = vinylReducer(st, { type: 'SUBMIT_COUNTER', playerId: 'p0', year: 2019 });
assert.equal(st.phase, 'reveal');
assert.equal(st.lastResolution.stealSuccess, true);
assert.equal(st.players[0].timeline.length, 3, 'Joel must receive the stolen card!');
assert.equal(st.players[0].tokens, 4, 'Exact year on steal awards +1 token');
assert.equal(st.players[1].timeline.length, 1, 'Alex must NOT receive the card');

// 5b. Mobile tap-to-place slot-only guesses & counter-guesses (year: null, gapIndex only!)
let tapSt = createVinylGame({
  seed: 99,
  winTarget: 6,
  players: [
    { id: 'p0', name: 'Joel', color: '#EC4899' },
    { id: 'p1', name: 'Sam', color: '#22D3EE' },
  ],
});
tapSt.players[0].timeline = [{ id: 's0', year: 1990, artist: 'A', title: 'B', isStarter: true }];
tapSt.currentTrack = queenTrack; // 1975
tapSt = vinylReducer(tapSt, {
  type: 'SUBMIT_GUESS',
  playerId: 'p0',
  year: null,
  gapIndex: 1, // wrong slot (After 1990)
  now: 3000,
});
assert.equal(tapSt.phase, 'counter_window');
assert.equal(tapSt.activeGuess.year, null);
tapSt = vinylReducer(tapSt, { type: 'CLAIM_COUNTER', playerId: 'p1' });
tapSt = vinylReducer(tapSt, {
  type: 'SUBMIT_COUNTER',
  playerId: 'p1',
  year: null,
  gapIndex: 0, // right slot (Before 1990) via tap!
});
assert.equal(tapSt.phase, 'reveal');
assert.equal(tapSt.lastResolution.stealSuccess, true);
assert.equal(tapSt.lastResolution.exactYearHit, false);
assert.equal(tapSt.lastResolution.challengerExactYear, false);
assert.equal(tapSt.lastResolution.activeGapLabel, 'After 1990');
assert.equal(tapSt.lastResolution.counterGapLabel, 'Before 1990');

// 5c. ISO/IEC 18004 QR Code Encoder verification (BCH format strings, RS ECC, matrix structure)
// Standard ISO 18004 Table C.1 EC Level L format strings for masks 0..7
const EXPECTED_ISO_L_FORMATS = [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976];
for (let m = 0; m < 8; m += 1) {
  assert.equal(computeFormatBits(m), EXPECTED_ISO_L_FORMATS[m], `QR format bit mismatch for mask ${m}`);
}
// Standard ISO 18004 Annex I Version 1-M test vector ("01234567" -> 16 data codewords, 10 EC codewords)
const rsTestData = [
  0x10, 0x20, 0x0c, 0x56, 0x61, 0x80, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11,
];
const rsExpected = [0xa5, 0x24, 0xd4, 0xc1, 0xed, 0x36, 0xc7, 0x87, 0x2c, 0x55];
assert.deepEqual(computeReedSolomonEc(rsTestData, 10), rsExpected, 'Reed-Solomon ECC must match ISO 18004 Annex I');

const inviteMatrix = encodeQrMatrix('https://joelsanto.ch/?room=K7X2P#vinyl-rush');
assert.ok(inviteMatrix && inviteMatrix.length === 29, '44-byte invite URL should encode to Version 3 (29x29)');
assert.equal(inviteMatrix[0][0], 1, 'Top-left finder corner must be dark');
assert.equal(inviteMatrix[0][6], 1);
assert.equal(inviteMatrix[3][3], 1, 'Top-left finder center must be dark');
assert.equal(inviteMatrix[4 * 3 + 9][8], 1, 'Dark module must be set');

// 6. Simulate 30 full matches across every custom win target (6, 8, 10, 12, 15, 20)!
for (let m = 0; m < 30; m += 1) {
  const target = WIN_TARGETS[m % WIN_TARGETS.length];
  let sim = createVinylGame({
    seed: 5000 + m * 31,
    winTarget: target,
    players: [
      { id: 'a', name: 'A', color: '#EC4899' },
      { id: 'b', name: 'B', color: '#22D3EE' },
      { id: 'c', name: 'C', color: '#FBBF24' },
    ],
  });
  let guard = 0;
  while (sim.phase !== 'finished' && guard < 2400) {
    const active = sim.players[sim.turnIndex];
    if (sim.phase === 'listening') {
      const actual = sim.currentTrack.year;
      // 75% accurate/close guess, 25% wild miss
      const guessY = guard % 4 === 0 ? actual + 18 : actual;
      sim = vinylReducer(sim, {
        type: 'SUBMIT_GUESS',
        playerId: active.id,
        year: guessY,
        artist: guard % 4 === 0 ? sim.currentTrack.artist : '',
        title: guard % 4 === 0 ? sim.currentTrack.title : '',
        now: guard * 1000,
      });
    } else if (sim.phase === 'counter_window') {
      sim = vinylReducer(sim, { type: 'CLOSE_COUNTER_WINDOW' });
    } else if (sim.phase === 'reveal') {
      sim = vinylReducer(sim, { type: 'NEXT_ROUND' });
    }
    guard += 1;
  }
  assert.equal(sim.phase, 'finished', `Match ${m} (target ${target}) did not finish`);
  const winPl = sim.players.find((p) => p.id === sim.winnerId);
  assert.ok(winPl.timeline.length >= target, `Winner must have >= ${target} cards`);
  for (let i = 1; i < winPl.timeline.length; i += 1) {
    assert.ok(
      winPl.timeline[i].year >= winPl.timeline[i - 1].year,
      'Winner timeline must be strictly non-decreasing chronologically'
    );
  }
}

console.log(
  `Vinyl Rush verification OK: ${VINYL_MASTER_DECK.length} verified tracks, remaster override, fuzzy artist+title matching, auto-gap placement, 10s counter-guess steals, and 30/30 matches across targets [${WIN_TARGETS.join(',')}] passed.`
);
