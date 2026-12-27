/* ============================================================================
   TOURIST TRAP — TILE INSPECTOR
   Details for any tile: landmark story, ticket-fee ladder with live seasonal
   modifiers, owner, mortgage state, Free-Stay Vouchers and set members.

   Patch 3: on a site the viewer owns (clicked on the 2D board or in 3D),
   the same Mortgage (+$X) / Unmortgage (-$Y) / Sell VIP (+$Z) buttons as
   the Portfolio.
   ============================================================================ */

import { Suspense, lazy } from 'react';
import { AIRPORT_RENTS, UTILITY_MULTIPLIERS, VIP_TIERS, unmortgageCost } from '../../config/economy.js';
import { FAST_TRAVEL_FEE, FAST_TRAVEL_MIN_HUBS, TAXI_REGIONAL_FACTOR } from '../../config/rules.js';
import { REGION_STYLES, playerColorHex } from '../../config/theme.js';
import { activeEvent, airportFeeFactor, attractionRentFactor, ownershipOf, rentLadder, setById, setLevel, vouchersOn } from '../../engine/selectors.js';
import { GlyphIcon } from '../board/LandmarkGlyph.jsx';
import MicroLabel from '../common/MicroLabel.jsx';
import Modal from '../common/Modal.jsx';
import MortgageActions from './MortgageActions.jsx';

const LandmarkPreview3D = lazy(() => import('./LandmarkPreview3D.jsx'));

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

