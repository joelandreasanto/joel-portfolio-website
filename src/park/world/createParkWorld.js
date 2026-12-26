/* ============================================================================
   ZEN 3D PARK — MAIN THREE.JS WORLD ENGINE
   - Modern three@0.187 renderer (ACESFilmicToneMapping, SRGBColorSpace, PCFShadowMap)
   - Click/Tap-to-Walk + WASD/Arrows (+ Shift jog) + 360° Orbit + Scroll/Pinch Zoom
   - Smooth wall/pond sliding collision + articulated 1.78m visitor avatar
   ============================================================================ */

import * as THREE from 'three';
import { isWalkablePoint, findNearbyLandmark } from '../parkConfig.js';
import { createParkMaterials } from './parkMaterials.js';
import { createParkSkyAndLighting } from './parkSky.js';
import { createParkGrounds } from './parkGround.js';
import { createParkFountain } from './parkFountain.js';
import { createParkVegetation } from './parkVegetation.js';
import { createParkBuildings } from './parkBuildings.js';

/**
 * Clean, realistic-height (~1.78m) stylized park visitor avatar with walking stride.
 */
function buildVisitorAvatar() {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x2a5464, roughness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.4 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0x252c36, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1d4ba, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2b22, roughness: 0.8 });

  // Legs with hip pivots for natural walking stride
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.76, 0);
  const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.76, 10), trouserMat);
  lLegMesh.position.y = -0.38;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);
  g.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.76, 0);
  const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.76, 10), trouserMat);
  rLegMesh.position.y = -0.38;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);
  g.add(rightLeg);

  // Coat torso + subtle teal scarf collar
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.7, 14), coatMat);
  torso.position.y = 1.08;
  torso.castShadow = true;
  g.add(torso);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 8, 16), accentMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.43;
  g.add(scarf);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.29, 1.36, 0);
  const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.56, 8), coatMat);
  lArmMesh.position.y = -0.26;
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);
  g.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.29, 1.36, 0);
  const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.56, 8), coatMat);
  rArmMesh.position.y = -0.26;
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);
  g.add(rightArm);

  // Head + hair cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat);
  head.position.y = 1.62;
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 1.64, -0.02);
  g.add(hair);

  return { group: g, leftLeg, rightLeg, leftArm, rightArm };
}

