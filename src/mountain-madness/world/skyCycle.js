/* ============================================================================
   MOUNTAIN MADNESS — REALISTIC 5-MINUTE DAY / SUNSET / STARRY NIGHT / SUNRISE
   SKY DOME, 3,600 MULTI-TINTED STARS & DISTANT ALPINE HORIZON RANGES
   - Day = 300s (5 min), Sunrise = 45s, Sunset = 55s, Night = 130s (530s total)
   - Distant alpine peaks placed way back at dist 360 & 520 so zooming far out
     never clashes with background mountains!
   - Smooth daylight/dusk/night color interpolation & subtle rain mood tint
   ============================================================================ */

import * as THREE from 'three';

const CYCLE_SECONDS = 530;

const SKY_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlowColor;
  uniform float uSunGlowStrength;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.92 + 0.14, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
    col = mix(col, uTopColor, smoothstep(0.28, 0.9, h));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 9.0) * 0.48 * uSunGlowStrength;
    float disc = smoothstep(0.9962, 0.9992, sunDot) * uSunGlowStrength;
    col += uSunGlowColor * (halo + disc * 1.2);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function smoothstep01(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function lerpCol(a, b, t, out) {
  return out.copy(a).lerp(b, smoothstep01(t));
}

export function buildMountainSky(scene) {
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#2563eb') },
    uMidColor: { value: new THREE.Color('#7dd3fc') },
    uHorizonColor: { value: new THREE.Color('#fef3c7') },
    uSunDir: { value: new THREE.Vector3(0.5, 0.65, -0.5).normalize() },
    uSunGlowColor: { value: new THREE.Color('#fde68a') },
    uSunGlowStrength: { value: 1.0 },
  };

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(780, 36, 24),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  scene.add(skyDome);

  // 3,600 Rich Multi-Tinted Twinkling Stars across the night dome!
  const starCount = 3600;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#fef08a'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#fbcfe8'),
  ];
  for (let i = 0; i < starCount; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.03 + Math.random() * 0.97);
    const r = 640 + Math.random() * 80;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 45;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const sc = starPalette[i % starPalette.length];
    const bright = 0.72 + Math.random() * 0.28;
    starColors[i * 3] = sc.r * bright;
    starColors[i * 3 + 1] = sc.g * bright;
    starColors[i * 3 + 2] = sc.b * bright;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    vertexColors: true,
    size: 2.6,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Delicate Pastel Crescent Moon high above the clouds
  const crescentShape = new THREE.Shape();
  crescentShape.absarc(0, 0, 14, -Math.PI * 0.42, Math.PI * 0.42, false);
  crescentShape.absarc(5.8, 1.5, 12.1, Math.PI * 0.38, -Math.PI * 0.38, true);
  crescentShape.closePath();
  const moonMat = new THREE.MeshBasicMaterial({
    color: '#fef9c3',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const crescentMoon = new THREE.Mesh(new THREE.ShapeGeometry(crescentShape, 24), moonMat);
  crescentMoon.position.set(-190, 340, -440);
  crescentMoon.lookAt(0, 100, 0);
  scene.add(crescentMoon);

  // Distant Layered Alpine Mountain Ranges pushed WAY back (360 & 520u) so camera zoom never clashes!
  const horizonGroup = new THREE.Group();
  scene.add(horizonGroup);
  const horizonMats = [];
  const ringConfigs = [
    { dist: 365, count: 16, minH: 95, maxH: 185, baseColor: '#7b8eb8' },
    { dist: 525, count: 20, minH: 135, maxH: 255, baseColor: '#5e709b' },
  ];
  for (const ring of ringConfigs) {
    const mat = new THREE.MeshStandardMaterial({
      color: ring.baseColor,
      roughness: 0.9,
      metalness: 0.02,
      flatShading: true,
    });
    horizonMats.push(mat);
    for (let i = 0; i < ring.count; i += 1) {
      const a = (i / ring.count) * Math.PI * 2 + ring.dist * 0.02;
      // Leave a gentle lower pass right behind the front camera (+Z) so zooming back feels open & airy
      const isRearCameraPass = Math.cos(a) > 0.78;
      const hScale = isRearCameraPass ? 0.45 : 1.0;
      const h = (ring.minH + ((i * 29) % 10) * ((ring.maxH - ring.minH) / 9)) * hScale;
      const r = 64 + ((i * 17) % 36);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat);
      peak.position.set(Math.sin(a) * ring.dist, h * 0.45 - 24, Math.cos(a) * ring.dist);
      peak.rotation.y = i * 0.7;
      horizonGroup.add(peak);
    }
  }

  // Lighting Rig
  const hemi = new THREE.HemisphereLight('#e0f2fe', '#6e5c8a', 1.15);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight('#fff8eb', 2.1);
  sunLight.position.set(110, 155, 95);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -68;
  sunLight.shadow.camera.right = 68;
  sunLight.shadow.camera.top = 138;
  sunLight.shadow.camera.bottom = -16;
  sunLight.shadow.camera.near = 12;
  sunLight.shadow.camera.far = 420;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.radius = 2.2;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#fda4af', 0.52);
  rimLight.position.set(-75, 75, -65);
  scene.add(rimLight);

  const P = {
    sunrise: {
      top: new THREE.Color('#3b3a72'),
      mid: new THREE.Color('#f472b6'),
      hor: new THREE.Color('#fed7aa'),
      sun: new THREE.Color('#ffedd5'),
      fog: new THREE.Color('#f5b8c2'),
      peak: new THREE.Color('#9c7ba3'),
    },
    day: {
      top: new THREE.Color('#1d4ed8'),
      mid: new THREE.Color('#7dd3fc'),
      hor: new THREE.Color('#fef3c7'),
      sun: new THREE.Color('#fffbeb'),
      fog: new THREE.Color('#bae6fd'),
      peak: new THREE.Color('#7996bd'),
    },
    sunset: {
      top: new THREE.Color('#312e81'),
      mid: new THREE.Color('#fb7185'),
      hor: new THREE.Color('#fbbf24'),
      sun: new THREE.Color('#fde047'),
      fog: new THREE.Color('#f59e8b'),
      peak: new THREE.Color('#7c5884'),
    },
    night: {
      top: new THREE.Color('#060918'),
      mid: new THREE.Color('#131938'),
      hor: new THREE.Color('#272252'),
      sun: new THREE.Color('#a5b4fc'),
      fog: new THREE.Color('#141a34'),
      peak: new THREE.Color('#242b4f'),
    },
    rainTint: new THREE.Color('#475569'),
  };

  let cyclePos = 0.22;
  let timeMode = 'auto';
  let rainBlend = 0;

  const MODE_TARGETS = {
    sunrise: 0.045,
    day: 0.34,
    sunset: 0.705,
    night: 0.88,
  };

  const tmpFog = new THREE.Color();
  const tmpPeak = new THREE.Color();

  function getPhaseLabel(p) {
    if (p < 0.085) return 'Sunrise';
    if (p < 0.651) return 'Day';
    if (p < 0.755) return 'Sunset';
    return 'Night';
  }

  function update(dt, elapsed, isRaining = false) {
    if (timeMode === 'auto') {
      cyclePos = (cyclePos + dt / CYCLE_SECONDS) % 1;
    } else {
      const target = MODE_TARGETS[timeMode] ?? 0.34;
      let diff = target - cyclePos;
      if (diff > 0.5) diff -= 1;
      if (diff < -0.5) diff += 1;
      cyclePos = (cyclePos + diff * Math.min(1, dt * 2.4) + 1) % 1;
    }

    // Smooth atmospheric rain blend
    const rainTarget = isRaining ? 1 : 0;
    rainBlend += (rainTarget - rainBlend) * Math.min(1, dt * 1.8);

    const p = cyclePos;
    let starOp = 0;
    let moonOp = 0;
    let glowStr = 1.0;
    let sunX = 110;
    let sunY = 145;
    let sunZ = 85;
    let sunInt = 2.05;
    let hemiInt = 1.12;

    if (p < 0.085) {
      const t = p / 0.085;
      const from = t < 0.5 ? P.night : P.sunrise;
      const to = t < 0.5 ? P.sunrise : P.day;
      const k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
      lerpCol(from.top, to.top, k, skyUniforms.uTopColor.value);
      lerpCol(from.mid, to.mid, k, skyUniforms.uMidColor.value);
      lerpCol(from.hor, to.hor, k, skyUniforms.uHorizonColor.value);
      lerpCol(from.sun, to.sun, k, skyUniforms.uSunGlowColor.value);
      lerpCol(from.fog, to.fog, k, tmpFog);
      lerpCol(from.peak, to.peak, k, tmpPeak);

      sunX = 150 - t * 35;
      sunY = 26 + t * 70;
      sunZ = -60 + t * 75;
      sunInt = 0.85 + smoothstep01(t) * 1.2;
      hemiInt = 0.55 + smoothstep01(t) * 0.57;
      starOp = Math.max(0, 1 - t * 1.7);
      moonOp = Math.max(0, 1 - t * 1.9);
      glowStr = 1.25;
    } else if (p < 0.651) {
      const t = (p - 0.085) / (0.651 - 0.085);
      skyUniforms.uTopColor.value.copy(P.day.top);
      skyUniforms.uMidColor.value.copy(P.day.mid);
      skyUniforms.uHorizonColor.value.copy(P.day.hor);
      skyUniforms.uSunGlowColor.value.copy(P.day.sun);
      tmpFog.copy(P.day.fog);
      tmpPeak.copy(P.day.peak);

      const arc = t * Math.PI;
      sunX = Math.cos(arc) * 135;
      sunY = 78 + Math.sin(arc) * 78;
      sunZ = 72 - Math.sin(arc) * 25;
      sunInt = 1.95 + Math.sin(arc) * 0.28;
      hemiInt = 1.06 + Math.sin(arc) * 0.16;
      glowStr = 0.92;
    } else if (p < 0.755) {
      const t = (p - 0.651) / (0.755 - 0.651);
      const from = t < 0.52 ? P.day : P.sunset;
      const to = t < 0.52 ? P.sunset : P.night;
      const k = t < 0.52 ? t / 0.52 : (t - 0.52) / 0.48;
      lerpCol(from.top, to.top, k, skyUniforms.uTopColor.value);
      lerpCol(from.mid, to.mid, k, skyUniforms.uMidColor.value);
      lerpCol(from.hor, to.hor, k, skyUniforms.uHorizonColor.value);
      lerpCol(from.sun, to.sun, k, skyUniforms.uSunGlowColor.value);
      lerpCol(from.fog, to.fog, k, tmpFog);
      lerpCol(from.peak, to.peak, k, tmpPeak);

      sunX = -135 - t * 25;
      sunY = 68 - t * 48;
      sunZ = -55;
      sunInt = 1.9 - smoothstep01(t) * 1.25;
      hemiInt = 1.0 - smoothstep01(t) * 0.55;
      starOp = Math.max(0, (t - 0.4) / 0.6);
      moonOp = Math.max(0, (t - 0.5) / 0.5);
      glowStr = 1.45 - t * 0.9;
    } else {
      skyUniforms.uTopColor.value.copy(P.night.top);
      skyUniforms.uMidColor.value.copy(P.night.mid);
      skyUniforms.uHorizonColor.value.copy(P.night.hor);
      skyUniforms.uSunGlowColor.value.copy(P.night.sun);
      tmpFog.copy(P.night.fog);
      tmpPeak.copy(P.night.peak);

      sunX = -85;
      sunY = 120;
      sunZ = 55;
      sunInt = 0.72;
      hemiInt = 0.48;
      starOp = 0.94 + Math.sin(elapsed * 2.2) * 0.06;
      moonOp = 0.95;
      glowStr = 0.14;
    }

    // Soft overcast mist tint during rare Alpine Rain showers
    if (rainBlend > 0.01) {
      skyUniforms.uTopColor.value.lerp(P.rainTint, rainBlend * 0.45);
      skyUniforms.uMidColor.value.lerp(P.rainTint, rainBlend * 0.52);
      tmpFog.lerp(P.rainTint, rainBlend * 0.55);
      sunInt *= 1 - rainBlend * 0.35;
      glowStr *= 1 - rainBlend * 0.6;
    }

    skyUniforms.uSunDir.value.set(sunX, sunY, sunZ).normalize();
    skyUniforms.uSunGlowStrength.value = glowStr;

    sunLight.position.set(sunX, sunY, sunZ);
    sunLight.color.copy(skyUniforms.uSunGlowColor.value);
    sunLight.intensity = sunInt;
    hemi.intensity = hemiInt;

    if (scene.fog) scene.fog.color.copy(tmpFog);
    horizonMats.forEach((m, idx) => {
      m.color.copy(tmpPeak).multiplyScalar(idx === 0 ? 1.0 : 0.84);
    });

    starMat.opacity = starOp * (1 - rainBlend * 0.7);
    stars.rotation.y = elapsed * 0.003;
    moonMat.opacity = moonOp * (1 - rainBlend * 0.7);
    crescentMoon.visible = moonMat.opacity > 0.02;

    return { phase: getPhaseLabel(p), nightFactor: starOp, cyclePos: p };
  }

  update(0, 0, false);

  return {
    update,
    setTimeMode(mode) {
      timeMode = mode || 'auto';
    },
    getPhase() {
      return getPhaseLabel(cyclePos);
    },
  };
}
