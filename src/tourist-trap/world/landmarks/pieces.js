/* ============================================================================
   TOURIST TRAP — SHARED LANDMARK PIECES
   Compound shapes several landmarks reuse: amphitheatres, pyramids, pagoda
   tiers, crenellated walls, pediments, torii gates, robed statues, suspension
   cables and steam plumes.
   ============================================================================ */

import * as THREE from 'three';
import { softDot } from '../textures.js';

/** Elliptical amphitheatre of arcaded tiers; `broken(i, tier)` knocks out segments. */
export function amphitheatre(k, mat, cx, cz, rx, rz, tiers, segs, tierH, broken = () => false, floorMat = null) {
  for (let t = 0; t < tiers; t += 1) {
    for (let i = 0; i < segs; i += 1) {
      if (broken(i, t)) continue;
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const x0 = Math.cos(a0) * rx;
      const z0 = Math.sin(a0) * rz;
      const x1 = Math.cos(a1) * rx;
      const z1 = Math.sin(a1) * rz;
      const len = Math.hypot(x1 - x0, z1 - z0);
      const yaw = Math.atan2(-(z1 - z0), x1 - x0);
      k.arcade(len * 1.02, tierH, 0.05, 1, mat, cx + (x0 + x1) / 2, t * tierH, cz + (z0 + z1) / 2, { ry: yaw, open: 0.6, archH: t === tiers - 1 ? 0.6 : 0.75 });
    }
  }
  if (floorMat) k.water(rx * 1.7, rz * 1.7, cx, cz, 0.012, { mat: floorMat, circle: false });
}

/** Square pyramid (4-sided cone turned 45°), resting on y. */
export function pyramid(k, base, h, mat, x, z, y = 0) {
  return k.cone(base * 0.7071, h, mat, x, y, z, { seg: 4, ry: Math.PI / 4 });
}

/** Battlements along a wall top: w long at height y, running along x. */
export function crenels(k, w, y, z, mat, x = 0, size = 0.04, ry = 0) {
  const n = Math.max(2, Math.floor(w / (size * 2)));
  const g = k.group(x, y, z, { ry });
  for (let i = 0; i < n; i += 1) k.box(size, size, size, mat, -w / 2 + size / 2 + (i * (w - size)) / (n - 1), 0, 0, { parent: g });
  return g;
}

/** Triangular pediment over a façade (faces −z). */
export function pediment(k, w, h, d, mat, x, y, z) {
  return k.prism(
    [
      [-w / 2, 0],
      [w / 2, 0],
      [0, h],
    ],
    d,
    mat,
    x,
    y,
    z,
  );
}

/** Upturned pagoda / castle roof: a flattened square frustum. */
export function roofTier(k, w, h, mat, x, y, z, o = {}) {
  return k.cyl(w * 0.72, h, mat, x, y, z, { rt: w * (o.top ?? 0.3), seg: 4, ry: Math.PI / 4 });
}

/**
 * Pagoda eave: a square hip roof whose concave slope flares out and lifts at
 * the edge (a 4-sided lathe turned 45° so its corners point diagonally).
 */
export function pagodaRoof(k, w, h, mat, x, y, z) {
  const r = w * 0.72;
  return k.lathe(
    [
      [r * 1.02, h * 0.18],
      [r, 0],
      [r * 0.82, h * 0.12],
      [r * 0.58, h * 0.42],
      [r * 0.42, h * 0.8],
      [r * 0.36, h],
      [0.001, h],
    ],
    mat,
    x,
    y,
    z,
    { seg: 4, ry: Math.PI / 4 },
  );
}

/** A torii gate (two posts, two lintels), facing −z. */
export function torii(k, w, h, red, black, x, y, z, ry = 0) {
  const g = k.group(x, y, z, { ry });
  const post = w * 0.07;
  k.cyl(post / 2, h, red, -w * 0.38, 0, 0, { parent: g, seg: 8 });
  k.cyl(post / 2, h, red, w * 0.38, 0, 0, { parent: g, seg: 8 });
  k.box(w * 1.12, h * 0.08, post * 1.1, black, 0, h * 0.98, 0, { parent: g });
  k.box(w, h * 0.07, post, red, 0, h * 0.9, 0, { parent: g });
  k.box(w * 0.92, h * 0.05, post * 0.8, red, 0, h * 0.72, 0, { parent: g });
  return g;
}

