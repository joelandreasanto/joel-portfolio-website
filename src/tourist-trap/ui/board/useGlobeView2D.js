/* ============================================================================
   TOURIST TRAP — 2D GLOBE VIEW (Patch 6)
   The 2D board's version of the 3D Globe camera: you stand on top of the
   board's centre and look outward, so the flat board tilts away from you
   with a little perspective. It stays the plain 2D board (same SVG, same
   clicks); only the angle changes.

   The pose is a real camera above the board centre:
     yaw     turn (radians, never wrapped: spin round as often as you like)
     pitch   how far the view looks down from the horizon (degrees)
     height  how high the eye sits, in board half-widths
     zoom    focal length (a scale round the view centre)
   Drag or one finger turns and looks up / down, the wheel or a pinch zooms,
   the arrow keys turn (← →) and look (↑ ↓), Shift + ↑ / ↓ or Page Up / Down
   rise and sink, + / − zoom. reset() glides back to the starting pose the
   short way round.

   globeLayout() turns a pose and the board area's size into the CSS for the
   nested layers Board2D draws (zoom → perspective → tilt → turn).
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';

/** The starting pose: facing the side at the top of the flat board. */
export const GLOBE_2D_HOME = { yaw: 0, pitch: 53, height: 1.25, zoom: 3.6 };
const LIMITS = { pitch: [14, 80], height: [0.3, 1.8], zoom: [1, 7] };
const TAU = Math.PI * 2;
const clamp = (v, [lo, hi]) => Math.max(lo, Math.min(hi, v));
const limit = (p) => ({ yaw: p.yaw, pitch: clamp(p.pitch, LIMITS.pitch), height: clamp(p.height, LIMITS.height), zoom: clamp(p.zoom, LIMITS.zoom) });

const KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract']);
const busy = (el) => Boolean(el?.closest?.('input, textarea, select, [contenteditable="true"], [role="dialog"]'));

/**
 * @param {{enabled:boolean, keysActive:boolean}} opts enabled: the Globe view is showing;
 *   keysActive: the 2D board is on screen (the arrow keys steer only then)
 */
export function useGlobeView2D({ enabled, keysActive }) {
  const [pose, setPose] = useState(GLOBE_2D_HOME);
  const apply = useCallback((fn) => setPose((p) => limit(fn(p))), []);

  /** Turn, look, rise or zoom by a step (zoom is a factor; > 1 zooms in). */
  const nudge = useCallback(
    ({ yaw = 0, pitch = 0, height = 0, zoom = 1 } = {}) => apply((p) => ({ yaw: p.yaw + yaw, pitch: p.pitch + pitch, height: p.height + height, zoom: p.zoom * zoom })),
    [apply],
  );
  /** Back to the starting pose, turning the short way (spins already made are kept). */
  const reset = useCallback(() => apply((p) => ({ ...GLOBE_2D_HOME, yaw: GLOBE_2D_HOME.yaw + TAU * Math.round((p.yaw - GLOBE_2D_HOME.yaw) / TAU) })), [apply]);

  // Gestures: drag turns and looks, two fingers pinch to zoom.
  const pointers = useRef(new Map());
  const pinch = useRef(0);
  const moved = useRef(false);
  const handlers = {
    onPointerDown: (e) => {
      if (pointers.current.size === 0) moved.current = false;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()];
        pinch.current = Math.hypot(a.x - b.x, a.y - b.y);
      }
    },
    onPointerMove: (e) => {
      const prev = pointers.current.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved.current = true;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch.current > 0 && dist > 0) nudge({ zoom: dist / pinch.current });
        pinch.current = dist;
        return;
      }
      if (pointers.current.size > 2 || !moved.current) return;
      const h = e.currentTarget.clientHeight || 600;
      // Like the 3D ground views: drag right turns right, drag up looks up.
      apply((p) => {
        const k = Math.sqrt(GLOBE_2D_HOME.zoom / p.zoom);
        return { ...p, yaw: p.yaw - (dx / h) * 2.4 * k, pitch: p.pitch + (dy / h) * 92 * k };
      });
    },
    onPointerUp: (e) => {
      pointers.current.delete(e.pointerId);
      if (pointers.current.size < 2) pinch.current = 0;
    },
    onPointerCancel: (e) => {
      pointers.current.delete(e.pointerId);
      pinch.current = 0;
    },
  };

  // The wheel zooms (a non-passive listener, so the page does not scroll).
  const areaRef = useRef(null);
  useEffect(() => {
    const el = areaRef.current;
    if (!el || !enabled) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      nudge({ zoom: Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0015) });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [enabled, nudge]);

  // Held keys move the view smoothly, frame by frame.
  useEffect(() => {
    if (!enabled || !keysActive) return undefined;
    const held = new Set();
    let raf = 0;
    let last = 0;
    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      apply((p) => {
        const k = Math.sqrt(GLOBE_2D_HOME.zoom / p.zoom) * dt;
        const n = { ...p };
        if (held.has('ArrowLeft')) n.yaw += 1.7 * k;
        if (held.has('ArrowRight')) n.yaw -= 1.7 * k;
        if (held.has('ArrowUp')) n.pitch -= 50 * k;
        if (held.has('ArrowDown')) n.pitch += 50 * k;
        if (held.has('PageUp')) n.height += 0.7 * dt;
        if (held.has('PageDown')) n.height -= 0.7 * dt;
        if (held.has('Equal') || held.has('NumpadAdd')) n.zoom *= Math.exp(1.2 * dt);
        if (held.has('Minus') || held.has('NumpadSubtract')) n.zoom *= Math.exp(-1.2 * dt);
        return n;
      });
      raf = held.size ? requestAnimationFrame(tick) : 0;
    };
    const onDown = (e) => {
      if (!KEYS.has(e.code) || e.metaKey || e.ctrlKey || e.altKey || busy(document.activeElement)) return;
      const code = e.shiftKey && e.code === 'ArrowUp' ? 'PageUp' : e.shiftKey && e.code === 'ArrowDown' ? 'PageDown' : e.code;
      e.preventDefault();
      held.add(code);
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const onUp = (e) => {
      held.delete(e.code);
      if (e.code === 'ArrowUp') held.delete('PageUp');
      if (e.code === 'ArrowDown') held.delete('PageDown');
    };
    const onBlur = () => held.clear();
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [enabled, keysActive, apply]);

  const wasDrag = useCallback(() => moved.current, []);
  return { pose, nudge, reset, handlers, areaRef, wasDrag };
}

/**
 * The CSS geometry of the Globe view for a board area of w × h pixels.
 * The eye sits `height` half-boards above the board centre and looks outward,
 * `pitch` degrees below the horizon; the view centre is 32% down the area.
 * Everything behind the eye is clipped away (CSS perspective cannot draw it).
 */
export function globeLayout(pose, w, h) {
  const size = Math.max(1, Math.min(w, h) * 0.98);
  const half = size / 2;
  const phi = (pose.pitch * Math.PI) / 180;
  const tilt = Math.PI / 2 - phi; // rotateX of the board plane
  const eye = pose.height * half; // eye height above the board, in px
  const perspective = Math.max(8, eye * Math.sin(phi));
  const ox = w / 2;
  const oy = h * 0.32;
  // The board centre sits straight below the eye.
  const cx = ox;
  const cy = oy + eye * Math.cos(phi);
  // Keep only what lies in front of the eye (local y measured down the untilted board).
  const keep = half + (0.85 * perspective) / Math.max(0.05, Math.cos(phi));
  return { size, half, tilt, perspective, ox, oy, cx, cy, keep, zoom: pose.zoom, yaw: pose.yaw };
}
