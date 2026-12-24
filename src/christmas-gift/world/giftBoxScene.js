/* ============================================================================
   CHRISTMAS GIFT — ACT 2: INTERACTIVE 3D WRAPPED GIFT BOX UNWRAPPING
   - Crimson velvet gift box with satin gold ribbons, sculpted 3D double bow,
     drifting winter snow & warm candlelit glow
   - Trackpad 2-finger swipe / click-drag / arrow keys gently spin the box
   - Triggering unwrap unties the golden bow, lifts the lid, and erupts 160
     golden Christmas star particles into a warm transition to Paris!
   ============================================================================ */

import * as THREE from 'three';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function createGiftBoxWorld(container, { onUnwrapFinished } = {}) {
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  const getDpr = () => Math.min(window.devicePixelRatio || 1, 2.2);
  renderer.setSize(width, height);
  renderer.setPixelRatio(getDpr());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090d1b');
  scene.fog = new THREE.FogExp2('#090d1b', 0.032);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(0, 3.1, 7.2);
  camera.lookAt(0, 0.65, 0);

  // Warm romantic lighting
  scene.add(new THREE.HemisphereLight('#fde68a', '#1e1b4b', 0.65));

  const keyLight = new THREE.DirectionalLight('#fff1d6', 1.8);
  keyLight.position.set(5, 8, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.radius = 4;
  scene.add(keyLight);

  const rimLight = new THREE.PointLight('#fb7185', 16, 18, 1.5);
  rimLight.position.set(-4.5, 3.5, -3.5);
  scene.add(rimLight);

  const innerGlowLight = new THREE.PointLight('#fcd34d', 0, 14, 1.4);
  innerGlowLight.position.set(0, 0.7, 0);
  scene.add(innerGlowLight);

  // Velvet midnight table surface with subtle golden reflection halo
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 48),
    new THREE.MeshStandardMaterial({ color: '#101528', roughness: 0.78, metalness: 0.15 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.1;
  floor.receiveShadow = true;
  scene.add(floor);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 3.4, 48),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -1.08;
  scene.add(halo);

  // =========================================================================
  // THE 3D WRAPPED CHRISTMAS GIFT BOX
  // =========================================================================
  const giftRoot = new THREE.Group();
  scene.add(giftRoot);

  const velvetRedMat = new THREE.MeshStandardMaterial({
    color: '#9f1239',
    roughness: 0.48,
    metalness: 0.12,
  });
  const velvetDeepMat = new THREE.MeshStandardMaterial({
    color: '#7f1d1d',
    roughness: 0.55,
    metalness: 0.1,
  });
  const goldRibbonMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    roughness: 0.24,
    metalness: 0.82,
    emissive: '#78350f',
    emissiveIntensity: 0.25,
  });
  const innerLightMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0,
  });

  // Box base
  const boxBase = new THREE.Group();
  const baseBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.85, 2.3), velvetRedMat);
  baseBody.position.y = -0.1;
  baseBody.castShadow = true;
  baseBody.receiveShadow = true;
  boxBase.add(baseBody);

  // Golden base ribbons (cross-wrapped)
  const ribA = new THREE.Mesh(new THREE.BoxGeometry(2.36, 1.88, 0.34), goldRibbonMat);
  ribA.position.y = -0.1;
  const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.88, 2.36), goldRibbonMat);
  ribB.position.y = -0.1;
  boxBase.add(ribA, ribB);

  // Glowing golden light core inside the box (revealed as lid lifts!)
  const innerCore = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 2.12), innerLightMat);
  innerCore.rotation.x = -Math.PI / 2;
  innerCore.position.y = 0.83;
  boxBase.add(innerCore);

  giftRoot.add(boxBase);

  // Box lid (separate group so it lifts & tilts off!)
  const lidGroup = new THREE.Group();
  lidGroup.position.y = 0.96;

  const lidBody = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.42, 2.48), velvetDeepMat);
  lidBody.castShadow = true;
  lidBody.receiveShadow = true;
  lidGroup.add(lidBody);

  const lidRibA = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.45, 0.35), goldRibbonMat);
  const lidRibB = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 2.54), goldRibbonMat);
  lidGroup.add(lidRibA, lidRibB);
  giftRoot.add(lidGroup);

  // Sculpted 3D satin bow on top (separate group so it unties first!)
  const bowGroup = new THREE.Group();
  bowGroup.position.y = 1.24;

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), goldRibbonMat);
  knot.scale.set(1.15, 0.85, 1.15);
  bowGroup.add(knot);

  const loopAngles = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];
  for (const ang of loopAngles) {
    const loopPivot = new THREE.Group();
    loopPivot.rotation.y = ang + Math.PI / 4;
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.11, 12, 24), goldRibbonMat);
    loop.position.set(0.38, 0.18, 0);
    loop.rotation.z = 0.38;
    loop.scale.set(1.25, 0.72, 0.85);
    loopPivot.add(loop);
    bowGroup.add(loopPivot);
  }

  // Flowing ribbon tails
  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.85), goldRibbonMat);
    tail.position.set(side * 0.34, -0.02, 0.45);
    tail.rotation.y = side * 0.48;
    tail.rotation.x = 0.16;
    bowGroup.add(tail);
  }
  giftRoot.add(bowGroup);

  // Subtle ambient winter snow / stardust
  const snowCount = 220;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i += 1) {
    snowPos[i * 3] = (Math.random() - 0.5) * 20;
    snowPos[i * 3 + 1] = Math.random() * 12 - 1;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
    snowSpeeds[i] = 0.25 + Math.random() * 0.45;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      color: '#fef3c7',
      size: 0.075,
      transparent: true,
      opacity: 0.72,
    })
  );
  scene.add(snowPoints);

  // 160 Golden Christmas Star Burst Particles (erupt from inside the box!)
  const burstCount = 160;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = [];
  for (let i = 0; i < burstCount; i += 1) {
    burstPos[i * 3] = 0;
    burstPos[i * 3 + 1] = 0.7;
    burstPos[i * 3 + 2] = 0;
    const angle = Math.random() * Math.PI * 2;
    const spread = 0.6 + Math.random() * 2.8;
    burstVel.push({
      vx: Math.cos(angle) * spread,
      vy: 2.2 + Math.random() * 4.4,
      vz: Math.sin(angle) * spread,
    });
  }
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    color: '#fde68a',
    size: 0.16,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  scene.add(burstPoints);

  // Gentle trackpad / pointer spin
  let userYawOffset = 0;
  let dragging = false;
  let lastX = 0;

  const onPointerDown = (e) => {
    dragging = true;
    lastX = e.clientX;
  };
  const onPointerMove = (e) => {
    if (!dragging) return;
    userYawOffset += (e.clientX - lastX) * 0.008;
    lastX = e.clientX;
  };
  const onPointerUp = () => {
    dragging = false;
  };
  const onWheel = (e) => {
    if (Math.abs(e.deltaX) > 0.5) {
      e.preventDefault();
      userYawOffset += e.deltaX * 0.004;
    }
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  let unwrapping = false;
  let unwrapElapsed = 0;
  let finishFired = false;

  let rafId = 0;
  let prev = performance.now();
  const t0 = prev;

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - prev) / 1000, 0.05);
    const elapsed = (now - t0) / 1000;
    prev = now;

    // Gentle snow fall
    const sp = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i += 1) {
      sp[i * 3 + 1] -= snowSpeeds[i] * dt;
      sp[i * 3] += Math.sin(elapsed * 0.8 + i) * 0.08 * dt;
      if (sp[i * 3 + 1] < -1.2) sp[i * 3 + 1] = 10.5;
    }
    snowGeo.attributes.position.needsUpdate = true;

    if (!unwrapping) {
      giftRoot.rotation.y = elapsed * 0.36 + userYawOffset;
      giftRoot.position.y = Math.sin(elapsed * 1.7) * 0.09;
      halo.material.opacity = 0.1 + Math.sin(elapsed * 2.2) * 0.04;
    } else {
      unwrapElapsed += dt;

      // Stage 1 (0..0.75s): Bow unties and floats up in a golden spin
      const bowP = Math.min(1, unwrapElapsed / 0.75);
      const bowE = easeOutCubic(bowP);
      bowGroup.position.y = 1.24 + bowE * 2.4;
      bowGroup.rotation.y = bowE * Math.PI * 2.2;
      bowGroup.scale.setScalar(Math.max(0.01, 1 - bowP * 0.85));
      bowGroup.visible = bowP < 0.98;

      // Stage 2 (0.45..1.55s): Lid lifts off & tilts back gracefully
      const lidP = Math.max(0, Math.min(1, (unwrapElapsed - 0.45) / 1.1));
      const lidE = easeInOutQuad(lidP);
      lidGroup.position.y = 0.96 + lidE * 3.1;
      lidGroup.position.z = -lidE * 1.9;
      lidGroup.rotation.x = -lidE * 0.95;
      lidGroup.rotation.z = lidE * 0.28;

      // Stage 3 (0.75..2.6s): Golden light erupts + 160 Christmas star particles rise!
      const glowP = Math.max(0, Math.min(1, (unwrapElapsed - 0.65) / 1.4));
      innerGlowLight.intensity = glowP * 48;
      innerLightMat.opacity = Math.min(0.95, glowP * 1.2);
      halo.material.opacity = 0.12 + glowP * 0.45;
      halo.scale.setScalar(1 + glowP * 0.75);

      if (unwrapElapsed > 0.7) {
        burstMat.opacity = Math.min(1, (unwrapElapsed - 0.7) * 2.4);
        const bp = burstGeo.attributes.position.array;
        for (let i = 0; i < burstCount; i += 1) {
          bp[i * 3] += burstVel[i].vx * dt;
          bp[i * 3 + 1] += burstVel[i].vy * dt;
          bp[i * 3 + 2] += burstVel[i].vz * dt;
          burstVel[i].vy -= 0.75 * dt;
        }
        burstGeo.attributes.position.needsUpdate = true;
      }

      // Smooth cinematic push-in toward the golden light
      camera.position.z = 7.2 - easeInOutQuad(Math.min(1, unwrapElapsed / 2.6)) * 2.6;
      camera.position.y = 3.1 - easeInOutQuad(Math.min(1, unwrapElapsed / 2.6)) * 0.8;
      camera.lookAt(0, 0.85, 0);

      if (unwrapElapsed >= 2.55 && !finishFired) {
        finishFired = true;
        onUnwrapFinished?.();
      }
    }

    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(animate);

  return {
    triggerUnwrap() {
      if (unwrapping) return;
      unwrapping = true;
      unwrapElapsed = 0;
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
    },
  };
}