function Row({ label, value, active, muted }) {
  return (
    <div className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-sm ${active ? 'bg-[#5EEAD4]/10 text-[#5EEAD4]' : muted ? 'text-[#64748B]' : 'text-[#CBD5E1]'}`}>
      <span>{label}</span>
      <span className="font-mono font-semibold">{value}</span>
    </div>
  );
}

function AttractionDetails({ game, tile }) {
  const own = ownershipOf(game, tile.index);
  const set = setById(game, tile.setId);
  const ladder = rentLadder(game, tile.index);
  const level = own ? setLevel(game, tile.setId) : -1;
  const factor = attractionRentFactor(game, tile);
  const fullSet = own && set.tileIndices.every((i) => ownershipOf(game, i)?.owner === own.owner);
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#0B0D11]" style={{ background: set.color.hex }}>
          {set.name}
        </span>
        <span className="rounded-full border px-2 py-0.5 text-[11px]" style={{ borderColor: REGION_STYLES[tile.region].hex, color: REGION_STYLES[tile.region].hex }}>
          {REGION_STYLES[tile.region].label}
        </span>
        <span className="rounded-full border border-[#2A303B] px-2 py-0.5 text-[11px] text-[#94A3B8]">Price tier {tile.priceTier} / 5</span>
        {factor !== 1 && (
          <span className="rounded-full border border-[#FBBF24]/60 px-2 py-0.5 text-[11px] text-[#FDE68A]">
            {activeEvent(game)?.title}: tickets {factor > 1 ? '+' : '−'}
            {Math.round(Math.abs(factor - 1) * 100)}%
          </span>
        )}
      </div>
      <MicroLabel>Ticket fee per visitor · VIP Ticket ladder</MicroLabel>
      <div className="mt-1 space-y-0.5">
        <Row label={`${VIP_TIERS[0].name}`} value={money(ladder[0].rent)} active={level === 0 && !fullSet} />
        <Row label={`${VIP_TIERS[0].name} · full set`} value={money(ladder[0].full)} active={level === 0 && fullSet} />
        {ladder.slice(1).map((step) => (
          <Row key={step.level} label={VIP_TIERS[step.level].name} value={money(step.rent)} active={level === step.level} />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-[#2A303B] bg-[#0F1217] p-2">
          <MicroLabel tone="dim">Price</MicroLabel>
          <p className="font-mono text-sm text-[#F1F5F9]">{money(tile.price)}</p>
        </div>
        <div className="rounded-lg border border-[#2A303B] bg-[#0F1217] p-2">
          <MicroLabel tone="dim">Tier upgrade</MicroLabel>
          <p className="font-mono text-sm text-[#F1F5F9]">{money(tile.upgradeCost)}/site</p>
        </div>
        <div className="rounded-lg border border-[#2A303B] bg-[#0F1217] p-2">
          <MicroLabel tone="dim">Mortgage</MicroLabel>
          <p className="font-mono text-sm text-[#F1F5F9]">{money(tile.mortgageValue)}</p>
        </div>
      </div>
      <div className="mt-3">
        <MicroLabel>Set members</MicroLabel>
        <ul className="mt-1 space-y-1">
          {set.tileIndices.map((i) => {
            const t = game.board.tiles[i];
            const o = ownershipOf(game, i);
            const owner = o ? game.players.find((p) => p.id === o.owner) : null;
            return (
              <li key={i} className="flex items-center gap-2 text-sm text-[#CBD5E1]">
                <GlyphIcon glyph={t.glyph} className="h-4 w-4 text-[#94A3B8]" />
                <span className="flex-1">
                  {t.flag} {t.name}
                </span>
                {owner ? (
                  <span className="flex items-center gap-1 text-xs" style={{ color: playerColorHex(owner.color) }}>
                    ● {owner.name}
                    {o.mortgaged ? ' (mortgaged)' : ''}
                  </span>
                ) : (
                  <span className="text-xs text-[#64748B]">For sale</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

function HubDetails({ game, tile }) {
  const f = airportFeeFactor(game);
  const max = game.board.airportIndices.length;
  return (
    <>
      <MicroLabel>Hub fee by hubs owned</MicroLabel>
      <div className="mt-1 space-y-0.5">
        {AIRPORT_RENTS.slice(1, max + 1).map((r, i) => (
          <Row key={i} label={`${i + 1} hub${i ? 's' : ''}`} value={money(r * f)} />
        ))}
      </div>
      <div className="mt-3 rounded-lg border border-[#7DD3FC]/35 bg-[#7DD3FC]/[0.07] px-2.5 py-2">
        <p className="text-xs font-semibold text-[#BAE6FD]">
          ✈️ Own {FAST_TRAVEL_MIN_HUBS}+ hubs to fly between your own airports for {money(FAST_TRAVEL_FEE)} · No Start bonus
        </p>
        <p className="mt-1 text-[11px] leading-snug text-[#94A3B8]">
          Land on one of your hubs ({FAST_TRAVEL_MIN_HUBS} of {max} on this board) and fly to another hub you own, at most once per turn. Never to another traveler’s hub or an unowned one.
        </p>
      </div>
      {f !== 1 && <p className="mt-2 text-xs text-[#FDE68A]">Airline Fuel Surcharge: hub fees doubled this round.</p>}
      <p className="mt-2 text-xs text-[#64748B]">Price {money(tile.price)} · Mortgage {money(tile.mortgageValue)}</p>
    </>
  );
}

function UtilityDetails({ tile }) {
  return (
    <>
      <p className="mb-2 text-sm italic text-[#94A3B8]">“{tile.tagline}”</p>
      <Row label="One utility owned" value={`Dice × ${UTILITY_MULTIPLIERS[1]}`} />
      <Row label="Both utilities owned" value={`Dice × ${UTILITY_MULTIPLIERS[2]}`} />
      <p className="mt-2 text-xs text-[#64748B]">Price {money(tile.price)} · Mortgage {money(tile.mortgageValue)}</p>
    </>
  );
}

/**
 * @param {object} props
 * @param {string|null} [props.viewerId] the traveler this device plays (owner actions show for their sites)
 * @param {boolean} [props.canAct]
 * @param {(index:number)=>void} [props.onMortgage]
 * @param {(index:number, cost:number)=>void} [props.onUnmortgage]
 * @param {(setId:string)=>void} [props.onSellUpgrade]
 */
export default function TileInspector({ open, onClose, game, index, viewerId = null, canAct = false, onMortgage, onUnmortgage, onSellUpgrade }) {
  if (index === null || index === undefined) return null;
  const tile = game.board.tiles[index];
  const own = ownershipOf(game, index);
  const owner = own ? game.players.find((p) => p.id === own.owner) : null;
  const ownable = tile.kind === 'attraction' || tile.kind === 'airport' || tile.kind === 'utility';
  const here = game.players.filter((p) => !p.bankrupt && p.position === index);
  const vouchers = vouchersOn(game, index);
  const nameOf = (id) => game.players.find((p) => p.id === id)?.name ?? 'Someone';

  return (
    <Modal open={open} onClose={onClose} kicker={`Tile ${index} · ${REGION_STYLES[tile.zone]?.short || ''} zone`} title={`${tile.flag ? `${tile.flag} ` : ''}${tile.name}`} width="max-w-md">
      {open && (tile.kind === 'attraction' || tile.kind === 'airport' || tile.isCorner) && (
        <Suspense fallback={<div className="mb-3 flex h-44 items-center justify-center rounded-xl border border-[#2A303B] bg-[#0F1217] text-xs text-[#64748B] sm:h-48">Loading 3D preview…</div>}>
          <LandmarkPreview3D key={`${tile.index}-${tile.landmarkId || tile.airportId || tile.kind}`} game={game} tile={tile} />
        </Suspense>
      )}
      <div className="mb-3 flex items-start gap-3">
        <div className="rounded-xl border border-[#2A303B] bg-[#0F1217] p-2">
          <GlyphIcon glyph={tile.glyph} className="h-10 w-10 text-[#5EEAD4]" />
        </div>
        <div className="min-w-0 flex-1 text-sm text-[#CBD5E1]">
          {tile.country && <p className="text-[#94A3B8]">{tile.country}</p>}
          <p>{tile.blurb || tile.description}</p>
          {tile.kind === 'taxi' && (
            <p className="mt-1 text-xs text-[#FCA5A5]">
              This taxi works the {REGION_STYLES[tile.zone].label} zone: factor ×{TAXI_REGIONAL_FACTOR[tile.zone]}.
            </p>
          )}
        </div>
      </div>

      {ownable && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2A303B] bg-[#0F1217] px-3 py-2 text-sm">
          {owner ? (
            <span style={{ color: playerColorHex(owner.color) }}>
              Owned by {owner.name}
              {own.mortgaged ? ` · mortgaged (lift for ${money(unmortgageCost(tile.mortgageValue))})` : ''}
            </span>
          ) : (
            <span className="text-[#5EEAD4]">Unowned · {money(tile.price)}</span>
          )}
          {owner && canAct && owner.id === viewerId && onMortgage && (
            <MortgageActions game={game} playerId={viewerId} index={index} onMortgage={onMortgage} onUnmortgage={onUnmortgage} onSellUpgrade={onSellUpgrade} />
          )}
        </div>
      )}

      {vouchers.length > 0 && (
        <ul className="mb-3 space-y-0.5 rounded-xl border border-[#E8B75A]/30 bg-[#E8B75A]/[0.05] px-3 py-2 text-xs text-[#F2D394]">
          {vouchers.map((v) => (
            <li key={v.id}>
              🎟️ {nameOf(v.holderId)} visits free {v.uses}× more (Free-Stay Voucher from {nameOf(v.issuerId)})
            </li>
          ))}
        </ul>
      )}

      {tile.kind === 'attraction' && <AttractionDetails game={game} tile={tile} />}
      {tile.kind === 'airport' && <HubDetails game={game} tile={tile} />}
      {tile.kind === 'utility' && <UtilityDetails tile={tile} />}

      {here.length > 0 && (
        <p className="mt-3 text-xs text-[#94A3B8]">
          Here now: {here.map((p) => p.name).join(', ')}
        </p>
      )}
    </Modal>
  );
}
