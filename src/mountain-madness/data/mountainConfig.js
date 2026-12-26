/* ============================================================================
   MOUNTAIN MADNESS — WIDER 120-TILE SINGLE-TURN MOUNTAIN CONFIG
   - Wider realistic mountain silhouette (`halfWidth: 44 -> 7.6`, `height: 118`)
   - Stronger bottom-to-peak tile density ratio (14 tiles across base -> 4 at peak)
   - ZERO stacked double turn tiles: every outer hairpin bend is ONE clean
     outer circle flanked by a glowing nighttime alpine torch!
   - 12 Mystery Portal Doors placed on evenly distributed INTERIOR tiles (never
     bunched at outer turns), randomly warping ±1..±3 portals on move end
   - 6 Wooden Catapults launching climbers high UP the mountain!
   - 8 Hinged Trapdoors tumbling climbers visibly DOWN the cliff!
   ============================================================================ */

export const TOTAL_TILES = 120; // 0 (Base Camp) .. 119 (Summit Castle Gate)
export const MOUNTAIN_HEIGHT = 118;
export const CLOUD_BAND_START = 84;
export const CLOUD_BAND_END = 96;
export const CASTLE_DROP_TILE = 100;

export const CLIMBER_ROSTER = [
  { id: 'coral', name: 'Pip', color: '#FB7185', cloak: '#F43F5E', hat: '#FFF1F2', accent: '#FDA4AF' },
  { id: 'sky', name: 'Lumi', color: '#38BDF8', cloak: '#0284C7', hat: '#E0F2FE', accent: '#7DD3FC' },
  { id: 'mint', name: 'Milo', color: '#34D399', cloak: '#059669', hat: '#ECFDF5', accent: '#6EE7B7' },
  { id: 'gold', name: 'Nori', color: '#FBBF24', cloak: '#D97706', hat: '#FEF3C7', accent: '#FDE68A' },
];

export const BOT_NAMES = ['Pip', 'Lumi', 'Milo', 'Nori'];

/**
 * Wider, more realistic Monument-Valley tapering mountain silhouette.
 * Used identically by the 3D sculpted mountain mesh and the 120-circle path!
 */
export function getMountainProfileAtY(y) {
  const t = Math.max(0, Math.min(1, y / MOUNTAIN_HEIGHT));
  // Broad alpine base (44u half-width) sweeping gracefully into a slender snow peak (7.6u)
  const halfWidth = 44.0 * Math.pow(1 - t * 0.825, 1.08);
  const frontDepth = 25.0 * Math.pow(1 - t * 0.78, 1.02) + 2.0;
  return { t, halfWidth, frontDepth };
}

/**
 * Exact Z coordinate of the front mountain cliff face at `(x, y)`.
 */
export function getMountainFrontZ(x, y) {
  const { halfWidth, frontDepth } = getMountainProfileAtY(y);
  const nx = Math.min(0.95, Math.abs(x) / Math.max(1, halfWidth));
  return frontDepth * Math.sqrt(Math.max(0.08, 1 - nx * nx));
}

/**
 * Build 120 circular stepping stones using continuous single-vertex hairpins!
 * Bottom flights hold 14–13 tiles across the wide base, narrowing dramatically
 * to 5–4 tiles near the summit — and EVERY outer turn is ONE single circle
 * (`isOuterTurn: true`), NEVER two stacked tiles!
 */
