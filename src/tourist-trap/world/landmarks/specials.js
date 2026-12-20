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
   single parked tuk-tuk that public/models/props/tuk_tuk.glb can replace;
   the Customs Bust boom is hinged at its post and lifts 0° → 75°.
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

function airliner(k, accent, x, y, z, ry) {
  const g = k.group(x, y, z, { ry });
  const white = paint(0xf4f6f8, 0.4);
  k.cyl(0.035, 0.42, white, 0, 0.05, 0, { parent: g, rx: Math.PI / 2, seg: 10 });
  k.cone(0.035, 0.07, white, 0, 0.05, 0.21, { parent: g, rx: Math.PI / 2, seg: 10 });
  k.box(0.5, 0.012, 0.09, white, 0, 0.04, 0.02, { parent: g });
  k.box(0.16, 0.01, 0.05, white, 0, 0.06, -0.19, { parent: g });
  k.box(0.012, 0.09, 0.07, paint(accent, 0.5), 0, 0.07, -0.19, { parent: g });
  for (const sx of [-0.13, 0.13]) k.cyl(0.018, 0.06, steel(), sx, 0.03, 0.04, { parent: g, rx: Math.PI / 2, seg: 8 });
  return g;
}

function airport(tile, k, ctx) {
  const accent = AIRLINE[tile.airportId] ?? 0x5eead4;
  const apron = paint(0x6b6f75, 0.9);
  k.box(1.25, 0.012, 2.6, apron, 0, 0, 1.45);
  // Runway with centre-line dashes, running out into the ring.
  k.box(0.26, 0.016, 2.3, paint(0x2f3237, 0.9), 0.35, 0, 1.6);
  for (let i = 0; i < 10; i += 1) k.box(0.02, 0.018, 0.1, paint(0xf2f2f2), 0.35, 0, 0.6 + i * 0.22);
  for (let i = 0; i < 12; i += 1) {
    const z = 0.5 + i * 0.2;
    ctx.anchors.runways.push({ position: ctx.toWorld(0.21, 0.03, z), order: i, site: tile.index });
    ctx.anchors.runways.push({ position: ctx.toWorld(0.49, 0.03, z), order: i, site: tile.index });
  }
  // Terminal and control tower.
  k.box(0.62, 0.16, 0.3, litWindows(0xdfe6ec, 8, 2), -0.28, 0, 0.55);
  const roofGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.64, 16, 1, false, -Math.PI / 2, Math.PI);
  roofGeo.rotateZ(Math.PI / 2);
  roofGeo.scale(1, 0.18, 0.45);
  const roof = new THREE.Mesh(roofGeo, paint(0xc9d1d9, 0.4, 0.4));
  roof.position.set(-0.28, 0.16, 0.55);
  k.root.add(roof);
  k.cyl(0.03, 0.55, paint(0xe8ecef), -0.5, 0, 0.95, { rt: 0.025, seg: 10 });
  k.cyl(0.075, 0.08, litWindows(0x8fb3c8, 6, 1), -0.5, 0.55, 0.95, { rt: 0.09, seg: 10 });
  k.cone(0.09, 0.05, paint(0x3a4048), -0.5, 0.63, 0.95, { seg: 10 });
  ctx.anchors.beacons.push({ position: ctx.toWorld(-0.5, 0.72, 0.95), color: 0x7cfc9a });
  airliner(k, accent, -0.18, 0, 1.1, Math.PI * 0.85);
  airliner(k, accent, 0.35, 0.02, 2.3, Math.PI);
  if (tile.airportId === 'SIN') {
    // The Jewel: a glass torus-dome around the Rain Vortex.
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass());
    dome.scale.set(1, 0.6, 1);
    dome.position.set(-0.3, 0.0, 1.55);
    k.root.add(dome);
    k.dynamic(dome);
    const frame = new THREE.Mesh(new THREE.SphereGeometry(0.281, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5c6870, wireframe: true }));
    frame.scale.set(1, 0.6, 1);
    frame.position.copy(dome.position);
    k.root.add(frame);
    k.dynamic(frame);
    const vortex = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.17, 12, 1, true), fallsMaterial());
    vortex.position.set(-0.3, 0.085, 1.55);
    k.root.add(vortex);
    k.dynamic(vortex);
    k.cyl(0.2, 0.02, foliage(0x2f7a3a), -0.3, 0, 1.55, { seg: 16 });
  }
}

const CORNERS = {
  departureGate(k) {
    const m = marble();
    k.box(1.2, 0.02, 1.2, stone([190, 182, 170]), 0, 0, 0.8);
    for (const x of [-0.3, 0.3]) k.box(0.14, 0.7, 0.14, m, x, 0, 0.7);
    k.box(0.8, 0.14, 0.18, m, 0, 0.7, 0.7);
    // The departures board, ticking over.
    const board = k.box(0.44, 0.12, 0.02, nightGlow(0x111418, { base: 0.4, peak: 1.4, color: 0xffc14d }), 0, 0.54, 0.62);
    board.userData.noShadowCast = true;
    for (const [i, hex] of [0x5eead4, 0xfb7185, 0xfbbf24, 0x60a5fa].entries()) {
      k.cyl(0.006, 0.4, darkBrass(), -0.45 + i * 0.3, 0, 1.1, { seg: 6 });
      k.box(0.1, 0.06, 0.004, enamel(hex), -0.4 + i * 0.3, 0.32, 1.1);
    }
    k.box(1.0, 0.22, 0.3, litWindows(0xe6edf2, 8, 2), 0, 0, 1.35);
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
  teleferico(k) {
    k.box(0.7, 0.02, 0.6, stone([180, 170, 156]), 0, 0, 0.75);
    k.box(0.5, 0.22, 0.3, litWindows(0xdfe3ea, 4, 1), 0, 0, 1.05);
    k.box(0.62, 0.04, 0.42, paint(0xc0392b, 0.5), 0, 0.22, 1.02);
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
  taxi(k, ctx) {
    // Patch 3: one parked tuk-tuk right at the tile edge (public/models/props/tuk_tuk.glb replaces it).
    const tuk = ctx.propSlot('tuk_tuk', k.group(-0.04, 0, 0.6, { ry: Math.PI + 0.35 }));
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
