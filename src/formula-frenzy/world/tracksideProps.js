/* ============================================================================
   FORMULA FRENZY — CHARACTERFUL TRACKSIDE MINIATURES & CORNER SIGNBOARDS
   Every section gets:
   1. A crisp motorsport corner signboard painted with the exact circuit/tile
      name & tier color facing cleanly toward the track (readable in 1st/3rd POV!)
   2. A distinct, proportional miniature sculpture grounded cleanly on the
      manicured green strip between the kerb (6.1u) and the barricade (13.35u).
   ============================================================================ */

import * as THREE from 'three';
import { FORMULA_BOARD } from '../engine/boardBuilder.js';
import { getTerrainHeight } from './terrain.js';

function createSignboardTexture(tile) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0f141e';
  ctx.fillRect(0, 0, 256, 96);

  // Top tier color bar
  ctx.fillStyle = tile.color || '#5eead4';
  ctx.fillRect(0, 0, 256, 18);

  // Subtle white motorsport border
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 92);

  // Bold readable circuit/tile name
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (tile.shortName || tile.name).toUpperCase().slice(0, 15);
  ctx.fillText(label, 128, 50);

  // Subtitle (country or type)
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 15px monospace';
  const sub = tile.country
    ? `${tile.country.toUpperCase()} · $${tile.price}`
    : tile.price
      ? `$${tile.price}`
      : `#${tile.index}`;
  ctx.fillText(sub, 128, 78);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildCornerSignboard(tile) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.6, roughness: 0.4 });
  for (const sx of [-1.15, 1.15]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.1, 6), postMat);
    leg.position.set(sx, 0.55, 0);
    g.add(leg);
  }
  const boardTex = createSignboardTexture(tile);
  const frontMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 });
  const backMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 1.05, 0.12),
    [backMat, backMat, backMat, backMat, frontMat, frontMat]
  );
  panel.position.y = 1.25;
  panel.castShadow = true;
  g.add(panel);
  return g;
}

function buildGasStation() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.55, roughness: 0.3 });
  const fascia = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 });
  const glowBar = new THREE.MeshStandardMaterial({ color: '#7dd3fc', emissive: '#38bdf8', emissiveIntensity: 0.5 });
  const pumpMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });

  // Concrete forecourt pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 2.4), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 }));
  pad.position.y = 0.07;
  g.add(pad);

  for (const sx of [-1.3, 1.3]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.35, 8), steel);
    col.position.set(sx, 1.24, 0);
    col.castShadow = true;
    g.add(col);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.34, 2.2), fascia);
  roof.position.y = 2.52;
  roof.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.66, 0.1, 2.26), glowBar);
  trim.position.y = 2.38;
  g.add(roof, trim);

  for (const px of [-0.55, 0.55]) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.34), pumpMat);
    pump.position.set(px, 0.62, 0);
    pump.castShadow = true;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.38), glowBar);
    screen.position.set(px, 0.88, 0);
    g.add(pump, screen);
  }
  return g;
}

function buildTyreStack() {
  const g = new THREE.Group();
  const rubber = new THREE.MeshStandardMaterial({ color: '#14171f', roughness: 0.9 });
  const rim = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.22 });
  const rackMat = new THREE.MeshStandardMaterial({ color: '#a855f7', roughness: 0.4 });

  const addTyre = (x, y, z, tiltX = Math.PI / 2) => {
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.18, 10, 18), rubber);
    tyre.rotation.x = tiltX;
    tyre.position.set(x, y, z);
    tyre.castShadow = true;
    g.add(tyre);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12), rim);
    hub.position.set(x, y, z);
    if (tiltX === 0) hub.rotation.x = Math.PI / 2;
    g.add(hub);
  };

  // Pit tyre trolley + stacked slicks (kept compact and proportional < gas station!)
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.3), rackMat);
  trolley.position.y = 0.12;
  g.add(trolley);

  addTyre(-0.62, 0.32, 0);
  addTyre(-0.62, 0.68, 0);
  addTyre(-0.62, 1.04, 0);
  addTyre(0.55, 0.32, 0.18);
  addTyre(0.55, 0.68, 0.18);
  addTyre(0.25, 0.56, -0.42, 0.25);
  return g;
}

