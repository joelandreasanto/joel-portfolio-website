/* ============================================================================
   COBBLECREST — MONUMENTAL GOTHIC CATHEDRAL ("Cathédrale Saint-Aurèle")
   Inspired by Cathédrale Saint-André (Bordeaux), Notre-Dame & Sagrada Família:
   - Twin soaring 52m open-ribbed spires & belfry towers with corner pinnacles
   - Triple recessed pointed Gothic portal arches + carved stone tympanums
   - Grand luminous multi-color stained-glass Rose Window + triforium gallery
   - 12 exterior stone Flying Buttresses & pinnacle piers down both nave flanks
   - Central crossing copper-patina Flèche spire, steep slate nave roof,
     polygonal apse, interior nave columns & candle-lit golden Altar!
   ============================================================================ */

import * as THREE from 'three';

function createRoseWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 120);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.28, '#f59e0b');
  grad.addColorStop(0.55, '#e11d48');
  grad.addColorStop(0.8, '#2563eb');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  // Intricate Gothic radial stained-glass lead tracery & petals
  const petals = 16;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * 118;
    const y1 = cy + Math.sin(a) * 118;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Jewel petal medallions
    ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#fbbf24';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a + 0.19) * 84, cy + Math.sin(a + 0.19) * 84, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const r of [34, 68, 102, 118]) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = r === 118 ? 8 : 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLancetStainedGlassTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 192;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#fbbf24');
  grad.addColorStop(0.35, '#fb7185');
  grad.addColorStop(0.7, '#38bdf8');
  grad.addColorStop(1, '#312e81');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 192);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  for (let y = 24; y < 192; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(64, y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(32, 192);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Decorates the enterable `gothic_cathedral` shell (`24m × 36m`, `baseY = 0`, `totalWallH = 15.6m`)
 * into a monumental 52m Bordeaux / Sagrada-inspired Gothic Cathedral!
 */
export function buildGothicCathedralOrnament(b, mats) {
  const g = new THREE.Group();
  const stone = mats.gothic_stone;
  const trimStone = mats.gothic_trim;
  const slate = mats.slate_blue;
  const patina = mats.copper_patina;
  const gold = mats.brass;

  const roseTex = createRoseWindowTexture();
  const lancetTex = createLancetStainedGlassTexture();
  const roseMat = new THREE.MeshStandardMaterial({
    map: roseTex,
    emissive: '#f59e0b',
    emissiveMap: roseTex,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const lancetMat = new THREE.MeshStandardMaterial({
    map: lancetTex,
    emissive: '#60a5fa',
    emissiveMap: lancetTex,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });

  const roofY = b.baseY + b.totalWallH; // 15.6m
  const frontZ = b.cz + b.d * 0.5; // Plaza-facing south facade!
  const backZ = b.cz - b.d * 0.5;

  // 1. TWIN SOARING GOTHIC BELL TOWERS & OPEN-RIBBED SPIRES (52m TALL!)
  for (const side of [-1, 1]) {
    const tx = b.cx + side * (b.w * 0.5 - 3.6);
    const tz = frontZ - 3.2;

    // Lower & Mid Tower Shaft (rises from 0 to 31m)
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(6.8, 15.5, 6.8), stone);
    shaft.position.set(tx, roofY + 7.75, tz);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    // Sculpted Horizontal Stone String-Courses & Cornice Galleries
    for (const cy of [roofY + 0.4, roofY + 6.5, roofY + 13.5, roofY + 15.6]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.55, 7.5), trimStone);
      band.position.set(tx, cy, tz);
      g.add(band);
    }

    // Tall Pointed Belfry Lancet Openings on all 4 faces of each tower!
    for (const faceAngle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const belfry = new THREE.Group();
      belfry.position.set(tx, roofY + 9.8, tz);
      belfry.rotation.y = faceAngle;
      for (const lx of [-1.25, 1.25]) {
        const opening = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 5.2, 0.25),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 })
        );
        opening.position.set(lx, 0, 3.42);
        const archCap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.5, 4), trimStone);
        archCap.rotation.y = Math.PI / 4;
        archCap.position.set(lx, 3.2, 3.46);
        belfry.add(opening, archCap);
      }
      g.add(belfry);
    }

    // 4 Corner Gothic Pinnacles & Spirelets around each Bell Tower Crown!
    for (const px of [-3.2, 3.2]) {
      for (const pz of [-3.2, 3.2]) {
        const pinBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 4.2, 1.05), trimStone);
        pinBase.position.set(tx + px, roofY + 17.5, tz + pz);
        const pinTip = new THREE.Mesh(new THREE.ConeGeometry(0.75, 4.4, 4), trimStone);
        pinTip.rotation.y = Math.PI / 4;
        pinTip.position.set(tx + px, roofY + 21.8, tz + pz);
        pinTip.castShadow = true;
        g.add(pinBase, pinTip);
      }
    }

    // Octagonal Pierced Gothic Spire Drum + Soaring 18m Ribbed Spire (peaks at ~52m!)
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.1, 4.5, 8), trimStone);
    drum.position.set(tx, roofY + 17.6, tz);
    drum.castShadow = true;
    const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(2.85, 16.5, 8), slate);
    mainSpire.position.set(tx, roofY + 28.0, tz);
    mainSpire.castShadow = true;
    // Decorative stone crocket rings along the spire (Sagrada/Bordeaux silhouette!)
    for (let k = 0; k < 4; k += 1) {
      const f = k / 4;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.45 * (1 - f * 0.72), 0.16, 6, 8),
        trimStone
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(tx, roofY + 21.0 + k * 3.4, tz);
      g.add(ring);
    }
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.8, 0.26), gold);
    crossV.position.set(tx, roofY + 37.3, tz);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 0.26), gold);
    crossH.position.set(tx, roofY + 37.8, tz);
    g.add(drum, mainSpire, crossV, crossH);
  }

  // 2. GRAND CENTRAL GOTHIC FACADE: TRIPLE PORTALS, ROSE WINDOW, TRIFORIUM & GABLE!
  // Recessed Triple Pointed Portals facing the Plaza (+Z)
  const portals = [
    { x: b.cx, w: 4.8, h: 6.4 },
    { x: b.cx - 6.8, w: 3.4, h: 4.8 },
    { x: b.cx + 6.8, w: 3.4, h: 4.8 },
  ];
  for (const pt of portals) {
    // Sculpted stone archivolt framing + pointed Gothic wimperg gablet!
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, pt.h, 1.35), trimStone);
    leftPillar.position.set(pt.x - pt.w * 0.5, b.baseY + pt.h * 0.5, frontZ + 0.5);
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, pt.h, 1.35), trimStone);
    rightPillar.position.set(pt.x + pt.w * 0.5, b.baseY + pt.h * 0.5, frontZ + 0.5);
    const wimperg = new THREE.Mesh(new THREE.ConeGeometry(pt.w * 0.65, pt.w * 0.72, 3), trimStone);
    wimperg.rotation.y = Math.PI / 6;
    wimperg.scale.set(1, 1, 0.35);
    wimperg.position.set(pt.x, b.baseY + pt.h + pt.w * 0.25, frontZ + 0.55);
    wimperg.castShadow = true;
    g.add(leftPillar, rightPillar, wimperg);
  }

  // Grand Glowing Gothic Rose Window centered at y = 10.6m!
  const roseFrame = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.44, 12, 32), trimStone);
  roseFrame.position.set(b.cx, b.baseY + 10.6, frontZ + 0.22);
  const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(3.05, 32), roseMat);
  roseGlass.position.set(b.cx, b.baseY + 10.6, frontZ + 0.14);
  g.add(roseFrame, roseGlass);

  // Sculpted Gothic King's Gallery (arcaded colonnette screen above the portals!)
  for (let i = -5; i <= 5; i += 1) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.2, 8), trimStone);
    col.position.set(b.cx + i * 1.15, b.baseY + 6.9, frontZ + 0.45);
    g.add(col);
  }
  // Central Sculpted Facade Gable between the Twin Towers
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-6.2, 0);
  gableShape.lineTo(0, 8.6);
  gableShape.lineTo(6.2, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.4, bevelEnabled: false });
  const centerGable = new THREE.Mesh(gableGeo, stone);
  centerGable.position.set(b.cx, roofY, frontZ - 1.4);
  centerGable.castShadow = true;
  g.add(centerGable);

  // 3. STEEP NAVE ROOF + CENTRAL CROSSING COPPER-PATINA FLÈCHE SPIRE + POLYGONAL APSE!
  const naveShape = new THREE.Shape();
  naveShape.moveTo(-8.8, 0);
  naveShape.lineTo(0, 7.6);
  naveShape.lineTo(8.8, 0);
  naveShape.closePath();
  const naveRoofGeo = new THREE.ExtrudeGeometry(naveShape, { depth: b.d - 8.5, bevelEnabled: false });
  const naveRoof = new THREE.Mesh(naveRoofGeo, slate);
  naveRoof.position.set(b.cx, roofY + 0.8, backZ + 1.5);
  naveRoof.castShadow = true;
  g.add(naveRoof);

  // Graceful Central Crossing Flèche Spire (rises to ~42m!)
  const flecheBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 5.5, 8), patina);
  flecheBase.position.set(b.cx, roofY + 9.5, b.cz - 4);
  const flecheSpire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 14.5, 8), patina);
  flecheSpire.position.set(b.cx, roofY + 19.2, b.cz - 4);
  flecheSpire.castShadow = true;
  g.add(flecheBase, flecheSpire);

  // Polygonal Gothic Apse projecting from the North end
  const apseBody = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.5, b.totalWallH - 1.2, 7), stone);
  apseBody.position.set(b.cx, b.baseY + (b.totalWallH - 1.2) * 0.5, backZ - 2.6);
  apseBody.castShadow = true;
  const apseRoof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 5.8, 7), slate);
  apseRoof.position.set(b.cx, roofY + 1.7, backZ - 2.6);
  g.add(apseBody, apseRoof);

  // 4. 12 EXTERIOR STONE FLYING BUTTRESSES + STAINED-GLASS LANCETS ALONG BOTH FLANKS!
  for (let i = 0; i < 6; i += 1) {
    const bz = backZ + 4.5 + i * 4.8;
    for (const side of [-1, 1]) {
      // Outer Buttress Pier + Pointed Gothic Pinnacle
      const pierX = b.cx + side * (b.w * 0.5 + 3.0);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.55, 13.8, 1.85), trimStone);
      pier.position.set(pierX, b.baseY + 6.9, bz);
      pier.castShadow = true;
      const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(1.05, 4.4, 4), trimStone);
      pinnacle.rotation.y = Math.PI / 4;
      pinnacle.position.set(pierX, b.baseY + 15.9, bz);
      pinnacle.castShadow = true;

      // Double Tier Angled Flying Buttress Arches connecting pier to nave upper wall!
      const flyerLow = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 0.68), trimStone);
      flyerLow.position.set(b.cx + side * (b.w * 0.5 + 1.5), b.baseY + 9.2, bz);
      flyerLow.rotation.z = side * -0.42;
      const flyerHigh = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 0.68), trimStone);
      flyerHigh.position.set(b.cx + side * (b.w * 0.5 + 1.5), b.baseY + 12.6, bz);
      flyerHigh.rotation.z = side * -0.42;

      // Tall Glowing Stained-Glass Nave Lancet Windows between buttresses!
      const lancet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.2, 2.0), lancetMat);
      lancet.position.set(b.cx + side * (b.w * 0.5 + 0.05), b.baseY + 7.6, bz + 2.4);

      g.add(pier, pinnacle, flyerLow, flyerHigh, lancet);
    }
  }

  // 5. CATHEDRAL INTERIOR: TALL STONE NAVE COLUMNS & CANDLE-LIT GOLDEN ALTAR!
  for (let i = 0; i < 4; i += 1) {
    const cz = backZ + 7 + i * 6.5;
    for (const cx of [-5.8, 5.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, b.floorH * 1.9, 10), trimStone);
      col.position.set(b.cx + cx, b.baseY + b.floorH * 0.95, cz);
      g.add(col);
    }
  }
  const altarBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.3, 2.0), trimStone);
  altarBase.position.set(b.cx - 1.5, b.baseY + 0.8, backZ + 3.2);
  const altarCross = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 0.18), gold);
  altarCross.position.set(b.cx - 1.5, b.baseY + 2.35, backZ + 3.2);
  g.add(altarBase, altarCross);

  return { group: g, roseMat, lancetMat };
}
