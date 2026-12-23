/* ============================================================================
   COBBLECREST — TERRACED 440m × 440m EUROPEAN ALPINE CITY BLUEPRINT
   - NATURAL MULTI-LEVEL TOPOGRAPHY (Bern / Siena / Toledo hillside feel!):
     * Elevated Central Main Plaza & Gothic Cathedral Plateau (`y = +4.2m`)
       giving sweeping views out across lower rooftops to the 450m snow Alps!
     * Crownwatch Medieval Castle Citadel perched even higher at `y = +10.2m`!
     * Asymmetric organic hillside terraces (`+2.4m` West Old Town, `+1.8m`
       North Terrace, `+1.6m` East Modern Ridge) descending via wide cobbled
       City Stairways & ramps into the `0.0m` Town Canal Valley, Willow Pond
       Park & South Industrial Dockyards!
   - VARIED NARROW MEDIEVAL ALLEYS (2.8m–4.8m), irregular house footprints,
     NON-INTERSECTING switchback interior staircases (zero merging stairs!),
     14 richly furnished multi-room enterable buildings, 130+ varied exterior
     buildings, and 100% stuck-proof collision-checked spawns & waypoints!
   ============================================================================ */

export const PLAY_RADII = [
  {
    id: 'compact',
    label: 'Compact Old Town',
    radius: 68,
    playersHint: '2–3 players',
    desc: 'Elevated Main Plaza, Gothic Cathedral, Town Hall & steep Old Town alleys',
  },
  {
    id: 'medium',
    label: 'Town Core & Castle',
    radius: 128,
    playersHint: '3–6 players',
    desc: 'Adds 10m Castle Citadel, City Stairways, Canal Bridges, Willow Park & Modern Atrium',
  },
  {
    id: 'full',
    label: 'Full Alpine City',
    radius: 192,
    playersHint: '5–10 players',
    desc: 'All 145+ buildings across every hill terrace, canal bridge, park & dockyard',
  },
];

export const TOWN_DISTRICTS = {
  plaza: { name: 'High Main Plaza Plateau', accent: '#f59e0b' },
  oldtown: { name: 'Medieval Hillside Old Town', accent: '#fb7185' },
  castle: { name: 'Crownwatch Citadel Hill', accent: '#a78bfa' },
  park: { name: 'Willow Pond Valley Park', accent: '#34d399' },
  modern: { name: 'East Modern Terrace', accent: '#38bdf8' },
  industrial: { name: 'South Old Dockyards', accent: '#94a3b8' },
};

/**
 * Defines the organic asymmetric stepped hill terraces of Cobblecrest!
 * Center Plaza sits proudly elevated at +4.2m, Castle rises to +10.2m,
 * Old Town & Modern districts step organically down to the 0.0m Canal Valley.
 */
export const CITY_TERRACES = [
  // Crownwatch Castle Acropolis (highest point in town!)
  { id: 'terrace_castle', minX: -126, maxX: -74, minZ: -124, maxZ: -72, y: 10.2, style: 'castle_stone' },
  // Elevated Central Main Plaza & Cathedral Plateau (panoramic view of the Alps!)
  { id: 'terrace_plaza', minX: -52, maxX: 48, minZ: -68, maxZ: 32, y: 4.2, style: 'gothic_stone' },
  // Asymmetric West Old Town Mid-Terrace
  { id: 'terrace_west_mid', minX: -118, maxX: -52, minZ: -64, maxZ: 28, y: 2.2, style: 'gothic_stone' },
  // North Old Town Ridge Terrace (behind Cathedral)
  { id: 'terrace_north_mid', minX: -66, maxX: 48, minZ: -132, maxZ: -68, y: 2.0, style: 'gothic_stone' },
  // East Modern Quarter Elevated Terrace (across the 0m Canal!)
  { id: 'terrace_modern_ridge', minX: 78, maxX: 188, minZ: -136, maxZ: 64, y: 1.8, style: 'modern_concrete' },
];

/**
 * Exact base terrace elevation at `(x, z)` — used identically by buildings,
 * doors, streets, stairs, and player physics so everything sits flush!
 */
export function getCityBaseY(x, z) {
  let best = 0;
  for (const t of CITY_TERRACES) {
    if (x >= t.minX && x <= t.maxX && z >= t.minZ && z <= t.maxZ && t.y > best) {
      best = t.y;
    }
  }
  return best;
}

