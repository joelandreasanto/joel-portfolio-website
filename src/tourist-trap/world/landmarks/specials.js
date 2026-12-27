/* ============================================================================
   TOURIST TRAP — AIRPORTS, CORNERS & SPECIAL-TILE BUILDINGS
   Airport hubs: terminal, control tower with beacon, parked airliner and a
   runway whose edge lights chase at night (Singapore Changi adds the Jewel's
   glass dome around its indoor Rain Vortex). Corners: the Departure Gate
   arch, Foreign Jail with its searchlight tower, the Airport Lounge pavilion
   and jackpot fountain, the Customs Bust house and the Teleférico stations.
   Special tiles: Border Control, the telecom mast, the baggage desk, a taxi
   rank, the exchange kiosk, the souvenir stall, the medevac clinic and the
   Boarding Pass / Travel Diary kiosks.

   Patch 3: special-tile props are compact Zone 1 pieces at the tile edge
   (the back-space behind them goes to their neighbours); the taxi rank is a
   single parked tuk-tuk; the Customs Bust boom is hinged at its post and
   lifts 0° → 75°.

   Patch 4B: the Departure Gate is a sleek terminal arch (one parabolic
   steel arch, a thin curved canopy on slender pillars, a paved plaza, the
   glass terminal hall); the Teleférico stations are modern glazed halls
   under curved shell roofs; runways have crisp markings.
   ============================================================================ */

import * as THREE from 'three';
import { PALETTE } from '../../config/theme.js';
import { brass, darkBrass, enamel, foliage, gold, litWindows, marble, nightGlow, paint, stone, steel } from '../materials.js';
import { fallsMaterial, waterMaterial } from './kit.js';
import { pediment } from './pieces.js';

const AIRLINE = { CAI: 0xc9a227, SIN: 0x7b3fa0, SYD: 0x2a6fd6, GRU: 0x2e9e5b, JFK: 0x1f3a6e, ZRH: 0xd62828 };

function glass() {
  return new THREE.MeshStandardMaterial({ color: 0xa8d4ec, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide });
}

function airliner(k, accent, x, y, z, ry, s = 1) {
  const g = k.group(x, y, z, { ry, s });
  const white = paint(0xf4f6f8, 0.35, 0.15);
  const belly = paint(0xcad2da, 0.45, 0.2);
  const tailPaint = paint(accent, 0.42, 0.1);
  const darkGlass = paint(0x1e293b, 0.15, 0.4);
  // Sleek fuselage with tapered nose and tail cone.
  k.cyl(0.036, 0.44, white, 0, 0.055, 0, { parent: g, rx: Math.PI / 2, seg: 12 });
  k.cone(0.036, 0.085, white, 0, 0.055, 0.26, { parent: g, rx: Math.PI / 2, seg: 12 });
  k.cone(0.036, 0.11, belly, 0, 0.058, -0.27, { parent: g, rx: -Math.PI / 2, seg: 12 });
  // Cockpit windshield band.
  k.box(0.044, 0.014, 0.025, darkGlass, 0, 0.072, 0.21, { parent: g });
  // Swept main wings with angled winglets.
  for (const sx of [-1, 1]) {
    k.box(0.28, 0.01, 0.085, white, sx * 0.145, 0.045, 0.0, { parent: g, ry: sx * -0.26 });
    k.box(0.008, 0.035, 0.032, tailPaint, sx * 0.275, 0.058, -0.04, { parent: g, rz: sx * -0.22 });
    // Twin underwing turbofan engines.
    k.cyl(0.019, 0.072, steel(), sx * 0.115, 0.028, 0.03, { parent: g, rx: Math.PI / 2, seg: 10 });
  }
  // Swept horizontal stabilizers and hub-livery vertical tail fin.
  for (const sx of [-1, 1]) k.box(0.095, 0.008, 0.042, white, sx * 0.05, 0.06, -0.23, { parent: g, ry: sx * -0.28 });
  k.box(0.011, 0.11, 0.075, tailPaint, 0, 0.105, -0.235, { parent: g, rx: -0.24 });
  return g;
}

