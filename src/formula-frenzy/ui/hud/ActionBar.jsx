import React, { useEffect } from 'react';
import { PIT_REPAIR_BAIL } from '../../config/rules.js';
import { WEATHER_META } from '../../config/theme.js';
import { breakdownBills } from '../../engine/banking.js';
import { BANKNOTE_STYLES } from '../../config/theme.js';

export function ActionBar({ state, dispatch, isRollingAnim, isMovingAnim, localPlayerId = null }) {
  const active = state.players[state.currentTurnIndex];
  const isHumanTurn =
    Boolean(active) &&
    !active.isBot &&
    state.phase === 'playing' &&
    (!localPlayerId || active.id === localPlayerId);

  const walkingHere = Boolean(state.walk && state.walk.playerId === active?.id && isHumanTurn);
  const busy = isRollingAnim || isMovingAnim || state.pending.length > 0;

  // ArrowRight or Space steps forward one section during manual walking!
  useEffect(() => {
    if (!walkingHere || busy) return undefined;
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.code === 'ArrowRight' || e.code === 'Space') {
        e.preventDefault();
        dispatch({ type: 'STEP_FORWARD' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [walkingHere, busy, dispatch]);

  if (!active) return null;

  const weatherInfo = WEATHER_META[state.weather.stage] || WEATHER_META.clear;
  const dice = state.lastDice;
  const bills = breakdownBills(active.cash);

  return (
    <div className="rounded-2xl border border-[#242B37] bg-[#121620] p-4 space-y-3.5">
      {/* Turn & Weather Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: active.colorHex }} />
          <span className="text-sm font-semibold text-[#F8FAFC]">
            {active.name}&apos;s Turn
          </span>
          {active.isBot && (
            <span className="text-[11px] text-[#94A3B8] font-mono">(AI thinking…)</span>
          )}
        </div>

        {state.settings.weather && (
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-mono"
            style={{ backgroundColor: weatherInfo.badgeBg, color: weatherInfo.color }}
          >
            {weatherInfo.label}
            {state.weather.stage !== 'clear' && typeof state.weather.turnsRemaining === 'number'
              ? ` · ${state.weather.turnsRemaining}t`
              : ''}
          </span>
        )}
      </div>

      {/* Tactile Dice Tray */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#212835] bg-[#0B0F17] p-3">
        <div className="flex items-center gap-2.5">
          {[dice?.d1 ?? '·', dice?.d2 ?? '·'].map((val, idx) => (
            <div
              key={idx}
              className={`w-11 h-11 rounded-xl border border-[#334155] bg-[#171E2B] flex items-center justify-center font-mono text-lg font-bold text-[#F8FAFC] shadow-inner ${
                isRollingAnim ? 'ff-dice-tumbling border-[#5EEAD4]' : ''
              }`}
            >
              {isRollingAnim ? '?' : val}
            </div>
          ))}

          {state.settings.strategyDie && (
            <div
              className={`min-w-11 h-11 px-2 rounded-xl border flex items-center justify-center font-mono text-xs font-bold shadow-inner ${
                isRollingAnim
                  ? 'ff-dice-tumbling border-[#F43F5E] bg-[#2B1721] text-[#FDA4AF]'
                  : 'border-[#F43F5E]/50 bg-[#23141C] text-[#FDA4AF]'
              }`}
              title="Strategy / DRS Die"
            >
              {isRollingAnim ? '?' : dice?.strategyFace?.short ?? 'DRS'}
            </div>
          )}

          {dice && !isRollingAnim && (
            <div className="text-xs text-[#CBD5E1] pl-1">
              <div className="font-mono font-semibold text-[#F8FAFC]">
                Move: {dice.total} {dice.total === 1 ? 'section' : 'sections'}
              </div>
              <div className="text-[10px] text-[#94A3B8]">
                {dice.aquaplaned
                  ? 'Aquaplaned in Rain!'
                  : dice.isDoubles
                    ? 'Doubles — roll again!'
                    : dice.rainReduced
                      ? 'Rain grip (-1 section)'
                      : dice.strategyFace?.id !== 'blank' && dice.strategyFace
                        ? dice.strategyFace.desc
                        : 'Clean run'}
              </div>
            </div>
          )}
        </div>

        {/* Primary Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {walkingHere && !busy && (
            <>
              <button
                type="button"
                onClick={() => dispatch({ type: 'STEP_FORWARD' })}
                className="rounded-xl bg-[#5EEAD4] hover:bg-[#2DD4BF] px-4 py-2.5 text-xs font-semibold text-[#0B0E14] shadow-md transition cursor-pointer"
              >
                Step Forward ({state.walk.remaining.length} left) →
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'FINISH_WALK' })}
                className="rounded-xl border border-[#334155] bg-[#18202D] hover:border-[#5EEAD4]/50 px-3.5 py-2.5 text-xs text-[#CBD5E1] transition cursor-pointer"
              >
                Drive All
              </button>
            </>
          )}

          {!walkingHere && isHumanTurn && state.turnPhase === 'skipped' && !busy && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'END_TURN' })}
              className="rounded-xl bg-[#F43F5E] hover:bg-[#FB7185] px-4 py-2 text-xs font-semibold text-white transition cursor-pointer"
            >
              Serve Skip Penalty →
            </button>
          )}

          {!walkingHere && isHumanTurn && state.turnPhase === 'preRoll' && !busy && (
            <>
              {active.inPit && active.appealCards > 0 && (
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'USE_APPEAL_CARD' })}
                  className="rounded-xl border border-[#5EEAD4]/60 bg-[#5EEAD4]/15 px-3 py-2 text-xs font-semibold text-[#5EEAD4] hover:bg-[#5EEAD4]/25 cursor-pointer"
                >
                  Use Appeal Pass
                </button>
              )}
              {active.inPit && active.cash >= PIT_REPAIR_BAIL && (
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'PAY_PIT_BAIL' })}
                  className="rounded-xl border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-3 py-2 text-xs font-semibold text-[#FBBF24] hover:bg-[#F59E0B]/25 cursor-pointer"
                >
                  Pay ${PIT_REPAIR_BAIL} Pit Release
                </button>
              )}
              <button
                type="button"
                onClick={() => dispatch({ type: 'ROLL_DICE' })}
                className="rounded-xl bg-[#F43F5E] hover:bg-[#FB7185] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#F43F5E]/25 transition cursor-pointer"
              >
                {active.inPit ? 'Roll for Doubles' : 'Roll Dice'}
              </button>
            </>
          )}

          {!walkingHere && isHumanTurn && state.turnPhase === 'rolled' && !busy && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'END_TURN' })}
              className="rounded-xl bg-[#5EEAD4] hover:bg-[#2DD4BF] px-5 py-2.5 text-xs font-semibold text-[#0B0E14] transition cursor-pointer"
            >
              End Turn →
            </button>
          )}
        </div>
      </div>

      {/* Physical Banknotes Strip for Local / Current Driver */}
      {(!active.isBot && (!localPlayerId || active.id === localPlayerId)) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] mr-1">
            Wallet Bills:
          </span>
          {bills.length === 0 ? (
            <span className="text-[10px] font-mono text-[#F43F5E]">Empty</span>
          ) : (
            bills.map(({ denom, count }) => {
              const st = BANKNOTE_STYLES[denom];
              return (
                <span
                  key={denom}
                  className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px]"
                  style={{ backgroundColor: st.bg, borderColor: st.border, color: st.text }}
                >
                  ${denom} ×{count}
                </span>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
