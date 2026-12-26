/* ============================================================================
   ZEN 3D PARK — GRAND 3-TIER CARVED STONE & LOTUS FOUNTAIN
   - Central plaza landmark (r = 6.2m outer basin, ~6.6m height)
   - Sculpted granite coping, sunlit rippling turquoise water, floating lotus
     blossoms, 3 scalloped bowls, and sparkling golden-lit cascading water arcs
   ============================================================================ */

import * as THREE from 'three';
import { FOUNTAIN_RADIUS } from '../parkConfig.js';

export function createParkFountain(scene, mat) {
  const g = new THREE.Group();

  // Wide stepped octagonal stone apron under the fountain
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(FOUNTAIN_RADIUS + 0.55, FOUNTAIN_RADIUS + 0.85, 0.24, 32),
    mat.curbStone
  );
  apron.position.y = 0.12;
  apron.receiveShadow = true;
  g.add(apron);

  // Outer carved granite basin wall + wide rounded seating coping
  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(FOUNTAIN_RADIUS - 0.1, FOUNTAIN_RADIUS + 0.15, 0.92, 36),
    mat.carvedGranite
  );
  outerWall.position.y = 0.58;
  outerWall.castShadow = true;
  outerWall.receiveShadow = true;
  g.add(outerWall);

  const coping = new THREE.Mesh(
    new THREE.TorusGeometry(FOUNTAIN_RADIUS - 0.12, 0.24, 12, 48),
    mat.sandstoneTrim
  );
  coping.rotation.x = Math.PI / 2;
  coping.position.y = 1.05;
  coping.castShadow = true;
  coping.receiveShadow = true;
  g.add(coping);

  // Inner basin dark tiled floor + sunlit shimmering turquoise water
  const innerFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(FOUNTAIN_RADIUS - 0.38, FOUNTAIN_RADIUS - 0.38, 0.1, 32),
    new THREE.MeshStandardMaterial({ color: 0x1b4d4f, roughness: 0.8 })
  );
  innerFloor.position.y = 0.55;
  g.add(innerFloor);

  const basinWater = new THREE.Mesh(
    new THREE.CylinderGeometry(FOUNTAIN_RADIUS - 0.3, FOUNTAIN_RADIUS - 0.3, 0.14, 40),
    mat.fountainWater
  );
  basinWater.position.y = 0.94;
  basinWater.receiveShadow = true;
  g.add(basinWater);

  // Animated concentric ripple rings on the main water surface
  const ripples = [];
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xe6fffa,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 3; i++) {
    const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 36), rippleMat.clone());
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = 1.025;
    g.add(rMesh);
    ripples.push({ mesh: rMesh, phase: i / 3 });
  }

  // Delicate floating lotus pads & blossoms around the quiet outer edge of the basin
  const padMat = new THREE.MeshStandardMaterial({ color: 0x3b7d4a, roughness: 0.65 });
  const petalPink = new THREE.MeshStandardMaterial({ color: 0xf7b2c4, roughness: 0.42 });
  const petalIvory = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.4 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    const rad = FOUNTAIN_RADIUS - 1.15 - (i % 2) * 0.45;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.03, 12, 1, false, 0.25, Math.PI * 1.8),
      padMat
    );
    pad.position.set(Math.cos(a) * rad, 1.03, Math.sin(a) * rad);
    pad.rotation.y = a;
    g.add(pad);
    if (i % 2 === 0) {
      const lotus = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.2, 7),
        i % 4 === 0 ? petalPink : petalIvory
      );
      lotus.rotation.x = Math.PI;
      lotus.position.set(Math.cos(a) * rad, 1.13, Math.sin(a) * rad);
      g.add(lotus);
    }
  }

  // Tier 1 pedestal + wide carved bowl
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 1.85, 20), mat.carvedGranite);
  ped1.position.y = 1.65;
  ped1.castShadow = true;
  g.add(ped1);

  const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 1.55, 0.68, 28), mat.sandstoneTrim);
  bowl1.position.y = 2.68;
  bowl1.castShadow = true;
  bowl1.receiveShadow = true;
  g.add(bowl1);

  const bowl1Water = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 2.95, 0.1, 28), mat.fountainWater);
  bowl1Water.position.y = 3.04;
  g.add(bowl1Water);

  // Tier 2 pedestal + bowl
  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.88, 1.45, 18), mat.carvedGranite);
  ped2.position.y = 3.65;
  ped2.castShadow = true;
  g.add(ped2);

  const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.98, 0.54, 24), mat.sandstoneTrim);
  bowl2.position.y = 4.45;
  bowl2.castShadow = true;
  g.add(bowl2);

  const bowl2Water = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.88, 0.08, 24), mat.fountainWater);
  bowl2Water.position.y = 4.74;
  g.add(bowl2Water);

  // Tier 3 pedestal + lotus crown bowl + brass spout finial
  const ped3 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 1.05, 16), mat.carvedGranite);
  ped3.position.y = 5.15;
  ped3.castShadow = true;
  g.add(ped3);

  const bowl3 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.54, 0.38, 20), mat.sandstoneTrim);
  bowl3.position.y = 5.75;
  bowl3.castShadow = true;
  g.add(bowl3);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), mat.warmBrass);
  finial.scale.set(1, 1.35, 1);
  finial.position.y = 6.22;
  finial.castShadow = true;
  g.add(finial);

  // Sparkling sunlit water droplets cascading across all 3 tiers + gentle top jet plume
  const dropCount = 320;
  const dropPos = new Float32Array(dropCount * 3);
  const dropData = [];
  for (let i = 0; i < dropCount; i++) {
    const isPlume = i < 56;
    const tier = isPlume ? -1 : i % 3;
    const angle = Math.random() * Math.PI * 2;
    let startR = 0.08;
    let startY = 6.45;
    let endY = 5.82;
    let outward = 0.85;
    if (tier === 0) {
      startR = 1.12;
      startY = 5.85;
      endY = 4.72;
      outward = 0.55;
    } else if (tier === 1) {
      startR = 2.02;
      startY = 4.58;
      endY = 3.04;
      outward = 0.72;
    } else if (tier === 2) {
      startR = 3.18;
      startY = 2.86;
      endY = 1.02;
      outward = 0.92;
    }
    dropData.push({
      isPlume,
      angle,
      startR,
      startY,
      endY,
      outward,
      phase: Math.random(),
      speed: (isPlume ? 0.022 : 0.015) + Math.random() * 0.009,
    });
    dropPos[i * 3] = Math.cos(angle) * startR;
    dropPos[i * 3 + 1] = startY;
    dropPos[i * 3 + 2] = Math.sin(angle) * startR;
  }

  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const dropMat = new THREE.PointsMaterial({
    color: 0xeafdf8,
    size: 0.2,
    transparent: true,
    opacity: 0.86,
  });
  const waterDrops = new THREE.Points(dropGeo, dropMat);
  g.add(waterDrops);

  scene.add(g);

  return {
    group: g,
    update(tSec) {
      const posArr = dropGeo.attributes.position.array;
      for (let i = 0; i < dropCount; i++) {
        const d = dropData[i];
        d.phase += d.speed;
        if (d.phase > 1) d.phase -= 1;
        const p = d.phase;
        if (d.isPlume) {
          // Parabolic upward crown jet falling into top bowl
          const rad = d.startR + p * d.outward;
          const y = d.startY + Math.sin(p * Math.PI) * 1.25 - p * p * 0.65;
          posArr[i * 3] = Math.cos(d.angle) * rad;
          posArr[i * 3 + 1] = y;
          posArr[i * 3 + 2] = Math.sin(d.angle) * rad;
        } else {
          const rad = d.startR + p * d.outward;
          const y = d.startY - p * p * (d.startY - d.endY);
          posArr[i * 3] = Math.cos(d.angle) * rad;
          posArr[i * 3 + 1] = y;
          posArr[i * 3 + 2] = Math.sin(d.angle) * rad;
        }
      }
      dropGeo.attributes.position.needsUpdate = true;

      for (const r of ripples) {
        const p = (r.phase + tSec * 0.22) % 1;
        const scale = 2.6 + p * (FOUNTAIN_RADIUS - 3.1);
        r.mesh.scale.set(scale, scale, 1);
        r.mesh.material.opacity = (1 - p) * 0.44;
      }
    },
    dispose() {
      dropGeo.dispose();
      dropMat.dispose();
      ripples.forEach((r) => {
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
      });
    },
  };
}