function generatePathSkeleton() {
  // Number of steps in each continuous leg between single outer hairpin turns!
  // Sum of legs = 118 -> tiles 0..118, plus tile 119 = Castle Gate at center peak!
  const legSteps = [14, 14, 13, 12, 11, 10, 9, 8, 7, 7, 7, 6]; // sum = 118!
  const totalLegs = legSteps.length;

  // Build vertices: base start (-X) -> turn 1 (+X) -> turn 2 (-X) ... -> summit center (0)
  const vertices = [];
  for (let i = 0; i <= totalLegs; i += 1) {
    const f = i / totalLegs;
    const y = 2.0 + f * (MOUNTAIN_HEIGHT - 5.5);
    const { halfWidth } = getMountainProfileAtY(y);
    const span = Math.max(4.4, halfWidth * 0.74);
    const x = i === totalLegs ? 0 : i % 2 === 0 ? -span : span;
    vertices.push({ x, y, isTurn: i > 0 && i < totalLegs, side: x >= 0 ? 1 : -1 });
  }

  const pts = [];
  let idx = 0;
  for (let leg = 0; leg < totalLegs; leg += 1) {
    const steps = legSteps[leg];
    const vA = vertices[leg];
    const vB = vertices[leg + 1];
    // Emit k = 0 .. steps-1 (vB is emitted as k = 0 of the NEXT leg, so ZERO stacked turns!)
    for (let k = 0; k < steps; k += 1) {
      const u = k / steps;
      const x = vA.x + (vB.x - vA.x) * u;
      const y = vA.y + (vB.y - vA.y) * u;
      const isOuterTurn = k === 0 && vA.isTurn;
      pts.push({
        index: idx,
        x,
        y,
        isOuterTurn,
        turnSide: isOuterTurn ? vA.side : 0,
      });
      idx += 1;
    }
  }
  // Emit final vertex (tile 118) + Summit Castle Gate (tile 119)
  const vEnd = vertices[totalLegs];
  pts.push({ index: idx, x: vEnd.x, y: vEnd.y, isOuterTurn: false, turnSide: 0 });
  idx += 1;
  pts.push({ index: idx, x: 0, y: MOUNTAIN_HEIGHT - 0.5, isOuterTurn: false, turnSide: 0 });

  return pts;
}

const RAW_POINTS = generatePathSkeleton();

/**
 * 12 Mystery Mountain Portal Doors placed strictly on evenly distributed
 * INTERIOR tiles (never on outer turn vertices!).
 * Landing at the END of your move on Door #k sucks you in and spits you out
 * at a random other door within ±3 doors (`|j - k| <= 3`).
 */
export const MYSTERY_DOOR_TILES = [6, 19, 31, 43, 55, 66, 75, 84, 92, 99, 106, 113];
export const MAX_DOOR_JUMP = 3;

const SPECIAL_MAP = {
  // 6 Sculpted Wooden Catapults — visibly launch you UP the mountain in a soaring arc!
  9: { type: 'catapult', target: 20, label: 'Meadow Catapult', desc: 'Springs upward — launches you to Tile 20!' },
  25: { type: 'catapult', target: 36, label: 'Timber Catapult', desc: 'Flings you high up the cliff to Tile 36!' },
  46: { type: 'catapult', target: 58, label: 'Canyon Catapult', desc: 'Soaring arc across the ridge to Tile 58!' },
  69: { type: 'catapult', target: 80, label: 'Cloud-Bound Catapult', desc: 'Launches you toward the mist at Tile 80!' },
  88: { type: 'catapult', target: 98, label: 'Sky-Piercer Catapult', desc: 'Catapults you straight above the clouds (Tile 98)!' },
  103: { type: 'catapult', target: 111, label: 'Summit Catapult', desc: 'Big boost right toward the Castle (Tile 111)!' },

  // 8 Hinged Trapdoors — visibly swing open & drop you down the cliff!
  16: { type: 'trapdoor', target: 5, label: 'Foothill Trapdoor', desc: 'Hatch snaps open — tumble back to Tile 5!' },
  34: { type: 'trapdoor', target: 22, label: 'Terrace Trapdoor', desc: 'False stone drops you down to Tile 22!' },
  51: { type: 'trapdoor', target: 39, label: 'Canyon Trapdoor', desc: 'Floor gives way — slide down to Tile 39!' },
  62: { type: 'trapdoor', target: 50, label: 'Ridge Trapdoor', desc: 'Cliff hatch drops you down to Tile 50!' },
  78: { type: 'trapdoor', target: 67, label: 'Precipice Trapdoor', desc: 'Tumble down the rock face to Tile 67!' },
  90: { type: 'trapdoor', target: 79, label: 'Cloud Trapdoor', desc: 'Mist-hidden hatch drops you to Tile 79!' },
  101: { type: 'trapdoor', target: 91, label: 'Glacier Trapdoor', desc: 'Icy hatch bounces you back to Tile 91!' },
  116: { type: 'trapdoor', target: 105, label: 'Royal Moat Trapdoor', desc: 'So close to the Castle! Drop to Tile 105!' },

  // Playful Updraft Pinwheels & Rolling Boulders
  23: { type: 'tailwind', delta: 4, label: 'Valley Updraft', desc: 'Warm alpine breeze lifts you +4 tiles!' },
  40: { type: 'boulder', delta: -4, label: 'Rolling Boulder', desc: 'Dodge a runaway rock — hop back 4 tiles!' },
  60: { type: 'tailwind', delta: 4, label: 'Thermal Current', desc: 'Rising mountain wind carries you +4 tiles!' },
  82: { type: 'boulder', delta: -4, label: 'Tumbling Stone', desc: 'Watch out below — hop back 4 tiles!' },
  109: { type: 'tailwind', delta: 3, label: 'Summit Thermal', desc: 'Crisp summit gust lifts you +3 tiles!' },
};

