/* ============================================================================
   TOURIST TRAP — 2D MAP PINS
   Bold, high-contrast teardrop pins with the traveler's initials, matching
   the 3D overview's map pins. The pin's tip marks the tile; the active
   traveler's pin stands taller with a pulsing ring around its foot.
   pinLayout.js fans several pins on one tile into tidy rows.
   ============================================================================ */

import { playerInitials } from '../common/initials.js';

/** Teardrop outline with its tip at (0, 0) and its head (radius r) centered at (0, -h). */
function teardrop(r, h) {
  const cos = r / h;
  const sin = Math.sqrt(1 - cos * cos);
  const x = r * sin;
  const y = -h + r * cos;
  return `M0 0 L${-x} ${y} A${r} ${r} 0 1 1 ${x} ${y} Z`;
}

/**
 * @param {object} props
 * @param {string} props.name traveler name (initials come from it)
 * @param {string} props.color player color hex
 * @param {number} props.r head radius in SVG units
 * @param {boolean} [props.active] the traveler whose turn it is
 * @param {boolean} [props.dimmed] in Foreign Jail
 */
export default function MapPin({ name, color, r, active = false, dimmed = false }) {
  const scale = active ? 1.18 : 1;
  const rr = r * scale;
  const h = rr * 2.05;
  const label = playerInitials(name);
  return (
    <g opacity={dimmed ? 0.55 : 1}>
      {/* foot: soft shadow, and the active pulse ring */}
      <ellipse cx={0} cy={0} rx={rr * 0.62} ry={rr * 0.26} fill="#000" opacity={0.45} />
      {active && <ellipse cx={0} cy={0} rx={rr * 1.25} ry={rr * 0.52} fill="none" stroke={color} strokeWidth={rr * 0.16} className="tt-pin-pulse" />}
      {active && <ellipse cx={0} cy={0} rx={rr * 0.85} ry={rr * 0.36} fill="none" stroke={color} strokeWidth={rr * 0.1} opacity={0.9} />}
      {/* body: dark rim, player color fill, light inner edge */}
      <path d={teardrop(rr * 1.12, h + rr * 0.06)} fill="#0B0D11" transform={`translate(0 ${rr * 0.06})`} />
      <path d={teardrop(rr, h)} fill={color} stroke="#0B0D11" strokeWidth={rr * 0.12} strokeLinejoin="round" />
      <circle cx={0} cy={-h} r={rr * 0.74} fill="#0B0D11" opacity={0.14} />
      <circle cx={-rr * 0.3} cy={-h - rr * 0.38} r={rr * 0.22} fill="#FFFFFF" opacity={0.35} />
      <text
        x={0}
        y={-h}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#0B0D11"
        fontSize={rr * (label.length > 2 ? 0.72 : label.length > 1 ? 0.88 : 1.08)}
        fontWeight={900}
        fontFamily="system-ui, -apple-system, Segoe UI, sans-serif"
        letterSpacing={label.length > 1 ? -rr * 0.02 : 0}
        style={{ pointerEvents: 'none' }}
      >
        {label}
      </text>
      {active && <circle cx={0} cy={-h} r={rr * 1.32} fill="none" stroke="#F8FAFC" strokeWidth={rr * 0.09} opacity={0.9} />}
    </g>
  );
}
