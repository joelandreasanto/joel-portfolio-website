/* ============================================================================
   TOURIST TRAP — LANDMARK PLACEMENT
   Builds what stands behind every tile: the attraction's procedural
   landmark, the airport hub, or the corner / special-tile building. Each is
   modelled in its normalised site frame (kit.js), then fitted to its site
   (towering.js, Patch 2): scaled 2.5×–3.5× taller than in Phase 4, stepped
   back from the board just far enough to find room between its neighbours,
   and turned to face the board centre. Static parts are then merged into one
   mesh per material to keep draw calls low; animated parts (water, steam,
   torches, the gondola …) stay live and update every frame.

   Patch 3: every model is fitted strictly inside its tile's pie wedge and
   depth zone (towering.js fitToWedge): monuments in Zone 2 (widened into a
   small-prop neighbour's half of the back-space), airports and corners in
   Zones 1–2, small props in Zone 1, and the eight natural wonders are
   heightmap terrain in Zone 3 (terrain/wonders.js).

   Sculpted .glb models (Patch 2): a landmark listed in
   public/models/manifest.json is still built procedurally, but kept out of
   the merge as a stand-in; when its model has loaded, replaceSite() swaps it
   for the model (scaled to the same towering height, grounded, facing the
   board centre). If the model fails, the procedural landmark simply stays.
   ============================================================================ */

import * as THREE from 'three';
import { AFRICA } from './africa.js';
import { AMERICAS, disposeAmericas } from './americas.js';
import { ASIA, disposeAsia } from './asia.js';
import { EUROPE } from './europe.js';
import { createKit, animateFalls, disposeKitMaterials, mergeStatic } from './kit.js';
import { OCEANIA, disposeOceania } from './oceania.js';
import { buildSpecial } from './specials.js';
import { buildWonder, disposeWonders } from '../terrain/wonders.js';
import { fitToWedge, towerOf } from './towering.js';

export const LANDMARK_BUILDERS = { ...AFRICA, ...ASIA, ...OCEANIA, ...AMERICAS, ...EUROPE };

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
    if (b.max.y - b.min.y > 0.06 && !o.userData.tree) core.union(b);
  });
  if (all.isEmpty()) all.set(new THREE.Vector3(-0.3, 0, 0.2), new THREE.Vector3(0.3, 0.3, 0.8));
  if (core.isEmpty()) core.copy(all);
  return { all, core };
}

/**
 * @param {object} board engine board
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 * @param {{models?:Set<string>, props?:Set<string>, groundAt?:(x:number, z:number)=>number}} [options]
 *   models: landmark ids that a .glb model will replace; props: prop ids (e.g. tuk_tuk) a .glb will replace
 */
