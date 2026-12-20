/* ============================================================================
   TOURIST TRAP — TURN DOCK (Patch 4A)
   The turn's next move, right on the board so it is never folded away in
   the side panel: Roll, Step / Walk to the destination while a roll is
   walked by hand, and an explicit End Turn. The turn never ends by itself:
   after a fee or a passed purchase it stays open for upgrades, mortgages,
   trades or a look around until End Turn.
   ============================================================================ */

import { motionPath } from '../../engine/movement.js';
import { tileAt } from '../../engine/selectors.js';

const BASE =
  'pointer-events-auto inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold shadow-[0_10px_30px_-10px_rgba(0,0,0,0.85)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80';
const PRIMARY = `${BASE} bg-[#5EEAD4] text-[#0B0D11] hover:bg-[#7FF0DF]`;
const SECONDARY = `${BASE} border border-[#2A303B] bg-[#14181E]/95 text-[#E2E8F0] hover:border-[#5EEAD4]/60`;

/**
 * @param {object} props
 * @param {object} props.game
 * @param {object|null} props.player the traveler on this device whose turn it is (null hides the dock)
 * @param {(action:object)=>void} props.dispatch
 */
export default function TurnDock({ game, player, dispatch }) {
  if (!player || game.status !== 'playing' || game.pending.length) return null;
  const by = player.id;
  const phase = game.turn.phase;
  let content = null;
  if (phase === 'preRoll' && !player.inJail) {
    content = (
      <button type="button" className={PRIMARY} onClick={() => dispatch({ type: 'ROLL', by })}>
        🎲 {game.turn.rolls === 0 ? 'Roll' : 'Roll again'}
      </button>
    );
  } else if (phase === 'moving') {
    const path = motionPath(game);
    const dest = path.length ? tileAt(game, path[path.length - 1]) : null;
    content = (
      <>
        <button type="button" className={PRIMARY} onClick={() => dispatch({ type: 'STEP', by })} title="Space or → also steps">
          Step ▶ <span className="font-mono text-[11px] font-semibold opacity-70">{path.length} left</span>
        </button>
        {dest && path.length > 1 && (
          <button type="button" className={SECONDARY} onClick={() => dispatch({ type: 'STEP', by, all: true })} title="Enter also walks all the way">
            Walk to {dest.kind === 'airport' ? dest.code : dest.short}
          </button>
        )}
      </>
    );
  } else if (phase === 'postRoll') {
    content = (
      <button type="button" className={PRIMARY} onClick={() => dispatch({ type: 'END_TURN', by })} title="Hand the dice to the next traveler">
        End Turn ⏭
      </button>
    );
  }
  if (!content) return null;
  return <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center gap-2 px-2">{content}</div>;
}
