/* ============================================================================
   TOURIST TRAP — LANDMARK BASE PLINTHS & CONTACT SHADOWS (Patch 4B)
   Every monument stands on a neat sculpted base pad, so nothing looks
   pasted onto bare grass: a stepped stone terrace, a raked sand apron, a
   clipped lawn mound, a shoreline ring framing its water, or a rocky
   outcrop round its foot. A soft contact shadow under the footprint grounds
   it even with shadows switched off.

   Pads are sized from the model's standing footprint (its core bounds),
   never wider than everything the model already covers, so a pad can
   never cross the tile's pie wedge (towering.js fitted those bounds).
   Terraces, aprons and lawns lift the landmark by their own height; shore
   rings and outcrops sit round it at ground level.
   ============================================================================ */

import * as THREE from 'three';
import { paint, rock, sandstone, stone } from '../materials.js';
import { makeCanvas } from '../textures.js';

/** Landmark id → base pad. Anything not listed gets a pad from its biome (BIOME_PLINTH). */
export const PLINTH = {
  // Africa & Middle East
  'el-jem': 'terrace',
  deadvlei: 'sand',
  'victoria-falls': 'outcrop',
  'ait-benhaddou': 'sand',
  baalbek: 'terrace',
  petra: 'outcrop',
  giza: 'sand',
  luxor: 'terrace',
  // Asia
  'ha-long-bay': 'shore',
  'angkor-wat': 'terrace',
  mehrangarh: 'outcrop',
  'golden-temple': 'terrace',
  sigiriya: 'outcrop',
  'great-wall': 'outcrop',
  'fushimi-inari': 'terrace',
  himeji: 'terrace',
  'mt-fuji': 'lawn',
  // Oceania
  'rapa-nui': 'lawn',
  'twelve-apostles': 'shore',
  'milford-sound': 'shore',
  'sydney-opera-house': 'terrace',
  'bora-bora': 'shore',
  // The Americas
  'chichen-itza': 'lawn',
  'angel-falls': 'outcrop',
  'cristo-redentor': 'outcrop',
  iguazu: 'outcrop',
  'machu-picchu': 'outcrop',
  arequipa: 'terrace',
  'isla-del-sol': 'shore',
  yellowstone: 'sand',
  'golden-gate': 'shore',
  'statue-of-liberty': 'shore',
  // Europe
  sagrada_familia: 'terrace',
  stonehenge: 'lawn',
  'cliffs-of-dover': 'shore',
  'mont-saint-michel': 'shore',
  neuschwanstein: 'outcrop',
  acropolis: 'outcrop',
  colosseum: 'terrace',
  'ponte-vecchio': 'shore',
  'st-peters': 'terrace',
};

const BIOME_PLINTH = { desertDunes: 'sand', redClayPan: 'sand', redOutback: 'sand', layeredRedCanyon: 'sand', geothermalBasin: 'sand' };

/** Pad tints per biome (stone, sand, lawn). */
const TINT = {
  stone: { default: [196, 186, 168], desertDunes: [214, 190, 148], redClayPan: [196, 150, 112], sandstoneFort: [206, 168, 120], mossyJungle: [150, 146, 128], mistyAndes: [176, 170, 156], cherryBlossomPeak: [190, 184, 172], mediterraneanStone: [214, 204, 182] },
  sand: { default: [222, 196, 148], redClayPan: [214, 150, 98], redOutback: [196, 108, 62], layeredRedCanyon: [200, 128, 82], geothermalBasin: [214, 206, 186] },
  lawn: { default: 0x5f8a3e, chalkDowns: 0x6f9a48, volcanicGrass: 0x6a8c44, rainforestTepui: 0x3f7a36, cherryBlossomPeak: 0x6d8f4c },
  rock: { default: [128, 122, 114], redClayPan: [150, 96, 70], rainforestTepui: [104, 92, 80], sandstoneFort: [170, 128, 90], mediterraneanStone: [168, 152, 128], savannaGorge: [118, 104, 88] },
};
const tintFor = (table, biome) => table[biome] ?? table.default;

