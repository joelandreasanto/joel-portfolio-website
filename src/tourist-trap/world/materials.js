/* ============================================================================
   TOURIST TRAP — SHARED MATERIALS
   One material per look, reused across the world so draw state stays small.
   Night materials (lanterns, lit windows, runway lights, candles, torches)
   register here; the scene ramps their glow with the day/night cycle.

   Patch 2: stone, sandstone, marble, chalk, alpine rock, park stonework,
   snow, roofs and leafy hillsides are PBR materials (albedo + bump +
   roughness from textures.js surfaceSet) tinted by their colour. Monuments
   are 2.5–3.5× bigger than before, so their surfaces repeat their pattern
   LANDMARK_REPEAT times to keep blocks and strata at a believable size.
   ============================================================================ */

import * as THREE from 'three';
import { brushedMetal, groundDetail, surfaceSet, waterNormals, waterRipples, windowGrid } from './textures.js';

/** Pattern repeats on monument surfaces (they are modelled small and scaled up). */
export const LANDMARK_REPEAT = 3;

const cache = new Map();
const nightMaterials = new Set();

function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

const std = (params) => new THREE.MeshStandardMaterial(params);

/** Brushed brass for tokens, the globe's meridian and fittings. */
export const brass = () =>
  cached('brass', () => std({ color: 0xc8a052, metalness: 1, roughness: 0.34, roughnessMap: brushedMetal(), envMapIntensity: 1.1 }));
/** Brass visible from both sides (open shells such as the Vespa's leg shield). */
export const brassTwoSided = () =>
  cached('brass2', () => {
    const m = brass().clone();
    m.side = THREE.DoubleSide;
    return m;
  });
export const darkBrass = () => cached('darkBrass', () => std({ color: 0x8a6a34, metalness: 1, roughness: 0.42, roughnessMap: brushedMetal() }));
export const gold = () => cached('gold', () => std({ color: 0xe8c25a, metalness: 1, roughness: 0.22 }));
export const steel = () => cached('steel', () => std({ color: 0x9aa3ad, metalness: 0.9, roughness: 0.4 }));
export const cable = () => cached('cable', () => std({ color: 0x2a2d33, metalness: 0.7, roughness: 0.5 }));

/** Coloured vitreous enamel (token rims, owner pennants). */
export const enamel = (hex) => cached(`enamel-${hex}`, () => std({ color: new THREE.Color(hex), metalness: 0.1, roughness: 0.28 }));

/** Enamel for thin cut-outs seen from both sides (pennants). */
export const enamelTwoSided = (hex) =>
  cached(`enamel2-${hex}`, () => {
    const m = enamel(hex).clone();
    m.side = THREE.DoubleSide;
    return m;
  });

/** Plain coloured matte paint. */
export const paint = (hex, roughness = 0.8, metalness = 0) =>
  cached(`paint-${hex}-${roughness}-${metalness}`, () => std({ color: new THREE.Color(hex), roughness, metalness }));

const tintOf = (rgb) => new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);

/** A tinted PBR surface: albedo detail × colour, bump relief and a roughness map. */
function surface(kind, color, { roughness = 1, bump = 1, repeat = LANDMARK_REPEAT, metalness = 0 } = {}) {
  const set = surfaceSet(kind, repeat);
  const m = std({ color, map: set.map, bumpMap: set.bumpMap, bumpScale: bump, roughnessMap: set.roughnessMap, roughness, metalness });
  // Grey albedo × colour: batching.js may move the colour into vertex colours and merge every tint.
  m.userData.tintable = true;
  return m;
}

