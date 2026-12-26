/* ============================================================================
   3D CHESS — REACT WRAPPER FOR THE PALACE MARBLE HALL & 3D CHESSBOARD
   - Lazy-loaded WebGL container with Error Boundary fallback to 2D
   - White / Black / Top-Down / Palace Hall camera presets (click again resets)
   - Collapsible top-right Palace Hall controls (Capture Close-Up + Day/Sunset/Night/Sunrise)
   ============================================================================ */

import React, { Component, useEffect, useRef, useState } from 'react';
import { createChessWorld } from '../world/createChessWorld.js';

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
          <p className="text-base font-semibold">3D WebGL view could not initialize on this device.</p>
          <button
            type="button"
            onClick={this.props.onFallback2D}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            Switch to 2D Board
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const TIME_MODES = [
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

function Board3DCanvas({ state, perspective, selectedSquare, legalMoves, onSquareClick, onCheckmateSlain }) {
  const containerRef = useRef(null);
  const worldRef = useRef(null);
  const clickCbRef = useRef(onSquareClick);
  const checkmateSlainCbRef = useRef(onCheckmateSlain);
  const initialStateRef = useRef(state);
  const initialPerspRef = useRef(perspective);

  const [activeCam, setActiveCam] = useState(perspective === 'b' ? 'black' : 'white');
  const [cinematicCam, setCinematicCam] = useState(true);
  const [timeMode, setTimeMode] = useState('auto');
  const [livePhase, setLivePhase] = useState('Day');
  const [controlsOpen, setControlsOpen] = useState(true);

  useEffect(() => {
    clickCbRef.current = onSquareClick;
    checkmateSlainCbRef.current = onCheckmateSlain;
  }, [onSquareClick, onCheckmateSlain]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const world = createChessWorld(el, initialStateRef.current, {
      perspective: initialPerspRef.current,
      onSquareClick: (r, c) => clickCbRef.current?.(r, c),
      onTimePhaseChange: (phase) => setLivePhase(phase),
      onCheckmateSlain: (seq) => checkmateSlainCbRef.current?.(seq),
    });
    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  useEffect(() => {
    worldRef.current?.updateState(state, { selectedSquare, legalMoves });
  }, [state, selectedSquare, legalMoves]);

  useEffect(() => {
    worldRef.current?.setCinematicCam(cinematicCam);
  }, [cinematicCam]);

  useEffect(() => {
    worldRef.current?.setTimeMode(timeMode);
  }, [timeMode]);

  const handleCamPreset = (preset) => {
    setActiveCam(preset);
    worldRef.current?.setCameraPreset(preset);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#181411]">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top-Right Collapsible Palace Hall Controls */}
      <div className="pointer-events-auto absolute right-3 top-3 z-10 w-60 rounded-xl border border-amber-400/25 bg-slate-950/80 text-xs text-slate-200 shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => setControlsOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2 text-left font-semibold uppercase tracking-wider text-amber-200/90"
        >
          <span>
            {PHASE_ICON[livePhase] || '☀️'} Palace Hall · {livePhase}
          </span>
          <span className="text-slate-400">{controlsOpen ? '−' : '+'}</span>
        </button>
        {controlsOpen && (
          <div className="space-y-2.5 border-t border-slate-800/90 px-3 py-2.5">
            <button
              type="button"
              onClick={() => setCinematicCam((v) => !v)}
              className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 font-medium transition ${
                cinematicCam
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700 bg-slate-900/70 text-slate-400'
              }`}
            >
              <span>Capture Close-Up</span>
              <span className="text-[10px] font-bold">{cinematicCam ? 'ON' : 'OFF'}</span>
            </button>

            <div>
              <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Window Light</span>
                <span className="text-amber-300/80">{timeMode === 'auto' ? 'Cycle' : 'Fixed'}</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {TIME_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTimeMode(m.id)}
                    className={`rounded-md border py-1 text-[10px] font-semibold transition ${
                      timeMode === m.id
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] leading-snug text-slate-400">
              Drag to orbit 360°, scroll to zoom. Click any view button again to reset angle.
            </p>
          </div>
        )}
      </div>

      {/* Bottom-Center Camera Presets */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-amber-400/25 bg-slate-950/85 p-1 shadow-xl backdrop-blur-md">
        {[
          { id: 'white', label: 'White' },
          { id: 'black', label: 'Black' },
          { id: 'top', label: 'Top-Down' },
          { id: 'hall', label: 'Palace View' },
        ].map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => handleCamPreset(cam.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeCam === cam.id
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {cam.label}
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
