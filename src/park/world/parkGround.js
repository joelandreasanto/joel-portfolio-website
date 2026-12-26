/* ============================================================================
   ZEN 3D PARK — GROUNDS, PATHS, KOI PONDS, KARESANSUI & STONE LANTERNS
   - Preserves classic layout: central stone plaza, 5 radial avenues,
     grand circular ring promenade, paved building forecourts, south garden path
   - Serene Japanese/Chinese accents: animated Koi & Lotus ponds, raked
     Karesansui Zen rock gardens, carved Tōrō stone lanterns & cedar benches
   ============================================================================ */

import * as THREE from 'three';
import {
  PLAZA_RADIUS,
  RING_INNER,
  RING_OUTER,
  AVENUE_HALF_WIDTH,
  PARK_BUILDINGS,
  PARK_MONUMENT,
  KOI_PONDS,
  ZEN_SAND_GARDENS,
  distPointToSegment2D,
  worldToBuildingLocal,
} from '../parkConfig.js';

/**
 * Handcrafted Japanese Stone Lantern (Kasuga Tōrō) with warm glowing firebox.
 */
function buildStoneLantern(mat, scale = 1.0) {
  const g = new THREE.Group();

  // Hexagonal base plinth (kiso)
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.24, 6), mat.carvedGranite);
  base1.position.y = 0.12;
  base1.castShadow = true;
  base1.receiveShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.16, 6), mat.carvedGranite);
  base2.position.y = 0.32;
  g.add(base2);

  // Sculpted cylindrical shaft (sao)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 1.38, 10), mat.carvedGranite);
  shaft.position.y = 1.08;
  shaft.castShadow = true;
  g.add(shaft);

  // Middle lotus platform (chūdai)
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.22, 0.22, 6), mat.carvedGranite);
  platform.position.y = 1.88;
  platform.castShadow = true;
  g.add(platform);

  // Firebox (hibukuro) — glowing warm amber paper/candle core + 6 stone corner ribs
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.44, 6), mat.lanternGlow);
  core.position.y = 2.21;
  g.add(core);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), mat.carvedGranite);
    rib.position.set(Math.cos(a) * 0.27, 2.21, Math.sin(a) * 0.27);
    g.add(rib);
  }

  // Sweeping hexagonal pagoda roof (kasa)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.36, 6), mat.carvedGranite);
  roof.position.y = 2.6;
  roof.castShadow = true;
  g.add(roof);

  // Lotus jewel finial (hōju)
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat.carvedGranite);
  finial.scale.set(1, 1.35, 1);
  finial.position.y = 2.84;
  g.add(finial);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Simple elegant Zen cedar & granite park bench.
 */
function buildZenBench(mat) {
  const g = new THREE.Group();
  [-1.05, 1.05].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.62), mat.carvedGranite);
    leg.position.set(lx, 0.23, 0);
    leg.castShadow = true;
    g.add(leg);
  });
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.07, 0.17), mat.cedarWood);
    slat.position.set(0, 0.49, -0.2 + i * 0.2);
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
  }
  return g;
}

/**
 * Animated Koi Fish mesh (graceful tapered body + wagging tail).
 */
function buildKoiFish(colorHex) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.35 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), bodyMat);
  body.scale.set(0.85, 0.65, 2.35);
  g.add(body);

  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 5), whiteMat);
  spot.scale.set(0.8, 0.68, 1.2);
  spot.position.set(0, 0.02, 0.06);
  g.add(spot);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.scale.set(0.45, 1, 1);
  tail.position.z = -0.34;
  g.add(tail);

  return { group: g, tail };
}

