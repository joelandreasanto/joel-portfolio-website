/* ============================================================================
   WORDY — PURE SCORING ENGINE & STATISTICAL DIFFICULTY CALIBRATION
   - Exact Wordle duplicate-letter evaluation (`correct` | `present` | `absent`)
   - Statistically calibrated hard-but-fair try budgets for lengths 5–8 and
     multi-word intersecting Crosswords
   - Optional Strict Mode (revealed greens & yellows must be respected)
   ============================================================================ */

export const LENGTH_PROFILES = {
  5: {
    length: 5,
    tries: 5,
    label: '5 Letters',
    difficulty: 'Sharp',
    rationale: '5 tries (1 tighter than classic 6) — punishes careless rhyme-trap guesses.',
  },
  6: {
    length: 6,
    tries: 5,
    label: '6 Letters',
    difficulty: 'Tactical',
    rationale: '5 tries — 6 feedback slots reveal ~20% more entropy per turn.',
  },
  7: {
    length: 7,
    tries: 6,
    label: '7 Letters',
    difficulty: 'Deep',
    rationale: '6 tries — rich letter feedback balanced against structural complexity.',
  },
  8: {
    length: 8,
    tries: 6,
    label: '8 Letters',
    difficulty: 'Master',
    rationale: '6 tries — multi-syllable roots & prefixes reward methodical deduction.',
  },
};

export function getClassicTryBudget(length) {
  return LENGTH_PROFILES[length]?.tries ?? 5;
}

/**
 * Compute a hard-but-fair shared attempt budget for Crossword Wordy.
 * Accounts for:
 *  - Word count (3, 4, or 5)
 *  - Distinct word lengths in the generated puzzle (same-length words are tested
 *    simultaneously on a single guess, while distinct lengths require extra targeted
 *    probes — partially offset by locked intersection letters!)
 *  - Average word length complexity
 */
export function getCrosswordTryBudget(words) {
  const count = words.length;
  const distinctLengths = new Set(words.map((w) => w.word.length)).size;
  const avgLen = words.reduce((acc, w) => acc + w.word.length, 0) / Math.max(1, count);

  const baseByCount = {
    3: 6,
    4: 7,
    5: 8,
  };
  const base = baseByCount[count] ?? Math.max(6, count + 3);
  const lengthSpreadBonus = (distinctLengths - 1) * 2;
  const longWordBonus = avgLen >= 7.1 ? 1 : 0;

  return base + lengthSpreadBonus + longWordBonus;
}

/**
 * Standard exact Wordle evaluation handling duplicate letters cleanly.
 * Returns array of `'correct' | 'present' | 'absent'` matching `guess.length`.
 */
export function scoreGuess(guessRaw, targetRaw) {
  const guess = guessRaw.toUpperCase();
  const target = targetRaw.toUpperCase();
  const n = target.length;
  const result = Array(n).fill('absent');
  const remaining = {};

  // Pass 1: exact greens
  for (let i = 0; i < n; i += 1) {
    if (guess[i] === target[i]) {
      result[i] = 'correct';
    } else {
      const ch = target[i];
      remaining[ch] = (remaining[ch] || 0) + 1;
    }
  }

  // Pass 2: misplaced yellows using leftover target letter counts
  for (let i = 0; i < n; i += 1) {
    if (result[i] === 'correct') continue;
    const ch = guess[i];
    if (remaining[ch] > 0) {
      result[i] = 'present';
      remaining[ch] -= 1;
    }
  }

  return result;
}

/**
 * Strict Mode check: any Green letter must stay in its exact position, and any
 * Yellow letter must appear somewhere in the new guess.
 */
export function validateStrictMode(guessRaw, priorRows) {
  const guess = guessRaw.toUpperCase();
  for (const row of priorRows) {
    const requiredPresent = new Set();
    for (let i = 0; i < row.marks.length; i += 1) {
      if (row.marks[i] === 'correct' && guess[i] !== row.guess[i]) {
        return {
          ok: false,
          reason: `Strict Mode: position ${i + 1} must be ${row.guess[i]}.`,
        };
      }
      if (row.marks[i] === 'present') {
        requiredPresent.add(row.guess[i]);
      }
    }
    for (const ch of requiredPresent) {
      if (!guess.includes(ch)) {
        return {
          ok: false,
          reason: `Strict Mode: guess must include ${ch}.`,
        };
      }
    }
  }
  return { ok: true };
}

const RANK = { absent: 1, present: 2, correct: 3 };

/**
 * Merge all evaluated rows into best-known state per A-Z key.
 */
export function computeKeyboardStates(rows) {
  const map = {};
  for (const row of rows) {
    for (let i = 0; i < row.guess.length; i += 1) {
      const ch = row.guess[i];
      const mark = row.marks[i];
      if (!map[ch] || RANK[mark] > RANK[map[ch]]) {
        map[ch] = mark;
      }
    }
  }
  return map;
}
