/* ============================================================================
   TOURIST TRAP — TOKENS ON THE TABLE
   Keeps one brass token per traveler and animates it from the shared display
   positions (hooks/useAnimatedPositions.js): quick hops tile by tile for dice
   walks, buses and taxis; a high arc for flights; a ride in the Teleférico
   cabin for gondola crossings; a shrink-and-reappear for jail, swaps and
   Fast-Travel. Tokens sharing a tile stand in a small ring. The viewer's own
   token can also roam inside its tile (world/roam.js feeds an offset).
   At true scale a token is tiny from the overview, so each one carries a
   map pin in its traveler's colour that fades away in street view.

   Patch 2: tokens stand at half their Phase 4 size (TOKEN_SCALE) so the
   monuments read as monuments; hops, pins and the ring of slots shrink with
   them. In 1st-person view the followed token is hidden (you are it).
   ============================================================================ */

import * as THREE from 'three';
import { playerColorHex } from '../../config/theme.js';
import { HOP_MS } from '../../hooks/botPacing.js';
import { STEP_KINDS } from '../../hooks/useAnimatedPositions.js';
import { TILE_TOP, clampToPolygon, tokenSlots } from '../layout.js';
import { makeCanvas } from '../textures.js';
import { buildToken } from './tokenModels.js';

/** Patch 2: tokens at half their Phase 4 size (spec: 45–55 %). */
export const TOKEN_SCALE = 0.5;
const HOP_HEIGHT = 0.18;
const FLIGHT_MS = 1500;
const GONDOLA_MS = 2600;
const BLINK_MS = 520;

const PIN_HEIGHT = 0.62;
const PIN_SIZE = 0.034; // fraction of the view height

/** "Traveler 2" → "T2", "Ama" → "A". */
function pinLabel(name) {
  const clean = String(name || '?').trim();
  const digits = clean.match(/(\d+)$/);
  return (clean[0] || '?').toUpperCase() + (digits ? digits[1] : '');
}

