/* ============================================================================
   TOURIST TRAP — LANDMARK BUILDING KIT
   Every landmark is modelled in a normalised site frame: the site is 1 unit
   wide (x from −0.5 to 0.5), local −z faces the board, +z runs out into the
   biome ring, y is up. The landmark is then scaled by the real site width.
   The kit offers primitives (boxes, cylinders, domes, lathes, extrusions),
   compound pieces (colonnades, arcades, stepped tiers, jagged peaks, water,
   waterfalls) and hooks for animation and night lighting.

   Patch 4B: peak() models natural slope profiles (cone, concave volcano,
   pyramidal horn, granite dome) with the summit held to a natural angle,
   rocks are smooth and sculpted, and plinth() / contactShadow() ground
   every landmark on a neat base pad.
   ============================================================================ */

import * as THREE from 'three';
import { bakeStatic } from '../batching.js';
import { TREE_HEIGHTS, treeGeometry, treeMaterial } from '../biomes/trees.js';
import { fbm, waterNormals, waterRipples } from '../textures.js';

/**
 * Patch 4B: mountain profiles: height fraction at normalised distance u from the summit
 * (0 = summit, 1 = foot).
 */
const PROFILES = {
  cone: (u) => Math.max(0, 1 - u) ** 1.12,
  concave: (u) => Math.max(0, 1 - u) ** 1.85,
  horn: (u) => {
    const t = Math.max(0, 1 - u);
    // Steep upper faces over shallower glacier-cut shoulders.
    return 0.62 * t ** 1.05 + 0.38 * Math.max(0, 1 - u / 0.55) ** 1.1;
  },
  dome: (u) => Math.max(0, 1 - u ** 2.6) ** 0.8,
};

let waterMat = null;
let landformMat = null;
/** Patch 5A: vertex-coloured finish for local landforms (cliffs, karsts, islands). */
export function terrainMaterial() {
  if (!landformMat) landformMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  return landformMat;
}
let fallsMat = null;
let fallsTex = null;

/** Shared animated water surface (the world scrolls the ripple texture). */
export function waterMaterial() {
  if (!waterMat) {
    waterMat = new THREE.MeshStandardMaterial({
      color: 0x2f8fa0,
      roughness: 0.14,
      metalness: 0.12,
      roughnessMap: waterRipples(),
      normalMap: waterNormals(),
      normalScale: new THREE.Vector2(0.55, 0.55),
      transparent: true,
      opacity: 0.9,
      envMapIntensity: 1.2,
    });
  }
  return waterMat;
}

/** Falling water: a streaked texture scrolled downwards. */
export function fallsMaterial() {
  if (!fallsMat) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#cfe9f2';
    ctx.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 37) % 64;
      ctx.fillStyle = `rgba(255,255,255,${0.3 + ((i * 13) % 7) / 10})`;
      ctx.fillRect(x, (i * 71) % 256, 1 + (i % 3), 30 + ((i * 17) % 60));
    }
    fallsTex = new THREE.CanvasTexture(c);
    fallsTex.wrapS = THREE.RepeatWrapping;
    fallsTex.wrapT = THREE.RepeatWrapping;
    fallsTex.colorSpace = THREE.SRGBColorSpace;
    fallsMat = new THREE.MeshStandardMaterial({ map: fallsTex, transparent: true, opacity: 0.88, roughness: 0.3, emissive: 0x6a8a96, emissiveIntensity: 0.15, side: THREE.DoubleSide });
  }
  return fallsMat;
}

/** Scrolls the shared waterfall texture (called once per frame). */
export function animateFalls(time) {
  if (fallsTex) fallsTex.offset.y = time * 0.6;
}

/**
 * Patch 3: a pool's edge feathers into the terrain instead of ending in a hard rim (alpha falls
 * off over the outer third of the ellipse). One shared alpha texture; one feathered clone per
 * water material, so merged meshes still batch by material.
 */
let featherTex = null;
const feathered = new Map();
function featherTexture() {
  if (!featherTex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.66, '#fff');
    g.addColorStop(0.88, '#777');
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    featherTex = new THREE.CanvasTexture(c);
  }
  return featherTex;
}
function featheredMaterial(mat) {
  if (!feathered.has(mat)) {
    const m = mat.clone();
    m.alphaMap = featherTexture();
    m.transparent = true;
    m.userData = { ...mat.userData, feathered: true };
    feathered.set(mat, m);
  }
  return feathered.get(mat);
}