function buildWindTunnel() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.7, roughness: 0.26 });
  const accent = new THREE.MeshStandardMaterial({ color: '#a855f7', emissive: '#7e22ce', emissiveIntensity: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 1.5), dark);
  base.position.y = 0.18;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.08, 3.0, 18), metal);
  tube.rotation.z = Math.PI / 2;
  tube.position.y = 1.32;
  tube.castShadow = true;
  const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.12, 8, 22), accent);
  intakeRing.rotation.y = Math.PI / 2;
  intakeRing.position.set(-1.48, 1.32, 0);
  const fanCore = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.35, 10), dark);
  fanCore.rotation.z = Math.PI / 2;
  fanCore.position.set(-1.32, 1.32, 0);

  g.add(base, tube, intakeRing, fanCore);
  return g;
}

function buildPaddockPavilion() {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: '#5eead4', roughness: 0.18, metalness: 0.6 });
  const roof = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 2.5), dark);
  base.position.y = 0.12;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.6, 2.0), glass);
  hall.position.y = 1.0;
  hall.castShadow = true;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 2.6), roof);
  deck.position.y = 1.92;
  deck.castShadow = true;
  const parasol = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.38, 8), new THREE.MeshStandardMaterial({ color: '#f43f5e' }));
  parasol.position.set(0.85, 2.75, 0.25);

  g.add(base, hall, deck, parasol);
  return g;
}

function buildRecoveryCrane() {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.42 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const gravel = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.2, 0.14, 14),
    new THREE.MeshStandardMaterial({ color: '#cbb184', roughness: 0.96 })
  );
  gravel.position.y = 0.07;

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 1.15), dark);
  chassis.position.set(-0.2, 0.36, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.78, 1.1), yellow);
  cab.position.set(-0.7, 0.9, 0);
  cab.castShadow = true;
  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.7, 0.24), yellow);
  boom.position.set(0.35, 1.85, 0);
  boom.rotation.z = -0.58;
  boom.castShadow = true;

  g.add(gravel, chassis, cab, boom);
  return g;
}

function buildStewardPost() {
  const g = new THREE.Group();
  const booth = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.45, 1.25),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65 })
  );
  booth.position.set(-0.5, 0.72, 0);
  booth.castShadow = true;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.18, 1.5),
    new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.45 })
  );
  roof.position.set(-0.5, 1.52, 0);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 2.7, 6),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.6 })
  );
  pole.position.set(0.55, 1.35, 0);
  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.62, 0.08),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 })
  );
  flag.position.set(1.08, 2.38, 0);
  g.add(booth, roof, pole, flag);
  return g;
}

function buildRadioAntenna() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.45, 8), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
  base.position.y = 0.22;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.16, 2.4, 8),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.65 })
  );
  mast.position.y = 1.45;
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.82, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.32, side: THREE.DoubleSide })
  );
  dish.position.set(0, 2.6, 0.22);
  dish.rotation.x = Math.PI * 0.65;
  g.add(base, mast, dish);
  return g;
}

function buildScrutineeringBay() {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.18, 1.5),
    new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.55, roughness: 0.35 })
  );
  plate.position.y = 0.09;
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.13, 8, 18, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.4 })
  );
  arch.position.y = 0.2;
  g.add(plate, arch);
  return g;
}

/**
 * Distinct, characterful miniature landmarks tailored per circuit prop type
 * (no generic gray boxes!).
 */