function airport(tile, k, ctx) {
  // Patch 7: Spacious modern international airport in true-to-life proportions.
  // Local frame: −z faces the board, +z runs outward, x runs parallel to the board edge.
  // One long realistic asphalt runway runs parallel behind a sleek curved glass terminal,
  // clean jet bridges, calm tarmac apron, and slender tapered ATC tower.
  const accent = AIRLINE[tile.airportId] ?? 0x5eead4;
  const apronMat = paint(0x7c828a, 0.9);
  const concreteLight = paint(0xa6adb5, 0.85);
  const asphalt = paint(0x272b30, 0.88);
  const white = paint(0xf4f5f2, 0.55);
  const yellow = paint(0xe8b923, 0.6);
  const metal = paint(0xdce2e8, 0.32, 0.45);
  const roofMat = paint(0xeff2f5, 0.38, 0.25);

  // Calm apron tarmac + terminal forecourt slab.
  k.box(2.5, 0.014, 1.38, apronMat, 0, 0, 0.92);
  k.box(1.9, 0.018, 0.34, concreteLight, 0, 0, 0.22);

  // Sleek modern glass-and-steel terminal concourse (clean curved cantilevered wing roof).
  k.box(1.56, 0.19, 0.34, litWindows(0xcfdce6, 16, 2), 0, 0.018, 0.42);
  // Subtle modern entrance canopy facing the board (clean, uncluttered).
  k.box(0.72, 0.014, 0.16, metal, 0, 0.12, 0.18);
  for (const dx of [-0.3, 0, 0.3]) k.cyl(0.008, 0.105, metal, dx, 0.018, 0.13, { seg: 8 });
  // Sweeping curved terminal roof shell.
  const roofGeo = new THREE.CylinderGeometry(0.46, 0.46, 1.72, 20, 1, false, -Math.PI * 0.34, Math.PI * 0.68);
  roofGeo.rotateZ(Math.PI / 2);
  roofGeo.scale(1, 0.2, 0.62);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 0.21, 0.42);
  k.root.add(roof);
  // Hub accent stripe along the roof fascia.
  k.box(1.68, 0.016, 0.02, enamel(accent), 0, 0.215, 0.21);

  // Three clean boarding piers / glass jet bridges reaching out onto the apron.
  for (const bx of [-0.46, 0.0, 0.46]) {
    k.box(0.055, 0.075, 0.28, metal, bx, 0.06, 0.72);
    k.cyl(0.014, 0.065, metal, bx, 0.014, 0.82, { seg: 8 });
  }
  // Yellow gate lead-in markings on the apron.
  for (const bx of [-0.46, 0.0, 0.46]) k.box(0.012, 0.016, 0.42, yellow, bx, 0, 1.06);

  // Slender modern tapered ATC control tower beside the terminal.
  const tx = -1.04;
  const tz = 0.62;
  k.cyl(0.032, 0.66, paint(0xe8edf2, 0.45), tx, 0.014, tz, { rt: 0.048, seg: 10 });
  k.cyl(0.052, 0.03, metal, tx, 0.66, tz, { rt: 0.088, seg: 10 });
  k.cyl(0.09, 0.095, litWindows(0x7aa4be, 10, 1), tx, 0.69, tz, { rt: 0.115, seg: 10 });
  k.cyl(0.12, 0.024, paint(0x374151, 0.5), tx, 0.785, tz, { rt: 0.07, seg: 10 });
  k.cyl(0.008, 0.08, steel(), tx, 0.805, tz, { seg: 6 });
  ctx.anchors.beacons.push({ position: ctx.toWorld(tx, 0.9, tz), color: 0x7cfc9a, blink: true });

  // One realistic-length modern asphalt runway running parallel to the board edge.
  const rwZ = 2.08;
  const rwLen = 5.4;
  const rwW = 0.48;
  // Runway shoulder border + dark asphalt surface.
  k.box(rwLen + 0.16, 0.012, rwW + 0.12, apronMat, 0, 0, rwZ);
  k.box(rwLen, 0.017, rwW, asphalt, 0, 0, rwZ);
  // Crisp white edge lines.
  for (const dz of [-rwW * 0.44, rwW * 0.44]) k.box(rwLen - 0.12, 0.019, 0.014, white, 0, 0, rwZ + dz);
  // Threshold piano keys at both ends.
  for (const end of [-1, 1]) {
    const ex = end * (rwLen * 0.5 - 0.22);
    for (let i = 0; i < 6; i += 1) {
      k.box(0.18, 0.019, 0.024, white, ex, 0, rwZ - 0.145 + i * 0.058);
    }
    // Touchdown-zone bars.
    for (const dz of [-0.1, 0.1]) k.box(0.16, 0.019, 0.036, white, end * (rwLen * 0.5 - 0.62), 0, rwZ + dz);
  }
  // Center-line dashes along the full runway.
  for (let i = -8; i <= 8; i += 1) k.box(0.18, 0.019, 0.016, white, i * 0.28, 0, rwZ);

  // Parallel taxiway + angled high-speed runway exits linking apron to runway.
  k.box(rwLen * 0.72, 0.014, 0.16, asphalt, 0, 0, 1.62);
  k.box(rwLen * 0.72, 0.016, 0.01, yellow, 0, 0, 1.62);
  for (const sx of [-1.55, 1.55]) {
    k.box(0.18, 0.014, 0.48, asphalt, sx, 0, 1.84, { ry: sx > 0 ? -0.32 : 0.32 });
    k.box(0.01, 0.016, 0.44, yellow, sx, 0, 1.84, { ry: sx > 0 ? -0.32 : 0.32 });
  }
  for (const sx of [-0.65, 0.65]) {
    k.box(0.16, 0.014, 0.28, asphalt, sx, 0, 1.48);
    k.box(0.01, 0.016, 0.26, yellow, sx, 0, 1.48);
  }

  // Chasing runway edge lights at night (running along the full length).
  for (let i = 0; i < 16; i += 1) {
    const rx = -rwLen * 0.48 + (rwLen * 0.96 * i) / 15;
    ctx.anchors.runways.push({ position: ctx.toWorld(rx, 0.04, rwZ - rwW * 0.48), order: i, site: tile.index });
    ctx.anchors.runways.push({ position: ctx.toWorld(rx, 0.04, rwZ + rwW * 0.48), order: i, site: tile.index });
  }

  // Parked wide-body airliner at the center gate + a second airliner lined up on the runway.
  airliner(k, accent, 0.0, 0.014, 1.14, Math.PI, 1.12);
  airliner(k, accent, -1.95, 0.018, rwZ, Math.PI / 2, 1.08);

  if (tile.airportId === 'SIN') {
    // Singapore Changi Jewel: glass-and-steel torus dome around the indoor Rain Vortex.
    const jx = 1.06;
    const jz = 0.56;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass());
    dome.scale.set(1, 0.58, 1);
    dome.position.set(jx, 0.015, jz);
    k.root.add(dome);
    k.dynamic(dome);
    const frame = new THREE.Mesh(
      new THREE.SphereGeometry(0.322, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x62707a, wireframe: true }),
    );
    frame.scale.set(1, 0.58, 1);
    frame.position.copy(dome.position);
    k.root.add(frame);
    k.dynamic(frame);
    const vortex = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, 0.18, 12, 1, true), fallsMaterial());
    vortex.position.set(jx, 0.1, jz);
    k.root.add(vortex);
    k.dynamic(vortex);
    k.cyl(0.24, 0.025, foliage(0x2f7a3a), jx, 0.015, jz, { seg: 18 });
  }
}

