/* ============================================================================
   COBBLECREST — TOWERING SNOW-CAPPED ALPS (220m–560m!), DAY/NIGHT SKY & RAIN
   - Realistic proportion to the 440m city: monumental 220m–560m jagged Alpine
     massifs encircle the entire valley, with emerald foothills sweeping up
     into dark granite cliffs, glacial couloirs & sunlit snow caps!
   - Smooth Day / Sunset (Alpenglow!) / Starry Night (3,200 stars) / Sunrise
   - Dynamic 3D Rain streaks re-centered around the player
   ============================================================================ */

import * as THREE from 'three';

const CYCLE_SECONDS = 500;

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
    float h = clamp(dir.y * 0.96 + 0.05, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
    col = mix(col, uTopColor, smoothstep(0.28, 0.9, h));
    float below = smoothstep(0.02, -0.18, dir.y);
    col = mix(col, uGroundMistColor, below);

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 11.0) * 0.45 * uSunGlowStrength;
    float disc = smoothstep(0.9968, 0.9993, sunDot) * uSunGlowStrength;
    col += uSunGlowColor * (halo + disc * 1.2) * (1.0 - below * 0.85);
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

/**
 * Builds a towering, realistic, sharp-ridged Alpine peak with vertex-colored
 * pine foothills -> dark alpine granite -> glacial snow couloirs -> crisp snow summit!
 */
