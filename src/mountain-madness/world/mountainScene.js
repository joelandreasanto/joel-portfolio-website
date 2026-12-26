/* ============================================================================
   MOUNTAIN MADNESS — ORI × MONUMENT VALLEY 3D MOUNTAIN WORLD
   - Solid sealed wide mountain (`44 -> 7.6`, `height 118`) + sculpted side/back
     alpine crags (ZERO hollow hull anywhere — solid from all 360°!)
   - 120 circular stepping stones with SINGLE outer turns (zero stacked turns!),
     flanked by glowing alpine torches on every outer turn edge!
   - ONE continuous animated side-cliff waterfall pouring down the right flank
     into a bioluminescent Ori-inspired mountain lake + mist spray!
   - 6 Articulated Wooden Catapults launching climbers high UP the peak,
     8 Hinged Trapdoors swinging open to drop climbers DOWN, and
     12 Interior Mystery Portal Doors with swirling vortexes!
   - Ori Spirit Wisps / fireflies, ancient Monument-Valley stone ruin arches,
     upgraded fairytale Summit Citadel, rare 3D Alpine Rain, wide zoom (245u),
     steep upward look (-0.48), and TRUE TILE-BY-TILE STEPPING ANIMATIONS!
   ============================================================================ */

import * as THREE from 'three';
import {
  CLOUD_BAND_END,
  CLOUD_BAND_START,
  MOUNTAIN_HEIGHT,
  MOUNTAIN_TILES,
  TOTAL_TILES,
  getMountainProfileAtY,
} from '../data/mountainConfig.js';
import { buildMountainSky } from './skyCycle.js';
import { mountainAudio } from '../audio/mountainAudio.js';

function easeOutBack(t) {
  const c1 = 1.7;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Shared seamless ridge offset for the sculpted mountain mesh & waterfall chute.
 * Keeps the front tile face (`cosA > 0`) mathematically clean so all 120 tiles sit proud,
 * carves a smooth waterfall channel on the right flank (`a ≈ PI/2`), and sculpts grounded
 * continuous alpine buttresses on the sides & backside all the way to the valley floor!
 */
function getMountainRidgeOffset(a, v) {
  const cosA = Math.cos(a);
  // Zero ridge protrusion on the front cliff so no tile or portal door is ever clipped
  const frontMask = Math.pow(Math.max(0, 1 - Math.max(0, cosA) * 1.35), 1.6);
  // Gentle quiet chute right along the waterfall flank (a = PI/2)
  const dWf = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
  const wfQuiet = 1 - 0.72 * Math.exp(-(dWf * dWf) / 0.08);

  const heightEnv = Math.pow(1 - v, 0.85) * (0.35 + 0.65 * Math.sin(v * Math.PI));
  const baseButtress =
    Math.pow(1 - v, 1.55) *
    (Math.max(0, Math.sin(a * 3 + 1.1)) * 6.8 + Math.max(0, Math.cos(a * 2 - 0.7)) * 4.5);
  const alpineCrag =
    (Math.sin(a * 5 + v * 6.5) * 2.1 + Math.cos(a * 7 - v * 5.0) * 1.05) * heightEnv;

  return frontMask * wfQuiet * (baseButtress + alpineCrag);
}

/**
 * Smooth, SOLID (sealed top & bottom!) sculpted Monument-Valley × Ori mountain mesh
 * built purely as ONE seamless continuous alpine body — ZERO floating/attached sub-cones!
 */
function buildSculptedMountainGroup() {
  const group = new THREE.Group();
  const radialSegs = 80;
  const heightSegs = 64;
  const positions = [];
  const colors = [];
  const indices = [];

  const cFoot = new THREE.Color('#5ea98a');
  const cMid = new THREE.Color('#dfa08d');
  const cHigh = new THREE.Color('#b697c9');
  const cSnow = new THREE.Color('#f8fafc');
  const tmp = new THREE.Color();

  for (let iy = 0; iy <= heightSegs; iy += 1) {
    const v = iy / heightSegs;
    const y = v * MOUNTAIN_HEIGHT;
    const { halfWidth, frontDepth } = getMountainProfileAtY(y);
    const backDepth = frontDepth * 1.28;

    for (let ix = 0; ix <= radialSegs; ix += 1) {
      const a = (ix / radialSegs) * Math.PI * 2;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);

      const frontWeight = Math.max(0, cosA);
      const ridge = getMountainRidgeOffset(a, v);

      const x = sinA * (halfWidth + ridge);
      const depth = cosA >= 0 ? frontDepth * 0.97 : backDepth + ridge * 1.1;
      const z = cosA * depth;

      positions.push(x, y, z);

      // Organic snow-drape & alpine strata coloring (snow dips slightly lower on back/ridges)
      const snowBias = (1 - frontWeight) * 0.04 + Math.max(0, ridge) * 0.008;
      const ev = Math.min(1, v + snowBias);
      if (ev < 0.32) tmp.copy(cFoot).lerp(cMid, ev / 0.32);
      else if (ev < 0.67) tmp.copy(cMid).lerp(cHigh, (ev - 0.32) / 0.35);
      else tmp.copy(cHigh).lerp(cSnow, Math.min(1, (ev - 0.67) / 0.17));

      const creviceShade = 0.88 + frontWeight * 0.1 + Math.max(-0.08, Math.min(0.08, ridge * 0.015));
      colors.push(tmp.r * creviceShade, tmp.g * creviceShade, tmp.b * creviceShade);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy += 1) {
    for (let ix = 0; ix < radialSegs; ix += 1) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  // SEAL THE SUMMIT TOP CAP COMPLETELY (center apex vertex stitched cleanly to top ring!)
  const topCenterIdx = positions.length / 3;
  positions.push(0, MOUNTAIN_HEIGHT + 0.35, -0.8);
  colors.push(cSnow.r, cSnow.g, cSnow.b);
  const topRingStart = heightSegs * stride;
  for (let ix = 0; ix < radialSegs; ix += 1) {
    indices.push(topRingStart + ix, topRingStart + ix + 1, topCenterIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mainMesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.03,
    })
  );
  mainMesh.receiveShadow = true;
  mainMesh.castShadow = true;
  group.add(mainMesh);

  return group;
}

/**
 * Animated continuous flowing water texture for the high-altitude waterfall & alpine river!
 */
function createWaterfallTexture(repeatY = 7, isVeil = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');

  if (!isVeil) {
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, 'rgba(103, 232, 249, 0.15)');
    grad.addColorStop(0.18, 'rgba(56, 189, 248, 0.88)');
    grad.addColorStop(0.5, 'rgba(186, 230, 253, 0.96)');
    grad.addColorStop(0.82, 'rgba(56, 189, 248, 0.88)');
    grad.addColorStop(1, 'rgba(103, 232, 249, 0.15)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
  }

  // Silky white downward foam streaks with tapered tips
  for (let i = 0; i < (isVeil ? 22 : 30); i += 1) {
    const x = 14 + ((i * 23) % 98);
    const y = (i * 37) % 256;
    const w = 3 + (i % 4);
    const h = 24 + (i % 4) * 16;
    ctx.fillStyle = isVeil ? 'rgba(240, 249, 255, 0.62)' : 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(x, y, w, h);
    if (y + h > 256) {
      ctx.fillRect(x, 0, w, y + h - 256);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatY);
  return tex;
}

/**
 * Build ONE soaring continuous waterfall emerging RIGHT BENEATH THE SUMMIT CASTLE
 * (y = 113.8, ABOVE the cloud deck!), plunging straight through the misty clouds,
 * and cascading DOWNWARD into the glowing bioluminescent alpine lake!
 */
function buildSideWaterfall() {
  const g = new THREE.Group();
  const wfTex = createWaterfallTexture(8, false);
  const veilTex = createWaterfallTexture(6, true);

  const segsY = 44;
  const yTop = 113.8; // Right underneath the Summit Citadel terrace, well ABOVE the clouds!
  const yBot = 0.2;

  function makeRibbonGeometry(extraOutward, widthScale) {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segsY; i += 1) {
      const v = i / segsY; // 0 = high Castle spring, 1 = lake splash
      const y = yTop + (yBot - yTop) * v;
      const fracY = y / MOUNTAIN_HEIGHT;
      const { halfWidth } = getMountainProfileAtY(y);
      const ridgeAtRight = getMountainRidgeOffset(Math.PI / 2, fracY);
      // Hug the exact sculpted right profile (+X) with a graceful outward arc as water accelerates!
      const leap = Math.sin(v * Math.PI) * 1.85 + Math.pow(v, 2.2) * 1.4;
      const x = halfWidth + ridgeAtRight + 0.65 + extraOutward + leap;
      const ribbonHalfZ = (1.65 + v * 3.1) * widthScale;

      positions.push(x, y, -ribbonHalfZ);
      positions.push(x, y, ribbonHalfZ);
      uvs.push(0, v);
      uvs.push(1, v);
    }

    for (let i = 0; i < segsY; i += 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  const ribbonMat = new THREE.MeshStandardMaterial({
    map: wfTex,
    emissive: '#38bdf8',
    emissiveIntensity: 0.34,
    roughness: 0.14,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const ribbon = new THREE.Mesh(makeRibbonGeometry(0, 1.0), ribbonMat);
  g.add(ribbon);

  // Shimmering secondary spray veil for lively layered downward motion
  const veilMat = new THREE.MeshBasicMaterial({
    map: veilTex,
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const veil = new THREE.Mesh(makeRibbonGeometry(0.55, 0.9), veilMat);
  g.add(veil);

  // Sculpted snow-dusted Castle aqueduct spout right beneath the Citadel terrace at y = 113.8!
  const topProf = getMountainProfileAtY(yTop);
  const topRidge = getMountainRidgeOffset(Math.PI / 2, yTop / MOUNTAIN_HEIGHT);
  const spoutX = topProf.halfWidth + topRidge - 0.1;
  const spoutMat = new THREE.MeshStandardMaterial({ color: '#efe6d8', roughness: 0.55 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });

  const spoutArch = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.65, 10, 18, Math.PI), spoutMat);
  spoutArch.rotation.y = Math.PI / 2;
  spoutArch.position.set(spoutX, yTop - 0.25, 0);
  const spoutTrough = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 3.8), spoutMat);
  spoutTrough.position.set(spoutX - 0.5, yTop - 0.6, 0);
  const spoutSnow = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 4.2), snowCapMat);
  spoutSnow.position.set(spoutX - 0.3, yTop + 1.9, 0);
  const crestFoam = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.78 })
  );
  crestFoam.scale.set(0.85, 0.65, 1.25);
  crestFoam.position.set(spoutX + 0.8, yTop - 0.1, 0);
  g.add(spoutArch, spoutTrough, spoutSnow, crestFoam);

  // Soft mist collar where the waterfall pierces right through the cloud deck (y ≈ 86)!
  const mistMat = new THREE.MeshBasicMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const cloudProf = getMountainProfileAtY(86);
  const cloudMist = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 10), mistMat);
  cloudMist.scale.set(1.1, 0.55, 1.45);
  cloudMist.position.set(cloudProf.halfWidth + 2.2, 86, 0);
  g.add(cloudMist);

  // Shimmering Ori-style bioluminescent alpine lake at the right base!
  const lakeMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.28,
    roughness: 0.12,
    transparent: true,
    opacity: 0.9,
  });
  const lake = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17.5, 0.38, 36), lakeMat);
  lake.position.set(49, 0.19, 1);
  lake.scale.set(1.08, 1, 1.22);
  g.add(lake);

  // Expanding foam ripple ring right at the plunge splash zone!
  const rippleMat = new THREE.MeshBasicMaterial({
    color: '#f0f9ff',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rippleRing = new THREE.Mesh(new THREE.RingGeometry(2.8, 4.4, 24), rippleMat);
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.set(46.2, 0.44, 0);
  g.add(rippleRing);

  // Animated splash mist puffs rising from the base of the waterfall!
  const mistPuffs = [];
  for (let m = 0; m < 12; m += 1) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.55 + (m % 3) * 0.7, 10, 8), mistMat);
    puff.position.set(
      46.2 + (Math.random() - 0.5) * 4.5,
      1.1 + Math.random() * 3.8,
      (Math.random() - 0.5) * 9.5
    );
    g.add(puff);
    mistPuffs.push({ mesh: puff, phase: m * 0.58, baseY: puff.position.y });
  }

  return { group: g, wfTex, veilTex, mistPuffs, rippleRing, rippleMat };
}

