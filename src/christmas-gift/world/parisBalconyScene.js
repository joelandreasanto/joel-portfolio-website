/* ============================================================================
   CHRISTMAS GIFT — ACT 3: NIGHTTIME PARIS HOTEL BALCONY 3D WORLD
   - Elevated 6th-floor Haussmann hotel balcony (`y = 22m`, walkable ~4.7m × 1.9m)
   - True-proportion 330m Eiffel Tower (`125m` base, 3 decks at 57m / 115m / 276m,
     curved lattice legs, base arches, champagne uplighting, rotating summit
     searchlight beams, and periodic authentic Paris twinkling sparkle show!)
   - Surrounding nighttime Paris: Seine river with golden reflections, arched
     Parisian bridge, gliding Bateau-Mouche, Haussmann rooftops with glowing
     windows, starry winter sky + glowing Christmas Star & gentle snowflakes
   - Blonde-haired figure on the balcony holding a bouquet of red & white roses
   - Built for laptop without a mouse: 2-finger trackpad look-around, click-drag,
     WASD/Arrows or click-to-step on the balcony, and click/E/Space on roses!
   ============================================================================ */

import * as THREE from 'three';

const BALCONY_Y = 22.0;
const EYE_HEIGHT = 1.62;
const EIFFEL_Z = -385;

/** Real Gustave Eiffel tower half-width curve (height 0..300m, base 125m -> half 62.5m) */
function eiffelHalfWidth(h) {
  if (h <= 57) {
    const t = h / 57;
    return 62.5 * Math.pow(1 - t * 0.435, 1.08);
  }
  if (h <= 115) {
    const t = (h - 57) / 58;
    return 35.3 - t * 15.5;
  }
  if (h <= 276) {
    const t = (h - 115) / 161;
    return 19.8 * Math.pow(0.34, Math.pow(t, 0.82));
  }
  const t = Math.min(1, (h - 276) / 24);
  return 6.7 * (1 - t * 0.48);
}

function createStrutBetween(p1, p2, thickness, mat) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(thickness, len, thickness), mat);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function createGlowSpriteTexture(innerColor, midColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, midColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChristmasStarTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 54);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(254,240,138,0.92)');
  g.addColorStop(0.55, 'rgba(251,191,36,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  // Crisp 4-point star flare
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.92)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 6);
  ctx.lineTo(64, 122);
  ctx.moveTo(6, 64);
  ctx.lineTo(122, 64);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 28);
  ctx.lineTo(100, 100);
  ctx.moveTo(100, 28);
  ctx.lineTo(28, 100);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHaussmannWindowTexture(seed) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1f30';
  ctx.fillRect(0, 0, 128, 128);

  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const lit = rand() < 0.44;
      const x = 10 + col * 23;
      const y = 10 + row * 23;
      if (lit) {
        const warm = rand();
        ctx.fillStyle = warm < 0.5 ? '#f6c778' : warm < 0.85 ? '#ffdca3' : '#f59e0b';
      } else {
        ctx.fillStyle = '#121626';
      }
      ctx.fillRect(x, y, 13, 15);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * True-Proportion 330m Eiffel Tower with curved lattice legs, ornamental base
 * arches, 3 observation decks, golden champagne uplighting, dual rotating
 * summit searchlight beams, and 360 authentic Paris twinkling sparkle bulbs!
 */
