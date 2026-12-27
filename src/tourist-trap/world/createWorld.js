/* ============================================================================
   TOURIST TRAP — THE 3D WORLD TABLE
   Owns the WebGL renderer, scene, cameras and render loop, and keeps the
   world in step with the engine state handed in by ui/world/Board3D.jsx.
   Plain Three.js, no React: the React side calls update()/setView() and
   listens through the callbacks.

   Modules:
     layout.js        board geometry in world units
     sky/             day/night cycle, sky dome, sun shadows, moon phases, stars
     board/           printed tiles, ownership pennants, VIP kiosks, highlights
     centerpiece/     sunken conversation pit, brass globe, deck pedestals
     teleferico.js    La Paz Teleférico cable, towers and gondola cabin
     terrain/         Patch 3: continuous outer terrain, continent horizons, natural wonders
     biomes/          the outer world's ground mesh, water ring, trees, towns, clouds
     landmarks/       47 procedural landmarks + airports, corner buildings and tile props
     nightLights.js   lanterns, runway lights, windows and candles after dusk
     tokens/          brass tokens and their hop / flight / gondola animations
     camera.js        Overview orbit, Globe view, 3rd-person and 1st-person views
     roam.js          within-tile free roam (WASD, click-to-move, joystick)
     emotes.js        floating tile emotes
     batching.js      bakes everything static into a few merged draws

   Performance (Phase 5): the sun's shadow map is redrawn every frame only
   while a token moves, otherwise a dozen times a second (the sun creeps);
   the pixel ratio steps down when frames run slow; nothing renders while
   the table is scrolled off screen, hidden behind the 2D board or in a
   background tab.

   Patch 2 (3D realism): ACES Filmic tone mapping with the exposure keyed to
   the eight-stage day; FogExp2 in the stage's colour; an image-based
   environment (sky/env.js) re-rendered through PMREM as the hours turn, so
   brass and the globe never go black at night; one key light gliding from
   sun to moon; soft PCF shadows (4096 px on desktops) in a tight frustum
   that follows the camera's focus; textures at the renderer's full
   anisotropy; the Ownership Map overlay.

   Patch 4A: the Owner Tile Glow shows in every camera mode (softer at street
   level), the path of a hand-walked roll glows (board/boardMesh.js), the
   deck to draw from glows on its pedestal and takes the click
   (onDeckClick), and street-view hologram labels float above nearby tiles
   (board/holoLabels.js). Landmarks, terrain and the camera are untouched.

   Patch 4B: one cohesive procedural world: the optional .glb pipeline is
   gone (no loaders, no manifest, no fetches). Landmarks are modelled per
   continent at true proportions and stand at one consistent showcase
   distance; the big natural icons sit in the continent horizons; night
   glow comes only from real light sources; the Overview camera needs no
   right click (nudge() feeds the on-screen rotate / tilt pad); Live
   Settings reach the world through setView().
   ============================================================================ */

import * as THREE from 'three';
import { createBiomeRing } from './biomes/biomeRing.js';
import { createBoard } from './board/boardMesh.js';
import { createHoloLabels } from './board/holoLabels.js';
import { createCameraRig } from './camera.js';
import { createCenterpiece } from './centerpiece/centerpiece.js';
import { createEmotes } from './emotes.js';
import { createLandmarks } from './landmarks/landmarks.js';
import { buildLayout } from './layout.js';
import { applyNightLights, disposeMaterials } from './materials.js';
import { createNightLights } from './nightLights.js';
import { createRoam } from './roam.js';
import { dayCycle } from './sky/dayCycle.js';
import { createEnvironment } from './sky/env.js';
import { createSky } from './sky/sky.js';
import { createTeleferico } from './teleferico.js';
import { createTerrain } from './terrain/ground.js';
import { createTokens } from './tokens/tokens.js';
import { flushTextureJobs, setTextureQuality, waterNormals, waterRipples } from './textures.js';

