/* ============================================================================
   3D CHESS — CINEMATIC LIVE ON-BOARD WIZARD'S CHESS COMBAT & SHATTER PHYSICS
   Executes dynamically right on the real 3D squares (fromPos -> targetPos):
   - Attacker turns & marches into melee range; Defender turns & braces!
   - Distinct signature strikes (halberd thrust, rearing warhorse slam, siege
     tower battering ram, crozier slash, jeweled scepter blast, greatsword cleave)
   - Impact flash light + golden shockwave + camera impact shake
   - 36 physical tumbling marble/obsidian/gold shards + rising stone dust puffs!
   ============================================================================ */

import * as THREE from 'three';
import { chessAudio } from '../audio/chessAudio.js';

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Create a live capture sequence controller managing combat, shatter rubble, dust & shake.
 */
export function createCaptureManager(scene) {
  const debrisGroup = new THREE.Group();
  debrisGroup.name = 'ChessShatterDebris';
  scene.add(debrisGroup);

  // Brief fiery/golden flash light right on the shattered square
  const impactFlash = new THREE.PointLight('#ffd27d', 0, 14, 1.8);
  impactFlash.position.set(0, 1.5, 0);
  scene.add(impactFlash);

  const activeDebris = [];
  let activeClash = null;
  let flashTimer = 0;
  let shakeTimer = 0;
  let shakePower = 0;

  function spawnStoneShatter(origin, strikeDir, baseColorHex, trimHex, attackerType, isCheckmateKill = false) {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: baseColorHex,
      roughness: 0.45,
      metalness: 0.14,
      transparent: true,
      opacity: 1,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: trimHex,
      roughness: 0.24,
      metalness: 0.84,
      transparent: true,
      opacity: 1,
    });

    // Trigger bright impact flash & subtle camera shake (amplified on Checkmate King Execution!)
    impactFlash.position.set(origin.x, origin.y + 1.5, origin.z);
    impactFlash.color.set(
      isCheckmateKill
        ? '#fbbf24'
        : attackerType === 'q'
          ? '#f43f5e'
          : attackerType === 'b'
            ? '#fde047'
            : '#ffcf70'
    );
    impactFlash.intensity = isCheckmateKill ? 44 : 28;
    flashTimer = isCheckmateKill ? 0.45 : 0.28;
    shakeTimer = isCheckmateKill ? 0.52 : attackerType === 'r' || attackerType === 'k' ? 0.34 : 0.24;
    shakePower = isCheckmateKill ? 0.58 : attackerType === 'r' || attackerType === 'k' ? 0.42 : 0.26;

    // Faceted carved stone & gold splinters flying outward in the strike cone!
    const count = isCheckmateKill ? 56 : 36;
    for (let i = 0; i < count; i += 1) {
      const isFine = i >= (isCheckmateKill ? 36 : 24);
      const size = isFine ? 0.08 + Math.random() * 0.14 : 0.16 + Math.random() * 0.28;
      const geo =
        i % 3 === 0
          ? new THREE.DodecahedronGeometry(size, 0)
          : i % 3 === 1
            ? new THREE.OctahedronGeometry(size * 1.15, 0)
            : new THREE.BoxGeometry(size * 1.3, size * 0.72, size * 0.92);

      const useGold = isCheckmateKill ? i % 3 === 0 : i % 5 === 0;
      const mesh = new THREE.Mesh(geo, useGold ? trimMat.clone() : stoneMat.clone());
      mesh.castShadow = !isFine;
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.9,
        origin.y + 0.3 + Math.random() * 2.1,
        origin.z + (Math.random() - 0.5) * 0.9
      );

      const spreadScale = isCheckmateKill ? 1.35 : 1.0;
      const spreadX = (Math.random() - 0.5) * 6.4 * spreadScale;
      const spreadZ = (Math.random() - 0.5) * 6.4 * spreadScale;
      const push = ((attackerType === 'p' ? 2.6 : 3.8) + Math.random() * 5.2) * (isCheckmateKill ? 1.2 : 1.0);
      const upward =
        (attackerType === 'p' ? 5.2 + Math.random() * 6.0 : 3.2 + Math.random() * 5.6) *
        (isCheckmateKill ? 1.28 : 1.0);

      debrisGroup.add(mesh);
      activeDebris.push({
        mesh,
        vx: strikeDir.x * push + spreadX,
        vy: upward,
        vz: strikeDir.z * push + spreadZ,
        rx: (Math.random() - 0.5) * 15,
        ry: (Math.random() - 0.5) * 15,
        rz: (Math.random() - 0.5) * 15,
        age: 0,
        maxAge: (isCheckmateKill ? 3.8 : 2.9) + Math.random() * 1.3,
      });
    }

    // Rising carved-marble dust puffs expanding from impact!
    const dustGeo = new THREE.DodecahedronGeometry(0.34, 1);
    const dustCount = isCheckmateKill ? 16 : 10;
    for (let p = 0; p < dustCount; p += 1) {
      const dustMat = new THREE.MeshBasicMaterial({
        color: isCheckmateKill && p % 3 === 0 ? '#fde68a' : baseColorHex,
        transparent: true,
        opacity: isCheckmateKill ? 0.52 : 0.42,
        depthWrite: false,
      });
      const puff = new THREE.Mesh(dustGeo, dustMat);
      const a = (p / dustCount) * Math.PI * 2 + Math.random() * 0.4;
      puff.position.set(
        origin.x + Math.cos(a) * 0.4,
        origin.y + 0.4 + Math.random() * 1.0,
        origin.z + Math.sin(a) * 0.4
      );
      debrisGroup.add(puff);
      activeDebris.push({
        mesh: puff,
        isDust: true,
        vx: Math.cos(a) * (1.2 + Math.random() * 1.8) + strikeDir.x * 0.9,
        vy: 1.2 + Math.random() * 1.6,
        vz: Math.sin(a) * (1.2 + Math.random() * 1.8) + strikeDir.z * 0.9,
        age: 0,
        maxAge: (isCheckmateKill ? 1.35 : 0.95) + Math.random() * 0.35,
      });
    }

    // Expanding golden/royal shockwave rings on the marble square
    const ringCount = isCheckmateKill ? 3 : 2;
    for (let rIdx = 0; rIdx < ringCount; rIdx += 1) {
      const ringGeo = new THREE.RingGeometry(0.24, isCheckmateKill ? 0.62 : 0.52, 28);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color:
          rIdx === 0
            ? '#fef08a'
            : isCheckmateKill && rIdx === 2
              ? '#ef4444'
              : attackerType === 'q'
                ? '#fb7185'
                : '#fbbf24',
        transparent: true,
        opacity: rIdx === 0 ? 0.95 : 0.76,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(origin.x, origin.y + 0.08 + rIdx * 0.03, origin.z);
      debrisGroup.add(ring);
      activeDebris.push({
        mesh: ring,
        isShockwave: true,
        speed: isCheckmateKill ? 7.2 - rIdx * 1.4 : rIdx === 0 ? 5.2 : 3.4,
        age: 0,
        maxAge: (isCheckmateKill ? 0.85 : 0.52) + rIdx * 0.16,
      });
    }
  }

  /**
   * Launch an on-board capture or Checkmate King Execution right between the real 3D models.
   */
  function startCapture({
    attackerMesh,
    defenderMesh,
    fromPos,
    toPos,
    defenderPos,
    isCheckmateKill = false,
    onImpact,
    onComplete,
  }) {
    if (activeClash) {
      finishClash();
    }

    const dx = defenderPos.x - fromPos.x;
    const dz = defenderPos.z - fromPos.z;
    const dist = Math.hypot(dx, dz) || 1;
    const dirX = dx / dist;
    const dirZ = dz / dist;
    const attackYaw = Math.atan2(dirX, dirZ);
    const defendYaw = Math.atan2(-dirX, -dirZ);

    const meleeDist = Math.max(0, dist - 1.46);
    const meleePos = new THREE.Vector3(
      fromPos.x + dirX * meleeDist,
      fromPos.y,
      fromPos.z + dirZ * meleeDist
    );

    activeClash = {
      attackerMesh,
      defenderMesh,
      attackerType: attackerMesh.userData.type,
      isCheckmateKill: Boolean(isCheckmateKill),
      fromPos: fromPos.clone(),
      meleePos,
      toPos: toPos.clone(),
      defenderPos: defenderPos.clone(),
      strikeDir: new THREE.Vector3(dirX, 0, dirZ),
      startYaw: attackerMesh.rotation.y,
      attackYaw,
      defStartYaw: defenderMesh ? defenderMesh.rotation.y : 0,
      defendYaw,
      finalYaw: attackerMesh.userData.color === 'w' ? Math.PI : 0,
      elapsed: 0,
      swingPlayed: false,
      shattered: false,
      onImpact,
      onComplete,
      // Dramatic 4-phase choreography (~1.85s normal, ~2.25s grand Checkmate execution!)
      tApproach: isCheckmateKill ? 0.72 : 0.58,
      tWindup: isCheckmateKill ? 1.24 : 0.98,
      tStrike: isCheckmateKill ? 1.56 : 1.24,
      tClaim: isCheckmateKill ? 2.25 : 1.85,
    };
  }

  function resetPivots(mesh) {
    if (!mesh?.userData) return;
    const { bodyPivot, weaponPivot } = mesh.userData;
    if (bodyPivot) {
      bodyPivot.position.set(0, 0, 0);
      bodyPivot.rotation.set(0, 0, 0);
    }
    if (weaponPivot) {
      weaponPivot.position.z = weaponPivot.userData?.restZ ?? weaponPivot.position.z;
      weaponPivot.rotation.set(0, 0, 0);
    }
  }

  function finishClash() {
    if (!activeClash) return;
    const c = activeClash;
    resetPivots(c.attackerMesh);
    c.attackerMesh.position.copy(c.toPos);
    c.attackerMesh.rotation.y = c.finalYaw;
    if (c.defenderMesh && c.defenderMesh.parent) {
      c.defenderMesh.parent.remove(c.defenderMesh);
    }
    const cb = c.onComplete;
    activeClash = null;
    cb?.();
  }

  function update(dt) {
    // Impact flash & shake decay
    if (flashTimer > 0) {
      flashTimer = Math.max(0, flashTimer - dt);
      impactFlash.intensity = (flashTimer / 0.28) * 28;
    } else {
      impactFlash.intensity = 0;
    }
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
    }

    // 1. Step active on-board combat sequence
    if (activeClash) {
      const c = activeClash;
      c.elapsed += dt;
      const { bodyPivot, weaponPivot } = c.attackerMesh.userData;

      if (c.elapsed <= c.tApproach) {
        // Phase 1: Attacker marches aggressively into range; Defender turns to face threat!
        const p = easeInOut(c.elapsed / c.tApproach);
        c.attackerMesh.position.lerpVectors(c.fromPos, c.meleePos, p);
        const turnDelta = Math.atan2(Math.sin(c.attackYaw - c.startYaw), Math.cos(c.attackYaw - c.startYaw));
        c.attackerMesh.rotation.y = c.startYaw + turnDelta * Math.min(1, p * 2.2);

        if (c.attackerType === 'n') {
          bodyPivot.position.y = Math.sin(p * Math.PI) * 1.45;
          bodyPivot.rotation.x = Math.sin(p * Math.PI) * -0.18;
        } else if (c.attackerType === 'r') {
          // Heavy rumbling siege roll
          bodyPivot.rotation.z = Math.sin(p * Math.PI * 6) * 0.04;
        } else {
          bodyPivot.rotation.x = Math.sin(p * Math.PI) * 0.12;
        }

        // Defender rotates toward attacker once attacker gets close
        if (c.defenderMesh && p > 0.35) {
          const dp = easeInOut((p - 0.35) / 0.65);
          const defDelta = Math.atan2(Math.sin(c.defendYaw - c.defStartYaw), Math.cos(c.defendYaw - c.defStartYaw));
          c.defenderMesh.rotation.y = c.defStartYaw + defDelta * dp;
        }
      } else if (c.elapsed <= c.tWindup) {
        // Phase 2: Dramatic signature wind-up + Defender braces/flinches!
        const p = easeInOut((c.elapsed - c.tApproach) / (c.tWindup - c.tApproach));
        c.attackerMesh.position.copy(c.meleePos);
        c.attackerMesh.rotation.y = c.attackYaw;
        bodyPivot.rotation.z = 0;

        if (c.defenderMesh?.userData?.bodyPivot) {
          c.defenderMesh.rotation.y = c.defendYaw;
          c.defenderMesh.userData.bodyPivot.rotation.x = -0.14 * p;
          c.defenderMesh.userData.bodyPivot.position.z = -0.12 * p;
        }

        if (c.attackerType === 'p') {
          bodyPivot.rotation.x = -0.22 * p;
          weaponPivot.rotation.x = -0.45 * p;
          weaponPivot.position.z = (weaponPivot.userData?.restZ ?? 0.08) - 0.16 * p;
        } else if (c.attackerType === 'n') {
          // Warhorse rears dramatically high on hind legs!
          bodyPivot.rotation.x = -0.62 * p;
          bodyPivot.position.y = 0.62 * p;
        } else if (c.attackerType === 'r') {
          // Rook lifts off marble ready for a crushing slam
          bodyPivot.position.y = 1.05 * p;
          bodyPivot.rotation.x = -0.18 * p;
        } else if (c.attackerType === 'b') {
          // Bishop coils right arm back with crozier staff
          bodyPivot.rotation.y = -0.58 * p;
          weaponPivot.rotation.x = -0.65 * p;
        } else if (c.attackerType === 'q') {
          // Queen rises slightly & draws jeweled scepter high
          bodyPivot.position.y = 0.25 * p;
          bodyPivot.rotation.y = -0.52 * p;
          weaponPivot.rotation.x = -0.78 * p;
        } else {
          // King lifts broad steel greatsword high overhead!
          weaponPivot.rotation.x = -1.05 * p;
          bodyPivot.rotation.x = -0.18 * p;
        }
      } else if (c.elapsed <= c.tStrike) {
        // Phase 3: Explosive signature strike + SHATTER!
        if (!c.swingPlayed) {
          c.swingPlayed = true;
          chessAudio.playSwing();
        }
        const p = easeOutCubic((c.elapsed - c.tWindup) / (c.tStrike - c.tWindup));

        if (c.attackerType === 'p') {
          bodyPivot.rotation.x = -0.22 + 0.62 * p;
          weaponPivot.rotation.x = -0.45 + 1.62 * p;
          bodyPivot.position.z = 0.58 * p;
        } else if (c.attackerType === 'n') {
          bodyPivot.rotation.x = -0.62 + 0.96 * p;
          bodyPivot.position.y = 0.62 * (1 - p);
          bodyPivot.position.z = 0.52 * p;
        } else if (c.attackerType === 'r') {
          bodyPivot.position.y = 1.05 * (1 - p);
          bodyPivot.rotation.x = -0.18 + 0.42 * p;
          bodyPivot.position.z = 0.56 * p;
        } else if (c.attackerType === 'b') {
          bodyPivot.rotation.y = -0.58 + 1.28 * p;
          weaponPivot.rotation.x = -0.65 + 1.65 * p;
        } else if (c.attackerType === 'q') {
          bodyPivot.position.y = 0.25 * (1 - p);
          bodyPivot.rotation.y = -0.52 + 1.22 * p;
          weaponPivot.rotation.x = -0.78 + 1.82 * p;
        } else {
          weaponPivot.rotation.x = -1.05 + 2.35 * p;
          bodyPivot.rotation.x = -0.18 + 0.46 * p;
        }

        // Exact impact moment -> SHATTER DEFENDER INTO RUBBLE + DUST + FLASH!
        if (p >= 0.58 && !c.shattered) {
          c.shattered = true;
          chessAudio.playShatter();
          const defColor = c.defenderMesh?.userData?.baseColorHex || '#cbd5e1';
          const trimHex = c.defenderMesh?.userData?.color === 'w' ? '#dfb747' : '#c68a4b';
          if (c.defenderMesh && c.defenderMesh.parent) {
            c.defenderMesh.parent.remove(c.defenderMesh);
          }
          spawnStoneShatter(c.defenderPos, c.strikeDir, defColor, trimHex, c.attackerType, c.isCheckmateKill);
          c.onImpact?.();
        }
      } else if (c.elapsed <= c.tClaim) {
        // Phase 4: Victor steps smoothly onto the conquered square & recovers weapon stance!
        const p = easeInOut((c.elapsed - c.tStrike) / (c.tClaim - c.tStrike));
        bodyPivot.position.lerp(new THREE.Vector3(0, 0, 0), p);
        bodyPivot.rotation.x *= 1 - p;
        bodyPivot.rotation.y *= 1 - p;
        weaponPivot.rotation.x *= 1 - p;
        weaponPivot.position.z = weaponPivot.userData?.restZ ?? weaponPivot.position.z;
        c.attackerMesh.position.lerpVectors(c.meleePos, c.toPos, p);
        const dYaw = Math.atan2(Math.sin(c.finalYaw - c.attackYaw), Math.cos(c.finalYaw - c.attackYaw));
        c.attackerMesh.rotation.y = c.attackYaw + dYaw * p;
      } else {
        finishClash();
      }
    }

    // 2. Step physical bouncing stone shards, rising marble dust & shockwave rings
    for (let i = activeDebris.length - 1; i >= 0; i -= 1) {
      const d = activeDebris[i];
      d.age += dt;
      if (d.age >= d.maxAge) {
        debrisGroup.remove(d.mesh);
        d.mesh.geometry?.dispose();
        d.mesh.material?.dispose();
        activeDebris.splice(i, 1);
        continue;
      }

      if (d.isShockwave) {
        const p = d.age / d.maxAge;
        d.mesh.scale.setScalar(1 + p * (d.speed || 4.8));
        d.mesh.material.opacity = (1 - p) * 0.88;
        continue;
      }

      if (d.isDust) {
        const p = d.age / d.maxAge;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.vx *= 0.94;
        d.vz *= 0.94;
        d.mesh.scale.setScalar(1 + p * 2.6);
        d.mesh.material.opacity = (1 - p) * 0.36;
        continue;
      }

      d.vy -= 25 * dt; // Gravity
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.y += d.ry * dt;
      d.mesh.rotation.z += d.rz * dt;

      // Bounce off marble chessboard surface (y = 0.14)
      if (d.mesh.position.y < 0.14) {
        d.mesh.position.y = 0.14;
        d.vy = -d.vy * 0.38;
        d.vx *= 0.74;
        d.vz *= 0.74;
        d.rx *= 0.65;
        d.ry *= 0.65;
        d.rz *= 0.65;
      }

      const remain = d.maxAge - d.age;
      if (remain < 0.85) {
        d.mesh.material.opacity = Math.max(0, remain / 0.85);
      }
    }
  }

  function getCameraShake(outVec) {
    if (shakeTimer <= 0) {
      outVec.set(0, 0, 0);
      return outVec;
    }
    const mag = (shakeTimer / 0.34) * shakePower;
    outVec.set(
      (Math.random() - 0.5) * mag,
      (Math.random() - 0.5) * mag * 0.8,
      (Math.random() - 0.5) * mag
    );
    return outVec;
  }

  function cancel() {
    if (!activeClash) return;
    resetPivots(activeClash.attackerMesh);
    activeClash = null;
  }

  return {
    startCapture,
    cancel,
    update,
    getCameraShake,
    getFocusPoint() {
      return activeClash ? activeClash.defenderPos : null;
    },
    isBusy() {
      return Boolean(activeClash);
    },
  };
}
