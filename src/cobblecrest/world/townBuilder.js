/* ============================================================================
   COBBLECREST — HANDCRAFTED 3D TOWN BUILDER
   - Procedural CanvasTextures (European cobblestones, ashlar Gothic stone,
     half-timbered cream plaster, pastel stucco, weathered industrial brick,
     modern glass curtain wall, terracotta roof tiles, warm wood floors)
   - Builds all 12 enterable multi-story buildings with real interior stairs,
     swinging hinged 3D doors (`E`), stained-glass Gothic rose window, soaring
     church spire, hillside Mini-Castle battlements, and glowing dusk windows!
   - Builds all 40 varied exterior houses/apartments/workshops, parks, duck
     pond, stone gazebo, fountain, 30 glowing street lanterns, market stalls,
     benches, crates, and a subtle luminous Playable Radius boundary ring!
   ============================================================================ */

import * as THREE from 'three';

function makeCanvasTex(drawFn, repeatX = 1, repeatY = 1, w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function createTownMaterials() {
  // Cobblestone ground texture
  const cobbleTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#9b9487';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      const off = (Math.floor(y / 22) % 2) * 16;
      for (let x = -16; x < w + 16; x += 32) {
        const shade = 148 + ((x * 7 + y * 13) % 34);
        ctx.fillStyle = `rgb(${shade}, ${shade - 5}, ${shade - 13})`;
        ctx.fillRect(x + off + 2, y + 2, 28, 18);
      }
    }
  }, 42, 42);

  // Gothic / Castle ashlar stone texture
  const stoneTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#b9b2a6';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      const off = (Math.floor(y / 32) % 2) * 28;
      for (let x = -32; x < w + 32; x += 64) {
        const s = 188 + ((x * 3 + y * 5) % 26);
        ctx.fillStyle = `rgb(${s}, ${s - 6}, ${s - 15})`;
        ctx.fillRect(x + off + 2, y + 2, 60, 28);
      }
    }
  }, 2, 2);

  // Half-timbered Old Town plaster
  const timberTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#f5ead9';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#5c3d28';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h / 2 - 8, w, 16);
    ctx.fillRect(0, h - 16, w, 16);
    ctx.fillRect(0, 0, 14, h);
    ctx.fillRect(w / 2 - 7, 0, 14, h);
    ctx.fillRect(w - 14, 0, 14, h);
    ctx.strokeStyle = '#5c3d28';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(8, 12);
    ctx.lineTo(w / 2, h / 2);
    ctx.moveTo(w - 8, 12);
    ctx.lineTo(w / 2, h / 2);
    ctx.stroke();
  }, 2, 2);

  // Weathered industrial brick
  const brickTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#6f5c53';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 18) {
      const off = (Math.floor(y / 18) % 2) * 20;
      for (let x = -20; x < w + 20; x += 40) {
        const r = 135 + ((x * 5 + y * 11) % 34);
        const g = 70 + ((x * 3 + y * 7) % 20);
        const b = 58 + ((x + y) % 16);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x + off + 2, y + 2, 36, 14);
      }
    }
  }, 3, 2);

  // Modern architectural glass curtain wall
  const glassTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 64) {
      for (let x = 8; x < w; x += 64) {
        const grd = ctx.createLinearGradient(x, y, x + 52, y + 52);
        grd.addColorStop(0, '#bae6fd');
        grd.addColorStop(1, '#38bdf8');
        ctx.fillStyle = grd;
        ctx.fillRect(x, y, 50, 50);
      }
    }
  }, 2, 2);

  // Warm wooden planks for interior floors & stairs
  const woodFloorTex = makeCanvasTex((ctx, w, h) => {
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 24) {
      const s = 128 + ((y * 7) % 26);
      ctx.fillStyle = `rgb(${s + 18}, ${s - 12}, ${s - 42})`;
      ctx.fillRect(0, y + 1, w, 22);
    }
  }, 3, 3);

  const styles = {
    cobble: new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.88 }),
    gothic_stone: new THREE.MeshStandardMaterial({ map: stoneTex, color: '#dfd6c8', roughness: 0.78 }),
    castle_stone: new THREE.MeshStandardMaterial({ map: stoneTex, color: '#b4bcc8', roughness: 0.84 }),
    timber_cream: new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.72 }),
    plaster_cream: new THREE.MeshStandardMaterial({ color: '#f6ede0', roughness: 0.74 }),
    plaster_ochre: new THREE.MeshStandardMaterial({ color: '#e9be78', roughness: 0.72 }),
    plaster_rose: new THREE.MeshStandardMaterial({ color: '#e5a39e', roughness: 0.72 }),
    plaster_sage: new THREE.MeshStandardMaterial({ color: '#a8c6b2', roughness: 0.74 }),
    modern_glass: new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.22, metalness: 0.35 }),
    modern_concrete: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65 }),
    worn_brick: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 }),
    worn_concrete: new THREE.MeshStandardMaterial({ color: '#8c9196', roughness: 0.92 }),
    wood_floor: new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.75 }),
    stone_terrace: new THREE.MeshStandardMaterial({ map: stoneTex, color: '#cbd5e1', roughness: 0.8 }),
    terracotta: new THREE.MeshStandardMaterial({ color: '#c45b43', roughness: 0.68 }),
    slate_blue: new THREE.MeshStandardMaterial({ color: '#45597a', roughness: 0.62 }),
    warm_slate: new THREE.MeshStandardMaterial({ color: '#5c5358', roughness: 0.68 }),
    modern_dark: new THREE.MeshStandardMaterial({ color: '#273244', roughness: 0.55 }),
    rust_metal: new THREE.MeshStandardMaterial({ color: '#7a4938', roughness: 0.82, metalness: 0.25 }),
    wood_door: new THREE.MeshStandardMaterial({ color: '#6b3f23', roughness: 0.66 }),
    modern_door: new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.25, metalness: 0.3, transparent: true, opacity: 0.75 }),
    brass: new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3, metalness: 0.8 }),
    iron: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.75 }),
    windowGlow: new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.25,
      roughness: 0.25,
    }),
    lanternGlow: new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fbbf24',
      emissiveIntensity: 0.4,
      roughness: 0.2,
    }),
    water: new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.2,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
    }),
  };

  return styles;
}

