/* ============================================================================
   FORMULA FRENZY — 3D WORLD CONTROLLER
   - Unbounded infinite 360°+ look-around in 1st-Person and 3rd-Person views
   - Clicking any camera button (new or already active) always resets that view
   - Crisp floating 3D Driver Map Pins above every car (toggleable)
   - Smooth slower car interpolation along the banked asymmetric spline
   ============================================================================ */

import * as THREE from 'three';
import { BOARD_SIZE } from '../config/rules.js';
import { FORMULA_BOARD } from '../engine/boardBuilder.js';
import { buildTerrainGroup } from './terrain.js';
import { buildTrackSystem, getTrackFrame } from './trackMesh.js';
import { buildAllTracksideProps } from './tracksideProps.js';
import { createNightLights } from './nightLights.js';
import { buildCarModel } from './carModels.js';
import { createSkyAndWeather } from './skyAndWeather.js';

function shortestWrapDelta(fromS, toS) {
  let d = toS - fromS;
  if (d > 0.5) d -= 1;
  if (d < -0.5) d += 1;
  return d;
}

/** Build a crisp floating 3D teardrop pin badge for a driver. */
function buildDriverPinSprite(name, colorHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 112;
  const ctx = c.getContext('2d');

  // Rounded dark pill body
  const pillX = 16;
  const pillY = 12;
  const pillW = 224;
  const pillH = 60;
  const r = 28;
  ctx.beginPath();
  ctx.moveTo(pillX + r, pillY);
  ctx.lineTo(pillX + pillW - r, pillY);
  ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + r);
  ctx.lineTo(pillX + pillW, pillY + pillH - r);
  ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - r, pillY + pillH);
  ctx.lineTo(pillX + r, pillY + pillH);
  ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillH - r);
  ctx.lineTo(pillX, pillY + r);
  ctx.quadraticCurveTo(pillX, pillY, pillX + r, pillY);
  ctx.closePath();

  ctx.fillStyle = 'rgba(11, 14, 20, 0.92)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = colorHex;
  ctx.stroke();

  // Pointer triangle below pill
  ctx.beginPath();
  ctx.moveTo(114, 72);
  ctx.lineTo(142, 72);
  ctx.lineTo(128, 102);
  ctx.closePath();
  ctx.fillStyle = colorHex;
  ctx.fill();

  // Driver color dot + name
  ctx.beginPath();
  ctx.arc(48, 42, 11, 0, Math.PI * 2);
  ctx.fillStyle = colorHex;
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(name || 'Driver').slice(0, 10), 70, 43);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.center.set(0.5, 0);
  return sprite;
}

