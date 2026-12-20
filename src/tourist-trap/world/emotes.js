/* ============================================================================
   TOURIST TRAP — FLOATING 3D TILE EMOTES
   Quick-chat emotes (😱 Scammed!, 💸, ✈️, 📸, 👏) rise from the sender's token
   as a speech bubble and fade away. They travel as Room Chat emote messages,
   so every browser in an online room sees them, and the chat keeps a record.
   ============================================================================ */

import * as THREE from 'three';
import { CHAT_EMOTES } from '../data/botChatter.js';
import { makeCanvas } from './textures.js';

/** Labels shown with an emote's bubble in the 3D world. */
export const EMOTE_LABELS = { '😱': 'Scammed!', '💸': '', '✈️': '', '📸': '', '👏': '' };
export { CHAT_EMOTES as TILE_EMOTES };

const LIFE = 2.6;
/** Bubble height as a share of the view height: the same size close up and from afar. */
const BUBBLE_SIZE = 0.09;
const textures = new Map();

function bubbleTexture(emoji) {
  if (textures.has(emoji)) return textures.get(emoji);
  const label = EMOTE_LABELS[emoji] || '';
  const w = label ? 384 : 160;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(15,18,23,0.88)';
  ctx.strokeStyle = 'rgba(94,234,212,0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 40, 36);
  ctx.moveTo(w / 2 - 16, h - 33);
  ctx.lineTo(w / 2, h - 10);
  ctx.lineTo(w / 2 + 16, h - 33);
  ctx.fill();
  ctx.stroke();
  ctx.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = label ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, label ? 28 : w / 2, (h - 32) / 2 + 4);
  if (label) {
    ctx.fillStyle = '#F1F5F9';
    ctx.font = '800 50px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(label, 124, (h - 32) / 2 + 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textures.set(emoji, { tex, aspect: w / h });
  return textures.get(emoji);
}

export function createEmotes(scene) {
  const group = new THREE.Group();
  group.name = 'emotes';
  scene.add(group);
  const live = [];

  return {
    spawn(playerId, emoji) {
      const { tex, aspect } = bubbleTexture(emoji);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false }));
      sprite.center.set(0.5, 0);
      sprite.renderOrder = 30;
      sprite.scale.set(BUBBLE_SIZE * 0.6 * aspect, BUBBLE_SIZE * 0.6, 1);
      sprite.userData.aspect = aspect;
      group.add(sprite);
      // Several emotes from one traveler stack up instead of overlapping.
      const stack = live.filter((e) => e.playerId === playerId).length;
      live.push({ sprite, playerId, age: 0, offset: stack * 0.5, drift: (Math.random() - 0.5) * 0.3 });
    },
    update(dt, positionOf) {
      for (let i = live.length - 1; i >= 0; i -= 1) {
        const e = live[i];
        e.age += dt;
        const p = positionOf(e.playerId);
        if (!p || e.age > LIFE) {
          group.remove(e.sprite);
          e.sprite.material.dispose();
          live.splice(i, 1);
          continue;
        }
        const k = e.age / LIFE;
        const pop = Math.min(1, e.age / 0.18);
        // Starts just above the token's map pin and rises as it fades.
        e.sprite.position.set(p.x + e.drift * k, p.y + 0.75 + e.offset + k * 0.9, p.z);
        e.sprite.material.opacity = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
        const s = BUBBLE_SIZE * (0.6 + 0.4 * pop);
        e.sprite.scale.set(s * e.sprite.userData.aspect, s, 1);
      }
    },
    dispose() {
      scene.remove(group);
      live.forEach((e) => e.sprite.material.dispose());
    },
  };
}
