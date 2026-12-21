/* ============================================================================
   WORDY — PROCEDURAL INTERSECTING CROSSWORD PUZZLE GENERATOR
   Generates guaranteed-connected Scrabble/crossword layouts with 3, 4, or 5
   varying-length words (each length sampled randomly inside [minLen, maxLen]).
   Strictly enforces proper crossword adjacency: no accidental parallel touching
   or end-to-end word gluing!
   ============================================================================ */

import { WORD_BANKS } from '../data/wordLists.js';
import { getCrosswordTryBudget } from './wordyEngine.js';

function cellKey(r, c) {
  return `${r},${c}`;
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Check if `word` can be legally placed at `(startR, startC)` in `dir` ('A' | 'D')
 * on `gridMap` (Map<"r,c", { letter, dirs: Set }>) while intersecting at least 1
 * perpendicular letter and obeying proper crossword separation rules.
 */
function evaluatePlacement(gridMap, word, startR, startC, dir) {
  const dr = dir === 'D' ? 1 : 0;
  const dc = dir === 'A' ? 1 : 0;
  const orthoDr = dir === 'D' ? 0 : 1;
  const orthoDc = dir === 'D' ? 1 : 0;

  // Cell immediately before start & immediately after end MUST be empty
  if (gridMap.has(cellKey(startR - dr, startC - dc))) return null;
  if (gridMap.has(cellKey(startR + dr * word.length, startC + dc * word.length))) return null;

  let intersections = 0;

  for (let i = 0; i < word.length; i += 1) {
    const r = startR + dr * i;
    const c = startC + dc * i;
    const ch = word[i];
    const existing = gridMap.get(cellKey(r, c));

    if (existing) {
      // Must match letter AND must be perpendicular (never overlap same direction!)
      if (existing.letter !== ch) return null;
      if (existing.dirs.has(dir)) return null;
      intersections += 1;
    } else {
      // Non-intersecting square MUST NOT touch parallel letters orthogonally!
      if (gridMap.has(cellKey(r + orthoDr, c + orthoDc))) return null;
      if (gridMap.has(cellKey(r - orthoDr, c - orthoDc))) return null;
    }
  }

  if (intersections === 0) return null;

  // Score placement: prefer multi-intersections & compact bounding box
  let minR = startR;
  let maxR = startR + dr * (word.length - 1);
  let minC = startC;
  let maxC = startC + dc * (word.length - 1);
  for (const key of gridMap.keys()) {
    const [kr, kc] = key.split(',').map(Number);
    if (kr < minR) minR = kr;
    if (kr > maxR) maxR = kr;
    if (kc < minC) minC = kc;
    if (kc > maxC) maxC = kc;
  }
  const area = (maxR - minR + 1) * (maxC - minC + 1);
  return {
    startR,
    startC,
    dir,
    intersections,
    score: intersections * 60 - area * 1.15 - Math.abs(maxR - minR - (maxC - minC)) * 2,
  };
}

function commitPlacement(gridMap, word, startR, startC, dir) {
  const dr = dir === 'D' ? 1 : 0;
  const dc = dir === 'A' ? 1 : 0;
  for (let i = 0; i < word.length; i += 1) {
    const r = startR + dr * i;
    const c = startC + dc * i;
    const key = cellKey(r, c);
    const existing = gridMap.get(key);
    if (existing) {
      existing.dirs.add(dir);
    } else {
      gridMap.set(key, { letter: word[i], dirs: new Set([dir]) });
    }
  }
}

function tryBuildLayout({ wordCount, minLen, maxLen }) {
  // Sample target lengths randomly inside [minLen, maxLen]
  const lengths = Array.from({ length: wordCount }, () => randomInt(minLen, maxLen));
  // Place longest word first for maximum crossing surface
  lengths.sort((a, b) => b - a);

  const usedWords = new Set();
  const gridMap = new Map();
  const placed = [];

  // Place first word Across at (0,0)
  const firstPool = WORD_BANKS[lengths[0]];
  const firstWord = firstPool[Math.floor(Math.random() * firstPool.length)];
  usedWords.add(firstWord);
  commitPlacement(gridMap, firstWord, 0, 0, 'A');
  placed.push({ word: firstWord, r: 0, c: 0, dir: 'A' });

  for (let wIdx = 1; wIdx < wordCount; wIdx += 1) {
    const targetLen = lengths[wIdx];
    const candidates = shuffle(WORD_BANKS[targetLen]).slice(0, 75);
    const occupiedCells = Array.from(gridMap.entries()).map(([k, val]) => {
      const [r, c] = k.split(',').map(Number);
      return { r, c, letter: val.letter, dirs: val.dirs };
    });

    let bestMove = null;

    for (const cand of candidates) {
      if (usedWords.has(cand)) continue;

      for (const cell of occupiedCells) {
        for (let i = 0; i < cand.length; i += 1) {
          if (cand[i] !== cell.letter) continue;
          // Try perpendicular direction
          const tryDirs = [];
          if (!cell.dirs.has('D')) tryDirs.push('D');
          if (!cell.dirs.has('A')) tryDirs.push('A');

          for (const dir of tryDirs) {
            const sr = dir === 'D' ? cell.r - i : cell.r;
            const sc = dir === 'A' ? cell.c - i : cell.c;
            const res = evaluatePlacement(gridMap, cand, sr, sc, dir);
            if (res && (!bestMove || res.score > bestMove.score)) {
              bestMove = { word: cand, ...res };
            }
          }
        }
      }
      // Early accept if we found a double-crossing compact match
      if (bestMove && bestMove.intersections >= 2) break;
    }

    if (!bestMove) return null;

    usedWords.add(bestMove.word);
    commitPlacement(gridMap, bestMove.word, bestMove.startR, bestMove.startC, bestMove.dir);
    placed.push({
      word: bestMove.word,
      r: bestMove.startR,
      c: bestMove.startC,
      dir: bestMove.dir,
    });
  }

  // Normalize coordinates so grid starts cleanly at (0, 0)
  let minR = Infinity;
  let maxR = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;
  for (const k of gridMap.keys()) {
    const [r, c] = k.split(',').map(Number);
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
  }

  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;

  // Sort in classic crossword reading order (top-to-bottom, left-to-right)
  const normalized = placed
    .map((p) => ({
      ...p,
      r: p.r - minR,
      c: p.c - minC,
    }))
    .sort((a, b) => a.r - b.r || a.c - b.c || (a.dir === 'A' ? -1 : 1));

  // Assign classic crossword start numbers (shared start square shares same number!)
  const startNumbers = new Map();
  let nextNum = 1;
  const words = normalized.map((p) => {
    const sk = cellKey(p.r, p.c);
    if (!startNumbers.has(sk)) {
      startNumbers.set(sk, nextNum);
      nextNum += 1;
    }
    const number = startNumbers.get(sk);
    const id = `${number}${p.dir}`;
    const cells = [];
    for (let i = 0; i < p.word.length; i += 1) {
      cells.push({
        r: p.dir === 'D' ? p.r + i : p.r,
        c: p.dir === 'A' ? p.c + i : p.c,
        idx: i,
        letter: p.word[i],
      });
    }
    return {
      id,
      number,
      dir: p.dir,
      r: p.r,
      c: p.c,
      word: p.word,
      length: p.word.length,
      cells,
    };
  });

  // Build cell lookup map for UI rendering & intersection propagation
  const cellMap = {};
  for (const w of words) {
    for (const cell of w.cells) {
      const k = cellKey(cell.r, cell.c);
      if (!cellMap[k]) {
        cellMap[k] = {
          r: cell.r,
          c: cell.c,
          letter: cell.letter,
          startNumber: cell.idx === 0 ? w.number : null,
          wordRefs: [],
        };
      }
      if (cell.idx === 0 && !cellMap[k].startNumber) {
        cellMap[k].startNumber = w.number;
      }
      cellMap[k].wordRefs.push({ wordId: w.id, idx: cell.idx });
    }
  }

  return {
    rows,
    cols,
    words,
    cellMap,
    maxTries: getCrosswordTryBudget(words),
  };
}

/**
 * Generate a connected, valid intersecting Crossword puzzle.
 */
export function generateCrosswordPuzzle({ wordCount = 4, minLen = 5, maxLen = 8 } = {}) {
  const clampedCount = Math.max(3, Math.min(5, wordCount));
  const lo = Math.max(5, Math.min(8, Math.min(minLen, maxLen)));
  const hi = Math.max(5, Math.min(8, Math.max(minLen, maxLen)));

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const layout = tryBuildLayout({ wordCount: clampedCount, minLen: lo, maxLen: hi });
    if (layout) return layout;
  }

  // Fallback with guaranteed generous length pool
  return tryBuildLayout({ wordCount: clampedCount, minLen: 5, maxLen: 8 });
}
