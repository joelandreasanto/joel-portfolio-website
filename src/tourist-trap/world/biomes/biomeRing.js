/* ============================================================================
   TOURIST TRAP — THE OUTER WORLD (Patch 3)
   Everything between the board's edge and the sky:

   • Ground: ONE continuous vertex-coloured terrain mesh from the board edge
     out past the horizon (terrain/ground.js gives its heights and colours).
     Near the board every tile's biome colours its own pie wedge, feathered
     into the neighbour only at the wedge boundary; further out each board
     side turns into its continent's landscape, blended across the corners.
     No pasted pads, sand circles or blue rectangles any more.
   • Water: one ring plane at WATER_LEVEL. It only shows where the terrain
     dips below it (the Pacific and its islands, the Amazon, lakes).
   • Trees, strictly inside wedges: every tree in Zones 2–3 belongs to the
     tile whose wedge (or shared back-space) holds it and keeps clear of
     that wedge's boundary rays, of every monument's footprint, of every
     natural wonder's base and of the sightline corridor from each tile to
     its monument. Zone 1 stays clear for the small tile props.
   • Horizon (Zone 4): each continent's own trees on its hills, plus walled
     hilltop towns with spires on the European horizon.
   • Clouds: soft billboard sprites that drift high overhead.
   ============================================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIT_FLOOR_Y, WEDGE_MARGIN, ZONES, inWedge, outsideBoard, wedgeOffsets } from '../layout.js';
import { ground } from '../materials.js';
import { BIOME_TINTS, WATER_LEVEL, biomeOf } from '../terrain/ground.js';
import { fbm2 } from '../terrain/noise.js';
import { BIOME_PROPS, CLOUD_OPACITY, buildClouds, buildPropInstances } from './props.js';
import { TREE_HEIGHTS, disposeTrees } from './trees.js';
import { TREE_METRES, worldHeight } from '../scale.js';

export { BIOME_TINTS, biomeOf };

/** Props that are trees (the ones allowed on the horizon and in groves). */
const TREE_LIKE = new Set(['palm', 'pine', 'snowPine', 'cypress', 'cherry', 'acacia', 'jungleTree', 'olive', 'deadTree', 'broadleaf']);
/** Rough canopy radius of a prop at scale 1 (keeps a tree's crown inside its wedge). */
const CROWN = { palm: 2.4, broadleaf: 1.8, jungleTree: 2.2, olive: 1.5, cherry: 1.9, acacia: 1.5, bush: 0.8, pine: 1.8, snowPine: 1.7, cypress: 0.5, deadTree: 1.2, rock: 0.6, redRock: 0.8, snowRock: 0.7, cactus: 0.3, dune: 2.2, orangeDune: 2.4 };
/** Horizon forests per continent (light, low-poly species first). */
const HORIZON_PROPS = {
  africa: { acacia: 3, palm: 1 },
  asia: { pine: 2, cherry: 1 },
  oceania: { palm: 2, bush: 1 },
  southAmerica: { jungleTree: 2, palm: 1 },
  northAmerica: { pine: 4, snowPine: 1 },
  europe: { cypress: 2, broadleaf: 1, olive: 1 },
};
/** How thickly each continent's horizon is wooded (0 … 1). */
const HORIZON_DENSITY = { africa: 0.25, asia: 0.7, oceania: 0.6, southAmerica: 1, northAmerica: 0.9, europe: 0.65 };

/** Seeded RNG (the world looks the same in every browser). */
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Distance from point p to segment ab, and how far along it (0..1). */
function segDistance(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz || 1;
  const t = THREE.MathUtils.clamp(((px - ax) * dx + (pz - az) * dz) / len2, 0, 1);
  return { d: Math.hypot(px - (ax + dx * t), pz - (az + dz * t)), t };
}

function pickWeighted(weights, rand, treesOnly) {
  const types = Object.entries(weights).filter(([t]) => !treesOnly || TREE_LIKE.has(t));
  if (!types.length) return null;
  const total = types.reduce((s, [, w]) => s + w, 0);
  let pick = rand() * total;
  for (const [t, w] of types) {
    pick -= w;
    if (pick <= 0) return t;
  }
  return types[0][0];
}