/**
 * Adds cozy shuttered/framed windows along exterior facades so every building looks architectural!
 */
function addFacadeWindows(group, cx, cz, w, d, baseY, h, mats, isModern = false) {
  const floors = Math.max(1, Math.floor((h - 1.2) / 3.6));
  const winW = isModern ? 2.2 : 1.05;
  const winH = isModern ? 1.85 : 1.45;

  for (let f = 0; f < floors; f += 1) {
    const wy = baseY + 2.1 + f * 3.6;
    if (wy + winH * 0.5 > baseY + h - 0.4) continue;
    const colsX = Math.max(2, Math.floor(w / 3.8));
    const colsZ = Math.max(2, Math.floor(d / 3.8));

    // North & South facades
    for (let i = 0; i < colsX; i += 1) {
      const wx = cx - w / 2 + ((i + 0.5) / colsX) * w;
      for (const sz of [-1, 1]) {
        const pane = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.12), mats.windowGlow);
        pane.position.set(wx, wy, cz + sz * (d / 2 + 0.03));
        group.add(pane);
      }
    }
    // East & West facades
    for (let i = 0; i < colsZ; i += 1) {
      const wz = cz - d / 2 + ((i + 0.5) / colsZ) * d;
      for (const sx of [-1, 1]) {
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.12, winH, winW), mats.windowGlow);
        pane.position.set(cx + sx * (w / 2 + 0.03), wy, wz);
        group.add(pane);
      }
    }
  }
}

/**
 * Builds a pitched gable roof prism cleanly atop any house footprint.
 */
function buildGableRoof(w, d, ridgeH, mat) {
  const overhang = 0.65;
  const hw = w / 2 + overhang;
  const hd = d / 2 + overhang;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(0, ridgeH);
  shape.lineTo(hw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: hd * 2, bevelEnabled: false });
  geo.translate(0, 0, -hd);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a physical stepped 3D staircase matching a collision ramp 1:1!
 */
function buildVisualStaircase(ramp, mat) {
  const g = new THREE.Group();
  const steps = Math.max(8, Math.round(Math.abs(ramp.yEnd - ramp.yStart) * 3.5));
  const w = ramp.maxX - ramp.minX;
  const d = ramp.maxZ - ramp.minZ;
  const rise = (ramp.yEnd - ramp.yStart) / steps;
  const tread = d / steps;

  for (let i = 0; i < steps; i += 1) {
    const f = (i + 0.5) / steps;
    const z = ramp.dir < 0 ? ramp.maxZ - f * d : ramp.minZ + f * d;
    const stepTop = ramp.yStart + (i + 1) * rise;
    const stepH = Math.max(0.24, rise + 0.14);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, stepH, tread + 0.06), mat);
    m.position.set((ramp.minX + ramp.maxX) * 0.5, stepTop - stepH * 0.5, z);
    m.receiveShadow = true;
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