function buildEiffelTower() {
  const tower = new THREE.Group();
  tower.position.set(0, 0, EIFFEL_Z);

  const ironGoldMat = new THREE.MeshStandardMaterial({
    color: '#c48d46',
    emissive: '#9a5b13',
    emissiveIntensity: 0.72,
    roughness: 0.48,
    metalness: 0.65,
  });
  const ironBrightMat = new THREE.MeshStandardMaterial({
    color: '#f7ca77',
    emissive: '#d98a29',
    emissiveIntensity: 0.95,
    roughness: 0.35,
    metalness: 0.55,
  });
  const deckGlowMat = new THREE.MeshBasicMaterial({ color: '#ffe4a3' });

  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  // Build 4 curved corner piers + horizontal rings + X-lattice cross-bracing from y = 0..300m
  const levels = [0, 18, 36, 57, 84, 115, 146, 178, 212, 244, 276, 300];
  for (let i = 0; i < levels.length - 1; i += 1) {
    const y0 = levels[i];
    const y1 = levels[i + 1];
    const w0 = eiffelHalfWidth(y0);
    const w1 = eiffelHalfWidth(y1);
    const legThick = y0 < 57 ? 5.2 : y0 < 115 ? 3.8 : y0 < 200 ? 2.8 : 2.1;
    const braceThick = y0 < 57 ? 2.2 : y0 < 115 ? 1.65 : 1.15;

    for (let c = 0; c < 4; c += 1) {
      const [sx, sz] = corners[c];
      const p0 = new THREE.Vector3(sx * w0, y0, sz * w0);
      const p1 = new THREE.Vector3(sx * w1, y1, sz * w1);
      tower.add(createStrutBetween(p0, p1, legThick, ironGoldMat));

      // Connect adjacent faces (above the base arch void for y0 >= 57, or inner leg lattice)
      const [nx, nz] = corners[(c + 1) % 4];
      const q0 = new THREE.Vector3(nx * w0, y0, nz * w0);
      const q1 = new THREE.Vector3(nx * w1, y1, nz * w1);

      if (y0 >= 57) {
        // Horizontal girder & crisp X-lattice bracing on every face!
        tower.add(createStrutBetween(p1, q1, braceThick * 1.15, ironGoldMat));
        tower.add(createStrutBetween(p0, q1, braceThick, ironGoldMat));
        tower.add(createStrutBetween(q0, p1, braceThick, ironGoldMat));
      } else {
        // Thick inner corner pier struts for the 4 wide base legs!
        const in0 = new THREE.Vector3(sx * (w0 - 15), y0, sz * (w0 - 15));
        const in1 = new THREE.Vector3(sx * (w1 - 9), y1, sz * (w1 - 9));
        tower.add(createStrutBetween(in0, in1, legThick * 0.72, ironGoldMat));
        tower.add(createStrutBetween(p0, in1, braceThick, ironGoldMat));
        tower.add(createStrutBetween(in0, p1, braceThick, ironGoldMat));
      }
    }
  }

  // 4 Iconic Semi-Circular Ornamental Arches between base legs (y = 0..46m)
  for (let side = 0; side < 4; side += 1) {
    const archGroup = new THREE.Group();
    archGroup.rotation.y = (side * Math.PI) / 2;
    const archRadius = 38;
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(archRadius, 2.6, 10, 28, Math.PI),
      ironBrightMat
    );
    arch.position.set(0, 12, 46);
    archGroup.add(arch);
    tower.add(archGroup);
  }

  // 3 True-Proportion Observation Decks (57m, 115m, 276m)
  const deckSpecs = [
    { y: 57, half: 36.5, h: 6.5 },
    { y: 115, half: 21.0, h: 5.5 },
    { y: 276, half: 8.6, h: 5.2 },
  ];
  for (const d of deckSpecs) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(d.half * 2, d.h, d.half * 2), ironBrightMat);
    deck.position.y = d.y;
    tower.add(deck);

    // Warm champagne light rim along each observation deck
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(d.half * 2 + 1.4, 1.4, d.half * 2 + 1.4),
      deckGlowMat
    );
    rim.position.y = d.y + d.h * 0.15;
    tower.add(rim);
  }

  // Summit Cupola Lantern & 30m Broadcast Antenna Spire (reaching exact 330m!)
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 6.2, 16, 12), ironBrightMat);
  cupola.position.y = 288;
  const beaconGlass = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 7.5, 16), deckGlowMat);
  beaconGlass.position.y = 300;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 2.4, 28, 10), ironBrightMat);
  spire.position.y = 316;
  const redTip = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 10, 10),
    new THREE.MeshBasicMaterial({ color: '#ff3b3b' })
  );
  redTip.position.y = 330.5;
  tower.add(cupola, beaconGlass, spire, redTip);

  // Soft warm atmospheric glow behind the Eiffel Tower
  const auraTex = createGlowSpriteTexture('rgba(255,214,130,0.45)', 'rgba(245,158,11,0.14)');
  const towerAura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: auraTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  towerAura.position.set(0, 125, -8);
  towerAura.scale.set(220, 340, 1);
  tower.add(towerAura);

  // Dual Rotating Summit Lighthouse Searchlight Beams (authentic Paris beacon!)
  const beaconPivot = new THREE.Group();
  beaconPivot.position.y = 301;
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fffbeb',
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const dirSign of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(16, 260, 18, 1, true), beamMat);
    beam.rotation.z = dirSign * (Math.PI / 2 - 0.05);
    beam.position.x = dirSign * 130;
    beam.position.y = -6;
    beaconPivot.add(beam);
  }
  tower.add(beaconPivot);

  // 360 Authentic Twinkling Sparkle Bulbs across the entire tower!
  const sparkleCount = 360;
  const sparklePos = new Float32Array(sparkleCount * 3);
  const sparkleColors = new Float32Array(sparkleCount * 3);
  const sparkleSeeds = [];

  for (let i = 0; i < sparkleCount; i += 1) {
    const h = 14 + Math.pow(Math.random(), 0.85) * 282;
    const hw = eiffelHalfWidth(h);
    const face = i % 4;
    const u = (Math.random() - 0.5) * 2;
    let x = 0;
    let z = 0;
    if (face === 0) {
      x = u * hw;
      z = hw + 1.2;
    } else if (face === 1) {
      x = u * hw;
      z = -hw - 1.2;
    } else if (face === 2) {
      x = hw + 1.2;
      z = u * hw;
    } else {
      x = -hw - 1.2;
      z = u * hw;
    }
    // Keep lower sparkles along the 4 curved piers rather than empty arch air
    if (h < 52 && Math.abs(u) < 0.55) {
      const sign = u >= 0 ? 1 : -1;
      if (face < 2) x = sign * hw * (0.68 + Math.random() * 0.32);
      else z = sign * hw * (0.68 + Math.random() * 0.32);
    }

    sparklePos[i * 3] = x;
    sparklePos[i * 3 + 1] = h;
    sparklePos[i * 3 + 2] = z;
    sparkleColors[i * 3] = 0;
    sparkleColors[i * 3 + 1] = 0;
    sparkleColors[i * 3 + 2] = 0;
    sparkleSeeds.push({
      phase: Math.random() * Math.PI * 2,
      freq: 7.5 + Math.random() * 14,
      warm: Math.random() < 0.35,
    });
  }

  const sparkleTex = createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(254,243,199,0.55)');
  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
  sparkleGeo.setAttribute('color', new THREE.BufferAttribute(sparkleColors, 3));
  const sparkleMat = new THREE.PointsMaterial({
    size: 9.5,
    map: sparkleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
  tower.add(sparklePoints);

  return {
    group: tower,
    beaconPivot,
    sparkleGeo,
    sparkleSeeds,
    redTip,
  };
}

/**
 * Surrounding Nighttime Paris: Seine River with golden reflections, stone arched
 * bridge, gliding Bateau-Mouche, Champ de Mars boulevard lamps, and Haussmann
 * city blocks with glowing apartment windows!
 */
function buildParisCityscape() {
  const city = new THREE.Group();

  // Dark Parisian ground plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshStandardMaterial({ color: '#0c1020', roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -240);
  city.add(ground);

  // The Seine River curving between the hotel & Eiffel Tower
  const seineMat = new THREE.MeshStandardMaterial({
    color: '#0b1830',
    roughness: 0.18,
    metalness: 0.72,
    emissive: '#0a162b',
    emissiveIntensity: 0.55,
  });
  const seine = new THREE.Mesh(new THREE.PlaneGeometry(1100, 62), seineMat);
  seine.rotation.x = -Math.PI / 2;
  seine.position.set(0, 0.25, -155);
  city.add(seine);

  // Golden shimmering Eiffel reflection band on the Seine water!
  const reflMat = new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
  });
  const riverRefl = new THREE.Mesh(new THREE.PlaneGeometry(44, 58), reflMat);
  riverRefl.rotation.x = -Math.PI / 2;
  riverRefl.position.set(0, 0.35, -155);
  city.add(riverRefl);

  // Classic Parisian Stone Arched Bridge (Pont d'Iéna style)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 0, -155);
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#2b2d3c', roughness: 0.85 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(24, 2.2, 68), stoneMat);
  deck.position.y = 5.4;
  bridgeGroup.add(deck);
  for (const bz of [-26, -13, 0, 13, 26]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(26, 5.5, 2.6), stoneMat);
    pier.position.set(0, 2.75, bz);
    bridgeGroup.add(pier);
  }
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
  for (const bx of [-11, 11]) {
    for (let bz = -28; bz <= 28; bz += 11.2) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), lampGlowMat);
      orb.position.set(bx, 8.2, bz);
      bridgeGroup.add(orb);
    }
  }
  city.add(bridgeGroup);

  // Gliding Bateau-Mouche Riverboat on the Seine
  const boat = new THREE.Group();
  boat.position.set(-140, 0.9, -148);
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(24, 1.8, 5.4),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 })
  );
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(17, 1.7, 4.4),
    new THREE.MeshBasicMaterial({ color: '#fde68a' })
  );
  cabin.position.y = 1.65;
  const boatWake = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 7),
    new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
    })
  );
  boatWake.rotation.x = -Math.PI / 2;
  boatWake.position.set(-10, -0.4, 0);
  boat.add(hull, cabin, boatWake);
  city.add(boat);

  // Haussmann Parisian Apartment Blocks with warm glowing windows & zinc mansard roofs
  const winTextures = [
    createHaussmannWindowTexture(101),
    createHaussmannWindowTexture(207),
    createHaussmannWindowTexture(319),
    createHaussmannWindowTexture(443),
  ];
  const facadeMats = winTextures.map(
    (tex) =>
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: '#ffcf7d',
        emissiveIntensity: 0.85,
        roughness: 0.85,
      })
  );
  const roofMat = new THREE.MeshStandardMaterial({ color: '#1b2236', roughness: 0.75 });

  let s = 9001;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const addBlock = (x, z, w, d, h) => {
    const mat = facadeMats[Math.floor(rand() * facadeMats.length)];
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    body.position.set(x, h * 0.5, z);
    const mansard = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 2.4, d * 0.94), roofMat);
    mansard.position.set(x, h + 1.2, z);
    city.add(body, mansard);
  };

  // Near-bank Haussmann rooftops below the balcony (keeps clear sightline down the center!)
  for (let gx = -220; gx <= 220; gx += 34) {
    for (let gz = -42; gz >= -108; gz -= 32) {
      // Gentle central boulevard avenue opening toward the Seine & Eiffel Tower
      if (Math.abs(gx) < 22 && gz < -55) continue;
      const w = 22 + rand() * 8;
      const d = 18 + rand() * 8;
      const h = 13.5 + rand() * 5.2;
      addBlock(gx + (rand() - 0.5) * 4, gz + (rand() - 0.5) * 4, w, d, h);
    }
  }

  // Far-bank Paris flanking the Champ de Mars (left & right of the Eiffel Tower!)
  for (let gx = -320; gx <= 320; gx += 42) {
    if (Math.abs(gx) < 88) continue; // Keep Champ de Mars park clear around the Tower!
    for (let gz = -210; gz >= -470; gz -= 48) {
      const w = 26 + rand() * 12;
      const d = 24 + rand() * 12;
      const h = 15 + rand() * 8;
      addBlock(gx + (rand() - 0.5) * 8, gz + (rand() - 0.5) * 8, w, d, h);
    }
  }

  // Distant Paris City Light Horizon Belt (hundreds of twinkling warm city lights!)
  const cityLightCount = 700;
  const clPos = new Float32Array(cityLightCount * 3);
  for (let i = 0; i < cityLightCount; i += 1) {
    const angle = (rand() - 0.5) * Math.PI * 1.15;
    const dist = 240 + rand() * 440;
    clPos[i * 3] = Math.sin(angle) * dist;
    clPos[i * 3 + 1] = 2 + rand() * 15;
    clPos[i * 3 + 2] = -Math.cos(angle) * dist - 40;
  }
  const clGeo = new THREE.BufferGeometry();
  clGeo.setAttribute('position', new THREE.BufferAttribute(clPos, 3));
  const cityLights = new THREE.Points(
    clGeo,
    new THREE.PointsMaterial({
      color: '#ffcf7d',
      size: 2.2,
      transparent: true,
      opacity: 0.72,
    })
  );
  city.add(cityLights);

  // Boulevard streetlamps lining the Champ de Mars approach
  for (const lx of [-24, 24]) {
    for (let lz = -195; lz >= -320; lz -= 25) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8), lampGlowMat);
      orb.position.set(lx, 6.5, lz);
      city.add(orb);
    }
  }

  return { group: city, boat, riverRefl };
}

