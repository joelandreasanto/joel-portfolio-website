/* ============================================================================
   FORMULA FRENZY — 3D REAL RACETRACK CROSS-SECTION (ZERO BOWTIES / CLIPPING)
   Mathematically audited continuous geometry:
   - Level road (bank = 0) with scenic inclines, declines & high overpass bridge
   - Tight, realistic motorsport cross-section:
     Asphalt (0..5.2u) -> Red/White Kerb (5.2..6.1u) -> Striped Green Verge
     (6.1..9.5u; tile icons sit centered at 7.8u!) -> Smooth Forward-Guarded
     TecPro Barricade Wall (9.8u) -> Perimeter Grandstands & Full Pit Complex
   ============================================================================ */

import * as THREE from 'three';
import { BOARD_SIZE } from '../config/rules.js';
import {
  PIT_LANE_SAMPLES,
  minDistanceToPitPrecinct,
  minDistanceToTrack,
  sampleTrack,
} from '../engine/trackSpline.js';
import { getTerrainHeight } from './terrain.js';

export const TRACK_HALF_WIDTH = 5.2;
const KERB_WIDTH = 0.9;
const VERGE_OUTER = 9.5;
const BARRIER_OFFSET = 9.8;

export function getTrackFrame(s) {
  const p = sampleTrack(s);
  return {
    ...p,
    rx: p.nx,
    ry: 0,
    rz: p.nz,
    ux: 0,
    uy: 1,
    uz: 0,
  };
}