export function createParkWorld(container, options) {
  const { shortLabels, onEnterLandmark, onNearbyChange, onAvatarUpdate, onPitchChange } = options;

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight - 64;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 680);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // Assemble all modular world systems
  const materials = createParkMaterials();
  const sky = createParkSkyAndLighting(scene);
  const grounds = createParkGrounds(scene, materials.mat);
  const fountain = createParkFountain(scene, materials.mat);
  const vegetation = createParkVegetation(scene);
  const buildings = createParkBuildings(
    scene,
    materials.mat,
    shortLabels,
    materials.trackTex,
    materials.trackMat
  );

  // Visitor Avatar starts on the south side of the central plaza facing North toward the fountain & ETH
  const avatar = buildVisitorAvatar();
  avatar.group.position.set(0, 0.14, 12.6);
  avatar.group.rotation.y = Math.PI;
  scene.add(avatar.group);

  // Click-to-Walk Ground Target Marker
  const targetMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.88, 28),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    })
  );
  targetMarker.rotation.x = -Math.PI / 2;
  targetMarker.position.y = 0.2;
  targetMarker.visible = false;
  scene.add(targetMarker);

  // Camera state (yaw=0 places camera south of avatar looking North across the fountain toward ETH)
  const camState = { yaw: 0, pitch: 0.34, dist: 21 };
  const targetCamPos = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();

  // Initialize camera smoothly right behind avatar so there's zero first-frame jump
  camera.position.set(0, 2.2 + Math.sin(camState.pitch) * camState.dist, 12.6 + Math.cos(camState.pitch) * camState.dist);
  camera.lookAt(0, 2.4, 12.6);

  // Input state
  const keys = new Set();
  let walkTarget = null;
  let dragging = false;
  let moved = false;
  let prevX = 0;
  let prevY = 0;
  let pinchDist = null;
  let lastNearby = null;
  let walkCycle = 0;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      keys.add(k);
      if (k !== 'shift') {
        walkTarget = null;
        targetMarker.visible = false;
      }
    } else if (k === 'enter' && lastNearby) {
      onEnterLandmark(lastNearby);
    }
  };

  const onKeyUp = (e) => {
    keys.delete(e.key.toLowerCase());
  };

  const onBlur = () => {
    keys.clear();
    dragging = false;
  };

  const onPointerDown = (e) => {
    if (e.pointerType === 'touch' && pinchDist !== null) return;
    dragging = true;
    moved = false;
    prevX = e.clientX;
    prevY = e.clientY;
  };

  const onPointerMove = (e) => {
    if (!dragging || pinchDist !== null) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
    camState.yaw -= dx * 0.0056;
    const nextPitch = Math.max(-0.26, Math.min(1.32, camState.pitch + dy * 0.0048));
    camState.pitch = nextPitch;
    onPitchChange(Math.round((nextPitch * 180) / Math.PI));
    prevX = e.clientX;
    prevY = e.clientY;
  };

  const onPointerUp = (e) => {
    if (!moved && pinchDist === null) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(buildings.clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData?.buildingId) {
        onEnterLandmark(hits[0].object.userData.buildingId);
      } else {
        const groundHits = raycaster.intersectObject(grounds.ground);
        if (groundHits.length > 0) {
          const pt = groundHits[0].point;
          if (isWalkablePoint(pt.x, pt.z)) {
            walkTarget = { x: pt.x, z: pt.z };
            targetMarker.position.set(pt.x, 0.2, pt.z);
            targetMarker.visible = true;
          }
        }
      }
    }
    dragging = false;
  };

  const onWheel = (e) => {
    e.preventDefault();
    camState.dist = Math.max(6.5, Math.min(92, camState.dist + e.deltaY * 0.025));
  };

  const onTouchStart = (e) => {
    if (e.touches.length === 2) {
      dragging = false;
      moved = true;
      pinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  };

  const onTouchMove = (e) => {
    if (e.touches.length === 2 && pinchDist !== null) {
      e.preventDefault();
      const nextDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      camState.dist = Math.max(6.5, Math.min(92, camState.dist + (pinchDist - nextDist) * 0.09));
      pinchDist = nextDist;
    }
  };

  const onTouchEnd = (e) => {
    if (e.touches.length < 2) pinchDist = null;
  };

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight - 64;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  const dom = renderer.domElement;
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  dom.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: false });
  dom.addEventListener('touchstart', onTouchStart, { passive: true });
  dom.addEventListener('touchmove', onTouchMove, { passive: false });
  dom.addEventListener('touchend', onTouchEnd);
  window.addEventListener('resize', onResize);

  let animId = 0;
  let frame = 0;
  let lastTime = performance.now();

  const animate = (now) => {
    animId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const tSec = now * 0.001;
    frame++;

    // Keyboard movement relative to camera yaw
    let moveForward = 0;
    let moveRight = 0;
    if (keys.has('w') || keys.has('arrowup')) moveForward += 1;
    if (keys.has('s') || keys.has('arrowdown')) moveForward -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveRight += 1;
    if (keys.has('a') || keys.has('arrowleft')) moveRight -= 1;

    const baseSpeed = keys.has('shift') ? 26.0 : 16.5; // units per second (brisk comfortable pace for a grand park)
    const stepDist = baseSpeed * dt;
    let vx = 0;
    let vz = 0;

    if (moveForward !== 0 || moveRight !== 0) {
      const fx = -Math.sin(camState.yaw);
      const fz = -Math.cos(camState.yaw);
      const rx = Math.cos(camState.yaw);
      const rz = -Math.sin(camState.yaw);
      vx = fx * moveForward + rx * moveRight;
      vz = fz * moveForward + rz * moveRight;
      const len = Math.hypot(vx, vz) || 1;
      vx = (vx / len) * stepDist;
      vz = (vz / len) * stepDist;
    } else if (walkTarget) {
      const dx = walkTarget.x - avatar.group.position.x;
      const dz = walkTarget.z - avatar.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.6) {
        walkTarget = null;
        targetMarker.visible = false;
      } else {
        const move = Math.min(stepDist * 1.15, dist);
        vx = (dx / dist) * move;
        vz = (dz / dist) * move;
        targetMarker.scale.setScalar(0.92 + Math.sin(tSec * 5.2) * 0.14);
      }
    }

    let isMoving = false;
    if (vx !== 0 || vz !== 0) {
      const curX = avatar.group.position.x;
      const curZ = avatar.group.position.z;
      const nextX = curX + vx;
      const nextZ = curZ + vz;

      if (isWalkablePoint(nextX, nextZ)) {
        avatar.group.position.x = nextX;
        avatar.group.position.z = nextZ;
        isMoving = true;
      } else if (isWalkablePoint(nextX, curZ)) {
        avatar.group.position.x = nextX;
        isMoving = true;
      } else if (isWalkablePoint(curX, nextZ)) {
        avatar.group.position.z = nextZ;
        isMoving = true;
      } else if (walkTarget) {
        // Blocked while auto-walking: stop cleanly
        walkTarget = null;
        targetMarker.visible = false;
      }

      if (isMoving) {
        avatar.group.rotation.y = Math.atan2(vx, vz);
      }
    }

    // Subtle avatar stride & height elevation over stone plaza
    const groundOffset = Math.hypot(avatar.group.position.x, avatar.group.position.z) < 15.8 ? 0.14 : 0.08;
    if (isMoving) {
      walkCycle += dt * (keys.has('shift') ? 13 : 9.5);
      const swing = Math.sin(walkCycle) * 0.45;
      avatar.leftLeg.rotation.x = swing;
      avatar.rightLeg.rotation.x = -swing;
      avatar.leftArm.rotation.x = -swing * 0.7;
      avatar.rightArm.rotation.x = swing * 0.7;
      avatar.group.position.y = groundOffset + Math.abs(Math.sin(walkCycle)) * 0.06;
    } else {
      avatar.leftLeg.rotation.x *= 0.82;
      avatar.rightLeg.rotation.x *= 0.82;
      avatar.leftArm.rotation.x *= 0.82;
      avatar.rightArm.rotation.x *= 0.82;
      avatar.group.position.y = groundOffset;
    }

    // Update animated world layers
    sky.update(tSec);
    grounds.update(tSec);
    fountain.update(tSec);
    vegetation.update(tSec);
    buildings.update(tSec);

    // Smooth Orbit Camera (supports upward tilt down to -15° without ever clipping ground)
    const horiz = Math.cos(camState.pitch) * camState.dist;
    const upwardTilt = Math.max(0, -camState.pitch);
    const lookH =
      2.0 +
      Math.max(0, (0.35 - Math.max(0, camState.pitch)) * 4.5) +
      Math.sin(upwardTilt) * camState.dist * 1.15;
    const camY =
      camState.pitch >= 0
        ? Math.max(1.35, 1.85 + Math.sin(camState.pitch) * camState.dist)
        : Math.max(1.22, 1.85 - Math.sin(upwardTilt) * 2.2);
    targetCamPos.set(
      avatar.group.position.x + Math.sin(camState.yaw) * horiz,
      camY,
      avatar.group.position.z + Math.cos(camState.yaw) * horiz
    );
    camera.position.lerp(targetCamPos, 0.14);
    lookTarget.set(avatar.group.position.x, lookH, avatar.group.position.z);
    camera.lookAt(lookTarget);

    // Proximity landmark detection
    const nearId = findNearbyLandmark(avatar.group.position.x, avatar.group.position.z);
    if (nearId !== lastNearby) {
      lastNearby = nearId;
      onNearbyChange(nearId);
    }
    if (frame % 5 === 0) {
      onAvatarUpdate({
        x: avatar.group.position.x,
        z: avatar.group.position.z,
        yaw: camState.yaw,
      });
    }

    renderer.render(scene, camera);
  };

  animId = requestAnimationFrame(animate);

  return {
    setCameraPreset(pitchRad, distVal) {
      camState.pitch = pitchRad;
      camState.dist = distVal;
      onPitchChange(Math.round((pitchRad * 180) / Math.PI));
    },
    walkTo(x, z) {
      if (isWalkablePoint(x, z)) {
        walkTarget = { x, z };
        targetMarker.position.set(x, 0.2, z);
        targetMarker.visible = true;
      }
    },
    dispose() {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', onResize);
      fountain.dispose();
      vegetation.dispose();
      buildings.dispose();
      materials.dispose();
      renderer.dispose();
    },
  };
}
