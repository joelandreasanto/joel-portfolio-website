/* ============================================================================
   TOURIST TRAP — LANDMARK PLACEMENT & DYNAMIC HERO STAGES (Patch 7)
   Builds everything standing around the board:
     • Permanent foreground pieces: modern international airports (centered on
       each side with a realistic parallel runway), corners (Departure Gate,
       Jail, Lounge, Customs, Teleférico), and Zone 1 special-tile props.
     • Dynamic Hero Stages (1 per continent side): instead of cramming ~30
       attractions simultaneously and shoving giants 140 units back, each
       continent side has ONE generous, centered Hero Stage right behind its
       airport corridor. Only the most recently visited attraction per side is
       raised at true-to-life scale and proportions; when a traveler lands on
       another attraction on that side, the previous site sinks smoothly into
       the earth and the new one rises out of a biome-blended stage apron.
     • Turn 1 opens alive (never empty) with the highest-price architectural
       attraction on each side already raised.
     • Each attraction is statically merged into its own group so the GPU
       renders at most 4–6 active monuments instead of 30.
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
import { disposeWonders } from '../terrain/wonders.js';
import { HORIZON_ANCHOR_IDS } from '../terrain/wonderIds.js';
import { BIOME_TINTS, biomeOf } from '../terrain/ground.js';
import { fitToWedge, towerOf } from './towering.js';
import { TREE_HEIGHTS } from '../biomes/trees.js';
import { REAL_HEIGHT, TREE_METRES, landmarkHeight, worldHeight } from '../scale.js';
import { outsideBoard } from '../layout.js';
import { makeCanvas } from '../textures.js';

/** Landmarks turned on their stage so long bridges/vistas read gracefully. */
const TURN = { 'golden-gate': Math.PI / 2 - 0.42, 'ponte-vecchio': Math.PI / 2 - 0.5 };

/** Distance outside the board edge where every continent's Hero Stage begins (cleanly past the larger airport). */
const STAGE_FRONT = 22.5;
/** Maximum radial depth outside the board edge for a Hero Stage monument's back edge. */
const STAGE_MAX_BACK = 94;
/** Dramatic vanish & rise timing (seconds). */
const SINK_DURATION = 1.15;
const RISE_DURATION = 1.45;
const PULSE_DURATION = 1.75;

const easeInCubic = (t) => t * t * t;
const easeOutQuart = (t) => 1 - (1 - t) ** 4;
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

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
    if (b.max.y - b.min.y > 0.06 && !o.userData.tree && !o.userData.plinth) core.union(b);
  });
  if (all.isEmpty()) all.set(new THREE.Vector3(-0.3, 0, 0.2), new THREE.Vector3(0.3, 0.3, 0.8));
  if (core.isEmpty()) core.copy(all);
  return { all, core };
}