const keyOf = (o) => (o ? `${o.repeat ?? ''}` : '');
export const sandstone = (tint = [214, 178, 122], o) => cached(`sandstone-${tint}-${keyOf(o)}`, () => surface('sandstone', tintOf(tint), { bump: 1.4, ...o }));
export const stone = (tint = [178, 172, 160], o) => cached(`stone-${tint}-${keyOf(o)}`, () => surface('stone', tintOf(tint), { bump: 1.1, ...o }));
export const chalk = (tint = [236, 232, 220], o) => cached(`chalk-${tint}-${keyOf(o)}`, () => surface('chalk', tintOf(tint), { bump: 1.6, ...o }));
/** Alpine rock: ridged, stratified granite for the big mountains. */
export const rock = (tint = [116, 110, 104], o) => cached(`rock-${tint}-${keyOf(o)}`, () => surface('rock', tintOf(tint), { bump: 2, ...o }));
/** Warm park stonework: irregular flagstones (pit terraces, paths, plinths). */
export const parkStone = (tint = [206, 186, 156], o) => cached(`park-${tint}-${keyOf(o)}`, () => surface('parkStone', tintOf(tint), { bump: 1.2, repeat: 1, ...o }));
export const roof = (tint) => cached(`roof-${tint}`, () => surface('roof', tintOf(tint), { bump: 1, roughness: 0.9, repeat: 1 }));
export const snowMat = () => cached('snow', () => surface('snow', new THREE.Color(0xf4f8fc), { bump: 0.8, roughness: 0.85 }));
export const marble = (o) => cached(`marble-${keyOf(o)}`, () => surface('marble', new THREE.Color(0xf4f1ea), { bump: 0.35, roughness: 1, ...o }));
/** Leafy hillsides and lawns: clumpy canopy relief, tinted. */
export const foliage = (hex) => cached(`foliage-${hex}`, () => surface('canopy', new THREE.Color(hex), { bump: 1.8, roughness: 1 }));
export const bark = () => cached('bark', () => std({ color: 0x5a4030, roughness: 1 }));
export const wood = (hex = 0x7a5232) => cached(`wood-${hex}`, () => std({ color: hex, roughness: 0.8 }));

/** Ground of the biome ring: vertex colours carry each patch's tint. */
export const ground = () => cached('ground', () => std({ vertexColors: true, map: groundDetail(), roughness: 1 }));

/** Animated water: ripple roughness plus scrolling ripple normals for moving reflections. */
export function waterSurface(hex = 0x2f8fa0, { opacity = 0.9 } = {}) {
  return cached(`water-${hex}-${opacity}`, () =>
    std({ color: new THREE.Color(hex), roughness: 0.12, metalness: 0.1, roughnessMap: waterRipples(), normalMap: waterNormals(), normalScale: new THREE.Vector2(0.6, 0.6), transparent: true, opacity, envMapIntensity: 1.2 }),
  );
}

/** Emissive material that glows after dusk. */
export function nightGlow(hex, { base = 0, peak = 2.2, color = hex, map = null } = {}) {
  return cached(`glow-${hex}-${base}-${peak}-${color}-${map ? map.uuid : ''}`, () => {
    const m = std({ color: new THREE.Color(hex), emissive: new THREE.Color(color), emissiveIntensity: base, roughness: 0.5, emissiveMap: map });
    m.userData.night = { base, peak };
    nightMaterials.add(m);
    return m;
  });
}

/** A façade with window panes that light up at night. */
export function litWindows(wallHex, cols = 4, rows = 3) {
  const grid = windowGrid(cols, rows);
  return cached(`windows-${wallHex}-${cols}-${rows}`, () => {
    const m = std({ color: new THREE.Color(wallHex), roughness: 0.85, emissive: new THREE.Color(0xffc27a), emissiveMap: grid, emissiveIntensity: 0 });
    m.userData.night = { base: 0, peak: 1.6 };
    nightMaterials.add(m);
    return m;
  });
}

/** Ramps every night material towards its peak glow (lights: 0 day → 1 night). */
export function applyNightLights(lights) {
  for (const m of nightMaterials) {
    const { base, peak } = m.userData.night;
    m.emissiveIntensity = base + (peak - base) * lights;
  }
}

/** Releases every cached material (the textures stay cached for the next world). */
export function disposeMaterials() {
  for (const m of cache.values()) m.dispose();
  cache.clear();
  nightMaterials.clear();
}
