/* ============================================================================
   MOUNTAIN MADNESS — 4-ROOM INTERCONNECTED MEDIEVAL CASTLE + SECRET VAULT!
   - True multi-room explorable Castle on one seamless ground level:
     1) Grand Great Hall (`32m × 40m × 22m`) — Chess-Hall grandeur: honed
        limestone floor, swept-back crimson damask curtains on tall Gothic
        arched windows with volumetric sunbeams, vaulted ceiling ribs, 2
        wrought-iron candle chandeliers & crimson carpet runners pointing
        clearly through THREE wide illuminated Gothic Stone Archways!
     2) West Armory (`20m × 24m`) — enter through the wide West Archway!
     3) East Library (`20m × 24m`) — enter through the wide East Archway!
     4) South Hearth & Banquet Hall (`28m × 16m`) — enter through South Arch!
     5) HIDDEN SECRET TREASURE CHAMBER (behind the North Wall & Throne!):
        Inspecting the randomized secret mechanism (torch, book, armor,
        portrait, chalice, etc.) rumbles the High Throne & stone wall wide
        open, flooding the Great Hall with golden treasure light! Walk inside
        to the glowing Treasure Chest & spinning Summit Crown to win!
   - Full 360° Free-Look Orbit & 1st/3rd POV, Mobile Virtual Thumbstick,
     WASD + tap-to-walk, checked-item floor rings (so you never re-check!),
     and ZERO room-wide spoilers!
   ============================================================================ */

import * as THREE from 'three';
import { THRONE_PROPS } from '../data/mountainConfig.js';
import { mountainAudio } from '../audio/mountainAudio.js';

const CEIL_HALL = 22.0;
const CEIL_WING = 12.5;
const ARCH_W = 7.4;
const ARCH_H = 7.6;
const CROWN_Z = -32.8;

function makeStoneFloorTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a534a';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 32; i += 1) {
    const x = (i * 97) % 512;
    const y = (i * 139) % 512;
    const r = 42 + (i % 4) * 26;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(135,125,112,0.14)' : 'rgba(50,45,40,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }
  ctx.strokeStyle = 'rgba(28,24,20,0.26)';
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
  tex.repeat.set(8, 8);
  return tex;
}

function makeAshlarWallTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9c9385';
  ctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row += 1) {
    const y = row * 64;
    const off = (row % 2) * 64;
    for (let col = -1; col < 5; col += 1) {
      const x = col * 128 + off;
      const shade = 140 + ((row * 17 + col * 29) % 24);
      ctx.fillStyle = `rgb(${shade},${shade - 7},${shade - 16})`;
      ctx.fillRect(x + 2, y + 2, 124, 60);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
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
    ctx.fillStyle = x % 16 === 0 ? 'rgba(42,4,9,0.28)' : 'rgba(155,28,42,0.14)';
    ctx.fillRect(x, 0, 4, 256);
  }
  ctx.fillStyle = 'rgba(196,158,92,0.36)';
  for (let r = 0; r < 4; r += 1) {
    for (let col = 0; col < 4; col += 1) {
      ctx.beginPath();
      ctx.ellipse(col * 64 + (r % 2) * 32, r * 64 + 32, 9, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  return tex;
}

function makeLightShaftTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,244,214,0.42)');
  grad.addColorStop(0.55, 'rgba(255,244,214,0.14)');
  grad.addColorStop(1, 'rgba(255,244,214,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Painted medieval stone plaque sign mounted right above every wide room archway!
 */
function makeArchSignMesh(title) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#241b16';
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 96);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.toUpperCase(), 256, 58);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.2, 0.22),
    new THREE.MeshBasicMaterial({ map: tex })
  );
}

function buildSweptCurtainGeometry(side, { outerX, totalH, tieFrac = 0.64 }) {
  const segU = 12;
  const segV = 20;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let iv = 0; iv <= segV; iv += 1) {
    const v = iv / segV;
    const y = totalH * (1 - v);
    let innerAbs;
    let outerAbs;
    if (v <= tieFrac) {
      const t = v / tieFrac;
      innerAbs = 0.05 + (outerX - 0.85) * Math.pow(t, 1.18);
      outerAbs = outerX + 1.1 - 0.65 * Math.pow(t, 1.6);
    } else {
      const t = (v - tieFrac) / (1 - tieFrac);
      innerAbs = outerX - 0.8 - t * 0.35;
      outerAbs = outerX + 0.45 + t * 0.72;
    }
    for (let iu = 0; iu <= segU; iu += 1) {
      const u = iu / segU;
      const x = side * (innerAbs + (outerAbs - innerAbs) * u);
      const z = 0.75 + Math.sin(u * Math.PI * 8) * 0.22;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv += 1) {
    for (let iu = 0; iu < segU; iu += 1) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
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

function buildChandelier(mats, flames, radius = 4.2, candles = 12, dropLen = 9.0) {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, dropLen, 8), mats.iron);
  rod.position.y = dropLen / 2;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.34, 28, 1, true), mats.iron);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.08, 8, 28), mats.gold);
  trim.rotation.x = Math.PI / 2;
  g.add(rod, band, trim);
  for (let c = 0; c < candles; c += 1) {
    const a = (c / candles) * Math.PI * 2;
    const cx = Math.cos(a) * radius;
    const cz = Math.sin(a) * radius;
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.75, 7), mats.stoneLight);
    wax.position.set(cx, 0.52, cz);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.45, 7), mats.flame);
    fl.position.set(cx, 1.08, cz);
    flames.push(fl);
    g.add(wax, fl);
  }
  return g;
}

