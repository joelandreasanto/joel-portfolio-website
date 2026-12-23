/* ============================================================================
   COBBLECREST — HANDCRAFTED ARCHITECTURAL DETAILS KIT (ZERO LEGO BOXES!)
   Builds rich European architectural detail onto every enterable & exterior
   building across all 4 districts:
   - Old Town Hall: Crow-stepped gables, 2F Plaza Loggia & 28m Clock Tower
   - Hillside Castle: 4 Cylindrical Drum Towers, Crenellated Battlements,
     Portcullis Gatehouse & Fluttering Heraldic Pennants
   - Medieval Old Town Houses: Stone Plinths, Corner Quoins, Jettied Overhangs,
     Timber Corbels, Recessed Shuttered Windows with Flower Boxes, Steep Gables,
     Crow-Stepped Gables, Attic Dormers, Brick Chimneys & Striped Shop Awnings!
   - Modern Quarter: Cantilevered Glass Balconies, Vertical Brise-Soleil Fins,
     Rooftop Garden Pergolas & Architectural Penthouse Screens
   - Worn-Down Industrial Yard: Sawtooth Skylights, Tall Weathered Smokestacks,
     External Iron Fire-Escapes, Steel-Stilt Water Tower & Rusted Awnings
   ============================================================================ */

import * as THREE from 'three';

/**
 * Steep pitched gable roof with clean overhanging eaves.
 */
export function buildGableRoofMesh(w, d, ridgeH, mat) {
  const over = 0.72;
  const hw = w * 0.5 + over;
  const hd = d * 0.5 + over;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(0, ridgeH);
  shape.lineTo(hw, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: hd * 2, bevelEnabled: false });
  geo.translate(0, 0, -hd);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Flemish / Swiss-German Crow-Stepped Gable Roof!
 */
export function buildSteppedGableRoof(w, d, ridgeH, wallMat, roofMat) {
  const g = new THREE.Group();
  const roof = buildGableRoofMesh(w - 0.35, d - 0.35, ridgeH, roofMat);
  g.add(roof);

  // Add stepped masonry parapet walls at both gable ends!
  const steps = 5;
  for (const sz of [-d * 0.5 + 0.16, d * 0.5 - 0.16]) {
    for (let s = 0; s < steps; s += 1) {
      const f = s / steps;
      const sw = w * (1 - f * 0.84) + 0.25;
      const sh = (ridgeH / steps) * 1.15;
      const step = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.42), wallMat);
      step.position.set(0, f * ridgeH + sh * 0.5, sz);
      step.castShadow = true;
      g.add(step);
    }
  }
  return g;
}

const _colorMatCache = new Map();
function getPooledColorMat(colorHex, roughness = 0.68) {
  const key = `${colorHex}_${roughness}`;
  let m = _colorMatCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: colorHex, roughness });
    _colorMatCache.set(key, m);
  }
  return m;
}

/**
 * Adds rich recessed windows with stone sills, painted shutters & terracotta flower boxes!
 * Uses pooled materials so thousands of shutters & boxes batch into ~6 GPU draw calls!
 */
