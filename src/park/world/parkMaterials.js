/* ============================================================================
   ZEN 3D PARK — PROCEDURAL PBR TEXTURES & REALISTIC DAYLIGHT MATERIALS
   - Crisp sunlit natural materials: lush grass, warm granite flagstones,
     Bernese sandstone (ETH), ochre European stucco (Old Post), cedar timber,
     raked Karesansui Zen gravel, departures board, ticking Swiss Post clock
   ============================================================================ */

import * as THREE from 'three';

function makeSeededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(tex, repeatX = 1, repeatY = 1, isColor = true) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGrassTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(104729);

  // Rich sunlit Japanese moss-meadow base
  ctx.fillStyle = '#5c8447';
  ctx.fillRect(0, 0, size, size);

  // Soft mottled sunlight/moss patches
  for (let i = 0; i < 180; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 18 + rng() * 58;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const pick = rng();
    const col =
      pick < 0.35
        ? 'rgba(116, 152, 76, 0.24)'
        : pick < 0.7
          ? 'rgba(72, 114, 58, 0.22)'
          : 'rgba(146, 168, 86, 0.16)';
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine sunlit grass blades
  for (let i = 0; i < 6500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 3 + rng() * 7;
    const ang = -Math.PI / 2 + (rng() - 0.5) * 0.9;
    ctx.strokeStyle =
      rng() < 0.45
        ? 'rgba(138, 174, 88, 0.36)'
        : rng() < 0.8
          ? 'rgba(66, 104, 48, 0.34)'
          : 'rgba(176, 192, 108, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  return configureTexture(new THREE.CanvasTexture(c), 46, 46, true);
}

function createFlagstoneTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(22307);

  // Mortar bed
  ctx.fillStyle = '#aba08e';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4 + (r % 2);
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.45);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      const tone = 204 + Math.floor((rng() - 0.5) * 24);
      const warm = Math.floor(rng() * 10);
      ctx.fillStyle = `rgb(${tone + warm}, ${tone - 2 + Math.floor(warm * 0.5)}, ${tone - 14})`;
      ctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

      // Subtle stone grain speckles
      for (let s = 0; s < 18; s++) {
        ctx.fillStyle = rng() < 0.5 ? 'rgba(90,82,70,0.09)' : 'rgba(255,250,240,0.12)';
        ctx.fillRect(x + 4 + rng() * (colW - 8), y + 4 + rng() * (rowH - 8), 2 + rng() * 3, 2);
      }
    }
  }

  return configureTexture(new THREE.CanvasTexture(c), 12, 12, true);
}

function createSandstoneTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(99371);

  // Classic Bernese/ETH sandstone warm stone base
  ctx.fillStyle = '#b9a88e';
  ctx.fillRect(0, 0, size, size);

  const rows = 10;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 5;
    const colW = size / cols;
    const shift = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + shift;
      const y = r * rowH;
      const v = Math.floor((rng() - 0.5) * 16);
      ctx.fillStyle = `rgb(${214 + v}, ${198 + v}, ${172 + v})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      // Slight subtle highlight at top edge of each ashlar block
      ctx.fillStyle = 'rgba(255, 248, 236, 0.14)';
      ctx.fillRect(x + 2, y + 2, colW - 4, 3);
    }
  }

  return configureTexture(new THREE.CanvasTexture(c), 4, 2, true);
}

function createStuccoTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(54121);

  // Warm historic Zurich Altstadt ochre-cream stucco
  ctx.fillStyle = '#e3d4b8';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(182, 158, 124, 0.14)' : 'rgba(255, 249, 236, 0.16)';
    ctx.fillRect(x, y, 2 + rng() * 3, 2 + rng() * 3);
  }

  return configureTexture(new THREE.CanvasTexture(c), 3, 2, true);
}

function createZenGravelTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(7711);

  ctx.fillStyle = '#dcd7cc';
  ctx.fillRect(0, 0, size, size);

  // Parallel raked Karesansui zen waves
  for (let y = 0; y < size; y += 10) {
    ctx.strokeStyle = 'rgba(130, 122, 110, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const wy = y + Math.sin((x / size) * Math.PI * 4) * 4.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 246, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const wy = y + 3 + Math.sin((x / size) * Math.PI * 4) * 4.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(110,104,96,0.16)' : 'rgba(255,255,255,0.18)';
    ctx.fillRect(rng() * size, rng() * size, 1.5, 1.5);
  }

  return configureTexture(new THREE.CanvasTexture(c), 3, 3, true);
}

function createCedarTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(3309);

  ctx.fillStyle = '#9c6644';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    const shade = Math.floor((rng() - 0.5) * 24);
    ctx.fillStyle = `rgb(${156 + shade}, ${102 + Math.floor(shade * 0.7)}, ${68 + Math.floor(shade * 0.5)})`;
    ctx.fillRect(0, y, size, 4);
  }
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = 'rgba(62, 34, 18, 0.28)';
    ctx.fillRect(0, i * 16, size, 1.5);
  }
  return configureTexture(new THREE.CanvasTexture(c), 2, 2, true);
}

function createTerracottaRoofTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = makeSeededRng(8121);

  ctx.fillStyle = '#9c4c34';
  ctx.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 12;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const v = Math.floor((rng() - 0.5) * 24);
      ctx.fillStyle = `rgb(${164 + v}, ${78 + Math.floor(v * 0.5)}, ${54 + Math.floor(v * 0.4)})`;
      ctx.fillRect(col * cw + 1, r * rh + 1, cw - 2, rh - 2);
      ctx.fillStyle = 'rgba(48, 18, 10, 0.25)';
      ctx.fillRect(col * cw, (r + 1) * rh - 2, cw, 2);
    }
  }

  return configureTexture(new THREE.CanvasTexture(c), 4, 3, true);
}

export function createDeparturesBoardTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('DEPARTURES  ·  ZRH TERMINAL', 16, 23);

  const flights = [
    ['16:40', 'TYO  TOKYO', 'GATE A12', 'BOARDING'],
    ['17:15', 'LIM  LIMA', 'GATE E04', 'ON TIME'],
    ['18:05', 'SIN  SINGAPORE', 'GATE E19', 'ON TIME'],
    ['19:20', 'CDG  PARIS', 'GATE B08', 'OPEN'],
  ];
  ctx.font = '600 17px monospace';
  flights.forEach((f, idx) => {
    const y = 66 + idx * 32;
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'transparent';
    ctx.fillRect(8, y - 20, 496, 28);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(f[0], 16, y);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(f[1], 92, y);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(f[2], 278, y);
    ctx.fillStyle = idx === 0 ? '#34d399' : '#38bdf8';
    ctx.fillText(f[3], 388, y);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createClockFaceTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#faf6ec';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#927238';
  ctx.lineWidth = 10;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const inner = i % 3 === 0 ? 86 : 96;
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = i % 3 === 0 ? 7 : 3.5;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * inner, 128 + Math.sin(a) * inner);
    ctx.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
    ctx.stroke();
  }

  // Fixed golden-hour time (~4:50) plus animated hands are overlaid as 3D meshes
  ctx.fillStyle = '#927238';
  ctx.beginPath();
  ctx.arc(128, 128, 8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(title, subtitle = '', bg = '#1e293b', fg = '#f8fafc', accent = '#d97706') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = subtitle ? '700 42px Georgia, serif' : '700 50px Georgia, serif';
  ctx.fillText(title, 256, subtitle ? 52 : 66);

  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 94);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createParkMaterials() {
  const textures = [];
  const materials = [];

  const trackTex = (t) => {
    textures.push(t);
    return t;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };

  const grassTex = trackTex(createGrassTexture());
  const flagstoneTex = trackTex(createFlagstoneTexture());
  const sandstoneTex = trackTex(createSandstoneTexture());
  const stuccoTex = trackTex(createStuccoTexture());
  const zenGravelTex = trackTex(createZenGravelTexture());
  const cedarTex = trackTex(createCedarTexture());
  const terracottaTex = trackTex(createTerracottaRoofTexture());

  const mat = {
    grass: trackMat(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    plazaStone: trackMat(
      new THREE.MeshStandardMaterial({
        map: flagstoneTex,
        color: 0xf4ede0,
        roughness: 0.82,
        metalness: 0.02,
      })
    ),
    avenueStone: trackMat(
      new THREE.MeshStandardMaterial({
        map: flagstoneTex,
        color: 0xe9e1d2,
        roughness: 0.84,
        metalness: 0.02,
      })
    ),
    curbStone: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd6cfc0,
        roughness: 0.78,
      })
    ),
    carvedGranite: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc9c3b8,
        roughness: 0.82,
      })
    ),
    mossStone: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7d8476,
        roughness: 0.92,
      })
    ),
    zenGravel: trackMat(
      new THREE.MeshStandardMaterial({
        map: zenGravelTex,
        roughness: 0.95,
      })
    ),
    sandstone: trackMat(
      new THREE.MeshStandardMaterial({
        map: sandstoneTex,
        roughness: 0.8,
        metalness: 0.02,
      })
    ),
    sandstoneTrim: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6dac5,
        roughness: 0.74,
      })
    ),
    sandstoneBase: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb7a994,
        roughness: 0.86,
      })
    ),
    ethCopperDome: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x435251,
        roughness: 0.42,
        metalness: 0.52,
      })
    ),
    slateRoof: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b424c,
        roughness: 0.68,
        metalness: 0.18,
      })
    ),
    terracottaRoof: trackMat(
      new THREE.MeshStandardMaterial({
        map: terracottaTex,
        roughness: 0.78,
      })
    ),
    stuccoCream: trackMat(
      new THREE.MeshStandardMaterial({
        map: stuccoTex,
        roughness: 0.85,
      })
    ),
    cedarWood: trackMat(
      new THREE.MeshStandardMaterial({
        map: cedarTex,
        roughness: 0.76,
      })
    ),
    darkTimber: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4a3326,
        roughness: 0.82,
      })
    ),
    vermilionWood: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb83c2a,
        roughness: 0.62,
      })
    ),
    darkBronze: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2b2d30,
        roughness: 0.36,
        metalness: 0.72,
      })
    ),
    brushedAlum: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9e0e7,
        roughness: 0.32,
        metalness: 0.62,
      })
    ),
    warmBrass: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9a84e,
        roughness: 0.28,
        metalness: 0.82,
      })
    ),
    shutterGreen: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x385746,
        roughness: 0.72,
      })
    ),
    swissPostYellow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf5c518,
        roughness: 0.36,
        metalness: 0.18,
      })
    ),
    galleryPlaster: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf6f3ec,
        roughness: 0.86,
      })
    ),
    warmOakFloor: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc9a374,
        roughness: 0.58,
      })
    ),
    clearGlass: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdcf4f8,
        roughness: 0.08,
        metalness: 0.06,
        transmission: 0.0,
        transparent: true,
        opacity: 0.24,
        reflectivity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    ),
    airportGlass: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x93c5d8,
        roughness: 0.1,
        metalness: 0.18,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    ),
    windowDarkGlass: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x283a4a,
        roughness: 0.16,
        metalness: 0.55,
      })
    ),
    windowWarmGlass: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x607484,
        emissive: 0xffd594,
        emissiveIntensity: 0.28,
        roughness: 0.18,
        metalness: 0.35,
      })
    ),
    lanternGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff0c4,
        emissive: 0xffb84d,
        emissiveIntensity: 1.15,
        roughness: 0.4,
      })
    ),
    fountainWater: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3eb8b4,
        emissive: 0x134e4a,
        emissiveIntensity: 0.16,
        roughness: 0.12,
        metalness: 0.25,
        transparent: true,
        opacity: 0.82,
      })
    ),
    pondWater: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2d7a78,
        emissive: 0x10383a,
        emissiveIntensity: 0.12,
        roughness: 0.14,
        metalness: 0.22,
        transparent: true,
        opacity: 0.86,
      })
    ),
  };

  return {
    mat,
    trackTex,
    trackMat,
    dispose() {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