/** Height (site units) a pad lifts its landmark by. */
const LIFT = { terrace: 0.045, sand: 0.018, lawn: 0.026, shore: 0, outcrop: 0 };

/** Patch 5A + Patch 9: real landforms (natural.js) stand on their own ground, no pad. */
const NO_PLINTH = new Set(['angel-falls', 'cristo-redentor', 'bora-bora', 'sigiriya', 'ha-long-bay', 'milford-sound', 'twelve-apostles', 'isla-del-sol', 'deadvlei', 'petra', 'victoria-falls', 'iguazu', 'machu-picchu', 'great-wall', 'mehrangarh', 'cliffs-of-dover', 'mont-saint-michel', 'statue-of-liberty', 'himeji', 'golden-temple', 'fushimi-inari', 'angkor-wat', 'sydney-opera-house', 'rapa-nui', 'ait-benhaddou', 'giza', 'luxor', 'arequipa', 'yellowstone', 'chichen-itza', 'stonehenge', 'neuschwanstein', 'acropolis', 'ponte-vecchio', 'st-peters', 'kilimanjaro', 'uluru', 'matterhorn', 'fitz-roy', 'yosemite', 'lake-louise', 'niagara-falls', 'grand-canyon']);

export function plinthOf(tile) {
  if (tile.kind !== 'attraction') return null;
  if (NO_PLINTH.has(tile.landmarkId)) return null;
  // Patch 5A: the grey outcrop discs read as pasted stones: a lawn apron instead.
  const type = PLINTH[tile.landmarkId] ?? BIOME_PLINTH[tile.biome] ?? 'terrace';
  if (type === 'outcrop') return 'lawn';
  // Patch 5A: the flat beach rings read as pasted hoops round water sites: their own
  // shorelines (banks, quays, beaches) frame the water instead.
  if (type === 'shore') return null;
  return type;
}

let shadowTex = null;
let shadowMat = null;
/** One shared soft radial shadow (dark centre, feathered edge). */
function contactShadowMaterial() {
  if (!shadowMat) {
    const c = makeCanvas(128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
    shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  }
  return shadowMat;
}

export function disposePlinths() {
  shadowTex?.dispose();
  shadowMat?.dispose();
  shadowTex = null;
  shadowMat = null;
}

/** A rounded rectangle slab w × d, h thick, resting on y. */
function roundedSlab(w, d, h, radius) {
  const r = Math.min(radius, w / 2 - 1e-3, d / 2 - 1e-3);
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r);
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d);
  s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const bevel = Math.min(h * 0.35, r * 0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-3, h - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return g;
}

