/* ============================================================================
   ZEN 3D PARK — REALISTIC 2-3 STORY LANDMARK BUILDINGS & ZEN MONUMENT
   - Matching realistic 2-3 story architectural scale (~22-30m wide, 10-19m high)
   1. Employers:    ETH Zurich Hauptgebäude (forecourt, wings, portico, cupola)
   2. Photo/Video:  Modern 2-story Glass Gallery Pavilion with real portfolio photos
   3. Projects:     Zen Timber & Glass Design Atelier + Forecourt Kinetic Armillary
   4. Travels:      Modern Curved-Roof Glass Airport Terminal, ATC Tower & Airliners
   5. Contact:      Historic Old-City Post Office (Alte Post) + Clock & Yellow Postbox
   6. About Me:     Zen Reflecting Pool, Sculpted Bronze Figure, Armillary & Torii Arch
   ============================================================================ */

import * as THREE from 'three';
import { PARK_BUILDINGS, PARK_MONUMENT } from '../parkConfig.js';
import {
  createDeparturesBoardTexture,
  createClockFaceTexture,
  createSignTexture,
} from './parkMaterials.js';

// Load Joel's real optimized gallery thumbnails so visitors see actual photos inside the Glass Gallery!
const GALLERY_THUMB_URLS = import.meta.glob('../../assets/gallery/**/*.thumb.webp', {
  eager: true,
  import: 'default',
});

function pickGalleryUrls(count = 8) {
  const entries = Object.entries(GALLERY_THUMB_URLS);
  if (entries.length === 0) return [];
  // Prefer a balanced mix across landscape, urban, automotive & life
  const priorityKeys = [
    'peruvian_andes',
    'dunes,_huacachina',
    'louvre,_paris',
    'lightning_strike_i',
    'ferrari_enzo',
    'bugatti_divo',
    'porsche_911_gt3,_como',
    'laguna_de_salinas',
    'pagani_huayra',
    'bison',
  ];
  const picked = [];
  const used = new Set();
  for (const key of priorityKeys) {
    const match = entries.find(([p]) => p.toLowerCase().includes(key));
    if (match && !used.has(match[0])) {
      picked.push(match[1]);
      used.add(match[0]);
      if (picked.length >= count) break;
    }
  }
  for (const [p, url] of entries) {
    if (picked.length >= count) break;
    if (!used.has(p)) {
      picked.push(url);
      used.add(p);
    }
  }
  return picked;
}

export function createParkLabelSprite(text, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 108;
  const ctx = canvas.getContext('2d');
  const r = 28;

  ctx.fillStyle = 'rgba(20, 24, 30, 0.84)';
  ctx.beginPath();
  ctx.moveTo(r + 8, 12);
  ctx.lineTo(504 - r, 12);
  ctx.quadraticCurveTo(504, 12, 504, 12 + r);
  ctx.lineTo(504, 96 - r);
  ctx.quadraticCurveTo(504, 96, 504 - r, 96);
  ctx.lineTo(r + 8, 96);
  ctx.quadraticCurveTo(8, 96, 8, 96 - r);
  ctx.lineTo(8, 12 + r);
  ctx.quadraticCurveTo(8, 12, r + 8, 12);
  ctx.closePath();
  ctx.fill();

  const hex = `#${accentHex.toString(16).padStart(6, '0')}`;
  ctx.strokeStyle = hex;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.arc(46, 54, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 34px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 74, 55);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  );
  sprite.scale.set(9.2, 1.95, 1);
  return { sprite, tex };
}

/**
 * Builds an exact, zero-skew rectangular hipped/mansard roof frustum
 * (avoids CylinderGeometry diagonal shear when scaling non-square roofs).
 */
