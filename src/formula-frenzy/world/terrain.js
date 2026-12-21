/* ============================================================================
   FORMULA FRENZY — 3D ALPINE VALLEY TERRAIN, DENSE FOREST, LAKE & VILLAGE
   - Zero terrain poke-through: track corridor pinned cleanly at trackY - 0.52
     and bridge underpass zone kept strictly flat at -0.52
   - North (-z): towering jagged snow-capped Alpine peaks
   - West / NW foothills: dense multi-tone Alpine pine forest
   - South-East valley basin: sparkling Alpine lake with wooden pier & sailboat
   - South-West sunlit hillside: charming Swiss chalet village + glowing windows
   - Distant South-East ridge: gently spinning scenic wind turbines
   ============================================================================ */

import * as THREE from 'three';
import { PIT_LANE_SAMPLES, TRACK_RIBBON_POINTS } from '../engine/trackSpline.js';

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    val += amp * valueNoise(x * freq, z * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return val;
}

function ridgeNoise(x, z, octaves = 4) {
  let val = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    const n = valueNoise(x * freq, z * freq);
    const r = 1 - Math.abs(n * 2 - 1);
    val += amp * r * r;
    freq *= 2.1;
    amp *= 0.48;
  }
  return val;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function nearestTrackInfo(x, z) {
  let minD2 = Infinity;
  let nearestY = 0;
  for (let i = 0; i < TRACK_RIBBON_POINTS.length; i += 2) {
    const p = TRACK_RIBBON_POINTS[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD2) {
      minD2 = d2;
      nearestY = p.isBridgeOver ? 0 : p.y;
    }
  }
  return { dist: Math.sqrt(minD2), trackY: nearestY };
}

/**
 * Unified heightfield for valley, peaks, hills, lake basin and track corridor.
 */
export function getTerrainHeight(x, z) {
  const valleyUndulation = (fbm(x * 0.01 + 4.2, z * 0.01 - 1.7, 3) - 0.46) * 3.0;

  // North horizon (-z): dramatic snow-capped Alpine peaks
  const northFactor = smoothstep(-104, -305, z);
  const mountainRidges = ridgeNoise(x * 0.007 + 2.1, z * 0.007 + 5.4, 4);
  const peakSpire = Math.pow(ridgeNoise(x * 0.0038 - 3.3, z * 0.0046 + 1.2, 3), 1.42);
  const alpineHeight = northFactor * (48 + mountainRidges * 92 + peakSpire * 120);

  // South horizon (+z): lush green rolling hills
  const southFactor = smoothstep(106, 290, z);
  const hillRolls = fbm(x * 0.008 - 1.5, z * 0.008 + 3.1, 4);
  const lushHillsHeight = southFactor * (16 + hillRolls * 54);

  // East / West flanks
  const flankFactor = smoothstep(185, 360, Math.abs(x)) * (1 - northFactor * 0.45);
  const flankHeight = flankFactor * (18 + fbm(x * 0.009, z * 0.009, 3) * 40);

  let rawHeight = valleyUndulation + alpineHeight + lushHillsHeight + flankHeight;

  // Carve a natural Alpine lake basin in the South-East valley (center: 145, 132)
  const lakeDist = Math.hypot((x - 145) / 56, (z - 134) / 36);
  if (lakeDist < 1.35) {
    const basin = 1 - smoothstep(0.65, 1.35, lakeDist);
    rawHeight = rawHeight * (1 - basin) + -4.2 * basin;
  }

  // Keep the bridge crossing / underpass floor strictly flat so hills NEVER clip under the bridge!
  const crossDist = Math.hypot(x + 4, z + 18);
  if (crossDist < 38) {
    const blend = smoothstep(24, 38, crossDist);
    rawHeight = -0.52 * (1 - blend) + rawHeight * blend;
  }

  // Flatten the Pit Complex & Main Grandstand precinct (x in [-84..88], z in [44..102])
  if (x > -84 && x < 88 && z > 44 && z < 102) {
    const fx = Math.min(smoothstep(-84, -64, x), 1 - smoothstep(68, 88, x));
    const fz = Math.min(smoothstep(44, 52, z), 1 - smoothstep(92, 102, z));
    const pitBlend = fx * fz;
    if (pitBlend > 0.01) {
      return rawHeight * (1 - pitBlend) + -0.52 * pitBlend;
    }
  }

  // Smoothly sink terrain cleanly below track roadbed across the track + verge corridor
  const { dist, trackY } = nearestTrackInfo(x, z);
  if (dist < 28) {
    const blend = smoothstep(13, 28, dist);
    const groundAtTrack = trackY - 0.52;
    return groundAtTrack * (1 - blend) + rawHeight * blend;
  }

  return rawHeight;
}

