/* ============================================================================
   MOUNTAIN MADNESS — GRAND CHESS-HALL SCALE CASTLE THRONE ROOM FINALE
   - Monumental medieval Great Hall (`50m × 60m × 24m`) matching 3D Chess's
     Palace Hall: calm honed limestone-marble floor, dressed ashlar walls,
     dark stone dado with gold molding, vaulted Gothic ceiling ribs, 8 tall
     arched stained-glass windows framed by thick swept-back crimson damask
     curtains & volumetric sunbeams, hanging heraldic banners, 3 wrought-iron
     & gold candle wheel chandeliers, massive oak double entrance doors,
     West Armory Gallery, East Hearth Salon, and a wide Grand Medieval Stone
     Staircase rising to the Upper Royal Library Balcony (`y = 5.4m`)!
   - Full 360° Free-Look Orbit & 1st/3rd Person Camera: drag anywhere to look
     in all directions (incl. up at chandeliers & vaulted ribs), pinch/scroll
     to zoom, camera-relative movement via Mobile Virtual Thumbstick, WASD,
     or tap-to-walk!
   - 18 medieval curiosities — ZERO hot/cold radar, ZERO setback trapdoors!
     Find the hidden latch close-up (< 3.4m) to slide open the secret stone
     wall behind the High Throne and claim the floating Summit Crown!
   ============================================================================ */

import * as THREE from 'three';
import { THRONE_PROPS } from '../data/mountainConfig.js';
import { mountainAudio } from '../audio/mountainAudio.js';

const HALL_HALF_W = 25; // 50m wide!
const HALL_Z_NORTH = -28;
const HALL_Z_SOUTH = 32;
const CEIL_Y = 24.0;
const BALCONY_Y = 5.4;
const BALCONY_Z_START = 22.5;
const STAIR_Z_START = 14.2;
const STAIR_HALF_W = 4.2;

function makeCalmStoneFloorTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a534a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 36; i += 1) {
    const x = (i * 97) % 512;
    const y = (i * 139) % 512;
    const r = 45 + (i % 4) * 28;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(135, 125, 112, 0.14)' : 'rgba(52, 47, 42, 0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }

  ctx.strokeStyle = 'rgba(30, 26, 22, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 256);
  ctx.moveTo(128, 256);
  ctx.lineTo(128, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 8);
  return tex;
}

function makeAshlarWallTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9e9587';
  ctx.fillRect(0, 0, 512, 512);
  const rowH = 64;
  for (let row = 0; row < 8; row += 1) {
    const y = row * rowH;
    const off = (row % 2) * 64;
    for (let col = -1; col < 5; col += 1) {
      const x = col * 128 + off;
      const shade = 142 + ((row * 17 + col * 29) % 24);
      ctx.fillStyle = `rgb(${shade}, ${shade - 7}, ${shade - 16})`;
      ctx.fillRect(x + 2, y + 2, 124, rowH - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 3);
  return tex;
}

function makeDamaskCurtainTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6f111b';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(42, 4, 9, 0.28)' : 'rgba(155, 28, 42, 0.14)';
    ctx.fillRect(x, 0, 4, 256);
  }
  ctx.fillStyle = 'rgba(196, 158, 92, 0.36)';
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const cx = col * 64 + (row % 2) * 32;
      const cy = row * 64 + 32;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 9, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 5);
  return tex;
}

function makeLightShaftTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 244, 214, 0.42)');
  grad.addColorStop(0.55, 'rgba(255, 244, 214, 0.14)');
  grad.addColorStop(1, 'rgba(255, 244, 214, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  const edge = ctx.createLinearGradient(0, 0, 128, 0);
  edge.addColorStop(0, 'rgba(0,0,0,1)');
  edge.addColorStop(0.22, 'rgba(0,0,0,0)');
  edge.addColorStop(0.78, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Swept-back crimson damask castle curtain half (matching 3D Chess's palaceHall.js!).
 */
function buildSweptCurtainGeometry(side, { outerX, totalH, tieFrac = 0.64 }) {
  const segU = 14;
  const segV = 22;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv += 1) {
    const v = iv / segV;
    const y = totalH * (1 - v);
    let innerAbs;
    let outerAbs;
    let gatherDepth;

    if (v <= tieFrac) {
      const t = v / tieFrac;
      const sweep = Math.pow(t, 1.18);
      innerAbs = 0.05 + (outerX - 0.9) * sweep;
      outerAbs = outerX + 1.15 - 0.7 * Math.pow(t, 1.6);
      gatherDepth = 0.45 + Math.sin(t * Math.PI) * 0.22;
    } else {
      const t = (v - tieFrac) / (1 - tieFrac);
      innerAbs = outerX - 0.85 - t * 0.35;
      outerAbs = outerX + 0.45 + t * 0.78;
      gatherDepth = 0.42 + t * 0.28;
    }

    for (let iu = 0; iu <= segU; iu += 1) {
      const u = iu / segU;
      const xAbs = innerAbs + (outerAbs - innerAbs) * u;
      const x = side * xAbs;
      const pleatWave = Math.sin(u * Math.PI * 8) * (0.22 + 0.12 * (1 - Math.abs(v - tieFrac)));
      const z = 0.65 + gatherDepth * 0.4 + pleatWave;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const rowStride = segU + 1;
  for (let iv = 0; iv < segV; iv += 1) {
    for (let iu = 0; iu < segU; iu += 1) {
      const a = iv * rowStride + iu;
      const b = a + 1;
      const c = (iv + 1) * rowStride + iu;
      const d = c + 1;
      if (side === 1) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildMedievalChandelier(mats, flames, radius = 4.6, candles = 14, dropLen = 9.8) {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, dropLen, 8), mats.iron);
  rod.position.y = dropLen / 2;
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.1, 0.4, 14), mats.iron);
  medallion.position.y = dropLen - 0.2;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.36, 32, 1, true), mats.iron);
  const trimTop = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.08, 8, 32), mats.gold);
  trimTop.rotation.x = Math.PI / 2;
  trimTop.position.y = 0.18;
  const trimBot = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.08, 8, 32), mats.gold);
  trimBot.rotation.x = Math.PI / 2;
  trimBot.position.y = -0.18;
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mats.gold);
  finial.position.y = -1.3;
  g.add(rod, medallion, band, trimTop, trimBot, finial);

  for (let s = 0; s < 4; s += 1) {
    const a = (s * Math.PI) / 2 + Math.PI / 4;
    const len = Math.hypot(radius, 4.8);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len, 6), mats.iron);
    chain.position.set(Math.cos(a) * radius * 0.5, 2.4, Math.sin(a) * radius * 0.5);
    chain.lookAt(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    chain.rotateX(Math.PI / 2);
    g.add(chain);
  }

  for (let c = 0; c < candles; c += 1) {
    const a = (c / candles) * Math.PI * 2;
    const cx = Math.cos(a) * radius;
    const cz = Math.sin(a) * radius;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.18, 8), mats.gold);
    cup.position.set(cx, 0.24, cz);
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.8, 8), mats.stoneLight);
    wax.position.set(cx, 0.72, cz);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.44, 7), mats.flame);
    fl.position.set(cx, 1.32, cz);
    flames.push(fl);
    g.add(cup, wax, fl);
  }

  return g;
}

