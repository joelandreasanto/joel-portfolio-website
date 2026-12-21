/* ============================================================================
   TOURIST TRAP — 3D BOARD
   The board is a stone plinth carrying one printed slab per tile. Owned sites
   fly an enamel pennant in the owner's colour, VIP Ticket Tiers stand on the
   colour band as little brass ticket kiosks (a gilded pavilion at the top
   tier), mortgaged sites wear a red stamp. The current traveler's tile glows
   teal, the inspected tile gets a bright outline. Picking is analytic: a ray
   meets the board plane and the hit is tested against the tile polygons.

   Patch 2: pennants, kiosks and pavilions shrink with the tokens (smaller
   poles, still clear at street level), and the Ownership Map toggle works
   in 3D: in Overview every owned tile is tinted and outlined in its owner's
   colour (dashed-looking and fainter when mortgaged) and every other tile
   dims, as on the 2D board. The overlay fades out as the camera goes down
   to street level.

   Patch 3: the tile print swaps with the camera (tileFaces.js): the bold
   overview layout from above, the finer street layout in 3rd / 1st person.

   Patch 4A: the Owner Tile Glow (the Ownership Map switch) tints owned
   tiles at street level too, a little softer than from above; the path of a
   roll walked by hand glows teal and its destination pulses gold.

   Patch 4B: ownership flags are big swallow-tailed banners on tall brass
   poles, unmistakable from the Overview and at eye level; the Owner Tile
   Glow is a clean, soft owner-coloured glow: a feathered border fading in
   from the tile's edge over a light tint, with a fine crisp rim, and the
   unowned tiles only gently dimmed.
   ============================================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { playerColorHex } from '../../config/theme.js';
import { PIT_STEP_DROP, TILE_TOP, insetPolygon, pointInPolygon } from '../layout.js';
import { brass, enamel, enamelTwoSided, gold, paint, stone } from '../materials.js';
import { makeCanvas } from '../textures.js';
import { createTileFaces } from './tileFaces.js';

const SLAB = 0.12;
/** Patch 2: ownership props at street-level scale (tokens are half size now). Patch 4B: flags 2.6× bigger. */
const FLAG_SCALE = 1.5;
const KIOSK_SCALE = 0.62;

/** Local tile frame: right (as seen from outside) and outward. */
function frameOf(tile) {
  const o = tile.outward;
  return { right: { x: o.z, z: -o.x }, out: o };
}

/** Builds the printed top + side walls of every tile. */
function buildTileGeometry(layout, faces) {
  const top = { pos: [], uv: [], idx: [] };
  const sides = { pos: [], idx: [] };
  const cornerGeos = new Map();

  for (const tile of layout.tiles) {
    const poly = tile.face;
    const { right, out } = frameOf(tile);
    let aMax = 0;
    let bMax = 0;
    for (const p of poly) {
      aMax = Math.max(aMax, Math.abs((p.x - tile.center.x) * right.x + (p.z - tile.center.z) * right.z));
      bMax = Math.max(bMax, Math.abs((p.x - tile.center.x) * out.x + (p.z - tile.center.z) * out.z));
    }
    const local = (p) => {
      const a = (p.x - tile.center.x) * right.x + (p.z - tile.center.z) * right.z;
      const b = (p.x - tile.center.x) * out.x + (p.z - tile.center.z) * out.z;
      return { xc: 0.5 + a / (2 * aMax), yc: 0.5 + b / (2 * bMax) };
    };

    const target = tile.isCorner ? { pos: [], uv: [], idx: [] } : top;
    const base = target.pos.length / 3;
    const cell = faces.cells.get(tile.index);
    for (const p of poly) {
      target.pos.push(p.x, TILE_TOP, p.z);
      const { xc, yc } = local(p);
      if (cell) target.uv.push(cell.u0 + xc * cell.du, 1 - (cell.v0 + yc * cell.dv));
      else target.uv.push(xc, 1 - yc);
    }
    for (let i = 1; i < poly.length - 1; i += 1) target.idx.push(base, base + i + 1, base + i);
    if (tile.isCorner) cornerGeos.set(tile.index, target);

    // Side walls of the slab.
    for (let i = 0; i < poly.length; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const s = sides.pos.length / 3;
      sides.pos.push(a.x, TILE_TOP, a.z, b.x, TILE_TOP, b.z, b.x, TILE_TOP - SLAB, b.z, a.x, TILE_TOP - SLAB, a.z);
      sides.idx.push(s, s + 2, s + 1, s, s + 3, s + 2);
    }
  }

  const toGeometry = ({ pos, uv, idx }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  return {
    top: toGeometry(top),
    sides: toGeometry(sides),
    corners: new Map([...cornerGeos.entries()].map(([k, v]) => [k, toGeometry(v)])),
  };
}

/** Stone plinth under the tiles: outer lip down to the ground, inner lip down into the pit. */
function buildPlinth(layout) {
  const shape = new THREE.Shape(layout.outer.map((p) => new THREE.Vector2(p.x * 1.018, -p.z * 1.018)));
  shape.holes.push(new THREE.Path(layout.inner.map((p) => new THREE.Vector2(p.x * 0.995, -p.z * 0.995)).reverse()));
  const depth = TILE_TOP - SLAB + PIT_STEP_DROP;
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.06, bevelSegments: 1, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -PIT_STEP_DROP, 0);
  const mesh = new THREE.Mesh(geo, stone([120, 112, 102]));
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

/* ── Ownership props ────────────────────────────────────────────────────── */

/** Patch 4B: a gently rippled swallow-tailed banner, 0.5 × 0.32, hanging from its top-left corner. */
function bannerGeometry() {
  const w = 0.5;
  const h = 0.32;
  const g = new THREE.PlaneGeometry(w, h, 12, 4);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i) + w / 2; // 0 at the pole
    const y = pos.getY(i);
    // The swallow tail: the fly end is cut back towards the middle.
    const cut = x > w * 0.72 ? (1 - Math.abs(y) / (h / 2)) * (x - w * 0.72) * 0.9 : 0;
    pos.setXYZ(i, x - cut, y - h / 2, Math.sin(x * 9) * 0.03 * (x / w));
  }
  g.computeVertexNormals();
  return g;
}

