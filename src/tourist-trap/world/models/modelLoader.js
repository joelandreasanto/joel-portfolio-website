/* ============================================================================
   TOURIST TRAP — HYBRID .GLB MODEL PIPELINE (Patch 2, props in Patch 3)
   Every landmark and tree is procedural out of the box. A sculpted model can
   replace any of them without touching code: drop the .glb into
   public/models/landmarks/, public/models/foliage/ or public/models/props/ and list it in
   public/models/manifest.json:

     {
       "landmarks": {
         "statue-of-liberty": "liberty.glb",
         "giza": { "file": "giza.glb", "rotationOffsetY": 90, "targetHeight": 14, "scale": 1 }
       },
       "foliage": { "palm": "palm.glb", "cypress": { "file": "cypress.glb", "scale": 0.9 } },
       "props": { "tuk_tuk": "tuk_tuk.glb" }
     }

   Patch 3: `npm run models:sync` (scripts/sync-models.mjs) writes this file
   for you from whatever .glb files sit in the three folders, keeping any
   rotationOffsetY / targetHeight / scale you set by hand. "props" are the
   small tile props (public/models/props/): a tuk_tuk.glb replaces the
   parked tuk-tuk on both taxi tiles, one load cloned per tile. Landmark
   models are capped to the site's wedge-safe footprint (site.maxRadius).

   • Zero 404s: only the manifest itself is fetched up front, and only the
     files it lists after that. An empty manifest loads nothing at all, not
     even the loader code (GLTFLoader, DRACOLoader and MeshoptDecoder are a
     dynamic import, a chunk of their own).
   • Compressed models just work: Draco (three's glTF decoder, which Vite
     bundles as an asset and the browser fetches only for a Draco model),
     Meshopt (the default compression of `gltf-transform optimize`, decoder
     inlined) and WebP textures (EXT_texture_webp).
   • Auto-normalised: scaled by its bounding box to the target height (the
     procedural stand-in's fitted height unless the manifest sets
     targetHeight; a tree's natural height for foliage), centred, its base on
     y = 0, every mesh casting and receiving shadows. A landmark is placed
     on its site and turned to face the board centre (lookAt the centre,
     models face +Z as glTF exports do), plus rotationOffsetY degrees.
   • A model that fails to load keeps its procedural stand-in, with a
     console warning naming the file.
   ============================================================================ */

import * as THREE from 'three';

const BASE = `${import.meta.env?.BASE_URL ?? '/'}models/`;
const EMPTY = Object.freeze({ landmarks: {}, foliage: {}, props: {} });

/** "liberty.glb" or { file, rotationOffsetY, targetHeight, scale } → one shape. */
function entryOf(value) {
  if (typeof value === 'string') return value.trim() ? { file: value.trim() } : null;
  if (!value || typeof value !== 'object' || typeof value.file !== 'string' || !value.file.trim()) return null;
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  return { file: value.file.trim(), rotationOffsetY: num(value.rotationOffsetY), targetHeight: num(value.targetHeight), scale: num(value.scale) };
}

function section(raw) {
  const out = {};
  if (raw && typeof raw === 'object') {
    for (const [key, value] of Object.entries(raw)) {
      const entry = entryOf(value);
      if (entry) out[key] = entry;
    }
  }
  return out;
}

/**
 * Reads public/models/manifest.json. A missing or broken manifest means "no models".
 * @returns {Promise<{landmarks:Record<string,object>, foliage:Record<string,object>, props:Record<string,object>}>}
 */
export async function loadManifest() {
  if (typeof fetch !== 'function') return EMPTY;
  try {
    const res = await fetch(`${BASE}manifest.json`, { cache: 'no-cache' });
    if (!res.ok) return EMPTY;
    const json = await res.json();
    return { landmarks: section(json.landmarks), foliage: section(json.foliage), props: section(json.props) };
  } catch {
    return EMPTY;
  }
}

export const hasModels = (manifest) =>
  Boolean(manifest && (Object.keys(manifest.landmarks ?? {}).length || Object.keys(manifest.foliage ?? {}).length || Object.keys(manifest.props ?? {}).length));

let loaderPromise = null;
/** The glTF loader with Draco and Meshopt support, imported only when a model is listed. */
function getLoader(renderer) {
  if (!loaderPromise) {
    loaderPromise = Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/loaders/DRACOLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ]).then(([{ GLTFLoader }, { DRACOLoader, DRACO_GLTF_CONFIG }, { MeshoptDecoder }]) => {
      const draco = new DRACOLoader();
      // The glTF build of the decoder (WASM), shipped with three and bundled by Vite.
      draco.setDecoderPath(DRACO_GLTF_CONFIG);
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      loader.setMeshoptDecoder(MeshoptDecoder);
      return { loader, draco, renderer };
    });
  }
  return loaderPromise;
}

const measure = new THREE.Box3();
const size = new THREE.Vector3();
const centre = new THREE.Vector3();