function buildAlpinePeakGeometry(baseRadius, height, seed) {
  const radialSegs = 20;
  const heightSegs = 14;
  const positions = [];
  const colors = [];
  const indices = [];

  const cForest = new THREE.Color('#355e4c');
  const cRockDark = new THREE.Color('#475569');
  const cRockLight = new THREE.Color('#6c7c94');
  const cSnow = new THREE.Color('#f8fafc');
  const tmp = new THREE.Color();

  for (let iy = 0; iy <= heightSegs; iy += 1) {
    const v = iy / heightSegs;
    const y = v * height;
    // Dramatic concave Matterhorn / Eiger sweep: wide skirt tapering into dramatic rocky ridges!
    const taper = Math.pow(1 - v, 1.12);

    for (let ix = 0; ix <= radialSegs; ix += 1) {
      const a = (ix / radialSegs) * Math.PI * 2;
      // Sharp multi-arête alpine ridges + secondary couloirs
      const ar1 = Math.abs(Math.sin(a * 2.0 + seed)) * 0.34;
      const ar2 = Math.cos(a * 3.0 - seed * 1.4 + v * 1.6) * 0.19;
      const crag = Math.sin(a * 7.0 + v * 5.2 + seed) * 0.08;
      const ridgeMul = 0.84 + (ar1 + ar2 + crag) * (1 - v * 0.25);

      const r = baseRadius * taper * ridgeMul;
      const leanX = Math.sin(seed * 1.7) * v * baseRadius * 0.18;
      const leanZ = Math.cos(seed * 2.1) * v * baseRadius * 0.18;

      positions.push(Math.sin(a) * r + leanX, y, Math.cos(a) * r + leanZ);

      // Realistic Alpine altitude bands: pine treeline -> steep granite -> jagged snowline!
      const snowCouloir = Math.sin(a * 4.0 + seed) * 0.08 + Math.cos(a * 7.0 - seed) * 0.04;
      const snowLine = 0.44 + snowCouloir;

      if (v < 0.2) {
        tmp.copy(cForest).lerp(cRockDark, v / 0.2);
      } else if (v < snowLine - 0.1) {
        const k = (v - 0.2) / Math.max(0.05, snowLine - 0.3);
        tmp.copy(cRockDark).lerp(cRockLight, k);
      } else if (v < snowLine + 0.09) {
        const k = (v - (snowLine - 0.1)) / 0.19;
        tmp.copy(cRockLight).lerp(cSnow, smooth01(k));
      } else {
        tmp.copy(cSnow);
      }

      // Dramatic alpine face shading (sunward vs shaded glacial faces!)
      const facetShade = 0.82 + 0.22 * Math.sin(a * 2.0 + seed * 0.8);
      colors.push(tmp.r * facetShade, tmp.g * facetShade, tmp.b * facetShade);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy += 1) {
    for (let ix = 0; ix < radialSegs; ix += 1) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a continuous emerald alpine valley floor & rising foothills (`r = 215..780m`)
 * connecting the city outskirts smoothly up into the mountain bases!
 */
function buildValleyFoothillsGeometry() {
  const radSegs = 72;
  const ringSegs = 22;
  const rInner = 205;
  const rOuter = 820;
  const pos = [];
  const col = [];
  const idx = [];

  const cGrass = new THREE.Color('#4c8e6b');
  const cForest = new THREE.Color('#346854');
  const cSlate = new THREE.Color('#5a728e');
  const tmp = new THREE.Color();

  for (let ir = 0; ir <= ringSegs; ir += 1) {
    const f = ir / ringSegs;
    const r = rInner + Math.pow(f, 1.35) * (rOuter - rInner);
    for (let ia = 0; ia <= radSegs; ia += 1) {
      const a = (ia / radSegs) * Math.PI * 2;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      const swell =
        Math.pow(f, 1.55) * 92 +
        Math.sin(a * 5 + f * 4) * f * 24 +
        Math.cos(a * 9 - f * 3) * f * 12;
      const y = ir === 0 ? -0.15 : Math.max(-0.15, swell);
      pos.push(x, y, z);

      if (f < 0.35) tmp.copy(cGrass).lerp(cForest, f / 0.35);
      else tmp.copy(cForest).lerp(cSlate, (f - 0.35) / 0.65);
      col.push(tmp.r, tmp.g, tmp.b);
    }
  }

  const stride = radSegs + 1;
  for (let ir = 0; ir < ringSegs; ir += 1) {
    for (let ia = 0; ia < radSegs; ia += 1) {
      const a = ir * stride + ia;
      const b = a + 1;
      const c = (ir + 1) * stride + ia;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function buildTownSky(scene) {
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#1d4ed8') },
    uMidColor: { value: new THREE.Color('#7dd3fc') },
    uHorizonColor: { value: new THREE.Color('#e0f2fe') },
    uGroundMistColor: { value: new THREE.Color('#8cb5cc') },
    uSunDir: { value: new THREE.Vector3(0.45, 0.7, -0.5).normalize() },
    uSunGlowColor: { value: new THREE.Color('#fef3c7') },
    uSunGlowStrength: { value: 1.0 },
  };

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(1850, 36, 24),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  scene.add(skyDome);

  // 3,200 multi-tinted twinkling Alpine night stars
  const starCount = 3200;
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
    const phi = Math.acos(0.06 + Math.random() * 0.94);
    const r = 1520 + Math.random() * 160;
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.cos(phi) + 40;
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
    size: 4.2,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Crescent/glowing Alpine Moon high above the snowy ridges
  const moonMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0 });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(28, 20, 14), moonMat);
  moon.position.set(-480, 620, -980);
  scene.add(moon);

  // Seamless sweeping valley foothills + 2 towering rings of realistic snow-capped Alps!
  const foothillMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });
  const foothills = new THREE.Mesh(buildValleyFoothillsGeometry(), foothillMat);
  scene.add(foothills);

  const alpsGroup = new THREE.Group();
  scene.add(alpsGroup);
  const alpsMats = [];

  const mountainRings = [
    { dist: 620, count: 18, minH: 220, maxH: 365, minR: 165, maxR: 255, tint: 1.0 },
    { dist: 940, count: 22, minH: 345, maxH: 560, minR: 225, maxR: 340, tint: 0.9 },
  ];

  for (const ring of mountainRings) {
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.02,
      flatShading: true,
    });
    alpsMats.push({ mat, tint: ring.tint });

    for (let i = 0; i < ring.count; i += 1) {
      const a = (i / ring.count) * Math.PI * 2 + ring.dist * 0.008;
      const hash = (i * 37 + ring.dist) % 13;
      const h = ring.minH + (hash / 12) * (ring.maxH - ring.minH);
      const r = ring.minR + ((i * 29) % 10) * ((ring.maxR - ring.minR) / 9);
      const seed = i * 2.1 + ring.dist * 0.02;

      const peak = new THREE.Mesh(buildAlpinePeakGeometry(r, h, seed), mat);
      peak.position.set(Math.sin(a) * ring.dist, -14, Math.cos(a) * ring.dist);
      peak.rotation.y = i * 0.9;
      alpsGroup.add(peak);

      // Flanking sub-peak buttresses so the mountain chain forms continuous realistic massifs!
      if (i % 2 === 0) {
        const subA = a + 0.14;
        const subPeak = new THREE.Mesh(
          buildAlpinePeakGeometry(r * 0.72, h * 0.64, seed + 3.7),
          mat
        );
        subPeak.position.set(
          Math.sin(subA) * (ring.dist - 55),
          -18,
          Math.cos(subA) * (ring.dist - 55)
        );
        subPeak.rotation.y = i * 1.3;
        alpsGroup.add(subPeak);
      }
    }
  }

  // 3D Rain streaks re-centered dynamically around player
  const rainCount = 1200;
  const rainGeo = new THREE.BufferGeometry();
  const rainArr = new Float32Array(rainCount * 6);
  const rainSeeds = [];
  for (let i = 0; i < rainCount; i += 1) {
    rainSeeds.push({
      x: (Math.random() - 0.5) * 90,
      y: Math.random() * 48,
      z: (Math.random() - 0.5) * 90,
      speed: 36 + Math.random() * 14,
    });
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainArr, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.52 });
  const rainMesh = new THREE.LineSegments(rainGeo, rainMat);
  rainMesh.visible = false;
  scene.add(rainMesh);

  // Lighting rig (shadow camera tracks the player so shadows stay crisp across the whole 440m city!)
  const hemi = new THREE.HemisphereLight('#e0f2fe', '#6b7280', 1.02);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight('#fff8eb', 2.05);
  sunLight.position.set(110, 155, 85);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -95;
  sunLight.shadow.camera.right = 95;
  sunLight.shadow.camera.top = 95;
  sunLight.shadow.camera.bottom = -95;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 420;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.radius = 2.0;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const P = {
    sunrise: {
      top: new THREE.Color('#3b3a72'),
      mid: new THREE.Color('#f472b6'),
      hor: new THREE.Color('#fed7aa'),
      mist: new THREE.Color('#c99bb0'),
      sun: new THREE.Color('#ffedd5'),
      fog: new THREE.Color('#e6bcc8'),
      alps: new THREE.Color('#ffe0d2'),
    },
    day: {
      top: new THREE.Color('#1d4ed8'),
      mid: new THREE.Color('#7dd3fc'),
      hor: new THREE.Color('#dff4ff'),
      mist: new THREE.Color('#97c1d8'),
      sun: new THREE.Color('#fffbeb'),
      fog: new THREE.Color('#cfeaf9'),
      alps: new THREE.Color('#f4f9ff'),
    },
    sunset: {
      top: new THREE.Color('#312e81'),
      mid: new THREE.Color('#fb7185'),
      hor: new THREE.Color('#fbbf24'),
      mist: new THREE.Color('#b67890'),
      sun: new THREE.Color('#fde047'),
      fog: new THREE.Color('#e5a092'),
      alps: new THREE.Color('#ffd0bc'),
    },
    night: {
      top: new THREE.Color('#060918'),
      mid: new THREE.Color('#111834'),
      hor: new THREE.Color('#23204d'),
      mist: new THREE.Color('#12182e'),
      sun: new THREE.Color('#93c5fd'),
      fog: new THREE.Color('#11172d'),
      alps: new THREE.Color('#425387'),
    },
    rainTint: new THREE.Color('#475569'),
  };

  let cyclePos = 0.24;
  let timeMode = 'auto';
  let rainBlend = 0;

  const TARGETS = { sunrise: 0.045, day: 0.34, sunset: 0.705, night: 0.88 };
  const tmpFog = new THREE.Color();
  const tmpAlps = new THREE.Color();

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
    let sx = 110;
    let sy = 155;
    let sz = 80;
    let sunInt = 2.05;
    let hemiInt = 1.02;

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
      lerpCol(from.alps, to.alps, k, tmpAlps);
      sx = 150 - t * 35;
      sy = 30 + t * 80;
      sz = -55 + t * 75;
      sunInt = 0.78 + smooth01(t) * 1.25;
      hemiInt = 0.48 + smooth01(t) * 0.54;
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
      tmpAlps.copy(P.day.alps);
      const arc = t * Math.PI;
      sx = Math.cos(arc) * 135;
      sy = 85 + Math.sin(arc) * 75;
      sz = 70 - Math.sin(arc) * 25;
      sunInt = 1.95 + Math.sin(arc) * 0.25;
      hemiInt = 1.0 + Math.sin(arc) * 0.14;
      glowStr = 0.92;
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
      lerpCol(from.alps, to.alps, k, tmpAlps);
      sx = -140 - t * 20;
      sy = 72 - t * 50;
      sz = -50;
      sunInt = 1.85 - smooth01(t) * 1.3;
      hemiInt = 0.96 - smooth01(t) * 0.55;
      starOp = Math.max(0, (t - 0.4) / 0.6);
      glowStr = 1.45 - t * 0.92;
    } else {
      skyUniforms.uTopColor.value.copy(P.night.top);
      skyUniforms.uMidColor.value.copy(P.night.mid);
      skyUniforms.uHorizonColor.value.copy(P.night.hor);
      skyUniforms.uGroundMistColor.value.copy(P.night.mist);
      skyUniforms.uSunGlowColor.value.copy(P.night.sun);
      tmpFog.copy(P.night.fog);
      tmpAlps.copy(P.night.alps);
      sx = -85;
      sy = 125;
      sz = 55;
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
      tmpFog.lerp(P.rainTint, rainBlend * 0.58);
      sunInt *= 1 - rainBlend * 0.38;
      glowStr *= 1 - rainBlend * 0.65;
    }

    skyUniforms.uSunDir.value.set(sx, sy, sz).normalize();
    skyUniforms.uSunGlowStrength.value = glowStr;

    // Follow player gently with crisp shadow frustum across the entire 440m city!
    sunLight.target.position.set(focusX, 0, focusZ);
    sunLight.position.set(focusX + sx, sy, focusZ + sz);
    sunLight.color.copy(skyUniforms.uSunGlowColor.value);
    sunLight.intensity = sunInt;
    hemi.intensity = hemiInt;
    if (scene.fog) scene.fog.color.copy(tmpFog);

    alpsMats.forEach(({ mat, tint }) => {
      mat.color.copy(tmpAlps).multiplyScalar(tint);
    });
    foothillMat.color.copy(tmpAlps);

    starMat.opacity = starOp * (1 - rainBlend * 0.75);
    stars.rotation.y = elapsed * 0.002;
    moonMat.opacity = starOp * (1 - rainBlend * 0.75);
    moon.visible = moonMat.opacity > 0.02;

    rainMesh.visible = isRaining;
    if (isRaining) {
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i += 1) {
        const rs = rainSeeds[i];
        rs.y -= rs.speed * dt;
        if (rs.y < 0) rs.y = 48;
        const wx = focusX + rs.x;
        const wz = focusZ + rs.z;
        arr[i * 6] = wx;
        arr[i * 6 + 1] = rs.y;
        arr[i * 6 + 2] = wz;
        arr[i * 6 + 3] = wx - 0.3;
        arr[i * 6 + 4] = rs.y - 1.5;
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
