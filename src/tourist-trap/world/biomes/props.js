/* ============================================================================
   TOURIST TRAP — BIOME PROPS (instanced)
   Palm trees, pines, cypresses, cherry trees in blossom, acacias, olives,
   jungle trees, bushes, dead camelthorn trees, rocks, cacti, dunes and
   clouds. Each species is one organic geometry (biomes/trees.js) drawn as an
   InstancedMesh with a subtle per-tree colour variation, so a whole ring of
   scenery costs only a few draw calls.

   Patch 2: a species listed under "foliage" in public/models/manifest.json
   swaps its procedural geometry for the .glb model (replaceSpecies), keeping
   every placement, scale and tint.

   Patch 3: clouds are soft sprites, not faceted puffs.
   ============================================================================ */

import * as THREE from 'three';
import { TREE_HEIGHTS, treeGeometry, treeMaterial } from './trees.js';

/** Which props dress each biome, with relative weights. */
export const BIOME_PROPS = {
  desertDunes: { dune: 3, palm: 2, rock: 1 },
  redClayPan: { orangeDune: 3, deadTree: 2 },
  savannaGorge: { acacia: 3, bush: 2, rock: 1 },
  limestoneSea: { palm: 2, jungleTree: 2, rock: 1 },
  mossyJungle: { jungleTree: 4, palm: 2, bush: 2 },
  sandstoneFort: { rock: 2, bush: 1, palm: 2 },
  cherryBlossomPeak: { cherry: 3, pine: 2 },
  volcanicGrass: { bush: 2, rock: 2, broadleaf: 1 },
  redOutback: { redRock: 3, bush: 2, acacia: 1 },
  turquoiseFjordReef: { palm: 2, pine: 1, broadleaf: 1 },
  rainforestTepui: { jungleTree: 4, palm: 2 },
  mistyAndes: { bush: 2, rock: 2, pine: 1 },
  glacialSpires: { snowRock: 3, snowPine: 2 },
  glacialLake: { pine: 4, rock: 1 },
  geothermalBasin: { pine: 3, rock: 2 },
  layeredRedCanyon: { redRock: 3, cactus: 2 },
  coastalBay: { cypress: 2, broadleaf: 2, pine: 1 },
  whiteCliffsSea: { broadleaf: 2, bush: 3 },
  alpineSnow: { snowPine: 4, snowRock: 1 },
  mediterraneanStone: { cypress: 3, olive: 2 },
  // Zone defaults behind airports, corners and special tiles.
  zone_africa: { palm: 2, dune: 1, acacia: 1 },
  zone_asia: { cherry: 1, jungleTree: 1, pine: 1 },
  zone_oceania: { palm: 3, bush: 1 },
  zone_southAmerica: { jungleTree: 2, palm: 1 },
  zone_northAmerica: { pine: 3, broadleaf: 1 },
  zone_europe: { cypress: 2, broadleaf: 1, olive: 1 },
};

/** How many seeded variants each species gets (variety without one draw per tree). */
const VARIANTS = 3;
const tint = new THREE.Color();

/**
 * Builds instanced meshes from a list of placements.
 * @param {{type:string, x:number, y:number, z:number, s:number, ry:number}[]} placements
 */
