/* ============================================================================
   3D CHESS — SCULPTED PALACE MARBLE & OBSIDIAN CHESS STATUES
   Wizard's-Chess inspired turned & carved statues with unmistakable
   height hierarchy and silhouettes from every camera angle (including top-down):
   - Pawn (~1.95): Armored sentinel with helmet visor & gleaming halberd
   - Rook (~2.35): Crenellated fortress tower with arched slits & siege ram
   - Knight (~2.50): Sculpted armored warhorse with flowing mane & chamfron
   - Bishop / Läufer (~2.68): Slim hooded cleric with unmistakable DEEP DIAGONAL
     SPLIT MITRE CLEFT + front gold cross + curved shepherd's crozier
   - Queen (~3.18): Tall regal sovereign with WIDE 8-POINTED SPIKED GOLD CORONET
     CROWN, pearl orbs, velvet crown cap & jeweled royal scepter
   - King (~3.60): Towering monarch with arched imperial crown, bold gilded cross
     & massive broad steel greatsword
   ============================================================================ */

import * as THREE from 'three';

function makePieceMaterials(color) {
  const isWhite = color === 'w';
  return {
    stone: new THREE.MeshStandardMaterial({
      color: isWhite ? '#f2ebde' : '#1b202b',
      roughness: isWhite ? 0.34 : 0.28,
      metalness: isWhite ? 0.08 : 0.26,
    }),
    stoneDark: new THREE.MeshStandardMaterial({
      color: isWhite ? '#cfc4b0' : '#0f131b',
      roughness: 0.48,
      metalness: 0.14,
    }),
    trim: new THREE.MeshStandardMaterial({
      color: isWhite ? '#dfb747' : '#c68a4b',
      roughness: 0.24,
      metalness: 0.84,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: isWhite ? '#e2e8f0' : '#94a3b8',
      roughness: 0.2,
      metalness: 0.9,
    }),
    jewel: new THREE.MeshStandardMaterial({
      color: isWhite ? '#e11d48' : '#38bdf8',
      emissive: isWhite ? '#9f1239' : '#0369a1',
      emissiveIntensity: 0.55,
      roughness: 0.14,
      metalness: 0.35,
    }),
    velvet: new THREE.MeshStandardMaterial({
      color: isWhite ? '#881337' : '#1e3a8a',
      roughness: 0.82,
      metalness: 0.06,
    }),
    baseColorHex: isWhite ? '#e8dfcf' : '#212734',
  };
}

function makeLathe(pts, segments = 26) {
  return new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    segments
  );
}

/**
 * Build an articulated 3D palace chess statue facing local +Z.
 */