export function buildTerrainGroup() {
  const group = new THREE.Group();
  group.name = 'AlpineValleyTerrain';
  const animatedTurbines = [];
  const villageWindows = [];

  const size = 980;
  const segs = 192;
  const geom = new THREE.PlaneGeometry(size, size, segs, segs);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cValleyGrass = new THREE.Color('#27472d');
  const cLushHill = new THREE.Color('#356337');
  const cSunMeadow = new THREE.Color('#4c7d44');
  const cPineSlope = new THREE.Color('#1f392c');
  const cGranite = new THREE.Color('#5a6270');
  const cSlateRock = new THREE.Color('#3e4653');
  const cSnow = new THREE.Color('#f1f5fb');
  const cShore = new THREE.Color('#8f856e');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const n = fbm(x * 0.022 + 11, z * 0.022 - 7, 2);
    const lakeDist = Math.hypot((x - 145) / 56, (z - 134) / 36);

    if (lakeDist < 1.08 && y < 0.8) {
      tmp.copy(cShore).lerp(cValleyGrass, smoothstep(-1.0, 0.8, y));
    } else if (z < -88 && y > 24) {
      if (y > 80 + n * 18) tmp.copy(cSnow);
      else if (y > 54 + n * 16) tmp.copy(cGranite).lerp(cSnow, smoothstep(54 + n * 16, 80 + n * 18, y));
      else if (y > 28 + n * 10) tmp.copy(cPineSlope).lerp(cSlateRock, smoothstep(28 + n * 10, 54 + n * 12, y));
      else tmp.copy(cValleyGrass).lerp(cPineSlope, n);
    } else if (z > 90) {
      tmp.copy(cLushHill).lerp(cSunMeadow, smoothstep(0.3, 0.72, n));
    } else {
      tmp.copy(cValleyGrass).lerp(cLushHill, n * 0.55);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geom,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.02 })
  );
  mesh.receiveShadow = true;
  group.add(mesh);

  // 1. Dense Alpine Pine Forest + Lush Hill Woodlands
  group.add(buildValleyForests());

  // 2. Sparkling Alpine Lake + Wooden Pier & Sailboat (South-East Basin)
  group.add(buildAlpineLake());

  // 3. Charming Hillside Swiss Chalet Village (South-West Sunlit Hillside)
  group.add(buildHillsideVillage(villageWindows));

  // 4. Gently Spinning Wind Turbines on Distant South-East Ridge
  group.add(buildRidgeWindTurbines(animatedTurbines));

  return {
    group,
    update(dt, nightAmount) {
      for (const rotor of animatedTurbines) {
        rotor.rotation.z -= dt * 0.85;
      }
      for (const mat of villageWindows) {
        mat.emissiveIntensity = 0.08 + nightAmount * 1.9;
      }
    },
  };
}