/** A soft-edged elliptical apron: flat top, gently sloped rim (a lathe), unit radius. */
function apron(h) {
  const g = new THREE.LatheGeometry(
    [
      [0.001, h],
      [0.8, h],
      [0.92, h * 0.6],
      [1, 0],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    48,
  );
  return g;
}

/**
 * Lays a base pad (and a contact shadow) under a landmark modelled in `model`'s site frame.
 * @param {THREE.Group} model the landmark's normalised model group
 * @param {string|null} type terrace | sand | lawn | shore | outcrop
 * @param {{core:THREE.Box3, all:THREE.Box3}} bounds measured before the pad
 * @param {string|undefined} biome the tile's biome (pad tints)
 * @returns {number} how far the landmark was lifted (site units)
 */
export function addPlinth(model, type, { core, all }, biome) {
  if (!type) return 0;
  // Patch 5A: a pad never lifts its landmark by more than a twentieth of its height.
  const lift = Math.min(LIFT[type] ?? 0, Math.max(0, core.max.y - core.min.y) * 0.05);
  // Lift what is already there, so it stands on the pad.
  if (lift) for (const child of model.children) child.position.y += lift;
  const cx = (core.min.x + core.max.x) / 2;
  const cz = (core.min.z + core.max.z) / 2;
  const coreW = core.max.x - core.min.x;
  const coreD = core.max.z - core.min.z;
  // Never wider than the model already is (it is fitted inside its wedge).
  const maxW = (Math.min(all.max.x - cx, cx - all.min.x) * 2) * 0.98;
  const maxD = (Math.min(all.max.z - cz, cz - all.min.z) * 2) * 0.98;
  const margin = Math.max(0.05, Math.min(coreW, coreD) * 0.08);
  const w = Math.max(0.1, Math.min(maxW, coreW + margin * 2));
  const d = Math.max(0.1, Math.min(maxD, coreD + margin * 2));
  const add = (geo, mat, y = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(cx, y, cz);
    m.userData.noShadowCast = true;
    m.userData.plinth = true;
    model.add(m);
    return m;
  };

  switch (type) {
    case 'terrace': {
      const mat = stone(tintFor(TINT.stone, biome));
      const edge = stone(tintFor(TINT.stone, biome).map((c) => Math.round(c * 0.86)));
      add(roundedSlab(w, d, lift * 0.55, Math.min(w, d) * 0.06), edge);
      add(roundedSlab(w - margin * 0.9, d - margin * 0.9, lift * 0.45, Math.min(w, d) * 0.05), mat, lift * 0.55);
      break;
    }
    case 'sand': {
      const geo = apron(lift);
      geo.scale(w / 2, 1, d / 2);
      add(geo, sandstone(tintFor(TINT.sand, biome)));
      break;
    }
    case 'lawn': {
      const geo = apron(lift);
      geo.scale(w / 2, 1, d / 2);
      add(geo, paint(tintFor(TINT.lawn, biome), 0.95));
      // A crisp stone kerb round the lawn.
      const kerb = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 4, 48), stone(tintFor(TINT.stone, biome)));
      kerb.rotation.x = Math.PI / 2;
      kerb.scale.set(w / 2, d / 2, 1.6);
      kerb.position.set(cx, 0.004, cz);
      kerb.userData.noShadowCast = true;
      model.add(kerb);
      break;
    }
    case 'shore': {
      // A pale beach ring framing the landmark's water, flush with the ground.
      const ring = new THREE.RingGeometry(0.9, 1, 64, 1);
      ring.rotateX(-Math.PI / 2);
      const W = Math.min(maxW, (all.max.x - all.min.x) * 0.98) / 2;
      const D = Math.min(maxD, (all.max.z - all.min.z) * 0.98) / 2;
      ring.scale(W, 1, D);
      add(ring, paint(0xd9cba4, 0.95), 0.006);
      break;
    }
    case 'outcrop': {
      // Smooth, flattened boulders round the foot (not under the building).
      const mat = rock(tintFor(TINT.rock, biome));
      const n = 7;
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2 + 0.4;
        const rx = (w / 2) * (0.92 + 0.06 * Math.sin(i * 2.3));
        const rz = (d / 2) * (0.92 + 0.06 * Math.cos(i * 1.7));
        const size = Math.min(w, d) * (0.07 + 0.03 * ((i * 37) % 5) / 5);
        const g = new THREE.IcosahedronGeometry(size, 2);
        g.scale(1.4, 0.55, 1);
        g.rotateY(a);
        const m = add(g, mat);
        m.position.set(cx + Math.cos(a) * rx, size * 0.12, cz + Math.sin(a) * rz);
      }
      break;
    }
    default:
      break;
  }

  // Soft contact grounding under the standing footprint.
  const shadow = new THREE.PlaneGeometry(1, 1);
  shadow.rotateX(-Math.PI / 2);
  shadow.scale(Math.min(maxW, coreW * 1.25), 1, Math.min(maxD, coreD * 1.25));
  add(shadow, contactShadowMaterial(), lift + 0.003);
  return lift;
}
