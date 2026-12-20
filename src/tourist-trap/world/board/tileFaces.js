/* ============================================================================
   TOURIST TRAP — 3D TILE FACES
   Prints every tile like a real board game: ivory card stock, dark ink, the
   colour route band on the inner edge, the landmark glyph, the name and the
   price (or fee line) on the outer edge, so each side reads upright from
   outside the board. Edge tiles share one atlas texture; the six corners get
   their own small canvases because two of them show live amounts (the
   Departure Gate allowance and the Airport Lounge pool).

   Patch 2: printed at 512 px on a tile's long side (320 px on phones and
   tablets) and 1024 px corners, sampled with the renderer's full
   anisotropy, so names stay crisp at street level and at grazing angles.
   The Departure Gate prints both amounts: "Pass $200" and "Land exactly
   $400" (double the allowance, as in the rules and on the 2D board).

   Patch 3: two print layouts, one per way of looking at the board.
     overview  bold, big names and prices that read from high above
               (512 px cells, 320 on touch devices),
     street    a smaller, crisp architectural layout for 3rd / 1st person:
               finer type, a double rule border, the country under the
               name (1024 px cells, 512 on touch), painted the first time
               it is wanted (or in idle time) and kept.
   Both atlases share one cell grid, so the tile geometry's UVs fit either
   one; corners repaint in the layout of the current mode. Every texture is
   sampled with the renderer's full anisotropy.
   ============================================================================ */

import * as THREE from 'three';
import { PALETTE } from '../../config/theme.js';
import { GLYPHS } from '../../ui/board/glyphPaths.js';
import { KIND_ACCENTS, cornerSubtitle, priceLabel, specialSubtitle } from '../../ui/board/tileText.js';
import { DEPARTURE_EXACT_MULTIPLIER } from '../../config/rules.js';
import { makeCanvas, maxAnisotropy } from '../textures.js';

const PAPER = '#EFE7D5';
const PAPER_CORNER = '#E9DFC8';
const INK = '#1E2430';
const INK_MUTED = '#5A6170';
const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/** Darkens a pastel accent (made for the dark 2D board) so it prints legibly on ivory. */
function inkOf(hex, k = 0.55) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, Math.min(1, hsl.s * 1.05), Math.max(0.18, hsl.l * k));
  return `#${c.getHexString()}`;
}

export function accentFor(tile, setColor) {
  if (tile.kind === 'attraction') return setColor || INK_MUTED;
  if (tile.kind === 'card') return tile.deck === 'boardingPass' ? PALETTE.boardingPass : PALETTE.travelDiary;
  return KIND_ACCENTS[tile.kind] || PALETTE.textMuted;
}

/** Fits text into ≤ 2 lines of at most maxWidth px; returns lines and font size. */
function fitText(ctx, text, maxWidth, maxSize, font) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const widthAt = (s, size) => {
    ctx.font = `${font.weight} ${size}px ${font.family}`;
    return ctx.measureText(s).width;
  };
  if (widthAt(text, maxSize) <= maxWidth) return { lines: [text], size: maxSize };
  let lines = [text];
  if (words.length > 1) {
    let best = null;
    for (let i = 1; i < words.length; i += 1) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const w = Math.max(widthAt(a, maxSize), widthAt(b, maxSize));
      if (!best || w < best.w) best = { lines: [a, b], w };
    }
    lines = best.lines;
  }
  const widest = Math.max(...lines.map((l) => widthAt(l, maxSize)));
  const size = Math.max(maxSize * 0.45, Math.min(maxSize, (maxSize * maxWidth) / widest));
  return { lines, size };
}

function drawText(ctx, text, cx, y, maxWidth, maxSize, { color = INK, weight = 650, family = SANS, anchor = 'top', spacing = 0 } = {}) {
  if (!text) return 0;
  const { lines, size } = fitText(ctx, text, maxWidth, maxSize, { weight, family });
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  const lh = size * 1.06;
  const start = anchor === 'top' ? y + size * 0.82 : y - (lines.length - 1) * lh;
  lines.forEach((line, i) => ctx.fillText(line, cx, start + i * lh));
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  return lines.length * lh;
}

