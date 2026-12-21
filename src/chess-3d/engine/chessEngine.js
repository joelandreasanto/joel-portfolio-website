/* ============================================================================
   3D CHESS — COMPLETE FIDE RULES ENGINE (PURE JS, ZERO REACT)
   Board representation: 8x8 array (`row 0` = rank 8 / Black back rank,
   `row 7` = rank 1 / White back rank; `col 0..7` = files a..h).
   Pieces: { id, color: 'w'|'b', type: 'p'|'n'|'b'|'r'|'q'|'k' }
   Stable `id` per piece lets the 3D scene animate each exact statue smoothly!
   ============================================================================ */

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function sqName(r, c) {
  return `${FILES[c]}${8 - r}`;
}

export function parseSq(name) {
  const c = FILES.indexOf(name[0]);
  const r = 8 - Number(name[1]);
  return { r, c };
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createInitialChessState() {
  const backRank = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let c = 0; c < 8; c += 1) {
    board[0][c] = { id: `b-${backRank[c]}-${c}`, color: 'b', type: backRank[c] };
    board[1][c] = { id: `b-p-${c}`, color: 'b', type: 'p' };
    board[6][c] = { id: `w-p-${c}`, color: 'w', type: 'p' };
    board[7][c] = { id: `w-${backRank[c]}-${c}`, color: 'w', type: backRank[c] };
  }

  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null, // { r, c } target square if a pawn just double-stepped
    halfMoveClock: 0,
    fullMoveNumber: 1,
    history: [], // { from, to, piece, captured, promotion, castling, enPassant, san, seq }
    captured: { w: [], b: [] }, // pieces captured BY w / BY b
    status: 'playing', // 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw'
    winner: null, // 'w' | 'b' | null
    drawReason: null,
    positionCounts: {},
    seq: 0,
  };
}

function boardSignature(board, turn, castling, enPassant) {
  let s = '';
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      s += p ? (p.color === 'w' ? p.type.toUpperCase() : p.type) : '.';
    }
  }
  const cast = `${castling.wK ? 'K' : ''}${castling.wQ ? 'Q' : ''}${castling.bK ? 'k' : ''}${castling.bQ ? 'q' : ''}`;
  const ep = enPassant ? `${enPassant.r}${enPassant.c}` : '-';
  return `${s}|${turn}|${cast}|${ep}`;
}

export function findKing(board, color) {
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { r, c };
    }
  }
  return null;
}

export function isSquareAttacked(board, targetR, targetC, byColor) {
  // 1. Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1; // attacker sits one rank behind target
  for (const dc of [-1, 1]) {
    const pr = targetR + pawnDir;
    const pc = targetC + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  // 2. Knight attacks
  const knightSteps = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightSteps) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // 3. King adjacency
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetR + dr;
      const kc = targetC + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // 4. Orthogonal sliders (Rook / Queen)
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // 5. Diagonal sliders (Bishop / Queen)
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isInCheck(board, color) {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.r, king.c, color === 'w' ? 'b' : 'w');
}

function generatePseudoMovesForSquare(state, r, c) {
  const { board, castling, enPassant } = state;
  const piece = board[r][c];
  if (!piece) return [];

  const moves = [];
  const enemy = piece.color === 'w' ? 'b' : 'w';

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const promoRow = piece.color === 'w' ? 0 : 7;

    const r1 = r + dir;
    if (inBounds(r1, c) && !board[r1][c]) {
      if (r1 === promoRow) {
        for (const promo of ['q', 'r', 'b', 'n']) {
          moves.push({ from: { r, c }, to: { r: r1, c }, promotion: promo });
        }
      } else {
        moves.push({ from: { r, c }, to: { r: r1, c } });
        const r2 = r + dir * 2;
        if (r === startRow && !board[r2][c]) {
          moves.push({ from: { r, c }, to: { r: r2, c }, doublePush: true });
        }
      }
    }

    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (!inBounds(r1, nc)) continue;
      const target = board[r1][nc];
      if (target && target.color === enemy) {
        if (r1 === promoRow) {
          for (const promo of ['q', 'r', 'b', 'n']) {
            moves.push({ from: { r, c }, to: { r: r1, c: nc }, captured: target, promotion: promo });
          }
        } else {
          moves.push({ from: { r, c }, to: { r: r1, c: nc }, captured: target });
        }
      } else if (enPassant && enPassant.r === r1 && enPassant.c === nc) {
        const epVictim = board[r][nc];
        if (epVictim && epVictim.color === enemy && epVictim.type === 'p') {
          moves.push({
            from: { r, c },
            to: { r: r1, c: nc },
            captured: epVictim,
            enPassantCapture: { r, c: nc },
          });
        }
      }
    }
    return moves;
  }

  if (piece.type === 'n') {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target.color === enemy) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target || null });
      }
    }
    return moves;
  }

  if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
    const dirs = [];
    if (piece.type !== 'r') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    if (piece.type !== 'b') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc } });
        } else {
          if (target.color === enemy) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
    return moves;
  }

  if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === enemy) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target || null });
        }
      }
    }

    // Castling (only if not currently in check & transit squares unattacked)
    const homeRow = piece.color === 'w' ? 7 : 0;
    if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, enemy)) {
      const canK = piece.color === 'w' ? castling.wK : castling.bK;
      const canQ = piece.color === 'w' ? castling.wQ : castling.bQ;

      if (
        canK &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        board[homeRow][7]?.type === 'r' &&
        board[homeRow][7]?.color === piece.color &&
        !isSquareAttacked(board, homeRow, 5, enemy) &&
        !isSquareAttacked(board, homeRow, 6, enemy)
      ) {
        moves.push({ from: { r, c }, to: { r: homeRow, c: 6 }, castling: 'K' });
      }
      if (
        canQ &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        board[homeRow][0]?.type === 'r' &&
        board[homeRow][0]?.color === piece.color &&
        !isSquareAttacked(board, homeRow, 3, enemy) &&
        !isSquareAttacked(board, homeRow, 2, enemy)
      ) {
        moves.push({ from: { r, c }, to: { r: homeRow, c: 2 }, castling: 'Q' });
      }
    }
  }

  return moves;
}