/** Shadow map refresh while nothing casting a shadow hops around. */
const SHADOW_IDLE_MS = 80;
/** Frame-time budget for the adaptive resolution (average over ADAPT_WINDOW_MS). */
const SLOW_FRAME_MS = 25;
const FAST_FRAME_MS = 17.5;
const ADAPT_WINDOW_MS = 2000;
const RATIO_STEP = 0.25;
/** The environment map is re-rendered this often while the clock runs (real time). */
const ENV_REFRESH_MS = 1500;
/**
 * Fog densities in dayCycle.js are tuned for a world this wide; Patch 3 measures it against the
 * horizon ring, so the far continent ranges fade softly into the sky on every board shape.
 */
const FOG_REFERENCE_RADIUS = 260;
const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));

const lastEmoteSeq = (g) => g.chat.reduce((max, m) => (m.kind === 'emote' && m.seq > max ? m.seq : max), 0);

/** True when this browser can draw WebGL 2 (or 1). */
export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * @param {HTMLElement} container
 * @param {object} game initial engine state
 * @param {{onTileClick?:(index:number)=>void, onDeckClick?:(deck:string)=>void, onError?:(error:Error)=>void, onSky?:(sky:{stage:string, moonPhaseName:string, moonIllumination:number})=>void}} callbacks
 */