function createHippedRoofMesh(bottomW, bottomD, topW, topD, height, material) {
  const bw = bottomW * 0.5;
  const bd = bottomD * 0.5;
  const tw = topW * 0.5;
  const td = topD * 0.5;
  const h = height;

  // 4 sloped side faces + 1 flat top deck (CCW outward winding, clean UVs)
  const positions = [
    // Front (+Z)
    -bw, 0, bd,   bw, 0, bd,   tw, h, td,   -tw, h, td,
    // Back (-Z)
    bw, 0, -bd,   -bw, 0, -bd,   -tw, h, -td,   tw, h, -td,
    // Right (+X)
    bw, 0, bd,   bw, 0, -bd,   tw, h, -td,   tw, h, td,
    // Left (-X)
    -bw, 0, -bd,   -bw, 0, bd,   -tw, h, td,   -tw, h, -td,
    // Top (+Y)
    -tw, h, td,   tw, h, td,   tw, h, -td,   -tw, h, -td,
  ];
  const uvs = [
    0, 0,  1, 0,  0.85, 1,  0.15, 1,
    0, 0,  1, 0,  0.85, 1,  0.15, 1,
    0, 0,  1, 0,  0.85, 1,  0.15, 1,
    0, 0,  1, 0,  0.85, 1,  0.15, 1,
    0, 0,  1, 0,  1, 1,     0, 1,
  ];
  const indices = [];
  for (let f = 0; f < 5; f++) {
    const o = f * 4;
    indices.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/* ============================================================================
   1. CLASSICAL UNIVERSITY MAIN BUILDING — EMPLOYERS
   ============================================================================ */
function buildEthMainBuilding(mat, _trackTex, trackMat) {
  const g = new THREE.Group();

  // Monumental raised entrance terrace (Platz / Polyterrasse feel) + wide stone steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(31.0, 1.0, 18.0), mat.sandstoneBase);
  plinth.position.set(0, 0.5, 1.5);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Broad monumental entry stairway descending onto the forecourt (+Z)
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(11.6 + s * 0.7, 0.24, 0.75),
      mat.sandstoneTrim
    );
    step.position.set(0, 0.88 - s * 0.24, 10.8 + s * 0.7);
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }

  // Classical stone balustrade walls flanking the front terrace plaza
  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.82, 0.42), mat.sandstoneTrim);
    wall.position.set(side * 10.2, 1.41, 10.2);
    wall.castShadow = true;
    g.add(wall);

    // Balustrade corner & end stone piers with low boxwood planters
    [6.1, 14.4].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.85), mat.sandstoneTrim);
      pier.position.set(side * px, 1.56, 10.2);
      pier.castShadow = true;
      g.add(pier);
    });

    // Subtle clipped ornamental hedge box along the ETH terrace edge
    const planter = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 1.1), mat.sandstoneBase);
    planter.position.set(side * 10.2, 1.22, 8.9);
    g.add(planter);
    const hedgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b693c, roughness: 0.9 }));
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.58, 0.82), hedgeMat);
    hedge.position.set(side * 10.2, 1.65, 8.9);
    hedge.castShadow = true;
    g.add(hedge);
  });

  // Main 3-story symmetrical sandstone body (left & right wings unified)
  const groundFloor = new THREE.Mesh(new THREE.BoxGeometry(29.2, 3.2, 12.2), mat.sandstoneBase);
  groundFloor.position.set(0, 2.6, -1.0);
  groundFloor.castShadow = true;
  groundFloor.receiveShadow = true;
  g.add(groundFloor);

  const upperFloors = new THREE.Mesh(new THREE.BoxGeometry(28.8, 6.8, 11.8), mat.sandstone);
  upperFloors.position.set(0, 7.6, -1.0);
  upperFloors.castShadow = true;
  upperFloors.receiveShadow = true;
  g.add(upperFloors);

  // Horizontal classical stringcourses & heavy roof cornice
  [4.25, 7.55, 11.05].forEach((cy, idx) => {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(29.8 + (idx === 2 ? 0.5 : 0), idx === 2 ? 0.52 : 0.28, 12.7 + (idx === 2 ? 0.5 : 0)),
      mat.sandstoneTrim
    );
    band.position.set(0, cy, -1.0);
    band.castShadow = true;
    g.add(band);
  });

  // Symmetrical projecting corner wing pavilions (End Risalits — iconic ETH facade feature!)
  [-12.2, 12.2].forEach((wx) => {
    const wingBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 13.8), mat.sandstoneBase);
    wingBase.position.set(wx, 2.6, -0.6);
    wingBase.castShadow = true;
    g.add(wingBase);

    const wingUpper = new THREE.Mesh(new THREE.BoxGeometry(6.2, 7.1, 13.4), mat.sandstone);
    wingUpper.position.set(wx, 7.75, -0.6);
    wingUpper.castShadow = true;
    wingUpper.receiveShadow = true;
    g.add(wingUpper);

    const wingCornice = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.48, 14.0), mat.sandstoneTrim);
    wingCornice.position.set(wx, 11.35, -0.6);
    g.add(wingCornice);

    // Dark slate hipped pavilion roof (exact rectangular frustum, zero skew)
    const wingRoof = createHippedRoofMesh(6.8, 14.0, 2.2, 8.6, 2.1, mat.slateRoof);
    wingRoof.position.set(wx, 11.55, -0.6);
    g.add(wingRoof);
  });

  // Main connecting wing slate roof
  const mainRoof = new THREE.Mesh(new THREE.BoxGeometry(21.5, 1.9, 10.6), mat.slateRoof);
  mainRoof.position.set(0, 12.15, -1.0);
  mainRoof.castShadow = true;
  g.add(mainRoof);

  // Rhythmic Neoclassical Windows across all 3 floors (front facade)
  const windowXs = [-13.4, -11.0, -8.2, -6.2, 6.2, 8.2, 11.0, 13.4];
  windowXs.forEach((wx) => {
    const isEndWing = Math.abs(wx) > 9.5;
    const zFace = isEndWing ? 6.18 : 5.02;

    // Ground floor arched window
    const gWin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.0, 0.18), mat.windowDarkGlass);
    gWin.position.set(wx, 2.55, zFace + 0.08);
    g.add(gWin);

    // 2nd floor tall pedimented window
    const f2Frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.38, 0.2), mat.sandstoneTrim);
    f2Frame.position.set(wx, 5.95, zFace);
    g.add(f2Frame);
    const f2Glass = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.02, 0.24), mat.windowWarmGlass);
    f2Glass.position.set(wx, 5.95, zFace + 0.04);
    g.add(f2Glass);
    const f2Cap = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 0.34), mat.sandstoneTrim);
    f2Cap.position.set(wx, 7.22, zFace + 0.06);
    g.add(f2Cap);

    // 3rd floor arched cornice window
    const f3Frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.95, 0.18), mat.sandstoneTrim);
    f3Frame.position.set(wx, 9.25, zFace);
    g.add(f3Frame);
    const f3Glass = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.65, 0.22), mat.windowDarkGlass);
    f3Glass.position.set(wx, 9.25, zFace + 0.04);
    g.add(f3Glass);
  });

  // Grand Projecting Central Entrance Risalit + Colonnade Portico
  const risalit = new THREE.Mesh(new THREE.BoxGeometry(10.8, 10.5, 4.2), mat.sandstone);
  risalit.position.set(0, 6.25, 4.4);
  risalit.castShadow = true;
  risalit.receiveShadow = true;
  g.add(risalit);

  // Portico floor extension & 6 monumental classical columns
  const porticoFloor = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.0, 3.2), mat.sandstoneTrim);
  porticoFloor.position.set(0, 0.5, 7.8);
  g.add(porticoFloor);

  [-4.4, -2.7, -1.0, 1.0, 2.7, 4.4].forEach((cx) => {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.55, 0.86), mat.sandstoneTrim);
    colBase.position.set(cx, 1.28, 7.75);
    g.add(colBase);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 8.3, 14), mat.sandstoneTrim);
    shaft.position.set(cx, 5.7, 7.75);
    shaft.castShadow = true;
    g.add(shaft);

    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.45, 0.92), mat.sandstoneTrim);
    capital.position.set(cx, 10.0, 7.75);
    g.add(capital);
  });

  // Triple recessed arched entrance portals behind the colonnade
  [-2.6, 0, 2.6].forEach((dx) => {
    const doorRecess = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.6, 0.35), mat.darkBronze);
    doorRecess.position.set(dx, 2.8, 6.45);
    g.add(doorRecess);
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.25, 0.42), mat.windowWarmGlass);
    doorGlass.position.set(dx, 2.8, 6.48);
    g.add(doorGlass);
  });

  // Entablature + Clean Neoclassical Recessed Frieze + Triangular Pediment
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.15, 3.6), mat.sandstoneTrim);
  entablature.position.set(0, 10.75, 6.85);
  entablature.castShadow = true;
  g.add(entablature);

  const friezeRecess = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.52, 0.14), mat.sandstoneBase);
  friezeRecess.position.set(0, 10.75, 8.64);
  g.add(friezeRecess);

  // Sculpted triangular pediment (extruded prism shape)
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-6.0, 0);
  pedShape.lineTo(6.0, 0);
  pedShape.lineTo(0, 2.35);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 3.4, bevelEnabled: false });
  const pediment = new THREE.Mesh(pedGeo, mat.sandstoneTrim);
  pediment.position.set(0, 11.32, 5.15);
  pediment.castShadow = true;
  g.add(pediment);

  // ICONIC CENTRAL ETH CUPOLA (GUSTAV GULL'S DOME) rising proudly above the central hall
  const drumBase = new THREE.Mesh(new THREE.BoxGeometry(9.4, 2.0, 9.4), mat.sandstone);
  drumBase.position.set(0, 12.1, 0.2);
  drumBase.castShadow = true;
  g.add(drumBase);

  const drumBaseTrim = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.35, 9.9), mat.sandstoneTrim);
  drumBaseTrim.position.set(0, 13.15, 0.2);
  g.add(drumBaseTrim);

  // Cylindrical classical stone rotunda drum with clerestory windows
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.35, 2.65, 24), mat.sandstoneTrim);
  drum.position.set(0, 14.55, 0.2);
  drum.castShadow = true;
  g.add(drum);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.55, 0.25), mat.windowWarmGlass);
    win.position.set(Math.sin(a) * 4.2, 14.55, 0.2 + Math.cos(a) * 4.2);
    win.rotation.y = a;
    g.add(win);
  }

  const drumCornice = new THREE.Mesh(new THREE.CylinderGeometry(4.52, 4.35, 0.36, 24), mat.sandstoneTrim);
  drumCornice.position.set(0, 15.95, 0.2);
  g.add(drumCornice);

  // Signature dark oxidized-copper ribbed ETH dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mat.ethCopperDome
  );
  dome.scale.set(1, 1.05, 1);
  dome.position.set(0, 16.0, 0.2);
  dome.castShadow = true;
  g.add(dome);

  // Sculpted copper meridian ribs curving up the dome
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(4.22, 0.08, 6, 18, Math.PI * 0.5),
      mat.darkBronze
    );
    rib.position.set(0, 16.0, 0.2);
    rib.rotation.y = a;
    g.add(rib);
  }

  // Crown lantern cupola + bronze finial spire
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 1.65, 12), mat.sandstoneTrim);
  lantern.position.set(0, 20.95, 0.2);
  lantern.castShadow = true;
  g.add(lantern);

  const lanternCap = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mat.ethCopperDome);
  lanternCap.position.set(0, 21.75, 0.2);
  g.add(lanternCap);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 1.85, 8), mat.warmBrass);
  finial.position.set(0, 23.4, 0.2);
  g.add(finial);

  return g;
}

