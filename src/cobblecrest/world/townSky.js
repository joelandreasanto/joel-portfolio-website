/* ============================================================================
   COBBLECREST — REALISTIC DAY / SUNSET / STARRY NIGHT / SUNRISE SKY + 3D RAIN
   - Smooth realistic daylight cycle (Auto / Sunrise / Day / Sunset / Night)
   - 2,600 multi-tinted twinkling stars + crescent moon + sun halo
   - Dynamic 3D Rain particles with atmospheric overcast tint
   - Rolling emerald/alpine hills framing the 260m town out to the horizon!
   ============================================================================ */

import * as THREE from 'three';

const CYCLE_SECONDS = 480; // 8-min full cycle (~4.5 min Day, crisp Sunrise/Sunset, ~2 min Starry Night)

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
  uniform vec3 uGroundMistColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlowColor;
  uniform float uSunGlowStrength;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.95 + 0.06, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.35, h));
    col = mix(col, uTopColor, smoothstep(0.28, 0.9, h));
    float below = smoothstep(0.03, -0.18, dir.y);
    col = mix(col, uGroundMistColor, below);

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 10.0) * 0.45 * uSunGlowStrength;
    float disc = smoothstep(0.9965, 0.9993, sunDot) * uSunGlowStrength;
    col += uSunGlowColor * (halo + disc * 1.15) * (1.0 - below * 0.85);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function smooth01(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function lerpCol(a, b, t, out) {
  return out.copy(a).lerp(b, smooth01(t));
}

export function buildTownSky(scene) {
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#2563eb') },
    uMidColor: { value: new THREE.Color('#7dd3fc') },
    uHorizonColor: { value: new THREE.Color('#e0f2fe') },
    uGroundMistColor: { value: new THREE.Color('#8eb6c9') },
    uSunDir: { value: new THREE.Vector3(0.45, 0.7, -0.5).normalize() },
    uSunGlowColor: { value: new THREE.Color('#fef3c7') },
    uSunGlowStrength: { value: 1.0 },
  };

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(580, 32, 22),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  scene.add(skyDome);

  // 2,600 multi-tinted twinkling stars
  const starCount = 2600;
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#fef08a'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#fbcfe8'),
  ];
  for (let i = 0; i < starCount; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.05 + Math.random() * 0.95);
    const r = 470 + Math.random() * 60;
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.cos(phi) + 18;
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const sc = palette[i % palette.length];
    const br = 0.7 + Math.random() * 0.3;
    sCol[i * 3] = sc.r * br;
    sCol[i * 3 + 1] = sc.g * br;
    sCol[i * 3 + 2] = sc.b * br;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const starMat = new THREE.PointsMaterial({
    vertexColors: true,
    size: 2.1,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Soft glowing full/crescent moon
  const moonMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0 });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(12, 18, 14), moonMat);
  moon.position.set(-165, 220, -320);
  scene.add(moon);

  // Surrounding Rolling Countryside Hills outside the 260m town perimeter (eliminates empty void!)
  const hillGroup = new THREE.Group();
  const hillMat = new THREE.MeshStandardMaterial({
    color: '#5a9478',
    roughness: 0.9,
    metalness: 0.02,
  });
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const dist = 215 + (i % 3) * 48;
    const rad = 65 + (i % 4) * 22;
    const h = 28 + ((i * 19) % 36);
    const hill = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), hillMat);
    hill.scale.set(1.25, h / rad, 1.15);
    hill.position.set(Math.sin(a) * dist, -4, Math.cos(a) * dist);
    hillGroup.add(hill);
  }
  scene.add(hillGroup);

  // 3D Rain streaks surrounding the player (re-centered dynamically around player!)
  const rainCount = 1100;
  const rainGeo = new THREE.BufferGeometry();
  const rainArr = new Float32Array(rainCount * 6);
  const rainSeeds = [];
  for (let i = 0; i < rainCount; i += 1) {
    const rx = (Math.random() - 0.5) * 84;
    const ry = Math.random() * 44;
    const rz = (Math.random() - 0.5) * 84;
    rainSeeds.push({ x: rx, y: ry, z: rz, speed: 34 + Math.random() * 14 });
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainArr, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.52 });
  const rainMesh = new THREE.LineSegments(rainGeo, rainMat);
  rainMesh.visible = false;
  scene.add(rainMesh);

  // Lighting rig
  const hemi = new THREE.HemisphereLight('#e0f2fe', '#6b7280', 1.05);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight('#fff8eb', 2.0);
  sunLight.position.set(85, 130, 75);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -135;
  sunLight.shadow.camera.right = 135;
  sunLight.shadow.camera.top = 135;
  sunLight.shadow.camera.bottom = -135;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 360;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.radius = 2.0;
  scene.add(sunLight);

  const P = {
    sunrise: {
      top: new THREE.Color('#3b3a72'),
      mid: new THREE.Color('#f472b6'),
      hor: new THREE.Color('#fed7aa'),
      mist: new THREE.Color('#c99bb0'),
      sun: new THREE.Color('#ffedd5'),
      fog: new THREE.Color('#e6b6c2'),
      hill: new THREE.Color('#6a8278'),
    },
    day: {
      top: new THREE.Color('#1d4ed8'),
      mid: new THREE.Color('#7dd3fc'),
      hor: new THREE.Color('#e0f2fe'),
      mist: new THREE.Color('#9bc2d6'),
      sun: new THREE.Color('#fffbeb'),
      fog: new THREE.Color('#cde9fa'),
      hill: new THREE.Color('#5a987b'),
    },
    sunset: {
      top: new THREE.Color('#312e81'),
      mid: new THREE.Color('#fb7185'),
      hor: new THREE.Color('#fbbf24'),
      mist: new THREE.Color('#b67890'),
      sun: new THREE.Color('#fde047'),
      fog: new THREE.Color('#e29a8e'),
      hill: new THREE.Color('#66716e'),
    },
    night: {
      top: new THREE.Color('#060918'),
      mid: new THREE.Color('#111834'),
      hor: new THREE.Color('#23204d'),
      mist: new THREE.Color('#12182e'),
      sun: new THREE.Color('#93c5fd'),
      fog: new THREE.Color('#12172e'),
      hill: new THREE.Color('#233447'),
    },
    rainTint: new THREE.Color('#475569'),
  };

  let cyclePos = 0.25;
  let timeMode = 'auto';
  let rainBlend = 0;

  const TARGETS = { sunrise: 0.045, day: 0.34, sunset: 0.705, night: 0.88 };
  const tmpFog = new THREE.Color();

  function getPhaseLabel(p) {
    if (p < 0.09) return 'Sunrise';
    if (p < 0.64) return 'Day';
    if (p < 0.76) return 'Sunset';
    return 'Night';
  }

  function update(dt, elapsed, isRaining, focusX = 0, focusZ = 0) {
    if (timeMode === 'auto') {
      cyclePos = (cyclePos + dt / CYCLE_SECONDS) % 1;
    } else {
      const target = TARGETS[timeMode] ?? 0.34;
      let diff = target - cyclePos;
      if (diff > 0.5) diff -= 1;
      if (diff < -0.5) diff += 1;
      cyclePos = (cyclePos + diff * Math.min(1, dt * 2.5) + 1) % 1;
    }

    rainBlend += ((isRaining ? 1 : 0) - rainBlend) * Math.min(1, dt * 2.2);

    const p = cyclePos;
    let starOp = 0;
    let glowStr = 1.0;
    let sx = 95;
    let sy = 135;
    let sz = 65;
    let sunInt = 2.0;
    let hemiInt = 1.05;

    if (p < 0.09) {
      const t = p / 0.09;
      const from = t < 0.5 ? P.night : P.sunrise;
      const to = t < 0.5 ? P.sunrise : P.day;
      const k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
      lerpCol(from.top, to.top, k, skyUniforms.uTopColor.value);
      lerpCol(from.mid, to.mid, k, skyUniforms.uMidColor.value);
      lerpCol(from.hor, to.hor, k, skyUniforms.uHorizonColor.value);
      lerpCol(from.mist, to.mist, k, skyUniforms.uGroundMistColor.value);
      lerpCol(from.sun, to.sun, k, skyUniforms.uSunGlowColor.value);
      lerpCol(from.fog, to.fog, k, tmpFog);
      lerpCol(from.hill, to.hill, k, hillMat.color);
      sx = 140 - t * 35;
      sy = 25 + t * 75;
      sz = -50 + t * 70;
      sunInt = 0.75 + smooth01(t) * 1.25;
      hemiInt = 0.45 + smooth01(t) * 0.6;
      starOp = Math.max(0, 1 - t * 1.8);
      glowStr = 1.25;
    } else if (p < 0.64) {
      const t = (p - 0.09) / 0.55;
      skyUniforms.uTopColor.value.copy(P.day.top);
      skyUniforms.uMidColor.value.copy(P.day.mid);
      skyUniforms.uHorizonColor.value.copy(P.day.hor);
      skyUniforms.uGroundMistColor.value.copy(P.day.mist);
      skyUniforms.uSunGlowColor.value.copy(P.day.sun);
      tmpFog.copy(P.day.fog);
      hillMat.color.copy(P.day.hill);
      const arc = t * Math.PI;
      sx = Math.cos(arc) * 125;
      sy = 78 + Math.sin(arc) * 65;
      sz = 62 - Math.sin(arc) * 25;
      sunInt = 1.9 + Math.sin(arc) * 0.25;
      hemiInt = 1.0 + Math.sin(arc) * 0.15;
      glowStr = 0.9;
    } else if (p < 0.76) {
      const t = (p - 0.64) / 0.12;
      const from = t < 0.52 ? P.day : P.sunset;
      const to = t < 0.52 ? P.sunset : P.night;
      const k = t < 0.52 ? t / 0.52 : (t - 0.52) / 0.48;
      lerpCol(from.top, to.top, k, skyUniforms.uTopColor.value);
      lerpCol(from.mid, to.mid, k, skyUniforms.uMidColor.value);
      lerpCol(from.hor, to.hor, k, skyUniforms.uHorizonColor.value);
      lerpCol(from.mist, to.mist, k, skyUniforms.uGroundMistColor.value);
      lerpCol(from.sun, to.sun, k, skyUniforms.uSunGlowColor.value);
      lerpCol(from.fog, to.fog, k, tmpFog);
      lerpCol(from.hill, to.hill, k, hillMat.color);
      sx = -130 - t * 20;
      sy = 68 - t * 48;
      sz = -45;
      sunInt = 1.85 - smooth01(t) * 1.3;
      hemiInt = 0.95 - smooth01(t) * 0.55;
      starOp = Math.max(0, (t - 0.4) / 0.6);
      glowStr = 1.4 - t * 0.9;
    } else {
      skyUniforms.uTopColor.value.copy(P.night.top);
      skyUniforms.uMidColor.value.copy(P.night.mid);
      skyUniforms.uHorizonColor.value.copy(P.night.hor);
      skyUniforms.uGroundMistColor.value.copy(P.night.mist);
      skyUniforms.uSunGlowColor.value.copy(P.night.sun);
      tmpFog.copy(P.night.fog);
      hillMat.color.copy(P.night.hill);
      sx = -75;
      sy = 115;
      sz = 50;
      sunInt = 0.58;
      hemiInt = 0.42;
      starOp = 0.94 + Math.sin(elapsed * 2.1) * 0.06;
      glowStr = 0.14;
    }

    if (rainBlend > 0.01) {
      skyUniforms.uTopColor.value.lerp(P.rainTint, rainBlend * 0.5);
      skyUniforms.uMidColor.value.lerp(P.rainTint, rainBlend * 0.55);
      skyUniforms.uHorizonColor.value.lerp(P.rainTint, rainBlend * 0.45);
      skyUniforms.uGroundMistColor.value.lerp(P.rainTint, rainBlend * 0.55);
      tmpFog.lerp(P.rainTint, rainBlend * 0.6);
      sunInt *= 1 - rainBlend * 0.38;
      glowStr *= 1 - rainBlend * 0.65;
    }

    skyUniforms.uSunDir.value.set(sx, sy, sz).normalize();
    skyUniforms.uSunGlowStrength.value = glowStr;
    sunLight.position.set(sx, sy, sz);
    sunLight.color.copy(skyUniforms.uSunGlowColor.value);
    sunLight.intensity = sunInt;
    hemi.intensity = hemiInt;
    if (scene.fog) scene.fog.color.copy(tmpFog);

    starMat.opacity = starOp * (1 - rainBlend * 0.75);
    stars.rotation.y = elapsed * 0.0025;
    moonMat.opacity = starOp * (1 - rainBlend * 0.75);
    moon.visible = moonMat.opacity > 0.02;

    rainMesh.visible = isRaining;
    if (isRaining) {
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i += 1) {
        const rs = rainSeeds[i];
        rs.y -= rs.speed * dt;
        if (rs.y < 0) rs.y = 44;
        const wx = focusX + rs.x;
        const wz = focusZ + rs.z;
        arr[i * 6] = wx;
        arr[i * 6 + 1] = rs.y;
        arr[i * 6 + 2] = wz;
        arr[i * 6 + 3] = wx - 0.28;
        arr[i * 6 + 4] = rs.y - 1.45;
        arr[i * 6 + 5] = wz;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    return { phase: getPhaseLabel(p), nightFactor: starOp };
  }

  update(0, 0, false, 0, 0);
  return {
    update,
    setTimeMode(m) {
      timeMode = m || 'auto';
    },
  };
}