export function createWorld(container, game, callbacks = {}) {
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !coarse || window.devicePixelRatio < 2, powerPreference: 'high-performance' });
  const maxRatio = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
  const minRatio = Math.min(1, maxRatio);
  let pixelRatio = maxRatio;
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  // three r187 removed PCFSoftShadowMap: PCF itself is soft now (blurred by shadow.radius in sky.js).
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  let shadowAt = -Infinity;
  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = 'none';
  canvas.setAttribute('aria-label', 'Tourist Trap 3D world table');
  canvas.setAttribute('role', 'img');
  container.appendChild(canvas);

  // Texture quality before anything is painted: full anisotropy, 512 px PBR sets (256 on touch devices).
  setTextureQuality({ anisotropy: renderer.capabilities.getMaxAnisotropy(), size: coarse ? 256 : 512 });

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x9fc7e8, 0.003);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1600);

  const layout = buildLayout(game.board);
  const fogScale = FOG_REFERENCE_RADIUS / layout.horizonRadius;
  const sky = createSky(scene, layout, { shadowMapSize: coarse ? 2048 : 4096 });
  // Patch 3: the terrain comes first: natural wonders, trees and towns all stand on its ground.
  const terrain = createTerrain(game.board, layout);
  const landmarks = createLandmarks(game.board, layout, { groundAt: terrain.groundAt, flatten: terrain.flatten, colorAt: terrain.colorAt });
  terrain.setSites(landmarks.sites);
  const ring = createBiomeRing(game.board, layout, landmarks.sites, terrain, {
    detail: coarse ? 0.55 : 1,
    stageClearZones: landmarks.stageClearZones,
    obstacleZones: landmarks.obstacleZones,
  });
  // Patch 3: a bold overview print and a finer 1024 px street print (512 on touch devices).
  const maxTextureSize = renderer.capabilities.maxTextureSize;
  const board = createBoard(game.board, layout, coarse ? { cell: 320, streetCell: 512, corner: 512, maxTextureSize } : { cell: 512, streetCell: 1024, corner: 1024, maxTextureSize });
  let textMode = 'overview';
  // Paint the street print while the browser is idle, so the first ground view never waits for it.
  const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1200));
  const cancelIdle = window.cancelIdleCallback ?? clearTimeout;
  const idleJob = idle(() => {
    if (!state.disposed) board.prepareStreetText();
  });
  const centerpiece = createCenterpiece(layout);
  const teleferico = createTeleferico(game.board, layout);
  const night = createNightLights(game.board, layout, landmarks);
  const holo = createHoloLabels(layout);
  scene.add(ring.group, board.group, centerpiece.group, teleferico.group, landmarks.group, night.group, holo.group);
  const tokens = createTokens(scene, layout, teleferico);
  const emotes = createEmotes(scene);
  const rig = createCameraRig(camera, canvas, layout);
  const roam = createRoam({ rig, tokens, layout });

  // Image-based lighting: a studio sky in the current stage's colours, refreshed as the hours turn.
  const env = createEnvironment(renderer);
  let envAt = -Infinity;
  let envClock = -Infinity;
  let skyStage = '';

  const state = {
    game,
    display: {},
    viewerId: null,
    followId: null,
    selected: null,
    gateBonus: 200,
    shadows: true,
    ownershipMap: false,
    mapFade: 0,
    path: [],
    drawDeck: null,
    active: false,
    disposed: false,
    clock: { value: game.world.clockMs, at: performance.now() },
    emoteSeq: lastEmoteSeq(game),
    /** Last settled tile index per player so Hero Stages swap only on actual landings. */
    settledPos: new Map(game.players.map((p) => [p.id, p.position])),
  };
  // If restoring a mid-game save where travelers already sit on attraction tiles, raise those instantly.
  for (const p of game.players) {
    if (p.bankrupt) continue;
    const t = game.board.tiles[p.position];
    if (t?.kind === 'attraction') landmarks.setActiveStage(t.side, p.position, { instant: true });
  }

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // Click: own tile → walk there; any other tile → inspect it.
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function onClick(e) {
    if (rig.wasDrag()) return;
    const rect = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const deck = state.drawDeck ? centerpiece.pickDeck(raycaster) : null;
    if (deck) {
      callbacks.onDeckClick?.(deck);
      return;
    }
    const index = board.pick(raycaster.ray);
    if (index === null) return;
    if (state.viewerId && roam.walkTo(state.viewerId, index, raycaster.ray)) return;
    callbacks.onTileClick?.(index);
  }
  canvas.addEventListener('click', onClick);

  let last = performance.now();
  let elapsed = 0;
  const water = waterRipples();
  const waterN = waterNormals();

  // Adaptive resolution: a step down when frames run slow, never back to a step that was too slow.
  const pace = { frames: 0, time: 0, ceiling: maxRatio, calmUntil: 0 };
  function adapt(dtMs, now) {
    if (dtMs <= 0 || dtMs > 250) return; // a stall (tab switch, GC) is not a trend
    pace.frames += 1;
    pace.time += dtMs;
    if (pace.time < ADAPT_WINDOW_MS) return;
    const avg = pace.time / pace.frames;
    pace.frames = 0;
    pace.time = 0;
    let next = pixelRatio;
    if (avg > SLOW_FRAME_MS && pixelRatio > minRatio) {
      next = Math.max(minRatio, pixelRatio - RATIO_STEP);
      pace.ceiling = next;
      pace.calmUntil = now + 8000;
    } else if (avg < FAST_FRAME_MS && pixelRatio < pace.ceiling && now > pace.calmUntil) {
      next = Math.min(pace.ceiling, pixelRatio + RATIO_STEP);
    }
    if (next !== pixelRatio) {
      pixelRatio = next;
      renderer.setPixelRatio(pixelRatio);
      resize();
    }
  }

  function frame(now) {
    try {
      adapt(now - last, now);
      drawFrame(now);
    } catch (err) {
      // A broken frame would throw again 60 times a second: stop and report once.
      console.error('[tourist-trap] 3D frame failed', err);
      setActive(false);
      callbacks.onError?.(err);
    }
  }

  function drawFrame(now) {
    const dtMs = Math.min(100, now - last);
    last = now;
    const dt = dtMs / 1000;
    elapsed += dt;
    const g = state.game;

    // The engine clock moves in 1–2 s ticks; glide between them.
    const playing = g.status === 'playing';
    const clockMs = state.clock.value + (playing ? Math.min(2500, now - state.clock.at) : 0);
    const cycle = dayCycle(clockMs, g.createdAt);

    sky.update(cycle, camera, elapsed, rig.shadowFocus(ring.bandOuter + 4));
    scene.fog.color.setRGB(cycle.fogColor[0], cycle.fogColor[1], cycle.fogColor[2], THREE.SRGBColorSpace);
    scene.fog.density = cycle.fogDensity * fogScale;
    renderer.toneMappingExposure = cycle.exposure;
    applyNightLights(cycle.lights);
    night.update(cycle, elapsed);
    // Reflections never drop to black: 0.6 at night (moonlit), 1 by day.
    scene.environmentIntensity = 0.6 + 0.4 * (1 - cycle.night);
    if (!scene.environment || (now - envAt > ENV_REFRESH_MS && clockMs !== envClock) || Math.abs(clockMs - envClock) > 5000) {
      envAt = now;
      envClock = clockMs;
      scene.environment = env.render(cycle);
    }
    if (cycle.stage !== skyStage) {
      skyStage = cycle.stage;
      callbacks.onSky?.({ stage: cycle.stage, moonPhaseName: cycle.moonPhaseName, moonIllumination: cycle.moonIllumination });
    }

    water.offset.x = elapsed * 0.012;
    water.offset.y = elapsed * 0.02;
    waterN.offset.x = elapsed * 0.018;
    waterN.offset.y = -elapsed * 0.011;

    roam.update(dt, state.viewerId);
    const followId = state.followId;
    tokens.update(dtMs, elapsed, 1 - rig.blend, { hideId: rig.firstPerson > 0.6 ? followId : null });
    const current = g.players[g.turn.current];
    board.update(g, {
      currentIndex: current && !current.bankrupt && playing ? tokens.indexOf(current.id) : null,
      selectedIndex: state.selected,
      gateBonus: state.gateBonus,
      time: elapsed,
      // Patch 4A: the Owner Tile Glow stays on at street level, a little softer.
      ownershipMap: state.mapFade * (1 - 0.35 * rig.blend),
      path: state.path,
    });
    state.mapFade = damp(state.mapFade, state.ownershipMap ? 1 : 0, 8, dt);
    centerpiece.update(dt, cycle.lights, elapsed);
    holo.update(dt, g, state.viewerId, camera, rig.blend);
    teleferico.update(elapsed, tokens);
    landmarks.update(elapsed, cycle, dt);
    ring.update(elapsed, camera);
    ring.setDaylight(1 - cycle.night);
    emotes.update(dt, (id) => tokens.positionOf(id));

    const fp = followId ? tokens.positionOf(followId) : null;
    const fi = followId ? tokens.indexOf(followId) : null;
    // Ground views look from the traveler's tile towards that tile's monument.
    rig.setFocus(fp, fi !== null && fi !== undefined ? landmarks.sites[fi].view : null);
    rig.update(dt);
    const wantText = rig.blend > 0.5 ? 'street' : 'overview';
    if (wantText !== textMode) {
      textMode = wantText;
      board.setTextMode(textMode);
    }
    if (renderer.shadowMap.enabled && (tokens.moving || landmarks.isAnimating() || now - shadowAt >= SHADOW_IDLE_MS)) {
      renderer.shadowMap.needsUpdate = true;
      shadowAt = now;
    }
    renderer.render(scene, camera);
  }

  // The loop runs only while the table is wanted (active) and actually on screen.
  let onScreen = true;
  let looping = false;
  function applyLoop() {
    const run = state.active && onScreen;
    if (run === looping) return;
    looping = run;
    last = performance.now();
    pace.frames = 0;
    pace.time = 0;
    renderer.setAnimationLoop(run ? frame : null);
  }
  const io =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((entries) => {
          onScreen = entries[entries.length - 1].isIntersecting;
          applyLoop();
        });
  io?.observe(container);

  function setActive(on) {
    if (on === state.active) return;
    state.active = on;
    roam.setEnabled(on);
    rig.setKeysEnabled(on);
    applyLoop();
  }

  return {
    layout,
    renderer,
    scene,
    camera,
    /** Dev tools: the built parts, for the render tests. */
    parts: { landmarks, terrain, ring, board, sky },
    /** Feeds the latest engine state and the animated display positions. */
    update(nextGame, { display, viewerId, followId, selected, gateBonus, path = [], drawDeck = null }) {
      if (nextGame.world.clockMs !== state.clock.value) state.clock = { value: nextGame.world.clockMs, at: performance.now() };
      state.game = nextGame;
      state.display = display;
      state.viewerId = viewerId;
      state.followId = followId;
      state.selected = selected;
      state.gateBonus = gateBonus;
      state.path = path;
      state.drawDeck = drawDeck;
      centerpiece.setDrawDeck(drawDeck);
      tokens.sync(nextGame, display);
      centerpiece.sync(nextGame);
      // Patch 7: Update a continent's Hero Stage only when a traveler actually lands on an attraction tile.
      for (const p of nextGame.players) {
        if (p.bankrupt) continue;
        const shownIdx = display?.[p.id]?.index ?? p.position;
        if (shownIdx !== p.position) continue;
        const prev = state.settledPos.get(p.id);
        if (prev !== p.position) {
          state.settledPos.set(p.id, p.position);
          const landedTile = nextGame.board.tiles[p.position];
          if (landedTile?.kind === 'attraction') {
            landmarks.setActiveStage(landedTile.side, p.position);
          }
        }
      }
      // Quick-chat emotes float up from the sender's token.
      const fresh = nextGame.chat.filter((m) => m.kind === 'emote' && m.seq > state.emoteSeq);
      if (fresh.length) {
        state.emoteSeq = fresh[fresh.length - 1].seq;
        fresh.forEach((m) => emotes.spawn(m.playerId, m.text));
      }
    },
    /**
     * @param {{camera?:'overview'|'third'|'first'|'street', shadows?:boolean, ownershipMap?:boolean, holoLabels?:boolean}} view
     */
    setView({ camera: mode, shadows, ownershipMap, holoLabels }) {
      if (mode) rig.setMode(mode);
      if (typeof holoLabels === 'boolean') holo.setEnabled(holoLabels);
      if (typeof ownershipMap === 'boolean') state.ownershipMap = ownershipMap;
      if (typeof shadows === 'boolean' && shadows !== state.shadows) {
        state.shadows = shadows;
        renderer.shadowMap.enabled = shadows;
        renderer.shadowMap.needsUpdate = true;
        sky.setShadows(shadows);
        scene.traverse((o) => {
          if (o.material) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach((m) => {
              m.needsUpdate = true;
            });
          }
        });
      }
    },
    setActive,
    /**
     * Renders frames right now with the loop stopped, optionally at a given
     * world-clock time (dev tools and the screenshot test use this; each
     * frame advances 100 ms so camera moves can settle).
     */
    snapshot({ clockMs, frames = 1 } = {}) {
      setActive(false);
      if (typeof clockMs === 'number') state.clock = { value: clockMs, at: performance.now() };
      flushTextureJobs();
      // Frames step 100 ms from now (not from the last frame drawn, which may be long ago).
      last = performance.now();
      if (typeof clockMs === 'number') state.clock.at = last;
      for (let i = 0; i < frames; i += 1) drawFrame(last + 100);
      return canvas;
    },
    /** Live render figures (dev tools and the performance test). */
    stats: () => ({ pixelRatio, maxRatio, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, looping, shadowMap: sky.key.shadow.mapSize.x, stage: skyStage }),
    /** Patch 4B: the on-screen rotate / tilt pad. */
    nudge: (step) => rig.nudge(step),
    setJoystick: (x, y) => roam.setJoystick(x, y),
    resetView: () => rig.resetView(),
    getMode: () => rig.mode,
    dispose() {
      state.disposed = true;
      cancelIdle(idleJob);
      setActive(false);
      io?.disconnect();
      ro.disconnect();
      canvas.removeEventListener('click', onClick);
      rig.dispose();
      roam.dispose();
      emotes.dispose();
      tokens.dispose();
      sky.dispose();
      board.dispose();
      holo.dispose();
      centerpiece.dispose();
      teleferico.dispose();
      landmarks.dispose();
      ring.dispose();
      night.dispose();
      env.dispose();
      disposeMaterials();
      renderer.dispose();
      canvas.remove();
    },
  };
}
