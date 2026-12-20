/* ============================================================================
   TOURIST TRAP — SUNKEN GARDEN PARK (centerpiece, Section 7 + Patch 2)
   The pit sits four warm stone terraces below the board (Phase 4 had two),
   so sightlines across the table stay open, and has grown into a small
   formal garden:
     • a compass-rose mosaic round a slowly rotating antique atlas globe on a
       sculpted plinth (stepped base, fluted drum, brass collar, claw legs),
     • stone paths radiating to every side and corner of the pit,
     • curved clipped-boxwood hedges between the paths (Patch 3: solid,
       closed-ended and flush on the lawn), flower beds and benches facing
       the globe,
     • lit bollards along the paths and lanterns at the foot of the steps,
     • cypress and olive clusters in the pit's corners, on the garden floor
       strictly inside the pit wall (Patch 3),
     • the Boarding Pass and Travel Diary decks on turned stone pedestals
       (Patch 4A: the deck to draw from glows and takes the click)
       (each stack is as tall as the cards left to draw).
   ============================================================================ */

import * as THREE from 'three';
import { PALETTE } from '../../config/theme.js';
import { GLYPHS } from '../../ui/board/glyphPaths.js';
import { bakeStatic } from '../batching.js';
import { buildPropInstances } from '../biomes/props.js';
import { PIT_FLOOR_Y, PIT_STEPS, PIT_STEP_DROP, PIT_STEP_WIDTH, TILE_TOP } from '../layout.js';
import { brass, darkBrass, foliage, gold, nightGlow, paint, parkStone, wood } from '../materials.js';
import { groundDetail, makeCanvas, maxAnisotropy } from '../textures.js';
import { paintAtlas } from './atlasMap.js';

const PLINTH_TOP = TILE_TOP - 0.12;
/** Top of terrace i (1 = the top step under the board's inner lip). */
const STEP_Y = (i) => PLINTH_TOP - i * PIT_STEP_DROP;
export const FLOOR_Y = PIT_FLOOR_Y;
const CARD_THICKNESS = 0.014;

const scaled = (poly, k) => poly.map((p) => new THREE.Vector2(p.x * k, -p.z * k));

function ringGeometry(poly, kOuter, kInner, bottom, top) {
  const shape = new THREE.Shape(scaled(poly, kOuter));
  shape.holes.push(new THREE.Path(scaled(poly, kInner).reverse()));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bottom, 0);
  return geo;
}

