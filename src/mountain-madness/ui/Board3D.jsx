/* ============================================================================
   MOUNTAIN MADNESS — LAZY 3D MONUMENT VALLEY BOARD WRAPPER
   Includes Error Boundary fallback to 2D, camera presets (Follow / Full Peak /
   Summit), and collapsible 5-Minute Day / Sunset / Starry Night / Sunrise HUD.
   ============================================================================ */

import React, { Component, useEffect, useRef, useState } from 'react';
import { createMountainWorld } from '../world/mountainScene.js';

class WebGLBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-slate-950 p-6 text-center text-slate-200">
          <p className="text-sm font-semibold">3D Mountain view could not initialize on this device.</p>
          <button
            type="button"
            onClick={this.props.onFallback2D}
            className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950"
          >
            Switch to 2D Mountain Map
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const SKY_MODES = [
  { id: 'auto', label: 'Auto' },
  { id: 'sunrise', label: 'Rise' },
  { id: 'day', label: 'Day' },
  { id: 'sunset', label: 'Set' },
  { id: 'night', label: 'Night' },
];

const PHASE_ICON = {
  Sunrise: '🌤️',
  Day: '☀️',
  Sunset: '🌅',
  Night: '🌙',
};

function Board3DCanvas({ game, focusPlayerId, isRaining = false, active = true, onAnimatingChange }) {
  const containerRef = useRef(null);
  const worldRef = useRef(null);
  const initialGameRef = useRef(game);
  const initialFocusRef = useRef(focusPlayerId);
  const animCbRef = useRef(onAnimatingChange);

  useEffect(() => {
    animCbRef.current = onAnimatingChange;
  }, [onAnimatingChange]);

  const [camPreset, setCamPreset] = useState('follow');
  const [skyMode, setSkyMode] = useState('auto');
  const [livePhase, setLivePhase] = useState('Day');
  const [panelOpen, setPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const world = createMountainWorld(el, initialGameRef.current, {
      focusPlayerId: initialFocusRef.current,
      onPhaseChange: (phase) => setLivePhase(phase),
      onAnimatingChange: (busy) => animCbRef.current?.(busy),
    });
    worldRef.current = world;
    return () => {
      animCbRef.current?.(false);
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  useEffect(() => {
    worldRef.current?.setPaused(!active);
  }, [active]);

  useEffect(() => {
    worldRef.current?.updateGame(game, focusPlayerId);
  }, [game, focusPlayerId]);

  useEffect(() => {
    worldRef.current?.setTimeMode(skyMode);
  }, [skyMode]);

  useEffect(() => {
    worldRef.current?.setRaining(isRaining);
  }, [isRaining]);

  const selectCam = (preset) => {
    setCamPreset(preset);
    worldRef.current?.setCameraPreset(preset);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#101828] select-none">
      <div ref={containerRef} className="h-full w-full touch-none cursor-grab active:cursor-grabbing" />

      {/* Top-Right Collapsible Sky & View Panel (tucked below Mobile Draw Stack on phones!) */}
      <div
        className={`pointer-events-auto absolute right-3 top-[calc(env(safe-area-inset-top)+6.25rem)] z-10 rounded-xl border border-sky-300/25 bg-slate-950/75 text-xs text-slate-200 shadow-xl backdrop-blur-md lg:top-3 ${
          panelOpen ? 'w-56 sm:w-60' : 'w-auto'
        }`}
      >
        <button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wider text-sky-200 lg:px-3 lg:py-2 lg:text-xs"
          aria-label="Toggle sky phase controls"
        >
          <span>
            {PHASE_ICON[livePhase] || '☀️'}
            <span className={panelOpen ? ' ml-1' : ' hidden lg:inline ml-1'}>
              Sky · {livePhase}
            </span>
          </span>
          <span className="text-slate-400">{panelOpen ? '−' : '+'}</span>
        </button>
        {panelOpen && (
          <div className="space-y-2 border-t border-slate-800 px-3 py-2.5">
            <div className="grid grid-cols-5 gap-1">
              {SKY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSkyMode(m.id)}
                  className={`rounded-md border py-1 text-[10px] font-semibold transition ${
                    skyMode === m.id
                      ? 'border-sky-400 bg-sky-400/20 text-sky-200'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-[10px] leading-snug text-slate-400">
              Smooth 5-min Day / Sunset / Night / Sunrise. Drag to look 360° · Pinch or scroll to zoom wide in/out.
            </p>
          </div>
        )}
      </div>

      {/* Compact Bottom-Left Landmark Legend (desktop only to keep mobile full-screen clean) */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden flex-wrap gap-2 rounded-xl border border-white/15 bg-slate-950/75 px-3 py-1.5 text-[10px] font-semibold text-slate-200 backdrop-blur lg:flex">
        <span className="text-teal-300">? Portal (±3)</span>
        <span className="text-emerald-300">⬆ Catapult</span>
        <span className="text-rose-300">⬇ Trapdoor</span>
        <span className="text-sky-300">≈ Updraft</span>
      </div>

      {/* Bottom Camera Presets */}
      <div className="pointer-events-auto absolute bottom-[calc(env(safe-area-inset-bottom)+0.7rem)] left-1/2 z-10 flex max-w-[calc(100%-1.25rem)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto rounded-full border border-sky-300/25 bg-slate-950/80 p-1 shadow-xl backdrop-blur-md lg:bottom-3 lg:gap-1">
        {[
          { id: 'follow', label: 'My Climber', shortLabel: 'Climber' },
          { id: 'third_person', label: '3rd Person', shortLabel: '3rd POV' },
          { id: 'overview', label: 'Full Mountain', shortLabel: 'Mountain' },
          { id: 'summit', label: 'Castle Peak', shortLabel: 'Castle' },
        ].map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => selectCam(cam.id)}
            className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer lg:px-3 lg:text-xs ${
              camPreset === cam.id
                ? 'bg-sky-400 text-slate-950 shadow'
                : 'text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span className="lg:hidden">{cam.shortLabel}</span>
            <span className="hidden lg:inline">{cam.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Board3D({ onFallback2D, ...props }) {
  return (
    <WebGLBoundary onFallback2D={onFallback2D}>
      <Board3DCanvas {...props} />
    </WebGLBoundary>
  );
}