function applyRawBoardMove(board, move) {
  const next = cloneBoard(board);
  const piece = next[move.from.r][move.from.c];
  next[move.from.r][move.from.c] = null;

  if (move.enPassantCapture) {
    next[move.enPassantCapture.r][move.enPassantCapture.c] = null;
  }

  const placed = move.promotion ? { ...piece, type: move.promotion } : piece;
  next[move.to.r][move.to.c] = placed;

  if (move.castling === 'K') {
    const row = move.from.r;
    next[row][5] = next[row][7];
    next[row][7] = null;
  } else if (move.castling === 'Q') {
    const row = move.from.r;
    next[row][3] = next[row][0];
    next[row][0] = null;
  }

  return next;
}

export function getLegalMovesForSquare(state, r, c) {
  const piece = state.board[r]?.[c];
  if (!piece || piece.color !== state.turn) return [];
  const pseudo = generatePseudoMovesForSquare(state, r, c);
  return pseudo.filter((mv) => {
    const after = applyRawBoardMove(state.board, mv);
    return !isInCheck(after, piece.color);
  });
}

export function getAllLegalMoves(state) {
  const all = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = state.board[r][c];
      if (p && p.color === state.turn) {
        all.push(...getLegalMovesForSquare(state, r, c));
      }
    }
  }
  return all;
}

function isInsufficientMaterial(board) {
  const minors = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p || p.type === 'k') continue;
      if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
      minors.push({ ...p, sqColor: (r + c) % 2 });
    }
  }
  if (minors.length <= 1) return true;
  if (minors.length === 2 && minors[0].type === 'b' && minors[1].type === 'b') {
    return minors[0].sqColor === minors[1].sqColor;
  }
  return false;
}

function formatSan(state, move, piece, afterBoard, nextStatus) {
  if (move.castling === 'K') return nextStatus === 'checkmate' ? 'O-O#' : nextStatus === 'check' ? 'O-O+' : 'O-O';
  if (move.castling === 'Q') return nextStatus === 'checkmate' ? 'O-O-O#' : nextStatus === 'check' ? 'O-O-O+' : 'O-O-O';

  let out = '';
  if (piece.type !== 'p') {
    out += piece.type.toUpperCase();
    // Minimal disambiguation if another piece of same type can reach move.to
    const peers = getAllLegalMoves(state).filter(
      (m) =>
        m.to.r === move.to.r &&
        m.to.c === move.to.c &&
        (m.from.r !== move.from.r || m.from.c !== move.from.c) &&
        state.board[m.from.r][m.from.c]?.type === piece.type
    );
    if (peers.length > 0) {
      const sameFile = peers.some((m) => m.from.c === move.from.c);
      out += sameFile ? String(8 - move.from.r) : FILES[move.from.c];
    }
  } else if (move.captured) {
    out += FILES[move.from.c];
  }

  if (move.captured) out += 'x';
  out += sqName(move.to.r, move.to.c);
  if (move.promotion) out += `=${move.promotion.toUpperCase()}`;
  if (nextStatus === 'checkmate') out += '#';
  else if (nextStatus === 'check') out += '+';
  return out;
}