function buildValleyForests() {
  const treeGroup = new THREE.Group();
  const darkPines = [];
  const brightPines = [];
  const broadleaves = [];

  const isClearOfVenue = (x, z) => {
    if (x > -88 && x < 92 && z > 42 && z < 108) return false;
    // Keep lake & village pads clear
    if (Math.hypot((x - 145) / 58, (z - 134) / 38) < 1.1) return false;
    if (Math.hypot(x + 148, z - 132) < 34) return false;

    for (let i = 0; i < TRACK_RIBBON_POINTS.length; i += 3) {
      const p = TRACK_RIBBON_POINTS[i];
      const dx = x - p.x;
      const dz = z - p.z;
      if (dx * dx + dz * dz < 22 * 22) return false;
    }
    for (let i = 0; i < PIT_LANE_SAMPLES.length; i += 2) {
      const p = PIT_LANE_SAMPLES[i];
      const dx = x - p.x;
      const dz = z - p.z;
      if (dx * dx + dz * dz < 18 * 18) return false;
    }
    return true;
  };

  // Dense Alpine Pine Forest patch blanketing the West/NW hillside + East forest slope
  const addCandidate = (x, z, idx, preferPine) => {
    if (!isClearOfVenue(x, z)) return;
    const y = getTerrainHeight(x, z);
    if (y > 54 || y < -0.8) return;
    const scale = 0.78 + hash2(idx * 3.1, 7.2) * 0.72;
    if (preferPine) {
      if (idx % 2 === 0) darkPines.push({ x, y, z, scale });
      else brightPines.push({ x, y, z, scale });
    } else {
      broadleaves.push({ x, y, z, scale });
    }
  };

  // Dense forest cluster 1: Western & North-Western forest hill (~550 dense conifers!)
  for (let i = 0; i < 620; i += 1) {
    const x = -280 + hash2(i * 1.91, 3.17) * 185;
    const z = -155 + hash2(i * 2.53, 8.41) * 235;
    addCandidate(x, z, i, true);
  }

  // Dense forest cluster 2: Eastern foothills (~350 conifers!)
  for (let i = 620; i < 1020; i += 1) {
    const x = 115 + hash2(i * 1.73, 5.19) * 180;
    const z = -145 + hash2(i * 2.89, 1.37) * 210;
    addCandidate(x, z, i, true);
  }

  // Lush rolling south hills & general valley (~550 broadleaf + mixed trees)
  for (let i = 1020; i < 1750; i += 1) {
    const x = (hash2(i * 1.37, 9.13) - 0.5) * 580;
    const z = (hash2(i * 2.71, 4.59) - 0.5) * 500;
    addCandidate(x, z, i, z < -25);
  }

  const dummy = new THREE.Object3D();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#463223', roughness: 0.95 });

  const buildPineSet = (list, crownColor) => {
    if (!list.length) return;
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.6, 5);
    trunkGeo.translate(0, 0.8, 0);
    const tier1 = new THREE.ConeGeometry(1.65, 3.8, 6);
    tier1.translate(0, 2.7, 0);
    const tier2 = new THREE.ConeGeometry(1.18, 3.0, 6);
    tier2.translate(0, 4.6, 0);

    const mat = new THREE.MeshStandardMaterial({ color: crownColor, roughness: 0.88 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, list.length);
    const c1 = new THREE.InstancedMesh(tier1, mat, list.length);
    const c2 = new THREE.InstancedMesh(tier2, mat, list.length);
    c1.castShadow = true;
    c2.castShadow = true;

    list.forEach((t, idx) => {
      dummy.position.set(t.x, t.y - 0.25, t.z);
      dummy.rotation.set(0, idx * 1.1, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      c1.setMatrixAt(idx, dummy.matrix);
      c2.setMatrixAt(idx, dummy.matrix);
    });
    treeGroup.add(trunks, c1, c2);
  };

  buildPineSet(darkPines, '#173425');
  buildPineSet(brightPines, '#234c33');

  if (broadleaves.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.8, 5);
    trunkGeo.translate(0, 0.9, 0);
    const crownGeo = new THREE.DodecahedronGeometry(1.85, 1);
    crownGeo.scale(1, 0.85, 1);
    crownGeo.translate(0, 3.1, 0);
    const leafMat = new THREE.MeshStandardMaterial({ color: '#336b38', roughness: 0.85 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, broadleaves.length);
    const crowns = new THREE.InstancedMesh(crownGeo, leafMat, broadleaves.length);
    crowns.castShadow = true;
    crowns.receiveShadow = true;

    broadleaves.forEach((t, idx) => {
      dummy.position.set(t.x, t.y - 0.25, t.z);
      dummy.rotation.set(0, idx * 0.85, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      crowns.setMatrixAt(idx, dummy.matrix);
    });
    treeGroup.add(trunks, crowns);
  }

  return treeGroup;
}

function buildAlpineLake() {
  const g = new THREE.Group();
  const waterGeo = new THREE.CircleGeometry(54, 36);
  waterGeo.scale(1.0, 0.64, 1.0);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#1b6f8a',
    roughness: 0.14,
    metalness: 0.55,
    transparent: true,
    opacity: 0.9,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(145, -1.2, 134);
  water.receiveShadow = true;
  g.add(water);

  // Small wooden pier jutting into the lake + miniature white sailboat
  const wood = new THREE.MeshStandardMaterial({ color: '#785130', roughness: 0.88 });
  const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 12), wood);
  pier.position.set(120, -0.75, 114);
  pier.rotation.y = 0.45;
  pier.castShadow = true;
  g.add(pier);

  const boat = new THREE.Group();
  boat.position.set(150, -1.0, 136);
  boat.rotation.y = -0.6;
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.55, 3.8),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
  );
  const sail = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 4.4, 3),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.6 })
  );
  sail.position.set(0, 2.5, 0);
  boat.add(hull, sail);
  g.add(boat);

  return g;
}