function paintMosaic() {
  const S = 1024;
  const canvas = makeCanvas(S);
  const ctx = canvas.getContext('2d');
  // Tesserae: small jittered squares in warm stone tones.
  const tones = ['#d9c7a4', '#cdb892', '#e3d4b4', '#c7ae86'];
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let y = 0; y < S; y += 16) {
    for (let x = 0; x < S; x += 16) {
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
      ctx.fillRect(x + 1, y + 1, 14, 14);
    }
  }
  const c = S / 2;
  const ring = (r, w, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  ring(470, 22, '#2f5d62');
  ring(440, 8, '#a8553a');
  ring(250, 10, '#a8553a');
  // Compass rose points.
  ctx.save();
  ctx.translate(c, c);
  for (let i = 0; i < 16; i += 1) {
    const r = i % 4 === 0 ? 420 : i % 2 === 0 ? 300 : 190;
    ctx.save();
    ctx.rotate((i / 16) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(i % 4 === 0 ? 46 : 30, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = i % 4 === 0 ? '#2f5d62' : i % 2 === 0 ? '#a8553a' : '#7d8a5a';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(i % 4 === 0 ? -46 : -30, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = i % 4 === 0 ? '#3f7a80' : i % 2 === 0 ? '#c46f50' : '#97a46f';
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#e8d9b8';
  ctx.beginPath();
  ctx.arc(0, 0, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5d62';
  ctx.font = '700 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [['N', 0, -380], ['E', 380, 0], ['S', 0, 380], ['W', -380, 0]].forEach(([t, x, y]) => ctx.fillText(t, x, y));
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy();
  return tex;
}

function paintDeckFace(deck) {
  const canvas = makeCanvas(256, 360);
  const ctx = canvas.getContext('2d');
  const teal = deck === 'boardingPass';
  const accent = teal ? PALETTE.boardingPass : PALETTE.travelDiary;
  ctx.fillStyle = teal ? '#0f3b38' : '#4a3410';
  ctx.fillRect(0, 0, 256, 360);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 332);
  ctx.save();
  ctx.translate(128 - 60, 110 - 60);
  ctx.scale(5, 5);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const d of GLYPHS[teal ? 'ticket' : 'postcard']) ctx.stroke(new Path2D(d));
  ctx.restore();
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.font = '800 30px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(teal ? 'BOARDING' : 'TRAVEL', 128, 240);
  ctx.fillText(teal ? 'PASS' : 'DIARY', 128, 278);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Lathe profile → a turned stone or brass piece (points: [radius, height]). */
function turned(points, material, segments = 32) {
  const geo = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  return new THREE.Mesh(geo, material);
}

/** The antique atlas globe on a sculpted plinth: stepped base, fluted drum, brass collar and claw legs. */
function globe() {
  const g = new THREE.Group();
  const B = brass();
  const plinthStone = parkStone([214, 196, 168]);
  // Stepped octagonal base.
  for (const [r, h, y] of [[2.35, 0.22, 0], [2.0, 0.2, 0.22], [1.7, 0.16, 0.42]]) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.06, h, 8), plinthStone);
    step.position.y = y + h / 2;
    step.rotation.y = Math.PI / 8;
    g.add(step);
  }
  // Turned drum with a moulded foot and cap.
  const drum = turned(
    [[0, 0], [1.45, 0], [1.45, 0.08], [1.3, 0.14], [1.24, 0.22], [1.12, 0.3], [1.08, 1.05], [1.16, 1.12], [1.3, 1.16], [1.36, 1.24], [1.3, 1.3], [0, 1.3]],
    plinthStone,
    40,
  );
  drum.position.y = 0.58;
  g.add(drum);
  // Flutes: slim vertical recesses read as darker strips round the drum.
  const fluteMat = parkStone([168, 150, 124]);
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const flute = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.66, 0.05), fluteMat);
    flute.position.set(Math.cos(a) * 1.09, 0.58 + 0.66, Math.sin(a) * 1.09);
    flute.rotation.y = -a + Math.PI / 2;
    g.add(flute);
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.07, 8, 48), B);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.58 + 1.12;
  g.add(collar);
  const top = 0.58 + 1.3;
  // Three curved claw legs up to the horizon ring.
  const R = 3.1;
  const legH = 1.25;
  const centerY = top + legH + R;
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(Math.cos(a) * 0.7, top, Math.sin(a) * 0.7),
      new THREE.Vector3(Math.cos(a) * 1.4, top + 0.5, Math.sin(a) * 1.4),
      new THREE.Vector3(Math.cos(a) * 2.2, centerY - 1.4, Math.sin(a) * 2.2),
      new THREE.Vector3(Math.cos(a) * (R + 0.35), centerY, Math.sin(a) * (R + 0.35)),
    );
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.08, 8), B));
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), gold());
    claw.position.set(Math.cos(a) * 0.7, top + 0.05, Math.sin(a) * 0.7);
    g.add(claw);
  }
  const horizon = new THREE.Mesh(new THREE.RingGeometry(R + 0.12, R + 0.6, 72), darkBrass());
  horizon.rotation.x = -Math.PI / 2;
  horizon.position.y = centerY;
  const horizonEdge = new THREE.Mesh(new THREE.TorusGeometry(R + 0.6, 0.06, 6, 72), B);
  horizonEdge.rotation.x = Math.PI / 2;
  horizonEdge.position.y = centerY;
  g.add(horizon, horizonEdge);

  const tilt = new THREE.Group();
  tilt.position.y = centerY;
  tilt.rotation.z = THREE.MathUtils.degToRad(23.4);
  const meridian = new THREE.Mesh(new THREE.TorusGeometry(R + 0.22, 0.09, 8, 96), B);
  tilt.add(meridian);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2 * R + 0.9, 8), B);
  tilt.add(axle);
  const mapTex = new THREE.CanvasTexture(paintAtlas(2048));
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = maxAnisotropy();
  // Lacquered paper: a clear-coat sheen that picks up the environment at every hour.
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(R, 96, 48),
    new THREE.MeshPhysicalMaterial({ map: mapTex, roughness: 0.5, metalness: 0.04, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 1.1 }),
  );
  tilt.add(sphere);
  g.add(tilt);
  const support = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, legH + 0.1, 10), B);
  support.position.y = top + (legH + 0.1) / 2;
  g.add(support);
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  g.userData.sphere = sphere;
  g.userData.mapTex = mapTex;
  return g;
}