/**
 * A landform's low ground melts into the world's own ground colour towards the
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

/** Soft radial feather texture for the Hero Stage biome-blending ground disc. */
function makeRadialFeatherTexture() {
  const c = makeCanvas(256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,0.78)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.58)');
  g.addColorStop(0.82, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** Soft ring texture for the Hero Stage rise/vanish mist/dust halo. */
function makeDustRingTexture() {
  const c = makeCanvas(256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 64, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,244,218,0)');
  g.addColorStop(0.45, 'rgba(255,244,218,0.65)');
  g.addColorStop(0.75, 'rgba(255,236,196,0.35)');
  g.addColorStop(1, 'rgba(255,244,218,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/**
 * @param {object} board engine board
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 * @param {{groundAt?:(x:number, z:number)=>number, flatten?:(list:any[])=>void, colorAt?:Function}} [options]
 */
export function createLandmarks(board, layout, { groundAt = () => 0, flatten = null, colorAt = null } = {}) {
  const group = new THREE.Group();
  group.name = 'landmarks';

  const staticDynamic = new Set();
  const staticRoots = [];
  const anchors = { runways: [], beacons: [], candles: [], lamps: [], uplights: [] };
  const sites = [];
  const updatesBySite = new Map();
  /** Permanent foreground obstacles (airports, corners, small props) for tree clearance. */
  const obstacleZones = [];
  /** One spacious Hero Stage clear circle per continent side for tree framing. */
  const stageClearZones = [];
  /** Per-site attraction metadata and animated container references. */
  const attractionEntries = new Map();
  /** Per-side Hero Stage state machines. */
  const stages = [];

  const sideLength = 2 * layout.apothem * Math.tan(Math.PI / layout.sides);
  const airportScale = Math.min(5.65, (sideLength * 0.54) / 6.0);

  const deferredAttractions = [];

  // 1. Build every tile's model; place permanent foreground pieces (airports, corners, props) right away.
  for (const tile of layout.tiles) {
    const engineTile = board.tiles[tile.index];
    const root = new THREE.Group();
    root.name = `site-${tile.index}`;
    const model = new THREE.Group();
    root.add(model);
    const k = createKit(model, tile.index * 31 + 7);
    const pending = [];
    const toWorld = (x, y, z) => {
      const v = new THREE.Vector3();
      pending.push([v, x, y, z]);
      return v;
    };
    const ctx = { tile: engineTile, layout: tile, board, anchors, k, toWorld, scale: tile.site.unit };
    const b0 = anchors.beacons.length;
    const l0 = anchors.lamps.length;

    if (engineTile.kind === 'attraction') {
      const build = LANDMARK_BUILDERS[engineTile.landmarkId];
      if (build) build(k, ctx);
    } else {
      buildSpecial(engineTile, k, ctx);
    }
    for (let bi = b0; bi < anchors.beacons.length; bi += 1) anchors.beacons[bi].site ??= tile.index;
    for (let li = l0; li < anchors.lamps.length; li += 1) anchors.lamps[li].site ??= tile.index;

    if (TURN[engineTile.landmarkId]) model.rotation.y = TURN[engineTile.landmarkId];
    const bounds = measure(model);
    const lift = addPlinth(model, plinthOf(engineTile), bounds, engineTile.biome);
    if (lift) for (const p of pending) p[2] += lift;
    const { all } = lift ? measure(model) : bounds;
    const entry = { tile, engineTile, root, model, k, pending, all, core: bounds.core, lift };

    if (engineTile.kind === 'attraction') {
      deferredAttractions.push(entry);
      continue;
    }

    if (engineTile.kind === 'airport') {
      // Patch 8: Larger modern international airport centered behind its H tile,
      // with its realistic ~34u single runway running parallel to the board edge.
      const dir = tile.site.outward;
      const tan = tile.site.tangent;
      const s = airportScale;
      const rf = tile.site.edge + 1.65;
      const shift = Math.max(0, all.min.z);
      model.position.set(0, 0, -shift);
      const depthWorld = (all.max.z - shift) * s;
      const hwWorld = Math.max(Math.abs(all.min.x), Math.abs(all.max.x)) * s;
      const centerDepth = rf + depthWorld * 0.5;
      const center = { x: dir.x * centerDepth, z: dir.z * centerDepth };
      flatten?.([{ x: center.x, z: center.z, r: Math.max(hwWorld * 0.8, depthWorld * 0.7), h: 0 }]);
      root.position.set(dir.x * rf, groundAt(center.x, center.z), dir.z * rf);
      // Clear circles covering the terminal forecourt, hangar/Jewel AND full parallel runway length.
      const rwWorldZ = rf + (2.38 - shift) * s;
      const runwayCircles = [];
      for (let i = -4; i <= 4; i += 1) {
        const lat = (i / 4) * hwWorld * 0.9;
        runwayCircles.push({ x: dir.x * rwWorldZ + tan.x * lat, z: dir.z * rwWorldZ + tan.z * lat, r: 4.2 });
      }
      const termCircles = [
        { x: dir.x * (rf + 3.6), z: dir.z * (rf + 3.6), r: 7.2 },
        { x: dir.x * (rf + 6.4) + tan.x * 6.8, z: dir.z * (rf + 6.4) + tan.z * 6.8, r: 5.5 },
        { x: dir.x * (rf + 6.4) - tan.x * 6.8, z: dir.z * (rf + 6.4) - tan.z * 6.8, r: 5.5 },
      ];
      const circles = [...termCircles, ...runwayCircles];
      obstacleZones.push(...circles);
      finishPermanent(entry, {
        s,
        v: 1,
        dir,
        yaw: Math.atan2(dir.x, dir.z),
        center,
        radius: Math.max(hwWorld * 0.55, depthWorld * 0.55),
        height: all.max.y * s,
        front: rf,
        back: rf + depthWorld,
        halfWidth: hwWorld,
        maxRadius: Math.max(hwWorld, depthWorld * 0.5),
        circles,
      });
      continue;
    }

    // Corners and Zone 1 small props: fitted cleanly beside their tiles and grounded flat at y = 0.
    const fit = fitToWedge(all, tile.site, towerOf(engineTile), layout);
    model.position.z = -fit.shift;
    const obs = { x: fit.center.x, z: fit.center.z, r: Math.max(fit.radius, fit.halfWidth) + 1.0 };
    flatten?.([{ x: fit.center.x, z: fit.center.z, r: obs.r + 3.5, h: 0 }]);
    root.position.set(fit.dir.x * fit.rf, groundAt(fit.center.x, fit.center.z), fit.dir.z * fit.rf);
    obstacleZones.push(obs);
    finishPermanent(entry, { ...fit, circles: [obs] });
  }

  // 2. Size every attraction at its true-to-life world scale & group them by continent side.
  const bySide = Array.from({ length: layout.sides }, () => []);
  for (const entry of deferredAttractions) {
    const id = entry.engineTile.landmarkId;
    const coreTop = Math.max(0.05, entry.k.root.userData.refHeight ?? entry.core.max.y);
    const H = landmarkHeight(id);
    const sy = H / coreTop;
    const { all, core } = entry;
    const nature = REAL_HEIGHT[id]?.nature;
    const span = nature ? all : core;
    const r = (Math.max(span.max.x - span.min.x, span.max.z - span.min.z) / 2) * sy;
    const cap = nature ? Math.max(14, H * (REAL_HEIGHT[id].spread ?? 1.05)) : Math.max(12, H * 1.85);
    let s = r > cap ? sy * (cap / r) : sy;
    let hw = ((all.max.x - all.min.x) / 2) * s;
    let hd = ((all.max.z - all.min.z) / 2) * s;
    // Ensure even the widest landforms stay comfortably within the Hero Stage arena.
    const maxSpan = Math.min(34, sideLength * 0.56);
    if (hw > maxSpan || hd > (STAGE_MAX_BACK - STAGE_FRONT) * 0.5) {
      const shrink = Math.min(maxSpan / Math.max(0.01, hw), ((STAGE_MAX_BACK - STAGE_FRONT) * 0.5) / Math.max(0.01, hd));
      s *= shrink;
      hw *= shrink;
      hd *= shrink;
    }
    const v = Math.min(1.18, sy / s);
    bySide[entry.tile.side].push({ entry, s, v, hw, hd });
  }

  // 3. Flatten each continent side's Hero Stage pad tightly so midground woods frame it closely.
  const stageFlats = [];
  const stageFrames = [];
  for (let side = 0; side < layout.sides; side += 1) {
    const nm = layout.normals[side];
    const items = bySide[side];
    const maxHw = items.reduce((m, it) => Math.max(m, it.hw), 11);
    const maxHd = items.reduce((m, it) => Math.max(m, it.hd), 11);
    const centerRho = layout.apothem + STAGE_FRONT + Math.min(maxHd, 22);
    const cx = nm.x * centerRho;
    const cz = nm.z * centerRho;
    const clearR = Math.min(23, Math.max(13, Math.max(maxHw, maxHd) * 0.82 + 2.5));
    stageFrames[side] = { nm, cx, cz, centerRho, clearR, maxHw, maxHd };
    stageFlats.push({ x: cx, z: cz, r: clearR + 3 });
    stageClearZones.push({ x: cx, z: cz, r: clearR });
  }
  flatten?.(stageFlats);

  const featherTex = makeRadialFeatherTexture();
  const dustTex = makeDustRingTexture();
  const extraMats = [];
  const extraGeos = [];

  // 4. Mount each continent side's Hero Stage (biome blending apron + dust halo + arrival beam + per-site baked landmarks).
  for (let side = 0; side < layout.sides; side += 1) {
    const frame = stageFrames[side];
    const { nm, cx, cz, clearR } = frame;
    const stageBaseY = groundAt(cx, cz);

    // Soft radial biome-blending disc sitting flush on the Hero Stage (strictly clear of the airport runway!).
    const padGeo = new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(BIOME_TINTS[`zone_${board.sideZones?.[side] || 'europe'}`] || BIOME_TINTS.zone_europe),
      alphaMap: featherTex,
      transparent: true,
      opacity: 0.42,
      roughness: 0.95,
      metalness: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    const safePadRadius = (meta) => {
      if (!meta) return 11;
      const distFromAirportClear = Math.max(8, meta.rho - (layout.apothem + 20.5));
      return Math.min(21, Math.min(distFromAirportClear, Math.max(10, meta.radius * 1.08)));
    };
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.set(cx, stageBaseY + 0.035, cz);
    padMesh.scale.setScalar(clearR * 0.96);
    padMesh.receiveShadow = true;
    group.add(padMesh);
    extraGeos.push(padGeo);
    extraMats.push(padMat);

    // Subtle expanding mist/dust halo for rise & vanish drama.
    const dustGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const dustMat = new THREE.MeshBasicMaterial({
      map: dustTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustMesh = new THREE.Mesh(dustGeo, dustMat);
    dustMesh.position.set(cx, stageBaseY + 0.14, cz);
    dustMesh.visible = false;
    group.add(dustMesh);
    extraGeos.push(dustGeo);
    extraMats.push(dustMat);

    // Warm golden arrival light ribbon connecting a landed tile to its rising Hero Stage.
    const beamGeo = new THREE.PlaneGeometry(1.1, 1).rotateX(-Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffd584,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.visible = false;
    group.add(beamMesh);
    extraGeos.push(beamGeo);
    extraMats.push(beamMat);

    const items = bySide[side];
    for (const m of items) {
      const { entry, s, v, hw, hd } = m;
      const { tile, engineTile, root, model, k, pending, all } = entry;
      const holder = new THREE.Group();
      holder.name = `stage-site-${tile.index}`;

      // Center model horizontally, front aligned cleanly along the Hero Stage front line.
      model.position.set(-(all.min.x + all.max.x) / 2, 0, -(all.min.z + all.max.z) / 2);
      const rho = Math.min(layout.apothem + STAGE_MAX_BACK - hd, layout.apothem + STAGE_FRONT + Math.max(hd, 5.5));
      const sx = nm.x * rho;
      const sz = nm.z * rho;
      const baseY = groundAt(sx, sz);
      const yaw = Math.atan2(nm.x, nm.z);

      // Keep landmark-owned trees proportional and strictly outside the board!
      if (v !== 1) model.traverse((o) => o.userData.tree && (o.scale.y = o.scale.x / v));
      model.traverse((o) => {
        if (!o.userData.tree || !o.userData.treeType) return;
        const modelled = (TREE_HEIGHTS[o.userData.treeType] ?? 5) * o.userData.treeScale * s;
        const want = worldHeight(TREE_METRES[o.userData.treeType] ?? 15) * (0.85 + (((o.id * 37) % 11) / 10) * 0.3);
        const f = THREE.MathUtils.clamp(want / Math.max(0.01, modelled), 0.45, 1.55);
        o.scale.multiplyScalar(f);
      });

      root.rotation.y = yaw;
      root.scale.set(s, s * v, s);
      root.position.set(sx, baseY, sz);
      holder.add(root);
      group.add(holder);
      holder.updateMatrixWorld(true);

      // Patch 7 hard tree-on-board guard: hide any peripheral landmark tree that reaches near the board edge.
      const treePos = new THREE.Vector3();
      model.traverse((o) => {
        if (!o.userData.tree) return;
        o.getWorldPosition(treePos);
        if (outsideBoard(layout, treePos.x, treePos.z) < 3.0) o.visible = false;
      });

      for (const [vec, x, y, z] of pending) model.localToWorld(vec.set(x, y, z));
      if (colorAt) model.traverse((o) => o.userData.landform && blendLandform(o, colorAt));

      // Bake THIS attraction into its own per-site merged group so only 1 site per side renders at once.
      const siteDynamic = new Set(k.dynamicSet);
      mergeStatic(holder, [root], siteDynamic);
      holder.traverse((o) => {
        if (o.isMesh && !o.userData.noShadowCast && siteDynamic.has(o)) o.castShadow = true;
      });

      const height = Math.max(1.5, all.max.y * s * v);
      const sinkDepth = Math.max(4.5, height + 2.4);
      const anchor = new THREE.Vector3(sx, baseY, sz);
      const view = new THREE.Vector2(sx - tile.center.x, sz - tile.center.z).normalize();

      sites[tile.index] = {
        index: tile.index,
        kind: engineTile.kind,
        role: 'monument',
        side,
        landmarkId: engineTile.landmarkId ?? null,
        biome: engineTile.biome ?? null,
        anchor,
        radius: Math.max(hw, hd),
        height,
        front: rho - hd,
        back: rho + hd,
        yaw,
        view: { x: view.x, z: view.y },
        maxRadius: Math.max(hw, hd),
        trees: [],
        iv: tile.site.mid,
        circles: [{ x: sx, z: sz, r: Math.max(hw, hd) }],
        fit: { s, v, center: { x: sx, z: sz }, radius: Math.max(hw, hd), height, halfWidth: hw },
      };

      // Two soft uplights at the monument's front corners (faded dynamically with stage visibility).
      if (height > 0.5) {
        const half = Math.max(0.6, hw * 0.55);
        const lat = { x: nm.z, z: -nm.x };
        for (const sideSign of [-1, 1]) {
          anchors.uplights.push({
            position: new THREE.Vector3(nm.x * (rho - hd + 0.4) + lat.x * sideSign * half, baseY + Math.min(2.6, height * 0.14), nm.z * (rho - hd + 0.4) + lat.z * sideSign * half),
            size: Math.min(7.5, 1.6 + height * 0.22),
            site: tile.index,
          });
        }
      }

      updatesBySite.set(tile.index, k.updates);
      holder.visible = false;

      const tintHex = BIOME_TINTS[biomeOf(engineTile, board)] || BIOME_TINTS[`zone_${board.sideZones?.[side] || 'europe'}`] || BIOME_TINTS.zone_europe;
      attractionEntries.set(tile.index, {
        tileIndex: tile.index,
        side,
        holder,
        sinkDepth,
        radius: Math.max(hw, hd),
        rho,
        sx,
        sz,
        baseY,
        tileEdge: tile.outerEdgeMid,
        tint: new THREE.Color(tintHex),
        visibility: 0,
      });
    }

    // Choose Turn 1 starter: highest-price attraction on this side not already permanently on the horizon.
    const sorted = [...items].sort((a, b) => (b.entry.engineTile.price ?? 0) - (a.entry.engineTile.price ?? 0));
    const starter = sorted.find((it) => !HORIZON_ANCHOR_IDS.has(it.entry.engineTile.landmarkId)) ?? sorted[0] ?? null;
    const starterIndex = starter ? starter.entry.tile.index : null;
    const starterMeta = starterIndex !== null ? attractionEntries.get(starterIndex) : null;

    const stageState = {
      side,
      activeIndex: starterIndex,
      pendingIndex: null,
      phase: 'idle', // 'idle' | 'sinking' | 'rising'
      t: 1,
      padMesh,
      padMat,
      safePadRadius,
      padFromColor: starterMeta ? starterMeta.tint.clone() : padMat.color.clone(),
      padToColor: starterMeta ? starterMeta.tint.clone() : padMat.color.clone(),
      dustMesh,
      dustMat,
      beamMesh,
      beamMat,
      pulseT: 0,
      baseY: stageBaseY,
      cx,
      cz,
    };
    if (starterMeta) {
      starterMeta.holder.visible = true;
      starterMeta.holder.position.y = 0;
      starterMeta.holder.scale.setScalar(1);
      starterMeta.visibility = 1;
      padMat.color.copy(starterMeta.tint);
      padMesh.position.set(starterMeta.sx, starterMeta.baseY + 0.035, starterMeta.sz);
      padMesh.scale.setScalar(safePadRadius(starterMeta));
    }
    stages[side] = stageState;
  }

  /** Scales, turns and places a permanent foreground model (airport, corner, Zone 1 prop). */
  function finishPermanent({ tile, engineTile, root, model, k, pending }, fit) {
    if (fit.v !== 1) model.traverse((o) => o.userData.tree && (o.scale.y = o.scale.x / fit.v));
    model.traverse((o) => {
      if (!o.userData.tree || !o.userData.treeType) return;
      const modelled = (TREE_HEIGHTS[o.userData.treeType] ?? 5) * o.userData.treeScale * fit.s;
      const want = worldHeight(TREE_METRES[o.userData.treeType] ?? 15) * (0.85 + (((o.id * 37) % 11) / 10) * 0.3);
      const f = THREE.MathUtils.clamp(want / Math.max(0.01, modelled), 0.45, 1.5);
      o.scale.multiplyScalar(f);
    });
    root.rotation.y = fit.yaw;
    root.scale.set(fit.s, fit.s * fit.v, fit.s);
    group.add(root);
    root.updateMatrixWorld(true);

    // Hard board-edge guard on permanent props too.
    const treePos = new THREE.Vector3();
    model.traverse((o) => {
      if (!o.userData.tree) return;
      o.getWorldPosition(treePos);
      if (outsideBoard(layout, treePos.x, treePos.z) < 2.0) o.visible = false;
    });

    for (const [vec, x, y, z] of pending) model.localToWorld(vec.set(x, y, z));
    const anchor = new THREE.Vector3(fit.center.x, 0, fit.center.z);
    const view = new THREE.Vector2(anchor.x - tile.center.x, anchor.z - tile.center.z).normalize();
    sites[tile.index] = {
      index: tile.index,
      kind: engineTile.kind,
      role: tile.site.role,
      side: tile.side,
      landmarkId: engineTile.landmarkId ?? null,
      biome: engineTile.biome ?? null,
      anchor,
      radius: fit.radius,
      height: fit.height,
      front: fit.front,
      back: fit.back,
      yaw: fit.yaw,
      view: { x: view.x, z: view.y },
      maxRadius: fit.maxRadius,
      trees: [],
      iv: tile.site.wedge,
      circles: fit.circles ?? [{ x: fit.center.x, z: fit.center.z, r: fit.radius }],
      fit,
    };
    staticRoots.push(root);
    updatesBySite.set(tile.index, k.updates);
    k.dynamicSet.forEach((m) => staticDynamic.add(m));
  }

  // Bake all permanent foreground pieces (airports, corners, props).
  mergeStatic(group, staticRoots, staticDynamic);
  group.traverse((o) => {
    if (o.isMesh && !o.userData.noShadowCast && staticDynamic.has(o)) o.castShadow = true;
  });

  /** Positions the golden arrival ribbon from a landed tile's outer edge to its Hero Stage. */
  function startPulse(st, meta) {
    const dx = meta.sx - meta.tileEdge.x;
    const dz = meta.sz - meta.tileEdge.z;
    const len = Math.max(2, Math.hypot(dx, dz) - meta.radius * 0.35);
    const mx = meta.tileEdge.x + (dx * len) / (2 * Math.max(1, Math.hypot(dx, dz)));
    const mz = meta.tileEdge.z + (dz * len) / (2 * Math.max(1, Math.hypot(dx, dz)));
    st.beamMesh.position.set(mx, Math.max(0.22, meta.baseY + 0.16), mz);
    st.beamMesh.scale.set(1.2, 1, len);
    st.beamMesh.rotation.y = Math.atan2(dx, dz);
    st.beamMesh.visible = true;
    st.pulseT = PULSE_DURATION;
  }

  /**
   * Switches a continent side's Hero Stage to showcase `tileIndex`.
   * Only called on actual player landings (or instant mid-game restore).
   */
  function setActiveStage(side, tileIndex, { instant = false } = {}) {
    const st = stages[side];
    const next = attractionEntries.get(tileIndex);
    if (!st || !next) return;
    if (st.activeIndex === tileIndex && st.pendingIndex === null) {
      if (st.phase === 'idle') return;
      if (st.phase === 'rising') return;
    }
    if (st.pendingIndex === tileIndex) return;

    if (instant) {
      // Hide previous immediately and snap new site into full raised pose.
      if (st.activeIndex !== null && st.activeIndex !== tileIndex) {
        const prev = attractionEntries.get(st.activeIndex);
        if (prev) {
          prev.holder.visible = false;
          prev.holder.position.y = -prev.sinkDepth;
          prev.visibility = 0;
        }
      }
      st.activeIndex = tileIndex;
      st.pendingIndex = null;
      st.phase = 'idle';
      st.t = 1;
      next.holder.visible = true;
      next.holder.position.y = 0;
      next.holder.scale.setScalar(1);
      next.visibility = 1;
      st.padMat.color.copy(next.tint);
      st.padFromColor.copy(next.tint);
      st.padToColor.copy(next.tint);
      st.padMesh.position.set(next.sx, next.baseY + 0.035, next.sz);
      st.padMesh.scale.setScalar(st.safePadRadius(next));
      st.dustMesh.visible = false;
      st.beamMesh.visible = false;
      st.pulseT = 0;
      return;
    }

    st.pendingIndex = tileIndex;
    startPulse(st, next);
    if (st.activeIndex === null) {
      // Nothing currently up: begin rising immediately.
      st.activeIndex = tileIndex;
      st.pendingIndex = null;
      st.phase = 'rising';
      st.t = 0;
      st.padFromColor.copy(st.padMat.color);
      st.padToColor.copy(next.tint);
      next.holder.visible = true;
      next.holder.position.y = -next.sinkDepth;
      next.visibility = 0;
      return;
    }
    if (st.phase === 'idle') {
      st.phase = 'sinking';
      st.t = 0;
    } else if (st.phase === 'rising') {
      // Smoothly reverse from current rise progress into sinking so there is never a snap.
      st.phase = 'sinking';
      st.t = Math.max(0, 1 - st.t);
    }
  }

  function updateStages(dt) {
    if (!dt || dt <= 0) return;
    for (const st of stages) {
      if (!st) continue;
      // Decay golden arrival beam smoothly.
      if (st.pulseT > 0) {
        st.pulseT = Math.max(0, st.pulseT - dt);
        const u = st.pulseT / PULSE_DURATION;
        st.beamMat.opacity = Math.sin(u * Math.PI) * 0.55;
        if (st.pulseT <= 0) st.beamMesh.visible = false;
      }

      if (st.phase === 'idle') continue;
      const cur = st.activeIndex !== null ? attractionEntries.get(st.activeIndex) : null;

      if (st.phase === 'sinking') {
        st.t = Math.min(1, st.t + dt / SINK_DURATION);
        const e = easeInCubic(st.t);
        if (cur) {
          cur.holder.position.y = -cur.sinkDepth * e;
          const sc = 1 - 0.06 * e;
          cur.holder.scale.set(sc, 1 - 0.08 * e, sc);
          cur.visibility = Math.max(0, 1 - st.t * 1.25);
          // Subtle dust halo expanding as the monument sinks into the earth.
          st.dustMesh.visible = true;
          st.dustMesh.position.set(cur.sx, cur.baseY + 0.14, cur.sz);
          st.dustMesh.scale.setScalar(Math.max(8, cur.radius * (0.95 + 0.35 * st.t)));
          st.dustMat.opacity = Math.sin(st.t * Math.PI) * 0.32;
        }
        if (st.t >= 1) {
          if (cur) {
            cur.holder.visible = false;
            cur.visibility = 0;
          }
          const nextIdx = st.pendingIndex;
          st.pendingIndex = null;
          st.activeIndex = nextIdx;
          const next = nextIdx !== null ? attractionEntries.get(nextIdx) : null;
          if (next) {
            st.phase = 'rising';
            st.t = 0;
            st.padFromColor.copy(st.padMat.color);
            st.padToColor.copy(next.tint);
            st.padMesh.position.set(next.sx, next.baseY + 0.035, next.sz);
            st.padMesh.scale.setScalar(st.safePadRadius(next));
            next.holder.visible = true;
            next.holder.position.y = -next.sinkDepth;
            next.holder.scale.set(0.94, 0.92, 0.94);
            next.visibility = 0;
          } else {
            st.phase = 'idle';
            st.dustMesh.visible = false;
          }
        }
      } else if (st.phase === 'rising') {
        st.t = Math.min(1, st.t + dt / RISE_DURATION);
        const e = easeOutQuart(st.t);
        const cBlend = easeInOutSine(st.t);
        st.padMat.color.copy(st.padFromColor).lerp(st.padToColor, cBlend);
        if (cur) {
          cur.holder.position.y = -cur.sinkDepth * (1 - e);
          const sc = 0.94 + 0.06 * e;
          cur.holder.scale.set(sc, 0.92 + 0.08 * e, sc);
          cur.visibility = Math.min(1, st.t * 1.15);
          st.dustMesh.visible = true;
          st.dustMesh.position.set(cur.sx, cur.baseY + 0.14, cur.sz);
          st.dustMesh.scale.setScalar(Math.max(8, cur.radius * (0.85 + 0.48 * st.t)));
          st.dustMat.opacity = Math.sin(st.t * Math.PI) * 0.36;
        }
        if (st.t >= 1) {
          if (cur) {
            cur.holder.position.y = 0;
            cur.holder.scale.setScalar(1);
            cur.visibility = 1;
          }
          st.padMat.color.copy(st.padToColor);
          st.dustMesh.visible = false;
          st.phase = 'idle';
        }
      }
    }
  }

  function siteVisibility(tileIndex) {
    const meta = attractionEntries.get(tileIndex);
    if (!meta) return 1;
    return meta.visibility;
  }

  function isAnimating() {
    return stages.some((st) => st && (st.phase !== 'idle' || st.pulseT > 0));
  }

  return {
    group,
    anchors,
    sites,
    stageClearZones,
    obstacleZones,
    setActiveStage,
    siteVisibility,
    isAnimating,
    update(time, cycle, dt = 0) {
      animateFalls(time);
      updateStages(dt);
      for (const [tileIndex, list] of updatesBySite.entries()) {
        if (!list.length) continue;
        const meta = attractionEntries.get(tileIndex);
        if (meta && !meta.holder.visible) continue;
        for (const fn of list) fn(time, cycle);
      }
    },
    dispose() {
      const materials = new Set(extraMats);
      const geometries = new Set(extraGeos);
      group.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => materials.add(m));
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      featherTex.dispose();
      dustTex.dispose();
      disposeKitMaterials();
      disposePlinths();
      disposeOceania();
      disposeAmericas();
      disposeAsia();
      disposeWonders();
    },
  };
}
