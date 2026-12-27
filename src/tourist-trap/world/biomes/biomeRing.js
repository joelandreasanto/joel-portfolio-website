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
import { PIT_FLOOR_Y, ZONES, outsideBoard, wrapPi } from '../layout.js';
import { ground } from '../materials.js';
import { BIOME_TINTS, WATER_LEVEL } from '../terrain/ground.js';
import { buildHorizonPeaks } from '../terrain/horizonPeaks.js';
import { fbm2 } from '../terrain/noise.js';
import { CLOUD_OPACITY, buildClouds, buildPropInstances } from './props.js';
import { TREE_HEIGHTS, disposeTrees } from './trees.js';
import { TREE_METRES, worldHeight } from '../scale.js';

export { BIOME_TINTS };

/** Props that are trees (the ones allowed on the horizon and in groves). */
const TREE_LIKE = new Set(['palm', 'pine', 'snowPine', 'cypress', 'cherry', 'acacia', 'jungleTree', 'olive', 'deadTree', 'broadleaf']);
/** Rough canopy radius of a prop at scale 1. */
const CROWN = { palm: 2.2, broadleaf: 1.7, jungleTree: 2.0, olive: 1.4, cherry: 1.7, acacia: 1.5, bush: 0.7, pine: 1.6, snowPine: 1.6, cypress: 0.5, deadTree: 1.1 };

/**
 * Patch 9: Continent-coherent woodland palettes (never mixed randomly across tile wedges!).
 * Europe = broadleaf countryside + Alpine spruce/pine; North America = classic Tannen (pine + snowPine);
 * Asia = valley pine + cherry (zero palms mixed with pines); South America = dense Amazon jungle;
 * Africa = pure Serengeti acacia; Oceania = coastal/island palms + Outback desert scrub.
 */
const CONTINENT_WOODS = {
  africa: { near: null, far: { acacia: 5 } },
  asia: { near: { pine: 4, cherry: 1 }, far: { pine: 5, cherry: 1 } },
  oceania: { near: { palm: 4 }, far: { palm: 5 } },
  oceaniaOutback: { near: { olive: 2, bush: 3 }, far: { olive: 2, bush: 3 } },
  southAmerica: { near: { jungleTree: 5, palm: 1 }, far: { jungleTree: 5, palm: 1 } },
  northAmerica: { near: { pine: 4, snowPine: 2 }, far: { pine: 3, snowPine: 3 } },
  europe: { near: { broadleaf: 4, pine: 1 }, far: { pine: 3, snowPine: 1, broadleaf: 2 } },
};
/** How thickly each continent's horizon is wooded (0 … 1). */
const HORIZON_DENSITY = { africa: 0.55, asia: 0.85, oceania: 0.8, southAmerica: 1.0, northAmerica: 0.94, europe: 0.78 };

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
  while (o < ZONES.deepFront) list.push((o += 2.2));
  while (o < ZONES.deepBack) list.push((o += 3.5));
  while (o < farEnd) list.push((o += 4.2));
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

/**
 * Patch 9: Midground architectural & scenic ribbons between the Hero Stages and distant mountains:
 *   • North America: a clean, straight scenic Rockies Highway (two-lane asphalt + dashed yellow
 *     centerline) cutting through dense Tannen / spruce forests toward Lake Louise.
 *   • Europe: a gentle countryside lane with tiny half-timbered farmhouses beside patchwork meadows.
 * Returns { group, roadSegments } so trees stay cleanly off the roads!
 */
