/* ============================================================================
   MOUNTAIN MADNESS — REAL-TIME 3D CASTLE THRONE ROOM (SHIFTING RELIC HUNT)
   - Walk continuously with WASD / Arrow Keys OR click floor/props to run there!
   - Monument-Valley pastel marble hall with coral royal carpet, tall arched
     windows above the clouds, and 8 sculpted interactive 3D props
   - Real-time Warm/Cold proximity aura guiding you toward the hidden Royal Relic
   - Press E / Space or click nearby prop to inspect (beware decoy trapdoors!)
   ============================================================================ */

import * as THREE from 'three';
import { THRONE_PROPS } from '../data/mountainConfig.js';
import { mountainAudio } from '../audio/mountainAudio.js';

function buildThronePropMesh(prop) {
  const g = new THREE.Group();
  g.position.set(prop.x, 0, prop.z);

  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.28, metalness: 0.78 });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: '#f8f2e8', roughness: 0.45 });
  const coralMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.55 });
  const skyMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#854d27', roughness: 0.6 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.85 });

  if (prop.id.startsWith('chest')) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 1.25), prop.id.includes('left') ? woodMat : ivoryMat);
    body.position.y = 0.55;
    body.castShadow = true;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.92, 12, 1, false, 0, Math.PI), goldMat);
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 1.1;
    lid.castShadow = true;
    g.add(body, lid);
  } else if (prop.id.startsWith('armor')) {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.4, 12), ivoryMat);
    plinth.position.y = 0.2;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.5, 10), steelMat);
    torso.position.y = 1.15;
    torso.castShadow = true;
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), steelMat);
    helm.position.y = 2.15;
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 8), coralMat);
    plume.position.set(0, 2.65, -0.1);
    g.add(plinth, torso, helm, plume);
  } else if (prop.id === 'throne') {
    const dais = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 3.2), ivoryMat);
    dais.position.y = 0.28;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 1.6), goldMat);
    seat.position.y = 1.1;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.4, 0.42), goldMat);
    back.position.set(0, 2.4, -0.68);
    back.castShadow = true;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 1.35), coralMat);
    cushion.position.set(0, 1.72, 0.05);
    g.add(dais, seat, back, cushion);
  } else if (prop.id.startsWith('banner')) {
    const mat = prop.id.includes('left') ? coralMat : skyMat;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 8), goldMat);
    pole.position.y = 2.2;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.2, 0.14), mat);
    cloth.position.set(0, 2.35, 0.15);
    cloth.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.18), goldMat);
    trim.position.set(0, 0.8, 0.16);
    g.add(pole, cloth, trim);
  } else {
    // Carved Marble Pedestal & Urn
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 1.4, 14), ivoryMat);
    ped.position.y = 0.7;
    ped.castShadow = true;
    const urn = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), skyMat);
    urn.scale.set(1, 1.35, 1);
    urn.position.y = 2.05;
    urn.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 8, 16), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 2.75;
    g.add(ped, urn, rim);
  }

  // Interactive glowing ground ring around prop
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.4, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);

  g.userData = { propId: prop.id, label: prop.label, ring, ringMat };
  return g;
}

