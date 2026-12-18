/* ============================================================================
   TOURIST TRAP — PLAYER PASSPORT (Section 4)
   Tab 1 · Visa Stamps for every owned attraction.
   Tab 2 · Customs & Criminal Record: Red Flags, Legal Fixer, Immunity.
   ============================================================================ */

import { useState } from 'react';
import { BORDER_PASS_ROLL, BORDER_PASS_ROLL_FLAGGED, LEGAL_FIXER_FEE, RED_FLAG_SURCHARGE } from '../../config/rules.js';
import { playerColorHex } from '../../config/theme.js';
import { visaStamps } from '../../engine/passport.js';
import { bailAmount, cashOfPlayer, keepCount } from '../../engine/selectors.js';
import TokenBadge from '../board/TokenPiece.jsx';
import Button from '../common/Button.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import Modal from '../common/Modal.jsx';
import VisaStamp from './VisaStamp.jsx';

export default function PassportModal({ open, onClose, game, playerId, canAct, onLegalFixer, onImmunityScrub }) {
  const [tab, setTab] = useState('stamps');
  const player = game.players.find((p) => p.id === playerId);
  if (!player) return null;
  const stamps = visaStamps(game, playerId);
  const flags = player.redFlags;
  const immunity = keepCount(player, 'immunity');

  return (
    <Modal open={open} onClose={onClose} kicker="Passport" title={player.name} width="max-w-2xl">
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#2A303B] bg-gradient-to-br from-[#14202B] to-[#0F1217] p-3">
        <TokenBadge token={player.token} color={playerColorHex(player.color)} size={34} />
        <div className="min-w-0 flex-1">
          <MicroLabel tone="accent">Republic of Wanderlust · Travel Document</MicroLabel>
          <p className="truncate text-sm text-[#CBD5E1]">
            {stamps.length} visa stamp{stamps.length === 1 ? '' : 's'} · {flags.length} Red Flag{flags.length === 1 ? '' : 's'}
            {player.isBot ? ' · AI traveler' : ''}
          </p>
        </div>
      </div>

      <div className="mb-4 inline-flex rounded-xl border border-[#2A303B] bg-[#0F1217] p-1">
        {[
          ['stamps', `Visa Stamps (${stamps.length})`],
          ['record', `Customs Record (${flags.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg px-3 py-1.5 text-sm ${tab === id ? 'bg-[#1E2229] text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-white'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'stamps' ? (
        stamps.length ? (
          <div className="grid grid-cols-2 justify-items-center gap-4 rounded-xl bg-[#F3EBDD]/[0.04] p-4 sm:grid-cols-4">
            {stamps.map((s) => (
              <VisaStamp key={s.index} stamp={s} size={118} />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[#2A303B] p-6 text-center text-sm text-[#64748B]">
            No stamps yet. Buy an attraction to earn its visa stamp.
          </p>
        )
      ) : (
        <div className="space-y-4">
          <div className="grid gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-xl border border-[#2A303B] bg-[#0F1217] p-3">
              <MicroLabel>Bail</MicroLabel>
              <p className="text-lg font-semibold text-[#F1F5F9]">${bailAmount(player)}</p>
            </div>
            <div className="rounded-xl border border-[#2A303B] bg-[#0F1217] p-3">
              <MicroLabel>Border Control</MicroLabel>
              <p className="text-lg font-semibold text-[#F1F5F9]">{flags.length ? BORDER_PASS_ROLL_FLAGGED : BORDER_PASS_ROLL}+ to pass</p>
            </div>
            <div className="rounded-xl border border-[#2A303B] bg-[#0F1217] p-3">
              <MicroLabel>Customs surcharge</MicroLabel>
              <p className="text-lg font-semibold text-[#F1F5F9]">+${RED_FLAG_SURCHARGE * flags.length}</p>
            </div>
          </div>
          {flags.length ? (
            <ul className="space-y-2">
              {flags.map((f, i) => (
                <li key={`${f.round}-${i}`} className="flex items-center gap-3 rounded-xl border border-[#7F1D1D]/60 bg-[#2A1517]/60 px-3 py-2">
                  <span className="text-lg" aria-hidden="true">
                    🚩
                  </span>
                  <span className="flex-1 text-sm text-[#FECACA]">{f.reason}</span>
                  <MicroLabel tone="dim">Round {f.round}</MicroLabel>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-[#2A303B] p-6 text-center text-sm text-[#64748B]">Clean record. Customs smiles upon you.</p>
          )}
          {canAct && flags.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-[#2A303B] pt-3">
              <Button variant="secondary" disabled={cashOfPlayer(player) < LEGAL_FIXER_FEE} onClick={onLegalFixer}>
                Hire a Legal Fixer (${LEGAL_FIXER_FEE})
              </Button>
              <Button variant="secondary" disabled={immunity < 1} onClick={onImmunityScrub}>
                Burn Diplomatic Immunity ({immunity})
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