export function createFormulaWorld(container, initialState, { onSelectTile, onSkyStage } = {}) {
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 1350);

  const sky = createSkyAndWeather(scene);
  const terrainData = buildTerrainGroup();
  const track = buildTrackSystem(FORMULA_BOARD);
  const { group: propsGroup, uplightPositions } = buildAllTracksideProps();
  const nightLights = createNightLights(track.lightAnchors, uplightPositions);
  scene.add(terrainData.group, track.group, propsGroup, nightLights.group);

  // Build 8 sculpted 3D car models + floating Driver Map Pins
  const carEntries = {};
  const carsGroup = new THREE.Group();
  const pinsGroup = new THREE.Group();
  for (const p of initialState.players) {
    const model = buildCarModel(p.car, p.colorHex);
    const pin = buildDriverPinSprite(p.name, p.colorHex);
    carsGroup.add(model);
    pinsGroup.add(pin);
    const startS = (p.position + 0.5) / BOARD_SIZE;
    carEntries[p.id] = {
      playerId: p.id,
      model,
      pin,
      currentS: startS,
      targetS: startS,
      laneOffset: 0,
      bankrupt: p.bankrupt,
    };
  }
  scene.add(carsGroup, pinsGroup);

  let latestState = initialState;
  let cameraMode = 'overview'; // 'overview' | 'chase' | 'cockpit'
  let showPins = true;
  let lastStageName = '';

  // Overview orbit + unbounded 1st/3rd person look-around offsets
  const orbit = {
    yaw: 0.1,
    pitch: 0.48,
    distance: 275,
    targetX: 0,
    targetY: 3,
    targetZ: -4,
  };
  const pov = {
    yaw: 0, // UNBOUNDED infinite spin (360°, 380°, 720°+!)
    pitch: 0,
    chaseDist: 15.5,
  };

  const camSmoothPos = new THREE.Vector3(28, 136, 245);
  const camSmoothLook = new THREE.Vector3(0, 3, -4);

  function resetOverview() {
    orbit.yaw = 0.1;
    orbit.pitch = 0.48;
    orbit.distance = 275;
    orbit.targetX = 0;
    orbit.targetY = 3;
    orbit.targetZ = -4;
  }

  function resetPov() {
    pov.yaw = 0;
    pov.pitch = 0;
    pov.chaseDist = 15.5;
  }

  // Pointer orbit / unbounded POV look / zoom / click-to-inspect
  let dragging = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;
  let dragButton = 0;
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const onPointerDown = (e) => {
    dragging = true;
    dragMoved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    dragButton = e.button;
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.hypot(dx, dy) > 3) dragMoved = true;
    lastX = e.clientX;
    lastY = e.clientY;

    if (cameraMode === 'overview') {
      if (dragButton === 2 || e.shiftKey) {
        const panSpeed = orbit.distance * 0.0014;
        const sinY = Math.sin(orbit.yaw);
        const cosY = Math.cos(orbit.yaw);
        orbit.targetX = Math.max(-150, Math.min(150, orbit.targetX - (dx * cosY + dy * sinY) * panSpeed));
        orbit.targetZ = Math.max(-120, Math.min(120, orbit.targetZ - (-dx * sinY + dy * cosY) * panSpeed));
      } else {
        // Infinite horizontal spin in Overview too!
        orbit.yaw -= dx * 0.0065;
        orbit.pitch = Math.max(0.16, Math.min(1.4, orbit.pitch + dy * 0.0055));
      }
    } else {
      // Unbounded 360°+ look-around in BOTH 3rd Person & 1st Person!
      pov.yaw -= dx * 0.007;
      pov.pitch = Math.max(-0.42, Math.min(0.95, pov.pitch + dy * 0.0055));
    }
  };

  const onPointerUp = (e) => {
    if (!dragMoved && onSelectTile) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(track.hitMeshes, false);
      if (hits.length > 0 && hits[0].object.userData?.tileIndex !== undefined) {
        onSelectTile(hits[0].object.userData.tileIndex);
      }
    }
    dragging = false;
  };

  const onWheel = (e) => {
    e.preventDefault();
    if (cameraMode === 'overview') {
      orbit.distance = Math.max(55, Math.min(410, orbit.distance * (1 + e.deltaY * 0.0008)));
    } else if (cameraMode === 'chase') {
      pov.chaseDist = Math.max(8, Math.min(34, pov.chaseDist * (1 + e.deltaY * 0.0008)));
    }
  };

  const onContextMenu = (e) => e.preventDefault();

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
  renderer.domElement.addEventListener('contextmenu', onContextMenu);

  const onResize = () => {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const resizeObserver = new ResizeObserver(onResize);
  resizeObserver.observe(container);

  function updateState(nextState, animPositions) {
    latestState = nextState;
    const playersById = Object.fromEntries(nextState.players.map((p) => [p.id, p]));
    track.updateOwnershipAndUpgrades(nextState.ownership, playersById);

    const grouped = {};
    for (const p of nextState.players) {
      if (p.bankrupt) continue;
      const idx = animPositions?.[p.id] ?? p.position;
      if (!grouped[idx]) grouped[idx] = [];
      grouped[idx].push(p.id);
    }

    for (const p of nextState.players) {
      const entry = carEntries[p.id];
      if (!entry) continue;
      entry.bankrupt = p.bankrupt;
      entry.model.visible = !p.bankrupt;
      if (p.bankrupt) {
        entry.pin.visible = false;
        continue;
      }

      const idx = animPositions?.[p.id] ?? p.position;
      entry.targetS = (idx + 0.5) / BOARD_SIZE;
      const peers = grouped[idx] || [p.id];
      const rank = peers.indexOf(p.id);
      entry.laneOffset = peers.length === 1 ? 0 : (rank - (peers.length - 1) / 2) * 2.4;
    }
  }

  updateState(initialState);

  const matBasis = new THREE.Matrix4();
  const vRight = new THREE.Vector3();
  const vUp = new THREE.Vector3();
  const vFwd = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();
  const desiredCamLook = new THREE.Vector3();

  let rafId = 0;
  let prevTime = performance.now();
  const startClock = prevTime;

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    const elapsedSec = (now - startClock) / 1000;
    prevTime = now;

    // 1. Update calm, smooth car motion along the banked asymmetric spline
    for (const entry of Object.values(carEntries)) {
      if (entry.bankrupt) continue;
      const deltaS = shortestWrapDelta(entry.currentS, entry.targetS);
      if (Math.abs(deltaS) > 0.00008) {
        // Slower, smoother steering & gliding pace
        entry.currentS = (entry.currentS + deltaS * Math.min(1, dt * 5.2) + 1) % 1;
      } else {
        entry.currentS = entry.targetS;
      }

      const f = getTrackFrame(entry.currentS);
      const cx = f.x + f.rx * entry.laneOffset + f.ux * 0.16;
      const cy = f.y + f.ry * entry.laneOffset + f.uy * 0.16;
      const cz = f.z + f.rz * entry.laneOffset + f.uz * 0.16;
      entry.model.position.set(cx, cy, cz);

      vFwd.set(f.tx, f.ty, f.tz).normalize();
      vUp.set(f.ux, f.uy, f.uz).normalize();
      vRight.crossVectors(vUp, vFwd).normalize();
      vUp.crossVectors(vFwd, vRight).normalize();
      matBasis.makeBasis(vRight, vUp, vFwd);
      entry.model.quaternion.setFromRotationMatrix(matBasis);
    }

    // 2. Camera (Overview / 3rd-Person Chase with 360°+ orbit / 1st-Person Cockpit with 360°+ look)
    const activePlayer = latestState.players[latestState.currentTurnIndex];
    const activeCar = activePlayer ? carEntries[activePlayer.id] : null;

    if (cameraMode === 'overview' || !activeCar || activeCar.bankrupt) {
      const horiz = Math.cos(orbit.pitch) * orbit.distance;
      desiredCamPos.set(
        orbit.targetX + Math.sin(orbit.yaw) * horiz,
        orbit.targetY + Math.sin(orbit.pitch) * orbit.distance,
        orbit.targetZ + Math.cos(orbit.yaw) * horiz
      );
      desiredCamLook.set(orbit.targetX, orbit.targetY, orbit.targetZ);
      camSmoothPos.lerp(desiredCamPos, Math.min(1, dt * 8));
      camSmoothLook.lerp(desiredCamLook, Math.min(1, dt * 8));
    } else if (cameraMode === 'chase') {
      const f = getTrackFrame(activeCar.currentS);
      const pos = activeCar.model.position;
      // Base heading looks behind the car; pov.yaw spins infinitely 360°+ around the car!
      const baseAngle = Math.atan2(-f.tx, -f.tz) + pov.yaw;
      const elevAngle = Math.max(0.12, Math.min(1.18, 0.34 + pov.pitch));
      const horiz = Math.cos(elevAngle) * pov.chaseDist;

      desiredCamPos.set(
        pos.x + Math.sin(baseAngle) * horiz,
        pos.y + Math.sin(elevAngle) * pov.chaseDist + 1.2,
        pos.z + Math.cos(baseAngle) * horiz
      );
      desiredCamLook.set(pos.x, pos.y + 1.4, pos.z);
      camSmoothPos.lerp(desiredCamPos, Math.min(1, dt * 7));
      camSmoothLook.lerp(desiredCamLook, Math.min(1, dt * 8));
    } else {
      // 1st-Person Cockpit: mounted above helmet; pov.yaw spins infinitely 360°+ in every direction!
      const f = getTrackFrame(activeCar.currentS);
      const pos = activeCar.model.position;
      const eyeX = pos.x + f.tx * 0.3 + f.ux * 1.65;
      const eyeY = pos.y + f.ty * 0.3 + f.uy * 1.65;
      const eyeZ = pos.z + f.tz * 0.3 + f.uz * 1.65;

      const lookYaw = Math.atan2(f.tx, f.tz) + pov.yaw;
      const lookPitch = Math.max(-0.4, Math.min(0.85, -pov.pitch * 0.85));
      const cosP = Math.cos(lookPitch);

      desiredCamPos.set(eyeX, eyeY, eyeZ);
      desiredCamLook.set(
        eyeX + Math.sin(lookYaw) * cosP * 28,
        eyeY + Math.sin(lookPitch) * 28,
        eyeZ + Math.cos(lookYaw) * cosP * 28
      );
      camSmoothPos.lerp(desiredCamPos, Math.min(1, dt * 12));
      camSmoothLook.lerp(desiredCamLook, Math.min(1, dt * 12));
    }

    camera.position.copy(camSmoothPos);
    camera.lookAt(camSmoothLook);

    // 3. Position & scale floating 3D Driver Map Pins
    for (const entry of Object.values(carEntries)) {
      if (entry.bankrupt || !showPins) {
        entry.pin.visible = false;
        continue;
      }
      // Hide active driver's own pin in 1st-person cockpit so windshield stays clear
      if (cameraMode === 'cockpit' && activePlayer?.id === entry.playerId) {
        entry.pin.visible = false;
        continue;
      }
      entry.pin.visible = true;
      const p = entry.model.position;
      const dist = camera.position.distanceTo(p);
      const pinScale = Math.max(4.2, Math.min(18, dist * 0.068));
      const bob = Math.sin(elapsedSec * 2.5 + entry.currentS * 12) * 0.35;
      entry.pin.position.set(p.x, p.y + 2.4 + bob, p.z);
      entry.pin.scale.set(pinScale, pinScale * (112 / 256), 1);
    }

    // 4. Sky, night illumination, car lights & rain
    const weatherStage = latestState.settings.weather ? latestState.weather.stage : 'clear';
    const { nightAmount, wetAmount, stageName } = sky.update(dt, weatherStage, camera.position);
    if (stageName !== lastStageName) {
      lastStageName = stageName;
      onSkyStage?.(stageName);
    }

    track.setWetness(wetAmount);
    track.setNightGlow(nightAmount);
    nightLights.update(nightAmount, elapsedSec);
    terrainData.update(dt, nightAmount);

    for (const entry of Object.values(carEntries)) {
      const { headMat, tailMat } = entry.model.userData || {};
      if (headMat) headMat.emissiveIntensity = 0.25 + nightAmount * 2.1 + wetAmount * 0.55;
      if (tailMat) tailMat.emissiveIntensity = 0.45 + nightAmount * 1.6 + wetAmount * 0.95;
    }

    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(animate);

  return {
    updateState,
    setCameraMode(mode) {
      // Clicking ANY view (new OR already active) ALWAYS resets that view cleanly!
      cameraMode = mode;
      if (mode === 'overview') resetOverview();
      else resetPov();
    },
    setTimePreset(preset) {
      sky.setTimePreset(preset);
    },
    setOwnershipGlow(enabled) {
      track.setOwnershipGlow(enabled);
    },
    setShowPins(enabled) {
      showPins = Boolean(enabled);
    },
    setShadows(enabled) {
      renderer.shadowMap.enabled = Boolean(enabled);
      sky.setShadows(enabled);
    },
    resetOverview,
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.dispose();
    },
  };
}
