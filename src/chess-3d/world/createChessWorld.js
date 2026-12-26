/* ============================================================================
   3D CHESS — PALACE MARBLE HALL & HIGH-CONTRAST 3D CHESSBOARD CONTROLLER
   - High-contrast beveled Ivory Carrara Marble & Deep Obsidian 8×8 grid
     over a gilded brass substrate so the checkerboard pattern pops clearly!
   - Brass A-H / 1-8 coordinates on all 4 board edges
   - Full rectangular Palace Marble Hall with arched windows, red velvet
     curtains, closed double wooden doors, candle chandelier, wall torches,
     and realistic Day / Sunset / Night / Sunrise window lighting cycle
   - Live on-board Wizard's Chess combat with shatter physics & impact shake
   - Unbounded 360°+ orbit (clamped cleanly inside the hall) + presets
   ============================================================================ */

import * as THREE from 'three';
import { FILES, findKing } from '../engine/chessEngine.js';
import { chessAudio } from '../audio/chessAudio.js';
import { buildChessPieceModel } from './pieceModels.js';
import { createCaptureManager } from './captureSequence.js';
import { buildPalaceHall } from './palaceHall.js';

const SQ_SIZE = 2.4;
const BOARD_HALF = (8 * SQ_SIZE) / 2;

export function squareToWorld(r, c) {
  return new THREE.Vector3((c - 3.5) * SQ_SIZE, 0, (r - 3.5) * SQ_SIZE);
}

