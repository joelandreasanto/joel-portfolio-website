/* ============================================================================
   TOURIST TRAP — 3D WORLD TABLE (React shell)
   Mounts the Three.js world (world/createWorld.js) in the board area and
   lays the 3D controls over it: Overview / 3rd Person / 1st Person, Shadows
   High / Off, reset view, the time-of-day chip, the floating Tile Emote bar
   and, on touch screens, the roam joystick (in both ground views). This file and everything it imports (Three.js included) is a
   separate lazy chunk: the 2D board never downloads it.
   The table stays mounted while the 2D board is shown, with its render loop
   stopped, so switching back is instant.

   Patch 2: the Ownership Map toggle tints the 3D tiles too.

   Patch 4A: the walk path, the glowing deck pedestal (click to draw) and
   the street-view hologram labels are passed through to the world.

   Patch 4B: no model manifest any more (the whole world is procedural, so
   it builds at once); zero right-click Overview controls with a compact
   rotate / tilt pad; Live Settings (Owner Tile Glow, Hologram Labels,
   Shadows) reach the world through setView().

   Patch 6: a Globe camera, anchored on top of the park's atlas globe and
   looking outward (turn past 360°, look up and down, rise, zoom; drag, the
   wheel, the arrow keys or its pad). Picking the camera that is already
   showing again, or the 3D switch while 3D shows (resetSignal), sends that
   view back to its starting pose.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createWorld, webglAvailable } from '../../world/createWorld.js';
import { EMOTE_LABELS, TILE_EMOTES } from '../../world/emotes.js';
import SegmentedControl from '../common/SegmentedControl.jsx';
import RoamJoystick from './RoamJoystick.jsx';

const CAMERA_MODES = [
  { id: 'overview', label: 'Overview', hint: 'Drag to move · right-drag to rotate and tilt · scroll to zoom · double-click to fly there', touchHint: 'Drag to pan · pinch to zoom · twist to rotate · two-finger slide to tilt' },
  { id: 'globe', label: 'Globe', hint: 'On top of the globe · drag or ← → to turn · ↑ ↓ to look · Shift+↑ ↓ to rise · scroll or + − to zoom', touchHint: 'On top of the globe · drag to look round · pinch to zoom · pad to rise' },
  { id: 'third', label: '3rd Person', hint: 'Behind your token · drag to look around · WASD, arrows or a click on your tile to stroll', touchHint: 'Behind your token · drag to look · joystick or a tap to stroll' },
  { id: 'first', label: '1st Person', hint: 'At eye level · drag to look up at the monument · WASD or arrows to stroll', touchHint: 'At eye level · drag to look up · joystick to stroll' },
];
/** Old saved prefs said 'street' for the one ground view: that is 3rd person now. */
const modeOf = (id) => (id === 'street' ? 'third' : CAMERA_MODES.some((m) => m.id === id) ? id : 'overview');

const STAGE_ICONS = {
  Dawn: '🌅',
  Morning: '🌤',
  Noon: '☀️',
  'Golden Hour': '🌇',
  Sunset: '🌆',
  'Civil Twilight': '🌃',
  'Deep Night': '🌙',
  'Pre-Dawn': '🌌',
};

const SHADOW_OPTIONS = [
  { id: 'high', label: 'High', title: 'Sun and moon cast soft shadows' },
  { id: 'off', label: 'Off', title: 'No shadows: lighter on older devices' },
];

/** Patch 4B: the compact rotate / tilt pad (radians per press; holding keeps turning). */
const VIEW_PAD = [
  { id: 'left', icon: '↺', label: 'Rotate left', step: { azimuth: -0.2 } },
  { id: 'up', icon: '⤒', label: 'Tilt up (towards the horizon)', step: { polar: 0.1 } },
  { id: 'down', icon: '⤓', label: 'Tilt down (top-down)', step: { polar: -0.1 } },
  { id: 'right', icon: '↻', label: 'Rotate right', step: { azimuth: 0.2 } },
];

