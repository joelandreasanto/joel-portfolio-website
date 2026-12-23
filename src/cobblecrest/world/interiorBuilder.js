/* ============================================================================
   COBBLECREST — HANDCRAFTED MULTI-ROOM INTERIORS FOR ALL 14 ENTERABLE BUILDINGS
   Populates every enterable building with theme-specific 3D furniture, carpets,
   altars, pews, tavern bars, baker ovens, bookshelves, beds, modern gallery
   sculptures, crates & an antique tramcar — strictly clear of doors & stairs!
   ============================================================================ */

import * as THREE from 'three';

function addBox(group, x, y, z, w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}

function addCyl(group, x, y, z, rt, rb, h, mat, segs = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}

function addTableAndChairs(group, x, y, z, woodMat, chairMat) {
  addBox(group, x, y + 0.78, z, 1.8, 0.1, 1.1, woodMat);
  for (const sx of [-0.75, 0.75]) {
    for (const sz of [-0.42, 0.42]) {
      addBox(group, x + sx, y + 0.39, z + sz, 0.1, 0.78, 0.1, woodMat);
    }
  }
  for (const sz of [-0.82, 0.82]) {
    addBox(group, x, y + 0.45, z + sz, 0.55, 0.08, 0.52, chairMat);
    addBox(group, x, y + 0.22, z + sz, 0.48, 0.44, 0.08, woodMat);
  }
}

function addBookshelf(group, x, y, z, rotY, woodMat, bookMatA, bookMatB) {
  const sg = new THREE.Group();
  sg.position.set(x, y, z);
  sg.rotation.y = rotY;
  addBox(sg, 0, 1.25, 0, 2.2, 2.5, 0.48, woodMat);
  for (let row = 0; row < 4; row += 1) {
    addBox(sg, 0, 0.48 + row * 0.54, 0.08, 1.95, 0.34, 0.38, row % 2 === 0 ? bookMatA : bookMatB);
  }
  group.add(sg);
}

function addCozyBed(group, x, y, z, woodMat, blanketMat, pillowMat) {
  addBox(group, x, y + 0.32, z, 1.45, 0.42, 2.15, woodMat);
  addBox(group, x, y + 0.56, z + 0.18, 1.38, 0.22, 1.65, blanketMat);
  addBox(group, x, y + 0.62, z - 0.78, 1.1, 0.22, 0.42, pillowMat);
  addBox(group, x, y + 0.78, z - 1.05, 1.5, 1.15, 0.12, woodMat);
}

/**
 * Builds rich, themed interior furnishings across ground & upper floors of an
 * enterable building `b` (all placed cleanly away from doors & stair lanes!).
 */