/* ============================================================================
   2. MODERN GLASS GALLERY PAVILION — PHOTO & VIDEO
   - Full clear panoramic glass front + lit museum interior with Joel's REAL photos!
   ============================================================================ */
function buildGlassGalleryPavilion(mat, trackTex, trackMat) {
  const g = new THREE.Group();

  // Raised travertine museum plinth + wide architectural entrance steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.72, 14.8), mat.sandstoneTrim);
  plinth.position.set(0, 0.36, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.22, 0.72), mat.sandstoneTrim);
    step.position.set(0, 0.56 - s * 0.22, 7.75 + s * 0.68);
    step.receiveShadow = true;
    g.add(step);
  }

  // Warm polished oak museum floor inside the glass pavilion
  const floor = new THREE.Mesh(new THREE.BoxGeometry(23.4, 0.1, 13.0), mat.warmOakFloor);
  floor.position.set(0, 0.74, 0);
  floor.receiveShadow = true;
  g.add(floor);

  // Illuminated Museum Interior Walls (solid back gallery wall + 2 staggered partition walls)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(23.2, 8.2, 0.55), mat.galleryPlaster);
  backWall.position.set(0, 4.85, -6.15);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  g.add(backWall);

  // Subtle architectural stone cladding on exterior rear of the back wall
  const rearShell = new THREE.Mesh(new THREE.BoxGeometry(23.6, 8.4, 0.3), mat.sandstoneBase);
  rearShell.position.set(0, 4.9, -6.55);
  rearShell.castShadow = true;
  g.add(rearShell);

  // Two sleek freestanding interior exhibition walls (angled slightly toward the front glass!)
  [-6.4, 6.4].forEach((px, idx) => {
    const partWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 5.2, 0.34), mat.galleryPlaster);
    partWall.position.set(px, 3.35, 0.45);
    partWall.rotation.y = idx === 0 ? 0.16 : -0.16;
    partWall.castShadow = true;
    partWall.receiveShadow = true;
    g.add(partWall);
  });

  // Load Joel's real portfolio photos onto museum frames inside the gallery!
  const loader = new THREE.TextureLoader();
  const photoUrls = pickGalleryUrls(8);
  const frameConfigs = [
    // Front-facing on the two interior exhibition walls (immediately visible right through the glass!)
    { x: -6.4, y: 3.45, z: 0.68, rotY: 0.16, w: 3.8, h: 2.55 },
    { x: 6.4, y: 3.45, z: 0.68, rotY: -0.16, w: 3.8, h: 2.55 },
    // Grand row of 4 large framed photographs along the illuminated rear gallery wall
    { x: -8.1, y: 4.35, z: -5.82, rotY: 0, w: 3.9, h: 2.65 },
    { x: -2.7, y: 4.35, z: -5.82, rotY: 0, w: 4.4, h: 2.95 },
    { x: 2.7, y: 4.35, z: -5.82, rotY: 0, w: 4.4, h: 2.95 },
    { x: 8.1, y: 4.35, z: -5.82, rotY: 0, w: 3.9, h: 2.65 },
    // Upper mezzanine / second-tier spotlight prints on back wall
    { x: -3.2, y: 7.15, z: -5.82, rotY: 0, w: 3.4, h: 2.1 },
    { x: 3.2, y: 7.15, z: -5.82, rotY: 0, w: 3.4, h: 2.1 },
  ];

  const fallbackPalette = [0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899, 0x6366f1, 0xeab308, 0x14b8a6, 0xf97316];

  frameConfigs.forEach((fc, idx) => {
    const fg = new THREE.Group();
    fg.position.set(fc.x, fc.y, fc.z);
    fg.rotation.y = fc.rotY;

    // Dark bronze gallery frame + archival cream mat
    const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(fc.w + 0.28, fc.h + 0.28, 0.12), mat.darkBronze);
    fg.add(outerFrame);

    const matBoard = new THREE.Mesh(new THREE.BoxGeometry(fc.w + 0.14, fc.h + 0.14, 0.14), mat.galleryPlaster);
    fg.add(matBoard);

    const artMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: photoUrls[idx] ? 0xffffff : fallbackPalette[idx % fallbackPalette.length],
      })
    );
    if (photoUrls[idx]) {
      loader.load(photoUrls[idx], (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        trackTex(tex);
        artMat.map = tex;
        artMat.needsUpdate = true;
      });
    }
    const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(fc.w - 0.16, fc.h - 0.16), artMat);
    artMesh.position.z = 0.085;
    fg.add(artMesh);

    // Subtle brass picture spotlight bar above each frame
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(fc.w * 0.42, 0.08, 0.26), mat.warmBrass);
    lamp.position.set(0, fc.h * 0.5 + 0.28, 0.18);
    fg.add(lamp);

    g.add(fg);
  });

  // Minimalist gallery bench + subtle brass lens sculpture in the center aisle
  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.48, 1.05), mat.cedarWood);
  bench.position.set(0, 1.02, 2.2);
  bench.castShadow = true;
  g.add(bench);

  const sculptPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 1.1), mat.galleryPlaster);
  sculptPlinth.position.set(0, 1.45, -1.6);
  g.add(sculptPlinth);
  const apertureRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 12, 28), mat.warmBrass);
  apertureRing.position.set(0, 2.75, -1.6);
  g.add(apertureRing);

  // Warm recessed interior gallery track light glow
  const galleryLight = new THREE.PointLight(0xfff0d4, 2.2, 26, 1.4);
  galleryLight.position.set(0, 7.6, -1.0);
  g.add(galleryLight);

  // Architectural Bronze-Steel Structural Colonnade & Window Mullions
  const frontColXs = [-11.7, -7.8, -3.9, 0, 3.9, 7.8, 11.7];
  frontColXs.forEach((cx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 8.2, 0.32), mat.darkBronze);
    col.position.set(cx, 4.82, 6.45);
    col.castShadow = true;
    g.add(col);
  });
  [-2.2, 2.1].forEach((sz) => {
    [-11.7, 11.7].forEach((sx) => {
      const sCol = new THREE.Mesh(new THREE.BoxGeometry(0.28, 8.2, 0.28), mat.darkBronze);
      sCol.position.set(sx, 4.82, sz);
      g.add(sCol);
    });
  });

  // Horizontal mid-transom bar dividing the 2-story glass curtain wall
  const frontTransom = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.22, 0.24), mat.darkBronze);
  frontTransom.position.set(0, 5.1, 6.45);
  g.add(frontTransom);

  // Crystal-Clear Glass Curtain Walls (front & both sides — unobstructed view of gallery photos!)
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(23.2, 8.1), mat.clearGlass);
  frontGlass.position.set(0, 4.82, 6.42);
  g.add(frontGlass);

  [-11.68, 11.68].forEach((sx) => {
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 8.1), mat.clearGlass);
    sideGlass.rotation.y = Math.PI / 2;
    sideGlass.position.set(sx, 4.82, 0.15);
    g.add(sideGlass);
  });

  // Sleek cantilevered architectural roof with warm cedar slatted underside & skylight clerestory
  const roofSoffit = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.26, 16.4), mat.cedarWood);
  roofSoffit.position.set(0, 8.95, 0.2);
  roofSoffit.castShadow = true;
  g.add(roofSoffit);

  const roofFascia = new THREE.Mesh(new THREE.BoxGeometry(26.8, 0.65, 16.8), mat.darkBronze);
  roofFascia.position.set(0, 9.4, 0.2);
  roofFascia.castShadow = true;
  g.add(roofFascia);

  // Clerestory roof skylight lantern letting golden sunlight down onto the gallery
  const skylightFrame = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.05, 6.2), mat.darkBronze);
  skylightFrame.position.set(0, 10.22, -0.8);
  g.add(skylightFrame);
  const skylightGlass = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.85, 5.6), mat.windowWarmGlass);
  skylightGlass.position.set(0, 10.28, -0.8);
  g.add(skylightGlass);

  // Subtle architectural gallery sign on the front roof fascia
  const galSignTex = trackTex(createSignTexture('GALLERY · STUDIO', 'PHOTO & VIDEO', '#1f242b', '#f8fafc', '#5eead4'));
  const galSignMat = trackMat(new THREE.MeshStandardMaterial({ map: galSignTex, roughness: 0.45 }));
  const galSign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 0.14), galSignMat);
  galSign.position.set(0, 9.4, 8.66);
  g.add(galSign);

  return { group: g, apertureRing };
}