export function disposeKitMaterials() {
  feathered.forEach((m) => m.dispose());
  feathered.clear();
  featherTex?.dispose();
  featherTex = null;
  waterMat?.dispose();
  fallsMat?.dispose();
  fallsTex?.dispose();
  waterMat = null;
  fallsMat = null;
  fallsTex = null;
  landformMat?.dispose();
  landformMat = null;
}

/**
 * @param {THREE.Group} root landmark root (normalised frame)
 * @param {number} seed per-landmark seed for jagged shapes
 */
export function createKit(root, seed = 1) {
  const updates = [];
  const dynamic = new Set();

  function place(mesh, x, y, z, o = {}) {
    mesh.position.set(x, y, z);
    if (o.ry) mesh.rotation.y = o.ry;
    if (o.rx) mesh.rotation.x = o.rx;
    if (o.rz) mesh.rotation.z = o.rz;
    if (o.s) mesh.scale.setScalar(o.s);
    if (o.sx || o.sy || o.sz) mesh.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    (o.parent || root).add(mesh);
    if (o.dynamic) dynamic.add(mesh);
    return mesh;
  }

  const k = {
    root,
    /** Box resting on y (its bottom), centred on x/z. */
    box(w, h, d, mat, x = 0, y = 0, z = 0, o = {}) {
      const g = new THREE.BoxGeometry(w, h, d);
      g.translate(0, h / 2, 0);
      return place(new THREE.Mesh(g, mat), x, y, z, o);
    },
    /** Cylinder (or frustum with o.rt top radius) resting on y. */
    cyl(r, h, mat, x = 0, y = 0, z = 0, o = {}) {
      const g = new THREE.CylinderGeometry(o.rt ?? r, r, h, o.seg ?? 12, 1, Boolean(o.open), o.t0 ?? 0, o.tl ?? Math.PI * 2);
      g.translate(0, h / 2, 0);
      return place(new THREE.Mesh(g, mat), x, y, z, o);
    },
    cone(r, h, mat, x = 0, y = 0, z = 0, o = {}) {
      const g = new THREE.ConeGeometry(r, h, o.seg ?? 12);
      g.translate(0, h / 2, 0);
      return place(new THREE.Mesh(g, mat), x, y, z, o);
    },
    sphere(r, mat, x = 0, y = 0, z = 0, o = {}) {
      const g = new THREE.SphereGeometry(r, o.seg ?? 16, o.rings ?? 10, 0, Math.PI * 2, 0, o.tl ?? Math.PI);
      return place(new THREE.Mesh(g, mat), x, y, z, o);
    },
    /** Hemisphere dome sitting on y (o.sy stretches it). */
    dome(r, mat, x = 0, y = 0, z = 0, o = {}) {
      const g = new THREE.SphereGeometry(r, o.seg ?? 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      g.scale(1, o.sy ?? 1, 1);
      return place(new THREE.Mesh(g, mat), x, y, z, o);
    },
    /** Lathe from [radius, height] pairs, resting on y. */
    lathe(profile, mat, x = 0, y = 0, z = 0, o = {}) {
      const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), o.seg ?? 20);
      return place(new THREE.Mesh(g, mat), x, y, z, o);
    },
    /** Extrudes a 2D outline (x, y) through depth along z, centred on z. */
    prism(points, depth, mat, x = 0, y = 0, z = 0, o = {}) {
      const shape = new THREE.Shape(points.map(([px, py]) => new THREE.Vector2(px, py)));
      if (o.holes) o.holes.forEach((h) => shape.holes.push(new THREE.Path(h.map(([px, py]) => new THREE.Vector2(px, py)))));
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: o.curve ?? 8 });
      g.translate(0, 0, -depth / 2);
      return place(new THREE.Mesh(g, mat), x, y, z, o);
    },
    /** Row of columns from x0 to x1 at depth z. */
    columns(n, r, h, mat, x0, x1, y, z, o = {}) {
      for (let i = 0; i < n; i += 1) {
        const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1);
        k.cyl(r, h, mat, x, y, z, { seg: o.seg ?? 8, rt: r * 0.9 });
      }
    },
    /** Ring of columns (or any repeated piece) around a centre. */
    around(n, radius, fn, cx = 0, cz = 0, phase = 0) {
      for (let i = 0; i < n; i += 1) {
        const a = phase + (i / n) * Math.PI * 2;
        fn(cx + Math.cos(a) * radius, cz + Math.sin(a) * radius, a, i);
      }
    },
    /** Wall with arched openings, built as an extruded outline. */
    arcade(width, height, thickness, n, mat, x, y, z, o = {}) {
      const holes = [];
      const bay = width / n;
      const archW = bay * (o.open ?? 0.62);
      const archH = height * (o.archH ?? 0.72);
      for (let i = 0; i < n; i += 1) {
        const cx = -width / 2 + bay * (i + 0.5);
        const pts = [];
        const r = archW / 2;
        const spring = Math.max(0.01, archH - r);
        pts.push([cx - r, height * 0.04]);
        for (let s = 0; s <= 8; s += 1) {
          const a = Math.PI - (s / 8) * Math.PI;
          pts.push([cx + Math.cos(a) * r, spring + Math.sin(a) * r]);
        }
        pts.push([cx + r, height * 0.04]);
        holes.push(pts);
      }
      const outline = [
        [-width / 2, 0],
        [width / 2, 0],
        [width / 2, height],
        [-width / 2, height],
      ];
      return k.prism(outline, thickness, mat, x, y, z, { ...o, holes });
    },
    /** Stacked tiers (step pyramids, pagodas, ziggurats). */
    tiers(levels, mat, x = 0, y = 0, z = 0, o = {}) {
      let yy = y;
      levels.forEach(([w, h, d], i) => {
        if (o.round) k.cyl(w / 2, h, Array.isArray(mat) ? mat[i % mat.length] : mat, x, yy, z, { seg: o.seg ?? 16 });
        else k.box(w, h, d ?? w, Array.isArray(mat) ? mat[i % mat.length] : mat, x, yy, z, { ry: o.ry });
        yy += h;
      });
      return yy;
    },
    /**
     * Patch 4B: a natural mountain with a real slope profile instead of a stretched, jagged cone.
     * A smooth radial mesh (rings from the summit out to the foot) whose height follows
     * o.profile: 'cone' (straight flanks, a touch concave), 'concave' (a volcano: steep summit,
     * long gentle skirt), 'horn' (steep pyramidal faces, o.seg 4 for the four ridges) or 'dome'
     * (a rounded granite plug). The summit never runs steeper than o.maxSlope (degrees, default
     * 50): a peak asked to be too tall for its base is lowered to that slope, never stretched.
     * o.snow covers the top fraction with a smooth snow cap (o.snowMat).
     */
    peak(r, h, mat, x = 0, z = 0, o = {}) {
      const profile = PROFILES[o.profile ?? 'cone'] ?? PROFILES.cone;
      const ridges = o.seg && o.seg <= 6 ? o.seg : 0;
      const seg = 40;
      const rings = o.rings && o.rings > 12 ? o.rings : 18;
      // Steepest flank of the profile (normalised), to hold the summit to a natural angle.
      let steep = 0;
      for (let i = 0; i < 40; i += 1) steep = Math.max(steep, (profile((i + 0.5) / 40 - 0.0125) - profile((i + 0.5) / 40 + 0.0125)) / 0.025);
      const maxTan = Math.tan(THREE.MathUtils.degToRad(o.maxSlope ?? 50));
      const H = Math.min(h, (maxTan * r * Math.min(o.sx ?? 1, o.sz ?? 1)) / Math.max(0.5, steep));
      const s = seed + (o.seed ?? 0);
      const jag = (o.jag ?? 0.3) * 0.4;
      const build = (u0, lift) => {
        const pos = [];
        const idx = [];
        for (let i = 0; i <= rings; i += 1) {
          const u = u0 * (i / rings) ** 1.3;
          for (let j = 0; j <= seg; j += 1) {
            const a = (j / seg) * Math.PI * 2;
            // Ridges (a horn's four arêtes) bulge the flanks along their lines.
            const ridge = ridges ? 1 + 0.12 * Math.cos(a * ridges) : 1;
            const n = fbm((a / (Math.PI * 2) + 1) % 1, u * 0.6, { base: 3, octaves: 2, seed: s });
            const rr = u * r * ridge * (1 + (n - 0.5) * jag);
            const y = profile(u) * H * (1 + (n - 0.5) * jag * 0.25 * u);
            pos.push(Math.cos(a) * rr * (o.sx ?? 1), y + lift, Math.sin(a) * rr * (o.sz ?? 1));
          }
        }
        for (let i = 0; i < rings; i += 1) {
          for (let j = 0; j < seg; j += 1) {
            const p0 = i * (seg + 1) + j;
            const p1 = p0 + seg + 1;
            idx.push(p0, p0 + 1, p1, p0 + 1, p1 + 1, p1);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      };
      // Squash (sx / sz) is already in the geometry: place without scaling again.
      const po = { ...o, sx: undefined, sy: undefined, sz: undefined, s: undefined };
      const m = place(new THREE.Mesh(build(1, 0), mat), x, o.y ?? 0, z, po);
      m.userData.peakHeight = H;
      if (o.snow) {
        // The cap reaches down to where the profile has fallen by the snow fraction.
        let us = 0;
        while (us < 1 && profile(us) > 1 - o.snow) us += 0.01;
        const cap = place(new THREE.Mesh(build(us, H * 0.006), o.snowMat), x, o.y ?? 0, z, po);
        cap.scale.multiplyScalar(1.006);
      }
      return m;
    },
    /**
     * Patch 5A: a local heightmap landform (cliffs, karsts, islands, fjord walls, tepuis) in
     * site units: w across (x), d deep (z), centred on (x, z). `height(u, v)` gives the height
     * in site units at normalised u, v ∈ [−1, 1] (u across, v away from the board); `color(h,
     * slope, u, v, target)` paints it (vertex colours on the shared ground finish). The edge
     * always falls to y = 0 so it sits on the world's ground. o.res: grid cells across (96).
     */
    terrain(w, d, height, color, x = 0, z = 0, o = {}) {
      const res = o.res ?? 96;
      const cols = res;
      const rows = Math.max(8, Math.round(res * (d / w)));
      const pos = new Float32Array((cols + 1) * (rows + 1) * 3);
      const hs = new Float32Array((cols + 1) * (rows + 1));
      for (let i = 0; i <= rows; i += 1) {
        for (let j = 0; j <= cols; j += 1) {
          const u = (j / cols) * 2 - 1;
          const v = (i / rows) * 2 - 1;
          const edge = Math.min(1 - Math.abs(u), 1 - Math.abs(v));
          // Patch 5A: low ground (aprons, talus, shores) slopes down to the world's ground over a
          // wide band, so no raised square shows round the landform; high ground keeps a short fade.
          const rawH = height(u, v);
          const lowness = 1 - THREE.MathUtils.smoothstep(rawH, 0.04, 0.14);
          const fade = o.noFade ? 1 : THREE.MathUtils.smoothstep(edge, 0, 0.06 + 0.18 * lowness);
          // Patch 5A: the rim (and any flat ground) sinks just under the world's ground, so the
          // landform grows out of the terrain with no visible square edge.
          const raw = Math.max(o.floor ?? -1, rawH);
          const sink = o.sink ?? -0.012;
          const h = raw < 0.004 && raw >= 0 ? sink : raw * fade + sink * (1 - fade);
          const q = i * (cols + 1) + j;
          hs[q] = h;
          pos.set([(u * w) / 2, h, (v * d) / 2], q * 3);
        }
      }
      const idx = [];
      for (let i = 0; i < rows; i += 1) {
        for (let j = 0; j < cols; j += 1) {
          const a = i * (cols + 1) + j;
          idx.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const nrm = g.attributes.normal;
      const cols3 = new Float32Array(pos.length);
      const c = new THREE.Color();
      for (let q = 0; q < hs.length; q += 1) {
        const u = (pos[q * 3] / w) * 2;
        const v = (pos[q * 3 + 2] / d) * 2;
        color(hs[q], 1 - nrm.getY(q), u, v, c);
        cols3.set([c.r, c.g, c.b], q * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols3, 3));
      const mesh = place(new THREE.Mesh(g, terrainMaterial()), x, o.y ?? 0, z, o);
      mesh.userData.landform = true;
      return mesh;
    },
    /** Rounded rock / hill (flattened, noisy icosahedron) resting on y. */
    rock(r, mat, x = 0, y = 0, z = 0, o = {}) {
      // Patch 4B: smoother (detail 2) and gentler (jag 0.22) by default: sculpted, not noisy.
      const g = new THREE.IcosahedronGeometry(r, o.detail ?? 2);
      const pos = g.attributes.position;
      const s = seed + (o.seed ?? 3);
      for (let i = 0; i < pos.count; i += 1) {
        const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
        const n = fbm((Math.atan2(v.z, v.x) / (Math.PI * 2) + 1) % 1, (v.y / r + 1) / 2, { base: 3, octaves: 2, seed: s });
        v.multiplyScalar(1 + (n - 0.5) * (o.jag ?? 0.22));
        pos.setXYZ(i, v.x * (o.sx ?? 1), Math.max(-r * 0.15, v.y) * (o.sy ?? 1), v.z * (o.sz ?? 1));
      }
      g.computeVertexNormals();
      return place(new THREE.Mesh(g, mat), x, y, z, o);
    },
    /**
     * Water surface: w × d, at height y. Patch 3: always a rounded pool (an ellipse inside the
     * w × d box) whose edge feathers into the ground, never a hard-edged shape pasted on the
     * terrain; o.rect keeps a true, hard-edged rectangle for water that runs between walls.
     */
    water(w, d, x = 0, z = 0, y = 0.02, o = {}) {
      let g;
      if (o.rect) g = new THREE.PlaneGeometry(w, d);
      else {
        g = new THREE.CircleGeometry(0.5, 40);
        g.scale(w, o.circle ? w : d, 1);
      }
      g.rotateX(-Math.PI / 2);
      const base = o.mat || waterMaterial();
      const mesh = place(new THREE.Mesh(g, o.rect ? base : featheredMaterial(base)), x, y, z, o);
      mesh.receiveShadow = true;
      mesh.userData.noShadowCast = true;
      return mesh;
    },
    /** Vertical waterfall sheet (faces −z, the board). */
    falls(w, h, x, y, z, o = {}) {
      const g = new THREE.PlaneGeometry(w, h, 1, 1);
      g.translate(0, h / 2, 0);
      if (o.curve) {
        const cyl = new THREE.CylinderGeometry(o.curve, o.curve, h, 24, 1, true, Math.PI - w / o.curve / 2, w / o.curve);
        cyl.translate(0, h / 2, 0);
        const mesh = place(new THREE.Mesh(cyl, fallsMaterial()), x, y, z, { ...o, dynamic: false });
        mesh.userData.noShadowCast = true;
        return mesh;
      }
      const mesh = place(new THREE.Mesh(g, fallsMaterial()), x, y, z, o);
      mesh.userData.noShadowCast = true;
      return mesh;
    },
    /**
     * A landmark's own tree (Patch 2: Fuji's cherries, Angkor's jungle …), `h` tall in site units.
     * The site's vertical stretch is undone so trees keep their natural proportions.
     */
    tree(type, h, x, z, o = {}) {
      const mesh = new THREE.Mesh(treeGeometry(type, o.variant ?? 0), treeMaterial());
      const s = h / (TREE_HEIGHTS[type] ?? 5);
      mesh.userData.tree = true;
      mesh.userData.treeScale = s;
      mesh.userData.treeType = type;
      return place(mesh, x, o.y ?? 0, z, { ...o, sx: s, sy: s, sz: s });
    },
    /** Keeps a mesh out of the static merge (it moves or blinks). */
    dynamic(mesh) {
      dynamic.add(mesh);
      return mesh;
    },
    /** Registers a per-frame update: fn(time, cycle). */
    onUpdate(fn) {
      updates.push(fn);
    },
    group(x = 0, y = 0, z = 0, o = {}) {
      const g = new THREE.Group();
      return place(g, x, y, z, o);
    },
    updates,
    dynamicSet: dynamic,
  };
  return k;
}

/**
 * Bakes every static landmark mesh under `roots` (see world/batching.js):
 * plain paints fold into vertex-coloured finishes, the rest merge per
 * material. Dynamic meshes (and their descendants) stay as they are.
 * @returns {THREE.Mesh[]}
 */
export function mergeStatic(container, roots, dynamicSet) {
  const { meshes } = bakeStatic(container, roots, dynamicSet, { shadow: (o) => ({ cast: !o.userData.noShadowCast, receive: true }) });
  return meshes;
}