/**
 * Smooth rolling terrain height for the expansive alpine valley (`r = 0..460`).
 * Keeps `r <= 62` level at `y = 0` so the main mountain, lake & village sit cleanly flush,
 * then rolls organically into lush foothills that meet the distant snow-capped ranges!
 */
function getValleyTerrainY(x, z) {
  const r = Math.hypot(x, z);
  if (r <= 62) return 0;
  const t = Math.min(1, (r - 62) / 360);
  const smooth = t * t * (3 - 2 * t);
  const hills =
    Math.sin(x * 0.022 + 0.6) * Math.cos(z * 0.021 - 0.4) * 11.5 +
    Math.sin((x + z) * 0.014) * 7.5 +
    Math.cos((x - z) * 0.032) * 3.8;
  // Gently suppress heights right in front (+Z camera corridor) so zooming out never clips hills
  const frontPass = z > 40 ? Math.max(0.25, 1 - Math.max(0, (z - 40) / 240) * 0.65) : 1;
  const outerLift = Math.pow(Math.max(0, (r - 175) / 285), 1.65) * 36 * frontPass;
  return Math.max(-0.5, smooth * (8.5 + hills) * frontPass + outerLift);
}

/**
 * Builds the entire lush, lively Ori × Monument Valley alpine surroundings:
 * - Seamless sweeping rolling valley terrain (eliminates empty yellow horizon void!)
 * - Winding shimmering turquoise river leaving the waterfall lake + curved wooden footbridge
 * - Alpine watermill cottage with gently spinning wooden waterwheel
 * - Cozy pastel alpine village hamlet (glowing dusk/night windows) + lake pier & bobbing sailboat
 * - Rotating hillside windmill on a rolling green knoll
 * - ~115 varied, naturally clustered pines, pastel blossom trees & Ori bioluminescent spirit trees!
 */