/**
 * Apply a validated move `{ from: {r,c}, to: {r,c}, promotion? }` and return the next immutable state.
 */
export function applyChessMove(state, moveInput) {
  if (state.status !== 'playing' && state.status !== 'check') return state;

  const legal = getLegalMovesForSquare(state, moveInput.from.r, moveInput.from.c);
  const chosen = legal.find(
    (m) =>
      m.to.r === moveInput.to.r &&
      m.to.c === moveInput.to.c &&
      (m.promotion ? m.promotion === (moveInput.promotion || 'q') : true)
  );
  if (!chosen) return state;

  const piece = state.board[chosen.from.r][chosen.from.c];
  const nextBoard = applyRawBoardMove(state.board, chosen);
  const nextTurn = state.turn === 'w' ? 'b' : 'w';

  // Update castling rights
  const castling = { ...state.castling };
  if (piece.type === 'k') {
    if (piece.color === 'w') { castling.wK = false; castling.wQ = false; }
    else { castling.bK = false; castling.bQ = false; }
  }
  if (piece.type === 'r') {
    if (chosen.from.r === 7 && chosen.from.c === 7) castling.wK = false;
    if (chosen.from.r === 7 && chosen.from.c === 0) castling.wQ = false;
    if (chosen.from.r === 0 && chosen.from.c === 7) castling.bK = false;
    if (chosen.from.r === 0 && chosen.from.c === 0) castling.bQ = false;
  }
  if (chosen.captured?.type === 'r') {
    if (chosen.to.r === 7 && chosen.to.c === 7) castling.wK = false;
    if (chosen.to.r === 7 && chosen.to.c === 0) castling.wQ = false;
    if (chosen.to.r === 0 && chosen.to.c === 7) castling.bK = false;
    if (chosen.to.r === 0 && chosen.to.c === 0) castling.bQ = false;
  }

  const enPassant = chosen.doublePush
    ? { r: (chosen.from.r + chosen.to.r) / 2, c: chosen.from.c }
    : null;

  const halfMoveClock = piece.type === 'p' || chosen.captured ? 0 : state.halfMoveClock + 1;
  const fullMoveNumber = state.turn === 'b' ? state.fullMoveNumber + 1 : state.fullMoveNumber;

  const captured = {
    w: [...state.captured.w],
    b: [...state.captured.b],
  };
  if (chosen.captured) {
    captured[piece.color].push({ ...chosen.captured });
  }

  const sig = boardSignature(nextBoard, nextTurn, castling, enPassant);
  const positionCounts = {
    ...state.positionCounts,
    [sig]: (state.positionCounts[sig] || 0) + 1,
  };

  const probeState = {
    ...state,
    board: nextBoard,
    turn: nextTurn,
    castling,
    enPassant,
  };

  const oppInCheck = isInCheck(nextBoard, nextTurn);
  const oppMoves = getAllLegalMoves(probeState);

  let status = oppInCheck ? 'check' : 'playing';
  let winner = null;
  let drawReason = null;

  if (oppMoves.length === 0) {
    if (oppInCheck) {
      status = 'checkmate';
      winner = state.turn;
    } else {
      status = 'stalemate';
      drawReason = 'Stalemate';
    }
  } else if (halfMoveClock >= 100) {
    status = 'draw';
    drawReason = '50-move rule';
  } else if (positionCounts[sig] >= 3) {
    status = 'draw';
    drawReason = 'Threefold repetition';
  } else if (isInsufficientMaterial(nextBoard)) {
    status = 'draw';
    drawReason = 'Insufficient material';
  }

  const san = formatSan(state, chosen, piece, nextBoard, status);
  const nextSeq = state.seq + 1;

  const record = {
    seq: nextSeq,
    from: chosen.from,
    to: chosen.to,
    piece: { ...piece },
    captured: chosen.captured ? { ...chosen.captured } : null,
    capturedAt: chosen.enPassantCapture || (chosen.captured ? chosen.to : null),
    promotion: chosen.promotion || null,
    castling: chosen.castling || null,
    san,
  };

  return {
    ...state,
    board: nextBoard,
    turn: nextTurn,
    castling,
    enPassant,
    halfMoveClock,
    fullMoveNumber,
    captured,
    positionCounts,
    status,
    winner,
    drawReason,
    seq: nextSeq,
    history: [...state.history, record],
  };
}

export function getMaterialAdvantage(board) {
  let w = 0;
  let b = 0;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p) continue;
      if (p.color === 'w') w += PIECE_VALUES[p.type];
      else b += PIECE_VALUES[p.type];
    }
  }
  return w - b;
}