function drawGlyph(ctx, glyph, cx, cy, size, color, lineWidth = 1.7) {
  const paths = GLYPHS[glyph] || GLYPHS.postcard;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const d of paths) ctx.stroke(new Path2D(d));
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Paints one edge tile into a w×h region at (x, y) of the atlas, in the overview's bold layout. */
function paintEdgeTile(ctx, tile, x, y, w, h, setColor) {
  const accent = accentFor(tile, setColor);
  const isAttraction = tile.kind === 'attraction';
  // Line weights and margins were drawn for a 160 px cell; scale them with the cell.
  const px = w / 160;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  // Fine print border.
  ctx.strokeStyle = 'rgba(30,36,48,0.35)';
  ctx.lineWidth = 2 * px;
  ctx.strokeRect(5 * px, 5 * px, w - 10 * px, h - 10 * px);

  const band = h * 0.19;
  const m = 6 * px;
  if (isAttraction) {
    ctx.fillStyle = accent;
    roundRect(ctx, m, m, w - 2 * m, band, 4 * px);
    ctx.fill();
  } else {
    ctx.fillStyle = accent;
    roundRect(ctx, m, m, w - 2 * m, band * 0.4, 3 * px);
    ctx.fill();
  }
  const nameTop = band + h * 0.03;
  const label = tile.kind === 'airport' ? tile.code : tile.short;
  // Patch 3: bolder and bigger, to read from the overview camera.
  drawText(ctx, label, w / 2, nameTop, w * 0.9, tile.kind === 'airport' ? w * 0.3 : w * 0.21, {
    weight: 800,
    family: tile.kind === 'airport' ? MONO : SANS,
    spacing: tile.kind === 'airport' ? 2 : 0,
  });
  const glyphSize = Math.min(w * 0.52, h * 0.24);
  drawGlyph(ctx, tile.glyph, w / 2, h * 0.61, glyphSize, isAttraction ? INK_MUTED : inkOf(accent), 2);
  const price = priceLabel(tile);
  drawText(ctx, price || specialSubtitle(tile), w / 2, h - h * 0.065, w * 0.9, w * 0.17, {
    weight: 750,
    family: MONO,
    color: price ? INK : inkOf(accent),
    anchor: 'bottom',
  });
  ctx.restore();
}