/* ============================================================================
   3. ZEN TIMBER & GLASS DESIGN ATELIER / OBSERVATORY — PROJECTS
   - Grounded 2.5-story Kengo Kuma × Swiss engineering workshop + kinetic brass sculpture
   ============================================================================ */
function buildProjectsAtelier(mat, trackTex, trackMat) {
  const g = new THREE.Group();

  // Warm honed granite base terrace + wide steps
  const base = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.75, 14.4), mat.carvedGranite);
  base.position.set(0, 0.375, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 0.7), mat.curbStone);
    step.position.set(0, 0.56 - s * 0.24, 7.5 + s * 0.65);
    g.add(step);
  }

  // Ground floor studio volume (granite corner piers + wide sunlit workshop glass)
  const gfCore = new THREE.Mesh(new THREE.BoxGeometry(22.0, 4.1, 11.8), mat.galleryPlaster);
  gfCore.position.set(0, 2.8, -0.4);
  gfCore.castShadow = true;
  g.add(gfCore);

  // Recessed warm sunlit workshop windows across front ground floor
  [-6.8, 0, 6.8].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 0.3), mat.darkBronze);
    frame.position.set(wx, 2.75, 5.55);
    g.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.85, 0.34), mat.windowWarmGlass);
    glass.position.set(wx, 2.75, 5.58);
    g.add(glass);
  });

  // 2nd & 3rd Story Timber-Louvered Innovation Studio Loft (Kengo Kuma Zen aesthetic)
  const upperSlab = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.45, 13.8), mat.cedarWood);
  upperSlab.position.set(0, 5.05, 0);
  upperSlab.castShadow = true;
  g.add(upperSlab);

  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(22.4, 4.9, 12.2), mat.stuccoCream);
  upperBody.position.set(0, 7.72, -0.2);
  upperBody.castShadow = true;
  g.add(upperBody);

  // Continuous panoramic 2nd-floor studio ribbon windows wrapped in vertical cedar louvers
  const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(20.6, 3.3, 12.42), mat.windowWarmGlass);
  upperGlass.position.set(0, 7.75, -0.2);
  g.add(upperGlass);

  // Rhythmic vertical cedar timber screen louvers across the upper facade
  for (let lx = -10.8; lx <= 10.8; lx += 0.9) {
    // Keep center window bay slightly more open so warm studio interior glows through
    if (Math.abs(lx) < 2.4) continue;
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.4, 0.42), mat.cedarWood);
    louver.position.set(lx, 7.72, 6.18);
    louver.castShadow = true;
    g.add(louver);
  }

  // Japanese-inspired double-tiered overhanging slate & cedar hipped roof
  const eaveUnder = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.28, 15.6), mat.cedarWood);
  eaveUnder.position.set(0, 10.22, -0.2);
  eaveUnder.castShadow = true;
  g.add(eaveUnder);

  const mainRoof = createHippedRoofMesh(26.4, 15.8, 12.0, 7.6, 2.35, mat.slateRoof);
  mainRoof.position.set(0, 10.35, -0.2);
  g.add(mainRoof);

  // Glazed Rooftop Engineering Observatory / Skylight Lantern
  const obsBase = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.9, 5.8), mat.darkBronze);
  obsBase.position.set(0, 13.1, -0.2);
  obsBase.castShadow = true;
  g.add(obsBase);

  const obsGlass = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.45, 5.3), mat.windowWarmGlass);
  obsGlass.position.set(0, 13.15, -0.2);
  g.add(obsGlass);

  const obsCap = createHippedRoofMesh(8.8, 6.8, 2.6, 1.8, 1.25, mat.slateRoof);
  obsCap.position.set(0, 14.05, -0.2);
  g.add(obsCap);

  // Subtle Atelier plaque over entrance
  const signTex = trackTex(createSignTexture('DESIGN ATELIER', 'PROJECTS & LAB', '#2d241e', '#fdf6e7', '#f59e0b'));
  const signMat = trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 }));
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.9, 0.14), signMat);
  sign.position.set(0, 5.15, 6.95);
  g.add(sign);

  // Forecourt Kinetic Sculpture: Shallow Granite Mirror Basin + Rotating Brass Geodesic/Armillary
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.34, 24), mat.carvedGranite);
  basin.position.set(0, 0.17, 11.2);
  basin.receiveShadow = true;
  g.add(basin);

  const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.08, 24), mat.fountainWater);
  basinWater.position.set(0, 0.32, 11.2);
  g.add(basinWater);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 1.55, 12), mat.darkBronze);
  ped.position.set(0, 1.05, 11.2);
  ped.castShadow = true;
  g.add(ped);

  const kineticGroup = new THREE.Group();
  kineticGroup.position.set(0, 3.15, 11.2);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.065, 10, 36), mat.warmBrass);
  kineticGroup.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 10, 32), mat.warmBrass);
  ring2.rotation.x = Math.PI / 3;
  ring2.rotation.y = Math.PI / 4;
  kineticGroup.add(ring2);
  const corePoly = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.48, 0),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x0f766e,
        emissiveIntensity: 0.25,
        roughness: 0.2,
        metalness: 0.65,
      })
    )
  );
  corePoly.castShadow = true;
  kineticGroup.add(corePoly);
  g.add(kineticGroup);

  return { group: g, kineticGroup, ring2 };
}

/* ============================================================================
   4. MODERN GLASS AIRPORT TERMINAL + ATC TOWER + JETBRIDGE AIRLINER — TRAVELS
   ============================================================================ */