const CORNERS = {
  departureGate(k, ctx) {
    // Patch 4B: a sleek terminal arch: one sweeping parabolic steel arch carrying a thin white
    // canopy on slender pillars, over a paved plaza, with the glass terminal hall behind.
    const plazaMat = stone([206, 200, 188]);
    const inlay = stone([168, 160, 148]);
    const steelWhite = paint(0xeef1f4, 0.32, 0.35);
    const canopyMat = paint(0xf7f8f9, 0.45, 0.05);
    k.box(1.18, 0.012, 0.92, plazaMat, 0, 0, 0.78);
    for (let i = -2; i <= 2; i += 1) k.box(0.008, 0.013, 0.86, inlay, i * 0.22, 0, 0.78);
    k.box(1.1, 0.013, 0.008, inlay, 0, 0, 0.5);
    // The arch: a parabola 0.86 wide and 0.62 high, an elliptical steel section.
    const pts = [];
    for (let i = 0; i <= 32; i += 1) {
      const t = i / 32;
      const x = -0.43 + 0.86 * t;
      pts.push(new THREE.Vector3(x, 0.012 + 0.62 * (1 - (x / 0.43) ** 2), 0.62));
    }
    const arch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.022, 10, false), steelWhite);
    arch.scale.set(1, 1, 1);
    k.root.add(arch);
    for (const x of [-0.43, 0.43]) k.cyl(0.045, 0.02, inlay, x, 0.012, 0.62, { seg: 16 }); // footings
    // The canopy: a gently curved thin shell hung from the arch, resting on four pillars behind.
    const shell = new THREE.PlaneGeometry(0.82, 0.48, 16, 8);
    const sp = shell.attributes.position;
    for (let i = 0; i < sp.count; i += 1) {
      const x = sp.getX(i);
      const y = sp.getY(i);
      sp.setZ(i, -0.04 * (1 - (x / 0.41) ** 2) + 0.025 * (y / 0.24) ** 2);
    }
    shell.computeVertexNormals();
    shell.rotateX(-Math.PI / 2 + 0.08);
    const canopy = new THREE.Mesh(shell, canopyMat);
    canopy.position.set(0, 0.41, 0.84);
    canopy.material.side = THREE.DoubleSide;
    k.root.add(canopy);
    for (const x of [-0.33, -0.11, 0.11, 0.33]) k.cyl(0.011, 0.4, steelWhite, x, 0.012, 1.05, { rt: 0.008, seg: 10 });
    // Lights under the canopy (real fixtures, so they glow after dusk).
    for (const x of [-0.3, -0.1, 0.1, 0.3]) ctx.anchors.lamps.push({ position: ctx.toWorld(x, 0.38, 0.8) });
    // The departures board on a slim totem, ticking over.
    k.box(0.04, 0.24, 0.03, paint(0x2a2f37, 0.5), -0.2, 0.012, 0.56);
    const board = k.box(0.24, 0.09, 0.012, nightGlow(0x111418, { base: 0.4, peak: 1.2, color: 0xffc14d }), -0.2, 0.17, 0.545);
    board.userData.noShadowCast = true;
    // Flags of the four continents' carriers along the plaza edge.
    for (const [i, hex] of [0x5eead4, 0xfb7185, 0xfbbf24, 0x60a5fa].entries()) {
      k.cyl(0.005, 0.36, steelWhite, 0.18 + i * 0.075, 0.012, 0.5, { seg: 6 });
      k.box(0.05, 0.032, 0.003, enamel(hex), 0.205 + i * 0.075, 0.31, 0.5);
    }
    // The terminal hall: a low glass pavilion under a thin overhanging roof.
    k.box(0.96, 0.17, 0.24, litWindows(0xdfe7ee, 10, 2), 0, 0.012, 1.24);
    k.box(1.06, 0.018, 0.32, canopyMat, 0, 0.182, 1.24);
  },
  foreignJail(k, ctx) {
    const grim = stone([120, 116, 110]);
    k.box(0.9, 0.36, 0.6, litWindows(0x8a857c, 6, 2), 0, 0, 1.0);
    for (let i = 0; i < 7; i += 1) k.box(0.012, 0.12, 0.012, darkBrass(), -0.18 + i * 0.06, 0.12, 0.695);
    k.box(1.0, 0.06, 0.66, grim, 0, 0.36, 1.0);
    k.cyl(0.09, 0.75, grim, 0.42, 0, 0.62, { seg: 10 });
    k.cyl(0.12, 0.08, grim, 0.42, 0.75, 0.62, { seg: 10 });
    ctx.anchors.beacons.push({ position: ctx.toWorld(0.42, 0.9, 0.62), color: 0xfff4d0, searchlight: true });
    // Perimeter fence.
    for (let i = 0; i < 9; i += 1) k.cyl(0.006, 0.22, steel(), -0.55 + i * 0.137, 0, 0.45, { seg: 4 });
    k.box(1.1, 0.01, 0.005, steel(), 0, 0.2, 0.45);
  },
  airportLounge(k) {
    const m = marble();
    k.box(1.2, 0.02, 1.2, stone([206, 196, 178]), 0, 0, 0.8);
    k.cyl(0.24, 0.05, m, 0, 0.02, 0.7, { seg: 24 });
    k.cyl(0.2, 0.01, waterMaterial(), 0, 0.06, 0.7, { seg: 24 });
    k.cyl(0.03, 0.18, gold(), 0, 0.06, 0.7, { seg: 10 });
    k.sphere(0.04, gold(), 0, 0.25, 0.7);
    k.box(0.8, 0.3, 0.35, litWindows(0xefe6d4, 6, 1), 0, 0, 1.3);
    k.columns(6, 0.02, 0.3, gold(), -0.36, 0.36, 0, 1.1, { seg: 8 });
    k.box(0.9, 0.04, 0.48, paint(0x2a2f37, 0.5), 0, 0.3, 1.25);
  },
  customsBust(k) {
    // Patch 3: a compact, grounded customs booth with a hinged boom barrier that lifts vertically
    // (0° → 75°) about its post, so it never sweeps through a neighbouring site.
    k.box(0.7, 0.3, 0.4, litWindows(0xd8d2c4, 5, 2), 0.05, 0, 1.15);
    pediment(k, 0.7, 0.12, 0.4, paint(0x6a4a3a), 0.05, 0.3, 1.15);
    k.box(0.3, 0.24, 0.26, litWindows(0xe6e1d6, 2, 1), -0.32, 0, 0.72);
    k.box(0.38, 0.035, 0.34, paint(0x1f3a6e, 0.5), -0.32, 0.24, 0.72);
    k.box(0.4, 0.012, 0.36, stone([170, 164, 154]), -0.32, 0, 0.72);
    // Barrier post, the boom on its hinge, and a rest post at the far end.
    k.box(0.07, 0.17, 0.07, paint(0xf2f2f2, 0.5), -0.1, 0, 0.5);
    k.box(0.03, 0.1, 0.03, steel(), 0.42, 0, 0.5);
    const hinge = k.group(-0.1, 0.145, 0.5);
    k.dynamic(hinge);
    const boomLength = 0.54;
    const boom = paint(0xd62828, 0.5);
    const stripe = paint(0xffffff, 0.5);
    k.box(boomLength, 0.024, 0.024, boom, boomLength / 2, -0.012, 0, { parent: hinge });
    for (let i = 0; i < 4; i += 1) k.box(0.05, 0.026, 0.026, stripe, 0.08 + i * 0.12, -0.013, 0, { parent: hinge });
    k.box(0.08, 0.05, 0.05, paint(0x2a2f37, 0.6), -0.05, -0.025, 0, { parent: hinge });
    // Patch 4B: a small red lamp at the boom's tip, a STOP sign on the post and a painted stop line.
    k.sphere(0.018, nightGlow(0x5a1010, { peak: 2.2, color: 0xff3020 }), boomLength - 0.01, 0, 0, { parent: hinge, seg: 10, rings: 6 });
    k.cyl(0.006, 0.2, steel(), -0.17, 0, 0.42, { seg: 6 });
    k.cyl(0.045, 0.008, paint(0xc62828, 0.5), -0.17, 0.2, 0.42, { seg: 8, rx: Math.PI / 2 });
    k.box(0.5, 0.004, 0.03, paint(0xf4f4f0, 0.6), 0.16, 0, 0.36);
    const MAX_LIFT = (75 * Math.PI) / 180;
    k.onUpdate((time) => {
      // 8 s cycle: lift (1.2 s), stay up, lower (1.2 s), stay down.
      const p = (time / 8) % 1;
      const ease = (x) => x * x * (3 - 2 * x);
      const lift = p < 0.15 ? ease(p / 0.15) : p < 0.5 ? 1 : p < 0.65 ? 1 - ease((p - 0.5) / 0.15) : 0;
      hinge.rotation.z = lift * MAX_LIFT;
    });
    // Patch 3: no red beacon halo here any more (it read as a red ball bleeding over the next tiles).
  },
  teleferico(k, ctx) {
    // Patch 4B: a modern valley station: a glazed hall under a curved aluminium shell roof,
    // the bull-wheel housing, and a clean concrete boarding platform.
    const concrete = stone([188, 184, 176]);
    const alu = paint(0xd9dee4, 0.3, 0.6);
    const line = paint(0xc0392b, 0.45);
    k.box(0.8, 0.03, 0.66, concrete, 0, 0, 0.8);
    k.box(0.62, 0.15, 0.36, litWindows(0xdfe5ea, 6, 1), 0, 0.03, 1.0);
    // The shell roof: half a flattened cylinder, its axis along the cable.
    const shell = new THREE.CylinderGeometry(0.24, 0.24, 0.72, 24, 1, true, -Math.PI / 2, Math.PI);
    shell.rotateZ(Math.PI / 2);
    shell.scale(1, 0.55, 1.35);
    const roof = new THREE.Mesh(shell, alu);
    roof.material.side = THREE.DoubleSide;
    roof.position.set(0, 0.18, 1.0);
    k.root.add(roof);
    k.box(0.74, 0.012, 0.012, line, 0, 0.18, 0.82); // the line's colour band
    // Bull-wheel under the roof's far end.
    k.cyl(0.13, 0.02, paint(0x3a4048, 0.4, 0.6), 0, 0.2, 1.08, { seg: 24 });
    ctx.anchors.lamps.push({ position: ctx.toWorld(0, 0.16, 0.7) });
  },
};

