/* ============================================================================
   TOURIST TRAP — SAVE MIGRATION
   Brings a saved trip from an older engine version up to STATE_VERSION, or
   returns null when the save cannot be used.
     v1 → v2 (Phase 2): trade table, vouchers, auctions, chat, new stats and
                        the Live Auctions setting (Off, as in the lobby).
   ============================================================================ */

import { STATE_VERSION } from './createGame.js';
import { emptyStats } from './ledger.js';

const MIGRATIONS = {
  1: (g) => ({
    ...g,
    version: 2,
    settings: { liveAuctions: false, ...g.settings },
    trades: [],
    tradeMemory: [],
    vouchers: [],
    auction: null,
    chat: [],
    players: g.players.map((p) => ({ ...p, stats: { ...emptyStats(), ...p.stats } })),
  }),
};

export function migrateSave(saved) {
  if (!saved || typeof saved !== 'object' || !saved.board || !Array.isArray(saved.players)) return null;
  let g = saved;
  while (g.version < STATE_VERSION && MIGRATIONS[g.version]) g = MIGRATIONS[g.version](g);
  return g.version === STATE_VERSION ? g : null;
}
