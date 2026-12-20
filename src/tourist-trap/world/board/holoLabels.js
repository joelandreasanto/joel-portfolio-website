/* ============================================================================
   TOURIST TRAP — STREET-VIEW HOLOGRAM LABELS (Patch 4A)
   In the 3rd- and 1st-person views, a soft teal hologram floats above each
   nearby tile: its name, and who owns it with the fee you would pay (or the
   price, or what the tile does), so the street view reads like the board.
   Labels fade in with the ground camera and with distance, never render in
   the Overview, and repaint only when what they say changes. Built lazily
   the first time they show; switched with the Live Settings toggle.
   ============================================================================ */

import * as THREE from 'three';
import { playerColorHex } from '../../config/theme.js';
import { tilePreview, tileTitle } from '../../engine/previews.js';
import { TILE_TOP } from '../layout.js';
import { makeCanvas } from '../textures.js';

const W = 512;
const H = 168;
const HEIGHT = 1.55; // above the tile top, clear of tokens and kiosks
const NEAR = 9; // fully visible within this distance of the camera
const FAR = 24; // gone beyond this
const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));

function paintLabel(ctx, { title, line, ownerColor }) {
  ctx.clearRect(0, 0, W, H);
  const r = 26;
  ctx.beginPath();
  ctx.moveTo(r, 8);
  ctx.arcTo(W - 8, 8, W - 8, H - 8, r);
  ctx.arcTo(W - 8, H - 8, 8, H - 8, r);
  ctx.arcTo(8, H - 8, 8, 8, r);
  ctx.arcTo(8, 8, W - 8, 8, r);
  ctx.closePath();
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, 'rgba(10, 40, 44, 0.78)');
  bg.addColorStop(1, 'rgba(6, 22, 28, 0.7)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.85)';
  ctx.stroke();
  // scanlines: the hologram look
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(94, 234, 212, 0.06)';
  for (let y = 10; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  ctx.restore();
  if (ownerColor) {
    ctx.fillStyle = ownerColor;
    ctx.fillRect(30, H - 34, 14, 14);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E6FFFB';
  let size = 50;
  ctx.font = `700 ${size}px system-ui, -apple-system, Segoe UI, sans-serif`;
  while (ctx.measureText(title).width > W - 60 && size > 26) {
    size -= 2;
    ctx.font = `700 ${size}px system-ui, -apple-system, Segoe UI, sans-serif`;
  }
  ctx.shadowColor = 'rgba(94, 234, 212, 0.9)';
  ctx.shadowBlur = 12;
  ctx.fillText(title, W / 2, 62);
  ctx.shadowBlur = 0;
  size = 32;
  ctx.font = `600 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (ctx.measureText(line).width > W - 90 && size > 18) {
    size -= 2;
    ctx.font = `600 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  }
  ctx.fillStyle = '#99F6E4';
  ctx.fillText(line, W / 2 + (ownerColor ? 10 : 0), 122);
}

/**
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 */
export function createHoloLabels(layout) {
  const group = new THREE.Group();
  group.name = 'hologram-labels';
  group.visible = false;
  let built = null; // [{ sprite, ctx, texture, key, base }]
  let fade = 0;
  let enabled = true;
  const camPos = new THREE.Vector3();

  function build() {
    built = layout.tiles.map((tile) => {
      const canvas = makeCanvas(W, H);
      const ctx = canvas.getContext('2d');
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 });
      const sprite = new THREE.Sprite(material);
      const width = Math.min(3, Math.max(1.8, tile.width * 0.62));
      sprite.scale.set(width, (width * H) / W, 1);
      // A little toward the tile's outer edge, so the token in front stays clear.
      sprite.position.set(tile.center.x + tile.outward.x * tile.depth * 0.18, TILE_TOP + HEIGHT, tile.center.z + tile.outward.z * tile.depth * 0.18);
      sprite.renderOrder = 10;
      group.add(sprite);
      return { sprite, ctx, texture, key: '' };
    });
  }

  function refresh(game, viewerId) {
    layout.tiles.forEach((lt, i) => {
      const entry = built[i];
      if (!entry.sprite.visible) return; // far labels repaint when they come near
      const tile = game.board.tiles[lt.index];
      const preview = tilePreview(game, viewerId, lt.index);
      const owner = preview.owner;
      const line = owner && owner.id !== viewerId && preview.tone === 'fee' ? `${owner.name} · ${preview.label}` : preview.label;
      const title = `${tile.flag ? `${tile.flag} ` : ''}${tileTitle(tile)}`;
      const ownerColor = owner ? playerColorHex(owner.color) : null;
      const key = `${title}|${line}|${ownerColor}`;
      if (key === entry.key) return;
      entry.key = key;
      paintLabel(entry.ctx, { title, line, ownerColor });
      entry.texture.needsUpdate = true;
    });
  }

  return {
    group,
    setEnabled(on) {
      enabled = on;
    },
    /**
     * @param {number} dt seconds
     * @param {number} ground 0 in the Overview → 1 in a ground view
     */
    update(dt, game, viewerId, camera, ground) {
      fade = damp(fade, enabled && ground > 0.6 ? 1 : 0, 6, dt);
      group.visible = fade > 0.01;
      if (!group.visible) return;
      if (!built) build();
      camera.getWorldPosition(camPos);
      for (const entry of built) {
        const d = entry.sprite.position.distanceTo(camPos);
        const near = d <= NEAR ? 1 : d >= FAR ? 0 : 1 - (d - NEAR) / (FAR - NEAR);
        entry.sprite.material.opacity = near * fade;
        entry.sprite.visible = near > 0.01;
      }
      refresh(game, viewerId);
    },
    dispose() {
      if (!built) return;
      for (const entry of built) {
        entry.texture.dispose();
        entry.sprite.material.dispose();
      }
      group.clear();
    },
  };
}