export function buildBuildingInterior(b, mats) {
  const g = new THREE.Group();
  const y0 = b.baseY + 0.16;
  const y1 = b.baseY + b.floorH;
  const y2 = b.baseY + b.floorH * 2;
  const wood = mats.wood_door;
  const darkWood = mats.dark_timber;
  const rugRed = mats.terracotta;
  const rugBlue = mats.slate_blue;
  const cream = mats.plaster_cream;
  const glow = mats.lanternGlow;
  const stone = mats.gothic_trim;
  const iron = mats.iron;

  // Safe interior center slightly west of the East switchback stair lanes!
  const leftX = b.cx - b.w * 0.5 + 1.4;
  const midX = (leftX + (b.stairLaneLeftX || b.cx + 1.5) - 0.8) * 0.5;
  const theme = b.interiorTheme || 'house';

  // Warm glowing ceiling chandelier / lantern on every habitable floor!
  for (let lv = 0; lv < b.stories; lv += 1) {
    const ceilY = b.baseY + (lv + 1) * b.floorH - 0.55;
    addCyl(g, midX, ceilY, b.cz, 0.04, 0.04, 0.55, iron, 6);
    addCyl(g, midX, ceilY - 0.3, b.cz, 0.38, 0.28, 0.26, glow, 8);
  }

  if (theme === 'cathedral') {
    // Crimson central nave aisle runner + 6 rows of dark-oak church pews + golden altar candles!
    addBox(g, b.cx - 1.4, y0 + 0.02, b.cz + 1, 2.8, 0.04, b.d - 8, rugRed);
    for (let r = 0; r < 6; r += 1) {
      const pz = b.cz - 7.5 + r * 3.1;
      for (const px of [b.cx - 6.8, b.cx + 3.2]) {
        addBox(g, px, y0 + 0.45, pz, 4.6, 0.14, 0.58, darkWood);
        addBox(g, px, y0 + 0.85, pz + 0.25, 4.6, 0.65, 0.1, darkWood);
        addBox(g, px - 2.1, y0 + 0.32, pz, 0.16, 0.64, 0.58, darkWood);
        addBox(g, px + 2.1, y0 + 0.32, pz, 0.16, 0.64, 0.58, darkWood);
      }
    }
    // Glowing sanctuary candelabrum flanking altar
    for (const sx of [-4.2, 1.2]) {
      addCyl(g, b.cx + sx, y0 + 0.9, b.cz - b.d * 0.5 + 4.4, 0.1, 0.24, 1.8, mats.brass, 8);
      addCyl(g, b.cx + sx, y0 + 1.9, b.cz - b.d * 0.5 + 4.4, 0.22, 0.18, 0.28, glow, 8);
    }
    // Hanging Bronze Cathedral Belfry Bells on the upper tower deck!
    if (b.stories >= 3) {
      for (const bx of [-3.5, 0.5]) {
        addCyl(g, b.cx + bx, y2 + 2.6, b.cz - 5, 0.55, 1.05, 1.35, mats.brass, 12);
      }
    }
    return g;
  }

  if (theme === 'townhall') {
    // Grand Council Table + crimson rug + bookshelves + upstairs gallery reading room
    addBox(g, midX, y0 + 0.02, b.cz, 5.2, 0.04, 8.8, rugRed);
    addBox(g, midX, y0 + 0.85, b.cz, 2.2, 0.16, 6.2, darkWood);
    addBox(g, midX, y0 + 0.42, b.cz - 2.2, 1.6, 0.82, 0.3, darkWood);
    addBox(g, midX, y0 + 0.42, b.cz + 2.2, 1.6, 0.82, 0.3, darkWood);
    addBookshelf(g, leftX + 0.4, y0, b.cz - 3.0, Math.PI / 2, darkWood, rugRed, rugBlue);
    addBookshelf(g, leftX + 0.4, y0, b.cz + 3.0, Math.PI / 2, darkWood, rugBlue, mats.plaster_ochre);
    if (b.stories >= 2) {
      addTableAndChairs(g, midX, y1, b.cz - 3.2, wood, rugRed);
      addTableAndChairs(g, midX, y1, b.cz + 3.4, wood, rugBlue);
    }
    return g;
  }

  if (theme === 'castle') {
    // Great Hall feast table + blazing stone fireplace + treasure chests + royal chamber upstairs!
    addBox(g, midX, y0 + 0.02, b.cz, 5.5, 0.04, 9.5, rugRed);
    addBox(g, midX, y0 + 0.86, b.cz, 2.4, 0.18, 7.2, darkWood);
    // Stone Hearth Fireplace on the West wall with glowing embers!
    addBox(g, leftX + 0.4, y0 + 1.4, b.cz, 1.2, 2.8, 3.6, stone);
    addBox(g, leftX + 0.72, y0 + 0.55, b.cz, 0.75, 0.85, 1.7, glow);
    // Treasure chests
    addBox(g, leftX + 0.8, y0 + 0.42, b.cz - 5.2, 1.3, 0.84, 0.85, wood);
    addBox(g, leftX + 0.8, y0 + 0.84, b.cz - 5.2, 1.35, 0.14, 0.9, mats.brass);
    if (b.stories >= 2) {
      addCozyBed(g, leftX + 1.6, y1, b.cz - 4.2, darkWood, rugRed, cream);
      addTableAndChairs(g, midX, y1, b.cz + 3.8, wood, rugBlue);
    }
    if (b.stories >= 3) {
      addBookshelf(g, leftX + 0.5, y2, b.cz - 3.5, Math.PI / 2, darkWood, rugRed, mats.brass);
      addTableAndChairs(g, midX, y2, b.cz + 3.2, darkWood, rugRed);
    }
    return g;
  }

  if (theme === 'bakery' || theme === 'tavern') {
    // Oak counter + glowing brick oven/hearth + ale barrels + cozy seating!
    addBox(g, midX, y0 + 0.55, b.cz - 2.6, 4.4, 1.1, 0.95, wood);
    addBox(g, leftX + 0.6, y0 + 1.1, b.cz - 2.6, 1.5, 2.2, 1.9, mats.worn_brick);
    addBox(g, leftX + 1.1, y0 + 0.95, b.cz - 2.6, 0.65, 0.65, 0.95, glow);
    for (let k = 0; k < 3; k += 1) {
      addCyl(g, leftX + 0.65, y0 + 0.48, b.cz + 1.2 + k * 1.15, 0.38, 0.42, 0.95, darkWood, 10);
    }
    addTableAndChairs(g, midX + 0.5, y0, b.cz + 2.2, wood, rugRed);
    if (b.stories >= 2) {
      addCozyBed(g, leftX + 1.4, y1, b.cz - 2.5, wood, theme === 'bakery' ? rugBlue : rugRed, cream);
      addTableAndChairs(g, midX, y1, b.cz + 2.6, wood, rugRed);
    }
    return g;
  }

  if (theme === 'bookshop' || theme === 'inn') {
    addBox(g, midX, y0 + 0.02, b.cz, 3.8, 0.04, 5.2, rugBlue);
    addBookshelf(g, leftX + 0.35, y0, b.cz - 2.4, Math.PI / 2, darkWood, rugRed, mats.plaster_ochre);
    addBookshelf(g, leftX + 0.35, y0, b.cz + 2.4, Math.PI / 2, darkWood, rugBlue, mats.copper_patina);
    addTableAndChairs(g, midX + 0.3, y0, b.cz, wood, rugBlue);
    if (b.stories >= 2) {
      addCozyBed(g, leftX + 1.3, y1, b.cz - 2.8, wood, rugRed, cream);
      addCozyBed(g, leftX + 1.3, y1, b.cz + 2.8, wood, rugBlue, cream);
    }
    if (b.stories >= 3) {
      addCozyBed(g, leftX + 1.3, y2, b.cz - 2.8, darkWood, mats.copper_patina, cream);
      addTableAndChairs(g, midX, y2, b.cz + 2.8, wood, rugRed);
    }
    return g;
  }

  if (theme === 'modern_cafe' || theme === 'gallery') {
    // Sleek minimalist espresso bar / illuminated art pedestals & modern lounge seating!
    addBox(g, midX, y0 + 0.55, b.cz - 3.6, 5.2, 1.1, 0.95, mats.modern_dark);
    addBox(g, midX, y0 + 1.12, b.cz - 3.6, 5.4, 0.1, 1.1, cream);
    // Illuminated modern sculpture pedestal
    addBox(g, midX, y0 + 0.6, b.cz + 1.8, 1.1, 1.2, 1.1, cream);
    const sculp = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mats.modern_glass);
    sculp.position.set(midX, y0 + 1.75, b.cz + 1.8);
    g.add(sculp);
    // Lounge sofa along West wall
    addBox(g, leftX + 0.65, y0 + 0.38, b.cz + 0.5, 1.1, 0.55, 3.8, rugBlue);
    addBox(g, leftX + 0.25, y0 + 0.72, b.cz + 0.5, 0.32, 0.75, 3.8, rugBlue);
    if (b.stories >= 2) {
      addBox(g, midX, y1 + 0.6, b.cz - 2.6, 1.0, 1.2, 1.0, cream);
      addBox(g, midX, y1 + 1.65, b.cz - 2.6, 0.65, 0.65, 0.65, mats.brass);
      addTableAndChairs(g, midX, y1, b.cz + 3.2, mats.modern_dark, mats.modern_concrete);
    }
    return g;
  }

  // Industrial themes: warehouse, tram, foundry!
  if (theme === 'tram') {
    // Charming Antique Red-and-Cream Parked Tramcar Chassis inside the Old Tram Depot!
    addBox(g, midX, y0 + 1.15, b.cz, 2.4, 1.8, 7.6, rugRed);
    addBox(g, midX, y0 + 2.15, b.cz, 2.5, 0.45, 7.8, cream);
    addBox(g, midX, y0 + 1.45, b.cz, 2.46, 0.75, 6.2, mats.modern_glass);
  } else {
    // Stacked industrial pallets, wooden crates & steel oil drums!
    for (let k = 0; k < 3; k += 1) {
      addBox(g, leftX + 1.1, y0 + 0.65, b.cz - 3.8 + k * 2.4, 1.5, 1.3, 1.5, wood);
      addCyl(g, midX + 0.8, y0 + 0.55, b.cz - 2.5 + k * 1.4, 0.38, 0.38, 1.1, mats.rust_metal, 10);
    }
    addBox(g, leftX + 1.1, y0 + 1.85, b.cz - 3.8, 1.15, 1.15, 1.15, darkWood);
  }
  if (b.stories >= 2) {
    addBox(g, midX, y1 + 0.55, b.cz - 3.0, 3.6, 1.0, 1.1, iron);
    addBox(g, leftX + 1.0, y1 + 0.6, b.cz + 2.8, 1.4, 1.2, 1.4, wood);
  }

  return g;
}