function pinTexture(colorHex, label) {
  const canvas = makeCanvas(128, 160);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0B0D11';
  ctx.beginPath();
  ctx.arc(64, 58, 52, Math.PI * 0.82, Math.PI * 0.18);
  ctx.lineTo(64, 156);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colorHex;
  ctx.beginPath();
  ctx.arc(64, 58, 44, Math.PI * 0.8, Math.PI * 0.2);
  ctx.lineTo(64, 144);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0B0D11';
  ctx.font = `bold ${label.length > 2 ? 34 : 46}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 60);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPin(colorHex, label) {
  const material = new THREE.SpriteMaterial({ map: pinTexture(colorHex, label), transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false });
  const sprite = new THREE.Sprite(material);
  sprite.center.set(0.5, 0);
  sprite.renderOrder = 20;
  return sprite;
}

function disposePin(pin) {
  pin.material.map.dispose();
  pin.material.dispose();
}

const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/**
 * @param {THREE.Group} parent
 * @param {ReturnType<import('../layout.js').buildLayout>} layout
 * @param {{cabinPoint:(from:number,to:number,t:number)=>THREE.Vector3}} teleferico
 */
export function createTokens(parent, layout, teleferico) {
  const group = new THREE.Group();
  group.name = 'tokens';
  parent.add(group);
  /** @type {Map<string, any>} */
  const tokens = new Map();
  let moving = false;
  const slotRadius = Math.min(layout.edge, layout.depth) * 0.2;
  let currentId = null;

  function standPoint(index, slot) {
    const tile = layout.tiles[index];
    return new THREE.Vector3(tile.center.x + slot.x, TILE_TOP, tile.center.z + slot.z);
  }

  function ensure(player) {
    let t = tokens.get(player.id);
    const color = playerColorHex(player.color);
    const label = pinLabel(player.name);
    if (t && (t.tokenId !== player.token || t.color !== color || t.label !== label)) {
      group.remove(t.obj, t.pin);
      disposePin(t.pin);
      t = null;
    }
    if (!t) {
      const obj = buildToken(player.token, color);
      const pin = buildPin(color, label);
      group.add(obj, pin);
      t = {
        id: player.id,
        tokenId: player.token,
        color,
        label,
        obj,
        pin,
        index: player.position,
        step: -1,
        queue: [],
        anim: null,
        pos: standPoint(player.position, { x: 0, z: 0 }),
        slot: { x: 0, z: 0 },
        roam: new THREE.Vector2(),
        yaw: layout.tiles[player.position].yaw + Math.PI / 2,
        scale: 1,
      };
      obj.position.copy(t.pos);
      tokens.set(player.id, t);
    }
    return t;
  }

  function startNext(t) {
    const next = t.queue.shift();
    if (!next) {
      t.anim = null;
      return;
    }
    const from = t.pos.clone();
    const to = standPoint(next.index, t.slot);
    let dur = STEP_KINDS.has(next.kind) ? HOP_MS * 0.92 : next.kind === 'flight' ? FLIGHT_MS : next.kind === 'gondola' ? GONDOLA_MS : BLINK_MS;
    // Running behind (a long walk queued up): catch up.
    if (t.queue.length > 3) dur *= 0.55;
    t.anim = { from, to, kind: next.kind, fromIndex: t.index, toIndex: next.index, elapsed: 0, dur };
    t.index = next.index;
  }

  return {
    group,
    tokens,
    /**
     * @param {object} game
     * @param {Record<string,{index:number,kind:string,step:number}>} display
     */
    sync(game, display) {
      const alive = new Set();
      const cur = game.players[game.turn.current];
      currentId = game.status === 'playing' && cur && !cur.bankrupt ? cur.id : null;
      // Ring slots per displayed tile.
      const byTile = new Map();
      for (const p of game.players) {
        if (p.bankrupt) continue;
        const idx = display[p.id]?.index ?? p.position;
        if (!byTile.has(idx)) byTile.set(idx, []);
        byTile.get(idx).push(p.id);
      }
      for (const p of game.players) {
        const t = ensure(p);
        alive.add(p.id);
        t.alive = !p.bankrupt;
        t.obj.visible = t.alive;
        t.pin.visible = t.alive;
        t.jailed = Boolean(p.inJail);
        const d = display[p.id];
        if (!d) continue;
        const mates = byTile.get(d.index) || [p.id];
        const slots = tokenSlots(mates.length, slotRadius);
        t.slot = slots[Math.max(0, mates.indexOf(p.id))];
        if (t.step === -1) {
          t.step = d.step;
          t.index = d.index;
          t.pos.copy(standPoint(d.index, t.slot));
        } else if (d.step !== t.step) {
          t.step = d.step;
          t.queue.push({ index: d.index, kind: d.kind });
          t.roam.set(0, 0);
        }
      }
      for (const [id, t] of tokens) {
        if (!alive.has(id)) {
          group.remove(t.obj, t.pin);
          disposePin(t.pin);
          tokens.delete(id);
        }
      }
    },

    /** Whether a token is mid-move (roaming is paused while it travels). */
    isMoving(id) {
      const t = tokens.get(id);
      return Boolean(t && (t.anim || t.queue.length));
    },

    /** Sets the viewer's roam offset, clamped inside the tile. */
    setRoam(id, x, z) {
      const t = tokens.get(id);
      if (!t || t.anim || t.queue.length) return;
      const tile = layout.tiles[t.index];
      const base = standPoint(t.index, t.slot);
      const p = clampToPolygon(base.x + x, base.z + z, tile.roam);
      t.roam.set(p.x - base.x, p.z - base.z);
    },

    getRoam(id) {
      return tokens.get(id)?.roam ?? null;
    },

    /** World position of a token (for cameras and emotes). */
    positionOf(id) {
      return tokens.get(id)?.obj.position ?? null;
    },

    indexOf(id) {
      return tokens.get(id)?.index ?? null;
    },

    /** True while any token hops, flies, rides or settles (their shadows must follow every frame). */
    get moving() {
      return moving;
    },

    /**
     * @param {number} dtMs
     * @param {number} time seconds
     * @param {number} [pins] map-pin opacity, 1 in the overview, 0 in street view
     * @param {{hideId?:string|null}} [options] token to hide (the 1st-person viewer)
     */
    update(dtMs, time, pins = 1, { hideId = null } = {}) {
      moving = false;
      for (const t of tokens.values()) {
        if (!t.anim && t.queue.length) startNext(t);
        if (t.anim || t.queue.length) moving = true;
        const a = t.anim;
        const obj = t.obj;
        let targetYaw = t.yaw;
        if (a) {
          a.elapsed += dtMs;
          const k = Math.min(1, a.elapsed / a.dur);
          if (STEP_KINDS.has(a.kind)) {
            obj.position.set(lerp(a.from.x, a.to.x, k), TILE_TOP + Math.sin(Math.PI * k) * HOP_HEIGHT, lerp(a.from.z, a.to.z, k));
            targetYaw = Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z);
            t.scale = 1;
          } else if (a.kind === 'flight') {
            const e = easeInOut(k);
            const dist = a.from.distanceTo(a.to);
            obj.position.set(lerp(a.from.x, a.to.x, e), TILE_TOP + Math.sin(Math.PI * e) * (2.5 + dist * 0.28), lerp(a.from.z, a.to.z, e));
            targetYaw = Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z);
          } else if (a.kind === 'gondola') {
            const e = easeInOut(k);
            const p = teleferico.cabinPoint(a.fromIndex, a.toIndex, e);
            if (p) {
              // Step up into the cabin, ride the cable, step out at the far station.
              if (k < 0.08) obj.position.lerpVectors(a.from, teleferico.cabinPoint(a.fromIndex, a.toIndex, 0), k / 0.08);
              else if (k > 0.92) obj.position.lerpVectors(teleferico.cabinPoint(a.fromIndex, a.toIndex, 1), a.to, (k - 0.92) / 0.08);
              else obj.position.copy(p);
            } else {
              // No cable between these corners: a gentle glide high over the pit.
              obj.position.set(lerp(a.from.x, a.to.x, e), TILE_TOP + Math.sin(Math.PI * e) * 7, lerp(a.from.z, a.to.z, e));
            }
            targetYaw = Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z);
          } else {
            // Blink: shrink away, reappear at the destination.
            t.scale = k < 0.45 ? 1 - k / 0.45 : (k - 0.45) / 0.55;
            obj.position.copy(k < 0.45 ? a.from : a.to);
          }
          if (k >= 1) {
            t.pos.copy(a.to);
            t.scale = 1;
            startNext(t);
          }
        } else {
          // At rest: stand on the slot plus any roam offset, facing along the track.
          const tile = layout.tiles[t.index];
          const x = tile.center.x + t.slot.x + t.roam.x;
          const z = tile.center.z + t.slot.z + t.roam.y;
          const dx = x - obj.position.x;
          const dz = z - obj.position.z;
          if (dx * dx + dz * dz > 1e-5) {
            targetYaw = Math.atan2(dx, dz);
            moving = true;
          }
          obj.position.x = lerp(obj.position.x, x, Math.min(1, dtMs / 90));
          obj.position.z = lerp(obj.position.z, z, Math.min(1, dtMs / 90));
          obj.position.y = TILE_TOP;
          t.pos.set(x, TILE_TOP, z);
        }
        t.yaw = lerpAngle(t.yaw, targetYaw, Math.min(1, dtMs / 120));
        obj.rotation.y = t.yaw;
        obj.scale.setScalar(Math.max(0.001, t.scale) * TOKEN_SCALE);
        obj.visible = t.alive !== false && t.id !== hideId;
        if (obj.userData.spin) obj.userData.spin.rotation.z = time * (a ? 40 : 12);
        if (obj.userData.bob) obj.userData.bob.position.y = 0.2 + Math.sin(time * 1.6 + t.id.length) * 0.015;
        // Map pin: the current traveler's bobs and stands a little larger.
        const isCurrent = t.id === currentId;
        t.pin.position.set(obj.position.x, obj.position.y + PIN_HEIGHT * t.scale + (isCurrent ? Math.abs(Math.sin(time * 3)) * 0.16 : 0), obj.position.z);
        const size = PIN_SIZE * (isCurrent ? 1.3 : 1);
        t.pin.scale.set(size * 0.8, size, 1);
        t.pin.material.opacity = pins * (t.jailed ? 0.55 : 1);
        t.pin.visible = t.obj.visible && pins > 0.02;
      }
    },

    dispose() {
      parent.remove(group);
      for (const t of tokens.values()) disposePin(t.pin);
      group.traverse((o) => {
        if (o.geometry && !o.isSprite) o.geometry.dispose();
      });
    },
  };
}