function buildRealisticAirliner(mat, trackMat, showGear = true) {
  const plane = new THREE.Group();
  const bodyWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.26, metalness: 0.28 }));
  const bellyGrey = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.42 }));
  const swissRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36 }));
  const cockpitGlass = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.12, metalness: 0.78 }));

  // Sleek tapered fuselage
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 10.6, 18), bodyWhite);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.castShadow = true;
  plane.add(fuselage);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 12), bodyWhite);
  nose.scale.set(1, 0.92, 2.15);
  nose.position.z = 5.3;
  plane.add(nose);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.34, 0.68), cockpitGlass);
  cockpit.position.set(0, 0.38, 5.85);
  cockpit.rotation.x = 0.22;
  plane.add(cockpit);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.82, 3.6, 16), bodyWhite);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.z = -7.1;
  plane.add(tailCone);

  // Swept main wings with upturned winglets
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 1.9), bellyGrey);
    wing.position.set(side * 3.6, -0.22, -0.2);
    wing.rotation.y = side * -0.34;
    wing.rotation.z = side * 0.05;
    wing.castShadow = true;
    plane.add(wing);

    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.65), swissRed);
    winglet.position.set(side * 6.85, 0.38, -1.35);
    winglet.rotation.z = side * -0.22;
    plane.add(winglet);

    // Underwing turbofan engine nacelle
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.65, 14), bellyGrey);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(side * 2.55, -0.68, 0.45);
    eng.castShadow = true;
    plane.add(eng);

    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 14), cockpitGlass);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(side * 2.55, -0.68, 1.26);
    plane.add(intake);

    // Horizontal tailplane stabilizer
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.95), bellyGrey);
    hStab.position.set(side * 1.4, 0.12, -7.2);
    hStab.rotation.y = side * -0.3;
    plane.add(hStab);
  });

  // Swept vertical tailfin with Swiss red accent (sweeping gracefully backward toward tail tip)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(2.4, 0);
  finShape.lineTo(2.65, 2.75);
  finShape.lineTo(1.55, 2.75);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.14, bevelEnabled: false });
  const tailFin = new THREE.Mesh(finGeo, swissRed);
  tailFin.rotation.y = Math.PI / 2;
  tailFin.position.set(-0.07, 0.35, -5.65);
  tailFin.castShadow = true;
  plane.add(tailFin);

  // Subtle landing gear struts (only on parked airliner)
  if (showGear) {
    [
      [0, -1.25, 4.2],
      [-1.4, -1.25, -0.3],
      [1.4, -1.25, -0.3],
    ].forEach(([gx, gy, gz]) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 8), mat.darkBronze);
      strut.position.set(gx, gy + 0.25, gz);
      plane.add(strut);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 12), mat.darkBronze);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(gx, gy - 0.18, gz);
      plane.add(wheel);
    });
  }

  return plane;
}

function buildModernAirportTerminal(mat, trackTex, trackMat) {
  const g = new THREE.Group();

  // Wide elevated terminal concourse deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(30.0, 0.55, 14.5), mat.carvedGranite);
  deck.position.set(0, 0.275, 0);
  deck.receiveShadow = true;
  g.add(deck);

  // Visible Bright Interior Concourse Hall (floor, rear concourse wall, upper mezzanine, check-in desks & departures board!)
  const interiorFloor = new THREE.Mesh(new THREE.BoxGeometry(27.0, 0.1, 11.4), mat.plazaStone);
  interiorFloor.position.set(0, 0.58, -0.6);
  g.add(interiorFloor);

  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(27.2, 8.8, 0.6), mat.galleryPlaster);
  rearWall.position.set(0, 4.9, -6.2);
  rearWall.castShadow = true;
  g.add(rearWall);

  // Upper 2nd-floor interior departures mezzanine walkway visible through the glass
  const mezz = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.38, 4.6), mat.sandstoneTrim);
  mezz.position.set(0, 4.65, -3.7);
  g.add(mezz);
  const mezzRail = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.95, 0.08), mat.clearGlass);
  mezzRail.position.set(0, 5.3, -1.45);
  g.add(mezzRail);

  // Check-in counters along ground concourse
  [-7.5, -2.5, 2.5, 7.5].forEach((cx) => {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.3), mat.darkBronze);
    desk.position.set(cx, 1.15, -2.4);
    g.add(desk);
  });

  // Glowing ZRH Departures Board prominently visible right through the glass front!
  const depTex = trackTex(createDeparturesBoardTexture());
  const depMat = trackMat(new THREE.MeshBasicMaterial({ map: depTex }));
  const depBoard = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.85), depMat);
  depBoard.position.set(0, 6.75, -5.82);
  g.add(depBoard);

  // Warm interior terminal illumination
  const termLight = new THREE.PointLight(0xfff1dc, 2.0, 28, 1.4);
  termLight.position.set(0, 7.6, -1.2);
  g.add(termLight);

  // Panoramic Outward-Canted Glass Curtain Wall Facade + Aluminum Mullions
  const glassFront = new THREE.Mesh(new THREE.PlaneGeometry(27.2, 8.8), mat.airportGlass);
  glassFront.position.set(0, 4.95, 5.2);
  glassFront.rotation.x = -0.11;
  g.add(glassFront);

  // Vertical & horizontal sleek brushed-aluminum curtain-wall mullions
  for (let mx = -13.5; mx <= 13.5; mx += 3.0) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 8.95, 0.24), mat.brushedAlum);
    mullion.position.set(mx, 4.95, 5.24);
    mullion.rotation.x = -0.11;
    g.add(mullion);
  }
  [3.0, 5.6, 8.2].forEach((my) => {
    const zOff = 5.24 + (my - 4.95) * 0.11;
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(27.4, 0.16, 0.22), mat.brushedAlum);
    hBar.position.set(0, my, zOff);
    g.add(hBar);
  });

  // Side glass curtain walls
  [-13.55, 13.55].forEach((sx) => {
    const sGlass = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 8.8), mat.airportGlass);
    sGlass.rotation.y = Math.PI / 2;
    sGlass.position.set(sx, 4.95, -0.5);
    g.add(sGlass);
  });

  // Curbside Glass Drop-off Canopy + Main Sliding Glass Entry Portal
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.22, 3.6), mat.brushedAlum);
  canopy.position.set(0, 3.85, 6.75);
  canopy.castShadow = true;
  g.add(canopy);
  [-5.2, 5.2].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.4, 10), mat.brushedAlum);
    post.position.set(px, 2.15, 8.2);
    g.add(post);
  });

  const signTex = trackTex(createSignTexture('TERMINAL · TRAVELS', 'INTERNATIONAL DEPARTURES', '#16202e', '#f8fafc', '#34d399'));
  const signMat = trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }));
  const termSign = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.0, 0.14), signMat);
  termSign.position.set(0, 4.45, 8.55);
  g.add(termSign);

  // Sweeping Curved Wing-Shaped Architectural Terminal Roof (Brushed Aluminum top + Warm Cedar soffit)
  const wingCurveSegs = 7;
  for (let i = 0; i < wingCurveSegs; i++) {
    const t = i / (wingCurveSegs - 1); // 0 = rear (-Z), 1 = soaring front cantilever (+Z)
    const zPos = -7.6 + t * 15.8;
    const archY = 9.2 + Math.sin(t * Math.PI * 0.78) * 1.45 + t * 0.65;
    const slope = Math.cos(t * Math.PI * 0.78) * 0.18;
    const segTop = new THREE.Mesh(new THREE.BoxGeometry(31.4, 0.42, 2.75), mat.brushedAlum);
    segTop.position.set(0, archY, zPos);
    segTop.rotation.x = -slope;
    segTop.castShadow = true;
    g.add(segTop);

    const segCedar = new THREE.Mesh(new THREE.BoxGeometry(30.8, 0.16, 2.68), mat.cedarWood);
    segCedar.position.set(0, archY - 0.26, zPos);
    segCedar.rotation.x = -slope;
    g.add(segCedar);
  }

  // Sculptural Y/V-Shaped Architectural Support Piers along the front overhang
  [-11.5, -6.9, 6.9, 11.5].forEach((vx) => {
    const basePier = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.6, 10), mat.brushedAlum);
    basePier.position.set(vx, 1.8, 7.2);
    basePier.castShadow = true;
    g.add(basePier);
    [-1, 1].forEach((armDir) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 7.5, 8), mat.brushedAlum);
      arm.position.set(vx + armDir * 0.95, 6.5, 7.2);
      arm.rotation.z = armDir * -0.26;
      arm.castShadow = true;
      g.add(arm);
    });
  });

  // Modern Air Traffic Control Tower rising cleanly behind the right terminal wing
  const towerX = 11.8;
  const towerZ = -7.6;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.85, 14.5, 16), mat.sandstoneTrim);
  shaft.position.set(towerX, 7.25, towerZ);
  shaft.castShadow = true;
  g.add(shaft);

  const deckRing = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.25, 0.45, 16), mat.brushedAlum);
  deckRing.position.set(towerX, 14.65, towerZ);
  g.add(deckRing);

  // Angled panoramic tinted glass ATC control cab
  const cabGlass = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 1.95, 2.15, 16), mat.windowDarkGlass);
  cabGlass.position.set(towerX, 15.9, towerZ);
  cabGlass.castShadow = true;
  g.add(cabGlass);

  const cabRoof = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.7, 0.42, 16), mat.brushedAlum);
  cabRoof.position.set(towerX, 17.15, towerZ);
  cabRoof.castShadow = true;
  g.add(cabRoof);

  // Radar radome & rotating scanner bar
  const radome = new THREE.Mesh(new THREE.SphereGeometry(0.82, 14, 10), mat.galleryPlaster);
  radome.position.set(towerX - 0.6, 17.9, towerZ);
  g.add(radome);

  const radarPivot = new THREE.Group();
  radarPivot.position.set(towerX + 0.85, 18.15, towerZ);
  const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.2, 8), mat.darkBronze);
  radarMast.position.y = -0.3;
  radarPivot.add(radarMast);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.24, 0.22), mat.brushedAlum);
  radarBar.position.y = 0.28;
  radarPivot.add(radarBar);
  g.add(radarPivot);

  // Glazed Passenger Jetbridge + Realistic Parked Commercial Airliner on the left concourse side
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.85, 1.65), mat.brushedAlum);
  bridge.position.set(-16.2, 3.3, -1.8);
  bridge.rotation.y = 0.28;
  bridge.castShadow = true;
  g.add(bridge);
  const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 1.72), mat.airportGlass);
  bridgeGlass.position.set(-16.2, 3.35, -1.8);
  bridgeGlass.rotation.y = 0.28;
  g.add(bridgeGlass);

  const parkedPlane = buildRealisticAirliner(mat, trackMat);
  parkedPlane.position.set(-21.2, 1.55, -2.5);
  parkedPlane.rotation.y = 2.48;
  parkedPlane.scale.setScalar(0.86);
  g.add(parkedPlane);

  return { group: g, radarPivot };
}