/** Paints one edge tile in the street layout: finer type, double rule, the country under the name. */
function paintStreetTile(ctx, tile, x, y, w, h, setColor) {
  const accent = accentFor(tile, setColor);
  const isAttraction = tile.kind === 'attraction';
  const px = w / 160;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  // Double rule border, like an architect's title block.
  ctx.strokeStyle = 'rgba(30,36,48,0.55)';
  ctx.lineWidth = 1.4 * px;
  ctx.strokeRect(5 * px, 5 * px, w - 10 * px, h - 10 * px);
  ctx.strokeStyle = 'rgba(30,36,48,0.28)';
  ctx.lineWidth = 0.7 * px;
  ctx.strokeRect(9 * px, 9 * px, w - 18 * px, h - 18 * px);

  const m = 11 * px;
  const band = isAttraction ? h * 0.13 : h * 0.05;
  ctx.fillStyle = accent;
  roundRect(ctx, m, m, w - 2 * m, band, 2.5 * px);
  ctx.fill();

  const label = tile.kind === 'airport' ? tile.code : tile.short;
  let top = m + band + h * 0.04;
  top += drawText(ctx, label, w / 2, top, w * 0.8, tile.kind === 'airport' ? w * 0.2 : w * 0.125, {
    weight: tile.kind === 'airport' ? 750 : 650,
    family: tile.kind === 'airport' ? MONO : SANS,
    spacing: tile.kind === 'airport' ? 3 * px : 0.4 * px,
  });
  const sub = isAttraction ? tile.country : tile.kind === 'airport' ? tile.city || tile.name : null;
  if (sub && sub !== label) drawText(ctx, String(sub).toUpperCase(), w / 2, top + h * 0.012, w * 0.78, w * 0.062, { weight: 600, color: INK_MUTED, spacing: 1.2 * px });
  // A hairline between the title and the glyph.
  ctx.strokeStyle = 'rgba(30,36,48,0.3)';
  ctx.lineWidth = 0.8 * px;
  ctx.beginPath();
  ctx.moveTo(w * 0.3, h * 0.47);
  ctx.lineTo(w * 0.7, h * 0.47);
  ctx.stroke();
  const glyphSize = Math.min(w * 0.4, h * 0.2);
  drawGlyph(ctx, tile.glyph, w / 2, h * 0.63, glyphSize, isAttraction ? INK_MUTED : inkOf(accent), 1.1);
  const price = priceLabel(tile);
  drawText(ctx, price || specialSubtitle(tile), w / 2, h - m - h * 0.035, w * 0.8, w * 0.1, {
    weight: 600,
    family: MONO,
    color: price ? INK : inkOf(accent),
    anchor: 'bottom',
    spacing: 0.5 * px,
  });
  ctx.restore();
}