export function createLandmarks(board, layout, { models = new Set(), props = new Set(), groundAt = () => 0 } = {}) {
  const group = new THREE.Group();
  group.name = 'landmarks';
  const dynamic = new Set();
  const roots = [];
  /** Night-light anchors other modules use (runway light rows, searchlights …). */
  const anchors = { runways: [], beacons: [], candles: [] };
  /** Per tile: where its monument stands and how big it is (pads, trees, cameras, .glb fitting). */
  const sites = [];
  const updatesBySite = new Map();
  const standIns = new Map();
  /** Patch 3: small props a .glb can replace (the parked tuk-tuk on taxi tiles), by prop id. */
  const propSlots = [];

  for (const tile of layout.tiles) {
    const engineTile = board.tiles[tile.index];

    // Patch 3: natural wonders rise as heightmap terrain deep in Zone 3.
    if (tile.site.role === 'wonder') {
      const w = buildWonder(engineTile, tile, layout, groundAt);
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
        iv: tile.site.deep,
        fit: null,
      };
      if (models.has(engineTile.landmarkId)) standIns.set(tile.index, w.group);
      else roots.push(w.group);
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
    const slots = [];
    const propSlot = (id, object) => {
      k.dynamic(object);
      slots.push({ id, object });
      return object;
    };
    const ctx = { tile: engineTile, layout: tile, board, anchors, k, toWorld, propSlot, scale: tile.site.unit };
    if (engineTile.kind === 'attraction') {
      const build = LANDMARK_BUILDERS[engineTile.landmarkId];
      if (build) build(k, ctx);
    } else {
      buildSpecial(engineTile, k, ctx);
    }

    // Patch 3: strictly inside the tile's pie wedge (and its share of a neighbour's back-space).
    const { all } = measure(model);
    const fit = fitToWedge(all, tile.site, towerOf(engineTile), layout);
    model.position.z = -fit.shift;
    // A landmark's own trees keep their natural proportions under the site's vertical stretch.
    if (fit.v !== 1) model.traverse((o) => o.userData.tree && (o.scale.y = o.scale.x / fit.v));
    root.position.set(fit.dir.x * fit.rf, 0, fit.dir.z * fit.rf);
    root.rotation.y = fit.yaw;
    root.scale.set(fit.s, fit.s * fit.v, fit.s);
    group.add(root);
    root.updateMatrixWorld(true);
    for (const [v, x, y, z] of pending) model.localToWorld(v.set(x, y, z));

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
      fit,
    };

    const isStandIn = engineTile.kind === 'attraction' && models.has(engineTile.landmarkId);
    if (isStandIn) {
      // Stays a separate group (not merged) until its .glb arrives.
      standIns.set(tile.index, root);
      root.traverse((o) => {
        if (o.isMesh && !o.userData.noShadowCast) o.castShadow = true;
        if (o.isMesh) o.receiveShadow = true;
      });
    } else {
      roots.push(root);
    }
    for (const slot of slots) {
      slot.object.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      if (props.has(slot.id)) propSlots.push({ index: tile.index, ...slot });
    }
    updatesBySite.set(tile.index, k.updates);
    k.dynamicSet.forEach((m) => dynamic.add(m));
  }

  // Bake everything that never moves.
  mergeStatic(group, roots, dynamic);
  group.traverse((o) => {
    if (o.isMesh && !o.userData.noShadowCast && dynamic.has(o)) o.castShadow = true;
  });

  const loaded = [];

  return {
    group,
    anchors,
    sites,
    update(time, cycle) {
      animateFalls(time);
      for (const list of updatesBySite.values()) for (const fn of list) fn(time, cycle);
    },
    /** Small props waiting for a .glb model (Patch 3: the parked tuk-tuk), with their prop ids. */
    propStandIns: () => propSlots.map((p, i) => ({ slot: i, id: p.id, index: p.index })),
    /**
     * Swaps a procedural prop for a loaded, normalised model, keeping its spot and heading.
     * @param {number} slot from propStandIns()
     * @param {(height:number, maxRadius:number)=>THREE.Object3D} make builds the model at a height and footprint
     */
    replaceProp(slot, make, { rotationOffsetY = 0 } = {}) {
      const p = propSlots[slot];
      if (!p || p.replaced) return false;
      p.object.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(p.object, true);
      const size = box.getSize(new THREE.Vector3());
      const object = make(size.y, Math.max(size.x, size.z) / 2);
      const centre = box.getCenter(new THREE.Vector3());
      object.position.set(centre.x, box.min.y, centre.z);
      const q = new THREE.Quaternion();
      p.object.getWorldQuaternion(q);
      object.quaternion.copy(q);
      object.rotateY(rotationOffsetY);
      p.object.visible = false;
      group.add(object);
      loaded.push(object);
      p.replaced = true;
      return true;
    },
    /** Site indices waiting for a .glb model, with their landmark ids. */
    standIns: () => [...standIns.keys()].map((index) => ({ index, landmarkId: sites[index].landmarkId })),
    /**
     * Swaps a stand-in for a loaded, normalised model (see world/models/modelLoader.js).
     * @param {number} index tile index
     * @param {THREE.Object3D} object model already scaled, grounded and centred on the origin
     * @param {{rotationOffsetY?:number}} [options] extra turn in radians after facing the centre
     */
    replaceSite(index, object, { rotationOffsetY = 0 } = {}) {
      const standIn = standIns.get(index);
      const site = sites[index];
      if (!standIn || !site) return false;
      group.remove(standIn);
      standIn.traverse((o) => {
        if (o.geometry && !o.isSprite) o.geometry.dispose();
      });
      standIns.delete(index);
      updatesBySite.delete(index);
      object.position.set(site.anchor.x, 0, site.anchor.z);
      object.lookAt(0, 0, 0);
      object.rotateY(rotationOffsetY);
      group.add(object);
      loaded.push(object);
      return true;
    },
    dispose() {
      // Landmark-specific materials (glows, tinted rock, sprites) are only
      // reachable through the meshes, so collect them while walking the tree.
      const materials = new Set();
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => materials.add(m));
      });
      materials.forEach((m) => {
        for (const slot of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) {
          // Textures that came with a .glb belong to it alone.
          if (m.userData.fromModel && m[slot]) m[slot].dispose();
        }
        m.dispose();
      });
      disposeKitMaterials();
      disposeOceania();
      disposeAmericas();
      disposeAsia();
      disposeWonders();
    },
  };
}