/**
 * Cozy 6th-Floor Parisian Haussmann Hotel Balcony + Bistro Table + Fairy Lights
 */
function buildHotelBalcony() {
  const balcony = new THREE.Group();
  balcony.position.set(0, BALCONY_Y, 0);

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#d8cbb8', roughness: 0.78 });
  const stoneTrimMat = new THREE.MeshStandardMaterial({ color: '#b9aa95', roughness: 0.82 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1b1f27', roughness: 0.42, metalness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a14c', roughness: 0.3, metalness: 0.85 });
  const hotelWallMat = new THREE.MeshStandardMaterial({ color: '#cfc1ad', roughness: 0.85 });
  const warmWindowMat = new THREE.MeshBasicMaterial({ color: '#ffdfa0' });

  // Stone Balcony Floor Slab (5.6m wide × 2.6m deep)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.32, 2.6), stoneMat);
  slab.position.set(0, -0.16, 0.1);
  slab.receiveShadow = true;
  balcony.add(slab);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 2.8), stoneTrimMat);
  cornice.position.set(0, -0.4, 0.1);
  balcony.add(cornice);

  // Building exterior below balcony so looking over the edge feels grounded & real!
  const lowerFacade = new THREE.Mesh(new THREE.BoxGeometry(16, BALCONY_Y, 6), stoneTrimMat);
  lowerFacade.position.set(0, -BALCONY_Y * 0.5 - 0.5, 4.2);
  balcony.add(lowerFacade);

  // Ornate Wrought-Iron Haussmann Railing (front z = -1.16, left x = -2.76, right x = +2.76)
  const railH = 1.04;
  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(5.62, 0.055, 0.07), brassMat);
  frontTop.position.set(0, railH, -1.16);
  const frontBot = new THREE.Mesh(new THREE.BoxGeometry(5.62, 0.05, 0.05), ironMat);
  frontBot.position.set(0, 0.08, -1.16);
  balcony.add(frontTop, frontBot);

  for (let x = -2.72; x <= 2.74; x += 0.24) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, railH, 6), ironMat);
    bar.position.set(x, railH * 0.5, -1.16);
    balcony.add(bar);
  }
  // Decorative golden Haussmann scroll rings along top of railing
  for (let x = -2.4; x <= 2.45; x += 0.6) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 16), brassMat);
    ring.position.set(x, railH - 0.18, -1.16);
    balcony.add(ring);
  }

  for (const sx of [-2.76, 2.76]) {
    const sideTop = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 2.55), brassMat);
    sideTop.position.set(sx, railH, 0.1);
    balcony.add(sideTop);
    for (let z = -1.05; z <= 1.25; z += 0.26) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, railH, 6), ironMat);
      bar.position.set(sx, railH * 0.5, z);
      balcony.add(bar);
    }
  }

  // Warm Glowing Fairy Lights draped softly along the front balcony railing!
  const fairyBulbMat = new THREE.MeshBasicMaterial({ color: '#ffe599' });
  const fairyBulbs = [];
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const x = -2.65 + t * 5.3;
    const sag = Math.sin((t * 4) % 1 * Math.PI) * 0.12;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), fairyBulbMat);
    bulb.position.set(x, railH - 0.07 - sag, -1.11);
    balcony.add(bulb);
    fairyBulbs.push(bulb);
  }

  // Back Hotel Facade with Warm Glowing French Doors & Brass Sconces
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.8, 0.4), hotelWallMat);
  backWall.position.set(0, 2.3, 1.48);
  balcony.add(backWall);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.75, 0.16), ironMat);
  doorFrame.position.set(0, 1.38, 1.28);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.55), warmWindowMat);
  doorGlass.position.set(0, 1.38, 1.19);
  doorGlass.rotation.y = Math.PI;
  balcony.add(doorFrame, doorGlass);

  // Mullions on the French doors
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.6, 0.05), ironMat);
  mullionV.position.set(0, 1.38, 1.18);
  balcony.add(mullionV);
  for (const my of [0.7, 1.45, 2.15]) {
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 0.05), ironMat);
    mullionH.position.set(0, my, 1.18);
    balcony.add(mullionH);
  }

  // Two Warm Brass Wall Sconces flanking the French doors
  for (const sx of [-1.55, 1.55]) {
    const sconceBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 8), brassMat);
    sconceBase.position.set(sx, 2.0, 1.24);
    const sconceOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), fairyBulbMat);
    sconceOrb.position.set(sx, 2.16, 1.2);
    balcony.add(sconceBase, sconceOrb);
  }

  // Cozy Parisian Bistro Table + Flickering Candle + Two Warm Cups (left side of balcony)
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-1.82, 0, -0.32);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.74, 10), ironMat);
  tableLeg.position.y = 0.37;
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.04, 16), ironMat);
  tableBase.position.y = 0.02;
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.35 })
  );
  tableTop.position.y = 0.76;
  const candleHolder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.04, 0.1, 10),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', transparent: true, opacity: 0.72 })
  );
  candleHolder.position.set(0, 0.83, 0);
  const candleFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.02, 0.065, 8),
    new THREE.MeshBasicMaterial({ color: '#fbbf24' })
  );
  candleFlame.position.set(0, 0.91, 0);
  const candleLight = new THREE.PointLight('#fb923c', 4.5, 6.5, 1.6);
  candleLight.position.set(0, 1.02, 0);

  // Two cozy cups on the bistro table
  const cupMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
  for (const [cx, cz] of [[-0.18, 0.14], [0.2, -0.1]]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.09, 12), cupMat);
    cup.position.set(cx, 0.825, cz);
    tableGroup.add(cup);
  }
  tableGroup.add(tableBase, tableLeg, tableTop, candleHolder, candleFlame, candleLight);
  balcony.add(tableGroup);

  return { group: balcony, slab, candleFlame, candleLight, fairyBulbs };
}

