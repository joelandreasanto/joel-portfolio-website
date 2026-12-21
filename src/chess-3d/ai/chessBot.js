/* ============================================================================
   3D CHESS — ALPHA-BETA MINIMAX AI OPPONENT
   Three clean skill levels: 'casual' (depth 1 + slight variety),
   'club' (depth 2 alpha-beta), 'grandmaster' (depth 3 alpha-beta + ordering).
   ============================================================================ */

import { applyChessMove, getAllLegalMoves } from '../engine/chessEngine.js';

const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// Positional tables from White's perspective (flipped vertically for Black)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 22, 22, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

function evaluateBoard(state) {
  if (state.status === 'checkmate') {
    return state.winner === 'w' ? 99999 : -99999;
  }
  if (state.status === 'stalemate' || state.status === 'draw') return 0;

  let score = 0;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = state.board[r][c];
      if (!p) continue;
      const pr = p.color === 'w' ? r : 7 - r;
      let val = VALUES[p.type];
      if (p.type === 'p') val += PAWN_PST[pr][c];
      else if (p.type === 'n') val += KNIGHT_PST[pr][c];
      else if (p.type === 'b') val += BISHOP_PST[pr][c];
      else if (p.type === 'q' || p.type === 'r') {
        val += (3.5 - Math.abs(3.5 - c)) * 2;
      }
      score += p.color === 'w' ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves) {
  return [...moves].sort((a, b) => {
    const sa = (a.captured ? VALUES[a.captured.type] * 10 : 0) + (a.promotion ? 800 : 0);
    const sb = (b.captured ? VALUES[b.captured.type] * 10 : 0) + (b.promotion ? 800 : 0);
    return sb - sa;
  });
}

function minimax(state, depth, alpha, beta, maximizing) {
  if (depth === 0 || (state.status !== 'playing' && state.status !== 'check')) {
    return evaluateBoard(state);
  }
  const moves = orderMoves(getAllLegalMoves(state));
  if (moves.length === 0) return evaluateBoard(state);

  if (maximizing) {
    let best = -Infinity;
    for (const mv of moves) {
      const child = applyChessMove(state, mv);
      const val = minimax(child, depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const mv of moves) {
    const child = applyChessMove(state, mv);
    const val = minimax(child, depth - 1, alpha, beta, true);
    if (val < best) best = val;
    if (val < beta) beta = val;
    if (beta <= alpha) break;
  }
  return best;
}

export function chooseChessBotMove(state, difficulty = 'club') {
  const moves = orderMoves(getAllLegalMoves(state));
  if (!moves.length) return null;

  const depth = difficulty === 'grandmaster' ? 3 : difficulty === 'club' ? 2 : 1;
  const maximizing = state.turn === 'w';

  const scored = moves.map((mv) => {
    const next = applyChessMove(state, mv);
    const score = minimax(next, depth - 1, -Infinity, Infinity, !maximizing);
    // Tiny jitter on casual/club so openings feel natural and varied
    const jitter = difficulty === 'casual' ? (Math.random() - 0.5) * 85 : difficulty === 'club' ? (Math.random() - 0.5) * 14 : 0;
    return { mv, score: score + jitter };
  });

  scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));
  return scored[0].mv;
}