function buildCircuitMiniature(tile) {
  const g = new THREE.Group();
  const accent = new THREE.MeshStandardMaterial({ color: tile.color, roughness: 0.42, metalness: 0.18 });
  const stone = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.58 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
  const glass = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.18, metalness: 0.65 });
  const green = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.8 });

  switch (tile.prop) {
    case 'ferrisWheel': {
      // Suzuka Ferris wheel
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.1, 8, 22), accent);
      rim.position.y = 2.05;
      rim.castShadow = true;
      for (let a = 0; a < 4; a += 1) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.06), stone);
        spoke.position.y = 2.05;
        spoke.rotation.z = (a * Math.PI) / 4;
        g.add(spoke);
      }
      const legA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.14), stone);
      legA.position.set(-0.52, 1.05, 0);
      legA.rotation.z = -0.26;
      const legB = legA.clone();
      legB.position.x = 0.52;
      legB.rotation.z = 0.26;
      g.add(rim, legA, legB);
      break;
    }
    case 'yacht': {
      // Monaco harbour superyacht
      const water = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.1, 16), glass);
      water.position.y = 0.05;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.48, 1.0), stone);
      hull.position.y = 0.34;
      hull.castShadow = true;
      const deck1 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.78), accent);
      deck1.position.set(-0.2, 0.78, 0);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.38, 0.56), dark);
      bridge.position.set(-0.35, 1.18, 0);
      g.add(water, hull, deck1, bridge);
      break;
    }
    case 'castle': {
      // Nürburgring Eifel stone keep
      const keep = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.85, 2.8, 8), stone);
      keep.position.y = 1.4;
      keep.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.95, 8), accent);
      roof.position.y = 3.25;
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.8, 8), stone);
      turret.position.set(0.85, 0.9, 0.25);
      const tRoof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.55, 8), accent);
      tRoof.position.set(0.85, 2.05, 0.25);
      g.add(keep, roof, turret, tRoof);
      break;
    }
    case 'bridgeArch': {
      // Le Mans iconic tyre bridge
      const tyreArch = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.34, 10, 20, Math.PI), dark);
      tyreArch.position.y = 0.15;
      tyreArch.castShadow = true;
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.36, 8, 20, Math.PI * 0.6), accent);
      band.position.y = 0.15;
      band.rotation.z = Math.PI * 0.2;
      g.add(tyreArch, band);
      break;
    }
    case 'skyline': {
      // Singapore triple-tower waterfront hotel with skyboat deck
      for (const sx of [-0.95, 0, 0.95]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.6, 0.72), glass);
        tower.position.set(sx, 1.3, 0);
        tower.castShadow = true;
        g.add(tower);
      }
      const skyBoat = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.26, 0.9), accent);
      skyBoat.position.y = 2.72;
      g.add(skyBoat);
      break;
    }
    case 'marina':
    case 'floodlight':
    case 'tower': {
      // Abu Dhabi / Sakhir / Lusail desert curved shell & timing spire
      const shell = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), glass);
      shell.scale.set(1.25, 0.75, 0.85);
      shell.position.y = 0.1;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 3.1, 10), stone);
      spire.position.set(-0.9, 1.55, 0);
      spire.castShadow = true;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 6, 16), accent);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(-0.9, 2.8, 0);
      g.add(shell, spire, halo);
      break;
    }
    case 'obsTower': {
      // Austin sweeping red-ribbed observation tower
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 3.3, 10), stone);
      stem.position.y = 1.65;
      stem.castShadow = true;
      const sweep = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 6, 16, Math.PI * 0.75), accent);
      sweep.position.set(0.5, 1.7, 0);
      sweep.rotation.z = 0.6;
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.45, 12), glass);
      deck.position.y = 3.25;
      g.add(stem, sweep, deck);
      break;
    }
    case 'stadium':
    case 'grandstand': {
      // Mexico City / Hungaroring amphitheatre bowl
      const bowl = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.42, 8, 20, Math.PI * 1.45), stone);
      bowl.rotation.x = Math.PI / 2;
      bowl.position.y = 0.55;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.14, 6, 20, Math.PI * 1.45), accent);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.98;
      g.add(bowl, rim);
      break;
    }
    case 'oldBanking':
    case 'banking': {
      // Monza / Zandvoort steep historic banked curve sculpture
      const ramp = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.75, 1.4, 16, 1, true, 0, Math.PI * 0.9), stone);
      ramp.position.y = 0.7;
      ramp.rotation.z = 0.32;
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.12, 6, 16, Math.PI * 0.9), accent);
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = 1.25;
      g.add(ramp, stripe);
      break;
    }
    case 'hangar': {
      // Silverstone curved airfield hangar
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.3, 14, 1, false, 0, Math.PI), stone);
      arch.rotation.z = Math.PI / 2;
      arch.position.y = 0.1;
      arch.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.25, 2.45), accent);
      trim.position.y = 0.14;
      g.add(arch, trim);
      break;
    }
    case 'cypress': {
      // Imola Italian park cypresses + stone villa arch
      for (const sx of [-0.95, 0.95]) {
        const tree = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.2, 7), green);
        tree.position.set(sx, 1.1, 0);
        tree.castShadow = true;
        g.add(tree);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.18, 8, 16, Math.PI), accent);
      arch.position.y = 0.9;
      g.add(arch);
      break;
    }
    case 'mountain':
    case 'alps':
    case 'elevation':
    case 'corkscrew': {
      // Spa / Spielberg / Bathurst / Laguna Seca elevation peaks + red/white crest
      const peakA = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.4, 5), stone);
      peakA.position.set(-0.35, 1.2, 0);
      peakA.castShadow = true;
      const peakB = new THREE.Mesh(new THREE.ConeGeometry(0.86, 1.8, 5), accent);
      peakB.position.set(0.68, 0.9, 0.3);
      g.add(peakA, peakB);
      break;
    }
    default: {
      // Styled motorsport curved grandstand pavilion with team color arch
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 1.5), stone);
      base.position.y = 0.18;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 1.7), accent);
      canopy.position.set(0, 1.65, -0.15);
      canopy.rotation.x = 0.14;
      canopy.castShadow = true;
      for (const sx of [-1.0, 1.0]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.5, 6), dark);
        pillar.position.set(sx, 0.9, -0.5);
        g.add(pillar);
      }
      g.add(base, canopy);
      break;
    }
  }

  return g;
}