/**
 * Builds a grand illuminated stone doorway arch frame with hanging warm lanterns
 * and a clear overhead room sign on BOTH sides!
 */
function buildArchwayFrame(mats, flames, labelIntoRoom, labelBack = 'Great Hall') {
  const g = new THREE.Group();
  const halfW = ARCH_W / 2;
  const pillarH = ARCH_H - 1.4;
  for (const s of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(1.15, pillarH, 1.8), mats.stoneTrim);
    jamb.position.set(s * (halfW + 0.55), pillarH / 2, 0);
    const lantern = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 7), mats.flame);
    lantern.position.set(s * (halfW - 0.15), 4.4, 0.95);
    const lanternBack = lantern.clone();
    lanternBack.position.z = -0.95;
    flames.push(lantern, lanternBack);
    g.add(jamb, lantern, lanternBack);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(halfW + 0.5, 0.62, 10, 22, Math.PI), mats.stoneTrim);
  arch.position.set(0, pillarH, 0);
  const goldArch = new THREE.Mesh(new THREE.TorusGeometry(halfW + 0.05, 0.14, 8, 22, Math.PI), mats.gold);
  goldArch.position.set(0, pillarH, 0.65);
  const signFront = makeArchSignMesh(labelIntoRoom);
  signFront.position.set(0, pillarH + halfW + 1.05, 0.68);
  const signBack = makeArchSignMesh(labelBack);
  signBack.position.set(0, pillarH + halfW + 1.05, -0.68);
  signBack.rotation.y = Math.PI;
  g.add(arch, goldArch, signFront, signBack);
  return g;
}

