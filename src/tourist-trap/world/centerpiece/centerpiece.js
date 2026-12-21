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
     • Patch 4B: a gravel promenade round the hedges with flower borders,
       clipped topiary, benches and park lamps, an avenue of broadleaf and
       cherry trees behind it and mixed groves with open glades on the outer
       lawn, all on the garden floor inside the pit wall,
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

const GLOBE_PLINTH = 0.58 + 1.3;
const GLOBE_R = 3.1;
const GLOBE_LEG = 1.25;
/** Patch 6: the top of the atlas globe above the garden floor (the Globe camera sits just above it). */
export const GLOBE_TOP = 0.02 + GLOBE_PLINTH + GLOBE_LEG + GLOBE_R * 2;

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
  const top = GLOBE_PLINTH;
  // Three curved claw legs up to the horizon ring.
  const R = GLOBE_R;
  const legH = GLOBE_LEG;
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

/** Patch 4B: a slim park lamp post with a frosted globe (the glow material is shared). */
function parkLamp(x, z, glow) {
  const g = new THREE.Group();
  const iron = darkBrass();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.26, 10), iron);
  base.position.y = 0.13;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.05, 8), iron);
  post.position.y = 1.28;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.1, 10), iron);
  collar.position.y = 2.33;
  const globeLamp = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), glow);
  globeLamp.position.y = 2.55;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.12, 10), iron);
  cap.position.y = 2.78;
  g.add(base, post, collar, globeLamp, cap);
  g.position.set(x, FLOOR_Y, z);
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
  /** The deck pedestals stand on two paths, either side of the globe. */
  const pedR = mosaicR + 1.6;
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
  // Patch 4B: the park comes back to life. Phase 4–4A left a wide bare lawn between the hedge ring
  // and the pit wall; now a gravel promenade circles the hedges, lined with flower borders, topiary,
  // benches and park lamps, and an avenue and groves of trees fill the outer lawn. Everything stays
  // on the garden floor inside the pit wall, clear of the paths, the corner clusters and the decks.
  const pathClear = (x, z) => {
    const r = Math.hypot(x, z);
    const t = Math.atan2(x, z);
    let best = Infinity;
    for (const a of pathAngles) {
      const d = t - a;
      if (Math.cos(d) > 0) best = Math.min(best, r * Math.abs(Math.sin(d)));
    }
    return best;
  };
  const deckClear = (x, z) => Math.min(Math.hypot(x - pedR, z), Math.hypot(x + pedR, z));
  const ringR = hedgeR + HEDGE_W / 2 + 2.1;
  const promenade = new THREE.Mesh(new THREE.RingGeometry(ringR - 0.6, ringR + 0.6, 160, 1).rotateX(-Math.PI / 2), parkStone([198, 180, 150]));
  promenade.position.y = FLOOR_Y + 0.016;
  promenade.receiveShadow = true;
  group.add(promenade);
  // A thin stone edging on both sides of the promenade.
  for (const r of [ringR - 0.62, ringR + 0.62]) {
    const edge = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 4, 160), parkStone([160, 142, 116]));
    edge.rotation.x = Math.PI / 2;
    edge.position.y = FLOOR_Y + 0.03;
    group.add(edge);
  }
  const around = (r, step, fn) => {
    const count = Math.max(8, Math.round((Math.PI * 2 * r) / step));
    for (let i = 0; i < count; i += 1) {
      const a = ((i + 0.5) / count) * Math.PI * 2;
      fn(Math.sin(a) * r, Math.cos(a) * r, a);
    }
  };
  // Flower borders between the hedges and the promenade (soil ellipses along the arc).
  const borderR = (hedgeR + HEDGE_W / 2 + ringR - 0.6) / 2;
  around(borderR, 2.7, (x, z, a) => {
    if (pathClear(x, z) < 2.1) return;
    const bed = { x, z, rx: 1.05, rz: 0.42, yaw: a };
    beds.push(bed);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), soilMat);
    soil.scale.set(bed.rx, 1, bed.rz);
    soil.rotation.y = a;
    soil.position.set(x, FLOOR_Y + 0.025, z);
    soil.receiveShadow = true;
    group.add(soil);
  });
  // Clipped topiary in stone planters: cones where every path crosses the promenade, spheres
  // where it meets the mosaic (except beside the deck pedestals).
  const planterMat = parkStone([206, 188, 160]);
  const topiaryMat = foliage(0x2c5526);
  const topiary = (x, z, cone) => {
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.34, 14), planterMat);
    planter.position.set(x, FLOOR_Y + 0.17, z);
    const crown = cone ? new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.25, 16), topiaryMat) : new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 2), topiaryMat);
    crown.position.set(x, FLOOR_Y + (cone ? 0.34 + 0.62 : 0.34 + 0.32), z);
    for (const m of [planter, crown]) {
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  };
  for (const a of pathAngles) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (const side of [-1, 1]) {
      for (const r of [ringR - 0.95, ringR + 0.95]) topiary(s * r + c * 0.95 * side, c * r - s * 0.95 * side, true);
      const r = mosaicR + 0.9;
      const x = s * r + c * 0.95 * side;
      const z = c * r - s * 0.95 * side;
      if (deckClear(x, z) > 1.9) topiary(x, z, false);
    }
  }
  // Benches along the promenade's outer edge, backs to the avenue, facing the globe.
  const benchSpots = [];
  around(ringR + 1.05, 7.5, (x, z, a) => {
    if (pathClear(x, z) < 2.6) return;
    const b = bench();
    b.position.set(x, FLOOR_Y, z);
    b.rotation.y = a + Math.PI;
    group.add(b);
    benchSpots.push({ x, z });
  });
  // Park lamps along the promenade's inner edge (one shared glow material, baked together).
  const lampGlow = nightGlow(0x3a2a14, { peak: 2.4, color: 0xffc27a });
  around(ringR - 0.95, 6.2, (x, z) => {
    if (pathClear(x, z) < 1.8) return;
    group.add(parkLamp(x, z, lampGlow));
  });
  // An avenue of broadleaf trees and cherries behind the benches.
  const taken = [...rimPlacements.map((p) => ({ x: p.x, z: p.z, r: p.type === 'olive' ? 1.6 * p.s : 0.7 })), ...benchSpots.map((b) => ({ x: b.x, z: b.z, r: 0.6 }))];
  const free = (x, z, r) => taken.every((t) => Math.hypot(t.x - x, t.z - z) > t.r + r);
  let alt = 0;
  around(ringR + 2.5, 3.6, (x, z) => {
    const type = alt % 3 === 2 ? 'cherry' : 'broadleaf';
    alt += 1;
    const s = 0.5 + rand() * 0.12;
    const crown = type === 'cherry' ? 0.95 : 1.05;
    if (pathClear(x, z) < crown + 0.9 || !insideFloor(x, z, crown + 0.4) || !free(x, z, crown * 0.6)) return;
    rimPlacements.push({ type, x, y: FLOOR_Y - 0.02, z, s, ry: rand() * Math.PI * 2 });
    taken.push({ x, z, r: crown });
  });
  // Groves on the outer lawn: seeded dart-throwing, mixed species, glades left open.
  const GROVE = [['broadleaf', 0.38, 1.1], ['cypress', 0.22, 0.45], ['olive', 0.2, 0.95], ['cherry', 0.2, 1.0]];
  const reach = floorApothem / Math.cos(Math.PI / n);
  const target = Math.round(((reach * reach) / 10) * (n === 4 ? 0.7 : 1));
  for (let tries = 0, placed = 0; tries < target * 30 && placed < target; tries += 1) {
    const a = rand() * Math.PI * 2;
    const r = ringR + 4.2 + rand() * (reach - ringR - 4.2);
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    // Glades: a low-frequency mask keeps a few open meadows between the groves.
    if (Math.sin(a * 3 + 1.3) * Math.cos(r * 0.21) > 0.45) continue;
    let pick = rand();
    let spec = GROVE[0];
    for (const g of GROVE) {
      spec = g;
      pick -= g[1];
      if (pick <= 0) break;
    }
    const [type, , crown0] = spec;
    const s = 0.42 + rand() * 0.24;
    const crown = crown0 * (s / 0.5);
    if (pathClear(x, z) < crown + 0.8 || !insideFloor(x, z, crown + 0.45) || !free(x, z, crown * 0.75)) continue;
    rimPlacements.push({ type, x, y: FLOOR_Y - 0.02, z, s, ry: rand() * Math.PI * 2 });
    taken.push({ x, z, r: crown });
    placed += 1;
  }
  // A few cherries in the lawn inside the hedge ring, between the inner beds and the benches.
  for (let i = 0; i < pathCount; i += 1) {
    const span = (Math.PI * 2) / pathCount;
    for (const f of [0.3, 0.7]) {
      const a = pathAngles[i] + span * f;
      const r = mosaicR + (hedgeR - mosaicR) * 0.74;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      if (pathClear(x, z) < 1.9 || deckClear(x, z) < 2.4) continue;
      rimPlacements.push({ type: 'cherry', x, y: FLOOR_Y - 0.02, z, s: 0.4 + rand() * 0.06, ry: rand() * Math.PI * 2 });
    }
  }
  const flowers = scatterFlowers(beds, rand);
  flowers.position.y = FLOOR_Y;
  group.add(flowers);

  const rimTrees = buildPropInstances(rimPlacements);
  group.add(rimTrees.group);

  const globeGroup = globe();
  globeGroup.position.y = FLOOR_Y + 0.02;
  group.add(globeGroup);

  // Deck pedestals on two of the paths, either side of the globe.
  const decks = {};
  const deckFaces = [];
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