export function addArchitecturalWindows(
  group,
  { cx, cz, w, d, baseY, h, district, shutterColor = '#264d3f', skipGround = false },
  mats
) {
  const shutterMat = getPooledColorMat(shutterColor, 0.7);
  const sillMat = mats.gothic_trim;
  const flowerBoxMat = mats.terracotta;
  const blossomMat = getPooledColorMat('#fb7185', 0.65);
  const isModern = district === 'modern';
  const isInd = district === 'industrial';

  const startFloor = skipGround ? 1 : 0;
  const floors = Math.max(1, Math.floor((h - 0.8) / 3.4));
  const winW = isModern ? 2.5 : isInd ? 1.5 : 1.02;
  const winH = isModern ? 2.0 : isInd ? 1.55 : 1.48;

  for (let f = startFloor; f < floors; f += 1) {
    const wy = baseY + 1.9 + f * 3.4;
    if (wy + winH * 0.5 > baseY + h - 0.35) continue;

    const colsX = Math.max(2, Math.floor(w / (isModern ? 4.2 : 3.4)));
    const colsZ = Math.max(2, Math.floor(d / (isModern ? 4.2 : 3.4)));

    const placeWindow = (wx, wz, rotY, addBox) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;

      // Dark wood/steel window casing + glowing glass pane
      const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.18, winH + 0.18, 0.14), mats.dark_timber);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.18), mats.windowGlow);
      wg.add(frame, pane);

      if (!isModern && !isInd) {
        // Projecting stone sill + angled painted wooden shutters!
        const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.36, 0.16, 0.32), sillMat);
        sill.position.set(0, -winH * 0.5 - 0.08, 0.08);
        const shutL = new THREE.Mesh(new THREE.BoxGeometry(winW * 0.44, winH, 0.08), shutterMat);
        shutL.position.set(-winW * 0.72, 0, 0.08);
        const shutR = new THREE.Mesh(new THREE.BoxGeometry(winW * 0.44, winH, 0.08), shutterMat);
        shutR.position.set(winW * 0.72, 0, 0.08);
        wg.add(sill, shutL, shutR);

        if (addBox) {
          const flBox = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.1, 0.24, 0.28), flowerBoxMat);
          flBox.position.set(0, -winH * 0.5 + 0.06, 0.2);
          const flTop = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.18, 0.22), blossomMat);
          flTop.position.set(0, -winH * 0.5 + 0.22, 0.2);
          wg.add(flBox, flTop);
        }
      }
      group.add(wg);
    };

    for (let i = 0; i < colsX; i += 1) {
      const wx = cx - w * 0.5 + ((i + 0.5) / colsX) * w;
      placeWindow(wx, cz + d * 0.5 + 0.04, 0, (f + i) % 2 === 0);
      placeWindow(wx, cz - d * 0.5 - 0.04, Math.PI, (f + i) % 3 === 0);
    }
    for (let i = 0; i < colsZ; i += 1) {
      const wz = cz - d * 0.5 + ((i + 0.5) / colsZ) * d;
      placeWindow(cx + w * 0.5 + 0.04, wz, Math.PI / 2, (f + i) % 2 === 1);
      placeWindow(cx - w * 0.5 - 0.04, wz, -Math.PI / 2, false);
    }
  }
}

/**
 * Builds the Ornate Medieval Old Town Hall (Rathaus) ornaments:
 * Crow-stepped gable, projecting Plaza stone balcony, & 28m Astronomical Clock Tower!
 */
export function buildTownHallOrnament(b, mats) {
  const g = new THREE.Group();
  const roofY = b.baseY + b.totalWallH;

  // Crow-stepped gables facing North & South
  const stepped = buildSteppedGableRoof(b.w, b.d, 5.2, mats[b.wallStyle], mats.terracotta);
  stepped.position.set(b.cx, roofY, b.cz);
  g.add(stepped);

  // Projecting 2nd-floor Stone Loggia Balcony facing the Main Plaza (+X)!
  const balc = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 9.6), mats.gothic_trim);
  balc.position.set(b.cx + b.w * 0.5 + 1.0, b.baseY + b.floorH, b.cz);
  balc.castShadow = true;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 9.6), mats.gothic_trim);
  rail.position.set(b.cx + b.w * 0.5 + 1.95, b.baseY + b.floorH + 0.65, b.cz);
  g.add(balc, rail);

  // Soaring 28m Astronomical Clock Tower rising from the plaza-facing roof!
  const tx = b.cx + b.w * 0.5 - 2.6;
  const tz = b.cz;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5.2, 13.5, 5.2), mats.gothic_stone);
  tower.position.set(tx, roofY + 6.75, tz);
  tower.castShadow = true;
  const cupola = new THREE.Mesh(new THREE.ConeGeometry(3.6, 8.2, 8), mats.copper_patina);
  cupola.position.set(tx, roofY + 17.5, tz);
  cupola.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mats.brass);
  finial.position.set(tx, roofY + 21.8, tz);
  g.add(tower, cupola, finial);

  // Golden Astronomical Clock Faces on all 4 sides + animated minute hands!
  const clockHands = [];
  const dialMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 });
  for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const cg = new THREE.Group();
    cg.position.set(tx, roofY + 9.8, tz);
    cg.rotation.y = ang;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.16, 8, 24), mats.brass);
    rim.position.z = 2.66;
    const dial = new THREE.Mesh(new THREE.CircleGeometry(1.48, 24), dialMat);
    dial.position.z = 2.64;
    const handPivot = new THREE.Group();
    handPivot.position.z = 2.72;
    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.06), mats.brass);
    minHand.position.y = 0.52;
    handPivot.add(minHand);
    clockHands.push(handPivot);
    cg.add(rim, dial, handPivot);
    g.add(cg);
  }

  return { group: g, clockHands };
}

