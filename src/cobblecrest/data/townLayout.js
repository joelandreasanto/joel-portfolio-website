/* ============================================================================
   COBBLECREST — 440m × 440m EUROPEAN ALPINE TOWN & CITY BLUEPRINT
   True human scale (1 unit = 1m, player = 1.75m, doors = 2.65m × 1.8m).
   - 14 deeply enterable multi-story landmarks & houses (Gothic Cathedral with
     climbable 22m Bell Tower, Old Town Hall with Clock Tower, Crownwatch 3-story
     Hillside Castle at y = 6.4m, Old Town taverns/shops, Modern Glass Atrium &
     Gallery, South Brick Warehouse, Old Tram Depot & Canal Foundry!)
   - 122 tightly-grouped architectural rowhouses, shops, modern mid-rises &
     weathered industrial factories forming REAL streets, narrow Old Town alleys,
     courtyards, a flowing stone-walled town canal with 3 arched bridges, and
     idyllic parks!
   - Programmatic doorway, road, bridge & building clearance guards guarantee
     ZERO trees or props ever block a door or clip into a building!
   - 12 hidden glowing Discoverable Town Relics tucked in towers, courtyards & alleys!
   ============================================================================ */

export const PLAY_RADII = [
  {
    id: 'compact',
    label: 'Compact Old Town',
    radius: 68,
    playersHint: '2–3 players',
    desc: 'Grand Main Plaza, Gothic Cathedral, Town Hall & intimate Old Town alleys',
  },
  {
    id: 'medium',
    label: 'Town Core & Castle',
    radius: 128,
    playersHint: '3–6 players',
    desc: 'Adds Hillside Castle, Canal Bridges, Willow Park, Modern Atrium & Brick Warehouse',
  },
  {
    id: 'full',
    label: 'Full Alpine City',
    radius: 192,
    playersHint: '5–10 players',
    desc: 'All 136 buildings across Old Town, Castle Hill, Parks, Modern Quarter & Dockyards',
  },
];

export const TOWN_DISTRICTS = {
  plaza: { name: 'Grand Main Plaza', accent: '#f59e0b' },
  oldtown: { name: 'Medieval Old Town', accent: '#fb7185' },
  castle: { name: 'Crownwatch Castle Hill', accent: '#a78bfa' },
  park: { name: 'Willow Pond Park', accent: '#34d399' },
  modern: { name: 'East Modern Quarter', accent: '#38bdf8' },
  industrial: { name: 'South Old Dockyards', accent: '#94a3b8' },
};

const WALL_T = 0.5;
const DOOR_W = 1.85;
const DOOR_H = 2.7;

function box(minX, maxX, minY, maxY, minZ, maxZ, extra = {}) {
  return {
    minX: Math.min(minX, maxX),
    maxX: Math.max(minX, maxX),
    minY: Math.min(minY, maxY),
    maxY: Math.max(minY, maxY),
    minZ: Math.min(minZ, maxZ),
    maxZ: Math.max(minZ, maxZ),
    ...extra,
  };
}

/**
 * Compiles an ENTERABLE multi-story building with:
 * - Walls automatically split around openable hinged Doorways
 * - Walkable interior floor slabs with exact Stairwell Cutouts
 * - Smooth climbable staircases connecting every level (up to roof/belfry!)
 * - Optional perimeter roof parapets & architectural metadata
 */