function buildCastlePropMesh(prop, mats, flames) {
  const g = new THREE.Group();
  g.position.set(prop.x, prop.y || 0, prop.z);

  if (prop.kind === 'torch') {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 2.3, 10), mats.stoneDark);
    ped.position.y = 1.15;
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.4), mats.iron);
    bracket.position.y = 2.35;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 1.3, 8), mats.iron);
    pole.position.y = 2.8;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.28, 8), mats.iron);
    cup.position.y = 3.45;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 8), mats.flame);
    flame.position.y = 3.92;
    flames.push(flame);
    g.add(ped, bracket, pole, cup, flame);
  } else if (prop.kind === 'armor') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.42, 12), mats.stoneDark);
    base.position.y = 0.21;
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 1.05, 10), mats.steel);
    legs.position.y = 0.92;
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.4, 1.2, 10), mats.steel);
    cuirass.position.y = 2.02;
    cuirass.castShadow = true;
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), mats.steel);
    helm.position.y = 2.94;
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78, 8), mats.crimson);
    plume.position.set(0, 3.52, -0.1);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, 0.07), mats.steel);
    sword.position.set(0.64, 1.55, 0.22);
    g.add(base, legs, cuirass, helm, plume, sword);
  } else if (prop.kind === 'throne') {
    const dais = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.72, 5.2), mats.stoneDark);
    dais.position.y = 0.36;
    const daisTrim = new THREE.Mesh(new THREE.BoxGeometry(8.52, 0.1, 5.32), mats.gold);
    daisTrim.position.y = 0.74;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.35, 2.1), mats.oak);
    seat.position.y = 1.4;
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.0, 5.6, 0.5), mats.oak);
    back.position.set(0, 3.6, -0.88);
    back.castShadow = true;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.4, 1.7), mats.crimson);
    cushion.position.set(0, 2.18, 0.08);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), mats.gold);
    crest.position.set(0, 6.75, -0.82);
    g.add(dais, daisTrim, seat, back, cushion, crest);
  } else if (prop.kind === 'statue') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.65, 2.1), mats.stoneDark);
    plinth.position.y = 0.82;
    plinth.castShadow = true;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.4, 1.5), mats.stoneLight);
    body.position.y = 2.35;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), mats.stoneLight);
    head.position.set(0, 3.3, 0.32);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.45, 1.1), mats.stoneLight);
    wingL.position.set(-0.76, 2.85, -0.18);
    wingL.rotation.z = 0.35;
    const wingR = wingL.clone();
    wingR.position.x = 0.76;
    wingR.rotation.z = -0.35;
    g.add(plinth, body, head, wingL, wingR);
  } else if (prop.kind === 'banner') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.8, 8), mats.gold);
    pole.position.y = 3.4;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.0, 2.6), mats.crimson);
    cloth.position.set(0.24, 3.7, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 2.66), mats.gold);
    trim.position.set(0.24, 1.25, 0);
    g.add(pole, cloth, trim);
  } else if (prop.kind === 'bookshelf') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.0, 1.1), mats.oak);
    frame.position.y = 2.5;
    frame.castShadow = true;
    g.add(frame);
    const bookColors = ['#991b1b', '#1e40af', '#065f46', '#92400e', '#581c87'];
    for (let row = 0; row < 4; row += 1) {
      for (let b = 0; b < 8; b += 1) {
        const bm = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.8 + ((row + b) % 3) * 0.1, 0.58),
          new THREE.MeshStandardMaterial({ color: bookColors[(row * 3 + b) % bookColors.length], roughness: 0.7 })
        );
        bm.position.set(-1.78 + b * 0.51, 0.8 + row * 1.08, -0.4);
        g.add(bm);
      }
    }
  } else if (prop.kind === 'globe') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.02, 1.45, 12), mats.oak);
    stand.position.y = 0.72;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 8, 22), mats.gold);
    ring.position.y = 2.4;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), mats.globe);
    orb.position.y = 2.4;
    g.add(stand, ring, orb);
  } else if (prop.kind === 'fireplace') {
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.2, 5.6), mats.stoneDark);
    hearth.position.y = 2.6;
    hearth.castShadow = true;
    const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.45, 6.2), mats.oak);
    mantel.position.y = 4.2;
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.75, 8), mats.flame);
    fire.position.set(-0.62, 1.05, 0);
    flames.push(fire);
    g.add(hearth, mantel, fire);
  } else if (prop.kind === 'portrait') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 2.7), mats.gold);
    frame.position.y = 3.4;
    const canvas = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.25, 2.15), mats.crimson);
    canvas.position.y = 3.4;
    const sil = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), mats.stoneLight);
    sil.scale.set(0.3, 1.15, 0.9);
    sil.position.set(-0.18, 3.75, 0);
    g.add(frame, canvas, sil);
  } else if (prop.kind === 'shield') {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.5, 2.0), mats.steel);
    back.position.y = 2.85;
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.15, 1.0), mats.gold);
    crest.position.set(0.06, 2.95, 0);
    g.add(back, crest);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 2.6), mats.oak);
    body.position.y = 0.65;
    body.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.22, 2.68), mats.iron);
    band.position.y = 1.12;
    g.add(body, band);
  }

  g.userData = { propId: prop.id, label: prop.label };
  return g;
}

