/* ============================================================================
   ZEN 3D PARK — GOLDEN HOUR SKY DOME, SUNLIGHT, CLOUDS & DISTANT HILLS
   - Peaceful late-afternoon golden-hour daylight (no day/night toggle needed)
   - Warm sunlit horizon haze, crisp soft shadows, drifting golden clouds
   - Layered far-stretching Japanese/Swiss misty hills + distant hillside pagoda
   ============================================================================ */

import * as THREE from 'three';

const SKY_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform vec3 uZenith;
  uniform vec3 uMidSky;
  uniform vec3 uHorizon;
  uniform vec3 uWarmGlow;
  uniform vec3 uGroundMist;
  uniform vec3 uSunDir;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);

    // Serene late-afternoon cerulean zenith -> soft champagne mid -> warm golden horizon
    vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.28, h));
    col = mix(col, uZenith, smoothstep(0.22, 0.82, h));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    // Broad golden-hour atmospheric scatter toward the low sun
    float broadGlow = pow(sunDot, 3.2) * 0.36 * (1.0 - smoothstep(0.05, 0.65, h));
    float tightHalo = pow(sunDot, 22.0) * 0.55;
    float sunDisc = smoothstep(0.9978, 0.9994, sunDot) * 1.45;
    col += uWarmGlow * (broadGlow + tightHalo + sunDisc);

    // Blend seamlessly below horizon into warm sunlit valley mist
    float below = smoothstep(0.02, -0.14, dir.y);
    col = mix(col, uGroundMist, below);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function buildHillRidgeGeometry(radius, baseY, heightScale, seed, radialSegs = 84) {
  const geo = new THREE.CylinderGeometry(radius, radius * 1.12, 1, radialSegs, 5, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    // y goes from -0.5 (bottom) to +0.5 (ridge crest)
    const t = y + 0.5;
    const ridge =
      0.52 +
      0.24 * Math.sin(angle * 3 + seed) +
      0.16 * Math.cos(angle * 5 - seed * 1.3) +
      0.11 * Math.sin(angle * 9 + seed * 0.7) +
      0.06 * Math.cos(angle * 15 + seed * 2.1);
    const crestY = baseY + Math.max(0.2, ridge) * heightScale;
    const finalY = t < 0.01 ? -12 : -4 + Math.pow(t, 0.82) * (crestY + 4);
    // Gentle inward flare near the bottom so ridges feel thick and natural
    const rScale = 1 + (1 - t) * 0.1;
    pos.setXYZ(i, x * rScale, finalY, z * rScale);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildDistantPagoda() {
  const g = new THREE.Group();
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x5c3a2c, roughness: 0.85 });
  const redWall = new THREE.MeshStandardMaterial({ color: 0xa64638, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3e4752, roughness: 0.72 });

  // Stone hill base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(7, 11, 6, 10), new THREE.MeshStandardMaterial({ color: 0x5c7258, roughness: 0.95 }));
  base.position.y = 3;
  g.add(base);

  // 5-tier Japanese pagoda silhouette
  let y = 6.2;
  for (let tier = 0; tier < 5; tier++) {
    const w = 5.2 - tier * 0.68;
    const h = 2.6 - tier * 0.14;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h, w * 0.72), tier % 2 === 0 ? redWall : darkWood);
    body.position.y = y + h * 0.5;
    g.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.98, 1.35, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = y + h + 0.5;
    g.add(roof);
    y += h + 0.72;
  }

  // Spire finial (sorin)
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 4.2, 8), new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.4, metalness: 0.6 }));
  spire.position.y = y + 1.9;
  g.add(spire);
  return g;
}