function compileEnterableBuilding(spec, out) {
  const {
    id,
    name,
    district,
    cx,
    cz,
    w,
    d,
    baseY = 0,
    stories = 2,
    floorH = 3.8,
    wallStyle = 'plaster_cream',
    roofStyle = 'terracotta',
    roofType = 'gable', // 'gable' | 'flat_terrace' | 'cathedral' | 'castle' | 'townhall' | 'sawtooth'
    doors = ['S'],
    hasRoofAccess = false,
    balconySide = null,
    shutterColor = '#2f5d4b',
    awningColor = null,
    signIcon = null,
  } = spec;

  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const totalWallH = stories * floorH;
  const wallBoxes = [];
  const floorBoxes = [];

  const groundTop = baseY + 0.16;
  out.floors.push(box(x0 + 0.1, x1 - 0.1, baseY, groundTop, z0 + 0.1, z1 - 0.1, { material: 'wood_floor' }));
  floorBoxes.push({ x: cx, y: baseY + 0.08, z: cz, w: w - 0.2, h: 0.16, d: d - 0.2, style: 'wood_floor' });

  function addSideWall(side) {
    const hasDoor = doors.includes(side);
    const isNS = side === 'N' || side === 'S';
    const fixedCoord =
      side === 'N'
        ? z0 + WALL_T / 2
        : side === 'S'
          ? z1 - WALL_T / 2
          : side === 'W'
            ? x0 + WALL_T / 2
            : x1 - WALL_T / 2;
    const spanStart = isNS ? x0 : z0;
    const spanEnd = isNS ? x1 : z1;
    const mid = (spanStart + spanEnd) * 0.5;

    const pushSeg = (sA, sB, yA, yB) => {
      if (sB - sA < 0.08 || yB - yA < 0.08) return;
      const b = isNS
        ? box(sA, sB, yA, yB, fixedCoord - WALL_T / 2, fixedCoord + WALL_T / 2, { tag: 'wall' })
        : box(fixedCoord - WALL_T / 2, fixedCoord + WALL_T / 2, yA, yB, sA, sB, { tag: 'wall' });
      out.colliders.push(b);
      wallBoxes.push({
        x: (b.minX + b.maxX) * 0.5,
        y: (b.minY + b.maxY) * 0.5,
        z: (b.minZ + b.maxZ) * 0.5,
        w: b.maxX - b.minX,
        h: b.maxY - b.minY,
        d: b.maxZ - b.minZ,
        style: wallStyle,
      });
    };

    if (!hasDoor) {
      pushSeg(spanStart, spanEnd, baseY, baseY + totalWallH);
    } else {
      const doorW = roofType === 'cathedral' && side === 'S' ? 2.8 : DOOR_W;
      const doorH = roofType === 'cathedral' && side === 'S' ? 3.8 : DOOR_H;
      const doorA = mid - doorW / 2;
      const doorB = mid + doorW / 2;
      const doorTop = groundTop + doorH;
      pushSeg(spanStart, doorA, baseY, baseY + totalWallH);
      pushSeg(doorB, spanEnd, baseY, baseY + totalWallH);
      pushSeg(doorA, doorB, doorTop, baseY + totalWallH);

      const doorId = `${id}_door_${side}`;
      const outwardX = side === 'E' ? 1 : side === 'W' ? -1 : 0;
      const outwardZ = side === 'S' ? 1 : side === 'N' ? -1 : 0;

      out.doors.push({
        id: doorId,
        buildingId: id,
        buildingName: name,
        side,
        x: isNS ? mid : fixedCoord,
        y: groundTop,
        z: isNS ? fixedCoord : mid,
        outwardX,
        outwardZ,
        w: doorW,
        h: doorH,
        isNS,
        defaultOpen: false,
        collider: isNS
          ? box(doorA, doorB, groundTop, doorTop, fixedCoord - 0.24, fixedCoord + 0.24, { tag: 'door', doorId })
          : box(fixedCoord - 0.24, fixedCoord + 0.24, groundTop, doorTop, doorA, doorB, { tag: 'door', doorId }),
      });
    }
  }

  addSideWall('N');
  addSideWall('S');
  addSideWall('E');
  addSideWall('W');

  // Interior Staircases & Upper Floor Slabs with exact stairwell cutouts
  const stairW = 1.75;
  const stairRun = Math.min(5.4, Math.max(3.4, d - 4.0));
  const stairX1 = x1 - WALL_T - 0.1;
  const stairX0 = stairX1 - stairW;
  const stairZ0 = cz - stairRun / 2;
  const stairZ1 = cz + stairRun / 2;

  const upperLevels = hasRoofAccess ? stories : Math.max(0, stories - 1);
  for (let lv = 1; lv <= upperLevels; lv += 1) {
    const slabTop = baseY + lv * floorH;
    const slabBot = slabTop - 0.3;
    const prevTop = lv === 1 ? groundTop : baseY + (lv - 1) * floorH;
    const climbTowardNorth = lv % 2 === 1;

    out.ramps.push({
      id: `${id}_stair_${lv}`,
      minX: stairX0,
      maxX: stairX1,
      minZ: stairZ0,
      maxZ: stairZ1,
      yStart: prevTop,
      yEnd: slabTop,
      axis: 'z',
      dir: climbTowardNorth ? -1 : 1,
    });

    const parts = [
      [x0 + WALL_T, stairX0, z0 + WALL_T, z1 - WALL_T],
      [stairX0, x1 - WALL_T, z0 + WALL_T, stairZ0],
      [stairX0, x1 - WALL_T, stairZ1, z1 - WALL_T],
    ];
    const isRoofDeck = lv === stories && hasRoofAccess;
    for (const [ax, bx, az, bz] of parts) {
      if (bx - ax < 0.25 || bz - az < 0.25) continue;
      out.floors.push(box(ax, bx, slabBot, slabTop, az, bz, { material: isRoofDeck ? 'stone_terrace' : 'wood_floor' }));
      floorBoxes.push({
        x: (ax + bx) * 0.5,
        y: (slabBot + slabTop) * 0.5,
        z: (az + bz) * 0.5,
        w: bx - ax,
        h: slabTop - slabBot,
        d: bz - az,
        style: isRoofDeck ? 'stone_terrace' : 'wood_floor',
      });
    }
  }

  if (hasRoofAccess) {
    const roofY = baseY + stories * floorH;
    const pH = 1.2;
    const pT = 0.4;
    const parapets = [
      box(x0, x1, roofY, roofY + pH, z0, z0 + pT, { tag: 'parapet' }),
      box(x0, x1, roofY, roofY + pH, z1 - pT, z1, { tag: 'parapet' }),
      box(x0, x0 + pT, roofY, roofY + pH, z0, z1, { tag: 'parapet' }),
      box(x1 - pT, x1, roofY, roofY + pH, z0, z1, { tag: 'parapet' }),
    ];
    for (const pb of parapets) {
      out.colliders.push(pb);
      wallBoxes.push({
        x: (pb.minX + pb.maxX) * 0.5,
        y: (pb.minY + pb.maxY) * 0.5,
        z: (pb.minZ + pb.maxZ) * 0.5,
        w: pb.maxX - pb.minX,
        h: pb.maxY - pb.minY,
        d: pb.maxZ - pb.minZ,
        style: roofType === 'castle' ? 'castle_stone' : wallStyle,
      });
    }
  }

  out.enterableBuildings.push({
    id,
    name,
    district,
    cx,
    cz,
    w,
    d,
    baseY,
    stories,
    floorH,
    totalWallH,
    wallStyle,
    roofStyle,
    roofType,
    hasRoofAccess,
    balconySide,
    shutterColor,
    awningColor,
    signIcon,
    wallBoxes,
    floorBoxes,
    doors,
  });

  // Register footprint for strict tree/prop clearance checks!
  out.footprints.push(box(x0, x1, baseY, baseY + totalWallH, z0, z1, { id }));

  out.waypoints.push({ x: cx - w * 0.16, y: groundTop, z: cz, indoor: true, district });
  if (stories >= 2) {
    out.waypoints.push({ x: cx - w * 0.18, y: baseY + floorH, z: cz, indoor: true, district });
  }
  if (hasRoofAccess) {
    out.waypoints.push({ x: cx - w * 0.18, y: baseY + stories * floorH, z: cz, indoor: false, district });
  }
}

/**
 * Adds a richly detailed exterior building with footprint registration & collider.
 */