function buildAlpineValleyWorld() {
  const g = new THREE.Group();

  // 1. EXPANSIVE SCULPTED ROLLING ALPINE VALLEY TERRAIN (r = 0 .. 465)
  const radSegs = 88;
  const ringSegs = 46;
  const maxR = 465;
  const tPos = [];
  const tCol = [];
  const tIdx = [];

  const cMeadow = new THREE.Color('#5cb38c');
  const cPine = new THREE.Color('#448e76');
  const cHill = new THREE.Color('#54878b');
  const cFoothill = new THREE.Color('#6b83ab');
  const tmpC = new THREE.Color();

  for (let ir = 0; ir <= ringSegs; ir += 1) {
    const f = ir / ringSegs;
    // Non-linear radial distribution: finer detail near valley, smooth sweeping reach to horizon
    const r = Math.pow(f, 1.38) * maxR;
    for (let ia = 0; ia <= radSegs; ia += 1) {
      const a = (ia / radSegs) * Math.PI * 2;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      const y = getValleyTerrainY(x, z);
      tPos.push(x, y - 0.05, z);

      if (r < 78) {
        const shade = 0.96 + 0.06 * Math.sin(x * 0.08) * Math.cos(z * 0.08);
        tmpC.copy(cMeadow).multiplyScalar(shade);
      } else if (r < 190) {
        const k = (r - 78) / 112;
        tmpC.copy(cMeadow).lerp(cPine, k * 0.72).lerp(cHill, Math.max(0, y / 28) * 0.4);
      } else {
        const k = Math.min(1, (r - 190) / 240);
        tmpC.copy(cHill).lerp(cFoothill, k);
      }
      tCol.push(tmpC.r, tmpC.g, tmpC.b);
    }
  }

  const tStride = radSegs + 1;
  for (let ir = 0; ir < ringSegs; ir += 1) {
    for (let ia = 0; ia < radSegs; ia += 1) {
      const a = ir * tStride + ia;
      const b = a + 1;
      const c = (ir + 1) * tStride + ia;
      const d = c + 1;
      tIdx.push(a, c, b, b, c, d);
    }
  }

  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(tCol, 3));
  terrainGeo.setIndex(tIdx);
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  terrainMesh.receiveShadow = true;
  g.add(terrainMesh);

  // 2. WINDING TURQUOISE ALPINE RIVER FLOWING OUT OF THE WATERFALL LAKE!
  const riverPts = [
    new THREE.Vector3(52, 0.22, 8),
    new THREE.Vector3(64, 0.22, 26),
    new THREE.Vector3(72, 0.22, 52),
    new THREE.Vector3(56, 0.22, 88),
    new THREE.Vector3(24, 0.24, 128),
    new THREE.Vector3(-22, 0.35, 178),
    new THREE.Vector3(-76, 0.8, 240),
  ];
  const riverCurve = new THREE.CatmullRomCurve3(riverPts);
  const riverSamples = 64;
  const rPos = [];
  const rUv = [];
  const rIdx = [];
  for (let i = 0; i <= riverSamples; i += 1) {
    const u = i / riverSamples;
    const pt = riverCurve.getPoint(u);
    const tan = riverCurve.getTangent(u).normalize();
    const side = new THREE.Vector3(-tan.z, 0, tan.x);
    const halfW = 3.8 + u * 2.6;
    const groundY = Math.max(0.22, getValleyTerrainY(pt.x, pt.z) + 0.26);
    rPos.push(pt.x - side.x * halfW, groundY, pt.z - side.z * halfW);
    rPos.push(pt.x + side.x * halfW, groundY, pt.z + side.z * halfW);
    rUv.push(0, u);
    rUv.push(1, u);
  }
  for (let i = 0; i < riverSamples; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    rIdx.push(a, b, c, b, d, c);
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  riverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
  riverGeo.setIndex(rIdx);
  riverGeo.computeVertexNormals();
  const riverTex = createWaterfallTexture(14, false);
  const riverMesh = new THREE.Mesh(
    riverGeo,
    new THREE.MeshStandardMaterial({
      map: riverTex,
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.24,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
    })
  );
  g.add(riverMesh);

  // Shared Village & Structure Materials (warm window glow scales cleanly with nightFactor!)
  const villageGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#7c4d32', roughness: 0.78 });
  const plankMat = new THREE.MeshStandardMaterial({ color: '#a16c46', roughness: 0.74 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: '#faf3e8', roughness: 0.62 });
  const warmStoneMat = new THREE.MeshStandardMaterial({ color: '#d6cdc0', roughness: 0.72 });
  const roofPalette = [
    new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.52 }),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.48 }),
    new THREE.MeshStandardMaterial({ color: '#2dd4bf', roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ color: '#818cf8', roughness: 0.5 }),
  ];

  // 3. ARCHED WOODEN FOOTBRIDGE OVER THE RIVER (with warm glowing corner lanterns!)
  const bridgeU = 0.18;
  const bridgePt = riverCurve.getPoint(bridgeU);
  const bridgeTan = riverCurve.getTangent(bridgeU).normalize();
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(bridgePt.x, 0.25, bridgePt.z);
  bridgeGroup.rotation.y = Math.atan2(bridgeTan.x, bridgeTan.z);
  for (let p = -5; p <= 5; p += 1) {
    const frac = p / 5;
    const archY = Math.cos(frac * Math.PI * 0.5) * 1.65 + 0.35;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.26, 3.6), plankMat);
    plank.position.set(p * 1.1, archY, 0);
    plank.rotation.z = -Math.sin(frac * Math.PI * 0.5) * 0.26;
    plank.castShadow = true;
    bridgeGroup.add(plank);
  }
  for (const sz of [-1.65, 1.65]) {
    for (const sx of [-4.8, 0, 4.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 8), timberMat);
      post.position.set(sx, sx === 0 ? 2.6 : 1.5, sz);
      bridgeGroup.add(post);
      if (sx !== 0) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), villageGlowMat);
        lamp.position.set(sx, 2.75, sz);
        bridgeGroup.add(lamp);
      }
    }
  }
  g.add(bridgeGroup);

  // 4. COZY ALPINE WATERMILL COTTAGE + SPINNING WATERWHEEL BESIDE THE RIVER OUTLET!
  const millGroup = new THREE.Group();
  millGroup.position.set(54.5, 0, 17.5);
  millGroup.rotation.y = -0.52;
  const millBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.4, 5.4), creamWallMat);
  millBase.position.y = 2.2;
  millBase.castShadow = true;
  millBase.receiveShadow = true;
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.6, 4), roofPalette[1]);
  millRoof.rotation.y = Math.PI / 4;
  millRoof.position.y = 6.1;
  millRoof.castShadow = true;
  const millWin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.2), villageGlowMat);
  millWin.position.set(0, 2.5, 2.72);
  millGroup.add(millBase, millRoof, millWin);

  const waterwheelPivot = new THREE.Group();
  waterwheelPivot.position.set(3.55, 1.65, 0);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.18, 8, 18), timberMat);
  wheelRim.rotation.y = Math.PI / 2;
  waterwheelPivot.add(wheelRim);
  for (let sp = 0; sp < 8; sp += 1) {
    const a = (sp / 8) * Math.PI * 2;
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 4.3), plankMat);
    paddle.rotation.x = a;
    waterwheelPivot.add(paddle);
  }
  millGroup.add(waterwheelPivot);
  g.add(millGroup);

  // 5. WOODEN LAKE PIER & GENTLY BOBBING PASTEL SAILBOAT ON THE WATERFALL LAKE!
  const pier = new THREE.Group();
  pier.position.set(57.5, 0.55, -8.5);
  pier.rotation.y = -0.55;
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 7.2), plankMat);
  pierDeck.castShadow = true;
  pier.add(pierDeck);
  for (const px of [-1.05, 1.05]) {
    for (const pz of [-2.8, 0, 2.8]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.6, 8), timberMat);
      piling.position.set(px, -0.65, pz);
      pier.add(piling);
    }
  }
  const pierLamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), villageGlowMat);
  pierLamp.position.set(1.05, 1.4, 3.2);
  pier.add(pierLamp);
  g.add(pier);

  const boat = new THREE.Group();
  boat.position.set(55.0, 0.42, -3.5);
  boat.rotation.y = 0.7;
  const hull = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 3.4, 6),
    new THREE.MeshStandardMaterial({ color: '#fda4af', roughness: 0.45 })
  );
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1, 1, 0.48);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8), timberMat);
  mast.position.y = 1.8;
  const sail = new THREE.Mesh(
    new THREE.ConeGeometry(1.35, 2.9, 3),
    new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.5, side: THREE.DoubleSide })
  );
  sail.position.set(0.45, 2.0, 0);
  sail.rotation.z = -0.18;
  boat.add(hull, mast, sail);
  g.add(boat);

  // 6. COZY PASTEL ALPINE VILLAGE HAMLET (left & back-left meadow, glowing softly at night!)
  const cottages = [
    { x: -56, z: 12, w: 5.4, h: 4.0, d: 4.6, rot: 0.52, roofIdx: 0 },
    { x: -64, z: 2, w: 6.2, h: 4.8, d: 5.0, rot: 0.25, roofIdx: 1 },
    { x: -58, z: -12, w: 5.0, h: 3.8, d: 4.4, rot: -0.35, roofIdx: 2 },
    { x: -49, z: -24, w: 5.8, h: 4.4, d: 4.8, rot: -0.68, roofIdx: 3 },
    { x: -71, z: -16, w: 5.2, h: 4.2, d: 4.6, rot: 0.12, roofIdx: 0 },
    { x: -68, z: 20, w: 4.8, h: 3.6, d: 4.2, rot: 0.78, roofIdx: 2 },
  ];
  for (const c of cottages) {
    const cg = new THREE.Group();
    const gy = getValleyTerrainY(c.x, c.z);
    cg.position.set(c.x, gy, c.z);
    cg.rotation.y = c.rot;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(c.w + 0.5, 0.7, c.d + 0.5), warmStoneMat);
    plinth.position.y = 0.35;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), creamWallMat);
    walls.position.y = c.h * 0.5 + 0.5;
    walls.castShadow = true;
    walls.receiveShadow = true;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(c.w, c.d) * 0.82, c.h * 0.82, 4),
      roofPalette[c.roofIdx]
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = c.h + 0.5 + c.h * 0.38;
    roof.castShadow = true;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.75), warmStoneMat);
    chimney.position.set(c.w * 0.26, c.h + 1.4, -c.d * 0.16);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.85, 0.18), timberMat);
    door.position.set(-c.w * 0.18, 1.45, c.d * 0.5 + 0.04);
    const winFront = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.18), villageGlowMat);
    winFront.position.set(c.w * 0.2, c.h * 0.58 + 0.4, c.d * 0.5 + 0.04);
    const winSide = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 1.15), villageGlowMat);
    winSide.position.set(c.w * 0.5 + 0.04, c.h * 0.58 + 0.4, 0);

    cg.add(plinth, walls, roof, chimney, door, winFront, winSide);
    g.add(cg);
  }

  // 7. GENTLY SPINNING HILLSIDE ALPINE WINDMILL ON A ROLLING BACK-RIGHT KNOLL!
  const wmX = 96;
  const wmZ = -88;
  const windmill = new THREE.Group();
  windmill.position.set(wmX, getValleyTerrainY(wmX, wmZ), wmZ);
  windmill.rotation.y = -0.68;
  const wmTower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.4, 12.5, 12), creamWallMat);
  wmTower.position.y = 6.25;
  wmTower.castShadow = true;
  const wmCap = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.2, 12), roofPalette[0]);
  wmCap.position.y = 14.0;
  const wmWin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.3), villageGlowMat);
  wmWin.position.set(0, 7.6, 2.45);
  const windmillBlades = new THREE.Group();
  windmillBlades.position.set(0, 11.4, 2.35);
  const bladeClothMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.65 });
  for (let b = 0; b < 4; b += 1) {
    const arm = new THREE.Group();
    arm.rotation.z = (b * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 7.4, 0.2), timberMat);
    spar.position.y = 3.7;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(1.55, 5.4, 0.08), bladeClothMat);
    vane.position.set(0.8, 4.4, 0.08);
    arm.add(spar, vane);
    windmillBlades.add(arm);
  }
  windmill.add(wmTower, wmCap, wmWin, windmillBlades);
  g.add(windmill);

  // 8. NATURAL MULTI-SPECIES ALPINE FOREST GROVES (Pines, Multi-Puff Blossom Trees & Ori Spirit Trees!)
  const pineMats = [
    new THREE.MeshStandardMaterial({ color: '#2b6f5c', roughness: 0.76 }),
    new THREE.MeshStandardMaterial({ color: '#398870', roughness: 0.74 }),
    new THREE.MeshStandardMaterial({ color: '#2d7a78', roughness: 0.76 }),
  ];
  const broadleafMats = [
    new THREE.MeshStandardMaterial({ color: '#58b38d', roughness: 0.68 }),
    new THREE.MeshStandardMaterial({ color: '#fda4af', roughness: 0.62 }),
    new THREE.MeshStandardMaterial({ color: '#fcd34d', roughness: 0.64 }),
  ];
  const spiritCanopyMat = new THREE.MeshStandardMaterial({
    color: '#67e8f9',
    emissive: '#06b6d4',
    emissiveIntensity: 0.45,
    roughness: 0.42,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4735', roughness: 0.85 });
  const paleBarkMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 });
  const rockMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82 });

  function makeAlpinePine(scale, mat) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.2, 7), trunkMat);
    trunk.position.y = 1.1;
    t.add(trunk);
    const tiers = [
      { y: 3.1, r: 2.0, h: 3.4 },
      { y: 5.1, r: 1.55, h: 3.0 },
      { y: 6.9, r: 1.05, h: 2.5 },
    ];
    for (const tr of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tr.r, tr.h, 8), mat);
      cone.position.y = tr.y;
      cone.castShadow = true;
      t.add(cone);
    }
    t.scale.setScalar(scale);
    return t;
  }

  function makeBroadleafTree(scale, mat, isSpirit = false) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.42, 2.8, 8),
      isSpirit ? paleBarkMat : trunkMat
    );
    trunk.position.y = 1.4;
    t.add(trunk);
    const puffs = [
      { x: 0, y: 4.1, z: 0, r: 1.85 },
      { x: -1.1, y: 3.4, z: 0.55, r: 1.3 },
      { x: 1.05, y: 3.55, z: -0.45, r: 1.25 },
    ];
    for (const p of puffs) {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 1), mat);
      s.position.set(p.x, p.y, p.z);
      s.scale.set(1.05, 0.92, 1.05);
      s.castShadow = true;
      t.add(s);
    }
    t.scale.setScalar(scale);
    return t;
  }

  // Deterministic pseudo-random organic forest clusters around the mountain & foothills!
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const groveCenters = [
    { x: -58, z: -48, rad: 28, count: 16 },
    { x: 0, z: -64, rad: 34, count: 18 },
    { x: 64, z: -46, rad: 28, count: 15 },
    { x: -86, z: 12, rad: 26, count: 14 },
    { x: 88, z: 18, rad: 26, count: 14 },
    { x: -38, z: 68, rad: 26, count: 12 },
    { x: 96, z: -115, rad: 36, count: 14 },
    { x: -102, z: -98, rad: 36, count: 14 },
  ];

  for (const grove of groveCenters) {
    for (let k = 0; k < grove.count; k += 1) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * grove.rad;
      const tx = grove.x + Math.cos(ang) * dist;
      const tz = grove.z + Math.sin(ang) * dist;

      // Keep mountain footprint, front starting trail, waterfall lake & cottages clear!
      const rCenter = Math.hypot(tx, tz);
      if (rCenter < 48) continue;
      if (tz > 16 && tz < 56 && Math.abs(tx) < 38) continue;
      if (Math.hypot(tx - 49, tz - 1) < 22) continue;
      if (cottages.some((c) => Math.hypot(tx - c.x, tz - c.z) < 8.5)) continue;
      if (Math.hypot(tx - 54.5, tz - 17.5) < 9.5) continue;

      const ty = getValleyTerrainY(tx, tz);
      const roll = rand();
      let tree;
      if (roll < 0.56) {
        tree = makeAlpinePine(0.85 + rand() * 0.95, pineMats[Math.floor(rand() * pineMats.length)]);
      } else if (roll < 0.86) {
        tree = makeBroadleafTree(
          0.78 + rand() * 0.65,
          broadleafMats[Math.floor(rand() * broadleafMats.length)],
          false
        );
      } else {
        tree = makeBroadleafTree(0.88 + rand() * 0.55, spiritCanopyMat, true);
      }
      tree.position.set(tx, ty - 0.1, tz);
      tree.rotation.y = rand() * Math.PI * 2;
      g.add(tree);
    }
  }

  // Scattered mossy alpine boulders & shoreline stones around the waterfall lake & meadow!
  for (let b = 0; b < 30; b += 1) {
    const ang = (b / 30) * Math.PI * 2 + 0.19;
    const rad = 49 + (b % 5) * 9.5;
    const bx = Math.sin(ang) * rad;
    const bz = Math.cos(ang) * rad;
    if (bz > 18 && Math.abs(bx) < 34) continue;
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.1 + (b % 3) * 0.65, 0),
      rockMat
    );
    boulder.scale.set(1.25, 0.72, 1.05);
    boulder.position.set(bx, getValleyTerrainY(bx, bz) + 0.35, bz);
    boulder.rotation.set(b * 0.4, b * 0.9, 0);
    boulder.castShadow = true;
    boulder.receiveShadow = true;
    g.add(boulder);
  }

  return {
    group: g,
    riverTex,
    waterwheelPivot,
    windmillBlades,
    boat,
    villageGlowMat,
  };
}

/**
 * Crisp circular tile face texture (numbers & vivid landmark icons).
 */