function buildHillsideVillage(villageWindows) {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#ebe4d8', roughness: 0.8 });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#5e3d28', roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#8f342c', roughness: 0.72 });
  const winMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 0.1,
    roughness: 0.3,
  });
  villageWindows.push(winMat);

  const chaletCoords = [
    [-148, 128, 0.2],
    [-162, 136, -0.35],
    [-136, 140, 0.55],
    [-154, 149, 0.1],
    [-142, 118, -0.2],
    [-168, 122, 0.4],
    [-128, 128, -0.45],
    [-158, 112, 0.15],
    [-145, 156, -0.1],
    [-174, 145, 0.3],
  ];

  for (const [cx, cz, rot] of chaletCoords) {
    const cy = getTerrainHeight(cx, cz);
    const house = new THREE.Group();
    house.position.set(cx, cy - 0.3, cz);
    house.rotation.y = rot;

    const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.4, 4.4), wallMat);
    base.position.y = 1.7;
    base.castShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.5, 4.7), timberMat);
    upper.position.y = 3.6;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.6, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.4;
    roof.castShadow = true;
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 4.55), winMat);
    win.position.y = 2.0;

    house.add(base, upper, roof, win);
    g.add(house);
  }

  // Charming Swiss village chapel spire
  const sx = -150;
  const sz = 135;
  const sy = getTerrainHeight(sx, sz);
  const chapel = new THREE.Group();
  chapel.position.set(sx, sy - 0.3, sz);
  const spireBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.5, 3.2), wallMat);
  spireBase.position.y = 4.25;
  spireBase.castShadow = true;
  const steeple = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5.2, 4), roofMat);
  steeple.rotation.y = Math.PI / 4;
  steeple.position.y = 11.0;
  chapel.add(spireBase, steeple);
  g.add(chapel);

  return g;
}

function buildRidgeWindTurbines(animatedTurbines) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35, metalness: 0.25 });
  const sites = [
    [24, 185],
    [64, 198],
    [104, 210],
  ];

  for (const [tx, tz] of sites) {
    const ty = getTerrainHeight(tx, tz);
    const turbine = new THREE.Group();
    turbine.position.set(tx, ty - 0.5, tz);
    turbine.rotation.y = Math.PI * 0.9;

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.95, 26, 10), whiteMat);
    tower.position.y = 13;
    tower.castShadow = true;
    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 3.2), whiteMat);
    nacelle.position.set(0, 26.2, 0.5);

    const rotor = new THREE.Group();
    rotor.position.set(0, 26.2, 2.1);
    for (let b = 0; b < 3; b += 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 10.5, 0.14), whiteMat);
      blade.position.y = 5.2;
      const pivot = new THREE.Group();
      pivot.rotation.z = (b * Math.PI * 2) / 3;
      pivot.add(blade);
      rotor.add(pivot);
    }
    animatedTurbines.push(rotor);
    turbine.add(tower, nacelle, rotor);
    g.add(turbine);
  }
  return g;
}