/* ============================================================================
   5. HISTORIC OLD-CITY POST OFFICE (ALTE POST) — CONTACT
   - 3-story European/Zurich Altstadt civic building: sandstone ground arcade,
     ochre-cream stucco, shuttered windows, terracotta mansard roof, ticking
     gold-rimmed clock gable & classic Swiss yellow Post mailbox!
   ============================================================================ */
function buildOldCityPostOffice(mat, trackTex, trackMat) {
  const g = new THREE.Group();

  // Raised granite street plinth + entrance steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.65, 13.0), mat.carvedGranite);
  plinth.position.set(0, 0.325, 0);
  plinth.receiveShadow = true;
  g.add(plinth);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.6 + s * 0.4, 0.22, 0.68), mat.curbStone);
    step.position.set(0, 0.54 - s * 0.22, 6.8 + s * 0.65);
    g.add(step);
  }

  // Ground-floor rusticated sandstone base
  const gfBody = new THREE.Mesh(new THREE.BoxGeometry(21.4, 3.85, 11.8), mat.sandstoneBase);
  gfBody.position.set(0, 2.55, 0);
  gfBody.castShadow = true;
  gfBody.receiveShadow = true;
  g.add(gfBody);

  // 2nd & 3rd floor warm Zurich Altstadt ochre-cream stucco facade
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(21.2, 6.3, 11.6), mat.stuccoCream);
  upperBody.position.set(0, 7.6, 0);
  upperBody.castShadow = true;
  upperBody.receiveShadow = true;
  g.add(upperBody);

  // Molded sandstone stringcourses & eaves cornice
  [4.55, 7.72, 10.82].forEach((cy, idx) => {
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(22.0 + (idx === 2 ? 0.6 : 0), idx === 2 ? 0.46 : 0.26, 12.3 + (idx === 2 ? 0.6 : 0)),
      mat.sandstoneTrim
    );
    trim.position.set(0, cy, 0);
    trim.castShadow = true;
    g.add(trim);
  });

  // Dressed sandstone corner quoins along all 4 vertical edges
  [-10.55, 10.55].forEach((qx) => {
    [-5.75, 5.75].forEach((qz) => {
      for (let qy = 5.1; qy <= 10.2; qy += 0.95) {
        const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.68), mat.sandstoneTrim);
        quoin.position.set(qx, qy, qz);
        g.add(quoin);
      }
    });
  });

  // Ground-floor arched post-office arcade (central oak double doors + 4 arched counter windows)
  const bayXs = [-7.6, -3.8, 0, 3.8, 7.6];
  bayXs.forEach((bx) => {
    const isDoor = bx === 0;
    // Stone arch surround
    const surround = new THREE.Mesh(
      new THREE.BoxGeometry(isDoor ? 2.85 : 2.3, isDoor ? 3.55 : 2.65, 0.34),
      mat.sandstoneTrim
    );
    surround.position.set(bx, isDoor ? 2.42 : 2.65, 5.9);
    g.add(surround);

    if (isDoor) {
      // Grand arched oak double doors + brass handles + semicircular fanlight transom
      const oakDoor = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.95, 0.42), mat.darkTimber);
      oakDoor.position.set(0, 2.12, 5.92);
      g.add(oakDoor);
      const fanShape = new THREE.Shape();
      fanShape.absarc(0, 0, 1.12, 0, Math.PI, false);
      fanShape.closePath();
      const fanGeo = new THREE.ExtrudeGeometry(fanShape, { depth: 0.36, bevelEnabled: false });
      const fanlight = new THREE.Mesh(fanGeo, mat.windowWarmGlass);
      fanlight.position.set(0, 3.55, 5.74);
      g.add(fanlight);
      [-0.25, 0.25].forEach((hx) => {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.14), mat.warmBrass);
        handle.position.set(hx, 1.95, 6.18);
        g.add(handle);
      });
    } else {
      const archWin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 2.2, 0.4), mat.windowWarmGlass);
      archWin.position.set(bx, 2.65, 5.92);
      g.add(archWin);
    }

    // 2nd & 3rd floor tall multi-pane windows with heritage dark-green wooden shutters
    [6.12, 9.22].forEach((wy, floorIdx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.15, 0.2), mat.sandstoneTrim);
      frame.position.set(bx, wy, 5.84);
      g.add(frame);

      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 1.85, 0.24),
        floorIdx === 0 ? mat.windowWarmGlass : mat.windowDarkGlass
      );
      glass.position.set(bx, wy, 5.86);
      g.add(glass);

      // Left & right folded heritage green shutters
      [-1.08, 1.08].forEach((shOff) => {
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.95, 0.12), mat.shutterGreen);
        shutter.position.set(bx + shOff, wy, 5.9);
        shutter.castShadow = true;
        g.add(shutter);
      });

      // Wrought-iron Juliet balcony on center 2nd floor window
      if (bx === 0 && floorIdx === 0) {
        const balcSlab = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.22, 0.95), mat.sandstoneTrim);
        balcSlab.position.set(0, 4.98, 6.22);
        g.add(balcSlab);
        const balcRail = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.85, 0.08), mat.darkBronze);
        balcRail.position.set(0, 5.5, 6.65);
        g.add(balcRail);
      }
    });
  });

  // Historic "ALTE POST" carved frieze sign above the entrance
  const postSignTex = trackTex(createSignTexture('ALTE POST', 'CONTACT · MESSAGES', '#26362c', '#faf3e0', '#f5c518'));
  const postSignMat = trackMat(new THREE.MeshStandardMaterial({ map: postSignTex, roughness: 0.48 }));
  const postSign = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.95, 0.15), postSignMat);
  postSign.position.set(0, 4.55, 6.22);
  g.add(postSign);

  // Steep European Terracotta Tile Mansard Hipped Roof (exact rectangular frustum, zero skew)
  const roof = createHippedRoofMesh(22.4, 12.6, 14.2, 5.4, 3.85, mat.terracottaRoof);
  roof.position.set(0, 11.0, 0);
  g.add(roof);

  // Ridge cresting in dark bronze along the flat mansard top
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.24, 0.3), mat.darkBronze);
  ridge.position.set(0, 14.94, 0);
  g.add(ridge);

  // 4 Attic Dormers cleanly emerging from the front terracotta roof slope
  [-7.6, -4.4, 4.4, 7.6].forEach((dx) => {
    const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.8, 2.5), mat.stuccoCream);
    dormer.position.set(dx, 12.15, 5.05);
    dormer.castShadow = true;
    g.add(dormer);
    const dWin = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.16, 0.16), mat.windowWarmGlass);
    dWin.position.set(dx, 12.15, 6.28);
    g.add(dWin);
    const dCap = createHippedRoofMesh(1.82, 2.72, 0.3, 0.7, 0.85, mat.ethCopperDome);
    dCap.position.set(dx, 13.05, 5.08);
    g.add(dCap);
  });

  // Central Baroque/Swiss Clock Gable sitting cleanly proud of the front roof slope (zero roof clipping!)
  const gable = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.35, 2.6), mat.sandstoneTrim);
  gable.position.set(0, 12.68, 5.15);
  gable.castShadow = true;
  g.add(gable);

  const archShape = new THREE.Shape();
  archShape.absarc(0, 0, 2.2, 0, Math.PI, false);
  archShape.closePath();
  const archGeo = new THREE.ExtrudeGeometry(archShape, { depth: 2.62, bevelEnabled: false });
  const gableArch = new THREE.Mesh(archGeo, mat.sandstoneTrim);
  gableArch.position.set(0, 14.34, 3.84);
  gableArch.castShadow = true;
  g.add(gableArch);

  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.22, 24), mat.warmBrass);
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(0, 13.2, 6.5);
  g.add(clockRim);

  const clockTex = trackTex(createClockFaceTexture());
  const clockFaceMat = trackMat(new THREE.MeshBasicMaterial({ map: clockTex }));
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(1.12, 24), clockFaceMat);
  clockFace.position.set(0, 13.2, 6.62);
  g.add(clockFace);

  // Live animated clock hands
  const clockHandMin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.84, 0.05), mat.darkBronze);
  clockHandMin.geometry.translate(0, 0.34, 0);
  clockHandMin.position.set(0, 13.2, 6.66);
  g.add(clockHandMin);

  const clockHandHour = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.05), mat.darkBronze);
  clockHandHour.geometry.translate(0, 0.22, 0);
  clockHandHour.position.set(0, 13.2, 6.68);
  g.add(clockHandHour);

  // Sculpted Gilded Post-Horn Emblem atop the clock gable arch
  const hornRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.095, 10, 22), mat.warmBrass);
  hornRing.position.set(0, 17.05, 5.95);
  g.add(hornRing);
  const hornBell = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.68, 10), mat.warmBrass);
  hornBell.rotation.z = -Math.PI / 2;
  hornBell.position.set(0.7, 17.05, 5.95);
  g.add(hornBell);

  // Vintage Brass Wall Lanterns flanking the oak entrance doors
  [-1.85, 1.85].forEach((lx) => {
    const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat.lanternGlow);
    sconce.position.set(lx, 3.35, 6.32);
    g.add(sconce);
  });

  // Classic Swiss Yellow Post Mailbox (Briefkasten) on cast-iron stand right beside the front steps!
  const boxGroup = new THREE.Group();
  boxGroup.position.set(4.1, 0, 7.6);
  const mbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.35, 8), mat.darkBronze);
  mbPost.position.y = 0.68;
  mbPost.castShadow = true;
  boxGroup.add(mbPost);
  const mbBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.54), mat.swissPostYellow);
  mbBody.position.y = 1.62;
  mbBody.castShadow = true;
  boxGroup.add(mbBody);
  const mbCap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 0.6), mat.darkBronze);
  mbCap.position.y = 2.1;
  boxGroup.add(mbCap);
  const mbSlot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.08), mat.darkBronze);
  mbSlot.position.set(0, 1.86, 0.26);
  boxGroup.add(mbSlot);
  g.add(boxGroup);

  return { group: g, clockHandMin, clockHandHour };
}