/**
 * Blonde-Haired Figure (Joel) Standing on the Balcony Holding a Lush Bouquet
 * of Red and White Roses!
 */
function buildBlondeFigureWithRoses() {
  const figure = new THREE.Group();
  figure.position.set(1.18, BALCONY_Y, -0.45);
  figure.rotation.y = -0.82; // Facing warmly toward her starting spot!

  const coatMat = new THREE.MeshStandardMaterial({ color: '#1b263b', roughness: 0.76 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#29201c', roughness: 0.6 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f2c9a5', roughness: 0.58 });
  const blondeMat = new THREE.MeshStandardMaterial({ color: '#e6c269', roughness: 0.46 });
  const blondeHighlightMat = new THREE.MeshStandardMaterial({ color: '#f3d88c', roughness: 0.42 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1e293b' });

  // Legs & boots
  for (const lx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.78, 10), pantsMat);
    leg.position.set(lx, 0.42, 0);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.22), bootMat);
    boot.position.set(lx, 0.045, 0.04);
    figure.add(leg, boot);
  }

  // Upper body group (for gentle breathing animation)
  const upper = new THREE.Group();
  upper.position.y = 0.8;
  figure.add(upper);

  // Tailored winter wool overcoat torso
  const coatLower = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.48, 14), coatMat);
  coatLower.position.y = 0.16;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.46, 14), coatMat);
  torso.position.y = 0.5;
  torso.scale.set(1.12, 1, 0.82);

  // Cozy crimson-burgundy winter scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.052, 10, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.72;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.04), scarfMat);
  scarfTail.position.set(0.08, 0.56, 0.17);
  scarfTail.rotation.z = -0.14;
  upper.add(coatLower, torso, scarf, scarfTail);

  // Arms angled warmly forward holding the bouquet of roses!
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.46, 10), coatMat);
    arm.position.set(side * 0.24, 0.46, 0.14);
    arm.rotation.x = 0.85;
    arm.rotation.z = -side * 0.34;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), skinMat);
    hand.position.set(side * 0.1, 0.36, 0.34);
    upper.add(arm, hand);
  }

  // Head + Warm Expression + Unmistakable Blonde Hair!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.91, 0.01);
  upper.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 10), skinMat);
  neck.position.y = -0.12;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 16), skinMat);
  head.scale.set(0.95, 1.05, 0.98);
  headGroup.add(neck, head);

  // Eyes & warm subtle smile
  for (const ex of [-0.048, 0.048]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), eyeMat);
    eye.position.set(ex, 0.015, 0.132);
    headGroup.add(eye);
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.006, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#9c5a44' })
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.042, 0.132);
  headGroup.add(smile);

  // Layered Golden-Blonde Hair (full crown, textured side sweeps & soft front wave!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.156, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    blondeMat
  );
  hairCap.position.set(0, 0.025, -0.015);
  hairCap.rotation.x = -0.16;

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.146, 14, 12), blondeMat);
  hairBack.position.set(0, -0.01, -0.055);
  hairBack.scale.set(0.96, 0.95, 0.72);

  const hairTopWave = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), blondeHighlightMat);
  hairTopWave.position.set(0.025, 0.125, 0.045);
  hairTopWave.scale.set(1.25, 0.58, 1.05);

  const fringeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), blondeHighlightMat);
  fringeLeft.position.set(-0.075, 0.095, 0.095);
  fringeLeft.scale.set(1.15, 0.65, 0.82);

  const fringeRight = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), blondeMat);
  fringeRight.position.set(0.085, 0.085, 0.085);
  fringeRight.scale.set(1.05, 0.75, 0.85);

  headGroup.add(hairCap, hairBack, hairTopWave, fringeLeft, fringeRight);

  // =========================================================================
  // LUSH BOUQUET OF RED & WHITE ROSES (HELD IN BOTH HANDS!)
  // =========================================================================
  const bouquet = new THREE.Group();
  bouquet.position.set(0, 0.42, 0.4);
  bouquet.rotation.x = 0.28;
  upper.add(bouquet);

  // Cream parchment wrapping cone + satin crimson-gold ribbon bow
  const wrapMat = new THREE.MeshStandardMaterial({ color: '#f5ead6', roughness: 0.72 });
  const wrapCone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 14, 1, true), wrapMat);
  wrapCone.rotation.x = Math.PI;
  wrapCone.position.y = -0.02;
  const wrapRibbon = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.016, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.35 })
  );
  wrapRibbon.rotation.x = Math.PI / 2;
  wrapRibbon.position.y = -0.08;
  bouquet.add(wrapCone, wrapRibbon);

  // Emerald foliage leaves framing the bouquet
  const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.55 });
  for (let i = 0; i < 10; i += 1) {
    const ang = (i / 10) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), leafMat);
    leaf.scale.set(1.4, 0.35, 0.75);
    leaf.position.set(Math.cos(ang) * 0.145, 0.13, Math.sin(ang) * 0.145);
    leaf.rotation.y = -ang;
    bouquet.add(leaf);
  }

  // 11 Sculpted Multi-Petal Red & White Roses!
  const redRoseMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#7f1d1d',
    emissiveIntensity: 0.32,
    roughness: 0.42,
  });
  const whiteRoseMat = new THREE.MeshStandardMaterial({
    color: '#fffdf7',
    emissive: '#fef3c7',
    emissiveIntensity: 0.26,
    roughness: 0.38,
  });

  const roseCoords = [
    { x: 0, y: 0.22, z: 0, red: true },
    { x: 0.09, y: 0.2, z: 0.02, red: false },
    { x: -0.09, y: 0.2, z: 0.02, red: false },
    { x: 0.02, y: 0.2, z: 0.095, red: false },
    { x: -0.02, y: 0.2, z: -0.095, red: true },
    { x: 0.12, y: 0.165, z: -0.07, red: true },
    { x: -0.12, y: 0.165, z: -0.07, red: false },
    { x: 0.115, y: 0.16, z: 0.09, red: true },
    { x: -0.115, y: 0.16, z: 0.09, red: true },
    { x: 0.06, y: 0.17, z: -0.11, red: false },
    { x: -0.06, y: 0.17, z: 0.12, red: false },
  ];

  for (const rc of roseCoords) {
    const rMat = rc.red ? redRoseMat : whiteRoseMat;
    const rose = new THREE.Group();
    rose.position.set(rc.x, rc.y, rc.z);
    const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.044, 0), rMat);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.018, 6, 10), rMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.y = -0.008;
    rose.add(bud, outer);
    bouquet.add(rose);
  }

  // Soft warm spotlight illuminating the blonde figure & roses on the balcony
  const roseGlow = new THREE.PointLight('#ffdca8', 2.8, 3.6, 1.5);
  roseGlow.position.set(0, 0.65, 0.65);
  upper.add(roseGlow);

  figure.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.isRosesFigure = true;
    }
  });

  return { group: figure, upper, headGroup, bouquet, roseGlow };
}

