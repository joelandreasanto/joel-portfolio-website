/* ============================================================================
   TOURIST TRAP — SHARED BOARD GEOMETRY
   Maps a parametric board (sides × tilesPerSide) to normalized 2D coordinates.
   Outer polygon apothem = 1, centered on the origin, y axis pointing "down"
   (screen space). The 2D SVG board scales these directly; the Phase 4 world
   maps (x, y) → (x, z) on the table plane.

   Every tile gets a local frame: `angle` rotates local +y to point outward
   (away from the board center), so labels read upright from outside the side.
   ============================================================================ */

const DEG = 180 / Math.PI;

function bandMetrics(sides, tilesPerSide) {
  const sideLength = 2 * Math.tan(Math.PI / sides); // apothem = 1
  if (sides === 4) {
    // Square corners, classic ~1.6 depth : width ratio for edge tiles.
    const edge = sideLength / (tilesPerSide + 2.2);
    const depth = 1.6 * edge;
    return { sideLength, edge, depth, cornerReach: depth };
  }
  // Hexagon: deeper bands keep narrow tiles legible; corners reach 0.75 depth along each edge.
  const reachFactor = 0.75;
  const depthRatio = 1.8;
  const edge = sideLength / (tilesPerSide - 1 + 2 * reachFactor * depthRatio);
  const depth = depthRatio * edge;
  return { sideLength, edge, depth, cornerReach: reachFactor * depth };
}

const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const scale = (a, s) => [a[0] * s, a[1] * s];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
};
const centroid = (pts) => scale(pts.reduce((acc, p) => add(acc, p), [0, 0]), 1 / pts.length);

/**
 * @returns {{
 *   sides:number, tilesPerSide:number, size:number,
 *   bounds:{minX:number,maxX:number,minY:number,maxY:number},
 *   outer:number[][], inner:number[][], depth:number, edge:number,
 *   tiles:{index:number, side:number, slot:number, isCorner:boolean, polygon:number[][],
 *          center:number[], angle:number, outward:number[], tangent:number[],
 *          width:number, height:number, innerEdgeMid:number[], outerEdgeMid:number[]}[]
 * }}
 */
export function computeBoardGeometry(sides, tilesPerSide) {
  const { edge, depth, cornerReach } = bandMetrics(sides, tilesPerSide);
  const circumradius = 1 / Math.cos(Math.PI / sides);
  const theta0 = Math.PI / 2 - Math.PI / sides; // first edge centered straight down
  const step = (2 * Math.PI) / sides;

  const outer = [];
  for (let k = 0; k < sides; k += 1) {
    const a = theta0 + k * step;
    outer.push([Math.cos(a) * circumradius, Math.sin(a) * circumradius]);
  }
  const inner = outer.map((v) => scale(v, 1 - depth));

  const tangents = [];
  const normals = []; // inward unit normals
  for (let k = 0; k < sides; k += 1) {
    tangents.push(norm(sub(outer[(k + 1) % sides], outer[k])));
    const mid = theta0 + (k + 0.5) * step;
    normals.push([-Math.cos(mid), -Math.sin(mid)]);
  }

  const tiles = [];
  for (let k = 0; k < sides; k += 1) {
    const V = outer[k];
    const prev = (k - 1 + sides) % sides;
    // Corner tile around vertex k.
    const A = sub(V, scale(tangents[prev], cornerReach));
    const B = add(V, scale(tangents[k], cornerReach));
    const A2 = add(A, scale(normals[prev], depth));
    const B2 = add(B, scale(normals[k], depth));
    const cornerPoly = sides === 4 ? [A, V, B, inner[k]] : [A, V, B, B2, inner[k], A2];
    const outwardCorner = norm(V);
    tiles.push({
      index: k * tilesPerSide,
      side: k,
      slot: 0,
      isCorner: true,
      polygon: cornerPoly,
      center: centroid(cornerPoly),
      angle: Math.atan2(outwardCorner[1], outwardCorner[0]) * DEG - 90,
      outward: outwardCorner,
      tangent: tangents[k],
      width: cornerReach * 2,
      height: depth,
      innerEdgeMid: inner[k],
      outerEdgeMid: V,
    });

    // Edge tiles along side k.
    const outwardEdge = scale(normals[k], -1);
    const angle = Math.atan2(outwardEdge[1], outwardEdge[0]) * DEG - 90;
    for (let j = 1; j < tilesPerSide; j += 1) {
      const s0 = cornerReach + (j - 1) * edge;
      const P0 = add(V, scale(tangents[k], s0));
      const P1 = add(V, scale(tangents[k], s0 + edge));
      const Q1 = add(P1, scale(normals[k], depth));
      const Q0 = add(P0, scale(normals[k], depth));
      const polygon = [P0, P1, Q1, Q0];
      tiles.push({
        index: k * tilesPerSide + j,
        side: k,
        slot: j,
        isCorner: false,
        polygon,
        center: centroid(polygon),
        angle,
        outward: outwardEdge,
        tangent: tangents[k],
        width: edge,
        height: depth,
        innerEdgeMid: scale(add(Q0, Q1), 0.5),
        outerEdgeMid: scale(add(P0, P1), 0.5),
      });
    }
  }
  tiles.sort((a, b) => a.index - b.index);

  const xs = outer.map((p) => p[0]);
  const ys = outer.map((p) => p[1]);
  return {
    sides,
    tilesPerSide,
    size: sides * tilesPerSide,
    bounds: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
    outer,
    inner,
    depth,
    edge,
    tiles,
  };
}