/**
 * Offsets (world units outside the board) of the ground mesh's rings: fine
 * near the board, coarser out towards the horizon, past horizonOuter so the
 * far ranges never end in a visible edge.
 */
function ringOffsets(farEnd) {
  const list = [0, 0.25, 0.7, 1.4, 2.4, 3.6, 5, 6.5, 8.5, 11, 14];
  let o = 14;
  // Patch 4B: rings every 2 units through the monument zone, so the pads' outer edge stays crisp.
  while (o < ZONES.deepFront) list.push((o += 2));
  while (o < ZONES.horizon) list.push((o += 4));
  while (o < farEnd) list.push((o += 5));
  return list;
}

/** Perimeter points of the board's outer edge, `per` per unit of length (each tile edge subdivided). */
function perimeterPoints(layout, per) {
  const pts = [];
  for (const tile of layout.tiles) {
    const outerPts = tile.polygon
      .filter((p) => (p.x - tile.center.x) * tile.outward.x + (p.z - tile.center.z) * tile.outward.z > 0.01)
      .sort((a, b) => a.x * tile.tangent.x + a.z * tile.tangent.z - (b.x * tile.tangent.x + b.z * tile.tangent.z));
    for (let i = 0; i < outerPts.length - 1; i += 1) {
      const a = outerPts[i];
      const b = outerPts[i + 1];
      const steps = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.z - a.z) * per));
      for (let k = 0; k < steps; k += 1) pts.push({ x: a.x + ((b.x - a.x) * k) / steps, z: a.z + ((b.z - a.z) * k) / steps });
    }
  }
  return pts;
}

