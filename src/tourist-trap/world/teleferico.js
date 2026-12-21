/* ============================================================================
   TOURIST TRAP — LA PAZ TELEFÉRICO
   An elevated cable suspended high across the sunken pit between opposite
   corners, with a lattice pylon and station canopy at each end and a gondola
   cabin shuttling to and fro. On the hexagon the line joins Teleférico North
   and South; the square board has no stations, so two lines cross over the
   pit on its diagonals (Teleférico Passes glide between opposite corners on
   any board). A traveler who rides is carried across inside the cabin.

   Patch 4B: sleek modern alpine towers (one tapered tubular mast, a
   streamlined crossarm with sheave trains) and rounded panoramic glass and
   metal cabins replace the lattice pylons and the boxy cabin.
   ============================================================================ */

import * as THREE from 'three';
import { bakeStatic } from './batching.js';
import { cable as cableMat, nightGlow, paint } from './materials.js';

const PYLON_HEIGHT = 12.5;
const SAG = 2.2;
const HANGER = 1.35;
const LINE_COLORS = [0xc0392b, 0xf1c40f];

/**
 * Patch 4B: a sleek modern cable-car tower: one tapered tubular steel mast on a concrete
 * foundation, a streamlined crossarm and a sheave train under each rope, a slim maintenance
 * ladder and a small aviation light on top (local +z runs along the line).
 */
function pylon(height, accentHex) {
  const g = new THREE.Group();
  const mastMat = paint(0xdfe3e8, 0.35, 0.55);
  const dark = paint(0x3a4048, 0.45, 0.6);
  const accent = paint(accentHex, 0.45, 0.2);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.3, 20), paint(0xb8b4aa, 0.9));
  foot.position.y = 0.15;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, height - 0.3, 24), mastMat);
  mast.position.y = 0.3 + (height - 0.3) / 2;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.164, 0.5, 24), accent);
  band.position.y = height - 0.9;
  // The crossarm: a rounded beam across the line, slightly swept.
  const armGeo = new THREE.CapsuleGeometry(0.11, 1.9, 4, 12);
  armGeo.rotateZ(Math.PI / 2);
  const arm = new THREE.Mesh(armGeo, mastMat);
  arm.position.y = height;
  g.add(foot, mast, band, arm);
  // A sheave train under each rope (the ropes run at x = ±0.16 … ±0.9 is the arm's reach).
  for (const x of [-0.16, 0.16]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.3), dark);
    beam.position.set(x * 1, height - 0.12, 0);
    g.add(beam);
    for (let i = 0; i < 4; i += 1) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14), dark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, height - 0.2, -0.45 + i * 0.3);
      g.add(wheel);
    }
  }
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.06, height - 0.6, 0.02), dark);
  ladder.position.set(0, 0.3 + (height - 0.6) / 2, -0.29);
  g.add(ladder);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), nightGlow(0x331100, { peak: 2.4, color: 0xff3b2f }));
  lamp.position.y = height + 0.18;
  g.add(lamp);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}

/**
 * Patch 4B: a rounded panoramic cabin: a glass capsule with a painted lower body and roof cap,
 * a brushed waist band, and a curved hanger arm up to the rope grip. The floor is at y = 0.
 */
function cabinMesh(colorHex) {
  const g = new THREE.Group();
  const body = paint(colorHex, 0.35, 0.25);
  const metal = paint(0xcfd5dc, 0.3, 0.7);
  const RX = 0.68;
  const RY = 0.52;
  const RZ = 0.55;
  const cy = RY;
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xa9cde3, transparent: true, opacity: 0.32, roughness: 0.04, metalness: 0.35, depthWrite: false, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), glassMat);
  shell.scale.set(RX, RY, RZ);
  shell.position.y = cy;
  // Lower body: the bottom of the capsule below the window line, painted in the line's colour.
  const lower = new THREE.Mesh(new THREE.SphereGeometry(1.012, 32, 10, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4), body);
  lower.scale.set(RX, RY, RZ);
  lower.position.y = cy;
  // Roof cap.
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.012, 32, 8, 0, Math.PI * 2, 0, Math.PI * 0.2), body);
  cap.scale.set(RX, RY, RZ);
  cap.position.y = cy;
  const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.022, 6, 48), metal);
  band.rotation.x = Math.PI / 2;
  band.scale.set(RX * 0.96, RZ * 0.96, 1);
  band.position.y = cy - RY * Math.cos(Math.PI * 0.6) * -1 * 0.98;
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.04, 32), metal);
  floor.scale.set(RX * 0.62, 1, RZ * 0.62);
  floor.position.y = 0.04;
  g.add(shell, lower, cap, band, floor);
  // The hanger: a swept arm from the roof up and over to the grip.
  const arm = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, cy + RY * 0.98, 0),
    new THREE.Vector3(0, cy + RY + 0.18, -0.08),
    new THREE.Vector3(0, HANGER - 0.12, -0.04),
    new THREE.Vector3(0, HANGER, 0),
  ]);
  const hanger = new THREE.Mesh(new THREE.TubeGeometry(arm, 16, 0.035, 8, false), metal);
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 4, 10), metal);
  grip.rotation.x = Math.PI / 2;
  grip.position.y = HANGER;
  g.add(hanger, grip);
  g.traverse((o) => {
    if (o.isMesh && o !== shell) o.castShadow = true;
  });
  return g;
}