MYSTERY_DOOR_TILES.forEach((tileIdx, doorIndex) => {
  SPECIAL_MAP[tileIdx] = {
    type: 'mystery_door',
    doorIndex,
    label: `Mystery Portal #${doorIndex + 1}`,
    desc: 'If your move ends here, it sucks you in and spits you out at a random portal up to 3 portals up or down!',
  };
});

export const SPECIAL_TILES = SPECIAL_MAP;

export const MOUNTAIN_TILES = RAW_POINTS.map((pt) => {
  const surfaceZ = getMountainFrontZ(pt.x, pt.y);
  const z = surfaceZ + (pt.index === TOTAL_TILES - 1 ? 2.8 : 2.35);
  const t = pt.index / (TOTAL_TILES - 1);
  const special = SPECIAL_TILES[pt.index] || null;
  const zone =
    pt.index === TOTAL_TILES - 1
      ? 'summit'
      : pt.index > CLOUD_BAND_END
        ? 'above_clouds'
        : pt.index >= CLOUD_BAND_START
          ? 'clouds'
          : pt.index >= 42
            ? 'alpine'
            : 'foothills';

  return {
    ...pt,
    z,
    surfaceZ,
    x2d: 50 + (pt.x / 38) * 43,
    y2d: 95 - (pt.y / MOUNTAIN_HEIGHT) * 86,
    t,
    zone,
    special,
  };
});

/**
 * Statistically calibrated 60-card bell-curve deck for the 120-tile climb!
 * Forward cards span +1..+10 with heavyweight center at +4 / +5 (mean ~4.98 tiles)
 * and rare exciting extremes (+1 and +10), plus stackable Minus & Double ×2 cards!
 */
