/* ============================================================================
   TOURIST TRAP — ROAM JOYSTICK (touch screens)
   A thumb pad for strolling your token around its tile in the 3D world.
   Reports x (right) and y (forward) in −1…1, relative to the camera, and
   springs back to the centre on release.
   ============================================================================ */

import { useEffect, useRef, useState } from 'react';

const RADIUS = 38;

/** @param {{onMove:(x:number, y:number)=>void}} props */
export default function RoamJoystick({ onMove }) {
  const padRef = useRef(null);
  const pointer = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const moveRef = useRef(onMove);
  useEffect(() => {
    moveRef.current = onMove;
  }, [onMove]);
  // Leaving street view mid-drag must not leave the token strolling on its own.
  useEffect(() => () => moveRef.current(0, 0), []);

  const track = (e) => {
    const rect = padRef.current.getBoundingClientRect();
    let dx = e.clientX - (rect.left + rect.width / 2);
    let dy = e.clientY - (rect.top + rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / RADIUS, -dy / RADIUS);
  };

  const release = (e) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="Stroll joystick: drag to move your token around its tile"
      className="absolute bottom-14 right-3 h-28 w-28 rounded-full border border-[#2A303B] bg-[#0B0D11]/55 backdrop-blur"
      style={{ touchAction: 'none' }}
      onPointerDown={(e) => {
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        track(e);
      }}
      onPointerMove={(e) => {
        if (pointer.current === e.pointerId) track(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span
        className="pointer-events-none absolute left-1/2 top-1/2 h-11 w-11 rounded-full border border-[#E9CF8F]/70 bg-gradient-to-br from-[#E9CF8F] to-[#7A5E2C] shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}