/** The continuous terrain: rings of vertices scaled out from the board perimeter, so ring k is exactly `offset` outside the board. */
function buildGround(layout, terrain, { per, farEnd }) {
  const perim = perimeterPoints(layout, per);
  const offsets = ringOffsets(farEnd);
  const cols = perim.length;
  const rows = offsets.length;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  for (let ri = 0; ri < rows; ri += 1) {
    const k = 1 + offsets[ri] / layout.apothem;
    for (let c = 0; c < cols; c += 1) {
      const x = perim[c].x * k;
      const z = perim[c].z * k;
      const v = ri * cols + c;
      positions[v * 3] = x;
      positions[v * 3 + 1] = ri === 0 ? -0.02 : terrain.groundAt(x, z);
      positions[v * 3 + 2] = z;
      uvs[v * 2] = x / 9;
      uvs[v * 2 + 1] = z / 9;
    }
  }
  // Wind the triangles so they face up, whichever way the perimeter runs.
  const ax = positions[3] - positions[0];
  const az = positions[5] - positions[2];
  const bx = positions[cols * 3] - positions[0];
  const bz = positions[cols * 3 + 2] - positions[2];
  const up = bz * ax - bx * az >= 0;
  const index = new Uint32Array((rows - 1) * cols * 6);
  let q = 0;
  for (let ri = 0; ri < rows - 1; ri += 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = ri * cols + c;
      const b = ri * cols + ((c + 1) % cols);
      const a2 = a + cols;
      const b2 = b + cols;
      if (up) index.set([a, a2, b, b, a2, b2], q);
      else index.set([a, b, a2, b, b2, a2], q);
      q += 6;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeVertexNormals();
  // Colours from height and slope (rock on steep faces, snow on high gentle ground).
  const normals = geo.attributes.normal;
  const colors = new Float32Array(cols * rows * 3);
  const col = new THREE.Color();
  for (let v = 0; v < cols * rows; v += 1) {
    terrain.colorAt(positions[v * 3], positions[v * 3 + 2], positions[v * 3 + 1], 1 - normals.getY(v), col);
    colors[v * 3] = col.r;
    colors[v * 3 + 1] = col.g;
    colors[v * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, ground());
  mesh.receiveShadow = true;
  mesh.name = 'ground';
  return mesh;
}

/** Shared water ring: the Pacific, the Amazon and the far lakes show wherever the ground dips below it. */
function buildWater(layout, outerRadius) {
  const geo = new THREE.RingGeometry(layout.apothem * 0.98, outerRadius, 96, 1).rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0x2b6f82, roughness: 0.22, metalness: 0.15, envMapIntensity: 1.1 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_LEVEL;
  mesh.receiveShadow = true;
  mesh.name = 'water-ring';
  return { mesh, material: mat };
}

/**
 * A walled hilltop town on the European horizon: a ring wall with towers,
 * terracotta-roofed houses climbing the hill, and church spires. One merged,
 * vertex-coloured mesh per town.
 */
function buildTown(town, groundAt, seed) {
  const rand = rng(seed);
  const parts = [];
  const paint = (geo, hex) => {
    const c = new THREE.Color(hex);
    const n = geo.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) arr.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return geo.index ? geo.toNonIndexed() : geo;
  };
  const at = (geo, x, z, lift = 0, ry = 0) => {
    geo.rotateY(ry);
    geo.translate(town.x + x, groundAt(town.x + x, town.z + z) + lift, town.z + z);
    return geo;
  };
  const R = 13;
  // Ring wall with round towers.
  const segs = 18;
  for (let i = 0; i < segs; i += 1) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const x0 = Math.cos(a0) * R;
    const z0 = Math.sin(a0) * R;
    const x1 = Math.cos(a1) * R;
    const z1 = Math.sin(a1) * R;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    const wall = new THREE.BoxGeometry(len * 1.04, 3.2, 0.9);
    wall.translate(0, 1.0, 0);
    parts.push(paint(at(wall, mx, mz, -0.4, Math.atan2(-(z1 - z0), x1 - x0)), '#c9b48c'));
    if (i % 3 === 0) {
      const tower = new THREE.CylinderGeometry(1.2, 1.35, 5, 10);
      tower.translate(0, 2, 0);
      parts.push(paint(at(tower, x0, z0, -0.4), '#bfa983'));
      const cap = new THREE.ConeGeometry(1.5, 2, 10);
      cap.translate(0, 5.4, 0);
      parts.push(paint(at(cap, x0, z0, -0.4), '#9c5137'));
    }
  }
  // Houses inside the wall.
  for (let i = 0; i < 46; i += 1) {
    const r = Math.sqrt(rand()) * (R - 2.2);
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const w = 1.6 + rand() * 1.4;
    const d = 1.4 + rand() * 1.2;
    const h = 1.8 + rand() * 1.8;
    const ry = rand() * Math.PI;
    const house = new THREE.BoxGeometry(w, h, d);
    house.translate(0, h / 2 - 0.3, 0);
    parts.push(paint(at(house, x, z, 0, ry), rand() < 0.5 ? '#e7dcc4' : '#d9c7a2'));
    const roof = new THREE.ConeGeometry(Math.hypot(w, d) * 0.55, 1 + rand() * 0.5, 4);
    roof.rotateY(Math.PI / 4);
    roof.scale(w / Math.hypot(w, d) * 1.45, 1, d / Math.hypot(w, d) * 1.45);
    roof.translate(0, h - 0.3 + 0.45, 0);
    parts.push(paint(at(roof, x, z, 0, ry), rand() < 0.7 ? '#b4583a' : '#8f4a34'));
  }
  // Church spires and a keep on the crown of the hill.
  const spires = [
    [0, 0, 1.6, 7, 6],
    [4.5, -3, 1.1, 5, 4.5],
    [-5, 2.5, 1, 4.4, 4],
  ];
  for (const [x, z, w, h, sh] of spires) {
    const nave = new THREE.BoxGeometry(w * 1.6, h * 0.55, w * 3);
    nave.translate(0, (h * 0.55) / 2 - 0.3, w);
    parts.push(paint(at(nave, x, z), '#ece4d0'));
    const tower = new THREE.BoxGeometry(w, h, w);
    tower.translate(0, h / 2 - 0.3, 0);
    parts.push(paint(at(tower, x, z), '#e2d8c0'));
    const spire = new THREE.ConeGeometry(w * 0.72, sh, 8);
    spire.translate(0, h - 0.3 + sh / 2, 0);
    parts.push(paint(at(spire, x, z), '#5e6a6e'));
  }
  const geo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, townMaterial());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'hill-town';
  return mesh;
}

