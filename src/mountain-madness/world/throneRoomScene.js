/* ============================================================================
   MOUNTAIN MADNESS — GRAND MULTI-ROOM MEDIEVAL CASTLE HALL FINALE
   - Chess-Hall inspired atmospheric stone Great Hall (`36m × 48m × 15m`) with
     ribbed Gothic ceiling arches, tall stained-glass lancet windows, iron
     candle chandeliers, flickering wall torches, West Armory Alcove, East
     Hearth Lounge, and a Grand Medieval Stone Staircase climbing to the
     Upper Royal Library Balcony (`y = 4.2m`)!
   - 18 rich medieval curiosities — ZERO hot/cold radar, ZERO room-wide glow
     markers, ZERO setback trapdoors!
   - Close-proximity discovery only (`< 2.75m`): inspect torches, books,
     armor, portraits, shields & statues until you trigger the randomized
     Secret Mechanism — sliding open the hidden stone wall behind the Throne
     to reveal the torch-lit Secret Vault & floating Summit Crown!
   ============================================================================ */

import * as THREE from 'three';
import { THRONE_PROPS } from '../data/mountainConfig.js';
import { mountainAudio } from '../audio/mountainAudio.js';

function makeStoneFloorTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#333842';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const alt = ((x / 64 + y / 64) % 2) === 0;
      ctx.fillStyle = alt ? '#474c57' : '#3b404b';
      ctx.fillRect(x + 2, y + 2, 60, 60);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 12);
  return tex;
}

function makeAshlarWallTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3c404a';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    const off = ((y / 32) % 2) * 32;
    for (let x = -32; x < 288; x += 64) {
      const v = 76 + ((x * 3 + y * 5) % 22);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
      ctx.fillRect(x + off + 2, y + 2, 60, 28);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  return tex;
}

