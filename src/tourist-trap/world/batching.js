/* ============================================================================
   TOURIST TRAP — STATIC BATCHING (Phase 5 performance)
   Everything in the world that never moves is baked into as few meshes as
   possible, because every mesh costs a draw call per frame (twice with
   shadows on):

   1. Plain painted materials (one colour, no textures, no glow) that differ
      only in colour are folded into ONE vertex-coloured material per finish
      (roughness, metalness, flat shading, side). A colonnade of white stone,
      a red roof and green bushes in the same matte finish become one draw.
   2. Patch 2: the tinted PBR surfaces (sandstone, stone, marble, chalk, rock,
      park stone …: a grey albedo times the material colour) fold their colour
      into vertex colours too, so every tint of one surface set is one draw.
   3. Everything else (night-glowing windows, water, glass …) is merged per
      material, so a material shared by forty landmarks is still one draw,
      and night-light materials keep glowing as before.

   Dynamic objects (anything an update() moves, scales or recolours) and
   their subtrees are left untouched, as are the materials they use.
   ============================================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const MAP_SLOTS = ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap', 'emissiveMap', 'aoMap', 'alphaMap', 'lightMap', 'displacementMap', 'envMap'];
const KEEP_ATTRIBUTES = new Set(['position', 'normal', 'uv']);

/** A one-colour material that can live on as a vertex colour. */
function isPlain(m, dynamicMaterials) {
  if (!m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial || dynamicMaterials.has(m)) return false;
  if (m.transparent || m.opacity < 1 || m.alphaTest > 0 || m.vertexColors || m.wireframe || m.userData.night) return false;
  if (MAP_SLOTS.some((slot) => m[slot])) return false;
  if (m.emissive && (m.emissive.r > 0 || m.emissive.g > 0 || m.emissive.b > 0)) return false;
  return true;
}

/** A tinted surface set (materials.js marks them) whose colour can live on as a vertex colour. */
function isTintable(m, dynamicMaterials) {
  if (!m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial || !m.userData.tintable || dynamicMaterials.has(m)) return false;
  if (m.transparent || m.opacity < 1 || m.vertexColors || m.userData.night || m.emissiveMap) return false;
  return !(m.emissive && (m.emissive.r > 0 || m.emissive.g > 0 || m.emissive.b > 0));
}
const tintKey = (m) => ['tint', m.map?.uuid, m.bumpMap?.uuid, m.roughnessMap?.uuid, m.bumpScale, m.roughness, m.metalness, m.side, m.flatShading ? 1 : 0].join(':');

const finishKey = (m) =>
  ['plain', m.roughness, m.metalness, m.flatShading ? 1 : 0, m.side, m.envMapIntensity, m.depthWrite ? 1 : 0, m.polygonOffset ? `${m.polygonOffsetFactor}/${m.polygonOffsetUnits}` : 0].join(':');

function prepare(geometry, matrix, color, keepColor = false) {
  let g = geometry.clone().applyMatrix4(matrix);
  if (g.index) g = g.toNonIndexed();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  // A vertex-coloured material (Patch 2: Fuji's snow line, organic trees) keeps its own colours.
  for (const name of Object.keys(g.attributes)) if (!KEEP_ATTRIBUTES.has(name) && !(keepColor && name === 'color')) g.deleteAttribute(name);
  for (const name of Object.keys(g.morphAttributes)) delete g.morphAttributes[name];
  g.clearGroups();
  if (color) {
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  return g;
}

/**
 * Bakes every static mesh under `roots` into merged meshes added to `container`.
 * @param {THREE.Object3D} container receives the merged meshes
 * @param {THREE.Object3D[]} roots subtrees to bake
 * @param {Set<THREE.Object3D>} dynamicSet objects that move: kept with their subtrees
 * @param {{shadow?:(mesh:THREE.Mesh)=>{cast:boolean, receive:boolean}}} [options]
 * @returns {{meshes:THREE.Mesh[], materials:THREE.Material[]}} what was created (dispose the materials with the world)
 */
export function bakeStatic(container, roots, dynamicSet = new Set(), { shadow = (o) => ({ cast: o.castShadow, receive: o.receiveShadow }) } = {}) {
  container.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(container.matrixWorld).invert();
  const rel = new THREE.Matrix4();

  const isDynamic = (o, root) => {
    for (let p = o; p && p !== root.parent; p = p.parent) if (dynamicSet.has(p)) return true;
    return false;
  };

  // Materials worn by anything dynamic may change at runtime: never fold those.
  const dynamicMaterials = new Set();
  for (const root of roots) {
    root.traverse((o) => {
      if (o.material && isDynamic(o, root)) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => dynamicMaterials.add(m));
    });
  }

  const buckets = new Map();
  const baked = [];
  for (const root of roots) {
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.visible) return;
      if (o.userData.keep || isDynamic(o, root)) return;
      const m = o.material;
      const { cast, receive } = shadow(o);
      const plain = isPlain(m, dynamicMaterials);
      const tinted = !plain && isTintable(m, dynamicMaterials);
      const key = `${plain ? finishKey(m) : tinted ? tintKey(m) : m.uuid}|${cast ? 1 : 0}${receive ? 1 : 0}`;
      if (!buckets.has(key)) buckets.set(key, { material: m, plain, tinted, cast, receive, geos: [] });
      rel.multiplyMatrices(inv, o.matrixWorld);
      buckets.get(key).geos.push(prepare(o.geometry, rel, plain || tinted ? m.color : null, !plain && !tinted && m.vertexColors));
      baked.push(o);
    });
  }

  for (const o of baked) {
    o.parent.remove(o);
    o.geometry.dispose();
  }

  const meshes = [];
  const materials = [];
  for (const { material, plain, tinted, cast, receive, geos } of buckets.values()) {
    const geometry = mergeGeometries(geos);
    geos.forEach((g) => g.dispose());
    if (!geometry) continue;
    let mat = material;
    if (plain) {
      mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: material.roughness,
        metalness: material.metalness,
        flatShading: material.flatShading,
        side: material.side,
        envMapIntensity: material.envMapIntensity,
        depthWrite: material.depthWrite,
        polygonOffset: material.polygonOffset,
        polygonOffsetFactor: material.polygonOffsetFactor,
        polygonOffsetUnits: material.polygonOffsetUnits,
      });
      materials.push(mat);
    } else if (tinted) {
      mat = material.clone();
      mat.color.set(0xffffff);
      mat.vertexColors = true;
      mat.userData = { tintable: true, baked: true };
      materials.push(mat);
    }
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.name = plain ? 'baked-paint' : `baked-${material.name || material.type}`;
    container.add(mesh);
    meshes.push(mesh);
  }
  return { meshes, materials };
}