function pennant(colorHex) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 1.0, 8), brass());
  pole.position.y = 0.5;
  const flag = new THREE.Mesh(bannerGeometry(), enamelTwoSided(colorHex));
  flag.position.set(0.015, 0.97, 0);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), gold());
  knob.position.y = 1.02;
  g.add(pole, flag, knob);
  g.traverse((o) => {
    o.castShadow = true;
  });
  g.userData.flag = flag;
  return g;
}

function kiosk(top) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 8), paint(0xf4ecd8, 0.6));
  body.position.y = 0.11;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 8), top ? gold() : brass());
  cap.position.y = 0.29;
  g.add(body, cap);
  g.traverse((o) => {
    o.castShadow = true;
  });
  return g;
}

function pavilion() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.06, 12), paint(0xf4ecd8, 0.6));
  base.position.y = 0.03;
  g.add(base);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 6), gold());
    col.position.set(Math.cos(a) * 0.22, 0.22, Math.sin(a) * 0.22);
    g.add(col);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold());
  dome.position.y = 0.38;
  g.add(dome);
  g.traverse((o) => {
    o.castShadow = true;
  });
  return g;
}

let stampTexture = null;
function mortgageStamp() {
  if (!stampTexture) {
    const c = makeCanvas(256, 96);
    const ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(190,30,40,0.9)';
    ctx.lineWidth = 7;
    ctx.strokeRect(8, 8, 240, 80);
    ctx.fillStyle = 'rgba(190,30,40,0.92)';
    ctx.font = '800 44px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MORTGAGED', 128, 50);
    stampTexture = new THREE.CanvasTexture(c);
    stampTexture.colorSpace = THREE.SRGBColorSpace;
  }
  return stampTexture;
}

/* ── Board ──────────────────────────────────────────────────────────────── */

/**
 * @param {object} board engine board
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 * @param {{cell?:number, streetCell?:number, corner?:number, maxTextureSize?:number}} [faceOptions] tile-face print resolutions
 */