export const CARD_BLUEPRINT = [
  { kind: 'move', value: 1, count: 2, title: 'Cautious +1', subtitle: 'One careful tile forward', accent: '#64748B', pocketable: false },
  { kind: 'move', value: 2, count: 3, title: 'Step +2', subtitle: 'Steady alpine footing', accent: '#38BDF8', pocketable: false },
  { kind: 'move', value: 3, count: 5, title: 'Climb +3', subtitle: 'Brisk switchback stride', accent: '#38BDF8', pocketable: false },
  { kind: 'move', value: 4, count: 7, title: 'Stride +4', subtitle: 'Swift mountain pace', accent: '#34D399', pocketable: false },
  { kind: 'move', value: 5, count: 7, title: 'Sprint +5', subtitle: 'Bound up the ledges', accent: '#34D399', pocketable: false },
  { kind: 'move', value: 6, count: 5, title: 'Ridge Dash +6', subtitle: 'Strong cliff surge', accent: '#2DD4BF', pocketable: false },
  { kind: 'move', value: 7, count: 4, title: 'Alpine Leap +7', subtitle: 'Big mountain stride!', accent: '#FBBF24', pocketable: false },
  { kind: 'move', value: 8, count: 3, title: 'Peak Charge +8', subtitle: 'Heroic uphill rush!', accent: '#F59E0B', pocketable: false },
  { kind: 'move', value: 9, count: 2, title: 'Sky Surge +9', subtitle: 'Rare soaring climb!', accent: '#FB923C', pocketable: false },
  { kind: 'move', value: 10, count: 2, title: 'Summit Rocket +10', subtitle: 'Legendary 10-tile boost!', accent: '#F43F5E', pocketable: false },

  { kind: 'back', value: -2, count: 2, title: 'Slip -2', subtitle: 'Loose scree — slide back 2 tiles', accent: '#FB7185', pocketable: false },
  { kind: 'back', value: -3, count: 2, title: 'Slide -3', subtitle: 'Back down 3 tiles', accent: '#FB7185', pocketable: false },

  { kind: 'switch', value: 0, count: 3, title: 'Switch Places!', subtitle: 'Must swap tiles with another climber', accent: '#A78BFA', pocketable: false },

  // Stackable Minus & Counter Cards (tuck in Secret Pocket — always passes to next climber in turn order!)
  { kind: 'give_minus', value: -2, count: 3, title: 'Shove -2', subtitle: 'Pass -2 tiles to next in line (stackable!)', accent: '#FB7185', pocketable: true },
  { kind: 'give_minus', value: -3, count: 3, title: 'Hex -3', subtitle: 'Pass -3 tiles to next in line (stackable!)', accent: '#FB7185', pocketable: true },
  { kind: 'give_minus', value: -4, count: 2, title: 'Avalanche -4', subtitle: 'Pass -4 tiles to next in line (stackable!)', accent: '#F43F5E', pocketable: true },
  { kind: 'give_minus', value: -5, count: 1, title: 'Blizzard -5', subtitle: 'Rare -5 strike to next in line (stackable!)', accent: '#E11D48', pocketable: true },
  { kind: 'double', value: 2, count: 4, title: 'Double ×2', subtitle: 'Double your Move OR multiply any Minus chain!', accent: '#FBBF24', pocketable: true },
  { kind: 'shield', value: 1, count: 2, title: 'Pitons Shield', subtitle: 'Blocks an entire Minus chain or 1 Trapdoor drop', accent: '#5EEAD4', pocketable: true },
];

export const ROYAL_RELICS = [
  { id: 'crown', name: 'Summit Crown', icon: '👑', color: '#FBBF24' },
];

/**
 * 18 rich interactive medieval curiosities across the grand Chess-Hall scale Castle Hall
 * (`50m × 60m × 24m`), West Armory Gallery, East Hearth Salon & Upper Royal Library
 * Balcony (`y = 0` & `y = 5.4m`).
 * Each match randomly turns ONE of these into the hidden latch that slides open
 * the secret stone passage behind the Throne to reveal the Summit Crown!
 */