function createCircleTopTexture(tile) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const sp = tile.special;

  let bg =
    tile.zone === 'summit'
      ? '#fef08a'
      : tile.zone === 'above_clouds'
        ? '#f8fafc'
        : tile.zone === 'clouds'
          ? '#e0f2fe'
          : tile.index % 2 === 0
            ? '#fff7ed'
            : '#f8e6d8';
  let ring = '#d6c3b0';
  let fg = '#334155';
  let glyph =
    tile.index === 0 ? 'GO' : tile.index === TOTAL_TILES - 1 ? '👑' : String(tile.index);

  if (sp?.type === 'trapdoor') {
    bg = '#fb7185';
    ring = '#9f1239';
    fg = '#fff1f2';
    glyph = '⬇';
  } else if (sp?.type === 'catapult') {
    bg = '#34d399';
    ring = '#065f46';
    fg = '#022c22';
    glyph = '⬆';
  } else if (sp?.type === 'mystery_door') {
    bg = '#2dd4bf';
    ring = '#4c1d95';
    fg = '#0f172a';
    glyph = '?';
  } else if (sp?.type === 'tailwind') {
    bg = '#38bdf8';
    ring = '#0369a1';
    fg = '#f0f9ff';
    glyph = '≈';
  } else if (sp?.type === 'boulder') {
    bg = '#a78bfa';
    ring = '#5b21b6';
    fg = '#f5f3ff';
    glyph = '●';
  }

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = ring;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.stroke();

  if (sp?.type === 'trapdoor') {
    ctx.strokeStyle = 'rgba(136, 19, 55, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(18, 64);
    ctx.lineTo(110, 64);
    ctx.stroke();
  }

  ctx.fillStyle = fg;
  ctx.font =
    glyph.length >= 3
      ? 'bold 36px system-ui, sans-serif'
      : glyph.length === 2
        ? 'bold 46px system-ui, sans-serif'
        : 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 64, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalVortexTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, '#5eead4');
  grad.addColorStop(0.62, '#8b5cf6');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  for (let arm = 0; arm < 4; arm += 1) {
    ctx.beginPath();
    for (let t = 0; t < 32; t += 1) {
      const a = (arm * Math.PI) / 2 + t * 0.24;
      const r = t * 1.75;
      const x = 64 + Math.cos(a) * r;
      const y = 64 + Math.sin(a) * r;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Enchanted Monument-Valley Mystery Portal Door built cleanly into interior cliff tiles!
 */
function buildMysteryMountainDoor(tile, portalTex) {
  const g = new THREE.Group();
  g.position.set(tile.x, tile.y + 0.14, tile.z - 1.38);

  const archStoneMat = new THREE.MeshStandardMaterial({ color: '#f3e9dc', roughness: 0.48 });
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: '#6b3e26', roughness: 0.62 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.8, roughness: 0.28 });
  const crystalMat = new THREE.MeshBasicMaterial({ color: '#5eead4' });
  const portalMat = new THREE.MeshBasicMaterial({ map: portalTex, side: THREE.DoubleSide });

  const surround = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 1.35), archStoneMat);
  surround.position.set(0, 1.6, -0.78);
  surround.castShadow = true;

  const archTop = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.26, 10, 20, Math.PI), archStoneMat);
  archTop.position.set(0, 2.05, 0.04);
  const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.15, 10), archStoneMat);
  colL.position.set(-1.12, 1.08, 0.04);
  const colR = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.15, 10), archStoneMat);
  colR.position.set(1.12, 1.08, 0.04);

  const vortex = new THREE.Mesh(new THREE.CircleGeometry(1.04, 24), portalMat);
  vortex.position.set(0, 1.5, 0.04);
  const portalLower = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.5), portalMat);
  portalLower.position.set(0, 0.78, 0.02);

  const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.1, 0.14), doorWoodMat);
  leafL.position.set(-1.18, 1.08, 0.42);
  leafL.rotation.y = 0.75;
  const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.1, 0.14), doorWoodMat);
  leafR.position.set(1.18, 1.08, 0.42);
  leafR.rotation.y = -0.75;

  const keystone = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), goldMat);
  keystone.position.set(0, 3.22, 0.14);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), crystalMat);
  crystal.position.set(0, 4.05, 0.2);

  g.add(surround, archTop, colL, colR, vortex, portalLower, leafL, leafR, keystone, crystal);
  g.userData = { vortex, crystal };
  return g;
}

/**
 * Cute Articulated Wooden Medieval-Pastel Catapult that visibly snaps upward when launching!
 */
function buildWoodenCatapult(tile) {
  const g = new THREE.Group();
  g.position.set(tile.x, tile.y + 0.18, tile.z - 0.95);

  const oakMat = new THREE.MeshStandardMaterial({ color: '#854d27', roughness: 0.68 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#34d399', roughness: 0.4 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#d6c3a5', roughness: 0.85 });

  // Side timber rails + upright frame
  for (const sx of [-0.62, 0.62]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 1.7), oakMat);
    base.position.set(sx, 0.14, 0.1);
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.15, 0.22), oakMat);
    upright.position.set(sx, 0.65, -0.32);
    g.add(base, upright);
  }
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.45, 10), ropeMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, 0.45, -0.2);
  g.add(crossbar);

  // Articulated Throwing Arm Pivot!
  const armPivot = new THREE.Group();
  armPivot.position.set(0, 0.45, -0.2);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 1.95), oakMat);
  beam.position.set(0, 0.05, 0.72);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.36, 0.34, 14), trimMat);
  cup.position.set(0, 0.18, 1.52);
  armPivot.add(beam, cup);
  g.add(armPivot);

  return { group: g, armPivot };
}

/**
 * Nighttime Alpine Torch Brazier mounted on every outer hairpin turn of the mountain!
 */
function buildOuterTurnTorch(tile) {
  const g = new THREE.Group();
  const outwardX = tile.turnSide * 1.95;
  g.position.set(tile.x + outwardX, tile.y + 0.1, tile.z - 0.15);

  const ironMat = new THREE.MeshStandardMaterial({ color: '#272c38', roughness: 0.5, metalness: 0.75 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3, metalness: 0.75 });
  const flameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 1.15, 8),
    new THREE.MeshBasicMaterial({ color: '#fb923c' })
  );
  flameOuter.position.y = 3.25;
  const flameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.65, 7),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  flameInner.position.y = 3.1;
  const glowMat = new THREE.MeshBasicMaterial({
    color: '#fdba74',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), glowMat);
  halo.position.y = 3.2;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.5, 8), ironMat);
  pole.position.y = 1.25;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.24, 0.52, 10), ironMat);
  bowl.position.y = 2.6;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 6, 14), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 2.86;

  g.add(pole, bowl, rim, flameOuter, flameInner, halo);
  return { group: g, flameOuter, halo, glowMat };
}

/**
 * Upgraded Grand Fairytale Monument-Valley Summit Citadel!
 * Terraced courtyards, arched gatehouse, Ori glowing stained-glass rose window,
 * 6 corner/flank spires, soaring central cathedral keep & golden dome!
 */
function buildGrandSummitCastle(topPos) {
  const castle = new THREE.Group();
  castle.position.set(0, topPos.y - 0.1, topPos.z - 5.8);

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#faf5ee', roughness: 0.42 });
  const trimStoneMat = new THREE.MeshStandardMaterial({ color: '#e7ddd0', roughness: 0.52 });
  const coralMat = new THREE.MeshStandardMaterial({ color: '#fda4af', roughness: 0.38 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.32 });
  const roofAccentMat = new THREE.MeshStandardMaterial({ color: '#818cf8', roughness: 0.32 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.22, metalness: 0.85 });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 0.5,
  });
  const roseGlowMat = new THREE.MeshStandardMaterial({
    color: '#67e8f9',
    emissive: '#38bdf8',
    emissiveIntensity: 0.85,
  });

  // Solid 2-tier sculpted summit citadel terrace (seals seamlessly into the mountain peak!)
  const terraceLow = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 10.6, 2.8, 32), trimStoneMat);
  terraceLow.position.y = -1.2;
  terraceLow.receiveShadow = true;
  terraceLow.castShadow = true;
  const terraceHigh = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 8.2, 1.4, 24), stoneMat);
  terraceHigh.position.y = 0.7;
  terraceHigh.receiveShadow = true;
  castle.add(terraceLow, terraceHigh);

  // Outer crenellated curtain wall & corner bastions
  const curtainRing = new THREE.Mesh(new THREE.CylinderGeometry(8.9, 9.1, 2.2, 16, 1, true), stoneMat);
  curtainRing.position.y = 1.2;
  castle.add(curtainRing);

  // Grand arched Gatehouse welcoming Circle 119!
  const gatehouse = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.2, 2.8), stoneMat);
  gatehouse.position.set(0, 2.8, 4.4);
  gatehouse.castShadow = true;
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.7, 18), coralMat);
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(0, 2.8, 5.75);
  const doorBody = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.8, 0.7), coralMat);
  doorBody.position.set(0, 1.4, 5.75);
  const doorPortal = new THREE.Mesh(new THREE.BoxGeometry(2.15, 3.2, 0.82), winGlowMat);
  doorPortal.position.set(0, 1.6, 5.78);
  castle.add(gatehouse, doorArch, doorBody, doorPortal);

  // Main Palatial Cathedral Keep + Glowing Ori Stained-Glass Rose Window!
  const keep = new THREE.Mesh(new THREE.BoxGeometry(8.4, 9.6, 7.2), stoneMat);
  keep.position.set(0, 5.6, -0.4);
  keep.castShadow = true;
  keep.receiveShadow = true;
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.2, 10, 24), goldMat);
  roseRing.position.set(0, 7.4, 3.26);
  const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(1.42, 24), roseGlowMat);
  roseGlass.position.set(0, 7.4, 3.22);
  castle.add(keep, roseRing, roseGlass);

  // 7 Graceful Fairytale Spires & Turrets (symmetric architectural crown!)
  const turrets = [
    { x: -4.8, z: 3.4, h: 10.2, r: 1.35, roof: roofMat },
    { x: 4.8, z: 3.4, h: 10.2, r: 1.35, roof: roofMat },
    { x: -5.4, z: -2.2, h: 12.0, r: 1.5, roof: roofAccentMat },
    { x: 5.4, z: -2.2, h: 12.0, r: 1.5, roof: roofAccentMat },
    { x: -2.6, z: -4.4, h: 13.6, r: 1.35, roof: roofMat },
    { x: 2.6, z: -4.4, h: 13.6, r: 1.35, roof: roofMat },
    { x: 0, z: -0.6, h: 17.5, r: 2.1, roof: roofAccentMat }, // Grand central spire!
  ];

  const flags = [];
  for (const ts of turrets) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(ts.r * 0.9, ts.r, ts.h, 20), stoneMat);
    shaft.position.set(ts.x, ts.h / 2 + 0.8, ts.z);
    shaft.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(ts.r * 1.02, 0.14, 8, 20), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(ts.x, ts.h + 0.75, ts.z);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(ts.r * 1.28, 4.8, 20), ts.roof);
    roof.position.set(ts.x, ts.h + 3.15, ts.z);
    roof.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), goldMat);
    finial.position.set(ts.x, ts.h + 5.65, ts.z);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.45, 0.24), winGlowMat);
    win.position.set(ts.x, ts.h * 0.68 + 0.8, ts.z + ts.r * 0.94);
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.9, 3), coralMat);
    flag.rotation.z = -Math.PI / 2;
    flag.position.set(ts.x + 1.05, ts.h + 5.2, ts.z);
    flags.push(flag);
    castle.add(shaft, collar, roof, finial, win, flag);
  }

  return { group: castle, winGlowMat, roseGlowMat, flags };
}