function buildTrackRibbon(samplesCount, leftOffset, rightOffset, yBias = 0) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= samplesCount; i += 1) {
    const s = i / samplesCount;
    const f = getTrackFrame(s);

    positions.push(
      f.x + f.rx * leftOffset,
      f.y + yBias,
      f.z + f.rz * leftOffset,
      f.x + f.rx * rightOffset,
      f.y + yBias,
      f.z + f.rz * rightOffset
    );
    uvs.push(0, s * BOARD_SIZE, 1, s * BOARD_SIZE);

    if (i < samplesCount) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Clean, clearance-filtered & forward-guarded manicured green verge strip.
 */
function buildClearVergeRibbon(samplesCount, sideSign) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const pts = [];

  const innerOff = sideSign * (TRACK_HALF_WIDTH + KERB_WIDTH);
  const outerOff = sideSign * VERGE_OUTER;
  const aOff = Math.min(innerOff, outerOff);
  const bOff = Math.max(innerOff, outerOff);

  for (let i = 0; i <= samplesCount; i += 1) {
    const s = i / samplesCount;
    const f = getTrackFrame(s);
    const ax = f.x + f.nx * aOff;
    const az = f.z + f.nz * aOff;
    const bx = f.x + f.nx * bOff;
    const bz = f.z + f.nz * bOff;

    const ay = f.y - 0.02;
    const by = Math.min(f.y - 0.04, getTerrainHeight(bx, bz) + 0.12);

    positions.push(ax, ay, az, bx, by, bz);
    uvs.push(0, s * BOARD_SIZE * 2, 1, s * BOARD_SIZE * 2);

    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    const ok =
      !f.isBridgeOver &&
      !f.isBridgeUnder &&
      !(f.isMainStraight && mz < f.z) &&
      minDistanceToPitPrecinct(mx, mz) > 3.6 &&
      minDistanceToTrack(mx, mz, f.s, 0.042) > 7.6;

    pts.push({ x: bx, z: bz, tx: f.tx, tz: f.tz, ok });
  }

  for (let i = 0; i < samplesCount; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    if (!a.ok || !b.ok) continue;
    // Prevent any tight-corner foldback!
    if ((b.x - a.x) * a.tx + (b.z - a.z) * a.tz <= 0.12) continue;
    const base = i * 2;
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Continuous grounded TecPro barrier wall with strict clearance & zero-bowtie monotonicity guard!
 */
function buildContinuousBarrierWall(samplesCount, sideSign) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const pts = [];

  const innerR = BARRIER_OFFSET - 0.3;
  const outerR = BARRIER_OFFSET + 0.3;
  const wallH = 1.02;

  for (let i = 0; i <= samplesCount; i += 1) {
    const s = i / samplesCount;
    const f = getTrackFrame(s);
    const ix = f.x + f.nx * sideSign * innerR;
    const iz = f.z + f.nz * sideSign * innerR;
    const ox = f.x + f.nx * sideSign * outerR;
    const oz = f.z + f.nz * sideSign * outerR;

    const mx = (ix + ox) * 0.5;
    const mz = (iz + oz) * 0.5;
    const baseY = Math.min(f.y, getTerrainHeight(mx, mz) + 0.12);
    const botY = baseY - 0.65;
    const topY = baseY + wallH;

    positions.push(
      ix, botY, iz,
      ix, topY, iz,
      ox, topY, oz,
      ox, botY, oz
    );
    const vCoord = s * 150;
    uvs.push(0, vCoord, 0.35, vCoord, 0.65, vCoord, 1, vCoord);

    const ok =
      !f.isBridgeOver &&
      !f.isBridgeUnder &&
      !(f.isMainStraight && mz < f.z) &&
      minDistanceToPitPrecinct(mx, mz) > 4.4 &&
      minDistanceToTrack(mx, mz, f.s, 0.045) > 9.4;

    pts.push({ x: mx, z: mz, tx: f.tx, tz: f.tz, ok });
  }

  const segValid = [];
  for (let i = 0; i < samplesCount; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const forward = (b.x - a.x) * a.tx + (b.z - a.z) * a.tz > 0.18;
    const good = a.ok && b.ok && forward;
    segValid.push(good);
    if (!good) continue;

    const ia = i * 4;
    const ib = (i + 1) * 4;
    for (let face = 0; face < 3; face += 1) {
      const a0 = ia + face;
      const a1 = ia + face + 1;
      const b0 = ib + face;
      const b1 = ib + face + 1;
      if (sideSign > 0) indices.push(a0, a1, b0, a1, b1, b0);
      else indices.push(a0, b0, a1, a1, b0, b1);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return { geom, segValid };
}

function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#20252e';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3600; i += 1) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = 'rgba(241,245,249,0.82)';
  ctx.fillRect(8, 0, 6, 256);
  ctx.fillRect(242, 0, 6, 256);

  ctx.fillStyle = 'rgba(226,232,240,0.22)';
  ctx.fillRect(14, 0, 228, 4);

  ctx.fillStyle = 'rgba(8,10,14,0.28)';
  ctx.fillRect(62, 0, 32, 256);
  ctx.fillRect(162, 0, 32, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createKerbTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 64, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVergeGrassTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#296032';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#32703c';
  ctx.fillRect(0, 128, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBarrierTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 64, 152);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 152, 64, 104);
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.fillRect(0, 0, 64, 4);
  ctx.fillRect(0, 152, 64, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSectionOverlay(tileIndex, sideSign, offsetIn, offsetOut, yBias = 0.08) {
  const steps = 6;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= steps; i += 1) {
    const s = (tileIndex + i / steps) / BOARD_SIZE;
    const f = getTrackFrame(s);
    const a = sideSign * offsetIn;
    const b = sideSign * offsetOut;
    const left = Math.min(a, b);
    const right = Math.max(a, b);

    positions.push(
      f.x + f.rx * left,
      f.y + yBias,
      f.z + f.rz * left,
      f.x + f.rx * right,
      f.y + yBias,
      f.z + f.rz * right
    );
    if (i < steps) {
      const idx = i * 2;
      indices.push(idx, idx + 1, idx + 2, idx + 1, idx + 3, idx + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export function buildTrackSystem(board) {
  const group = new THREE.Group();
  group.name = 'CircuitTrackSystem';

  const lightAnchors = {
    floodlights: [],
    beacons: [],
    pitRunway: [],
    windows: [],
    gantryLights: [],
  };

  // 1. Main Asphalt + Concrete Roadbed
  const asphaltTex = createAsphaltTexture();
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.78,
    metalness: 0.08,
  });
  const roadMesh = new THREE.Mesh(
    buildTrackRibbon(440, -TRACK_HALF_WIDTH, TRACK_HALF_WIDTH, 0.06),
    asphaltMat
  );
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  const bedMat = new THREE.MeshStandardMaterial({ color: '#39414f', roughness: 0.88, metalness: 0.06 });
  const bedMesh = new THREE.Mesh(
    buildTrackRibbon(440, -(TRACK_HALF_WIDTH + KERB_WIDTH + 0.45), TRACK_HALF_WIDTH + KERB_WIDTH + 0.45, -0.5),
    bedMat
  );
  group.add(bedMesh);

  // 2. Painted Red & White Apex Kerbs
  const kerbTex = createKerbTexture();
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.72 });
  const leftKerb = new THREE.Mesh(
    buildTrackRibbon(440, -(TRACK_HALF_WIDTH + KERB_WIDTH), -TRACK_HALF_WIDTH, 0.08),
    kerbMat
  );
  const rightKerb = new THREE.Mesh(
    buildTrackRibbon(440, TRACK_HALF_WIDTH, TRACK_HALF_WIDTH + KERB_WIDTH, 0.08),
    kerbMat
  );
  leftKerb.receiveShadow = true;
  rightKerb.receiveShadow = true;
  group.add(leftKerb, rightKerb);

  // 3. Clearance-Filtered Striped Green Verge Strips on BOTH sides
  const vergeTex = createVergeGrassTexture();
  const vergeMat = new THREE.MeshStandardMaterial({ map: vergeTex, roughness: 0.9, metalness: 0.02 });
  const leftVerge = new THREE.Mesh(buildClearVergeRibbon(380, -1), vergeMat);
  const rightVerge = new THREE.Mesh(buildClearVergeRibbon(380, 1), vergeMat);
  leftVerge.receiveShadow = true;
  rightVerge.receiveShadow = true;
  group.add(leftVerge, rightVerge);

  // 4. Zero-Bowtie Continuous TecPro Barricades + Bridge Piers + Floodlight Masts
  buildBarricadesAndBridge(group, lightAnchors);

  // 5. Tidy Authentic Pit Complex + Main Grandstand + Corner Stands
  buildPitAndGrandstandVenue(group, lightAnchors);

  // 6. Start / Finish 5-Light Gantry
  buildStartGantry(group, lightAnchors);

  // 7. Per-Section Tier Ribbons, Toggleable Ownership Glow, Hitboxes & Dynamic Upgrades
  const hitMeshes = [];
  const ownerStrips = {};
  const ownerGlowMeshes = {};
  const upgradeGroups = {};
  const upgradeFloodLamps = [];
  let ownershipGlowEnabled = true;

  for (const tile of board) {
    const tierStrip = new THREE.Mesh(
      buildSectionOverlay(tile.index, tile.geo.outSign, TRACK_HALF_WIDTH + 0.05, TRACK_HALF_WIDTH + 0.52, 0.11),
      new THREE.MeshStandardMaterial({ color: tile.color, roughness: 0.5, metalness: 0.12 })
    );
    group.add(tierStrip);

    const ownerMat = new THREE.MeshStandardMaterial({
      color: '#5eead4',
      emissive: '#000000',
      roughness: 0.35,
      visible: false,
    });
    const ownerMesh = new THREE.Mesh(
      buildSectionOverlay(tile.index, -tile.geo.outSign, TRACK_HALF_WIDTH - 0.65, TRACK_HALF_WIDTH - 0.05, 0.12),
      ownerMat
    );
    group.add(ownerMesh);
    ownerStrips[tile.index] = ownerMat;

    const glowMat = new THREE.MeshBasicMaterial({
      color: '#5eead4',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      visible: false,
    });
    const glowMesh = new THREE.Mesh(
      buildSectionOverlay(tile.index, 1, -(TRACK_HALF_WIDTH - 0.15), TRACK_HALF_WIDTH - 0.15, 0.13),
      glowMat
    );
    group.add(glowMesh);
    ownerGlowMeshes[tile.index] = { mat: glowMat, owned: false, mortgaged: false };

    const hitMesh = new THREE.Mesh(
      buildSectionOverlay(tile.index, 1, -TRACK_HALF_WIDTH, TRACK_HALF_WIDTH, 0.18),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.userData = { tileIndex: tile.index };
    group.add(hitMesh);
    hitMeshes.push(hitMesh);

    const upGroup = new THREE.Group();
    group.add(upGroup);
    upgradeGroups[tile.index] = { group: upGroup, builtLevel: 0, tile };
  }

  function applyGlowVisibility() {
    for (const slot of Object.values(ownerGlowMeshes)) {
      slot.mat.visible = ownershipGlowEnabled && slot.owned;
      slot.mat.opacity = slot.mortgaged ? 0.1 : 0.24;
    }
  }

  function setOwnershipGlow(enabled) {
    ownershipGlowEnabled = Boolean(enabled);
    applyGlowVisibility();
  }

  function updateOwnershipAndUpgrades(ownership, playersById) {
    for (const tile of board) {
      const own = ownership[tile.index];
      const mat = ownerStrips[tile.index];
      const glow = ownerGlowMeshes[tile.index];

      if (own && own.ownerId && playersById[own.ownerId]) {
        const hex = playersById[own.ownerId].colorHex;
        mat.color.set(hex);
        mat.emissive.set(hex);
        mat.emissiveIntensity = own.mortgaged ? 0.08 : 0.35;
        mat.visible = true;

        glow.mat.color.set(hex);
        glow.owned = true;
        glow.mortgaged = Boolean(own.mortgaged);
      } else {
        mat.visible = false;
        glow.owned = false;
        glow.mortgaged = false;
      }

      const slot = upgradeGroups[tile.index];
      const targetLevel = own?.level || 0;
      if (slot && slot.builtLevel !== targetLevel) {
        while (slot.group.children.length > 0) {
          slot.group.remove(slot.group.children[0]);
        }
        slot.builtLevel = targetLevel;
        if (targetLevel > 0) {
          slot.group.add(buildCircuitUpgradeModels(tile, targetLevel, upgradeFloodLamps));
        }
      }
    }
    applyGlowVisibility();
  }

  function setWetness(wetAmount) {
    asphaltMat.roughness = 0.78 - wetAmount * 0.58;
    asphaltMat.metalness = 0.08 + wetAmount * 0.32;
  }

  function setNightGlow(nightAmount) {
    for (const bulb of lightAnchors.gantryLights) {
      bulb.emissiveIntensity = 0.45 + nightAmount * 1.8;
    }
    for (const win of lightAnchors.windows) {
      win.emissiveIntensity = 0.1 + nightAmount * 1.45;
    }
    for (const lamp of upgradeFloodLamps) {
      lamp.material.emissiveIntensity = 0.15 + nightAmount * 2.2;
    }
  }

  return {
    group,
    hitMeshes,
    lightAnchors,
    updateOwnershipAndUpgrades,
    setOwnershipGlow,
    setWetness,
    setNightGlow,
  };
}

function buildBarricadesAndBridge(group, lightAnchors) {
  const barGroup = new THREE.Group();
  const barrierTex = createBarrierTexture();
  const barrierMat = new THREE.MeshStandardMaterial({ map: barrierTex, roughness: 0.55, metalness: 0.08 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.84 });
  const fencePostMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.4 });
  const mastMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.35 });

  const SAMPLES = 380;
  const postMatrices = [];
  const dummy = new THREE.Object3D();

  for (const side of [-1, 1]) {
    const { geom, segValid } = buildContinuousBarrierWall(SAMPLES, side);
    const mesh = new THREE.Mesh(geom, barrierMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    barGroup.add(mesh);

    for (let i = 0; i < SAMPLES; i += 5) {
      if (!segValid[i]) continue;
      const f = getTrackFrame(i / SAMPLES);
      const px = f.x + f.nx * side * (BARRIER_OFFSET + 0.4);
      const pz = f.z + f.nz * side * (BARRIER_OFFSET + 0.4);
      const py = Math.min(f.y, getTerrainHeight(px, pz) + 0.12);
      dummy.position.set(px, py + 1.5, pz);
      dummy.rotation.set(0, f.heading, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postMatrices.push(dummy.matrix.clone());
    }
  }

  if (postMatrices.length) {
    const postGeo = new THREE.CylinderGeometry(0.06, 0.08, 3.2, 5);
    const inst = new THREE.InstancedMesh(postGeo, fencePostMat, postMatrices.length);
    postMatrices.forEach((m, idx) => inst.setMatrixAt(idx, m));
    barGroup.add(inst);
  }

  // Overpass Bridge Parapets & Piers + Clearance-Checked Floodlight Masts
  for (let i = 0; i < 240; i += 1) {
    const s = i / 240;
    const f = getTrackFrame(s);

    if (f.isBridgeOver) {
      for (const side of [-1, 1]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.25, 4.9), concreteMat);
        wall.position.set(
          f.x + f.rx * side * (TRACK_HALF_WIDTH + KERB_WIDTH + 0.3),
          f.y + 0.56,
          f.z + f.rz * side * (TRACK_HALF_WIDTH + KERB_WIDTH + 0.3)
        );
        wall.rotation.y = f.heading;
        wall.castShadow = true;
        barGroup.add(wall);
      }
      if (i % 6 === 0 && Math.hypot(f.x + 4, f.z + 18) > 12.5) {
        const gY = getTerrainHeight(f.x, f.z);
        const pierH = Math.max(1.2, f.y - gY - 0.3);
        for (const side of [-1, 1]) {
          const px = f.x + f.rx * side * 4.2;
          const pz = f.z + f.rz * side * 4.2;
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.92, pierH, 8), concreteMat);
          pier.position.set(px, gY + pierH * 0.5, pz);
          pier.castShadow = true;
          pier.receiveShadow = true;
          barGroup.add(pier);
        }
      }
      continue;
    }

    if (i % 10 === 0 && !f.isBridgeUnder && !f.isMainStraight) {
      const side = f.x >= 0 ? 1 : -1;
      const mx = f.x + f.nx * side * (BARRIER_OFFSET + 3.2);
      const mz = f.z + f.nz * side * (BARRIER_OFFSET + 3.2);
      if (minDistanceToTrack(mx, mz, f.s, 0.05) < 13.5 || minDistanceToPitPrecinct(mx, mz) < 8) continue;

      const my = getTerrainHeight(mx, mz);
      const mast = new THREE.Group();
      mast.position.set(mx, my, mz);
      mast.rotation.y = Math.atan2(f.x - mx, f.z - mz);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 13.5, 6), mastMat);
      pole.position.y = 6.75;
      pole.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.8), mastMat);
      arm.position.set(0, 13.6, 0.65);

      const headMat = new THREE.MeshStandardMaterial({
        color: '#fef9c3',
        emissive: '#fef08a',
        emissiveIntensity: 0.15,
      });
      const head = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.35), headMat);
      head.position.set(0, 13.3, 1.0);
      mast.add(pole, arm, head);
      barGroup.add(mast);

      lightAnchors.floodlights.push({
        pos: new THREE.Vector3(mx, my + 13.3, mz),
        target: new THREE.Vector3(f.x, f.y + 0.5, f.z),
        headMat,
      });
    }
  }

  group.add(barGroup);
}