/**
 * Scales a loaded scene to a height, centres it on the origin and sets its base on y = 0.
 * @param {THREE.Object3D} scene
 * @param {number} height world units
 * @param {{maxRadius?:number, scale?:number}} [options] maxRadius caps the footprint (keeps neighbours apart)
 * @returns {THREE.Group} a pivot holding the model
 */
export function normaliseModel(scene, height, { maxRadius = Infinity, scale = 1 } = {}) {
  const pivot = new THREE.Group();
  pivot.add(scene);
  scene.updateMatrixWorld(true);
  measure.setFromObject(scene, true);
  measure.getSize(size);
  let k = size.y > 1e-6 ? height / size.y : 1;
  const radius = (Math.max(size.x, size.z) / 2) * k;
  if (radius > maxRadius) k *= maxRadius / radius;
  k *= scale;
  scene.scale.multiplyScalar(k);
  scene.updateMatrixWorld(true);
  measure.setFromObject(scene, true);
  measure.getCenter(centre);
  scene.position.x -= centre.x;
  scene.position.z -= centre.z;
  scene.position.y -= measure.min.y;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
      m.userData.fromModel = true;
    });
  });
  pivot.userData.fromModel = true;
  return pivot;
}

/** Bakes a normalised model into geometry + material pairs (one instanced draw each). */
function partsOf(pivot) {
  pivot.updateMatrixWorld(true);
  const parts = [];
  pivot.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const geometry = o.geometry.clone().applyMatrix4(o.matrixWorld);
    parts.push({ geometry, material: o.material });
  });
  return parts;
}

/**
 * Loads every listed model and swaps it in. Runs after the world is built:
 * the table opens with its procedural stand-ins and sharpens as models land.
 * @param {object} manifest from loadManifest()
 * @param {{renderer:THREE.WebGLRenderer, landmarks:any, props:any, treeHeights:Record<string,number>, onChange?:()=>void, isDisposed?:()=>boolean}} world
 */
export async function applyModels(manifest, { renderer, landmarks, props, treeHeights, onChange, isDisposed = () => false }) {
  if (!hasModels(manifest)) return { loaded: 0, failed: 0 };
  const { loader } = await getLoader(renderer);
  let loaded = 0;
  let failed = 0;
  const load = (folder, entry) =>
    loader.loadAsync(`${BASE}${folder}/${entry.file}`).catch((err) => {
      console.warn(`[tourist-trap] model ${folder}/${entry.file} failed to load; keeping the procedural one.`, err);
      failed += 1;
      return null;
    });

  const jobs = [];
  for (const { index, landmarkId } of landmarks.standIns()) {
    const entry = manifest.landmarks[landmarkId];
    if (!entry) continue;
    jobs.push(
      load('landmarks', entry).then((gltf) => {
        if (!gltf || isDisposed()) return;
        const site = landmarks.sites[index];
        // Patch 3: never wider than the site's wedge allows.
        const pivot = normaliseModel(gltf.scene, entry.targetHeight ?? site.height, { maxRadius: site.maxRadius ?? site.radius * 1.6, scale: entry.scale ?? 1 });
        if (landmarks.replaceSite(index, pivot, { rotationOffsetY: THREE.MathUtils.degToRad(entry.rotationOffsetY ?? 0) })) {
          loaded += 1;
          onChange?.();
        }
      }),
    );
  }
  // Small tile props: each file loads once and is cloned for every tile that shows it.
  const propLoads = new Map();
  for (const { slot, id } of landmarks.propStandIns?.() ?? []) {
    const entry = manifest.props?.[id];
    if (!entry) continue;
    if (!propLoads.has(id)) propLoads.set(id, load('props', entry));
    jobs.push(
      propLoads.get(id).then((gltf) => {
        if (!gltf || isDisposed()) return;
        const make = (height, maxRadius) => normaliseModel(gltf.scene.clone(true), entry.targetHeight ?? height, { maxRadius, scale: entry.scale ?? 1 });
        if (landmarks.replaceProp(slot, make, { rotationOffsetY: THREE.MathUtils.degToRad(entry.rotationOffsetY ?? 0) })) {
          loaded += 1;
          onChange?.();
        }
      }),
    );
  }
  const present = new Set(props.species());
  for (const [type, entry] of Object.entries(manifest.foliage ?? {})) {
    if (!present.has(type)) continue;
    jobs.push(
      load('foliage', entry).then((gltf) => {
        if (!gltf || isDisposed()) return;
        const pivot = normaliseModel(gltf.scene, entry.targetHeight ?? treeHeights[type] ?? 4, { scale: entry.scale ?? 1 });
        if (props.replaceSpecies(type, partsOf(pivot))) {
          loaded += 1;
          onChange?.();
        }
      }),
    );
  }
  await Promise.all(jobs);
  return { loaded, failed };
}