export function createThroneRoomWorld(
  container,
  { player, relicPropId, inspectedPropIds = [], onInspectProp, onProximityUpdate }
) {
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2d2546');
  scene.fog = new THREE.FogExp2('#2d2546', 0.018);

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.3, 120);

  // Warm Pastel Monument-Valley Throne Room Lighting
  scene.add(new THREE.HemisphereLight('#fef3c7', '#4c3a6e', 1.05));
  const dir = new THREE.DirectionalLight('#fff5dc', 1.9);
  dir.position.set(10, 18, 12);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.camera.left = -14;
  dir.shadow.camera.right = 14;
  dir.shadow.camera.top = 14;
  dir.shadow.camera.bottom = -14;
  dir.shadow.radius = 2.0;
  scene.add(dir);

  // Pastel Marble Floor + Coral Royal Carpet + Vaulted Arches
  const floorMat = new THREE.MeshStandardMaterial({ color: '#ece3d5', roughness: 0.38 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.6, 22), floorMat);
  floor.position.y = -0.3;
  floor.receiveShadow = true;
  scene.add(floor);

  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.06, 17.5),
    new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.8 })
  );
  carpet.position.set(0, 0.03, 0.2);
  carpet.receiveShadow = true;
  scene.add(carpet);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#dfd3c3', roughness: 0.6 });
  const skyPaneMat = new THREE.MeshBasicMaterial({ color: '#fda4af' });

  // Back & side Monument-Valley walls with glowing sunset-above-clouds arched windows!
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 0.8), wallMat);
  backWall.position.set(0, 6, -11);
  scene.add(backWall);
  for (const wx of [-6.5, 0, 6.5]) {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 0.3), skyPaneMat);
    pane.position.set(wx, 6.2, -10.52);
    scene.add(pane);
  }
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.8, 12, 22), wallMat);
    sw.position.set(side * 12, 6, 0);
    scene.add(sw);
    for (const wz of [-5, 3]) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.8, 3.2), skyPaneMat);
      sp.position.set(side * 11.52, 6.0, wz);
      scene.add(sp);
    }
  }

  // Interactive 8 Throne Room Props
  const propMeshes = THRONE_PROPS.map((p) => {
    const m = buildThronePropMesh(p);
    scene.add(m);
    return m;
  });

  const relicTarget = THRONE_PROPS.find((p) => p.id === relicPropId) || THRONE_PROPS[0];

  // Playable Cute Pastel Climber Avatar inside Throne Room
  const avatar = new THREE.Group();
  const cloak = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 1.6, 18),
    new THREE.MeshStandardMaterial({ color: player.cloak || '#fb7185', roughness: 0.4 })
  );
  cloak.position.y = 0.8;
  cloak.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#fff5e6', roughness: 0.45 })
  );
  head.position.y = 1.72;
  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.44, 0.95, 16),
    new THREE.MeshStandardMaterial({ color: player.hat || '#fff1f2', roughness: 0.35 })
  );
  hat.position.y = 2.38;
  const radarRingMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const radarRing = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.05, 24), radarRingMat);
  radarRing.rotation.x = -Math.PI / 2;
  radarRing.position.y = 0.06;
  avatar.add(cloak, head, hat, radarRing);
  avatar.position.set(0, 0, 8.2);
  scene.add(avatar);

  // Input Handling (WASD / Arrow keys + Click-to-Walk & Click-Prop-to-Inspect!)
  const keys = new Set();
  let clickTarget = null; // { x, z, autoInspectId }
  let inspectedSet = new Set(inspectedPropIds);
  let nearestProp = null;

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      keys.add(k);
      clickTarget = null;
    } else if ((k === 'e' || k === ' ') && nearestProp && !inspectedSet.has(nearestProp.id)) {
      e.preventDefault();
      onInspectProp?.(nearestProp.id);
    }
  };
  const onKeyUp = (e) => {
    keys.delete(e.key.toLowerCase());
  };

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const onPointerDown = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const propHits = raycaster.intersectObjects(propMeshes, true);
    if (propHits.length > 0) {
      let obj = propHits[0].object;
      while (obj && !obj.userData?.propId) obj = obj.parent;
      if (obj?.userData?.propId) {
        const pr = THRONE_PROPS.find((p) => p.id === obj.userData.propId);
        if (pr) {
          const dist = Math.hypot(avatar.position.x - pr.x, avatar.position.z - pr.z);
          if (dist <= 3.1 && !inspectedSet.has(pr.id)) {
            onInspectProp?.(pr.id);
          } else {
            clickTarget = { x: pr.x, z: pr.z, autoInspectId: pr.id };
          }
          return;
        }
      }
    }

    const floorHits = raycaster.intersectObject(floor, false);
    if (floorHits.length > 0) {
      const pt = floorHits[0].point;
      clickTarget = {
        x: Math.max(-10.2, Math.min(10.2, pt.x)),
        z: Math.max(-9.2, Math.min(9.2, pt.z)),
        autoInspectId: null,
      };
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  let rafId = 0;
  let prev = performance.now();
  let pulseAccum = 0;
  let uiAccum = 0;

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;

    // Real-time player movement
    let vx = 0;
    let vz = 0;
    if (keys.has('w') || keys.has('arrowup')) vz -= 1;
    if (keys.has('s') || keys.has('arrowdown')) vz += 1;
    if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
    if (keys.has('d') || keys.has('arrowright')) vx += 1;

    if (vx !== 0 || vz !== 0) {
      const len = Math.hypot(vx, vz) || 1;
      vx /= len;
      vz /= len;
    } else if (clickTarget) {
      const dx = clickTarget.x - avatar.position.x;
      const dz = clickTarget.z - avatar.position.z;
      const d = Math.hypot(dx, dz);
      if (clickTarget.autoInspectId && d < 2.4) {
        const idToInspect = clickTarget.autoInspectId;
        clickTarget = null;
        if (!inspectedSet.has(idToInspect)) {
          onInspectProp?.(idToInspect);
        }
      } else if (d < 0.35) {
        clickTarget = null;
      } else {
        vx = dx / d;
        vz = dz / d;
      }
    }

    const speed = 9.2;
    const moving = Math.hypot(vx, vz) > 0.05;
    if (moving) {
      avatar.position.x = Math.max(-10.2, Math.min(10.2, avatar.position.x + vx * speed * dt));
      avatar.position.z = Math.max(-9.2, Math.min(9.2, avatar.position.z + vz * speed * dt));
      avatar.rotation.y = Math.atan2(vx, vz);
      avatar.position.y = Math.abs(Math.sin(now * 0.015)) * 0.35;
    } else {
      avatar.position.y *= Math.max(0, 1 - dt * 10);
    }

    // Warm/Cold proximity to hidden Royal Relic
    const distRelic = Math.hypot(avatar.position.x - relicTarget.x, avatar.position.z - relicTarget.z);
    const warmth = Math.max(0, Math.min(1, 1 - (distRelic - 2.0) / 16.0));
    radarRingMat.color.set(
      warmth > 0.78 ? '#fb7185' : warmth > 0.5 ? '#fbbf24' : warmth > 0.28 ? '#34d399' : '#38bdf8'
    );
    radarRing.scale.setScalar(1 + Math.sin(now * (0.005 + warmth * 0.012)) * 0.14);

    pulseAccum += dt;
    const pulsePeriod = 1.6 - warmth * 1.15;
    if (pulseAccum >= pulsePeriod && moving) {
      pulseAccum = 0;
      mountainAudio.playRelicPulse(warmth);
    }

    // Find nearest inspectable prop
    let closest = null;
    let closestDist = 3.25;
    for (const pm of propMeshes) {
      const id = pm.userData.propId;
      const done = inspectedSet.has(id);
      const pr = THRONE_PROPS.find((p) => p.id === id);
      const d = Math.hypot(avatar.position.x - pr.x, avatar.position.z - pr.z);
      pm.userData.ringMat.color.set(done ? '#475569' : d < 3.25 ? '#34d399' : '#fde047');
      pm.userData.ringMat.opacity = done ? 0.25 : d < 3.25 ? 0.95 : 0.6;
      if (!done && d < closestDist) {
        closestDist = d;
        closest = pr;
      }
    }
    nearestProp = closest;

    uiAccum += dt;
    if (uiAccum > 0.12) {
      uiAccum = 0;
      onProximityUpdate?.({ warmth, nearestProp: closest });
    }

    // Smooth Monument-Valley angled follow camera
    const desiredCamX = avatar.position.x * 0.55;
    const desiredCamZ = avatar.position.z + 13.5;
    camera.position.x += (desiredCamX - camera.position.x) * Math.min(1, dt * 5);
    camera.position.y += (11.5 - camera.position.y) * Math.min(1, dt * 5);
    camera.position.z += (desiredCamZ - camera.position.z) * Math.min(1, dt * 5);
    camera.lookAt(avatar.position.x * 0.7, 1.4, avatar.position.z - 1.2);

    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(animate);

  return {
    updateInspected(ids) {
      inspectedSet = new Set(ids || []);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.dispose();
    },
  };
}