/** Patch 6: the Globe pad: turn, look up / down, rise / sink, zoom (field of view factor). */
const GLOBE_PAD = [
  { id: 'left', icon: '↺', label: 'Turn left', step: { yaw: 0.22 } },
  { id: 'right', icon: '↻', label: 'Turn right', step: { yaw: -0.22 } },
  { id: 'lookUp', icon: '⤒', label: 'Look up', step: { pitch: 0.07 } },
  { id: 'lookDown', icon: '⤓', label: 'Look down', step: { pitch: -0.07 } },
  { id: 'rise', icon: '▲', label: 'Rise (up the y-axis)', step: { height: 0.6 } },
  { id: 'sink', icon: '▼', label: 'Sink back towards the globe', step: { height: -0.6 } },
  { id: 'zoomIn', icon: '+', label: 'Zoom in', step: { zoom: 1 / 1.12 } },
  { id: 'zoomOut', icon: '−', label: 'Zoom out', step: { zoom: 1.12 } },
];
/** A held pad button repeats a third of its step every 50 ms (zoom as a factor). */
const holdStep = (step) => Object.fromEntries(Object.entries(step).map(([k, v]) => [k, k === 'zoom' ? v ** 0.3 : v * 0.3]));

const coarsePointer = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches);

/**
 * @param {object} props
 * @param {object} props.game engine state
 * @param {Record<string,{index:number,kind:string,step:number}>} props.display animated token positions
 * @param {string|null} props.viewerId the traveler this screen plays (roams, emotes, street view)
 * @param {string|null} props.followId whose token street view stands behind
 * @param {number|null} props.selectedTile
 * @param {(index:number)=>void} props.onSelectTile
 * @param {number} props.gateBonus current Departure Gate allowance
 * @param {boolean} props.active whether the 3D table is on screen
 * @param {'overview'|'globe'|'third'|'first'} props.cameraMode
 * @param {number} [props.resetSignal] bumps when the current view should go back to its starting pose
 * @param {boolean} [props.ownershipMap] tint owned tiles in their owner's colour (Overview)
 * @param {boolean} props.shadows
 * @param {(mode:string)=>void} props.onSetCamera
 * @param {(on:boolean)=>void} props.onSetShadows
 * @param {((emoji:string)=>void)|null} props.onEmote null when this screen cannot emote
 * @param {(reason:string)=>void} props.onUnavailable WebGL is missing or failed
 * @param {number[]} [props.path] tiles still ahead of a hand-walked roll
 * @param {string|null} [props.drawDeck] the deck waiting to be drawn from (glows, takes the click)
 * @param {(deck:string)=>void} [props.onDeckClick]
 * @param {boolean} [props.holoLabels] street-view hologram labels
 */
