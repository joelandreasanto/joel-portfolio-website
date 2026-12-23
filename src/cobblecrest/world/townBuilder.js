/* ============================================================================
   COBBLECREST — HIGH-PERFORMANCE 60 FPS TERRACED 440m ALPINE CITY RENDERER
   - Geometry Batch-Merging (`mergeGeometries` by Material) collapses ~14,000
     static architectural meshes into ~35 GPU draw calls for silky-smooth 60 FPS!
   - Renders Elevated City Terraces (+10.2m Castle Hill, +4.2m High Main Plaza,
     +2.2m/+2.0m/+1.8m Old Town & Modern Ridges -> 0m Canal Valley!)
   - Renders 15 Grand Cobblestone City Stairways, Vaulted Alley Archways,
     14 Richly Furnished Multi-Room Enterable Buildings, Monumental 52m Gothic
     Cathedral, 145+ Architectural Buildings, Flowing Canal + 3 Arched Bridges,
     Chimney Smoke, Fountain Jets & 12 Discoverable Golden Relics!
   ============================================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getCityBaseY } from '../data/townLayout.js';
import { buildGothicCathedralOrnament } from './cathedralBuilder.js';
import { buildBuildingInterior } from './interiorBuilder.js';
import {
  addArchitecturalWindows,
  buildCastleCitadelOrnament,
  buildDetailedExteriorBuilding,
  buildGableRoofMesh,
  buildTownHallOrnament,
} from './townArchitecture.js';

function makeCanvasTex(drawFn, repeatX = 1, repeatY = 1, w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Merges all static meshes inside `sourceGroup` into one batched mesh per
 * `(material, castShadow)` bucket — slashing draw calls from 10,000+ to ~35!
 */
function buildMergedStaticGroup(sourceGroup) {
  sourceGroup.updateMatrixWorld(true);
  const buckets = new Map();

  sourceGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry || !obj.material || Array.isArray(obj.material)) return;
    const mat = obj.material;
    const cast = Boolean(obj.castShadow);
    const recv = Boolean(obj.receiveShadow);
    const key = `${mat.uuid}_${cast ? 1 : 0}_${recv ? 1 : 0}`;

    let geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    geo.applyMatrix4(obj.matrixWorld);

    // Strip any mismatched extra attributes and guarantee consistent position/normal/uv!
    const pos = geo.getAttribute('position');
    if (!pos) {
      geo.dispose();
      return;
    }
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    if (!geo.getAttribute('uv')) {
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
    }
    for (const attrName of Object.keys(geo.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        geo.deleteAttribute(attrName);
      }
    }

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { mat, cast, recv, geos: [] };
      buckets.set(key, bucket);
    }
    bucket.geos.push(geo);
  });

  const mergedGroup = new THREE.Group();
  for (const bucket of buckets.values()) {
    if (bucket.geos.length === 0) continue;
    const mergedGeo = mergeGeometries(bucket.geos, false);
    for (const g of bucket.geos) g.dispose();
    if (!mergedGeo) continue;
    const mesh = new THREE.Mesh(mergedGeo, bucket.mat);
    mesh.castShadow = bucket.cast;
    mesh.receiveShadow = bucket.recv;
    mergedGroup.add(mesh);
  }
  return mergedGroup;
}