/** Paints a corner tile onto its own square canvas (street: finer type, double rule). */
function paintCorner(canvas, tile, loungePool, gateBonus, mode = 'overview') {
  const street = mode === 'street';
  const s = canvas.width;
  const ctx = canvas.getContext('2d');
  const accent = accentFor(tile, null);
  ctx.fillStyle = PAPER_CORNER;
  ctx.fillRect(0, 0, s, s);
  const px = s / 256;
  ctx.strokeStyle = 'rgba(30,36,48,0.4)';
  ctx.lineWidth = (street ? 2 : 3) * px;
  ctx.strokeRect(8 * px, 8 * px, s - 16 * px, s - 16 * px);
  if (street) {
    ctx.strokeStyle = 'rgba(30,36,48,0.25)';
    ctx.lineWidth = 1 * px;
    ctx.strokeRect(13 * px, 13 * px, s - 26 * px, s - 26 * px);
  }
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.arc(s / 2, s * 0.36, s * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  drawGlyph(ctx, tile.glyph, s / 2, s * 0.36, s * (street ? 0.24 : 0.3), inkOf(accent), street ? 1.2 : 1.9);
  drawText(ctx, tile.short, s / 2, s * 0.58, s * 0.84, s * (street ? 0.085 : 0.13), { weight: street ? 650 : 850, spacing: street ? 2 * px : 0 });
  const k = street ? 0.75 : 1.1;
  if (tile.kind === 'departureGate') {
    // Both amounts on their own lines: the allowance for passing, double for an exact landing.
    const opts = { weight: street ? 600 : 750, family: MONO, color: inkOf(accent) };
    drawText(ctx, `Pass $${gateBonus}`, s / 2, s * 0.73, s * 0.84, s * 0.08 * k, opts);
    drawText(ctx, `Land exactly $${gateBonus * DEPARTURE_EXACT_MULTIPLIER}`, s / 2, s * 0.83, s * 0.86, s * 0.07 * k, opts);
    return;
  }
  drawText(ctx, cornerSubtitle(tile, loungePool, gateBonus), s / 2, s * 0.75, s * 0.84, s * 0.085 * k, {
    weight: street ? 600 : 750,
    family: MONO,
    color: inkOf(accent),
  });
}

/** Pixel budget of one atlas (keeps the street print within GPU memory on the biggest boards). */
const ATLAS_BUDGET_PX = 32e6;

/**
 * @param {object} board engine board
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 * @param {{cell?:number, streetCell?:number, corner?:number, maxTextureSize?:number}} [options]
 *   px on a tile's long side in the overview and street prints, px of a corner, the GPU's texture limit
 */
export function createTileFaces(board, layout, { cell = 512, streetCell = 1024, corner = 1024, maxTextureSize = 8192 } = {}) {
  const setColor = Object.fromEntries(board.sets.map((s) => [s.id, s.color.hex]));
  const edgeTiles = board.tiles.filter((t) => !t.isCorner);
  const aspect = layout.depth / layout.edge;
  const cellSize = (c) => ({ h: aspect >= 1 ? c : Math.round(c * aspect), w: aspect >= 1 ? Math.round(c / aspect) : c });
  // One cell grid for both prints: as square as possible, so each atlas fits the GPU.
  const base = cellSize(cell);
  const cols = Math.max(1, Math.round(Math.sqrt((edgeTiles.length * base.h) / base.w)));
  const rows = Math.ceil(edgeTiles.length / cols);
  const fit = (c) => {
    let px = c;
    for (;;) {
      const { w, h } = cellSize(px);
      if ((cols * w <= maxTextureSize && rows * h <= maxTextureSize && cols * w * rows * h <= ATLAS_BUDGET_PX) || px <= 128) return { w, h };
      px = Math.round(px * 0.9);
    }
  };

  /** index → atlas rectangle in UV space (u0, v0 top-left, du, dv); the same for both prints. */
  const cells = new Map();
  edgeTiles.forEach((tile, i) => {
    cells.set(tile.index, { u0: (i % cols) / cols, v0: Math.floor(i / cols) / rows, du: 1 / cols, dv: 1 / rows });
  });

  function paintAtlas(px, painter) {
    const { w, h } = fit(px);
    const atlas = makeCanvas(cols * w, rows * h);
    const ctx = atlas.getContext('2d');
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, atlas.width, atlas.height);
    edgeTiles.forEach((tile, i) => painter(ctx, tile, (i % cols) * w, Math.floor(i / cols) * h, w, h, tile.setId ? setColor[tile.setId] : null));
    const texture = new THREE.CanvasTexture(atlas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAnisotropy();
    return texture;
  }
  const atlases = { overview: paintAtlas(cell, paintEdgeTile), street: null };
  const atlasFor = (mode) => {
    if (mode === 'street' && !atlases.street) atlases.street = paintAtlas(streetCell, paintStreetTile);
    return atlases[mode === 'street' ? 'street' : 'overview'];
  };

  const corners = new Map();
  for (const tile of board.tiles.filter((t) => t.isCorner)) {
    const canvas = makeCanvas(Math.min(corner, maxTextureSize));
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy();
    corners.set(tile.index, { tile, canvas, texture: tex, key: '' });
  }
  let mode = 'overview';

  return {
    get atlasTexture() {
      return atlasFor(mode);
    },
    cells,
    corners,
    /** The print for a camera mode ('overview' or 'street'), painting it the first time. */
    atlasFor,
    /** Paints the street print ahead of time (idle time), so the first ground view never waits. */
    prepare: () => atlasFor('street'),
    /** Switches the corners' layout; returns the edge atlas for the mode. */
    setMode(next) {
      mode = next === 'street' ? 'street' : 'overview';
      for (const c of corners.values()) c.key = '';
      return atlasFor(mode);
    },
    /** Repaints the corners whose live amount (or layout) changed. */
    updateCorners(loungePool, gateBonus) {
      for (const c of corners.values()) {
        const key = `${mode}|${cornerSubtitle(c.tile, loungePool, gateBonus)}`;
        if (key === c.key) continue;
        c.key = key;
        paintCorner(c.canvas, c.tile, loungePool, gateBonus, mode);
        c.texture.needsUpdate = true;
      }
    },
    dispose() {
      atlases.overview.dispose();
      atlases.street?.dispose();
      for (const c of corners.values()) c.texture.dispose();
    },
  };
}
