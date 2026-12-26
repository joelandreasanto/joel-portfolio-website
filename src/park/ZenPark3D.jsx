/* ============================================================================
   ZEN 3D PARK — REACT COMPONENT & INTERACTIVE HUD
   - Lazy-loaded standalone 3D Park component powered by three@0.187
   - Golden-hour Japanese/Chinese Zen park with realistic 2-3 story architecture
   - Interactive SVG Park Minimap, Camera Presets, Proximity Prompt & Controls
   ============================================================================ */

import React, { useEffect, useRef, useState } from 'react';
import {
  PARK_BUILDINGS,
  PARK_MONUMENT,
  KOI_PONDS,
  PLAZA_RADIUS,
  RING_MID,
} from './parkConfig.js';
import { createParkWorld } from './world/createParkWorld.js';

const MAP_SCALE = 92; // world radius mapped to minimap edge

function worldToMapPct(val) {
  return 50 + (val / MAP_SCALE) * 44;
}

export default function ZenPark3D({ copy, onEnterPage, onExit3D }) {
  const containerRef = useRef(null);
  const worldRef = useRef(null);
  const onEnterRef = useRef(onEnterPage);

  const [nearbyBuilding, setNearbyBuilding] = useState(null);
  const [avatarState, setAvatarState] = useState({ x: 0, z: 12.6, yaw: 0 });
  const [camPitchDeg, setCamPitchDeg] = useState(19);

  useEffect(() => {
    onEnterRef.current = onEnterPage;
  }, [onEnterPage]);

  useEffect(() => {
    if (!containerRef.current) return undefined;

    const world = createParkWorld(containerRef.current, {
      shortLabels: copy.shortNames,
      onEnterLandmark: (id) => onEnterRef.current(id),
      onNearbyChange: setNearbyBuilding,
      onAvatarUpdate: setAvatarState,
      onPitchChange: setCamPitchDeg,
    });
    worldRef.current = world;

    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, [copy.shortNames]);

  const setCameraPreset = (pitchRad, distVal) => {
    worldRef.current?.setCameraPreset(pitchRad, distVal);
  };

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] mt-16 overflow-hidden select-none touch-none bg-[#d8c1a3]">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left Controls & Camera Presets */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 max-w-[calc(100%-10rem)]">
        <div className="px-3.5 py-2 rounded-2xl bg-[#16191E]/82 backdrop-blur-md border border-white/15 text-[11px] text-[#E2E8F0] shadow-lg">
          {copy.controlsHint}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: copy.camFlat, p: 0.14, d: 11.5 },
            { label: copy.camExplorer, p: 0.34, d: 21 },
            { label: copy.camBird, p: 1.08, d: 58 },
          ].map((preset) => (
            <button
              key={preset.label}
              onClick={() => setCameraPreset(preset.p, preset.d)}
              className="px-2.5 py-1 rounded-full bg-[#16191E]/82 backdrop-blur-md border border-white/15 hover:border-[#5EEAD4]/70 text-[11px] text-[#E2E8F0] hover:text-[#5EEAD4] transition shadow"
            >
              {preset.label}
            </button>
          ))}
          <span className="px-2.5 py-1 rounded-full bg-[#16191E]/72 backdrop-blur-md border border-white/12 text-[10px] font-mono text-[#CBD5E1]">
            {copy.camPitchLabel}: {camPitchDeg}°
          </span>
        </div>
      </div>

      {/* Top-Right Interactive Park Minimap */}
      <div className="hidden sm:flex flex-col items-center p-2.5 rounded-2xl bg-[#16191E]/84 backdrop-blur-md border border-white/15 shadow-xl absolute top-4 right-4">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#CBD5E1] mb-1.5">
          {copy.minimapTitle}
        </span>
        <div className="relative w-32 h-32 rounded-full bg-[#243627] border border-white/20 overflow-hidden">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            {/* Radial avenues */}
            {PARK_BUILDINGS.map((b) => (
              <line
                key={`line-${b.id}`}
                x1="50"
                y1="50"
                x2={worldToMapPct(b.x)}
                y2={worldToMapPct(b.z)}
                stroke="rgba(235, 226, 206, 0.5)"
                strokeWidth="1.9"
              />
            ))}
            {/* South monument garden path */}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2={worldToMapPct(RING_MID)}
              stroke="rgba(235, 226, 206, 0.42)"
              strokeWidth="1.4"
              strokeDasharray="2 1.2"
            />
            {/* Grand Outer Ring Promenade */}
            <circle
              cx="50"
              cy="50"
              r={(RING_MID / MAP_SCALE) * 44}
              fill="none"
              stroke="rgba(235, 226, 206, 0.55)"
              strokeWidth="2.4"
            />
            {/* Koi Ponds */}
            {KOI_PONDS.map((p, idx) => (
              <ellipse
                key={`pond-${idx}`}
                cx={worldToMapPct(p.x)}
                cy={worldToMapPct(p.z)}
                rx={(p.rx / MAP_SCALE) * 44}
                ry={(p.rz / MAP_SCALE) * 44}
                fill="rgba(56, 178, 172, 0.55)"
              />
            ))}
            {/* Central Plaza & Fountain */}
            <circle
              cx="50"
              cy="50"
              r={(PLAZA_RADIUS / MAP_SCALE) * 44}
              fill="rgba(235, 226, 206, 0.48)"
            />
            <circle cx="50" cy="50" r="2.9" fill="#5EEAD4" />
          </svg>

          {/* Clickable Landmark Pins */}
          {[...PARK_BUILDINGS, PARK_MONUMENT].map((b) => (
            <button
              key={b.id}
              onClick={() => onEnterPage(b.id)}
              title={copy.buildings[b.id]}
              style={{
                left: `${worldToMapPct(b.x)}%`,
                top: `${worldToMapPct(b.z)}%`,
                backgroundColor: `#${b.color.toString(16).padStart(6, '0')}`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full ring-1 ring-[#0F172A]/80 hover:scale-150 transition cursor-pointer"
            />
          ))}

          {/* Live Visitor Marker + Subtle Direction Indicator */}
          <div
            style={{
              left: `${worldToMapPct(avatarState.x)}%`,
              top: `${worldToMapPct(avatarState.z)}%`,
              transform: `translate(-50%, -50%) rotate(${-avatarState.yaw}rad)`,
            }}
            className="absolute pointer-events-none flex flex-col items-center"
          >
            <div className="w-0 h-0 border-l-[3px] border-r-[3px] border-b-[5px] border-l-transparent border-r-transparent border-b-[#5EEAD4] -mb-0.5" />
            <div className="w-2 h-2 rounded-full bg-[#F8FAFC] ring-2 ring-[#5EEAD4]/80" />
          </div>
        </div>
      </div>

      {/* Bottom Center Proximity Prompt */}
      {nearbyBuilding && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20">
          <button
            onClick={() => onEnterPage(nearbyBuilding)}
            className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#16191E]/92 backdrop-blur-md border border-[#5EEAD4]/70 text-sm font-medium text-[#F1F5F9] shadow-2xl hover:bg-[#5EEAD4] hover:text-[#16191E] transition"
          >
            <span>
              {copy.enterPrompt}: {copy.buildings[nearbyBuilding]}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#5EEAD4]/20 text-[10px] font-mono">
              {copy.pressE}
            </span>
          </button>
        </div>
      )}

      {/* Bottom-Left Exit 3D Button */}
      <button
        onClick={onExit3D}
        className="absolute bottom-5 left-5 px-4 py-2 rounded-full bg-[#16191E]/84 backdrop-blur-md border border-white/15 hover:border-[#5EEAD4]/65 text-xs text-[#E2E8F0] hover:text-[#5EEAD4] transition shadow-lg"
      >
        {copy.exit3d}
      </button>
    </div>
  );
}
