/* ============================================================================
   FORMULA FRENZY — AUTOMATIC NIGHT RACE ILLUMINATION
   Inspired by Tourist Trap's nightLights.js:
   - Soft additive glow halos on every perimeter stadium floodlight mast
   - Subtle volumetric downward floodlight cones onto the tarmac
   - Chasing Pit Lane guidance LEDs
   - Blinking red aviation beacons on Race Control Tower & Start Gantry
   - Gentle warm uplight wash on the trackside tile icons at night
   ============================================================================ */

import * as THREE from 'three';

function createSoftDotTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.28, 'rgba(255, 250, 235, 0.72)');
  g.addColorStop(0.65, 'rgba(255, 235, 195, 0.18)');
  g.addColorStop(1, 'rgba(255, 220, 170, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowPoints(positions, dotTex, colorHex, size) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions.flatMap((p) => [p.x, p.y, p.z]), 3)
  );
  const colors = new Float32Array(positions.length * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    map: dotTex,
    size,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: colorHex,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

export function createNightLights(lightAnchors, uplightPositions = []) {
  const group = new THREE.Group();
  group.name = 'FormulaNightLights';
  const dotTex = createSoftDotTexture();

  const { floodlights = [], beacons = [], pitRunway = [] } = lightAnchors || {};

  // 1. Stadium Floodlight Halos + Subtle Volumetric Cones
  const floodGlow = floodlights.length
    ? makeGlowPoints(
        floodlights.map((f) => f.pos),
        dotTex,
        0xfff3c4,
        12.5
      )
    : null;
  if (floodGlow) group.add(floodGlow);

  const coneMats = [];
  const coneGeo = new THREE.ConeGeometry(6.5, 15.5, 14, 1, true);
  coneGeo.translate(0, -7.75, 0);
  for (const fl of floodlights) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfff4d0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(coneGeo, mat);
    cone.position.copy(fl.pos);
    // Point cone smoothly from mast head down toward the track centerline
    const dir = new THREE.Vector3().subVectors(fl.target, fl.pos).normalize();
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    group.add(cone);
    coneMats.push(mat);
  }

  // 2. Chasing Pit Lane Entry / Exit Guidance LEDs
  const pitGlow = pitRunway.length
    ? makeGlowPoints(
        pitRunway.map((r) => r.pos),
        dotTex,
        0x5eead4,
        2.8
      )
    : null;
  if (pitGlow) group.add(pitGlow);

  // 3. Red Aviation Beacons on Race Control Tower & Start Gantry
  const beaconGlow = beacons.length
    ? makeGlowPoints(
        beacons.map((b) => b.pos),
        dotTex,
        0xffffff,
        4.2
      )
    : null;
  if (beaconGlow) group.add(beaconGlow);

  // 4. Gentle Low Uplight Wash on Trackside Icons
  const uplightGlow = uplightPositions.length
    ? makeGlowPoints(uplightPositions, dotTex, 0xffd7a0, 5.2)
    : null;
  if (uplightGlow) group.add(uplightGlow);

  const tmp = new THREE.Color();

  return {
    group,
    update(nightAmount, timeSec) {
      const on = Math.max(0, Math.min(1, nightAmount));
      group.visible = on > 0.02;
      if (!group.visible) return;

      for (const fl of floodlights) {
        fl.headMat.emissiveIntensity = 0.2 + on * 2.4;
      }

      if (floodGlow) {
        const c = floodGlow.geometry.attributes.color;
        for (let i = 0; i < c.count; i += 1) {
          const pulse = 0.94 + 0.06 * Math.sin(timeSec * 3.5 + i);
          c.setXYZ(i, on * pulse, on * pulse * 0.94, on * pulse * 0.8);
        }
        c.needsUpdate = true;
      }

      for (const mat of coneMats) {
        mat.opacity = on * 0.075;
      }

      if (pitGlow) {
        const c = pitGlow.geometry.attributes.color;
        pitRunway.forEach((r, i) => {
          const wave = (timeSec * 2.4 - r.order * 0.22) % 3;
          const k = wave > 0 && wave < 0.45 ? 1.5 : 0.45;
          c.setXYZ(i, on * k * 0.5, on * k * 1.0, on * k * 0.9);
        });
        c.needsUpdate = true;
      }

      if (beaconGlow) {
        const c = beaconGlow.geometry.attributes.color;
        beacons.forEach((b, i) => {
          tmp.set(b.color);
          const blink = Math.sin(timeSec * 3.2 + i * 1.7) > 0.2 ? 1.0 : 0.12;
          tmp.multiplyScalar(on * blink);
          c.setXYZ(i, tmp.r, tmp.g, tmp.b);
        });
        c.needsUpdate = true;
      }

      if (uplightGlow) {
        const c = uplightGlow.geometry.attributes.color;
        for (let i = 0; i < c.count; i += 1) {
          c.setXYZ(i, on * 0.28, on * 0.22, on * 0.14);
        }
        c.needsUpdate = true;
      }
    },
  };
}
