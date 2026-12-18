/* ============================================================================
   TOURIST TRAP — DESIGN TOKENS
   Mirrors the joelsanto.ch portfolio design system for all UI chrome & HUD.
   ============================================================================ */

export const PALETTE = {
  base: '#0B0D11',
  panel: '#181C22',
  card: '#1E2229',
  border: '#2A303B',
  textPrimary: '#F1F5F9',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  accent: '#5EEAD4',
  accentDeep: '#14B8A6',
  danger: '#F87171',
  warning: '#FBBF24',
  success: '#4ADE80',
  // Deck identities (Section 6)
  boardingPass: '#5EEAD4', // teal stub
  travelDiary: '#E8B75A', // warm gold postcard
  brass: '#C9A25B',
  brassLight: '#E9CF8F',
  brassDark: '#7A5E2C',
};

/** Color-set bands, ordered as a journey around the board (budget → luxury). */
export const SET_COLORS = [
  { key: 'terracotta', name: 'Terracotta', hex: '#C8734F' },
  { key: 'saffron', name: 'Saffron', hex: '#F0A23B' },
  { key: 'citrine', name: 'Citrine', hex: '#E6D25A' },
  { key: 'pistachio', name: 'Pistachio', hex: '#A5C96A' },
  { key: 'jade', name: 'Jade', hex: '#47B36E' },
  { key: 'lagoon', name: 'Lagoon', hex: '#2AA79B' },
  { key: 'glacier', name: 'Glacier', hex: '#6CC4E8' },
  { key: 'cobalt', name: 'Cobalt', hex: '#4F7DF3' },
  { key: 'indigo', name: 'Indigo', hex: '#7A68EE' },
  { key: 'orchid', name: 'Orchid', hex: '#B567D6' },
  { key: 'bougainvillea', name: 'Bougainvillea', hex: '#DE5AA2' },
  { key: 'hibiscus', name: 'Hibiscus', hex: '#EE5F6B' },
  { key: 'paprika', name: 'Paprika', hex: '#C2452F' },
  { key: 'gilded', name: 'Gilded', hex: '#D9B44A' },
];

/** Picks `count` set colors evenly across the journey palette. */
export function pickSetColors(count) {
  if (count >= SET_COLORS.length) return SET_COLORS.slice(0, count);
  if (count <= 1) return [SET_COLORS[0]];
  const out = [];
  for (let i = 0; i < count; i += 1) {
    out.push(SET_COLORS[Math.round((i * (SET_COLORS.length - 1)) / (count - 1))]);
  }
  return out;
}

/** Enamel rim colors for player tokens. */
export const PLAYER_COLORS = [
  { key: 'teal', name: 'Teal', hex: '#5EEAD4' },
  { key: 'coral', name: 'Coral', hex: '#FB7185' },
  { key: 'amber', name: 'Amber', hex: '#FBBF24' },
  { key: 'violet', name: 'Violet', hex: '#A78BFA' },
  { key: 'sky', name: 'Sky', hex: '#60A5FA' },
  { key: 'lime', name: 'Lime', hex: '#A3E635' },
  { key: 'tangerine', name: 'Tangerine', hex: '#FB923C' },
  { key: 'rose', name: 'Rose', hex: '#F472B6' },
];

export function playerColorHex(key) {
  return (PLAYER_COLORS.find((c) => c.key === key) || PLAYER_COLORS[0]).hex;
}

/** Region tints used on stamps, chips and fine-tile zones. */
export const REGION_STYLES = {
  africa: { label: 'Africa & Middle East', short: 'Africa', hex: '#E59A4F' },
  asia: { label: 'Asia', short: 'Asia', hex: '#E86A7A' },
  oceania: { label: 'Oceania & Pacific', short: 'Oceania', hex: '#38BDF8' },
  southAmerica: { label: 'South & Central America', short: 'S. America', hex: '#4ADE80' },
  northAmerica: { label: 'North America', short: 'N. America', hex: '#818CF8' },
  europe: { label: 'Europe', short: 'Europe', hex: '#F5D06A' },
};

/** Vintage travel banknote styling per denomination (motif = glyph key). */
export const BANKNOTE_STYLES = {
  1: { paper: '#D9E4CF', ink: '#3E5A36', accent: '#7FA36F', motif: 'island' },
  5: { paper: '#EAD3D3', ink: '#6B2E3A', accent: '#C27A86', motif: 'gondola' },
  10: { paper: '#D3E2EE', ink: '#23476B', accent: '#6E9CC4', motif: 'airport' },
  20: { paper: '#D2ECE4', ink: '#1F5A4C', accent: '#5FB3A0', motif: 'karst' },
  50: { paper: '#E1DAF0', ink: '#45336E', accent: '#9584C9', motif: 'archBridge' },
  100: { paper: '#F1E2BE', ink: '#6A4A12', accent: '#C9A25B', motif: 'columns' },
  500: { paper: '#EBCDB8', ink: '#6E2F12', accent: '#C2703F', motif: 'pyramid' },
};
