/* ============================================================================
   TOURIST TRAP — SKY DOME, SUN, MOON & STARS (Patch 2)
   A gradient dome that follows the eight-stage day (sky/dayCycle.js), a star
   field, a 3D cratered moon and the lights.

   Lights: ONE shadow-casting DirectionalLight whose direction, colour and
   strength glide from the sun to the moon by their weights, so dusk never
   "switches" light (Phase 4 jumped from sun to moon). A hemisphere fill
   follows the stage keys. By night the key light is the moon, as bright as
   its lit fraction: a full moon throws soft blue shadows, a new moon
   leaves starlight and lanterns.

   Shadows: soft PCF (three r187 folded PCFSoft into PCF, which now blurs
   with shadow.radius) with a tight frustum that follows what the camera
   looks at — the monument band in Overview, a small box around the
   traveler at street level — snapped to whole shadow texels so the edges
   don't shimmer as the sun creeps.

   Moon: a sphere with a 1024 px albedo of the real near side and a crater
   height map, bump-shaded in its own shader; lit by its phase with a dim
   earthshine on the dark limb; always turns its near side to the viewer.
   Patch 4B: half the size (2.5° across), with a recrafted crater field
   (power-law sizes, soft bowls and rims, no dark polka dots).
   ============================================================================ */

import * as THREE from 'three';
import { moonMaps, softDot } from '../textures.js';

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
    vec3 col = mix(uHorizon, uTop, pow(h, 0.42));
    float s = max(dot(dir, uSun), 0.0);
    // A wide warm glow round the sun (strong at sunrise and sunset), a halo, then the disc.
    col += uGlow * (pow(s, 4.0) * 0.32 + pow(s, 40.0) * 0.5);
    col += vec3(1.0, 0.96, 0.86) * smoothstep(0.9993, 0.9997, s) * 2.6 * uSunUp;
    if (dir.y < 0.0) col = mix(col, uHorizon * 0.55, clamp(-dir.y * 5.0, 0.0, 1.0));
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
  uniform float uBumpScale;
  uniform vec3 uLight;
  uniform float uAlpha;
  uniform float uGlow;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  // Screen-space bump (as three's bumpmap chunk): craters and rims catch the low light at the terminator.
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
    vec3 grad = sign(det) * (hx * r1 + hy * r2) * uBumpScale;
    return normalize(abs(det) * n - grad);
  }

  void main() {
    vec3 n = normalize(vNormalW);
    vec3 nb = bumpNormal(n);
    vec3 albedo = texture2D(uMap, vUv).rgb;
    float d = dot(nb, uLight);
    // A soft terminator; the bumped normal roughens it the way the real one is ragged.
    float lit = smoothstep(-0.03, 0.22, d) * (0.55 + 0.45 * clamp(d * 1.6, 0.0, 1.0));
    // Earthshine: the dark side glows a faint blue-grey.
    vec3 earth = albedo * vec3(0.05, 0.06, 0.085);
    vec3 col = earth + albedo * lit * 1.35 * uGlow;
    gl_FragColor = vec4(col, uAlpha);
    #include <colorspace_fragment>
  }
