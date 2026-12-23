/* ============================================================================
   COBBLECREST — LIVE 60 FPS 3D TOWN ARENA ENGINE
   - Supports BOTH Keyboard+Mouse AND Pure Keyboard steering cleanly
   - Toggleable 3rd-Person (with raycast wall pull-in!) & 1st-Person (`V`)
   - Interactive swinging doors (`E`), multi-story stairs, jumping (`Space`)
   - All 5 Modes: Free Roam, Tag/Catch, Hide & Seek (2.0s unobstructed center
     gaze lock!), Bow & Arrow (hold-to-draw feel-aim, zero crosshair!), & CTF!
   - Smart AI bots + smooth Firebase remote player interpolation!
   ============================================================================ */

import * as THREE from 'three';
import { TOWN_LAYOUT } from '../data/townLayout.js';
import {
  BOT_ROSTER_NAMES,
  PLAYER_PALETTE,
  createModeState,
  getCtfFlagBases,
  getWaypointsInRadius,
  pickBotGoal,
} from '../engine/townModes.js';
import { townAudio } from '../audio/townAudio.js';
import { buildCharacterRig } from './characterRig.js';
import { buildTownScene } from './townBuilder.js';
import {
  JUMP_SPEED,
  PLAYER_EYE_HEIGHT,
  findNearestDoor,
  hasLineOfSight,
  raycastTown,
  stepPlayerPhysics,
} from './townPhysics.js';
import { buildTownSky } from './townSky.js';

function createArrowMesh() {
  const g = new THREE.Group();
  // Crisp, clearly visible wooden arrow + bright crimson/white fletching + aerodynamic wind trail!
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 1.25, 7),
    new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.35, roughness: 0.4 })
  );
  shaft.rotation.x = Math.PI / 2;
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.085, 0.26, 7),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.8, roughness: 0.25 })
  );
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -0.68;
  const fletchH = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.03, 0.28),
    new THREE.MeshBasicMaterial({ color: '#fb7185' })
  );
  fletchH.position.z = 0.5;
  const fletchV = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.28, 0.28),
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );
  fletchV.position.z = 0.5;

  // Translucent pale-gold glowing wake ribbon trailing cleanly behind flying arrows!
  const trail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.01, 3.6, 6),
    new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  trail.rotation.x = Math.PI / 2;
  trail.position.z = 2.35;

  g.add(shaft, tip, fletchH, fletchV, trail);
  g.userData = { trail };
  return g;
}

function createFlagStandMesh(colorHex) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.65, 0.25, 20),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.35 })
  );
  base.position.y = 0.12;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 3.8, 8),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.55 })
  );
  pole.position.y = 1.9;
  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.9),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.6,
      side: THREE.DoubleSide,
    })
  );
  cloth.position.set(0.75, 3.25, 0);
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 22, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beacon.position.y = 11;
  g.add(base, pole, cloth, beacon);
  return { group: g, cloth, beacon };
}

