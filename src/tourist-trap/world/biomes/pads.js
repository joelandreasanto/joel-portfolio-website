/* ============================================================================
   TOURIST TRAP — BLENDED BIOME PADS (Patch 2)
   Every landmark stands on a soft-edged terrain pad of its own biome, so the
   outer world is a patchwork of places rather than one dark lawn: rippled
   desert sand, the red earth of the outback, mossy jungle floor, volcanic
   ash under snow for Fuji and the Matterhorn, a turquoise sea with a white
   chalk shore for the Cliffs of Dover, terraced green for the Andes …

   A pad is a polar grid that drapes over the ground's own height, with a
   wandering, feathered edge (vertex alpha) so neighbouring pads melt into
   each other and into the ground. One material per surface look keeps the
   draw count low: every sand pad is one draw, every snow pad another.
   ============================================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, surfaceSet, waterNormals } from '../textures.js';

/**
 * Biome → pad look. `rim` is the colour at the feathered edge, `relief` the
 * gentle shape of the ground (dunes ripple, rock is lumpy), `sea` an inner
 * water disc (share of the radius, colour), `shore` its pale beach ring.
 */
export const PAD_STYLES = {
  desertDunes: { color: '#e2bb7a', rim: '#d4ad6c', surface: 'sand', relief: 'dunes' },
  redClayPan: { color: '#d9793a', rim: '#c9773f', surface: 'sand', relief: 'dunes', inner: { share: 0.32, color: '#ece6da' } },
  savannaGorge: { color: '#b9a35e', rim: '#a89a58', surface: 'earth', relief: 'soft' },
  limestoneSea: { color: '#6a9c78', rim: '#5a8f6c', surface: 'moss', sea: { share: 0.7, color: '#2d8f8a' }, shore: '#d8d2bc' },
  mossyJungle: { color: '#3b6a2e', rim: '#3f6b35', surface: 'moss', relief: 'soft' },
  sandstoneFort: { color: '#cfa168', rim: '#c79a5d', surface: 'earth', relief: 'soft' },
  cherryBlossomPeak: { color: '#5f6e4c', rim: '#7d9a5c', surface: 'ash', relief: 'soft', inner: { share: 0.5, color: '#7a7268' } },
  volcanicGrass: { color: '#6c8c48', rim: '#6c8c48', surface: 'moss', relief: 'soft' },
  redOutback: { color: '#c0582a', rim: '#b5582f', surface: 'earth', relief: 'soft' },
  turquoiseFjordReef: { color: '#4b8360', rim: '#4b8360', surface: 'moss', sea: { share: 0.62, color: '#2fb3b0' }, shore: '#e7dfc6' },
  rainforestTepui: { color: '#2e6436', rim: '#30693a', surface: 'moss', relief: 'soft' },
  mistyAndes: { color: '#7d9067', rim: '#7d9067', surface: 'moss', relief: 'terraces' },
  glacialSpires: { color: '#dfe7ea', rim: '#97a3a8', surface: 'snow', relief: 'lumpy', inner: { share: 0.55, color: '#8e989e' } },
  glacialLake: { color: '#5c7e58', rim: '#5c7e58', surface: 'moss', sea: { share: 0.48, color: '#2ec4c9' }, shore: '#a9b0a0' },
  geothermalBasin: { color: '#c2ae80', rim: '#b3a27a', surface: 'earth', relief: 'soft' },
  layeredRedCanyon: { color: '#c06a3e', rim: '#b8643c', surface: 'earth', relief: 'lumpy' },
  coastalBay: { color: '#7a9a68', rim: '#7a9a68', surface: 'moss', sea: { share: 0.62, color: '#2f7fa8' }, shore: '#d6cdb2' },
  whiteCliffsSea: { color: '#8fb169', rim: '#80a35e', surface: 'moss', sea: { share: 0.58, color: '#2bb5b0' }, shore: '#f1efe8' },
  alpineSnow: { color: '#eef3f6', rim: '#d9e2e7', surface: 'snow', relief: 'lumpy', inner: { share: 0.42, color: '#b9c2c8' } },
  mediterraneanStone: { color: '#c2b387', rim: '#b5a67e', surface: 'earth', relief: 'soft' },
};

/** Surface look → detail texture kind. */
const SURFACE_KINDS = { sand: 'sandstone', earth: 'stone', moss: 'canopy', snow: 'snow', ash: 'rock' };
const materials = new Map();

