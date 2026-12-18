/* ============================================================================
   TOURIST TRAP — DICE TRAY
   Two ivory d6 + the optional Brass Flight Die (d8: 1 2 3 ✈️ 🚕 — — —).
   `DiceGroup` renders inside the board SVG; `DiceTray` is a standalone strip.
   ============================================================================ */

const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

function D6({ value, x, size, doubles }) {
  const s = size;
  const off = s * 0.25;
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x={-s / 2} y={-s / 2 + s * 0.06} width={s} height={s} rx={s * 0.2} fill="#000" opacity="0.35" />
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.2} fill="#F4EFE4" stroke={doubles ? '#5EEAD4' : '#C9BFA8'} strokeWidth={doubles ? s * 0.06 : s * 0.03} />
      {(PIPS[value] || []).map(([px, py]) => (
        <circle key={`${px},${py}`} cx={px * off} cy={py * off} r={s * 0.085} fill="#1F2937" />
      ))}
    </g>
  );
}

function D8({ face, x, size }) {
  const r = size * 0.56;
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI / 8) * (2 * i + 1);
    return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');
  const isEmoji = face && (face.id === 'flight' || face.id === 'taxi');
  return (
    <g transform={`translate(${x} 0)`}>
      <polygon points={pts} transform={`translate(0 ${size * 0.06})`} fill="#000" opacity="0.35" />
      <polygon points={pts} fill="url(#tt-dice-brass)" stroke="#6B5124" strokeWidth={size * 0.035} />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={isEmoji ? size * 0.42 : size * 0.46}
        fontWeight={800}
        fill="#3B2A10"
        style={{ pointerEvents: 'none' }}
      >
        {face ? face.label : '·'}
      </text>
    </g>
  );
}

/** Dice group for use inside an existing SVG. */
export function DiceGroup({ roll, flightDie, size = 34, x = 0, y = 0 }) {
  const gap = size * 1.25;
  const count = flightDie ? 3 : 2;
  const start = -((count - 1) * gap) / 2;
  const dice = roll ? roll.dice : [1, 1];
  return (
    <g transform={`translate(${x} ${y})`} opacity={roll ? 1 : 0.45}>
      <defs>
        <radialGradient id="tt-dice-brass" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#FFF1C9" />
          <stop offset="45%" stopColor="#E3C27A" />
          <stop offset="100%" stopColor="#9C7633" />
        </radialGradient>
      </defs>
      <g key={roll?.seq ?? 'idle'} className={roll ? 'tt-dice-tumble' : undefined}>
        <D6 value={dice[0]} x={start} size={size} doubles={roll?.doubles} />
        <D6 value={dice[1]} x={start + gap} size={size} doubles={roll?.doubles} />
        {flightDie && <D8 face={roll?.face} x={start + gap * 2} size={size} />}
      </g>
    </g>
  );
}

/** Compact standalone dice strip (HTML contexts). */
export default function DiceTray({ roll, flightDie, size = 30 }) {
  const count = flightDie ? 3 : 2;
  const width = size * 1.25 * count + size * 0.4;
  const height = size * 1.5;
  return (
    <svg width={width} height={height} viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`} aria-label={roll ? `Rolled ${roll.dice.join(' and ')}` : 'Dice'}>
      <DiceGroup roll={roll} flightDie={flightDie} size={size} />
    </svg>
  );
}
