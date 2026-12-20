/* ============================================================================
   TOURIST TRAP — PLAYER IDENTITY
   One look for "who is this about" everywhere it matters at a glance: the
   initials used on 2D map pins, a colored avatar circle, and the
   high-contrast player header pill (avatar + bold name in the player's
   color + a bright YOU badge for the traveler on this device).
   ============================================================================ */

import { playerColorHex } from '../../config/theme.js';
import { playerInitials } from './initials.js';

/** Colored circle with the player's initials. */
export function PlayerAvatar({ player, size = 28, className = '' }) {
  const color = playerColorHex(player.color);
  const label = playerInitials(player.name);
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-extrabold leading-none text-[#0B0D11] ring-2 ring-[#0B0D11]/70 ${className}`}
      style={{ width: size, height: size, background: color, fontSize: size * (label.length > 2 ? 0.34 : 0.42), boxShadow: `0 0 0 3px ${color}33` }}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}

/** Bright badge marking the traveler on this device. */
export function YouBadge({ className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-md bg-[#FDE047] px-1.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0B0D11] shadow-[0_0_12px_rgba(253,224,71,0.55)] ${className}`}>
      You
    </span>
  );
}

/**
 * High-contrast header pill: avatar + bold name in the player's color (+ YOU).
 * @param {'dark'|'light'} [surface] the card it sits on
 */
export function PlayerHeaderPill({ player, isYou = false, surface = 'dark', className = '' }) {
  if (!player) return null;
  const color = playerColorHex(player.color);
  const shell = surface === 'light' ? 'bg-[#0B0D11] border-[#0B0D11]' : 'bg-[#0B0D11]/85 border-white/10';
  return (
    <span className={`inline-flex max-w-full items-center gap-2 rounded-full border py-1 pl-1 pr-3 ${shell} ${className}`} style={{ boxShadow: `inset 0 0 0 1px ${color}55` }}>
      <PlayerAvatar player={player} size={26} />
      <span className="truncate text-[15px] font-extrabold leading-none tracking-tight" style={{ color }}>
        {player.name}
      </span>
      {isYou && <YouBadge />}
    </span>
  );
}
