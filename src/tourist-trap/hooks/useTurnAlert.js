/* ============================================================================
   TOURIST TRAP — "YOUR TURN" TAB ALERT
   When this device has to act (its turn, a payment, a choice) while the tab
   is in the background, the tab title gets a "● Your turn" marker; it goes
   away as soon as the tab is looked at again. Handy for online rooms and
   for slow bots.
   ============================================================================ */

import { useEffect } from 'react';

export function useTurnAlert(active, label = 'Your turn') {
  useEffect(() => {
    if (!active) return undefined;
    let original = null;
    const mark = () => {
      if (original !== null) return;
      original = document.title;
      document.title = `● ${label} · ${original}`;
    };
    const clear = () => {
      if (original === null) return;
      document.title = original;
      original = null;
    };
    const onVisibility = () => (document.visibilityState === 'hidden' ? mark() : clear());
    if (document.visibilityState === 'hidden') mark();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      clear();
    };
  }, [active, label]);
}
