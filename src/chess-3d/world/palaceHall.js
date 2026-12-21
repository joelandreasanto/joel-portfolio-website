/* ============================================================================
   3D CHESS — GRAND MEDIEVAL CASTLE HALL & REALISTIC DAY/NIGHT WINDOW LIGHTING
   - Expanded rectangular medieval castle hall (68u wide x 112u long x 30u high)
   - Calm, low-contrast honed limestone-marble floor (no busy clashing patterns!)
   - Dressed stone castle walls, Gothic vaulted ceiling ribs, heraldic banners
   - 10 tall Gothic arched windows (5 East, 5 West) with stone mullions
   - Thick swept-back crimson damask castle curtains MEETING AT TOP CENTER
     and sweeping outward to waist tie-backs (matching classic castle drapery!)
   - Massive closed iron-studded oak double doors at both far ends (N & S)
   - Grand central medieval wrought-iron & gold candle chandelier (auto-hides
     cleanly in Top-Down view!) + 2 distant nave chandeliers along the long hall
   - 14 wall-mounted iron torches & dramatic shadow-casting window sun/moonlight
   ============================================================================ */

import * as THREE from 'three';

const HALL_W = 34; // X: -34 .. +34 (68u wide)
const HALL_L = 56; // Z: -56 .. +56 (112u long — truly long castle hall!)
const FLOOR_Y = -1.6;
const CEIL_Y = 30.0;

/**
 * Calm, understated honed stone-marble slab floor so the 8x8 chessboard stands out cleanly.
 */
function createCalmCastleFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Subtle warm-neutral honed stone base
  ctx.fillStyle = '#5c554c';
  ctx.fillRect(0, 0, 512, 512);

  // Very gentle cloudy stone variation (no high-contrast tiles or diamonds!)
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 97) % 512;
    const y = (i * 139) % 512;
    const r = 45 + (i % 4) * 28;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(130, 120, 108, 0.14)' : 'rgba(55, 50, 44, 0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Faint wide flagstone joints only
  ctx.strokeStyle = 'rgba(32, 28, 24, 0.24)';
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
  tex.repeat.set(5, 8);
  return tex;
}

/**
 * Dressed medieval castle limestone-marble ashlar blocks.
 */
function createCastleWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#aba193';
  ctx.fillRect(0, 0, 512, 512);

  const rowH = 64;
  for (let row = 0; row < 8; row += 1) {
    const y = row * rowH;
    const offset = (row % 2) * 64;
    for (let col = -1; col < 5; col += 1) {
      const x = col * 128 + offset;
      const shade = 158 + ((row * 17 + col * 29) % 24);
      ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 18})`;
      ctx.fillRect(x + 2, y + 2, 124, rowH - 4);
    }
  }

  // Subtle stone weathering streaks
  ctx.strokeStyle = 'rgba(72, 64, 54, 0.14)';
  for (let i = 0; i < 18; i += 1) {
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const x = (i * 31) % 512;
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.sin(i) * 10, 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  return tex;
}

/**
 * Rich royal crimson & antique-gold brocade/damask fabric texture for castle curtains.
 */
function createDamaskCurtainTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6f111b';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven vertical sheen
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(42, 4, 9, 0.28)' : 'rgba(155, 28, 42, 0.14)';
    ctx.fillRect(x, 0, 4, 256);
  }

  // Antique gold damask floral motifs (echoing classic castle drapery)
  ctx.fillStyle = 'rgba(196, 158, 92, 0.38)';
  ctx.strokeStyle = 'rgba(218, 178, 108, 0.28)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const cx = col * 64 + (row % 2) * 32;
      const cy = row * 64 + 32;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 10, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - 12, cy + 4, 5, 11, -0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + 12, cy + 4, 5, 11, 0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 5);
  return tex;
}

function createWoodDoorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#331f13';
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 72; i += 1) {
    const x = (i * 4.1) % 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(16, 9, 4, 0.34)' : 'rgba(105, 68, 38, 0.16)';
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 4, 170, x - 4, 340, x + 2, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLightShaftTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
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
 * Build a thick, lush swept-back castle curtain half matching classic palace drapery:
 * meets tightly at top center (x = 0), sweeps gracefully outward in a rich parabolic
 * curve to the waist tie-back (y = tieFrac), then flares softly down to the floor!
 * `side`: -1 = left curtain, +1 = right curtain.
 */
function buildSweptCurtainGeometry(side, { outerX, totalH, tieFrac = 0.64 }) {
  const segU = 18; // across curtain width (rich sinusoidal pleats)
  const segV = 28; // top to floor
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv += 1) {
    const v = iv / segV; // 0 = top rod, 1 = floor
    const y = totalH * (1 - v);

    // Inner edge (xInner) sweeps from 0.05 (meeting tightly at top center!) out toward the tie-back!
    let innerAbs;
    let outerAbs;
    let gatherDepth;

    if (v <= tieFrac) {
      const t = v / tieFrac; // 0..1 down to tie-back
      const sweep = Math.pow(t, 1.18);
      innerAbs = 0.06 + (outerX - 1.05) * sweep;
      outerAbs = outerX + 1.45 - 0.85 * Math.pow(t, 1.6);
      gatherDepth = 0.55 + Math.sin(t * Math.PI) * 0.25;
    } else {
      const t = (v - tieFrac) / (1 - tieFrac); // 0..1 below tie-back to floor
      innerAbs = outerX - 0.99 - t * 0.45;
      outerAbs = outerX + 0.6 + t * 0.95;
      gatherDepth = 0.5 + t * 0.35;
    }

    for (let iu = 0; iu <= segU; iu += 1) {
      const u = iu / segU; // 0 = inner edge, 1 = outer edge
      const xAbs = innerAbs + (outerAbs - innerAbs) * u;
      const x = side * xAbs;

      // Deep sculpted vertical drapery pleats + natural fabric thickness!
      const pleatWave = Math.sin(u * Math.PI * 9) * (0.28 + 0.16 * (1 - Math.abs(v - tieFrac)));
      const bowOut = Math.sin(u * Math.PI) * 0.22;
      const z = 0.85 + gatherDepth * 0.45 + pleatWave + bowOut;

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
      if (side === 1) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a medieval wrought-iron & gilded candle wheel chandelier.
 */
function buildMedievalChandelier({
  radiusOuter = 6.0,
  radiusInner = 3.3,
  outerCandles = 16,
  innerCandles = 8,
  dropLen = 14.5,
  ironMat,
  goldMat,
  candleWaxMat,
  crystalMat,
  flameOuterGeo,
  flameInnerGeo,
  flameOuterMat,
  flameInnerMat,
  candleFlamesOut,
}) {
  const g = new THREE.Group();

  // Ceiling boss medallion & central iron chain rod
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.5, 0.5, 16), ironMat);
  medallion.position.y = dropLen - 0.25;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, dropLen, 10), ironMat);
  rod.position.y = dropLen / 2;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, 3.8, 12), ironMat);
  core.position.y = 0.5;
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 8, 18), goldMat);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = -0.35;
  const bottomFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), crystalMat);
  bottomFinial.scale.set(0.75, 1.65, 0.75);
  bottomFinial.position.y = -2.1;
  g.add(medallion, rod, core, coreRing, bottomFinial);

  // 4 Diagonal wrought-iron suspension chains from upper shaft down to outer wheel
  for (let s = 0; s < 4; s += 1) {
    const a = (s * Math.PI) / 2 + Math.PI / 4;
    const len = Math.hypot(radiusOuter, 6.2);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, len, 6), ironMat);
    chain.position.set(Math.cos(a) * radiusOuter * 0.5, 2.7, Math.sin(a) * radiusOuter * 0.5);
    chain.lookAt(Math.cos(a) * radiusOuter, -0.4, Math.sin(a) * radiusOuter);
    chain.rotateX(Math.PI / 2);
    g.add(chain);
  }

  const candleGeo = new THREE.CylinderGeometry(0.13, 0.14, 0.98, 8);
  const tiers = [
    { y: -0.4, r: radiusOuter, count: outerCandles },
    { y: 1.9, r: radiusInner, count: innerCandles },
  ];

  for (const tier of tiers) {
    // Forged dark-iron band + gilded filigree trim ring
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.r, tier.r, 0.42, 36, 1, true),
      ironMat
    );
    band.position.y = tier.y;
    const trimTop = new THREE.Mesh(new THREE.TorusGeometry(tier.r, 0.09, 8, 36), goldMat);
    trimTop.rotation.x = Math.PI / 2;
    trimTop.position.y = tier.y + 0.21;
    const trimBot = new THREE.Mesh(new THREE.TorusGeometry(tier.r, 0.09, 8, 36), goldMat);
    trimBot.rotation.x = Math.PI / 2;
    trimBot.position.y = tier.y - 0.21;
    g.add(band, trimTop, trimBot);

    for (let i = 0; i < tier.count; i += 1) {
      const a = (i * Math.PI * 2) / tier.count;
      const cx = Math.cos(a) * tier.r;
      const cz = Math.sin(a) * tier.r;

      if (i % 2 === 0) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(tier.r, 0.11, 0.11), ironMat);
        spoke.position.set(cx * 0.5, tier.y, cz * 0.5);
        spoke.rotation.y = -a;
        g.add(spoke);
      }

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.2, 10), goldMat);
      cup.position.set(cx, tier.y + 0.26, cz);
      const wax = new THREE.Mesh(candleGeo, candleWaxMat);
      wax.position.set(cx, tier.y + 0.82, cz);

      const fOuter = new THREE.Mesh(flameOuterGeo, flameOuterMat);
      fOuter.position.set(cx, tier.y + 1.52, cz);
      const fInner = new THREE.Mesh(flameInnerGeo, flameInnerMat);
      fInner.position.set(cx, tier.y + 1.44, cz);
      g.add(cup, wax, fOuter, fInner);
      candleFlamesOut.push(fOuter);

      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
      drop.scale.set(0.6, 1.55, 0.6);
      drop.position.set(cx, tier.y - 0.52, cz);
      g.add(drop);
    }
  }

  return g;
}

function lerpColor(c1, c2, t, out) {
  return out.copy(c1).lerp(c2, Math.max(0, Math.min(1, t)));
}

export function buildPalaceHall(scene) {
  const hall = new THREE.Group();
  hall.name = 'MedievalCastleHall';
  scene.add(hall);

  const floorTex = createCalmCastleFloorTexture();
  const wallTex = createCastleWallTexture();
  const curtainTex = createDamaskCurtainTexture();
  const woodTex = createWoodDoorTexture();
  const shaftTex = createLightShaftTexture();

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.42,
    metalness: 0.06,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.68,
    metalness: 0.04,
  });
  const stoneTrimMat = new THREE.MeshStandardMaterial({
    color: '#9e9587',
    roughness: 0.58,
    metalness: 0.06,
  });
  const dadoMat = new THREE.MeshStandardMaterial({
    color: '#2b2622',
    roughness: 0.48,
    metalness: 0.1,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#cfa842',
    roughness: 0.28,
    metalness: 0.82,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#1b1e26',
    roughness: 0.5,
    metalness: 0.78,
    side: THREE.DoubleSide,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: '#463d35',
    roughness: 0.78,
    metalness: 0.05,
  });
  const beamMat = new THREE.MeshStandardMaterial({
    color: '#2d2018',
    roughness: 0.68,
    metalness: 0.08,
  });
  const curtainMat = new THREE.MeshStandardMaterial({
    map: curtainTex,
    color: '#9c1e2a',
    roughness: 0.82,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: '#7a121e',
    roughness: 0.85,
    metalness: 0.05,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.64,
    metalness: 0.08,
  });
  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: '#1f120a',
    roughness: 0.7,
    metalness: 0.1,
  });
  const candleWaxMat = new THREE.MeshStandardMaterial({
    color: '#f8f2e4',
    roughness: 0.6,
    emissive: '#ffb84d',
    emissiveIntensity: 0.25,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    roughness: 0.1,
    metalness: 0.25,
    transparent: true,
    opacity: 0.74,
  });

  // 1. CALM HONED STONE FLOOR & STEPPED CEREMONIAL DAIS
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W * 2, HALL_L * 2), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  floor.receiveShadow = true;
  hall.add(floor);

  const daisBottom = new THREE.Mesh(new THREE.BoxGeometry(26.6, 0.44, 26.6), dadoMat);
  daisBottom.position.y = FLOOR_Y + 0.22;
  daisBottom.receiveShadow = true;
  daisBottom.castShadow = true;
  hall.add(daisBottom);

  const daisGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(26.75, 0.08, 26.75), goldMat);
  daisGoldTrim.position.y = FLOOR_Y + 0.45;
  hall.add(daisGoldTrim);

  // 2. LONG RECTANGULAR CASTLE WALLS + STONE WAINSCOTING + CORNICE
  const wallH = CEIL_Y - FLOOR_Y;
  const wallMidY = (CEIL_Y + FLOOR_Y) / 2;

  const addBox = (w, h, d, x, y, z, mat = wallMat, cast = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = cast;
    hall.add(m);
    return m;
  };

  // End walls (North Z = -56, South Z = +56)
  addBox(HALL_W * 2 + 1.4, wallH, 1.4, 0, wallMidY, -HALL_L - 0.7);
  addBox(HALL_W * 2 + 1.4, wallH, 1.4, 0, wallMidY, HALL_L + 0.7);
  // Long side walls (West X = -34, East X = +34)
  addBox(1.4, wallH, HALL_L * 2 + 1.4, -HALL_W - 0.7, wallMidY, 0);
  addBox(1.4, wallH, HALL_L * 2 + 1.4, HALL_W + 0.7, wallMidY, 0);

  // Lower carved stone dado & gold molding rail
  const dadoH = 3.8;
  const dadoY = FLOOR_Y + dadoH / 2;
  addBox(HALL_W * 2, dadoH, 0.4, 0, dadoY, -HALL_L + 0.18, dadoMat);
  addBox(HALL_W * 2, dadoH, 0.4, 0, dadoY, HALL_L - 0.18, dadoMat);
  addBox(0.4, dadoH, HALL_L * 2, -HALL_W + 0.18, dadoY, 0, dadoMat);
  addBox(0.4, dadoH, HALL_L * 2, HALL_W - 0.18, dadoY, 0, dadoMat);

  addBox(HALL_W * 2, 0.2, 0.55, 0, FLOOR_Y + dadoH + 0.1, -HALL_L + 0.22, goldMat);
  addBox(HALL_W * 2, 0.2, 0.55, 0, FLOOR_Y + dadoH + 0.1, HALL_L - 0.22, goldMat);
  addBox(0.55, 0.2, HALL_L * 2, -HALL_W + 0.22, FLOOR_Y + dadoH + 0.1, 0, goldMat);
  addBox(0.55, 0.2, HALL_L * 2, HALL_W - 0.22, FLOOR_Y + dadoH + 0.1, 0, goldMat);

  // 3. MEDIEVAL VAULTED STONE-RIBBED & TIMBER CEILING
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W * 2, HALL_L * 2), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = CEIL_Y;
  hall.add(ceiling);

  // Heavy Gothic transverse stone/timber ribs arching across the hall
  const ribZs = [-48, -32, -16, 0, 16, 32, 48];
  for (const rz of ribZs) {
    addBox(HALL_W * 2, 1.35, 1.4, 0, CEIL_Y - 0.68, rz, beamMat);
    addBox(HALL_W * 2, 0.16, 1.5, 0, CEIL_Y - 1.38, rz, goldMat);
    // Angled Gothic stone knee-braces meeting the side walls
    for (const side of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.5, 1.2), stoneTrimMat);
      brace.position.set(side * (HALL_W - 2.6), CEIL_Y - 3.6, rz);
      brace.rotation.z = side * -0.58;
      hall.add(brace);
    }
  }
  for (const x of [-16, 0, 16]) {
    addBox(1.1, 1.0, HALL_L * 2, x, CEIL_Y - 0.5, 0, beamMat);
  }

  // 4. STONE CASTLE PIERS & MEDIEVAL HERALDIC BANNERS ALONG BOTH LONG WALLS
  const pilasterZs = [-48, -30, -12, 12, 30, 48];
  for (const side of [-1, 1]) {
    const px = side * (HALL_W - 0.9);
    for (const pz of pilasterZs) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, wallH - 1.5, 10), stoneTrimMat);
      col.position.set(px, wallMidY, pz);
      col.receiveShadow = true;
      col.castShadow = true;
      hall.add(col);
      addBox(2.8, 1.4, 2.8, px, FLOOR_Y + 0.7, pz, dadoMat);
      addBox(2.8, 1.0, 2.8, px, CEIL_Y - 1.8, pz, stoneTrimMat);

      // Hanging medieval crimson & gold heraldic banners on inner columns
      if (Math.abs(pz) === 12 || Math.abs(pz) === 30) {
        const bGroup = new THREE.Group();
        bGroup.position.set(px - side * 1.15, 18.8, pz);
        bGroup.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.9, 8), goldMat);
        bar.rotation.z = Math.PI / 2;
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 6.2, 0.1), bannerMat);
        cloth.position.y = -3.1;
        const border = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 0.12), goldMat);
        border.position.y = -6.0;
        const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), goldMat);
        emblem.scale.set(0.9, 1.35, 0.25);
        emblem.position.set(0, -2.5, 0.1);
        bGroup.add(bar, cloth, border, emblem);
        hall.add(bGroup);
      }
    }
  }

  // 5. 10 TALL GOTHIC ARCHED WINDOWS + SWEPT-BACK TOP-MEETING CASTLE CURTAINS + LIGHT SHAFTS
  const windowZs = [-39, -21, 0, 21, 39];
  const eastWindowPaneMats = [];
  const westWindowPaneMats = [];
  const eastShafts = [];
  const westShafts = [];

  const winHalfW = 3.4;
  const winStraightH = 13.8;
  const archShape = new THREE.Shape();
  archShape.moveTo(-winHalfW, 0);
  archShape.lineTo(-winHalfW, winStraightH);
  archShape.absarc(0, winStraightH, winHalfW, Math.PI, 0, true);
  archShape.lineTo(winHalfW, 0);
  archShape.closePath();
  const archPaneGeo = new THREE.ShapeGeometry(archShape, 22);
  const archRingGeo = new THREE.TorusGeometry(winHalfW + 0.3, 0.42, 8, 22, Math.PI);

  // Prebuild reusable left & right swept-back castle curtain geometries (meeting tightly at top center!)
  const curtainTotalH = winStraightH + winHalfW + 5.1;
  const leftCurtainGeo = buildSweptCurtainGeometry(-1, {
    outerX: winHalfW + 1.0,
    totalH: curtainTotalH,
    tieFrac: 0.64,
  });
  const rightCurtainGeo = buildSweptCurtainGeometry(1, {
    outerX: winHalfW + 1.0,
    totalH: curtainTotalH,
    tieFrac: 0.64,
  });

  for (const side of [-1, 1]) {
    const isEast = side === 1;
    const wallX = side * (HALL_W - 0.1);
    const inward = -side;

    for (const wz of windowZs) {
      const winGroup = new THREE.Group();
      winGroup.position.set(wallX, FLOOR_Y + 3.9, wz);
      winGroup.rotation.y = isEast ? -Math.PI / 2 : Math.PI / 2;
      hall.add(winGroup);

      // Glowing sky pane
      const paneMat = new THREE.MeshBasicMaterial({ color: '#dbeafe' });
      if (isEast) eastWindowPaneMats.push(paneMat);
      else westWindowPaneMats.push(paneMat);

      const pane = new THREE.Mesh(archPaneGeo, paneMat);
      pane.position.z = 0.08;
      winGroup.add(pane);

      // Carved stone jambs, sill & arch surround
      const jambGeo = new THREE.BoxGeometry(0.82, winStraightH + 0.5, 1.15);
      const leftJamb = new THREE.Mesh(jambGeo, stoneTrimMat);
      leftJamb.position.set(-winHalfW - 0.36, winStraightH / 2, 0.42);
      leftJamb.castShadow = true;
      const rightJamb = new THREE.Mesh(jambGeo, stoneTrimMat);
      rightJamb.position.set(winHalfW + 0.36, winStraightH / 2, 0.42);
      rightJamb.castShadow = true;
      const sill = new THREE.Mesh(new THREE.BoxGeometry(winHalfW * 2 + 2.2, 0.65, 1.5), stoneTrimMat);
      sill.position.set(0, -0.3, 0.5);
      const archFrame = new THREE.Mesh(archRingGeo, stoneTrimMat);
      archFrame.position.set(0, winStraightH, 0.48);
      winGroup.add(leftJamb, rightJamb, sill, archFrame);

      // Forged iron Gothic mullions & rose window tracery (cast shadows!)
      for (const mx of [-1.15, 1.15]) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, winStraightH + 3.0, 0.18), ironMat);
        mullion.position.set(mx, (winStraightH + 3.0) / 2, 0.24);
        mullion.castShadow = true;
        winGroup.add(mullion);
      }
      for (const my of [3.5, 7.2, 10.8, winStraightH]) {
        const transom = new THREE.Mesh(new THREE.BoxGeometry(winHalfW * 2, 0.16, 0.18), ironMat);
        transom.position.set(0, my, 0.24);
        winGroup.add(transom);
      }
      const roseRing = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.09, 6, 18), ironMat);
      roseRing.position.set(0, winStraightH + 1.6, 0.24);
      winGroup.add(roseRing);

      // THICK CASTLE CURTAINS MEETING AT TOP CENTER & SWEEPING OUTWARD TO TIE-BACKS!
      const rodY = curtainTotalH - 3.6;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, winHalfW * 2 + 5.8, 10), goldMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, rodY, 1.35);
      winGroup.add(rod);

      for (const fSide of [-1, 1]) {
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), goldMat);
        finial.position.set(fSide * (winHalfW + 3.0), rodY, 1.35);
        winGroup.add(finial);
      }

      const curtainBaseY = -3.6; // reaches right down to castle floor!
      const leftDrape = new THREE.Mesh(leftCurtainGeo, curtainMat);
      leftDrape.position.y = curtainBaseY;
      leftDrape.castShadow = true;
      leftDrape.receiveShadow = true;
      const rightDrape = new THREE.Mesh(rightCurtainGeo, curtainMat);
      rightDrape.position.y = curtainBaseY;
      rightDrape.castShadow = true;
      rightDrape.receiveShadow = true;
      winGroup.add(leftDrape, rightDrape);

      // Matching crimson-and-gold angled tie-back straps + hanging golden tassels at waist height!
      const tieY = curtainBaseY + curtainTotalH * (1 - 0.64);
      for (const cSide of [-1, 1]) {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.16, 8, 16), curtainMat);
        strap.rotation.set(Math.PI / 2 - 0.28, cSide * 0.35, 0);
        strap.scale.set(1.18, 0.72, 1);
        strap.position.set(cSide * (winHalfW + 1.15), tieY, 1.18);
        const trimBand = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 8, 16), goldMat);
        trimBand.rotation.set(Math.PI / 2 - 0.28, cSide * 0.35, 0);
        trimBand.scale.set(1.18, 0.72, 1);
        trimBand.position.set(cSide * (winHalfW + 1.15), tieY - 0.06, 1.18);
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.75, 8), goldMat);
        tassel.position.set(cSide * (winHalfW + 1.92), tieY - 0.52, 1.35);
        winGroup.add(strap, trimBand, tassel);
      }

      // ANGLED VOLUMETRIC WINDOW LIGHT SHAFTS POURING INTO THE CASTLE HALL!
      const shaftMat = new THREE.MeshBasicMaterial({
        map: shaftTex,
        color: '#fff3d6',
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 36), shaftMat);
      shaft.position.set(wallX + inward * 14.5, FLOOR_Y + 11.2, wz);
      shaft.rotation.z = isEast ? -0.78 : 0.78;
      shaft.rotation.y = Math.PI / 2;
      hall.add(shaft);
      if (isEast) eastShafts.push(shaft);
      else westShafts.push(shaft);
    }
  }

  // 6. MASSIVE CLOSED IRON-STUDDED WOODEN DOUBLE DOORS AT BOTH FAR ENDS (Z = -56 & +56)
  for (const endSide of [-1, 1]) {
    const doorGroup = new THREE.Group();
    doorGroup.position.set(0, FLOOR_Y, endSide * (HALL_L - 0.14));
    doorGroup.rotation.y = endSide === 1 ? Math.PI : 0;
    hall.add(doorGroup);

    const doorW = 13.4;
    const doorH = 16.5;
    const archR = doorW / 2;

    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(1.7, doorH + 0.8, 1.8), stoneTrimMat);
    leftPost.position.set(-archR - 0.85, doorH / 2, 0.65);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(1.7, doorH + 0.8, 1.8), stoneTrimMat);
    rightPost.position.set(archR + 0.85, doorH / 2, 0.65);
    const doorArch = new THREE.Mesh(new THREE.TorusGeometry(archR + 0.75, 0.8, 10, 26, Math.PI), stoneTrimMat);
    doorArch.position.set(0, doorH, 0.65);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), goldMat);
    crest.scale.set(1.1, 1.4, 0.45);
    crest.position.set(0, doorH + archR + 0.75, 1.25);
    doorGroup.add(leftPost, rightPost, doorArch, crest);

    const tympShape = new THREE.Shape();
    tympShape.moveTo(-archR, 0);
    tympShape.absarc(0, 0, archR, Math.PI, 0, true);
    tympShape.closePath();
    const tympanum = new THREE.Mesh(new THREE.ShapeGeometry(tympShape, 24), woodMat);
    tympanum.position.set(0, doorH, 0.42);
    doorGroup.add(tympanum);

    for (const leafSide of [-1, 1]) {
      const lx = leafSide * (archR / 2);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(archR - 0.1, doorH, 0.75), woodMat);
      leaf.position.set(lx, doorH / 2, 0.42);
      leaf.receiveShadow = true;
      doorGroup.add(leaf);

      for (const py of [3.0, 8.2, 13.4]) {
        const panelOuter = new THREE.Mesh(new THREE.BoxGeometry(archR - 1.5, 3.8, 0.16), woodDarkMat);
        panelOuter.position.set(lx, py, 0.8);
        const panelInner = new THREE.Mesh(new THREE.BoxGeometry(archR - 2.1, 3.2, 0.2), woodMat);
        panelInner.position.set(lx, py, 0.84);
        doorGroup.add(panelOuter, panelInner);
      }

      // Heavy medieval wrought-iron strap hinges
      for (const hy of [2.4, 8.4, 14.4]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.3, 0.15), ironMat);
        strap.position.set(leafSide * (archR - 1.55), hy, 0.86);
        doorGroup.add(strap);
      }

      // Massive iron/brass ring knocker
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 12), goldMat);
      plate.rotation.x = Math.PI / 2;
      plate.position.set(leafSide * 0.88, 6.0, 0.86);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.09, 8, 16), goldMat);
      ring.position.set(leafSide * 0.88, 5.55, 1.02);
      doorGroup.add(plate, ring);
    }

    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.28, doorH + archR, 0.3), woodDarkMat);
    seam.position.set(0, (doorH + archR) / 2, 0.86);
    doorGroup.add(seam);
  }

  // 7. GRAND MEDIEVAL CANDLE CHANDELIERS (CENTER + TWO NAVE CHANDELIERS DOWN THE LONG HALL!)
  const candleFlames = [];
  const flameOuterGeo = new THREE.ConeGeometry(0.14, 0.54, 7);
  const flameInnerGeo = new THREE.ConeGeometry(0.07, 0.3, 6);
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: '#fb923c' });
  const flameInnerMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });

  // Center main chandelier (visible when looking up / Palace View; auto-hidden in Top-Down!)
  const mainChandelier = buildMedievalChandelier({
    radiusOuter: 6.2,
    radiusInner: 3.4,
    outerCandles: 16,
    innerCandles: 8,
    dropLen: CEIL_Y - 14.6,
    ironMat,
    goldMat,
    candleWaxMat,
    crystalMat,
    flameOuterGeo,
    flameInnerGeo,
    flameOuterMat,
    flameInnerMat,
    candleFlamesOut: candleFlames,
  });
  mainChandelier.position.set(0, 14.6, 0);
  hall.add(mainChandelier);

  // Two secondary medieval wheel chandeliers along the long rectangular nave (always visible!)
  const naveChandeliers = [];
  for (const cz of [-30, 30]) {
    const ch = buildMedievalChandelier({
      radiusOuter: 4.8,
      radiusInner: 2.5,
      outerCandles: 12,
      innerCandles: 6,
      dropLen: CEIL_Y - 16.0,
      ironMat,
      goldMat,
      candleWaxMat,
      crystalMat,
      flameOuterGeo,
      flameInnerGeo,
      flameOuterMat,
      flameInnerMat,
      candleFlamesOut: candleFlames,
    });
    ch.position.set(0, 16.0, cz);
    hall.add(ch);
    naveChandeliers.push(ch);
  }

  // Warm Chandelier PointLight (casts gentle warm glow down onto the hall & board)
  const chandelierLight = new THREE.PointLight('#ffbd66', 24, 65, 1.3);
  chandelierLight.position.set(0, 14.0, 0);
  hall.add(chandelierLight);

  // 8. 14 WALL-MOUNTED MEDIEVAL IRON TORCHES
  const torchFlames = [];
  const torchMounts = [
    // West wall stone piers
    { x: -HALL_W + 1.4, z: -48, rotY: Math.PI / 2 },
    { x: -HALL_W + 1.4, z: -30, rotY: Math.PI / 2 },
    { x: -HALL_W + 1.4, z: -12, rotY: Math.PI / 2 },
    { x: -HALL_W + 1.4, z: 12, rotY: Math.PI / 2 },
    { x: -HALL_W + 1.4, z: 30, rotY: Math.PI / 2 },
    { x: -HALL_W + 1.4, z: 48, rotY: Math.PI / 2 },
    // East wall stone piers
    { x: HALL_W - 1.4, z: -48, rotY: -Math.PI / 2 },
    { x: HALL_W - 1.4, z: -30, rotY: -Math.PI / 2 },
    { x: HALL_W - 1.4, z: -12, rotY: -Math.PI / 2 },
    { x: HALL_W - 1.4, z: 12, rotY: -Math.PI / 2 },
    { x: HALL_W - 1.4, z: 30, rotY: -Math.PI / 2 },
    { x: HALL_W - 1.4, z: 48, rotY: -Math.PI / 2 },
    // Flanking closed North & South wooden double doors
    { x: -12.0, z: -HALL_L + 1.0, rotY: 0 },
    { x: 12.0, z: -HALL_L + 1.0, rotY: 0 },
    { x: -12.0, z: HALL_L - 1.0, rotY: Math.PI },
    { x: 12.0, z: HALL_L - 1.0, rotY: Math.PI },
  ];

  const torchFlameOuterGeo = new THREE.ConeGeometry(0.36, 1.2, 8);
  const torchFlameInnerGeo = new THREE.ConeGeometry(0.18, 0.7, 7);

  for (const tm of torchMounts) {
    const g = new THREE.Group();
    g.position.set(tm.x, 7.6, tm.z);
    g.rotation.y = tm.rotY;

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.65, 0.18), ironMat);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.35, 8), ironMat);
    arm.position.set(0, 0.25, 0.6);
    arm.rotation.x = 0.52;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.22, 0.56, 10), ironMat);
    cup.position.set(0, 0.88, 0.96);
    const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 14), goldMat);
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.set(0, 1.15, 0.96);
    const fOuter = new THREE.Mesh(torchFlameOuterGeo, flameOuterMat);
    fOuter.position.set(0, 1.62, 0.96);
    const fInner = new THREE.Mesh(torchFlameInnerGeo, flameInnerMat);
    fInner.position.set(0, 1.48, 0.96);

    g.add(plate, arm, cup, cupRim, fOuter, fInner);
    hall.add(g);
    torchFlames.push(fOuter);
  }

  // 4 Pooled Wall Torch PointLights
  const wallTorchLights = [
    new THREE.PointLight('#ff8f2b', 16, 46, 1.45),
    new THREE.PointLight('#ff8f2b', 16, 46, 1.45),
    new THREE.PointLight('#ff8f2b', 16, 46, 1.45),
    new THREE.PointLight('#ff8f2b', 16, 46, 1.45),
  ];
  wallTorchLights[0].position.set(-HALL_W + 5.5, 9.2, 0);
  wallTorchLights[1].position.set(HALL_W - 5.5, 9.2, 0);
  wallTorchLights[2].position.set(0, 9.2, -HALL_L + 6.5);
  wallTorchLights[3].position.set(0, 9.2, HALL_L - 6.5);
  wallTorchLights.forEach((l) => hall.add(l));

  // 9. DRAMATIC HIGH-CONTRAST SHADOW LIGHTING (SUN / MOON THROUGH WINDOWS!)
  const hemiLight = new THREE.HemisphereLight('#d8e2ff', '#211914', 0.62);
  scene.add(hemiLight);

  const windowLight = new THREE.DirectionalLight('#fff5e0', 2.65);
  windowLight.position.set(28, 22, 9);
  windowLight.castShadow = true;
  windowLight.shadow.mapSize.set(2048, 2048);
  windowLight.shadow.camera.left = -22;
  windowLight.shadow.camera.right = 22;
  windowLight.shadow.camera.top = 22;
  windowLight.shadow.camera.bottom = -22;
  windowLight.shadow.camera.near = 2;
  windowLight.shadow.camera.far = 90;
  windowLight.shadow.bias = -0.0004;
  windowLight.shadow.normalBias = 0.025;
  windowLight.shadow.radius = 1.75; // Crisper, more dramatic castle shadows!
  scene.add(windowLight);

  // Secondary soft candle-shadow accent light from overhead chandelier at dusk/night!
  const candleShadowLight = new THREE.DirectionalLight('#ffba66', 0.45);
  candleShadowLight.position.set(-6, 20, -8);
  candleShadowLight.castShadow = true;
  candleShadowLight.shadow.mapSize.set(1024, 1024);
  candleShadowLight.shadow.camera.left = -16;
  candleShadowLight.shadow.camera.right = 16;
  candleShadowLight.shadow.camera.top = 16;
  candleShadowLight.shadow.camera.bottom = -16;
  candleShadowLight.shadow.bias = -0.0005;
  candleShadowLight.shadow.radius = 2.6;
  scene.add(candleShadowLight);

  // ============================================================================
  // REALISTIC DAY / SUNSET / NIGHT / SUNRISE CYCLE
  //   0.00 - 0.10: Sunrise  (10%)
  //   0.10 - 0.64: Daytime  (54%)
  //   0.64 - 0.76: Sunset   (12%)
  //   0.76 - 1.00: Night    (24%)
  // ============================================================================
  const CYCLE_DURATION = 210;
  let cyclePos = 0.24;
  let timeMode = 'auto';

  const MODE_TARGETS = {
    sunrise: 0.05,
    day: 0.34,
    sunset: 0.7,
    night: 0.88,
  };

  const colSunrise = new THREE.Color('#ff9b6a');
  const colDay = new THREE.Color('#fff7ea');
  const colSunset = new THREE.Color('#ff6a33');
  const colNight = new THREE.Color('#7ca8f5');

  const paneSunrise = new THREE.Color('#ffbe88');
  const paneDay = new THREE.Color('#dceeff');
  const paneSunset = new THREE.Color('#ff7a45');
  const paneNight = new THREE.Color('#14203b');
  const paneNightMoon = new THREE.Color('#34528e');

  const fogDay = new THREE.Color('#221e1a');
  const fogSunset = new THREE.Color('#1f1311');
  const fogNight = new THREE.Color('#090c14');

  const tmpSunCol = new THREE.Color();
  const tmpEastPane = new THREE.Color();
  const tmpWestPane = new THREE.Color();
  const tmpFog = new THREE.Color();

  function getPhaseLabel(p) {
    if (p < 0.1) return 'Sunrise';
    if (p < 0.64) return 'Day';
    if (p < 0.76) return 'Sunset';
    return 'Night';
  }

  function update(dt, elapsed, { hideCenterChandelier = false } = {}) {
    if (timeMode === 'auto') {
      cyclePos = (cyclePos + dt / CYCLE_DURATION) % 1;
    } else {
      const target = MODE_TARGETS[timeMode] ?? 0.34;
      let diff = target - cyclePos;
      if (diff > 0.5) diff -= 1;
      if (diff < -0.5) diff += 1;
      cyclePos = (cyclePos + diff * Math.min(1, dt * 3.5) + 1) % 1;
    }

    const p = cyclePos;
    let sunIntensity = 2.65;
    let hemiIntensity = 0.62;
    let fireBoost = 0.38;
    let eastShaftOp = 0;
    let westShaftOp = 0;
    let lightX = 30;
    let lightY = 20;
    let lightZ = 8;

    if (p < 0.1) {
      const t = p / 0.1;
      lerpColor(colNight, colSunrise, Math.min(1, t * 1.4), tmpSunCol);
      if (t > 0.65) lerpColor(colSunrise, colDay, (t - 0.65) / 0.35, tmpSunCol);
      lerpColor(paneNight, paneSunrise, Math.min(1, t * 1.3), tmpEastPane);
      lerpColor(paneNight, paneDay, t * 0.55, tmpWestPane);
      lerpColor(fogNight, fogSunset, t, tmpFog);

      lightX = 32;
      lightY = 7.5 + t * 11;
      lightZ = 6;
      sunIntensity = 1.2 + t * 1.45;
      hemiIntensity = 0.34 + t * 0.3;
      fireBoost = 1.05 - t * 0.65;
      eastShaftOp = 0.18 + Math.sin(t * Math.PI) * 0.28;
      westShaftOp = 0.02;
    } else if (p < 0.64) {
      const t = (p - 0.1) / 0.54;
      tmpSunCol.copy(colDay);
      tmpEastPane.copy(paneDay);
      tmpWestPane.copy(paneDay);
      tmpFog.copy(fogDay);

      const arc = t * Math.PI;
      lightX = Math.cos(arc) * 32;
      lightY = 16 + Math.sin(arc) * 14;
      lightZ = 8 - Math.sin(arc) * 4;
      sunIntensity = 2.55 + Math.sin(arc) * 0.4;
      hemiIntensity = 0.62 + Math.sin(arc) * 0.16;
      fireBoost = 0.34;
      eastShaftOp = Math.max(0, Math.cos(arc)) * 0.24 + 0.05;
      westShaftOp = Math.max(0, -Math.cos(arc)) * 0.24 + 0.05;
    } else if (p < 0.76) {
      const t = (p - 0.64) / 0.12;
      lerpColor(colDay, colSunset, Math.min(1, t * 1.25), tmpSunCol);
      if (t > 0.72) lerpColor(colSunset, colNight, (t - 0.72) / 0.28, tmpSunCol);
      lerpColor(paneDay, paneNight, t, tmpEastPane);
      lerpColor(paneDay, paneSunset, Math.min(1, t * 1.3), tmpWestPane);
      if (t > 0.75) lerpColor(paneSunset, paneNightMoon, (t - 0.75) / 0.25, tmpWestPane);
      lerpColor(fogDay, fogSunset, Math.min(1, t * 1.3), tmpFog);
      if (t > 0.7) lerpColor(fogSunset, fogNight, (t - 0.7) / 0.3, tmpFog);

      lightX = -32;
      lightY = 15 - t * 9.5;
      lightZ = 8;
      sunIntensity = 2.6 - t * 1.75;
      hemiIntensity = 0.58 - t * 0.34;
      fireBoost = 0.36 + t * 1.05;
      eastShaftOp = 0.02;
      westShaftOp = 0.2 + Math.sin(t * Math.PI) * 0.3;
    } else {
      const t = (p - 0.76) / 0.24;
      tmpSunCol.copy(colNight);
      tmpEastPane.copy(paneNight);
      tmpWestPane.copy(paneNightMoon);
      tmpFog.copy(fogNight);

      const mArc = t * Math.PI;
      lightX = -28 + Math.cos(mArc) * 10;
      lightY = 13 + Math.sin(mArc) * 6;
      lightZ = -8;
      sunIntensity = 0.85;
      hemiIntensity = 0.24; // Deeper night shadows for dramatic candlelight!
      fireBoost = 1.45;
      eastShaftOp = 0.02;
      westShaftOp = 0.18;
    }

    windowLight.color.copy(tmpSunCol);
    windowLight.intensity = sunIntensity;
    windowLight.position.set(lightX, lightY, lightZ);

    hemiLight.intensity = hemiIntensity;
    candleShadowLight.intensity = 0.25 + fireBoost * 0.85;

    scene.background = tmpFog;
    if (scene.fog) scene.fog.color.copy(tmpFog);

    for (const pm of eastWindowPaneMats) pm.color.copy(tmpEastPane);
    for (const pm of westWindowPaneMats) pm.color.copy(tmpWestPane);

    for (const sh of eastShafts) {
      sh.material.color.copy(tmpSunCol);
      sh.material.opacity = eastShaftOp;
      sh.visible = eastShaftOp > 0.015;
    }
    for (const sh of westShafts) {
      sh.material.color.copy(tmpSunCol);
      sh.material.opacity = westShaftOp;
      sh.visible = westShaftOp > 0.015;
    }

    // Auto-hide central chandelier in Top-Down / steep overhead angles so it NEVER blocks the board!
    mainChandelier.visible = !hideCenterChandelier;

    const chFlicker = 1 + Math.sin(elapsed * 6.8) * 0.06 + Math.cos(elapsed * 11.3) * 0.04;
    chandelierLight.intensity = (14 + fireBoost * 40) * chFlicker;
    mainChandelier.rotation.y = Math.sin(elapsed * 0.22) * 0.016;
    naveChandeliers.forEach((nc, idx) => {
      nc.rotation.y = Math.sin(elapsed * 0.2 + idx * 1.4) * 0.015;
    });

    candleFlames.forEach((f, idx) => {
      f.scale.y = 0.88 + Math.sin(elapsed * 10 + idx * 1.7) * 0.16;
    });
    torchFlames.forEach((f, idx) => {
      f.scale.y = 0.86 + Math.sin(elapsed * 11.5 + idx * 2.3) * 0.18;
      f.scale.x = 0.92 + Math.cos(elapsed * 9.2 + idx) * 0.1;
    });
    wallTorchLights.forEach((tl, idx) => {
      const flk = 1 + Math.sin(elapsed * 8.2 + idx * 2.1) * 0.12 + Math.cos(elapsed * 14 + idx) * 0.06;
      tl.intensity = (8 + fireBoost * 34) * flk;
    });
  }

  update(0, 0);

  return {
    update,
    setTimeMode(mode) {
      timeMode = mode || 'auto';
    },
    getTimeInfo() {
      return {
        mode: timeMode,
        phase: getPhaseLabel(cyclePos),
        cyclePos,
      };
    },
  };
}