function buildCastlePropMesh(prop, mats, flames) {
  const g = new THREE.Group();
  g.position.set(prop.x, prop.y || 0, prop.z);

  if (prop.kind === 'torch') {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.35), mats.iron);
    bracket.position.y = 2.0;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 1.15, 8), mats.iron);
    pole.position.y = 2.4;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.24, 8), mats.iron);
    cup.position.y = 2.95;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 8), mats.flame);
    flame.position.y = 3.32;
    flames.push(flame);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.0, 8), mats.stoneDark);
    ped.position.y = 1.0;
    g.add(ped, bracket, pole, cup, flame);
  } else if (prop.kind === 'armor') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.98, 0.36, 12), mats.stoneDark);
    base.position.y = 0.18;
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.9, 10), mats.steel);
    legs.position.y = 0.8;
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 1.05, 10), mats.steel);
    cuirass.position.y = 1.72;
    cuirass.castShadow = true;
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mats.steel);
    helm.position.y = 2.52;
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 8), mats.crimson);
    plume.position.set(0, 3.0, -0.1);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.0, 0.06), mats.steel);
    sword.position.set(0.55, 1.35, 0.2);
    g.add(base, legs, cuirass, helm, plume, sword);
  } else if (prop.kind === 'throne') {
    const dais = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.55, 3.8), mats.stoneDark);
    dais.position.y = 0.28;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.15, 1.7), mats.oak);
    seat.position.y = 1.1;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.2, 0.42), mats.oak);
    back.position.set(0, 2.7, -0.72);
    back.castShadow = true;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 1.4), mats.crimson);
    cushion.position.set(0, 1.75, 0.06);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mats.gold);
    crest.position.set(0, 5.0, -0.68);
    g.add(dais, seat, back, cushion, crest);
  } else if (prop.kind === 'statue') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.35, 1.7), mats.stoneDark);
    plinth.position.y = 0.68;
    plinth.castShadow = true;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.15, 1.25), mats.stoneLight);
    body.position.y = 1.92;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), mats.stoneLight);
    head.position.set(0, 2.72, 0.28);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, 0.9), mats.stoneLight);
    wingL.position.set(-0.62, 2.35, -0.15);
    wingL.rotation.z = 0.35;
    const wingR = wingL.clone();
    wingR.position.x = 0.62;
    wingR.rotation.z = -0.35;
    g.add(plinth, body, head, wingL, wingR);
  } else if (prop.kind === 'banner') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.4, 8), mats.gold);
    pole.position.y = 2.7;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.0, 2.1), mats.crimson);
    cloth.position.set(0.2, 2.9, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 2.15), mats.gold);
    trim.position.set(0.2, 1.0, 0);
    g.add(pole, cloth, trim);
  } else if (prop.kind === 'bookshelf') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.2, 0.95), mats.oak);
    frame.position.y = 2.1;
    frame.castShadow = true;
    g.add(frame);
    const bookColors = ['#991b1b', '#1e40af', '#065f46', '#92400e', '#581c87'];
    for (let row = 0; row < 4; row += 1) {
      for (let b = 0; b < 7; b += 1) {
        const bm = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.68 + ((row + b) % 3) * 0.08, 0.52),
          new THREE.MeshStandardMaterial({ color: bookColors[(row * 3 + b) % bookColors.length], roughness: 0.7 })
        );
        bm.position.set(-1.38 + b * 0.46, 0.65 + row * 0.92, -0.36);
        g.add(bm);
      }
    }
  } else if (prop.kind === 'globe') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 1.2, 12), mats.oak);
    stand.position.y = 0.6;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 22), mats.gold);
    ring.position.y = 2.0;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 14), mats.globe);
    orb.position.y = 2.0;
    g.add(stand, ring, orb);
  } else if (prop.kind === 'fireplace') {
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.8, 4.2), mats.stoneDark);
    hearth.position.y = 1.9;
    hearth.castShadow = true;
    const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.36, 4.6), mats.oak);
    mantel.position.y = 3.2;
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.35, 8), mats.flame);
    fire.position.set(-0.45, 0.85, 0);
    flames.push(fire);
    g.add(hearth, mantel, fire);
  } else if (prop.kind === 'portrait') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 2.2), mats.gold);
    frame.position.y = 2.8;
    const canvas = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.55, 1.75), mats.crimson);
    canvas.position.y = 2.8;
    const sil = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mats.stoneLight);
    sil.scale.set(0.3, 1.1, 0.9);
    sil.position.set(-0.14, 3.1, 0);
    g.add(frame, canvas, sil);
  } else if (prop.kind === 'shield') {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.1, 1.65), mats.steel);
    back.position.y = 2.4;
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.85), mats.gold);
    crest.position.set(0.05, 2.5, 0);
    g.add(back, crest);
  } else {
    // Iron-Bound War Chest
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 2.2), mats.oak);
    body.position.y = 0.55;
    body.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 2.26), mats.iron);
    band.position.y = 0.95;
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
  const getTargetDpr = () => Math.min(window.devicePixelRatio || 1, 2.5);
  renderer.setSize(width, height);
  renderer.setPixelRatio(getTargetDpr());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#161321');
  scene.fog = new THREE.FogExp2('#161321', 0.014);

  const camera = new THREE.PerspectiveCamera(50, width / height, 0.3, 180);

  // Dramatic Medieval Castle Lighting (warm torchlight + cool twilight through arched windows!)
  scene.add(new THREE.HemisphereLight('#fde68a', '#2b2440', 0.82));
  const dir = new THREE.DirectionalLight('#fff2d6', 1.45);
  dir.position.set(14, 24, 16);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.camera.left = -24;
  dir.shadow.camera.right = 24;
  dir.shadow.camera.top = 26;
  dir.shadow.camera.bottom = -26;
  scene.add(dir);

  const torchLight1 = new THREE.PointLight('#fb923c', 42, 28, 1.5);
  torchLight1.position.set(-10, 6.5, 4);
  const torchLight2 = new THREE.PointLight('#fb923c', 42, 28, 1.5);
  torchLight2.position.set(10, 6.5, 4);
  const libraryLight = new THREE.PointLight('#fde68a', 38, 26, 1.5);
  libraryLight.position.set(0, 9.2, 18);
  const vaultLight = new THREE.PointLight('#fbbf24', 52, 22, 1.4);
  vaultLight.position.set(0, 4.6, -24.5);
  scene.add(torchLight1, torchLight2, libraryLight, vaultLight);

  const floorTex = makeStoneFloorTex();
  const wallTex = makeAshlarWallTex();

  const mats = {
    floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.48 }),
    wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.78 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: '#474c57', roughness: 0.76 }),
    stoneLight: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.62 }),
    oak: new THREE.MeshStandardMaterial({ color: '#5c3820', roughness: 0.72 }),
    crimson: new THREE.MeshStandardMaterial({ color: '#9f1239', roughness: 0.78 }),
    gold: new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.85 }),
    steel: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.26, metalness: 0.85 }),
    iron: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.78 }),
    globe: new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.25 }),
    flame: new THREE.MeshBasicMaterial({ color: '#fb923c' }),
    glass: new THREE.MeshBasicMaterial({ color: '#7dd3fc' }),
  };

  // =========================================================================
  // 1. GRAND MEDIEVAL GREAT HALL, ARMORY & HEARTH ALCOVES, & UPPER LIBRARY!
  // =========================================================================
  const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.6, 40), mats.floor);
  mainFloor.position.set(0, -0.3, 2);
  mainFloor.receiveShadow = true;
  scene.add(mainFloor);

  // Crimson Royal Carpet down the center nave
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.06, 28), mats.crimson);
  carpet.position.set(0, 0.03, -1);
  carpet.receiveShadow = true;
  scene.add(carpet);

  // East & West Stone Walls with Gothic Arched Stained-Glass Windows
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 15, 42), mats.wall);
    sw.position.set(side * 17.5, 7.5, 2);
    scene.add(sw);
    for (const wz of [-10, -2, 6, 14]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.2, 2.4), mats.glass);
      pane.position.set(side * 16.95, 7.8, wz);
      scene.add(pane);
    }
    // Tall Gothic Nave Pillars!
    for (const pz of [-11, -3, 5, 13]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 14.5, 10), mats.stoneDark);
      col.position.set(side * 11.8, 7.25, pz);
      col.castShadow = true;
      scene.add(col);
    }
  }

  // Overhead Vaulted Stone Arch Ribs & Two Wrought-Iron Candle Chandeliers
  for (const rz of [-11, -3, 5, 13]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.42, 8, 22, Math.PI), mats.stoneDark);
    rib.position.set(0, 11.2, rz);
    scene.add(rib);
  }
  const flames = [];
  for (const cz of [-4, 6]) {
    const chand = new THREE.Group();
    chand.position.set(0, 10.6, cz);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.2, 6), mats.iron);
    chain.position.y = 2.6;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.12, 8, 24), mats.iron);
    hoop.rotation.x = Math.PI / 2;
    chand.add(chain, hoop);
    for (let c = 0; c < 8; c += 1) {
      const a = (c / 8) * Math.PI * 2;
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 6), mats.stoneLight);
      candle.position.set(Math.cos(a) * 2.6, 0.3, Math.sin(a) * 2.6);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 6), mats.flame);
      fl.position.set(Math.cos(a) * 2.6, 0.72, Math.sin(a) * 2.6);
      flames.push(fl);
      chand.add(candle, fl);
    }
    scene.add(chand);
  }

  // South Wall & UPPER ROYAL LIBRARY BALCONY (`y = 4.2m`, `z = 15..22`) + GRAND STONE STAIRS!
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(36, 15, 0.9), mats.wall);
  southWall.position.set(0, 7.5, 22.0);
  scene.add(southWall);

  const balconyFloor = new THREE.Mesh(new THREE.BoxGeometry(34, 0.55, 7.6), mats.floor);
  balconyFloor.position.set(0, 3.92, 18.2);
  balconyFloor.receiveShadow = true;
  scene.add(balconyFloor);

  // Balcony Stone Balustrades (leaving central grand stair opening at x = -3.4..3.4!)
  for (const bx of [-10.2, 10.2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.05, 0.38), mats.stoneDark);
    rail.position.set(bx, 4.72, 14.55);
    scene.add(rail);
  }

  // Grand Medieval Stone Staircase connecting Main Floor (`z = 9.2, y = 0`) -> Balcony (`z = 14.6, y = 4.2`)!
  const stairSteps = 14;
  for (let i = 0; i < stairSteps; i += 1) {
    const frac = (i + 0.5) / stairSteps;
    const stepTop = ((i + 1) / stairSteps) * 4.2;
    const step = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.36, 0.45), mats.stoneDark);
    step.position.set(0, stepTop - 0.18, 9.2 + frac * 5.4);
    step.receiveShadow = true;
    scene.add(step);
  }

  // =========================================================================
  // 2. NORTH WALL + SLIDING SECRET STONE DOOR -> TORCH-LIT CROWN VAULT!
  // =========================================================================
  for (const nx of [-10.5, 10.5]) {
    const northSide = new THREE.Mesh(new THREE.BoxGeometry(15, 15, 1.0), mats.wall);
    northSide.position.set(nx, 7.5, -17.5);
    scene.add(northSide);
  }
  const northLintel = new THREE.Mesh(new THREE.BoxGeometry(6.2, 9.2, 1.0), mats.wall);
  northLintel.position.set(0, 10.4, -17.5);
  scene.add(northLintel);

  // Hidden Secret Stone Wall Panel (slides smoothly aside once the mechanism is triggered!)
  const secretDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(6.0, 5.8, 0.92), mats.wall);
  secretDoorPanel.position.set(0, 2.9, -17.5);
  scene.add(secretDoorPanel);

  // Secret Vault Chamber (`z = -17.5 .. -28.5`)
  const vaultFloor = new THREE.Mesh(new THREE.BoxGeometry(11, 0.6, 12), mats.floor);
  vaultFloor.position.set(0, -0.3, -23.0);
  vaultFloor.receiveShadow = true;
  scene.add(vaultFloor);
  const vaultBack = new THREE.Mesh(new THREE.BoxGeometry(11, 9, 0.8), mats.wall);
  vaultBack.position.set(0, 4.5, -28.8);
  scene.add(vaultBack);
  for (const vx of [-5.5, 5.5]) {
    const vw = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 12), mats.wall);
    vw.position.set(vx, 4.5, -23.0);
    scene.add(vw);
  }

  // Floating Gleaming SUMMIT CROWN on a Velvet Pedestal inside the Secret Vault!
  const crownPedestal = new THREE.Group();
  crownPedestal.position.set(0, 0, -25.2);
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 1.35, 16), mats.stoneDark);
  pedBase.position.y = 0.68;
  const pedCloth = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.16, 16), mats.crimson);
  pedCloth.position.y = 1.4;
  const crownGroup = new THREE.Group();
  crownGroup.position.y = 2.15;
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.14, 10, 24), mats.gold);
  crownBand.rotation.x = Math.PI / 2;
  crownGroup.add(crownBand);
  for (let p = 0; p < 6; p += 1) {
    const a = (p / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 6), mats.gold);
    spike.position.set(Math.cos(a) * 0.56, 0.32, Math.sin(a) * 0.56);
    crownGroup.add(spike);
  }
  crownPedestal.add(pedBase, pedCloth, crownGroup);
  scene.add(crownPedestal);

  // =========================================================================
  // 3. ALL 18 INTERACTIVE MEDIEVAL CURIOSITIES (NO GLOW RINGS ACROSS THE ROOM!)
  // =========================================================================
  const propMeshes = THRONE_PROPS.map((p) => {
    const m = buildCastlePropMesh(p, mats, flames);
    scene.add(m);
    return m;
  });

  // Playable Cute Climber Avatar
  const avatar = new THREE.Group();
  const cloak = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 1.55, 18),
    new THREE.MeshStandardMaterial({ color: player.cloak || '#fb7185', roughness: 0.42 })
  );
  cloak.position.y = 0.78;
  cloak.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#fff5e6', roughness: 0.45 })
  );
  head.position.y = 1.68;
  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.9, 16),
    new THREE.MeshStandardMaterial({ color: player.hat || '#fff1f2', roughness: 0.35 })
  );
  hat.position.y = 2.3;
  avatar.add(cloak, head, hat);
  avatar.position.set(0, 0, 6.5);
  scene.add(avatar);

  // Floor/Balcony Elevation Helper for Smooth Stair Climbing!
  function getCastleFloorY(x, z) {
    if (z >= 14.6) return 4.2;
    if (z >= 9.2 && z < 14.6 && Math.abs(x) <= 3.3) {
      return ((z - 9.2) / 5.4) * 4.2;
    }
    return 0;
  }

  const keys = new Set();
  let clickTarget = null;
  let inspectedSet = new Set(inspectedPropIds);
  let doorIsOpen = Boolean(secretDoorOpen);
  let doorSlide = doorIsOpen ? 1 : 0;
  let nearestProp = null;
  let nearCrown = false;

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      keys.add(k);
      clickTarget = null;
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
  const onBlur = () => keys.clear();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const onPointerDown = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    if (doorIsOpen) {
      const crownHits = raycaster.intersectObject(crownPedestal, true);
      if (crownHits.length > 0) {
        const d = Math.hypot(avatar.position.x, avatar.position.z - -25.2);
        if (d < 3.2) onClaimCrown?.();
        else clickTarget = { x: 0, z: -24.5, claimCrown: true };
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
          if (dist <= 2.85 && Math.abs(avatar.position.y - (pr.y || 0)) < 1.5 && !inspectedSet.has(pr.id)) {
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

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(getTargetDpr());
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  let rafId = 0;
  let prev = performance.now();
  let uiAccum = 0;

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - prev) / 1000, 0.05);
    const elapsed = now * 0.001;
    prev = now;

    // Flicker medieval wall & chandelier flames + spin floating Crown!
    for (let i = 0; i < flames.length; i += 1) {
      flames[i].scale.y = 0.85 + Math.sin(elapsed * 11 + i * 1.7) * 0.18;
    }
    crownGroup.rotation.y = elapsed * 1.4;
    crownGroup.position.y = 2.18 + Math.sin(elapsed * 2.4) * 0.16;

    // Smoothly slide open the hidden stone door when triggered!
    const targetSlide = doorIsOpen ? 1 : 0;
    doorSlide += (targetSlide - doorSlide) * Math.min(1, dt * 2.2);
    secretDoorPanel.position.x = doorSlide * 6.2;

    // Player walking & stair climbing
    let vx = 0;
    let vz = 0;
    if (keys.has('w') || keys.has('arrowup')) vz -= 1;
    if (keys.has('s') || keys.has('arrowdown')) vz += 1;
    if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
    if (keys.has('d') || keys.has('arrowright')) vx += 1;

    if (vx !== 0 || vz !== 0) {
      const len = Math.hypot(vx, vz) || 1;
      vx /= len;
      vz /= len;
    } else if (clickTarget) {
      const dx = clickTarget.x - avatar.position.x;
      const dz = clickTarget.z - avatar.position.z;
      const d = Math.hypot(dx, dz);
      if (clickTarget.claimCrown && d < 2.2 && doorIsOpen) {
        clickTarget = null;
        onClaimCrown?.();
      } else if (clickTarget.autoInspectId && d < 2.4) {
        const idToInspect = clickTarget.autoInspectId;
        clickTarget = null;
        if (!inspectedSet.has(idToInspect)) onInspectProp?.(idToInspect);
      } else if (d < 0.4) {
        clickTarget = null;
      } else {
        vx = dx / d;
        vz = dz / d;
      }
    }

    const speed = 9.8;
    const moving = Math.hypot(vx, vz) > 0.05;
    if (moving) {
      let nx = avatar.position.x + vx * speed * dt;
      let nz = avatar.position.z + vz * speed * dt;

      // Room bounds (with secret vault opening at x = -2.4..2.4 when door is open!)
      if (nz < -16.2) {
        if (doorIsOpen && Math.abs(nx) < 2.45) {
          nx = Math.max(-4.2, Math.min(4.2, nx));
          nz = Math.max(-27.2, nz);
        } else {
          nz = -16.2;
        }
      } else {
        nx = Math.max(-16.0, Math.min(16.0, nx));
        nz = Math.min(20.6, nz);
      }

      // Balcony parapet guard: only cross z = 14.5 via the central grand stairs (|x| <= 3.1)!
      const curY = getCastleFloorY(avatar.position.x, avatar.position.z);
      const nextY = getCastleFloorY(nx, nz);
      if (Math.abs(nextY - curY) > 1.8) {
        nz = avatar.position.z;
      }

      avatar.position.x = nx;
      avatar.position.z = nz;
      avatar.rotation.y = Math.atan2(vx, vz);
      avatar.position.y = getCastleFloorY(nx, nz) + Math.abs(Math.sin(now * 0.015)) * 0.25;
    } else {
      const floorY = getCastleFloorY(avatar.position.x, avatar.position.z);
      avatar.position.y += (floorY - avatar.position.y) * Math.min(1, dt * 10);
    }

    // Close-proximity discovery ONLY (< 2.75m & same floor level) — zero room-wide spoilers!
    let closest = null;
    let closestDist = 2.75;
    for (const pr of THRONE_PROPS) {
      if (inspectedSet.has(pr.id)) continue;
      if (Math.abs(avatar.position.y - (pr.y || 0)) > 1.6) continue;
      const d = Math.hypot(avatar.position.x - pr.x, avatar.position.z - pr.z);
      if (d < closestDist) {
        closestDist = d;
        closest = pr;
      }
    }
    nearestProp = closest;
    nearCrown = doorIsOpen && Math.hypot(avatar.position.x, avatar.position.z - -25.2) < 3.0;

    uiAccum += dt;
    if (uiAccum > 0.1) {
      uiAccum = 0;
      const currentRoom =
        avatar.position.z < -17.2
          ? 'Secret Crown Vault'
          : avatar.position.y > 2.2
            ? 'Upper Royal Library'
            : avatar.position.x < -12.2
              ? 'West Armory'
              : avatar.position.x > 12.2
                ? 'East Hearth'
                : 'Great Hall';
      onProximityUpdate?.({ nearestProp: closest, nearCrown, currentRoom });
    }

    // Smooth atmospheric follow camera (rises neatly as you climb the Grand Stairs!)
    const desiredCamX = avatar.position.x * 0.72;
    const desiredCamY = avatar.position.y + 8.6;
    const desiredCamZ = avatar.position.z + 11.8;
    camera.position.x += (desiredCamX - camera.position.x) * Math.min(1, dt * 5.2);
    camera.position.y += (desiredCamY - camera.position.y) * Math.min(1, dt * 5.2);
    camera.position.z += (desiredCamZ - camera.position.z) * Math.min(1, dt * 5.2);
    camera.lookAt(avatar.position.x * 0.85, avatar.position.y + 1.8, avatar.position.z - 2.2);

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
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.dispose();
    },
  };
}