export function createThroneRoomWorld(
  container,
  { player, secretDoorOpen = false, inspectedPropIds = [], onInspectProp, onClaimCrown, onProximityUpdate }
) {
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const getTargetDpr = () => Math.min(window.devicePixelRatio || 1, 2.25);
  renderer.setSize(width, height);
  renderer.setPixelRatio(getTargetDpr());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#221c18');
  scene.fog = new THREE.FogExp2('#221c18', 0.0068);

  const camera = new THREE.PerspectiveCamera(56, width / height, 0.25, 220);

  // Warm Medieval Castle Hall Lighting (matching 3D Chess Palace Hall ambience!)
  scene.add(new THREE.HemisphereLight('#fff0d2', '#332a24', 0.92));
  const dir = new THREE.DirectionalLight('#ffefd0', 1.55);
  dir.position.set(22, 28, 16);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.camera.left = -32;
  dir.shadow.camera.right = 32;
  dir.shadow.camera.top = 36;
  dir.shadow.camera.bottom = -36;
  scene.add(dir);

  const naveLight1 = new THREE.PointLight('#fbbf24', 65, 42, 1.45);
  naveLight1.position.set(0, 12.5, -12);
  const naveLight2 = new THREE.PointLight('#fb923c', 65, 42, 1.45);
  naveLight2.position.set(0, 12.5, 8);
  const libraryLight = new THREE.PointLight('#fde68a', 55, 36, 1.45);
  libraryLight.position.set(0, 12.2, 27);
  const vaultLight = new THREE.PointLight('#fbbf24', 75, 28, 1.35);
  vaultLight.position.set(0, 6.0, -36.5);
  scene.add(naveLight1, naveLight2, libraryLight, vaultLight);

  const floorTex = makeCalmStoneFloorTex();
  const wallTex = makeAshlarWallTex();
  const curtainTex = makeDamaskCurtainTex();
  const shaftTex = makeLightShaftTex();

  const mats = {
    floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.44, metalness: 0.05 }),
    wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.04 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: '#3b3530', roughness: 0.65 }),
    stoneTrim: new THREE.MeshStandardMaterial({ color: '#9e9587', roughness: 0.58 }),
    stoneLight: new THREE.MeshStandardMaterial({ color: '#d8d2c7', roughness: 0.6 }),
    dado: new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 0.5 }),
    ceiling: new THREE.MeshStandardMaterial({ color: '#453c34', roughness: 0.8 }),
    beam: new THREE.MeshStandardMaterial({ color: '#2b1e16', roughness: 0.7 }),
    oak: new THREE.MeshStandardMaterial({ color: '#5c3820', roughness: 0.68 }),
    crimson: new THREE.MeshStandardMaterial({ color: '#8f1624', roughness: 0.8 }),
    curtain: new THREE.MeshStandardMaterial({
      map: curtainTex,
      color: '#9c1e2a',
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
    gold: new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.25, metalness: 0.84 }),
    steel: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.26, metalness: 0.85 }),
    iron: new THREE.MeshStandardMaterial({
      color: '#1b1e26',
      roughness: 0.52,
      metalness: 0.78,
      side: THREE.DoubleSide,
    }),
    globe: new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.25 }),
    flame: new THREE.MeshBasicMaterial({ color: '#fb923c' }),
    glass: new THREE.MeshBasicMaterial({ color: '#e2ecff' }),
  };

  // =========================================================================
  // 1. GRAND CHESS-HALL SCALE GREAT HALL (`50m × 60m × 24m`)!
  // =========================================================================
  const hallLength = HALL_Z_SOUTH - HALL_Z_NORTH; // 60m
  const hallCenterZ = (HALL_Z_NORTH + HALL_Z_SOUTH) / 2; // +2m

  const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(HALL_HALF_W * 2, 0.6, hallLength), mats.floor);
  mainFloor.position.set(0, -0.3, hallCenterZ);
  mainFloor.receiveShadow = true;
  scene.add(mainFloor);

  // Royal Crimson & Gold Carpet leading down the grand nave to the Throne Dais
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 40), mats.crimson);
  carpet.position.set(0, 0.03, -4.5);
  carpet.receiveShadow = true;
  scene.add(carpet);
  for (const cx of [-3.15, 3.15]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 40), mats.gold);
    trim.position.set(cx, 0.035, -4.5);
    scene.add(trim);
  }

  // Vaulted Ceiling & Heavy Dark-Oak / Gold Transverse Ribs
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(HALL_HALF_W * 2, hallLength), mats.ceiling);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, CEIL_Y, hallCenterZ);
  scene.add(ceiling);

  for (const rz of [-22, -10, 2, 14, 26]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(HALL_HALF_W * 2, 1.25, 1.3), mats.beam);
    beam.position.set(0, CEIL_Y - 0.62, rz);
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(HALL_HALF_W * 2, 0.14, 1.38), mats.gold);
    goldEdge.position.set(0, CEIL_Y - 1.28, rz);
    scene.add(beam, goldEdge);

    // Gothic vaulted stone arch rib curving overhead!
    const archRib = new THREE.Mesh(new THREE.TorusGeometry(16.4, 0.48, 8, 26, Math.PI), mats.stoneTrim);
    archRib.position.set(0, 14.5, rz);
    scene.add(archRib);
  }
  for (const lx of [-12, 0, 12]) {
    const longBeam = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, hallLength), mats.beam);
    longBeam.position.set(lx, CEIL_Y - 0.48, hallCenterZ);
    scene.add(longBeam);
  }

  // East & West Walls + Dado + 8 Tall Gothic Arched Windows + Swept Damask Curtains + Light Shafts!
  const winHalfW = 2.8;
  const winStraightH = 11.2;
  const archShape = new THREE.Shape();
  archShape.moveTo(-winHalfW, 0);
  archShape.lineTo(-winHalfW, winStraightH);
  archShape.absarc(0, winStraightH, winHalfW, Math.PI, 0, true);
  archShape.lineTo(winHalfW, 0);
  archShape.closePath();
  const archPaneGeo = new THREE.ShapeGeometry(archShape, 20);
  const archRingGeo = new THREE.TorusGeometry(winHalfW + 0.28, 0.36, 8, 20, Math.PI);

  const curtainTotalH = winStraightH + winHalfW + 3.6;
  const leftCurtainGeo = buildSweptCurtainGeometry(-1, { outerX: winHalfW + 0.85, totalH: curtainTotalH });
  const rightCurtainGeo = buildSweptCurtainGeometry(1, { outerX: winHalfW + 0.85, totalH: curtainTotalH });
  const windowZs = [-18, -4, 10, 24];

  for (const side of [-1, 1]) {
    const isEast = side === 1;
    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.0, CEIL_Y, hallLength + 1), mats.wall);
    sw.position.set(side * (HALL_HALF_W + 0.4), CEIL_Y / 2, hallCenterZ);
    scene.add(sw);

    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.4, hallLength), mats.dado);
    dado.position.set(side * (HALL_HALF_W - 0.12), 1.7, hallCenterZ);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, hallLength), mats.gold);
    rail.position.set(side * (HALL_HALF_W - 0.15), 3.48, hallCenterZ);
    scene.add(dado, rail);

    // Tall Gothic Arched Windows with Swept Crimson Curtains & Sunbeams!
    for (const wz of windowZs) {
      const wg = new THREE.Group();
      wg.position.set(side * (HALL_HALF_W - 0.08), 3.6, wz);
      wg.rotation.y = isEast ? -Math.PI / 2 : Math.PI / 2;
      scene.add(wg);

      const pane = new THREE.Mesh(archPaneGeo, mats.glass);
      pane.position.z = 0.08;
      const archFrame = new THREE.Mesh(archRingGeo, mats.stoneTrim);
      archFrame.position.set(0, winStraightH, 0.35);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(winHalfW * 2 + 1.8, 0.55, 1.1), mats.stoneTrim);
      sill.position.set(0, -0.25, 0.4);
      wg.add(pane, archFrame, sill);

      // Iron mullions
      for (const mx of [-0.95, 0.95]) {
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.14, winStraightH + 2.4, 0.16), mats.iron);
        mul.position.set(mx, (winStraightH + 2.4) / 2, 0.22);
        wg.add(mul);
      }
      for (const my of [3.2, 6.8, 10.4]) {
        const tr = new THREE.Mesh(new THREE.BoxGeometry(winHalfW * 2, 0.14, 0.16), mats.iron);
        tr.position.set(0, my, 0.22);
        wg.add(tr);
      }

      // Swept-back crimson damask curtains + golden rod & tie-backs!
      const rodY = curtainTotalH - 3.4;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, winHalfW * 2 + 4.4, 8), mats.gold);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, rodY, 1.05);
      const cL = new THREE.Mesh(leftCurtainGeo, mats.curtain);
      cL.position.y = -3.4;
      const cR = new THREE.Mesh(rightCurtainGeo, mats.curtain);
      cR.position.y = -3.4;
      wg.add(rod, cL, cR);

      // Angled volumetric light shaft pouring across the hall!
      const shaftMat = new THREE.MeshBasicMaterial({
        map: shaftTex,
        color: '#fff3d6',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 28), shaftMat);
      shaft.position.set(side * (HALL_HALF_W - 10.5), 9.2, wz);
      shaft.rotation.z = isEast ? -0.78 : 0.78;
      shaft.rotation.y = Math.PI / 2;
      scene.add(shaft);
    }

    // Grand Nave Columns & Hanging Crimson-and-Gold Heraldic Banners!
    for (const pz of [-19, -8, 3, 14]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, CEIL_Y - 1.5, 12), mats.stoneTrim);
      col.position.set(side * 16.0, (CEIL_Y - 1.5) / 2, pz);
      col.castShadow = true;
      const colBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.1, 2.3), mats.dado);
      colBase.position.set(side * 16.0, 0.55, pz);
      scene.add(col, colBase);

      if (pz === -8 || pz === 3) {
        const bg = new THREE.Group();
        bg.position.set(side * 14.95, 14.5, pz);
        bg.rotation.y = isEast ? -Math.PI / 2 : Math.PI / 2;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), mats.gold);
        bar.rotation.z = Math.PI / 2;
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 5.2, 0.1), mats.crimson);
        cloth.position.y = -2.6;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 0.12), mats.gold);
        trim.position.y = -5.1;
        bg.add(bar, cloth, trim);
        scene.add(bg);
      }
    }
  }

  // 3 Grand Wrought-Iron & Gold Candle Chandeliers hanging down the nave!
  const flames = [];
  for (const cz of [-14, 0, 14]) {
    const ch = buildMedievalChandelier(mats, flames, cz === 0 ? 5.2 : 4.2, cz === 0 ? 14 : 10, CEIL_Y - 13.8);
    ch.position.set(0, 13.8, cz);
    scene.add(ch);
  }

  // South Wall, Massive Closed Oak Double Doors & UPPER ROYAL LIBRARY BALCONY (`y = 5.4m`)!
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(HALL_HALF_W * 2, CEIL_Y, 1.0), mats.wall);
  southWall.position.set(0, CEIL_Y / 2, HALL_Z_SOUTH + 0.4);
  scene.add(southWall);

  // Massive closed oak entrance doors tucked beneath the Library Mezzanine
  const southDoor = new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.1, 0.6), mats.oak);
  southDoor.position.set(0, 2.55, HALL_Z_SOUTH - 0.25);
  scene.add(southDoor);

  const balconyDepth = HALL_Z_SOUTH - BALCONY_Z_START;
  const balconyFloor = new THREE.Mesh(
    new THREE.BoxGeometry(HALL_HALF_W * 2 - 1, 0.65, balconyDepth),
    mats.floor
  );
  balconyFloor.position.set(0, BALCONY_Y - 0.32, BALCONY_Z_START + balconyDepth / 2);
  balconyFloor.receiveShadow = true;
  scene.add(balconyFloor);

  // Balcony Stone Balustrades (leaving wide central grand stair opening at x = -4.3..+4.3!)
  const railW = HALL_HALF_W - STAIR_HALF_W - 0.8;
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(railW, 1.25, 0.48), mats.stoneDark);
    rail.position.set(side * (STAIR_HALF_W + railW / 2 + 0.1), BALCONY_Y + 0.62, BALCONY_Z_START + 0.2);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(railW + 0.1, 0.16, 0.56), mats.gold);
    cap.position.set(side * (STAIR_HALF_W + railW / 2 + 0.1), BALCONY_Y + 1.28, BALCONY_Z_START + 0.2);
    scene.add(rail, cap);
  }

  // Wide Grand Medieval Stone Staircase (`z = 14.2 -> 22.5`, `y = 0 -> 5.4m`)!
  const stairSteps = 18;
  const stairRun = BALCONY_Z_START - STAIR_Z_START;
  for (let i = 0; i < stairSteps; i += 1) {
    const frac = (i + 0.5) / stairSteps;
    const stepTop = ((i + 1) / stairSteps) * BALCONY_Y;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(STAIR_HALF_W * 2, 0.36, stairRun / stairSteps + 0.12),
      mats.stoneDark
    );
    step.position.set(0, stepTop - 0.18, STAIR_Z_START + frac * stairRun);
    step.receiveShadow = true;
    scene.add(step);
  }
  // Staircase crimson carpet runner
  const stairCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.12, Math.hypot(stairRun, BALCONY_Y)),
    mats.crimson
  );
  stairCarpet.position.set(0, BALCONY_Y / 2 + 0.08, STAIR_Z_START + stairRun / 2);
  stairCarpet.rotation.x = -Math.atan2(BALCONY_Y, stairRun);
  scene.add(stairCarpet);

  // =========================================================================
  // 2. NORTH WALL + SLIDING SECRET STONE DOOR -> TORCH-LIT CROWN VAULT!
  // =========================================================================
  for (const nx of [-14.2, 14.2]) {
    const northSide = new THREE.Mesh(new THREE.BoxGeometry(22, CEIL_Y, 1.1), mats.wall);
    northSide.position.set(nx, CEIL_Y / 2, HALL_Z_NORTH);
    scene.add(northSide);
  }
  const northLintel = new THREE.Mesh(new THREE.BoxGeometry(6.8, CEIL_Y - 6.4, 1.1), mats.wall);
  northLintel.position.set(0, 6.4 + (CEIL_Y - 6.4) / 2, HALL_Z_NORTH);
  scene.add(northLintel);

  const secretDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 6.4, 1.0), mats.wall);
  secretDoorPanel.position.set(0, 3.2, HALL_Z_NORTH);
  scene.add(secretDoorPanel);

  // Secret Crown Vault Chamber (`z = -28 .. -41`)
  const vaultFloor = new THREE.Mesh(new THREE.BoxGeometry(13, 0.6, 14), mats.floor);
  vaultFloor.position.set(0, -0.3, -34.5);
  vaultFloor.receiveShadow = true;
  scene.add(vaultFloor);
  const vaultBack = new THREE.Mesh(new THREE.BoxGeometry(13, 11, 0.9), mats.wall);
  vaultBack.position.set(0, 5.5, -41.4);
  scene.add(vaultBack);
  const vaultCeil = new THREE.Mesh(new THREE.PlaneGeometry(13, 14), mats.ceiling);
  vaultCeil.rotation.x = Math.PI / 2;
  vaultCeil.position.set(0, 10.5, -34.5);
  scene.add(vaultCeil);
  for (const vx of [-6.5, 6.5]) {
    const vw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 11, 14), mats.wall);
    vw.position.set(vx, 5.5, -34.5);
    scene.add(vw);
  }

  // Floating Gleaming SUMMIT CROWN on Velvet Pedestal inside the Secret Vault!
  const CROWN_Z = -37.2;
  const crownPedestal = new THREE.Group();
  crownPedestal.position.set(0, 0, CROWN_Z);
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.55, 1.5, 16), mats.stoneDark);
  pedBase.position.y = 0.75;
  const pedCloth = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.18, 16), mats.crimson);
  pedCloth.position.y = 1.56;
  const crownGroup = new THREE.Group();
  crownGroup.position.y = 2.38;
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.16, 10, 24), mats.gold);
  crownBand.rotation.x = Math.PI / 2;
  crownGroup.add(crownBand);
  for (let p = 0; p < 6; p += 1) {
    const a = (p / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.64, 6), mats.gold);
    spike.position.set(Math.cos(a) * 0.64, 0.36, Math.sin(a) * 0.64);
    crownGroup.add(spike);
  }
  crownPedestal.add(pedBase, pedCloth, crownGroup);
  scene.add(crownPedestal);

  // =========================================================================
  // 3. ALL 18 INTERACTIVE MEDIEVAL CURIOSITIES
  // =========================================================================
  const propMeshes = THRONE_PROPS.map((p) => {
    const m = buildCastlePropMesh(p, mats, flames);
    scene.add(m);
    return m;
  });

  // Playable Cute Climber Avatar
  const avatar = new THREE.Group();
  const cloak = new THREE.Mesh(
    new THREE.ConeGeometry(0.66, 1.65, 18),
    new THREE.MeshStandardMaterial({ color: player.cloak || '#fb7185', roughness: 0.42 })
  );
  cloak.position.y = 0.82;
  cloak.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#fff5e6', roughness: 0.45 })
  );
  head.position.y = 1.76;
  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.44, 0.94, 16),
    new THREE.MeshStandardMaterial({ color: player.hat || '#fff1f2', roughness: 0.35 })
  );
  hat.position.y = 2.4;
  avatar.add(cloak, head, hat);
  avatar.position.set(0, 0, 7.5);
  scene.add(avatar);

  // Smooth Floor / Stair / Balcony Elevation Helper
  function getCastleFloorY(x, z) {
    if (z >= BALCONY_Z_START) return BALCONY_Y;
    if (z >= STAIR_Z_START && z < BALCONY_Z_START && Math.abs(x) <= STAIR_HALF_W + 0.15) {
      return ((z - STAIR_Z_START) / (BALCONY_Z_START - STAIR_Z_START)) * BALCONY_Y;
    }
    return 0;
  }

  // =========================================================================
  // 4. FULL 360° FREE-LOOK CAMERA + CAMERA-RELATIVE JOYSTICK / WASD / TAP!
  // =========================================================================
  let camYaw = 0; // 0 = looking North (-Z toward Throne); full unbounded 360°!
  let camPitch = 0.24; // positive = look slightly down, negative = tilt up to chandeliers/vault!
  let camDistance = 12.0;
  let firstPerson = false;

  const keys = new Set();
  const joyVec = { x: 0, y: 0 }; // x = right (-1..1), y = forward (-1..1)
  let clickTarget = null;
  let inspectedSet = new Set(inspectedPropIds);
  let doorIsOpen = Boolean(secretDoorOpen);
  let doorSlide = doorIsOpen ? 1 : 0;
  let nearestProp = null;
  let nearCrown = false;

  const onKeyDown = (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q'].includes(k)) {
      keys.add(k);
      if (['w', 'a', 's', 'd'].includes(k)) clickTarget = null;
    } else if (k === 'e' || k === ' ') {
      if (doorIsOpen && nearCrown) {
        e.preventDefault();
        onClaimCrown?.();
      } else if (nearestProp && !inspectedSet.has(nearestProp.id)) {
        e.preventDefault();
        onInspectProp?.(nearestProp.id);
      }
    }
  };
  const onKeyUp = (e) => keys.delete(e.key.toLowerCase());
  const onBlur = () => {
    keys.clear();
    joyVec.x = 0;
    joyVec.y = 0;
  };

  // Multi-touch + mouse look-around (drag anywhere to look 360°, pinch to zoom, tap to walk/inspect!)
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const activePointers = new Map();
  let primaryId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragMoved = false;
  let lastPinchDist = 0;

  const getPinchDist = () => {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  };

  const handleTap = (clientX, clientY) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    if (doorIsOpen) {
      const crownHits = raycaster.intersectObject(crownPedestal, true);
      if (crownHits.length > 0) {
        const d = Math.hypot(avatar.position.x, avatar.position.z - CROWN_Z);
        if (d < 3.8) onClaimCrown?.();
        else clickTarget = { x: 0, z: CROWN_Z + 1.5, claimCrown: true };
        return;
      }
    }

    const propHits = raycaster.intersectObjects(propMeshes, true);
    if (propHits.length > 0) {
      let obj = propHits[0].object;
      while (obj && !obj.userData?.propId) obj = obj.parent;
      if (obj?.userData?.propId) {
        const pr = THRONE_PROPS.find((p) => p.id === obj.userData.propId);
        if (pr) {
          const dist = Math.hypot(avatar.position.x - pr.x, avatar.position.z - pr.z);
          if (dist <= 3.5 && Math.abs(avatar.position.y - (pr.y || 0)) < 1.8 && !inspectedSet.has(pr.id)) {
            onInspectProp?.(pr.id);
          } else {
            clickTarget = { x: pr.x, z: pr.z, autoInspectId: pr.id };
          }
          return;
        }
      }
    }

    const floorHits = raycaster.intersectObjects([mainFloor, balconyFloor, vaultFloor], false);
    if (floorHits.length > 0) {
      const pt = floorHits[0].point;
      clickTarget = { x: pt.x, z: pt.z, autoInspectId: null };
    }
  };

  const onPointerDown = (e) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      primaryId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragMoved = false;
    } else if (activePointers.size === 2) {
      dragMoved = true;
      lastPinchDist = getPinchDist();
    }
  };

  const onPointerMove = (e) => {
    const prev = activePointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (activePointers.size >= 2) {
      const dist = getPinchDist();
      if (lastPinchDist > 8 && dist > 8) {
        const scale = lastPinchDist / dist;
        camDistance = Math.max(5.5, Math.min(22, camDistance * scale));
      }
      lastPinchDist = dist;
      return;
    }

    if (e.pointerId === primaryId) {
      if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 9) {
        dragMoved = true;
      }
      if (dragMoved) {
        camYaw -= dx * 0.0062;
        camPitch = Math.max(-0.42, Math.min(0.95, camPitch + dy * 0.0052));
      }
    }
  };

  const onPointerUp = (e) => {
    if (e.pointerId === primaryId && !dragMoved && activePointers.size === 1) {
      handleTap(e.clientX, e.clientY);
    }
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) lastPinchDist = 0;
    if (e.pointerId === primaryId) {
      const remaining = activePointers.keys().next();
      primaryId = remaining.done ? null : remaining.value;
    }
  };

  const onWheel = (e) => {
    e.preventDefault();
    camDistance = Math.max(5.5, Math.min(22, camDistance * (1 + e.deltaY * 0.0009)));
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(getTargetDpr());
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  const camSmoothPos = new THREE.Vector3(0, 6.2, 18.5);
  const camSmoothLook = new THREE.Vector3(0, 2.5, 0);
  const desiredCamPos = new THREE.Vector3();
  const desiredCamLook = new THREE.Vector3();

  let rafId = 0;
  let prev = performance.now();
  let uiAccum = 0;

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - prev) / 1000, 0.05);
    const elapsed = now * 0.001;
    prev = now;

    for (let i = 0; i < flames.length; i += 1) {
      flames[i].scale.y = 0.85 + Math.sin(elapsed * 11 + i * 1.7) * 0.18;
    }
    crownGroup.rotation.y = elapsed * 1.4;
    crownGroup.position.y = 2.38 + Math.sin(elapsed * 2.4) * 0.18;

    // Smoothly slide open the hidden stone door behind the High Throne!
    const targetSlide = doorIsOpen ? 1 : 0;
    doorSlide += (targetSlide - doorSlide) * Math.min(1, dt * 2.2);
    secretDoorPanel.position.x = doorSlide * 6.8;

    // Arrow keys rotate camera freely 360° & tilt up/down!
    if (keys.has('arrowleft')) camYaw += 2.0 * dt;
    if (keys.has('arrowright')) camYaw -= 2.0 * dt;
    if (keys.has('arrowup')) camPitch = Math.max(-0.42, camPitch - 1.3 * dt);
    if (keys.has('arrowdown')) camPitch = Math.min(0.95, camPitch + 1.3 * dt);

    // Camera-relative horizontal forward & right vectors
    const fwdX = -Math.sin(camYaw);
    const fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw);
    const rightZ = -Math.sin(camYaw);

    let inputFwd = joyVec.y;
    let inputRight = joyVec.x;
    if (keys.has('w')) inputFwd += 1;
    if (keys.has('s')) inputFwd -= 1;
    if (keys.has('d')) inputRight += 1;
    if (keys.has('a')) inputRight -= 1;

    let vx = 0;
    let vz = 0;
    const inputMag = Math.hypot(inputFwd, inputRight);
    if (inputMag > 0.08) {
      clickTarget = null;
      const clamped = Math.min(1, inputMag);
      const nf = (inputFwd / inputMag) * clamped;
      const nr = (inputRight / inputMag) * clamped;
      vx = fwdX * nf + rightX * nr;
      vz = fwdZ * nf + rightZ * nr;
    } else if (clickTarget) {
      const dx = clickTarget.x - avatar.position.x;
      const dz = clickTarget.z - avatar.position.z;
      const d = Math.hypot(dx, dz);
      if (clickTarget.claimCrown && d < 2.6 && doorIsOpen) {
        clickTarget = null;
        onClaimCrown?.();
      } else if (clickTarget.autoInspectId && d < 2.8) {
        const idToInspect = clickTarget.autoInspectId;
        clickTarget = null;
        if (!inspectedSet.has(idToInspect)) onInspectProp?.(idToInspect);
      } else if (d < 0.45) {
        clickTarget = null;
      } else {
        vx = dx / d;
        vz = dz / d;
      }
    }

    const speed = 11.4;
    const moving = Math.hypot(vx, vz) > 0.05;
    if (moving) {
      let nx = avatar.position.x + vx * speed * dt;
      let nz = avatar.position.z + vz * speed * dt;

      // Room bounds (with Secret Crown Vault opening behind Throne at x = -2.8..+2.8!)
      if (nz < HALL_Z_NORTH + 1.4) {
        if (doorIsOpen && Math.abs(nx) < 2.85) {
          nx = Math.max(-5.2, Math.min(5.2, nx));
          nz = Math.max(-39.6, nz);
        } else {
          nz = HALL_Z_NORTH + 1.4;
        }
      } else {
        nx = Math.max(-(HALL_HALF_W - 1.6), Math.min(HALL_HALF_W - 1.6, nx));
        nz = Math.min(HALL_Z_SOUTH - 1.6, nz);
      }

      // Balcony parapet guard: only cross z = BALCONY_Z_START via the wide central stairs!
      const curY = getCastleFloorY(avatar.position.x, avatar.position.z);
      const nextY = getCastleFloorY(nx, nz);
      if (Math.abs(nextY - curY) > 1.8) {
        nz = avatar.position.z;
      }

      avatar.position.x = nx;
      avatar.position.z = nz;
      avatar.rotation.y = Math.atan2(vx, vz);
      avatar.position.y = getCastleFloorY(nx, nz) + Math.abs(Math.sin(now * 0.015)) * 0.24;
    } else {
      const floorY = getCastleFloorY(avatar.position.x, avatar.position.z);
      avatar.position.y += (floorY - avatar.position.y) * Math.min(1, dt * 10);
    }

    // Close-proximity discovery ONLY (< 3.4m & same floor level)
    let closest = null;
    let closestDist = 3.4;
    for (const pr of THRONE_PROPS) {
      if (inspectedSet.has(pr.id)) continue;
      if (Math.abs(avatar.position.y - (pr.y || 0)) > 1.9) continue;
      const d = Math.hypot(avatar.position.x - pr.x, avatar.position.z - pr.z);
      if (d < closestDist) {
        closestDist = d;
        closest = pr;
      }
    }
    nearestProp = closest;
    nearCrown = doorIsOpen && Math.hypot(avatar.position.x, avatar.position.z - CROWN_Z) < 3.6;

    uiAccum += dt;
    if (uiAccum > 0.1) {
      uiAccum = 0;
      const currentRoom =
        avatar.position.z < HALL_Z_NORTH - 0.5
          ? 'Secret Crown Vault'
          : avatar.position.y > 2.6
            ? 'Upper Royal Library'
            : avatar.position.x < -16.5
              ? 'West Armory'
              : avatar.position.x > 16.5
                ? 'East Hearth'
                : 'Great Hall';
      onProximityUpdate?.({ nearestProp: closest, nearCrown, currentRoom });
    }

    // Smooth 360° Free-Look Camera (1st Person OR Orbiting 3rd Person!)
    avatar.visible = !firstPerson;
    if (firstPerson) {
      const eyeY = avatar.position.y + 2.05;
      desiredCamPos.set(avatar.position.x, eyeY, avatar.position.z);
      const cosP = Math.cos(camPitch);
      desiredCamLook.set(
        avatar.position.x + fwdX * cosP * 18,
        eyeY - Math.sin(camPitch) * 18,
        avatar.position.z + fwdZ * cosP * 18
      );
      camSmoothPos.lerp(desiredCamPos, Math.min(1, dt * 16));
      camSmoothLook.lerp(desiredCamLook, Math.min(1, dt * 14));
    } else {
      const effPitch = Math.max(0.04, camPitch);
      const upLookLift = camPitch < 0.04 ? (0.04 - camPitch) * 16 : 0;
      const horiz = Math.cos(effPitch) * camDistance;
      const rawCamX = avatar.position.x - fwdX * horiz;
      const rawCamY = avatar.position.y + 2.3 + Math.sin(effPitch) * camDistance;
      const rawCamZ = avatar.position.z - fwdZ * horiz;

      // Clamp camera cleanly inside the grand Castle walls so it never clips outside!
      const minZ = avatar.position.z < HALL_Z_NORTH ? -40.2 : HALL_Z_NORTH + 1.2;
      const maxX = avatar.position.z < HALL_Z_NORTH ? 5.6 : HALL_HALF_W - 1.2;
      desiredCamPos.set(
        Math.max(-maxX, Math.min(maxX, rawCamX)),
        Math.max(1.4, Math.min(CEIL_Y - 1.4, rawCamY)),
        Math.max(minZ, Math.min(HALL_Z_SOUTH - 1.2, rawCamZ))
      );
      desiredCamLook.set(
        avatar.position.x + fwdX * 3.5,
        avatar.position.y + 2.1 + upLookLift,
        avatar.position.z + fwdZ * 3.5
      );
      camSmoothPos.lerp(desiredCamPos, Math.min(1, dt * 8.5));
      camSmoothLook.lerp(desiredCamLook, Math.min(1, dt * 9.5));
    }

    camera.position.copy(camSmoothPos);
    camera.lookAt(camSmoothLook);
    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(animate);

  return {
    updateState(ids, isOpen) {
      inspectedSet = new Set(ids || []);
      if (isOpen && !doorIsOpen) {
        mountainAudio.playMineTunnel(true);
      }
      doorIsOpen = Boolean(isOpen);
    },
    setMoveVector(x, y) {
      joyVec.x = Math.max(-1, Math.min(1, Number(x) || 0));
      joyVec.y = Math.max(-1, Math.min(1, Number(y) || 0));
    },
    setFirstPerson(fp) {
      firstPerson = Boolean(fp);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
    },
  };
}