export function createParisBalconyWorld(
  container,
  { onNearRosesChange, onRosesClick, onSparkleChange } = {}
) {
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const getDpr = () => Math.min(window.devicePixelRatio || 1, 2.2);
  renderer.setSize(width, height);
  renderer.setPixelRatio(getDpr());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070b1a');
  scene.fog = new THREE.FogExp2('#0b1024', 0.00085);

  // Wide far plane (1600m) so the 330m Eiffel Tower & stars never clip!
  const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 1600);

  // Atmospheric Midnight Paris Sky Dome (deep navy zenith -> soft warm Parisian horizon!)
  const skyGeo = new THREE.SphereGeometry(1100, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#040714') },
      midColor: { value: new THREE.Color('#0d1633') },
      horizonColor: { value: new THREE.Color('#27223d') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        col = mix(col, topColor, smoothstep(0.24, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // 2,200 Crisp Winter Night Stars
  const starCount = 2200;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.06 + Math.random() * 0.94);
    const r = 920;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#e2e8f0', size: 2.2, transparent: true, opacity: 0.88 })
    )
  );

  // THE CHRISTMAS STAR (shining brightly in the night sky near the Eiffel Tower!)
  const christmasStar = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createChristmasStarTexture(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  christmasStar.position.set(-95, 365, -520);
  christmasStar.scale.set(42, 42, 1);
  scene.add(christmasStar);

  // Soft Glowing Moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(22, 24, 24),
    new THREE.MeshBasicMaterial({ color: '#fef9e7' })
  );
  moon.position.set(270, 320, -680);
  scene.add(moon);

  // Ambient + Warm Hotel Balcony Interior Spill Lighting
  scene.add(new THREE.HemisphereLight('#93c5fd', '#1c182d', 0.58));

  const moonlight = new THREE.DirectionalLight('#c7d2fe', 0.65);
  moonlight.position.set(80, 140, -90);
  scene.add(moonlight);

  const hotelWarmLight = new THREE.PointLight('#ffcf86', 9.5, 11, 1.4);
  hotelWarmLight.position.set(0, BALCONY_Y + 2.1, 0.85);
  scene.add(hotelWarmLight);

  // Build Paris, True-Proportion 330m Eiffel Tower, Balcony & Blonde Figure with Roses!
  const city = buildParisCityscape();
  scene.add(city.group);

  const eiffel = buildEiffelTower();
  scene.add(eiffel.group);

  const balcony = buildHotelBalcony();
  scene.add(balcony.group);

  const joel = buildBlondeFigureWithRoses();
  scene.add(joel.group);

  // Delicate Falling Winter Snowflakes around the Balcony
  const snowCount = 260;
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i += 1) {
    snowPos[i * 3] = (Math.random() - 0.5) * 26;
    snowPos[i * 3 + 1] = BALCONY_Y - 3 + Math.random() * 14;
    snowPos[i * 3 + 2] = -14 + Math.random() * 17;
    snowVel[i] = 0.35 + Math.random() * 0.55;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  scene.add(
    new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: '#f8fafc', size: 0.065, transparent: true, opacity: 0.68 })
    )
  );

  // =========================================================================
  // FIRST-PERSON BALCONY POV + EFFORTLESS LAPTOP TRACKPAD CONTROLS
  // =========================================================================
  const player = {
    x: -0.78,
    z: 0.25,
    yaw: -0.22, // Slightly angled toward Eiffel Tower + Joel on the right!
    pitch: 0.24, // Gazing nicely up toward the majestic 330m Tower!
    targetYaw: -0.22,
    targetPitch: 0.24,
  };

  let walkTarget = null;
  let nearRoses = false;
  let sparkleTimeLeft = 10.0; // Start with a welcome 10-second sparkle show!
  let sparkleCooldown = 36.0;
  let lastSparkleReported = true;
  onSparkleChange?.(true);

  const keys = new Set();
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let draggedDist = 0;

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const onPointerDown = (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    draggedDist = 0;
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    draggedDist += Math.hypot(dx, dy);

    player.targetYaw += dx * 0.0048;
    player.targetPitch = Math.max(-0.55, Math.min(1.08, player.targetPitch + dy * 0.0042));
  };

  const onPointerUp = (e) => {
    if (!dragging) return;
    dragging = false;

    // Clean click (not a drag) -> check if clicked on Joel/roses OR on balcony floor to walk!
    if (draggedDist < 8) {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      const joelHits = raycaster.intersectObject(joel.group, true);
      if (joelHits.length > 0) {
        onRosesClick?.();
        return;
      }

      const floorHits = raycaster.intersectObject(balcony.slab, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        walkTarget = {
          x: Math.max(-2.25, Math.min(2.25, pt.x)),
          z: Math.max(-0.78, Math.min(0.92, pt.z)),
        };
      }
    }
  };

  // Two-finger laptop trackpad swipe smoothly pans & tilts the view — NO mouse needed!
  const onWheel = (e) => {
    e.preventDefault();
    if (Math.abs(e.deltaX) > 0.4) {
      player.targetYaw -= e.deltaX * 0.0032;
    }
    if (Math.abs(e.deltaY) > 0.4) {
      player.targetPitch = Math.max(-0.55, Math.min(1.08, player.targetPitch - e.deltaY * 0.0026));
    }
  };

  const onKeyDown = (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'j', 'k', 'i', 'l'].includes(k)) {
      if (k.startsWith('arrow')) e.preventDefault();
      keys.add(k);
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        walkTarget = null;
      }
    } else if (k === 'e' || k === ' ') {
      if (nearRoses) {
        e.preventDefault();
        onRosesClick?.();
      }
    }
  };
  const onKeyUp = (e) => keys.delete(e.key.toLowerCase());
  const onBlur = () => {
    keys.clear();
    dragging = false;
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  let rafId = 0;
  let prev = performance.now();
  const startClock = prev;

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - prev) / 1000, 0.05);
    const elapsed = (now - startClock) / 1000;
    prev = now;

    // Keyboard look support (J/L/I/K)
    if (keys.has('j')) player.targetYaw += 1.45 * dt;
    if (keys.has('l')) player.targetYaw -= 1.45 * dt;
    if (keys.has('i')) player.targetPitch = Math.min(1.08, player.targetPitch + 1.1 * dt);
    if (keys.has('k')) player.targetPitch = Math.max(-0.55, player.targetPitch - 1.1 * dt);

    // Smooth camera orientation damping
    player.yaw += (player.targetYaw - player.yaw) * Math.min(1, dt * 10);
    player.pitch += (player.targetPitch - player.pitch) * Math.min(1, dt * 10);

    // Cozy few-steps movement on the small balcony (WASD / Arrows / Click-to-step)
    let moveFwd = 0;
    let moveRight = 0;
    if (keys.has('w') || keys.has('arrowup')) moveFwd += 1;
    if (keys.has('s') || keys.has('arrowdown')) moveFwd -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveRight += 1;
    if (keys.has('a') || keys.has('arrowleft')) moveRight -= 1;

    let vx = 0;
    let vz = 0;
    if (moveFwd !== 0 || moveRight !== 0) {
      const fwdX = -Math.sin(player.yaw);
      const fwdZ = -Math.cos(player.yaw);
      const rightX = Math.cos(player.yaw);
      const rightZ = -Math.sin(player.yaw);
      vx = fwdX * moveFwd + rightX * moveRight;
      vz = fwdZ * moveFwd + rightZ * moveRight;
      const len = Math.hypot(vx, vz) || 1;
      vx /= len;
      vz /= len;
    } else if (walkTarget) {
      const dx = walkTarget.x - player.x;
      const dz = walkTarget.z - player.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.08) {
        walkTarget = null;
      } else {
        vx = dx / d;
        vz = dz / d;
      }
    }

    const walkSpeed = 1.65;
    if (vx !== 0 || vz !== 0) {
      let nx = Math.max(-2.25, Math.min(2.25, player.x + vx * walkSpeed * dt));
      let nz = Math.max(-0.78, Math.min(0.92, player.z + vz * walkSpeed * dt));

      // Keep comfortable personal space around the bistro table & Joel's standing spot
      const dTable = Math.hypot(nx - -1.82, nz - -0.32);
      const dJoel = Math.hypot(nx - joel.group.position.x, nz - joel.group.position.z);
      if (dTable > 0.65 && dJoel > 0.72) {
        player.x = nx;
        player.z = nz;
      }
    }

    // Gentle subtle breathing bob + camera placement
    const bob = vx !== 0 || vz !== 0 ? Math.sin(elapsed * 8.5) * 0.025 : 0;
    camera.position.set(player.x, BALCONY_Y + EYE_HEIGHT + bob, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    // Proximity check for Joel holding the red & white roses
    const distToJoel = Math.hypot(
      player.x - joel.group.position.x,
      player.z - joel.group.position.z
    );
    const isNear = distToJoel < 2.25;
    if (isNear !== nearRoses) {
      nearRoses = isNear;
      onNearRosesChange?.(isNear);
    }

    // Subtle living motion on Joel's figure (turns warmly toward her as she steps closer!)
    const angleToPlayer = Math.atan2(
      player.x - joel.group.position.x,
      player.z - joel.group.position.z
    );
    let angleDiff = angleToPlayer - joel.group.rotation.y;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    joel.group.rotation.y += angleDiff * Math.min(1, dt * 2.2);
    joel.upper.position.y = 0.8 + Math.sin(elapsed * 1.9) * 0.012;
    joel.bouquet.rotation.z = Math.sin(elapsed * 1.6) * 0.025;
    joel.roseGlow.intensity = 2.4 + (isNear ? 1.4 : 0) + Math.sin(elapsed * 3.0) * 0.35;

    // Rotating Eiffel Tower Summit Searchlight Beacon (authentic steady 360° sweep!)
    eiffel.beaconPivot.rotation.y = elapsed * 0.42;
    eiffel.redTip.material.color.setHex(Math.sin(elapsed * 2.4) > 0 ? 0xff4444 : 0x7f1d1d);

    // Periodic Authentic Paris Eiffel Tower Sparkle Show!
    if (sparkleTimeLeft > 0) {
      sparkleTimeLeft = Math.max(0, sparkleTimeLeft - dt);
      if (sparkleTimeLeft === 0) {
        sparkleCooldown = 40.0;
      }
    } else {
      sparkleCooldown -= dt;
      if (sparkleCooldown <= 0) {
        sparkleTimeLeft = 16.0;
      }
    }

    const isSparkling = sparkleTimeLeft > 0;
    if (isSparkling !== lastSparkleReported) {
      lastSparkleReported = isSparkling;
      onSparkleChange?.(isSparkling);
    }

    const fade = isSparkling
      ? Math.min(1, sparkleTimeLeft / 1.8)
      : 0;
    const cols = eiffel.sparkleGeo.attributes.color.array;
    for (let i = 0; i < eiffel.sparkleSeeds.length; i += 1) {
      const sd = eiffel.sparkleSeeds[i];
      if (fade > 0) {
        const wave = Math.sin(elapsed * sd.freq + sd.phase);
        const flash = wave > 0.62 ? Math.pow((wave - 0.62) / 0.38, 1.5) * fade : 0;
        cols[i * 3] = flash;
        cols[i * 3 + 1] = flash * (sd.warm ? 0.92 : 0.98);
        cols[i * 3 + 2] = flash * (sd.warm ? 0.68 : 0.95);
      } else {
        // Gentle rare ambient shimmer even between shows
        const ambient = Math.sin(elapsed * 2.2 + sd.phase) > 0.985 ? 0.35 : 0;
        cols[i * 3] = ambient;
        cols[i * 3 + 1] = ambient * 0.88;
        cols[i * 3 + 2] = ambient * 0.55;
      }
    }
    eiffel.sparkleGeo.attributes.color.needsUpdate = true;

    // Gentle Christmas Star pulse, Seine boat glide, bistro candle flicker & snowflakes!
    const starScale = 40 + Math.sin(elapsed * 2.1) * 4.5;
    christmasStar.scale.set(starScale, starScale, 1);

    city.boat.position.x += 5.2 * dt;
    if (city.boat.position.x > 260) city.boat.position.x = -260;
    city.riverRefl.material.opacity =
      (isSparkling ? 0.32 : 0.21) + Math.sin(elapsed * 3.1) * 0.04;

    balcony.candleFlame.scale.y = 0.88 + Math.sin(elapsed * 14) * 0.16;
    balcony.candleLight.intensity = 4.2 + Math.sin(elapsed * 11.5) * 0.45;

    const sp = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i += 1) {
      sp[i * 3 + 1] -= snowVel[i] * dt;
      sp[i * 3] += Math.sin(elapsed * 0.7 + i) * 0.08 * dt;
      if (sp[i * 3 + 1] < BALCONY_Y - 4) sp[i * 3 + 1] = BALCONY_Y + 10.5;
    }
    snowGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(animate);

  return {
    triggerSparkleShow() {
      sparkleTimeLeft = 18.0;
    },
    gazeAtEiffel() {
      player.targetYaw = 0;
      player.targetPitch = 0.34;
    },
    lookAtRoses() {
      const dx = joel.group.position.x - player.x;
      const dz = joel.group.position.z - player.z;
      player.targetYaw = Math.atan2(-dx, -dz);
      player.targetPitch = -0.05;
      walkTarget = { x: 0.2, z: -0.25 };
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      renderer.dispose();
    },
  };
}