function createRichTownMaterials() {
  const cobbleTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#7e776c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 18) {
      const off = (Math.floor(y / 18) % 2) * 14;
      for (let x = -16; x < w + 16; x += 28) {
        const s = 144 + ((x * 7 + y * 13) % 36);
        ctx.fillStyle = `rgb(${s}, ${s - 6}, ${s - 15})`;
        ctx.fillRect(x + off + 2, y + 2, 24, 14);
      }
    }
  }, 56, 56);

  const roadCobbleTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#5c5852';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const off = (Math.floor(y / 16) % 2) * 12;
      for (let x = -12; x < w + 12; x += 24) {
        const s = 104 + ((x * 5 + y * 11) % 28);
        ctx.fillStyle = `rgb(${s}, ${s - 3}, ${s - 7})`;
        ctx.fillRect(x + off + 2, y + 2, 20, 12);
      }
    }
  }, 16, 2);

  const canalTex = makeCanvasTex((ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#0369a1');
    grad.addColorStop(0.25, '#0ea5e9');
    grad.addColorStop(0.5, '#38bdf8');
    grad.addColorStop(0.75, '#0ea5e9');
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    for (let i = 0; i < 26; i += 1) {
      ctx.fillRect(16 + ((i * 29) % 220), (i * 37) % 256, 4 + (i % 4), 24 + (i % 3) * 14);
    }
  }, 1, 22);

  const stoneTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#b4ab9d';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 28) {
      const off = (Math.floor(y / 28) % 2) * 28;
      for (let x = -28; x < w + 28; x += 56) {
        const s = 192 + ((x * 3 + y * 5) % 24);
        ctx.fillStyle = `rgb(${s}, ${s - 6}, ${s - 16})`;
        ctx.fillRect(x + off + 2, y + 2, 52, 24);
      }
    }
  }, 2, 2);

  const timberTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#f5ead6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4e3322';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h / 2 - 7, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillRect(0, 0, 12, h);
    ctx.fillRect(w / 2 - 6, 0, 12, h);
    ctx.fillRect(w - 12, 0, 12, h);
    ctx.strokeStyle = '#4e3322';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(8, 12);
    ctx.lineTo(w / 2, h / 2);
    ctx.moveTo(w - 8, 12);
    ctx.lineTo(w / 2, h / 2);
    ctx.moveTo(8, h - 12);
    ctx.lineTo(w / 2, h / 2);
    ctx.moveTo(w - 8, h - 12);
    ctx.lineTo(w / 2, h / 2);
    ctx.stroke();
  }, 2, 2);

  const brickTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#62524a';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const off = (Math.floor(y / 16) % 2) * 18;
      for (let x = -18; x < w + 18; x += 36) {
        const r = 132 + ((x * 5 + y * 11) % 36);
        const g = 66 + ((x * 3 + y * 7) % 20);
        const b = 54 + ((x + y) % 16);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x + off + 2, y + 2, 32, 12);
      }
    }
  }, 3, 2);

  const glassTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 64) {
      for (let x = 6; x < w; x += 64) {
        const grd = ctx.createLinearGradient(x, y, x + 52, y + 52);
        grd.addColorStop(0, '#bae6fd');
        grd.addColorStop(0.5, '#38bdf8');
        grd.addColorStop(1, '#1d4ed8');
        ctx.fillStyle = grd;
        ctx.fillRect(x, y, 52, 52);
      }
    }
  }, 2, 2);

  const woodFloorTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      const s = 126 + ((y * 7) % 26);
      ctx.fillStyle = `rgb(${s + 18}, ${s - 12}, ${s - 42})`;
      ctx.fillRect(0, y + 1, w, 20);
    }
  }, 3, 3);

  return {
    canalTex,
    cobble: new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.88 }),
    road_cobble: new THREE.MeshStandardMaterial({ map: roadCobbleTex, roughness: 0.86 }),
    road_modern: new THREE.MeshStandardMaterial({ color: '#3b4252', roughness: 0.84 }),
    road_worn: new THREE.MeshStandardMaterial({ color: '#5b5955', roughness: 0.92 }),
    gothic_stone: new THREE.MeshStandardMaterial({ map: stoneTex, color: '#e2dacd', roughness: 0.78 }),
    gothic_trim: new THREE.MeshStandardMaterial({ color: '#ede7dc', roughness: 0.72 }),
    castle_stone: new THREE.MeshStandardMaterial({ map: stoneTex, color: '#a8b0be', roughness: 0.85 }),
    timber_cream: new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.74 }),
    dark_timber: new THREE.MeshStandardMaterial({ color: '#452b1b', roughness: 0.82 }),
    plaster_cream: new THREE.MeshStandardMaterial({ color: '#f4ead8', roughness: 0.76 }),
    plaster_ochre: new THREE.MeshStandardMaterial({ color: '#e4b76e', roughness: 0.74 }),
    plaster_rose: new THREE.MeshStandardMaterial({ color: '#df9d96', roughness: 0.74 }),
    plaster_sage: new THREE.MeshStandardMaterial({ color: '#a3c1ad', roughness: 0.76 }),
    plaster_terracotta: new THREE.MeshStandardMaterial({ color: '#d4846a', roughness: 0.76 }),
    modern_glass: new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.2, metalness: 0.35 }),
    modern_concrete: new THREE.MeshStandardMaterial({ color: '#d4dbe4', roughness: 0.64 }),
    modern_limestone: new THREE.MeshStandardMaterial({ color: '#e4dfd5', roughness: 0.68 }),
    modern_slate: new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.58 }),
    worn_brick: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 }),
    worn_concrete: new THREE.MeshStandardMaterial({ color: '#848a90', roughness: 0.92 }),
    worn_plaster: new THREE.MeshStandardMaterial({ color: '#aba296', roughness: 0.9 }),
    wood_floor: new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.75 }),
    stone_terrace: new THREE.MeshStandardMaterial({ map: stoneTex, color: '#cbd5e1', roughness: 0.8 }),
    terracotta: new THREE.MeshStandardMaterial({ color: '#b9513b', roughness: 0.7 }),
    terracotta_dark: new THREE.MeshStandardMaterial({ color: '#8f3b2c', roughness: 0.72 }),
    slate_blue: new THREE.MeshStandardMaterial({ color: '#3f5270', roughness: 0.62 }),
    warm_slate: new THREE.MeshStandardMaterial({ color: '#585056', roughness: 0.68 }),
    copper_patina: new THREE.MeshStandardMaterial({ color: '#4f9c88', roughness: 0.55, metalness: 0.2 }),
    modern_dark: new THREE.MeshStandardMaterial({ color: '#242f40', roughness: 0.55 }),
    rust_metal: new THREE.MeshStandardMaterial({ color: '#784635', roughness: 0.84, metalness: 0.25 }),
    wood_door: new THREE.MeshStandardMaterial({ color: '#63381f', roughness: 0.65 }),
    modern_door: new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      roughness: 0.22,
      metalness: 0.3,
      transparent: true,
      opacity: 0.74,
    }),
    brass: new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.28, metalness: 0.82 }),
    iron: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.75 }),
    windowGlow: new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.2,
      roughness: 0.25,
    }),
    lanternGlow: new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fbbf24',
      emissiveIntensity: 0.45,
      roughness: 0.2,
    }),
    water: new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.2,
      roughness: 0.14,
      transparent: true,
      opacity: 0.9,
    }),
    canalWater: new THREE.MeshStandardMaterial({
      map: canalTex,
      emissive: '#0284c7',
      emissiveIntensity: 0.22,
      roughness: 0.14,
      transparent: true,
      opacity: 0.92,
    }),
  };
}

