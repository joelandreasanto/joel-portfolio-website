/* ============================================================================
   FORMULA FRENZY — 8 SCULPTED REALISTIC-SILHOUETTE 3D RACE CARS
   Built with smooth spline-curved side profiles, sculpted fender bulges,
   flared arches, deep-dish spoked rims, glass canopies, splitters, exhausts
   and signature details (F40 quad taillights & visible V8, 911 cannon
   headlamp fenders, 917K twin fins, Zonda quad exhausts, Countach V-wing).
   Local coordinates: +Z forward, +Y up, scaled ~1.18x for commanding presence.
   ============================================================================ */

import * as THREE from 'three';

function addDetailedWheels(group, { frontZ, rearZ, trackHalfW, frontR, rearR, frontW, rearW }) {
  const rubber = new THREE.MeshStandardMaterial({ color: '#11141c', roughness: 0.88 });
  const rim = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.88, roughness: 0.18 });
  const brake = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.75, roughness: 0.35 });
  const caliper = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 });

  const specs = [
    [-trackHalfW, frontR, frontZ, frontR, frontW, -1],
    [trackHalfW, frontR, frontZ, frontR, frontW, 1],
    [-trackHalfW, rearR, rearZ, rearR, rearW, -1],
    [trackHalfW, rearR, rearZ, rearR, rearW, 1],
  ];

  for (const [x, y, z, r, w, side] of specs) {
    const wheel = new THREE.Group();
    wheel.position.set(x, y, z);

    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 22), rubber);
    tyre.rotation.z = Math.PI / 2;
    tyre.castShadow = true;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.64, w + 0.02, 16), rim);
    barrel.rotation.z = Math.PI / 2;

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, w + 0.04, 14), brake);
    disc.rotation.z = Math.PI / 2;

    // 5-spoke star face on outer wheel side
    for (let k = 0; k < 5; k += 1) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, r * 1.15, 0.07), rim);
      spoke.position.x = side * (w * 0.48);
      spoke.rotation.x = (k * Math.PI) / 5;
      wheel.add(spoke);
    }

    const cal = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, r * 0.36, r * 0.28), caliper);
    cal.position.set(0, r * 0.25, -r * 0.25);

    wheel.add(tyre, barrel, disc, cal);
    group.add(wheel);
  }
}

/**
 * Extrude a smooth spline-curved side profile along X, centered at X = 0.
 * `points` are [zForward, yUp] pairs; `smooth` uses splineThru for organic curves.
 */
