/* ============================================================================
   TOURIST TRAP — END OF TRIP (side panel)
   Compact winner banner and final standings, with the way back into the
   full Trip Receipt (awards and the net-worth chart).
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import TokenBadge from '../board/TokenPiece.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

export default function GameOverPanel({ game, onNewTrip, onOpenReceipt }) {
  const standings = game.finalStandings || [];
  const winner = game.players.find((p) => p.id === game.winner);
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E8B75A]/50 bg-gradient-to-br from-[#2B2210] to-[#14171D] p-4 text-center">
        <MicroLabel tone="accent">Trip complete · round {game.turn.round}</MicroLabel>
        {winner && (
          <div className="mt-2 flex flex-col items-center gap-1">
            <TokenBadge token={winner.token} color={playerColorHex(winner.color)} size={40} active />
            <p className="text-xl font-bold text-[#F1F5F9]">{winner.name} wins!</p>
            <p className="text-xs text-[#E8B75A]">{game.endReason === 'ended' ? 'Highest net worth when the trip ended' : 'Last traveler standing'}</p>
          </div>
        )}
      </div>
      <ol className="space-y-1">
        {standings.map((s) => {
          const p = game.players.find((pl) => pl.id === s.id);
          return (
            <li key={s.id} className="flex items-center gap-2 rounded-lg border border-[#2A303B] bg-[#14171D] px-3 py-1.5 text-sm">
              <span className="w-5 font-mono text-[#64748B]">{s.place}.</span>
              <span className="flex-1 font-medium" style={{ color: playerColorHex(p.color) }}>
                {s.name}
              </span>
              <span className="font-mono text-[#CBD5E1]">{s.bankrupt ? `bankrupt R${s.round}` : money(s.worth)}</span>
            </li>
          );
        })}
      </ol>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="gold" onClick={onOpenReceipt}>
          🧾 Trip Receipt
        </Button>
        <Button variant="primary" onClick={onNewTrip}>
          Plan a new trip
        </Button>
      </div>
    </div>
  );
}
