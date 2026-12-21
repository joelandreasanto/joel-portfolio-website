/* ============================================================================
   TOURIST TRAP — STREET-VIEW HOLOGRAM LABELS (Patch 4A)
   In the 3rd- and 1st-person views, a soft teal hologram floats above each
   nearby tile: its name, and who owns it with the fee you would pay (or the
   price, or what the tile does), so the street view reads like the board.
   Labels fade in with the ground camera and with distance, never render in
   the Overview, and repaint only when what they say changes. Built lazily
   the first time they show; switched with the Live Settings toggle.

   Patch 4B: sleek, crisp panels instead of camera-facing sprites: each one
   hovers above its tile's outer edge, upright and facing inward towards
   the centre park, so a traveler standing on the board reads it squarely
   (and the oversized floor print never has to be read at eye level). A
   finer 1024 px print, a thin teal rim and a soft translucent glass body.
   ============================================================================ */

import * as THREE from 'three';
import { playerColorHex } from '../../config/theme.js';
import { tilePreview, tileTitle } from '../../engine/previews.js';
import { TILE_TOP } from '../layout.js';
import { makeCanvas } from '../textures.js';

const W = 1024;
const H = 300;
const HEIGHT = 0.95; // above the tile top at its outer edge, clear of tokens and kiosks
const NEAR = 9; // fully visible within this distance of the camera
const FAR = 24; // gone beyond this
const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));

function paintLabel(ctx, { title, line, ownerColor }) {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.scale(2, 300 / 168);
  const r = 26;
  ctx.beginPath();
  ctx.moveTo(r, 8);
  ctx.arcTo(504, 8, 504, 160, r);
  ctx.arcTo(504, 160, 8, 160, r);
  ctx.arcTo(8, 160, 8, 8, r);
  ctx.arcTo(8, 8, 504, 8, r);
  ctx.closePath();
  const bg = ctx.createLinearGradient(0, 0, 0, 168);
  bg.addColorStop(0, 'rgba(10, 40, 44, 0.6)');
  bg.addColorStop(1, 'rgba(6, 22, 28, 0.5)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.9)';
  ctx.stroke();
  // scanlines: the hologram look
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(94, 234, 212, 0.05)';
  for (let y = 10; y < 168; y += 6) ctx.fillRect(0, y, 512, 1);
  ctx.restore();
  if (ownerColor) {
    ctx.fillStyle = ownerColor;
    ctx.fillRect(30, 134, 14, 14);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E6FFFB';
  let size = 50;
  ctx.font = `700 ${size}px system-ui, -apple-system, Segoe UI, sans-serif`;
  while (ctx.measureText(title).width > 452 && size > 26) {
    size -= 2;
    ctx.font = `700 ${size}px system-ui, -apple-system, Segoe UI, sans-serif`;
  }
  ctx.shadowColor = 'rgba(94, 234, 212, 0.9)';
  ctx.shadowBlur = 12;
  ctx.fillText(title, 256, 62);
  ctx.shadowBlur = 0;
  size = 32;
  ctx.font = `600 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (ctx.measureText(line).width > 422 && size > 18) {
    size -= 2;
    ctx.font = `600 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  }
  ctx.fillStyle = '#99F6E4';
  ctx.fillText(line, 256 + (ownerColor ? 10 : 0), 122);
  ctx.restore();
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
      const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0, side: THREE.FrontSide });
      const width = Math.min(3.4, Math.max(1.6, tile.width * 0.8));
      const sprite = new THREE.Mesh(new THREE.PlaneGeometry(width, (width * H) / W), material);
      // Over the tile's outer edge, upright, facing inward towards the centre park.
      const edge = tile.depth * 0.46;
      sprite.position.set(tile.center.x + tile.outward.x * edge, TILE_TOP + HEIGHT + (width * H) / W / 2, tile.center.z + tile.outward.z * edge);
      sprite.rotation.y = Math.atan2(-tile.outward.x, -tile.outward.z);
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
        entry.sprite.geometry.dispose();
        entry.sprite.material.dispose();
      }
      group.clear();
    },
  };
}
