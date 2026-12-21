import React, { useEffect, useState } from 'react';
import { PACE } from '../../config/pacing.js';

/**
 * Center-screen Dice Roll Overlay (works over both 3D and 2D boards).
 * Shows live tumbling dice while rolling, then holds the settled result +
 * optional Strategy Die face for a calm readable beat before gliding away.
 * Never blocks clicks (pointer-events-none).
 */
export function DiceRollOverlay({ state, isRollingAnim }) {
  const active = state.players[state.currentTurnIndex];
  const roll = state.lastDice;
  const rollSeq = roll?.seq || 0;

  const [visibleSeq, setVisibleSeq] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!rollSeq) return undefined;
    const showTimer = setTimeout(() => {
      setVisibleSeq(rollSeq);
      setLeaving(false);
    }, 0);
    const leaveTimer = setTimeout(() => {
      setLeaving(true);
    }, PACE.diceHoldMs);
    const hideTimer = setTimeout(() => {
      setVisibleSeq((cur) => (cur === rollSeq ? 0 : cur));
      setLeaving(false);
    }, PACE.diceHoldMs + 420);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(leaveTimer);
      clearTimeout(hideTimer);
    };
  }, [rollSeq]);

  const showTumble = isRollingAnim;
  const showResult = !isRollingAnim && roll && visibleSeq === rollSeq;

  if (!showTumble && !showResult) return null;

  const roller =
    (roll?.playerId ? state.players.find((p) => p.id === roll.playerId) : null) || active;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-[26%] z-30 flex justify-center px-4"
      aria-live="polite"
    >
      <div
        className={`flex flex-col items-center gap-2 transition-all duration-300 ${
          leaving ? 'opacity-0 -translate-y-3 scale-95' : 'opacity-100 translate-y-0 scale-100'
        }`}
      >
        {/* Tactile Large Dice Trio */}
        <div className="flex items-center gap-3 rounded-2xl border border-[#2A303B]/90 bg-[#0B0E14]/82 px-4 py-3 backdrop-blur-md shadow-2xl">
          {[showTumble ? '?' : roll.d1, showTumble ? '?' : roll.d2].map((val, idx) => (
            <div
              key={idx}
              className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center font-mono text-2xl font-bold shadow-inner ${
                showTumble
                  ? 'ff-dice-tumbling border-[#5EEAD4] bg-[#16202C] text-[#5EEAD4]'
                  : 'border-[#475569] bg-[#18202D] text-[#F8FAFC]'
              }`}
            >
              {val}
            </div>
          ))}

          {state.settings.strategyDie && (
            <div
              className={`min-w-14 h-14 px-3 rounded-2xl border-2 flex items-center justify-center font-mono text-sm font-bold shadow-inner ${
                showTumble
                  ? 'ff-dice-tumbling border-[#F43F5E] bg-[#2D1620] text-[#FDA4AF]'
                  : 'border-[#F43F5E]/70 bg-[#26141C] text-[#FDA4AF]'
              }`}
            >
              {showTumble ? '?' : roll.strategyFace?.short || '·'}
            </div>
          )}
        </div>

        {/* Crisp Result Pill */}
        <div className="rounded-full border border-[#2A303B] bg-[#0B0E14]/90 px-4 py-1.5 text-xs sm:text-sm font-medium text-[#F1F5F9] shadow-xl backdrop-blur-md">
          {roller && (
            <span className="font-semibold mr-1.5" style={{ color: roller.colorHex }}>
              {roller.name}
            </span>
          )}
          {showTumble ? (
            <span className="text-[#94A3B8]">rolling…</span>
          ) : (
            <>
              rolled {roll.d1} + {roll.d2}
              {roll.strategyFace?.steps ? ` + ${roll.strategyFace.steps}` : ''}
              {roll.rainReduced ? ' − 1' : ''} ={' '}
              <span className="font-mono font-bold text-[#5EEAD4]">{roll.total}</span>
              {roll.strategyFace?.id === 'drs' && (
                <span className="ml-1.5 text-[#5EEAD4] font-mono">DRS!</span>
              )}
              {roll.aquaplaned && (
                <span className="ml-1.5 text-[#38BDF8] font-semibold">Aquaplane!</span>
              )}
              {roll.isDoubles && !roll.aquaplaned && (
                <span className="ml-1.5 text-[#FDE68A] font-semibold">Doubles!</span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
