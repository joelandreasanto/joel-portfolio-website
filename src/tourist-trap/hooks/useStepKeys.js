/* ============================================================================
   TOURIST TRAP — STEP KEYS (Patch 4A)
   While a roll is walked by hand: Space, → or ↑ takes one step and Enter
   walks straight to the destination. Ignored while typing or while a button
   or form control has focus (so Space never presses two things at once).
   Listens in the capture phase so the 3D stroll keys stay out of the way.
   Patch 6: in a Globe view the arrow keys steer the camera instead
   ({ arrows: false }), and Space still steps.
   ============================================================================ */

import { useEffect, useRef } from 'react';

const STEP_KEYS = new Set([' ', 'Spacebar', 'ArrowRight', 'ArrowUp']);
const ARROWS = new Set(['ArrowRight', 'ArrowUp']);
const busy = (el) => Boolean(el?.closest?.('input, textarea, select, button, a, [contenteditable="true"], [role="dialog"]'));

/**
 * @param {boolean} enabled a hand-walked move is open for this device
 * @param {() => void} onStep one tile
 * @param {() => void} onAll the whole way
 * @param {{arrows?: boolean}} [options] arrows: false leaves → and ↑ to the camera
 */
export function useStepKeys(enabled, onStep, onAll, { arrows = true } = {}) {
  const handlers = useRef({ onStep, onAll, arrows });
  useEffect(() => {
    handlers.current = { onStep, onAll, arrows };
  });
  useEffect(() => {
    if (!enabled) return undefined;
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || busy(e.target) || busy(document.activeElement)) return;
      if (!handlers.current.arrows && ARROWS.has(e.key)) return;
      if (STEP_KEYS.has(e.key)) handlers.current.onStep();
      else if (e.key === 'Enter') handlers.current.onAll();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [enabled]);
}
