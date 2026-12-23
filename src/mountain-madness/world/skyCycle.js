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
  uniform vec3 uGroundMistColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlowColor;
  uniform float uSunGlowStrength;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.95 + 0.08, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
    col = mix(col, uTopColor, smoothstep(0.28, 0.9, h));

    // Blend cleanly below the horizon into soft atmospheric alpine mist (no harsh yellow void!)
    float below = smoothstep(0.04, -0.18, dir.y);
    col = mix(col, uGroundMistColor, below);

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 9.0) * 0.48 * uSunGlowStrength;
    float disc = smoothstep(0.9962, 0.9992, sunDot) * uSunGlowStrength;
    col += uSunGlowColor * (halo + disc * 1.2) * (1.0 - below * 0.85);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function smoothstep01(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/**
 * Builds an organic, vertex-colored, snow-capped distant alpine mountain peak
 * (varied multi-ridge silhouette + natural snow-line draping down upper crags).
 */
function buildSculptedDistantPeakGeometry(baseRadius, height, seed) {
  const radialSegs = 14;
  const heightSegs = 8;
  const positions = [];
  const colors = [];
  const indices = [];

  const cBase = new THREE.Color('#647fa3');
  const cMid = new THREE.Color('#8096ba');
  const cSnow = new THREE.Color('#f8fafc');
  const tmp = new THREE.Color();

  for (let iy = 0; iy <= heightSegs; iy += 1) {
    const v = iy / heightSegs;
    const y = v * height;
    // Slight concave alpine sweep (broader skirt, dramatic soaring summit!)
    const taper = Math.pow(1 - v, 0.88);

    for (let ix = 0; ix <= radialSegs; ix += 1) {
      const a = (ix / radialSegs) * Math.PI * 2;
      const ridge =
        1 +
        0.24 * Math.sin(a * 3 + seed) * (1 - v * 0.35) +
        0.15 * Math.cos(a * 5 - seed * 1.7 + v * 2.2) * (1 - v * 0.5);
      const r = baseRadius * taper * ridge;
      const leanX = Math.sin(seed * 1.3) * v * baseRadius * 0.16;
      const leanZ = Math.cos(seed * 1.9) * v * baseRadius * 0.16;

      positions.push(Math.sin(a) * r + leanX, y, Math.cos(a) * r + leanZ);

      // Natural snow line dipping down along mountain ridges
      const snowLine = 0.56 + Math.sin(a * 3 + seed) * 0.08;
      if (v < snowLine - 0.14) {
        tmp.copy(cBase).lerp(cMid, v / Math.max(0.01, snowLine - 0.14));
      } else if (v < snowLine + 0.08) {
        const st = (v - (snowLine - 0.14)) / 0.22;
        tmp.copy(cMid).lerp(cSnow, smoothstep01(st));
      } else {
        tmp.copy(cSnow);
      }

      const facetShade = 0.88 + 0.14 * Math.sin(a * 2 + seed);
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

export function buildMountainSky(scene) {
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#2563eb') },
    uMidColor: { value: new THREE.Color('#7dd3fc') },
    uHorizonColor: { value: new THREE.Color('#e0f2fe') },
    uGroundMistColor: { value: new THREE.Color('#8bb8c8') },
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

  // Distant Layered Snow-Capped Alpine Mountain Ranges pushed WAY back (385 & 545u)
  // so camera zoom never clashes AND every range has varied sculpted snow-capped silhouettes!
  const horizonGroup = new THREE.Group();
  scene.add(horizonGroup);
  const horizonMats = [];
  const ringConfigs = [
    { dist: 385, count: 18, minH: 98, maxH: 195, tintScale: 1.0 },
    { dist: 545, count: 22, minH: 145, maxH: 270, tintScale: 0.88 },
  ];
  for (const ring of ringConfigs) {
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.02,
      flatShading: true,
    });
    horizonMats.push({ mat, tintScale: ring.tintScale });
    for (let i = 0; i < ring.count; i += 1) {
      const a = (i / ring.count) * Math.PI * 2 + ring.dist * 0.017;
      // Leave a gentle lower valley pass behind the front camera (+Z) so zooming back feels open
      const isRearCameraPass = Math.cos(a) > 0.78;
      const hScale = isRearCameraPass ? 0.42 : 1.0;
      const h = (ring.minH + ((i * 37 + 13) % 11) * ((ring.maxH - ring.minH) / 10)) * hScale;
      const r = 72 + ((i * 23) % 44);
      const seed = i * 1.9 + ring.dist * 0.05;
      const peak = new THREE.Mesh(buildSculptedDistantPeakGeometry(r, h, seed), mat);
      peak.position.set(Math.sin(a) * ring.dist, -16, Math.cos(a) * ring.dist);
      peak.rotation.y = i * 0.85;
      horizonGroup.add(peak);

      // Add a smaller secondary shoulder peak nestled next to major peaks for organic mountain chains!
      if (!isRearCameraPass && i % 2 === 0) {
        const subA = a + 0.14;
        const subH = h * (0.58 + (i % 3) * 0.08);
        const subR = r * 0.72;
        const subPeak = new THREE.Mesh(buildSculptedDistantPeakGeometry(subR, subH, seed + 4.2), mat);
        subPeak.position.set(Math.sin(subA) * (ring.dist - 22), -18, Math.cos(subA) * (ring.dist - 22));
        subPeak.rotation.y = i * 1.4;
        horizonGroup.add(subPeak);
      }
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

  // Continuous periodic keyframes around [0, 1] for ultra-smooth C1 transitions:
  // Deep Night -> Pre-Dawn -> Alpine Sunrise -> Morning -> High Day -> Golden Hour -> Sunset -> Blue-Hour Dusk -> Deep Night
  const KEYFRAMES = [
    {
      p: 0.0,
      top: new THREE.Color('#050816'),
      mid: new THREE.Color('#101736'),
      hor: new THREE.Color('#23204f'),
      mist: new THREE.Color('#111730'),
      sun: new THREE.Color('#93c5fd'),
      fog: new THREE.Color('#121832'),
      peak: new THREE.Color('#445486'),
      rim: new THREE.Color('#6366f1'),
      sunInt: 0.66,
      hemiInt: 0.45,
      rimInt: 0.34,
      starOp: 0.96,
      moonOp: 0.95,
      glowStr: 0.12,
    },
    {
      p: 0.032,
      top: new THREE.Color('#1b1d4a'),
      mid: new THREE.Color('#6b3b7c'),
      hor: new THREE.Color('#f4978e'),
      mist: new THREE.Color('#62476b'),
      sun: new THREE.Color('#fda4af'),
      fog: new THREE.Color('#6d4b6e'),
      peak: new THREE.Color('#b086a2'),
      rim: new THREE.Color('#f472b6'),
      sunInt: 0.55,
      hemiInt: 0.58,
      rimInt: 0.44,
      starOp: 0.48,
      moonOp: 0.42,
      glowStr: 0.72,
    },
    {
      p: 0.072,
      top: new THREE.Color('#354482'),
      mid: new THREE.Color('#f472b6'),
      hor: new THREE.Color('#fed7aa'),
      mist: new THREE.Color('#c89bb4'),
      sun: new THREE.Color('#ffedd5'),
      fog: new THREE.Color('#e8b8c8'),
      peak: new THREE.Color('#ffe0d2'),
      rim: new THREE.Color('#fbcfe8'),
      sunInt: 1.38,
      hemiInt: 0.86,
      rimInt: 0.54,
      starOp: 0.04,
      moonOp: 0.04,
      glowStr: 1.24,
    },
    {
      p: 0.135,
      top: new THREE.Color('#2563eb'),
      mid: new THREE.Color('#7dd3fc'),
      hor: new THREE.Color('#e0f2fe'),
      mist: new THREE.Color('#97c4da'),
      sun: new THREE.Color('#fffbeb'),
      fog: new THREE.Color('#cceafa'),
      peak: new THREE.Color('#f2f7ff'),
      rim: new THREE.Color('#bae6fd'),
      sunInt: 1.98,
      hemiInt: 1.08,
      rimInt: 0.48,
      starOp: 0.0,
      moonOp: 0.0,
      glowStr: 0.96,
    },
    {
      p: 0.36,
      top: new THREE.Color('#1d4ed8'),
      mid: new THREE.Color('#67c8f8'),
      hor: new THREE.Color('#dff4ff'),
      mist: new THREE.Color('#8cbcd4'),
      sun: new THREE.Color('#fffef5'),
      fog: new THREE.Color('#c5e8fa'),
      peak: new THREE.Color('#f5f9ff'),
      rim: new THREE.Color('#e0f2fe'),
      sunInt: 2.22,
      hemiInt: 1.22,
      rimInt: 0.46,
      starOp: 0.0,
      moonOp: 0.0,
      glowStr: 0.88,
    },
    {
      p: 0.565,
      top: new THREE.Color('#2855b8'),
      mid: new THREE.Color('#93c5fd'),
      hor: new THREE.Color('#fde68a'),
      mist: new THREE.Color('#b6b2b0'),
      sun: new THREE.Color('#fef08a'),
      fog: new THREE.Color('#dfd5c8'),
      peak: new THREE.Color('#fff1dc'),
      rim: new THREE.Color('#fde68a'),
      sunInt: 1.95,
      hemiInt: 1.05,
      rimInt: 0.54,
      starOp: 0.0,
      moonOp: 0.0,
      glowStr: 1.12,
    },
    {
      p: 0.675,
      top: new THREE.Color('#312e81'),
      mid: new THREE.Color('#fb7185'),
      hor: new THREE.Color('#fbbf24'),
      mist: new THREE.Color('#b67892'),
      sun: new THREE.Color('#fde047'),
      fog: new THREE.Color('#e59b8f'),
      peak: new THREE.Color('#ffd3c0'),
      rim: new THREE.Color('#fb7185'),
      sunInt: 1.32,
      hemiInt: 0.82,
      rimInt: 0.62,
      starOp: 0.14,
      moonOp: 0.12,
      glowStr: 1.38,
    },
    {
      p: 0.748,
      top: new THREE.Color('#161642'),
      mid: new THREE.Color('#5a2d6b'),
      hor: new THREE.Color('#b85d79'),
      mist: new THREE.Color('#3b2c52'),
      sun: new THREE.Color('#f9a8d4'),
      fog: new THREE.Color('#423058'),
      peak: new THREE.Color('#806694'),
      rim: new THREE.Color('#c084fc'),
      sunInt: 0.52,
      hemiInt: 0.55,
      rimInt: 0.44,
      starOp: 0.62,
      moonOp: 0.58,
      glowStr: 0.58,
    },
    {
      p: 0.825,
      top: new THREE.Color('#050816'),
      mid: new THREE.Color('#101736'),
      hor: new THREE.Color('#23204f'),
      mist: new THREE.Color('#111730'),
      sun: new THREE.Color('#93c5fd'),
      fog: new THREE.Color('#121832'),
      peak: new THREE.Color('#445486'),
      rim: new THREE.Color('#6366f1'),
      sunInt: 0.66,
      hemiInt: 0.45,
      rimInt: 0.34,
      starOp: 0.96,
      moonOp: 0.95,
      glowStr: 0.12,
    },
  ];
  const rainTint = new THREE.Color('#475569');

  let cyclePos = 0.24;
  let timeMode = 'auto';
  let rainBlend = 0;

  const MODE_TARGETS = {
    sunrise: 0.072,
    day: 0.36,
    sunset: 0.675,
    night: 0.9,
  };

  const tmpFog = new THREE.Color();
  const tmpPeak = new THREE.Color();
  const tmpRim = new THREE.Color();

  function cosineEase(t) {
    const x = Math.max(0, Math.min(1, t));
    return 0.5 - 0.5 * Math.cos(x * Math.PI);
  }

  function sampleKeyframes(p) {
    let idxA = KEYFRAMES.length - 1;
    let idxB = 0;
    let span = 1 - KEYFRAMES[idxA].p + KEYFRAMES[0].p;
    let localT = 0;

    for (let i = 0; i < KEYFRAMES.length - 1; i += 1) {
      if (p >= KEYFRAMES[i].p && p <= KEYFRAMES[i + 1].p) {
        idxA = i;
        idxB = i + 1;
        span = KEYFRAMES[idxB].p - KEYFRAMES[idxA].p;
        localT = (p - KEYFRAMES[idxA].p) / Math.max(0.0001, span);
        break;
      }
    }
    if (idxB === 0) {
      const distFromA = p >= KEYFRAMES[idxA].p ? p - KEYFRAMES[idxA].p : 1 - KEYFRAMES[idxA].p + p;
      localT = distFromA / Math.max(0.0001, span);
    }

    return { a: KEYFRAMES[idxA], b: KEYFRAMES[idxB], k: cosineEase(localT) };
  }

  function getPhaseLabel(p) {
    if (p >= 0.025 && p < 0.115) return 'Sunrise';
    if (p >= 0.115 && p < 0.61) return 'Day';
    if (p >= 0.61 && p < 0.77) return 'Sunset';
    return 'Night';
  }

  function update(dt, elapsed, isRaining = false) {
    if (timeMode === 'auto') {
      cyclePos = (cyclePos + dt / CYCLE_SECONDS) % 1;
    } else {
      const target = MODE_TARGETS[timeMode] ?? 0.36;
      let diff = target - cyclePos;
      if (diff > 0.5) diff -= 1;
      if (diff < -0.5) diff += 1;
      // Smooth glide when switching presets (no jarring snap!)
      cyclePos = (cyclePos + diff * Math.min(1, dt * 1.45) + 1) % 1;
    }

    // Smooth atmospheric rain blend
    const rainTarget = isRaining ? 1 : 0;
    rainBlend += (rainTarget - rainBlend) * Math.min(1, dt * 1.6);

    const p = cyclePos;
    const { a, b, k } = sampleKeyframes(p);

    skyUniforms.uTopColor.value.copy(a.top).lerp(b.top, k);
    skyUniforms.uMidColor.value.copy(a.mid).lerp(b.mid, k);
    skyUniforms.uHorizonColor.value.copy(a.hor).lerp(b.hor, k);
    skyUniforms.uGroundMistColor.value.copy(a.mist).lerp(b.mist, k);
    skyUniforms.uSunGlowColor.value.copy(a.sun).lerp(b.sun, k);
    tmpFog.copy(a.fog).lerp(b.fog, k);
    tmpPeak.copy(a.peak).lerp(b.peak, k);
    tmpRim.copy(a.rim).lerp(b.rim, k);

    let sunInt = a.sunInt + (b.sunInt - a.sunInt) * k;
    const hemiInt = a.hemiInt + (b.hemiInt - a.hemiInt) * k;
    const rimInt = a.rimInt + (b.rimInt - a.rimInt) * k;
    let starOp = a.starOp + (b.starOp - a.starOp) * k;
    const moonOp = a.moonOp + (b.moonOp - a.moonOp) * k;
    let glowStr = a.glowStr + (b.glowStr - a.glowStr) * k;

    // Subtle twinkle at night
    if (starOp > 0.1) {
      starOp = Math.min(1, starOp * (0.94 + Math.sin(elapsed * 2.1) * 0.06));
    }

    // Continuous celestial arc — ZERO position jumps across any boundary!
    // Map full cycle smoothly around a tilted solar ellipse so sunrise rises East,
    // high day arcs overhead South-Front, sunset sets West, and gentle moonlight rises softly at night.
    const dayPhase = ((p - 0.035 + 1) % 1) / 0.72; // 0 at dawn -> 0.5 at midday -> 1.0 at dusk
    let sunX;
    let sunY;
    let sunZ;
    if (p >= 0.035 && p <= 0.755) {
      const arc = dayPhase * Math.PI;
      sunX = Math.cos(arc) * 148;
      sunY = 18 + Math.sin(arc) * 138;
      sunZ = -22 + Math.sin(arc) * 102;
    } else {
      // Smooth nocturnal transition arc (moonlight glides gently without snapping)
      const nightSpan = 0.28;
      const nightElapsed = p > 0.755 ? p - 0.755 : p + (1 - 0.755);
      const nt = Math.max(0, Math.min(1, nightElapsed / nightSpan));
      const smoothNt = cosineEase(nt);
      sunX = -148 + smoothNt * 296;
      sunY = 18 + Math.sin(smoothNt * Math.PI) * 105;
      sunZ = -22 + Math.sin(smoothNt * Math.PI) * 76;
    }

    // Soft overcast mist tint during Alpine Rain showers
    if (rainBlend > 0.01) {
      skyUniforms.uTopColor.value.lerp(rainTint, rainBlend * 0.45);
      skyUniforms.uMidColor.value.lerp(rainTint, rainBlend * 0.52);
      skyUniforms.uGroundMistColor.value.lerp(rainTint, rainBlend * 0.55);
      tmpFog.lerp(rainTint, rainBlend * 0.55);
      sunInt *= 1 - rainBlend * 0.35;
      glowStr *= 1 - rainBlend * 0.6;
    }

    skyUniforms.uSunDir.value.set(sunX, sunY, sunZ).normalize();
    skyUniforms.uSunGlowStrength.value = glowStr;

    sunLight.position.set(sunX, sunY, sunZ);
    sunLight.color.copy(skyUniforms.uSunGlowColor.value);
    sunLight.intensity = sunInt;
    hemi.intensity = hemiInt;
    rimLight.color.copy(tmpRim);
    rimLight.intensity = rimInt;

    if (scene.fog) scene.fog.color.copy(tmpFog);
    horizonMats.forEach(({ mat, tintScale }) => {
      mat.color.copy(tmpPeak).multiplyScalar(tintScale);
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
