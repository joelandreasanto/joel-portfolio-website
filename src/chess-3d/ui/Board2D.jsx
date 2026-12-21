/* ============================================================================
   3D CHESS — REFINED PALACE MARBLE & BRASS 2D TACTICAL CHESSBOARD
   - Bespoke Staunton SVG pieces (crisp Bishop mitre cleft vs Queen spiked crown)
   - Dedicated mahogany & brass outer coordinate rails (never overlap pieces)
   - High-contrast veined ivory & royal slate checkerboard squares
   - Smooth legal move dots, crimson capture halos, amber last-move & Check pulse
   ============================================================================ */

import React, { useMemo } from 'react';
import { FILES, findKing } from '../engine/chessEngine.js';
import ChessPieceSvg from './ChessPieceSvg.jsx';

export default function Board2D({
  state,
  perspective = 'w',
  selectedSquare,
  legalMoves = [],
  onSquareClick,
  onToggleFlip,
}) {
  const rows = perspective === 'b' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = perspective === 'b' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const legalMap = useMemo(() => {
    const map = new Map();
    for (const mv of legalMoves) {
      map.set(`${mv.to.r},${mv.to.c}`, mv);
    }
    return map;
  }, [legalMoves]);

  const lastMove = state.history[state.history.length - 1] || null;
  const checkedKing =
    state.status === 'check' || state.status === 'checkmate'
      ? findKing(state.board, state.turn)
      : null;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#1c1816_0%,#0c0e14_75%)] p-3 sm:p-6">
      {onToggleFlip && (
        <button
          type="button"
          onClick={onToggleFlip}
          className="absolute right-4 top-4 z-10 rounded-lg border border-amber-400/30 bg-slate-950/90 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur transition hover:border-amber-400/70 hover:bg-slate-900"
        >
          ⇅ Flip Board ({perspective === 'w' ? 'White' : 'Black'} Bottom)
        </button>
      )}

      {/* Palace Walnut & Brass Inlaid Outer Frame */}
      <div className="relative w-full max-w-[min(78vh,660px)] rounded-2xl border-2 border-amber-500/45 bg-gradient-to-br from-[#2a1f18] via-[#1c1512] to-[#130f0d] p-3 shadow-[0_28px_80px_rgba(0,0,0,0.75)] sm:p-4">
        {/* Top File Coordinates */}
        <div className="mb-1.5 grid grid-cols-8 pl-5 pr-5 text-center font-serif text-[11px] font-bold uppercase tracking-widest text-amber-300/75">
          {cols.map((c) => (
            <span key={`top-${c}`}>{FILES[c]}</span>
          ))}
        </div>

        <div className="flex items-stretch">
          {/* Left Rank Coordinates */}
          <div className="mr-1.5 grid w-4 grid-rows-8 items-center text-center font-serif text-[11px] font-bold text-amber-300/75">
            {rows.map((r) => (
              <span key={`left-${r}`}>{8 - r}</span>
            ))}
          </div>

          {/* Inner Brass Bezel + 8×8 High-Contrast Marble Grid */}
          <div className="aspect-square flex-1 overflow-hidden rounded-lg border-2 border-amber-400/50 bg-[#10141d] shadow-inner">
            <div className="grid h-full w-full grid-cols-8 grid-rows-8">
              {rows.map((r) =>
                cols.map((c) => {
                  const isLight = (r + c) % 2 === 0;
                  const piece = state.board[r][c];
                  const isSelected = selectedSquare && selectedSquare.r === r && selectedSquare.c === c;
                  const legal = legalMap.get(`${r},${c}`);
                  const isLastFrom = lastMove && lastMove.from.r === r && lastMove.from.c === c;
                  const isLastTo = lastMove && lastMove.to.r === r && lastMove.to.c === c;
                  const isChecked = checkedKing && checkedKing.r === r && checkedKing.c === c;

                  let sqStyle = isLight
                    ? {
                        background:
                          'linear-gradient(135deg, #f3ece0 0%, #e7decb 52%, #efe7d8 100%)',
                      }
                    : {
                        background:
                          'linear-gradient(135deg, #323c4e 0%, #252d3c 55%, #2c3546 100%)',
                      };

                  if (isLastFrom || isLastTo) {
                    sqStyle = isLight
                      ? { background: 'linear-gradient(135deg, #f2dc9b 0%, #e5c66e 100%)' }
                      : { background: 'linear-gradient(135deg, #7c6835 0%, #635126 100%)' };
                  }
                  if (isSelected) {
                    sqStyle = { background: 'linear-gradient(135deg, #2dd4bf 0%, #14b8a6 100%)' };
                  }
                  if (isChecked) {
                    sqStyle = { background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)' };
                  }

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      style={sqStyle}
                      onClick={() => onSquareClick?.(r, c)}
                      aria-label={`${FILES[c]}${8 - r}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`}
                      className="relative flex select-none items-center justify-center border border-black/10 p-1 transition-[filter] hover:brightness-110 focus:outline-none sm:p-1.5"
                    >
                      {/* Legal non-capture target dot */}
                      {legal && !legal.captured && (
                        <span className="pointer-events-none h-3.5 w-3.5 rounded-full border border-teal-200/80 bg-teal-400/85 shadow-[0_0_12px_rgba(45,212,191,0.85)]" />
                      )}

                      {/* Legal capture target halo */}
                      {legal && legal.captured && (
                        <span className="pointer-events-none absolute inset-1 rounded-full border-[3.5px] border-rose-500/95 shadow-[0_0_14px_rgba(244,63,94,0.8)]" />
                      )}

                      {/* Crisp bespoke Staunton SVG chess statue */}
                      {piece && (
                        <span className="pointer-events-none relative z-10 h-[86%] w-[86%] transition-transform duration-150">
                          <ChessPieceSvg type={piece.type} color={piece.color} />
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Rank Coordinates */}
          <div className="ml-1.5 grid w-4 grid-rows-8 items-center text-center font-serif text-[11px] font-bold text-amber-300/75">
            {rows.map((r) => (
              <span key={`right-${r}`}>{8 - r}</span>
            ))}
          </div>
        </div>

        {/* Bottom File Coordinates */}
        <div className="mt-1.5 grid grid-cols-8 pl-5 pr-5 text-center font-serif text-[11px] font-bold uppercase tracking-widest text-amber-300/75">
          {cols.map((c) => (
            <span key={`bot-${c}`}>{FILES[c]}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