/**
 * Cute Monument-Valley × Smooth-Moves climber character.
 */
function buildClimberPawn(player) {
  const g = new THREE.Group();
  const cloakMat = new THREE.MeshStandardMaterial({ color: player.cloak, roughness: 0.36 });
  const hatMat = new THREE.MeshStandardMaterial({ color: player.hat, roughness: 0.32 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#fff5e6', roughness: 0.42 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1e293b' });
  const packMat = new THREE.MeshStandardMaterial({ color: player.accent, roughness: 0.45 });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.75, 20), cloakMat);
  body.position.y = 0.88;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), skinMat);
  head.position.y = 1.85;
  head.castShadow = true;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
  eyeL.position.set(-0.14, 1.87, 0.42);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
  eyeR.position.set(0.14, 1.87, 0.42);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.02, 18), hatMat);
  hat.position.y = 2.58;
  hat.rotation.z = 0.06;
  hat.castShadow = true;
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.68, 0.4), packMat);
  pack.position.set(0, 1.08, -0.48);
  pack.castShadow = true;

  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.98, 0.085, 10, 24),
    new THREE.MeshBasicMaterial({ color: '#5eead4', transparent: true, opacity: 0.88 })
  );
  shieldRing.rotation.x = Math.PI / 2;
  shieldRing.position.y = 0.96;
  shieldRing.visible = false;

  const doubleAura = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.35, 0),
    new THREE.MeshBasicMaterial({ color: '#fde047' })
  );
  doubleAura.position.y = 3.4;
  doubleAura.visible = false;

  g.add(body, head, eyeL, eyeR, hat, pack, shieldRing, doubleAura);
  g.userData = { shieldRing, doubleAura };
  return g;
}

function buildArcGuide(fromTile, toTile, colorHex, outward = 3.0) {
  const start = new THREE.Vector3(fromTile.x, fromTile.y + 0.35, fromTile.z);
  const end = new THREE.Vector3(toTile.x, toTile.y + 0.35, toTile.z);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  mid.z += outward;
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(22));
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize: 0.85,
    gapSize: 0.65,
    transparent: true,
    opacity: 0.58,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

