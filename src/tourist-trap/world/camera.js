/* ============================================================================
   TOURIST TRAP — CAMERA RIG (Patch 2: three modes)
   Overview:     a smooth angled view of the whole board, the sunken park and
                 the ring of monuments. Patch 5A: map-style controls — left
                 drag / one finger grabs the ground (the spot under the
                 pointer stays under it, a flick glides on), right drag
                 (or Shift / middle drag) orbits and tilts, the wheel or a
                 pinch zooms towards the pointer, a double-click glides to a
                 spot, two fingers twist to rotate and slide to tilt, and
                 nudge() drives the on-screen rotate / tilt pad.
   3rd Person:   just behind and above the followed traveler, looking past the
                 token at its tile's monument.
   1st Person:   at the traveler's eye level, the token itself hidden, so the
                 monuments tower overhead.
   Globe:        Patch 6: anchored on top of the park's atlas globe, looking
                 outward at the ring of tiles and monuments. Only the look
                 changes: turn round and round (past 360°), look up or down,
                 rise a little up the y-axis and zoom (field of view). Drag,
                 the wheel / a pinch, the arrow keys (Shift + ↑ / ↓ or
                 Page Up / Down to rise and sink, + / − to zoom) and the pad.
   In both ground modes drag looks around (Patch 3: endlessly, past 360°);
   the view follows the token as it hops and turns to each new tile's monument. Moves between modes glide
   along a raised path (overview ↔ ground) or straight (3rd ↔ 1st).
   ============================================================================ */

import * as THREE from 'three';
import { PIT_FLOOR_Y, TILE_TOP } from './layout.js';
import { GLOBE_TOP } from './centerpiece/centerpiece.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));
/** Wraps an angle to [−π, π). */
const wrapAngle = (a) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;

export const CAMERA_MODES = ['overview', 'globe', 'third', 'first'];
/** Phase 4 prefs said 'street' for the one ground view: that is 3rd person now. */
export const normaliseCameraMode = (mode) => (mode === 'street' ? 'third' : CAMERA_MODES.includes(mode) ? mode : 'overview');

/** Ground-view framing per mode: distance behind, height above the tile, look pitch, field of view. */
const GROUND = {
  third: { back: 1.15, up: 0.58, pitch: 0.12, fov: 58 },
  first: { back: 0.02, up: 0.3, pitch: 0.2, fov: 70 },
};

/** Patch 6: the Globe view's limits and starting pose (yaw π faces the side at the top of the overview). */
const GLOBE = {
  eyeY: PIT_FLOOR_Y + GLOBE_TOP + 0.35,
  home: { yaw: Math.PI, pitch: -0.15, height: 1, fov: 55 },
  pitchMin: -1.25,
  pitchMax: 0.5,
  heightMin: 0,
  heightMax: 9,
  fovMin: 16,
  fovMax: 80,
};
const typingIn = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

/**
 * @param {THREE.PerspectiveCamera} camera
 * @param {HTMLElement} element pointer target
 * @param {{worldRadius:number, boardRadius:number, horizonRadius?:number}} layout
 */