/**
 * Tidy Grand Prix Pit Complex on the North side of South Main Straight (z = 72):
 * - Main Straight asphalt: z = 66.8..77.2
 * - Concrete Pit Wall & Team Stands: z = 65.8
 * - Parallel Pit Lane: z = 59.4..63.8
 * - Modern 10-Bay Pit Garage & Control Tower: z = 50.5..57.7
 * - Covered Main Grandstand: South side at z = 91.5
 */
function buildPitAndGrandstandVenue(group, lightAnchors) {
  const venue = new THREE.Group();
  const tarmac = new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: 0.8 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.45 });
  const brightWhite = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.45 });
  const redTrim = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#fbbf24',
    emissiveIntensity: 0.15,
    roughness: 0.2,
    metalness: 0.55,
  });
  lightAnchors.windows.push(glassMat);

  for (let i = 0; i < PIT_LANE_SAMPLES.length - 1; i += 1) {
    const a = PIT_LANE_SAMPLES[i];
    const b = PIT_LANE_SAMPLES[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, len + 0.45), tarmac);
    seg.position.set((a.x + b.x) / 2, 0.04, (a.z + b.z) / 2);
    seg.rotation.y = Math.atan2(dx, dz);
    seg.receiveShadow = true;
    venue.add(seg);

    if (i % 2 === 0) {
      lightAnchors.pitRunway.push({
        pos: new THREE.Vector3((a.x + b.x) / 2, 0.42, (a.z + b.z) / 2),
        order: i,
      });
    }
  }

  // Pit Wall + 4 Team Timing Stands (z = 65.8)
  const pitWall = new THREE.Mesh(new THREE.BoxGeometry(72, 1.15, 0.55), brightWhite);
  pitWall.position.set(2, 0.58, 65.8);
  pitWall.castShadow = true;
  venue.add(pitWall);

  for (const sx of [-20, -6, 8, 22]) {
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 1.6), darkMetal);
    canopy.position.set(sx, 1.2, 64.9);
    canopy.castShadow = true;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.6, 0.12), glassMat);
    screen.position.set(sx, 1.55, 65.72);
    venue.add(canopy, screen);
  }

  // 10-Bay Pit Garage Complex (z = 54.0)
  const garageLen = 68;
  const garageBody = new THREE.Mesh(new THREE.BoxGeometry(garageLen, 4.6, 7.2), darkMetal);
  garageBody.position.set(2, 2.3, 54.0);
  garageBody.castShadow = true;
  garageBody.receiveShadow = true;
  venue.add(garageBody);

  const paddockUpper = new THREE.Mesh(new THREE.BoxGeometry(garageLen - 4, 2.8, 5.8), glassMat);
  paddockUpper.position.set(2, 6.0, 53.8);
  paddockUpper.castShadow = true;
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(garageLen + 3, 0.55, 9.6), brightWhite);
  roofSlab.position.set(2, 7.65, 54.5);
  roofSlab.castShadow = true;
  const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(garageLen + 3.1, 0.28, 9.7), redTrim);
  roofStripe.position.set(2, 7.98, 54.5);
  venue.add(paddockUpper, roofSlab, roofStripe);

  const bayMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });
  lightAnchors.windows.push(bayMat);
  for (let b = 0; b < 10; b += 1) {
    const bx = -25 + b * 6.0;
    const bay = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.9, 0.2), bayMat);
    bay.position.set(bx, 1.5, 57.65);
    venue.add(bay);
  }

  // Race Control Glass Tower
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(5.5, 13.5, 5.5), darkMetal);
  towerBase.position.set(-36, 6.75, 54.4);
  towerBase.castShadow = true;
  const controlRoom = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.2, 6.8), glassMat);
  controlRoom.position.set(-34.8, 12.2, 55.4);
  controlRoom.castShadow = true;
  const towerCap = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.5, 7.4), brightWhite);
  towerCap.position.set(-34.8, 14.0, 55.4);
  venue.add(towerBase, controlRoom, towerCap);
  lightAnchors.beacons.push({ pos: new THREE.Vector3(-34.8, 15.2, 55.4), color: 0xef4444, blink: true });

  // Covered Main Grandstand (South of Start/Finish, cleanly outside south barrier)
  venue.add(buildVenueGrandstand({ x: 2, z: 91.5, rotY: Math.PI, length: 74, accent: '#e11d48', glassMat }));

  // Perimeter Corner Grandstands
  venue.add(buildVenueGrandstand({ x: 144, z: 68, rotY: -Math.PI * 0.78, length: 34, accent: '#2dd4bf', glassMat }));
  venue.add(buildVenueGrandstand({ x: 158, z: -42, rotY: -Math.PI * 0.48, length: 36, accent: '#f59e0b', glassMat }));
  venue.add(buildVenueGrandstand({ x: -108, z: -102, rotY: 0.14, length: 32, accent: '#6366f1', glassMat }));
  venue.add(buildVenueGrandstand({ x: -162, z: -40, rotY: Math.PI * 0.52, length: 30, accent: '#ec4899', glassMat }));

  group.add(venue);
}