export function buildPropInstances(placements) {
  const material = treeMaterial();
  const groups = new Map(); // `${type}|${variant}` → placements
  placements.forEach((p, i) => {
    const key = `${p.type}|${i % VARIANTS}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  });
  const group = new THREE.Group();
  const meshes = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const v = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (const [key, list] of groups) {
    const [type, variant] = key.split('|');
    const inst = new THREE.InstancedMesh(treeGeometry(type, Number(variant)), material, list.length);
    list.forEach((p, i) => {
      q.setFromAxisAngle(up, p.ry);
      s.setScalar(p.s);
      v.set(p.x, p.y, p.z);
      m.compose(v, q, s);
      inst.setMatrixAt(i, m);
      // Subtle per-tree variation: a little lighter or darker, a touch warmer or cooler.
      const k = 0.88 + ((i * 37) % 23) / 23 * 0.24;
      tint.setRGB(k * (0.97 + ((i * 13) % 7) / 100), k, k * (0.96 + ((i * 29) % 9) / 100));
      inst.setColorAt(i, tint);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.userData.type = type;
    inst.userData.placements = list;
    group.add(inst);
    meshes.push(inst);
  }
  return {
    group,
    material,
    /** Species present in the ring. */
    species: () => [...new Set(meshes.map((x) => x.userData.type))],
    /**
     * Replaces a species with a loaded model: one instanced draw per model mesh,
     * every placement kept (the model is pre-scaled to the species' natural height).
     * @param {string} type
     * @param {{geometry:THREE.BufferGeometry, material:THREE.Material}[]} parts
     */
    replaceSpecies(type, parts) {
      const old = meshes.filter((x) => x.userData.type === type);
      if (!old.length || !parts.length) return false;
      const list = old.flatMap((x) => x.userData.placements);
      for (const x of old) {
        group.remove(x);
        x.dispose();
        meshes.splice(meshes.indexOf(x), 1);
      }
      for (const { geometry, material: mat } of parts) {
        const inst = new THREE.InstancedMesh(geometry, mat, list.length);
        list.forEach((p, i) => {
          q.setFromAxisAngle(up, p.ry);
          s.setScalar(p.s);
          v.set(p.x, p.y, p.z);
          m.compose(v, q, s);
          inst.setMatrixAt(i, m);
        });
        inst.castShadow = true;
        inst.receiveShadow = true;
        inst.userData.type = type;
        inst.userData.placements = list;
        inst.userData.fromModel = true;
        group.add(inst);
        meshes.push(inst);
      }
      return true;
    },
    dispose() {
      for (const x of meshes) {
        x.dispose();
        if (x.userData.fromModel) {
          x.geometry.dispose();
          x.material.dispose();
        }
      }
    },
  };
}

export { TREE_HEIGHTS };

/** A soft cloud puff: several overlapping radial blobs with a feathered edge (one shared texture). */
let puffTexture = null;
function cloudPuff() {
  if (puffTexture) return puffTexture;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const blob = (x, y, r, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.55, `rgba(255,255,255,${a * 0.55})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  };
  blob(64, 70, 50, 0.85);
  blob(42, 74, 34, 0.6);
  blob(86, 72, 36, 0.6);
  blob(60, 52, 32, 0.55);
  blob(78, 56, 26, 0.45);
  puffTexture = new THREE.CanvasTexture(c);
  puffTexture.colorSpace = THREE.SRGBColorSpace;
  return puffTexture;
}

/**
 * Drifting clouds (Patch 3): soft billboard sprites, a few overlapping puffs
 * per cloud, lit flatter underneath. One material per cloud so a cloud can
 * fade on its own when the camera flies into it.
 */
export function buildClouds(count, radius, seed = 3, height = 70) {
  let r = seed;
  const rand = () => {
    r = (r * 16807) % 2147483647;
    return r / 2147483647;
  };
  const map = cloudPuff();
  const group = new THREE.Group();
  const materials = [];
  for (let i = 0; i < count; i += 1) {
    const material = new THREE.SpriteMaterial({ map, color: 0xffffff, transparent: true, opacity: CLOUD_OPACITY, depthWrite: false, fog: true });
    materials.push(material);
    const cloud = new THREE.Group();
    const puffs = 4 + Math.floor(rand() * 4);
    const w = 26 + rand() * 22;
    for (let k = 0; k < puffs; k += 1) {
      const sprite = new THREE.Sprite(material);
      const s = w * (0.45 + rand() * 0.4);
      sprite.scale.set(s, s * (0.5 + rand() * 0.15), 1);
      sprite.position.set((k / (puffs - 1 || 1) - 0.5) * w * 0.9 + (rand() - 0.5) * 4, rand() * 3, (rand() - 0.5) * w * 0.35);
      sprite.renderOrder = -1;
      cloud.add(sprite);
    }
    const a = rand() * Math.PI * 2;
    const d = radius * (0.35 + rand() * 0.85);
    cloud.position.set(Math.cos(a) * d, height + rand() * height * 0.35, Math.sin(a) * d);
    cloud.userData = { speed: 0.004 + rand() * 0.006, angle: a, dist: d, material };
    group.add(cloud);
  }
  return {
    group,
    materials,
    dispose() {
      materials.forEach((m) => m.dispose());
      puffTexture?.dispose();
      puffTexture = null;
    },
  };
}

export const CLOUD_OPACITY = 0.82;
