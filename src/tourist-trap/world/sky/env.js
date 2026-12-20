/* ============================================================================
   TOURIST TRAP — IMAGE-BASED LIGHTING (Patch 2)
   A small "studio sky" rendered through PMREMGenerator into the scene's
   environment map, refreshed as the day turns, so brass, the globe, glass
   and water always have something to reflect:

     • a gradient dome in the current stage's sky colours, with a warm sun
       lobe in the sun's direction;
     • a soft overhead softbox and two side strips (a photographer's studio)
       that keep metal reading as metal;
     • a night floor: by night the dome never drops below a moonlit blue,
       stronger under a full moon, so the brass globe is never pitch black.
   ============================================================================ */

import * as THREE from 'three';

const ENV_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ENV_FRAGMENT = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSun;
  uniform vec3 uSunColor;
  uniform vec3 uFloor;
  varying vec3 vDir;
  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;
    vec3 col = h >= 0.0 ? mix(uHorizon, uTop, pow(h, 0.5)) : mix(uHorizon, uGround, clamp(-h * 3.0, 0.0, 1.0));
    float s = max(dot(dir, uSun), 0.0);
    col += uSunColor * (pow(s, 12.0) * 2.0 + pow(s, 3.0) * 0.25);
    col = max(col, uFloor * (0.6 + 0.4 * clamp(h + 0.5, 0.0, 1.0)));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const lin = (target, rgb) => target.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace);

/**
 * @param {THREE.WebGLRenderer} renderer
 */
export function createEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const scene = new THREE.Scene();
  const domeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uGround: { value: new THREE.Color() },
      uSun: { value: new THREE.Vector3(0, 1, 0) },
      uSunColor: { value: new THREE.Color() },
      uFloor: { value: new THREE.Color() },
    },
    vertexShader: ENV_VERTEX,
    fragmentShader: ENV_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), domeMat);
  scene.add(dome);

  // Studio panels: a softbox overhead and two strips at the sides.
  const panelGeo = new THREE.PlaneGeometry(1, 1);
  const panels = [
    { w: 34, h: 34, pos: [0, 38, 0], look: [0, 0, 0], k: 1 },
    { w: 10, h: 40, pos: [40, 14, 6], look: [0, 10, 0], k: 0.55 },
    { w: 10, h: 40, pos: [-34, 12, -22], look: [0, 10, 0], k: 0.4 },
  ].map((p) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.scale.set(p.w, p.h, 1);
    mesh.position.set(...p.pos);
    mesh.lookAt(...p.look);
    mesh.userData.k = p.k;
    scene.add(mesh);
    return mesh;
  });

  const tmp = new THREE.Color();
  let target = null;

  return {
    /**
     * Repaints the environment for the current hour.
     * @param {ReturnType<import('./dayCycle.js').dayCycle>} cycle
     * @returns {THREE.Texture}
     */
    render(cycle) {
      const u = domeMat.uniforms;
      lin(u.uTop.value, cycle.sky.top);
      lin(u.uHorizon.value, cycle.sky.horizon);
      lin(u.uGround.value, cycle.hemiGround);
      u.uSun.value.set(cycle.sun.x, Math.max(cycle.sun.y, -0.05), cycle.sun.z).normalize();
      lin(u.uSunColor.value, cycle.sunColor).multiplyScalar(Math.min(1, cycle.sunIntensity / 2.7) * 1.4);
      // Night floor: moonlit blue, brighter for a fuller moon.
      const floor = cycle.night * (0.05 + 0.1 * cycle.moonIllumination);
      u.uFloor.value.setRGB(floor * 0.55, floor * 0.68, floor);
      const day = 1 - cycle.night;
      for (const p of panels) {
        lin(tmp, cycle.hemiSky);
        p.material.color.copy(tmp).multiplyScalar(p.userData.k * (0.25 + 1.1 * day + 0.25 * cycle.moonLight));
      }
      target?.dispose();
      target = pmrem.fromScene(scene, 0.03);
      return target.texture;
    },
    dispose() {
      target?.dispose();
      dome.geometry.dispose();
      domeMat.dispose();
      panelGeo.dispose();
      panels.forEach((p) => p.material.dispose());
      pmrem.dispose();
    },
  };
}