export function createParkSkyAndLighting(scene) {
  // Warm golden-hour atmospheric haze
  scene.background = new THREE.Color(0xe6c8a4);
  scene.fog = new THREE.FogExp2(0xe6cbb0, 0.00235);

  // Sun low in the WSW (~23° elevation) for warm long shadows & golden glow on facades
  const sunDir = new THREE.Vector3(-0.74, 0.39, 0.55).normalize();

  // Golden-hour sky dome
  const skyGeo = new THREE.SphereGeometry(540, 40, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#4a7eb5') },
      uMidSky: { value: new THREE.Color('#9cbcd6') },
      uHorizon: { value: new THREE.Color('#f1cfa7') },
      uWarmGlow: { value: new THREE.Color('#ffcf84') },
      uGroundMist: { value: new THREE.Color('#dfcaa9') },
      uSunDir: { value: sunDir.clone() },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Primary Golden Hour Sunlight
  const sunLight = new THREE.DirectionalLight(0xffdfb0, 2.35);
  sunLight.position.copy(sunDir).multiplyScalar(150);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 340;
  const sExtent = 108;
  sunLight.shadow.camera.left = -sExtent;
  sunLight.shadow.camera.right = sExtent;
  sunLight.shadow.camera.top = sExtent;
  sunLight.shadow.camera.bottom = -sExtent;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.035;
  sunLight.shadow.radius = 2.6;
  scene.add(sunLight);

  // Sky-to-lawn Hemisphere bounce light (natural daylight fill)
  const hemi = new THREE.HemisphereLight(0xbcd8f6, 0x627c4e, 0.92);
  scene.add(hemi);

  // Cool sky fill light from the opposite direction so shadow sides look luminous & architectural
  const fillLight = new THREE.DirectionalLight(0x9ec5ea, 0.55);
  fillLight.position.set(85, 55, -75);
  scene.add(fillLight);

  // Layered Misty Distant Hills encircling the park
  const ridgeConfigs = [
    { r: 195, baseY: 8, h: 28, seed: 1.2, color: 0x6b8b65 },
    { r: 285, baseY: 16, h: 52, seed: 3.7, color: 0x7e9480 },
    { r: 395, baseY: 26, h: 86, seed: 6.1, color: 0x99a6a4 },
  ];
  ridgeConfigs.forEach((cfg) => {
    const rGeo = buildHillRidgeGeometry(cfg.r, cfg.baseY, cfg.h, cfg.seed);
    const rMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const ridge = new THREE.Mesh(rGeo, rMat);
    scene.add(ridge);
  });

  // Distant serene hillside pagoda perched on the far northeastern misty hill
  const pagoda = buildDistantPagoda();
  pagoda.position.set(126, 15, -148);
  pagoda.scale.setScalar(1.25);
  scene.add(pagoda);

  // Soft golden-hour drifting clouds
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfff2df,
    emissive: 0xf7cfa0,
    emissiveIntensity: 0.26,
    roughness: 0.95,
    transparent: true,
    opacity: 0.84,
  });

  const clouds = [];
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    const puffs = 4 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(5 + (p % 3) * 2.5, 10, 8), cloudMat);
      puff.scale.set(1.8, 0.52, 1.2);
      puff.position.set((p - puffs * 0.5) * 6.5, (p % 2) * 1.4, ((p * 7) % 3 - 1) * 3.5);
      cg.add(puff);
    }
    const angle = (i / 18) * Math.PI * 2 + (i % 3) * 0.14;
    const dist = 130 + (i % 4) * 52;
    const height = 66 + (i % 5) * 11;
    cg.position.set(Math.cos(angle) * dist, height, Math.sin(angle) * dist);
    cg.rotation.y = -angle + Math.PI * 0.5;
    cloudGroup.add(cg);
    clouds.push({ mesh: cg, angle, dist, height, speed: 0.0022 + (i % 4) * 0.0005 });
  }
  scene.add(cloudGroup);

  return {
    update(tSec) {
      for (const cl of clouds) {
        const a = cl.angle + tSec * cl.speed;
        cl.mesh.position.x = Math.cos(a) * cl.dist;
        cl.mesh.position.z = Math.sin(a) * cl.dist;
        cl.mesh.rotation.y = -a + Math.PI * 0.5;
      }
    },
  };
}
