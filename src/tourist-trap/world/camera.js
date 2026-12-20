/* ============================================================================
   TOURIST TRAP — CAMERA RIG (Patch 2: three modes)
   Overview:     a smooth angled orbit of the whole board, the sunken park and
                 the ring of monuments. Drag to orbit, wheel or pinch to zoom,
                 right drag (or two fingers) to pan.
   3rd Person:   just behind and above the followed traveler, looking past the
                 token at its tile's monument.
   1st Person:   at the traveler's eye level, the token itself hidden, so the
                 monuments tower overhead.
   In both ground modes drag looks around (Patch 3: endlessly, past 360°);
   the view follows the token as it hops and turns to each new tile's monument. Moves between modes glide
   along a raised path (overview ↔ ground) or straight (3rd ↔ 1st).
   ============================================================================ */

import * as THREE from 'three';
import { TILE_TOP } from './layout.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));
/** Wraps an angle to [−π, π). */
const wrapAngle = (a) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;

export const CAMERA_MODES = ['overview', 'third', 'first'];
/** Phase 4 prefs said 'street' for the one ground view: that is 3rd person now. */
export const normaliseCameraMode = (mode) => (mode === 'street' ? 'third' : CAMERA_MODES.includes(mode) ? mode : 'overview');

/** Ground-view framing per mode: distance behind, height above the tile, look pitch, field of view. */
const GROUND = {
  third: { back: 1.15, up: 0.58, pitch: 0.12, fov: 58 },
  first: { back: 0.02, up: 0.3, pitch: 0.2, fov: 70 },
};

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
  const pointers = new Map();
  let pinchDist = 0;
  let dragButton = 0;
  let moved = false;
  let focus = null; // { position: Vector3, view:{x,z} }
  const ground = () => mode !== 'overview';

  const minDist = 10;
  const maxDist = Math.max(R * 4, (layout.horizonRadius ?? R * 7) * 0.9);

  function onPointerDown(e) {
    element.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragButton = e.button;
    moved = false;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }

  function onPointerMove(e) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const h = element.clientHeight || 600;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0 && !ground()) orbit.goal.distance = clamp(orbit.goal.distance * (pinchDist / dist), minDist, maxDist);
      pinchDist = dist;
      if (!ground()) pan(dx / 2, dy / 2, h);
      return;
    }
    if (ground()) {
      // Patch 3: turn round and round without a stop (wrapped, so the angle never grows unbounded).
      street.lookYaw = wrapAngle(street.lookYaw - (dx / h) * 2.4);
      street.lookPitch = clamp(street.lookPitch - (dy / h) * 1.6, -0.45, 1.05);
      return;
    }
    if (dragButton === 2 || e.shiftKey) pan(dx, dy, h);
    else {
      orbit.goal.azimuth -= (dx / h) * 3.2;
      orbit.goal.polar = clamp(orbit.goal.polar - (dy / h) * 2.2, 0.25, 1.38);
    }
  }

  /** Drags the table under the pointer: right = (cos a, −sin a), forward = (−sin a, −cos a). */
  function pan(dx, dy, h) {
    const scale = (orbit.distance / h) * 1.1;
    const s = Math.sin(orbit.azimuth);
    const c = Math.cos(orbit.azimuth);
    orbit.goal.tx = clamp(orbit.goal.tx - (c * dx + s * dy) * scale, -R * 1.6, R * 1.6);
    orbit.goal.tz = clamp(orbit.goal.tz - (-s * dx + c * dy) * scale, -R * 1.6, R * 1.6);
  }

  function onPointerUp(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchDist = 0;
  }

  function onWheel(e) {
    e.preventDefault();
    if (ground()) return;
    orbit.goal.distance = clamp(orbit.goal.distance * (e.deltaY > 0 ? 1.1 : 1 / 1.1), minDist, maxDist);
  }

  const onContext = (e) => e.preventDefault();
  element.addEventListener('pointerdown', onPointerDown);
  element.addEventListener('pointermove', onPointerMove);
  element.addEventListener('pointerup', onPointerUp);
  element.addEventListener('pointercancel', onPointerUp);
  element.addEventListener('wheel', onWheel, { passive: false });
  element.addEventListener('contextmenu', onContext);

  const overviewPos = new THREE.Vector3();
  const overviewLook = new THREE.Vector3();
  const streetPos = new THREE.Vector3();
  const streetLook = new THREE.Vector3();
  const look = new THREE.Vector3();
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
    /** How far the 1st-person view has taken over (hides the followed token). */
    get firstPerson() {
      return mode === 'first' ? blend : 0;
    },
    /** Whether the last pointer gesture was a drag (so it is not a click). */
    wasDrag: () => moved,
    setMode(next) {
      const m = normaliseCameraMode(next);
      if (m === mode) return;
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
      const yaw = ground() ? street.yaw + street.lookYaw : orbit.azimuth + Math.PI;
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
      return shadowFocus;
    },
    resetView() {
      orbit.goal = home();
      street.lookYaw = 0;
      street.lookPitch = 0;
    },
    update(dt) {
      orbit.azimuth = damp(orbit.azimuth, orbit.goal.azimuth, 8, dt);
      orbit.polar = damp(orbit.polar, orbit.goal.polar, 8, dt);
      orbit.distance = damp(orbit.distance, orbit.goal.distance, 6, dt);
      orbit.target.x = damp(orbit.target.x, orbit.goal.tx, 6, dt);
      orbit.target.z = damp(orbit.target.z, orbit.goal.tz, 6, dt);
      const sp = Math.sin(orbit.polar);
      overviewPos.set(
        orbit.target.x + Math.sin(orbit.azimuth) * sp * orbit.distance,
        orbit.target.y + Math.cos(orbit.polar) * orbit.distance,
        orbit.target.z + Math.cos(orbit.azimuth) * sp * orbit.distance,
      );
      overviewLook.copy(orbit.target);

      const wantGround = ground() && focus;
      blend = damp(blend, wantGround ? 1 : 0, 3.2, dt);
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
      camera.lookAt(look);
      const fov = 42 + blend * (groundFov - 42);
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.near = 0.03 + (1 - blend) * 0.47;
        camera.updateProjectionMatrix();
      }
    },
    dispose() {
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerup', onPointerUp);
      element.removeEventListener('pointercancel', onPointerUp);
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('contextmenu', onContext);
    },
  };
}