function buildMidgroundScenery(layout, terrain) {
  const group = new THREE.Group();
  group.name = 'midground-scenery';
  const roadSegments = [];
  const parts = [];
  const paintGeo = (geo, hex) => {
    const c = new THREE.Color(hex);
    const n = geo.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) arr.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return geo.index ? geo.toNonIndexed() : geo;
  };
  const { groundAt } = terrain;
  const order = layout.tiles[0]?.site.wedge.dir ?? 1;

  terrain.zones.forEach((zone, k) => {
    const nm = layout.normals[k];
    const tan = { x: nm.z * order, z: -nm.x * order };
    const yaw = Math.atan2(nm.x, nm.z);

    if (zone === 'northAmerica') {
      // Straight scenic American Highway running from the right midground flank straight into the Rockies woods.
      const lat = 26;
      const oStart = 28;
      const oEnd = 248;
      const step = 6;
      const ax = nm.x * (layout.apothem + oStart) + tan.x * lat;
      const az = nm.z * (layout.apothem + oStart) + tan.z * lat;
      const bx = nm.x * (layout.apothem + oEnd) + tan.x * lat;
      const bz = nm.z * (layout.apothem + oEnd) + tan.z * lat;
      roadSegments.push({ ax, az, bx, bz, halfW: 3.6 });

      for (let o = oStart; o < oEnd; o += step) {
        const om = o + step * 0.5;
        const x = nm.x * (layout.apothem + om) + tan.x * lat;
        const z = nm.z * (layout.apothem + om) + tan.z * lat;
        const y0 = groundAt(nm.x * (layout.apothem + o) + tan.x * lat, nm.z * (layout.apothem + o) + tan.z * lat);
        const y1 = groundAt(nm.x * (layout.apothem + o + step) + tan.x * lat, nm.z * (layout.apothem + o + step) + tan.z * lat);
        const ym = (y0 + y1) * 0.5;
        const pitch = Math.atan2(y1 - y0, step);
        const segLen = Math.hypot(step, y1 - y0) + 0.12;
        // Gravel shoulder + dark asphalt carriageway.
        const shoulder = new THREE.BoxGeometry(3.8, 0.12, segLen);
        shoulder.rotateX(-pitch);
        shoulder.rotateY(yaw);
        shoulder.translate(x, ym + 0.04, z);
        parts.push(paintGeo(shoulder, '#8e8678'));
        const road = new THREE.BoxGeometry(2.8, 0.14, segLen);
        road.rotateX(-pitch);
        road.rotateY(yaw);
        road.translate(x, ym + 0.06, z);
        parts.push(paintGeo(road, '#2e333a'));
        // Crisp dashed yellow highway centerline every other segment.
        if (Math.round(o / step) % 2 === 0) {
          const dash = new THREE.BoxGeometry(0.16, 0.16, segLen * 0.55);
          dash.rotateX(-pitch);
          dash.rotateY(yaw);
          dash.translate(x, ym + 0.075, z);
          parts.push(paintGeo(dash, '#e8b923'));
        }
        // Subtle white edge stripes.
        for (const ex of [-1.22, 1.22]) {
          const edge = new THREE.BoxGeometry(0.1, 0.16, segLen);
          edge.rotateX(-pitch);
          edge.rotateY(yaw);
          edge.translate(x + tan.x * ex * order, ym + 0.072, z + tan.z * ex * order);
          parts.push(paintGeo(edge, '#e8ecee'));
        }
      }
    } else if (zone === 'europe') {
      // Charming European countryside gravel lane curving past two small half-timbered farmhouses.
      const lat0 = -25;
      const oStart = 32;
      const oEnd = 175;
      const step = 6;
      const lanePt = (o) => {
        const lat = lat0 + Math.sin((o - oStart) / 36) * 5.5;
        return { x: nm.x * (layout.apothem + o) + tan.x * lat, z: nm.z * (layout.apothem + o) + tan.z * lat };
      };
      for (let o = oStart; o < oEnd; o += step) {
        const p0 = lanePt(o);
        const p1 = lanePt(o + step);
        roadSegments.push({ ax: p0.x, az: p0.z, bx: p1.x, bz: p1.z, halfW: 2.6 });
        const y0 = groundAt(p0.x, p0.z);
        const y1 = groundAt(p1.x, p1.z);
        const dx = p1.x - p0.x;
        const dz = p1.z - p0.z;
        const len = Math.hypot(dx, dz) + 0.14;
        const seg = new THREE.BoxGeometry(1.75, 0.1, len);
        seg.rotateX(-Math.atan2(y1 - y0, Math.hypot(dx, dz)));
        seg.rotateY(Math.atan2(dx, dz));
        seg.translate((p0.x + p1.x) * 0.5, (y0 + y1) * 0.5 + 0.04, (p0.z + p1.z) * 0.5);
        parts.push(paintGeo(seg, '#c8bba0'));
      }
      // Two small European countryside cottages beside the lane.
      for (const [oC, sideOff, ryOff] of [[78, -5.2, 0.25], [122, 5.4, -0.3]]) {
        const p = lanePt(oC);
        const cx = p.x + tan.x * sideOff;
        const cz = p.z + tan.z * sideOff;
        const cy = groundAt(cx, cz);
        roadSegments.push({ ax: cx - 3, az: cz, bx: cx + 3, bz: cz, halfW: 4.2 });
        const body = new THREE.BoxGeometry(3.2, 2.2, 2.4);
        body.translate(0, 1.0, 0);
        body.rotateY(yaw + ryOff);
        body.translate(cx, cy, cz);
        parts.push(paintGeo(body, '#ebe2ce'));
        const roof = new THREE.ConeGeometry(2.6, 1.6, 4);
        roof.rotateY(Math.PI / 4 + yaw + ryOff);
        roof.scale(1.15, 1, 0.92);
        roof.translate(cx, cy + 2.75, cz);
        parts.push(paintGeo(roof, '#a94f35'));
      }
    }
  });

  if (parts.length) {
    const geo = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, townMaterial());
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.name = 'midground-roads';
    group.add(mesh);
  }

  return { group, roadSegments };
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
  const farEnd = ZONES.horizonOuter + 95;
  const farRadius = (layout.apothem + farEnd) / Math.cos(Math.PI / layout.sides);

  // ---- Ground, dedicated high-resolution horizon peak meshes, midground roads, and shared water ring.
  const groundMesh = buildGround(layout, terrain, { per: detail >= 1 ? 2.6 : 1.5, farEnd });
  group.add(groundMesh);
  const horizonPeaks = buildHorizonPeaks(terrain, { detail });
  group.add(horizonPeaks.group);
  const midground = buildMidgroundScenery(layout, terrain);
  group.add(midground.group);
  const water = buildWater(layout, farRadius);
  group.add(water.mesh);
  // Fill the board footprint below the sunken park so no gaps show at grazing angles.
  const under = new THREE.Mesh(new THREE.CircleGeometry(layout.apothem * 1.02, layout.sides).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3b362f }));
  under.position.y = PIT_FLOOR_Y - 0.35;
  group.add(under);

  const halfSide = Math.PI / layout.sides;
  const centres = layout.normals.map((nm) => Math.atan2(nm.x, nm.z));
  const order = layout.tiles[0]?.site.wedge.dir ?? 1;

  /** True where a tree of crown radius `crown` may grow at (x, z) — NO straight wedge firebreaks! */
  const isClear = (x, z, crown = 1) => {
    const o = outsideBoard(layout, x, z);
    // Strict hard exclusion around the board & tiles so zero trees or canopies ever encroach.
    if (o < ZONES.midFront + crown + 1.4) return false;
    // Never plant trees in rivers, ocean, lagoons, or wet banks.
    const y = groundAt(x, z);
    if (y < WATER_LEVEL + 0.65) return false;
    // Never plant trees climbing steep cliffs or tall Guilin karst towers!
    const slope = Math.hypot(groundAt(x + 1.4, z) - y, groundAt(x, z + 1.4) - y) / 1.4;
    if (slope > 0.34 || y > 9.5) return false;
    // Keep clear of midground scenic highways & country lanes.
    for (const seg of midground.roadSegments) {
      if (segDistance(x, z, seg.ax, seg.az, seg.bx, seg.bz).d < seg.halfW + crown) return false;
    }
    if (o > ZONES.deepBack) return true;
    // Keep clear of every continent's Hero Stage core so trees frame the showcase naturally.
    for (const st of stageClearZones) {
      if (Math.hypot(x - st.x, z - st.z) < st.r + crown) return false;
    }
    // Keep clear of all permanent foreground airports, runways, corners, and special props.
    for (const ob of obstacleZones) {
      if (Math.hypot(x - ob.x, z - ob.z) < ob.r + crown + 0.8) return false;
    }
    // Keep clear of permanent Deadvlei clay pans (their own dead camelthorns are planted explicitly below).
    for (const dv of terrain.deadvleis ?? []) {
      if (Math.hypot(x - dv.x, z - dv.z) < dv.outerR * 0.92) return false;
    }
    return true;
  };

  // ---- Foliage: near trees cast shadows, horizon trees do not.
  const placements = [];
  const horizonPlacements = [];
  const realScale = (type) => worldHeight(TREE_METRES[type] ?? 12) / (TREE_HEIGHTS[type] ?? 5);
  const place = (type, x, z, s, ry, list = placements, { allowLow = false, distShrink = true } = {}) => {
    const o = outsideBoard(layout, x, z);
    if (o < ZONES.midFront + 1.2) return;
    const y = groundAt(x, z);
    if (!allowLow && y < WATER_LEVEL + 0.5) return;
    // Patch 9: Keep trees realistically proportioned beside huge karst spires & distant mountains!
    const propScale = distShrink ? 0.86 - 0.36 * THREE.MathUtils.smoothstep(o, 50, 210) : 1;
    const baseS = TREE_LIKE.has(type) || type === 'bush' ? realScale(type) * propScale : 1;
    list.push({ type, x, y: y - 0.05, z, s: s * baseS, ry });
  };

  // (1) Clustered, continent-coherent forests in Zones 2–3 (ZERO straight wedge lines!).
  const randG = rng(board.size * 977 + layout.sides * 13);
  const spacing = detail >= 1 ? 1.85 : 2.9;
  const outerR = layout.apothem + ZONES.deepBack;
  const budget = Math.round(5200 * detail);
  let grown = 0;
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
  for (let gx = -outerR; gx <= outerR && grown < budget; gx += spacing) {
    for (let gz = -outerR; gz <= outerR && grown < budget; gz += spacing) {
      const x = gx + (randG() - 0.5) * spacing * 0.85;
      const z = gz + (randG() - 0.5) * spacing * 0.85;
      const o = outsideBoard(layout, x, z);
      if (o < ZONES.midFront + 2 || o > ZONES.deepBack - 2) {
        randG();
        continue;
      }
      const side = sideOf(x, z);
      const zone = terrain.zones[side];
      // Africa: keep Sahara erg dunes clean and bare (Serengeti acacias grow behind the dunes; Deadvlei dead trees planted below).
      if (zone === 'africa') {
        randG();
        continue;
      }
      const phi = Math.atan2(x, z);
      const f = 0.5 + (wrapPi(phi - centres[side]) * order) / (2 * halfSide);
      const patch = fbm2(x, z, 38, { seed: 71, octaves: 3 });
      const micro = fbm2(x, z, 13, { seed: 79, octaves: 2 });
      const isAmazon = zone === 'southAmerica' && o > 44;
      const isOceaniaOutback = zone === 'oceania' && f < 0.44;
      let forestMask;
      if (isAmazon) {
        forestMask = THREE.MathUtils.smoothstep(patch * 0.65 + micro * 0.35, 0.24, 0.42);
      } else if (zone === 'northAmerica') {
        // Dense Tannen / spruce woods framing the Rockies highway (leaving the red-rock canyon flank lighter).
        const redClear = f < 0.32 ? 0.45 : 1.0;
        forestMask = THREE.MathUtils.smoothstep(patch, 0.44, 0.55) * redClear;
      } else if (isOceaniaOutback) {
        forestMask = THREE.MathUtils.smoothstep(patch, 0.56, 0.66) * 0.4;
      } else {
        // Coherent forest stands with defined treelines & open meadows between them.
        forestMask = THREE.MathUtils.smoothstep(patch, 0.48, 0.57) * THREE.MathUtils.smoothstep(micro, 0.32, 0.5);
      }
      const depthBoost = isAmazon ? 0.96 : 0.48 + 0.52 * THREE.MathUtils.smoothstep(o, ZONES.midFront + 8, ZONES.deepFront + 32);
      if (randG() > forestMask * depthBoost) continue;
      const palette = isOceaniaOutback ? CONTINENT_WOODS.oceaniaOutback.near : CONTINENT_WOODS[zone]?.near;
      if (!palette) continue;
      const type = pickWeighted(palette, randG, false);
      if (!type) continue;
      const s = isAmazon ? 0.72 + randG() * 0.55 : 0.7 + randG() * 0.52;
      if (!isClear(x, z, (CROWN[type] ?? 1.5) * s)) continue;
      place(type, x, z, s, randG() * Math.PI * 2);
      grown += 1;
    }
  }

  // (2) Permanent open-front Namib / Deadvlei clay pan: ~46 clearly visible blackened camelthorn trees!
  const randDv = rng(board.size * 313 + 7);
  for (const dv of terrain.deadvleis ?? []) {
    const count = Math.round(46 * detail);
    for (let k = 0; k < count; k += 1) {
      const a = randDv() * Math.PI * 2;
      const rr = Math.sqrt(randDv()) * (dv.panR - 1.4);
      const x = dv.x + Math.cos(a) * rr;
      const z = dv.z + Math.sin(a) * rr;
      place('deadTree', x, z, 0.85 + randDv() * 0.55, randDv() * Math.PI * 2, placements, { allowLow: true, distShrink: false });
    }
  }

  // (3) The horizon (Zone 4): true clustered forests, dense Amazon rainforest, wide Serengeti acacia
  // savanna at Kilimanjaro's foot, Guilin valley groves (never on cliffs!), Lake Louise Tannen woods,
  // and tropical Pacific island palm groves.
  const randH = rng(board.size * 131 + layout.sides);
  const horizonBudget = Math.round(7400 * detail);
  const midR = layout.apothem + ZONES.horizon + 100;
  const tries = Math.round(((2 * Math.PI * midR) / 0.13) * detail);
  let planted = 0;
  for (let k = 0; k < tries && planted < horizonBudget; k += 1) {
    const a = randH() * Math.PI * 2;
    const o = ZONES.deepBack + 1 + randH() ** 1.08 * 210;
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    const side = sideOf(dx, dz);
    const nm = layout.normals[side];
    const r = (layout.apothem + o) / Math.max(0.5, nm.x * dx + nm.z * dz);
    const x = dx * r;
    const z = dz * r;
    const zone = terrain.zones[side];
    const phi = Math.atan2(x, z);
    const f = 0.5 + (wrapPi(phi - centres[side]) * order) / (2 * halfSide);
    const density = HORIZON_DENSITY[zone] ?? 0.7;

    if (zone === 'africa') {
      // Wide authentic Serengeti Savanna (o = 195..370) dotted with clustered flat-top acacia groves!
      if (o < 195 || o > 372) continue;
      const grove = THREE.MathUtils.smoothstep(fbm2(x, z, 32, { seed: 75, octaves: 3 }), 0.44, 0.58);
      if (randH() > grove * 0.78) continue;
    } else if (zone === 'southAmerica') {
      // Vast unbroken Amazon rainforest running all the way up to the Andes foothills.
      const canopy = THREE.MathUtils.smoothstep(fbm2(x, z, 42, { seed: 73, octaves: 3 }), 0.25, 0.42);
      if (randH() > canopy * 0.96) continue;
    } else if (zone === 'oceania') {
      const isOutback = f < 0.44 && o < ZONES.horizon + 145;
      const grove = THREE.MathUtils.smoothstep(fbm2(x, z, 28, { seed: 73, octaves: 3 }), isOutback ? 0.56 : 0.36, isOutback ? 0.68 : 0.52);
      if (randH() > density * grove * (isOutback ? 0.35 : 1)) continue;
    } else if (zone === 'northAmerica') {
      // Dense Tannen & snow-spruce forests framing the scenic highway and wrapping around Lake Louise!
      const grove = THREE.MathUtils.smoothstep(fbm2(x, z, 38, { seed: 73, octaves: 3 }), 0.42, 0.54);
      if (randH() > density * grove) continue;
    } else {
      const grove = THREE.MathUtils.smoothstep(fbm2(x, z, 36, { seed: 73, octaves: 3 }), 0.47, 0.58);
      if (randH() > density * grove) continue;
    }

    // Keep trees cleanly off midground scenic highways.
    if (midground.roadSegments.some((seg) => segDistance(x, z, seg.ax, seg.az, seg.bx, seg.bz).d < seg.halfW + 1.5)) continue;

    const y = groundAt(x, z);
    if (y < WATER_LEVEL + 0.6) continue;
    const slope = Math.hypot(groundAt(x + 1.5, z) - y, groundAt(x, z + 1.5) - y) / 1.5;
    // Strict slope & elevation guard so ZERO trees ever climb steep Guilin karst cliffs or alpine rock walls!
    const maxTreeY = zone === 'asia' ? 7.5 : 18;
    const maxSlope = zone === 'asia' ? 0.26 : 0.42;
    if (slope > maxSlope || y > maxTreeY) continue;
    if (terrain.iconWeight(x, z) > 0.04) continue;
    if (terrain.towns.some((t) => Math.hypot(x - t.x, z - t.z) < 20)) continue;
    if (outsideBoard(layout, x, z) < ZONES.deepBack) continue;
    const isOceaniaOutback = zone === 'oceania' && f < 0.44 && o < ZONES.horizon + 145;
    const palette = isOceaniaOutback ? CONTINENT_WOODS.oceaniaOutback.far : CONTINENT_WOODS[zone]?.far;
    if (!palette) continue;
    const type = pickWeighted(palette, randH, false);
    if (!type) continue;
    place(type, x, z, 0.72 + randH() * 0.5, randH() * Math.PI * 2, horizonPlacements);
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
      horizonPeaks.dispose();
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