function addExteriorBuilding(spec, out) {
  const {
    id,
    cx,
    cz,
    w,
    d,
    h,
    baseY = 0,
    district,
    wallStyle,
    roofStyle,
    roofType = 'gable', // 'gable' | 'hip' | 'stepped' | 'flat' | 'sawtooth'
    jettied = false,
    shutterColor = '#2f5d4b',
    awningColor = null,
    chimney = true,
    dormers = false,
    smokestack = false,
    balconies = false,
    facing = 'S',
  } = spec;

  const b = box(cx - w / 2, cx + w / 2, baseY, baseY + h, cz - d / 2, cz + d / 2, { tag: 'building', id });
  out.colliders.push(b);
  out.footprints.push(b);
  out.exteriorBuildings.push({
    id,
    cx,
    cz,
    w,
    d,
    h,
    baseY,
    district,
    wallStyle,
    roofStyle,
    roofType,
    jettied,
    shutterColor,
    awningColor,
    chimney,
    dormers,
    smokestack,
    balconies,
    facing,
  });
}

/**
 * Builds a complete, authentic row of touching European townhouses / shops / apartments
 * along an X or Z block segment, automatically varying heights, styles, roofs & details!
 */
function addTownRow(
  {
    prefix,
    axis, // 'x' | 'z'
    fixedCoord,
    start,
    end,
    depth,
    district,
    seedStart = 1,
    facing = 'S',
  },
  out
) {
  const oldWalls = ['timber_cream', 'plaster_cream', 'plaster_ochre', 'plaster_rose', 'plaster_sage', 'plaster_terracotta', 'gothic_stone'];
  const oldRoofs = ['terracotta', 'terracotta_dark', 'slate_blue', 'warm_slate', 'copper_patina'];
  const shutters = ['#264d3f', '#6b2737', '#2b4560', '#7c4d2b', '#3f523a'];
  const awnings = ['#c83e3b', '#2b6cb0', '#2f855a', '#b7791f', null, null];
  const modWalls = ['modern_glass', 'modern_concrete', 'modern_limestone', 'modern_slate'];
  const indWalls = ['worn_brick', 'worn_concrete', 'worn_plaster'];

  let cursor = start;
  let idx = 0;
  while (cursor < end - 6.5) {
    const hHash = (seedStart + idx * 17) % 100;
    const span = Math.min(end - cursor, district === 'modern' ? 11 + (hHash % 5) : 7.4 + (hHash % 4) * 1.15);
    if (span < 6.0) break;
    const mid = cursor + span * 0.5;
    const jitterD = depth + ((hHash % 3) - 1) * 0.9;

    let wallStyle;
    let roofStyle;
    let roofType;
    let height;
    let jettied = false;
    let dormers = false;
    let smokestack = false;
    let balconies = false;

    if (district === 'oldtown' || district === 'plaza') {
      wallStyle = oldWalls[(seedStart + idx * 3) % oldWalls.length];
      roofStyle = oldRoofs[(seedStart + idx * 5) % oldRoofs.length];
      roofType = idx % 4 === 1 ? 'stepped' : idx % 3 === 0 ? 'hip' : 'gable';
      height = 7.6 + ((seedStart + idx * 7) % 6) * 1.15;
      jettied = idx % 2 === 0;
      dormers = roofType === 'gable' && idx % 2 === 1;
    } else if (district === 'modern') {
      wallStyle = modWalls[(seedStart + idx * 3) % modWalls.length];
      roofStyle = 'modern_dark';
      roofType = 'flat';
      height = 12.5 + ((seedStart + idx * 11) % 6) * 2.4;
      balconies = true;
    } else {
      wallStyle = indWalls[(seedStart + idx * 3) % indWalls.length];
      roofStyle = idx % 2 === 0 ? 'rust_metal' : 'warm_slate';
      roofType = idx % 3 === 0 ? 'sawtooth' : idx % 2 === 0 ? 'flat' : 'gable';
      height = 7.8 + ((seedStart + idx * 5) % 4) * 1.6;
      smokestack = idx % 5 === 2;
    }

    const cx = axis === 'x' ? mid : fixedCoord;
    const cz = axis === 'x' ? fixedCoord : mid;
    const w = axis === 'x' ? span - 0.12 : jitterD;
    const d = axis === 'x' ? jitterD : span - 0.12;

    addExteriorBuilding(
      {
        id: `${prefix}_${idx}`,
        cx,
        cz,
        w,
        d,
        h: height,
        district,
        wallStyle,
        roofStyle,
        roofType,
        jettied,
        shutterColor: shutters[(seedStart + idx) % shutters.length],
        awningColor: district === 'oldtown' || district === 'plaza' ? awnings[(seedStart + idx) % awnings.length] : null,
        chimney: district !== 'modern',
        dormers,
        smokestack,
        balconies,
        facing,
      },
      out
    );

    cursor += span + (district === 'oldtown' ? 0.18 : 2.4);
    idx += 1;
  }
}