export function createMountainWorld(
  container,
  initialGame,
  { onPhaseChange, onAnimatingChange, focusPlayerId: initialFocusId } = {}
) {
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const getTargetDpr = () => Math.min(window.devicePixelRatio || 1, 2.5);
  renderer.setSize(width, height);
  renderer.setPixelRatio(getTargetDpr());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#bae6fd', 0.0012);

  // Far clipping plane 1200 so distant mountain ranges at 525 & sky dome at 780 never clip!
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 1200);
  const sky = buildMountainSky(scene);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 1. SOLID SEAMLESS SCULPTED MOUNTAIN + EXPANSIVE ROLLING ALPINE VALLEY + CASTLE WATERFALL!
  worldGroup.add(buildSculptedMountainGroup());

  const valley = buildAlpineValleyWorld();
  worldGroup.add(valley.group);

  const waterfall = buildSideWaterfall();
  worldGroup.add(waterfall.group);

  // 90 Floating Luminous Ori Spirit Wisps / Fireflies drifting gently around the mountain!
  const wispColors = ['#67e8f9', '#fef08a', '#a7f3d0', '#f9a8d4'];
  const spiritWisps = [];
  const wispGeo = new THREE.SphereGeometry(0.26, 8, 8);
  for (let w = 0; w < 90; w += 1) {
    const a = (w / 90) * Math.PI * 2 * 3;
    const y = 3 + (w / 90) * 95;
    const prof = getMountainProfileAtY(y);
    const rad = prof.halfWidth + 4.5 + (w % 5) * 4.2;
    const mat = new THREE.MeshBasicMaterial({
      color: wispColors[w % wispColors.length],
      transparent: true,
      opacity: 0.72,
    });
    const m = new THREE.Mesh(wispGeo, mat);
    m.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad);
    worldGroup.add(m);
    spiritWisps.push({ mesh: m, mat, angle: a, rad, baseY: y, speed: 0.08 + (w % 4) * 0.04, phase: w * 0.7 });
  }

  // Cozy Base Camp Tent & Glowing Campfire right next to Circle 0!
  const t0 = MOUNTAIN_TILES[0];
  const camp = new THREE.Group();
  camp.position.set(t0.x - 4.4, t0.y - 0.15, t0.z + 0.4);
  camp.rotation.y = 0.35;
  const tent = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 2.8, 4),
    new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.65 })
  );
  tent.position.y = 1.4;
  tent.castShadow = true;
  const campFire = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.9, 8),
    new THREE.MeshBasicMaterial({ color: '#fbbf24' })
  );
  campFire.position.set(2.1, 0.45, 1.5);
  camp.add(tent, campFire);
  worldGroup.add(camp);

  // 3. ALL 120 PROUD CIRCLES, SINGLE-TURN TORCHES, CATAPULTS, TRAPDOORS & INTERIOR MYSTERY DOORS!
  const trapdoorPivots = new Map();
  const catapultPivots = new Map();
  const mysteryDoorAnims = [];
  const turnTorches = [];
  const pinwheels = [];

  const portalTex = createPortalVortexTexture();
  const walkwayMat = new THREE.MeshStandardMaterial({ color: '#efe5d8', roughness: 0.56 });
  const corbelMat = new THREE.MeshStandardMaterial({ color: '#d8c5b4', roughness: 0.64 });
  const tileSideMat = new THREE.MeshStandardMaterial({ color: '#e7d7c6', roughness: 0.52 });
  const boulderMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.72 });

  for (let i = 0; i < TOTAL_TILES; i += 1) {
    const tile = MOUNTAIN_TILES[i];
    const sp = tile.special;

    if (i < TOTAL_TILES - 1) {
      const next = MOUNTAIN_TILES[i + 1];
      const a = new THREE.Vector3(tile.x, tile.y - 0.14, tile.z);
      const b = new THREE.Vector3(next.x, next.y - 0.14, next.z);
      const len = a.distanceTo(b);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.26, len), walkwayMat);
      bridge.position.copy(mid);
      bridge.lookAt(b);
      bridge.receiveShadow = true;
      worldGroup.add(bridge);
    }

    const corbelDepth = Math.max(2.3, tile.z - tile.surfaceZ + 1.3);
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.78, corbelDepth), corbelMat);
    corbel.position.set(tile.x, tile.y - 0.54, tile.z - corbelDepth * 0.5 + 0.3);
    corbel.receiveShadow = true;
    worldGroup.add(corbel);

    // NIGHTTIME TORCHES ON EVERY OUTER HAIRPIN TURN OF THE MOUNTAIN!
    if (tile.isOuterTurn) {
      const torch = buildOuterTurnTorch(tile);
      worldGroup.add(torch.group);
      turnTorches.push(torch);
    }

    const topTex = createCircleTopTexture(tile);
    const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.42 });

    if (sp?.type === 'trapdoor') {
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(1.26, 0.18, 10, 22),
        new THREE.MeshStandardMaterial({ color: '#9f1239', roughness: 0.42, metalness: 0.35 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(tile.x, tile.y + 0.02, tile.z);
      worldGroup.add(rim);

      const pivot = new THREE.Group();
      pivot.position.set(tile.x, tile.y, tile.z - 1.14);
      const hatch = new THREE.Mesh(
        new THREE.CylinderGeometry(1.16, 1.16, 0.3, 22),
        [tileSideMat, topMat, tileSideMat]
      );
      hatch.position.set(0, 0, 1.14);
      hatch.receiveShadow = true;
      hatch.castShadow = true;
      pivot.add(hatch);
      worldGroup.add(pivot);
      trapdoorPivots.set(i, pivot);

      worldGroup.add(buildArcGuide(tile, MOUNTAIN_TILES[sp.target], '#fb7185', 2.8));
    } else {
      const rTop = i === TOTAL_TILES - 1 ? 1.95 : sp ? 1.3 : 1.18;
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rTop + 0.08, 0.38, 22),
        [tileSideMat, topMat, tileSideMat]
      );
      disc.position.set(tile.x, tile.y, tile.z);
      disc.receiveShadow = true;
      disc.castShadow = true;
      worldGroup.add(disc);
    }

    // 6 WOODEN CATAPULTS (LAUNCHING UPWARD!)
    if (sp?.type === 'catapult') {
      const cat = buildWoodenCatapult(tile);
      worldGroup.add(cat.group);
      catapultPivots.set(i, cat.armPivot);
      worldGroup.add(buildArcGuide(tile, MOUNTAIN_TILES[sp.target], '#34d399', 4.2));
    }

    // 12 INTERIOR MYSTERY PORTAL DOORS
    if (sp?.type === 'mystery_door') {
      const door = buildMysteryMountainDoor(tile, portalTex);
      worldGroup.add(door);
      mysteryDoorAnims.push(door.userData);
    }

    if (sp?.type === 'tailwind') {
      const pin = new THREE.Group();
      pin.position.set(tile.x + 1.45, tile.y + 0.2, tile.z - 0.35);
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0' })
      );
      stick.position.y = 1.1;
      const hub = new THREE.Group();
      hub.position.set(0, 2.15, 0.12);
      const bladeMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35 });
      for (let b = 0; b < 4; b += 1) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.92, 0.08), bladeMat);
        const a = (b * Math.PI) / 2;
        blade.position.set(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0);
        blade.rotation.z = a;
        hub.add(blade);
      }
      pin.add(stick, hub);
      worldGroup.add(pin);
      pinwheels.push(hub);
    }

    if (sp?.type === 'boulder') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), boulderMat);
      rock.position.set(tile.x - 1.55, tile.y + 0.95, tile.z - 0.3);
      rock.castShadow = true;
      worldGroup.add(rock);
    }
  }

  // 4. DREAMY 3/4-ALTITUDE CLOUD DECK (TILES 84..96) WITH SMART PROXIMITY TRANSPARENCY!
  const cloudMidY = (MOUNTAIN_TILES[CLOUD_BAND_START].y + MOUNTAIN_TILES[CLOUD_BAND_END].y) * 0.5;
  const cloudClusters = [];
  for (let i = 0; i < 50; i += 1) {
    const a = (i / 50) * Math.PI * 2;
    const isFront = Math.cos(a) > 0.5;
    const rad = isFront ? 24.5 + (i % 3) * 4.5 : 18.5 + (i % 5) * 6.5;
    const cGroup = new THREE.Group();
    const y = cloudMidY + Math.sin(i * 1.9) * 4.8 - (isFront ? 2.4 : 0);
    cGroup.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad);
    const clMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.92,
      transparent: true,
      opacity: 0.84,
      depthWrite: true,
    });
    for (let p = 0; p < 3; p += 1) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(isFront ? 2.1 : 3.6 + (p % 2) * 1.3, 14, 12),
        clMat
      );
      puff.scale.set(1.5, 0.6, 1.25);
      puff.position.set((p - 1) * 2.2, (p % 2) * 0.4, ((p * 7) % 3 - 1) * 0.8);
      cGroup.add(puff);
    }
    worldGroup.add(cGroup);
    cloudClusters.push({ group: cGroup, mat: clMat, angle: a, rad, y, speed: 0.014 + (i % 4) * 0.005 });
  }

  const summitTile = MOUNTAIN_TILES[TOTAL_TILES - 1];
  const castle = buildGrandSummitCastle(summitTile);
  worldGroup.add(castle.group);

  // 5. RARE 3D ALPINE RAIN STREAKS (VISIBLE ONLY DURING RAIN SHOWERS!)
  const rainCount = 1350;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 6);
  const rainSeeds = [];
  for (let r = 0; r < rainCount; r += 1) {
    const rx = (Math.random() - 0.5) * 130;
    const ry = Math.random() * 145;
    const rz = (Math.random() - 0.5) * 100 + 20;
    rainSeeds.push({ x: rx, y: ry, z: rz, speed: 62 + Math.random() * 26 });
    rainPos[r * 6] = rx;
    rainPos[r * 6 + 1] = ry;
    rainPos[r * 6 + 2] = rz;
    rainPos[r * 6 + 3] = rx - 0.55;
    rainPos[r * 6 + 4] = ry - 3.4;
    rainPos[r * 6 + 5] = rz;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: '#dbeafe',
    transparent: true,
    opacity: 0.78,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  scene.add(rainLines);

  // 6. CUTE CLIMBERS WITH TRUE TILE-BY-TILE STEPPING + CATAPULT / TRAPDOOR / PORTAL SEQUENCES!
  const pawnMap = new Map();
  const prevTileByPlayer = new Map();
  const activeAnims = new Map();
  let lastProcessedEventId = -1;

  function tileSlotPos(tileIdx, slotOffsetIdx, totalOnTile) {
    const t = MOUNTAIN_TILES[Math.max(0, Math.min(TOTAL_TILES - 1, tileIdx))];
    const spread = totalOnTile > 1 ? (slotOffsetIdx - (totalOnTile - 1) / 2) * 0.8 : 0;
    return new THREE.Vector3(t.x + spread, t.y + 0.22, t.z + (slotOffsetIdx % 2) * 0.24);
  }

  function buildStepIndices(fromIdx, toIdx) {
    const steps = [];
    if (fromIdx === toIdx) return steps;
    const dir = toIdx > fromIdx ? 1 : -1;
    for (let i = fromIdx + dir; dir > 0 ? i <= toIdx : i >= toIdx; i += dir) {
      steps.push(i);
    }
    return steps;
  }

  function syncPawns(game, immediate = false) {
    const ev = game.lastEvent;
    const isFreshEvent = Boolean(ev && ev.id !== lastProcessedEventId);
    if (ev?.id != null) lastProcessedEventId = ev.id;

    const occ = new Map();
    for (const pl of game.players) {
      const list = occ.get(pl.tile) || [];
      list.push(pl.id);
      occ.set(pl.tile, list);
    }

    for (const pl of game.players) {
      let mesh = pawnMap.get(pl.id);
      if (!mesh) {
        mesh = buildClimberPawn(pl);
        scene.add(mesh);
        pawnMap.set(pl.id, mesh);
      }
      mesh.userData.shieldRing.visible = Boolean(pl.shielded);
      mesh.userData.doubleAura.visible = Boolean(pl.doubleArmed);

      const tileOccupants = occ.get(pl.tile) || [pl.id];
      const slotIdx = tileOccupants.indexOf(pl.id);
      const targetPos = tileSlotPos(pl.tile, slotIdx, tileOccupants.length);
      const oldTile = prevTileByPlayer.get(pl.id) ?? pl.tile;
      prevTileByPlayer.set(pl.id, pl.tile);

      if (immediate) {
        mesh.position.copy(targetPos);
        mesh.rotation.set(0, 0, 0);
        mesh.scale.setScalar(1);
        activeAnims.delete(pl.id);
        continue;
      }

      const isActor = isFreshEvent && ev?.actorId === pl.id;
      const rainSlip =
        isFreshEvent && ev?.kind === 'rain_slip'
          ? ev.slipDetails?.find((s) => s.playerId === pl.id)
          : null;
      const movedThenReturned =
        (isActor && typeof ev?.landTile === 'number' && ev.landTile !== oldTile) ||
        (Boolean(rainSlip) && typeof rainSlip.landTile === 'number' && rainSlip.landTile !== oldTile);
      if (oldTile === pl.tile && !movedThenReturned) continue;

      if (isFreshEvent && ev?.kind === 'rain_slip') {
        mountainAudio.playRainSlip();
        const slip = ev.slipDetails?.find((s) => s.playerId === pl.id);
        const hKind = slip?.hazardKind;
        const landTileIdx = typeof slip?.landTile === 'number' ? slip.landTile : pl.tile;
        let afterAction = null;

        if (hKind === 'trapdoor') {
          afterAction = { kind: 'trapdoor', trapTile: landTileIdx, endPos: targetPos, duration: 1.7 };
        } else if (hKind === 'catapult') {
          afterAction = { kind: 'catapult', catTile: landTileIdx, endPos: targetPos, duration: 1.85 };
        } else if (hKind === 'door_up' || hKind === 'door_down') {
          afterAction = { kind: hKind, endPos: targetPos, duration: 2.0 };
        } else if (hKind === 'tailwind' || hKind === 'boulder') {
          afterAction = {
            kind: 'extra_steps',
            stepTiles: buildStepIndices(landTileIdx, pl.tile),
            endPos: targetPos,
          };
        }

        if (afterAction) {
          activeAnims.set(pl.id, {
            kind: 'walk_chain',
            phase: 'walking',
            stepTiles: [landTileIdx],
            stepIdx: 0,
            stepStart: mesh.position.clone(),
            stepEnd: tileSlotPos(landTileIdx, 0, 1),
            stepElapsed: 0,
            stepDuration: 0.55,
            stepSoundPlayed: true,
            afterAction,
            afterElapsed: 0,
            afterSoundPlayed: false,
            finalPos: targetPos,
          });
        } else {
          activeAnims.set(pl.id, {
            kind: 'slide',
            startPos: mesh.position.clone(),
            endPos: targetPos,
            elapsed: 0,
            duration: 0.72,
          });
        }
        continue;
      }

      const isSwitch = isFreshEvent && (ev?.actorId === pl.id || ev?.targetId === pl.id) && ev?.kind === 'switch';
      if (isSwitch) {
        mountainAudio.playSwitch();
        activeAnims.set(pl.id, {
          kind: 'arc_jump',
          startPos: mesh.position.clone(),
          endPos: targetPos,
          arcHeight: 8.5,
          elapsed: 0,
          duration: 1.45,
        });
        continue;
      }

      // TRUE TILE-BY-TILE WALKING CHAIN followed by optional Trapdoor / Catapult / Mystery Portal!
      const hKind = ev?.hazardKind || ev?.kind;
      const walkTargetTile = isActor && typeof ev?.landTile === 'number' ? ev.landTile : pl.tile;
      const stepTiles = buildStepIndices(oldTile, walkTargetTile);
      let afterAction = null;

      if (isActor && hKind === 'trapdoor') {
        afterAction = { kind: 'trapdoor', trapTile: walkTargetTile, endPos: targetPos, duration: 1.7 };
      } else if (isActor && hKind === 'catapult') {
        afterAction = { kind: 'catapult', catTile: walkTargetTile, endPos: targetPos, duration: 1.85 };
      } else if (isActor && (hKind === 'door_up' || hKind === 'door_down')) {
        afterAction = { kind: hKind, endPos: targetPos, duration: 2.0 };
      } else if (isActor && (hKind === 'tailwind' || hKind === 'boulder')) {
        afterAction = {
          kind: 'extra_steps',
          stepTiles: buildStepIndices(walkTargetTile, pl.tile),
          endPos: targetPos,
        };
      }

      activeAnims.set(pl.id, {
        kind: 'walk_chain',
        phase: stepTiles.length > 0 ? 'walking' : 'after',
        stepTiles,
        stepIdx: 0,
        stepStart: mesh.position.clone(),
        stepEnd: stepTiles.length > 0 ? tileSlotPos(stepTiles[0], 0, 1) : targetPos,
        stepElapsed: 0,
        stepDuration: 0.46, // Calm, unhurried step-by-step hop (~460ms per circle!)
        stepSoundPlayed: false,
        afterAction,
        afterElapsed: 0,
        afterSoundPlayed: false,
        finalPos: targetPos,
      });
    }
  }

  let latestGame = initialGame;
  let focusPlayerId = initialFocusId || initialGame.players[0]?.id || null;
  let isRaining = false;
  let isPaused = false;
  let wasAnimating = false;
  syncPawns(initialGame, true);

  // 7. WIDE-FREEDOM CAMERA (MY CLIMBER, 3RD PERSON 360° POV, FULL MOUNTAIN & CASTLE PEAK)
  const orbit = {
    yaw: 0.08,
    pitch: 0.14,
    distance: 56,
    mode: 'follow',
  };

  function setCameraPreset(preset) {
    orbit.mode = preset;
    if (preset === 'follow') {
      orbit.yaw = 0.08;
      orbit.pitch = 0.14;
      orbit.distance = 54;
    } else if (preset === 'third_person') {
      orbit.yaw = 0;
      orbit.pitch = 0.08;
      orbit.distance = 13.5;
    } else if (preset === 'overview') {
      orbit.yaw = 0.06;
      orbit.pitch = 0.1;
      orbit.distance = 178;
    } else if (preset === 'summit') {
      orbit.yaw = -0.22;
      orbit.pitch = 0.1;
      orbit.distance = 44;
    }
  }

  const activePointers = new Map();
  let lastPinchDist = 0;
  let lastPinchCenterX = 0;
  const pressedKeys = new Set();

  const getPinchInfo = () => {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return null;
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    return {
      dist: Math.hypot(dx, dy),
      cx: (pts[0].x + pts[1].x) * 0.5,
    };
  };

  const onPointerDown = (e) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      const pinch = getPinchInfo();
      if (pinch) {
        lastPinchDist = pinch.dist;
        lastPinchCenterX = pinch.cx;
      }
    }
  };
  const onPointerMove = (e) => {
    const prev = activePointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (activePointers.size >= 2) {
      const pinch = getPinchInfo();
      if (pinch && lastPinchDist > 8) {
        const rawScale = lastPinchDist / Math.max(8, pinch.dist);
        const scale = Math.pow(rawScale, 1.35);
        const cxDelta = pinch.cx - lastPinchCenterX;
        if (orbit.mode === 'third_person') {
          orbit.distance = Math.max(3.5, Math.min(55, orbit.distance * scale));
          orbit.yaw += cxDelta * 0.0045;
        } else {
          orbit.distance = Math.max(9, Math.min(340, orbit.distance * scale));
          orbit.yaw -= cxDelta * 0.004;
        }
      }
      if (pinch) {
        lastPinchDist = pinch.dist;
        lastPinchCenterX = pinch.cx;
      }
      return;
    }

    if (orbit.mode === 'third_person') {
      // Unbounded 360°+ look-around in 3rd Person POV
      orbit.yaw += dx * 0.0065;
      orbit.pitch = Math.max(-0.82, Math.min(0.88, orbit.pitch - dy * 0.0052));
    } else {
      orbit.yaw -= dx * 0.0065;
      // Wide upward gaze freedom (-0.48 lets you look right up at the sky & peak from Base Camp!)
      orbit.pitch = Math.max(-0.48, Math.min(1.05, orbit.pitch + dy * 0.0052));
    }
  };
  const onPointerUp = (e) => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) {
      lastPinchDist = 0;
    }
  };
  const onWheel = (e) => {
    e.preventDefault();
    if (orbit.mode === 'third_person') {
      // Two-finger touchpad horizontal swipe smoothly rotates 360°, vertical scrolls zoom!
      if (Math.abs(e.deltaX) > 1) {
        orbit.yaw += e.deltaX * 0.0045;
      }
      if (Math.abs(e.deltaY) > 0.5) {
        orbit.distance = Math.max(3.5, Math.min(55, orbit.distance * (1 + e.deltaY * 0.001)));
      }
    } else {
      if (Math.abs(e.deltaX) > 1) {
        orbit.yaw -= e.deltaX * 0.0035;
      }
      orbit.distance = Math.max(9, Math.min(340, orbit.distance * (1 + e.deltaY * 0.0009)));
    }
  };

  const onKeyDown = (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
    if (
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight' ||
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown'
    ) {
      e.preventDefault();
      pressedKeys.add(e.key);
    }
  };
  const onKeyUp = (e) => {
    pressedKeys.delete(e.key);
  };
  const onWindowBlur = () => {
    pressedKeys.clear();
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(getTargetDpr());
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  const camSmoothPos = new THREE.Vector3(8, 22, 74);
  const camSmoothLook = new THREE.Vector3(0, 14, 18);
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();

  let rafId = 0;
  let prevTime = performance.now();
  const startClock = prevTime;
  let lastPhase = '';

  const animate = (now) => {
    if (isPaused) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    const elapsed = (now - startClock) / 1000;
    prevTime = now;

    const skyInfo = sky.update(dt, elapsed, isRaining);
    if (skyInfo.phase !== lastPhase) {
      lastPhase = skyInfo.phase;
      onPhaseChange?.(skyInfo.phase);
    }

    // Animate waterfall flowing DOWNWARD (negative offset.y moves features from yTop -> yBot!),
    // plus shimmering mist veil, plunge splash ripples, river downstream flow, waterwheel, sailboat & windmill!
    waterfall.wfTex.offset.y = -((elapsed * 1.45) % 1);
    waterfall.veilTex.offset.y = -((elapsed * 2.15) % 1);
    const ripCycle = (elapsed * 0.75) % 1;
    waterfall.rippleRing.scale.setScalar(0.7 + ripCycle * 1.45);
    waterfall.rippleMat.opacity = (1 - ripCycle) * 0.68;
    waterfall.mistPuffs.forEach((mp) => {
      mp.mesh.position.y = mp.baseY + Math.sin(elapsed * 2.2 + mp.phase) * 0.9;
      mp.mesh.scale.setScalar(0.9 + Math.sin(elapsed * 1.8 + mp.phase) * 0.22);
    });

    valley.riverTex.offset.y = -((elapsed * 0.52) % 1);
    valley.waterwheelPivot.rotation.x = -elapsed * 1.15;
    valley.windmillBlades.rotation.z = -elapsed * 0.55;
    valley.boat.position.y = 0.42 + Math.sin(elapsed * 1.9) * 0.12;
    valley.boat.rotation.z = Math.sin(elapsed * 1.4) * 0.06;
    valley.villageGlowMat.emissiveIntensity = 0.25 + skyInfo.nightFactor * 1.75;

    // Animate Castle windows, rose glass & fluttering pennants
    castle.winGlowMat.emissiveIntensity = 0.35 + skyInfo.nightFactor * 1.55;
    castle.roseGlowMat.emissiveIntensity = 0.65 + skyInfo.nightFactor * 1.1;
    castle.flags.forEach((fl, idx) => {
      fl.rotation.y = Math.sin(elapsed * 4.5 + idx * 1.3) * 0.24;
    });

    // Animate Outer-Turn Torches (blaze dramatically brighter at dusk & night!)
    turnTorches.forEach((t, idx) => {
      t.flameOuter.scale.y = 0.86 + Math.sin(elapsed * 11 + idx * 1.9) * 0.18;
      t.glowMat.opacity = 0.1 + skyInfo.nightFactor * 0.34;
    });

    // Animate Ori Spirit Wisps drifting magically around the mountain!
    spiritWisps.forEach((w) => {
      w.angle += w.speed * dt;
      w.mesh.position.set(
        Math.sin(w.angle) * w.rad,
        w.baseY + Math.sin(elapsed * 1.6 + w.phase) * 1.4,
        Math.cos(w.angle) * w.rad
      );
      w.mat.opacity = (0.35 + skyInfo.nightFactor * 0.6) * (0.7 + Math.sin(elapsed * 3.2 + w.phase) * 0.3);
    });

    mysteryDoorAnims.forEach((md, idx) => {
      md.vortex.rotation.z = -elapsed * 2.5;
      md.crystal.position.y = 4.05 + Math.sin(elapsed * 3.0 + idx) * 0.26;
      md.crystal.rotation.y = elapsed * 2.1;
    });
    pinwheels.forEach((pw, idx) => {
      pw.rotation.z = -elapsed * (4.2 + idx);
    });
    campFire.scale.y = 0.88 + Math.sin(elapsed * 12) * 0.16;

    // Resolve MY own climber (stays locked to YOUR figure in My Climber view!)
    const focusPl =
      latestGame.players.find((p) => p.id === focusPlayerId) || latestGame.players[0];
    const focusMesh = focusPl ? pawnMap.get(focusPl.id) : null;

    // Smart cloud transparency: fade clouds right around YOUR climber or zoomed-in camera
    // so you can ALWAYS clearly see your figurine & tiles at cloud altitude!
    const inCloudView =
      (orbit.mode === 'follow' || orbit.mode === 'third_person') &&
      focusMesh &&
      focusMesh.position.y >= cloudMidY - 14 &&
      focusMesh.position.y <= cloudMidY + 14;
    const zoomFadeFactor = orbit.distance < 78 ? Math.max(0, Math.min(1, (78 - orbit.distance) / 36)) : 0;

    for (const cl of cloudClusters) {
      cl.angle += cl.speed * dt;
      cl.group.position.set(
        Math.sin(cl.angle) * cl.rad,
        cl.y + Math.sin(elapsed * 0.6 + cl.rad) * 0.35,
        Math.cos(cl.angle) * cl.rad
      );
      let targetOpacity = 0.84;
      if (focusMesh) {
        const distToPlayer = cl.group.position.distanceTo(focusMesh.position);
        const distToCam = cl.group.position.distanceTo(camera.position);
        if (distToPlayer < 22 || distToCam < 24 || (inCloudView && cl.group.position.z > 0)) {
          const proximity = Math.max(
            inCloudView && cl.group.position.z > 0 ? 0.85 * Math.max(0.55, zoomFadeFactor) : 0,
            distToPlayer < 22 ? 1 - distToPlayer / 22 : 0,
            distToCam < 24 ? 1 - distToCam / 24 : 0
          );
          targetOpacity = Math.max(0.11, 0.84 - proximity * 0.72);
        }
      }
      cl.mat.opacity += (targetOpacity - cl.mat.opacity) * Math.min(1, dt * 6);
      cl.mat.depthWrite = cl.mat.opacity > 0.55;
    }

    // Relax trapdoors & catapult throwing arms smoothly back to rest
    for (const piv of trapdoorPivots.values()) {
      piv.rotation.x *= Math.max(0, 1 - dt * 4.5);
    }
    for (const arm of catapultPivots.values()) {
      arm.rotation.x *= Math.max(0, 1 - dt * 3.8);
    }

    // Step 3D Alpine Rain streaks when raining
    rainLines.visible = isRaining;
    if (isRaining) {
      const arr = rainGeo.attributes.position.array;
      for (let r = 0; r < rainCount; r += 1) {
        const rs = rainSeeds[r];
        rs.y -= rs.speed * dt;
        if (rs.y < 0) rs.y = 145;
        arr[r * 6] = rs.x;
        arr[r * 6 + 1] = rs.y;
        arr[r * 6 + 2] = rs.z;
        arr[r * 6 + 3] = rs.x - 0.55;
        arr[r * 6 + 4] = rs.y - 3.4;
        arr[r * 6 + 5] = rs.z;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Step all climber animations (TRUE TILE-BY-TILE WALKING + TRAPDOOR / CATAPULT / PORTAL!)
    for (const [plId, anim] of activeAnims.entries()) {
      const mesh = pawnMap.get(plId);
      if (!mesh) continue;

      if (anim.kind === 'slide') {
        anim.elapsed += dt;
        const p = Math.min(1, anim.elapsed / anim.duration);
        mesh.position.lerpVectors(anim.startPos, anim.endPos, p);
        if (p >= 1) {
          mesh.position.copy(anim.endPos);
          activeAnims.delete(plId);
        }
        continue;
      }

      if (anim.kind === 'arc_jump') {
        anim.elapsed += dt;
        const p = Math.min(1, anim.elapsed / anim.duration);
        mesh.position.lerpVectors(anim.startPos, anim.endPos, p);
        mesh.position.y += Math.sin(p * Math.PI) * anim.arcHeight;
        mesh.rotation.y = p * Math.PI * 2;
        if (p >= 1) {
          mesh.position.copy(anim.endPos);
          mesh.rotation.set(0, 0, 0);
          activeAnims.delete(plId);
        }
        continue;
      }

      if (anim.kind === 'walk_chain') {
        if (anim.phase === 'walking') {
          if (!anim.stepSoundPlayed) {
            anim.stepSoundPlayed = true;
            mountainAudio.playHop(anim.stepTiles[anim.stepIdx] || 0);
          }
          anim.stepElapsed += dt;
          const p = Math.min(1, anim.stepElapsed / anim.stepDuration);
          mesh.position.lerpVectors(anim.stepStart, anim.stepEnd, p);
          mesh.position.y += Math.sin(p * Math.PI) * 1.45;

          if (p >= 1) {
            mesh.position.copy(anim.stepEnd);
            anim.stepIdx += 1;
            if (anim.stepIdx < anim.stepTiles.length) {
              anim.stepStart = anim.stepEnd.clone();
              const isLastNormal = anim.stepIdx === anim.stepTiles.length - 1 && !anim.afterAction;
              anim.stepEnd = isLastNormal
                ? anim.finalPos
                : tileSlotPos(anim.stepTiles[anim.stepIdx], 0, 1);
              anim.stepElapsed = 0;
              anim.stepSoundPlayed = false;
            } else if (anim.afterAction) {
              anim.phase = 'after';
              anim.afterStart = mesh.position.clone();
              anim.afterElapsed = 0;
              anim.afterSoundPlayed = false;
              if (anim.afterAction.kind === 'extra_steps') {
                anim.stepTiles = anim.afterAction.stepTiles;
                anim.stepIdx = 0;
                anim.stepStart = mesh.position.clone();
                anim.stepEnd =
                  anim.stepTiles.length > 0 ? tileSlotPos(anim.stepTiles[0], 0, 1) : anim.finalPos;
                anim.stepElapsed = 0;
                anim.stepSoundPlayed = false;
                anim.afterAction = null;
                anim.phase = anim.stepTiles.length > 0 ? 'walking' : 'done';
              }
            } else {
              mesh.position.copy(anim.finalPos);
              activeAnims.delete(plId);
            }
          }
        } else if (anim.phase === 'after' && anim.afterAction) {
          const aa = anim.afterAction;
          if (!anim.afterSoundPlayed) {
            anim.afterSoundPlayed = true;
            if (aa.kind === 'trapdoor') mountainAudio.playTrapdoorFall();
            else if (aa.kind === 'catapult') mountainAudio.playCatapult();
            else if (aa.kind === 'door_up' || aa.kind === 'door_down') {
              mountainAudio.playMineTunnel(aa.kind === 'door_up');
            }
          }

          anim.afterElapsed += dt;
          const p = Math.min(1, anim.afterElapsed / aa.duration);

          if (aa.kind === 'trapdoor') {
            const piv = trapdoorPivots.get(aa.trapTile);
            if (piv) piv.rotation.x = Math.sin(Math.min(1, p * 1.45) * Math.PI) * 1.55;
            mesh.position.lerpVectors(anim.afterStart, aa.endPos, p * p);
            mesh.position.z += Math.sin(p * Math.PI) * 5.2;
            mesh.rotation.x = p * Math.PI * 4;
          } else if (aa.kind === 'catapult') {
            const arm = catapultPivots.get(aa.catTile);
            if (arm) arm.rotation.x = -Math.sin(Math.min(1, p * 2.2) * Math.PI) * 1.45;
            mesh.position.lerpVectors(anim.afterStart, aa.endPos, p);
            mesh.position.y += Math.sin(p * Math.PI) * 14.5;
            mesh.position.z += Math.sin(p * Math.PI) * 7.5;
            mesh.rotation.x = -p * Math.PI * 2;
          } else if (aa.kind === 'door_up' || aa.kind === 'door_down') {
            if (p < 0.44) {
              const suck = p / 0.44;
              mesh.position.copy(anim.afterStart);
              mesh.position.z -= suck * 1.3;
              mesh.rotation.y = suck * Math.PI * 5;
              mesh.scale.setScalar(Math.max(0.05, 1 - suck));
            } else if (p < 0.62) {
              mesh.scale.setScalar(0.05);
              mesh.position.copy(aa.endPos);
              mesh.position.z -= 1.2;
            } else {
              const pop = (p - 0.62) / 0.38;
              mesh.position.copy(aa.endPos);
              mesh.position.z -= (1 - pop) * 1.2;
              mesh.position.y += Math.sin(pop * Math.PI) * 2.3;
              mesh.rotation.y = (1 - pop) * Math.PI * 3;
              mesh.scale.setScalar(Math.min(1, easeOutBack(pop)));
            }
          }

          if (p >= 1) {
            mesh.position.copy(anim.finalPos);
            mesh.rotation.set(0, 0, 0);
            mesh.scale.setScalar(1);
            activeAnims.delete(plId);
          }
        } else {
          mesh.position.copy(anim.finalPos);
          mesh.rotation.set(0, 0, 0);
          mesh.scale.setScalar(1);
          activeAnims.delete(plId);
        }
      }
    }

    for (const [plId, mesh] of pawnMap.entries()) {
      if (activeAnims.has(plId)) continue;
      mesh.userData.doubleAura.rotation.y = elapsed * 2.5;
    }

    // Notify React whenever movement/hazard animations start or finish so turns stay locked!
    const nowAnimating = activeAnims.size > 0;
    if (nowAnimating !== wasAnimating) {
      wasAnimating = nowAnimating;
      onAnimatingChange?.(nowAnimating);
    }

    // Continuous Arrow-Key 360° look-around (Left/Right spin unbounded, Up/Down look up & down!)
    const yawSpeed = 1.9 * dt;
    const pitchSpeed = 1.35 * dt;
    if (orbit.mode === 'third_person') {
      if (pressedKeys.has('ArrowLeft')) orbit.yaw -= yawSpeed;
      if (pressedKeys.has('ArrowRight')) orbit.yaw += yawSpeed;
      if (pressedKeys.has('ArrowUp')) orbit.pitch = Math.min(0.88, orbit.pitch + pitchSpeed);
      if (pressedKeys.has('ArrowDown')) orbit.pitch = Math.max(-0.82, orbit.pitch - pitchSpeed);
    } else {
      if (pressedKeys.has('ArrowLeft')) orbit.yaw -= yawSpeed;
      if (pressedKeys.has('ArrowRight')) orbit.yaw += yawSpeed;
      if (pressedKeys.has('ArrowUp')) orbit.pitch = Math.max(-0.48, orbit.pitch - pitchSpeed);
      if (pressedKeys.has('ArrowDown')) orbit.pitch = Math.min(1.05, orbit.pitch + pitchSpeed);
    }

    // Camera framing: 3rd Person POV right behind YOUR climber, or Orbit views!
    if (orbit.mode === 'third_person' && focusMesh) {
      const anchorX = focusMesh.position.x;
      const anchorY = focusMesh.position.y + 2.6;
      const anchorZ = focusMesh.position.z;
      const cosP = Math.cos(orbit.pitch);
      const fwdX = Math.sin(orbit.yaw) * cosP;
      const fwdY = Math.sin(orbit.pitch);
      const fwdZ = -Math.cos(orbit.yaw) * cosP;

      desiredPos.set(
        anchorX - fwdX * orbit.distance,
        Math.max(1.8, anchorY - fwdY * orbit.distance + 0.85),
        anchorZ - fwdZ * orbit.distance
      );
      desiredLook.set(
        anchorX + fwdX * 22,
        anchorY + fwdY * 22,
        anchorZ + fwdZ * 22
      );
    } else {
      let lookX = 0;
      let lookY = 58;
      let lookZ = 10;
      if (orbit.mode === 'summit') {
        lookX = 0;
        lookY = summitTile.y + 4.0;
        lookZ = summitTile.z - 3.0;
      } else if (orbit.mode === 'follow' && focusMesh) {
        lookX = focusMesh.position.x;
        lookY = focusMesh.position.y + 2.2;
        lookZ = focusMesh.position.z;
      }

      const skyLift = orbit.pitch < 0.08 ? (0.08 - orbit.pitch) * 68 : 0;
      const effPitch = Math.max(0.03, orbit.pitch);
      const horiz = Math.cos(effPitch) * orbit.distance;

      desiredPos.set(
        lookX + Math.sin(orbit.yaw) * horiz,
        Math.max(4.5, lookY + Math.sin(effPitch) * orbit.distance),
        lookZ + Math.cos(orbit.yaw) * horiz
      );
      desiredLook.set(lookX, lookY + skyLift, lookZ);
    }

    const camLerp = orbit.mode === 'third_person' ? Math.min(1, dt * 7.5) : Math.min(1, dt * 4.5);
    camSmoothPos.lerp(desiredPos, camLerp);
    camSmoothLook.lerp(desiredLook, camLerp);
    camera.position.copy(camSmoothPos);
    camera.lookAt(camSmoothLook);

    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(animate);

  return {
    updateGame(nextGame, nextFocusId) {
      const reset = nextGame.seq < latestGame.seq;
      if (nextFocusId) focusPlayerId = nextFocusId;
      latestGame = nextGame;
      syncPawns(nextGame, reset || isPaused);
      const nowBusy = !isPaused && activeAnims.size > 0;
      if (nowBusy !== wasAnimating) {
        wasAnimating = nowBusy;
        onAnimatingChange?.(nowBusy);
      }
    },
    setPaused(paused) {
      const next = Boolean(paused);
      if (next === isPaused) return;
      isPaused = next;
      if (isPaused) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        activeAnims.clear();
        syncPawns(latestGame, true);
        if (wasAnimating) {
          wasAnimating = false;
          onAnimatingChange?.(false);
        }
      } else {
        // Instantly sync to latest positions & resize cleanly when returning from 2D!
        const w = Math.max(container.clientWidth, 320);
        const h = Math.max(container.clientHeight, 320);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(getTargetDpr());
        renderer.setSize(w, h);
        syncPawns(latestGame, true);
        prevTime = performance.now();
        if (!rafId) rafId = requestAnimationFrame(animate);
      }
    },
    setFocusPlayerId(id) {
      if (id) focusPlayerId = id;
    },
    setCameraPreset,
    setTimeMode(mode) {
      sky.setTimeMode(mode);
    },
    setRaining(flag) {
      isRaining = Boolean(flag);
    },
    dispose() {
      isPaused = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (wasAnimating) {
        wasAnimating = false;
        onAnimatingChange?.(false);
      }
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.dispose();
    },
  };
}