function buildCastlePropMesh(prop, mats, flames) {
  const g = new THREE.Group();
  g.position.set(prop.x, prop.y || 0, prop.z);

  // Subtle floor ring: hidden far away, glows amber when close & unchecked, dims green when checked!
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.55, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);

  const body = new THREE.Group();
  g.add(body);

  if (prop.kind === 'torch') {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 2.3, 10), mats.stoneDark);
    ped.position.y = 1.15;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 1.35, 8), mats.iron);
    pole.position.y = 2.85;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.16, 0.3, 8), mats.gold);
    cup.position.y = 3.5;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 8), mats.flame);
    flame.position.y = 4.0;
    flames.push(flame);
    body.add(ped, pole, cup, flame);
  } else if (prop.kind === 'armor') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.42, 12), mats.stoneDark);
    base.position.y = 0.21;
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 1.05, 10), mats.steel);
    legs.position.y = 0.92;
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 1.25, 10), mats.steel);
    cuirass.position.y = 2.02;
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), mats.steel);
    helm.position.y = 2.95;
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.8, 8), mats.crimson);
    plume.position.set(0, 3.55, -0.1);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.07), mats.steel);
    sword.position.set(0.66, 1.55, 0.22);
    body.add(base, legs, cuirass, helm, plume, sword);
  } else if (prop.kind === 'throne') {
    const dais = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.62, 4.4), mats.stoneDark);
    dais.position.y = 0.31;
    const daisTrim = new THREE.Mesh(new THREE.BoxGeometry(7.32, 0.1, 4.52), mats.gold);
    daisTrim.position.y = 0.64;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.25, 1.9), mats.oak);
    seat.position.y = 1.28;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.8, 0.46), mats.oak);
    back.position.set(0, 3.2, -0.8);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.38, 1.6), mats.crimson);
    cushion.position.set(0, 2.0, 0.06);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), mats.gold);
    crest.position.set(0, 5.9, -0.78);
    body.add(dais, daisTrim, seat, back, cushion, crest);
  } else if (prop.kind === 'statue') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.6, 2.0), mats.stoneDark);
    plinth.position.y = 0.8;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.35, 1.45), mats.stoneLight);
    torso.position.y = 2.28;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 0), mats.stoneLight);
    head.position.set(0, 3.22, 0.3);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.4, 1.05), mats.stoneLight);
    wingL.position.set(-0.74, 2.75, -0.15);
    wingL.rotation.z = 0.35;
    const wingR = wingL.clone();
    wingR.position.x = 0.74;
    wingR.rotation.z = -0.35;
    body.add(plinth, torso, head, wingL, wingR);
  } else if (prop.kind === 'banner') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.2, 8), mats.gold);
    pole.position.y = 3.1;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.6, 0.2), mats.crimson);
    cloth.position.set(0, 3.4, 0.18);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.24, 0.24), mats.gold);
    trim.position.set(0, 1.15, 0.18);
    body.add(pole, cloth, trim);
  } else if (prop.kind === 'bookshelf') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.8, 1.15), mats.oak);
    frame.position.y = 2.4;
    body.add(frame);
    const bookColors = ['#991b1b', '#1e40af', '#065f46', '#92400e', '#581c87'];
    for (let row = 0; row < 4; row += 1) {
      for (let b = 0; b < 8; b += 1) {
        const bm = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.78 + ((row + b) % 3) * 0.08, 0.58),
          new THREE.MeshStandardMaterial({ color: bookColors[(row * 3 + b) % bookColors.length], roughness: 0.7 })
        );
        bm.position.set(-1.7 + b * 0.49, 0.75 + row * 1.04, 0.38);
        body.add(bm);
      }
    }
    if (prop.x > 30) body.rotation.y = -Math.PI / 2;
  } else if (prop.kind === 'globe') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.0, 1.45, 12), mats.oak);
    stand.position.y = 0.72;
    const ringBrass = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 8, 22), mats.gold);
    ringBrass.position.y = 2.4;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), mats.globe);
    orb.position.y = 2.4;
    body.add(stand, ringBrass, orb);
  } else if (prop.kind === 'fireplace') {
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 2.0), mats.stoneDark);
    hearth.position.y = 2.6;
    const mantel = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 2.4), mats.oak);
    mantel.position.y = 4.2;
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.85, 8), mats.flame);
    fire.position.set(0, 1.05, -0.65);
    flames.push(fire);
    body.add(hearth, mantel, fire);
  } else if (prop.kind === 'portrait') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.6, 0.28), mats.gold);
    frame.position.y = 3.2;
    const canvas = new THREE.Mesh(new THREE.BoxGeometry(2.15, 3.05, 0.32), mats.crimson);
    canvas.position.y = 3.2;
    const sil = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), mats.stoneLight);
    sil.scale.set(0.9, 1.15, 0.3);
    sil.position.set(0, 3.55, -0.18);
    body.add(frame, canvas, sil);
  } else if (prop.kind === 'shield') {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), mats.oak);
    ped.position.y = 1.1;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.3, 1.85), mats.steel);
    back.position.y = 2.7;
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.92), mats.gold);
    crest.position.set(0.06, 2.8, 0);
    body.add(ped, back, crest);
  } else if (prop.kind === 'goblet') {
    const table = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.25, 2.2), mats.oak);
    table.position.y = 0.62;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.14, 2.3), mats.crimson);
    cloth.position.y = 1.28;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.32, 0.65, 10), mats.gold);
    stem.position.y = 1.65;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.55, 12), mats.gold);
    cup.position.y = 2.15;
    body.add(table, cloth, stem, cup);
  } else {
    // Iron-Bound War Chest
    const chestBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 1.8), mats.oak);
    chestBody.position.y = 0.68;
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.24, 1.88), mats.iron);
    band.position.y = 1.15;
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.42, 0.14), mats.gold);
    clasp.position.set(0, 1.0, 0.94);
    body.add(chestBody, band, clasp);
  }

  g.userData = { propId: prop.id, label: prop.label, ringMat, body };
  return g;
}

/**
 * Clean 4-room + 3-archway + Secret Vault walkability check!
 * Guarantees smooth wall sliding & 100% open doorways between all rooms.
 */