function extrudeCurvedProfile(points, width, material, { bevel = 0.14, smooth = true } = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  if (smooth && points.length > 3) {
    const vecs = points.slice(1).map(([z, y]) => new THREE.Vector2(z, y));
    shape.splineThru(vecs);
  } else {
    for (let i = 1; i < points.length; i += 1) {
      shape.lineTo(points[i][0], points[i][1]);
    }
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.88,
    bevelSegments: 4,
  });
  geom.translate(0, 0, -width * 0.5);
  geom.rotateY(-Math.PI / 2);

  const mesh = new THREE.Mesh(geom, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildCarModel(carId, colorHex) {
  const root = new THREE.Group();
  const group = new THREE.Group();
  // Commanding ~1.18x scale so cars look genuinely detailed on the wide GP tarmac
  group.scale.setScalar(1.18);
  root.add(group);

  const paint = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.22,
    metalness: 0.38,
  });
  const carbon = new THREE.MeshStandardMaterial({
    color: '#141923',
    roughness: 0.42,
    metalness: 0.45,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.15,
    metalness: 0.92,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.08,
    metalness: 0.88,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fefce8',
    emissive: '#fef08a',
    emissiveIntensity: 0.4,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.65,
  });

  if (carId === 'modern-formula') {
    // Sleek sculpted needle nose + airbox + shark fin
    const mono = extrudeCurvedProfile(
      [
        [-2.15, 0.22],
        [2.35, 0.2],
        [2.25, 0.34],
        [1.1, 0.56],
        [0.15, 0.64],
        [-0.35, 1.06],
        [-1.35, 0.96],
        [-2.08, 0.52],
      ],
      0.56,
      paint,
      { bevel: 0.1, smooth: true }
    );
    group.add(mono);

    // Carbon floor + bargeboards + rear diffuser
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 3.1), carbon);
    floor.position.set(0, 0.18, -0.25);
    group.add(floor);

    // Sculpted curved hourglass sidepods with dark cooling inlets
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.35, 6, 12), paint);
      pod.rotation.x = Math.PI / 2;
      pod.scale.set(1.05, 1, 0.85);
      pod.position.set(side * 0.62, 0.44, -0.35);
      pod.castShadow = true;
      const inlet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.12), carbon);
      inlet.position.set(side * 0.62, 0.46, 0.42);
      group.add(pod, inlet);
    }

    // Multi-plane Front Wing + Endplates
    const fWingMain = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.08, 0.52), paint);
    fWingMain.position.set(0, 0.21, 2.08);
    const fWingFlap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.26), carbon);
    fWingFlap.position.set(0, 0.29, 1.92);
    fWingFlap.rotation.x = 0.22;
    for (const sx of [-1.08, 1.08]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.58), paint);
      ep.position.set(sx, 0.28, 2.04);
      group.add(ep);
    }
    group.add(fWingMain, fWingFlap);

    // Tall Rear Wing with DRS slot + central pylon
    const rMain = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.09, 0.36), carbon);
    rMain.position.set(0, 1.02, -1.96);
    const rDrs = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.22), paint);
    rDrs.position.set(0, 1.18, -2.06);
    rDrs.rotation.x = 0.24;
    for (const sx of [-0.78, 0.78]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.48), paint);
      ep.position.set(sx, 0.86, -1.98);
      group.add(ep);
    }
    group.add(rMain, rDrs);

    // Halo + Glossy Driver Helmet + Rain Tail Light
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 16, Math.PI), carbon);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.84, 0.1);
    const haloPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 6), carbon);
    haloPillar.position.set(0, 0.72, 0.42);
    haloPillar.rotation.x = -0.35;
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.15, metalness: 0.2 })
    );
    helmet.position.set(0, 0.78, -0.08);
    const rainLamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.08), tailMat);
    rainLamp.position.set(0, 0.44, -2.22);
    group.add(halo, haloPillar, helmet, rainLamp);

    addDetailedWheels(group, { frontZ: 1.4, rearZ: -1.36, trackHalfW: 0.98, frontR: 0.38, rearR: 0.42, frontW: 0.36, rearW: 0.46 });
  } else if (carId === 'classic-formula') {
    // 1960s Sculpted Cigar Grand Prix Car (LatheGeometry + chrome exhausts + wishbones!)
    const lathePts = [
      new THREE.Vector2(0.02, -2.18),
      new THREE.Vector2(0.38, -2.0),
      new THREE.Vector2(0.56, -1.15),
      new THREE.Vector2(0.58, 0.15),
      new THREE.Vector2(0.46, 1.35),
      new THREE.Vector2(0.26, 2.08),
      new THREE.Vector2(0.02, 2.25),
    ];
    const cigarGeo = new THREE.LatheGeometry(lathePts, 24);
    cigarGeo.rotateX(Math.PI / 2);
    const cigar = new THREE.Mesh(cigarGeo, paint);
    cigar.position.y = 0.56;
    cigar.castShadow = true;
    group.add(cigar);

    // Chrome nose grille ring + white racing band
    const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.035, 8, 18), chrome);
    noseRing.position.set(0, 0.56, 2.1);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.24, 20), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.56, 1.72);
    group.add(noseRing, band);

    // Twin chrome side exhaust pipes + exposed suspension wishbones
    for (const sx of [-0.55, 0.55]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.1, 8), chrome);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 0.48, -0.75);
      group.add(pipe);
    }
    for (const zPos of [1.38, -1.28]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.88, 6), chrome);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(0, 0.46, zPos);
      group.add(arm);
    }

    // Driver helmet, chrome roll hoop & curved retro windscreen
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.25 }));
    helmet.position.set(0, 0.98, -0.2);
    const rollHoop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 14, Math.PI), chrome);
    rollHoop.position.set(0, 0.94, -0.45);
    const screen = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.24, 14, 1, true, -0.95, 1.9), glass);
    screen.position.set(0, 0.95, 0.28);
    group.add(helmet, rollHoop, screen);

    addDetailedWheels(group, { frontZ: 1.38, rearZ: -1.28, trackHalfW: 0.95, frontR: 0.4, rearR: 0.43, frontW: 0.24, rearW: 0.3 });
  } else if (carId === 'f40') {
    // Iconic Ferrari F40: curved low Italian wedge, Perspex louvered V8 bay, tall integrated wing, quad round taillights!
    const body = extrudeCurvedProfile(
      [
        [-2.08, 0.22],
        [2.16, 0.22],
        [2.14, 0.44],
        [1.42, 0.62],
        [0.62, 0.72],
        [0.15, 1.06],
        [-0.78, 1.05],
        [-1.98, 0.74],
        [-2.1, 0.56],
      ],
      1.72,
      paint,
      { bevel: 0.12, smooth: true }
    );
    const cabin = extrudeCurvedProfile(
      [
        [-0.82, 0.74],
        [0.86, 0.72],
        [0.18, 1.1],
        [-0.74, 1.08],
      ],
      1.36,
      glass,
      { bevel: 0.05, smooth: true }
    );
    // Visible red V8 intake manifold under rear engine deck
    const v8Block = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.24, 0.85),
      new THREE.MeshStandardMaterial({ color: '#dc2626', metalness: 0.5, roughness: 0.3 })
    );
    v8Block.position.set(0, 0.86, -1.22);
    // Iconic F40 tall full-width rear wing + sculpted side pylons
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.1, 0.38), paint);
    wing.position.set(0, 1.18, -1.88);
    wing.castShadow = true;
    for (const sx of [-0.94, 0.94]) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.58, 0.46), paint);
      endplate.position.set(sx, 0.92, -1.86);
      group.add(endplate);
    }
    // Quad iconic round taillights
    for (const sx of [-0.74, -0.46, 0.46, 0.74]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), tailMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(sx, 0.58, -2.18);
      group.add(lamp);
    }
    // Lower black perimeter splitter line
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.12, 4.18), carbon);
    splitter.position.set(0, 0.2, 0.02);

    group.add(body, cabin, v8Block, wing, splitter);
    addDetailedWheels(group, { frontZ: 1.3, rearZ: -1.25, trackHalfW: 0.93, frontR: 0.36, rearR: 0.4, frontW: 0.32, rearW: 0.42 });
  } else if (carId === '250-gto') {
    // Classic 1962 250 GTO: curvaceous sculpted long-hood GT berlinetta + rounded fender haunches
    const body = extrudeCurvedProfile(
      [
        [-2.04, 0.26],
        [2.16, 0.28],
        [2.18, 0.54],
        [1.48, 0.78],
        [0.42, 0.84],
        [-0.25, 1.2],
        [-1.12, 1.14],
        [-1.96, 0.78],
      ],
      1.48,
      paint,
      { bevel: 0.16, smooth: true }
    );
    const cabin = extrudeCurvedProfile(
      [
        [-1.22, 0.8],
        [0.32, 0.82],
        [-0.24, 1.22],
        [-1.08, 1.16],
      ],
      1.18,
      glass,
      { bevel: 0.06, smooth: true }
    );
    // Voluptuous curved front & rear fender bulges
    for (const sx of [-0.76, 0.76]) {
      const fArch = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.9, 6, 12), paint);
      fArch.rotation.x = Math.PI / 2;
      fArch.position.set(sx, 0.62, 1.3);
      const rArch = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.95, 6, 12), paint);
      rArch.rotation.x = Math.PI / 2;
      rArch.position.set(sx, 0.64, -1.15);
      group.add(fArch, rArch);
    }
    // Chrome oval front grille
    const grille = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 6, 16), chrome);
    grille.scale.set(1.6, 0.7, 1);
    grille.position.set(0, 0.44, 2.24);
    group.add(body, cabin, grille);
    addDetailedWheels(group, { frontZ: 1.32, rearZ: -1.2, trackHalfW: 0.85, frontR: 0.37, rearR: 0.39, frontW: 0.25, rearW: 0.3 });
  } else if (carId === '917k') {
    // Le Mans 917K: swooping endurance nose, bubble canopy, sloped deck & iconic twin tail fins
    const body = extrudeCurvedProfile(
      [
        [-2.18, 0.22],
        [2.16, 0.2],
        [1.98, 0.48],
        [0.95, 0.76],
        [-0.15, 0.96],
        [-1.28, 0.82],
        [-2.16, 0.68],
      ],
      1.76,
      paint,
      { bevel: 0.14, smooth: true }
    );
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 14), glass);
    bubble.scale.set(1.06, 0.6, 1.62);
    bubble.position.set(0, 0.84, 0.16);
    // White motorsport center stripe
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.05, 3.9),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 })
    );
    stripe.position.set(0, 0.78, -0.1);
    // Twin flared short-tail stabilizer fins
    for (const sx of [-0.88, 0.88]) {
      const fin = extrudeCurvedProfile(
        [
          [-2.18, 0.64],
          [-0.95, 0.72],
          [-2.08, 1.08],
        ],
        0.08,
        paint,
        { bevel: 0.02, smooth: false }
      );
      fin.position.x = sx;
      group.add(fin);
    }
    group.add(body, bubble, stripe);
    addDetailedWheels(group, { frontZ: 1.28, rearZ: -1.3, trackHalfW: 0.94, frontR: 0.35, rearR: 0.4, frontW: 0.34, rearW: 0.44 });
  } else if (carId === '911-classic') {
    // Unmistakable 1973 911 Classic: curved teardrop fastback + proud cannon headlamp fenders + ducktail!
    const body = extrudeCurvedProfile(
      [
        [-1.98, 0.24],
        [1.98, 0.26],
        [1.96, 0.56],
        [1.22, 0.78],
        [0.42, 1.26],
        [-0.38, 1.26],
        [-1.46, 0.86],
        [-1.88, 0.98], // ducktail
        [-2.0, 0.66],
      ],
      1.52,
      paint,
      { bevel: 0.16, smooth: true }
    );
    const cabin = extrudeCurvedProfile(
      [
        [-1.22, 0.82],
        [0.86, 0.8],
        [0.36, 1.28],
        [-0.42, 1.26],
      ],
      1.22,
      glass,
      { bevel: 0.06, smooth: true }
    );
    // Signature proud round headlamp cannon pods + glowing circular headlamps
    for (const sx of [-0.66, 0.66]) {
      const fender = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.95, 6, 12), paint);
      fender.rotation.x = Math.PI / 2;
      fender.position.set(sx, 0.66, 1.38);
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 16), chrome);
      bezel.position.set(sx, 0.68, 1.98);
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), headMat);
      bulb.position.set(sx, 0.68, 1.99);
      group.add(fender, bezel, bulb);
    }
    // Classic full-width red rear reflector light bar
    const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.08), tailMat);
    rearBar.position.set(0, 0.58, -2.08);
    group.add(body, cabin, rearBar);
    addDetailedWheels(group, { frontZ: 1.22, rearZ: -1.18, trackHalfW: 0.86, frontR: 0.36, rearR: 0.38, frontW: 0.28, rearW: 0.36 });
  } else if (carId === 'zonda-cinque') {
    // Pagani Zonda Cinque: pointed V-nose, teardrop jet canopy, roof scoop, quad center exhausts, GT wing
    const body = extrudeCurvedProfile(
      [
        [-2.14, 0.2],
        [2.24, 0.18],
        [1.98, 0.44],
        [0.95, 0.72],
        [0.18, 1.08],
        [-0.72, 1.0],
        [-2.08, 0.66],
      ],
      1.78,
      paint,
      { bevel: 0.13, smooth: true }
    );
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 14), glass);
    canopy.scale.set(1.08, 0.62, 1.56);
    canopy.position.set(0, 0.86, 0.1);
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.95), carbon);
    scoop.position.set(0, 1.18, -0.45);
    // Signature Zonda quad centered exhaust ring
    const exhaustRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16), chrome);
    exhaustRing.position.set(0, 0.52, -2.22);
    // Tall carbon GT rear wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 0.36), carbon);
    wing.position.set(0, 1.18, -1.94);
    for (const sx of [-0.55, 0.55]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.26), carbon);
      strut.position.set(sx, 0.92, -1.92);
      group.add(strut);
    }
    group.add(body, canopy, scoop, exhaustRing, wing);
    addDetailedWheels(group, { frontZ: 1.32, rearZ: -1.3, trackHalfW: 0.95, frontR: 0.36, rearR: 0.4, frontW: 0.32, rearW: 0.44 });
  } else {
    // Lamborghini Countach: iconic crisp supercar wedge, flared angular arches, black side airboxes & V-wing!
    const body = extrudeCurvedProfile(
      [
        [-2.08, 0.2],
        [2.2, 0.2],
        [2.14, 0.42],
        [0.48, 1.04],
        [-0.65, 1.04],
        [-2.06, 0.72],
      ],
      1.86,
      paint,
      { bevel: 0.06, smooth: false }
    );
    const cabin = extrudeCurvedProfile(
      [
        [-0.62, 0.72],
        [1.14, 0.65],
        [0.44, 1.07],
        [-0.58, 1.06],
      ],
      1.42,
      glass,
      { bevel: 0.02, smooth: false }
    );
    // Iconic Countach upper-fender black airboxes
    for (const sx of [-0.82, 0.82]) {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.82), carbon);
      scoop.position.set(sx, 0.9, -0.78);
      group.add(scoop);
    }
    // Wide signature Countach V-wing
    const vWing = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.1, 0.4), paint);
    vWing.position.set(0, 1.18, -1.88);
    for (const sx of [-0.66, 0.66]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.28), paint);
      pylon.position.set(sx, 0.94, -1.88);
      group.add(pylon);
    }
    group.add(body, cabin, vWing);
    addDetailedWheels(group, { frontZ: 1.26, rearZ: -1.24, trackHalfW: 0.96, frontR: 0.36, rearR: 0.41, frontW: 0.34, rearW: 0.46 });
  }

  // Standard Headlights & Taillights for models without custom round lamps
  if (!['modern-formula', 'classic-formula', '911-classic'].includes(carId)) {
    for (const sx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.08), headMat);
      hl.position.set(sx, 0.46, 2.16);
      group.add(hl);
    }
  }
  if (!['modern-formula', 'classic-formula', 'f40', '911-classic'].includes(carId)) {
    for (const sx of [-0.62, 0.62]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.08), tailMat);
      tl.position.set(sx, 0.58, -2.14);
      group.add(tl);
    }
  }

  root.userData = { headMat, tailMat };
  return root;
}