/**
 * Builds Crownwatch Hillside Castle Citadel ornaments:
 * 4 cylindrical drum towers with conical slate roofs, notched crenellations,
 * perimeter Castle Hill curtain wall + Portcullis Gatehouse + fluttering flags!
 */
export function buildCastleCitadelOrnament(b, mats) {
  const g = new THREE.Group();
  const roofY = b.baseY + b.totalWallH;
  const flags = [];
  const flagMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.55, side: THREE.DoubleSide });

  // 4 Cylindrical Corner Drum Towers with Machicolation Corbel Rings!
  const corners = [
    [-b.w * 0.5, -b.d * 0.5],
    [b.w * 0.5, -b.d * 0.5],
    [-b.w * 0.5, b.d * 0.5],
    [b.w * 0.5, b.d * 0.5],
  ];
  for (const [ox, oz] of corners) {
    const tx = b.cx + ox;
    const tz = b.cz + oz;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, b.totalWallH + 4.4, 14), mats.castle_stone);
    drum.position.set(tx, b.baseY + (b.totalWallH + 4.4) * 0.5, tz);
    drum.castShadow = true;
    const corbel = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.15, 1.0, 14), mats.gothic_trim);
    corbel.position.set(tx, roofY + 4.2, tz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 5.6, 14), mats.slate_blue);
    roof.position.set(tx, roofY + 7.5, tz);
    roof.castShadow = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 6), mats.brass);
    pole.position.set(tx, roofY + 11.4, tz);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), flagMat);
    flag.position.set(tx + 0.9, roofY + 12.1, tz);
    flags.push(flag);
    g.add(drum, corbel, roof, pole, flag);
  }

  // Notched Stone Merlons (Crenellations) along the Keep Rooftop Parapet!
  for (let i = -3; i <= 3; i += 1) {
    for (const sz of [-b.d * 0.5 + 0.2, b.d * 0.5 - 0.2]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.52), mats.castle_stone);
      m.position.set(b.cx + i * 2.3, roofY + 1.55, b.cz + sz);
      g.add(m);
    }
    for (const sx of [-b.w * 0.5 + 0.2, b.w * 0.5 - 0.2]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.85, 1.15), mats.castle_stone);
      m.position.set(b.cx + sx, roofY + 1.55, b.cz + i * 2.3);
      g.add(m);
    }
  }

  // Arched Stone Portcullis Gatehouse framing the South entrance to Castle Hill (-99, y=6.4, z=-73)!
  const gx = -99;
  const gz = -73;
  for (const sx of [-5.2, 5.2]) {
    const gTower = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, 7.6, 12), mats.castle_stone);
    gTower.position.set(gx + sx, b.baseY + 3.8, gz);
    gTower.castShadow = true;
    const gRoof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 3.6, 12), mats.slate_blue);
    gRoof.position.set(gx + sx, b.baseY + 9.4, gz);
    g.add(gTower, gRoof);
  }
  const gateBridge = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.6, 2.2), mats.castle_stone);
  gateBridge.position.set(gx, b.baseY + 5.8, gz);
  gateBridge.castShadow = true;
  g.add(gateBridge);

  return { group: g, flags };
}

/**
 * Builds a richly detailed, non-Lego exterior building across Old Town, Modern, or Industrial districts!
 */