/* ============================================================================
   6. ABOUT ME — ZEN SCULPTURAL MONUMENT, REFLECTING POOL & TORII ARCH
   ============================================================================ */
function buildAboutMeMonument(mat, trackMat) {
  const g = new THREE.Group();

  // Outer raked Zen gravel circle framing the sanctuary
  const zenBed = new THREE.Mesh(
    new THREE.CylinderGeometry(PARK_MONUMENT.gardenRadius, PARK_MONUMENT.gardenRadius + 0.3, 0.12, 48),
    mat.zenGravel
  );
  zenBed.position.y = 0.06;
  zenBed.receiveShadow = true;
  g.add(zenBed);

  const outerCurb = new THREE.Mesh(
    new THREE.TorusGeometry(PARK_MONUMENT.gardenRadius, 0.16, 8, 48),
    mat.curbStone
  );
  outerCurb.rotation.x = Math.PI / 2;
  outerCurb.position.y = 0.14;
  g.add(outerCurb);

  // Shallow Circular Granite Reflecting Pool
  const poolRim = new THREE.Mesh(
    new THREE.TorusGeometry(PARK_MONUMENT.basinRadius, 0.24, 10, 40),
    mat.carvedGranite
  );
  poolRim.rotation.x = Math.PI / 2;
  poolRim.position.y = 0.26;
  poolRim.castShadow = true;
  g.add(poolRim);

  const poolWater = new THREE.Mesh(
    new THREE.CylinderGeometry(PARK_MONUMENT.basinRadius - 0.15, PARK_MONUMENT.basinRadius - 0.15, 0.14, 36),
    mat.fountainWater
  );
  poolWater.position.y = 0.2;
  poolWater.receiveShadow = true;
  g.add(poolWater);

  // Carved stone stepping slab approaching the pool from the north (-Z toward plaza)
  const approachSlab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 3.2), mat.plazaStone);
  approachSlab.position.set(0, 0.09, -PARK_MONUMENT.basinRadius - 1.5);
  approachSlab.receiveShadow = true;
  g.add(approachSlab);

  // Tiered Octagonal Carved Granite & Sandstone Sculpture Pedestal
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.75, 0.55, 8), mat.carvedGranite);
  step1.position.y = 0.42;
  step1.castShadow = true;
  g.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.95, 1.45, 8), mat.sandstoneTrim);
  step2.position.y = 1.42;
  step2.castShadow = true;
  g.add(step2);

  const capPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.6, 0.22, 8), mat.carvedGranite);
  capPlate.position.y = 2.22;
  g.add(capPlate);

  // Sculpted Brushed-Bronze & Alabaster Contemplative Figure / Explorer Statue
  const bronzeStatueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8a6d46,
      roughness: 0.34,
      metalness: 0.72,
    })
  );
  const alabasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.45,
      metalness: 0.08,
    })
  );

  // Draped sculptural base column + abstract modernist explorer figure reaching subtly skyward
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.92, 2.15, 14), bronzeStatueMat);
  robe.position.y = 3.38;
  robe.castShadow = true;
  g.add(robe);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10), bronzeStatueMat);
  shoulders.scale.set(1.22, 0.75, 0.72);
  shoulders.position.y = 4.48;
  shoulders.castShadow = true;
  g.add(shoulders);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), alabasterMat);
  head.scale.set(0.92, 1.12, 0.96);
  head.position.set(0, 5.18, 0.04);
  head.castShadow = true;
  g.add(head);

  // Graceful sculptural compass / glowing teal crystal held aloft in front of the figure
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5eead4,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.42,
        roughness: 0.16,
        metalness: 0.45,
      })
    )
  );
  crystal.position.set(0, 4.55, -0.78);
  g.add(crystal);

  // Gently Orbiting Gilded Celestial Armillary Rings framing the statue
  const armillaryPivot = new THREE.Group();
  armillaryPivot.position.set(0, 4.4, 0);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.065, 10, 44), mat.warmBrass);
  outerRing.rotation.x = 0.42;
  armillaryPivot.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.05, 10, 40), mat.warmBrass);
  innerRing.rotation.y = Math.PI / 3;
  innerRing.rotation.x = -0.35;
  armillaryPivot.add(innerRing);

  g.add(armillaryPivot);

  // Traditional Vermilion & Cedar Japanese Torii Garden Arch framing the statue from behind (+Z)
  const torii = new THREE.Group();
  torii.position.set(0, 0, 6.4);
  [-3.2, 3.2].forEach((tx) => {
    const stoneFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.9, 10), mat.darkBronze);
    stoneFoot.position.set(tx, 0.45, 0);
    torii.add(stoneFoot);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 6.6, 12), mat.vermilionWood);
    pillar.position.set(tx, 3.6, 0);
    pillar.castShadow = true;
    torii.add(pillar);
  });

  // Lower tie beam (nuki)
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.36, 0.32), mat.vermilionWood);
  nuki.position.set(0, 5.55, 0);
  nuki.castShadow = true;
  torii.add(nuki);

  // Upper lintel (kasagi) + curved dark-slate cap
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.46, 0.52), mat.vermilionWood);
  kasagi.position.set(0, 6.85, 0);
  kasagi.castShadow = true;
  torii.add(kasagi);

  const kasagiCap = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.24, 0.64), mat.darkBronze);
  kasagiCap.position.set(0, 7.18, 0);
  torii.add(kasagiCap);

  // Subtle vertical center tablet (gakuzuka)
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.15, 0.26), mat.darkBronze);
  tablet.position.set(0, 6.2, 0);
  torii.add(tablet);

  g.add(torii);

  return { group: g, armillaryPivot, innerRing, crystal };
}

