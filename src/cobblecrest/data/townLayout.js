/* ============================================================================
   COBBLECREST — 260m × 260m MULTI-DISTRICT 3D TOWN BLUEPRINT
   True human scale (1 unit = 1m, player height = 1.75m, doors = 2.5m × 1.6m).
   Centered on the Grand Main Plaza (`(0, 0)`) with selectable Play Radii:
     - Compact (`48m`): Main Plaza, Gothic Church, Town Hall & Inner Old Town
     - Medium  (`82m`): + Hillside Mini-Castle, Parks, Old Town Houses & Modern Café
     - Full   (`118m`): Entire 57-building town incl. Modern & Worn-Down Quarters!
   Exports exact visual descriptors + airtight colliders, floors, ramps & doors.
   ============================================================================ */

export const PLAY_RADII = [
  {
    id: 'compact',
    label: 'Compact Plaza',
    radius: 48,
    playersHint: '2–3 players',
    desc: 'Main Square, Gothic Church, Town Hall & close alleys',
  },
  {
    id: 'medium',
    label: 'Old Town & Castle',
    radius: 82,
    playersHint: '3–5 players',
    desc: 'Adds Hillside Castle, Park Pond, Old Town Houses & Modern Café',
  },
  {
    id: 'full',
    label: 'Full Town',
    radius: 118,
    playersHint: '5–8 players',
    desc: 'All 4 quarters: Old Town, Parks, Modern District & Industrial Yard',
  },
];

export const TOWN_DISTRICTS = {
  plaza: { name: 'Grand Main Plaza', accent: '#f59e0b' },
  oldtown: { name: 'Old Town Quarter', accent: '#fb7185' },
  castle: { name: 'Castle Hill', accent: '#a78bfa' },
  park: { name: 'Willow Park', accent: '#34d399' },
  modern: { name: 'East Modern Quarter', accent: '#38bdf8' },
  industrial: { name: 'South Old Dockyards', accent: '#94a3b8' },
};

const WALL_T = 0.48;
const DOOR_W = 1.75;
const DOOR_H = 2.65;

