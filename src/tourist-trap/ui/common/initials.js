/* ============================================================================
   TOURIST TRAP — PLAYER INITIALS
   The short label on 2D map pins and avatar circles.
   ============================================================================ */

/** "Nomad Nia" → "NN", "Traveler 2" → "T2", "Ama" → "A". */
export function playerInitials(name) {
  const clean = String(name || '?').trim();
  const digits = clean.match(/(\d+)$/);
  const words = clean.replace(/\d+$/, '').split(/\s+/).filter(Boolean);
  if (!words.length) return digits ? digits[1].slice(0, 2) : '?';
  if (digits) return `${words[0][0]}${digits[1]}`.toUpperCase().slice(0, 3);
  if (words.length === 1) return words[0][0].toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