function buildVenueGrandstand({ x, z, rotY, length, accent, glassMat }) {
  const g = new THREE.Group();
  const y = getTerrainHeight(x, z);
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const concrete = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65 });
  const seatColor = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.55 });
  const darkBack = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 });

  for (let row = 0; row < 5; row += 1) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(length, 0.9, 1.35), row % 2 === 0 ? concrete : seatColor);
    step.position.set(0, 0.45 + row * 0.9, -row * 1.15);
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(length, 6.4, 0.8), darkBack);
  backWall.position.set(0, 3.2, -5.8);
  backWall.castShadow = true;
  const skybox = new THREE.Mesh(new THREE.BoxGeometry(length * 0.72, 1.6, 1.4), glassMat);
  skybox.position.set(0, 5.6, -5.2);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 2, 0.45, 7.8), canopyMat);
  roof.position.set(0, 7.6, -2.5);
  roof.rotation.x = 0.12;
  roof.castShadow = true;

  g.add(backWall, skybox, roof);
  return g;
}

function buildStartGantry(group, lightAnchors) {
  const gantry = new THREE.Group();
  const f = getTrackFrame(0.5 / BOARD_SIZE);
  gantry.position.set(f.x, f.y, f.z);
  gantry.rotation.y = f.heading;

  const pylonMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.6 });
  const spanMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#5eead4', emissive: '#2dd4bf', emissiveIntensity: 0.4 });
  const spanW = TRACK_HALF_WIDTH * 2 + 4.2;

  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 8.2, 1.1), pylonMat);
    pylon.position.set(side * (spanW * 0.5), 4.1, 0);
    pylon.castShadow = true;
    gantry.add(pylon);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(spanW + 1.2, 1.65, 1.4), spanMat);
  beam.position.set(0, 7.7, 0);
  beam.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(spanW + 1.25, 0.22, 1.45), accentMat);
  trim.position.set(0, 8.55, 0);
  gantry.add(beam, trim);

  for (let i = -2; i <= 2; i += 1) {
    const podMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.45), podMat);
    pod.position.set(i * 1.6, 6.75, 0.55);
    gantry.add(pod);
    lightAnchors.gantryLights.push(podMat);
  }

  const checkerC = document.createElement('canvas');
  checkerC.width = 128;
  checkerC.height = 32;
  const ctx = checkerC.getContext('2d');
  for (let x = 0; x < 16; x += 1) {
    for (let y = 0; y < 4; y += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(x * 8, y * 8, 8, 8);
    }
  }
  const checkerTex = new THREE.CanvasTexture(checkerC);
  const checkerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(TRACK_HALF_WIDTH * 1.92, 1.9),
    new THREE.MeshBasicMaterial({ map: checkerTex })
  );
  checkerMesh.rotation.x = -Math.PI / 2;
  checkerMesh.position.y = 0.16;
  gantry.add(checkerMesh);

  lightAnchors.beacons.push({ pos: new THREE.Vector3(f.x, f.y + 9.4, f.z), color: 0xef4444, blink: true });
  group.add(gantry);
}