/** Opposite corner pairs that get a cable. */
function linesFor(board) {
  if (board.stations) return [[board.stations.north, board.stations.south]];
  const n = board.size;
  const step = board.tilesPerSide;
  return [
    [0, n / 2],
    [step, step + n / 2],
  ];
}

export function createTeleferico(board, layout) {
  const group = new THREE.Group();
  group.name = 'teleferico';
  const lines = linesFor(board).map(([a, b], i) => {
    const ta = layout.tiles[a];
    const tb = layout.tiles[b];
    // Pylons stand just outside the board edge behind each corner.
    const pa = new THREE.Vector3(ta.outerEdgeMid.x + ta.outward.x * 1.4, 0, ta.outerEdgeMid.z + ta.outward.z * 1.4);
    const pb = new THREE.Vector3(tb.outerEdgeMid.x + tb.outward.x * 1.4, 0, tb.outerEdgeMid.z + tb.outward.z * 1.4);
    const height = PYLON_HEIGHT + i * 1.6; // crossing lines pass at different heights
    const accent = LINE_COLORS[i % LINE_COLORS.length];
    const ya = pylon(height, accent);
    ya.position.copy(pa);
    ya.rotation.y = Math.atan2(pb.x - pa.x, pb.z - pa.z);
    const yb = pylon(height, accent);
    yb.position.copy(pb);
    yb.rotation.y = ya.rotation.y;
    group.add(ya, yb);

    const start = new THREE.Vector3(pa.x, height, pa.z);
    const end = new THREE.Vector3(pb.x, height, pb.z);
    const point = (t, target = new THREE.Vector3()) => {
      target.lerpVectors(start, end, t);
      target.y -= Math.sin(Math.PI * t) * SAG;
      return target;
    };
    const pts = Array.from({ length: 64 }, (_, k) => point(k / 63));
    for (const dz of [-0.16, 0.16]) {
      const side = new THREE.Vector3(-(end.z - start.z), 0, end.x - start.x).normalize().multiplyScalar(dz);
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone().add(side)));
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.03, 5, false), cableMat());
      group.add(wire);
    }
    const cabin = cabinMesh(LINE_COLORS[i % LINE_COLORS.length]);
    group.add(cabin);
    return { a, b, start, end, point, cabin, phase: i * 0.37 };
  });

  // Pylons and cables are static: bake them, keep the cabins live.
  const baked = bakeStatic(group, [...group.children], new Set(lines.map((l) => l.cabin)));

  const tmp = new THREE.Vector3();

  function lineFor(from, to) {
    for (const line of lines) {
      if (line.a === from && line.b === to) return { line, forward: true };
      if (line.a === to && line.b === from) return { line, forward: false };
    }
    return null;
  }

  function placeCabin(line, t) {
    line.point(t, tmp);
    line.cabin.position.set(tmp.x, tmp.y - HANGER, tmp.z);
    line.cabin.rotation.y = Math.atan2(line.end.x - line.start.x, line.end.z - line.start.z);
    line.cabin.rotation.z = Math.cos(Math.PI * t) * 0.05;
  }

  return {
    group,
    /** Point on the cabin floor at ride progress t (0 → 1), or null when no cable joins the tiles. */
    cabinPoint(from, to, t) {
      const hit = lineFor(from, to);
      if (!hit) return null;
      const s = hit.forward ? t : 1 - t;
      const p = hit.line.point(s, new THREE.Vector3());
      p.y -= HANGER - 0.04;
      return p;
    },
    hasLine: (from, to) => Boolean(lineFor(from, to)),
    update(time, tokens) {
      const riding = new Map();
      for (const t of tokens.tokens.values()) {
        const a = t.anim;
        if (a && a.kind === 'gondola') {
          const hit = lineFor(a.fromIndex, a.toIndex);
          if (hit) {
            const k = Math.min(1, a.elapsed / a.dur);
            const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
            riding.set(hit.line, hit.forward ? e : 1 - e);
          }
        }
      }
      for (const line of lines) {
        if (riding.has(line)) {
          placeCabin(line, riding.get(line));
          continue;
        }
        // Ambient shuttle: 40 s round trip with a pause at each station.
        const p = ((time / 40 + line.phase) % 1) * 2;
        const leg = p < 1 ? p : 2 - p;
        const s = Math.min(1, Math.max(0, (leg - 0.08) / 0.84));
        placeCabin(line, s * s * (3 - 2 * s));
      }
    },
    dispose() {
      baked.materials.forEach((m) => m.dispose());
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
    },
  };
}