/** Robed standing figure (statues): lathe body + head. Returns {group, top}. */
export function robedFigure(k, h, mat, x, y, z, o = {}) {
  const g = k.group(x, y, z, { ry: o.ry ?? 0 });
  k.lathe(
    [
      [0.001, 0],
      [h * 0.16, 0],
      [h * 0.14, h * 0.35],
      [h * 0.12, h * 0.62],
      [h * 0.13, h * 0.74],
      [h * 0.06, h * 0.8],
      [0.001, h * 0.8],
    ],
    mat,
    0,
    0,
    0,
    { parent: g, seg: 14 },
  );
  k.sphere(h * 0.075, mat, 0, h * 0.87, 0, { parent: g, seg: 12, rings: 8 });
  return { group: g, top: h * 0.95 };
}

/** Catenary cable between two points as a thin tube. */
export function cableBetween(k, a, b, sag, radius, mat) {
  const pts = [];
  for (let i = 0; i <= 16; i += 1) {
    const t = i / 16;
    pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t));
  }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, radius, 4, false);
  const m = new THREE.Mesh(g, mat);
  k.root.add(m);
  return m;
}

/** A faint rainbow arc in waterfall spray (fades out at night), facing −z. */
export function rainbow(k, r, x, y, z) {
  const colors = [0xff4d4d, 0xffa64d, 0xfff24d, 0x6bff6b, 0x4dc3ff, 0x8a6bff];
  const bands = colors.map((hex, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
    const band = new THREE.Mesh(new THREE.RingGeometry(r + i * 0.018, r + (i + 1) * 0.018, 32, 1, 0, Math.PI), mat);
    band.position.set(x, y, z);
    k.root.add(band);
    k.dynamic(band);
    return band;
  });
  k.onUpdate((time, cycle) => {
    const o = 0.32 * (1 - cycle.night);
    for (const b of bands) b.material.opacity = o;
  });
}

/**
 * Rising steam plume (geysers, hot springs, waterfall mist): sprites that
 * climb, swell and fade. `strength(time)` scales the plume (eruptions).
 */
export function steamPlume(k, x, y, z, { count = 10, height = 1.2, spread = 0.12, size = 0.35, color = 0xffffff, strength = () => 1 } = {}) {
  const sprites = [];
  const mat = new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, opacity: 0.5 });
  for (let i = 0; i < count; i += 1) {
    const s = new THREE.Sprite(mat.clone());
    s.userData.phase = i / count;
    s.userData.dx = (((i * 37) % 11) / 11 - 0.5) * spread;
    s.userData.dz = (((i * 53) % 13) / 13 - 0.5) * spread;
    k.root.add(s);
    k.dynamic(s);
    sprites.push(s);
  }
  k.onUpdate((time) => {
    const st = strength(time);
    for (const s of sprites) {
      const p = (time * 0.35 + s.userData.phase) % 1;
      s.position.set(x + s.userData.dx * (1 + p * 2), y + p * height * Math.max(0.15, st), z + s.userData.dz * (1 + p * 2));
      const sz = size * (0.4 + p * 1.2) * (0.5 + st * 0.5);
      s.scale.set(sz, sz, 1);
      s.material.opacity = (1 - p) * 0.55 * Math.min(1, st + 0.15);
    }
  });
  return sprites;
}

/* ── Patch 4B pieces ───────────────────────────────────────────────────── */

/** A flat elliptical ring (outer rx/rz, inner rx/rz), h thick, resting on y (seats, cornices, kerbs). */
export function ellipseRing(k, rxO, rzO, rxI, rzI, h, mat, x, y, z, { seg = 64, a0 = 0, a1 = Math.PI * 2 } = {}) {
  const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const shape = new THREE.Shape();
  if (full) {
    shape.absellipse(0, 0, rxO, rzO, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(0, 0, rxI, rzI, 0, Math.PI * 2, true, 0);
    shape.holes.push(hole);
  } else {
    // An arc of the ring (a broken wall, a partial terrace).
    for (let i = 0; i <= seg; i += 1) {
      const a = a0 + ((a1 - a0) * i) / seg;
      const p = [Math.cos(a) * rxO, Math.sin(a) * rzO];
      if (i === 0) shape.moveTo(p[0], p[1]);
      else shape.lineTo(p[0], p[1]);
    }
    for (let i = seg; i >= 0; i -= 1) {
      const a = a0 + ((a1 - a0) * i) / seg;
      shape.lineTo(Math.cos(a) * rxI, Math.sin(a) * rzI);
    }
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: seg });
  // Shape (x, y) → ground (x, z), extruded upwards.
  g.rotateX(Math.PI / 2);
  g.translate(0, h, 0);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  k.root.add(m);
  return m;
}