export function createBoard(board, layout, faceOptions) {
  const group = new THREE.Group();
  group.name = 'board';
  const faces = createTileFaces(board, layout, faceOptions);
  const geos = buildTileGeometry(layout, faces);

  const topMat = new THREE.MeshStandardMaterial({ map: faces.atlasTexture, roughness: 0.78 });
  const top = new THREE.Mesh(geos.top, topMat);
  top.receiveShadow = true;
  const sides = new THREE.Mesh(geos.sides, paint(0xd8ccb2, 0.8));
  sides.receiveShadow = true;
  group.add(top, sides, buildPlinth(layout));
  const cornerMats = [];
  for (const [index, geo] of geos.corners) {
    const m = new THREE.MeshStandardMaterial({ map: faces.corners.get(index).texture, roughness: 0.78 });
    cornerMats.push(m);
    const mesh = new THREE.Mesh(geo, m);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Highlight outlines.
  const outline = (tile, color, y = TILE_TOP + 0.012) => {
    const pts = tile.face.map((p) => new THREE.Vector3(p.x, y, p.z));
    const geo = new THREE.BufferGeometry().setFromPoints([...pts, pts[0]]);
    return new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true }));
  };
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.18, depthWrite: false });

  // Patch 4A: the path ahead of a hand-walked roll and its destination.
  const pathGroup = new THREE.Group();
  pathGroup.name = 'walk-path';
  group.add(pathGroup);
  const pathMat = new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 });
  const destMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 });
  const destRingMat = new THREE.MeshBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  let pathKey = '';
  let currentGlow = null;
  let currentLine = null;
  let selectedLine = null;

  const owned = new THREE.Group();
  group.add(owned);
  let ownershipKey = '';

  // Ownership Map overlay (Overview): owner tint + outline on owned tiles, dimmed elsewhere.
  const mapGroup = new THREE.Group();
  mapGroup.name = 'ownership-map';
  mapGroup.visible = false;
  group.add(mapGroup);
  const mapMaterials = [];
  let mapKey = '';
  let mapFade = 0;
  const overlayMat = (color, opacity) => {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, toneMapped: false });
    m.userData.base = opacity;
    mapMaterials.push(m);
    return m;
  };
  const fillGeometry = (poly, y) => {
    const shape = new THREE.Shape(poly.map((p) => new THREE.Vector2(p.x, -p.z)));
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y, 0);
    return geo;
  };
  /** A flat band just inside the tile's edge (WebGL lines are 1 px, so the outline is geometry). */
  /**
   * Patch 4B: a feathered border: opaque at the tile's edge, fading to nothing `width` inside
   * (vertex alpha), so the Owner Tile Glow reads as a soft glow, not a hard painted frame.
   */
  const softRingGeometry = (poly, width, y) => {
    const inner = insetPolygon(poly, width);
    const pos = [];
    const col = [];
    const n = poly.length;
    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const ia = inner[i];
      const ib = inner[(i + 1) % n];
      pos.push(a.x, y, a.z, ia.x, y, ia.z, b.x, y, b.z, b.x, y, b.z, ia.x, y, ia.z, ib.x, y, ib.z);
      col.push(1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    return geo;
  };
  const ringGeometry = (poly, width, y, dashed) => {
    const inner = insetPolygon(poly, width);
    const pos = [];
    const n = poly.length;
    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const ia = inner[i];
      const ib = inner[(i + 1) % n];
      const pieces = dashed ? Math.max(2, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 0.35)) : 1;
      for (let k = 0; k < pieces; k += dashed ? 2 : 1) {
        const t0 = k / pieces;
        const t1 = Math.min(1, (k + 1) / pieces);
        const P = (u, v, t) => ({ x: u.x + (v.x - u.x) * t, z: u.z + (v.z - u.z) * t });
        const o0 = P(a, b, t0);
        const o1 = P(a, b, t1);
        const i0 = P(ia, ib, t0);
        const i1 = P(ia, ib, t1);
        pos.push(o0.x, y, o0.z, i0.x, y, i0.z, o1.x, y, o1.z, o1.x, y, o1.z, i0.x, y, i0.z, i1.x, y, i1.z);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return geo;
  };

  function setOwnershipMap(game) {
    const key = JSON.stringify(game.ownership) + game.players.map((p) => p.color).join();
    if (key === mapKey) return;
    mapKey = key;
    mapGroup.traverse((o) => o.geometry && o.geometry.dispose());
    mapGroup.clear();
    mapMaterials.forEach((m) => m.dispose());
    mapMaterials.length = 0;
    const dim = overlayMat(0x0b0d11, 0.22);
    const dimGeos = [];
    const byColor = new Map();
    for (const tile of layout.tiles) {
      const own = game.ownership[tile.index];
      const owner = own && game.players.find((p) => p.id === own.owner);
      if (!owner) {
        dimGeos.push(fillGeometry(tile.face, TILE_TOP + 0.006));
        continue;
      }
      const color = playerColorHex(owner.color);
      const k = `${color}|${own.mortgaged ? 1 : 0}`;
      if (!byColor.has(k)) byColor.set(k, { color, mortgaged: Boolean(own.mortgaged), fills: [], glows: [], rings: [] });
      const entry = byColor.get(k);
      entry.fills.push(fillGeometry(tile.face, TILE_TOP + 0.006));
      entry.glows.push(softRingGeometry(tile.face, Math.min(0.9, Math.min(tile.width, tile.depth) * 0.2), TILE_TOP + 0.008));
      entry.rings.push(ringGeometry(tile.face, Math.min(0.05, tile.width * 0.025), TILE_TOP + 0.009, Boolean(own.mortgaged)));
    }
    const add = (geos, mat) => {
      if (!geos.length) return;
      const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
      geos.forEach((g) => g.dispose());
      mesh.renderOrder = 2;
      mapGroup.add(mesh);
    };
    add(dimGeos, dim);
    for (const e of byColor.values()) {
      add(e.fills, overlayMat(e.color, e.mortgaged ? 0.08 : 0.16));
      const glow = overlayMat(e.color, e.mortgaged ? 0.4 : 0.85);
      glow.vertexColors = true;
      add(e.glows, glow);
      add(e.rings, overlayMat(e.color, e.mortgaged ? 0.55 : 0.9));
    }
  }

  function setOwnership(game) {
    const key = JSON.stringify(game.ownership) + game.players.map((p) => p.color).join();
    if (key === ownershipKey) return;
    ownershipKey = key;
    owned.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.userData.ownMaterial) o.material.dispose();
    });
    owned.clear();
    for (const [indexStr, own] of Object.entries(game.ownership)) {
      const index = Number(indexStr);
      const tile = layout.tiles[index];
      const owner = game.players.find((p) => p.id === own.owner);
      if (!tile || !owner) continue;
      const { right, out } = frameOf(tile);
      const yaw = tile.yaw;
      // Pennant on the inner-right corner of the tile.
      const flag = pennant(playerColorHex(owner.color));
      flag.position.set(
        tile.center.x - out.x * tile.depth * 0.3 + right.x * tile.width * 0.33,
        TILE_TOP,
        tile.center.z - out.z * tile.depth * 0.3 + right.z * tile.width * 0.33,
      );
      flag.rotation.y = yaw + Math.PI / 2;
      flag.scale.setScalar(FLAG_SCALE);
      // Owner's colour along the outer edge, like the bar on the 2D board.
      const band = new THREE.Mesh(new THREE.BoxGeometry(tile.width * 0.88, 0.02, Math.min(0.16, tile.depth * 0.07)), enamel(own.mortgaged ? '#7a7f88' : playerColorHex(owner.color)));
      band.position.set(tile.center.x + out.x * (tile.depth * 0.5 - 0.13), TILE_TOP + 0.01, tile.center.z + out.z * (tile.depth * 0.5 - 0.13));
      band.rotation.y = yaw;
      band.receiveShadow = true;
      owned.add(band);
      if (own.mortgaged) {
        flag.userData.flag.material = enamelTwoSided('#7a7f88');
        flag.rotation.z = 0.5;
      }
      owned.add(flag);
      const level = own.level || 0;
      if (level === 4) {
        const p = pavilion();
        p.position.set(tile.center.x - out.x * tile.depth * 0.36, TILE_TOP, tile.center.z - out.z * tile.depth * 0.36);
        p.scale.setScalar(Math.min(1, tile.width / 2.2) * KIOSK_SCALE * 1.1);
        owned.add(p);
      } else {
        for (let i = 0; i < level; i += 1) {
          const k = kiosk(false);
          const along = (i - (level - 1) / 2) * Math.min(0.3, tile.width * 0.18);
          k.scale.setScalar(KIOSK_SCALE);
          k.position.set(
            tile.center.x - out.x * tile.depth * 0.38 + right.x * along,
            TILE_TOP,
            tile.center.z - out.z * tile.depth * 0.38 + right.z * along,
          );
          owned.add(k);
        }
      }
      if (own.mortgaged) {
        const stamp = new THREE.Mesh(
          new THREE.PlaneGeometry(tile.width * 0.86, tile.width * 0.32),
          new THREE.MeshBasicMaterial({ map: mortgageStamp(), transparent: true, depthWrite: false }),
        );
        stamp.userData.ownMaterial = true;
        stamp.rotation.x = -Math.PI / 2;
        stamp.rotation.z = -tile.yaw + Math.PI + 0.18;
        stamp.position.set(tile.center.x, TILE_TOP + 0.015, tile.center.z);
        owned.add(stamp);
      }
    }
  }

  function setPath(path) {
    const key = path.join(',');
    if (key === pathKey) return;
    pathKey = key;
    pathGroup.traverse((o) => o.geometry && o.geometry.dispose());
    pathGroup.clear();
    if (!path.length) return;
    const dest = path[path.length - 1];
    const steps = path.slice(0, -1).map((i) => fillGeometry(insetPolygon(layout.tiles[i].face, 0.06), TILE_TOP + 0.011));
    if (steps.length) {
      const mesh = new THREE.Mesh(mergeGeometries(steps), pathMat);
      steps.forEach((g) => g.dispose());
      mesh.renderOrder = 3;
      pathGroup.add(mesh);
    }
    const tile = layout.tiles[dest];
    const fill = new THREE.Mesh(fillGeometry(tile.face, TILE_TOP + 0.012), destMat);
    fill.renderOrder = 3;
    const ring = new THREE.Mesh(ringGeometry(tile.face, Math.min(0.16, tile.width * 0.08), TILE_TOP + 0.014, false), destRingMat);
    ring.renderOrder = 4;
    pathGroup.add(fill, ring);
  }

  function setHighlights(currentIndex, selectedIndex) {
    if (currentGlow?.userData.index !== currentIndex) {
      if (currentGlow) {
        group.remove(currentGlow, currentLine);
        currentGlow.geometry.dispose();
        currentLine.geometry.dispose();
        currentLine.material.dispose();
      }
      currentGlow = null;
      currentLine = null;
      const tile = currentIndex === null ? null : layout.tiles[currentIndex];
      if (tile) {
        const shape = new THREE.Shape(tile.face.map((p) => new THREE.Vector2(p.x, -p.z)));
        const geo = new THREE.ShapeGeometry(shape);
        geo.rotateX(-Math.PI / 2);
        currentGlow = new THREE.Mesh(geo, glowMat);
        currentGlow.position.y = TILE_TOP + 0.008;
        currentGlow.userData.index = currentIndex;
        currentLine = outline(tile, 0x5eead4);
        group.add(currentGlow, currentLine);
      }
    }
    if (selectedLine?.userData.index !== selectedIndex) {
      if (selectedLine) {
        group.remove(selectedLine);
        selectedLine.geometry.dispose();
        selectedLine.material.dispose();
      }
      selectedLine = null;
      const tile = selectedIndex === null || selectedIndex === undefined ? null : layout.tiles[selectedIndex];
      if (tile) {
        selectedLine = outline(tile, 0xffffff, TILE_TOP + 0.02);
        selectedLine.userData.index = selectedIndex;
        group.add(selectedLine);
      }
    }
  }

  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TILE_TOP);
  const hit = new THREE.Vector3();

  return {
    group,
    /**
     * @param {object} game
     * @param {{currentIndex:number|null, selectedIndex:number|null, gateBonus:number, time:number, ownershipMap?:number, path?:number[]}} view
     *   ownershipMap: overlay strength (Owner Tile Glow), 1 = full in Overview, softer at street level
     *   path: tiles still ahead of a hand-walked roll, the last one the destination
     */
    update(game, { currentIndex, selectedIndex, gateBonus, time, ownershipMap = 0, path = [] }) {
      faces.updateCorners(game.loungePool, gateBonus);
      setOwnership(game);
      if (ownershipMap > 0.001) setOwnershipMap(game);
      if (Math.abs(ownershipMap - mapFade) > 0.001 || mapGroup.visible !== ownershipMap > 0.001) {
        mapFade = ownershipMap;
        mapGroup.visible = mapFade > 0.001;
        mapMaterials.forEach((m) => {
          m.opacity = m.userData.base * mapFade;
        });
      }
      setHighlights(currentIndex, selectedIndex);
      glowMat.opacity = 0.12 + 0.1 * (0.5 + 0.5 * Math.sin(time * 3));
      setPath(path);
      if (path.length) {
        const beat = 0.5 + 0.5 * Math.sin(time * 5.5);
        destMat.opacity = 0.22 + 0.3 * beat;
        destRingMat.opacity = 0.6 + 0.4 * beat;
        pathMat.opacity = 0.16 + 0.08 * beat;
      }
    },
    /** Swaps the tile print to the camera's mode: 'overview' (bold) or 'street' (fine). */
    setTextMode(mode) {
      const map = faces.setMode(mode);
      if (topMat.map !== map) {
        topMat.map = map;
        topMat.needsUpdate = true;
      }
    },
    /** Paints the street print ahead of time (call in idle time). */
    prepareStreetText: () => faces.prepare(),
    /** Tile index under a ray, or null. */
    pick(ray) {
      if (!ray.intersectPlane(plane, hit)) return null;
      for (const tile of layout.tiles) if (pointInPolygon(hit.x, hit.z, tile.polygon)) return tile.index;
      return null;
    },
    dispose() {
      faces.dispose();
      topMat.dispose();
      cornerMats.forEach((m) => m.dispose());
      glowMat.dispose();
      pathMat.dispose();
      destMat.dispose();
      destRingMat.dispose();
      mapMaterials.forEach((m) => m.dispose());
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
    },
  };
}