function isWalkableCastlePos(x, z, doorIsOpen) {
  // 1. Center Great Hall (x: -14.8..+14.8, z: -20.6..+16.8)
  if (x >= -14.8 && x <= 14.8 && z >= -20.6 && z <= 16.8) return true;
  // 2. West Archway (x: -17.5..-14.0, z: -5.2..+1.2) & West Armory (x: -34.6..-17.2, z: -12.6..+8.6)
  if (x >= -17.6 && x <= -14.0 && z >= -5.2 && z <= 1.2) return true;
  if (x >= -34.6 && x <= -17.2 && z >= -12.6 && z <= 8.6) return true;
  // 3. East Archway (x: +14.0..+17.5, z: -5.2..+1.2) & East Library (x: +17.2..+34.6, z: -12.6..+8.6)
  if (x >= 14.0 && x <= 17.6 && z >= -5.2 && z <= 1.2) return true;
  if (x >= 17.2 && x <= 34.6 && z >= -12.6 && z <= 8.6) return true;
  // 4. South Archway (x: -3.2..+3.2, z: +16.0..+19.5) & South Hearth (x: -12.6..+12.6, z: +19.2..+32.6)
  if (x >= -3.2 && x <= 3.2 && z >= 16.0 && z <= 19.6) return true;
  if (x >= -12.6 && x <= 12.6 && z >= 19.2 && z <= 32.6) return true;
  // 5. North Secret Passage & Secret Treasure Vault (ONLY when secret door is open!)
  if (doorIsOpen) {
    if (x >= -3.2 && x <= 3.2 && z >= -23.8 && z <= -19.8) return true;
    if (x >= -6.8 && x <= 6.8 && z >= -36.5 && z <= -23.2) return true;
  }
  return false;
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
  renderer.toneMappingExposure = 1.15;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#221c18');
  scene.fog = new THREE.FogExp2('#221c18', 0.0055);

  const camera = new THREE.PerspectiveCamera(58, width / height, 0.25, 220);

  // Warm Medieval Castle Lighting across ALL 4 rooms + glowing Secret Treasure Vault!
  scene.add(new THREE.HemisphereLight('#fff2d6', '#332a24', 0.98));
  const dir = new THREE.DirectionalLight('#ffefd0', 1.4);
  dir.position.set(22, 28, 16);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  scene.add(dir);

  const addRoomLight = (color, intensity, dist, x, y, z) => {
    const l = new THREE.PointLight(color, intensity, dist, 1.4);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  addRoomLight('#fbbf24', 65, 38, 0, 12, -8); // Great Hall North
  addRoomLight('#fb923c', 60, 38, 0, 12, 8); // Great Hall South
  addRoomLight('#fb923c', 60, 32, -26, 8.5, -2); // West Armory
  addRoomLight('#fde68a', 60, 32, 26, 8.5, -2); // East Library
  addRoomLight('#fb923c', 65, 30, 0, 8.5, 26); // South Hearth
  const vaultLight = addRoomLight('#fbbf24', 110, 32, 0, 6.5, -31.5); // Golden Treasure Vault!

  const floorTex = makeStoneFloorTex();
  const wallTex = makeAshlarWallTex();
  const curtainTex = makeDamaskCurtainTex();
  const shaftTex = makeLightShaftTex();

  const mats = {
    floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.44, metalness: 0.05 }),
    wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.04 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: '#3b3530', roughness: 0.65 }),
    stoneTrim: new THREE.MeshStandardMaterial({ color: '#a59c8d', roughness: 0.58 }),
    stoneLight: new THREE.MeshStandardMaterial({ color: '#dcd6cb', roughness: 0.6 }),
    dado: new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 0.5 }),
    ceiling: new THREE.MeshStandardMaterial({ color: '#453c34', roughness: 0.8 }),
    beam: new THREE.MeshStandardMaterial({ color: '#2b1e16', roughness: 0.7 }),
    oak: new THREE.MeshStandardMaterial({ color: '#633c22', roughness: 0.68 }),
    crimson: new THREE.MeshStandardMaterial({ color: '#991b2b', roughness: 0.8 }),
    curtain: new THREE.MeshStandardMaterial({
      map: curtainTex,
      color: '#9c1e2a',
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
    gold: new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.22, metalness: 0.86 }),
    steel: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.26, metalness: 0.85 }),
    iron: new THREE.MeshStandardMaterial({ color: '#1b1e26', roughness: 0.52, metalness: 0.78, side: THREE.DoubleSide }),
    globe: new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.25 }),
    flame: new THREE.MeshBasicMaterial({ color: '#fb923c' }),
    glass: new THREE.MeshBasicMaterial({ color: '#e2ecff' }),
    treasureGlow: new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  };

  const flames = [];
  const floorMeshes = [];

  const addBox = (w, h, d, x, y, z, mat = mats.wall) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  // =========================================================================
  // 1. CENTER: GRAND GREAT HALL (`x: -16..+16, z: -22..+18, H = 22m`)
  // =========================================================================
  const hallFloor = addBox(32, 0.6, 40, 0, -0.3, -2, mats.floor);
  floorMeshes.push(hallFloor);

  // Crimson & Gold Carpet Crossroads pointing unmistakably to ALL 3 WING ARCHWAYS + THRONE!
  addBox(5.2, 0.06, 39, 0, 0.03, -1.5, mats.crimson); // North-South runner (Throne <-> South Hearth!)
  addBox(34, 0.06, 4.6, 0, 0.032, -2, mats.crimson); // East-West runner (West Armory <-> East Library!)

  const hallCeil = new THREE.Mesh(new THREE.PlaneGeometry(32, 40), mats.ceiling);
  hallCeil.rotation.x = Math.PI / 2;
  hallCeil.position.set(0, CEIL_HALL, -2);
  scene.add(hallCeil);

  for (const rz of [-18, -8, 2, 12]) {
    addBox(32, 1.15, 1.15, 0, CEIL_HALL - 0.58, rz, mats.beam);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.45, 8, 24, Math.PI), mats.stoneTrim);
    rib.position.set(0, 12.2, rz);
    scene.add(rib);
  }
  for (const cz of [-10, 6]) {
    const ch = buildChandelier(mats, flames, 4.2, 12, CEIL_HALL - 13.0);
    ch.position.set(0, 13.0, cz);
    scene.add(ch);
  }

  // Great Hall West Wall (`x = -16`) & East Wall (`x = +16`) WITH WIDE ARCHWAY OPENINGS AT `z = -2`!
  const winHalfW = 2.4;
  const winStraightH = 9.5;
  const archWinShape = new THREE.Shape();
  archWinShape.moveTo(-winHalfW, 0);
  archWinShape.lineTo(-winHalfW, winStraightH);
  archWinShape.absarc(0, winStraightH, winHalfW, Math.PI, 0, true);
  archWinShape.lineTo(winHalfW, 0);
  archWinShape.closePath();
  const winPaneGeo = new THREE.ShapeGeometry(archWinShape, 18);
  const cTotalH = winStraightH + winHalfW + 3.2;
  const cLeftGeo = buildSweptCurtainGeometry(-1, { outerX: winHalfW + 0.75, totalH: cTotalH });
  const cRightGeo = buildSweptCurtainGeometry(1, { outerX: winHalfW + 0.75, totalH: cTotalH });

  for (const side of [-1, 1]) {
    const wx = side * 16.0;
    const isEast = side === 1;
    // North segment (z: -22 .. -5.7) + South segment (z: +1.7 .. +18) + Upper lintel above archway
    addBox(1.0, CEIL_HALL, 16.3, wx, CEIL_HALL / 2, -13.85);
    addBox(1.0, CEIL_HALL, 16.3, wx, CEIL_HALL / 2, 9.85);
    addBox(1.0, CEIL_HALL - ARCH_H, ARCH_W, wx, ARCH_H + (CEIL_HALL - ARCH_H) / 2, -2.0);

    // Grand Illuminated Archway into West Armory / East Library!
    const arch = buildArchwayFrame(mats, flames, isEast ? 'East Library' : 'West Armory', 'Great Hall');
    arch.position.set(wx, 0, -2.0);
    arch.rotation.y = isEast ? -Math.PI / 2 : Math.PI / 2;
    scene.add(arch);

    // Tall Gothic Arched Windows with Swept Damask Curtains & Golden Sunbeams on solid wall sections!
    for (const wz of [-14, 10]) {
      const wg = new THREE.Group();
      wg.position.set(wx - side * 0.55, 3.6, wz);
      wg.rotation.y = isEast ? -Math.PI / 2 : Math.PI / 2;
      scene.add(wg);
      const pane = new THREE.Mesh(winPaneGeo, mats.glass);
      pane.position.z = 0.08;
      const cL = new THREE.Mesh(cLeftGeo, mats.curtain);
      cL.position.y = -3.2;
      const cR = new THREE.Mesh(cRightGeo, mats.curtain);
      cR.position.y = -3.2;
      wg.add(pane, cL, cR);

      const shaft = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 24),
        new THREE.MeshBasicMaterial({
          map: shaftTex,
          color: '#fff3d6',
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      shaft.position.set(wx - side * 7.5, 8.2, wz);
      shaft.rotation.z = isEast ? -0.78 : 0.78;
      shaft.rotation.y = Math.PI / 2;
      scene.add(shaft);
    }
  }

  // Great Hall South Wall (`z = +18`) WITH WIDE ARCHWAY OPENING INTO SOUTH HEARTH AT `x = 0`!
  addBox(12.3, CEIL_HALL, 1.0, -9.85, CEIL_HALL / 2, 18.0);
  addBox(12.3, CEIL_HALL, 1.0, 9.85, CEIL_HALL / 2, 18.0);
  addBox(ARCH_W, CEIL_HALL - ARCH_H, 1.0, 0, ARCH_H + (CEIL_HALL - ARCH_H) / 2, 18.0);
  const southArch = buildArchwayFrame(mats, flames, 'South Hearth', 'Great Hall');
  southArch.position.set(0, 0, 18.0);
  southArch.rotation.y = Math.PI;
  scene.add(southArch);

  // =========================================================================
  // 2. WEST WING: ROYAL ARMORY (`x: -36..-16, z: -14..+10, H = 12.5m`)
  // =========================================================================
  const westFloor = addBox(20, 0.6, 24, -26, -0.3, -2, mats.floor);
  floorMeshes.push(westFloor);
  addBox(18, 0.06, 4.2, -25, 0.03, -2, mats.crimson);
  addBox(1.0, CEIL_WING, 24, -36, CEIL_WING / 2, -2); // Far West wall
  addBox(20, CEIL_WING, 1.0, -26, CEIL_WING / 2, -14); // North wall
  addBox(20, CEIL_WING, 1.0, -26, CEIL_WING / 2, 10); // South wall
  const westCeil = new THREE.Mesh(new THREE.PlaneGeometry(20, 24), mats.ceiling);
  westCeil.rotation.x = Math.PI / 2;
  westCeil.position.set(-26, CEIL_WING, -2);
  scene.add(westCeil);
  const westCh = buildChandelier(mats, flames, 2.8, 8, CEIL_WING - 8.2);
  westCh.position.set(-26, 8.2, -2);
  scene.add(westCh);

  // =========================================================================
  // 3. EAST WING: ROYAL LIBRARY (`x: +16..+36, z: -14..+10, H = 12.5m`)
  // =========================================================================
  const eastFloor = addBox(20, 0.6, 24, 26, -0.3, -2, mats.floor);
  floorMeshes.push(eastFloor);
  addBox(18, 0.06, 4.2, 25, 0.03, -2, mats.crimson);
  addBox(1.0, CEIL_WING, 24, 36, CEIL_WING / 2, -2); // Far East wall
  addBox(20, CEIL_WING, 1.0, 26, CEIL_WING / 2, -14); // North wall
  addBox(20, CEIL_WING, 1.0, 26, CEIL_WING / 2, 10); // South wall
  const eastCeil = new THREE.Mesh(new THREE.PlaneGeometry(20, 24), mats.ceiling);
  eastCeil.rotation.x = Math.PI / 2;
  eastCeil.position.set(26, CEIL_WING, -2);
  scene.add(eastCeil);
  const eastCh = buildChandelier(mats, flames, 2.8, 8, CEIL_WING - 8.2);
  eastCh.position.set(26, 8.2, -2);
  scene.add(eastCh);

  // =========================================================================
  // 4. SOUTH WING: HEARTH & BANQUET HALL (`x: -14..+14, z: +18..+34, H = 12.5m`)
  // =========================================================================
  const southFloor = addBox(28, 0.6, 16, 0, -0.3, 26, mats.floor);
  floorMeshes.push(southFloor);
  addBox(4.8, 0.06, 13, 0, 0.03, 24.5, mats.crimson);
  addBox(28, CEIL_WING, 1.0, 0, CEIL_WING / 2, 34); // Far South wall
  addBox(1.0, CEIL_WING, 16, -14, CEIL_WING / 2, 26); // West wall
  addBox(1.0, CEIL_WING, 16, 14, CEIL_WING / 2, 26); // East wall
  const southCeil = new THREE.Mesh(new THREE.PlaneGeometry(28, 16), mats.ceiling);
  southCeil.rotation.x = Math.PI / 2;
  southCeil.position.set(0, CEIL_WING, 26);
  scene.add(southCeil);
  const southCh = buildChandelier(mats, flames, 3.0, 8, CEIL_WING - 8.2);
  southCh.position.set(0, 8.2, 26);
  scene.add(southCh);

  // =========================================================================
  // 5. NORTH WALL + SLIDING SECRET PASSAGE -> GOLDEN SECRET TREASURE CHAMBER!
  // =========================================================================
  addBox(12.2, CEIL_HALL, 1.1, -9.9, CEIL_HALL / 2, -22.0);
  addBox(12.2, CEIL_HALL, 1.1, 9.9, CEIL_HALL / 2, -22.0);
  addBox(7.6, CEIL_HALL - 7.2, 1.1, 0, 7.2 + (CEIL_HALL - 7.2) / 2, -22.0);

  // Sliding Hidden Stone Wall Panel (rumbles smoothly aside when the secret latch is pulled!)
  const secretDoorPanel = addBox(7.6, 7.2, 1.05, 0, 3.6, -22.0, mats.wall);

  // Secret Treasure Chamber (`x: -8..+8, z: -22..-38`)
  const vaultFloor = addBox(16, 0.6, 16, 0, -0.3, -30, mats.floor);
  floorMeshes.push(vaultFloor);
  addBox(4.8, 0.06, 15, 0, 0.03, -29.5, mats.crimson);
  addBox(16, 11, 1.0, 0, 5.5, -38); // Vault back wall
  addBox(1.0, 11, 16, -8, 5.5, -30); // Vault west wall
  addBox(1.0, 11, 16, 8, 5.5, -30); // Vault east wall
  const vaultCeil = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), mats.ceiling);
  vaultCeil.rotation.x = Math.PI / 2;
  vaultCeil.position.set(0, 11, -30);
  scene.add(vaultCeil);

  // Glowing Golden Light Beam pouring out of the opened Secret Passage!
  const vaultBeam = new THREE.Mesh(new THREE.ConeGeometry(4.2, 11, 18, 1, true), mats.treasureGlow);
  vaultBeam.position.set(0, 5.2, CROWN_Z);
  scene.add(vaultBeam);

  // GLEAMING TREASURE CHEST + GOLD COINS + FLOATING SUMMIT CROWN!
  const crownPedestal = new THREE.Group();
  crownPedestal.position.set(0, 0, CROWN_Z);
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.95, 1.35, 16), mats.stoneDark);
  pedBase.position.y = 0.68;
  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 1.45), mats.oak);
  chestBox.position.set(0, 1.85, 0);
  const chestGold = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.35, 1.2), mats.gold);
  chestGold.position.set(0, 2.48, 0);
  const chestLid = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.32, 1.45), mats.oak);
  chestLid.position.set(0, 2.85, -0.78);
  chestLid.rotation.x = -0.85;
  crownPedestal.add(pedBase, chestBox, chestGold, chestLid);

  // Piles of gold around the Treasure Pedestal
  for (let c = 0; c < 10; c += 1) {
    const a = (c / 10) * Math.PI * 2;
    const coinPile = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (c % 3) * 0.14, 0), mats.gold);
    coinPile.scale.set(1.2, 0.55, 1.2);
    coinPile.position.set(Math.cos(a) * 2.5, 0.22, Math.sin(a) * 2.5);
    crownPedestal.add(coinPile);
  }

  const crownGroup = new THREE.Group();
  crownGroup.position.y = 3.55;
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.18, 10, 24), mats.gold);
  crownBand.rotation.x = Math.PI / 2;
  crownGroup.add(crownBand);
  for (let p = 0; p < 6; p += 1) {
    const a = (p / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 6), mats.gold);
    spike.position.set(Math.cos(a) * 0.7, 0.4, Math.sin(a) * 0.7);
    crownGroup.add(spike);
  }
  crownPedestal.add(crownGroup);
  scene.add(crownPedestal);

  // =========================================================================
  // 6. ALL 14 REACHABLE INTERACTIVE PROPS ACROSS THE 4 CASTLE ROOMS!
  // =========================================================================
  let thronePropMesh = null;
  const propMeshes = THRONE_PROPS.map((p) => {
    const m = buildCastlePropMesh(p, mats, flames);
    if (p.id === 'throne_seat') thronePropMesh = m;
    scene.add(m);
    return m;
  });

  // Playable Climber Avatar (spawns right in the heart of the Great Hall facing North!)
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
  avatar.position.set(0, 0, 4.5);
  scene.add(avatar);

  // =========================================================================
  // 7. FULL 360° FREE-LOOK CAMERA + JOYSTICK / WASD / TAP-TO-WALK!
  // =========================================================================
  let camYaw = 0;
  let camPitch = 0.24;
  let camDistance = 12.5;
  let firstPerson = false;

  const keys = new Set();
  const joyVec = { x: 0, y: 0 };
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
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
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
        if (d < 4.5) onClaimCrown?.();
        else clickTarget = { x: 0, z: CROWN_Z + 2.2, claimCrown: true };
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
          if (dist <= 4.4 && !inspectedSet.has(pr.id)) {
            onInspectProp?.(pr.id);
          } else {
            clickTarget = { x: pr.x, z: pr.z, autoInspectId: pr.id };
          }
          return;
        }
      }
    }

    const floorHits = raycaster.intersectObjects(floorMeshes, false);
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
        camDistance = Math.max(5.5, Math.min(22, camDistance * (lastPinchDist / dist)));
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

  const camSmoothPos = new THREE.Vector3(0, 6.5, 15.5);
  const camSmoothLook = new THREE.Vector3(0, 2.4, -2);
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
    crownGroup.rotation.y = elapsed * 1.6;
    crownGroup.position.y = 3.55 + Math.sin(elapsed * 2.5) * 0.2;

    // Smoothly rumble open BOTH the North Secret Stone Wall AND slide the High Throne aside!
    const targetSlide = doorIsOpen ? 1 : 0;
    doorSlide += (targetSlide - doorSlide) * Math.min(1, dt * 1.9);
    secretDoorPanel.position.x = doorSlide * 7.8;
    if (thronePropMesh) {
      thronePropMesh.position.x = doorSlide * 6.4;
    }
    vaultLight.intensity = doorIsOpen ? 135 : 40;
    vaultBeam.visible = doorIsOpen;

    // Arrow keys rotate camera 360° & tilt up/down
    if (keys.has('arrowleft')) camYaw += 2.0 * dt;
    if (keys.has('arrowright')) camYaw -= 2.0 * dt;
    if (keys.has('arrowup')) camPitch = Math.max(-0.42, camPitch - 1.3 * dt);
    if (keys.has('arrowdown')) camPitch = Math.min(0.95, camPitch + 1.3 * dt);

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
      if (clickTarget.claimCrown && d < 3.4 && doorIsOpen) {
        clickTarget = null;
        onClaimCrown?.();
      } else if (clickTarget.autoInspectId && d < 3.4) {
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

    const speed = 12.2;
    if (Math.hypot(vx, vz) > 0.05) {
      const tryX = avatar.position.x + vx * speed * dt;
      const tryZ = avatar.position.z + vz * speed * dt;
      // Independent axis sliding along castle walls & archways!
      if (isWalkableCastlePos(tryX, tryZ, doorIsOpen)) {
        avatar.position.x = tryX;
        avatar.position.z = tryZ;
      } else if (isWalkableCastlePos(tryX, avatar.position.z, doorIsOpen)) {
        avatar.position.x = tryX;
      } else if (isWalkableCastlePos(avatar.position.x, tryZ, doorIsOpen)) {
        avatar.position.z = tryZ;
      } else {
        clickTarget = null;
      }
      avatar.rotation.y = Math.atan2(vx, vz);
      avatar.position.y = Math.abs(Math.sin(now * 0.015)) * 0.24;
    } else {
      avatar.position.y *= Math.max(0, 1 - dt * 10);
    }

    // Close-range discovery (< 4.3m) + subtle checked/close ring feedback!
    let closest = null;
    let closestDist = 4.3;
    for (let i = 0; i < THRONE_PROPS.length; i += 1) {
      const pr = THRONE_PROPS[i];
      const pm = propMeshes[i];
      const px = pm.position.x;
      const pz = pm.position.z;
      const d = Math.hypot(avatar.position.x - px, avatar.position.z - pz);
      const checked = inspectedSet.has(pr.id);

      if (checked) {
        pm.userData.ringMat.color.set('#34d399');
        pm.userData.ringMat.opacity = 0.24;
      } else if (d < 4.5) {
        pm.userData.ringMat.color.set('#fbbf24');
        pm.userData.ringMat.opacity = 0.65 + Math.sin(elapsed * 5) * 0.2;
      } else {
        pm.userData.ringMat.opacity = 0.0;
      }

      if (!checked && d < closestDist) {
        closestDist = d;
        closest = pr;
      }
    }
    nearestProp = closest;
    nearCrown = doorIsOpen && Math.hypot(avatar.position.x, avatar.position.z - CROWN_Z) < 4.4;

    uiAccum += dt;
    if (uiAccum > 0.1) {
      uiAccum = 0;
      const currentRoom =
        avatar.position.z < -21.5
          ? 'Secret Treasure Vault'
          : avatar.position.x < -16.2
            ? 'West Armory'
            : avatar.position.x > 16.2
              ? 'East Library'
              : avatar.position.z > 18.2
                ? 'South Hearth'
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
      const effPitch = Math.max(0.05, camPitch);
      const upLookLift = camPitch < 0.05 ? (0.05 - camPitch) * 14 : 0;
      const horiz = Math.cos(effPitch) * camDistance;
      // Pull camera slightly closer inside narrower side wings/vault so walls never block your view!
      const inWing =
        avatar.position.x < -15 || avatar.position.x > 15 || avatar.position.z > 17 || avatar.position.z < -21;
      const distScale = inWing ? 0.72 : 1.0;
      desiredCamPos.set(
        avatar.position.x - fwdX * horiz * distScale,
        Math.max(1.8, Math.min(inWing ? CEIL_WING - 1.5 : CEIL_HALL - 1.8, 2.2 + Math.sin(effPitch) * camDistance * distScale)),
        avatar.position.z - fwdZ * horiz * distScale
      );
      desiredCamLook.set(
        avatar.position.x + fwdX * 3.2,
        avatar.position.y + 2.1 + upLookLift,
        avatar.position.z + fwdZ * 3.2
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
