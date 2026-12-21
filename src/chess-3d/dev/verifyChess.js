/* ============================================================================
   3D CHESS — AUTOMATED RULES & AI VERIFICATION SUITE
   Run: node src/chess-3d/dev/verifyChess.js
   ============================================================================ */

import {
  applyChessMove,
  createInitialChessState,
  getAllLegalMoves,
  parseSq,
} from '../engine/chessEngine.js';
import { chooseChessBotMove } from '../ai/chessBot.js';

function mv(state, fromStr, toStr, promotion) {
  return applyChessMove(state, { from: parseSq(fromStr), to: parseSq(toStr), promotion });
}

// 1. Opening move count must be exactly 20
let s = createInitialChessState();
if (getAllLegalMoves(s).length !== 20) {
  throw new Error(`Expected 20 opening moves, got ${getAllLegalMoves(s).length}`);
}

// 2. Scholar's Mate checkmate detection
s = mv(s, 'e2', 'e4');
s = mv(s, 'e7', 'e5');
s = mv(s, 'd1', 'h5');
s = mv(s, 'b8', 'c6');
s = mv(s, 'f1', 'c4');
s = mv(s, 'g8', 'f6');
s = mv(s, 'h5', 'f7');
if (s.status !== 'checkmate' || s.winner !== 'w') {
  throw new Error(`Scholar's Mate failed: status=${s.status}, winner=${s.winner}`);
}

// 3. Castling & En Passant test
let s2 = createInitialChessState();
s2 = mv(s2, 'e2', 'e4');
s2 = mv(s2, 'a7', 'a6');
s2 = mv(s2, 'g1', 'f3');
s2 = mv(s2, 'a6', 'a5');
s2 = mv(s2, 'f1', 'e2');
s2 = mv(s2, 'b7', 'b6');
s2 = mv(s2, 'e1', 'g1'); // White kingside castle!
if (s2.board[7][6]?.type !== 'k' || s2.board[7][5]?.type !== 'r') {
  throw new Error('White kingside castling failed!');
}
s2 = mv(s2, 'd7', 'd5');
s2 = mv(s2, 'e4', 'e5');
s2 = mv(s2, 'f7', 'f5');
s2 = mv(s2, 'e5', 'f6'); // En passant capture!
if (s2.board[3][5] !== null || s2.board[2][5]?.type !== 'p') {
  throw new Error('En passant capture failed!');
}

// 4. Bot-vs-Bot 40-ply match sanity
let botGame = createInitialChessState();
for (let ply = 0; ply < 40; ply += 1) {
  if (botGame.status !== 'playing' && botGame.status !== 'check') break;
  const move = chooseChessBotMove(botGame, 'club');
  if (!move) throw new Error(`Bot stalled at ply ${ply}`);
  const prevSeq = botGame.seq;
  botGame = applyChessMove(botGame, move);
  if (botGame.seq !== prevSeq + 1) throw new Error(`Bot produced illegal move at ply ${ply}`);
}

console.log(`3D Chess verification OK: opening(20), Scholar's Mate, castling, en passant, and ${botGame.history.length}-ply AI match passed.`);