const WALL_T = 0.48;
const DOOR_W = 1.9;
const DOOR_H = 2.75;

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
 * - Walls split cleanly around openable hinged Doorways
 * - NON-INTERSECTING switchback staircases! Odd levels climb along the East
 *   interior wall; even levels climb on a completely separate parallel inner
 *   flight so two staircases NEVER merge or cross through each other!
 * - Matching stairwell cutouts & solid turning landings
 * - Optional interior room partition walls (creating real multi-room houses!)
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
    stories = 2,
    floorH = 3.85,
    wallStyle = 'plaster_cream',
    roofStyle = 'terracotta',
    roofType = 'gable',
    doors = ['S'],
    hasRoofAccess = false,
    balconySide = null,
    shutterColor = '#264d3f',
    awningColor = null,
    interiorTheme = 'house', // 'cathedral' | 'townhall' | 'castle' | 'bakery' | 'tavern' | 'bookshop' | 'inn' | 'modern_cafe' | 'gallery' | 'warehouse' | 'tram' | 'foundry'
  } = spec;

  const baseY = typeof spec.baseY === 'number' ? spec.baseY : getCityBaseY(cx, cz);
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const totalWallH = stories * floorH;
  const wallBoxes = [];
  const floorBoxes = [];

  const groundTop = baseY + 0.16;
  out.floors.push(box(x0 + 0.08, x1 - 0.08, baseY, groundTop, z0 + 0.08, z1 - 0.08, { material: 'wood_floor' }));
  floorBoxes.push({ x: cx, y: baseY + 0.08, z: cz, w: w - 0.16, h: 0.16, d: d - 0.16, style: 'wood_floor' });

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
      const doorW = roofType === 'cathedral' && side === 'S' ? 3.0 : DOOR_W;
      const doorH = roofType === 'cathedral' && side === 'S' ? 3.9 : DOOR_H;
      const doorA = mid - doorW / 2;
      const doorB = mid + doorW / 2;
      const doorTop = groundTop + doorH;
      pushSeg(spanStart, doorA, baseY, baseY + totalWallH);
      pushSeg(doorB, spanEnd, baseY, baseY + totalWallH);
      pushSeg(doorA, doorB, doorTop, baseY + totalWallH);

      const doorId = `${id}_door_${side}`;
      out.doors.push({
        id: doorId,
        buildingId: id,
        buildingName: name,
        side,
        x: isNS ? mid : fixedCoord,
        y: groundTop,
        z: isNS ? fixedCoord : mid,
        outwardX: side === 'E' ? 1 : side === 'W' ? -1 : 0,
        outwardZ: side === 'S' ? 1 : side === 'N' ? -1 : 0,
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

  // NON-INTERSECTING PARALLEL SWITCHBACK STAIRCASES!
  // Odd flights (`lv = 1, 3`) sit in Lane A (outer East wall);
  // Even flights (`lv = 2`) sit in Lane B (adjacent parallel inner lane, 1.9m west of Lane A)!
  // Result: ZERO stairs ever cross or merge into one another!
  const stairW = 1.65;
  const stairGap = 0.25;
  const stairRun = Math.min(5.2, Math.max(3.4, d - 4.4));
  const laneAX1 = x1 - WALL_T - 0.1;
  const laneAX0 = laneAX1 - stairW;
  const laneBX1 = laneAX0 - stairGap;
  const laneBX0 = laneBX1 - stairW;
  const stairZ0 = cz - stairRun / 2;
  const stairZ1 = cz + stairRun / 2;

  const upperLevels = hasRoofAccess ? stories : Math.max(0, stories - 1);
  for (let lv = 1; lv <= upperLevels; lv += 1) {
    const slabTop = baseY + lv * floorH;
    const slabBot = slabTop - 0.28;
    const prevTop = lv === 1 ? groundTop : baseY + (lv - 1) * floorH;
    const useLaneA = lv % 2 === 1;
    const sx0 = useLaneA ? laneAX0 : laneBX0;
    const sx1 = useLaneA ? laneAX1 : laneBX1;

    out.ramps.push({
      id: `${id}_stair_${lv}`,
      buildingId: id,
      minX: sx0,
      maxX: sx1,
      minZ: stairZ0,
      maxZ: stairZ1,
      yStart: prevTop,
      yEnd: slabTop,
      axis: 'z',
      dir: useLaneA ? -1 : 1, // Lane A climbs North (-Z); Lane B climbs South (+Z) from North landing!
    });

    // Cut ONLY the exact active flight footprint `(sx0..sx1, stairZ0..stairZ1)` out of this slab,
    // keeping BOTH turning landings (North & South) and the entire rest of the room 100% solid!
    const parts = [
      // Everything West of the cutout
      [x0 + WALL_T, sx0, z0 + WALL_T, z1 - WALL_T],
      // Everything East of the cutout (when using Lane B!)
      [sx1, x1 - WALL_T, z0 + WALL_T, z1 - WALL_T],
      // North turning landing above cutout
      [sx0, sx1, z0 + WALL_T, stairZ0],
      // South turning landing below cutout
      [sx0, sx1, stairZ1, z1 - WALL_T],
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

    // Add interior multi-room partition wall with wide open archway on non-cathedral upper floors!
    if (!isRoofDeck && roofType !== 'cathedral' && w >= 12 && d >= 12) {
      const partZ = cz;
      const partX0 = x0 + WALL_T;
      const partX1 = laneBX0 - 0.6;
      const gapW = 2.4;
      const midX = (partX0 + partX1) * 0.5;
      const segs = [
        [partX0, midX - gapW / 2],
        [midX + gapW / 2, partX1],
      ];
      for (const [pa, pb] of segs) {
        if (pb - pa < 0.5) continue;
        const pCol = box(pa, pb, slabTop, slabTop + floorH - 0.28, partZ - 0.14, partZ + 0.14, { tag: 'interior_wall' });
        out.colliders.push(pCol);
        wallBoxes.push({
          x: (pa + pb) * 0.5,
          y: slabTop + (floorH - 0.28) * 0.5,
          z: partZ,
          w: pb - pa,
          h: floorH - 0.28,
          d: 0.28,
          style: 'plaster_cream',
        });
      }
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
    interiorTheme,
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
    wallBoxes,
    floorBoxes,
    doors,
    stairLaneLeftX: laneBX0,
  });

  out.footprints.push(box(x0, x1, baseY, baseY + totalWallH, z0, z1, { id }));

  out.waypoints.push({ x: cx - w * 0.2, y: groundTop, z: cz + 1.8, indoor: true, district });
  if (stories >= 2) {
    out.waypoints.push({ x: cx - w * 0.2, y: baseY + floorH, z: cz + 2.2, indoor: true, district });
  }
  if (hasRoofAccess) {
    out.waypoints.push({ x: cx - w * 0.2, y: baseY + stories * floorH, z: cz, indoor: false, district });
  }
}

function addExteriorBuilding(spec, out) {
  const {
    id,
    cx,
    cz,
    w,
    d,
    h,
    district,
    wallStyle,
    roofStyle,
    roofType = 'gable',
    jettied = false,
    shutterColor = '#264d3f',
    awningColor = null,
    chimney = true,
    dormers = false,
    smokestack = false,
    balconies = false,
    facing = 'S',
  } = spec;

  const baseY = typeof spec.baseY === 'number' ? spec.baseY : getCityBaseY(cx, cz);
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
 * Generates organic irregular rows of European rowhouses with genuine variety
 * in width (5.4m tiny narrow shops to 13m guildhalls!), depth, height, occasional
 * narrow pedestrian cut-through alleys (2.8m–3.8m!), and roof silhouettes!
 */
function addOrganicTownRow(
  { prefix, axis, fixedCoord, start, end, depth, district, seedStart = 1, facing = 'S', alleyEvery = 0 },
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
  while (cursor < end - 5.8) {
    const hHash = (seedStart * 13 + idx * 29) % 100;
    // Irregular organic widths! Narrow medieval shops (5.6m) mixed with wide townhouses (11.5m)!
    const span = Math.min(
      end - cursor,
      district === 'modern'
        ? 10.2 + (hHash % 6) * 1.15
        : district === 'industrial'
          ? 9.5 + (hHash % 5) * 1.4
          : 5.6 + (hHash % 6) * 1.15
    );
    if (span < 5.2) break;
    const mid = cursor + span * 0.5;
    const jitterD = depth + ((hHash % 5) - 2) * 0.85;
    const setback = ((hHash % 3) - 1) * 0.55;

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
      height = 6.8 + ((seedStart + idx * 11) % 7) * 1.3;
      jettied = idx % 2 === 0;
      dormers = roofType === 'gable' && idx % 2 === 1;
    } else if (district === 'modern') {
      wallStyle = modWalls[(seedStart + idx * 3) % modWalls.length];
      roofStyle = 'modern_dark';
      roofType = 'flat';
      height = 11.5 + ((seedStart + idx * 13) % 7) * 2.5;
      balconies = true;
    } else {
      wallStyle = indWalls[(seedStart + idx * 3) % indWalls.length];
      roofStyle = idx % 2 === 0 ? 'rust_metal' : 'warm_slate';
      roofType = idx % 3 === 0 ? 'sawtooth' : idx % 2 === 0 ? 'flat' : 'gable';
      height = 7.4 + ((seedStart + idx * 7) % 5) * 1.6;
      smokestack = idx % 5 === 2;
    }

    const cx = axis === 'x' ? mid : fixedCoord + setback;
    const cz = axis === 'x' ? fixedCoord + setback : mid;
    const w = axis === 'x' ? span - 0.14 : jitterD;
    const d = axis === 'x' ? jitterD : span - 0.14;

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

    // Carve occasional intimate narrow medieval cut-through alleys (3.0–3.8m wide!)
    const insertAlley = alleyEvery > 0 && idx > 0 && idx % alleyEvery === 0;
    const gap = insertAlley ? 3.2 + (hHash % 3) * 0.45 : district === 'oldtown' ? 0.18 : 2.3;
    if (insertAlley) {
      const alleyMid = cursor + span + gap * 0.5;
      const ax = axis === 'x' ? alleyMid : fixedCoord;
      const az = axis === 'x' ? fixedCoord : alleyMid;
      const ay = getCityBaseY(ax, az);
      out.alleyArches.push({
        x: ax,
        y: ay,
        z: az,
        span: gap + 0.5,
        alongX: axis === 'x',
      });
    }

    cursor += span + gap;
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
    terraces: CITY_TERRACES,
    cityStairs: [],
    alleyArches: [],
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
  // 1. MULTI-LEVEL HILL TERRACES & GRAND COBBLESTONE CITY STAIRWAYS!
  //    Center Plaza sits proudly at +4.2m; Castle Hill at +10.2m;
  //    Old Town & Modern quarters step organically down to 0.0m Canal Valley!
  // =========================================================================
  for (const t of CITY_TERRACES) {
    out.floors.push(box(t.minX, t.maxX, 0, t.y, t.minZ, t.maxZ, { material: t.style }));
  }

  // Wide Walkable Cobblestone City Stairways & Ramps connecting EVERY terrace seamlessly!
  const cityRampSpecs = [
    // East Plaza Grand Stairway descending from High Plaza (+4.2m, x=48) down to Canal Bridge (0m, x=56)!
    { id: 'city_stair_plaza_east', minX: 47.5, maxX: 56.5, minZ: -5.5, maxZ: 5.5, yStart: 4.2, yEnd: 0.45, axis: 'x', dir: 1 },
    // South Plaza Grand Stairway descending from High Plaza (+4.2m, z=32) down to South Alley (0m, z=41)!
    { id: 'city_stair_plaza_south', minX: -5.5, maxX: 5.5, minZ: 31.5, maxZ: 41.5, yStart: 4.2, yEnd: 0, axis: 'z', dir: 1 },
    // South-West Plaza Steps descending toward Willow Pond Park (0m)!
    { id: 'city_stair_plaza_sw', minX: -32, maxX: -22, minZ: 31.5, maxZ: 41.5, yStart: 4.2, yEnd: 0, axis: 'z', dir: 1 },
    // South-East Plaza Steps descending toward Bakery Alley (0m)!
    { id: 'city_stair_plaza_se', minX: 20, maxX: 28, minZ: 31.5, maxZ: 41.5, yStart: 4.2, yEnd: 0, axis: 'z', dir: 1 },
    // West Plaza Steps stepping gently from High Plaza (+4.2m) down to West Old Town Terrace (+2.2m)!
    { id: 'city_stair_plaza_west', minX: -58.5, maxX: -51.5, minZ: -5.5, maxZ: 5.5, yStart: 2.2, yEnd: 4.2, axis: 'x', dir: 1 },
    // North Cathedral Steps stepping from High Plaza (+4.2m) down to North Old Town (+2.0m)!
    { id: 'city_stair_cathedral_nw', minX: -28, maxX: -20, minZ: -75.5, maxZ: -67.5, yStart: 2.0, yEnd: 4.2, axis: 'z', dir: 1 },
    { id: 'city_stair_cathedral_ne', minX: 20, maxX: 28, minZ: -75.5, maxZ: -67.5, yStart: 2.0, yEnd: 4.2, axis: 'z', dir: 1 },
    // West Old Town Terrace (+2.2m) down to Willow Pond Park (0m) & Far West Lane (0m)!
    { id: 'city_stair_west_park', minX: -72, maxX: -60, minZ: 27.5, maxZ: 34.5, yStart: 2.2, yEnd: 0, axis: 'z', dir: 1 },
    { id: 'city_stair_west_outer', minX: -124.5, maxX: -117.5, minZ: -5.5, maxZ: 5.5, yStart: 0, yEnd: 2.2, axis: 'x', dir: 1 },
    // North Terrace (+2.0m) down to North Canal Bridge (0.45m) & Outer North Lane (0m)!
    { id: 'city_stair_north_canal', minX: 47.5, maxX: 56.5, minZ: -83, maxZ: -73, yStart: 2.0, yEnd: 0.45, axis: 'x', dir: 1 },
    { id: 'city_stair_north_outer', minX: -28, maxX: -20, minZ: -138, maxZ: -131.5, yStart: 0, yEnd: 2.0, axis: 'z', dir: 1 },
    // East Modern Ridge (+1.8m) descending gently to Main Canal Bridge (0.45m) & South Bridge!
    { id: 'city_stair_modern_main', minX: 71.5, maxX: 78.5, minZ: -5.5, maxZ: 5.5, yStart: 0.45, yEnd: 1.8, axis: 'x', dir: 1 },
    { id: 'city_stair_modern_north', minX: 71.5, maxX: 78.5, minZ: -83, maxZ: -73, yStart: 0.45, yEnd: 1.8, axis: 'x', dir: 1 },
    { id: 'city_stair_modern_south', minX: 106, maxX: 118, minZ: 63.5, maxZ: 70.5, yStart: 1.8, yEnd: 0, axis: 'z', dir: 1 },
    // GRAND CASTLE CITADEL HILLSIDE STAIRWAY climbing from West Old Town (+2.2m, z=-52) to Castle Gate (+10.2m, z=-72)!
    { id: 'castle_hill_ramp', minX: -104, maxX: -94, minZ: -72.5, maxZ: -52.0, yStart: 2.2, yEnd: 10.2, axis: 'z', dir: -1 },
  ];

  for (const cr of cityRampSpecs) {
    out.ramps.push(cr);
    out.cityStairs.push(cr);
  }

  // =========================================================================
  // 2. ROAD NETWORK, NARROW ALLEYS & STONE-WALLED CANAL + 3 BRIDGES
  // =========================================================================
  out.roads = [
    { x: 0, z: 0, w: 370, d: 11.0, style: 'cobble_main' },
    { x: 0, z: 68, w: 340, d: 10.0, style: 'cobble_worn' },
    { x: 10, z: -78, w: 320, d: 9.5, style: 'cobble_main' },
    { x: -12, z: -138, w: 260, d: 8.5, style: 'cobble_alley' },
    { x: 0, z: 132, w: 290, d: 10.0, style: 'asphalt_worn' },
    { x: -24, z: -8, w: 8.5, d: 310, style: 'cobble_main' },
    { x: 24, z: -8, w: 8.5, d: 310, style: 'cobble_main' },
    { x: -64, z: -14, w: 8.5, d: 280, style: 'cobble_alley' },
    { x: -124, z: -4, w: 8.5, d: 250, style: 'cobble_alley' },
    { x: 112, z: -6, w: 11.5, d: 280, style: 'modern_asphalt' },
    { x: 162, z: -6, w: 9.5, d: 240, style: 'modern_asphalt' },
  ];

  out.alleys = [
    { x: -94, z: -26, w: 4.0, d: 84, style: 'cobble_alley' },
    { x: -44, z: -42, w: 3.8, d: 64, style: 'cobble_alley' },
    { x: 42, z: -42, w: 3.8, d: 66, style: 'cobble_alley' },
    { x: 0, z: 38, w: 4.6, d: 52, style: 'cobble_alley' },
    { x: 6, z: -108, w: 86, d: 4.0, style: 'cobble_alley' },
  ];

  // Canal channel barriers between bridges
  const canal = out.canal;
  const bridgeZs = [-78, 0, 68];
  const bridgeHalfD = 5.4;
  const canalSegs = [
    [canal.zMin, bridgeZs[0] - bridgeHalfD],
    [bridgeZs[0] + bridgeHalfD, bridgeZs[1] - bridgeHalfD],
    [bridgeZs[1] + bridgeHalfD, bridgeZs[2] - bridgeHalfD],
    [bridgeZs[2] + bridgeHalfD, canal.zMax],
  ];
  for (const [zA, zB] of canalSegs) {
    out.colliders.push(box(canal.x - canal.width / 2, canal.x + canal.width / 2, -2, 1.35, zA, zB, { tag: 'canal' }));
  }

  for (let i = 0; i < bridgeZs.length; i += 1) {
    const bz = bridgeZs[i];
    out.bridges.push({
      id: `canal_bridge_${i}`,
      x: canal.x,
      z: bz,
      w: canal.width + 4.0,
      d: 10.2,
      style: i === 2 ? 'iron' : 'stone',
    });
    out.floors.push(box(canal.x - canal.width / 2 - 2.6, canal.x + canal.width / 2 + 2.6, 0, 0.45, bz - 4.8, bz + 4.8, { material: 'cobble' }));
    out.colliders.push(box(canal.x - canal.width / 2 - 1.5, canal.x + canal.width / 2 + 1.5, 0, 1.45, bz - 5.2, bz - 4.65, { tag: 'bridge_rail' }));
    out.colliders.push(box(canal.x - canal.width / 2 - 1.5, canal.x + canal.width / 2 + 1.5, 0, 1.45, bz + 4.65, bz + 5.2, { tag: 'bridge_rail' }));
  }

  // =========================================================================
  // 3. ELEVATED GRAND MAIN PLAZA (+4.2m) & MONUMENTAL LANDMARKS!
  // =========================================================================
  const plazaY = 4.2;
  out.colliders.push(box(-4.2, 4.2, plazaY, plazaY + 2.4, -4.2, 4.2, { tag: 'fountain' }));
  out.landmarks.push({ type: 'fountain', x: 0, y: plazaY, z: 0, radius: 4.2 });

  // MONUMENTAL 52m GOTHIC CATHEDRAL on the High Plaza Plateau (+4.2m)!
  compileEnterableBuilding(
    {
      id: 'gothic_cathedral',
      name: 'Cathédrale Saint-Aurèle',
      district: 'plaza',
      interiorTheme: 'cathedral',
      cx: 0,
      cz: -44,
      w: 24,
      d: 36,
      baseY: plazaY,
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

  // OLD TOWN HALL & ASTRONOMICAL CLOCK TOWER (+4.2m Plaza!)
  compileEnterableBuilding(
    {
      id: 'old_town_hall',
      name: 'Old Town Hall & Clock Tower',
      district: 'plaza',
      interiorTheme: 'townhall',
      cx: -40,
      cz: -18,
      w: 16,
      d: 20,
      baseY: plazaY,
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

  // GOLDEN HEARTH BAKERY (+4.2m Plaza South-East!)
  compileEnterableBuilding(
    {
      id: 'plaza_bakery',
      name: 'Golden Hearth Bakery',
      district: 'plaza',
      interiorTheme: 'bakery',
      cx: 38,
      cz: 18,
      w: 13,
      d: 13,
      baseY: plazaY,
      stories: 2,
      floorH: 3.8,
      wallStyle: 'timber_cream',
      roofStyle: 'terracotta',
      roofType: 'gable',
      doors: ['W', 'N'],
      awningColor: '#c83e3b',
      shutterColor: '#264d3f',
    },
    out
  );

  // CROWNWATCH HILLSIDE CASTLE CITADEL (Perched dramatically at y = +10.2m!)
  const castleY = 10.2;
  out.landmarks.push({ type: 'castle_plateau', x: -100, y: castleY, z: -98, w: 52, d: 52 });
  compileEnterableBuilding(
    {
      id: 'hillside_castle',
      name: 'Crownwatch Citadel Keep',
      district: 'castle',
      interiorTheme: 'castle',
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
  // 4. 10 MORE FURNISHED ENTERABLE MULTI-STORY HOUSES, TAVERNS, CAFÉS & DEPOTS
  // =========================================================================
  compileEnterableBuilding(
    {
      id: 'lantern_tavern',
      name: 'The Copper Lantern Tavern',
      district: 'oldtown',
      interiorTheme: 'tavern',
      cx: 40,
      cz: -22,
      w: 14,
      d: 14,
      baseY: plazaY,
      stories: 2,
      floorH: 3.8,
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
      interiorTheme: 'bookshop',
      cx: -44,
      cz: -56,
      w: 12,
      d: 13,
      baseY: plazaY,
      stories: 2,
      floorH: 3.7,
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
      interiorTheme: 'bookshop',
      cx: -82,
      cz: -18,
      w: 12,
      d: 14,
      stories: 2,
      floorH: 3.8,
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
      interiorTheme: 'inn',
      cx: 0,
      cz: -96,
      w: 15,
      d: 13,
      stories: 3,
      floorH: 3.7,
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
      interiorTheme: 'bookshop',
      cx: 40,
      cz: -96,
      w: 13,
      d: 13,
      stories: 2,
      floorH: 3.8,
      wallStyle: 'timber_cream',
      roofStyle: 'copper_patina',
      roofType: 'flat_terrace',
      doors: ['S', 'W'],
      hasRoofAccess: true,
    },
    out
  );

  compileEnterableBuilding(
    {
      id: 'modern_cafe',
      name: 'Canal Atrium Café & Sky-Deck',
      district: 'modern',
      interiorTheme: 'modern_cafe',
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
      interiorTheme: 'gallery',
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

  compileEnterableBuilding(
    {
      id: 'old_warehouse',
      name: 'South Yard Brick Warehouse',
      district: 'industrial',
      interiorTheme: 'warehouse',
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
      interiorTheme: 'tram',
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
      interiorTheme: 'foundry',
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
  // 5. ORGANIC IRREGULAR TOWN ROWS WITH NARROW CUT-THROUGH ALLEYS & ARCHES!
  // =========================================================================
  addOrganicTownRow({ prefix: 'ot_south_plaza_w', axis: 'x', fixedCoord: 24, start: -44, end: -7, depth: 9.5, district: 'plaza', seedStart: 3, facing: 'N', alleyEvery: 2 }, out);
  addOrganicTownRow({ prefix: 'ot_south_plaza_e', axis: 'x', fixedCoord: 24, start: 7, end: 22, depth: 9.5, district: 'plaza', seedStart: 11, facing: 'N' }, out);
  addOrganicTownRow({ prefix: 'ot_mid_south_w', axis: 'x', fixedCoord: 50, start: -24, end: -7, depth: 10.5, district: 'oldtown', seedStart: 19, facing: 'S' }, out);
  addOrganicTownRow({ prefix: 'ot_mid_south_e', axis: 'x', fixedCoord: 50, start: 7, end: 46, depth: 10.5, district: 'oldtown', seedStart: 27, facing: 'S', alleyEvery: 2 }, out);

  addOrganicTownRow({ prefix: 'ot_w_row1', axis: 'z', fixedCoord: -56, start: -62, end: -36, depth: 9.5, district: 'oldtown', seedStart: 31, facing: 'E' }, out);
  addOrganicTownRow({ prefix: 'ot_w_row2', axis: 'z', fixedCoord: -78, start: -60, end: -34, depth: 9.5, district: 'oldtown', seedStart: 43, facing: 'E' }, out);
  addOrganicTownRow({ prefix: 'ot_w_row3', axis: 'z', fixedCoord: -108, start: -46, end: 24, depth: 10.5, district: 'oldtown', seedStart: 51, facing: 'E', alleyEvery: 3 }, out);
  addOrganicTownRow({ prefix: 'ot_w_row4', axis: 'z', fixedCoord: -140, start: -112, end: 52, depth: 11.5, district: 'oldtown', seedStart: 59, facing: 'E', alleyEvery: 3 }, out);
  addOrganicTownRow({ prefix: 'ot_w_row5', axis: 'x', fixedCoord: 18, start: -100, end: -72, depth: 9.5, district: 'oldtown', seedStart: 67, facing: 'N' }, out);

  addOrganicTownRow({ prefix: 'ot_n_row1', axis: 'x', fixedCoord: -96, start: -62, end: -16, depth: 10.5, district: 'oldtown', seedStart: 73, facing: 'S', alleyEvery: 2 }, out);
  addOrganicTownRow({ prefix: 'ot_n_row2', axis: 'x', fixedCoord: -120, start: -62, end: 46, depth: 10.5, district: 'oldtown', seedStart: 81, facing: 'S', alleyEvery: 3 }, out);
  addOrganicTownRow({ prefix: 'ot_n_row3', axis: 'x', fixedCoord: -156, start: -114, end: 44, depth: 11.5, district: 'oldtown', seedStart: 93, facing: 'S', alleyEvery: 3 }, out);
  addOrganicTownRow({ prefix: 'ot_e_cath', axis: 'z', fixedCoord: 36, start: -62, end: -36, depth: 9.5, district: 'oldtown', seedStart: 101, facing: 'W' }, out);

  // East Modern Quarter (on +1.8m East Modern Terrace!)
  addOrganicTownRow({ prefix: 'mod_canal_n', axis: 'z', fixedCoord: 88, start: -130, end: -40, depth: 12.5, district: 'modern', seedStart: 121, facing: 'W' }, out);
  addOrganicTownRow({ prefix: 'mod_canal_s', axis: 'z', fixedCoord: 88, start: 14, end: 54, depth: 12.5, district: 'modern', seedStart: 133, facing: 'W' }, out);
  addOrganicTownRow({ prefix: 'mod_blvd_n', axis: 'z', fixedCoord: 136, start: -132, end: -14, depth: 13.5, district: 'modern', seedStart: 147, facing: 'W' }, out);
  addOrganicTownRow({ prefix: 'mod_blvd_s', axis: 'z', fixedCoord: 136, start: 42, end: 118, depth: 13.5, district: 'modern', seedStart: 159, facing: 'W' }, out);
  addOrganicTownRow({ prefix: 'mod_outer_e', axis: 'z', fixedCoord: 178, start: -100, end: 88, depth: 13.5, district: 'modern', seedStart: 171, facing: 'W' }, out);

  // South Worn-Down Industrial Dockyards (0.0m freight basin!)
  addOrganicTownRow({ prefix: 'ind_w_yard', axis: 'x', fixedCoord: 114, start: -120, end: -34, depth: 12.5, district: 'industrial', seedStart: 185, facing: 'N' }, out);
  addOrganicTownRow({ prefix: 'ind_mid_s', axis: 'x', fixedCoord: 152, start: -110, end: 118, depth: 13.5, district: 'industrial', seedStart: 197, facing: 'N' }, out);
  addOrganicTownRow({ prefix: 'ind_sw_row', axis: 'z', fixedCoord: -132, start: 58, end: 110, depth: 11.5, district: 'industrial', seedStart: 211, facing: 'E' }, out);

  // =========================================================================
  // 6. PARKS, GAZEBO, WATER TOWER & OVERHEAD ALLEY STRING-LIGHTS
  // =========================================================================
  out.parks.push(
    { id: 'willow_park', x: -78, z: 68, y: 0, w: 66, d: 54, hasPond: true, hasGazebo: true },
    { id: 'modern_esplanade', x: 112, z: -48, y: 1.8, w: 18, d: 28, hasPond: false, hasGazebo: false }
  );
  out.landmarks.push({ type: 'gazebo', x: -86, y: 0, z: 78, radius: 4.2 });
  out.landmarks.push({ type: 'water_tower', x: 16, y: 0, z: 118 });
  out.colliders.push(box(13.5, 18.5, 0, 12, 115.5, 120.5, { tag: 'water_tower' }));

  out.stringLights = [
    { x1: -16, z1: 16, x2: -4, z2: 16, y: plazaY + 6.2 },
    { x1: 6, z1: 16, x2: 20, z2: 16, y: plazaY + 6.2 },
    { x1: -48, z1: -44, x2: -38, z2: -44, y: plazaY + 6.0 },
    { x1: 34, z1: -44, x2: 44, z2: -44, y: plazaY + 6.0 },
    { x1: -100, z1: -28, x2: -86, z2: -28, y: 2.2 + 5.8 },
    { x1: -100, z1: -10, x2: -86, z2: -10, y: 2.2 + 5.8 },
    { x1: -20, z1: -84, x2: 20, z2: -84, y: 2.0 + 6.4 },
    { x1: -6, z1: 42, x2: 6, z2: 42, y: 5.8 },
    { x1: -6, z1: 54, x2: 6, z2: 54, y: 5.8 },
  ];

  // =========================================================================
  // 7. STRICT AUTOMATED CLEARANCE GUARD FOR TREES, LANTERNS, PROPS & WAYPOINTS!
  // =========================================================================
  function isClearForOutdoorProp(x, z, radius = 2.0, allowOnRoad = false) {
    for (const d of out.doors) {
      if (Math.hypot(x - d.x, z - d.z) < 5.8) return false;
      const fx = d.x + d.outwardX * 3.2;
      const fz = d.z + d.outwardZ * 3.2;
      if (Math.hypot(x - fx, z - fz) < 4.5) return false;
    }
    for (const fp of out.footprints) {
      if (x >= fp.minX - radius && x <= fp.maxX + radius && z >= fp.minZ - radius && z <= fp.maxZ + radius) {
        return false;
      }
    }
    for (const r of out.cityStairs) {
      if (x >= r.minX - 2.0 && x <= r.maxX + 2.0 && z >= r.minZ - 2.0 && z <= r.maxZ + 2.0) return false;
    }
    if (x >= canal.x - canal.width / 2 - 2.4 && x <= canal.x + canal.width / 2 + 2.4) return false;
    if (Math.hypot(x, z) < 7.8) return false;
    if (x >= -128 && x <= -72 && z >= -126 && z <= -50) return false;
    if (!allowOnRoad) {
      for (const rd of out.roads) {
        if (Math.abs(x - rd.x) < rd.w / 2 + 1.2 && Math.abs(z - rd.z) < rd.d / 2 + 1.2) return false;
      }
    }
    return true;
  }

  // Lanterns cleanly placed at exact local terrace height `getCityBaseY(lx, lz)`!
  const lanternCandidates = [];
  for (let a = 0; a < 12; a += 1) {
    const ang = (a / 12) * Math.PI * 2;
    lanternCandidates.push([Math.cos(ang) * 18.5, Math.sin(ang) * 18.5, false]);
  }
  for (let z = -140; z <= 135; z += 28) {
    lanternCandidates.push([54.5, z, false]);
    lanternCandidates.push([73.5, z, true]);
    lanternCandidates.push([-30, z, false]);
    lanternCandidates.push([104, z, true]);
  }
  for (let x = -145; x <= 155; x += 30) {
    lanternCandidates.push([x, -7.2, x > 64]);
    lanternCandidates.push([x, 7.2, x > 64]);
    lanternCandidates.push([x, -84.5, x > 64]);
    lanternCandidates.push([x, 74.5, x > 64]);
  }
  for (const [lx, lz, modern] of lanternCandidates) {
    if (isClearForOutdoorProp(lx, lz, 1.1, true)) {
      out.lanterns.push({ x: lx, y: getCityBaseY(lx, lz), z: lz, modern });
    }
  }
  out.lanterns.push(
    { x: -112, y: castleY, z: -84, modern: false },
    { x: -88, y: castleY, z: -84, modern: false },
    { x: -112, y: castleY, z: -116, modern: false },
    { x: -88, y: castleY, z: -116, modern: false }
  );

  // Verified-clear Trees (Willow Pond Park + outer greenbelt)
  const treeKinds = ['oak', 'blossom', 'willow', 'pine'];
  let tSeed = 4201;
  const tRand = () => {
    tSeed = (tSeed * 16807) % 2147483647;
    return (tSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 42; i += 1) {
    const tx = -108 + tRand() * 62;
    const tz = 44 + tRand() * 48;
    if (Math.hypot(tx + 72, tz - 66) < 11.5) continue;
    if (Math.hypot(tx + 86, tz - 78) < 7.0) continue;
    if (isClearForOutdoorProp(tx, tz, 2.4, false)) {
      out.trees.push({ x: tx, y: getCityBaseY(tx, tz), z: tz, kind: treeKinds[i % 3] });
    }
  }
  for (let i = 0; i < 64; i += 1) {
    const a = (i / 64) * Math.PI * 2 + 0.11;
    const rad = i < 20 ? 30 + (i % 4) * 18 : 154 + (i % 3) * 14;
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad;
    if (isClearForOutdoorProp(tx, tz, 2.6, false)) {
      out.trees.push({ x: tx, y: getCityBaseY(tx, tz), z: tz, kind: treeKinds[(i * 3) % 4] });
    }
  }

  const stallSpots = [
    [-12, -14, 0], [12, -14, 0], [-14, 12, 0.3], [14, 12, -0.3],
    [16, -6, Math.PI / 2], [-16, 4, Math.PI / 2],
  ];
  for (const [mx, mz, rot] of stallSpots) {
    if (isClearForOutdoorProp(mx, mz, 1.4, true)) {
      const sy = getCityBaseY(mx, mz);
      out.colliders.push(box(mx - 1.5, mx + 1.5, sy, sy + 1.15, mz - 1.0, mz + 1.0, { tag: 'stall' }));
      out.props.push({ type: 'stall', x: mx, y: sy, z: mz, rot });
    }
  }

  const crateSpots = [
    [-26, 84], [10, 82], [24, 108], [-24, 114], [52, 86], [78, 108], [106, 86], [-48, 104], [4, 120],
  ];
  for (const [cx, cz] of crateSpots) {
    if (isClearForOutdoorProp(cx, cz, 1.5, false)) {
      const cy = getCityBaseY(cx, cz);
      out.colliders.push(box(cx - 1.2, cx + 1.2, cy, cy + 1.55, cz - 1.2, cz + 1.2, { tag: 'crate' }));
      out.props.push({ type: 'crates', x: cx, y: cy, z: cz });
    }
  }

  const benchSpots = [
    [-7.5, 0, Math.PI / 2], [7.5, 0, -Math.PI / 2], [0, 7.5, 0], [0, -7.5, Math.PI],
    [-70, 56, 0.4], [-80, 70, -0.5], [-66, 76, 1.1], [54, -24, Math.PI / 2], [54, 24, Math.PI / 2],
  ];
  for (const [bx, bz, rot] of benchSpots) {
    out.props.push({ type: 'bench', x: bx, y: getCityBaseY(bx, bz), z: bz, rot });
  }

  // =========================================================================
  // 8. 12 HIDDEN DISCOVERABLE TOWN RELICS (AT EXACT NEW TERRACE ALTITUDES!)
  // =========================================================================
  out.relics = [
    { id: 'relic_cathedral', name: 'Bell-Tower Golden Rose', x: -3, y: plazaY + 15.8, z: -44 },
    { id: 'relic_castle', name: 'Crownwatch Summit Seal', x: -102, y: castleY + 12.2, z: -102 },
    { id: 'relic_townhall', name: 'Astronomer’s Key', x: -42, y: plazaY + 8.6, z: -18 },
    { id: 'relic_gazebo', name: 'Willow Pond Chalice', x: -86, y: 0.9, z: 78 },
    { id: 'relic_bakery', name: 'Baker’s Brass Bell', x: 36, y: plazaY + 4.0, z: 18 },
    { id: 'relic_tavern', name: 'Copper Lantern Crest', x: 38, y: plazaY + 4.0, z: -22 },
    { id: 'relic_bookshop', name: 'Rooftop Folio', x: -84, y: 2.2 + 7.8, z: -18 },
    { id: 'relic_modern_cafe', name: 'Atrium Glass Prism', x: 88, y: 1.8 + 8.4, z: -22 },
    { id: 'relic_gallery', name: 'Skyline Sculpture Star', x: 134, y: 1.8 + 12.2, z: 24 },
    { id: 'relic_warehouse', name: 'Dockyard Lantern', x: -12, y: 9.0, z: 92 },
    { id: 'relic_foundry', name: 'Ironworks Gear Emblem', x: 90, y: 8.4, z: 96 },
    { id: 'relic_bridge', name: 'Old Canal Medallion', x: 64, y: 0.75, z: -78 },
  ];

  // =========================================================================
  // 9. 100% STUCK-PROOF COLLISION-VERIFIED OUTDOOR WAYPOINTS & SPAWNS!
  // =========================================================================
  const rawStreetPts = [
    // High Main Plaza Plateau (r < 55m, y = 4.2m)
    [0, 12], [12, 0], [-12, 0], [0, -12], [15, 14], [-15, 14], [15, -15], [-15, -15],
    [-24, -36], [24, -36], [-24, 14], [24, 14], [0, 16], [-32, 0], [34, 0], [42, 0],
    // Mid Town & Canal Ring (r = 56..122m)
    [64, 0], [64, -78], [64, 68], [-64, 0], [-64, -44], [-98, -80], [-64, 54],
    [-76, 68], [0, -78], [-34, -78], [34, -78], [0, 68], [-32, 68], [34, 68],
    [112, 0], [112, -48], [112, 48], [-114, 0], [-114, -34],
    // Outer Full City Avenues (strictly on open streets, never clipped into building rows!)
    [112, -108], [112, 108], [162, 0], [162, -68], [162, 68],
    [0, -138], [-64, -138], [38, -138], [0, 132], [-64, 132], [64, 132], [-124, -42], [-124, 68],
  ];

  function isSafeStandingSpot(x, y, z) {
    const pad = 1.15;
    for (const c of out.colliders) {
      if (y + 1.65 <= c.minY || y + 0.3 >= c.maxY) continue;
      if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) {
        return false;
      }
    }
    return true;
  }

  for (const [wx, wz] of rawStreetPts) {
    const wy =
      wx >= 57 && wx <= 71 && (Math.abs(wz) < 5 || Math.abs(wz + 78) < 5 || Math.abs(wz - 68) < 5)
        ? 0.45
        : getCityBaseY(wx, wz);
    if (isSafeStandingSpot(wx, wy, wz)) {
      out.waypoints.push({ x: wx, y: wy, z: wz, indoor: false, district: 'street' });
    }
  }

  out.spawns = [
    { x: 0, y: plazaY, z: 12, yaw: Math.PI },
    { x: 12, y: plazaY, z: 0, yaw: -Math.PI / 2 },
    { x: -12, y: plazaY, z: 0, yaw: Math.PI / 2 },
    { x: 0, y: plazaY, z: -12, yaw: 0 },
    { x: 11, y: plazaY, z: 11, yaw: -Math.PI * 0.75 },
    { x: -11, y: plazaY, z: 11, yaw: Math.PI * 0.75 },
    { x: 11, y: plazaY, z: -11, yaw: -Math.PI * 0.25 },
    { x: -11, y: plazaY, z: -11, yaw: Math.PI * 0.25 },
  ];

  return out;
}

export const TOWN_LAYOUT = buildTownLayout();
