/* ============================================================================
   TOURIST TRAP — BRUSHED-BRASS TOKENS (Section 7)
   Eleven small brass pieces, each standing on a coloured enamel rim base:
   Mini Tuk-Tuk · Vintage Biplane · Classic Film Camera · Stickered Leather
   Trunk · Compass Rose · Hot Air Balloon · Alpine Gondola Cabin · Classic
   Vespa, and (Patch 4A) Sporty Motorcycle · SBB Train Wagon · Alfa Romeo
   Stelvio Quadrifoglio, with the Vespa rebuilt in finer detail. Built from primitives at ~0.5 units tall, so the monuments tower.
   Every model faces local +Z (its direction of travel).
   ============================================================================ */

import * as THREE from 'three';
import { brass, brassTwoSided, darkBrass, enamel, gold, paint } from '../materials.js';

const TOKEN_HEIGHT = 0.5;

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

function wheel(r, w, mat = darkBrass()) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), mat);
  m.rotation.z = Math.PI / 2;
  return m;
}

/** Thin brass stand for flying tokens (biplane, balloon). */
function stand(height) {
  return mesh(new THREE.CylinderGeometry(0.018, 0.026, height, 8), darkBrass(), 0, height / 2, 0);
}

const BUILDERS = {
  'tuk-tuk'(g) {
    const B = brass();
    g.add(mesh(new THREE.BoxGeometry(0.24, 0.13, 0.34), B, 0, 0.13, -0.02));
    const nose = mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.12, 12), B, 0, 0.13, 0.19);
    nose.rotation.x = Math.PI / 2;
    g.add(nose);
    g.add(mesh(new THREE.BoxGeometry(0.28, 0.025, 0.36), darkBrass(), 0, 0.37, -0.03));
    for (const [x, z] of [[-0.12, 0.12], [0.12, 0.12], [-0.12, -0.18], [0.12, -0.18]]) g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), B, x, 0.28, z));
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.06, 0.08), paint(0x3a2a20, 0.7), 0, 0.22, -0.1));
    const front = wheel(0.055, 0.04);
    front.position.set(0, 0.06, 0.2);
    const rl = wheel(0.06, 0.04);
    rl.position.set(-0.13, 0.06, -0.12);
    const rr = rl.clone();
    rr.position.x = 0.13;
    g.add(front, rl, rr);
    g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), B, 0, 0.28, 0.17));
    g.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6), B, 0, 0.36, 0.17).rotateZ(Math.PI / 2));
  },

  biplane(g) {
    const B = brass();
    g.add(stand(0.22));
    const body = new THREE.Group();
    body.position.y = 0.3;
    const fuselage = mesh(new THREE.CylinderGeometry(0.05, 0.025, 0.42, 12), B);
    fuselage.rotation.x = Math.PI / 2;
    body.add(fuselage);
    body.add(mesh(new THREE.BoxGeometry(0.52, 0.014, 0.1), B, 0, 0.07, 0.04));
    body.add(mesh(new THREE.BoxGeometry(0.48, 0.014, 0.09), B, 0, -0.04, 0.05));
    for (const x of [-0.18, 0.18]) for (const z of [0.01, 0.08]) body.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.11, 5), darkBrass(), x, 0.015, z));
    body.add(mesh(new THREE.BoxGeometry(0.16, 0.01, 0.05), B, 0, 0, -0.19));
    body.add(mesh(new THREE.BoxGeometry(0.01, 0.07, 0.06), B, 0, 0.035, -0.19));
    const spinner = mesh(new THREE.ConeGeometry(0.03, 0.05, 10), gold(), 0, 0, 0.235);
    spinner.rotation.x = Math.PI / 2;
    body.add(spinner);
    const prop = mesh(new THREE.BoxGeometry(0.2, 0.022, 0.008), darkBrass(), 0, 0, 0.215);
    prop.name = 'propeller';
    body.add(prop);
    body.add(mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), darkBrass(), 0, 0.045, 0.02).rotateX(Math.PI / 2));
    g.add(body);
    g.userData.spin = prop;
  },

  'film-camera'(g) {
    const B = brass();
    g.add(mesh(new THREE.BoxGeometry(0.34, 0.2, 0.13), B, 0, 0.17, 0));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.09, 0.135), paint(0x2a1f18, 0.6), 0, 0.15, 0));
    const lens = mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.12, 20), darkBrass(), 0, 0.16, 0.12);
    lens.rotation.x = Math.PI / 2;
    g.add(lens);
    const glass = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 20), new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.6, roughness: 0.05 }), 0, 0.16, 0.185);
    glass.rotation.x = Math.PI / 2;
    g.add(glass);
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.06, 0.09), B, 0, 0.3, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), gold(), -0.11, 0.285, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 12), gold(), 0.11, 0.285, 0));
  },

  'leather-trunk'(g) {
    const B = brass();
    g.add(mesh(new THREE.BoxGeometry(0.36, 0.22, 0.22), B, 0, 0.17, 0));
    for (const x of [-0.11, 0.11]) g.add(mesh(new THREE.BoxGeometry(0.035, 0.225, 0.225), darkBrass(), x, 0.17, 0));
    g.add(mesh(new THREE.BoxGeometry(0.365, 0.02, 0.225), darkBrass(), 0, 0.25, 0));
    const handle = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 14, Math.PI), darkBrass(), 0, 0.28, 0);
    g.add(handle);
    // Travel stickers in enamel.
    const stickers = [
      [0xe76f51, -0.06, 0.2],
      [0x2a9d8f, 0.05, 0.12],
      [0xe9c46a, 0.0, 0.22],
    ];
    for (const [hex, x, y] of stickers) {
      const s = mesh(new THREE.CircleGeometry(0.032, 14), enamel(hex), x, y, 0.111);
      g.add(s);
    }
    g.add(mesh(new THREE.PlaneGeometry(0.06, 0.04), enamel(0x264653), 0.155, 0.14, 0.111));
  },

  'compass-rose'(g) {
    const B = brass();
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.08, 12), darkBrass(), 0, 0.1, 0));
    const ring = mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 32), B, 0, 0.3, 0);
    g.add(ring);
    const star = new THREE.Shape();
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 4 === 0 ? 0.15 : i % 2 === 0 ? 0.09 : 0.045;
      const x = Math.sin(a) * r;
      const y = Math.cos(a) * r;
      if (i === 0) star.moveTo(x, y);
      else star.lineTo(x, y);
    }
    const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.02, bevelEnabled: false });
    starGeo.translate(0, 0, -0.01);
    g.add(mesh(starGeo, gold(), 0, 0.3, 0));
    g.add(mesh(new THREE.SphereGeometry(0.02, 10, 8), enamel(0xc0392b), 0, 0.3, 0.015));
  },

  'hot-air-balloon'(g) {
    const B = brass();
    g.add(stand(0.1));
    const pts = [];
    for (let i = 0; i <= 16; i += 1) {
      const t = i / 16;
      const y = t * 0.32;
      const r = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.16 * (t < 0.15 ? t / 0.15 * 0.5 + 0.5 : 1);
      pts.push(new THREE.Vector2(Math.max(0.03, r), y));
    }
    pts.push(new THREE.Vector2(0.001, 0.33));
    const env = mesh(new THREE.LatheGeometry(pts, 20), B, 0, 0.2, 0);
    g.add(env);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rope = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.11, 4), darkBrass(), Math.cos(a) * 0.04, 0.17, Math.sin(a) * 0.04);
      g.add(rope);
    }
    g.add(mesh(new THREE.BoxGeometry(0.08, 0.06, 0.08), darkBrass(), 0, 0.11, 0));
    g.userData.bob = env;
  },

  'gondola-cabin'(g) {
    const B = brass();
    g.add(mesh(new THREE.BoxGeometry(0.28, 0.24, 0.22), B, 0, 0.16, 0));
    const glass = new THREE.MeshStandardMaterial({ color: 0x1c2a36, metalness: 0.5, roughness: 0.1 });
    g.add(mesh(new THREE.BoxGeometry(0.24, 0.1, 0.225), glass, 0, 0.21, 0));
    g.add(mesh(new THREE.BoxGeometry(0.285, 0.1, 0.18), glass, 0, 0.21, 0));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.03, 0.24), darkBrass(), 0, 0.295, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), darkBrass(), 0, 0.38, 0));
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), darkBrass(), 0, 0.45, 0));
    const pulley = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), gold(), 0, 0.47, 0);
    pulley.rotation.x = Math.PI / 2;
    g.add(pulley);
  },

  // Patch 4A: the Vespa rebuilt with the rounded side cowls, leg shield, floorboard and chrome headset.
  vespa(g) {
    const B = brass();
    const body = mesh(new THREE.SphereGeometry(0.12, 18, 12), B, 0, 0.15, -0.08);
    body.scale.set(0.82, 0.72, 1.3);
    g.add(body);
    for (const x of [-0.065, 0.065]) {
      const cowl = mesh(new THREE.SphereGeometry(0.075, 14, 10), B, x, 0.14, -0.1);
      cowl.scale.set(0.62, 0.82, 1.25);
      g.add(cowl);
    }
    g.add(mesh(new THREE.BoxGeometry(0.17, 0.008, 0.1), darkBrass(), 0, 0.1, -0.1)); // cowl seam
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.02, 0.17), darkBrass(), 0, 0.075, 0.06)); // floorboard
    g.add(mesh(new THREE.CylinderGeometry(0.078, 0.062, 0.22, 16, 1, true, -Math.PI / 2, Math.PI), brassTwoSided(), 0, 0.19, 0.14)); // leg shield
    const guard = mesh(new THREE.SphereGeometry(0.068, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), B, 0, 0.08, 0.17);
    guard.scale.set(0.62, 0.8, 1);
    g.add(guard);
    g.add(mesh(new THREE.BoxGeometry(0.085, 0.035, 0.18), paint(0x3a2a20, 0.6), 0, 0.245, -0.07)); // saddle
    g.add(mesh(new THREE.BoxGeometry(0.08, 0.008, 0.06), darkBrass(), 0, 0.235, -0.2)); // rear rack
    g.add(mesh(new THREE.BoxGeometry(0.03, 0.02, 0.01), enamel(0xd62828), 0, 0.17, -0.237)); // tail lamp
    g.add(mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.14, 8), darkBrass(), 0, 0.29, 0.15)); // steering column
    const headset = mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.08, 14), B, 0, 0.365, 0.15);
    headset.rotation.x = Math.PI / 2;
    g.add(headset);
    g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.21, 6), darkBrass(), 0, 0.37, 0.14).rotateZ(Math.PI / 2)); // bars
    for (const x of [-0.1, 0.1]) g.add(mesh(new THREE.SphereGeometry(0.012, 8, 6), gold(), x, 0.37, 0.14)); // grips
    g.add(mesh(new THREE.SphereGeometry(0.024, 12, 8), gold(), 0, 0.37, 0.19)); // headlamp
    for (const x of [-0.07, 0.07]) {
      g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 5), darkBrass(), x, 0.4, 0.135));
      g.add(mesh(new THREE.SphereGeometry(0.013, 8, 6), gold(), x, 0.435, 0.135)); // mirrors
    }
    for (const [z, r] of [[0.17, 0.055], [-0.15, 0.058]]) {
      const w = wheel(r, 0.04);
      w.position.set(0, r, z);
      const hub = wheel(r * 0.45, 0.044, gold());
      hub.position.set(0, r, z);
      g.add(w, hub);
    }
  },

  // Patch 4A: a sporty motorcycle: full fairing, tank, raised tail, clip-on bars and a gold exhaust.
  'sport-motorcycle'(g) {
    const B = brass();
    for (const z of [0.165, -0.16]) {
      const w = wheel(0.075, 0.034);
      w.position.set(0, 0.075, z);
      const hub = wheel(0.032, 0.038, gold());
      hub.position.set(0, 0.075, z);
      g.add(w, hub);
    }
    g.add(mesh(new THREE.BoxGeometry(0.075, 0.085, 0.15), darkBrass(), 0, 0.12, 0)); // engine block
    const tank = mesh(new THREE.SphereGeometry(0.07, 16, 10), B, 0, 0.205, 0.02);
    tank.scale.set(0.85, 0.7, 1.35);
    g.add(tank);
    const fairing = mesh(new THREE.ConeGeometry(0.068, 0.17, 4), B, 0, 0.18, 0.12);
    fairing.rotation.x = Math.PI / 2;
    fairing.rotation.y = Math.PI / 4;
    fairing.scale.set(0.9, 1, 0.75);
    g.add(fairing);
    const screen = mesh(new THREE.BoxGeometry(0.07, 0.05, 0.006), new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.6, roughness: 0.08 }), 0, 0.235, 0.1);
    screen.rotation.x = -0.75;
    g.add(screen);
    g.add(mesh(new THREE.SphereGeometry(0.02, 10, 8), gold(), 0, 0.19, 0.205)); // headlight
    for (const side of [-1, 1]) {
      g.add(mesh(new THREE.BoxGeometry(0.008, 0.07, 0.12), B, side * 0.042, 0.15, 0.08)); // fairing flanks
      const fork = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), darkBrass(), side * 0.028, 0.145, 0.15);
      fork.rotation.x = -0.32;
      g.add(fork);
    }
    g.add(mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.15, 6), darkBrass(), 0, 0.225, 0.11).rotateZ(Math.PI / 2)); // clip-ons
    g.add(mesh(new THREE.BoxGeometry(0.06, 0.022, 0.11), paint(0x2a1f18, 0.6), 0, 0.23, -0.07)); // seat
    const tail = mesh(new THREE.ConeGeometry(0.042, 0.13, 4), B, 0, 0.24, -0.16);
    tail.rotation.x = -Math.PI / 2 + 0.2;
    tail.rotation.y = Math.PI / 4;
    tail.scale.set(0.9, 1, 0.6);
    g.add(tail);
    g.add(mesh(new THREE.BoxGeometry(0.024, 0.012, 0.006), enamel(0xd62828), 0, 0.235, -0.225)); // tail light
    const arm = mesh(new THREE.BoxGeometry(0.05, 0.02, 0.17), darkBrass(), 0, 0.09, -0.08);
    arm.rotation.x = -0.12;
    g.add(arm);
    const pipe = mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.15, 10), gold(), 0.05, 0.135, -0.1);
    pipe.rotation.x = Math.PI / 2 - 0.35;
    g.add(pipe);
  },

  // Patch 4A: a Swiss passenger coach on a stretch of track, with a red enamel band.
  'sbb-wagon'(g) {
    const B = brass();
    const D = darkBrass();
    for (const x of [-0.07, 0.07]) g.add(mesh(new THREE.BoxGeometry(0.012, 0.012, 0.46), D, x, 0.006, 0));
    for (let i = 0; i < 6; i += 1) g.add(mesh(new THREE.BoxGeometry(0.2, 0.008, 0.026), paint(0x3a2a20, 0.85), 0, 0.002, -0.2 + i * 0.08));
    for (const bz of [-0.13, 0.13]) {
      g.add(mesh(new THREE.BoxGeometry(0.15, 0.035, 0.12), D, 0, 0.06, bz));
      for (const dz of [-0.04, 0.04]) {
        for (const x of [-0.07, 0.07]) {
          const w = wheel(0.032, 0.018);
          w.position.set(x, 0.044, bz + dz);
          g.add(w);
        }
      }
    }
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.17, 0.44), B, 0, 0.175, 0)); // coach body (0.09 … 0.26)
    const r = 0.1 / Math.sin(0.9);
    const roof = mesh(new THREE.CylinderGeometry(r, r, 0.44, 24, 1, false, Math.PI - 0.9, 1.8), B, 0, 0.26 - r * Math.cos(0.9), 0);
    roof.rotation.x = Math.PI / 2;
    g.add(roof);
    g.add(mesh(new THREE.BoxGeometry(0.204, 0.024, 0.44), enamel(0xd52b1e), 0, 0.12, 0)); // red band
    const glass = new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.6, roughness: 0.08 });
    g.add(mesh(new THREE.BoxGeometry(0.203, 0.055, 0.34), glass, 0, 0.2, 0)); // window band
    for (let i = 0; i <= 5; i += 1) g.add(mesh(new THREE.BoxGeometry(0.207, 0.058, 0.008), B, 0, 0.2, -0.17 + i * 0.068));
    for (const z of [-0.196, 0.196]) g.add(mesh(new THREE.BoxGeometry(0.206, 0.13, 0.005), D, 0, 0.17, z)); // door seams
    for (const z of [-0.222, 0.222]) {
      g.add(mesh(new THREE.BoxGeometry(0.07, 0.12, 0.006), D, 0, 0.17, z)); // end doors
      for (const x of [-0.065, 0.065]) {
        const buffer = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.025, 10), gold(), x, 0.1, z + Math.sign(z) * 0.012);
        buffer.rotation.x = Math.PI / 2;
        g.add(buffer);
      }
    }
    // a small white cross on the red band (Switzerland)
    for (const x of [-0.103, 0.103]) {
      g.add(mesh(new THREE.BoxGeometry(0.002, 0.016, 0.005), enamel(0xffffff), x, 0.12, 0.12));
      g.add(mesh(new THREE.BoxGeometry(0.002, 0.005, 0.016), enamel(0xffffff), x, 0.12, 0.12));
    }
  },

  // Patch 4A: a sporty SUV: muscular body, sloping glasshouse, the triangular grille and four gold tailpipes.
  'alfa-stelvio'(g) {
    const B = brass();
    const D = darkBrass();
    g.add(mesh(new THREE.BoxGeometry(0.22, 0.1, 0.42), B, 0, 0.115, 0)); // body (0.065 … 0.165)
    const hood = mesh(new THREE.BoxGeometry(0.21, 0.03, 0.14), B, 0, 0.17, 0.13);
    hood.rotation.x = 0.13;
    g.add(hood);
    const glass = new THREE.MeshStandardMaterial({ color: 0x223344, metalness: 0.6, roughness: 0.08 });
    // a four-sided frustum turned square-on, then stretched into a sloping glasshouse
    const cabin = mesh(new THREE.CylinderGeometry(0.115, 0.15, 0.085, 4, 1).rotateY(Math.PI / 4), glass, 0, 0.205, -0.045);
    cabin.scale.set(0.95, 1, 1.13);
    g.add(cabin);
    const roof = mesh(new THREE.BoxGeometry(0.16, 0.016, 0.17), B, 0, 0.253, -0.05);
    g.add(roof);
    for (const x of [-0.07, 0.07]) g.add(mesh(new THREE.BoxGeometry(0.008, 0.008, 0.15), D, x, 0.265, -0.05)); // roof rails
    g.add(mesh(new THREE.BoxGeometry(0.15, 0.01, 0.03), D, 0, 0.255, -0.15)); // spoiler
    // the triangular shield grille and the side intakes
    const shield = new THREE.Shape();
    shield.moveTo(-0.03, 0.03);
    shield.lineTo(0.03, 0.03);
    shield.lineTo(0, -0.035);
    shield.closePath();
    g.add(mesh(new THREE.ShapeGeometry(shield), gold(), 0, 0.12, 0.2105));
    for (const x of [-0.07, 0.07]) {
      g.add(mesh(new THREE.BoxGeometry(0.06, 0.025, 0.006), D, x, 0.1, 0.21)); // intakes
      g.add(mesh(new THREE.BoxGeometry(0.05, 0.012, 0.006), gold(), x * 1.15, 0.15, 0.21)); // headlights
      g.add(mesh(new THREE.BoxGeometry(0.05, 0.012, 0.006), enamel(0xd62828), x * 1.15, 0.15, -0.21)); // tail lights
    }
    // four-leaf badge on each front wing
    for (const x of [-0.1105, 0.1105]) {
      for (const [dy, dz] of [[0.011, 0], [-0.011, 0], [0, 0.011], [0, -0.011]]) {
        const leaf = mesh(new THREE.CircleGeometry(0.009, 10), enamel(0x1f8a4c), x, 0.13 + dy, 0.12 + dz);
        leaf.rotation.y = Math.sign(x) * Math.PI / 2;
        g.add(leaf);
      }
    }
    for (const x of [-0.075, -0.045, 0.045, 0.075]) {
      const pipe = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.02, 10), gold(), x, 0.075, -0.215);
      pipe.rotation.x = Math.PI / 2;
      g.add(pipe);
    }
    for (const x of [-0.11, 0.11]) {
      for (const z of [-0.14, 0.14]) {
        const w = wheel(0.065, 0.05);
        w.position.set(x, 0.065, z);
        const rim = wheel(0.04, 0.054, gold());
        rim.position.set(x, 0.065, z);
        g.add(w, rim);
      }
    }
  },
};

/**
 * @param {string} tokenId one of data/tokens.js
 * @param {string} colorHex enamel rim colour (the player's colour)
 * @returns {THREE.Group} model standing on its base, ~TOKEN_HEIGHT tall
 */
export function buildToken(tokenId, colorHex) {
  const root = new THREE.Group();
  root.name = `token-${tokenId}`;
  const base = new THREE.Group();
  const rim = mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 28), enamel(colorHex), 0, 0.03, 0);
  const plate = mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.02, 28), brass(), 0, 0.07, 0);
  base.add(rim, plate);
  root.add(base);
  const model = new THREE.Group();
  model.position.y = 0.08;
  (BUILDERS[tokenId] || BUILDERS['compass-rose'])(model);
  root.add(model);
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  root.userData.model = model;
  root.userData.spin = model.userData.spin || null;
  root.userData.bob = model.userData.bob || null;
  return root;
}

export { TOKEN_HEIGHT };
