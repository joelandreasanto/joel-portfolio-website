/* ============================================================================
   TOURIST TRAP — VINTAGE TRAVEL BANKNOTE
   One physical bill ($1 … $500) drawn as an engraved travel note.
   ============================================================================ */

import { BANKNOTE_STYLES } from '../../config/theme.js';
import { GlyphPaths } from '../board/LandmarkGlyph.jsx';

const W = 120;
const H = 58;

function guilloche(ink) {
  const lines = [];
  for (let i = 0; i < 5; i += 1) {
    const amp = 3 + i * 1.2;
    const y = 14 + i * 7.5;
    let d = `M6 ${y}`;
    for (let x = 6; x <= W - 6; x += 6) d += ` Q${x + 3} ${y + (x % 12 === 0 ? amp : -amp)} ${x + 6} ${y}`;
    lines.push(<path key={i} d={d} fill="none" stroke={ink} strokeOpacity="0.13" strokeWidth="0.7" />);
  }
  return lines;
}

export default function Banknote({ denomination, width = 84, selected = false, muted = false, className = '', onClick, title }) {
  const st = BANKNOTE_STYLES[denomination];
  const height = (width * H) / W;
  const Wrapper = onClick ? 'button' : 'span';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title || `$${denomination} note`}
      className={`relative inline-block shrink-0 rounded-[6px] transition-transform duration-150 ${onClick ? 'cursor-pointer hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]' : ''} ${
        selected ? '-translate-y-1 ring-2 ring-[#5EEAD4]' : ''
      } ${muted ? 'opacity-35' : ''} ${className}`}
      style={{ width, height }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width={width} height={height} aria-hidden="true" className="block drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]">
        <rect x="0.5" y="0.5" width={W - 1} height={H - 1} rx="5" fill={st.paper} stroke={st.ink} strokeOpacity="0.55" />
        <rect x="4" y="4" width={W - 8} height={H - 8} rx="3" fill="none" stroke={st.ink} strokeOpacity="0.45" strokeWidth="0.8" strokeDasharray="1.6 1.2" />
        {guilloche(st.ink)}
        <circle cx={W / 2} cy={H / 2 + 1} r="15" fill={st.accent} fillOpacity="0.28" stroke={st.ink} strokeOpacity="0.4" strokeWidth="0.7" />
        <GlyphPaths glyph={st.motif} x={W / 2} y={H / 2 + 1} size={20} color={st.ink} strokeWidth={1.5} />
        <text x="9" y="22" fontSize="17" fontWeight="800" fill={st.ink} fontFamily="Georgia, 'Times New Roman', serif">
          {denomination}
        </text>
        <text x={W - 9} y={H - 9} textAnchor="end" fontSize="11" fontWeight="700" fill={st.ink} fontFamily="Georgia, 'Times New Roman', serif">
          ${denomination}
        </text>
        <text x={W - 9} y="14" textAnchor="end" fontSize="5" letterSpacing="0.8" fill={st.ink} fillOpacity="0.8" fontFamily="ui-monospace, monospace">
          TOURIST TRAP
        </text>
        <text x="9" y={H - 9} fontSize="4.4" letterSpacing="0.7" fill={st.ink} fillOpacity="0.7" fontFamily="ui-monospace, monospace">
          TRAVEL CURRENCY
        </text>
      </svg>
    </Wrapper>
  );
}