/**
 * Helper to create a clean AABB collider `{ minX, maxX, minY, maxY, minZ, maxZ, tag, doorId? }`
 */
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
 * Generates an ENTERABLE multi-story building with:
 * - Solid exterior walls automatically split cleanly around openable Doorways
 * - Interactive swinging 3D Doors (blocking when closed, passable when opened!)
 * - Multi-story walkable interior floor slabs with exact Stairwell Cutouts
 * - Smooth climbable interior staircases (`ramps`) connecting every story
 * - Optional walkable rooftop / tower lookout ringed with waist-high parapets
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
    floorH = 3.7,
    wallStyle = 'plaster_cream',
    roofStyle = 'terracotta',
    roofType = 'gable', // 'gable' | 'flat_terrace' | 'church' | 'castle'
    doors = ['S'], // array of 'N' | 'S' | 'E' | 'W'
    hasRoofAccess = false,
    balconySide = null, // optional 'N' | 'S' | 'E' | 'W'
  } = spec;

  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const totalWallH = stories * floorH;
  const wallBoxes = [];
  const floorBoxes = [];

  // Ground interior floor slab slightly proud of terrain so interiors feel crisp & clean
  const groundTop = baseY + 0.14;
  out.floors.push(box(x0 + 0.1, x1 - 0.1, baseY, groundTop, z0 + 0.1, z1 - 0.1, { material: 'wood_floor' }));
  floorBoxes.push({ x: cx, y: baseY + 0.07, z: cz, w: w - 0.2, h: 0.14, d: d - 0.2, style: 'wood_floor' });

  // Helper to emit a wall along X or Z, optionally carving a doorway at ground level!
  function addSideWall(side) {
    const hasDoor = doors.includes(side);
    const isNS = side === 'N' || side === 'S';
    const fixedCoord = side === 'N' ? z0 + WALL_T / 2 : side === 'S' ? z1 - WALL_T / 2 : side === 'W' ? x0 + WALL_T / 2 : x1 - WALL_T / 2;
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
      const doorA = mid - DOOR_W / 2;
      const doorB = mid + DOOR_W / 2;
      const doorTop = groundTop + DOOR_H;
      // Left wall jamb, right wall jamb, and lintel above door
      pushSeg(spanStart, doorA, baseY, baseY + totalWallH);
      pushSeg(doorB, spanEnd, baseY, baseY + totalWallH);
      pushSeg(doorA, doorB, doorTop, baseY + totalWallH);

      const doorId = `${id}_door_${side}`;
      const doorObj = {
        id: doorId,
        buildingId: id,
        buildingName: name,
        side,
        x: isNS ? mid : fixedCoord,
        y: groundTop,
        z: isNS ? fixedCoord : mid,
        w: DOOR_W,
        h: DOOR_H,
        isNS,
        defaultOpen: false,
        collider: isNS
          ? box(doorA, doorB, groundTop, doorTop, fixedCoord - 0.22, fixedCoord + 0.22, { tag: 'door', doorId })
          : box(fixedCoord - 0.22, fixedCoord + 0.22, groundTop, doorTop, doorA, doorB, { tag: 'door', doorId }),
      };
      out.doors.push(doorObj);
    }
  }

  addSideWall('N');
  addSideWall('S');
  addSideWall('E');
  addSideWall('W');

  // Interior Staircases & Upper Floor Slabs (with exact stairwell cutouts!)
  const stairW = 1.65;
  const stairRun = Math.min(4.6, Math.max(3.2, d - 3.6));
  const stairX1 = x1 - WALL_T - 0.08;
  const stairX0 = stairX1 - stairW;
  const stairZ0 = cz - stairRun / 2;
  const stairZ1 = cz + stairRun / 2;

  const upperLevels = hasRoofAccess ? stories : Math.max(0, stories - 1);
  for (let lv = 1; lv <= upperLevels; lv += 1) {
    const slabTop = baseY + lv * floorH;
    const slabBot = slabTop - 0.28;
    const prevTop = lv === 1 ? groundTop : baseY + (lv - 1) * floorH;

    // Alternate stair climb direction per floor so multi-story climbs switchback naturally!
    const climbTowardNorth = lv % 2 === 1;
    const ramp = {
      id: `${id}_stair_${lv}`,
      minX: stairX0,
      maxX: stairX1,
      minZ: stairZ0,
      maxZ: stairZ1,
      yStart: prevTop,
      yEnd: slabTop,
      axis: 'z',
      dir: climbTowardNorth ? -1 : 1, // -1: climbs as z goes z1 -> z0; +1: z0 -> z1
    };
    out.ramps.push(ramp);

    // Split upper floor slab cleanly around stairwell cutout!
    const parts = [
      // Main left floor section
      [x0 + WALL_T, stairX0, z0 + WALL_T, z1 - WALL_T],
      // Landing north of stairs
      [stairX0, x1 - WALL_T, z0 + WALL_T, stairZ0],
      // Landing south of stairs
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

  // If building has walkable roof access, add waist-high perimeter parapet walls so players stay safe!
  if (hasRoofAccess) {
    const roofY = baseY + stories * floorH;
    const pH = 1.15;
    const pT = 0.36;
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

  // Optional 2nd-floor exterior decorative/walkable balcony ledge
  const balcony = balconySide
    ? {
        side: balconySide,
        y: baseY + floorH,
        w: Math.min(w * 0.55, 5.2),
        d: 1.6,
      }
    : null;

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
    wallBoxes,
    floorBoxes,
    balcony,
    doors,
  });

  // Add upper-floor & interior hiding/bot waypoints!
  out.waypoints.push({ x: cx - w * 0.15, y: groundTop, z: cz, indoor: true, district });
  if (stories >= 2) {
    out.waypoints.push({ x: cx - w * 0.18, y: baseY + floorH, z: cz, indoor: true, district });
  }
  if (hasRoofAccess) {
    out.waypoints.push({ x: cx - w * 0.18, y: baseY + stories * floorH, z: cz, indoor: false, district });
  }
}