export function createTownWorld(
  container,
  {
    playerId = 'local',
    playerName = 'Joel',
    modeId = 'roam',
    playRadius = 82,
    botCount = 4,
    isOnline = false,
    onHudUpdate,
    onLocalPose,
    onDoorToggle,
    onShootArrow,
    onPhaseChange,
  } = {}
) {
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#cfeaf9', 0.00072);
  const camera = new THREE.PerspectiveCamera(62, width / height, 0.18, 2400);

  const layout = TOWN_LAYOUT;
  const sky = buildTownSky(scene);
  const town = buildTownScene(scene, layout, playRadius);

  // Dynamic Door State Map (id -> boolean open)
  const doorStateMap = new Map();
  for (const d of layout.doors) doorStateMap.set(d.id, Boolean(d.defaultOpen));

  // CTF Flag Stand Visuals (visible only in `ctf` mode!)
  const flagStands = {
    red: createFlagStandMesh('#ef4444'),
    blue: createFlagStandMesh('#3b82f6'),
  };
  scene.add(flagStands.red.group, flagStands.blue.group);

  // Actors (Local Player + AI Bots + Optional Online Remote Players)
  const actors = new Map();
  const rigMap = new Map();

  function addActor({ id, name, color, team, isBot, isRemote, spawnIdx }) {
    const sp = layout.spawns[spawnIdx % layout.spawns.length];
    const actor = {
      id,
      name,
      color,
      team,
      isBot: Boolean(isBot),
      isRemote: Boolean(isRemote),
      x: sp.x,
      y: sp.y,
      z: sp.z,
      vy: 0,
      yaw: sp.yaw || 0,
      pitch: 0.08,
      speed: 0,
      onGround: true,
      drawPct: 0,
      targetX: sp.x,
      targetY: sp.y,
      targetZ: sp.z,
      targetYaw: sp.yaw || 0,
      botGoal: null,
      botRetarget: 0,
      botShootCd: 2.5 + Math.random() * 2.5,
      settledHide: false,
      stepTimer: 0,
    };
    actors.set(id, actor);
    const rig = buildCharacterRig({ name, color, team });
    rig.root.position.set(actor.x, actor.y, actor.z);
    scene.add(rig.root);
    rigMap.set(id, rig);
    return actor;
  }

  // Create Local Player
  addActor({
    id: playerId,
    name: playerName,
    color: PLAYER_PALETTE[0],
    team: 'red',
    isBot: false,
    isRemote: false,
    spawnIdx: 0,
  });

  // Create AI Bots (for solo play OR filling smaller lobbies!)
  const effectiveBots = isOnline ? Math.min(botCount, 3) : Math.max(0, botCount);
  for (let i = 0; i < effectiveBots; i += 1) {
    addActor({
      id: `bot_${i}`,
      name: BOT_ROSTER_NAMES[i % BOT_ROSTER_NAMES.length],
      color: PLAYER_PALETTE[(i + 1) % PLAYER_PALETTE.length],
      team: i % 2 === 0 ? 'blue' : 'red',
      isBot: true,
      isRemote: false,
      spawnIdx: i + 1,
    });
  }

  let currentRadius = playRadius;
  let modeState = createModeState(modeId, Array.from(actors.values()), currentRadius);
  let cameraMode = 'third'; // 'third' | 'first'
  let isRaining = false;
  const collectedRelics = new Set();

  // Bow & Arrow live projectiles
  const arrows = [];
  let bowDrawing = false;
  let bowCharge = 0;

  // Hide & Seek 2.0-second gaze lock tracker
  let gazeTargetId = null;
  let gazeProgress = 0;
  let gazePulseTick = 0;

  function syncFlagStandVisibility() {
    const show = modeState.modeId === 'ctf';
    flagStands.red.group.visible = show;
    flagStands.blue.group.visible = show;
    if (show) {
      const bases = getCtfFlagBases(currentRadius);
      flagStands.red.group.position.set(bases.red.x, bases.red.y, bases.red.z);
      flagStands.blue.group.position.set(bases.blue.x, bases.blue.y, bases.blue.z);
    }
  }
  syncFlagStandVisibility();

  function spawnArrow(ownerId, ox, oy, oz, dirX, dirY, dirZ, power) {
    // High-power longbow physics (48..108 m/s!) — arcs dramatically 150–240m across the entire city!
    const speed = 48 + power * 60;
    const mesh = createArrowMesh();
    mesh.position.set(ox, oy, oz);
    scene.add(mesh);
    arrows.push({
      ownerId,
      x: ox,
      y: oy,
      z: oz,
      vx: dirX * speed,
      vy: dirY * speed + 3.2,
      vz: dirZ * speed,
      stuck: false,
      life: 10.0,
      mesh,
    });
  }

  function respawnActor(actor) {
    const safeMaxR = Math.max(22, currentRadius - 8);
    const wps = getWaypointsInRadius(layout, safeMaxR).filter((w) => !w.indoor);
    const sp = wps[Math.floor(Math.random() * wps.length)] || layout.spawns[0];
    actor.x = sp.x;
    actor.y = sp.y || 0;
    actor.z = sp.z;
    actor.vy = 0;
    actor.settledHide = false;
  }

  // =========================================================================
  // INPUT SYSTEM (BALANCED KEYBOARD + MOUSE AND PURE KEYBOARD!)
  // =========================================================================
  const keys = new Set();
  let mouseDragging = false;
  let pointerLocked = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  const onKeyDown = (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    keys.add(code);

    const me = actors.get(playerId);
    if (!me) return;

    if (code === 'Space' && me.onGround) {
      me.vy = JUMP_SPEED;
      me.onGround = false;
      townAudio.playJump();
    } else if (code === 'KeyE') {
      const door = findNearestDoor(me.x, me.y, me.z, layout, 3.2);
      if (door) {
        const nextOpen = !doorStateMap.get(door.id);
        doorStateMap.set(door.id, nextOpen);
        townAudio.playDoor(nextOpen);
        onDoorToggle?.(door.id, nextOpen);
      }
    } else if (code === 'KeyV') {
      cameraMode = cameraMode === 'third' ? 'first' : 'third';
    } else if (code === 'KeyF' && modeState.modeId === 'archer') {
      bowDrawing = true;
    }
  };

  const onKeyUp = (e) => {
    const code = e.code;
    keys.delete(code);
    if (code === 'KeyF' && bowDrawing) {
      fireLocalBow();
    }
  };

  function fireLocalBow() {
    if (!bowDrawing) return;
    const power = Math.max(0.22, Math.min(1, bowCharge));
    bowDrawing = false;
    bowCharge = 0;
    const me = actors.get(playerId);
    if (!me || modeState.modeId !== 'archer') return;

    const dirX = -Math.sin(me.yaw) * Math.cos(me.pitch);
    const dirY = -Math.sin(me.pitch);
    const dirZ = -Math.cos(me.yaw) * Math.cos(me.pitch);
    const ox = me.x + dirX * 0.65;
    const oy = me.y + PLAYER_EYE_HEIGHT - 0.1;
    const oz = me.z + dirZ * 0.65;

    spawnArrow(me.id, ox, oy, oz, dirX, dirY, dirZ, power);
    townAudio.playBowShoot(power);
    onShootArrow?.({ ox, oy, oz, dirX, dirY, dirZ, power });
  }

  const onPointerDown = (e) => {
    if (e.button === 0 && modeState.modeId === 'archer' && pointerLocked) {
      bowDrawing = true;
      return;
    }
    if (e.button === 0 || e.button === 2) {
      mouseDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  };

  const onPointerMove = (e) => {
    const me = actors.get(playerId);
    if (!me) return;
    if (pointerLocked) {
      // Wide skyward aim up to ~70° (-1.22 rad) for high long-range bow arcs!
      me.yaw -= e.movementX * 0.0028;
      me.pitch = Math.max(-1.22, Math.min(0.85, me.pitch + e.movementY * 0.0024));
      return;
    }
    if (!mouseDragging) return;
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    me.yaw -= dx * 0.0042;
    me.pitch = Math.max(-1.22, Math.min(0.85, me.pitch + dy * 0.0036));
  };

  const onPointerUp = () => {
    mouseDragging = false;
    if (bowDrawing && pointerLocked) {
      fireLocalBow();
    }
  };

  const onPointerLockChange = () => {
    pointerLocked = document.pointerLockElement === renderer.domElement;
  };

  // Clear stuck held keys when window loses focus so avatar NEVER spins in place automatically!
  const onWindowBlur = () => {
    keys.clear();
    mouseDragging = false;
    bowDrawing = false;
    bowCharge = 0;
  };

  const onContextMenu = (e) => e.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  document.addEventListener('pointerlockchange', onPointerLockChange);
  renderer.domElement.addEventListener('contextmenu', onContextMenu);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  // =========================================================================
  // MAIN 60 FPS SIMULATION & RENDER LOOP
  // =========================================================================
  let rafId = 0;
  let prevNow = performance.now();
  const startClock = prevNow;
  let hudTimer = 0;
  let poseTimer = 0;
  let tagScoreAccum = 0;
  let lastPhase = '';

  const camPosSmooth = new THREE.Vector3(0, 4, 16);
  const camLookSmooth = new THREE.Vector3(0, 1.6, 8);
  const tmpCamDir = new THREE.Vector3();
  const tmpToTarget = new THREE.Vector3();

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - prevNow) / 1000, 0.05);
    const elapsed = (now - startClock) / 1000;
    prevNow = now;

    const me = actors.get(playerId);
    if (!me) return;

    // 1. Update Sky, Rain, Lamps, Canal, Smoke, Relics & Swinging Doors
    const skyInfo = sky.update(dt, elapsed, isRaining, me.x, me.z);
    if (skyInfo.phase !== lastPhase) {
      lastPhase = skyInfo.phase;
      onPhaseChange?.(skyInfo.phase);
    }
    town.updateVisuals(dt, elapsed, skyInfo.nightFactor, doorStateMap, collectedRelics);

    // Check 12 Hidden Discoverable Town Relics!
    for (const rel of layout.relics) {
      if (collectedRelics.has(rel.id)) continue;
      if (Math.hypot(me.x - rel.x, me.z - rel.z) < 2.1 && Math.abs(me.y + 0.9 - rel.y) < 2.1) {
        collectedRelics.add(rel.id);
        modeState.scores[me.id] = (modeState.scores[me.id] || 0) + 2;
        modeState.banner = `✨ Discovered "${rel.name}" (${collectedRelics.size} / ${layout.relics.length})!`;
        modeState.bannerTimer = 4.2;
        townAudio.playScoreFanfare();
      }
    }

    // 2. Local Player Controls (Balanced Mouse+Keyboard & Pure Keyboard — High Skyward Aim!)
    const turnSpeed = 2.15;
    if (keys.has('ArrowLeft')) me.yaw += turnSpeed * dt;
    if (keys.has('ArrowRight')) me.yaw -= turnSpeed * dt;
    if (keys.has('KeyQ') || keys.has('PageUp')) me.pitch = Math.max(-1.22, me.pitch - 1.35 * dt);
    if (keys.has('KeyR') || keys.has('PageDown')) me.pitch = Math.min(0.85, me.pitch + 1.35 * dt);

    let fwd = 0;
    let strafe = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
    if (keys.has('KeyA')) strafe -= 1;
    if (keys.has('KeyD')) strafe += 1;

    // During Hide & Seek countdown, hold the Seeker gently in the plaza!
    const seekerFrozen =
      modeState.modeId === 'hide' &&
      modeState.hideCountdown > 0 &&
      modeState.seekerId === me.id;

    const isSprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const isItBoost = modeState.modeId === 'tag' && modeState.itPlayerId === me.id ? 1.08 : 1.0;
    const baseSpeed = (isSprinting ? 8.8 : 5.6) * isItBoost * (bowDrawing ? 0.65 : 1.0);

    let moveX = 0;
    let moveZ = 0;
    if (!seekerFrozen && (fwd !== 0 || strafe !== 0)) {
      const len = Math.hypot(fwd, strafe);
      const nf = fwd / len;
      const ns = strafe / len;
      const sinY = Math.sin(me.yaw);
      const cosY = Math.cos(me.yaw);
      moveX = (-sinY * nf + cosY * ns) * baseSpeed * dt;
      moveZ = (-cosY * nf - sinY * ns) * baseSpeed * dt;
      me.speed = baseSpeed;
      me.stepTimer += dt * (isSprinting ? 1.55 : 1.0);
      if (me.onGround && me.stepTimer > 0.36) {
        me.stepTimer = 0;
        townAudio.playStep(me.y > 0.08);
      }
    } else {
      me.speed = 0;
    }

    stepPlayerPhysics(me, moveX, moveZ, dt, layout, doorStateMap, currentRadius);

    // Bow charging
    if (bowDrawing && modeState.modeId === 'archer') {
      bowCharge = Math.min(1, bowCharge + dt * 0.95);
    }
    me.drawPct = bowDrawing ? bowCharge : 0;

    // 3. Step AI Bots & Smooth Remote Online Players
    const allActors = Array.from(actors.values());
    for (const a of allActors) {
      if (a.id === playerId) continue;

      if (a.isRemote) {
        a.x += (a.targetX - a.x) * Math.min(1, dt * 12);
        a.y += (a.targetY - a.y) * Math.min(1, dt * 12);
        a.z += (a.targetZ - a.z) * Math.min(1, dt * 12);
        let dyaw = a.targetYaw - a.yaw;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        a.yaw += dyaw * Math.min(1, dt * 12);
        continue;
      }

      // AI Bot navigation & mode behavior
      if (modeState.modeId === 'hide' && modeState.caughtIds.includes(a.id)) {
        a.speed = 0;
        continue;
      }

      a.botRetarget -= dt;
      const needGoal =
        !a.botGoal ||
        a.botRetarget <= 0 ||
        Math.hypot(a.botGoal.x - a.x, a.botGoal.z - a.z) < 2.2;

      if (needGoal) {
        if (a.botGoal?.isHideSpot && Math.hypot(a.botGoal.x - a.x, a.botGoal.z - a.z) < 2.5) {
          a.settledHide = true;
        }
        a.botGoal = pickBotGoal(a, allActors, modeState, layout);
        a.botRetarget = modeState.modeId === 'tag' ? 1.6 : 4.2 + Math.random() * 2.5;
      }

      let bx = 0;
      let bz = 0;
      if (a.botGoal && !a.botGoal.stay) {
        const dx = a.botGoal.x - a.x;
        const dz = a.botGoal.z - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.6) {
          const bSpd = (a.botGoal.sprint ? 7.6 : 4.8) * (modeState.itPlayerId === a.id ? 1.04 : 1.0);
          bx = (dx / dist) * bSpd * dt;
          bz = (dz / dist) * bSpd * dt;
          a.yaw = Math.atan2(-dx, -dz);
          a.speed = bSpd;

          // Bots open closed doors when walking right up to them!
          const nearDoor = findNearestDoor(a.x, a.y, a.z, layout, 2.2);
          if (nearDoor && !doorStateMap.get(nearDoor.id)) {
            doorStateMap.set(nearDoor.id, true);
          }
        } else {
          a.speed = 0;
        }
      } else {
        a.speed = 0;
      }

      const prevX = a.x;
      const prevZ = a.z;
      stepPlayerPhysics(a, bx, bz, dt, layout, doorStateMap, currentRadius);
      // If bot got blocked by a wall corner, retarget next tick
      if (a.speed > 1 && Math.hypot(a.x - prevX, a.z - prevZ) < 0.015) {
        a.botRetarget = 0;
      }

      // Bot Bow & Arrow occasional feel-shot!
      if (modeState.modeId === 'archer') {
        a.botShootCd -= dt;
        if (a.botShootCd <= 0) {
          a.botShootCd = 3.2 + Math.random() * 2.5;
          const target = allActors.find(
            (o) => o.id !== a.id && Math.hypot(o.x - a.x, o.z - a.z) < 28 && hasLineOfSight(a.x, a.y + 1.4, a.z, o.x, o.y + 1.2, o.z, layout, doorStateMap)
          );
          if (target) {
            const dx = target.x - a.x;
            const dy = target.y + 1.1 - (a.y + 1.4);
            const dz = target.z - a.z;
            const d = Math.hypot(dx, dy, dz) || 1;
            const aimSpread = (Math.random() - 0.5) * 0.14;
            spawnArrow(
              a.id,
              a.x + (dx / d) * 0.7,
              a.y + 1.45,
              a.z + (dz / d) * 0.7,
              dx / d + aimSpread,
              dy / d + 0.08,
              dz / d + aimSpread,
              0.68
            );
          }
        }
      }
    }

    // 4. Step Game Mode Rules (Timers, Tag, Hide & Seek 2s Gaze Lock, Arrows, CTF!)
    if (modeState.bannerTimer > 0) modeState.bannerTimer = Math.max(0, modeState.bannerTimer - dt);
    if (modeState.tagImmunity > 0) modeState.tagImmunity = Math.max(0, modeState.tagImmunity - dt);

    if (modeState.modeId !== 'roam' && modeState.roundTime > 0) {
      modeState.roundTime = Math.max(0, modeState.roundTime - dt);
      if (modeState.roundTime <= 0) {
        modeState.banner = 'Round Complete! Starting a fresh round...';
        modeState.bannerTimer = 4;
        townAudio.playScoreFanfare();
        const nextRound = createModeState(modeState.modeId, allActors, currentRadius);
        nextRound.scores = modeState.scores;
        modeState = nextRound;
        for (const a of allActors) respawnActor(a);
        syncFlagStandVisibility();
      }
    }

    // TAG / CATCH
    if (modeState.modeId === 'tag') {
      const itActor = actors.get(modeState.itPlayerId);
      tagScoreAccum += dt;
      if (tagScoreAccum >= 3.0) {
        tagScoreAccum = 0;
        for (const a of allActors) {
          if (a.id !== modeState.itPlayerId) {
            modeState.scores[a.id] = (modeState.scores[a.id] || 0) + 1;
          }
        }
      }
      if (itActor && modeState.tagImmunity <= 0) {
        for (const other of allActors) {
          if (other.id === itActor.id) continue;
          const dist = Math.hypot(other.x - itActor.x, other.y - itActor.y, other.z - itActor.z);
          if (dist < 1.85) {
            modeState.itPlayerId = other.id;
            modeState.tagImmunity = 2.6;
            modeState.scores[itActor.id] = (modeState.scores[itActor.id] || 0) + 3;
            modeState.banner = `${itActor.name} tagged ${other.name}! ${other.name} is now IT!`;
            modeState.bannerTimer = 3.5;
            townAudio.playHit();
            break;
          }
        }
      }
    }

    // HIDE & SEEK (15s hide countdown + 2.0-second center-screen unobstructed gaze lock!)
    if (modeState.modeId === 'hide') {
      if (modeState.hideCountdown > 0) {
        modeState.hideCountdown = Math.max(0, modeState.hideCountdown - dt);
        if (modeState.hideCountdown <= 0) {
          modeState.banner = 'Ready or not! Center Hiders in your screen for 2s to catch them!';
          modeState.bannerTimer = 4.5;
          townAudio.playScoreFanfare();
        }
      } else if (modeState.seekerId === me.id) {
        camera.getWorldDirection(tmpCamDir).normalize();
        const eyeX = camera.position.x;
        const eyeY = camera.position.y;
        const eyeZ = camera.position.z;

        let bestHider = null;
        let bestDot = 0.968; // ~14.5° center-screen fixation cone!
        for (const other of allActors) {
          if (other.id === me.id || modeState.caughtIds.includes(other.id)) continue;
          tmpToTarget.set(other.x - eyeX, other.y + 1.05 - eyeY, other.z - eyeZ);
          const dist = tmpToTarget.length();
          if (dist > 36 || dist < 0.8) continue;
          tmpToTarget.divideScalar(dist);
          const dot = tmpCamDir.dot(tmpToTarget);
          if (
            dot > bestDot &&
            hasLineOfSight(eyeX, eyeY, eyeZ, other.x, other.y + 1.05, other.z, layout, doorStateMap)
          ) {
            bestDot = dot;
            bestHider = other;
          }
        }

        if (bestHider) {
          if (gazeTargetId !== bestHider.id) {
            gazeTargetId = bestHider.id;
            gazeProgress = 0;
          }
          gazeProgress = Math.min(1, gazeProgress + dt / 2.0); // Strict 2.0 seconds fixation!
          gazePulseTick += dt;
          if (gazePulseTick >= 0.28) {
            gazePulseTick = 0;
            townAudio.playLockPulse(gazeProgress);
          }
          if (gazeProgress >= 1) {
            modeState.caughtIds.push(bestHider.id);
            modeState.scores[me.id] = (modeState.scores[me.id] || 0) + 5;
            modeState.banner = `Spotted & Caught ${bestHider.name}!`;
            modeState.bannerTimer = 3.5;
            gazeTargetId = null;
            gazeProgress = 0;
            townAudio.playScoreFanfare();

            const remaining = allActors.filter(
              (o) => o.id !== me.id && !modeState.caughtIds.includes(o.id)
            );
            if (remaining.length === 0) {
              modeState.banner = 'All Hiders Found! Seeker Wins — New Round!';
              modeState.bannerTimer = 4.5;
              modeState.roundTime = 0.5;
            }
          }
        } else {
          gazeProgress = Math.max(0, gazeProgress - dt * 1.4);
          if (gazeProgress <= 0) gazeTargetId = null;
        }
      }
    } else {
      gazeTargetId = null;
      gazeProgress = 0;
    }

    // BOW & ARROW PROJECTILE PHYSICS
    for (let i = arrows.length - 1; i >= 0; i -= 1) {
      const ar = arrows[i];
      ar.life -= dt;
      if (ar.life <= 0) {
        scene.remove(ar.mesh);
        arrows.splice(i, 1);
        continue;
      }
      if (!ar.stuck) {
        ar.vy -= 9.0 * dt;
        const stepX = ar.vx * dt;
        const stepY = ar.vy * dt;
        const stepZ = ar.vz * dt;
        const stepLen = Math.hypot(stepX, stepY, stepZ);

        // Wall / ground collision
        const hitWorld =
          stepLen > 0.001
            ? raycastTown(
                ar.x,
                ar.y,
                ar.z,
                stepX / stepLen,
                stepY / stepLen,
                stepZ / stepLen,
                stepLen,
                layout,
                doorStateMap
              )
            : { hit: false };

        if (hitWorld.hit) {
          ar.x += (stepX / stepLen) * hitWorld.dist;
          ar.y += (stepY / stepLen) * hitWorld.dist;
          ar.z += (stepZ / stepLen) * hitWorld.dist;
          ar.stuck = true;
          if (ar.mesh.userData?.trail) ar.mesh.userData.trail.visible = false;
          ar.life = Math.min(ar.life, 3.0);
        } else {
          ar.x += stepX;
          ar.y += stepY;
          ar.z += stepZ;
        }

        ar.mesh.position.set(ar.x, ar.y, ar.z);
        ar.mesh.lookAt(ar.x + ar.vx, ar.y + ar.vy, ar.z + ar.vz);

        // Player hit check!
        if (!ar.stuck) {
          for (const target of allActors) {
            if (target.id === ar.ownerId) continue;
            const dx = ar.x - target.x;
            const dy = ar.y - (target.y + 0.95);
            const dz = ar.z - target.z;
            if (Math.hypot(dx, dz) < 0.72 && Math.abs(dy) < 0.95) {
              ar.stuck = true;
              ar.life = 0.05;
              const shooter = actors.get(ar.ownerId);
              modeState.scores[ar.ownerId] = (modeState.scores[ar.ownerId] || 0) + 1;
              modeState.banner = `${shooter?.name || 'Archer'} hit ${target.name}!`;
              modeState.bannerTimer = 3.0;
              townAudio.playHit();
              respawnActor(target);
              break;
            }
          }
        }
      }
    }

    // CAPTURE THE FLAG
    if (modeState.modeId === 'ctf') {
      const bases = getCtfFlagBases(currentRadius);
      for (const teamKey of ['red', 'blue']) {
        const fl = modeState.flags[teamKey];
        const enemyKey = teamKey === 'red' ? 'blue' : 'red';
        if (fl.carrierId) {
          const carrier = actors.get(fl.carrierId);
          if (carrier) {
            fl.x = carrier.x;
            fl.y = carrier.y;
            fl.z = carrier.z;
            // Check capture at carrier's own home base!
            const homeBase = bases[carrier.team];
            if (Math.hypot(carrier.x - homeBase.x, carrier.z - homeBase.z) < 2.6) {
              modeState.teamScores[carrier.team] += 1;
              modeState.scores[carrier.id] = (modeState.scores[carrier.id] || 0) + 5;
              fl.carrierId = null;
              fl.atBase = true;
              fl.x = bases[teamKey].x;
              fl.y = bases[teamKey].y;
              fl.z = bases[teamKey].z;
              modeState.banner = `${carrier.name} captured the ${teamKey.toUpperCase()} Flag!`;
              modeState.bannerTimer = 4.0;
              townAudio.playScoreFanfare();
            } else {
              // Check defender tag-return
              for (const def of allActors) {
                if (def.team !== teamKey) continue;
                if (Math.hypot(def.x - carrier.x, def.z - carrier.z) < 1.8) {
                  fl.carrierId = null;
                  fl.atBase = true;
                  fl.x = bases[teamKey].x;
                  fl.y = bases[teamKey].y;
                  fl.z = bases[teamKey].z;
                  modeState.banner = `${def.name} returned the ${teamKey.toUpperCase()} Flag!`;
                  modeState.bannerTimer = 3.0;
                  townAudio.playHit();
                  break;
                }
              }
            }
          }
        } else {
          // Check enemy pickup!
          for (const pl of allActors) {
            if (pl.team !== enemyKey) continue;
            if (Math.hypot(pl.x - fl.x, pl.z - fl.z) < 2.2) {
              fl.carrierId = pl.id;
              fl.atBase = false;
              modeState.banner = `${pl.name} grabbed the ${teamKey.toUpperCase()} Flag!`;
              modeState.bannerTimer = 3.2;
              townAudio.playHit();
              break;
            }
          }
        }
        flagStands[teamKey].cloth.visible = !fl.carrierId;
        flagStands[teamKey].beacon.visible = !fl.carrierId;
      }
    }

    // 5. Update All 3D Character Rigs
    for (const a of allActors) {
      const rig = rigMap.get(a.id);
      if (!rig) continue;
      rig.root.position.set(a.x, a.y, a.z);
      rig.root.rotation.y = a.yaw;
      rig.root.visible = !(a.id === playerId && cameraMode === 'first');

      const carryColor =
        modeState.modeId === 'ctf'
          ? modeState.flags.red.carrierId === a.id
            ? '#ef4444'
            : modeState.flags.blue.carrierId === a.id
              ? '#3b82f6'
              : null
          : null;

      const roleGlow =
        modeState.modeId === 'tag' && modeState.itPlayerId === a.id
          ? '#fb7185'
          : modeState.modeId === 'hide' && modeState.seekerId === a.id
            ? '#a78bfa'
            : null;

      // In Hide & Seek, hide Hiders' floating nametags so hiding inside buildings actually works!
      const hideTag =
        a.id === playerId ||
        (modeState.modeId === 'hide' && a.id !== modeState.seekerId);

      rig.updateAnim(a.speed, a.onGround, elapsed, {
        showBow: modeState.modeId === 'archer',
        drawPct: a.drawPct || 0,
        carryFlagColor: carryColor,
        roleGlow,
        hideNameTag: hideTag,
      });
    }

    // 6. Camera Positioning (1st-Person OR Anti-Clip 3rd-Person Over-Shoulder!)
    const eyeX = me.x;
    const eyeY = me.y + PLAYER_EYE_HEIGHT;
    const eyeZ = me.z;
    const lookDirX = -Math.sin(me.yaw) * Math.cos(me.pitch);
    const lookDirY = -Math.sin(me.pitch);
    const lookDirZ = -Math.cos(me.yaw) * Math.cos(me.pitch);

    if (cameraMode === 'first') {
      camera.position.set(eyeX, eyeY, eyeZ);
      camera.lookAt(eyeX + lookDirX * 14, eyeY + lookDirY * 14, eyeZ + lookDirZ * 14);
    } else {
      const wantDist = 5.4;
      const hitBack = raycastTown(
        eyeX,
        eyeY + 0.25,
        eyeZ,
        -lookDirX,
        -lookDirY,
        -lookDirZ,
        wantDist,
        layout,
        doorStateMap
      );
      const safeDist = hitBack.hit ? Math.max(1.15, hitBack.dist - 0.35) : wantDist;
      const desiredCamX = eyeX - lookDirX * safeDist;
      const desiredCamY = Math.max(0.65, eyeY + 0.35 - lookDirY * safeDist);
      const desiredCamZ = eyeZ - lookDirZ * safeDist;
      camPosSmooth.lerp(new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ), Math.min(1, dt * 16));
      camLookSmooth.lerp(
        new THREE.Vector3(eyeX + lookDirX * 12, eyeY + lookDirY * 10, eyeZ + lookDirZ * 12),
        Math.min(1, dt * 18)
      );
      camera.position.copy(camPosSmooth);
      camera.lookAt(camLookSmooth);
    }

    renderer.render(scene, camera);

    // 7. Throttled HUD & Online Pose Sync (~14 Hz)
    hudTimer += dt;
    if (hudTimer >= 0.1) {
      hudTimer = 0;
      const nearDoor = findNearestDoor(me.x, me.y, me.z, layout, 3.2);
      const lockedActor = gazeTargetId ? actors.get(gazeTargetId) : null;
      onHudUpdate?.({
        modeId: modeState.modeId,
        playRadius: currentRadius,
        cameraMode,
        pointerLocked,
        roundTime: Math.ceil(modeState.roundTime),
        hideCountdown: Math.ceil(modeState.hideCountdown),
        banner: modeState.bannerTimer > 0 ? modeState.banner : '',
        nearDoor: nearDoor
          ? { id: nearDoor.id, buildingName: nearDoor.buildingName, isOpen: Boolean(doorStateMap.get(nearDoor.id)) }
          : null,
        bowCharge: bowDrawing ? bowCharge : 0,
        gazeProgress,
        gazeTargetName: lockedActor?.name || '',
        itName: actors.get(modeState.itPlayerId)?.name || '',
        isMeIt: modeState.itPlayerId === me.id,
        isMeSeeker: modeState.seekerId === me.id,
        caughtCount: modeState.caughtIds.length,
        totalHiders: Math.max(0, allActors.length - 1),
        teamScores: { ...modeState.teamScores },
        myAltitude: Math.round(me.y),
        myPos: { x: me.x, z: me.z, yaw: me.yaw },
        relicsFound: collectedRelics.size,
        totalRelics: layout.relics.length,
        miniActors: allActors.map((pl) => ({
          id: pl.id,
          x: pl.x,
          z: pl.z,
          color: pl.color,
          isMe: pl.id === me.id,
          hideDot: modeState.modeId === 'hide' && pl.id !== me.id && !modeState.caughtIds.includes(pl.id),
        })),
        leaderboard: allActors
          .map((pl) => ({
            id: pl.id,
            name: pl.name,
            color: pl.color,
            team: pl.team,
            score: modeState.scores[pl.id] || 0,
            isIt: modeState.itPlayerId === pl.id,
          }))
          .sort((a, b) => b.score - a.score),
      });
    }

    if (isOnline) {
      poseTimer += dt;
      if (poseTimer >= 0.075) {
        poseTimer = 0;
        onLocalPose?.({
          x: +me.x.toFixed(2),
          y: +me.y.toFixed(2),
          z: +me.z.toFixed(2),
          yaw: +me.yaw.toFixed(3),
          speed: +me.speed.toFixed(1),
          onGround: me.onGround,
          drawPct: +me.drawPct.toFixed(2),
        });
      }
    }
  };

  rafId = requestAnimationFrame(animate);

  return {
    setMode(nextModeId, nextRadius) {
      if (typeof nextRadius === 'number') {
        currentRadius = nextRadius;
        town.setPlayRadiusVisual(currentRadius);
      }
      const list = Array.from(actors.values());
      modeState = createModeState(nextModeId, list, currentRadius);
      for (const a of list) respawnActor(a);
      syncFlagStandVisibility();
    },
    setPlayRadius(nextRadius) {
      currentRadius = nextRadius;
      modeState.playRadius = nextRadius;
      town.setPlayRadiusVisual(currentRadius);
      syncFlagStandVisibility();
    },
    setTimeMode(m) {
      sky.setTimeMode(m);
    },
    setRaining(flag) {
      isRaining = Boolean(flag);
    },
    toggleCameraMode() {
      cameraMode = cameraMode === 'third' ? 'first' : 'third';
    },
    requestPointerLock() {
      renderer.domElement.requestPointerLock?.();
    },
    syncRemotePlayers(remoteMap) {
      const seen = new Set();
      let idx = 1;
      for (const [uid, data] of Object.entries(remoteMap || {})) {
        if (uid === playerId || !data) continue;
        seen.add(uid);
        let a = actors.get(uid);
        if (!a) {
          a = addActor({
            id: uid,
            name: data.name || 'Friend',
            color: data.color || PLAYER_PALETTE[idx % PLAYER_PALETTE.length],
            team: data.team || (idx % 2 === 0 ? 'red' : 'blue'),
            isBot: false,
            isRemote: true,
            spawnIdx: idx,
          });
        }
        if (typeof data.x === 'number') a.targetX = data.x;
        if (typeof data.y === 'number') a.targetY = data.y;
        if (typeof data.z === 'number') a.targetZ = data.z;
        if (typeof data.yaw === 'number') a.targetYaw = data.yaw;
        if (typeof data.speed === 'number') a.speed = data.speed;
        if (typeof data.onGround === 'boolean') a.onGround = data.onGround;
        if (typeof data.drawPct === 'number') a.drawPct = data.drawPct;
        idx += 1;
      }
      // Remove disconnected remote rigs
      for (const [id, a] of actors.entries()) {
        if (a.isRemote && !seen.has(id)) {
          const rig = rigMap.get(id);
          if (rig) scene.remove(rig.root);
          rigMap.delete(id);
          actors.delete(id);
        }
      }
    },
    applyRemoteDoors(doorsObj) {
      if (!doorsObj) return;
      for (const [doorId, isOpen] of Object.entries(doorsObj)) {
        if (doorStateMap.has(doorId)) doorStateMap.set(doorId, Boolean(isOpen));
      }
    },
    spawnRemoteArrow(ev) {
      if (!ev || ev.ownerId === playerId) return;
      spawnArrow(ev.ownerId, ev.ox, ev.oy, ev.oz, ev.dirX, ev.dirY, ev.dirZ, ev.power || 0.7);
      townAudio.playBowShoot(ev.power || 0.7);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.dispose();
    },
  };
}
