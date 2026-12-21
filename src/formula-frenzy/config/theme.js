/* ============================================================================
   FORMULA FRENZY — THEME, LIVERY COLORS & BANKNOTES
   ============================================================================ */

export const DRIVER_COLORS = [
  { id: 'rosso', name: 'Rosso Corsa', hex: '#EF4444', soft: 'rgba(239, 68, 68, 0.18)' },
  { id: 'teal', name: 'Aquamarine', hex: '#2DD4BF', soft: 'rgba(45, 212, 191, 0.18)' },
  { id: 'papaya', name: 'Papaya', hex: '#F97316', soft: 'rgba(249, 115, 22, 0.18)' },
  { id: 'alpine', name: 'Alpine Blue', hex: '#3B82F6', soft: 'rgba(59, 130, 246, 0.18)' },
  { id: 'gold', name: 'Championship Gold', hex: '#EAB308', soft: 'rgba(234, 179, 8, 0.18)' },
  { id: 'violet', name: 'Ultraviolet', hex: '#A855F7', soft: 'rgba(168, 85, 247, 0.18)' },
];

export const BANKNOTE_STYLES = {
  500: { bg: '#3B1E4A', border: '#C084FC', text: '#F3E8FF' },
  100: { bg: '#163B32', border: '#34D399', text: '#D1FAE5' },
  50: { bg: '#1E334D', border: '#60A5FA', text: '#DBEAFE' },
  20: { bg: '#453118', border: '#FBBF24', text: '#FEF3C7' },
  10: { bg: '#471E28', border: '#FB7185', text: '#FFE4E6' },
  5: { bg: '#272F3D', border: '#94A3B8', text: '#E2E8F0' },
  1: { bg: '#1D222B', border: '#64748B', text: '#CBD5E1' },
};

export const WEATHER_META = {
  clear: { label: 'Clear Sky', short: 'Dry', color: '#5EEAD4', badgeBg: 'rgba(94, 234, 212, 0.12)' },
  overcast: { label: 'Clouds Gathering', short: 'Overcast', color: '#94A3B8', badgeBg: 'rgba(148, 163, 184, 0.15)' },
  rain: { label: 'Track Rain', short: 'Rain', color: '#38BDF8', badgeBg: 'rgba(56, 189, 248, 0.18)' },
  drying: { label: 'Drying Line', short: 'Drying', color: '#FBBF24', badgeBg: 'rgba(251, 191, 36, 0.15)' },
};
