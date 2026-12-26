/* ============================================================================
   ZEN 3D PARK — LUSH JAPANESE/CHINESE VEGETATION & DRIFTING SAKURA PETALS
   - STRICT zero trees or bushes on any path, plaza, forecourt, pond, or building
   - 5 rich realistic species:
     1. Flowering Sakura (Cherry Blossom)
     2. Japanese Red Maple (Momiji) glowing crimson/gold in golden hour
     3. Cloud-pruned Japanese Black Pine (Niwaki)
     4. Segmented Jade Bamboo Groves
     5. Lush Outer Park Woodland Broadleafs & Conifers framing the horizon
   - Clipped Karikomi Zen shrubs with soft azalea blossoms + drifting petals
   ============================================================================ */

import * as THREE from 'three';
import {
  PLAZA_RADIUS,
  KOI_PONDS,
  PARK_BUILDINGS,
  isClearForVegetation,
  distPointToSegment2D,
} from '../parkConfig.js';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildSakuraTree(mats, scale, rng) {
  const g = new THREE.Group();
  const leanX = (rng() - 0.5) * 0.65;
  const leanZ = (rng() - 0.5) * 0.65;

  // Sculpted slightly leaning dark-cherry bark trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 3.6, 8), mats.sakuraBark);
  trunk.position.set(leanX * 0.35, 1.75, leanZ * 0.35);
  trunk.rotation.set(leanZ * 0.14, 0, -leanX * 0.14);
  trunk.castShadow = true;
  g.add(trunk);

  // Forked boughs supporting wide cloud-like blossom clusters
  const boughs = [
    { x: -1.45, y: 4.15, z: 0.75, r: 2.05 },
    { x: 1.55, y: 4.35, z: -0.65, r: 2.15 },
    { x: 0.25, y: 5.1, z: 1.2, r: 1.85 },
    { x: -0.45, y: 5.0, z: -1.35, r: 1.9 },
    { x: 0.1, y: 5.75, z: 0.0, r: 2.0 },
  ];
  boughs.forEach((b, idx) => {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 2.2, 6), mats.sakuraBark);
    branch.position.set(b.x * 0.42 + leanX * 0.4, 3.35, b.z * 0.42 + leanZ * 0.4);
    branch.lookAt(b.x, b.y, b.z);
    branch.rotateX(Math.PI / 2);
    g.add(branch);

    const cloud = new THREE.Mesh(
      new THREE.DodecahedronGeometry(b.r, 1),
      idx % 2 === 0 ? mats.sakuraPink : mats.sakuraLight
    );
    cloud.scale.set(1.22, 0.68, 1.15);
    cloud.position.set(b.x + leanX * 0.4, b.y, b.z + leanZ * 0.4);
    cloud.castShadow = true;
    cloud.receiveShadow = true;
    g.add(cloud);
  });

  g.scale.setScalar(scale);
  return g;
}

function buildJapaneseMaple(mats, scale, rng) {
  const g = new THREE.Group();
  const lean = (rng() - 0.5) * 0.5;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 2.9, 8), mats.mapleBark);
  trunk.position.set(lean * 0.3, 1.4, 0);
  trunk.rotation.z = -lean * 0.18;
  trunk.castShadow = true;
  g.add(trunk);

  const pads = [
    { x: -1.35, y: 3.2, z: 0.65, r: 1.65, m: mats.mapleRed },
    { x: 1.3, y: 3.45, z: -0.55, r: 1.75, m: mats.mapleCrimson },
    { x: 0.1, y: 4.15, z: 0.85, r: 1.55, m: mats.mapleOrange },
    { x: -0.3, y: 3.9, z: -1.1, r: 1.6, m: mats.mapleRed },
    { x: 0.15, y: 4.65, z: -0.1, r: 1.45, m: mats.mapleOrange },
  ];
  pads.forEach((p) => {
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 1), p.m);
    canopy.scale.set(1.35, 0.54, 1.25);
    canopy.position.set(p.x, p.y, p.z);
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    g.add(canopy);
  });

  g.scale.setScalar(scale);
  return g;
}

