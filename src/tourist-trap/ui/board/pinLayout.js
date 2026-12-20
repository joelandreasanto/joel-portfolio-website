/* ============================================================================
   TOURIST TRAP — PIN LAYOUT
   Where several 2D map pins sit when travelers share a tile.
   ============================================================================ */

/**
 * Tip offsets for `count` pins on one tile (head radius `r`): one row of up
 * to three (four as two pairs), more in a second row just below, so every
 * head and its initials stay readable.
 * @returns {[number, number][]}
 */
export function pinOffsets(count, r) {
  if (count <= 1) return [[0, 0]];
  const perRow = count === 4 ? 2 : 3;
  const rows = Math.ceil(count / perRow);
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / perRow);
    const inRow = row === rows - 1 ? count - row * perRow : perRow;
    const col = i % perRow;
    out.push([(col - (inRow - 1) / 2) * r * 1.75, (row - (rows - 1) / 2) * r * 1.5 + r * 0.4]);
  }
  return out;
}
