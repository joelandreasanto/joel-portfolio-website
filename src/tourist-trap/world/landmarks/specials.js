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
  // Patch 8: Grand modern international airport hub in realistic proportions.
  // Local frame: −z faces the board, +z runs outward, x runs parallel to the board edge.
  // Sweeping Y-wing glass terminal + 5 jet bridges + 3 wide-body airliners + ground service
  // vehicles + canted-glass ATC tower + curved hangar (or Changi Jewel) + 34u parallel runway.
  const accent = AIRLINE[tile.airportId] ?? 0x5eead4;
  const apronMat = paint(0x7c828a, 0.9);
  const concreteLight = paint(0xadb4bc, 0.84);
  const asphalt = paint(0x25292e, 0.88);
  const white = paint(0xf4f5f2, 0.52);
  const yellow = paint(0xe8b923, 0.58);
  const metal = paint(0xdce2e8, 0.3, 0.48);
  const roofMat = paint(0xf2f5f8, 0.36, 0.24);
  const darkTrim = paint(0x2f3742, 0.45, 0.35);

  // Broad concrete apron tarmac & clean departures forecourt plaza.
  k.box(3.35, 0.014, 1.56, apronMat, 0, 0, 1.06);
  k.box(2.25, 0.018, 0.38, concreteLight, 0, 0, 0.24);

  // Sweeping modern international terminal: central vaulted glass hall + two angled concourse wings.
  k.box(1.5, 0.24, 0.42, litWindows(0xcbdbe8, 16, 2), 0, 0.018, 0.46);
  // Central vaulted aerodynamic wing roof with structural steel ribs.
  const mainRoofGeo = new THREE.CylinderGeometry(0.54, 0.54, 1.66, 24, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
  mainRoofGeo.rotateZ(Math.PI / 2);
  mainRoofGeo.scale(1, 0.24, 0.68);
  const mainRoof = new THREE.Mesh(mainRoofGeo, roofMat);
  mainRoof.position.set(0, 0.26, 0.46);
  k.root.add(mainRoof);
  for (let i = -3; i <= 3; i += 1) k.box(0.018, 0.29, 0.46, metal, i * 0.24, 0.018, 0.46);
  // Hub livery fascia ribbon & sleek glass departures drop-off canopy on the board side.
  k.box(1.62, 0.022, 0.024, enamel(accent), 0, 0.27, 0.21);
  k.box(0.96, 0.016, 0.2, metal, 0, 0.145, 0.16);
  for (const dx of [-0.42, -0.14, 0.14, 0.42]) k.cyl(0.009, 0.128, metal, dx, 0.018, 0.1, { seg: 8 });

  // Two angled modern satellite concourse wings extending left & right.
  for (const sx of [-1, 1]) {
    const wing = k.group(sx * 1.12, 0.018, 0.62, { ry: sx * -0.2 });
    k.box(0.92, 0.17, 0.26, litWindows(0xc9d9e6, 10, 2), 0, 0, 0, { parent: wing });
    k.box(0.98, 0.024, 0.32, roofMat, 0, 0.17, 0, { parent: wing });
    k.box(0.96, 0.014, 0.018, enamel(accent), 0, 0.172, -0.15, { parent: wing });
  }

  // Five glass jet bridges + gate lead-in markings on the calm tarmac apron.
  const gates = [
    [-1.22, 0.88, 0.2],
    [-0.62, 0.82, 0.06],
    [0.0, 0.82, 0],
    [0.62, 0.82, -0.06],
    [1.22, 0.88, -0.2],
  ];
  for (const [gx, gz, ry] of gates) {
    k.box(0.052, 0.08, 0.32, metal, gx, 0.065, gz, { ry });
    k.cyl(0.015, 0.068, metal, gx, 0.014, gz + 0.1, { seg: 8 });
    k.box(0.012, 0.016, 0.44, yellow, gx, 0, gz + 0.36, { ry });
  }

  // Ground support vehicles (baggage tractor & fuel bowser on the apron).
  k.box(0.07, 0.04, 0.12, paint(0xf4b400, 0.5), -0.32, 0.014, 1.12, { ry: 0.4 });
  k.box(0.06, 0.045, 0.16, paint(0xeef2f5, 0.4), 0.34, 0.014, 1.08, { ry: -0.3 });

  // Tall sculptural modern canted-glass ATC control tower.
  const tx = -1.62;
  const tz = 0.58;
  k.cyl(0.1, 0.06, concreteLight, tx, 0.014, tz, { seg: 12 });
  k.cyl(0.04, 0.78, paint(0xe8edf2, 0.42), tx, 0.06, tz, { rt: 0.058, seg: 12 });
  k.cyl(0.065, 0.036, metal, tx, 0.84, tz, { rt: 0.105, seg: 12 });
  k.cyl(0.11, 0.115, litWindows(0x6c9ab8, 12, 1), tx, 0.875, tz, { rt: 0.138, seg: 12 });
  k.cyl(0.145, 0.028, darkTrim, tx, 0.99, tz, { rt: 0.085, seg: 12 });
  k.sphere(0.038, white, tx, 1.035, tz, { seg: 10, rings: 8 }); // radome
  k.cyl(0.008, 0.1, steel(), tx, 1.04, tz, { seg: 6 });
  ctx.anchors.beacons.push({ position: ctx.toWorld(tx, 1.16, tz), color: 0x7cfc9a, blink: true });

  // Curved aircraft maintenance hangar on the right flank (replaced by Jewel at Singapore Changi).
  if (tile.airportId === 'SIN') {
    const jx = 1.62;
    const jz = 0.64;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass());
    dome.scale.set(1, 0.58, 1);
    dome.position.set(jx, 0.015, jz);
    k.root.add(dome);
    k.dynamic(dome);
    const frame = new THREE.Mesh(
      new THREE.SphereGeometry(0.383, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x62707a, wireframe: true }),
    );
    frame.scale.set(1, 0.58, 1);
    frame.position.copy(dome.position);
    k.root.add(frame);
    k.dynamic(frame);
    const vortex = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.058, 0.21, 12, 1, true), fallsMaterial());
    vortex.position.set(jx, 0.115, jz);
    k.root.add(vortex);
    k.dynamic(vortex);
    k.cyl(0.28, 0.028, foliage(0x2f7a3a), jx, 0.015, jz, { seg: 20 });
  } else {
    const hx = 1.88;
    const hz = 0.94;
    k.box(0.54, 0.2, 0.42, paint(0xd4dce3, 0.55), hx, 0.014, hz);
    k.box(0.42, 0.15, 0.02, darkTrim, hx, 0.014, hz + 0.215); // open hangar bay shadow
    const hRoofGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.44, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9);
    hRoofGeo.rotateX(Math.PI / 2);
    hRoofGeo.scale(1, 0.42, 1);
    const hRoof = new THREE.Mesh(hRoofGeo, metal);
    hRoof.position.set(hx, 0.214, hz);
    k.root.add(hRoof);
  }

  // One realistic-length modern asphalt runway running parallel to the board edge.
  const rwZ = 2.38;
  const rwLen = 6.0;
  const rwW = 0.54;
  // Runway shoulders + blast pads + dark asphalt surface.
  k.box(rwLen + 0.48, 0.012, rwW + 0.16, apronMat, 0, 0, rwZ);
  k.box(rwLen, 0.017, rwW, asphalt, 0, 0, rwZ);
  // Crisp white edge stripes.
  for (const dz of [-rwW * 0.44, rwW * 0.44]) k.box(rwLen - 0.12, 0.019, 0.016, white, 0, 0, rwZ + dz);
  // Threshold piano keys, aiming-point bars, and yellow blast-pad chevrons at both ends.
  for (const end of [-1, 1]) {
    const ex = end * (rwLen * 0.5 - 0.22);
    for (let i = 0; i < 6; i += 1) k.box(0.2, 0.019, 0.026, white, ex, 0, rwZ - 0.165 + i * 0.066);
    for (const dz of [-0.115, 0.115]) k.box(0.26, 0.019, 0.044, white, end * (rwLen * 0.5 - 0.72), 0, rwZ + dz);
    for (const dz of [-0.09, 0.09]) k.box(0.16, 0.018, 0.018, yellow, end * (rwLen * 0.5 + 0.12), 0, rwZ + dz, { ry: end * (dz > 0 ? 0.55 : -0.55) });
  }
  // Center-line dashes along the full runway.
  for (let i = -9; i <= 9; i += 1) k.box(0.19, 0.019, 0.017, white, i * 0.28, 0, rwZ);

  // Full parallel taxiway + angled high-speed runway exits linking apron to runway.
  k.box(rwLen * 0.82, 0.014, 0.18, asphalt, 0, 0, 1.88);
  k.box(rwLen * 0.82, 0.016, 0.011, yellow, 0, 0, 1.88);
  for (const sx of [-2.15, -0.78, 0.78, 2.15]) {
    const angled = Math.abs(sx) > 1.5;
    k.box(0.18, 0.014, 0.52, asphalt, sx, 0, 2.12, { ry: angled ? (sx > 0 ? -0.3 : 0.3) : 0 });
    k.box(0.011, 0.016, 0.48, yellow, sx, 0, 2.12, { ry: angled ? (sx > 0 ? -0.3 : 0.3) : 0 });
  }
  for (const sx of [-0.95, 0.95]) {
    k.box(0.18, 0.014, 0.3, asphalt, sx, 0, 1.68);
    k.box(0.011, 0.016, 0.28, yellow, sx, 0, 1.68);
  }

  // 18 pairs of chasing night runway edge lights along the full runway.
  for (let i = 0; i < 18; i += 1) {
    const rx = -rwLen * 0.48 + (rwLen * 0.96 * i) / 17;
    ctx.anchors.runways.push({ position: ctx.toWorld(rx, 0.04, rwZ - rwW * 0.48), order: i, site: tile.index });
    ctx.anchors.runways.push({ position: ctx.toWorld(rx, 0.04, rwZ + rwW * 0.48), order: i, site: tile.index });
  }

  // Three wide-body airliners: two docked at gates + one rolling for takeoff on the runway.
  airliner(k, accent, -0.62, 0.014, 1.32, Math.PI + 0.06, 1.18);
  airliner(k, accent, 0.62, 0.014, 1.32, Math.PI - 0.06, 1.18);
  airliner(k, accent, -2.05, 0.018, rwZ, Math.PI / 2, 1.14);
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
  borderControl(k, ctx) {
    // Patch 8: Twin passport-control checkpoint booths under an illuminated customs canopy.
    k.box(0.86, 0.018, 0.56, stone([186, 180, 170]), 0, 0, 0.68);
    k.box(0.24, 0.22, 0.22, litWindows(0xe6e1d6, 3, 1), -0.26, 0.018, 0.68);
    k.box(0.24, 0.22, 0.22, litWindows(0xe6e1d6, 3, 1), 0.26, 0.018, 0.68);
    // Wide overhanging customs canopy bridging both booths.
    k.box(0.92, 0.038, 0.42, paint(0x1f3a6e, 0.45), 0, 0.28, 0.68);
    k.box(0.94, 0.014, 0.44, paint(0xeef1f4, 0.4), 0, 0.318, 0.68);
    for (const sx of [-0.38, 0.38]) k.cyl(0.012, 0.26, steel(), sx, 0.018, 0.52, { seg: 8 });
    // Glowing green & red lane lights + striped checkpoint barrier.
    k.sphere(0.018, nightGlow(0x104a2a, { peak: 2.2, color: 0x22c55e }), -0.1, 0.265, 0.48, { seg: 8, rings: 6 });
    k.sphere(0.018, nightGlow(0x5a1010, { peak: 2.2, color: 0xef4444 }), 0.1, 0.265, 0.48, { seg: 8, rings: 6 });
    k.box(0.32, 0.018, 0.018, paint(0xffcc00, 0.5), 0, 0.13, 0.52);
    for (const [i, hex] of [0xd62828, 0xf4f4f4, 0x1f6feb].entries()) {
      k.cyl(0.007, 0.52, darkBrass(), -0.14 + i * 0.14, 0.018, 0.9, { seg: 6 });
      k.box(0.095, 0.062, 0.005, enamel(hex), -0.092 + i * 0.14, 0.44, 0.9);
    }
    ctx.anchors.lamps.push({ position: ctx.toWorld(0, 0.27, 0.62) });
  },
  telecom(k, ctx) {
    // Patch 8: Global Comms Relay Station with equipment shelter, dishes, fence & blinking mast.
    k.box(0.76, 0.018, 0.64, stone([168, 172, 176]), 0, 0, 0.72);
    k.box(0.32, 0.16, 0.24, litWindows(0xd8dde2, 4, 1), -0.16, 0.018, 0.74);
    k.box(0.34, 0.018, 0.26, paint(0x3a424d, 0.5), -0.16, 0.178, 0.74);
    const mx = 0.16;
    const mz = 0.72;
    for (let i = 0; i < 4; i += 1) {
      k.cyl(0.026 - i * 0.005, 0.32, steel(), mx, 0.018 + i * 0.32, mz, { seg: 6 });
      if (i < 3) k.cyl(0.065 - i * 0.01, 0.028, paint(i % 2 ? 0xd62828 : 0xf4f4f4), mx, 0.018 + i * 0.32 + 0.28, mz, { seg: 8 });
    }
    // Microwave relay dishes mounted around the upper mast.
    for (const a of [0, 2.1, 4.2]) {
      k.cyl(0.055, 0.02, paint(0xf0f4f8, 0.35), mx + Math.cos(a) * 0.055, 0.92, mz + Math.sin(a) * 0.055, { rx: Math.PI / 2, ry: -a, seg: 12 });
    }
    ctx.anchors.beacons.push({ position: ctx.toWorld(mx, 1.38, mz), color: 0xff3b30, blink: true });
  },
  baggage(k, ctx) {
    // Patch 8: Sheltered modern Baggage Claim carousel pavilion + stacked luggage + brass trolley.
    k.box(0.84, 0.018, 0.62, stone([194, 188, 178]), 0, 0, 0.72);
    // Oval dark conveyor carousel.
    k.box(0.58, 0.12, 0.32, paint(0x3a4048, 0.6), -0.04, 0.018, 0.72);
    k.box(0.52, 0.025, 0.24, paint(0x1b1f24, 0.75), -0.04, 0.138, 0.72);
    const colors = [0xd62828, 0x2a6fd6, 0x2e9e5b, 0xf4b400, 0x7b3fa0, 0xe87930];
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      k.box(0.075, 0.055 + (i % 3) * 0.018, 0.045, enamel(colors[i % colors.length]), -0.04 + Math.cos(a) * 0.2, 0.163, 0.72 + Math.sin(a) * 0.08, { ry: -a });
    }
    // Curved shelter canopy on slim posts.
    k.box(0.74, 0.02, 0.44, paint(0xeef2f6, 0.38, 0.25), -0.04, 0.34, 0.72);
    for (const sx of [-0.32, 0.24]) for (const sz of [0.54, 0.9]) k.cyl(0.01, 0.32, steel(), sx, 0.018, sz, { seg: 8 });
    // Brass bellhop luggage cart beside the carousel.
    k.box(0.14, 0.02, 0.1, brass(), 0.32, 0.035, 0.62);
    k.box(0.09, 0.06, 0.06, enamel(0xb8323a), 0.32, 0.055, 0.62);
    ctx.anchors.lamps.push({ position: ctx.toWorld(-0.04, 0.32, 0.72) });
  },
  taxi(k, ctx) {
    // Patch 8: Lively paved Tuk-Tuk Taxi Stand with striped awning, two colorful tuk-tuks & glowing TAXI sign.
    k.box(0.88, 0.018, 0.62, stone([178, 174, 166]), 0, 0, 0.68);
    // Yellow-and-black checkered taxi kerb along the board-facing edge.
    for (let i = 0; i < 7; i += 1) k.box(0.11, 0.022, 0.04, paint(i % 2 ? 0x1e2024 : 0xf4c20d, 0.6), -0.33 + i * 0.11, 0.01, 0.39);

    const buildTukTuk = (x, z, ry, bodyHex, noseHex) => {
      const tuk = k.group(x, 0.018, z, { ry });
      k.box(0.18, 0.042, 0.34, paint(0x1d1d1d, 0.7), 0, 0.034, 0, { parent: tuk });
      k.box(0.19, 0.135, 0.22, enamel(bodyHex), 0, 0.076, -0.045, { parent: tuk });
      k.box(0.13, 0.105, 0.11, enamel(noseHex), 0, 0.065, 0.13, { parent: tuk });
      k.box(0.21, 0.018, 0.31, paint(0x1d2228, 0.55), 0, 0.23, -0.01, { parent: tuk });
      for (const sx of [-0.09, 0.09]) for (const sz of [-0.13, 0.1]) k.box(0.009, 0.095, 0.009, steel(), sx, 0.145, sz, { parent: tuk });
      for (const [wx, wz] of [[0, 0.17], [-0.095, -0.11], [0.095, -0.11]]) k.sphere(0.038, paint(0x111111, 0.8), wx, 0.038, wz, { parent: tuk, sx: 0.55, seg: 10, rings: 6 });
      k.box(0.038, 0.024, 0.012, nightGlow(0x553311, { peak: 2.2, color: 0xffe39a }), 0, 0.095, 0.19, { parent: tuk });
    };
    buildTukTuk(-0.18, 0.66, Math.PI + 0.28, 0x2e9e5b, 0xf4c20d);
    buildTukTuk(0.14, 0.72, Math.PI - 0.18, 0x2563eb, 0xf8fafc);

    // Striped shelter awning behind the stand + glowing yellow TAXI / broken-meter sign.
    k.box(0.54, 0.02, 0.22, paint(0xf4c20d, 0.55), -0.06, 0.29, 0.9, { rx: 0.14 });
    for (const sx of [-0.28, 0.16]) k.cyl(0.009, 0.28, darkBrass(), sx, 0.018, 0.92, { seg: 6 });
    k.cyl(0.009, 0.34, darkBrass(), 0.34, 0.018, 0.5, { seg: 6 });
    const sign = k.box(0.14, 0.09, 0.016, nightGlow(0x6e5408, { base: 0.35, peak: 1.8, color: 0xffd54a }), 0.34, 0.3, 0.5);
    sign.userData.noShadowCast = true;
    ctx.anchors.lamps.push({ position: ctx.toWorld(-0.06, 0.27, 0.88) });
  },
  currencyExchange(k, ctx) {
    // Patch 8: Sleek travertine & glass Forex Exchange Pavilion with glowing ticker & gold coins.
    k.box(0.78, 0.02, 0.56, stone([202, 194, 178]), 0, 0, 0.68);
    k.box(0.48, 0.25, 0.26, litWindows(0xf2efe8, 4, 1), 0, 0.02, 0.72);
    k.box(0.58, 0.028, 0.36, darkBrass(), 0, 0.27, 0.7);
    const sign = k.box(0.46, 0.1, 0.022, nightGlow(0x112422, { base: 0.4, peak: 1.8, color: 0x5eead4 }), 0, 0.32, 0.56);
    sign.userData.noShadowCast = true;
    for (let i = 0; i < 3; i += 1) k.cyl(0.042, 0.012, gold(), -0.12 + i * 0.12, 0.42, 0.57, { rx: Math.PI / 2, seg: 16 });
    ctx.anchors.lamps.push({ position: ctx.toWorld(0, 0.25, 0.54) });
  },
  souvenirDuty(k, ctx) {
    // Patch 8: World Bazaar Market Plaza with 3 vibrant striped stalls, crates & warm lanterns.
    k.box(0.96, 0.018, 0.56, stone([190, 178, 158]), 0, 0, 0.68);
    for (const [i, hex] of [0xd62828, 0x2a6fd6, 0xf4b400].entries()) {
      const x = -0.3 + i * 0.3;
      k.box(0.24, 0.12, 0.18, paint(0x8a5a34, 0.75), x, 0.018, 0.72);
      k.prism([[-0.145, 0], [0.145, 0], [0, 0.09]], 0.22, enamel(hex), x, 0.24, 0.72);
      for (const cx of [-1, 1]) for (const cz of [-1, 1]) k.cyl(0.007, 0.23, darkBrass(), x + cx * 0.11, 0.018, 0.72 + cz * 0.08, { seg: 4 });
      k.sphere(0.028, gold(), x - 0.04, 0.15, 0.7);
      k.sphere(0.024, enamel([0xf4b400, 0x2e9e5b, 0xfb7185][i]), x + 0.045, 0.145, 0.7);
    }
    ctx.anchors.lamps.push({ position: ctx.toWorld(0, 0.26, 0.64) });
  },
  clinic(k, ctx) {
    // Patch 8: Medevac Air-Rescue Station with red cross clinic, fenced H helipad & twin-rotor chopper.
    k.box(0.98, 0.018, 0.68, stone([186, 190, 194]), 0, 0, 0.78);
    k.box(0.46, 0.24, 0.32, litWindows(0xf6f8fa, 4, 2), -0.22, 0.018, 0.76);
    k.box(0.5, 0.024, 0.36, paint(0xe2e8f0, 0.4), -0.22, 0.258, 0.76);
    const crossMat = nightGlow(0x991b1b, { base: 0.4, peak: 1.6, color: 0xff3b30 });
    k.box(0.11, 0.032, 0.024, crossMat, -0.22, 0.31, 0.6);
    k.box(0.032, 0.11, 0.024, crossMat, -0.22, 0.31, 0.6);
    // Concrete helipad with yellow ring & painted H.
    const hx = 0.26;
    const hz = 0.84;
    k.cyl(0.22, 0.02, paint(0x3a4048, 0.85), hx, 0.018, hz, { seg: 24 });
    k.box(0.022, 0.005, 0.14, paint(0xf4c20d, 0.5), hx - 0.045, 0.038, hz);
    k.box(0.022, 0.005, 0.14, paint(0xf4c20d, 0.5), hx + 0.045, 0.038, hz);
    k.box(0.1, 0.005, 0.022, paint(0xf4c20d, 0.5), hx, 0.038, hz);
    // Detailed medevac rescue helicopter with skids and spinning rotor.
    const heli = k.group(hx, 0.04, hz, { ry: 0.55 });
    for (const sx of [-0.045, 0.045]) k.box(0.008, 0.008, 0.16, steel(), sx, 0.008, 0, { parent: heli });
    k.sphere(0.068, enamel(0xd62828), 0, 0.065, 0.01, { parent: heli, sz: 1.55 });
    k.box(0.022, 0.024, 0.2, paint(0xf4f6f8, 0.4), 0, 0.075, -0.14, { parent: heli });
    k.box(0.01, 0.07, 0.045, enamel(0xd62828), 0, 0.1, -0.24, { parent: heli });
    const rotor = k.box(0.36, 0.005, 0.016, darkBrass(), 0, 0.145, 0, { parent: heli });
    k.dynamic(rotor);
    k.onUpdate((time) => {
      rotor.rotation.y = time * 2.2;
    });
    ctx.anchors.lamps.push({ position: ctx.toWorld(-0.22, 0.24, 0.56) });
  },
  card(k, ctx) {
    const teal = ctx.tile.deck === 'boardingPass';
    const accent = new THREE.Color(teal ? PALETTE.boardingPass : PALETTE.travelDiary).getHex();
    k.box(0.7, 0.02, 0.54, stone([198, 190, 174]), 0, 0, 0.7);
    if (teal) {
      // Boarding Pass Smart-Gate Lounge: twin glowing check-in kiosks under a curved canopy.
      for (const sx of [-0.14, 0.14]) {
        k.box(0.16, 0.3, 0.12, paint(0x0f3b38, 0.5), sx, 0.02, 0.68);
        const screen = k.box(0.11, 0.09, 0.008, nightGlow(0x0f3b38, { base: 0.6, peak: 1.8, color: accent }), sx, 0.19, 0.616);
        screen.userData.noShadowCast = true;
      }
      k.box(0.56, 0.022, 0.34, enamel(accent), 0, 0.37, 0.68);
      for (const sx of [-0.24, 0.24]) k.cyl(0.01, 0.35, steel(), sx, 0.02, 0.8, { seg: 8 });
    } else {
      // Travel Diary Vintage Rotunda Newsstand with brass awning & spinning postcard carousel.
      k.cyl(0.22, 0.06, stone([176, 166, 148]), 0, 0.02, 0.7, { seg: 16 });
      k.cyl(0.015, 0.38, brass(), 0, 0.08, 0.7, { seg: 8 });
      const rack = k.group(0, 0.16, 0.7);
      k.dynamic(rack);
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        k.box(0.12, 0.22, 0.006, paint([0xe8b75a, 0xf4e3c1, 0x5eead4, 0xfb7185][i], 0.75), Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06, { parent: rack, ry: -a + Math.PI / 2 });
      }
      k.cone(0.28, 0.1, enamel(accent), 0, 0.45, 0.7, { seg: 12 });
      k.onUpdate((time) => {
        rack.rotation.y = time * 0.35;
      });
    }
    ctx.anchors.lamps.push({ position: ctx.toWorld(0, 0.35, 0.66) });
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
