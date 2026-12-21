/* ============================================================================
   FORMULA FRENZY — DRAMATIC GLSL SKY DOME, SUN CORONA, CRATERED MOON & RAIN
   Inspired by Tourist Trap's Patch 4B sky:
   - Custom GLSL atmospheric sky dome with solar halo, warm sunset glow & disc
   - Procedural cratered Moon with bump shading, phase terminator & earthshine
   - 1,600 varied-brightness warm/cool stars wheeling overhead
   - Smooth 8-stage day/night cycle + slanted 3D rain streaks & storm fog
   ============================================================================ */

import * as THREE from 'three';

const CYCLE_DURATION_SEC = 240;

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uSun;
  uniform float uSunUp;
  varying vec3 vDir;
  void main() {
    vec3 dir = normalize(vDir);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizon, uTop, pow(h, 0.44));
    float s = max(dot(dir, uSun), 0.0);
    col += uGlow * (pow(s, 3.8) * 0.36 + pow(s, 36.0) * 0.58);
    col += vec3(1.0, 0.96, 0.86) * smoothstep(0.9991, 0.99965, s) * 2.8 * uSunUp;
    if (dir.y < 0.0) col = mix(col, uHorizon * 0.5, clamp(-dir.y * 4.5, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const MOON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPosW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const MOON_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uBump;
  uniform vec3 uLight;
  uniform float uAlpha;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  vec3 bumpNormal(vec3 n) {
    vec2 dx = dFdx(vUv);
    vec2 dy = dFdy(vUv);
    float h0 = texture2D(uBump, vUv).x;
    float hx = texture2D(uBump, vUv + dx).x - h0;
    float hy = texture2D(uBump, vUv + dy).x - h0;
    vec3 sx = normalize(dFdx(vPosW));
    vec3 sy = normalize(dFdy(vPosW));
    vec3 r1 = cross(sy, n);
    vec3 r2 = cross(n, sx);
    float det = dot(sx, r1);
    vec3 grad = sign(det) * (hx * r1 + hy * r2) * 1.45;
    return normalize(abs(det) * n - grad);
  }

  void main() {
    vec3 n = normalize(vNormalW);
    vec3 nb = bumpNormal(n);
    vec3 albedo = texture2D(uMap, vUv).rgb;
    float d = dot(nb, uLight);
    float lit = smoothstep(-0.04, 0.24, d) * (0.58 + 0.42 * clamp(d * 1.5, 0.0, 1.0));
    vec3 earthshine = albedo * vec3(0.06, 0.075, 0.11);
    vec3 col = earthshine + albedo * lit * 1.38;
    gl_FragColor = vec4(col, uAlpha);
    #include <colorspace_fragment>
  }
`;

function createMoonMaps() {
  const size = 512;
  const albedoC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  albedoC.width = bumpC.width = size;
  albedoC.height = bumpC.height = size;
  const aCtx = albedoC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  // Base regolith
  aCtx.fillStyle = '#c8ccd4';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Dark basaltic maria (seas)
  let seed = 42071;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 14; i += 1) {
    const x = rand() * size;
    const y = 70 + rand() * (size - 140);
    const r = 34 + rand() * 72;
    const g = aCtx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(92, 97, 108, 0.55)');
    g.addColorStop(1, 'rgba(92, 97, 108, 0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Power-law crater field with bright rims and soft bowls
  for (let i = 0; i < 190; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + Math.pow(rand(), 2.8) * 32;

    const bg = bCtx.createRadialGradient(x, y, 0, x, y, r);
    bg.addColorStop(0, 'rgba(40,40,40,0.65)');
    bg.addColorStop(0.72, 'rgba(95,95,95,0.2)');
    bg.addColorStop(0.88, 'rgba(220,220,220,0.55)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();

    const ag = aCtx.createRadialGradient(x, y, 0, x, y, r);
    ag.addColorStop(0, 'rgba(130,134,142,0.25)');
    ag.addColorStop(0.86, 'rgba(235,238,244,0.22)');
    ag.addColorStop(1, 'rgba(200,204,212,0)');
    aCtx.fillStyle = ag;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(bumpC);
  return { map, bump };
}

function getSkyStageName(t) {
  if (t < 0.16) return 'Deep Night';
  if (t < 0.24) return 'Pre-Dawn';
  if (t < 0.31) return 'Dawn';
  if (t < 0.42) return 'Morning';
  if (t < 0.62) return 'Noon';
  if (t < 0.70) return 'Golden Hour';
  if (t < 0.78) return 'Sunset';
  if (t < 0.86) return 'Civil Twilight';
  return 'Deep Night';
}

export function createSkyAndWeather(scene) {
  const group = new THREE.Group();
  group.name = 'SkyAndWeather';

  const skyRadius = 560;

  // 1. Custom Atmospheric Sky Dome
  const domeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color('#2563eb') },
      uHorizon: { value: new THREE.Color('#93c5fd') },
      uGlow: { value: new THREE.Color('#fde68a') },
      uSun: { value: new THREE.Vector3(0, 1, 0) },
      uSunUp: { value: 1 },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(skyRadius, 48, 24), domeMat);
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  group.add(dome);

  // 2. 1,600 Varied-Brightness Stars
  const starCount = 1600;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  let seed = 12345;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < starCount; i += 1) {
    const y = 0.04 + rand() * 0.96;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    starPos.set(
      [Math.cos(a) * r * (skyRadius - 12), y * (skyRadius - 12), Math.sin(a) * r * (skyRadius - 12)],
      i * 3
    );
    const b = 0.35 + Math.pow(rand(), 2.8) * 0.65;
    const warm = rand();
    starCol.set([b * (0.9 + warm * 0.1), b * 0.95, b * (1 - warm * 0.12)], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    vertexColors: true,
    size: 1.9,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  group.add(stars);

  // 3. Cratered Bump-Mapped Moon with Soft Halo
  const moonMaps = createMoonMaps();
  const moonMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: moonMaps.map },
      uBump: { value: moonMaps.bump },
      uLight: { value: new THREE.Vector3(0.55, 0.35, 0.75).normalize() },
      uAlpha: { value: 1 },
    },
    vertexShader: MOON_VERTEX,
    fragmentShader: MOON_FRAGMENT,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(10.5, 64, 32), moonMat);
  group.add(moonMesh);

  // 4. Lighting: Hemisphere + One Smoothly Blended Shadow Key Light
  const hemiLight = new THREE.HemisphereLight('#bae6fd', '#1d3625', 0.82);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff7ed', 2.25);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 25;
  keyLight.shadow.camera.far = 640;
  const d = 195;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.radius = 2.6;
  group.add(keyLight);

  // 5. Slanted 3D Rain Streaks
  const dropCount = 1050;
  const rainPositions = new Float32Array(dropCount * 6);
  const rainSeeds = [];
  for (let i = 0; i < dropCount; i += 1) {
    rainSeeds.push({
      x: (Math.random() - 0.5) * 300,
      y: Math.random() * 105,
      z: (Math.random() - 0.5) * 260,
      speed: 58 + Math.random() * 30,
    });
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  group.add(rainLines);

  scene.add(group);
  scene.fog = new THREE.FogExp2('#88bde8', 0.00115);

  // Palette anchors
  const cTopDay = new THREE.Color('#1d4ed8');
  const cTopSunset = new THREE.Color('#312e81');
  const cTopNight = new THREE.Color('#040814');
  const cHorDay = new THREE.Color('#93c5fd');
  const cHorSunset = new THREE.Color('#f97316');
  const cHorNight = new THREE.Color('#0f1b33');
  const cRainTop = new THREE.Color('#1e293b');
  const cRainHor = new THREE.Color('#334155');
  const cGlowDay = new THREE.Color('#fef3c7');
  const cGlowSunset = new THREE.Color('#fb923c');
  const cSunNoon = new THREE.Color('#fffbeb');
  const cSunLow = new THREE.Color('#fb923c');
  const cMoonKey = new THREE.Color('#93c5fd');

  const curTop = new THREE.Color();
  const curHor = new THREE.Color();
  const curGlow = new THREE.Color();
  const sunDir = new THREE.Vector3();

  let timeOfDay = 0.38; // Crisp sunlit Alpine morning, smoothly cycling through golden hour & starry night
  let cyclePlaying = true;
  let rainStrength = 0;

  function setTimePreset(preset) {
    if (preset === 'cycle') {
      cyclePlaying = true;
    } else if (preset === 'day') {
      cyclePlaying = false;
      timeOfDay = 0.48;
    } else if (preset === 'sunset') {
      cyclePlaying = false;
      timeOfDay = 0.72;
    } else if (preset === 'night') {
      cyclePlaying = false;
      timeOfDay = 0.96;
    }
  }

  function setShadows(enabled) {
    keyLight.castShadow = Boolean(enabled);
  }

  function update(dt, weatherStage, cameraPos) {
    if (cyclePlaying) {
      timeOfDay = (timeOfDay + dt / CYCLE_DURATION_SEC) % 1;
    }

    const targetRain =
      weatherStage === 'rain' ? 1 : weatherStage === 'overcast' ? 0.3 : weatherStage === 'drying' ? 0.16 : 0;
    rainStrength += (targetRain - rainStrength) * Math.min(1, dt * 1.8);

    const sunAngle = (timeOfDay - 0.25) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    const sx = Math.cos(sunAngle);
    const sy = sunElev * 0.78;
    const sz = 0.42;
    sunDir.set(sx, sy, sz).normalize();

    const dayAmount = Math.max(0, Math.min(1, (sunElev + 0.1) / 0.55));
    const twilight = Math.max(0, 1 - Math.abs(sunElev - 0.04) / 0.32);
    const nightAmount = Math.max(0, Math.min(1, 1 - dayAmount));

    // Sky dome colors
    curTop.copy(cTopNight).lerp(cTopDay, dayAmount);
    curHor.copy(cHorNight).lerp(cHorDay, dayAmount);
    curGlow.copy(cGlowDay).lerp(cGlowSunset, twilight);

    if (twilight > 0.01) {
      curTop.lerp(cTopSunset, twilight * 0.55);
      curHor.lerp(cHorSunset, twilight * 0.72);
    }
    if (rainStrength > 0.01) {
      curTop.lerp(cRainTop, rainStrength * 0.78);
      curHor.lerp(cRainHor, rainStrength * 0.78);
      curGlow.multiplyScalar(1 - rainStrength * 0.85);
    }

    domeMat.uniforms.uTop.value.copy(curTop);
    domeMat.uniforms.uHorizon.value.copy(curHor);
    domeMat.uniforms.uGlow.value.copy(curGlow);
    domeMat.uniforms.uSun.value.copy(sunDir);
    domeMat.uniforms.uSunUp.value = Math.max(0, Math.min(1, (sunElev + 0.05) / 0.2)) * (1 - rainStrength * 0.9);

    scene.fog.color.copy(curHor);
    scene.fog.density = 0.00105 + rainStrength * 0.0016 + nightAmount * 0.0003;

    // Cratered Moon orbits opposite the sun, faces the valley
    const moonDist = 370;
    moonMesh.position.set(-sunDir.x * moonDist, -sunDir.y * moonDist + 32, -sunDir.z * moonDist - 40);
    moonMesh.lookAt(0, 0, 0);
    moonMesh.visible = moonMesh.position.y > -20;
    moonMat.uniforms.uAlpha.value = Math.max(0, Math.min(1, (nightAmount * 1.15 + 0.12) * (1 - rainStrength * 0.85)));

    // Stars rotate gently across the sky
    stars.rotation.y += dt * 0.003;
    starMat.opacity = Math.max(0, Math.pow(nightAmount, 1.35) * 0.92 * (1 - rainStrength));

    // Smoothly glide key light between sun & moon
    if (sunElev >= -0.06) {
      keyLight.position.set(sunDir.x * 260, Math.max(28, sunDir.y * 260), sunDir.z * 260);
      keyLight.color.copy(cSunNoon).lerp(cSunLow, twilight * 0.88);
      keyLight.intensity = (0.45 + dayAmount * 2.05) * (1 - rainStrength * 0.48);
    } else {
      keyLight.position.set(moonMesh.position.x * 0.65, Math.max(45, moonMesh.position.y * 0.65), moonMesh.position.z * 0.65);
      keyLight.color.copy(cMoonKey);
      keyLight.intensity = 0.62 * (1 - rainStrength * 0.35);
    }
    hemiLight.intensity = (0.3 + dayAmount * 0.56) * (1 - rainStrength * 0.25);

    // 3D Rain streaks
    const activeRain = weatherStage === 'rain' ? rainStrength : 0;
    rainMat.opacity = activeRain * 0.52;
    rainLines.visible = activeRain > 0.04;

    if (rainLines.visible) {
      const cx = cameraPos ? cameraPos.x * 0.35 : 0;
      const cz = cameraPos ? cameraPos.z * 0.35 : 0;
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < dropCount; i += 1) {
        const drop = rainSeeds[i];
        drop.y -= drop.speed * dt;
        drop.x -= 9.5 * dt;
        if (drop.y < -2) {
          drop.y = 82 + (i % 26);
          drop.x = cx + ((i * 37) % 280) - 140;
          drop.z = cz + ((i * 53) % 240) - 120;
        }
        const idx = i * 6;
        arr[idx] = drop.x;
        arr[idx + 1] = drop.y;
        arr[idx + 2] = drop.z;
        arr[idx + 3] = drop.x - 0.6;
        arr[idx + 4] = drop.y - 3.4;
        arr[idx + 5] = drop.z;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    return {
      nightAmount,
      wetAmount: weatherStage === 'rain' ? rainStrength : weatherStage === 'drying' ? 0.35 : 0,
      stageName: getSkyStageName(timeOfDay),
    };
  }

  return { update, setTimePreset, setShadows };
}