export function createParkGrounds(scene, mat) {
  // 1. Expansive Sunlit Meadow Ground (flat inside r <= 108m, gentle rolling hills outside)
  const groundGeo = new THREE.PlaneGeometry(540, 540, 96, 96);
  groundGeo.rotateX(-Math.PI / 2);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 108) {
      const t = Math.min(1, (r - 108) / 145);
      const ang = Math.atan2(z, x);
      const undulation =
        Math.sin(ang * 4 + r * 0.03) * 3.8 +
        Math.cos(ang * 7 - r * 0.025) * 2.4 +
        5.5;
      gPos.setY(i, t * t * undulation);
    }
  }
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, mat.grass);
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Central Circular Stone Plaza + Concentric Inlaid Border Ring
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(PLAZA_RADIUS, PLAZA_RADIUS + 0.45, 0.14, 64),
    mat.plazaStone
  );
  plaza.position.y = 0.07;
  plaza.receiveShadow = true;
  scene.add(plaza);

  const plazaRim = new THREE.Mesh(
    new THREE.RingGeometry(PLAZA_RADIUS - 0.55, PLAZA_RADIUS + 0.1, 64),
    mat.curbStone
  );
  plazaRim.rotation.x = -Math.PI / 2;
  plazaRim.position.y = 0.15;
  plazaRim.receiveShadow = true;
  scene.add(plazaRim);

  const innerAccentRing = new THREE.Mesh(
    new THREE.RingGeometry(10.6, 11.15, 64),
    mat.curbStone
  );
  innerAccentRing.rotation.x = -Math.PI / 2;
  innerAccentRing.position.y = 0.15;
  scene.add(innerAccentRing);

  // 4 Zen Cedar Benches tucked neatly on the plaza rim (strictly between radial avenues!)
  // Radial avenues are at 0°, 72°, 144°, -144°, -72° and south path is at 180°.
  // Clean gaps: 36°, 108°, -108°, -36°
  [36, 108, -108, -36].forEach((deg) => {
    const rad = (deg * Math.PI) / 180;
    const bench = buildZenBench(mat);
    const br = PLAZA_RADIUS - 2.2;
    bench.position.set(Math.sin(rad) * br, 0.14, -Math.cos(rad) * br);
    bench.lookAt(0, 0.14, 0);
    scene.add(bench);
  });

  // 3. Grand Outer Circular Ring Promenade linking all 5 buildings
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(RING_INNER, RING_OUTER, 108),
    mat.avenueStone
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.06;
  outerRing.receiveShadow = true;
  scene.add(outerRing);

  // Clean light-granite inner & outer curb rings along the promenade
  [
    [RING_INNER - 0.25, RING_INNER + 0.12],
    [RING_OUTER - 0.12, RING_OUTER + 0.25],
  ].forEach(([rIn, rOut]) => {
    const curb = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 108), mat.curbStone);
    curb.rotation.x = -Math.PI / 2;
    curb.position.y = 0.09;
    curb.receiveShadow = true;
    scene.add(curb);
  });

  // 4. Five Radial Flagstone Avenues + Curbs + Paved Entrance Forecourts
  PARK_BUILDINGS.forEach((b) => {
    const distToCenter = Math.hypot(b.x, b.z);
    const ux = b.x / distToCenter;
    const uz = b.z / distToCenter;
    const angle = Math.atan2(b.x, b.z);

    // Avenue segment from central plaza edge to the building's forecourt
    const startR = PLAZA_RADIUS - 0.4;
    const endR = distToCenter - b.halfD - 1.5;
    const len = endR - startR;
    const midR = (startR + endR) * 0.5;

    const road = new THREE.Mesh(
      new THREE.BoxGeometry(AVENUE_HALF_WIDTH * 2, 0.1, len),
      mat.avenueStone
    );
    road.position.set(ux * midR, 0.05, uz * midR);
    road.rotation.y = angle;
    road.receiveShadow = true;
    scene.add(road);

    // Curbs along the radial avenue (paused where the ring road crosses!)
    const seg1Len = RING_INNER - startR - 0.15;
    const seg1Mid = startR + seg1Len * 0.5;
    [-AVENUE_HALF_WIDTH - 0.12, AVENUE_HALF_WIDTH + 0.12].forEach((offset) => {
      const perpX = Math.cos(angle) * offset;
      const perpZ = -Math.sin(angle) * offset;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, seg1Len), mat.curbStone);
      curb.position.set(ux * seg1Mid + perpX, 0.075, uz * seg1Mid + perpZ);
      curb.rotation.y = angle;
      curb.receiveShadow = true;
      scene.add(curb);
    });

    // Dedicated Paved Forecourt Plaza directly in front of each building
    const fcW = Math.max(14, b.halfW * 1.45);
    const fcD = b.forecourtDepth + 3.0;
    const fcGroup = new THREE.Group();
    fcGroup.position.set(b.x, 0, b.z);
    fcGroup.rotation.y = b.facingYaw;

    const fcMesh = new THREE.Mesh(new THREE.BoxGeometry(fcW, 0.12, fcD), mat.plazaStone);
    fcMesh.position.set(0, 0.06, b.halfD + fcD * 0.5 - 1.8);
    fcMesh.receiveShadow = true;
    fcGroup.add(fcMesh);

    // Subtle light granite border along front & sides of the forecourt
    const borderFront = new THREE.Mesh(new THREE.BoxGeometry(fcW + 0.4, 0.15, 0.32), mat.curbStone);
    borderFront.position.set(0, 0.075, b.halfD + fcD - 1.8);
    fcGroup.add(borderFront);
    scene.add(fcGroup);
  });

  // 5. South Zen Garden Path to the About Me Monument + Natural Stepping Stones to South Ring Road
  const southStart = PLAZA_RADIUS - 0.3;
  const southEnd = PARK_MONUMENT.z - PARK_MONUMENT.gardenRadius + 0.6;
  const southLen = southEnd - southStart;
  const southPath = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.09, southLen), mat.plazaStone);
  southPath.position.set(0, 0.045, southStart + southLen * 0.5);
  southPath.receiveShadow = true;
  scene.add(southPath);

  [-1.82, 1.82].forEach((cx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, southLen), mat.curbStone);
    curb.position.set(cx, 0.07, southStart + southLen * 0.5);
    scene.add(curb);
  });

  // Natural flat granite stepping stones continuing from behind the Monument to the South Ring Road
  for (let sz = PARK_MONUMENT.z + PARK_MONUMENT.gardenRadius + 0.8; sz < RING_INNER - 0.4; sz += 1.95) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 0.1, 10), mat.carvedGranite);
    step.scale.set(1.25, 1, 0.88);
    step.position.set(((Math.round(sz) % 2) - 0.5) * 0.36, 0.05, sz);
    step.receiveShadow = true;
    scene.add(step);
  }

  // 6. Serene Japanese Koi & Lotus Ponds (NW & NE grassy quadrants)
  const koiAnimList = [];
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x3b7a47, roughness: 0.65 });
  const lotusPink = new THREE.MeshStandardMaterial({ color: 0xf7b2c4, roughness: 0.45 });
  const lotusWhite = new THREE.MeshStandardMaterial({ color: 0xfff7f2, roughness: 0.42 });

  KOI_PONDS.forEach((pond, pIdx) => {
    const pg = new THREE.Group();
    pg.position.set(pond.x, 0, pond.z);
    pg.rotation.y = pond.rot;

    // Dark recessed pond bed
    const bed = new THREE.Mesh(
      new THREE.CircleGeometry(1, 36),
      new THREE.MeshStandardMaterial({ color: 0x1d3a3c, roughness: 0.95 })
    );
    bed.rotation.x = -Math.PI / 2;
    bed.scale.set(pond.rx, pond.rz, 1);
    bed.position.y = 0.02;
    pg.add(bed);

    // Translucent turquoise-jade pond water
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 36), mat.pondWater);
    water.rotation.x = -Math.PI / 2;
    water.scale.set(pond.rx - 0.18, pond.rz - 0.18, 1);
    water.position.y = 0.09;
    water.receiveShadow = true;
    pg.add(water);

    // Smooth river boulders ringing the shoreline
    const stoneCount = 34;
    for (let i = 0; i < stoneCount; i++) {
      const a = (i / stoneCount) * Math.PI * 2;
      const sx = Math.cos(a) * (pond.rx + 0.05);
      const sz = Math.sin(a) * (pond.rz + 0.05);
      const rad = 0.55 + ((i * 19 + pIdx * 7) % 5) * 0.18;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rad, 1),
        i % 3 === 0 ? mat.mossStone : mat.carvedGranite
      );
      rock.scale.set(1.25, 0.52 + (i % 3) * 0.14, 1.0);
      rock.position.set(sx, rad * 0.24, sz);
      rock.rotation.y = a;
      rock.castShadow = true;
      rock.receiveShadow = true;
      pg.add(rock);
    }

    // Small cedar viewing deck / timber edge on the side facing the plaza
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 2.2), mat.cedarWood);
    deck.position.set(0, 0.16, pond.rz + 0.2);
    deck.castShadow = true;
    deck.receiveShadow = true;
    pg.add(deck);

    // Floating lily pads & lotus blossoms
    for (let l = 0; l < 11; l++) {
      const a = (l / 11) * Math.PI * 2 + pIdx * 0.7;
      const fr = 0.35 + ((l * 13) % 5) * 0.11;
      const lx = Math.cos(a) * pond.rx * fr;
      const lz = Math.sin(a) * pond.rz * fr;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42 + (l % 3) * 0.12, 0.42, 0.03, 14, 1, false, 0.2, Math.PI * 1.85), lilyMat);
      pad.position.set(lx, 0.11, lz);
      pad.rotation.y = a;
      pg.add(pad);

      if (l % 3 === 0) {
        const flower = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 7), l % 6 === 0 ? lotusPink : lotusWhite);
        flower.rotation.x = Math.PI;
        flower.position.set(lx, 0.22, lz);
        pg.add(flower);
      }
    }

    // Animated swimming Koi fish
    const koiColors = [0xf26430, 0xf59e0b, 0xfff5eb, 0xe84a27, 0xfbbf24];
    for (let k = 0; k < 5; k++) {
      const koi = buildKoiFish(koiColors[k]);
      pg.add(koi.group);
      koiAnimList.push({
        group: koi.group,
        tail: koi.tail,
        rx: pond.rx * (0.28 + k * 0.095),
        rz: pond.rz * (0.26 + k * 0.095),
        phase: k * 1.25 + pIdx * 2.1,
        speed: 0.22 + (k % 3) * 0.06,
        dir: k % 2 === 0 ? 1 : -1,
      });
    }

    // Stone lantern watching over the pond edge
    const pondLantern = buildStoneLantern(mat, 0.92);
    pondLantern.position.set(pond.rx * 0.78, 0, -pond.rz * 0.72);
    pg.add(pondLantern);

    scene.add(pg);
  });

  // 7. Raked Karesansui Zen Dry-Stone Gardens (E & W grassy quadrants)
  ZEN_SAND_GARDENS.forEach((sg, idx) => {
    const g = new THREE.Group();
    g.position.set(sg.x, 0, sg.z);
    g.rotation.y = sg.rot;

    // Low dark timber border frame
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 36), mat.darkTimber);
    frame.scale.set(sg.rx + 0.32, 1, sg.rz + 0.32);
    frame.position.y = 0.09;
    frame.receiveShadow = true;
    g.add(frame);

    // Raked gravel interior
    const gravel = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.2, 36), mat.zenGravel);
    gravel.scale.set(sg.rx, 1, sg.rz);
    gravel.position.y = 0.1;
    gravel.receiveShadow = true;
    g.add(gravel);

    // Classic Zen triad of mossy boulders (Sanzon-seki)
    const rocks = [
      { x: -1.8, z: -0.6, r: 1.25, sy: 1.35 },
      { x: 0.3, z: 0.5, r: 0.85, sy: 0.82 },
      { x: 2.3, z: -0.8, r: 1.0, sy: 0.96 },
    ];
    rocks.forEach((rk, rIdx) => {
      const boulder = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rk.r, 1),
        rIdx === 0 ? mat.mossStone : mat.carvedGranite
      );
      boulder.scale.set(1.15, rk.sy, 0.92);
      boulder.position.set(rk.x * (idx === 0 ? 1 : -1), rk.r * rk.sy * 0.42, rk.z);
      boulder.rotation.y = rIdx * 1.1;
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      g.add(boulder);
    });

    scene.add(g);
  });

  // 8. Carved Japanese Stone Lanterns (Tōrō) lining the Grand Circular Ring Promenade
  // Strictly clear of every radial avenue, south stepping path, and building forecourt!
  const lanternCount = 32;
  for (let i = 0; i < lanternCount; i++) {
    const a = (i / lanternCount) * Math.PI * 2;
    const rad = i % 2 === 0 ? RING_INNER - 1.55 : RING_OUTER + 1.55;
    const lx = Math.sin(a) * rad;
    const lz = -Math.cos(a) * rad;

    const nearAvenue = PARK_BUILDINGS.some(
      (b) => distPointToSegment2D(lx, lz, 0, 0, b.x, b.z) < AVENUE_HALF_WIDTH + 2.4
    );
    const nearForecourt = PARK_BUILDINGS.some((b) => {
      const { lx: blx, lz: blz } = worldToBuildingLocal(lx, lz, b);
      return (
        Math.abs(blx) < b.halfW * 0.85 + 2.2 &&
        blz > b.halfD - 2 &&
        blz < b.halfD + b.forecourtDepth + 3.2
      );
    });
    const nearSouthPath = Math.abs(lx) < 3.4 && lz > 35;

    if (!nearAvenue && !nearForecourt && !nearSouthPath) {
      const lantern = buildStoneLantern(mat, 1.02);
      lantern.position.set(lx, 0, lz);
      lantern.rotation.y = a;
      scene.add(lantern);
    }
  }

  // Pair of lanterns framing the South Zen Garden Path entrance & Monument
  [-2.6, 2.6].forEach((sx) => {
    [19.5, 26.5].forEach((sz) => {
      const l = buildStoneLantern(mat, 0.9);
      l.position.set(sx, 0, sz);
      scene.add(l);
    });
  });

  return {
    ground,
    update(tSec) {
      for (const koi of koiAnimList) {
        const theta = koi.phase + tSec * koi.speed * koi.dir;
        const x = Math.cos(theta) * koi.rx;
        const z = Math.sin(theta) * koi.rz;
        const dx = -Math.sin(theta) * koi.rx * koi.dir;
        const dz = Math.cos(theta) * koi.rz * koi.dir;
        koi.group.position.set(x, 0.085, z);
        koi.group.rotation.y = Math.atan2(dx, dz);
        koi.tail.rotation.y = Math.sin(tSec * 7.5 + koi.phase) * 0.34;
      }
    },
  };
}