const SPECIALS = {
  borderControl(k) {
    k.box(0.22, 0.2, 0.18, litWindows(0xe6e1d6, 2, 1), -0.25, 0, 0.6);
    k.box(0.28, 0.03, 0.24, paint(0x1f3a6e), -0.25, 0.2, 0.6);
    for (const [i, hex] of [0xd62828, 0xf4f4f4, 0x1f6feb].entries()) {
      k.cyl(0.006, 0.45, darkBrass(), 0.12 + i * 0.13, 0, 0.75, { seg: 6 });
      k.box(0.09, 0.06, 0.004, paint(hex), 0.165 + i * 0.13, 0.36, 0.75);
    }
    k.box(0.5, 0.02, 0.02, paint(0xffcc00), 0.1, 0.12, 0.45);
  },
  telecom(k, ctx) {
    k.box(0.25, 0.12, 0.2, paint(0xd8dde2), 0, 0, 0.7);
    for (let i = 0; i < 4; i += 1) {
      k.cyl(0.02 - i * 0.004, 0.3, steel(), 0, 0.12 + i * 0.3, 0.7, { seg: 6 });
      if (i < 3) k.cyl(0.05, 0.03, paint(i % 2 ? 0xd62828 : 0xf4f4f4), 0, 0.12 + i * 0.3 + 0.27, 0.7, { seg: 8 });
    }
    for (const a of [0, 2.1, 4.2]) k.box(0.06, 0.08, 0.02, paint(0xe8e8e8), Math.cos(a) * 0.05, 0.85, 0.7 + Math.sin(a) * 0.05, { ry: -a });
    ctx.anchors.beacons.push({ position: ctx.toWorld(0, 1.36, 0.7), color: 0xff3b30, blink: true });
  },
  baggage(k) {
    k.box(0.5, 0.12, 0.3, paint(0x3a4048), 0, 0, 0.65);
    k.box(0.5, 0.02, 0.12, paint(0x1d2025), 0, 0.12, 0.6);
    const colors = [0xd62828, 0x2a6fd6, 0x2e9e5b, 0xf4b400, 0x7b3fa0];
    for (let i = 0; i < 9; i += 1) k.box(0.07, 0.05 + (i % 3) * 0.02, 0.04, paint(colors[i % colors.length], 0.6), -0.3 + (i % 5) * 0.14, 0.14 + Math.floor(i / 5) * 0.07, 0.9 + (i % 2) * 0.05);
  },
  taxi(k) {
    // Patch 3: one compact parked tuk-tuk right at the tile edge (Tier 1).
    const tuk = k.group(-0.04, 0, 0.6, { ry: Math.PI + 0.35 });
    k.box(0.16, 0.04, 0.3, paint(0x1d1d1d, 0.7), 0, 0.03, 0, { parent: tuk });
    k.box(0.17, 0.12, 0.19, paint(0x2e9e5b, 0.45), 0, 0.07, -0.04, { parent: tuk });
    k.box(0.11, 0.09, 0.09, paint(0xf4c20d, 0.45), 0, 0.06, 0.12, { parent: tuk });
    k.box(0.19, 0.012, 0.28, paint(0x1d1d1d, 0.6), 0, 0.21, -0.01, { parent: tuk });
    for (const sx of [-0.085, 0.085]) for (const sz of [-0.12, 0.09]) k.box(0.008, 0.08, 0.008, steel(), sx, 0.13, sz, { parent: tuk });
    for (const [x, z] of [[0, 0.15], [-0.085, -0.1], [0.085, -0.1]]) k.sphere(0.034, paint(0x111111, 0.8), x, 0.034, z, { parent: tuk, sx: 0.55, seg: 10, rings: 6 });
    k.box(0.03, 0.02, 0.01, nightGlow(0x553311, { peak: 2, color: 0xffe39a }), 0, 0.085, 0.168, { parent: tuk });
    // The "broken meter" sign on its pole.
    k.cyl(0.006, 0.28, darkBrass(), 0.2, 0, 0.5, { seg: 6 });
    k.box(0.1, 0.07, 0.006, paint(0xf4c20d, 0.5), 0.2, 0.24, 0.5);
  },
  currencyExchange(k) {
    k.box(0.32, 0.22, 0.2, litWindows(0xf0f0f0, 3, 1), 0, 0, 0.65);
    const sign = k.box(0.36, 0.1, 0.02, nightGlow(0x1a1a1a, { base: 0.3, peak: 1.6, color: 0x5eead4 }), 0, 0.24, 0.55);
    sign.userData.noShadowCast = true;
    for (let i = 0; i < 3; i += 1) k.cyl(0.035, 0.008, gold(), -0.1 + i * 0.1, 0.36, 0.56, { rx: Math.PI / 2, seg: 14 });
  },
  souvenirDuty(k) {
    for (const [i, hex] of [0xd62828, 0x2a6fd6, 0xf4b400].entries()) {
      const x = -0.3 + i * 0.3;
      k.box(0.22, 0.1, 0.14, paint(0x8a5a34), x, 0, 0.7);
      k.prism([[-0.13, 0], [0.13, 0], [0, 0.08]], 0.16, paint(hex, 0.7), x, 0.2, 0.7);
      for (const c of [-1, 1]) k.cyl(0.006, 0.2, darkBrass(), x + c * 0.1, 0, 0.64, { seg: 4 });
      k.sphere(0.025, paint([0xf4b400, 0x2e9e5b, 0xfb7185][i]), x, 0.12, 0.7);
    }
  },
  clinic(k) {
    k.box(0.5, 0.2, 0.3, litWindows(0xf6f6f6, 4, 1), -0.15, 0, 0.75);
    k.box(0.1, 0.03, 0.03, paint(0xd62828), -0.15, 0.24, 0.6);
    k.box(0.03, 0.1, 0.03, paint(0xd62828), -0.15, 0.205, 0.6);
    k.cyl(0.17, 0.012, paint(0x3a4048), 0.3, 0, 1.0, { seg: 20 });
    k.box(0.12, 0.004, 0.02, paint(0xf2f2f2), 0.3, 0.012, 1.0);
    // A medevac helicopter on the pad, rotor turning slowly.
    const heli = k.group(0.3, 0.02, 1.0, { ry: 0.6 });
    k.sphere(0.06, paint(0xd62828, 0.4), 0, 0.06, 0, { parent: heli, sz: 1.5 });
    k.box(0.02, 0.02, 0.18, paint(0xd62828, 0.4), 0, 0.07, -0.13, { parent: heli });
    const rotor = k.box(0.32, 0.004, 0.015, darkBrass(), 0, 0.13, 0, { parent: heli });
    k.dynamic(rotor);
    k.onUpdate((time) => {
      rotor.rotation.y = time * 1.5;
    });
  },
  card(k, ctx) {
    const teal = ctx.tile.deck === 'boardingPass';
    const accent = new THREE.Color(teal ? PALETTE.boardingPass : PALETTE.travelDiary).getHex();
    if (teal) {
      // A ticket machine with a glowing screen.
      k.box(0.16, 0.3, 0.12, paint(0x0f3b38, 0.5), 0, 0, 0.65);
      const screen = k.box(0.1, 0.08, 0.005, nightGlow(0x0f3b38, { base: 0.6, peak: 1.8, color: accent }), 0, 0.17, 0.588);
      screen.userData.noShadowCast = true;
      k.box(0.2, 0.02, 0.16, enamel(accent), 0, 0.3, 0.65);
    } else {
      // A spinning postcard rack.
      k.cyl(0.012, 0.36, brass(), 0, 0, 0.7, { seg: 6 });
      const rack = k.group(0, 0.1, 0.7);
      k.dynamic(rack);
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        k.box(0.1, 0.2, 0.004, paint([0xe8b75a, 0xf4e3c1, 0x5eead4, 0xfb7185][i], 0.8), Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05, { parent: rack, ry: -a + Math.PI / 2 });
      }
      k.onUpdate((time) => {
        rack.rotation.y = time * 0.3;
      });
    }
    k.box(0.5, 0.02, 0.4, stone([196, 186, 168]), 0, 0, 0.7);
  },
};

/** Builds whatever stands behind a non-attraction tile. */
export function buildSpecial(tile, k, ctx) {
  if (tile.kind === 'airport') return airport(tile, k, ctx);
  if (tile.isCorner) {
    const build = CORNERS[tile.kind] || CORNERS[tile.cornerKey];
    if (build) build(k, ctx);
    return undefined;
  }
  if (tile.kind === 'utility') return SPECIALS[tile.id]?.(k, ctx);
  return SPECIALS[tile.kind]?.(k, ctx);
}
