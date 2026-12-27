/* ============================================================================
   VINYL RUSH — PURE JS DETERMINISTIC GAME ENGINE
   - Private-room Hitster-inspired timeline music party game
   - Custom win target (6, 8, 10, 12, 15, 20 ordered cards)
   - Year-as-placement: entering your guessed year auto-places the mystery
     card into the matching gap on your chronological timeline!
     (Boundary ties where actualYear === adjacent card year count as valid.)
   - Bonus Tokens (NO buying free cards!):
     · +1 Token for Exact Release Year
     · +1 Token for BOTH Artist & Title (fuzzy typo-tolerant match)
     · Spend 1 Token to:
       1) Buzz in during the 10-second Counter-Guess window & steal the card
          if the active player missed and your different gap is right!
       2) Skip / Re-Spin on your own turn (1 token) if you have zero clue
       3) Decade Hint on your own turn (1 token) to reveal the decade (e.g. 1980s)
   ============================================================================ */

import {
  DEFAULT_WIN_TARGET,
  MAX_TOKENS,
  PLAYER_COLORS,
  STARTING_TOKENS,
  VINYL_MASTER_DECK,
} from '../data/vinylTracks.js';
import { evaluateArtistTitleBonus } from './fuzzyMatch.js';

export function createRng(seed) {
  let s = (Number(seed) || 2026) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleTracks(tracks, seed) {
  const rng = createRng(seed);
  const copy = tracks.map((t) => ({ ...t }));
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Given a sorted chronological timeline (`[{ year }, ...]`) and a guessed year,
 * returns the gap index `0 .. timeline.length` where that guessed year falls.
 * Example: timeline `[1978, 1994, 2012]`
 *   guess 1970 -> gap 0 (before 1978)
 *   guess 1986 -> gap 1 (between 1978 and 1994)
 *   guess 1994 -> gap 1 (on boundary; boundary check accepts both 1978..1994 and 1994..2012!)
 *   guess 2020 -> gap 3 (after 2012)
 */
export function getGapIndexForYear(timeline, guessYear) {
  const y = Number(guessYear);
  for (let i = 0; i < timeline.length; i += 1) {
    if (y <= timeline[i].year) return i;
  }
  return timeline.length;
}

/**
 * Check if placing a card with `actualYear` into `gapIndex` on `timeline`
 * keeps the timeline in valid non-decreasing chronological order!
 * (Hitster rule: ties with an adjacent card's year are valid on either side.)
 */
export function isGapValidForYear(timeline, gapIndex, actualYear) {
  const leftYear = gapIndex > 0 ? timeline[gapIndex - 1].year : -Infinity;
  const rightYear = gapIndex < timeline.length ? timeline[gapIndex].year : Infinity;
  return actualYear >= leftYear && actualYear <= rightYear;
}

/**
 * Returns human-friendly label for a timeline gap (e.g. "Before 1978", "1978 – 1994", "After 2012").
 */
export function formatGapRange(timeline, gapIndex) {
  const left = gapIndex > 0 ? timeline[gapIndex - 1].year : null;
  const right = gapIndex < timeline.length ? timeline[gapIndex].year : null;
  if (left === null && right === null) return 'Starter slot';
  if (left === null) return `Before ${right}`;
  if (right === null) return `After ${left}`;
  if (left === right) return `${left}`;
  return `${left} – ${right}`;
}

export function insertCardChronologically(timeline, track) {
  const card = {
    id: track.id,
    year: track.year,
    artist: track.artist,
    title: track.title,
  };
  const next = [...timeline, card];
  next.sort((a, b) => a.year - b.year);
  return next;
}

export function createVinylGame({
  players,
  winTarget = DEFAULT_WIN_TARGET,
  seed = Date.now() % 1000000,
  customDeck = null,
} = {}) {
  const sourceDeck = Array.isArray(customDeck) && customDeck.length >= 25 ? customDeck : VINYL_MASTER_DECK;
  const deck = shuffleTracks(sourceDeck, seed);
  let cursor = 0;

  const roster =
    players && players.length >= 1
      ? players
      : [
          { id: 'p0', name: 'DJ Joel', color: PLAYER_COLORS[0] },
          { id: 'p1', name: 'Guest', color: PLAYER_COLORS[1] },
        ];

  // Deal 1 revealed starter card to every player so everyone starts with a timeline anchor!
  const initPlayers = roster.map((p, idx) => {
    const starter = deck[cursor % deck.length];
    cursor += 1;
    return {
      id: p.id || `p${idx}`,
      name: p.name || `Player ${idx + 1}`,
      color: p.color || PLAYER_COLORS[idx % PLAYER_COLORS.length],
      timeline: [
        {
          id: starter.id,
          year: starter.year,
          artist: starter.artist,
          title: starter.title,
          isStarter: true,
        },
      ],
      tokens: STARTING_TOKENS,
      exactYears: 0,
      artistTitleHits: 0,
      steals: 0,
    };
  });

  const firstTrack = deck[cursor % deck.length];
  cursor += 1;

  return {
    seed,
    seq: 0,
    round: 1,
    winTarget: Math.max(6, Math.min(20, Number(winTarget) || DEFAULT_WIN_TARGET)),
    deck,
    deckCursor: cursor,
    players: initPlayers,
    turnIndex: 0,
    // 'listening' -> 'counter_window' (10s buzz-in!) -> 'counter_input' -> 'reveal' -> 'finished'
    phase: 'listening',
    currentTrack: firstTrack,
    decadeHintShown: false,
    activeGuess: null, // { playerId, year, gapIndex, artist, title }
    counterWindowEndsAt: null, // timestamp ms for synchronized 10s countdown
    counterClaimerId: null, // first rival who buzzed in!
    counterGuess: null, // { playerId, year, gapIndex }
    lastResolution: null, // detailed reveal object for RevealModal!
    winnerId: null,
    log: [`Vinyl Rush started! First to ${Math.max(6, Math.min(20, Number(winTarget) || DEFAULT_WIN_TARGET))} cards in order wins.`],
  };
}

function drawNextTrack(state) {
  const nextTrack = state.deck[state.deckCursor % state.deck.length];
  return {
    track: nextTrack,
    deckCursor: state.deckCursor + 1,
  };
}

function resolveRound(state, counterGuess = null) {
  const track = state.currentTrack;
  const activeIdx = state.turnIndex;
  const activePl = state.players[activeIdx];
  const guess = state.activeGuess;

  const activeGapValid = isGapValidForYear(activePl.timeline, guess.gapIndex, track.year);
  const activeGapLabel = formatGapRange(activePl.timeline, guess.gapIndex);
  const exactYearHit = guess.year !== null && guess.year !== undefined && Number(guess.year) === track.year;
  const bonusCheck = evaluateArtistTitleBonus(guess.artist, guess.title, track);

  let tokensEarnedActive = 0;
  if (exactYearHit) tokensEarnedActive += 1;
  if (bonusCheck.bothOk) tokensEarnedActive += 1;

  let stealSuccess = false;
  let challengerId = counterGuess?.playerId || state.counterClaimerId || null;
  let challengerGapValid = false;
  let challengerExactYear = false;
  let counterGapLabel = null;

  if (counterGuess && challengerId) {
    // Challenger checks their counter-guess gap against the active player's timeline!
    // (Must be a different gap than the active player's guess.)
    counterGapLabel = formatGapRange(activePl.timeline, counterGuess.gapIndex);
    challengerGapValid =
      counterGuess.gapIndex !== guess.gapIndex &&
      isGapValidForYear(activePl.timeline, counterGuess.gapIndex, track.year);
    challengerExactYear =
      counterGuess.year !== null &&
      counterGuess.year !== undefined &&
      Number(counterGuess.year) === track.year;
    if (!activeGapValid && challengerGapValid) {
      stealSuccess = true;
    }
  }

  let winnerId = null;
  let cardRecipientId = null;

  const players = state.players.map((p, idx) => {
    if (idx === activeIdx) {
      const nextTimeline = activeGapValid ? insertCardChronologically(p.timeline, track) : p.timeline;
      if (activeGapValid) cardRecipientId = p.id;
      const nextTokens = Math.min(MAX_TOKENS, p.tokens + tokensEarnedActive);
      const updated = {
        ...p,
        timeline: nextTimeline,
        tokens: nextTokens,
        exactYears: p.exactYears + (exactYearHit ? 1 : 0),
        artistTitleHits: p.artistTitleHits + (bonusCheck.bothOk ? 1 : 0),
      };
      if (nextTimeline.length >= state.winTarget && !winnerId) winnerId = p.id;
      return updated;
    }

    if (stealSuccess && p.id === challengerId) {
      const nextTimeline = insertCardChronologically(p.timeline, track);
      cardRecipientId = p.id;
      const bonusForExactSteal = challengerExactYear ? 1 : 0;
      const updated = {
        ...p,
        timeline: nextTimeline,
        tokens: Math.min(MAX_TOKENS, p.tokens + bonusForExactSteal),
        exactYears: p.exactYears + (challengerExactYear ? 1 : 0),
        steals: p.steals + 1,
      };
      if (nextTimeline.length >= state.winTarget && !winnerId) winnerId = p.id;
      return updated;
    }

    return p;
  });

  const challengerPl = challengerId ? players.find((p) => p.id === challengerId) : null;
  let headline = '';
  if (activeGapValid) {
    headline = `${activePl.name} nailed the timeline! (${track.year})`;
  } else if (stealSuccess && challengerPl) {
    headline = `⚡ STEAL! ${challengerPl.name} intercepted the card (${track.year})!`;
  } else if (challengerPl) {
    headline = `Both ${activePl.name} and ${challengerPl.name} missed — card discarded (${track.year}).`;
  } else {
    headline = `${activePl.name} missed the timeline — card discarded (${track.year}).`;
  }

  const nextPhase = winnerId ? 'finished' : 'reveal';

  return {
    ...state,
    seq: state.seq + 1,
    players,
    phase: nextPhase,
    winnerId,
    counterGuess,
    counterWindowEndsAt: null,
    lastResolution: {
      track,
      activePlayerId: activePl.id,
      activePlayerName: activePl.name,
      activeGuess: guess,
      activeGapLabel,
      activeGapValid,
      exactYearHit,
      artistOk: bonusCheck.artistOk,
      titleOk: bonusCheck.titleOk,
      bothArtistTitleOk: bonusCheck.bothOk,
      tokensEarnedActive,
      challengerId,
      challengerName: challengerPl?.name || null,
      counterGuess,
      counterGapLabel,
      challengerGapValid,
      challengerExactYear,
      stealSuccess,
      cardRecipientId,
      headline,
    },
    log: [...state.log.slice(-24), `${headline} · ${track.artist} - ${track.title}`],
  };
}

export function vinylReducer(state, action) {
  if (state.phase === 'finished' && action.type !== 'RESET') return state;

  const activeIdx = state.turnIndex;
  const activePl = state.players[activeIdx];

  switch (action.type) {
    case 'USE_DECADE_HINT': {
      // Spend 1 token on your own turn to reveal the song's decade (e.g. "1980s")!
      if (state.phase !== 'listening' || state.decadeHintShown) return state;
      if (action.playerId && action.playerId !== activePl.id) return state;
      if (activePl.tokens < 1) return state;

      const decade = Math.floor(state.currentTrack.year / 10) * 10;
      const players = state.players.map((p, i) =>
        i === activeIdx ? { ...p, tokens: p.tokens - 1 } : p
      );
      return {
        ...state,
        seq: state.seq + 1,
        players,
        decadeHintShown: true,
        log: [...state.log.slice(-24), `💡 ${activePl.name} spent 1 Token for a Decade Hint: ${decade}s!`],
      };
    }

    case 'SKIP_TRACK': {
      // Spend 1 token on your own turn to discard a track you don't recognize & spin a fresh vinyl!
      if (state.phase !== 'listening') return state;
      if (action.playerId && action.playerId !== activePl.id) return state;
      if (activePl.tokens < 1) return state;

      const drawn = drawNextTrack(state);
      const players = state.players.map((p, i) =>
        i === activeIdx ? { ...p, tokens: p.tokens - 1 } : p
      );
      return {
        ...state,
        seq: state.seq + 1,
        players,
        currentTrack: drawn.track,
        deckCursor: drawn.deckCursor,
        decadeHintShown: false,
        log: [...state.log.slice(-24), `⏭️ ${activePl.name} spent 1 Token to spin a fresh vinyl!`],
      };
    }

    case 'SUBMIT_GUESS': {
      if (state.phase !== 'listening') return state;
      if (action.playerId && action.playerId !== activePl.id) return state;

      const hasExplicitYear =
        action.year !== null &&
        action.year !== undefined &&
        action.year !== '' &&
        Number.isFinite(Number(action.year));
      const yearNum = hasExplicitYear
        ? Math.max(1900, Math.min(2030, Math.round(Number(action.year))))
        : null;
      const gapIndex =
        typeof action.gapIndex === 'number'
          ? Math.max(0, Math.min(activePl.timeline.length, action.gapIndex))
          : yearNum !== null
            ? getGapIndexForYear(activePl.timeline, yearNum)
            : null;
      if (gapIndex === null) return state;

      const activeGuess = {
        playerId: activePl.id,
        year: yearNum,
        gapIndex,
        artist: String(action.artist || '').trim().slice(0, 64),
        title: String(action.title || '').trim().slice(0, 80),
      };

      // Check if any OTHER player has >= 1 token to buzz in during the 10-second Counter-Guess window!
      const anyoneCanCounter = state.players.some((p, i) => i !== activeIdx && p.tokens >= 1);
      if (!anyoneCanCounter || state.players.length < 2) {
        return resolveRound({ ...state, activeGuess }, null);
      }

      const nowTs = Number(action.now) || Date.now();
      const rangeStr = formatGapRange(activePl.timeline, gapIndex);
      return {
        ...state,
        seq: state.seq + 1,
        phase: 'counter_window',
        activeGuess,
        counterClaimerId: null,
        counterGuess: null,
        counterWindowEndsAt: nowTs + 10000,
        log: [
          ...state.log.slice(-24),
          yearNum !== null
            ? `🎯 ${activePl.name} guessed ${yearNum} (${rangeStr}). 10s to Counter-Guess!`
            : `🎯 ${activePl.name} placed card in slot (${rangeStr}). 10s to Counter-Guess!`,
        ],
      };
    }

    case 'CLAIM_COUNTER': {
      // First rival to hit the Counter-Guess button locks it & spends 1 Token!
      if (state.phase !== 'counter_window' || state.counterClaimerId) return state;
      const cIdx = state.players.findIndex((p) => p.id === action.playerId);
      if (cIdx === -1 || cIdx === activeIdx) return state;
      if (state.players[cIdx].tokens < 1) return state;

      const players = state.players.map((p, i) =>
        i === cIdx ? { ...p, tokens: p.tokens - 1 } : p
      );

      return {
        ...state,
        seq: state.seq + 1,
        players,
        phase: 'counter_input',
        counterClaimerId: players[cIdx].id,
        counterWindowEndsAt: null,
        log: [
          ...state.log.slice(-24),
          `⚡ ${players[cIdx].name} buzzed in (-1 Token) to challenge ${activePl.name}'s slot!`,
        ],
      };
    }

    case 'SUBMIT_COUNTER': {
      if (state.phase !== 'counter_input' || !state.counterClaimerId) return state;
      if (action.playerId && action.playerId !== state.counterClaimerId) return state;

      const hasExplicitYear =
        action.year !== null &&
        action.year !== undefined &&
        action.year !== '' &&
        Number.isFinite(Number(action.year));
      const yearNum = hasExplicitYear
        ? Math.max(1900, Math.min(2030, Math.round(Number(action.year))))
        : null;
      const gapIndex =
        typeof action.gapIndex === 'number'
          ? Math.max(0, Math.min(activePl.timeline.length, action.gapIndex))
          : yearNum !== null
            ? getGapIndexForYear(activePl.timeline, yearNum)
            : null;

      // Counter-guess MUST pick a DIFFERENT gap than the active player!
      if (gapIndex === null || gapIndex === state.activeGuess.gapIndex) {
        return state;
      }

      const counterGuess = {
        playerId: state.counterClaimerId,
        year: yearNum,
        gapIndex,
      };
      return resolveRound(state, counterGuess);
    }

    case 'CLOSE_COUNTER_WINDOW': {
      // 10s elapsed (or everyone passed) without anyone buzzing in -> reveal immediately!
      if (state.phase !== 'counter_window') return state;
      return resolveRound(state, null);
    }

    case 'NEXT_ROUND': {
      if (state.phase !== 'reveal') return state;
      const drawn = drawNextTrack(state);
      const nextTurn = (state.turnIndex + 1) % state.players.length;
      return {
        ...state,
        seq: state.seq + 1,
        round: state.round + 1,
        turnIndex: nextTurn,
        phase: 'listening',
        currentTrack: drawn.track,
        deckCursor: drawn.deckCursor,
        decadeHintShown: false,
        activeGuess: null,
        counterClaimerId: null,
        counterGuess: null,
        counterWindowEndsAt: null,
        lastResolution: null,
      };
    }

    default:
      return state;
  }
}