function buildNiwakiPine(mats, scale, rng) {
  const g = new THREE.Group();
  const crook = (rng() - 0.5) * 0.9;

  // Lower trunk
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.6, 8), mats.pineBark);
  t1.position.set(0, 1.25, 0);
  t1.rotation.z = crook * 0.2;
  t1.castShadow = true;
  g.add(t1);

  // Upper bent trunk
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.8, 8), mats.pineBark);
  t2.position.set(-crook * 0.45, 3.6, 0.15);
  t2.rotation.z = -crook * 0.16;
  t2.castShadow = true;
  g.add(t2);

  // Tiered cloud-pruned emerald pine pads
  const pads = [
    { x: -1.65, y: 2.95, z: 0.5, rx: 1.65, ry: 0.55 },
    { x: 1.55, y: 3.7, z: -0.45, rx: 1.75, ry: 0.58 },
    { x: -0.85, y: 4.75, z: -0.85, rx: 1.5, ry: 0.52 },
    { x: 0.95, y: 5.2, z: 0.85, rx: 1.4, ry: 0.5 },
    { x: 0.0, y: 5.95, z: 0.0, rx: 1.65, ry: 0.58 },
  ];
  pads.forEach((p, i) => {
    const pad = new THREE.Mesh(
      new THREE.DodecahedronGeometry(p.rx, 1),
      i % 2 === 0 ? mats.pineDeep : mats.pineMid
    );
    pad.scale.set(1.15, p.ry / p.rx, 1.05);
    pad.position.set(p.x, p.y, p.z);
    pad.castShadow = true;
    pad.receiveShadow = true;
    g.add(pad);
  });

  g.scale.setScalar(scale);
  return g;
}

function buildBambooGrove(mats, scale, rng) {
  const g = new THREE.Group();
  const stalks = 9;
  for (let i = 0; i < stalks; i++) {
    const a = (i / stalks) * Math.PI * 2 + rng() * 0.4;
    const dist = 0.25 + rng() * 1.15;
    const h = 4.6 + rng() * 2.8;
    const sx = Math.cos(a) * dist;
    const sz = Math.sin(a) * dist;

    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.095, h, 7),
      i % 2 === 0 ? mats.bambooStalk : mats.bambooStalkLight
    );
    stalk.position.set(sx, h * 0.5, sz);
    stalk.rotation.set((rng() - 0.5) * 0.1, 0, (rng() - 0.5) * 0.1);
    stalk.castShadow = true;
    g.add(stalk);

    // Upper feathery bamboo leaf tuft
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 + rng() * 0.35, 1), mats.bambooLeaf);
    tuft.scale.set(1.3, 0.55, 1.2);
    tuft.position.set(sx, h - 0.35, sz);
    tuft.castShadow = true;
    g.add(tuft);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildWoodlandTree(mats, scale, isConifer, rng) {
  const g = new THREE.Group();
  if (isConifer) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 3.0, 7), mats.pineBark);
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    g.add(trunk);

    const lm = rng() < 0.5 ? mats.pineDeep : mats.pineMid;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.6, 8), lm);
    c1.position.y = 4.2;
    c1.castShadow = true;
    g.add(c1);

    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.85, 3.8, 8), lm);
    c2.position.y = 6.3;
    c2.castShadow = true;
    g.add(c2);
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 3.6, 8), mats.mapleBark);
    trunk.position.y = 1.8;
    trunk.castShadow = true;
    g.add(trunk);

    const cm = rng() < 0.5 ? mats.broadleafSun : mats.broadleafLush;
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(2.65, 1), cm);
    main.scale.set(1.15, 0.92, 1.1);
    main.position.y = 5.2;
    main.castShadow = true;
    g.add(main);

    const side = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 1), mats.broadleafSun);
    side.position.set(1.3, 4.5, 0.7);
    side.castShadow = true;
    g.add(side);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildZenBush(mats, scale, withFlowers = false) {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), mats.bushGreen);
  main.scale.set(1.28, 0.68, 1.18);
  main.position.y = 0.48;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  const lobe = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), mats.bushLight);
  lobe.scale.set(1.15, 0.62, 1.1);
  lobe.position.set(0.62, 0.36, 0.25);
  lobe.castShadow = true;
  g.add(lobe);

  if (withFlowers) {
    const flMat = scale > 0.95 ? mats.azaleaPink : mats.sakuraLight;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), flMat);
      fl.position.set(Math.cos(a) * 0.65, 0.72 + (i % 2) * 0.14, Math.sin(a) * 0.55);
      g.add(fl);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