/**
 * A tapering parabolic spire (Gaudí's towers, minarets): radius r at the foot narrowing
 * along a parabola to a point h above. `bulge` < 1 keeps the shoulders full for longer.
 */
export function parabolicSpire(k, r, h, mat, x, y, z, { bulge = 0.62, seg = 16, tip = 0 } = {}) {
  const pts = [];
  const n = 14;
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    pts.push([Math.max(0.0005, r * (1 - t ** (1 / bulge)) ** 0.5 + tip * t), t * h]);
  }
  pts.unshift([0.0005, 0]);
  return k.lathe(pts, mat, x, y, z, { seg });
}

/**
 * One storey of a curved elliptical arcade (the Colosseum's outer wall): `bays` arched bays
 * round the ellipse between angles a0 and a1, each a thin arched wall panel facing outwards.
 */
export function ellipticArcade(k, rx, rz, h, t, bays, mat, cx, y, cz, { a0 = 0, a1 = Math.PI * 2, open = 0.58, archH = 0.74, perPanel = 2 } = {}) {
  const panels = Math.max(1, Math.round(bays / perPanel));
  for (let i = 0; i < panels; i += 1) {
    const b0 = a0 + ((a1 - a0) * i) / panels;
    const b1 = a0 + ((a1 - a0) * (i + 1)) / panels;
    const x0 = Math.cos(b0) * rx;
    const z0 = Math.sin(b0) * rz;
    const x1 = Math.cos(b1) * rx;
    const z1 = Math.sin(b1) * rz;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const yaw = Math.atan2(-(z1 - z0), x1 - x0);
    k.arcade(len * 1.015, h, t, perPanel, mat, cx + (x0 + x1) / 2, y, cz + (z0 + z1) / 2, { ry: yaw, open, archH });
  }
}

/**
 * Patch 5A: a lathe with drapery: the radius ripples in `folds` vertical folds (deeper towards
 * the hem), and the section is an ellipse (o.sz squeezes front-to-back). Profile: [radius, y].
 */