export function buildChessPieceModel(type, color) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const weaponPivot = new THREE.Group();
  root.add(bodyPivot);

  const mats = makePieceMaterials(color);

  const addMesh = (parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = null) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    if (scale) m.scale.set(scale[0], scale[1], scale[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  if (type === 'p') {
    // PAWN — Armored stone sentinel holding a tall medieval halberd
    const bodyGeo = makeLathe([
      [0.01, 0],
      [0.64, 0],
      [0.66, 0.14],
      [0.58, 0.22],
      [0.48, 0.34],
      [0.36, 0.62],
      [0.27, 1.08],
      [0.38, 1.2],
      [0.24, 1.32],
      [0.31, 1.56],
      [0.26, 1.78],
      [0.01, 1.88],
    ]);
    addMesh(bodyPivot, bodyGeo, mats.stone);
    // Base gold ring, collar & helmet visor crest
    addMesh(bodyPivot, new THREE.TorusGeometry(0.6, 0.04, 8, 22), mats.trim, [0, 0.18, 0], [Math.PI / 2, 0, 0]);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.35, 0.045, 8, 20), mats.trim, [0, 1.2, 0], [Math.PI / 2, 0, 0]);
    addMesh(bodyPivot, new THREE.BoxGeometry(0.34, 0.09, 0.2), mats.trim, [0, 1.58, 0.21]);
    addMesh(bodyPivot, new THREE.BoxGeometry(0.08, 0.28, 0.36), mats.trim, [0, 1.82, -0.02]);

    // Articulated Halberd / Pike on right side
    weaponPivot.position.set(0.39, 0.96, 0.08);
    weaponPivot.userData.restZ = 0.08;
    addMesh(weaponPivot, new THREE.CylinderGeometry(0.032, 0.038, 2.05, 8), mats.trim, [0, 0.42, 0.08], [0.18, 0, 0]);
    addMesh(weaponPivot, new THREE.ConeGeometry(0.09, 0.42, 4), mats.steel, [0, 1.56, 0.28], [0.18, 0, 0]);
    addMesh(weaponPivot, new THREE.BoxGeometry(0.04, 0.34, 0.28), mats.steel, [0, 1.24, 0.35], [0.18, 0, 0]);
    addMesh(weaponPivot, new THREE.ConeGeometry(0.06, 0.22, 4), mats.steel, [0, 1.24, 0.04], [-Math.PI / 2, 0, 0]);
    bodyPivot.add(weaponPivot);
  } else if (type === 'r') {
    // ROOK — Heavy crenellated fortress tower with arched slits & siege ram
    const towerGeo = makeLathe([
      [0.01, 0],
      [0.74, 0],
      [0.76, 0.18],
      [0.64, 0.3],
      [0.54, 0.5],
      [0.47, 0.85],
      [0.44, 1.68],
      [0.58, 1.86],
      [0.58, 2.12],
      [0.43, 2.12],
      [0.43, 1.94],
      [0.01, 1.94],
    ]);
    addMesh(bodyPivot, towerGeo, mats.stone);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.68, 0.045, 8, 24), mats.trim, [0, 0.22, 0], [Math.PI / 2, 0, 0]);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.52, 0.055, 8, 24), mats.trim, [0, 1.8, 0], [Math.PI / 2, 0, 0]);

    // 6 thick carved battlement merlons
    for (let k = 0; k < 6; k += 1) {
      const a = (k * Math.PI * 2) / 6;
      addMesh(
        bodyPivot,
        new THREE.BoxGeometry(0.28, 0.32, 0.18),
        mats.stone,
        [Math.sin(a) * 0.49, 2.26, Math.cos(a) * 0.49],
        [0, a, 0]
      );
      addMesh(
        bodyPivot,
        new THREE.BoxGeometry(0.29, 0.05, 0.19),
        mats.trim,
        [Math.sin(a) * 0.49, 2.43, Math.cos(a) * 0.49],
        [0, a, 0]
      );
    }

    // Dark recessed arrow slits around tower shaft
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      addMesh(
        bodyPivot,
        new THREE.BoxGeometry(0.08, 0.42, 0.08),
        mats.stoneDark,
        [Math.sin(a) * 0.45, 1.24, Math.cos(a) * 0.45],
        [0, a, 0]
      );
    }

    // Heavy iron-bound front siege ram
    weaponPivot.position.set(0, 1.08, 0.44);
    weaponPivot.userData.restZ = 0.44;
    addMesh(weaponPivot, new THREE.CylinderGeometry(0.16, 0.2, 0.46, 8), mats.steel, [0, 0, 0.1], [Math.PI / 2, 0, 0]);
    addMesh(weaponPivot, new THREE.TorusGeometry(0.19, 0.04, 6, 14), mats.trim, [0, 0, 0.22]);
    bodyPivot.add(weaponPivot);
  } else if (type === 'n') {
    // KNIGHT — Sculpted rearing armored warhorse with flowing mane & steel chamfron
    const baseGeo = makeLathe([
      [0.01, 0],
      [0.72, 0],
      [0.74, 0.18],
      [0.6, 0.32],
      [0.48, 0.62],
      [0.01, 0.66],
    ]);
    addMesh(bodyPivot, baseGeo, mats.stone);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.64, 0.045, 8, 22), mats.trim, [0, 0.22, 0], [Math.PI / 2, 0, 0]);

    // Sculpted warhorse head & arched neck profile
    const horseShape = new THREE.Shape();
    horseShape.moveTo(-0.36, 0.56);
    horseShape.quadraticCurveTo(-0.5, 1.38, -0.24, 2.2);
    horseShape.lineTo(-0.08, 2.52); // tall alert ears
    horseShape.lineTo(0.08, 2.24);
    horseShape.quadraticCurveTo(0.46, 2.08, 0.62, 1.66); // proud arched snout
    horseShape.lineTo(0.46, 1.46);
    horseShape.quadraticCurveTo(0.22, 1.56, 0.14, 1.34); // jaw & throat
    horseShape.quadraticCurveTo(0.38, 1.0, 0.38, 0.56);
    horseShape.closePath();

    const horseGeo = new THREE.ExtrudeGeometry(horseShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.08,
      bevelSegments: 4,
    });
    horseGeo.translate(0, 0, -0.22);
    horseGeo.rotateY(-Math.PI / 2);
    addMesh(bodyPivot, horseGeo, mats.stone);

    // Carved gold mane ridge down back of neck
    for (let m = 0; m < 5; m += 1) {
      addMesh(
        bodyPivot,
        new THREE.BoxGeometry(0.14, 0.22, 0.2),
        mats.trim,
        [0, 1.02 + m * 0.26, -0.34 - Math.sin(m * 0.5) * 0.08],
        [0.25, 0, 0]
      );
    }

    // Armored barding breastplate & steel chamfron brow shield
    addMesh(bodyPivot, new THREE.BoxGeometry(0.56, 0.52, 0.22), mats.trim, [0, 1.02, 0.32], [0.24, 0, 0]);
    addMesh(bodyPivot, new THREE.BoxGeometry(0.36, 0.14, 0.48), mats.steel, [0, 1.84, 0.34], [0.48, 0, 0]);
    weaponPivot.position.set(0, 1.2, 0.28);
    weaponPivot.userData.restZ = 0.28;
    bodyPivot.add(weaponPivot);
  } else if (type === 'b') {
    // BISHOP (LÄUFER) — Slim hooded cleric with unmistakable DEEP DIAGONAL MITRE CLEFT!
    // Noticeably slimmer & shorter than the Queen, NO wide spiked crown — pure pointed split mitre!
    const lowerGeo = makeLathe([
      [0.01, 0],
      [0.66, 0],
      [0.68, 0.16],
      [0.54, 0.3],
      [0.42, 0.58],
      [0.31, 1.48],
      [0.4, 1.62],
      [0.24, 1.76],
      [0.01, 1.82],
    ]);
    addMesh(bodyPivot, lowerGeo, mats.stone);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.59, 0.04, 8, 22), mats.trim, [0, 0.2, 0], [Math.PI / 2, 0, 0]);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.36, 0.045, 8, 20), mats.trim, [0, 1.62, 0], [Math.PI / 2, 0, 0]);

    // Iconic SPLIT POINTED MITRE HEAD (two sculpted lobes with a bold diagonal dark/gold cleft!)
    const mitreGroup = new THREE.Group();
    mitreGroup.position.set(0, 1.76, 0);
    // Back/left taller lobe
    const lobeBack = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.88, 16), mats.stone);
    lobeBack.scale.set(0.95, 1, 0.72);
    lobeBack.position.set(0, 0.42, -0.09);
    lobeBack.rotation.x = -0.14;
    lobeBack.castShadow = true;
    // Front shorter lobe (creating a clear V-shaped diagonal bishop mitre split!)
    const lobeFront = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 16), mats.stone);
    lobeFront.scale.set(0.92, 1, 0.68);
    lobeFront.position.set(0, 0.34, 0.13);
    lobeFront.rotation.x = 0.2;
    lobeFront.castShadow = true;
    // Deep dark shadow slash wedge between the lobes so the mitre notch reads even from Top-Down!
    const cleftSlash = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.09), mats.stoneDark);
    cleftSlash.position.set(0, 0.48, 0.04);
    cleftSlash.rotation.z = 0.55;
    // Gold mitre headband & small liturgical cross on front brow
    const browBand = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.036, 8, 18), mats.trim);
    browBand.rotation.x = Math.PI / 2;
    browBand.position.y = 0.14;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.05), mats.trim);
    crossV.position.set(0, 0.36, 0.28);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.05), mats.trim);
    crossH.position.set(0, 0.4, 0.28);
    // Small miter tip finial
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), mats.trim);
    finial.position.set(0, 0.9, -0.08);
    mitreGroup.add(lobeBack, lobeFront, cleftSlash, browBand, crossV, crossH, finial);
    bodyPivot.add(mitreGroup);

    // Articulated Hooked Shepherd's Crozier Staff on right side
    weaponPivot.position.set(0.4, 1.15, 0.08);
    weaponPivot.userData.restZ = 0.08;
    addMesh(weaponPivot, new THREE.CylinderGeometry(0.034, 0.038, 2.2, 8), mats.trim, [0, 0.42, 0.05], [0.14, 0, 0]);
    addMesh(weaponPivot, new THREE.TorusGeometry(0.2, 0.042, 8, 18, Math.PI * 1.55), mats.trim, [0, 1.62, 0.2], [0, Math.PI / 2, 0.3]);
    bodyPivot.add(weaponPivot);
  } else if (type === 'q') {
    // QUEEN — Tall, broader regal sovereign with WIDE 8-POINTED SPIKED GOLD CORONET CROWN
    // & glowing jewel-tipped royal scepter (instantly distinguishable from Bishop!)
    const gownGeo = makeLathe([
      [0.01, 0],
      [0.78, 0],
      [0.8, 0.2],
      [0.64, 0.36],
      [0.5, 0.72],
      [0.36, 1.58],
      [0.48, 1.88],
      [0.32, 2.1],
      [0.52, 2.52],
      [0.44, 2.66],
      [0.01, 2.66],
    ]);
    addMesh(bodyPivot, gownGeo, mats.stone);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.71, 0.05, 8, 24), mats.trim, [0, 0.24, 0], [Math.PI / 2, 0, 0]);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.45, 0.055, 8, 22), mats.trim, [0, 1.88, 0], [Math.PI / 2, 0, 0]);

    // WIDE ORNATE 8-POINTED GOLD CORONET CROWN + VELVET CAP + PEARL TIPS + CENTRAL DIADEM ORB!
    addMesh(bodyPivot, new THREE.TorusGeometry(0.46, 0.065, 10, 24), mats.trim, [0, 2.58, 0], [Math.PI / 2, 0, 0]);
    addMesh(bodyPivot, new THREE.SphereGeometry(0.36, 16, 12), mats.velvet, [0, 2.68, 0], [0, 0, 0], [1, 0.75, 1]);

    for (let k = 0; k < 8; k += 1) {
      const a = (k * Math.PI * 2) / 8;
      const sx = Math.sin(a) * 0.45;
      const sz = Math.cos(a) * 0.45;
      // Flared outward-angled crown spire
      addMesh(bodyPivot, new THREE.ConeGeometry(0.09, 0.44, 5), mats.trim, [sx, 2.84, sz], [Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22]);
      // Gleaming pearl tip on every spike (reads as a vivid star-crown even from top-down!)
      addMesh(bodyPivot, new THREE.SphereGeometry(0.068, 10, 10), mats.trim, [sx * 1.12, 3.07, sz * 1.12]);
    }
    // Central glowing crown jewel orb atop velvet cap
    addMesh(bodyPivot, new THREE.SphereGeometry(0.16, 14, 14), mats.jewel, [0, 3.06, 0]);

    // Articulated Jeweled Royal Scepter
    weaponPivot.position.set(0.48, 1.38, 0.1);
    weaponPivot.userData.restZ = 0.1;
    addMesh(weaponPivot, new THREE.CylinderGeometry(0.04, 0.045, 2.15, 8), mats.trim, [0, 0.46, 0.06], [0.15, 0, 0]);
    addMesh(weaponPivot, new THREE.TorusGeometry(0.14, 0.035, 8, 14), mats.trim, [0, 1.48, 0.21], [Math.PI / 2, 0, 0]);
    addMesh(weaponPivot, new THREE.OctahedronGeometry(0.2, 0), mats.jewel, [0, 1.66, 0.24]);
    bodyPivot.add(weaponPivot);
  } else {
    // KING — Tallest, broadest sovereign with arched imperial crown, bold gilded cross & broad greatsword
    const kingGeo = makeLathe([
      [0.01, 0],
      [0.82, 0],
      [0.84, 0.22],
      [0.68, 0.4],
      [0.54, 0.84],
      [0.4, 1.88],
      [0.54, 2.12],
      [0.36, 2.34],
      [0.54, 2.82],
      [0.4, 3.0],
      [0.01, 3.06],
    ]);
    addMesh(bodyPivot, kingGeo, mats.stone);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.75, 0.055, 8, 24), mats.trim, [0, 0.26, 0], [Math.PI / 2, 0, 0]);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.5, 0.06, 8, 22), mats.trim, [0, 2.12, 0], [Math.PI / 2, 0, 0]);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.49, 0.065, 10, 24), mats.trim, [0, 2.86, 0], [Math.PI / 2, 0, 0]);

    // Imperial velvet dome + two intersecting golden crown arches + bold sovereign cross
    addMesh(bodyPivot, new THREE.SphereGeometry(0.36, 16, 12), mats.velvet, [0, 2.94, 0], [0, 0, 0], [1, 0.72, 1]);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.42, 0.045, 8, 18, Math.PI), mats.trim, [0, 2.86, 0]);
    addMesh(bodyPivot, new THREE.TorusGeometry(0.42, 0.045, 8, 18, Math.PI), mats.trim, [0, 2.86, 0], [0, Math.PI / 2, 0]);
    addMesh(bodyPivot, new THREE.SphereGeometry(0.13, 12, 12), mats.trim, [0, 3.3, 0]);
    addMesh(bodyPivot, new THREE.BoxGeometry(0.12, 0.56, 0.12), mats.trim, [0, 3.52, 0]);
    addMesh(bodyPivot, new THREE.BoxGeometry(0.42, 0.12, 0.12), mats.trim, [0, 3.6, 0]);

    // Massive Articulated Broad Greatsword
    weaponPivot.position.set(0.54, 1.48, 0.12);
    weaponPivot.userData.restZ = 0.12;
    addMesh(weaponPivot, new THREE.CylinderGeometry(0.042, 0.042, 0.48, 8), mats.trim, [0, 0, 0]);
    addMesh(weaponPivot, new THREE.SphereGeometry(0.09, 10, 10), mats.trim, [0, -0.26, 0]);
    addMesh(weaponPivot, new THREE.BoxGeometry(0.5, 0.085, 0.1), mats.trim, [0, 0.25, 0]);
    addMesh(weaponPivot, new THREE.BoxGeometry(0.15, 1.82, 0.055), mats.steel, [0, 1.18, 0]);
    addMesh(weaponPivot, new THREE.ConeGeometry(0.1, 0.28, 4), mats.steel, [0, 2.22, 0], [0, Math.PI / 4, 0]);
    bodyPivot.add(weaponPivot);
  }

  root.userData = {
    type,
    color,
    bodyPivot,
    weaponPivot,
    baseColorHex: mats.baseColorHex,
  };
  return root;
}