/**
 * Builds the entire 260m × 260m Cobblecrest 3D Town Scene!
 * Returns dynamic handles (`doorPivots`, `boundaryGroup`, `mats`, `updateVisuals`)
 */
export function buildTownScene(scene, layout, initialRadius = 82) {
  const mats = createTownMaterials();
  const townGroup = new THREE.Group();
  scene.add(townGroup);

  // =========================================================================
  // 1. GROUND PLANE (COBBLED TOWN BASE + SURROUNDING GRASSLAND + PLAZA SQUARE)
  // =========================================================================
  const outerGrass = new THREE.Mesh(
    new THREE.CircleGeometry(290, 64),
    new THREE.MeshStandardMaterial({ color: '#5fa67d', roughness: 0.9 })
  );
  outerGrass.rotation.x = -Math.PI / 2;
  outerGrass.position.y = -0.08;
  outerGrass.receiveShadow = true;
  townGroup.add(outerGrass);

  const townGround = new THREE.Mesh(new THREE.CircleGeometry(132, 64), mats.cobble);
  townGround.rotation.x = -Math.PI / 2;
  townGround.position.y = 0;
  townGround.receiveShadow = true;
  townGroup.add(townGround);

  // Grand Main Plaza inlaid stone compass square around (0, 0)
  const plazaSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24.4, 0.09, 48),
    new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 0.82 })
  );
  plazaSlab.position.y = 0.02;
  plazaSlab.receiveShadow = true;
  townGroup.add(plazaSlab);

  const plazaRing = new THREE.Mesh(
    new THREE.RingGeometry(16.5, 18.2, 48),
    new THREE.MeshStandardMaterial({ color: '#b89f82', roughness: 0.85, side: THREE.DoubleSide })
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.y = 0.075;
  townGroup.add(plazaRing);

  // =========================================================================
  // 2. PARKS, DUCK POND, GAZEBO, FOUNTAIN & CASTLE HILL PLATEAU
  // =========================================================================
  const parkGrassMat = new THREE.MeshStandardMaterial({ color: '#58aa78', roughness: 0.88 });
  for (const pk of layout.parks) {
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(pk.w, 0.14, pk.d), parkGrassMat);
    lawn.position.set(pk.x, 0.05, pk.z);
    lawn.receiveShadow = true;
    townGroup.add(lawn);

    if (pk.hasPond) {
      const pond = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 0.16, 28), mats.water);
      pond.position.set(pk.x + 4, 0.11, pk.z - 4);
      pond.scale.set(1.2, 1, 0.82);
      townGroup.add(pond);
    }
  }

  for (const lm of layout.landmarks) {
    if (lm.type === 'fountain') {
      const fg = new THREE.Group();
      fg.position.set(lm.x, lm.y, lm.z);
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.85, 0.95, 24), mats.gothic_stone);
      basin.position.y = 0.48;
      basin.castShadow = true;
      basin.receiveShadow = true;
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.25, 0.25, 24), mats.water);
      pool.position.y = 0.86;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 2.7, 14), mats.gothic_stone);
      ped.position.y = 1.65;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 0.7, 0.55, 18), mats.gothic_stone);
      bowl.position.y = 2.65;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 12), mats.brass);
      spire.position.y = 3.55;
      fg.add(basin, pool, ped, bowl, spire);
      townGroup.add(fg);
    } else if (lm.type === 'castle_plateau') {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(lm.w, lm.y, lm.d), mats.castle_stone);
      plat.position.set(lm.x, lm.y * 0.5, lm.z);
      plat.receiveShadow = true;
      plat.castShadow = true;
      townGroup.add(plat);
    } else if (lm.type === 'gazebo') {
      const gz = new THREE.Group();
      gz.position.set(lm.x, lm.y, lm.z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(lm.radius, lm.radius + 0.3, 0.35, 8), mats.gothic_stone);
      base.position.y = 0.18;
      gz.add(base);
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.3, 10), mats.plaster_cream);
        col.position.set(Math.sin(a) * (lm.radius - 0.45), 1.9, Math.cos(a) * (lm.radius - 0.45));
        col.castShadow = true;
        gz.add(col);
      }
      const dome = new THREE.Mesh(new THREE.ConeGeometry(lm.radius + 0.5, 2.2, 8), mats.slate_blue);
      dome.position.y = 4.6;
      dome.castShadow = true;
      gz.add(dome);
      townGroup.add(gz);
    }
  }

  // =========================================================================
  // 3. ALL 12 ENTERABLE MULTI-STORY BUILDINGS + STAIRS + SWINGING DOORS!
  // =========================================================================
  for (const b of layout.enterableBuildings) {
    const bg = new THREE.Group();

    // Wall segments
    for (const wb of b.wallBoxes) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(wb.w, wb.h, wb.d),
        mats[wb.style] || mats.plaster_cream
      );
      mesh.position.set(wb.x, wb.y, wb.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      bg.add(mesh);
    }

    // Floor slabs
    for (const fb of b.floorBoxes) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(fb.w, fb.h, fb.d),
        mats[fb.style] || mats.wood_floor
      );
      mesh.position.set(fb.x, fb.y, fb.z);
      mesh.receiveShadow = true;
      bg.add(mesh);
    }

    // Roof architecture & heroic landmark features
    const roofBaseY = b.baseY + b.totalWallH;
    if (b.roofType === 'church') {
      // Gothic pointed spire bell tower on the north end + luminous stained-glass rose window on south facade!
      const tower = new THREE.Mesh(new THREE.BoxGeometry(6.8, 9.5, 6.8), mats.gothic_stone);
      tower.position.set(b.cx, roofBaseY + 4.75, b.cz - b.d / 2 + 3.6);
      tower.castShadow = true;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(4.4, 12.5, 8), mats.slate_blue);
      spire.position.set(b.cx, roofBaseY + 15.6, b.cz - b.d / 2 + 3.6);
      spire.castShadow = true;
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.4, 0.28), mats.brass);
      crossV.position.set(b.cx, roofBaseY + 22.8, b.cz - b.d / 2 + 3.6);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 0.28), mats.brass);
      crossH.position.set(b.cx, roofBaseY + 23.2, b.cz - b.d / 2 + 3.6);

      // Luminous Gothic Rose Window facing the Main Plaza!
      const roseRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.28, 10, 24), mats.gothic_stone);
      roseRing.position.set(b.cx, b.baseY + 6.4, b.cz + b.d / 2 + 0.08);
      const roseGlass = new THREE.Mesh(
        new THREE.CircleGeometry(2.0, 24),
        new THREE.MeshStandardMaterial({
          color: '#fbbf24',
          emissive: '#f59e0b',
          emissiveIntensity: 0.75,
        })
      );
      roseGlass.position.set(b.cx, b.baseY + 6.4, b.cz + b.d / 2 + 0.06);
      bg.add(tower, spire, crossV, crossH, roseRing, roseGlass);
    } else if (b.roofType === 'castle') {
      // 4 Medieval corner turret watchtowers & golden pennants on the Mini-Castle!
      const corners = [
        [-b.w / 2, -b.d / 2],
        [b.w / 2, -b.d / 2],
        [-b.w / 2, b.d / 2],
        [b.w / 2, b.d / 2],
      ];
      for (const [ox, oz] of corners) {
        const tur = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, b.totalWallH + 3.4, 12), mats.castle_stone);
        tur.position.set(b.cx + ox, b.baseY + (b.totalWallH + 3.4) * 0.5, b.cz + oz);
        tur.castShadow = true;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(2.35, 4.4, 12), mats.slate_blue);
        cap.position.set(b.cx + ox, roofBaseY + 5.6, b.cz + oz);
        cap.castShadow = true;
        bg.add(tur, cap);
      }
    } else if (b.roofType === 'gable' && !b.hasRoofAccess) {
      const roof = buildGableRoof(b.w, b.d, Math.min(4.6, b.w * 0.36), mats[b.roofStyle] || mats.terracotta);
      roof.position.set(b.cx, roofBaseY, b.cz);
      bg.add(roof);
    }

    // Upper-story decorative glowing windows (skipping ground-level doorways!)
    if (b.stories >= 2) {
      addFacadeWindows(
        bg,
        b.cx,
        b.cz,
        b.w,
        b.d,
        b.baseY + b.floorH * 0.85,
        b.totalWallH - b.floorH * 0.85,
        mats,
        b.district === 'modern'
      );
    }

    townGroup.add(bg);
  }

  // Visual stepped staircases matching every ramp collider 1:1
  for (const r of layout.ramps) {
    const stairMat = r.id.includes('castle') ? mats.castle_stone : mats.wood_floor;
    townGroup.add(buildVisualStaircase(r, stairMat));
  }

  // Interactive hinged swinging 3D Doors!
  const doorPivots = new Map();
  for (const door of layout.doors) {
    const pivot = new THREE.Group();
    const isModern = door.buildingId.includes('modern');
    const doorMat = isModern ? mats.modern_door : mats.wood_door;

    // Position pivot cleanly at the left hinge jamb of the doorway!
    if (door.isNS) {
      pivot.position.set(door.x - door.w * 0.5, door.y, door.z);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(door.w - 0.08, door.h - 0.06, 0.14), doorMat);
      leaf.position.set(door.w * 0.5, door.h * 0.5, 0);
      leaf.castShadow = true;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.brass);
      knob.position.set(door.w - 0.25, 1.15, 0.12);
      const knobBack = knob.clone();
      knobBack.position.z = -0.12;
      pivot.add(leaf, knob, knobBack);
    } else {
      pivot.position.set(door.x, door.y, door.z - door.w * 0.5);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, door.h - 0.06, door.w - 0.08), doorMat);
      leaf.position.set(0, door.h * 0.5, door.w * 0.5);
      leaf.castShadow = true;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.brass);
      knob.position.set(0.12, 1.15, door.w - 0.25);
      const knobBack = knob.clone();
      knobBack.position.x = -0.12;
      pivot.add(leaf, knob, knobBack);
    }

    townGroup.add(pivot);
    doorPivots.set(door.id, { pivot, currentAngle: 0 });
  }

  // =========================================================================
  // 4. ALL 40 VARIED HANDCRAFTED EXTERIOR BUILDINGS ACROSS ALL 4 QUARTERS!
  // =========================================================================
  for (const eb of layout.exteriorBuildings) {
    const eg = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(eb.w, eb.h, eb.d),
      mats[eb.wallStyle] || mats.plaster_cream
    );
    body.position.set(eb.cx, eb.baseY + eb.h * 0.5, eb.cz);
    body.castShadow = true;
    body.receiveShadow = true;
    eg.add(body);

    if (eb.roofType === 'gable') {
      const roof = buildGableRoof(eb.w, eb.d, Math.min(4.2, eb.w * 0.35), mats[eb.roofStyle] || mats.terracotta);
      roof.position.set(eb.cx, eb.baseY + eb.h, eb.cz);
      eg.add(roof);
    } else {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(eb.w + 0.4, 0.55, eb.d + 0.4),
        mats[eb.roofStyle] || mats.modern_dark
      );
      cap.position.set(eb.cx, eb.baseY + eb.h + 0.27, eb.cz);
      eg.add(cap);
    }

    addFacadeWindows(eg, eb.cx, eb.cz, eb.w, eb.d, eb.baseY, eb.h, mats, eb.district === 'modern');
    townGroup.add(eg);
  }

  // =========================================================================
  // 5. STREET LANTERNS, TREES, MARKET STALLS, BENCHES & INDUSTRIAL CRATES
  // =========================================================================
  const lanternHalos = [];
  const haloMat = new THREE.MeshBasicMaterial({
    color: '#fde68a',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });

  for (const l of layout.lanterns) {
    const lg = new THREE.Group();
    lg.position.set(l.x, l.y, l.z);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, 4.4, 8),
      l.modern ? mats.modern_concrete : mats.iron
    );
    pole.position.y = 2.2;
    pole.castShadow = true;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mats.lanternGlow);
    bulb.position.y = 4.55;
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), haloMat);
    halo.position.y = 4.55;
    lg.add(pole, bulb, halo);
    lanternHalos.push(halo);
    townGroup.add(lg);
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4732', roughness: 0.85 });
  const oakMat = new THREE.MeshStandardMaterial({ color: '#3b8d63', roughness: 0.72 });
  const willowMat = new THREE.MeshStandardMaterial({ color: '#58a87b', roughness: 0.74 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: '#fda4af', roughness: 0.65 });
  const pineMat = new THREE.MeshStandardMaterial({ color: '#2b6a56', roughness: 0.76 });

  for (const tr of layout.trees) {
    const tg = new THREE.Group();
    tg.position.set(tr.x, tr.y, tr.z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 3.0, 8), trunkMat);
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    tg.add(trunk);

    if (tr.kind === 'pine') {
      for (let k = 0; k < 3; k += 1) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2 - k * 0.48, 3.2 - k * 0.4, 8), pineMat);
        cone.position.y = 3.2 + k * 1.85;
        cone.castShadow = true;
        tg.add(cone);
      }
    } else {
      const mat = tr.kind === 'blossom' ? blossomMat : tr.kind === 'willow' ? willowMat : oakMat;
      const puffs = [
        [0, 4.4, 0, 2.05],
        [-1.2, 3.8, 0.6, 1.4],
        [1.15, 3.9, -0.5, 1.35],
      ];
      for (const [px, py, pz, pr] of puffs) {
        const p = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), mat);
        p.position.set(px, py, pz);
        p.castShadow = true;
        tg.add(p);
      }
    }
    townGroup.add(tg);
  }

  const crateMat = new THREE.MeshStandardMaterial({ color: '#9c6e44', roughness: 0.84 });
  const awningMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.6 });
  for (const pr of layout.props) {
    if (pr.type === 'crates') {
      const cg = new THREE.Group();
      cg.position.set(pr.x, pr.y, pr.z);
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateMat);
      c1.position.set(-0.35, 0.65, 0.2);
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), crateMat);
      c2.position.set(0.55, 0.52, -0.35);
      c2.rotation.y = 0.4;
      c2.castShadow = true;
      cg.add(c1, c2);
      townGroup.add(cg);
    } else if (pr.type === 'stall') {
      const sg = new THREE.Group();
      sg.position.set(pr.x, pr.y, pr.z);
      sg.rotation.y = pr.rot || 0;
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 1.6), crateMat);
      table.position.y = 0.48;
      table.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 2.0), awningMat);
      canopy.position.y = 2.45;
      canopy.rotation.x = 0.14;
      canopy.castShadow = true;
      for (const sx of [-1.3, 1.3]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.45, 6), trunkMat);
        post.position.set(sx, 1.22, -0.75);
        sg.add(post);
      }
      sg.add(table, canopy);
      townGroup.add(sg);
    } else if (pr.type === 'bench') {
      const bg = new THREE.Group();
      bg.position.set(pr.x, pr.y, pr.z);
      bg.rotation.y = pr.rot || 0;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.6), crateMat);
      seat.position.y = 0.52;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 0.12), crateMat);
      back.position.set(0, 0.82, -0.26);
      bg.add(seat, back);
      townGroup.add(bg);
    }
  }

  // =========================================================================
  // 6. SUBTLE LUMINOUS PLAYABLE RADIUS BOUNDARY RING (CENTERED ON PLAZA!)
  // =========================================================================
  const boundaryGroup = new THREE.Group();
  scene.add(boundaryGroup);
  let boundaryRingMat = null;

  function setPlayRadiusVisual(radius) {
    while (boundaryGroup.children.length > 0) {
      boundaryGroup.remove(boundaryGroup.children[0]);
    }
    boundaryRingMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.55, radius + 0.55, 96), boundaryRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.16;
    boundaryGroup.add(ring);

    const wallRibbon = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 2.4, 72, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    wallRibbon.position.y = 1.2;
    boundaryGroup.add(wallRibbon);
  }
  setPlayRadiusVisual(initialRadius);

  function updateVisuals(dt, elapsed, nightFactor, doorStateMap) {
    // Warm up house windows & wrought-iron street lanterns dramatically at dusk/night!
    mats.windowGlow.emissiveIntensity = 0.12 + nightFactor * 1.35;
    mats.lanternGlow.emissiveIntensity = 0.25 + nightFactor * 2.2;
    haloMat.opacity = 0.06 + nightFactor * 0.28;

    // Smoothly swing open/closed all interactive 3D doors!
    for (const [doorId, entry] of doorPivots.entries()) {
      const targetAngle = doorStateMap.get(doorId) ? Math.PI * 0.52 : 0;
      entry.currentAngle += (targetAngle - entry.currentAngle) * Math.min(1, dt * 8.5);
      entry.pivot.rotation.y = entry.currentAngle;
    }

    if (boundaryRingMat) {
      boundaryRingMat.opacity = 0.32 + Math.sin(elapsed * 2.4) * 0.1;
    }
  }

  return {
    townGroup,
    doorPivots,
    setPlayRadiusVisual,
    updateVisuals,
  };
}