export function createParkVegetation(scene) {
  const mats = {
    sakuraBark: new THREE.MeshStandardMaterial({ color: 0x4d3a33, roughness: 0.9 }),
    sakuraPink: new THREE.MeshStandardMaterial({ color: 0xf6c2cf, roughness: 0.84 }),
    sakuraLight: new THREE.MeshStandardMaterial({ color: 0xfce7ee, roughness: 0.82 }),
    mapleBark: new THREE.MeshStandardMaterial({ color: 0x5c4638, roughness: 0.9 }),
    mapleRed: new THREE.MeshStandardMaterial({ color: 0xc2412d, roughness: 0.84 }),
    mapleCrimson: new THREE.MeshStandardMaterial({ color: 0x9f2c24, roughness: 0.85 }),
    mapleOrange: new THREE.MeshStandardMaterial({ color: 0xd97326, roughness: 0.82 }),
    pineBark: new THREE.MeshStandardMaterial({ color: 0x543f32, roughness: 0.92 }),
    pineDeep: new THREE.MeshStandardMaterial({ color: 0x2e593d, roughness: 0.88 }),
    pineMid: new THREE.MeshStandardMaterial({ color: 0x3f6e49, roughness: 0.88 }),
    bambooStalk: new THREE.MeshStandardMaterial({ color: 0x628c45, roughness: 0.62 }),
    bambooStalkLight: new THREE.MeshStandardMaterial({ color: 0x7ea652, roughness: 0.6 }),
    bambooLeaf: new THREE.MeshStandardMaterial({ color: 0x4f7d3d, roughness: 0.84 }),
    broadleafLush: new THREE.MeshStandardMaterial({ color: 0x4b7740, roughness: 0.88 }),
    broadleafSun: new THREE.MeshStandardMaterial({ color: 0x6a9149, roughness: 0.86 }),
    bushGreen: new THREE.MeshStandardMaterial({ color: 0x3b6b3e, roughness: 0.9 }),
    bushLight: new THREE.MeshStandardMaterial({ color: 0x528249, roughness: 0.88 }),
    azaleaPink: new THREE.MeshStandardMaterial({ color: 0xf28db2, roughness: 0.78 }),
  };

  const rng = makeRng(20261227);
  const placedCoords = [];

  const isFarEnoughFromOtherTrees = (x, z, minSep) =>
    !placedCoords.some((p) => Math.hypot(x - p.x, z - p.z) < minSep);

  // 1. Hand-placed signature Sakura & Maple accent trees framing the Zen Monument & Koi Ponds
  const signatureSpots = [
    // Flanking About Me Monument behind the Moon-Gate
    { x: -7.8, z: 41.5, kind: 'sakura', s: 1.25 },
    { x: 7.8, z: 41.5, kind: 'sakura', s: 1.22 },
    { x: -10.8, z: 33.5, kind: 'maple', s: 1.1 },
    { x: 10.8, z: 33.5, kind: 'maple', s: 1.15 },
    // Framing the NE & NW Koi Ponds
    { x: 31.5, z: -34.5, kind: 'maple', s: 1.25 },
    { x: 15.2, z: -38.8, kind: 'sakura', s: 1.3 },
    { x: 26.8, z: -20.5, kind: 'bamboo', s: 1.15 },
    { x: -31.5, z: -34.5, kind: 'maple', s: 1.22 },
    { x: -15.2, z: -38.8, kind: 'sakura', s: 1.28 },
    { x: -26.8, z: -20.5, kind: 'bamboo', s: 1.15 },
  ];

  signatureSpots.forEach((sp) => {
    if (!isClearForVegetation(sp.x, sp.z, 0.4)) return;
    let obj;
    if (sp.kind === 'sakura') obj = buildSakuraTree(mats, sp.s, rng);
    else if (sp.kind === 'maple') obj = buildJapaneseMaple(mats, sp.s, rng);
    else obj = buildBambooGrove(mats, sp.s, rng);
    obj.position.set(sp.x, 0, sp.z);
    obj.rotation.y = rng() * Math.PI * 2;
    scene.add(obj);
    placedCoords.push({ x: sp.x, z: sp.z });
  });

  // 2. Interior Zen Park Trees (r = 18..51m, strictly clear of every path/pond/garden)
  let innerPlaced = 0;
  for (let attempt = 0; attempt < 680 && innerPlaced < 42; attempt++) {
    const a = rng() * Math.PI * 2;
    const r = 19.5 + rng() * 31.0;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (!isClearForVegetation(tx, tz, 1.4)) continue;
    if (!isFarEnoughFromOtherTrees(tx, tz, 6.2)) continue;
    innerPlaced++;
    placedCoords.push({ x: tx, z: tz });

    const pick = rng();
    const s = 0.92 + rng() * 0.48;
    let tree;
    if (pick < 0.34) tree = buildSakuraTree(mats, s, rng);
    else if (pick < 0.62) tree = buildJapaneseMaple(mats, s * 0.96, rng);
    else if (pick < 0.85) tree = buildNiwakiPine(mats, s * 1.05, rng);
    else tree = buildBambooGrove(mats, s, rng);

    tree.position.set(tx, 0, tz);
    tree.rotation.y = rng() * Math.PI * 2;
    scene.add(tree);
  }

  // 3. Outer Ring Garden Trees (between buildings, r = 63..96m, clear of forecourts & buildings)
  let midPlaced = 0;
  for (let attempt = 0; attempt < 720 && midPlaced < 54; attempt++) {
    const a = rng() * Math.PI * 2;
    const r = 63.5 + rng() * 32.0;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (!isClearForVegetation(tx, tz, 1.6)) continue;
    if (!isFarEnoughFromOtherTrees(tx, tz, 6.8)) continue;
    midPlaced++;
    placedCoords.push({ x: tx, z: tz });

    const pick = rng();
    const s = 1.05 + rng() * 0.55;
    let tree;
    if (pick < 0.28) tree = buildSakuraTree(mats, s, rng);
    else if (pick < 0.52) tree = buildJapaneseMaple(mats, s, rng);
    else if (pick < 0.78) tree = buildNiwakiPine(mats, s * 1.08, rng);
    else tree = buildBambooGrove(mats, s * 1.1, rng);

    tree.position.set(tx, 0, tz);
    tree.rotation.y = rng() * Math.PI * 2;
    scene.add(tree);
  }

  // 4. Lush Far-Stretching Surrounding Woodland Belt behind the buildings (r = 96..158m)
  let outerPlaced = 0;
  for (let attempt = 0; attempt < 700 && outerPlaced < 120; attempt++) {
    const a = rng() * Math.PI * 2;
    const r = 97 + rng() * 62;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (!isClearForVegetation(tx, tz, 1.5)) continue;
    if (!isFarEnoughFromOtherTrees(tx, tz, 7.2)) continue;
    outerPlaced++;
    placedCoords.push({ x: tx, z: tz });

    // Match gentle outer valley slope elevation
    const groundY = r > 108 ? Math.pow(Math.min(1, (r - 108) / 145), 2) * (Math.sin(a * 4 + r * 0.03) * 3.8 + Math.cos(a * 7 - r * 0.025) * 2.4 + 5.5) : 0;
    const s = 1.2 + rng() * 0.8;
    const roll = rng();
    const tree =
      roll < 0.16
        ? buildSakuraTree(mats, s, rng)
        : roll < 0.3
          ? buildJapaneseMaple(mats, s, rng)
          : buildWoodlandTree(mats, s, roll < 0.68, rng);
    tree.position.set(tx, Math.max(0, groundY - 0.3), tz);
    tree.rotation.y = rng() * Math.PI * 2;
    scene.add(tree);
  }

  // 5. Clipped Karikomi Zen Bushes & Azaleas lining plaza rim, south path & ponds (zero path overlap!)
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const bx = Math.cos(a) * (PLAZA_RADIUS + 1.45);
    const bz = Math.sin(a) * (PLAZA_RADIUS + 1.45);
    const nearPath =
      PARK_BUILDINGS.some((b) => distPointToSegment2D(bx, bz, 0, 0, b.x, b.z) < 4.4) ||
      (Math.abs(bx) < 3.4 && bz > 0);
    if (nearPath) continue;
    const bush = buildZenBush(mats, 0.85 + (i % 3) * 0.16, i % 3 === 0);
    bush.position.set(bx, 0, bz);
    bush.rotation.y = a;
    scene.add(bush);
  }

  // South Zen garden path flanking azalea shrubs
  [-3.25, 3.25].forEach((sx) => {
    [18.2, 22.8, 27.2].forEach((sz, idx) => {
      const bush = buildZenBush(mats, 0.8 + (idx % 2) * 0.18, idx % 2 === 1);
      bush.position.set(sx, 0, sz);
      bush.rotation.y = sx > 0 ? 0.4 : -0.4;
      scene.add(bush);
    });
  });

  // Pond-side shrubs
  KOI_PONDS.forEach((pond) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      const bx = pond.x + Math.cos(a) * (pond.rx + 1.6);
      const bz = pond.z + Math.sin(a) * (pond.rz + 1.6);
      if (!isClearForVegetation(bx, bz, -1.6)) continue;
      const bush = buildZenBush(mats, 0.88, i % 2 === 0);
      bush.position.set(bx, 0, bz);
      scene.add(bush);
    }
  });

  // 6. Gently Drifting Golden-Hour Sakura Petals floating across the sunlit park
  const petalCount = 190;
  const petalPos = new Float32Array(petalCount * 3);
  const petalVel = [];
  for (let i = 0; i < petalCount; i++) {
    const a = rng() * Math.PI * 2;
    const r = 6 + rng() * 78;
    petalPos[i * 3] = Math.cos(a) * r;
    petalPos[i * 3 + 1] = 0.8 + rng() * 14.0;
    petalPos[i * 3 + 2] = Math.sin(a) * r;
    petalVel.push({
      vx: 0.018 + rng() * 0.016,
      vy: -(0.008 + rng() * 0.01),
      vz: 0.006 + (rng() - 0.5) * 0.014,
      phase: rng() * Math.PI * 2,
    });
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalMat = new THREE.PointsMaterial({
    color: 0xffd6e3,
    size: 0.24,
    transparent: true,
    opacity: 0.82,
  });
  const petals = new THREE.Points(petalGeo, petalMat);
  scene.add(petals);

  return {
    update(tSec) {
      const arr = petalGeo.attributes.position.array;
      for (let i = 0; i < petalCount; i++) {
        const v = petalVel[i];
        let x = arr[i * 3] + v.vx + Math.sin(tSec * 1.1 + v.phase) * 0.012;
        let y = arr[i * 3 + 1] + v.vy;
        let z = arr[i * 3 + 2] + v.vz + Math.cos(tSec * 0.9 + v.phase) * 0.01;
        if (y < 0.2 || Math.hypot(x, z) > 92) {
          y = 12 + (i % 6);
          const resetA = (i * 2.39996 + tSec * 0.1) % (Math.PI * 2);
          const resetR = 10 + ((i * 17) % 68);
          x = Math.cos(resetA) * resetR;
          z = Math.sin(resetA) * resetR;
        }
        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
      }
      petalGeo.attributes.position.needsUpdate = true;
    },
    dispose() {
      petalGeo.dispose();
      petalMat.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    },
  };
}
