/* ============================================================================
   TOURIST TRAP — QUICK RULES (Patch 4A)
   The top bar's "?" button: a compact cheat-sheet for the rules people ask
   about mid-game (regional multipliers, VIP tiers, Airport Hubs, the
   Teleférico and mortgages). Every number comes from the live config, so
   the sheet never drifts from the engine.
   ============================================================================ */

import { useEffect, useRef, useState } from 'react';
import { AIRPORT_RENTS, FULL_SET_MULTIPLIER, MORTGAGE_SHARE, UNMORTGAGE_INTEREST, UPGRADE_SELLBACK_SHARE, UTILITY_MULTIPLIERS, VIP_TIERS } from '../../config/economy.js';
import { FAST_TRAVEL_FEE, FAST_TRAVEL_MIN_HUBS, TAXI_FEE_PER_PIP, TAXI_REGIONAL_FACTOR, TELEFERICO_FARE } from '../../config/rules.js';
import { REGION_STYLES } from '../../config/theme.js';

function Section({ title, children }) {
  return (
    <section className="border-t border-[#2A303B] pt-2 first:border-t-0 first:pt-0">
      <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#5EEAD4]">{title}</h3>
      <div className="mt-1 space-y-1 text-xs leading-snug text-[#CBD5E1]">{children}</div>
    </section>
  );
}

export default function RulesPopover({ gateBonus = 200 }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!wrap.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const regions = Object.entries(TAXI_REGIONAL_FACTOR).sort((a, b) => a[1] - b[1]);
  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Quick rules"
        title="Quick rules"
        className="tt-tap flex h-[26px] w-[26px] items-center justify-center rounded-lg border border-[#2A303B] text-xs font-bold text-[#CBD5E1] hover:border-[#5EEAD4]/60 hover:text-white"
      >
        ?
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Quick rules"
          className="tt-fade-in tt-scroll absolute right-0 top-full z-40 mt-2 max-h-[70vh] w-80 max-w-[calc(100vw-1.5rem)] space-y-2 overflow-y-auto rounded-xl border border-[#2A303B] bg-[#14181E] p-3 text-left shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
        >
          <Section title="Regional multipliers">
            <p>Broken-Meter Taxi / Tuk-Tuk fares are 2d6 × ${TAXI_FEE_PER_PIP} × the side’s multiplier:</p>
            <p className="font-mono text-[11px] text-[#FDE68A]">{regions.map(([zone, f]) => `${REGION_STYLES[zone]?.short ?? zone} ×${f}`).join(' · ')}</p>
            <p>Headlines (festivals, strikes) can scale ticket fees, fines or hub fees for a round: watch the top bar.</p>
          </Section>
          <Section title="VIP tiers">
            <p>Own a whole color set and every ticket fee there doubles (×{FULL_SET_MULTIPLIER}). Then upgrade the set evenly, one tier at a time:</p>
            <p className="font-mono text-[11px] text-[#A5F3FC]">{VIP_TIERS.map((t) => t.short).join(' → ')}</p>
            <p>Each tier raises the fee on every site in the set (lift its mortgages first). Sell tiers back for {Math.round(UPGRADE_SELLBACK_SHARE * 100)}% of their cost if you need cash.</p>
          </Section>
          <Section title="Airport Hubs">
            <p>Hub fees grow with every hub the owner holds: {AIRPORT_RENTS.slice(1, 5).map((r, i) => `${i + 1} hub${i ? 's' : ''} $${r}`).join(' · ')}…</p>
            <p>
              Own {FAST_TRAVEL_MIN_HUBS}+ hubs and land on one: Fast-Travel to another of yours for ${FAST_TRAVEL_FEE} (once per turn, no Start allowance).
            </p>
            <p>Utilities charge dice × {UTILITY_MULTIPLIERS[1]} (× {UTILITY_MULTIPLIERS[2]} with both).</p>
          </Section>
          <Section title="Teleférico">
            <p>Land on a gondola station to ride across to the opposite one for ${TELEFERICO_FARE}, or free with a Teleférico Pass. A Pass also lets you glide from any corner before you roll.</p>
            <p>Shortcuts never pay the ${gateBonus} Departure Gate allowance.</p>
          </Section>
          <Section title="Mortgages">
            <p>
              Mortgage a site for {Math.round(MORTGAGE_SHARE * 100)}% of its price: visitors stay free until you lift it for the mortgage plus {Math.round(UNMORTGAGE_INTEREST * 100)}% interest.
            </p>
            <p>Sell a set’s VIP tiers before you mortgage any of its sites.</p>
          </Section>
          <Section title="Your turn">
            <p>Roll, walk your steps (Space / → / click the next tile, or turn on Auto-Move), deal with the tile, then press End Turn. Until then you can upgrade, mortgage, trade or just look around.</p>
          </Section>
        </div>
      )}
    </div>
  );
}