function createMarbleSquareTexture(isLight) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // High-contrast palace Carrara Ivory vs Deep Royal Obsidian!
  ctx.fillStyle = isLight ? '#f4ede0' : '#1b2230';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic marble veins
  ctx.strokeStyle = isLight ? 'rgba(138, 122, 102, 0.22)' : 'rgba(148, 163, 184, 0.14)';
  for (let v = 0; v < 8; v += 1) {
    ctx.lineWidth = 1.2 + (v % 3);
    ctx.beginPath();
    let y = (v * 33) % 256;
    ctx.moveTo(0, y);
    for (let x = 24; x <= 256; x += 24) {
      y += Math.sin(x * 0.035 + v * 2.1) * 11;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Crisp subtle inner chamfer border so every square tile reads cleanly!
  ctx.strokeStyle = isLight ? 'rgba(160, 140, 110, 0.35)' : 'rgba(212, 175, 55, 0.22)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCoordLabel(text) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e5c158';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
}

export function createChessWorld(
  container,
  initialState,
  { onSquareClick, perspective = 'w', onTimePhaseChange, onCheckmateSlain } = {}
) {
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#221e1a');
  scene.fog = new THREE.FogExp2('#221e1a', 0.0042);

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.4, 240);

  // Build the Grand Rectangular Marble Palace Hall + Day/Night Window Lighting!
  const palace = buildPalaceHall(scene);

  // Ceremonial Carved Walnut & Brass Chessboard Table Pedestal
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD_HALF * 2 + 3.0, 1.05, BOARD_HALF * 2 + 3.0),
    new THREE.MeshStandardMaterial({ color: '#241b16', roughness: 0.44, metalness: 0.22 })
  );
  plinth.position.y = -0.68;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  scene.add(plinth);

  // Gilded brass inlay rim & dark grout substrate under the beveled marble squares
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.85, roughness: 0.24 });
  const rimFrame = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD_HALF * 2 + 0.52, 0.16, BOARD_HALF * 2 + 0.52),
    brassMat
  );
  rimFrame.position.y = -0.09;
  scene.add(rimFrame);

  const groutBase = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD_HALF * 2 + 0.04, 0.14, BOARD_HALF * 2 + 0.04),
    new THREE.MeshStandardMaterial({ color: '#0d1117', roughness: 0.5, metalness: 0.4 })
  );
  groutBase.position.y = -0.085;
  scene.add(groutBase);

  // 8×8 HIGH-CONTRAST BEVELED MARBLE & OBSIDIAN CHECKERBOARD TILES
  const lightTex = createMarbleSquareTexture(true);
  const darkTex = createMarbleSquareTexture(false);
  const lightSqMat = new THREE.MeshStandardMaterial({
    map: lightTex,
    roughness: 0.26,
    metalness: 0.06,
  });
  const darkSqMat = new THREE.MeshStandardMaterial({
    map: darkTex,
    roughness: 0.22,
    metalness: 0.18,
  });

  const squareMeshes = [];
  // Inset slightly (0.968) so every square shows crisp dark/brass grout lines between tiles!
  const sqGeo = new THREE.BoxGeometry(SQ_SIZE * 0.968, 0.16, SQ_SIZE * 0.968);

  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const isLight = (r + c) % 2 === 0;
      const sq = new THREE.Mesh(sqGeo, isLight ? lightSqMat : darkSqMat);
      const pos = squareToWorld(r, c);
      sq.position.set(pos.x, -0.075, pos.z);
      sq.receiveShadow = true;
      sq.userData = { r, c };
      scene.add(sq);
      squareMeshes.push(sq);
    }
  }

  // Brass Board Coordinates on ALL 4 edges (readable from both White & Black perspectives!)
  const labelGeo = new THREE.PlaneGeometry(0.95, 0.95);
  for (let i = 0; i < 8; i += 1) {
    const fMat = createCoordLabel(FILES[i].toUpperCase());
    const fSouth = new THREE.Mesh(labelGeo, fMat);
    fSouth.rotation.x = -Math.PI / 2;
    fSouth.position.set((i - 3.5) * SQ_SIZE, 0.02, BOARD_HALF + 0.78);
    scene.add(fSouth);

    const fNorth = new THREE.Mesh(labelGeo, fMat);
    fNorth.rotation.x = -Math.PI / 2;
    fNorth.rotation.z = Math.PI;
    fNorth.position.set((i - 3.5) * SQ_SIZE, 0.02, -BOARD_HALF - 0.78);
    scene.add(fNorth);

    const rMat = createCoordLabel(String(8 - i));
    const rWest = new THREE.Mesh(labelGeo, rMat);
    rWest.rotation.x = -Math.PI / 2;
    rWest.position.set(-BOARD_HALF - 0.78, 0.02, (i - 3.5) * SQ_SIZE);
    scene.add(rWest);

    const rEast = new THREE.Mesh(labelGeo, rMat);
    rEast.rotation.x = -Math.PI / 2;
    rEast.rotation.z = Math.PI;
    rEast.position.set(BOARD_HALF + 0.78, 0.02, (i - 3.5) * SQ_SIZE);
    scene.add(rEast);
  }

  const overlayGroup = new THREE.Group();
  scene.add(overlayGroup);

  const piecesGroup = new THREE.Group();
  scene.add(piecesGroup);

  const captureManager = createCaptureManager(scene);

  const pieceMeshes = new Map();
  const glidingMoves = [];
  let pendingCheckmateTimer = null;

  function clearPendingCheckmate() {
    if (pendingCheckmateTimer) {
      clearTimeout(pendingCheckmateTimer);
      pendingCheckmateTimer = null;
    }
  }

  /**
   * Checks whether a specific piece on `(r, c)` directly attacks `(targetR, targetC)`.
   * Used on checkmate to find the exact figure delivering mate (handles both direct
   * mates AND discovered / castling checkmates!).
   */
  function pieceAttacksSquare(board, r, c, targetR, targetC) {
    const p = board[r]?.[c];
    if (!p) return false;
    const dr = targetR - r;
    const dc = targetC - c;

    if (p.type === 'p') {
      const dir = p.color === 'w' ? -1 : 1;
      return dr === dir && Math.abs(dc) === 1;
    }
    if (p.type === 'n') {
      return (Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2);
    }
    if (p.type === 'k') {
      return Math.abs(dr) <= 1 && Math.abs(dc) <= 1 && (dr !== 0 || dc !== 0);
    }
    const isDiag = Math.abs(dr) === Math.abs(dc) && dr !== 0;
    const isOrtho = (dr === 0 || dc === 0) && (dr !== 0 || dc !== 0);
    if ((p.type === 'b' && !isDiag) || (p.type === 'r' && !isOrtho) || (p.type === 'q' && !isDiag && !isOrtho)) {
      return false;
    }
    const stepR = Math.sign(dr);
    const stepC = Math.sign(dc);
    let cr = r + stepR;
    let cc = c + stepC;
    while (cr !== targetR || cc !== targetC) {
      if (board[cr][cc]) return false;
      cr += stepR;
      cc += stepC;
    }
    return true;
  }

  function findCheckmateExecutioner(board, last, kingSq) {
    if (!kingSq) return null;
    // 1. Prefer the exact piece that just moved to `last.to` if it attacks the King directly
    const movedPiece = board[last.to.r]?.[last.to.c];
    if (movedPiece && pieceAttacksSquare(board, last.to.r, last.to.c, kingSq.r, kingSq.c)) {
      return { piece: movedPiece, sq: last.to };
    }
    // 2. If castling delivered checkmate, prefer the castled Rook!
    if (last.castling) {
      const rookC = last.castling === 'K' ? 5 : 3;
      const rook = board[last.from.r]?.[rookC];
      if (rook && pieceAttacksSquare(board, last.from.r, rookC, kingSq.r, kingSq.c)) {
        return { piece: rook, sq: { r: last.from.r, c: rookC } };
      }
    }
    // 3. Discovered checkmate: find the winning side's figure delivering the fatal check!
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const p = board[r][c];
        if (p && p.color === last.piece.color && pieceAttacksSquare(board, r, c, kingSq.r, kingSq.c)) {
          return { piece: p, sq: { r, c } };
        }
      }
    }
    return movedPiece ? { piece: movedPiece, sq: last.to } : null;
  }

  function syncPiecesImmediate(board) {
    clearPendingCheckmate();
    captureManager.cancel();
    for (const m of pieceMeshes.values()) {
      piecesGroup.remove(m);
    }
    pieceMeshes.clear();
    glidingMoves.length = 0;

    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const p = board[r][c];
        if (!p) continue;
        const mesh = buildChessPieceModel(p.type, p.color);
        mesh.position.copy(squareToWorld(r, c));
        mesh.rotation.y = p.color === 'w' ? Math.PI : 0;
        mesh.userData.square = { r, c };
        piecesGroup.add(mesh);
        pieceMeshes.set(p.id, mesh);
      }
    }
  }

  syncPiecesImmediate(initialState.board);

  let latestSeq = initialState.seq;
  let cinematicCam = true;

  function updateHighlights({ state, selectedSquare, legalMoves }) {
    while (overlayGroup.children.length > 0) {
      const child = overlayGroup.children[0];
      overlayGroup.remove(child);
      child.geometry?.dispose();
      child.material?.dispose();
    }

    const addSquareTint = (r, c, colorHex, opacity = 0.36) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(SQ_SIZE * 0.94, SQ_SIZE * 0.94),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      const p = squareToWorld(r, c);
      m.position.set(p.x, 0.025, p.z);
      overlayGroup.add(m);
    };

    const last = state.history[state.history.length - 1];
    if (last) {
      addSquareTint(last.from.r, last.from.c, '#f59e0b', 0.24);
      addSquareTint(last.to.r, last.to.c, '#f59e0b', 0.34);
    }

    if (state.status === 'check' || state.status === 'checkmate') {
      const k = findKing(state.board, state.turn);
      if (k) addSquareTint(k.r, k.c, '#ef4444', 0.56);
    }

    if (selectedSquare) {
      addSquareTint(selectedSquare.r, selectedSquare.c, '#2dd4bf', 0.45);
    }

    for (const mv of legalMoves || []) {
      const p = squareToWorld(mv.to.r, mv.to.c);
      if (mv.captured) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(SQ_SIZE * 0.32, SQ_SIZE * 0.45, 26),
          new THREE.MeshBasicMaterial({
            color: '#f43f5e',
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(p.x, 0.04, p.z);
        overlayGroup.add(ring);
      } else {
        const dot = new THREE.Mesh(
          new THREE.CircleGeometry(SQ_SIZE * 0.16, 20),
          new THREE.MeshBasicMaterial({ color: '#2dd4bf', transparent: true, opacity: 0.85, depthWrite: false })
        );
        dot.rotation.x = -Math.PI / 2;
        dot.position.set(p.x, 0.04, p.z);
        overlayGroup.add(dot);
      }
    }
  }

  function updateState(nextState, { selectedSquare, legalMoves } = {}) {
    updateHighlights({ state: nextState, selectedSquare, legalMoves });

    if (nextState.seq === latestSeq) return;

    if (nextState.seq < latestSeq || nextState.seq > latestSeq + 1) {
      latestSeq = nextState.seq;
      syncPiecesImmediate(nextState.board);
      return;
    }

    latestSeq = nextState.seq;
    const last = nextState.history[nextState.history.length - 1];
    if (!last) {
      syncPiecesImmediate(nextState.board);
      return;
    }

    const attackerMesh = pieceMeshes.get(last.piece.id);
    const fromPos = squareToWorld(last.from.r, last.from.c);
    const toPos = squareToWorld(last.to.r, last.to.c);

    const swapPromotionIfNeeded = () => {
      if (!last.promotion) return;
      const oldMesh = pieceMeshes.get(last.piece.id);
      if (oldMesh) piecesGroup.remove(oldMesh);
      const promoted = buildChessPieceModel(last.promotion, last.piece.color);
      promoted.position.copy(toPos);
      promoted.rotation.y = last.piece.color === 'w' ? Math.PI : 0;
      promoted.userData.square = { r: last.to.r, c: last.to.c };
      piecesGroup.add(promoted);
      pieceMeshes.set(last.piece.id, promoted);
    };

    const finishMoveAndMaybeSlayKing = () => {
      swapPromotionIfNeeded();
      if (nextState.status !== 'checkmate') return;

      const checkmateSeq = nextState.seq;
      const kingSq = findKing(nextState.board, nextState.turn);
      const kingPiece = kingSq ? nextState.board[kingSq.r]?.[kingSq.c] : null;
      const exec = findCheckmateExecutioner(nextState.board, last, kingSq);

      clearPendingCheckmate();
      pendingCheckmateTimer = setTimeout(() => {
        pendingCheckmateTimer = null;
        if (latestSeq !== checkmateSeq) return;
        const kingMesh = kingPiece ? pieceMeshes.get(kingPiece.id) : null;
        const execMesh = exec ? pieceMeshes.get(exec.piece.id) : null;
        if (!kingMesh || !execMesh || !kingSq) {
          chessAudio.playVictory();
          onCheckmateSlain?.(checkmateSeq);
          return;
        }
        const execFromPos = squareToWorld(exec.sq.r, exec.sq.c);
        const kingPos = squareToWorld(kingSq.r, kingSq.c);
        pieceMeshes.delete(kingPiece.id);
        execMesh.userData.square = { r: kingSq.r, c: kingSq.c };

        captureManager.startCapture({
          attackerMesh: execMesh,
          defenderMesh: kingMesh,
          fromPos: execFromPos,
          toPos: kingPos,
          defenderPos: kingPos,
          isCheckmateKill: true,
          onImpact: () => {
            setTimeout(() => {
              if (latestSeq === checkmateSeq) chessAudio.playVictory();
            }, 220);
          },
          onComplete: () => {
            if (latestSeq === checkmateSeq) {
              onCheckmateSlain?.(checkmateSeq);
            }
          },
        });
      }, 260);
    };

    if (last.captured && attackerMesh) {
      const defenderMesh = pieceMeshes.get(last.captured.id);
      const defSq = last.capturedAt || last.to;
      const defenderPos = squareToWorld(defSq.r, defSq.c);
      pieceMeshes.delete(last.captured.id);
      attackerMesh.userData.square = { r: last.to.r, c: last.to.c };

      captureManager.startCapture({
        attackerMesh,
        defenderMesh,
        fromPos,
        toPos,
        defenderPos,
        onComplete: finishMoveAndMaybeSlayKing,
      });
    } else if (attackerMesh) {
      chessAudio.playMove();
      attackerMesh.userData.square = { r: last.to.r, c: last.to.c };
      let hasCastledRook = false;

      if (last.castling) {
        const row = last.from.r;
        const rookFromC = last.castling === 'K' ? 7 : 0;
        const rookToC = last.castling === 'K' ? 5 : 3;
        const rookPiece = nextState.board[row][rookToC];
        const rookMesh = rookPiece ? pieceMeshes.get(rookPiece.id) : null;
        if (rookMesh) {
          hasCastledRook = true;
          rookMesh.userData.square = { r: row, c: rookToC };
          glidingMoves.push({
            mesh: rookMesh,
            from: squareToWorld(row, rookFromC),
            to: squareToWorld(row, rookToC),
            elapsed: 0,
            duration: 0.5,
            isKnight: false,
            onComplete: finishMoveAndMaybeSlayKing,
          });
        }
      }

      glidingMoves.push({
        mesh: attackerMesh,
        from: fromPos,
        to: toPos,
        elapsed: 0,
        duration: 0.44,
        isKnight: last.piece.type === 'n',
        onComplete: hasCastledRook ? swapPromotionIfNeeded : finishMoveAndMaybeSlayKing,
      });
    } else {
      syncPiecesImmediate(nextState.board);
      if (nextState.status === 'checkmate') {
        chessAudio.playVictory();
        onCheckmateSlain?.(nextState.seq);
      }
    }

    if (nextState.status === 'check') {
      setTimeout(() => chessAudio.playCheck(), last.captured ? 1250 : 320);
    }
  }

  // Smooth unbounded 360°+ orbit camera clamped neatly inside the Marble Palace Hall
  const orbit = {
    yaw: perspective === 'b' ? Math.PI : 0,
    pitch: 0.72,
    distance: 25.5,
  };

  function setCameraPreset(preset) {
    if (preset === 'white') {
      orbit.yaw = 0;
      orbit.pitch = 0.68;
      orbit.distance = 26.5;
    } else if (preset === 'black') {
      orbit.yaw = Math.PI;
      orbit.pitch = 0.68;
      orbit.distance = 26.5;
    } else if (preset === 'top') {
      orbit.pitch = 1.46;
      orbit.distance = 25.5;
    } else if (preset === 'hall') {
      // Dramatic low medieval castle panorama showcasing chandelier, arched windows, swept curtains & doors!
      orbit.pitch = 0.14;
      orbit.distance = 34.5;
    }
  }

  const camSmoothPos = new THREE.Vector3(0, 17, perspective === 'b' ? -19 : 19);
  const camSmoothLook = new THREE.Vector3(0, 0.8, 0);

  let dragging = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const onPointerDown = (e) => {
    dragging = true;
    dragMoved = false;
    lastX = e.clientX;
    lastY = e.clientY;
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    lastX = e.clientX;
    lastY = e.clientY;
    orbit.yaw -= dx * 0.007;
    // Allow tilting down to -0.24 so players can look UP at the chandelier & vaulted ceiling!
    orbit.pitch = Math.max(-0.24, Math.min(1.48, orbit.pitch + dy * 0.0055));
  };

  const onPointerUp = (e) => {
    if (!dragMoved && onSquareClick) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const pieceHits = raycaster.intersectObjects(piecesGroup.children, true);
      if (pieceHits.length > 0) {
        let obj = pieceHits[0].object;
        while (obj && !obj.userData?.square) obj = obj.parent;
        if (obj?.userData?.square) {
          onSquareClick(obj.userData.square.r, obj.userData.square.c);
          dragging = false;
          return;
        }
      }

      const sqHits = raycaster.intersectObjects(squareMeshes, false);
      if (sqHits.length > 0 && sqHits[0].object.userData) {
        onSquareClick(sqHits[0].object.userData.r, sqHits[0].object.userData.c);
      }
    }
    dragging = false;
  };

  const onWheel = (e) => {
    e.preventDefault();
    orbit.distance = Math.max(12, Math.min(44, orbit.distance * (1 + e.deltaY * 0.00085)));
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  const shakeVec = new THREE.Vector3();
  let rafId = 0;
  let prevTime = performance.now();
  const startClock = prevTime;
  let lastReportedPhase = '';

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    const elapsed = (now - startClock) / 1000;
    prevTime = now;

    // Update Castle Hall day/sunset/night/sunrise cycle & auto-hide center chandelier in steep/Top-Down angles!
    palace.update(dt, elapsed, { hideCenterChandelier: orbit.pitch > 1.02 });
    const phase = palace.getTimeInfo().phase;
    if (phase !== lastReportedPhase) {
      lastReportedPhase = phase;
      onTimePhaseChange?.(phase);
    }

    // Step smooth non-capture piece glides
    for (let i = glidingMoves.length - 1; i >= 0; i -= 1) {
      const gm = glidingMoves[i];
      gm.elapsed += dt;
      const p = Math.min(1, gm.elapsed / gm.duration);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      gm.mesh.position.lerpVectors(gm.from, gm.to, e);
      if (gm.isKnight) {
        gm.mesh.position.y = Math.sin(p * Math.PI) * 1.9;
      }
      if (p >= 1) {
        gm.mesh.position.copy(gm.to);
        gm.onComplete?.();
        glidingMoves.splice(i, 1);
      }
    }

    captureManager.update(dt);

    // Camera framing (allows looking UP at chandelier & vaulted ceiling + wider zoom inside 68x112 castle hall!)
    const clashFocus = cinematicCam ? captureManager.getFocusPoint() : null;
    const dist = clashFocus ? Math.min(orbit.distance, 17.2) : orbit.distance;
    const targetX = clashFocus ? clashFocus.x * 0.68 : 0;
    const targetZ = clashFocus ? clashFocus.z * 0.68 : 0;
    // When tilting upward (orbit.pitch < 0.25), keep camera above floor and raise gaze smoothly toward chandelier!
    const upTilt = !clashFocus && orbit.pitch < 0.25 ? (0.25 - orbit.pitch) * 28 : 0;
    const targetY = clashFocus ? 1.15 : 0.7 + upTilt;

    const effPitch = Math.max(0.08, orbit.pitch);
    const horiz = Math.cos(effPitch) * dist;
    desiredPos.set(
      Math.max(-30.5, Math.min(30.5, targetX + Math.sin(orbit.yaw) * horiz)),
      Math.max(2.6, Math.min(26.8, 0.7 + Math.sin(effPitch) * dist)),
      Math.max(-50.5, Math.min(50.5, targetZ + Math.cos(orbit.yaw) * horiz))
    );
    desiredLook.set(targetX, targetY, targetZ);

    camSmoothPos.lerp(desiredPos, Math.min(1, dt * 6.5));
    camSmoothLook.lerp(desiredLook, Math.min(1, dt * 6.5));

    captureManager.getCameraShake(shakeVec);
    camera.position.copy(camSmoothPos).add(shakeVec);
    camera.lookAt(camSmoothLook);

    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(animate);

  return {
    updateState,
    setCameraPreset,
    setCinematicCam(enabled) {
      cinematicCam = Boolean(enabled);
    },
    setTimeMode(mode) {
      palace.setTimeMode(mode);
    },
    dispose() {
      clearPendingCheckmate();
      captureManager.cancel();
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
    },
  };
}
