/* ============================================================================
   TOURIST TRAP — LANDMARK PLACEMENT
   Builds what stands behind every tile: the attraction's procedural
   landmark, the airport hub, or the corner / special-tile building. Each is
   modelled in its normalised site frame (kit.js), then fitted to its site
   (towering.js) and turned to face the board centre. Static parts are then
   merged into one mesh per material to keep draw calls low; animated parts
   (water, steam, torches, the gondola …) stay live and update every frame.

   Patch 3: every model is fitted strictly inside its tile's pie wedge and
   depth zone (towering.js fitToWedge): monuments in Zone 2 (widened into a
   small-prop neighbour's half of the back-space), airports and corners in
   Zones 1–2, small props in Zone 1, and the natural wonders are heightmap
   terrain in Zone 3 (terrain/wonders.js).

   Patch 4B: one cohesive procedural world (the .glb stand-in / swap path is
   gone). Builders live per continent (africa, asia, oceania, americas,
   europe; corners and airports in specials.js). Every monument stands at
   the same showcase distance with its true proportions, on a sculpted base
   pad with a soft contact shadow (plinths.js), and leaves a pair of
   uplight anchors at its foot for the gentle floodlit wash after dusk.
   ============================================================================ */

import * as THREE from 'three';
import { AFRICA } from './africa.js';
import { AMERICAS, disposeAmericas } from './americas.js';
import { ASIA, disposeAsia } from './asia.js';
import { EUROPE } from './europe.js';
import { createKit, animateFalls, disposeKitMaterials, mergeStatic } from './kit.js';
import { OCEANIA, disposeOceania } from './oceania.js';
import { buildSpecial } from './specials.js';
import { NATURAL } from './natural.js';
import { addPlinth, disposePlinths, plinthOf } from './plinths.js';
import { buildWonder, disposeWonders } from '../terrain/wonders.js';
import { fitToWedge, towerOf } from './towering.js';
import { packMonuments } from './placement.js';
import { TREE_HEIGHTS } from '../biomes/trees.js';
import { REAL_HEIGHT, TREE_METRES, landmarkHeight, natureHeight, worldHeight } from '../scale.js';
import { interval, wrapPi } from '../layout.js';

/** Patch 5A: the natural sites are real landforms now (natural.js), replacing the older stand-ins. */
/** Patch 5A: landmarks turned on their site (radians): the Golden Gate spans out into the distance. */
/** Patch 5A: how far a natural wonder may spread (tiles each side) and its depth zone (from the edge). */
const WONDER_SPAN = 4.5;
const WONDER_FRONT = 52;
const WONDER_BACK = 165;

const TURN = { 'golden-gate': Math.PI / 2 - 0.42, 'ponte-vecchio': Math.PI / 2 - 0.5 };

export const LANDMARK_BUILDERS = { ...AFRICA, ...ASIA, ...OCEANIA, ...AMERICAS, ...EUROPE, ...NATURAL };

/** Bounds of a normalised model: everything, and the parts that stand up (not flat dressing such as water). */
function measure(model) {
  model.updateMatrixWorld(true);
  const all = new THREE.Box3();
  const core = new THREE.Box3();
  const b = new THREE.Box3();
  model.traverse((o) => {
    if (!o.isMesh) return;
    b.setFromObject(o, true);
    all.union(b);
    // A landmark's own trees are dressing: they may spill past the core.
    if (b.max.y - b.min.y > 0.06 && !o.userData.tree && !o.userData.plinth) core.union(b);
  });
  if (all.isEmpty()) all.set(new THREE.Vector3(-0.3, 0, 0.2), new THREE.Vector3(0.3, 0.3, 0.8));
  if (core.isEmpty()) core.copy(all);
  return { all, core };
}

/**
 * @param {object} board engine board
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 * @param {{groundAt?:(x:number, z:number)=>number}} [options]
 */
/**
 * Patch 5A: a landform's low ground melts into the world's own ground colour towards the
 * edges of its grid, so no square of jungle or meadow shows round a natural site.
 */