function buildCircuitUpgradeModels(tile, level, upgradeFloodLamps) {
  const g = new THREE.Group();
  const { mid, outSign } = tile.geo;
  const offset = BARRIER_OFFSET + 4.4;
  const x = mid.x + mid.nx * outSign * offset;
  const z = mid.z + mid.nz * outSign * offset;
  const y = getTerrainHeight(x, z);

  g.position.set(x, y, z);
  g.rotation.y = mid.heading + (outSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);

  const standMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 });
  const roofMat = new THREE.MeshStandardMaterial({ color: tile.color, roughness: 0.48 });

  for (let step = 0; step < 3; step += 1) {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.65, 1.05), standMat);
    tier.position.set(0, 0.35 + step * 0.65, -step * 0.78);
    tier.castShadow = true;
    g.add(tier);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 3.0), roofMat);
  canopy.position.set(0, 3.3, -0.85);
  canopy.rotation.x = 0.12;
  canopy.castShadow = true;
  g.add(canopy);

  if (level >= 2) {
    const vip = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.55, 1.8),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#fbbf24',
        emissiveIntensity: 0.2,
        roughness: 0.2,
        metalness: 0.6,
      })
    );
    vip.position.set(0, 4.2, -1.4);
    vip.castShadow = true;
    g.add(vip);
  }

  if (level >= 3) {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.65, roughness: 0.35 });
    for (const side of [-3.0, 3.0]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 6.8, 6), poleMat);
      pole.position.set(side, 3.4, -2.0);
      g.add(pole);

      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.45, 0.4),
        new THREE.MeshStandardMaterial({
          color: '#fef9c3',
          emissive: '#fef08a',
          emissiveIntensity: 0.35,
        })
      );
      lamp.position.set(side, 6.85, -1.75);
      g.add(lamp);
      upgradeFloodLamps.push(lamp);
    }
  }

  if (level >= 4) {
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.2, 8, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.78, roughness: 0.22 })
    );
    crown.position.set(0, 3.9, -0.7);
    g.add(crown);
  }

  return g;
}