export default function Board3D({
  game,
  display,
  viewerId,
  followId,
  selectedTile,
  onSelectTile,
  gateBonus,
  active,
  cameraMode,
  shadows,
  onSetCamera,
  onSetShadows,
  onEmote,
  onUnavailable,
  ownershipMap = false,
  path = [],
  drawDeck = null,
  onDeckClick,
  holoLabels = true,
  resetSignal = 0,
}) {
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const selectRef = useRef(onSelectTile);
  const deckRef = useRef(onDeckClick);
  const unavailableRef = useRef(onUnavailable);
  const firstGame = useRef(game);
  const [contextLost, setContextLost] = useState(false);
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');
  const [touch] = useState(coarsePointer);
  const [skyInfo, setSkyInfo] = useState(null);
  // The latest props, for the moment the world is built.
  const latest = useRef(null);

  useEffect(() => {
    selectRef.current = onSelectTile;
    deckRef.current = onDeckClick;
    unavailableRef.current = onUnavailable;
  }, [onSelectTile, onDeckClick, onUnavailable]);

  useEffect(() => {
    latest.current = { game, display, viewerId, followId, selectedTile, gateBonus, cameraMode, shadows, ownershipMap, path, drawDeck, holoLabels, run: active && visible && !contextLost };
  });

  // Build the world once per game; tear everything down on unmount.
  useEffect(() => {
    if (!webglAvailable()) {
      unavailableRef.current?.('This browser can’t draw WebGL, so the 3D table is off.');
      return undefined;
    }
    let built;
    try {
      built = createWorld(
        hostRef.current,
        firstGame.current,
        {
          onTileClick: (index) => selectRef.current?.(index),
          onDeckClick: (deck) => deckRef.current?.(deck),
          onError: () => unavailableRef.current?.('The 3D table hit a graphics error on this device.'),
          onSky: setSkyInfo,
        },
      );
    } catch (err) {
      console.error('[tourist-trap] 3D world failed to start', err);
      unavailableRef.current?.('The 3D table couldn’t start on this device.');
      return undefined;
    }
    worldRef.current = built;
    // Start from the latest props (Live Settings included).
    const now = latest.current;
    if (now) {
      built.update(now.game, { display: now.display, viewerId: now.viewerId, followId: now.followId, selected: now.selectedTile, gateBonus: now.gateBonus, path: now.path, drawDeck: now.drawDeck });
      built.setView({ camera: modeOf(now.cameraMode), shadows: now.shadows, ownershipMap: now.ownershipMap, holoLabels: now.holoLabels });
      built.setActive(now.run);
    }
    // Dev builds expose the table for the console and the screenshot test.
    if (import.meta.env.DEV) window.__touristTrapWorld = built;
    const canvas = built.renderer.domElement;
    const lost = (e) => {
      e.preventDefault();
      setContextLost(true);
    };
    const restored = () => setContextLost(false);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      built.dispose();
      worldRef.current = null;
      if (import.meta.env.DEV) delete window.__touristTrapWorld;
    };
  }, []);

  // Pause the render loop while the tab is in the background.
  useEffect(() => {
    const onVisibility = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    worldRef.current?.setActive(active && visible && !contextLost);
  }, [active, visible, contextLost]);

  useEffect(() => {
    worldRef.current?.update(game, { display, viewerId, followId, selected: selectedTile, gateBonus, path, drawDeck });
  }, [game, display, viewerId, followId, selectedTile, gateBonus, path, drawDeck]);

  useEffect(() => {
    worldRef.current?.setView({ camera: modeOf(cameraMode), shadows, ownershipMap, holoLabels });
  }, [cameraMode, shadows, ownershipMap, holoLabels]);

  // Patch 4B: the rotate / tilt pad (click to nudge, hold to keep turning).
  const holdRef = useRef(null);
  const stopHold = useCallback(() => {
    if (holdRef.current) clearInterval(holdRef.current);
    holdRef.current = null;
  }, []);
  const startHold = useCallback(
    (step) => {
      stopHold();
      worldRef.current?.nudge(step);
      const repeat = holdStep(step);
      holdRef.current = setInterval(() => worldRef.current?.nudge(repeat), 50);
    },
    [stopHold],
  );
  useEffect(() => stopHold, [stopHold]);

  // Patch 6: the 3D switch picked again while 3D shows resets the current view.
  const resetSeen = useRef(resetSignal);
  useEffect(() => {
    if (resetSignal === resetSeen.current) return;
    resetSeen.current = resetSignal;
    worldRef.current?.resetView();
  }, [resetSignal]);

  const mode = CAMERA_MODES.find((m) => m.id === modeOf(cameraMode)) ?? CAMERA_MODES[0];
  // Picking the camera already showing sends it back to its starting pose.
  const pickCamera = (id) => {
    if (id === mode.id) worldRef.current?.resetView();
    else onSetCamera(id);
  };
  const pad = mode.id === 'overview' ? VIEW_PAD : mode.id === 'globe' ? GLOBE_PAD : null;
  const canRoam = Boolean(viewerId) && game.status === 'playing';

  return (
    <div className="tt-board absolute inset-0 select-none bg-[#0B0D11]">
      {/* Shows until the world's canvas covers it. */}
      <p className="absolute inset-0 flex items-center justify-center text-sm text-[#94A3B8]">Building the 3D world…</p>
      <div ref={hostRef} className="absolute inset-0" />

      <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1.5">
        <div className="pointer-events-auto">
          <SegmentedControl label="Camera" options={CAMERA_MODES} value={mode.id} onChange={pickCamera} />
        </div>
        <span className="hidden rounded-md bg-[#0B0D11]/70 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#94A3B8] sm:block">
          {touch ? mode.touchHint : mode.hint}
        </span>
        {skyInfo && (
          <span
            className="rounded-md bg-[#0B0D11]/70 px-1.5 py-0.5 text-[11px] text-[#CBD5E1]"
            title={`${skyInfo.moonPhaseName} · ${Math.round(skyInfo.moonIllumination * 100)}% lit`}
            aria-live="polite"
          >
            <span aria-hidden="true">{STAGE_ICONS[skyInfo.stage] ?? '🕰'}</span> {skyInfo.stage}
            {skyInfo.stage === 'Deep Night' && <span className="text-[#94A3B8]"> · {skyInfo.moonPhaseName}</span>}
          </span>
        )}
      </div>

      <div className="absolute bottom-2 right-2 flex flex-col items-end gap-1">
        {pad && (
          <div
            role="group"
            aria-label={mode.id === 'globe' ? 'Turn, tilt, rise and zoom the globe view' : 'Rotate and tilt the view'}
            className="flex items-center gap-0.5 rounded-lg border border-[#2A303B] bg-[#181C22]/90 p-0.5 backdrop-blur"
          >
            {pad.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-label={b.label}
                title={b.label}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold(b.step);
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    worldRef.current?.nudge(b.step);
                  }
                }}
                className="h-7 w-7 rounded-md text-sm text-[#CBD5E1] hover:bg-[#1E2229] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70"
              >
                <span aria-hidden="true">{b.icon}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1">
          <SegmentedControl label="Shadows" prefix="Shadows" options={SHADOW_OPTIONS} value={shadows ? 'high' : 'off'} onChange={(id) => onSetShadows(id === 'high')} />
          <button
            type="button"
            onClick={() => worldRef.current?.resetView()}
            aria-label="Reset view"
            title="Reset view (or pick the camera again)"
            className="h-8 w-8 rounded-lg border border-[#2A303B] bg-[#181C22]/90 text-sm text-[#CBD5E1] backdrop-blur hover:border-[#5EEAD4]/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70"
          >
            ⟲
          </button>
        </div>
      </div>

      {onEmote && (
        <div role="group" aria-label="Tile emotes" className="absolute bottom-2 left-2 flex gap-1 rounded-xl border border-[#2A303B] bg-[#0B0D11]/80 p-1 backdrop-blur">
          {TILE_EMOTES.map((emoji) => {
            const label = EMOTE_LABELS[emoji] ? `${emoji} ${EMOTE_LABELS[emoji]}` : emoji;
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => onEmote(emoji)}
                title={`Send ${label} above your token`}
                aria-label={`Emote ${label}`}
                className="flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg px-1.5 text-base hover:bg-[#1E2229] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70"
              >
                <span aria-hidden="true">{emoji}</span>
                {EMOTE_LABELS[emoji] && <span className="hidden text-[11px] font-medium text-[#CBD5E1] md:inline">{EMOTE_LABELS[emoji]}</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* The joystick is for strolling in the ground views; in the overview it would only cover the board. */}
      {touch && canRoam && mode.id !== 'overview' && <RoamJoystick onMove={(x, y) => worldRef.current?.setJoystick(x, y)} />}

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D11]/85 p-6 text-center">
          <p className="max-w-xs text-sm text-[#CBD5E1]">The graphics card reset the 3D table. It comes back on its own in a moment, or switch to the 2D board.</p>
        </div>
      )}
    </div>
  );
}