/** A garden bench facing +z: stone feet, timber slats, a low back. */
function bench() {
  const g = new THREE.Group();
  const feet = parkStone([190, 172, 146]);
  const slat = wood(0x8a5a34);
  for (const x of [-0.55, 0.55]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.42), feet);
    foot.position.set(x, 0.16, 0);
    g.add(foot);
  }
  for (let i = 0; i < 3; i += 1) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.12), slat);
    s.position.set(0, 0.35, -0.14 + i * 0.14);
    g.add(s);
  }
  for (let i = 0; i < 2; i += 1) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.04), slat);
    s.position.set(0, 0.5 + i * 0.14, -0.24);
    s.rotation.x = -0.18;
    g.add(s);
  }
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}

/** A lit bollard: a stone post with a glowing lamp head. */
function bollard(glow) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.55, 8), darkBrass());
  post.position.y = 0.275;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8), glow);
  head.position.y = 0.6;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 8), darkBrass());
  cap.position.y = 0.71;
  g.add(post, head, cap);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}

function lantern() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 6), darkBrass());
  post.position.y = 0.65;
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.28), nightGlow(0x3a2a14, { peak: 2.6, color: 0xffb35a }));
  cage.position.y = 1.45;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 4), darkBrass());
  cap.position.y = 1.72;
  cap.rotation.y = Math.PI / 4;
  g.add(post, cage, cap);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}

/** Clipped hedge height and thickness (world units). */
const HEDGE_H = 0.62;
const HEDGE_W = 0.62;
/**
 * A curved boxwood hedge (Patch 3): a solid extruded annular sector between
 * two sphere angles (atan2(x, z)), with clipped, slightly rounded edges and
 * closed ends. Its base rests flush on y = 0 (the caller lifts it to the floor).
 */
function hedgeArc(radius, a0, a1, material) {
  const segs = Math.max(8, Math.round(Math.abs(a1 - a0) * radius * 3));
  const ro = radius + HEDGE_W / 2;
  const ri = radius - HEDGE_W / 2;
  // Shape space (x, y) becomes world (x, −z) after the rotation below.
  const pt = (a, r) => new THREE.Vector2(Math.sin(a) * r, -Math.cos(a) * r);
  const pts = [];
  for (let i = 0; i <= segs; i += 1) pts.push(pt(a0 + ((a1 - a0) * i) / segs, ro));
  for (let i = segs; i >= 0; i -= 1) pts.push(pt(a0 + ((a1 - a0) * i) / segs, ri));
  const bevel = 0.07;
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: HEDGE_H - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A feathered flower-bed: a dark soil ellipse dotted with blooms (instanced). */
const BLOOMS = [0xd9475a, 0xf2c14e, 0xf6f1e8, 0xb86fc6, 0xee8c3a, 0xe56b8f];
function scatterFlowers(beds, rand) {
  const flowers = [];
  for (const bed of beds) {
    const n = Math.round(bed.rx * bed.rz * 26);
    for (let i = 0; i < n; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand());
      const lx = Math.cos(a) * r * bed.rx * 0.92;
      const lz = Math.sin(a) * r * bed.rz * 0.92;
      const c = Math.cos(bed.yaw);
      const s = Math.sin(bed.yaw);
      flowers.push({ x: bed.x + lx * c + lz * s, z: bed.z - lx * s + lz * c, color: BLOOMS[Math.floor(rand() * BLOOMS.length)], s: 0.7 + rand() * 0.6 });
    }
  }
  const geo = new THREE.IcosahedronGeometry(0.07, 0);
  geo.translate(0, 0.12, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, flowers.length));
  const m = new THREE.Matrix4();
  const col = new THREE.Color();
  flowers.forEach((f, i) => {
    m.makeScale(f.s, f.s, f.s).setPosition(f.x, 0, f.z);
    inst.setMatrixAt(i, m);
    inst.setColorAt(i, col.set(f.color));
  });
  inst.count = flowers.length;
  inst.castShadow = false;
  inst.receiveShadow = true;
  return inst;
}