let townMat = null;
function townMaterial() {
  if (!townMat) townMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  return townMat;
}

/**
 * @param {object} board engine board
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 * @param {ReturnType<import('../landmarks/landmarks.js').createLandmarks>['sites']} sites
 * @param {ReturnType<import('../terrain/ground.js').createTerrain>} terrain
 * @param {{detail?:number}} [options] detail 1 on desktops, ~0.55 on touch devices (fewer trees, coarser ground)
 */
export function createBiomeRing(board, layout, sites, terrain, { detail = 1, stageClearZones = [], obstacleZones = [] } = {}) {
  const group = new THREE.Group();
  group.name = 'biome-ring';
  const { groundAt } = terrain;
  const biomeAt = (index) => biomeOf(board.tiles[index], board);
  const n = layout.tiles.length;
  const farEnd = ZONES.horizonOuter + 70;
  const farRadius = (layout.apothem + farEnd) / Math.cos(Math.PI / layout.sides);

  // ---- Ground and water.
  const groundMesh = buildGround(layout, terrain, { per: detail >= 1 ? 2.1 : 1.3, farEnd });
  group.add(groundMesh);
  const water = buildWater(layout, farRadius);
  group.add(water.mesh);
  // Fill the board footprint below the sunken park so no gaps show at grazing angles.
  const under = new THREE.Mesh(new THREE.CircleGeometry(layout.apothem * 1.02, layout.sides).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3b362f }));
  under.position.y = PIT_FLOOR_Y - 0.35;
  group.add(under);

  // ---- Keep-clear zones: each tile's sightline corridor to its site, and every footprint.
  const corridors = layout.tiles.map((tile) => {
    const site = sites[tile.index];
    const e = tile.site.edge;
    const wonder = site.role === 'wonder';
    return {
      ax: tile.site.outward.x * (e - 0.5),
      az: tile.site.outward.z * (e - 0.5),
      bx: wonder ? tile.site.outward.x * site.front : site.anchor.x,
      bz: wonder ? tile.site.outward.z * site.front : site.anchor.z,
      w0: tile.width * 0.5 + 0.5,
      w1: wonder ? tile.width * 0.9 + 2 : site.radius * 0.8 + 1,
    };
  });
  const inCorridor = (c, x, z, margin) => {
    const { d, t } = segDistance(x, z, c.ax, c.az, c.bx, c.bz);
    return d < c.w0 + (c.w1 - c.w0) * t + margin;
  };
  /** The tile that owns a ground point beyond Zone 1: whoever's wedge, or shared back-space, holds it. */
  const ownerOf = (x, z, o) => {
    const own = terrain.wedgeAt(x, z).i;
    const key = o >= ZONES.deepFront ? 'deep' : 'mid';
    for (const i of [(own - 1 + n) % n, (own + 1) % n]) {
      const t = layout.tiles[i].site;
      if ((t.role === 'monument' || t.role === 'wonder') && i !== own) {
        const iv = t[key];
        const off = wedgeOffsets(iv, x, z);
        if (off.t >= 0 && off.t <= iv.half * 2) return { i, iv };
      }
    }
    const t = layout.tiles[own].site;
    const takes = t.role === 'monument' || t.role === 'wonder';
    return { i: own, iv: takes ? t[key] : t.wedge };
  };
  /** True where a tree of crown radius `crown` may grow at (x, z). */
  const isClear = (x, z, crown = 1) => {
    const o = outsideBoard(layout, x, z);
    // Patch 7: strict hard exclusion around the board & tiles so zero trees or canopies ever encroach.
    if (o < ZONES.midFront + crown + 1.4) return false;
    // Never plant trees in rivers, ocean, or wet banks (Amazon river, Pacific reefs).
    if (groundAt(x, z) < WATER_LEVEL + 0.55) return false;
    if (o > ZONES.deepBack) return true;
    // Keep clear of every continent's Hero Stage so trees frame the showcase cleanly.
    for (const st of stageClearZones) {
      if (Math.hypot(x - st.x, z - st.z) < st.r + crown) return false;
    }
    // Keep clear of all permanent foreground airports, runways, corners, and props.
    for (const ob of obstacleZones) {
      if (Math.hypot(x - ob.x, z - ob.z) < ob.r + crown + 0.8) return false;
    }
    const { i, iv } = ownerOf(x, z, o);
    if (!inWedge(iv, x, z, WEDGE_MARGIN + crown)) return false;
    for (const j of [i, (i - 1 + n) % n, (i + 1) % n]) {
      const s = sites[j];
      if (!s) continue;
      if (s.kind !== 'attraction' && inCorridor(corridors[j], x, z, crown)) return false;
    }
    return true;
  };

  // ---- Foliage: near trees cast shadows, the horizon's do not (the shadow box never reaches them).
  const placements = [];
  const horizonPlacements = [];
  // Patch 5A: every tree at its species' real height on the world scale (scale.js).
  const realScale = (type) => worldHeight(TREE_METRES[type] ?? 12) / (TREE_HEIGHTS[type] ?? 5);
  const place = (type, x, z, s, ry, list = placements) => {
    // Patch 7: hard safety net — no outer-world prop may ever land on or near the board tiles.
    if (outsideBoard(layout, x, z) < ZONES.midFront + 1.2) return;
    const y = groundAt(x, z);
    if (y < WATER_LEVEL + 0.45) return;
    list.push({ type, x, y: y - 0.05, z, s: s * (TREE_LIKE.has(type) || type === 'bush' ? realScale(type) : 1), ry });
  };

  // (1) Groves in Zones 2–3, each tree inside its owner's wedge, clear of sightlines and footprints.
  const randG = rng(board.size * 977 + layout.sides * 13);
  // Patch 5A: real-sized trees, so many more of them, packed into dense woods.
  const spacing = detail >= 1 ? 2.1 : 3.2;
  const outerR = layout.apothem + ZONES.deepBack;
  const budget = Math.round(2600 * detail);
  let grown = 0;
  for (let gx = -outerR; gx <= outerR && grown < budget; gx += spacing) {
    for (let gz = -outerR; gz <= outerR && grown < budget; gz += spacing) {
      const x = gx + (randG() - 0.5) * spacing * 0.9;
      const z = gz + (randG() - 0.5) * spacing * 0.9;
      const o = outsideBoard(layout, x, z);
      if (o < ZONES.midFront || o > ZONES.deepBack - 2) {
        randG();
        continue;
      }
      // Groves, not an even carpet: thicker further back.
      const mask = fbm2(x, z, 26, { seed: 71, octaves: 3 });
      const want = THREE.MathUtils.smoothstep(mask, 0.46, 0.56) * (0.45 + 0.55 * THREE.MathUtils.smoothstep(o, ZONES.midFront, ZONES.deepFront + 20));
      if (randG() > want) continue;
      const { i } = ownerOf(x, z, o);
      const weights = BIOME_PROPS[biomeAt(i)] || BIOME_PROPS.zone_europe;
      const type = pickWeighted(weights, randG, o > ZONES.deepFront);
      if (!type) continue;
      const s = 0.75 + randG() * 0.5;
      if (!isClear(x, z, (CROWN[type] ?? 1.5) * s)) continue;
      place(type, x, z, s, randG() * Math.PI * 2);
      grown += 1;
    }
  }

  // (2) Any site-attached trees pass through the same hard clearance check as groves.
  for (const site of sites) {
    for (const t of site?.trees ?? []) {
      if (isClear(t.x, t.z, 1.8)) place(t.type, t.x, t.z, t.s, t.ry);
    }
  }

  // (3) The horizon: each continent's woods on its own hills (Zone 4).
  const randH = rng(board.size * 131 + layout.sides);
  const horizonBudget = Math.round(3200 * detail);
  const sideOf = (x, z) => {
    let best = 0;
    let bestD = -Infinity;
    layout.normals.forEach((nm, k) => {
      const d = nm.x * x + nm.z * z;
      if (d > bestD) {
        bestD = d;
        best = k;
      }
    });
    return best;
  };
  const midR = layout.apothem + ZONES.horizon + 40;
  const tries = Math.round(((2 * Math.PI * midR) / 0.22) * detail);
  let planted = 0;
  for (let k = 0; k < tries && planted < horizonBudget; k += 1) {
    const a = randH() * Math.PI * 2;
    const o = ZONES.horizon - 8 + randH() ** 1.3 * 80;
    // `o` units outside the board along this direction (the board is a polygon, not a circle).
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    const side = sideOf(dx, dz);
    const nm = layout.normals[side];
    const r = (layout.apothem + o) / Math.max(0.5, nm.x * dx + nm.z * dz);
    const x = dx * r;
    const z = dz * r;
    const zone = terrain.zones[side];
    const density = HORIZON_DENSITY[zone] ?? 0.5;
    // Patch 5A: woods, not a sprinkle: dense where the forest mask is high, none elsewhere.
    if (randH() > density * THREE.MathUtils.smoothstep(fbm2(x, z, 34, { seed: 73 }), 0.47, 0.55)) continue;
    const y = groundAt(x, z);
    if (y < WATER_LEVEL + 0.35) continue;
    // Not on cliffs or above the tree line, and never inside a town.
    const slope = Math.hypot(groundAt(x + 1, z) - y, groundAt(x, z + 1) - y);
    // Patch 5A: a real tree line, and never on a horizon icon's cone.
    if (slope > 0.6 || y > 24) continue;
    if (terrain.iconWeight(x, z) > 0.02) continue;
    if (terrain.towns.some((t) => Math.hypot(x - t.x, z - t.z) < 17)) continue;
    if (outsideBoard(layout, x, z) < ZONES.deepBack + 2) continue;
    const type = pickWeighted(HORIZON_PROPS[zone] || HORIZON_PROPS.europe, randH, true);
    if (!type) continue;
    place(type, x, z, 0.85 + randH() * 0.4, randH() * Math.PI * 2, horizonPlacements);
    planted += 1;
  }
  const nearProps = buildPropInstances(placements);
  const farProps = buildPropInstances(horizonPlacements);
  farProps.group.traverse((o) => {
    o.castShadow = false;
  });
  group.add(nearProps.group, farProps.group);
  const props = {
    species: () => [...new Set([...nearProps.species(), ...farProps.species()])],
    dispose() {
      nearProps.dispose();
      farProps.dispose();
    },
  };

  // ---- Walled hilltop towns on the European horizon.
  const towns = terrain.towns.map((t, i) => buildTown(t, groundAt, 401 + i * 17));
  towns.forEach((t) => group.add(t));

  // ---- Soft clouds.
  const clouds = buildClouds(18, layout.worldRadius * 1.5, 3, 78);
  group.add(clouds.group);
  let daylight = 1;
  const tint = new THREE.Color();

  return {
    group,
    groundAt,
    /** Radius of the monument band (the camera's shadow focus uses it). */
    bandOuter: layout.apothem + ZONES.hubBack,
    props,
    /** True where a tree may grow (outside every sightline corridor, footprint and wedge margin). */
    isClear,
    /** Drifts the clouds; any cloud the camera flies into fades out instead of fogging the view. */
    update(time, camera) {
      for (const c of clouds.group.children) {
        const a = c.userData.angle + time * c.userData.speed * 0.2;
        c.position.x = Math.cos(a) * c.userData.dist;
        c.position.z = Math.sin(a) * c.userData.dist;
        const near = THREE.MathUtils.smoothstep(c.position.distanceTo(camera.position), 26, 48);
        // Thinner at night, so they read as moonlit veils rather than smoke.
        c.userData.material.opacity = CLOUD_OPACITY * near * (0.5 + 0.5 * daylight);
        c.visible = near > 0.01;
      }
    },
    /** Dims and cools the clouds at night, warms them at dawn and dusk. */
    setDaylight(k) {
      daylight = k;
      tint.setRGB(0.22 + 0.78 * k, 0.24 + 0.76 * k, 0.32 + 0.68 * k);
      clouds.materials.forEach((m) => m.color.copy(tint));
    },
    dispose() {
      props.dispose();
      disposeTrees();
      clouds.dispose();
      water.material.dispose();
      under.material.dispose();
      townMat?.dispose();
      townMat = null;
      group.traverse((o) => {
        if (o.geometry && !o.isInstancedMesh && !o.isSprite) o.geometry.dispose();
      });
    },
  };
}