export function buildTownLayout() {
  const out = {
    colliders: [],
    floors: [],
    ramps: [],
    doors: [],
    footprints: [],
    enterableBuildings: [],
    exteriorBuildings: [],
    roads: [],
    alleys: [],
    canal: { x: 64, width: 13.5, zMin: -215, zMax: 215 },
    bridges: [],
    landmarks: [],
    parks: [],
    lanterns: [],
    stringLights: [],
    trees: [],
    props: [],
    relics: [],
    waypoints: [],
    spawns: [],
  };

  // =========================================================================
  // 1. REAL STREET NETWORK, ALLEYWAYS & TOWN CANAL + 3 ARCHED BRIDGES
  // =========================================================================
  out.roads = [
    // East-West Grand Civic Avenue (Old Town -> Main Plaza -> Canal Bridge -> Modern Quarter)
    { x: 0, z: 0, w: 370, d: 11.5, style: 'cobble_main' },
    // South Civic Avenue (Park -> South Plaza -> Iron Bridge -> Modern South)
    { x: 0, z: 68, w: 340, d: 10.5, style: 'cobble_worn' },
    // North Old Town Boulevard (Castle Gate -> Behind Cathedral -> North Canal Bridge -> Modern North)
    { x: 10, z: -78, w: 320, d: 10.0, style: 'cobble_main' },
    // Outer North Ring Lane
    { x: -12, z: -136, w: 260, d: 8.5, style: 'cobble_alley' },
    // Outer South Industrial Yard Road
    { x: 0, z: 132, w: 290, d: 10.5, style: 'asphalt_worn' },
    // North-South West Cathedral & Park Avenue
    { x: -24, z: -8, w: 9.0, d: 310, style: 'cobble_main' },
    // North-South East Cathedral & Canal Quay Avenue
    { x: 24, z: -8, w: 9.0, d: 310, style: 'cobble_main' },
    // West Old Town Spine (South-West Park -> West Old Town -> Castle Approach!)
    { x: -64, z: -14, w: 9.0, d: 280, style: 'cobble_alley' },
    // Far West Old Town Lane
    { x: -124, z: -4, w: 8.5, d: 250, style: 'cobble_alley' },
    // Modern Quarter Boulevard (East of Canal!)
    { x: 112, z: -6, w: 12.0, d: 280, style: 'modern_asphalt' },
    // Outer Modern Avenue
    { x: 162, z: -6, w: 10.0, d: 240, style: 'modern_asphalt' },
  ];

  // Intimate Medieval Old Town Alleyways (3.8–4.4m wide, with overhead glowing string-lights!)
  out.alleys = [
    { x: -94, z: -26, w: 4.4, d: 84, style: 'cobble_alley' },
    { x: -44, z: -42, w: 4.2, d: 66, style: 'cobble_alley' },
    { x: 42, z: -42, w: 4.2, d: 68, style: 'cobble_alley' },
    { x: 0, z: 36, w: 5.0, d: 52, style: 'cobble_alley' },
    { x: -94, z: -108, w: 115, d: 4.4, style: 'cobble_alley' },
    { x: 6, z: -108, w: 86, d: 4.4, style: 'cobble_alley' },
  ];

  // Canal Water Channel Collider (prevents falling off the quay into deep water except on bridges!)
  const canal = out.canal;
  const bridgeZs = [-78, 0, 68];
  const bridgeHalfD = 5.4;
  // Add canal bank barriers between bridges
  const canalSegs = [
    [canal.zMin, bridgeZs[0] - bridgeHalfD],
    [bridgeZs[0] + bridgeHalfD, bridgeZs[1] - bridgeHalfD],
    [bridgeZs[1] + bridgeHalfD, bridgeZs[2] - bridgeHalfD],
    [bridgeZs[2] + bridgeHalfD, canal.zMax],
  ];
  for (const [zA, zB] of canalSegs) {
    out.colliders.push(box(canal.x - canal.width / 2, canal.x + canal.width / 2, -2, 1.35, zA, zB, { tag: 'canal' }));
  }

  // 3 Walkable Arched Stone / Iron Canal Bridges!
  for (let i = 0; i < bridgeZs.length; i += 1) {
    const bz = bridgeZs[i];
    const isIron = i === 2;
    out.bridges.push({
      id: `canal_bridge_${i}`,
      x: canal.x,
      z: bz,
      w: canal.width + 4.0,
      d: 10.2,
      archH: 1.05,
      style: isIron ? 'iron' : 'stone',
    });
    // Flat walkable deck floor across the bridge + waist-high stone/iron bridge railings!
    out.floors.push(box(canal.x - canal.width / 2 - 2.5, canal.x + canal.width / 2 + 2.5, 0, 0.45, bz - 4.8, bz + 4.8, { material: 'cobble' }));
    out.colliders.push(box(canal.x - canal.width / 2 - 1.5, canal.x + canal.width / 2 + 1.5, 0, 1.45, bz - 5.2, bz - 4.65, { tag: 'bridge_rail' }));
    out.colliders.push(box(canal.x - canal.width / 2 - 1.5, canal.x + canal.width / 2 + 1.5, 0, 1.45, bz + 4.65, bz + 5.2, { tag: 'bridge_rail' }));
  }

  // =========================================================================
  // 2. GRAND MAIN PLAZA & MONUMENTAL LANDMARKS (GOTHIC CATHEDRAL & TOWN HALL!)
  // =========================================================================
  // Ornate Tiered Fountain right at (0, 0)
  out.colliders.push(box(-4.2, 4.2, 0, 2.4, -4.2, 4.2, { tag: 'fountain' }));
  out.landmarks.push({ type: 'fountain', x: 0, y: 0, z: 0, radius: 4.2 });

  // MONUMENTAL GOTHIC CATHEDRAL (Bordeaux / Notre-Dame / Sagrada-inspired twin-spire cathedral!)
  // Footprint 24m × 38m, soaring 52m twin open-tracery towers, flying buttresses, rose window & climbable belfry!
  compileEnterableBuilding(
    {
      id: 'gothic_cathedral',
      name: 'Cathédrale Saint-Aurèle',
      district: 'plaza',
      cx: 0,
      cz: -44,
      w: 24,
      d: 36,
      stories: 3,
      floorH: 5.2,
      wallStyle: 'gothic_stone',
      roofStyle: 'slate_blue',
      roofType: 'cathedral',
      doors: ['S', 'E', 'W'],
      hasRoofAccess: true,
    },
    out
  );

  // OLD TOWN HALL (Rathaus — West face of Grand Main Plaza, stepped gable, arcade & Astronomical Clock Tower!)
  compileEnterableBuilding(
    {
      id: 'old_town_hall',
      name: 'Old Town Hall & Clock Tower',
      district: 'plaza',
      cx: -40,
      cz: -18,
      w: 16,
      d: 20,
      stories: 2,
      floorH: 4.2,
      wallStyle: 'plaster_ochre',
      roofStyle: 'terracotta',
      roofType: 'townhall',
      doors: ['E', 'S', 'N'],
      hasRoofAccess: true,
      balconySide: 'E',
    },
    out
  );

  // GOLDEN HEARTH BAKERY (South-East Main Plaza corner, half-timbered with striped awning!)
  compileEnterableBuilding(
    {
      id: 'plaza_bakery',
      name: 'Golden Hearth Bakery',
      district: 'plaza',
      cx: 38,
      cz: 18,
      w: 13,
      d: 13,
      stories: 2,
      floorH: 3.7,
      wallStyle: 'timber_cream',
      roofStyle: 'terracotta',
      roofType: 'gable',
      doors: ['W', 'N'],
      awningColor: '#c83e3b',
      shutterColor: '#264d3f',
    },
    out
  );

  // =========================================================================
  // 3. HILLSIDE MEDIEVAL MINI-CASTLE CITADEL (ELEVATED AT y = 6.4m!)
  // =========================================================================
  const castleY = 6.4;
  // Elevated Rocky Castle Plateau (-126..-74, -124..-72)
  out.floors.push(box(-126, -74, 0, castleY, -124, -72, { material: 'castle_plaza' }));
  // Retaining cliff walls around plateau (leaving South grand ramp entrance x ∈ [-104, -94] open!)
  out.colliders.push(box(-126, -74, 0, castleY, -124, -122, { tag: 'cliff' }));
  out.colliders.push(box(-126, -124, 0, castleY, -124, -72, { tag: 'cliff' }));
  out.colliders.push(box(-76, -74, 0, castleY, -124, -72, { tag: 'cliff' }));
  out.colliders.push(box(-126, -104, 0, castleY, -74, -72, { tag: 'cliff' }));
  out.colliders.push(box(-94, -74, 0, castleY, -74, -72, { tag: 'cliff' }));
  // Broad Grand Stone Stairway Ramp climbing from Old Town (z = -54, y = 0) to Castle Gate (z = -72, y = 6.4m)!
  out.ramps.push({
    id: 'castle_hill_ramp',
    minX: -104,
    maxX: -94,
    minZ: -72.5,
    maxZ: -54.5,
    yStart: 0,
    yEnd: castleY,
    axis: 'z',
    dir: -1,
  });
  out.landmarks.push({ type: 'castle_plateau', x: -100, y: castleY, z: -98, w: 52, d: 52 });

  // 3-Story Enterable Stone Castle Keep + Battlement Summit Watchtower (y = 6.4 -> 18.4m!)
  compileEnterableBuilding(
    {
      id: 'hillside_castle',
      name: 'Crownwatch Citadel Keep',
      district: 'castle',
      cx: -100,
      cz: -102,
      w: 20,
      d: 20,
      baseY: castleY,
      stories: 3,
      floorH: 4.0,
      wallStyle: 'castle_stone',
      roofStyle: 'slate_blue',
      roofType: 'castle',
      doors: ['S', 'E', 'W'],
      hasRoofAccess: true,
    },
    out
  );

  // =========================================================================
  // 4. 10 MORE ENTERABLE MULTI-STORY HOUSES, TAVERNS, CAFÉS & WAREHOUSES!
  // =========================================================================
  compileEnterableBuilding(
    {
      id: 'lantern_tavern',
      name: 'The Copper Lantern Tavern',
      district: 'oldtown',
      cx: 40,
      cz: -22,
      w: 14,
      d: 14,
      stories: 2,
      floorH: 3.7,
      wallStyle: 'timber_cream',
      roofStyle: 'warm_slate',
      roofType: 'gable',
      doors: ['W', 'S'],
      awningColor: '#b7791f',
      shutterColor: '#6b2737',
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'clockmaker_house',
      name: 'Clockmaker’s Rowhouse',
      district: 'oldtown',
      cx: -44,
      cz: -56,
      w: 12,
      d: 13,
      stories: 2,
      floorH: 3.6,
      wallStyle: 'plaster_rose',
      roofStyle: 'terracotta',
      roofType: 'gable',
      doors: ['E', 'S'],
      shutterColor: '#2b4560',
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'bookshop_loft',
      name: 'Cobble Alley Bookshop',
      district: 'oldtown',
      cx: -82,
      cz: -18,
      w: 12,
      d: 14,
      stories: 2,
      floorH: 3.7,
      wallStyle: 'plaster_sage',
      roofStyle: 'terracotta',
      roofType: 'flat_terrace',
      doors: ['E', 'S'],
      hasRoofAccess: true,
      awningColor: '#2f855a',
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'bellview_inn',
      name: 'Bellview Spire Inn',
      district: 'oldtown',
      cx: 0,
      cz: -96,
      w: 15,
      d: 13,
      stories: 3,
      floorH: 3.6,
      wallStyle: 'plaster_cream',
      roofStyle: 'terracotta_dark',
      roofType: 'gable',
      doors: ['S', 'E', 'W'],
      shutterColor: '#6b2737',
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'apothecary_house',
      name: 'Old Bridge Apothecary',
      district: 'oldtown',
      cx: 40,
      cz: -96,
      w: 13,
      d: 13,
      stories: 2,
      floorH: 3.7,
      wallStyle: 'timber_cream',
      roofStyle: 'copper_patina',
      roofType: 'flat_terrace',
      doors: ['S', 'W'],
      hasRoofAccess: true,
    },
    out
  );

  // EAST MODERN QUARTER ENTERABLE LANDMARKS (East of Canal!)
  compileEnterableBuilding(
    {
      id: 'modern_cafe',
      name: 'Canal Atrium Café & Sky-Deck',
      district: 'modern',
      cx: 90,
      cz: -22,
      w: 16,
      d: 16,
      stories: 2,
      floorH: 4.1,
      wallStyle: 'modern_glass',
      roofStyle: 'modern_dark',
      roofType: 'flat_terrace',
      doors: ['W', 'S', 'E'],
      hasRoofAccess: true,
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'modern_gallery',
      name: 'Skyline Cube Art Gallery',
      district: 'modern',
      cx: 136,
      cz: 24,
      w: 16,
      d: 16,
      stories: 3,
      floorH: 4.0,
      wallStyle: 'modern_concrete',
      roofStyle: 'modern_dark',
      roofType: 'flat_terrace',
      doors: ['W', 'N'],
      hasRoofAccess: true,
    },
    out
  );

  // SOUTH WORN-DOWN INDUSTRIAL DOCKYARD ENTERABLE LANDMARKS
  compileEnterableBuilding(
    {
      id: 'old_warehouse',
      name: 'South Yard Brick Warehouse',
      district: 'industrial',
      cx: -10,
      cz: 92,
      w: 20,
      d: 16,
      stories: 2,
      floorH: 4.4,
      wallStyle: 'worn_brick',
      roofStyle: 'rust_metal',
      roofType: 'flat_terrace',
      doors: ['N', 'E', 'W'],
      hasRoofAccess: true,
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'tram_depot',
      name: 'Old Municipal Tram Depot',
      district: 'industrial',
      cx: 38,
      cz: 96,
      w: 16,
      d: 14,
      stories: 2,
      floorH: 4.0,
      wallStyle: 'worn_concrete',
      roofStyle: 'rust_metal',
      roofType: 'sawtooth',
      doors: ['N', 'W'],
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'canal_foundry',
      name: 'Canal Ironworks Loft',
      district: 'industrial',
      cx: 92,
      cz: 96,
      w: 16,
      d: 14,
      stories: 2,
      floorH: 4.1,
      wallStyle: 'worn_brick',
      roofStyle: 'rust_metal',
      roofType: 'flat_terrace',
      doors: ['N', 'W', 'E'],
      hasRoofAccess: true,
    },
    out
  );

  // =========================================================================
  // 5. DENSE ARCHITECTURAL STREET ROWS (~122 VARIED BUILDINGS FORMING REAL ALLEYS!)
  // =========================================================================
  // Old Town Rows (touching shoulder-to-shoulder along cobbled streets & alleys!)
  addTownRow({ prefix: 'ot_south_plaza_w', axis: 'x', fixedCoord: 26, start: -36, end: -6, depth: 10, district: 'plaza', seedStart: 3, facing: 'N' }, out);
  addTownRow({ prefix: 'ot_south_plaza_e', axis: 'x', fixedCoord: 26, start: 6, end: 22, depth: 10, district: 'plaza', seedStart: 11, facing: 'N' }, out);
  addTownRow({ prefix: 'ot_mid_south_w', axis: 'x', fixedCoord: 48, start: -24, end: -6, depth: 11, district: 'oldtown', seedStart: 19, facing: 'S' }, out);
  addTownRow({ prefix: 'ot_mid_south_e', axis: 'x', fixedCoord: 48, start: 6, end: 46, depth: 11, district: 'oldtown', seedStart: 27, facing: 'S' }, out);

  // Old Town West & North-West Medieval Quarter
  addTownRow({ prefix: 'ot_w_row1', axis: 'z', fixedCoord: -54, start: -68, end: -36, depth: 10, district: 'oldtown', seedStart: 31, facing: 'E' }, out);
  addTownRow({ prefix: 'ot_w_row2', axis: 'z', fixedCoord: -78, start: -64, end: -34, depth: 10, district: 'oldtown', seedStart: 43, facing: 'E' }, out);
  addTownRow({ prefix: 'ot_w_row3', axis: 'z', fixedCoord: -108, start: -46, end: 26, depth: 11, district: 'oldtown', seedStart: 51, facing: 'E' }, out);
  addTownRow({ prefix: 'ot_w_row4', axis: 'z', fixedCoord: -140, start: -112, end: 52, depth: 12, district: 'oldtown', seedStart: 59, facing: 'E' }, out);
  addTownRow({ prefix: 'ot_w_row5', axis: 'x', fixedCoord: 18, start: -102, end: -72, depth: 10, district: 'oldtown', seedStart: 67, facing: 'N' }, out);

  // Old Town North & Cathedral District
  addTownRow({ prefix: 'ot_n_row1', axis: 'x', fixedCoord: -96, start: -66, end: -16, depth: 11, district: 'oldtown', seedStart: 73, facing: 'S' }, out);
  addTownRow({ prefix: 'ot_n_row2', axis: 'x', fixedCoord: -120, start: -64, end: 46, depth: 11, district: 'oldtown', seedStart: 81, facing: 'S' }, out);
  addTownRow({ prefix: 'ot_n_row3', axis: 'x', fixedCoord: -154, start: -116, end: 44, depth: 12, district: 'oldtown', seedStart: 93, facing: 'S' }, out);
  addTownRow({ prefix: 'ot_e_cath', axis: 'z', fixedCoord: 36, start: -66, end: -36, depth: 10, district: 'oldtown', seedStart: 101, facing: 'W' }, out);
  addTownRow({ prefix: 'ot_canal_w', axis: 'z', fixedCoord: 48, start: -66, end: -34, depth: 8.5, district: 'oldtown', seedStart: 109, facing: 'E' }, out);

  // East Modern Quarter (Tall Glass & Architectural Concrete Towers along Wide Boulevards!)
  addTownRow({ prefix: 'mod_canal_n', axis: 'z', fixedCoord: 88, start: -132, end: -40, depth: 13, district: 'modern', seedStart: 121, facing: 'W' }, out);
  addTownRow({ prefix: 'mod_canal_s', axis: 'z', fixedCoord: 88, start: 14, end: 54, depth: 13, district: 'modern', seedStart: 133, facing: 'W' }, out);
  addTownRow({ prefix: 'mod_blvd_n', axis: 'z', fixedCoord: 136, start: -134, end: -14, depth: 14, district: 'modern', seedStart: 147, facing: 'W' }, out);
  addTownRow({ prefix: 'mod_blvd_s', axis: 'z', fixedCoord: 136, start: 42, end: 118, depth: 14, district: 'modern', seedStart: 159, facing: 'W' }, out);
  addTownRow({ prefix: 'mod_outer_e', axis: 'z', fixedCoord: 178, start: -102, end: 88, depth: 14, district: 'modern', seedStart: 171, facing: 'W' }, out);

  // South Worn-Down / Old Industrial Dockyards (Brick Tenements, Sawtooth Factories & Smokestacks!)
  addTownRow({ prefix: 'ind_w_yard', axis: 'x', fixedCoord: 114, start: -124, end: -34, depth: 13, district: 'industrial', seedStart: 185, facing: 'N' }, out);
  addTownRow({ prefix: 'ind_mid_s', axis: 'x', fixedCoord: 150, start: -112, end: 118, depth: 14, district: 'industrial', seedStart: 197, facing: 'N' }, out);
  addTownRow({ prefix: 'ind_sw_row', axis: 'z', fixedCoord: -132, start: 58, end: 112, depth: 12, district: 'industrial', seedStart: 211, facing: 'E' }, out);

  // =========================================================================
  // 6. IDYLLIC TOWN PARKS, DUCK POND, GAZEBO & WATER TOWER
  // =========================================================================
  out.parks.push(
    { id: 'willow_park', x: -78, z: 68, w: 66, d: 54, hasPond: true, hasGazebo: true },
    { id: 'modern_esplanade', x: 112, z: -48, w: 18, d: 28, hasPond: false, hasGazebo: false },
    { id: 'cathedral_cloister', x: -20, z: -64, w: 10, d: 14, hasPond: false, hasGazebo: false }
  );
  out.landmarks.push({ type: 'gazebo', x: -86, y: 0, z: 78, radius: 4.2 });
  // Rusted Industrial Steel Water Tower in the South Yard!
  out.landmarks.push({ type: 'water_tower', x: 16, y: 0, z: 118 });
  out.colliders.push(box(13.5, 18.5, 0, 12, 115.5, 120.5, { tag: 'water_tower' }));

  // =========================================================================
  // 7. OVERHEAD GLOWING ALLEY STRING-LIGHTS & STREET LANTERNS
  // =========================================================================
  out.stringLights = [
    { x1: -16, z1: 20, x2: -4, z2: 20, y: 6.2 },
    { x1: 6, z1: 20, x2: 22, z2: 20, y: 6.2 },
    { x1: -48, z1: -46, x2: -38, z2: -46, y: 6.0 },
    { x1: -48, z1: -32, x2: -38, z2: -32, y: 6.0 },
    { x1: 36, z1: -44, x2: 46, z2: -44, y: 6.0 },
    { x1: 36, z1: -58, x2: 46, z2: -58, y: 6.0 },
    { x1: -100, z1: -30, x2: -86, z2: -30, y: 5.8 },
    { x1: -100, z1: -10, x2: -86, z2: -10, y: 5.8 },
    { x1: -20, z1: -84, x2: 20, z2: -84, y: 6.4 },
    { x1: -6, z1: 36, x2: 6, z2: 36, y: 5.8 },
    { x1: -6, z1: 50, x2: 6, z2: 50, y: 5.8 },
  ];

  // =========================================================================
  // 8. STRICT AUTOMATED CLEARANCE GUARD FOR TREES, LANTERNS & PROPS!
  //    Guarantees ZERO trees or props EVER stand in front of a door, inside
  //    a building, inside the canal, or on a bridge/staircase!
  // =========================================================================
  function isClearForOutdoorProp(x, z, radius = 2.0, allowOnRoad = false) {
    // 1. Strict 5.8m doorway front-clearance zone!
    for (const d of out.doors) {
      const distDoor = Math.hypot(x - d.x, z - d.z);
      if (distDoor < 5.8) return false;
      const frontX = d.x + d.outwardX * 3.2;
      const frontZ = d.z + d.outwardZ * 3.2;
      if (Math.hypot(x - frontX, z - frontZ) < 4.5) return false;
    }
    // 2. Keep all building footprints + margin clear!
    for (const fp of out.footprints) {
      if (x >= fp.minX - radius && x <= fp.maxX + radius && z >= fp.minZ - radius && z <= fp.maxZ + radius) {
        return false;
      }
    }
    // 3. Keep canal water & bridges clear!
    if (x >= canal.x - canal.width / 2 - 2.4 && x <= canal.x + canal.width / 2 + 2.4) return false;
    // 4. Keep fountain & Castle plateau ramp clear!
    if (Math.hypot(x, z) < 7.5) return false;
    if (x >= -128 && x <= -72 && z >= -126 && z <= -50) return false;
    // 5. Keep roads clear unless explicitly placing curbside lamps
    if (!allowOnRoad) {
      for (const rd of out.roads) {
        if (Math.abs(x - rd.x) < rd.w / 2 + 1.2 && Math.abs(z - rd.z) < rd.d / 2 + 1.2) {
          return false;
        }
      }
    }
    return true;
  }

  // Place Street Lanterns cleanly along plaza perimeter, roads, canal quays & Castle Courtyard!
  const lanternCandidates = [];
  for (let a = 0; a < 12; a += 1) {
    const ang = (a / 12) * Math.PI * 2;
    lanternCandidates.push([Math.cos(ang) * 19.5, Math.sin(ang) * 19.5, false]);
  }
  for (let z = -150; z <= 140; z += 26) {
    lanternCandidates.push([54.5, z, false]); // West Canal Quay lamps
    lanternCandidates.push([73.5, z, true]); // East Modern Canal Quay lamps
    lanternCandidates.push([-30, z, false]);
    lanternCandidates.push([104, z, true]);
  }
  for (let x = -150; x <= 160; x += 28) {
    lanternCandidates.push([x, -7.2, x > 64]);
    lanternCandidates.push([x, 7.2, x > 64]);
    lanternCandidates.push([x, -84.5, x > 64]);
    lanternCandidates.push([x, 74.5, x > 64]);
  }
  for (const [lx, lz, modern] of lanternCandidates) {
    if (isClearForOutdoorProp(lx, lz, 1.1, true)) {
      out.lanterns.push({ x: lx, y: 0, z: lz, modern });
    }
  }
  // Castle Hill Courtyard Lanterns
  out.lanterns.push(
    { x: -112, y: castleY, z: -84, modern: false },
    { x: -88, y: castleY, z: -84, modern: false },
    { x: -112, y: castleY, z: -116, modern: false },
    { x: -88, y: castleY, z: -116, modern: false }
  );

  // Lush Willow Park trees + Town Plaza & Boulevard trees (100% filtered by strict clearance guard!)
  const treeKinds = ['oak', 'blossom', 'willow', 'pine'];
  let tSeed = 4201;
  const tRand = () => {
    tSeed = (tSeed * 16807) % 2147483647;
    return (tSeed - 1) / 2147483646;
  };
  // Dense idyllic Willow Pond Park grove
  for (let i = 0; i < 42; i += 1) {
    const tx = -108 + tRand() * 62;
    const tz = 44 + tRand() * 48;
    if (Math.hypot(tx + 72, tz - 66) < 11.5) continue; // Keep duck pond clear
    if (Math.hypot(tx + 86, tz - 78) < 7.0) continue; // Keep gazebo clear
    if (isClearForOutdoorProp(tx, tz, 2.4, false)) {
      out.trees.push({ x: tx, y: 0, z: tz, kind: treeKinds[i % 3] });
    }
  }
  // Outer town greenbelt & boulevard ornamentals
  for (let i = 0; i < 75; i += 1) {
    const a = (i / 75) * Math.PI * 2 + 0.11;
    const rad = i < 25 ? 28 + (i % 5) * 18 : 148 + (i % 4) * 14;
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad;
    if (isClearForOutdoorProp(tx, tz, 2.6, false)) {
      out.trees.push({ x: tx, y: 0, z: tz, kind: treeKinds[(i * 3) % 4] });
    }
  }

  // Cozy Plaza Market Stalls, Outdoor Café Bistro Sets, Park Benches & Industrial Crate Stacks
  const stallSpots = [
    [-12, -14, 0], [12, -14, 0], [-14, 12, 0.3], [14, 12, -0.3],
    [16, -6, Math.PI / 2], [-16, 4, Math.PI / 2],
  ];
  for (const [mx, mz, rot] of stallSpots) {
    if (isClearForOutdoorProp(mx, mz, 1.4, true)) {
      out.colliders.push(box(mx - 1.5, mx + 1.5, 0, 1.15, mz - 1.0, mz + 1.0, { tag: 'stall' }));
      out.props.push({ type: 'stall', x: mx, y: 0, z: mz, rot });
    }
  }

  const crateSpots = [
    [-26, 84], [10, 82], [24, 108], [-24, 114], [52, 86], [78, 108], [106, 86], [-48, 104], [4, 120],
  ];
  for (const [cx, cz] of crateSpots) {
    if (isClearForOutdoorProp(cx, cz, 1.5, false)) {
      out.colliders.push(box(cx - 1.2, cx + 1.2, 0, 1.55, cz - 1.2, cz + 1.2, { tag: 'crate' }));
      out.props.push({ type: 'crates', x: cx, y: 0, z: cz });
    }
  }

  const benchSpots = [
    [-7.5, 0, Math.PI / 2], [7.5, 0, -Math.PI / 2], [0, 7.5, 0], [0, -7.5, Math.PI],
    [-70, 56, 0.4], [-80, 70, -0.5], [-66, 76, 1.1], [54, -24, Math.PI / 2], [54, 24, Math.PI / 2],
  ];
  for (const [bx, bz, rot] of benchSpots) {
    out.props.push({ type: 'bench', x: bx, y: 0, z: bz, rot });
  }

  // =========================================================================
  // 9. 12 HIDDEN DISCOVERABLE TOWN RELICS (REWARDS EXPLORATION & CLIMBING!)
  // =========================================================================
  out.relics = [
    { id: 'relic_cathedral', name: 'Bell-Tower Golden Rose', x: -3, y: 15.8, z: -44 },
    { id: 'relic_castle', name: 'Crownwatch Summit Seal', x: -102, y: 18.6, z: -102 },
    { id: 'relic_townhall', name: 'Astronomer’s Key', x: -42, y: 8.6, z: -18 },
    { id: 'relic_gazebo', name: 'Willow Pond Chalice', x: -86, y: 0.9, z: 78 },
    { id: 'relic_bakery', name: 'Baker’s Brass Bell', x: 36, y: 3.9, z: 18 },
    { id: 'relic_tavern', name: 'Copper Lantern Crest', x: 38, y: 3.9, z: -22 },
    { id: 'relic_bookshop', name: 'Rooftop Folio', x: -84, y: 7.6, z: -18 },
    { id: 'relic_modern_cafe', name: 'Atrium Glass Prism', x: 88, y: 8.4, z: -22 },
    { id: 'relic_gallery', name: 'Skyline Sculpture Star', x: 134, y: 12.2, z: 24 },
    { id: 'relic_warehouse', name: 'Dockyard Lantern', x: -12, y: 9.0, z: 92 },
    { id: 'relic_foundry', name: 'Ironworks Gear Emblem', x: 90, y: 8.4, z: 96 },
    { id: 'relic_bridge', name: 'Old Canal Medallion', x: 64, y: 0.7, z: -78 },
  ];

  // =========================================================================
  // 10. STREET WAYPOINTS & CLEAN PLAZA SPAWNS
  // =========================================================================
  const streetPts = [
    // Inner Plaza & Compact Old Town (r < 64m)
    [0, 12], [12, 0], [-12, 0], [0, -12], [16, 14], [-16, 14], [16, -16], [-16, -16],
    [-24, -36], [24, -36], [-24, 34], [24, 34], [0, 36], [-44, 0], [44, 0], [-44, -36],
    // Town Core & Castle Ring (r = 65..122m)
    [64, 0], [64, -78], [64, 68], [-64, 0], [-64, -44], [-98, -78], [-64, 54],
    [-76, 68], [0, -78], [-36, -78], [36, -78], [0, 68], [-32, 68], [34, 68],
    [112, 0], [112, -48], [112, 48], [-116, -18], [-116, 28],
    // Full Alpine City Outer Ring (r = 123..184m)
    [112, -108], [112, 108], [162, 0], [162, -64], [162, 64],
    [0, -136], [-64, -136], [44, -136], [0, 132], [-64, 132], [64, 132], [-124, -64], [-124, 72],
  ];
  for (const [wx, wz] of streetPts) {
    const wy = wx >= -124 && wx <= -76 && wz >= -122 && wz <= -74 ? castleY : 0;
    out.waypoints.push({ x: wx, y: wy, z: wz, indoor: false, district: 'street' });
  }

  out.spawns = [
    { x: 0, y: 0, z: 12, yaw: Math.PI },
    { x: 12, y: 0, z: 0, yaw: -Math.PI / 2 },
    { x: -12, y: 0, z: 0, yaw: Math.PI / 2 },
    { x: 0, y: 0, z: -12, yaw: 0 },
    { x: 11, y: 0, z: 11, yaw: -Math.PI * 0.75 },
    { x: -11, y: 0, z: 11, yaw: Math.PI * 0.75 },
    { x: 11, y: 0, z: -11, yaw: -Math.PI * 0.25 },
    { x: -11, y: 0, z: -11, yaw: Math.PI * 0.25 },
  ];

  return out;
}

export const TOWN_LAYOUT = buildTownLayout();