/**
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 */
/**
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 */
export function createCenterpiece(layout) {
  const group = new THREE.Group();
  group.name = 'pit';
  const a0 = layout.innerApothem;
  const W = PIT_STEP_WIDTH;
  const n = layout.sides;
  const kAt = (i) => (a0 - i * W) / a0;
  let seed = 11;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  // Terraces: four warm stone steps down to the garden floor; the treads alternate two stone tints.
  const stepMats = [parkStone([214, 192, 160]), parkStone([196, 172, 140])];
  for (let i = 1; i <= PIT_STEPS; i += 1) {
    const top = STEP_Y(i);
    const step = new THREE.Mesh(ringGeometry(layout.inner, i === 1 ? 0.999 : kAt(i - 1), kAt(i), FLOOR_Y - 0.05, top), stepMats[i % 2]);
    step.receiveShadow = true;
    step.castShadow = i === 1;
    group.add(step);
    // A darker nosing along each tread edge.
    const nose = new THREE.Mesh(ringGeometry(layout.inner, kAt(i) + 0.012, kAt(i), top - 0.06, top + 0.012), parkStone([150, 132, 108]));
    nose.receiveShadow = true;
    group.add(nose);
  }

  // Garden floor: lawn, a compass-rose mosaic round the globe, radiating stone paths.
  const kFloor = kAt(PIT_STEPS);
  const floorApothem = a0 * kFloor;
  const lawnShape = new THREE.Shape(scaled(layout.inner, kFloor));
  const lawnGeo = new THREE.ShapeGeometry(lawnShape);
  lawnGeo.rotateX(-Math.PI / 2);
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x5d7d3a, map: groundDetail(), roughness: 1 });
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.position.y = FLOOR_Y;
  lawn.receiveShadow = true;
  group.add(lawn);

  const mosaicR = Math.min(4.8, floorApothem * 0.34);
  const floorMat = new THREE.MeshStandardMaterial({ map: paintMosaic(), roughness: 0.85 });
  const mosaicGeo = new THREE.CircleGeometry(mosaicR, 64);
  mosaicGeo.rotateX(-Math.PI / 2);
  const mosaic = new THREE.Mesh(mosaicGeo, floorMat);
  mosaic.position.y = FLOOR_Y + 0.02;
  mosaic.receiveShadow = true;
  const kerb = new THREE.Mesh(new THREE.TorusGeometry(mosaicR, 0.09, 6, 64), parkStone([170, 150, 122]));
  kerb.rotation.x = Math.PI / 2;
  kerb.position.y = FLOOR_Y + 0.03;
  group.add(mosaic, kerb);

  const pathCount = n * 2;
  const pathMat = parkStone([206, 186, 156]);
  const pathAngles = [];
  for (let i = 0; i < pathCount; i += 1) {
    // Paths run to the middle of each side and to each corner of the pit.
    const a = (i / pathCount) * Math.PI * 2 + Math.atan2(layout.inner[0].x, layout.inner[0].z);
    pathAngles.push(a);
    const reach = (i % 2 === 0 ? floorApothem / Math.cos(Math.PI / n) : floorApothem) - 0.2;
    const len = reach - mosaicR;
    const path = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, len), pathMat);
    path.position.set(Math.sin(a) * (mosaicR + len / 2), FLOOR_Y + 0.02, Math.cos(a) * (mosaicR + len / 2));
    path.rotation.y = a;
    path.receiveShadow = true;
    group.add(path);
  }

  // Curved boxwood hedges between the paths, flower beds in front of them, benches facing the globe.
  const hedgeMat = foliage(0x2f5a2a);
  const soilMat = paint(0x4a3626, 1);
  const hedgeR = mosaicR + (floorApothem - mosaicR) * 0.58;
  const beds = [];
  const gap = 0.75 / hedgeR;
  for (let i = 0; i < pathCount; i += 1) {
    const a0p = pathAngles[i];
    const a1p = pathAngles[(i + 1) % pathCount] + (i + 1 === pathCount ? Math.PI * 2 : 0);
    const hedge = hedgeArc(hedgeR, a0p + gap, a1p - gap, hedgeMat);
    // Flush on the lawn: no floating, no hollow ends.
    hedge.position.y = FLOOR_Y + 0.005;
    group.add(hedge);
    const mid = (a0p + a1p) / 2;
    const bedR = mosaicR + (hedgeR - mosaicR) * 0.5;
    const bed = { x: Math.sin(mid) * bedR, z: Math.cos(mid) * bedR, rx: Math.min(1.5, bedR * (a1p - a0p) * 0.32), rz: 0.55, yaw: mid };
    beds.push(bed);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), soilMat);
    soil.scale.set(bed.rx, 1, bed.rz);
    soil.rotation.y = mid;
    soil.position.set(bed.x, FLOOR_Y + 0.025, bed.z);
    soil.receiveShadow = true;
    group.add(soil);
    // Benches on alternate segments, just inside the hedge, facing the globe.
    if (i % 2 === 1) {
      const b = bench();
      const r = hedgeR - 0.75;
      b.position.set(Math.sin(mid) * r, FLOOR_Y, Math.cos(mid) * r);
      b.rotation.y = mid + Math.PI;
      group.add(b);
    }
  }
  const flowers = scatterFlowers(beds, rand);
  flowers.position.y = FLOOR_Y;
  group.add(flowers);

  // Bollards line every path; lanterns stand at the foot of the steps at each pit corner.
  const glow = nightGlow(0x3a2a14, { peak: 2.4, color: 0xffc06a });
  for (const a of pathAngles) {
    for (const t of [0.25, 0.72]) {
      const r = mosaicR + (floorApothem - mosaicR) * t;
      for (const side of [-1, 1]) {
        const b = bollard(glow);
        b.position.set(Math.sin(a) * r + Math.cos(a) * 0.7 * side, FLOOR_Y, Math.cos(a) * r - Math.sin(a) * 0.7 * side);
        group.add(b);
      }
    }
  }
  for (let side = 0; side < n; side += 1) {
    const v = layout.inner[side];
    const l = lantern();
    l.position.set(v.x * kFloor * 0.93, FLOOR_Y, v.z * kFloor * 0.93);
    group.add(l);
  }

  // Cypress and olive clusters in the pit's corners (Patch 3: down on the garden floor, strictly
  // inside the pit wall, either side of the corner path and clear of its lantern), instanced.
  const rimPlacements = [];
  const floorPoly = layout.inner.map((p) => ({ x: p.x * kFloor, z: p.z * kFloor }));
  const insideFloor = (x, z, margin) => {
    for (let i = 0; i < floorPoly.length; i += 1) {
      const a = floorPoly[i];
      const b = floorPoly[(i + 1) % floorPoly.length];
      // Distance to the edge's line, positive inside (the polygon winds round the origin).
      const ex = b.x - a.x;
      const ez = b.z - a.z;
      const len = Math.hypot(ex, ez) || 1;
      const side = (ex * (0 - a.z) - ez * (0 - a.x)) / len;
      const d = (ex * (z - a.z) - ez * (x - a.x)) / len;
      if (Math.sign(d) !== Math.sign(side) || Math.abs(d) < margin) return false;
    }
    return true;
  };
  for (let side = 0; side < n; side += 1) {
    const v = layout.inner[side];
    const tl = Math.hypot(v.x, v.z) || 1;
    const tx = -v.z / tl;
    const tz = v.x / tl;
    for (const [type, k, off, s] of [
      ['cypress', 0.82, 1.5, 0.34],
      ['cypress', 0.82, -1.5, 0.32],
      ['olive', 0.74, 2.3, 0.3],
      ['olive', 0.74, -2.3, 0.28],
      ['cypress', 0.68, 3.1, 0.28],
      ['cypress', 0.68, -3.1, 0.3],
    ]) {
      const x = v.x * kFloor * k + tx * off;
      const z = v.z * kFloor * k + tz * off;
      // Crown radius at this scale plus a hand's width from the wall.
      const crown = type === 'olive' ? 1.6 * s + 0.25 : 0.6 * s + 0.25;
      if (insideFloor(x, z, crown)) rimPlacements.push({ type, x, y: FLOOR_Y - 0.02, z, s, ry: rand() * Math.PI * 2 });
    }
  }
  const rimTrees = buildPropInstances(rimPlacements);
  group.add(rimTrees.group);

  const globeGroup = globe();
  globeGroup.position.y = FLOOR_Y + 0.02;
  group.add(globeGroup);

  // Deck pedestals on two of the paths, either side of the globe.
  const decks = {};
  const deckFaces = [];
  const pedR = mosaicR + 1.6;
  for (const [deck, sign] of [['boardingPass', -1], ['travelDiary', 1]]) {
    const ped = new THREE.Group();
    const column = turned(
      [[0, 0], [0.78, 0], [0.78, 0.1], [0.62, 0.18], [0.5, 0.3], [0.46, 1.0], [0.56, 1.08], [0.7, 1.14], [0, 1.14]],
      parkStone([214, 196, 168]),
      24,
    );
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.8), parkStone([222, 206, 180]));
    top.position.y = 1.2;
    ped.add(column, top);
    const face = paintDeckFace(deck);
    deckFaces.push(face);
    const sideMat = paint(deck === 'boardingPass' ? 0xe8f6f3 : 0xf6eedd, 0.7);
    const faceMat = new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 });
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1, 1.32), [sideMat, sideMat, faceMat, sideMat, sideMat, sideMat]);
    stack.position.y = 1.26;
    ped.add(stack);
    ped.position.set(sign * pedR, FLOOR_Y + 0.02, 0);
    ped.rotation.y = sign * 0.25;
    ped.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    group.add(ped);
    decks[deck] = stack;
  }

  // Terraces, paths, hedges, benches, bollards and the globe's stand never move: bake them.
  const baked = bakeStatic(group, [...group.children], new Set([globeGroup.userData.sphere, flowers, rimTrees.group, ...Object.values(decks)]));

  const warm = [];
  for (let i = 0; i < 2; i += 1) {
    const light = new THREE.PointLight(0xffb060, 0, 30, 1.6);
    light.position.set(i ? 5 : -5, FLOOR_Y + 3, i ? -4 : 4);
    group.add(light);
    warm.push(light);
  }

  // Patch 4A: the deck a traveler must draw from glows on its pedestal (a halo ring and a soft
  // column of light) and takes the click; pedestals and stacks are the pick targets.
  const glows = {};
  const pickTargets = [];
  for (const [deck, sign] of [['boardingPass', -1], ['travelDiary', 1]]) {
    const color = deck === 'boardingPass' ? 0x5eead4 : 0xe8b75a;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.06, 10, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(sign * pedR, FLOOR_Y + 1.32, 0);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.95, 2.6, 28, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }),
    );
    beam.position.set(sign * pedR, FLOOR_Y + 2.4, 0);
    halo.visible = false;
    beam.visible = false;
    group.add(halo, beam);
    glows[deck] = { halo, beam };
    // An invisible box around pedestal and stack: an easy target to click from above or the side.
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 2), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(sign * pedR, FLOOR_Y + 1.2, 0);
    hit.userData.deck = deck;
    group.add(hit);
    pickTargets.push(hit);
  }
  let glowDeck = null;

  function setStack(deck, count) {
    const h = Math.max(0.02, count * CARD_THICKNESS);
    const stack = decks[deck];
    stack.scale.y = h;
    stack.position.y = 1.26 + h / 2;
  }

  return {
    group,
    sync(game) {
      setStack('boardingPass', game.decks.boardingPass.draw.length);
      setStack('travelDiary', game.decks.travelDiary.draw.length);
    },
    update(dt, lights = 0, time = 0) {
      globeGroup.userData.sphere.rotation.y += dt * ((Math.PI * 2) / 90);
      for (const l of warm) l.intensity = lights * 14;
      for (const [deck, g] of Object.entries(glows)) {
        const on = deck === glowDeck;
        g.halo.visible = on;
        g.beam.visible = on;
        if (!on) continue;
        const beat = 0.5 + 0.5 * Math.sin(time * 4.5);
        g.halo.material.opacity = 0.55 + 0.45 * beat;
        g.halo.scale.setScalar(1 + 0.08 * beat);
        g.beam.material.opacity = 0.08 + 0.12 * beat;
      }
    },
    /** Patch 4A: which deck glows for a draw (or null). */
    setDrawDeck(deck) {
      glowDeck = deck || null;
    },
    /** The deck under a raycaster, or null. */
    pickDeck(raycaster) {
      const hit = raycaster.intersectObjects(pickTargets, false)[0];
      return hit ? hit.object.userData.deck : null;
    },
    dispose() {
      floorMat.map.dispose();
      floorMat.dispose();
      lawnMat.dispose();
      flowers.material.dispose();
      globeGroup.userData.mapTex.dispose();
      deckFaces.forEach((t) => t.dispose());
      Object.values(glows).forEach((g) => {
        g.halo.material.dispose();
        g.beam.material.dispose();
      });
      pickTargets.forEach((m) => m.material.dispose());
      baked.materials.forEach((m) => m.dispose());
      // Rim trees share the cached species geometry (biomes/trees.js disposes it).
      rimTrees.dispose();
      group.remove(rimTrees.group);
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
    },
  };
}
