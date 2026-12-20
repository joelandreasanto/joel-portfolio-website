/* ============================================================================
   TOURIST TRAP — LA PAZ TELEFÉRICO
   An elevated cable suspended high across the sunken pit between opposite
   corners, with a lattice pylon and station canopy at each end and a gondola
   cabin shuttling to and fro. On the hexagon the line joins Teleférico North
   and South; the square board has no stations, so two lines cross over the
   pit on its diagonals (Teleférico Passes glide between opposite corners on
   any board). A traveler who rides is carried across inside the cabin.
   ============================================================================ */

import * as THREE from 'three';
import { bakeStatic } from './batching.js';
import { cable as cableMat, darkBrass, nightGlow, paint, steel } from './materials.js';

const PYLON_HEIGHT = 12.5;
const SAG = 2.2;
const HANGER = 1.35;
const LINE_COLORS = [0xc0392b, 0xf1c40f];

function pylon(height) {
  const g = new THREE.Group();
  const legMat = steel();
  const spread = 1.1;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, height, 6), legMat);
    leg.position.set(x * spread * 0.55, height / 2, z * spread * 0.55);
    leg.rotation.z = -x * 0.045;
    leg.rotation.x = z * 0.045;
    g.add(leg);
  }
  for (let y = 1.5; y < height; y += 1.6) {
    const w = spread * (1.12 - (y / height) * 0.5);
    for (const rot of [0, Math.PI / 2]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.05), legMat);
      brace.position.y = y;
      brace.rotation.y = rot;
      g.add(brace);
    }
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.5), darkBrass());
  head.position.y = height;
  g.add(head);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), nightGlow(0x331100, { peak: 3, color: 0xff3b2f }));
  lamp.position.y = height + 0.3;
  g.add(lamp);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}

function cabinMesh(colorHex) {
  const g = new THREE.Group();
  const body = paint(colorHex, 0.45, 0.2);
  const frame = darkBrass();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 1.0), frame);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 1.06), body);
  roof.position.y = 1.0;
  g.add(floor, roof);
  for (const [x, z] of [[-0.62, -0.47], [0.62, -0.47], [0.62, 0.47], [-0.62, 0.47]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.07), frame);
    post.position.set(x, 0.5, z);
    g.add(post);
  }
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.32, 1.02), body);
  skirt.position.y = 0.2;
  g.add(skirt);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.6, 0.96),
    new THREE.MeshStandardMaterial({ color: 0x9fc4dc, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }),
  );
  glass.position.y = 0.66;
  g.add(glass);
  const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.07, HANGER - 1.0, 0.07), frame);
  hanger.position.y = 1.0 + (HANGER - 1.0) / 2;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.18), frame);
  grip.position.y = HANGER;
  g.add(hanger, grip);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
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
    const ya = pylon(height);
    ya.position.copy(pa);
    ya.rotation.y = Math.atan2(pb.x - pa.x, pb.z - pa.z);
    const yb = pylon(height);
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

