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
  9: { type: 'catapult', target: 20, label: 'Meadow Catapult', desc: 'Springs upward — launches you to Circle 20!' },
  25: { type: 'catapult', target: 36, label: 'Timber Catapult', desc: 'Flings you high up the cliff to Circle 36!' },
  46: { type: 'catapult', target: 58, label: 'Canyon Catapult', desc: 'Soaring arc across the ridge to Circle 58!' },
  69: { type: 'catapult', target: 80, label: 'Cloud-Bound Catapult', desc: 'Launches you toward the mist at Circle 80!' },
  88: { type: 'catapult', target: 98, label: 'Sky-Piercer Catapult', desc: 'Catapults you straight above the clouds (Circle 98)!' },
  103: { type: 'catapult', target: 111, label: 'Summit Catapult', desc: 'Big boost right toward the Castle (Circle 111)!' },

  // 8 Hinged Trapdoors — visibly swing open & drop you down the cliff!
  16: { type: 'trapdoor', target: 5, label: 'Foothill Trapdoor', desc: 'Hatch snaps open — tumble back to Circle 5!' },
  34: { type: 'trapdoor', target: 22, label: 'Terrace Trapdoor', desc: 'False stone drops you down to Circle 22!' },
  51: { type: 'trapdoor', target: 39, label: 'Canyon Trapdoor', desc: 'Floor gives way — slide down to Circle 39!' },
  62: { type: 'trapdoor', target: 50, label: 'Ridge Trapdoor', desc: 'Cliff hatch drops you down to Circle 50!' },
  78: { type: 'trapdoor', target: 67, label: 'Precipice Trapdoor', desc: 'Tumble down the rock face to Circle 67!' },
  90: { type: 'trapdoor', target: 79, label: 'Cloud Trapdoor', desc: 'Mist-hidden hatch drops you to Circle 79!' },
  101: { type: 'trapdoor', target: 91, label: 'Glacier Trapdoor', desc: 'Icy hatch bounces you back to Circle 91!' },
  116: { type: 'trapdoor', target: 105, label: 'Royal Moat Trapdoor', desc: 'So close to the Castle! Drop to Circle 105!' },

  // Playful Updraft Pinwheels & Rolling Boulders
  23: { type: 'tailwind', delta: 4, label: 'Valley Updraft', desc: 'Warm alpine breeze lifts you +4 circles!' },
  40: { type: 'boulder', delta: -4, label: 'Rolling Boulder', desc: 'Dodge a runaway rock — hop back 4 circles!' },
  60: { type: 'tailwind', delta: 4, label: 'Thermal Current', desc: 'Rising mountain wind carries you +4 circles!' },
  82: { type: 'boulder', delta: -4, label: 'Tumbling Stone', desc: 'Watch out below — hop back 4 circles!' },
  109: { type: 'tailwind', delta: 3, label: 'Summit Thermal', desc: 'Crisp summit gust lifts you +3 circles!' },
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
 * Balanced 48-card deck tuned for the 120-tile climb with illustrated card metadata.
 */
export const CARD_BLUEPRINT = [
  { kind: 'move', value: 2, count: 2, title: 'Step +2', subtitle: 'Steady alpine footing', accent: '#38BDF8', pocketable: false },
  { kind: 'move', value: 3, count: 4, title: 'Climb +3', subtitle: 'Brisk switchback stride', accent: '#38BDF8', pocketable: false },
  { kind: 'move', value: 4, count: 7, title: 'Stride +4', subtitle: 'Swift mountain pace', accent: '#34D399', pocketable: false },
  { kind: 'move', value: 5, count: 7, title: 'Sprint +5', subtitle: 'Bound up the ledges', accent: '#34D399', pocketable: false },
  { kind: 'move', value: 6, count: 6, title: 'Ridge Dash +6', subtitle: 'Big mountain surge!', accent: '#FBBF24', pocketable: false },
  { kind: 'move', value: 8, count: 3, title: 'Peak Leap +8', subtitle: 'Heroic summit jump!', accent: '#F59E0B', pocketable: false },

  { kind: 'back', value: -2, count: 2, title: 'Slip -2', subtitle: 'Loose scree underfoot', accent: '#FB7185', pocketable: false },
  { kind: 'back', value: -3, count: 2, title: 'Slide -3', subtitle: 'Back down the trail', accent: '#FB7185', pocketable: false },
  { kind: 'back', value: -4, count: 1, title: 'Tumble -4', subtitle: 'Watch your footing!', accent: '#F43F5E', pocketable: false },

  { kind: 'switch', value: 0, count: 3, title: 'Switch Places!', subtitle: 'Must swap circles with another climber', accent: '#A78BFA', pocketable: false },

  { kind: 'give_minus', value: -3, count: 3, title: 'Hex -3', subtitle: 'Send a rival 3 steps back (combo with ×2!)', accent: '#FB7185', pocketable: true },
  { kind: 'give_minus', value: -4, count: 2, title: 'Avalanche -4', subtitle: 'Blast a rival 4 steps back (combo with ×2!)', accent: '#F43F5E', pocketable: true },
  { kind: 'double', value: 2, count: 4, title: 'Double ×2', subtitle: 'Double your next Move OR double a Minus attack!', accent: '#FBBF24', pocketable: true },
  { kind: 'shield', value: 1, count: 2, title: 'Pitons Shield', subtitle: 'Blocks the next rival Minus or Trapdoor drop', accent: '#5EEAD4', pocketable: true },
];

export const ROYAL_RELICS = [
  { id: 'crown', name: 'Sunburst Crown', icon: '👑', color: '#FBBF24' },
  { id: 'scepter', name: 'Glacier Scepter', icon: '🪄', color: '#38BDF8' },
  { id: 'chalice', name: 'Cloud Chalice', icon: '🏆', color: '#FB7185' },
  { id: 'key', name: 'Starlight Key', icon: '🗝️', color: '#A78BFA' },
  { id: 'compass', name: 'Summit Compass', icon: '🧭', color: '#34D399' },
];

export const THRONE_PROPS = [
  { id: 'chest_left', label: 'Gilded Treasure Chest', x: -7.5, z: -2.2 },
  { id: 'chest_right', label: 'Ivory Relic Coffer', x: 7.5, z: -2.2 },
  { id: 'armor_left', label: 'Pastel Knight Armor', x: -8.2, z: 4.5 },
  { id: 'armor_right', label: 'Guard Halberd Stand', x: 8.2, z: 4.5 },
  { id: 'throne', label: 'Grand Alpine Throne', x: 0, z: -8.2 },
  { id: 'banner_left', label: 'Coral Velvet Tapestry', x: -8.6, z: -7.4 },
  { id: 'banner_right', label: 'Sky-Blue Royal Banner', x: 8.6, z: -7.4 },
  { id: 'urn_center', label: 'Carved Marble Pedestal', x: 0, z: 5.8 },
];