/**
 * Builds crisp stepped 3D staircases supporting BOTH X-axis and Z-axis ramps!
 */
function buildVisualStaircase(ramp, mat) {
  const g = new THREE.Group();
  const riseTotal = Math.abs(ramp.yEnd - ramp.yStart);
  const steps = Math.max(8, Math.round(riseTotal * 3.4));
  const w = ramp.maxX - ramp.minX;
  const d = ramp.maxZ - ramp.minZ;
  const rise = (ramp.yEnd - ramp.yStart) / steps;
  const isX = ramp.axis === 'x';
  const isCity = !ramp.buildingId;
  const minFloor = Math.min(ramp.yStart, ramp.yEnd);

  for (let i = 0; i < steps; i += 1) {
    const f = (i + 0.5) / steps;
    const stepTop = ramp.yStart + (i + 1) * rise;
    // City stairways sit solidly grounded to the lower terrace (zero floating gaps or protruding cheek walls!)
    const stepH = isCity ? Math.max(0.32, stepTop - minFloor + 0.12) : Math.max(0.28, Math.abs(rise) + 0.2);

    if (isX) {
      const tread = w / steps;
      const x = ramp.dir < 0 ? ramp.maxX - f * w : ramp.minX + f * w;
      const m = new THREE.Mesh(new THREE.BoxGeometry(tread + 0.08, stepH, d), mat);
      m.position.set(x, stepTop - stepH * 0.5, (ramp.minZ + ramp.maxZ) * 0.5);
      m.receiveShadow = true;
      g.add(m);
    } else {
      const tread = d / steps;
      const z = ramp.dir < 0 ? ramp.maxZ - f * d : ramp.minZ + f * d;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, stepH, tread + 0.08), mat);
      m.position.set((ramp.minX + ramp.maxX) * 0.5, stepTop - stepH * 0.5, z);
      m.receiveShadow = true;
      g.add(m);
    }
  }
  return g;
}