function padMaterial(surface) {
  if (!materials.has(surface)) {
    const set = surfaceSet(SURFACE_KINDS[surface] || 'stone', surface === 'sand' ? 6 : 5);
    materials.set(
      surface,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        roughness: surface === 'snow' ? 0.85 : 1,
        bumpMap: set.bumpMap,
        bumpScale: surface === 'sand' ? 0.6 : 1,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
  }
  return materials.get(surface);
}

let seaMat = null;
function seaMaterial() {
  if (!seaMat) {
    // Shares the scrolling water normals with every landmark's water (animated in createWorld).
    seaMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.12, metalness: 0.1, normalMap: waterNormals(), normalScale: new THREE.Vector2(0.4, 0.4), envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  }
  return seaMat;
}

const c1 = new THREE.Color();
const c2 = new THREE.Color();

/** Height of a pad's relief at a point (on top of the ground). */
function relief(kind, x, z, seed) {
  switch (kind) {
    case 'dunes':
      return (Math.sin(x * 0.55 + z * 0.22 + fbm((x + 400) / 40, (z + 400) / 40, { base: 2, seed }) * 4) * 0.5 + 0.5) * 0.18;
    case 'lumpy':
      return fbm((x + 300) / 18, (z + 300) / 18, { base: 3, octaves: 3, seed }) * 0.3;
    case 'terraces':
      return Math.floor(fbm((x + 200) / 30, (z + 200) / 30, { base: 2, seed }) * 5) * 0.05;
    case 'soft':
      return fbm((x + 100) / 24, (z + 100) / 24, { base: 2, octaves: 2, seed }) * 0.12;
    default:
      return 0;
  }
}

/**
 * One pad: a feathered polar grid draped over the ground.
 * @param {{x:number, z:number}} centre
 * @param {number} radius
 * @param {(x:number, z:number)=>number} groundAt ground height
 */
function padGeometry(centre, radius, style, groundAt, seed, { inner = null, alphaScale = 1 } = {}) {
  const rings = 10;
  const segs = 56;
  const pos = [];
  const col = [];
  const uv = [];
  const idx = [];
  c1.set(style.color);
  c2.set(style.rim);
  const innerColor = inner ? new THREE.Color(inner.color) : null;
  for (let r = 0; r <= rings; r += 1) {
    const t = r / rings;
    for (let s = 0; s < segs; s += 1) {
      const a = (s / segs) * Math.PI * 2;
      // A wandering edge, so pads read as terrain rather than discs.
      const wobble = 0.62 + fbm(s / segs, 0.5, { base: 4, octaves: 4, seed }) * 0.7;
      const rr = radius * t * (1 + (wobble - 1) * THREE.MathUtils.smoothstep(t, 0.15, 0.7));
      const x = centre.x + Math.cos(a) * rr;
      const z = centre.z + Math.sin(a) * rr;
      const y = groundAt(x, z) + 0.05 + relief(style.relief, x, z, seed) * (1 - t * t);
      pos.push(x, y, z);
      uv.push(x / 7, z / 7);
      // Feathered and broken up by noise near the rim, so neighbouring pads melt together.
      const breakup = THREE.MathUtils.smoothstep(fbm((x + 900) / 6, (z + 900) / 6, { base: 2, octaves: 3, seed: seed + 9 }), 0.28, 0.62);
      const edge = (1 - THREE.MathUtils.smoothstep(t, 0.72, 1)) * (t < 0.55 ? 1 : 1 - (1 - breakup) * THREE.MathUtils.smoothstep(t, 0.55, 0.85));
      const color = c1.clone().lerp(c2, THREE.MathUtils.smoothstep(t, 0.35, 0.95));
      if (innerColor) color.lerp(innerColor, (1 - THREE.MathUtils.smoothstep(t, inner.share * 0.6, inner.share * 1.15)) * 0.75);
      const n = 0.92 + (fbm((x + 50) / 9, (z + 50) / 9, { base: 2, octaves: 2, seed: seed + 3 }) - 0.5) * 0.22;
      col.push(color.r * n, color.g * n, color.b * n, edge * alphaScale);
    }
  }
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < segs; s += 1) {
      const a = r * segs + s;
      const b = r * segs + ((s + 1) % segs);
      const a2 = a + segs;
      const b2 = b + segs;
      idx.push(a, b, a2, b, b2, a2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Pads face up whichever way the polar grid winds.
  const n = g.attributes.normal;
  if (n.getY(Math.floor(n.count / 2)) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g.toNonIndexed();
}

/**
 * @param {{anchor:THREE.Vector3, radius:number, biome:string|null, kind:string, index:number}[]} sites
 * @param {(x:number, z:number)=>number} groundAt
 * @param {(site:object)=>string} biomeOf
 */
export function buildPads(sites, groundAt, biomeOf) {
  const group = new THREE.Group();
  group.name = 'biome-pads';
  const bySurface = new Map();
  const seas = [];
  for (const site of sites) {
    const biome = biomeOf(site);
    const style = PAD_STYLES[biome];
    if (!style) continue;
    const big = site.kind === 'attraction';
    const radius = Math.max(3.5, site.radius * (big ? 1.3 : 1.15) + 1.5);
    const centre = { x: site.anchor.x, z: site.anchor.z };
    const geo = padGeometry(centre, radius, style, groundAt, 17 + site.index * 13, { inner: style.inner });
    const key = style.surface;
    if (!bySurface.has(key)) bySurface.set(key, []);
    bySurface.get(key).push(geo);
    if (style.sea && big) {
      // The sea lies in front of the monument (towards the board), with a pale shore around it.
      const toward = Math.hypot(centre.x, centre.z) || 1;
      const seaCentre = { x: centre.x - (centre.x / toward) * radius * 0.35, z: centre.z - (centre.z / toward) * radius * 0.35 };
      const seaR = radius * style.sea.share;
      const shore = { color: style.shore || style.color, rim: style.shore || style.rim, relief: null };
      bySurface.get(key).push(padGeometry(seaCentre, seaR * 1.18, shore, groundAt, 31 + site.index * 7, { alphaScale: 0.95 }));
      seas.push(padGeometry(seaCentre, seaR, { color: style.sea.color, rim: style.sea.color, relief: null }, (x, z) => groundAt(x, z) + 0.04, 41 + site.index * 5));
    }
  }
  const meshes = [];
  for (const [surface, geos] of bySurface) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), padMaterial(surface));
    geos.forEach((g) => g.dispose());
    mesh.receiveShadow = true;
    mesh.renderOrder = -2;
    group.add(mesh);
    meshes.push(mesh);
  }
  if (seas.length) {
    const sea = new THREE.Mesh(mergeGeometries(seas), seaMaterial());
    seas.forEach((g) => g.dispose());
    sea.receiveShadow = true;
    sea.renderOrder = -1;
    group.add(sea);
    meshes.push(sea);
  }
  return {
    group,
    dispose() {
      meshes.forEach((m) => m.geometry.dispose());
      materials.forEach((m) => m.dispose());
      materials.clear();
      seaMat?.dispose();
      seaMat = null;
    },
  };
}
