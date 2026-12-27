/* ============================================================================
   TOURIST TRAP — 360° INTERACTIVE 3D LANDMARK PREVIEW (Patch 7)
   Renders any inspected tile's 3D model (attraction, modern airport, or
   corner building) on a sculpted turntable inside TileInspector.jsx without
   disturbing the shared board's Hero Stages.
   Drag to spin 360° and tilt; scroll or tap +/- to zoom.
   NOTE: Never disposes shared kit/material singletons used by the live 3D table.
   ============================================================================ */

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { LANDMARK_BUILDERS } from '../../world/landmarks/landmarks.js';
import { buildSpecial } from '../../world/landmarks/specials.js';
import { animateFalls, createKit } from '../../world/landmarks/kit.js';
import { addPlinth, plinthOf } from '../../world/landmarks/plinths.js';
import { BIOME_TINTS, biomeOf } from '../../world/terrain/ground.js';
import { HORIZON_ANCHOR_IDS } from '../../world/terrain/wonderIds.js';
import { REAL_HEIGHT } from '../../world/scale.js';
import { webglAvailable } from '../../world/createWorld.js';

const HORIZON_REAL_METRES = {
  kilimanjaro: 5895,
  'mt-fuji': 3776,
  uluru: 348,
  'fitz-roy': 3405,
  'lake-louise': 3464,
  matterhorn: 4478,
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export default function LandmarkPreview3D({ game, tile }) {
  const hostRef = useRef(null);
  const ctrlRef = useRef(null);
  const [failed] = useState(() => !webglAvailable());

  const canPreview =
    tile &&
    (tile.kind === 'attraction' || tile.kind === 'airport' || tile.isCorner);

  useEffect(() => {
    if (!canPreview || failed || !hostRef.current) return undefined;

    const host = hostRef.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    } catch {
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 100);

    // Warm studio 3-point lighting so every sculptural detail pops clearly.
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x3b352c, 1.05));
    const key = new THREE.DirectionalLight(0xfff4df, 1.85);
    key.position.set(5, 8, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x93c5fd, 0.72);
    rim.position.set(-6, 4, -5);
    scene.add(rim);

    // Build the exact procedural landmark model inside a normalised turntable group.
    const stage = new THREE.Group();
    const model = new THREE.Group();
    const k = createKit(model, (tile.index + 1) * 37 + 13);
    const dummyAnchors = { runways: [], beacons: [], candles: [], lamps: [], uplights: [] };
    const ctx = {
      tile,
      layout: { index: tile.index, site: { unit: 1 } },
      board: game.board,
      anchors: dummyAnchors,
      k,
      toWorld: () => new THREE.Vector3(),
      scale: 1,
    };

    if (tile.kind === 'attraction') {
      const builder = LANDMARK_BUILDERS[tile.landmarkId];
      if (builder) builder(k, ctx);
    } else {
      buildSpecial(tile, k, ctx);
    }

    model.updateMatrixWorld(true);
    const box0 = new THREE.Box3().setFromObject(model);
    if (!box0.isEmpty()) {
      addPlinth(model, plinthOf(tile), { core: box0, all: box0 }, tile.biome);
      model.updateMatrixWorld(true);
    }

    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    if (box.isEmpty()) {
      size.set(1, 1, 1);
      center.set(0, 0.5, 0);
    } else {
      box.getSize(size);
      box.getCenter(center);
    }

    // Normalise model into a comfortable ~2.2-unit turntable diameter.
    const maxHoriz = Math.max(size.x, size.z, 0.4);
    const maxDim = Math.max(maxHoriz, size.y * 1.15, 0.4);
    const norm = 2.15 / maxDim;
    model.position.set(-center.x * norm, -box.min.y * norm, -center.z * norm);
    model.scale.setScalar(norm);
    stage.add(model);

    // Sculpted circular diorama turntable base tinted softly to the tile's biome.
    const biomeHex = BIOME_TINTS[biomeOf(tile, game.board)] || '#6c8c58';
    const discR = Math.max(1.25, (Math.hypot(size.x, size.z) * norm) * 0.54 + 0.2);
    const discGeo = new THREE.CylinderGeometry(discR, discR * 1.05, 0.14, 48);
    const discMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(biomeHex).multiplyScalar(0.88), roughness: 0.9, metalness: 0.05 });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.y = -0.075;
    stage.add(disc);

    const rimGeo = new THREE.TorusGeometry(discR * 1.01, 0.02, 10, 56);
    rimGeo.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4b36a, roughness: 0.35, metalness: 0.65 });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.y = -0.005;
    stage.add(rimMesh);

    scene.add(stage);

    const focusY = Math.max(0.18, (size.y * norm) * 0.42);
    const baseDist = Math.max(3.1, discR * 2.45 + size.y * norm * 0.45);
    const orbit = {
      yaw: 0.55,
      pitch: 0.42,
      dist: baseDist,
      targetYaw: 0.55,
      targetPitch: 0.42,
      targetDist: baseDist,
      dragging: false,
      lastDragAt: -10,
      px: 0,
      py: 0,
    };

    ctrlRef.current = {
      zoom(factor) {
        orbit.targetDist = clamp(orbit.targetDist * factor, baseDist * 0.48, baseDist * 1.85);
      },
      reset() {
        orbit.targetYaw = 0.55;
        orbit.targetPitch = 0.42;
        orbit.targetDist = baseDist;
      },
    };

    function onPointerDown(e) {
      canvas.setPointerCapture?.(e.pointerId);
      orbit.dragging = true;
      orbit.px = e.clientX;
      orbit.py = e.clientY;
      orbit.lastDragAt = performance.now() / 1000;
    }
    function onPointerMove(e) {
      if (!orbit.dragging) return;
      const dx = e.clientX - orbit.px;
      const dy = e.clientY - orbit.py;
      orbit.px = e.clientX;
      orbit.py = e.clientY;
      orbit.targetYaw -= dx * 0.011;
      orbit.targetPitch = clamp(orbit.targetPitch + dy * 0.0085, 0.16, 1.28);
      orbit.lastDragAt = performance.now() / 1000;
    }
    function onPointerUp(e) {
      if (orbit.dragging) {
        canvas.releasePointerCapture?.(e.pointerId);
        orbit.dragging = false;
        orbit.lastDragAt = performance.now() / 1000;
      }
    }
    function onWheel(e) {
      e.preventDefault();
      const kZoom = Math.exp(clamp(e.deltaY, -120, 120) * 0.0016);
      orbit.targetDist = clamp(orbit.targetDist * kZoom, baseDist * 0.48, baseDist * 1.85);
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    function resize() {
      const w = host.clientWidth || 320;
      const h = host.clientHeight || 190;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    let rafId = 0;
    let lastT = performance.now();
    let elapsed = 0;
    const dummyCycle = { lights: 0.25, night: 0.1 };

    function loop(now) {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      elapsed += dt;

      // Gentle auto-spin when not interacting.
      if (!orbit.dragging && now / 1000 - orbit.lastDragAt > 1.6) {
        orbit.targetYaw += dt * 0.34;
      }
      const ease = 1 - Math.exp(-10 * dt);
      orbit.yaw += (orbit.targetYaw - orbit.yaw) * ease;
      orbit.pitch += (orbit.targetPitch - orbit.pitch) * ease;
      orbit.dist += (orbit.targetDist - orbit.dist) * ease;

      const cp = Math.cos(orbit.pitch);
      camera.position.set(
        Math.sin(orbit.yaw) * cp * orbit.dist,
        focusY + Math.sin(orbit.pitch) * orbit.dist,
        Math.cos(orbit.yaw) * cp * orbit.dist,
      );
      camera.lookAt(0, focusY, 0);

      animateFalls(elapsed);
      for (const fn of k.updates) fn(elapsed, dummyCycle);
      renderer.render(scene, camera);
    }
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      // Dispose only preview-owned geometries and pedestal materials (never shared kit singletons!).
      const geos = new Set([discGeo, rimGeo]);
      model.traverse((o) => {
        if (o.isMesh && o.geometry && !o.userData.tree) geos.add(o.geometry);
      });
      geos.forEach((g) => g.dispose());
      discMat.dispose();
      rimMat.dispose();
      renderer.dispose();
      canvas.remove();
      ctrlRef.current = null;
    };
  }, [canPreview, failed, game.board, tile]);

  if (!canPreview || failed) return null;

  const isHorizon = tile.kind === 'attraction' && HORIZON_ANCHOR_IDS.has(tile.landmarkId);
  const realMetres = isHorizon ? HORIZON_REAL_METRES[tile.landmarkId] : REAL_HEIGHT[tile.landmarkId]?.m;

  return (
    <div className="relative mb-3 overflow-hidden rounded-xl border border-[#2A303B] bg-[radial-gradient(ellipse_at_top,_#1e293b_0%,_#0b0e14_75%)]">
      <div ref={hostRef} className="h-44 w-full cursor-grab active:cursor-grabbing sm:h-48" aria-label={`3D preview of ${tile.name}`} />
      <div className="pointer-events-none absolute left-2.5 top-2 flex items-center gap-1.5">
        <span className="rounded-full border border-[#5EEAD4]/30 bg-[#0B0D11]/75 px-2 py-0.5 text-[10px] font-medium text-[#5EEAD4] backdrop-blur-sm">
          360° 3D Preview · drag to spin
        </span>
        {realMetres && (
          <span className="rounded-full border border-white/15 bg-[#0B0D11]/75 px-2 py-0.5 font-mono text-[10px] text-[#E2E8F0] backdrop-blur-sm">
            {isHorizon ? `Horizon · ${realMetres.toLocaleString('en-US')} m` : `${realMetres.toLocaleString('en-US')} m`}
          </span>
        )}
      </div>
      <div className="absolute bottom-2 right-2 flex items-center gap-1">
        <button
          type="button"
          onClick={() => ctrlRef.current?.zoom(0.82)}
          className="flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-[#0B0D11]/80 text-xs text-[#E2E8F0] hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4]"
          title="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => ctrlRef.current?.zoom(1.22)}
          className="flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-[#0B0D11]/80 text-xs text-[#E2E8F0] hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4]"
          title="Zoom out"
        >
          −
        </button>
        <button
          type="button"
          onClick={() => ctrlRef.current?.reset()}
          className="flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-[#0B0D11]/80 text-xs text-[#E2E8F0] hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4]"
          title="Reset view"
        >
          ↺
        </button>
      </div>
    </div>
  );
}