/**
 * Adds a solid exterior handcrafted town building (houses, cafés, apartments, workshops)
 * with exact AABB collider so the town feels genuinely large, varied & lived-in!
 */
function addExteriorBuilding(spec, out) {
  const { id, cx, cz, w, d, h, baseY = 0, district, wallStyle, roofStyle, roofType = 'gable' } = spec;
  out.colliders.push(box(cx - w / 2, cx + w / 2, baseY, baseY + h, cz - d / 2, cz + d / 2, { tag: 'building' }));
  out.exteriorBuildings.push({ id, cx, cz, w, d, h, baseY, district, wallStyle, roofStyle, roofType });
}

/**
 * Generates the entire 260m × 260m Cobblecrest town world deterministically!
 */
export function buildTownLayout() {
  const out = {
    colliders: [],
    floors: [],
    ramps: [],
    doors: [],
    enterableBuildings: [],
    exteriorBuildings: [],
    landmarks: [],
    parks: [],
    lanterns: [],
    trees: [],
    props: [], // benches, crates, barrels, café tables, market stalls
    waypoints: [],
    spawns: [],
  };

  // =========================================================================
  // 1. GRAND CENTRAL PLAZA (`(0, 0)`, 54m × 54m cobblestone main square)
  // =========================================================================
  // Central Tiered Stone Fountain at (0, 0) — iconic landmark & cover in Tag/Archer!
  out.colliders.push(box(-3.6, 3.6, 0, 2.2, -3.6, 3.6, { tag: 'fountain' }));
  out.landmarks.push({ type: 'fountain', x: 0, y: 0, z: 0, radius: 3.6 });

  // GRAND GOTHIC CHURCH (North side of Main Plaza, enterable nave + climbable 15m Bell Tower!)
  compileEnterableBuilding(
    {
      id: 'gothic_church',
      name: 'St. Aurelius Gothic Church',
      district: 'plaza',
      cx: 0,
      cz: -28,
      w: 16,
      d: 22,
      stories: 2,
      floorH: 4.8,
      wallStyle: 'gothic_stone',
      roofStyle: 'slate_blue',
      roofType: 'church',
      doors: ['S', 'E', 'W'],
      hasRoofAccess: true,
    },
    out
  );

  // OLD TOWN HALL (West side of Main Plaza, 2-story enterable council hall + rooftop balcony!)
  compileEnterableBuilding(
    {
      id: 'old_town_hall',
      name: 'Old Town Hall',
      district: 'plaza',
      cx: -29,
      cz: 0,
      w: 15,
      d: 18,
      stories: 2,
      floorH: 3.9,
      wallStyle: 'plaster_ochre',
      roofStyle: 'terracotta',
      roofType: 'flat_terrace',
      doors: ['E', 'S', 'N'],
      hasRoofAccess: true,
      balconySide: 'E',
    },
    out
  );

  // PLAZA MARKET ARCADE & BAKERY (South-East corner of Main Plaza, 2-story enterable!)
  compileEnterableBuilding(
    {
      id: 'plaza_bakery',
      name: 'Golden Hearth Bakery',
      district: 'plaza',
      cx: 28,
      cz: 16,
      w: 12,
      d: 12,
      stories: 2,
      floorH: 3.6,
      wallStyle: 'timber_cream',
      roofStyle: 'terracotta',
      roofType: 'gable',
      doors: ['W', 'N'],
      hasRoofAccess: false,
      balconySide: 'W',
    },
    out
  );

  // =========================================================================
  // 2. HILLSIDE MINI-CASTLE (North-West elevated stone terrace, y = 3.2m!)
  // =========================================================================
  const castleY = 3.2;
  // Walkable Castle Hill Stone Plateau
  out.floors.push(box(-78, -42, 0, castleY, -78, -40, { material: 'castle_plaza' }));
  // Solid stone retaining cliff under the Castle plateau (leave South ramp opening clear!)
  out.colliders.push(box(-78, -42, 0, castleY, -78, -76.5, { tag: 'cliff' }));
  out.colliders.push(box(-78, -76.5, 0, castleY, -78, -40, { tag: 'cliff' }));
  out.colliders.push(box(-43.5, -42, 0, castleY, -78, -40, { tag: 'cliff' }));
  out.colliders.push(box(-78, -63.5, 0, castleY, -41.5, -40, { tag: 'cliff' }));
  out.colliders.push(box(-55.5, -42, 0, castleY, -41.5, -40, { tag: 'cliff' }));
  // Broad Stone Stair Ramp leading cleanly up onto Castle Hill from the Old Town road!
  out.ramps.push({
    id: 'castle_hill_ramp',
    minX: -63.5,
    maxX: -55.5,
    minZ: -40.5,
    maxZ: -31.5,
    yStart: 0,
    yEnd: castleY,
    axis: 'z',
    dir: -1,
  });
  out.landmarks.push({ type: 'castle_plateau', x: -60, y: castleY, z: -59, w: 36, d: 38 });

  // Enterable 3-Story Mini-Castle Keep with Battlement Rooftop!
  compileEnterableBuilding(
    {
      id: 'hillside_castle',
      name: 'Crownwatch Mini-Castle',
      district: 'castle',
      cx: -60,
      cz: -61,
      w: 18,
      d: 18,
      baseY: castleY,
      stories: 3,
      floorH: 3.8,
      wallStyle: 'castle_stone',
      roofStyle: 'slate_blue',
      roofType: 'castle',
      doors: ['S', 'E'],
      hasRoofAccess: true,
    },
    out
  );

  // =========================================================================
  // 3. OLD TOWN QUARTER (North & West — Enterable Multi-Story Townhouses!)
  // =========================================================================
  compileEnterableBuilding(
    {
      id: 'clockmaker_house',
      name: 'Clockmaker’s Townhouse',
      district: 'oldtown',
      cx: -34,
      cz: -36,
      w: 11,
      d: 12,
      stories: 2,
      floorH: 3.6,
      wallStyle: 'plaster_rose',
      roofStyle: 'terracotta',
      roofType: 'gable',
      doors: ['E', 'S'],
      balconySide: 'S',
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'lantern_tavern',
      name: 'The Copper Lantern Tavern',
      district: 'oldtown',
      cx: 32,
      cz: -34,
      w: 13,
      d: 12,
      stories: 2,
      floorH: 3.6,
      wallStyle: 'timber_cream',
      roofStyle: 'warm_slate',
      roofType: 'gable',
      doors: ['S', 'W'],
      balconySide: 'S',
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'bookshop_loft',
      name: 'Cobble Alley Bookshop',
      district: 'oldtown',
      cx: -58,
      cz: -12,
      w: 11,
      d: 12,
      stories: 2,
      floorH: 3.6,
      wallStyle: 'plaster_sage',
      roofStyle: 'terracotta',
      roofType: 'flat_terrace',
      doors: ['E', 'N'],
      hasRoofAccess: true,
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'bellview_inn',
      name: 'Bellview Corner Inn',
      district: 'oldtown',
      cx: 12,
      cz: -68,
      w: 13,
      d: 12,
      stories: 3,
      floorH: 3.5,
      wallStyle: 'plaster_cream',
      roofStyle: 'terracotta',
      roofType: 'gable',
      doors: ['S', 'W'],
    },
    out
  );

  // =========================================================================
  // 4. MODERN QUARTER (East — Enterable Glass Café/Gallery & Sleek Mid-Rises!)
  // =========================================================================
  compileEnterableBuilding(
    {
      id: 'modern_cafe',
      name: 'Atrium Modern Café & Deck',
      district: 'modern',
      cx: 56,
      cz: -6,
      w: 14,
      d: 14,
      stories: 2,
      floorH: 3.9,
      wallStyle: 'modern_glass',
      roofStyle: 'modern_dark',
      roofType: 'flat_terrace',
      doors: ['W', 'S', 'N'],
      hasRoofAccess: true,
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'modern_gallery',
      name: 'Skyline Cube Gallery',
      district: 'modern',
      cx: 86,
      cz: 22,
      w: 14,
      d: 14,
      stories: 2,
      floorH: 4.0,
      wallStyle: 'modern_concrete',
      roofStyle: 'modern_dark',
      roofType: 'flat_terrace',
      doors: ['W', 'N'],
      hasRoofAccess: true,
    },
    out
  );

  // =========================================================================
  // 5. WORN-DOWN INDUSTRIAL DISTRICT (South — Enterable Brick Warehouse Loft!)
  // =========================================================================
  compileEnterableBuilding(
    {
      id: 'old_warehouse',
      name: 'South Yard Brick Warehouse',
      district: 'industrial',
      cx: -14,
      cz: 66,
      w: 18,
      d: 14,
      stories: 2,
      floorH: 4.2,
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
      id: 'repair_shed',
      name: 'Old Tram Depot',
      district: 'industrial',
      cx: 38,
      cz: 74,
      w: 14,
      d: 12,
      stories: 2,
      floorH: 3.8,
      wallStyle: 'worn_concrete',
      roofStyle: 'rust_metal',
      roofType: 'gable',
      doors: ['N', 'W'],
    },
    out
  );

  // =========================================================================
  // 6. 46 VARIED HANDCRAFTED EXTERIOR BUILDINGS ACROSS ALL 4 QUARTERS!
  //    Creates authentic streetscapes, winding alleys, courtyards & skyline!
  // =========================================================================
  const exteriorSpecs = [
    // Inner & Outer Old Town (North & North-West & West)
    { id: 'ot_1', cx: -24, cz: -60, w: 9, d: 11, h: 8.5, district: 'oldtown', wallStyle: 'plaster_cream', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_2', cx: -8, cz: -66, w: 10, d: 10, h: 10.2, district: 'oldtown', wallStyle: 'plaster_rose', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_3', cx: 34, cz: -64, w: 11, d: 10, h: 9.2, district: 'oldtown', wallStyle: 'plaster_ochre', roofStyle: 'warm_slate', roofType: 'gable' },
    { id: 'ot_4', cx: 54, cz: -52, w: 10, d: 12, h: 8.6, district: 'oldtown', wallStyle: 'timber_cream', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_5', cx: -84, cz: -28, w: 10, d: 12, h: 9.4, district: 'oldtown', wallStyle: 'plaster_cream', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_6', cx: -88, cz: -4, w: 11, d: 11, h: 8.2, district: 'oldtown', wallStyle: 'plaster_rose', roofStyle: 'warm_slate', roofType: 'gable' },
    { id: 'ot_7', cx: -86, cz: 20, w: 10, d: 12, h: 10.5, district: 'oldtown', wallStyle: 'timber_cream', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_8', cx: -64, cz: 16, w: 9, d: 10, h: 7.8, district: 'oldtown', wallStyle: 'plaster_ochre', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_9', cx: -32, cz: -90, w: 11, d: 10, h: 9.0, district: 'oldtown', wallStyle: 'plaster_sage', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_10', cx: -8, cz: -94, w: 12, d: 10, h: 11.0, district: 'oldtown', wallStyle: 'plaster_cream', roofStyle: 'slate_blue', roofType: 'gable' },
    { id: 'ot_11', cx: 20, cz: -94, w: 10, d: 11, h: 8.8, district: 'oldtown', wallStyle: 'plaster_rose', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_12', cx: 48, cz: -84, w: 12, d: 10, h: 9.6, district: 'oldtown', wallStyle: 'timber_cream', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_13', cx: 74, cz: -70, w: 11, d: 12, h: 10.4, district: 'oldtown', wallStyle: 'plaster_ochre', roofStyle: 'warm_slate', roofType: 'gable' },
    { id: 'ot_14', cx: -96, cz: -56, w: 11, d: 13, h: 9.5, district: 'oldtown', wallStyle: 'plaster_cream', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_15', cx: -64, cz: -96, w: 12, d: 10, h: 8.6, district: 'oldtown', wallStyle: 'plaster_rose', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_16', cx: 14, cz: -46, w: 8, d: 8, h: 7.6, district: 'oldtown', wallStyle: 'plaster_sage', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ot_17', cx: -16, cz: -48, w: 8, d: 8, h: 8.4, district: 'oldtown', wallStyle: 'timber_cream', roofStyle: 'warm_slate', roofType: 'gable' },
    { id: 'ot_18', cx: 28, cz: -10, w: 10, d: 11, h: 9.0, district: 'plaza', wallStyle: 'plaster_cream', roofStyle: 'terracotta', roofType: 'gable' },

    // Modern Quarter (East & North-East & South-East)
    { id: 'mod_1', cx: 56, cz: -28, w: 12, d: 12, h: 13.5, district: 'modern', wallStyle: 'modern_concrete', roofStyle: 'modern_dark', roofType: 'flat' },
    { id: 'mod_2', cx: 82, cz: -34, w: 14, d: 12, h: 17.5, district: 'modern', wallStyle: 'modern_glass', roofStyle: 'modern_dark', roofType: 'flat' },
    { id: 'mod_3', cx: 88, cz: -8, w: 13, d: 15, h: 15.0, district: 'modern', wallStyle: 'modern_concrete', roofStyle: 'modern_dark', roofType: 'flat' },
    { id: 'mod_4', cx: 56, cz: 22, w: 12, d: 11, h: 11.8, district: 'modern', wallStyle: 'modern_glass', roofStyle: 'modern_dark', roofType: 'flat' },
    { id: 'mod_5', cx: 58, cz: 46, w: 14, d: 12, h: 14.0, district: 'modern', wallStyle: 'modern_concrete', roofStyle: 'modern_dark', roofType: 'flat' },
    { id: 'mod_6', cx: 88, cz: 50, w: 14, d: 14, h: 18.5, district: 'modern', wallStyle: 'modern_glass', roofStyle: 'modern_dark', roofType: 'flat' },
    { id: 'mod_7', cx: 108, cz: 8, w: 12, d: 16, h: 16.0, district: 'modern', wallStyle: 'modern_concrete', roofStyle: 'modern_dark', roofType: 'flat' },
    { id: 'mod_8', cx: 106, cz: -26, w: 12, d: 14, h: 14.5, district: 'modern', wallStyle: 'modern_glass', roofStyle: 'modern_dark', roofType: 'flat' },
    { id: 'mod_9', cx: 78, cz: 78, w: 13, d: 12, h: 12.2, district: 'modern', wallStyle: 'modern_concrete', roofStyle: 'modern_dark', roofType: 'flat' },
    { id: 'mod_10', cx: 96, cz: -56, w: 12, d: 12, h: 13.0, district: 'modern', wallStyle: 'modern_concrete', roofStyle: 'modern_dark', roofType: 'flat' },

    // Worn-Down / Old Industrial & Tenement District (South & South-West)
    { id: 'ind_1', cx: 14, cz: 56, w: 11, d: 10, h: 8.8, district: 'industrial', wallStyle: 'worn_brick', roofStyle: 'rust_metal', roofType: 'flat' },
    { id: 'ind_2', cx: -40, cz: 62, w: 12, d: 11, h: 9.5, district: 'industrial', wallStyle: 'worn_concrete', roofStyle: 'rust_metal', roofType: 'flat' },
    { id: 'ind_3', cx: -64, cz: 58, w: 14, d: 12, h: 8.2, district: 'industrial', wallStyle: 'worn_brick', roofStyle: 'rust_metal', roofType: 'gable' },
    { id: 'ind_4', cx: -86, cz: 50, w: 12, d: 13, h: 10.0, district: 'industrial', wallStyle: 'worn_concrete', roofStyle: 'rust_metal', roofType: 'flat' },
    { id: 'ind_5', cx: -38, cz: 88, w: 15, d: 12, h: 9.2, district: 'industrial', wallStyle: 'worn_brick', roofStyle: 'rust_metal', roofType: 'gable' },
    { id: 'ind_6', cx: -10, cz: 94, w: 14, d: 12, h: 11.0, district: 'industrial', wallStyle: 'worn_concrete', roofStyle: 'rust_metal', roofType: 'flat' },
    { id: 'ind_7', cx: 18, cz: 92, w: 12, d: 13, h: 8.6, district: 'industrial', wallStyle: 'worn_brick', roofStyle: 'rust_metal', roofType: 'flat' },
    { id: 'ind_8', cx: 52, cz: 98, w: 14, d: 11, h: 9.4, district: 'industrial', wallStyle: 'worn_brick', roofStyle: 'rust_metal', roofType: 'gable' },
    { id: 'ind_9', cx: -68, cz: 86, w: 13, d: 12, h: 8.8, district: 'industrial', wallStyle: 'worn_concrete', roofStyle: 'rust_metal', roofType: 'flat' },
    { id: 'ind_10', cx: 10, cz: 32, w: 9, d: 9, h: 7.4, district: 'plaza', wallStyle: 'plaster_ochre', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ind_11', cx: -14, cz: 34, w: 10, d: 9, h: 8.2, district: 'plaza', wallStyle: 'plaster_rose', roofStyle: 'terracotta', roofType: 'gable' },
    { id: 'ind_12', cx: 36, cz: 42, w: 10, d: 10, h: 8.4, district: 'industrial', wallStyle: 'worn_brick', roofStyle: 'rust_metal', roofType: 'gable' },
  ];
  for (const eb of exteriorSpecs) {
    addExteriorBuilding(eb, out);
  }

  // =========================================================================
  // 7. IDYLLIC TOWN PARKS (Willow Pond Park SW & Promenade Park NE)
  // =========================================================================
  out.parks.push(
    { id: 'willow_park', x: -46, z: 32, w: 28, d: 28, hasPond: true, hasGazebo: true },
    { id: 'north_garden', x: 40, z: -8, w: 12, d: 16, hasPond: false, hasGazebo: false },
    { id: 'east_green', x: 76, z: -12, w: 14, d: 16, hasPond: false, hasGazebo: false }
  );
  // Park Gazebo pillars (walk-through open stone gazebo!)
  out.landmarks.push({ type: 'gazebo', x: -50, y: 0, z: 36, radius: 3.4 });

  // =========================================================================
  // 8. STREET LANTERNS, TREES, CRATES, MARKET STALLS & BENCHES
  // =========================================================================
  const lanternCoords = [
    [-11, -11], [11, -11], [-11, 11], [11, 11],
    [-19, -22], [19, -22], [-19, 22], [19, 22],
    [-40, -14], [-40, 14], [40, -20], [40, 22],
    [-36, 38], [-58, 42], [-22, 48], [24, 48],
    [0, -50], [-48, -32], [68, 6], [68, -20],
    [0, 52], [-28, 76], [24, 76], [70, 34],
    [-72, 2], [-72, -38], [44, -46], [0, -80],
  ];
  for (const [lx, lz] of lanternCoords) {
    out.lanterns.push({ x: lx, y: 0, z: lz, modern: lx > 44 });
  }
  // Castle hill courtyard lanterns!
  out.lanterns.push({ x: -51, y: castleY, z: -48, modern: false });
  out.lanterns.push({ x: -69, y: castleY, z: -48, modern: false });

  // Cozy trees across parks, plaza edges, streets & outer ring (never blocking doors or stairs!)
  const treeCoords = [
    [-38, 24, 'oak'], [-56, 26, 'willow'], [-54, 42, 'oak'], [-36, 40, 'blossom'],
    [-46, 22, 'oak'], [-34, 30, 'willow'], [40, -12, 'blossom'], [40, -2, 'oak'],
    [74, -14, 'oak'], [78, -6, 'blossom'], [-18, -14, 'blossom'], [18, -14, 'blossom'],
    [-18, 14, 'oak'], [18, 14, 'oak'], [-46, -24, 'pine'], [-74, -34, 'pine'],
    [-76, -68, 'pine'], [-44, -76, 'pine'], [4, -82, 'oak'], [-44, -74, 'pine'],
    [42, -74, 'oak'], [68, -48, 'oak'], [72, 8, 'blossom'], [72, 36, 'oak'],
    [-26, 48, 'oak'], [22, 46, 'oak'], [-52, 74, 'pine'], [4, 78, 'oak'],
    [-98, -20, 'pine'], [-98, 10, 'oak'], [102, 34, 'oak'], [100, -44, 'pine'],
    [-82, 72, 'pine'], [64, 68, 'oak'], [30, 104, 'pine'], [-24, 108, 'pine'],
  ];
  for (const [tx, tz, kind] of treeCoords) {
    out.trees.push({ x: tx, y: 0, z: tz, kind });
  }

  // Playful cover & town life props (crates in worn-down district, market stalls in plaza, park benches!)
  const crateStacks = [
    [-26, 56], [-4, 54], [24, 64], [-28, 74], [2, 80], [26, 82], [-50, 70], [48, 62],
  ];
  for (const [cx, cz] of crateStacks) {
    out.colliders.push(box(cx - 1.1, cx + 1.1, 0, 1.5, cz - 1.1, cz + 1.1, { tag: 'crate' }));
    out.props.push({ type: 'crates', x: cx, y: 0, z: cz });
  }

  const marketStalls = [
    [-9, -15, 0], [9, -15, 0], [16, 4, Math.PI / 2], [-15, 16, 0],
  ];
  for (const [mx, mz, rot] of marketStalls) {
    out.colliders.push(box(mx - 1.5, mx + 1.5, 0, 1.1, mz - 1.0, mz + 1.0, { tag: 'stall' }));
    out.props.push({ type: 'stall', x: mx, y: 0, z: mz, rot });
  }

  const benches = [
    [-7, 0, Math.PI / 2], [7, 0, -Math.PI / 2], [0, 7, 0], [0, -7, Math.PI],
    [-42, 34, 0.4], [-54, 30, -0.5], [40, -6, Math.PI / 2], [74, -10, 0],
  ];
  for (const [bx, bz, rot] of benches) {
    out.props.push({ type: 'bench', x: bx, y: 0, z: bz, rot });
  }

  // =========================================================================
  // 9. OUTDOOR WAYPOINTS & PLAYER SPAWN POINTS (CLEAN, UNOBSTRUCTED)
  // =========================================================================
  const streetPts = [
    // Inner Plaza Ring (r < 24m)
    [0, 12], [12, 0], [-12, 0], [0, -12], [14, 14], [-14, 14], [14, -14], [-14, -14],
    // Compact Radius Ring (r ~ 30..44m)
    [-20, -28], [20, -26], [-24, 24], [24, 28], [38, 4], [-42, 4], [0, 26], [0, -44],
    // Medium Radius Ring (r ~ 50..76m)
    [-42, -26], [-56, -34], [-60, -46], [42, -20], [44, 14], [44, 32],
    [-46, 32], [-34, 48], [0, 48], [24, 52], [68, -16], [68, 10], [-72, 2],
    [20, -52], [-38, -52], [46, -42],
    // Full Town Outer Ring (r ~ 82..108m)
    [-76, -16], [-74, 34], [-52, 74], [4, 78], [52, 74], [74, 36],
    [98, 6], [96, -18], [62, -68], [0, -82], [-48, -82], [-80, -44],
  ];
  for (const [wx, wz] of streetPts) {
    const wy = wx >= -77 && wx <= -43 && wz >= -77 && wz <= -41 ? castleY : 0;
    out.waypoints.push({ x: wx, y: wy, z: wz, indoor: false, district: 'street' });
  }

  // Primary player spawns arranged cleanly around the Grand Main Plaza!
  out.spawns = [
    { x: 0, y: 0, z: 11, yaw: Math.PI },
    { x: 11, y: 0, z: 0, yaw: -Math.PI / 2 },
    { x: -11, y: 0, z: 0, yaw: Math.PI / 2 },
    { x: 0, y: 0, z: -11, yaw: 0 },
    { x: 10, y: 0, z: 10, yaw: -Math.PI * 0.75 },
    { x: -10, y: 0, z: 10, yaw: Math.PI * 0.75 },
    { x: 10, y: 0, z: -10, yaw: -Math.PI * 0.25 },
    { x: -10, y: 0, z: -10, yaw: Math.PI * 0.25 },
  ];

  return out;
}

export const TOWN_LAYOUT = buildTownLayout();