export const THRONE_PROPS = [
  // Grand Nave / Great Hall Floor (y = 0)
  { id: 'torch_west_south', kind: 'torch', label: 'South-West Iron Torch', room: 'Great Hall', x: -16.4, y: 0, z: 12.5, emptyNote: 'Bolted solidly to the limestone pillar.' },
  { id: 'torch_east_south', kind: 'torch', label: 'South-East Iron Torch', room: 'Great Hall', x: 16.4, y: 0, z: 12.5, emptyNote: 'Crackles warmly, but the sconce does not budge.' },
  { id: 'torch_west_mid', kind: 'torch', label: 'North-West Iron Torch', room: 'Great Hall', x: -16.4, y: 0, z: -6.5, emptyNote: 'Just soot and hammered iron.' },
  { id: 'torch_east_mid', kind: 'torch', label: 'North-East Iron Torch', room: 'Great Hall', x: 16.4, y: 0, z: -6.5, emptyNote: 'A sturdy sconce — no hidden hinge here.' },
  { id: 'armor_nw', kind: 'armor', label: 'Northern Knight Armor', room: 'Great Hall', x: -10.5, y: 0, z: -19.5, emptyNote: 'Hollow steel greaves — nothing inside the visor.' },
  { id: 'armor_ne', kind: 'armor', label: 'Royal Guard Armor', room: 'Great Hall', x: 10.5, y: 0, z: -19.5, emptyNote: 'Its gauntlet is rusted stiff.' },
  { id: 'throne_seat', kind: 'throne', label: 'High Stone Throne', room: 'Great Hall', x: 0, y: 0, z: -22.5, emptyNote: 'Carved alpine granite — no lever under the armrests.' },
  { id: 'statue_lion_l', kind: 'statue', label: 'Left Stone Griffin', room: 'Great Hall', x: -7.6, y: 0, z: -2.0, emptyNote: 'Cold carved stone with weathered wings.' },
  { id: 'statue_lion_r', kind: 'statue', label: 'Right Stone Griffin', room: 'Great Hall', x: 7.6, y: 0, z: -2.0, emptyNote: 'Heavy marble pedestal — solidly anchored.' },
  { id: 'banner_crimson', kind: 'banner', label: 'Crimson Tapestry', room: 'Great Hall', x: -16.8, y: 0, z: 3.0, emptyNote: 'Only bare ashlar stone behind the velvet cloth.' },

  // West Armory Gallery (y = 0)
  { id: 'armory_shield', kind: 'shield', label: 'Heraldic Wall Shield', room: 'West Armory', x: -22.8, y: 0, z: -11.5, emptyNote: 'Mounted cleanly on oak pegs.' },
  { id: 'armory_chest', kind: 'chest', label: 'Iron-Bound War Chest', room: 'West Armory', x: -21.8, y: 0, z: 1.5, emptyNote: 'Filled with old climbing ropes and lanterns.' },

  // East Hearth & Portrait Salon (y = 0)
  { id: 'hearth_mantel', kind: 'fireplace', label: 'Grand Hearth Mantel', room: 'East Hearth', x: 22.8, y: 0, z: -10.5, emptyNote: 'Warm embers glow, but the bricks are solid.' },
  { id: 'portrait_king', kind: 'portrait', label: 'Founder Portrait Frame', room: 'East Hearth', x: 22.8, y: 0, z: 2.5, emptyNote: 'Stares sternly — fixed flat against the wall.' },

  // Upper Royal Library Balcony (reached via Wide Grand Medieval Stone Staircase, y = 5.4m!)
  { id: 'book_west', kind: 'bookshelf', label: 'West Chronicle Shelf', room: 'Upper Library', x: -15.5, y: 5.4, z: 28.4, emptyNote: 'Dusty mountaineering journals — none pull out.' },
  { id: 'book_center', kind: 'bookshelf', label: 'Ancient Atlas Bookcase', room: 'Upper Library', x: -5.2, y: 5.4, z: 29.2, emptyNote: 'Leather-bound maps of distant peaks.' },
  { id: 'globe_stand', kind: 'globe', label: 'Celestial Brass Globe', room: 'Upper Library', x: 5.4, y: 5.4, z: 28.0, emptyNote: 'Spins smoothly on its brass axis, no click.' },
  { id: 'book_east', kind: 'bookshelf', label: 'Royal Archives Shelf', room: 'Upper Library', x: 15.5, y: 5.4, z: 28.4, emptyNote: 'Tightly packed royal decrees.' },
];