export function buildTownScene(scene, layout, initialRadius = 128) {
  const mats = createRichTownMaterials();
  const staticRaw = new THREE.Group(); // Everything static -> merged into ~35 GPU draw calls!
  const dynamicGroup = new THREE.Group(); // Only doors, boats, jets, smoke, clock hands, flags & relics!
  scene.add(dynamicGroup);

  const smokeSources = [];
  let clockHands = [];
  let castleFlags = [];
  let cathedralRefs = null;

  // =========================================================================
  // 1. VALLEY BASE + ELEVATED MULTI-LEVEL CITY TERRACES & PLAZA MOSAIC!
  // =========================================================================
  const meadowBase = new THREE.Mesh(
    new THREE.CircleGeometry(225, 64),
    new THREE.MeshStandardMaterial({ color: '#4f9670', roughness: 0.9 })
  );
  meadowBase.rotation.x = -Math.PI / 2;
  meadowBase.position.y = -0.1;
  meadowBase.receiveShadow = true;
  staticRaw.add(meadowBase);

  const cityCobble = new THREE.Mesh(new THREE.CircleGeometry(208, 72), mats.cobble);
  cityCobble.rotation.x = -Math.PI / 2;
  cityCobble.position.y = 0;
  cityCobble.receiveShadow = true;
  staticRaw.add(cityCobble);

  // Solid Stone-Retained Hill Terraces (Center Plaza +4.2m, Castle +10.2m, Old Town +2.2m/+2.0m, Modern +1.8m!)
  for (const t of layout.terraces) {
    const w = t.maxX - t.minX;
    const d = t.maxZ - t.minZ;
    const cx = (t.minX + t.maxX) * 0.5;
    const cz = (t.minZ + t.maxZ) * 0.5;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, t.y, d), mats[t.style] || mats.gothic_stone);
    wall.position.set(cx, t.y * 0.5, cz);
    wall.receiveShadow = true;
    staticRaw.add(wall);

    // Top cobbled surface cap on each terrace!
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.12, d - 0.3), mats.cobble);
    cap.position.set(cx, t.y - 0.02, cz);
    cap.receiveShadow = true;
    staticRaw.add(cap);
  }

  // Distinct Roadways & Narrow Medieval Alley Strips (finely segmented, NEVER jutting off terrace cliffs!)
  for (const rd of layout.roads) {
    const mat =
      rd.style === 'modern_asphalt'
        ? mats.road_modern
        : rd.style === 'asphalt_worn'
          ? mats.road_worn
          : mats.road_cobble;
    const isHoriz = rd.w > rd.d;
    const span = isHoriz ? rd.w : rd.d;
    const segCount = Math.max(8, Math.ceil(span / 4.0));
    for (let s = 0; s < segCount; s += 1) {
      const f0 = s / segCount - 0.5;
      const f1 = (s + 1) / segCount - 0.5;
      const sx = isHoriz ? rd.x + (f0 + f1) * 0.5 * rd.w : rd.x;
      const sz = isHoriz ? rd.z : rd.z + (f0 + f1) * 0.5 * rd.d;
      if (Math.abs(sx - layout.canal.x) < layout.canal.width * 0.62) continue;
      const sw = isHoriz ? rd.w / segCount : rd.w;
      const sd = isHoriz ? rd.d : rd.d / segCount;
      // Only place segment if all 4 corners share the exact same terrace elevation (zero mid-air overhanging strips!)
      const yC = getCityBaseY(sx, sz);
      const yA = getCityBaseY(sx - sw * 0.48, sz - sd * 0.48);
      const yB = getCityBaseY(sx + sw * 0.48, sz + sd * 0.48);
      const yD = getCityBaseY(sx - sw * 0.48, sz + sd * 0.48);
      const yE = getCityBaseY(sx + sw * 0.48, sz - sd * 0.48);
      if (yA !== yC || yB !== yC || yD !== yC || yE !== yC) continue;

      const seg = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.04, 0.08, sd + 0.04), mat);
      seg.position.set(sx, yC + 0.04, sz);
      seg.receiveShadow = true;
      staticRaw.add(seg);
    }
  }
  for (const al of layout.alleys) {
    const isHoriz = al.w > al.d;
    const span = isHoriz ? al.w : al.d;
    const segCount = Math.max(4, Math.ceil(span / 4.0));
    for (let s = 0; s < segCount; s += 1) {
      const f0 = s / segCount - 0.5;
      const f1 = (s + 1) / segCount - 0.5;
      const sx = isHoriz ? al.x + (f0 + f1) * 0.5 * al.w : al.x;
      const sz = isHoriz ? al.z : al.z + (f0 + f1) * 0.5 * al.d;
      const sw = isHoriz ? al.w / segCount : al.w;
      const sd = isHoriz ? al.d : al.d / segCount;
      const yC = getCityBaseY(sx, sz);
      const yA = getCityBaseY(sx - sw * 0.46, sz - sd * 0.46);
      const yB = getCityBaseY(sx + sw * 0.46, sz + sd * 0.46);
      if (yA !== yC || yB !== yC) continue;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.04, 0.07, sd + 0.04), mats.road_cobble);
      strip.position.set(sx, yC + 0.04, sz);
      strip.receiveShadow = true;
      staticRaw.add(strip);
    }
  }

  // Overhead Vaulted Stone Alley Archways spanning the narrow Old Town cut-throughs!
  for (const aa of layout.alleyArches) {
    const ag = new THREE.Group();
    ag.position.set(aa.x, aa.y, aa.z);
    if (!aa.alongX) ag.rotation.y = Math.PI / 2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(aa.span, 1.4, 2.2), mats.gothic_stone);
    beam.position.y = 4.6;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(aa.span * 0.45, 0.28, 6, 12, Math.PI), mats.gothic_trim);
    arch.position.y = 3.8;
    ag.add(beam, arch);
    staticRaw.add(ag);
  }

  // Grand Elevated Main Plaza inlaid stone mosaic square at y = +4.2m!
  const plazaY = 4.2;
  const plazaBase = new THREE.Mesh(
    new THREE.BoxGeometry(52, 0.1, 48),
    new THREE.MeshStandardMaterial({ color: '#dcd2c2', roughness: 0.82 })
  );
  plazaBase.position.set(0, plazaY + 0.05, 0);
  plazaBase.receiveShadow = true;
  staticRaw.add(plazaBase);

  const plazaCompass = new THREE.Mesh(
    new THREE.RingGeometry(15.5, 17.6, 48),
    new THREE.MeshStandardMaterial({ color: '#b89f82', roughness: 0.84, side: THREE.DoubleSide })
  );
  plazaCompass.rotation.x = -Math.PI / 2;
  plazaCompass.position.y = plazaY + 0.11;
  staticRaw.add(plazaCompass);

  // =========================================================================
  // 2. STONE-WALLED FLOWING TOWN CANAL, 3 ARCHED BRIDGES & BOBBING BOATS!
  // =========================================================================
  const canal = layout.canal;
  const canalLen = canal.zMax - canal.zMin;
  const canalWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(canal.width, canalLen), mats.canalWater);
  canalWaterMesh.rotation.x = -Math.PI / 2;
  canalWaterMesh.position.set(canal.x, -0.35, 0);
  dynamicGroup.add(canalWaterMesh);

  for (const sx of [-1, 1]) {
    const quay = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, canalLen), mats.gothic_stone);
    quay.position.set(canal.x + sx * (canal.width * 0.5 + 0.75), -0.3, 0);
    quay.receiveShadow = true;
    staticRaw.add(quay);
  }

  for (const br of layout.bridges) {
    const bg = new THREE.Group();
    bg.position.set(br.x, 0, br.z);
    const mat = br.style === 'iron' ? mats.iron : mats.gothic_stone;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(br.w, 0.45, br.d), mats.road_cobble);
    deck.position.y = 0.22;
    deck.receiveShadow = true;
    bg.add(deck);
    for (const sz of [-br.d * 0.5 + 0.25, br.d * 0.5 - 0.25]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(br.w, 1.05, 0.42), mat);
      parapet.position.set(0, 0.92, sz);
      parapet.castShadow = true;
      bg.add(parapet);
      for (const sx of [-br.w * 0.45, 0, br.w * 0.45]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.65, 0.55), mat);
        post.position.set(sx, 1.15, sz);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), mats.lanternGlow);
        globe.position.set(sx, 2.2, sz);
        bg.add(post, globe);
      }
    }
    staticRaw.add(bg);
  }

  const canalBoats = [];
  for (const bz of [-42, -18, 28, 102]) {
    const boat = new THREE.Group();
    boat.position.set(canal.x - 3.6, -0.25, bz);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 3.8), mats.wood_door);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.55), mats.plaster_cream);
    seat.position.y = 0.22;
    boat.add(hull, seat);
    dynamicGroup.add(boat);
    canalBoats.push({ mesh: boat, phase: bz * 0.3 });
  }

  // =========================================================================
  // 3. PARKS, FOUNTAIN (ANIMATED JETS!), GAZEBO & WATER TOWER
  // =========================================================================
  const parkGrassMat = new THREE.MeshStandardMaterial({ color: '#54a673', roughness: 0.88 });
  for (const pk of layout.parks) {
    const py = pk.y || 0;
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(pk.w, 0.14, pk.d), parkGrassMat);
    lawn.position.set(pk.x, py + 0.05, pk.z);
    lawn.receiveShadow = true;
    staticRaw.add(lawn);

    if (pk.hasPond) {
      const pond = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.8, 0.18, 28), mats.water);
      pond.position.set(pk.x + 6, py + 0.12, pk.z - 2);
      pond.scale.set(1.22, 1, 0.82);
      staticRaw.add(pond);
    }
  }

  const fountainJets = [];
  for (const lm of layout.landmarks) {
    if (lm.type === 'fountain') {
      const fg = new THREE.Group();
      fg.position.set(lm.x, lm.y, lm.z);
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 1.0, 24), mats.gothic_stone);
      basin.position.y = 0.5;
      basin.castShadow = true;
      basin.receiveShadow = true;
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.24, 24), mats.water);
      pool.position.y = 0.92;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.2, 3.0, 14), mats.gothic_trim);
      ped.position.y = 1.8;
      const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.85, 0.6, 18), mats.gothic_trim);
      bowl1.position.y = 2.85;
      const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.45, 0.45, 14), mats.gothic_trim);
      bowl2.position.y = 4.1;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.4, 10), mats.brass);
      spire.position.y = 4.95;
      fg.add(basin, pool, ped, bowl1, bowl2, spire);
      staticRaw.add(fg);

      const jetGroup = new THREE.Group();
      jetGroup.position.set(lm.x, lm.y, lm.z);
      const dropMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.78 });
      for (let j = 0; j < 12; j += 1) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), dropMat);
        jetGroup.add(drop);
        fountainJets.push({ mesh: drop, ang: (j / 12) * Math.PI * 2, phase: j * 0.52 });
      }
      dynamicGroup.add(jetGroup);
    } else if (lm.type === 'gazebo') {
      const gz = new THREE.Group();
      gz.position.set(lm.x, lm.y, lm.z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(lm.radius, lm.radius + 0.35, 0.4, 8), mats.gothic_trim);
      base.position.y = 0.2;
      gz.add(base);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 8), mats.plaster_cream);
        col.position.set(Math.sin(a) * (lm.radius - 0.5), 2.1, Math.cos(a) * (lm.radius - 0.5));
        gz.add(col);
      }
      const dome = new THREE.Mesh(new THREE.ConeGeometry(lm.radius + 0.65, 2.6, 8), mats.copper_patina);
      dome.position.y = 5.1;
      dome.castShadow = true;
      gz.add(dome);
      staticRaw.add(gz);
    } else if (lm.type === 'water_tower') {
      const wt = new THREE.Group();
      wt.position.set(lm.x, lm.y, lm.z);
      for (const sx of [-2.0, 2.0]) {
        for (const sz of [-2.0, 2.0]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 13.5, 8), mats.iron);
          leg.position.set(sx, 6.75, sz);
          wt.add(leg);
        }
      }
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5.2, 14), mats.rust_metal);
      tank.position.y = 15.8;
      tank.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.4, 14), mats.iron);
      roof.position.y = 19.6;
      wt.add(tank, roof);
      staticRaw.add(wt);
    }
  }

  // =========================================================================
  // 4. ALL 14 ENTERABLE MULTI-STORY FURNISHED BUILDINGS + STAIRS + DOORS!
  // =========================================================================
  for (const b of layout.enterableBuildings) {
    const bg = new THREE.Group();
    for (const wb of b.wallBoxes) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(wb.w, wb.h, wb.d), mats[wb.style] || mats.plaster_cream);
      m.position.set(wb.x, wb.y, wb.z);
      m.castShadow = true;
      m.receiveShadow = true;
      bg.add(m);
    }
    for (const fb of b.floorBoxes) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(fb.w, fb.h, fb.d), mats[fb.style] || mats.wood_floor);
      m.position.set(fb.x, fb.y, fb.z);
      m.receiveShadow = true;
      bg.add(m);
    }

    // Rich Theme-Specific Interior Furniture & Rooms!
    bg.add(buildBuildingInterior(b, mats));

    const roofBaseY = b.baseY + b.totalWallH;
    if (b.roofType === 'cathedral') {
      cathedralRefs = buildGothicCathedralOrnament(b, mats);
      bg.add(cathedralRefs.group);
    } else if (b.roofType === 'townhall') {
      const th = buildTownHallOrnament(b, mats);
      clockHands = th.clockHands;
      // Keep animated Town Hall clock tower in dynamicGroup so hands rotate smoothly!
      dynamicGroup.add(th.group);
    } else if (b.roofType === 'castle') {
      const cs = buildCastleCitadelOrnament(b, mats);
      castleFlags = cs.flags;
      dynamicGroup.add(cs.group);
    } else if (b.roofType === 'gable' && !b.hasRoofAccess) {
      const roof = buildGableRoofMesh(b.w, b.d, Math.min(4.8, b.w * 0.38), mats[b.roofStyle] || mats.terracotta);
      roof.position.set(b.cx, roofBaseY, b.cz);
      bg.add(roof);
    } else if (b.roofType === 'sawtooth') {
      const segD = b.d / 3;
      for (let r = 0; r < 3; r += 1) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(b.w, 1.8, segD * 0.72), mats.rust_metal);
        tooth.position.set(b.cx, roofBaseY + 0.7, b.cz - b.d * 0.5 + (r + 0.5) * segD);
        tooth.rotation.x = 0.28;
        bg.add(tooth);
      }
    }

    if (b.roofType !== 'cathedral' && b.stories >= 2) {
      addArchitecturalWindows(
        bg,
        {
          cx: b.cx,
          cz: b.cz,
          w: b.w,
          d: b.d,
          baseY: b.baseY,
          h: b.totalWallH,
          district: b.district,
          shutterColor: b.shutterColor,
          skipGround: true,
        },
        mats
      );
    }
    if (b.awningColor) {
      const awn = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.65, 0.16, 1.6), mats.terracotta);
      awn.position.set(b.cx, b.baseY + 3.1, b.cz + b.d * 0.5 + 0.8);
      awn.rotation.x = 0.25;
      bg.add(awn);
    }

    staticRaw.add(bg);
  }

  // All Interior Switchback Staircases AND All 15 Grand Cobblestone City Stairways!
  for (const r of layout.ramps) {
    const isCity = !r.buildingId;
    const stairMat = r.id.includes('castle')
      ? mats.castle_stone
      : isCity
        ? mats.gothic_stone
        : mats.wood_floor;
    staticRaw.add(buildVisualStaircase(r, stairMat));
  }

  // Interactive Hinged Swinging 3D Doors (kept in dynamicGroup!)
  const doorPivots = new Map();
  for (const door of layout.doors) {
    const pivot = new THREE.Group();
    const isModern = door.buildingId.includes('modern');
    const doorMat = isModern ? mats.modern_door : mats.wood_door;

    if (door.isNS) {
      pivot.position.set(door.x - door.w * 0.5, door.y, door.z);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(door.w - 0.08, door.h - 0.06, 0.15), doorMat);
      leaf.position.set(door.w * 0.5, door.h * 0.5, 0);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), mats.brass);
      knob.position.set(door.w - 0.25, 1.15, 0.13);
      const knobB = knob.clone();
      knobB.position.z = -0.13;
      pivot.add(leaf, knob, knobB);
    } else {
      pivot.position.set(door.x, door.y, door.z - door.w * 0.5);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.15, door.h - 0.06, door.w - 0.08), doorMat);
      leaf.position.set(0, door.h * 0.5, door.w * 0.5);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), mats.brass);
      knob.position.set(0.13, 1.15, door.w - 0.25);
      const knobB = knob.clone();
      knobB.position.x = -0.13;
      pivot.add(leaf, knob, knobB);
    }

    dynamicGroup.add(pivot);
    doorPivots.set(door.id, { pivot, currentAngle: 0 });
  }

  // =========================================================================
  // 5. ALL 145+ HANDCRAFTED EXTERIOR BUILDINGS -> MERGED INTO BATCHED MESHES!
  // =========================================================================
  for (const eb of layout.exteriorBuildings) {
    staticRaw.add(buildDetailedExteriorBuilding(eb, mats, smokeSources));
  }

  // Animated Rising Chimney & Smokestack Smoke Puffs
  const smokeMat = new THREE.MeshBasicMaterial({
    color: '#e2e8f0',
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const smokePuffs = [];
  for (let i = 0; i < smokeSources.length; i += 1) {
    const src = smokeSources[i];
    for (let k = 0; k < 2; k += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(src.big ? 0.95 : 0.45, 6, 5), smokeMat);
      puff.position.set(src.x, src.y, src.z);
      dynamicGroup.add(puff);
      smokePuffs.push({ mesh: puff, src, phase: (i * 0.7 + k * 0.5) % 1 });
    }
  }

  // =========================================================================
  // 6. OVERHEAD ALLEY STRING LIGHTS, STREET LANTERNS, TREES & PROPS
  // =========================================================================
  for (const sl of layout.stringLights) {
    const bulbs = 7;
    for (let i = 0; i <= bulbs; i += 1) {
      const f = i / bulbs;
      const sag = Math.sin(f * Math.PI) * 0.75;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), mats.lanternGlow);
      bulb.position.set(sl.x1 + (sl.x2 - sl.x1) * f, sl.y - sag, sl.z1 + (sl.z2 - sl.z1) * f);
      staticRaw.add(bulb);
    }
  }

  const haloMat = new THREE.MeshBasicMaterial({
    color: '#fde68a',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  for (const l of layout.lanterns) {
    const lg = new THREE.Group();
    lg.position.set(l.x, l.y, l.z);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, 4.6, 6),
      l.modern ? mats.modern_concrete : mats.iron
    );
    pole.position.y = 2.3;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 6), mats.lanternGlow);
    bulb.position.y = 4.75;
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 7, 6), haloMat);
    halo.position.y = 4.75;
    lg.add(pole, bulb, halo);
    staticRaw.add(lg);
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4732', roughness: 0.85 });
  const oakMat = new THREE.MeshStandardMaterial({ color: '#3b8d63', roughness: 0.72 });
  const willowMat = new THREE.MeshStandardMaterial({ color: '#58a87b', roughness: 0.74 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: '#fda4af', roughness: 0.65 });
  const pineMat = new THREE.MeshStandardMaterial({ color: '#2b6a56', roughness: 0.76 });

  for (const tr of layout.trees) {
    const tg = new THREE.Group();
    tg.position.set(tr.x, tr.y, tr.z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 3.1, 6), trunkMat);
    trunk.position.y = 1.55;
    tg.add(trunk);

    if (tr.kind === 'pine') {
      for (let k = 0; k < 3; k += 1) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2 - k * 0.48, 3.2 - k * 0.4, 7), pineMat);
        cone.position.y = 3.3 + k * 1.9;
        cone.castShadow = true;
        tg.add(cone);
      }
    } else {
      const mat = tr.kind === 'blossom' ? blossomMat : tr.kind === 'willow' ? willowMat : oakMat;
      for (const [px, py, pz, pr] of [
        [0, 4.5, 0, 2.05],
        [-1.2, 3.9, 0.6, 1.4],
        [1.15, 4.0, -0.5, 1.35],
      ]) {
        const p = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), mat);
        p.position.set(px, py, pz);
        p.castShadow = true;
        tg.add(p);
      }
    }
    staticRaw.add(tg);
  }

  const crateMat = new THREE.MeshStandardMaterial({ color: '#9c6e44', roughness: 0.84 });
  const awningMat = new THREE.MeshStandardMaterial({ color: '#c83e3b', roughness: 0.6 });
  for (const pr of layout.props) {
    if (pr.type === 'crates') {
      const cg = new THREE.Group();
      cg.position.set(pr.x, pr.y, pr.z);
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateMat);
      c1.position.set(-0.35, 0.65, 0.2);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), crateMat);
      c2.position.set(0.55, 0.52, -0.35);
      c2.rotation.y = 0.4;
      cg.add(c1, c2);
      staticRaw.add(cg);
    } else if (pr.type === 'stall') {
      const sg = new THREE.Group();
      sg.position.set(pr.x, pr.y, pr.z);
      sg.rotation.y = pr.rot || 0;
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 1.6), crateMat);
      table.position.y = 0.48;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 2.0), awningMat);
      canopy.position.y = 2.45;
      canopy.rotation.x = 0.14;
      for (const sx of [-1.3, 1.3]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.45, 6), trunkMat);
        post.position.set(sx, 1.22, -0.75);
        sg.add(post);
      }
      sg.add(table, canopy);
      staticRaw.add(sg);
    } else if (pr.type === 'bench') {
      const bg = new THREE.Group();
      bg.position.set(pr.x, pr.y, pr.z);
      bg.rotation.y = pr.rot || 0;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.62), crateMat);
      seat.position.y = 0.52;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 0.12), crateMat);
      back.position.set(0, 0.82, -0.26);
      bg.add(seat, back);
      staticRaw.add(bg);
    }
  }

  // MERGE ALL STATIC CITY GEOMETRY INTO ~35 SUPER-FAST GPU DRAW CALLS!
  const mergedCity = buildMergedStaticGroup(staticRaw);
  scene.add(mergedCity);

  // =========================================================================
  // 7. 12 FLOATING GLOWING DISCOVERABLE TOWN RELICS
  // =========================================================================
  const relicMeshes = new Map();
  const relicMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 0.9,
    metalness: 0.8,
    roughness: 0.2,
  });
  for (const rel of layout.relics) {
    const rg = new THREE.Group();
    rg.position.set(rel.x, rel.y, rel.z);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), relicMat);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.65, 0.05, 8, 20),
      new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.72 })
    );
    rg.add(gem, ring);
    dynamicGroup.add(rg);
    relicMeshes.set(rel.id, { group: rg, gem, ring, baseY: rel.y });
  }

  // =========================================================================
  // 8. SUBTLE LUMINOUS PLAYABLE RADIUS BOUNDARY RING
  // =========================================================================
  const boundaryGroup = new THREE.Group();
  scene.add(boundaryGroup);
  let boundaryRingMat = null;

  function setPlayRadiusVisual(radius) {
    while (boundaryGroup.children.length > 0) {
      boundaryGroup.remove(boundaryGroup.children[0]);
    }
    boundaryRingMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.55, radius + 0.55, 96), boundaryRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.22;
    boundaryGroup.add(ring);
  }
  setPlayRadiusVisual(initialRadius);

  function updateVisuals(dt, elapsed, nightFactor, doorStateMap, collectedRelicIds) {
    mats.windowGlow.emissiveIntensity = 0.12 + nightFactor * 1.45;
    mats.lanternGlow.emissiveIntensity = 0.25 + nightFactor * 2.3;
    haloMat.opacity = 0.06 + nightFactor * 0.3;

    if (cathedralRefs) {
      cathedralRefs.roseMat.emissiveIntensity = 0.45 + nightFactor * 1.55;
      cathedralRefs.lancetMat.emissiveIntensity = 0.35 + nightFactor * 1.35;
    }

    mats.canalTex.offset.y = -((elapsed * 0.32) % 1);
    for (const b of canalBoats) {
      b.mesh.position.y = -0.24 + Math.sin(elapsed * 2.1 + b.phase) * 0.07;
      b.mesh.rotation.z = Math.sin(elapsed * 1.4 + b.phase) * 0.05;
    }

    for (const fj of fountainJets) {
      const cyc = (elapsed * 1.15 + fj.phase) % 1;
      const rad = 0.35 + cyc * 2.6;
      const h = 4.45 + Math.sin(cyc * Math.PI) * 1.45 - cyc * cyc * 3.4;
      fj.mesh.position.set(Math.cos(fj.ang) * rad, Math.max(1.0, h), Math.sin(fj.ang) * rad);
    }

    for (const sp of smokePuffs) {
      const cyc = (elapsed * 0.2 + sp.phase) % 1;
      sp.mesh.position.set(
        sp.src.x + Math.sin(elapsed * 0.8 + sp.phase * 6) * cyc * 1.8,
        sp.src.y + cyc * (sp.src.big ? 9.5 : 5.2),
        sp.src.z + cyc * 1.6
      );
      sp.mesh.scale.setScalar(0.6 + cyc * 1.6);
    }

    for (const h of clockHands) h.rotation.z = -elapsed * 0.12;
    for (let i = 0; i < castleFlags.length; i += 1) {
      castleFlags[i].rotation.y = Math.sin(elapsed * 4.2 + i) * 0.28;
    }

    for (const [doorId, entry] of doorPivots.entries()) {
      const targetAngle = doorStateMap.get(doorId) ? Math.PI * 0.52 : 0;
      entry.currentAngle += (targetAngle - entry.currentAngle) * Math.min(1, dt * 8.5);
      entry.pivot.rotation.y = entry.currentAngle;
    }

    for (const [rid, rm] of relicMeshes.entries()) {
      const hidden = collectedRelicIds?.has(rid);
      rm.group.visible = !hidden;
      if (!hidden) {
        rm.group.position.y = rm.baseY + Math.sin(elapsed * 2.6 + rm.baseY) * 0.25;
        rm.gem.rotation.y = elapsed * 2.2;
        rm.ring.rotation.x = elapsed * 1.6;
      }
    }

    if (boundaryRingMat) {
      boundaryRingMat.opacity = 0.32 + Math.sin(elapsed * 2.4) * 0.1;
    }
  }

  return {
    townGroup: mergedCity,
    doorPivots,
    setPlayRadiusVisual,
    updateVisuals,
  };
}
