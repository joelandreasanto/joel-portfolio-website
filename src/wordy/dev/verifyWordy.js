/* ============================================================================
   WORDY — AUTOMATED VERIFICATION SCRIPT
   Tests word bank integrity, exact Wordle duplicate-letter scoring, strict mode,
   try calibration, and 50 procedural Crossword layouts across varying lengths.
   ============================================================================ */

import assert from 'node:assert/strict';
import { WORD_BANKS, validateWordyGuess } from '../data/wordLists.js';
import {
  getClassicTryBudget,
  scoreGuess,
  validateStrictMode,
} from '../engine/wordyEngine.js';
import { generateCrosswordPuzzle } from '../engine/crosswordGen.js';

// 1. Word bank hygiene
for (const len of [5, 6, 7, 8]) {
  const bank = WORD_BANKS[len];
  assert.ok(bank.length >= 160, `Expected >=160 words for length ${len}, got ${bank.length}`);
  for (const w of bank) {
    assert.equal(w.length, len, `Word ${w} length mismatch`);
    assert.match(w, /^[A-Z]+$/, `Word ${w} non-alpha`);
  }
}

// 2. Duplicate-letter Wordle scoring edge cases
assert.deepEqual(scoreGuess('SPEED', 'ABIDE'), ['absent', 'absent', 'present', 'absent', 'present']);
assert.deepEqual(scoreGuess('ALLOY', 'LLAMA'), ['present', 'correct', 'present', 'absent', 'absent']);
assert.deepEqual(scoreGuess('CRANE', 'CRANE'), ['correct', 'correct', 'correct', 'correct', 'correct']);
assert.deepEqual(scoreGuess('FLOOR', 'ROBOT'), ['absent', 'absent', 'present', 'correct', 'present']);

// 3. Guess validation (real English passes, gibberish rejected)
assert.equal(validateWordyGuess('CRANE', 5).ok, true);
assert.equal(validateWordyGuess('QUARTZ', 6).ok, true);
assert.equal(validateWordyGuess('AEIOU', 5).ok, false);
assert.equal(validateWordyGuess('QWERT', 5).ok, false);
assert.equal(validateWordyGuess('AAAAA', 5).ok, false);
assert.equal(validateWordyGuess('BCDFG', 5).ok, false);

// 4. Strict Mode
assert.equal(
  validateStrictMode('SLATE', [{ guess: 'CRANE', marks: ['absent', 'present', 'correct', 'absent', 'correct'] }]).ok,
  false
);
assert.equal(
  validateStrictMode('DRAPE', [{ guess: 'CRANE', marks: ['absent', 'present', 'correct', 'absent', 'correct'] }]).ok,
  true
);

// 5. Try calibration sanity
assert.equal(getClassicTryBudget(5), 5);
assert.equal(getClassicTryBudget(6), 5);
assert.equal(getClassicTryBudget(7), 6);
assert.equal(getClassicTryBudget(8), 6);

// 6. 50 procedural Crossword layouts across varying counts & length ranges
const configs = [
  { wordCount: 3, minLen: 5, maxLen: 8 },
  { wordCount: 4, minLen: 5, maxLen: 8 },
  { wordCount: 5, minLen: 5, maxLen: 8 },
  { wordCount: 4, minLen: 5, maxLen: 5 },
  { wordCount: 4, minLen: 6, maxLen: 8 },
];

for (let i = 0; i < 50; i += 1) {
  const cfg = configs[i % configs.length];
  const puzzle = generateCrosswordPuzzle(cfg);
  assert.ok(puzzle, 'Puzzle failed to generate');
  assert.equal(puzzle.words.length, cfg.wordCount);
  assert.ok(puzzle.maxTries >= 6 && puzzle.maxTries <= 16, `Unexpected tries ${puzzle.maxTries}`);

  // Verify every word respects length bounds and shares exact letters at intersections
  const gridLetters = new Map();
  for (const w of puzzle.words) {
    assert.ok(w.length >= cfg.minLen && w.length <= cfg.maxLen, `Word length out of range: ${w.word}`);
    for (const cell of w.cells) {
      const k = `${cell.r},${cell.c}`;
      if (gridLetters.has(k)) {
        assert.equal(gridLetters.get(k), cell.letter, `Intersection letter clash at ${k}`);
      } else {
        gridLetters.set(k, cell.letter);
      }
    }
  }

  // Verify full graph connectivity (BFS from first word through shared cells)
  const visited = new Set([puzzle.words[0].id]);
  const queue = [puzzle.words[0]];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const cell of cur.cells) {
      const info = puzzle.cellMap[`${cell.r},${cell.c}`];
      for (const ref of info.wordRefs) {
        if (!visited.has(ref.wordId)) {
          visited.add(ref.wordId);
          queue.push(puzzle.words.find((x) => x.id === ref.wordId));
        }
      }
    }
  }
  assert.equal(visited.size, puzzle.words.length, 'Crossword graph is disconnected!');
}

console.log(
  `Wordy verification OK: banks(${WORD_BANKS[5].length}/${WORD_BANKS[6].length}/${WORD_BANKS[7].length}/${WORD_BANKS[8].length}), scoring, strict mode, and 50/50 connected Crosswords passed.`
);