/* ============================================================================
   MAIN BUILDER — PLACES ALL 5 BUILDINGS + ABOUT MONUMENT + CRUISING JET + LABELS
   ============================================================================ */
export function createParkBuildings(scene, mat, shortLabels, trackTex, trackMat) {
  const clickableMeshes = [];
  const labelTextures = [];
  const labelSprites = [];

  const markClickable = (obj, id) => {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData = { buildingId: id };
        clickableMeshes.push(child);
      }
    });
  };

  const addLabel = (x, y, z, id, color) => {
    const { sprite, tex } = createParkLabelSprite(shortLabels[id] || id, color);
    sprite.position.set(x, y, z);
    scene.add(sprite);
    labelTextures.push(tex);
    labelSprites.push({ sprite, id, color });
  };

  let apertureRing = null;
  let kineticGroup = null;
  let kineticRing2 = null;
  let radarPivot = null;
  let clockHandMin = null;
  let clockHandHour = null;

  PARK_BUILDINGS.forEach((b) => {
    let built;
    let labelY = 16.5;

    if (b.id === 'employers') {
      built = buildEthMainBuilding(mat, trackTex, trackMat);
      labelY = 25.6;
    } else if (b.id === 'photography') {
      const res = buildGlassGalleryPavilion(mat, trackTex, trackMat);
      built = res.group;
      apertureRing = res.apertureRing;
      labelY = 13.6;
    } else if (b.id === 'projects') {
      const res = buildProjectsAtelier(mat, trackTex, trackMat);
      built = res.group;
      kineticGroup = res.kineticGroup;
      kineticRing2 = res.ring2;
      labelY = 17.5;
    } else if (b.id === 'travels') {
      const res = buildModernAirportTerminal(mat, trackTex, trackMat);
      built = res.group;
      radarPivot = res.radarPivot;
      labelY = 20.6;
    } else {
      const res = buildOldCityPostOffice(mat, trackTex, trackMat);
      built = res.group;
      clockHandMin = res.clockHandMin;
      clockHandHour = res.clockHandHour;
      labelY = 18.2;
    }

    built.position.set(b.x, 0, b.z);
    built.rotation.y = b.facingYaw;
    markClickable(built, b.id);
    scene.add(built);
    addLabel(b.x, labelY, b.z, b.id, b.color);
  });

  // About Me Zen Sculptural Monument on the South Sanctuary
  const mon = buildAboutMeMonument(mat, trackMat);
  mon.group.position.set(PARK_MONUMENT.x, 0, PARK_MONUMENT.z);
  markClickable(mon.group, PARK_MONUMENT.id);
  scene.add(mon.group);
  addLabel(PARK_MONUMENT.x, 9.2, PARK_MONUMENT.z, PARK_MONUMENT.id, PARK_MONUMENT.color);

  // Graceful Distant Airliner cruising peacefully high across the golden-hour sky
  const skyPlanePivot = new THREE.Group();
  skyPlanePivot.position.set(0, 62, 0);
  const skyPlane = buildRealisticAirliner(mat, trackMat, false);
  skyPlane.scale.setScalar(0.82);
  skyPlane.position.set(138, 0, 0);
  skyPlane.rotation.z = 0.14; // Gentle bank toward the center of the park
  skyPlanePivot.add(skyPlane);
  scene.add(skyPlanePivot);

  return {
    clickableMeshes,
    update(tSec) {
      if (apertureRing) {
        apertureRing.rotation.y = tSec * 0.45;
      }
      if (kineticGroup) {
        kineticGroup.rotation.y = tSec * 0.36;
        if (kineticRing2) kineticRing2.rotation.z = tSec * 0.52;
      }
      if (radarPivot) {
        radarPivot.rotation.y = tSec * 1.4;
      }
      if (clockHandMin && clockHandHour) {
        // Real local time on the Old City Post Office clock!
        const now = new Date();
        const mins = now.getMinutes() + now.getSeconds() / 60;
        const hrs = (now.getHours() % 12) + mins / 60;
        clockHandMin.rotation.z = -(mins / 60) * Math.PI * 2;
        clockHandHour.rotation.z = -(hrs / 12) * Math.PI * 2;
      }
      if (mon.armillaryPivot) {
        mon.armillaryPivot.rotation.y = tSec * 0.28;
        mon.innerRing.rotation.z = -tSec * 0.36;
        mon.crystal.rotation.y = tSec * 0.75;
        mon.crystal.position.y = 4.55 + Math.sin(tSec * 1.8) * 0.1;
      }
      skyPlanePivot.rotation.y = -tSec * 0.042;
    },
    dispose() {
      labelTextures.forEach((t) => t.dispose());
      labelSprites.forEach(({ sprite }) => sprite.material.dispose());
    },
  };
}