function blendLandform(mesh, colorAt) {
  const g = mesh.geometry;
  const pos = g.attributes.position;
  const col = g.attributes.color;
  const nrm = g.attributes.normal;
  if (!pos || !col) return;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  const w = max.x - min.x || 1;
  const d = max.z - min.z || 1;
  const span = max.y - min.y || 1;
  const v = new THREE.Vector3();
  const land = new THREE.Color();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const e = Math.min((x - min.x) / w, (max.x - x) / w, (z - min.z) / d, (max.z - z) / d);
    const edgeT = 1 - THREE.MathUtils.smoothstep(e, 0.02, 0.3);
    const t = (0.5 + 0.5 * edgeT) * (1 - THREE.MathUtils.smoothstep((y - min.y) / span, 0.03, 0.14));
    if (t <= 0.001) continue;
    mesh.localToWorld(v.set(x, y, z));
    colorAt(v.x, v.z, v.y, 1 - (nrm ? nrm.getY(i) : 1), land);
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i)).lerp(land, t);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
}

export function createLandmarks(board, layout, { groundAt = () => 0, flatten = null, colorAt = null } = {}) {
  const group = new THREE.Group();
  group.name = 'landmarks';
  const dynamic = new Set();
  const roots = [];
  /**
   * Night-light anchors other modules use: runway light rows, beacons and searchlights, candles,
   * Patch 4B: lamps (small warm light sources such as bridge deck lamps) and uplights (the soft
   * floodlit wash at a monument's foot).
   */
  const anchors = { runways: [], beacons: [], candles: [], lamps: [], uplights: [] };
  /** Per tile: where its monument stands and how big it is (trees, cameras, night lights). */
  const sites = [];
  const updatesBySite = new Map();

  /**
   * Patch 5A: room for each natural wonder: up to WONDER_SPAN tiles either side of its own,
   * shared halfway with the next wonder, out to WONDER_BACK beyond the board edge, and its
   * real-world-scale height (scale.js natureHeight) as the ceiling.
   */
  const wonderTiles = layout.tiles.filter((t) => t.site.role === 'wonder');
  function wonderRoom(tile, engineTile) {
    const n = layout.tiles.length;
    const step = (Math.PI * 2) / n;
    let lo = WONDER_SPAN * step;
    let hi = WONDER_SPAN * step;
    for (const o of wonderTiles) {
      if (o === tile) continue;
      const d = wrapPi(o.site.wedge.mid - tile.site.wedge.mid) * tile.site.wedge.dir;
      if (d > 0) hi = Math.min(hi, d / 2);
      else lo = Math.min(lo, -d / 2);
    }
    const dir = tile.site.wedge.dir;
    const iv = interval(tile.site.wedge.mid - lo * dir, tile.site.wedge.mid + hi * dir);
    return { iv, colorAt, front: WONDER_FRONT, back: WONDER_BACK, maxHeight: natureHeight(REAL_HEIGHT[engineTile.landmarkId]?.m ?? 1500) };
  }

  /** Models waiting for their place: monuments are packed once every other site stands. */
  const deferred = [];
  /** Ground already taken by airports, corner buildings and tile props (circles). */
  const obstacles = [];
  /** Ground the deep natural wonders cover (polar sectors). */
  const sectors = [];

  for (const tile of layout.tiles) {
    const engineTile = board.tiles[tile.index];

    // Patch 3: natural wonders rise as heightmap terrain deep in Zone 3.
    if (tile.site.role === 'wonder') {
      const w = buildWonder(engineTile, tile, layout, groundAt, wonderRoom(tile, engineTile));
      const view = new THREE.Vector2(w.site.anchor.x - tile.center.x, w.site.anchor.z - tile.center.z).normalize();
      sites[tile.index] = {
        index: tile.index,
        kind: engineTile.kind,
        role: 'wonder',
        landmarkId: engineTile.landmarkId,
        biome: engineTile.biome ?? null,
        anchor: w.site.anchor,
        radius: w.site.radius,
        height: w.site.height,
        front: w.site.front,
        back: w.site.back,
        yaw: tile.site.yaw,
        view: { x: view.x, z: view.y },
        maxRadius: w.site.maxRadius,
        trees: w.site.trees,
        slopes: w.site.slopes,
        iv: w.site.iv ?? tile.site.deep,
        circles: [],
        fit: null,
      };
      const iv = w.site.iv ?? tile.site.deep;
      sectors.push({ start: iv.start, end: iv.end, dir: iv.dir, half: iv.half, rFront: w.site.front, rBack: w.site.back });
      roots.push(w.group);
      group.add(w.group);
      continue;
    }

    const root = new THREE.Group();
    root.name = `site-${tile.index}`;
    const model = new THREE.Group();
    root.add(model);
    const k = createKit(model, tile.index * 31 + 7);
    // Anchors are asked for while building, before the site is fitted: hand out vectors, fill them in after.
    const pending = [];
    const toWorld = (x, y, z) => {
      const v = new THREE.Vector3();
      pending.push([v, x, y, z]);
      return v;
    };
    const ctx = { tile: engineTile, layout: tile, board, anchors, k, toWorld, scale: tile.site.unit };
    if (engineTile.kind === 'attraction') {
      const build = LANDMARK_BUILDERS[engineTile.landmarkId];
      if (build) build(k, ctx);
    } else {
      buildSpecial(engineTile, k, ctx);
    }

    // Patch 5A: long landmarks may turn to run away from the board (into the background).
    if (TURN[engineTile.landmarkId]) model.rotation.y = TURN[engineTile.landmarkId];
    // Patch 4B: a sculpted base pad and a contact shadow, inside what the model already covers.
    const bounds = measure(model);
    const lift = addPlinth(model, plinthOf(engineTile), bounds, engineTile.biome);
    if (lift) for (const p of pending) p[2] += lift;
    const { all } = lift ? measure(model) : bounds;
    const entry = { tile, engineTile, root, model, k, pending, all, core: bounds.core, lift };
    if (tile.site.role === 'monument') {
      deferred.push(entry);
      continue;
    }
    // Patch 3: strictly inside the tile's pie wedge (and its share of a neighbour's back-space).
    const fit = fitToWedge(all, tile.site, towerOf(engineTile), layout);
    model.position.z = -fit.shift;
    root.position.set(fit.dir.x * fit.rf, 0, fit.dir.z * fit.rf);
    obstacles.push({ x: fit.center.x, z: fit.center.z, r: Math.max(fit.radius, fit.halfWidth) });
    finish(entry, fit);
  }

  // Patch 5A: every monument at its real-world size (scale.js), packed round the board (placement.js).
  const sized = deferred.map((entry) => {
    const id = entry.engineTile.landmarkId;
    // A builder may name the model height its real height refers to (Old Faithful's plume).
    const coreTop = Math.max(0.05, entry.k.root.userData.refHeight ?? entry.core.max.y);
    const H = landmarkHeight(id);
    const sy = H / coreTop;
    const { all, core } = entry;
    // Natural settings (lagoons, sounds, hot-spring basins) are squeezed across, never buildings' heights.
    // A building is measured by what stands (its own water and lawns may spread past the cap),
    // so its proportions never get squeezed by its setting.
    const nature = REAL_HEIGHT[id]?.nature;
    const span = nature ? all : core;
    const r = (Math.max(span.max.x - span.min.x, span.max.z - span.min.z) / 2) * sy;
    const cap = nature ? Math.max(12, H * (REAL_HEIGHT[id].spread ?? 0.95)) : Math.max(10, H * 1.7);
    const s = r > cap ? sy * (cap / r) : sy;
    return { entry, s, v: sy / s, hw: ((all.max.x - all.min.x) / 2) * s, hd: ((all.max.z - all.min.z) / 2) * s };
  });
  const spots = packMonuments(
    layout,
    sized.map((m) => ({ index: m.entry.tile.index, hw: m.hw, hd: m.hd })),
    obstacles,
    sectors,
  );
  flatten?.(sized.map((m) => ({ ...spots.get(m.entry.tile.index), r: Math.hypot(m.hw, m.hd) })));
  for (const m of sized) {
    const { entry, s, v, hw, hd } = m;
    const spot = spots.get(entry.tile.index);
    const { all } = entry;
    // Centred on its spot, facing the board centre.
    entry.model.position.set(-(all.min.x + all.max.x) / 2, 0, -(all.min.z + all.max.z) / 2);
    const rho = Math.hypot(spot.x, spot.z) || 1;
    const dir = { x: spot.x / rho, z: spot.z / rho };
    let base = Infinity;
    for (const c of spot.circles) base = Math.min(base, groundAt(c.x, c.z));
    entry.root.position.set(spot.x, Number.isFinite(base) ? base : 0, spot.z);
    finish(entry, {
      s,
      v,
      dir,
      yaw: spot.yaw,
      center: { x: spot.x, z: spot.z },
      radius: Math.max(hw, hd),
      height: entry.all.max.y * s * v,
      front: rho - hd,
      back: rho + hd,
      halfWidth: hw,
      maxRadius: Math.max(hw, hd),
      circles: spot.circles,
      push: spot.push,
    });
  }

  /** Scales, turns and places a fitted model, then records its site. */
  function finish({ tile, engineTile, root, model, k, pending }, fit) {
    // A landmark's own trees keep their natural proportions under the site's vertical stretch.
    if (fit.v !== 1) model.traverse((o) => o.userData.tree && (o.scale.y = o.scale.x / fit.v));
    // Patch 5A: and grow (or shrink) to their species' real height at the world scale.
    model.traverse((o) => {
      if (!o.userData.tree || !o.userData.treeType) return;
      const modelled = (TREE_HEIGHTS[o.userData.treeType] ?? 5) * o.userData.treeScale * fit.s;
      const want = worldHeight(TREE_METRES[o.userData.treeType] ?? 15) * (0.85 + (((o.id * 37) % 11) / 10) * 0.3);
      const f = THREE.MathUtils.clamp(want / Math.max(0.01, modelled), 0.45, 1.6);
      o.scale.multiplyScalar(f);
    });
    root.rotation.y = fit.yaw;
    root.scale.set(fit.s, fit.s * fit.v, fit.s);
    group.add(root);
    root.updateMatrixWorld(true);
    for (const [v, x, y, z] of pending) model.localToWorld(v.set(x, y, z));
    if (colorAt) model.traverse((o) => o.userData.landform && blendLandform(o, colorAt));

    // Where the monument stands, in world space.
    const anchor = new THREE.Vector3(fit.center.x, 0, fit.center.z);
    const view = new THREE.Vector2(anchor.x - tile.center.x, anchor.z - tile.center.z).normalize();
    sites[tile.index] = {
      index: tile.index,
      kind: engineTile.kind,
      role: tile.site.role,
      landmarkId: engineTile.landmarkId ?? null,
      biome: engineTile.biome ?? null,
      anchor,
      radius: fit.radius,
      height: fit.height,
      /** Distance of the front and the back of the site from the board centre. */
      front: fit.front,
      back: fit.back,
      yaw: fit.yaw,
      /** Direction a traveler on the tile looks to see this monument. */
      view: { x: view.x, z: view.y },
      maxRadius: fit.maxRadius,
      trees: [],
      iv: tile.site.role === 'monument' ? tile.site.mid : tile.site.wedge,
      /** Patch 5A: the ground it covers (circles), for trees and the terrain. */
      circles: fit.circles ?? [{ x: fit.center.x, z: fit.center.z, r: fit.radius }],
      fit,
    };

    roots.push(root);
    // Patch 4B: two soft uplights at a monument's front corners, aimed back at it (nightLights.js).
    if (engineTile.kind === 'attraction' && fit.height > 0.5) {
      const half = Math.max(0.4, fit.halfWidth * 0.55);
      const lat = { x: fit.dir.z, z: -fit.dir.x };
      for (const side of [-1, 1]) {
        anchors.uplights.push({
          position: new THREE.Vector3(fit.dir.x * (fit.front + 0.3) + lat.x * side * half, root.position.y + Math.min(2.4, fit.height * 0.14), fit.dir.z * (fit.front + 0.3) + lat.z * side * half),
          size: Math.min(7, 1.4 + fit.height * 0.22),
          site: tile.index,
        });
      }
    }
    updatesBySite.set(tile.index, k.updates);
    k.dynamicSet.forEach((m) => dynamic.add(m));
  }

  // Bake everything that never moves.
  mergeStatic(group, roots, dynamic);
  group.traverse((o) => {
    if (o.isMesh && !o.userData.noShadowCast && dynamic.has(o)) o.castShadow = true;
  });

  return {
    group,
    anchors,
    sites,
    update(time, cycle) {
      animateFalls(time);
      for (const list of updatesBySite.values()) for (const fn of list) fn(time, cycle);
    },
    dispose() {
      // Landmark-specific materials (glows, tinted rock, sprites) are only
      // reachable through the meshes, so collect them while walking the tree.
      const materials = new Set();
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => materials.add(m));
      });
      materials.forEach((m) => m.dispose());
      disposeKitMaterials();
      disposePlinths();
      disposeOceania();
      disposeAmericas();
      disposeAsia();
      disposeWonders();
    },
  };
}
