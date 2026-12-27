/* ============================================================================
   TOURIST TRAP — AUTOMATIC NIGHT ILLUMINATION
   Everything that switches on smoothly at dusk: warm lanterns along the
   board's edge, airport runway lights chasing towards the threshold, tower
   beacons, the Foreign Jail searchlight sweeping the yard. Lit windows,
   torches and St. Peter's rooftop candles live in their own materials and
   ramp with the same `lights` value.

   Patch 4B (realistic night): glow comes only from real light sources —
   lanterns, windows, runway lights, small lamps (the Golden Gate's deck
   lamps) and subtle beacon tips (aviation red on tall towers). Monuments
   no longer glow as a whole; each gets a very gentle warm floodlit wash
   from two low uplights at its foot, so its silhouette stays readable.
   ============================================================================ */

import * as THREE from 'three';
import { darkBrass, nightGlow } from './materials.js';
import { softDot } from './textures.js';

function glowPoints(positions, colorHex, size) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions.flatMap((p) => [p.x, p.y, p.z]), 3));
  const colors = new Float32Array(positions.length * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    map: softDot(),
    size,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: colorHex,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

/**
 * @param {object} board
 * @param {ReturnType<import('./layout.js').buildLayout>} layout
 * @param {{anchors:{runways:any[], beacons:any[], candles:any[]}}} landmarks
 */
export function createNightLights(board, layout, landmarks) {
  const group = new THREE.Group();
  group.name = 'night-lights';
  const { runways, beacons, lamps = [], uplights = [] } = landmarks.anchors;

  // Lanterns along the board's outer edge, one at every other tile boundary.
  const lanternTops = [];
  const post = new THREE.CylinderGeometry(0.04, 0.06, 1.1, 6);
  post.translate(0, 0.55, 0);
  const head = new THREE.BoxGeometry(0.2, 0.26, 0.2);
  head.translate(0, 1.22, 0);
  const postMat = darkBrass();
  const headMat = nightGlow(0x3a2a14, { peak: 2.8, color: 0xffb35a });
  // Patch 2: on the tile boundaries (never in a tile's line of sight to its monument), a little smaller.
  const LANTERN_SCALE = 0.8;
  const lanternSpots = layout.tiles.filter((t, i) => !t.isCorner && i % 2 === 0);
  const posts = new THREE.InstancedMesh(post, postMat, lanternSpots.length);
  const heads = new THREE.InstancedMesh(head, headMat, lanternSpots.length);
  const m = new THREE.Matrix4();
  lanternSpots.forEach((t, i) => {
    const edge = t.width / 2;
    const p = {
      x: t.outerEdgeMid.x + t.outward.x * 0.4 + t.tangent.x * edge,
      z: t.outerEdgeMid.z + t.outward.z * 0.4 + t.tangent.z * edge,
    };
    m.makeScale(LANTERN_SCALE, LANTERN_SCALE, LANTERN_SCALE).setPosition(p.x, 0, p.z);
    posts.setMatrixAt(i, m);
    heads.setMatrixAt(i, m);
    lanternTops.push(new THREE.Vector3(p.x, 1.22 * LANTERN_SCALE, p.z));
  });
  posts.castShadow = true;
  group.add(posts, heads);
  const lanternGlow = glowPoints(lanternTops, 0xffb35a, 1.6);
  group.add(lanternGlow);

  // Runway edge lights (chasing towards the far end) and beacons.
  const runwayGlow = runways.length ? glowPoints(runways.map((r) => r.position), 0xffffff, 0.7) : null;
  if (runwayGlow) group.add(runwayGlow);
  // Patch 3: small, tight halos, so a beacon never spills over a neighbouring tile.
  const beaconGlow = beacons.length ? glowPoints(beacons.map((b) => b.position), 0xffffff, 0.5) : null;
  if (beaconGlow) group.add(beaconGlow);

  // Patch 4B: small warm lamps (bridge deck lamps …) and the soft uplight wash at monument feet.
  const lampGlow = lamps.length ? glowPoints(lamps.map((l) => l.position), 0xffd9a0, 0.45) : null;
  if (lampGlow) group.add(lampGlow);
  const upGlow = uplights.length ? glowPoints(uplights.map((u) => u.position), 0xffc489, uplights.reduce((s, u) => s + u.size, 0) / uplights.length) : null;
  if (upGlow) group.add(upGlow);

  // Searchlight beams (Foreign Jail).
  const beams = beacons
    .filter((b) => b.searchlight)
    .map((b) => {
      const geo = new THREE.ConeGeometry(1.4, 7, 16, 1, true);
      geo.translate(0, -3.5, 0);
      geo.rotateX(-Math.PI / 2.6);
      const mat = new THREE.MeshBasicMaterial({ color: 0xfff4d0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const beam = new THREE.Mesh(geo, mat);
      beam.position.copy(b.position);
      group.add(beam);
      return beam;
    });

  const white = new THREE.Color(1, 0.96, 0.85);
  const tmp = new THREE.Color();

  return {
    group,
    update(cycle, time) {
      const on = cycle.lights;
      group.visible = on > 0.01;
      if (!group.visible) return;
      const lc = lanternGlow.geometry.attributes.color;
      for (let i = 0; i < lc.count; i += 1) {
        const flick = 0.85 + 0.15 * Math.sin(time * 9 + i * 1.3);
        lc.setXYZ(i, on * flick, on * flick * 0.85, on * flick * 0.6);
      }
      lc.needsUpdate = true;
      if (runwayGlow) {
        const rc = runwayGlow.geometry.attributes.color;
        runways.forEach((r, i) => {
          const chase = (time * 1.6 - r.order * 0.25) % 3;
          const k = chase > 0 && chase < 0.4 ? 1.6 : 0.55;
          tmp.copy(white).multiplyScalar(on * k);
          rc.setXYZ(i, tmp.r, tmp.g, tmp.b);
        });
        rc.needsUpdate = true;
      }
      if (beaconGlow) {
        const bc = beaconGlow.geometry.attributes.color;
        beacons.forEach((b, i) => {
          const vis = b.site !== undefined && landmarks.siteVisibility ? landmarks.siteVisibility(b.site) : 1;
          tmp.set(b.color);
          const blink = b.blink ? (Math.sin(time * 3 + i) > 0.3 ? 1 : 0.1) : 0.6 + 0.4 * Math.sin(time * 2 + i);
          tmp.multiplyScalar(on * blink * vis);
          bc.setXYZ(i, tmp.r, tmp.g, tmp.b);
        });
        bc.needsUpdate = true;
      }
      if (lampGlow) {
        const c = lampGlow.geometry.attributes.color;
        lamps.forEach((l, i) => {
          const vis = l.site !== undefined && landmarks.siteVisibility ? landmarks.siteVisibility(l.site) : 1;
          c.setXYZ(i, on * 0.95 * vis, on * 0.82 * vis, on * 0.6 * vis);
        });
        c.needsUpdate = true;
      }
      if (upGlow) {
        // A faint, steady wash — only illuminating whichever monument is currently raised on its Hero Stage.
        const c = upGlow.geometry.attributes.color;
        uplights.forEach((u, i) => {
          const vis = u.site !== undefined && landmarks.siteVisibility ? landmarks.siteVisibility(u.site) : 1;
          c.setXYZ(i, on * 0.22 * vis, on * 0.16 * vis, on * 0.1 * vis);
        });
        c.needsUpdate = true;
      }
      beams.forEach((beam, i) => {
        beam.rotation.y = time * 0.5 + i;
        beam.material.opacity = on * 0.12;
      });
    },
    dispose() {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.isPoints || (o.isMesh && o.material.blending === THREE.AdditiveBlending)) o.material.dispose();
      });
    },
  };
}

