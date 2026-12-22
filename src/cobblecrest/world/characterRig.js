/* ============================================================================
   COBBLECREST — TRUE-SCALE 1.75m ARTICULATED PLAYFUL FIGURINES
   - Proportioned cleanly to doors (2.65m), floors (3.7m), church & castle!
   - Smooth animated legs & arms when walking/sprinting, jump tuck
   - Visible wooden Bow & Arrow (with live draw pullback!) in Bow & Arrow mode
   - Carried glowing Flag pole on back when carrying a CTF flag
   - Floating nametag sprite + subtle role ring ("IT" / Seeker / Team badge)
   ============================================================================ */

import * as THREE from 'three';

function createNameTagSprite(name, accentColor) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');

  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.beginPath();
  ctx.roundRect(12, 10, 232, 44, 18);
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || 'Player').slice(0, 14), 128, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.85, 0.46, 1);
  sp.position.y = 2.28;
  return sp;
}

export function buildCharacterRig({ name, color = '#38bdf8', team = null }) {
  const root = new THREE.Group();

  const bodyColor = team === 'red' ? '#ef4444' : team === 'blue' ? '#3b82f6' : color;
  const tunicMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.42 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#fde2c4', roughness: 0.48 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#422006', roughness: 0.6 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });

  // Articulated legs (pivots at hip y = 0.76)
  const legL = new THREE.Group();
  legL.position.set(-0.16, 0.76, 0);
  const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.76, 10), pantsMat);
  legLMesh.position.y = -0.38;
  legLMesh.castShadow = true;
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.position.set(0.16, 0.76, 0);
  const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.76, 10), pantsMat);
  legRMesh.position.y = -0.38;
  legRMesh.castShadow = true;
  legR.add(legRMesh);

  // Torso (y = 0.76 .. 1.38)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.64, 12), tunicMat);
  torso.position.y = 1.08;
  torso.castShadow = true;

  // Articulated arms (pivots at shoulder y = 1.34)
  const armL = new THREE.Group();
  armL.position.set(-0.33, 1.34, 0);
  const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.56, 8), tunicMat);
  armLMesh.position.y = -0.26;
  armLMesh.castShadow = true;
  armL.add(armLMesh);

  const armR = new THREE.Group();
  armR.position.set(0.33, 1.34, 0);
  const armRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.56, 8), tunicMat);
  armRMesh.position.y = -0.26;
  armRMesh.castShadow = true;
  armR.add(armRMesh);

  // Head + Hair Cap + Friendly Eyes (total height ~1.76m!)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), skinMat);
  head.position.y = 1.58;
  head.castShadow = true;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.245, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  cap.position.y = 1.61;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
  eyeL.position.set(-0.08, 1.59, -0.2);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
  eyeR.position.set(0.08, 1.59, -0.2);

  // Held Wooden Bow & Arrow (visible in Bow & Arrow mode!)
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0.38, 1.18, -0.34);
  const bowArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.035, 8, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.6 })
  );
  bowArc.rotation.y = Math.PI / 2;
  bowArc.rotation.z = -Math.PI / 2;
  const nockedArrow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.75, 6),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.5 })
  );
  nockedArrow.rotation.x = Math.PI / 2;
  nockedArrow.position.z = -0.15;
  bowGroup.add(bowArc, nockedArrow);
  bowGroup.visible = false;

  // Carried CTF Flag (visible when holding enemy flag!)
  const flagGroup = new THREE.Group();
  flagGroup.position.set(0, 1.25, 0.34);
  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.5 })
  );
  flagPole.position.y = 0.7;
  const flagClothMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.55,
    side: THREE.DoubleSide,
  });
  const flagCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), flagClothMat);
  flagCloth.position.set(0.45, 1.35, 0);
  flagGroup.add(flagPole, flagCloth);
  flagGroup.visible = false;

  // Subtle Role Ring at feet ("IT" / Seeker glow!)
  const roleRingMat = new THREE.MeshBasicMaterial({
    color: '#fb7185',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const roleRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.64, 24), roleRingMat);
  roleRing.rotation.x = -Math.PI / 2;
  roleRing.position.y = 0.06;
  roleRing.visible = false;

  const nameTag = createNameTagSprite(name, bodyColor);

  root.add(legL, legR, torso, armL, armR, head, cap, eyeL, eyeR, bowGroup, flagGroup, roleRing, nameTag);

  return {
    root,
    parts: { legL, legR, armL, armR, bowGroup, nockedArrow, flagGroup, flagClothMat, roleRing, roleRingMat, nameTag, tunicMat },
    updateAnim(speed, onGround, elapsed, { showBow = false, drawPct = 0, carryFlagColor = null, roleGlow = null, hideNameTag = false } = {}) {
      const stride = Math.min(1, speed / 5.5);
      if (onGround && stride > 0.08) {
        const swing = Math.sin(elapsed * (6.5 + stride * 4.5)) * 0.68 * stride;
        legL.rotation.x = swing;
        legR.rotation.x = -swing;
        armL.rotation.x = -swing * 0.8;
        armR.rotation.x = showBow ? -1.35 : swing * 0.8;
      } else if (!onGround) {
        legL.rotation.x = 0.35;
        legR.rotation.x = -0.35;
        armL.rotation.x = -0.5;
        armR.rotation.x = showBow ? -1.35 : -0.5;
      } else {
        legL.rotation.x *= 0.82;
        legR.rotation.x *= 0.82;
        armL.rotation.x *= 0.82;
        armR.rotation.x = showBow ? -1.2 : armR.rotation.x * 0.82;
      }

      bowGroup.visible = showBow;
      if (showBow) {
        nockedArrow.position.z = -0.15 + drawPct * 0.28;
      }
      flagGroup.visible = Boolean(carryFlagColor);
      if (carryFlagColor) {
        flagClothMat.color.set(carryFlagColor);
        flagClothMat.emissive.set(carryFlagColor);
      }
      roleRing.visible = Boolean(roleGlow);
      if (roleGlow) {
        roleRingMat.color.set(roleGlow);
        const pulse = 1 + Math.sin(elapsed * 5) * 0.1;
        roleRing.scale.setScalar(pulse);
      }
      nameTag.visible = !hideNameTag;
    },
  };
}