export function buildAllTracksideProps() {
  const group = new THREE.Group();
  group.name = 'TracksideMiniatures';
  const uplightPositions = [];

  for (const tile of FORMULA_BOARD) {
    if (tile.type === 'start' || tile.geo.isBridgeOver || tile.geo.isBridgeUnder) continue;

    const { x, z } = tile.geo.propAnchor;
    // Match the manicured green verge elevation cleanly so icons NEVER sink or float!
    const y = Math.min(tile.geo.mid.y - 0.03, getTerrainHeight(x, z) + 0.14);

    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    // Face squarely toward the track centerline so signboards read naturally from the road!
    const angleToTrack = Math.atan2(tile.geo.mid.x - x, tile.geo.mid.z - z);
    holder.rotation.y = angleToTrack;

    // 1. Crisp Corner Signboard slightly offset along the track beside the miniature
    const sign = buildCornerSignboard(tile);
    sign.position.set(2.15, 0, -0.2);
    holder.add(sign);

    // 2. Characterful Miniature Sculpture grounded cleanly on the green verge (compact scale ~0.78 so it stays neatly inside the 3.4u green strip!)
    let model;
    if (tile.type === 'fuelDepot') model = buildGasStation();
    else if (tile.id === 'tyre-factory') model = buildTyreStack();
    else if (tile.id === 'wind-tunnel') model = buildWindTunnel();
    else if (tile.type === 'paddockClub') model = buildPaddockPavilion();
    else if (tile.type === 'gravelTrap') model = buildRecoveryCrane();
    else if (tile.type === 'pitLane') model = buildGasStation();
    else if (tile.type === 'stewards') model = buildStewardPost();
    else if (tile.type === 'teamRadio') model = buildRadioAntenna();
    else if (tile.type === 'fine') model = buildScrutineeringBay();
    else model = buildCircuitMiniature(tile);

    model.scale.setScalar(0.76);
    model.position.set(-0.45, 0.02, 0);
    holder.add(model);
    group.add(holder);

    uplightPositions.push(new THREE.Vector3(x, y + 0.9, z));
  }

  return { group, uplightPositions };
}