export function createCameraRig(camera, element, layout) {
  // Patch 3: the board is twice as wide and the world runs out to a far horizon, so the
  // overview frames the board and its monument band, and zooms out until the horizon shows.
  const R = layout.boardRadius;
  const homeDistance = R * 3.1;
  const home = () => ({ azimuth: 0, polar: 0.92, distance: homeDistance, tx: 0, tz: 0 });
  const orbit = {
    target: new THREE.Vector3(0, 0, 0),
    goal: home(),
    azimuth: 0,
    polar: 0.92,
    distance: homeDistance,
  };
  const street = { yaw: 0, lookYaw: 0, lookPitch: 0, back: GROUND.third.back, up: GROUND.third.up, pitch: GROUND.third.pitch, fov: GROUND.third.fov };
  let mode = 'overview';
  let blend = 0; // 0 overview → 1 ground
  // Patch 6: the Globe view. goal is where the controls point, the rest eases after it.
  // Yaw is never wrapped, so the view can spin round and round and the easing never flips.
  const globe = { ...GLOBE.home, goal: { ...GLOBE.home } };
  let globeBlend = 0; // 0 overview / ground → 1 globe
  const globeKeys = new Set();
  let keysEnabled = false;
  const inGlobe = () => mode === 'globe';
  const pointers = new Map();
  let pinchDist = 0;
  let moved = false;
  let focus = null; // { position: Vector3, view:{x,z} }
  const ground = () => mode === 'third' || mode === 'first';

  const minDist = 9;
  // Patch 5A: zoom out far enough to take in the whole world and its mountain horizons.
  const maxDist = Math.max(R * 4.5, (layout.horizonRadius ?? R * 7) * 0.95);

  /** How far the overview may pan: the board, every monument and the near country. */
  const panLimit = Math.max(R * 2.2, (layout.worldRadius ?? R * 2) * 1.25);
  const POLAR_MIN = 0.12;
  const POLAR_MAX = 1.38;
  let twist = null; // { angle, mid } of the two touch points, for rotate / tilt gestures

  /*
   * Patch 5A: Overview controls that behave like a map:
   *   left drag / one finger  grab the ground: the spot under the pointer stays under it
   *   right drag (or Shift / middle drag, or the pad)  orbit and tilt round the view centre
   *   wheel / pinch  zoom towards the pointer
   *   double-click  glide to that spot
   * A released pan keeps a little momentum; turns and zooms ease in and out.
   */
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const hitTmp = new THREE.Vector3();
  /** Ground point under a client position (null when the ray misses, e.g. into the sky). */
  function groundHit(clientX, clientY, out = hitTmp) {
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.ray.intersectPlane(groundPlane, out);
    if (!hit) return null;
    // Rays grazing the horizon would fling the view: ignore hits too far away.
    if (hit.distanceTo(camera.position) > orbit.distance * 4.5) return null;
    return hit;
  }
  const grab = { active: false, point: new THREE.Vector3(), vx: 0, vz: 0, lastT: 0 };
  const clampPan = () => {
    const r = Math.hypot(orbit.goal.tx, orbit.goal.tz);
    if (r > panLimit) {
      orbit.goal.tx *= panLimit / r;
      orbit.goal.tz *= panLimit / r;
    }
  };

  const twoFinger = () => {
    const [a, b] = [...pointers.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), angle: Math.atan2(b.y - a.y, b.x - a.x), midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
  };

  function onPointerDown(e) {
    element.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;
    grab.active = false;
    grab.vx = 0;
    grab.vz = 0;
    if (pointers.size === 2) {
      const f = twoFinger();
      pinchDist = f.dist;
      twist = f;
      return;
    }
    if (!ground() && !inGlobe() && pointers.size === 1 && !e.shiftKey && (e.pointerType !== 'mouse' || e.button === 0)) {
      const hit = groundHit(e.clientX, e.clientY);
      if (hit) {
        grab.active = true;
        grab.point.copy(hit);
        grab.lastT = performance.now();
      }
    }
  }

  /** Orbit (azimuth) and tilt (polar) by a screen drag. */
  function orbitBy(dx, dy, h) {
    orbit.goal.azimuth -= (dx / h) * 2.6;
    orbit.goal.polar = clamp(orbit.goal.polar - (dy / h) * 1.9, POLAR_MIN, POLAR_MAX);
  }

  function onPointerMove(e) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const h = element.clientHeight || 600;
    if (pointers.size >= 2) {
      if (pointers.size > 2) return;
      grab.active = false;
      const f = twoFinger();
      if (inGlobe()) {
        // Pinch zooms (field of view), a twist turns.
        if (pinchDist > 0 && f.dist > 0) globe.goal.fov = clamp(globe.goal.fov * (pinchDist / f.dist), GLOBE.fovMin, GLOBE.fovMax);
        if (twist) globe.goal.yaw -= wrapAngle(f.angle - twist.angle);
      } else if (!ground()) {
        // Pinch zooms, a twist rotates, both fingers sliding up or down tilt.
        if (pinchDist > 0 && f.dist > 0) orbit.goal.distance = clamp(orbit.goal.distance * (pinchDist / f.dist), minDist, maxDist);
        if (twist) {
          orbit.goal.azimuth += wrapAngle(f.angle - twist.angle);
          orbit.goal.polar = clamp(orbit.goal.polar - ((f.midY - twist.midY) / h) * 1.8, POLAR_MIN, POLAR_MAX);
        }
      }
      pinchDist = f.dist;
      twist = f;
      return;
    }
    if (inGlobe()) {
      // Look around from the globe: endlessly round, up and down within limits.
      const look = globe.goal.fov / GLOBE.home.fov;
      globe.goal.yaw -= (dx / h) * 2.4 * look;
      globe.goal.pitch = clamp(globe.goal.pitch - (dy / h) * 1.6 * look, GLOBE.pitchMin, GLOBE.pitchMax);
      return;
    }
    if (ground()) {
      // Patch 3: turn round and round without a stop (wrapped, so the angle never grows unbounded).
      street.lookYaw = wrapAngle(street.lookYaw - (dx / h) * 2.4);
      street.lookPitch = clamp(street.lookPitch - (dy / h) * 1.6, -0.45, 1.05);
      return;
    }
    if (grab.active) {
      // Keep the grabbed ground point under the pointer: move the view by the difference.
      const hit = groundHit(e.clientX, e.clientY);
      if (!hit) return;
      const ddx = grab.point.x - hit.x;
      const ddz = grab.point.z - hit.z;
      orbit.goal.tx += ddx;
      orbit.goal.tz += ddz;
      clampPan();
      // The view follows at once (no lag under the hand); momentum from the last moves.
      orbit.target.x = orbit.goal.tx;
      orbit.target.z = orbit.goal.tz;
      const now = performance.now();
      const dt = Math.max(1, now - grab.lastT) / 1000;
      grab.vx = grab.vx * 0.6 + (ddx / dt) * 0.4;
      grab.vz = grab.vz * 0.6 + (ddz / dt) * 0.4;
      grab.lastT = now;
      syncCamera();
      return;
    }
    orbitBy(dx, dy, h);
  }

  function onPointerUp(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) {
      pinchDist = 0;
      twist = null;
    }
    // A pan released after a pause has no momentum.
    if (grab.active && performance.now() - grab.lastT > 90) {
      grab.vx = 0;
      grab.vz = 0;
    }
    grab.active = false;
  }

  function onWheel(e) {
    e.preventDefault();
    if (inGlobe()) {
      globe.goal.fov = clamp(globe.goal.fov * Math.exp(clamp(e.deltaY, -120, 120) * 0.0015), GLOBE.fovMin, GLOBE.fovMax);
      return;
    }
    if (ground()) return;
    // Smooth for trackpads (small deltas) and mouse wheels alike; zooms towards the pointer.
    const k = Math.exp(clamp(e.deltaY, -120, 120) * 0.0015);
    const next = clamp(orbit.goal.distance * k, minDist, maxDist);
    const hit = groundHit(e.clientX, e.clientY);
    if (hit && next < orbit.goal.distance) {
      const f = 1 - next / orbit.goal.distance;
      orbit.goal.tx += (hit.x - orbit.goal.tx) * f;
      orbit.goal.tz += (hit.z - orbit.goal.tz) * f;
      clampPan();
    }
    orbit.goal.distance = next;
  }

  function onDoubleClick(e) {
    if (ground() || inGlobe()) return;
    const hit = groundHit(e.clientX, e.clientY);
    if (!hit) return;
    orbit.goal.tx = hit.x;
    orbit.goal.tz = hit.z;
    clampPan();
    orbit.goal.distance = clamp(Math.min(orbit.goal.distance, R * 1.1), minDist, maxDist);
  }

  // Patch 6: the arrow keys steer the Globe view (WASD still strolls your token).
  const GLOBE_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract']);
  function onKeyDown(e) {
    if (!keysEnabled || !inGlobe() || !GLOBE_KEYS.has(e.code) || typingIn(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey) return;
    const code = e.shiftKey && e.code === 'ArrowUp' ? 'PageUp' : e.shiftKey && e.code === 'ArrowDown' ? 'PageDown' : e.code;
    globeKeys.add(code);
    e.preventDefault();
  }
  function onKeyUp(e) {
    globeKeys.delete(e.code);
    if (e.code === 'ArrowUp') globeKeys.delete('PageUp');
    if (e.code === 'ArrowDown') globeKeys.delete('PageDown');
    if (e.key === 'Shift') {
      // Letting go of Shift mid-press keeps the key held, as a plain look up / down.
      if (globeKeys.delete('PageUp')) globeKeys.add('ArrowUp');
      if (globeKeys.delete('PageDown')) globeKeys.add('ArrowDown');
    }
  }
  const onBlurKeys = () => globeKeys.clear();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlurKeys);
  /** Held keys move the Globe view smoothly, per second. */
  function applyGlobeKeys(dt) {
    if (!globeKeys.size || !inGlobe()) return;
    const k = (globe.goal.fov / GLOBE.home.fov) * dt;
    const g = globe.goal;
    if (globeKeys.has('ArrowLeft')) g.yaw += 1.7 * k;
    if (globeKeys.has('ArrowRight')) g.yaw -= 1.7 * k;
    if (globeKeys.has('ArrowUp')) g.pitch = clamp(g.pitch + 0.9 * k, GLOBE.pitchMin, GLOBE.pitchMax);
    if (globeKeys.has('ArrowDown')) g.pitch = clamp(g.pitch - 0.9 * k, GLOBE.pitchMin, GLOBE.pitchMax);
    if (globeKeys.has('PageUp')) g.height = clamp(g.height + 3.5 * dt, GLOBE.heightMin, GLOBE.heightMax);
    if (globeKeys.has('PageDown')) g.height = clamp(g.height - 3.5 * dt, GLOBE.heightMin, GLOBE.heightMax);
    if (globeKeys.has('Equal') || globeKeys.has('NumpadAdd')) g.fov = clamp(g.fov * Math.exp(-1.2 * dt), GLOBE.fovMin, GLOBE.fovMax);
    if (globeKeys.has('Minus') || globeKeys.has('NumpadSubtract')) g.fov = clamp(g.fov * Math.exp(1.2 * dt), GLOBE.fovMin, GLOBE.fovMax);
  }

  const onContext = (e) => e.preventDefault();
  element.addEventListener('pointerdown', onPointerDown);
  element.addEventListener('pointermove', onPointerMove);
  element.addEventListener('pointerup', onPointerUp);
  element.addEventListener('pointercancel', onPointerUp);
  element.addEventListener('wheel', onWheel, { passive: false });
  element.addEventListener('dblclick', onDoubleClick);
  element.addEventListener('contextmenu', onContext);

  /** Places the overview camera from the current orbit (used mid-grab so the ray maths stays exact). */
  function syncCamera() {
    if (blend > 0.001 || globeBlend > 0.001) return;
    const sp = Math.sin(orbit.polar);
    camera.position.set(
      orbit.target.x + Math.sin(orbit.azimuth) * sp * orbit.distance,
      orbit.target.y + Math.cos(orbit.polar) * orbit.distance,
      orbit.target.z + Math.cos(orbit.azimuth) * sp * orbit.distance,
    );
    camera.lookAt(orbit.target);
    camera.updateMatrixWorld();
  }

  const overviewPos = new THREE.Vector3();
  const overviewLook = new THREE.Vector3();
  const streetPos = new THREE.Vector3();
  const streetLook = new THREE.Vector3();
  const look = new THREE.Vector3();
  const globePos = new THREE.Vector3();
  const globeLook = new THREE.Vector3();
  const shadowCenter = new THREE.Vector3();
  const shadowFocus = { center: shadowCenter, extent: R };
  let groundFov = GROUND.third.fov;

  return {
    get mode() {
      return mode;
    },
    /** 0 = overview, 1 = a ground view (eases between the two). */
    get blend() {
      return blend;
    },
    /** Patch 6: how far the Globe view has taken over (0 → 1). */
    get globeBlend() {
      return globeBlend;
    },
    /** Patch 6: the arrow keys steer the Globe view only while the 3D table is on screen. */
    setKeysEnabled(on) {
      keysEnabled = on;
      if (!on) globeKeys.clear();
    },
    /** How far the 1st-person view has taken over (hides the followed token). */
    get firstPerson() {
      return mode === 'first' ? blend : 0;
    },
    /** Whether the last pointer gesture was a drag (so it is not a click). */
    wasDrag: () => moved,
    setMode(next) {
      const m = normaliseCameraMode(next);
      if (m === mode) return;
      if (m !== 'globe') globeKeys.clear();
      const wasGround = ground();
      mode = m;
      if (!wasGround || !ground()) {
        street.lookYaw = 0;
        street.lookPitch = 0;
      }
    },
    /**
     * The ground views follow this point and look along `view` (towards the tile's monument).
     * @param {THREE.Vector3|null} position
     * @param {{x:number, z:number}|null} view
     */
    setFocus(position, view) {
      focus = position && view ? { position, view } : null;
    },
    /** Camera-relative forward / right on the table (for WASD and the joystick). */
    groundAxes() {
      const yaw = inGlobe() ? globe.yaw : ground() ? street.yaw + street.lookYaw : orbit.azimuth + Math.PI;
      return { forward: { x: Math.sin(yaw), z: Math.cos(yaw) }, right: { x: -Math.cos(yaw), z: Math.sin(yaw) } };
    },
    /** Where shadows matter right now: the monument band from above, a tight box round the traveler below. */
    shadowFocus(bandRadius) {
      const k = blend * blend * (3 - 2 * blend);
      if (focus) {
        const fx = Math.sin(street.yaw);
        const fz = Math.cos(street.yaw);
        shadowCenter.set(orbit.target.x * (1 - k) + (focus.position.x + fx * 13) * k, 0, orbit.target.z * (1 - k) + (focus.position.z + fz * 13) * k);
      } else shadowCenter.set(orbit.target.x, 0, orbit.target.z);
      shadowFocus.extent = bandRadius * (1 - k) + 24 * k;
      if (globeBlend > 0.001) {
        // From the globe the whole ring is in view: the shadow box covers the band round the centre.
        const gk = globeBlend * globeBlend * (3 - 2 * globeBlend);
        shadowCenter.multiplyScalar(1 - gk);
        shadowFocus.extent = shadowFocus.extent * (1 - gk) + bandRadius * gk;
      }
      return shadowFocus;
    },
    /**
     * Patch 4B: the on-screen rotate / tilt pad (and keyboard): turn by `azimuth`
     * radians, tilt by `polar` radians, zoom by a factor.
     */
    nudge({ azimuth = 0, polar = 0, zoom = 1, yaw = 0, pitch = 0, height = 0 } = {}) {
      if (inGlobe()) {
        // Patch 6: the Globe pad. zoom < 1 zooms in (a narrower field of view).
        const g = globe.goal;
        g.yaw += yaw - azimuth;
        g.pitch = clamp(g.pitch + pitch - polar, GLOBE.pitchMin, GLOBE.pitchMax);
        g.height = clamp(g.height + height, GLOBE.heightMin, GLOBE.heightMax);
        g.fov = clamp(g.fov * zoom, GLOBE.fovMin, GLOBE.fovMax);
        return;
      }
      if (ground()) {
        street.lookYaw = wrapAngle(street.lookYaw + azimuth);
        street.lookPitch = clamp(street.lookPitch - polar, -0.45, 1.05);
        return;
      }
      orbit.goal.azimuth += azimuth;
      orbit.goal.polar = clamp(orbit.goal.polar + polar, POLAR_MIN, POLAR_MAX);
      orbit.goal.distance = clamp(orbit.goal.distance * zoom, minDist, maxDist);
    },
    /**
     * Patch 6: back to the current view's starting pose (the camera buttons call this
     * when the view already showing is picked again, as does the ⟲ button).
     * The Globe view turns back the shortest way, so a reset never unwinds many spins.
     */
    resetView() {
      if (inGlobe()) {
        const home = GLOBE.home;
        const turn = wrapAngle(globe.yaw - home.yaw);
        globe.yaw = home.yaw + turn;
        globe.goal = { ...home };
        return;
      }
      if (ground()) {
        street.lookYaw = 0;
        street.lookPitch = 0;
        return;
      }
      grab.vx = 0;
      grab.vz = 0;
      orbit.goal = home();
    },
    update(dt) {
      // Patch 5A: a released pan glides to a stop; turns and zooms ease (no snapping).
      if (!grab.active && (grab.vx || grab.vz)) {
        orbit.goal.tx += grab.vx * dt;
        orbit.goal.tz += grab.vz * dt;
        clampPan();
        const decay = Math.exp(-5 * dt);
        grab.vx *= decay;
        grab.vz *= decay;
        if (Math.hypot(grab.vx, grab.vz) < 0.05) grab.vx = grab.vz = 0;
      }
      orbit.azimuth = damp(orbit.azimuth, orbit.goal.azimuth, 7, dt);
      orbit.polar = damp(orbit.polar, orbit.goal.polar, 7, dt);
      orbit.distance = damp(orbit.distance, orbit.goal.distance, 7, dt);
      orbit.target.x = damp(orbit.target.x, orbit.goal.tx, grab.active ? 60 : 7, dt);
      orbit.target.z = damp(orbit.target.z, orbit.goal.tz, grab.active ? 60 : 7, dt);
      const sp = Math.sin(orbit.polar);
      overviewPos.set(
        orbit.target.x + Math.sin(orbit.azimuth) * sp * orbit.distance,
        orbit.target.y + Math.cos(orbit.polar) * orbit.distance,
        orbit.target.z + Math.cos(orbit.azimuth) * sp * orbit.distance,
      );
      overviewLook.copy(orbit.target);

      const wantGround = ground() && focus;
      blend = damp(blend, wantGround ? 1 : 0, 3.2, dt);
      // Patch 6: the Globe view, anchored above the atlas globe and looking outward.
      applyGlobeKeys(dt);
      globeBlend = damp(globeBlend, inGlobe() ? 1 : 0, 3.2, dt);
      globe.yaw = damp(globe.yaw, globe.goal.yaw, 8, dt);
      globe.pitch = damp(globe.pitch, globe.goal.pitch, 8, dt);
      globe.height = damp(globe.height, globe.goal.height, 6, dt);
      globe.fov = damp(globe.fov, globe.goal.fov, 8, dt);
      {
        const cp = Math.cos(globe.pitch);
        globePos.set(0, GLOBE.eyeY + globe.height, 0);
        globeLook.set(Math.sin(globe.yaw) * cp * 10, globePos.y + Math.sin(globe.pitch) * 10, Math.cos(globe.yaw) * cp * 10);
      }
      // 3rd ↔ 1st person: the framing glides.
      const frame = GROUND[mode === 'first' ? 'first' : 'third'];
      street.back = damp(street.back, frame.back, 5, dt);
      street.up = damp(street.up, frame.up, 5, dt);
      street.pitch = damp(street.pitch, frame.pitch, 5, dt);
      groundFov = damp(groundFov, frame.fov, 5, dt);
      if (focus) {
        const yawGoal = Math.atan2(focus.view.x, focus.view.z);
        let d = ((yawGoal - street.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (d < -Math.PI) d += Math.PI * 2;
        street.yaw += d * (1 - Math.exp(-4 * dt));
        const yaw = street.yaw + street.lookYaw;
        const pitch = street.pitch + street.lookPitch;
        const fx = Math.sin(yaw);
        const fz = Math.cos(yaw);
        streetPos.set(focus.position.x - fx * street.back, TILE_TOP + street.up, focus.position.z - fz * street.back);
        streetLook.set(streetPos.x + fx * 10, streetPos.y + Math.tan(pitch) * 10, streetPos.z + fz * 10);
      }
      if (blend < 0.001) {
        camera.position.copy(overviewPos);
        look.copy(overviewLook);
      } else {
        // Ease along a raised path between the two views.
        const k = blend * blend * (3 - 2 * blend);
        camera.position.lerpVectors(overviewPos, streetPos, k);
        camera.position.y += Math.sin(Math.PI * k) * 4;
        look.lerpVectors(overviewLook, streetLook, k);
      }
      let fov = 42 + blend * (groundFov - 42);
      let near = 0.03 + (1 - blend) * 0.47;
      if (globeBlend > 0.001) {
        // Glide up to (or down from) the globe along a raised path, then hand over the look.
        const gk = globeBlend * globeBlend * (3 - 2 * globeBlend);
        const lift = Math.sin(Math.PI * gk) * (blend > 0.5 ? 6 : 3);
        camera.position.lerp(globePos, gk);
        camera.position.y += lift;
        look.lerp(globeLook, gk);
        fov += (globe.fov - fov) * gk;
        near += (0.1 - near) * gk;
      }
      camera.lookAt(look);
      if (Math.abs(camera.fov - fov) > 0.01 || Math.abs(camera.near - near) > 0.001) {
        camera.fov = fov;
        camera.near = near;
        camera.updateProjectionMatrix();
      }
    },
    dispose() {
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerup', onPointerUp);
      element.removeEventListener('pointercancel', onPointerUp);
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('dblclick', onDoubleClick);
      element.removeEventListener('contextmenu', onContext);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlurKeys);
    },
  };
}
