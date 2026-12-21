/* ============================================================================
   TOURIST TRAP — WITHIN-TILE FREE ROAM
   While the dice are elsewhere, you can stroll your own token around inside
   its current tile: WASD or the arrow keys, a click on your own tile
   (click-to-move), or the on-screen joystick on phones. Movement is relative
   to the camera and clamped to the tile; it pauses while the token travels.
   ============================================================================ */

import * as THREE from 'three';
import { TILE_TOP } from './layout.js';

const SPEED = 1.5; // units per second
const KEYS = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

const typing = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

export function createRoam({ rig, tokens, layout }) {
  const held = new Set();
  const stick = { x: 0, y: 0 };
  let target = null; // { id, x, z } click-to-move goal (roam offset)
  let enabled = false;

  function onKeyDown(e) {
    if (!enabled || !KEYS[e.code] || typing(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey) return;
    // Patch 6: in the Globe view the arrow keys steer the camera; WASD still strolls.
    if (rig.mode === 'globe' && e.code.startsWith('Arrow')) return;
    held.add(e.code);
    target = null;
    if (e.code.startsWith('Arrow')) e.preventDefault();
  }
  function onKeyUp(e) {
    held.delete(e.code);
  }
  const onBlur = () => held.clear();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TILE_TOP);
  const hit = new THREE.Vector3();

  return {
    setEnabled(on) {
      enabled = on;
      if (!on) held.clear();
    },
    setJoystick(x, y) {
      stick.x = x;
      stick.y = y;
      if (x || y) target = null;
    },
    /** Click on the viewer's own tile: walk there. Returns true when handled. */
    walkTo(id, index, ray) {
      if (tokens.indexOf(id) !== index || tokens.isMoving(id)) return false;
      if (!ray.intersectPlane(plane, hit)) return false;
      const tile = layout.tiles[index];
      const t = tokens.tokens.get(id);
      target = { id, x: hit.x - (tile.center.x + t.slot.x), z: hit.z - (tile.center.z + t.slot.z) };
      return true;
    },
    update(dt, viewerId) {
      if (!viewerId || !enabled) return;
      if (tokens.isMoving(viewerId)) {
        target = null;
        return;
      }
      const roam = tokens.getRoam(viewerId);
      if (!roam) return;
      let mx = stick.x;
      let my = stick.y;
      for (const code of held) {
        mx += KEYS[code][0];
        my += KEYS[code][1];
      }
      const len = Math.hypot(mx, my);
      if (len > 0.01) {
        const { forward, right } = rig.groundAxes();
        const k = (SPEED * dt) / Math.max(1, len);
        tokens.setRoam(viewerId, roam.x + (right.x * mx + forward.x * my) * k, roam.y + (right.z * mx + forward.z * my) * k);
        return;
      }
      if (target && target.id === viewerId) {
        const dx = target.x - roam.x;
        const dz = target.z - roam.y;
        const d = Math.hypot(dx, dz);
        if (d < 0.02) {
          target = null;
          return;
        }
        const step = Math.min(d, SPEED * dt);
        tokens.setRoam(viewerId, roam.x + (dx / d) * step, roam.y + (dz / d) * step);
      }
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