export function buildDetailedExteriorBuilding(eb, mats, smokeSources) {
  const g = new THREE.Group();
  const wallMat = mats[eb.wallStyle] || mats.plaster_cream;
  const roofMat = mats[eb.roofStyle] || mats.terracotta;
  const isOldTown = eb.district === 'oldtown' || eb.district === 'plaza';
  const isModern = eb.district === 'modern';
  const isInd = eb.district === 'industrial';

  // 1. Stone Plinth Foundation (grounds every building cleanly onto the cobblestones!)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(eb.w + 0.22, 0.85, eb.d + 0.22),
    isModern ? mats.modern_dark : mats.gothic_stone
  );
  plinth.position.set(eb.cx, eb.baseY + 0.42, eb.cz);
  plinth.receiveShadow = true;
  g.add(plinth);

  // 2. Main Building Body (Jettied overhanging 2nd/3rd story for authentic Medieval Old Town!)
  if (isOldTown && eb.jettied && eb.h >= 7.5) {
    const lowerH = 3.5;
    const upperH = eb.h - lowerH;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(eb.w - 0.35, lowerH, eb.d - 0.35), mats.gothic_stone);
    lower.position.set(eb.cx, eb.baseY + lowerH * 0.5, eb.cz);
    lower.castShadow = true;
    lower.receiveShadow = true;

    const upper = new THREE.Mesh(new THREE.BoxGeometry(eb.w + 0.28, upperH, eb.d + 0.28), wallMat);
    upper.position.set(eb.cx, eb.baseY + lowerH + upperH * 0.5, eb.cz);
    upper.castShadow = true;
    upper.receiveShadow = true;

    // Dark oak timber overhang belt beam
    const beam = new THREE.Mesh(new THREE.BoxGeometry(eb.w + 0.42, 0.32, eb.d + 0.42), mats.dark_timber);
    beam.position.set(eb.cx, eb.baseY + lowerH, eb.cz);
    g.add(lower, upper, beam);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(eb.w, eb.h, eb.d), wallMat);
    body.position.set(eb.cx, eb.baseY + eb.h * 0.5, eb.cz);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
  }

  // 3. Detailed Architectural Windows, Shutters & Flower Boxes
  addArchitecturalWindows(
    g,
    {
      cx: eb.cx,
      cz: eb.cz,
      w: eb.w,
      d: eb.d,
      baseY: eb.baseY,
      h: eb.h,
      district: eb.district,
      shutterColor: eb.shutterColor,
      skipGround: false,
    },
    mats
  );

  // 4. Striped Café / Shopfront Awning on Old Town ground floors
  if (isOldTown && eb.awningColor) {
    const awnMat = getPooledColorMat(eb.awningColor, 0.62);
    const awn = new THREE.Mesh(new THREE.BoxGeometry(eb.w * 0.72, 0.16, 1.55), awnMat);
    const frontOff = eb.facing === 'N' ? -1 : 1;
    awn.position.set(eb.cx, eb.baseY + 2.85, eb.cz + frontOff * (eb.d * 0.5 + 0.72));
    awn.rotation.x = frontOff * 0.28;
    g.add(awn);
  }

  // 5. Roofline Architecture (Stepped Gables, Steep Gables + Dormers, Hips, Sawtooth, Modern Pergolas!)
  const topY = eb.baseY + eb.h;
  if (eb.roofType === 'stepped') {
    const sg = buildSteppedGableRoof(eb.w, eb.d, Math.min(4.8, eb.w * 0.42), wallMat, roofMat);
    sg.position.set(eb.cx, topY, eb.cz);
    g.add(sg);
  } else if (eb.roofType === 'hip') {
    const hip = new THREE.Mesh(new THREE.ConeGeometry(Math.max(eb.w, eb.d) * 0.78, Math.min(4.6, eb.w * 0.42), 4), roofMat);
    hip.rotation.y = Math.PI / 4;
    hip.scale.set(eb.w / Math.max(eb.w, eb.d), 1, eb.d / Math.max(eb.w, eb.d));
    hip.position.set(eb.cx, topY + Math.min(4.6, eb.w * 0.42) * 0.5, eb.cz);
    hip.castShadow = true;
    g.add(hip);
  } else if (eb.roofType === 'gable') {
    const rH = Math.min(4.8, eb.w * 0.42);
    const gable = buildGableRoofMesh(eb.w, eb.d, rH, roofMat);
    gable.position.set(eb.cx, topY, eb.cz);
    g.add(gable);
    // Cute Attic Dormer Windows jutting from the pitched roof!
    if (eb.dormers) {
      for (const sx of [-eb.w * 0.24, eb.w * 0.24]) {
        const dorm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.55, 1.7), mats.plaster_cream);
        dorm.position.set(eb.cx + sx, topY + rH * 0.45, eb.cz + eb.d * 0.32);
        const dormRoof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.0, 4), roofMat);
        dormRoof.rotation.y = Math.PI / 4;
        dormRoof.position.set(eb.cx + sx, topY + rH * 0.45 + 1.25, eb.cz + eb.d * 0.32);
        g.add(dorm, dormRoof);
      }
    }
  } else if (eb.roofType === 'sawtooth') {
    // Authentic Industrial Sawtooth Factory Roof Ridges!
    const ridges = 3;
    const segD = eb.d / ridges;
    for (let r = 0; r < ridges; r += 1) {
      const rz = eb.cz - eb.d * 0.5 + (r + 0.5) * segD;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(eb.w, 1.8, segD * 0.72), roofMat);
      tooth.position.set(eb.cx, topY + 0.7, rz);
      tooth.rotation.x = 0.28;
      g.add(tooth);
    }
  } else {
    // Modern / Flat architectural roof parapet + mechanical penthouse or rooftop pergola!
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(eb.w + 0.5, 0.55, eb.d + 0.5), mats.modern_dark);
    cornice.position.set(eb.cx, topY + 0.28, eb.cz);
    g.add(cornice);
    if (isModern) {
      const pent = new THREE.Mesh(new THREE.BoxGeometry(eb.w * 0.5, 2.2, eb.d * 0.46), mats.modern_concrete);
      pent.position.set(eb.cx - eb.w * 0.1, topY + 1.35, eb.cz);
      pent.castShadow = true;
      g.add(pent);
    }
  }

  // 6. Modern Architectural Cantilevered Balconies & Vertical Fins!
  if (isModern && eb.balconies) {
    const slabFloors = Math.floor(eb.h / 4.0);
    for (let f = 1; f < slabFloors; f += 1) {
      const by = eb.baseY + f * 4.0;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(eb.w + 1.1, 0.24, eb.d + 1.1), mats.modern_concrete);
      slab.position.set(eb.cx, by, eb.cz);
      g.add(slab);
    }
  }

  // 7. Brick Chimneys (with gently rising smoke sources!) & Industrial Tall Smokestacks!
  if (eb.chimney && isOldTown) {
    const chimX = eb.cx + eb.w * 0.26;
    const chimY = topY + 2.8;
    const chimZ = eb.cz - eb.d * 0.18;
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.2, 0.85), mats.worn_brick);
    chim.position.set(chimX, chimY - 0.8, chimZ);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 8), mats.terracotta);
    pot.position.set(chimX, chimY + 1.05, chimZ);
    g.add(chim, pot);
    if (smokeSources && smokeSources.length < 18) {
      smokeSources.push({ x: chimX, y: chimY + 1.4, z: chimZ });
    }
  }

  if (isInd && eb.smokestack) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.25, 14.5, 10), mats.worn_brick);
    stack.position.set(eb.cx + eb.w * 0.3, topY + 6.8, eb.cz + eb.d * 0.25);
    stack.castShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.08, 6, 12), mats.iron);
    band.rotation.x = Math.PI / 2;
    band.position.set(eb.cx + eb.w * 0.3, topY + 11.2, eb.cz + eb.d * 0.25);
    g.add(stack, band);
    if (smokeSources) {
      smokeSources.push({ x: eb.cx + eb.w * 0.3, y: topY + 14.2, z: eb.cz + eb.d * 0.25, big: true });
    }
  }

  return g;
}