`;

const setLinear = (target, rgb) => target.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace);
const MOON_COLOR = new THREE.Color(0.62, 0.72, 1);
/** Moon radius at its 1000-unit distance: keeps the exact 2.5° apparent size across the expanded horizon. */
const MOON_RADIUS = 21.7;

/**
 * @param {THREE.Scene} scene
 * @param {{worldRadius:number}} layout
 * @param {{shadowMapSize?:number}} [options]
 */
export function createSky(scene, layout, { shadowMapSize = 4096 } = {}) {
  const skyRadius = 1350;
  const group = new THREE.Group();
  group.name = 'sky';

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(skyRadius, 48, 24),
    new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color() },
        uHorizon: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uSun: { value: new THREE.Vector3(0, 1, 0) },
        uSunUp: { value: 1 },
      },
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  group.add(dome);

  // Stars: a fixed hemisphere of points that slowly wheels overhead, brighter ones a little bigger.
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
    starPos.set([Math.cos(a) * r * (skyRadius - 10), y * (skyRadius - 10), Math.sin(a) * r * (skyRadius - 10)], i * 3);
    const b = 0.35 + rand() ** 3 * 0.65;
    const warm = rand();
    starCol.set([b * (0.9 + warm * 0.1), b * 0.95, b * (1 - warm * 0.12)], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ vertexColors: true, size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }),
  );
  stars.frustumCulled = false;
  group.add(stars);

  // Moon: cratered, bump-shaded, phase-lit, with a soft halo. Patch 4B: about half its old size
  // (2.5° across instead of 5°, still larger than the real 0.5° so its craters read on screen),
  // the halo shrunk with it, and gentler bump shading to suit the smaller disc.
  const moonDistance = 1000;
  const moonRadius = MOON_RADIUS;
  const maps = moonMaps();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(moonRadius, 96, 48),
    new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: maps.map },
        uBump: { value: maps.bump },
        uBumpScale: { value: 1.35 },
        uLight: { value: new THREE.Vector3(0, 0, 1) },
        uAlpha: { value: 1 },
        uGlow: { value: 1 },
      },
      vertexShader: MOON_VERTEX,
      fragmentShader: MOON_FRAGMENT,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  moon.frustumCulled = false;
  moon.name = 'moon';
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: 0xbfd2ff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  halo.scale.setScalar(moonRadius * 5.2);
  group.add(moon, halo);

  // Key light: sun and moon blended by weight.
  const key = new THREE.DirectionalLight(0xffffff, 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  key.shadow.radius = shadowMapSize >= 4096 ? 4 : 3;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { near: 1, far: 520 });
  const keyTarget = new THREE.Object3D();
  key.target = keyTarget;
  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6b5a44, 0.6);
  scene.add(group, key, keyTarget, hemi);

  const sunVec = new THREE.Vector3();
  const moonVec = new THREE.Vector3();
  const lightDir = new THREE.Vector3(0, 1, 0);
  const toCamera = new THREE.Vector3();
  const side = new THREE.Vector3();
  const sunCol = new THREE.Color();
  const right = new THREE.Vector3();
  const upL = new THREE.Vector3();
  const focus = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);
  let shadowExtent = 0;

  /** Fits the shadow box round `center` (radius `extent`), snapped to whole texels in light space. */
  function fitShadow(center, extent) {
    if (Math.abs(extent - shadowExtent) > 0.01) {
      shadowExtent = extent;
      const cam = key.shadow.camera;
      cam.left = -extent;
      cam.right = extent;
      cam.top = extent;
      cam.bottom = -extent;
      cam.updateProjectionMatrix();
    }
    right.crossVectors(worldUp, lightDir);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    right.normalize();
    upL.crossVectors(lightDir, right).normalize();
    const texel = (2 * extent) / key.shadow.mapSize.x;
    const a = Math.round(center.dot(right) / texel) * texel;
    const b = Math.round(center.dot(upL) / texel) * texel;
    const c = center.dot(lightDir);
    focus.copy(right).multiplyScalar(a).addScaledVector(upL, b).addScaledVector(lightDir, c);
    keyTarget.position.copy(focus);
    key.position.copy(focus).addScaledVector(lightDir, 240);
    keyTarget.updateMatrixWorld();
  }

  return {
    group,
    key,
    hemi,
    domeMaterial: dome.material,
    /**
     * @param {ReturnType<import('./dayCycle.js').dayCycle>} cycle
     * @param {THREE.Camera} camera
     * @param {number} time seconds (for the star wheel)
     * @param {{center:THREE.Vector3, extent:number}} [shadowFocus] where the shadows matter now
     */
    update(cycle, camera, time, shadowFocus) {
      const u = dome.material.uniforms;
      setLinear(u.uTop.value, cycle.sky.top);
      setLinear(u.uHorizon.value, cycle.sky.horizon);
      setLinear(u.uGlow.value, cycle.sky.glow);
      sunVec.set(cycle.sun.x, cycle.sun.y, cycle.sun.z);
      u.uSun.value.copy(sunVec);
      u.uSunUp.value = Math.max(0, Math.min(1, cycle.sunElevation * 8 + 0.3));

      group.position.copy(camera.position);
      stars.material.opacity = cycle.stars;
      stars.rotation.y = time * 0.004;

      // Moon: placed on its arc, near side to the viewer, lit by its phase.
      moonVec.set(cycle.moon.x, cycle.moon.y, cycle.moon.z);
      moon.position.copy(moonVec).multiplyScalar(moonDistance);
      halo.position.copy(moon.position).multiplyScalar(0.99);
      // Sphere uv 0.25 (the painted near side) is the mesh's +z, which lookAt turns to the camera.
      moon.lookAt(camera.position);
      const moonVisible = Math.max(0, Math.min(1, (cycle.moonElevation + 0.08) * 6)) * (0.3 + 0.7 * cycle.night);
      moon.material.uniforms.uAlpha.value = moonVisible;
      moon.material.uniforms.uGlow.value = 0.75 + 0.25 * cycle.night;
      moon.visible = moonVisible > 0.01;
      halo.material.opacity = moonVisible * cycle.night * 0.32 * (0.15 + 0.85 * cycle.moonIllumination);
      // Phase lighting: full moon is lit from the viewer's side, new moon from behind.
      toCamera.copy(moon.position).negate().normalize();
      side.crossVectors(worldUp, toCamera).normalize();
      const e = cycle.moonPhase * Math.PI * 2;
      moon.material.uniforms.uLight.value.copy(toCamera).multiplyScalar(-Math.cos(e)).addScaledVector(side, Math.sin(e)).normalize();

      // Key light: direction, colour and strength blend from the sun to the moon.
      const ws = cycle.sunIntensity;
      const wm = cycle.moonIntensity;
      const total = ws + wm;
      if (total > 1e-4) {
        const sunLift = sunVec.y < 0.05 ? 0.05 - sunVec.y : 0;
        const moonLift = moonVec.y < 0.05 ? 0.05 - moonVec.y : 0;
        lightDir
          .set(0, 0, 0)
          .addScaledVector(sunVec, ws)
          .addScaledVector(worldUp, sunLift * ws)
          .addScaledVector(moonVec, wm * 1.6)
          .addScaledVector(worldUp, moonLift * wm * 1.6)
          .normalize();
      }
      setLinear(sunCol, cycle.sunColor);
      const inv = total > 1e-4 ? 1 / total : 0;
      key.color.setRGB((sunCol.r * ws + MOON_COLOR.r * wm) * inv, (sunCol.g * ws + MOON_COLOR.g * wm) * inv, (sunCol.b * ws + MOON_COLOR.b * wm) * inv);
      key.intensity = ws + wm * 1.25;
      const f = shadowFocus || { center: focus.set(0, 0, 0), extent: layout.worldRadius };
      fitShadow(f.center, f.extent);

      setLinear(hemi.color, cycle.hemiSky);
      setLinear(hemi.groundColor, cycle.hemiGround);
      hemi.intensity = cycle.hemiIntensity;
    },
    setShadows(on) {
      key.castShadow = on;
    },
    dispose() {
      dome.geometry.dispose();
      dome.material.dispose();
      starGeo.dispose();
      stars.material.dispose();
      moon.geometry.dispose();
      moon.material.dispose();
      halo.material.dispose();
      key.dispose();
      scene.remove(group, key, keyTarget, hemi);
    },
  };
}