export function drapedLathe(k, profile, mat, x, y, z, o = {}) {
  const seg = o.seg ?? 48;
  const folds = o.folds ?? 9;
  const amp = o.amp ?? 0.06;
  const sz = o.sz ?? 0.8;
  const pos = [];
  const idx = [];
  const top = profile[profile.length - 1][1] || 1;
  profile.forEach(([r, py], i) => {
    const deep = amp * (1 - py / top) ** 1.4;
    for (let j = 0; j <= seg; j += 1) {
      const a = (j / seg) * Math.PI * 2;
      const rr = r * (1 + deep * Math.sin(a * folds + i * 0.35) + deep * 0.5 * Math.sin(a * folds * 2.3 + 1.7));
      pos.push(Math.cos(a) * rr, py, Math.sin(a) * rr * sz);
    }
  });
  for (let i = 0; i < profile.length - 1; i += 1) {
    for (let j = 0; j < seg; j += 1) {
      const p0 = i * (seg + 1) + j;
      const p1 = p0 + seg + 1;
      idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  if (o.ry) m.rotation.y = o.ry;
  (o.parent || k.root).add(m);
  return m;
}

/** Patch 5A: a tapered limb (or strut) from point a to point b, radius r0 at a and r1 at b. */
export function limb(k, a, b, r0, r1, mat, o = {}) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const g = new THREE.CylinderGeometry(r1, r0, len, o.seg ?? 10, 1);
  g.translate(0, len / 2, 0);
  const m = new THREE.Mesh(g, mat);
  m.position.copy(va);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  (o.parent || k.root).add(m);
  if (o.joint !== false) {
    const j = new THREE.Mesh(new THREE.SphereGeometry(r1 * 1.05, 10, 8), mat);
    j.position.copy(vb);
    (o.parent || k.root).add(j);
  }
  return m;
}

/** Patch 5A: a regular star outline (n points) for extruded fortifications. */
export function starOutline(n, rOuter, rInner, rot = 0) {
  const pts = [];
  for (let i = 0; i < n * 2; i += 1) {
    const a = rot + (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 ? rInner : rOuter;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

/**
 * Patch 5A: a lofted rectangular solid through a list of rings [w, d, y] (optionally
 * [w, d, y, dz] to shift a ring along z): battered walls, hip and Japanese roofs with
 * flared eaves, temple tiers, tapering towers. A ring of zero depth (or width) closes into
 * a ridge. Faces are flat (each quad its own vertices); the bottom and top are capped.
 */
export function loft(k, rings, mat, x = 0, y = 0, z = 0, o = {}) {
  const pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const corners = ([w, d, yy, dz = 0]) => [
    [-w / 2, yy, -d / 2 + dz],
    [w / 2, yy, -d / 2 + dz],
    [w / 2, yy, d / 2 + dz],
    [-w / 2, yy, d / 2 + dz],
  ];
  const rs = rings.map(corners);
  for (let i = 0; i < rs.length - 1; i += 1) {
    const lo = rs[i];
    const hi = rs[i + 1];
    for (let s = 0; s < 4; s += 1) {
      const n = (s + 1) % 4;
      // Wound so every side faces outwards (counter-clockwise seen from outside).
      quad(lo[n], lo[s], hi[s], hi[n]);
    }
  }
  const capOf = (r, up) => (up ? quad(r[3], r[2], r[1], r[0]) : quad(r[0], r[1], r[2], r[3]));
  if (o.bottom !== false) capOf(rs[0], false);
  const top = rings[rings.length - 1];
  if (top[0] > 1e-4 && top[1] > 1e-4) capOf(rs[rs.length - 1], true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  if (o.ry) m.rotation.y = o.ry;
  (o.parent || k.root).add(m);
  return m;
}

/** Hip roof over a w × d plan, h high; o.flare (0–1) dips the slope into a curved, lifted eave. */
export function hipRoof(k, w, d, h, mat, x, y, z, o = {}) {
  const ov = o.overhang ?? 0;
  const W = w + ov * 2;
  const D = d + ov * 2;
  const ridge = Math.max(0, W - D);
  const f = o.flare ?? 0;
  const rings = [[W, D, f * h * 0.12]];
  if (f > 0) rings.push([W - D * 0.3, D * 0.7, f * h * 0.14 + h * 0.1]);
  rings.push([ridge + (o.ridgeW ?? 0), 0.0001, h]);
  return loft(k, rings, mat, x, y, z, o);
}

/** Gable roof: ridge along x over a w × d plan, h high. */
export function gableRoof(k, w, d, h, mat, x, y, z, o = {}) {
  const ov = o.overhang ?? 0;
  return k.prism(
    [
      [-d / 2 - ov, 0],
      [d / 2 + ov, 0],
      [0, h],
    ],
    w + ov * 2,
    mat,
    x,
    y,
    z,
    { ...o, ry: (o.ry ?? 0) + Math.PI / 2 },
  );
}

/**
 * A grid of windows (or any repeated opening) on a façade: cols × rows small boxes in `mat`
 * standing a hair proud of the wall, centred on x and running along the wall's local x.
 * o.ry turns the façade, o.ww / o.wh size each opening (fractions of a bay), o.arch tops
 * each with a round head.
 */
export function windowGrid(k, w, h, cols, rows, mat, x, y, z, o = {}) {
  const g = k.group(x, y, z, { ry: o.ry ?? 0, parent: o.parent });
  const bw = w / cols;
  const bh = h / rows;
  const ww = bw * (o.ww ?? 0.45);
  const wh = bh * (o.wh ?? 0.55);
  const t = o.depth ?? Math.min(ww, wh) * 0.25;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (o.skip?.(c, r)) continue;
      const cx = -w / 2 + bw * (c + 0.5);
      const cy = bh * (r + 0.5) - wh / 2;
      k.box(ww, wh, t, mat, cx, cy, 0, { parent: g });
      if (o.arch) k.cyl(ww / 2, t, mat, cx, cy + wh, 0, { parent: g, seg: 10, rx: Math.PI / 2, t0: 0, tl: Math.PI });
    }
  }
  return g;
}
