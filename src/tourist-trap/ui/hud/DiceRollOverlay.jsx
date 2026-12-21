/* ============================================================================
   TOURIST TRAP — DICE ROLL OVERLAY (Patch 4A)
   Patch 4C: slower and calmer, the dice settle before any piece moves.
   A tumble over the board (2D and 3D alike) after every roll: the
   dice rattle in, bounce to rest on the result, show the total (and
   "Doubles!") for a beat and slip away. Never blocks a click.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { PACE } from '../../config/pacing.js';
import { playerColorHex } from '../../config/theme.js';
import DiceTray from './DiceTray.jsx';

const HOLD_MS = PACE.diceHoldMs;
const EXIT_MS = PACE.diceExitMs;

/**
 * @param {object} props
 * @param {object|null} props.roll game.lastRoll
 * @param {boolean} props.flightDie the Brass Flight Die is in play
 * @param {object[]} props.players
 */
export default function DiceRollOverlay({ roll, flightDie, players }) {
  // A roll already on the table when the screen opened is not replayed.
  const [seen, setSeen] = useState(roll?.seq ?? 0);
  const [shown, setShown] = useState(null); // { roll, leaving }
  if (roll && roll.seq > seen) {
    setSeen(roll.seq);
    setShown({ roll, leaving: false });
  }

  const seq = shown?.roll.seq ?? 0;
  useEffect(() => {
    if (!seq) return undefined;
    const leave = setTimeout(() => setShown((s) => (s && s.roll.seq === seq ? { ...s, leaving: true } : s)), HOLD_MS);
    const gone = setTimeout(() => setShown((s) => (s && s.roll.seq === seq ? null : s)), HOLD_MS + EXIT_MS);
    return () => {
      clearTimeout(leave);
      clearTimeout(gone);
    };
  }, [seq]);

  if (!shown) return null;
  const r = shown.roll;
  const player = players.find((p) => p.id === r.playerId);
  const extra = r.face && r.face.steps ? ` + ${r.face.steps}` : '';
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[28%] z-20 flex justify-center" aria-live="polite">
      <div key={r.seq} className={`flex flex-col items-center gap-1 ${shown.leaving ? 'tt-dice-exit' : ''}`}>
        <div className="tt-dice-throw rounded-2xl bg-[#0B0D11]/55 px-3 py-1 backdrop-blur-[2px]">
          <DiceTray roll={r} flightDie={flightDie} size={52} />
        </div>
        <span className="rounded-full bg-[#0B0D11]/85 px-3 py-1 text-sm font-semibold text-[#F1F5F9] shadow-lg">
          {player && (
            <span className="mr-1" style={{ color: playerColorHex(player.color) }}>
              {player.name}
            </span>
          )}
          rolled {r.dice.join(' + ')}
          {extra} = <span className="font-mono text-[#5EEAD4]">{r.total + (r.face?.steps || 0)}</span>
          {r.face && (r.face.id === 'flight' || r.face.id === 'taxi') && <span className="ml-1">{r.face.label}</span>}
          {r.doubles && <span className="ml-1.5 text-[#FDE68A]">Doubles!</span>}
        </span>
      </div>
    </div>
  );
}
