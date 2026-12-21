import React, { useEffect, useRef, useState } from 'react';
import { createFormulaWorld } from '../../world/createWorld.js';

const STAGE_ICONS = {
  Dawn: '🌅',
  Morning: '🌤️',
  Noon: '☀️',
  'Golden Hour': '🌇',
  Sunset: '🌆',
  'Civil Twilight': '🌃',
  'Deep Night': '🌙',
  'Pre-Dawn': '🌌',
};

class World3DErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full min-h-[440px] rounded-3xl border border-[#2A303B] bg-[#0B0F17] flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="text-sm font-semibold text-[#F8FAFC]">3D World unavailable in this browser</div>
          <p className="text-xs text-[#94A3B8]">WebGL failed to initialize. You can continue playing on the 2D Track Board.</p>
          <button
            type="button"
            onClick={this.props.onFallback2D}
            className="rounded-xl bg-[#5EEAD4] px-4 py-2 text-xs font-semibold text-[#0B0E14] cursor-pointer"
          >
            Switch to 2D Board
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function Board3DInner({
  state,
  animPositions,
  onSelectTile,
  ownershipGlow,
  onToggleOwnershipGlow,
}) {
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const initialStateRef = useRef(state);
  const onSelectRef = useRef(onSelectTile);

  const [cameraMode, setCameraMode] = useState('overview');
  const [timePreset, setTimePreset] = useState('cycle');
  const [skyStage, setSkyStage] = useState('Morning');
  const [showPins, setShowPins] = useState(true);
  const [shadows, setShadows] = useState(true);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelectTile;
  }, [onSelectTile]);

  useEffect(() => {
    if (!hostRef.current) return undefined;
    const world = createFormulaWorld(hostRef.current, initialStateRef.current, {
      onSelectTile: (idx) => onSelectRef.current?.(idx),
      onSkyStage: (stage) => setSkyStage(stage),
    });
    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  useEffect(() => {
    worldRef.current?.updateState(state, animPositions);
  }, [state, animPositions]);

  useEffect(() => {
    worldRef.current?.setOwnershipGlow(ownershipGlow);
  }, [ownershipGlow]);

  useEffect(() => {
    worldRef.current?.setShowPins(showPins);
  }, [showPins]);

  useEffect(() => {
    worldRef.current?.setShadows(shadows);
  }, [shadows]);

  const handleCam = (mode) => {
    setCameraMode(mode);
    worldRef.current?.setCameraMode(mode);
  };

  const handleTime = (preset) => {
    setTimePreset(preset);
    worldRef.current?.setTimePreset(preset);
  };

  return (
    <div className="relative w-full h-full min-h-[460px] max-h-[78vh] rounded-3xl border border-[#242B37] bg-[#0B0F17] overflow-hidden shadow-2xl">
      <div ref={hostRef} className="w-full h-full min-h-[460px] cursor-grab active:cursor-grabbing" />

      {/* Top-Right Collapsible Display & Ownership Glow Panel (like Tourist Trap!) */}
      <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-1.5">
        {controlsCollapsed ? (
          <button
            type="button"
            onClick={() => setControlsCollapsed(false)}
            className="flex items-center gap-2 rounded-full border border-[#2A303B] bg-[#0B0E14]/90 px-3 py-1.5 text-[11px] font-mono text-[#E2E8F0] backdrop-blur-md shadow-lg hover:border-[#5EEAD4]/60 cursor-pointer"
          >
            <span>{STAGE_ICONS[skyStage] || '☀️'}</span>
            <span>View</span>
            {ownershipGlow && <span className="h-2 w-2 rounded-full bg-[#5EEAD4]" title="Ownership Glow On" />}
            <span className="text-[#94A3B8]">+</span>
          </button>
        ) : (
          <div className="w-56 rounded-2xl border border-[#2A303B] bg-[#0B0E14]/90 backdrop-blur-md p-3 shadow-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
                {STAGE_ICONS[skyStage] || '☀️'} {skyStage}
              </span>
              <button
                type="button"
                onClick={() => setControlsCollapsed(true)}
                title="Collapse view settings"
                className="rounded-md px-1.5 py-0.5 text-[11px] font-mono text-[#94A3B8] hover:text-white cursor-pointer"
              >
                –
              </button>
            </div>

            {/* Ownership Glow Toggle */}
            <button
              type="button"
              onClick={onToggleOwnershipGlow}
              className={`w-full flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                ownershipGlow
                  ? 'border-[#5EEAD4]/60 bg-[#5EEAD4]/15 text-[#5EEAD4]'
                  : 'border-[#262E3D] bg-[#141923] text-[#94A3B8]'
              }`}
            >
              <span>Ownership Glow</span>
              <span className="font-mono text-[10px] uppercase">{ownershipGlow ? 'ON' : 'OFF'}</span>
            </button>

            {/* Driver Map Pins Toggle */}
            <button
              type="button"
              onClick={() => setShowPins((p) => !p)}
              className={`w-full flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                showPins
                  ? 'border-[#5EEAD4]/60 bg-[#5EEAD4]/15 text-[#5EEAD4]'
                  : 'border-[#262E3D] bg-[#141923] text-[#94A3B8]'
              }`}
            >
              <span>Driver Pins</span>
              <span className="font-mono text-[10px] uppercase">{showPins ? 'ON' : 'OFF'}</span>
            </button>

            {/* Sky / Day-Night Preset */}
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#131823] p-0.5">
              {[
                { id: 'cycle', label: 'Auto' },
                { id: 'day', label: 'Day' },
                { id: 'sunset', label: 'Dusk' },
                { id: 'night', label: 'Night' },
              ].map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => handleTime(tp.id)}
                  className={`rounded-lg py-1 text-[10px] font-mono transition cursor-pointer ${
                    timePreset === tp.id
                      ? 'bg-[#5EEAD4] text-[#0B0E14] font-semibold'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {tp.label}
                </button>
              ))}
            </div>

            {/* Shadows Toggle */}
            <button
              type="button"
              onClick={() => setShadows((s) => !s)}
              className="w-full flex items-center justify-between rounded-xl border border-[#262E3D] bg-[#141923] px-2.5 py-1 text-[11px] text-[#CBD5E1] cursor-pointer"
            >
              <span>Shadows</span>
              <span className="font-mono text-[10px] text-[#94A3B8]">{shadows ? 'HIGH' : 'OFF'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom-Center Camera Mode Switcher (click again to reset view!) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-2xl border border-[#2A303B] bg-[#0B0E14]/90 backdrop-blur-md p-1.5 shadow-xl">
        {[
          { id: 'overview', label: 'Overview', title: 'Drag to orbit · Scroll to zoom · Click again to reset' },
          { id: 'chase', label: '3rd Person', title: 'Drag to look 360°+ around car · Click again to reset' },
          { id: 'cockpit', label: '1st Person', title: 'Drag to look 360°+ from cockpit · Click again to reset' },
        ].map((cam) => (
          <button
            key={cam.id}
            type="button"
            title={cam.title}
            onClick={() => handleCam(cam.id)}
            className={`rounded-xl px-3 py-1 text-[11px] font-medium transition cursor-pointer ${
              cameraMode === cam.id ? 'bg-[#F43F5E] text-white' : 'text-[#CBD5E1] hover:bg-[#1B2230]'
            }`}
          >
            {cam.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Board3D(props) {
  return (
    <World3DErrorBoundary onFallback2D={props.onFallback2D}>
      <Board3DInner {...props} />
    </World3DErrorBoundary>
  );
}
