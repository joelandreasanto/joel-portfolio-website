/* ============================================================================
   VOLLEY TRAINER - ASVZ SYSTEM & ROTATION SIMULATOR (2D + 3D)
   - 4 ASVZ Systems: Läufer 1, 6-2 unspezialisiert, 6-2 spezialisiert, 5-1
   - Optional Libera toggle (OFF by default, replaces back-row Middle except serve)
   - 6 Rotations (R1..R6), 4 Scenarios (Receive K1, Own Serve, Attack, Defense K2)
   - True pointer Drag & Drop from Sideline directly onto BOTH 2D & 3D courts
     plus tap-to-select -> tap-to-place for touch & quick practice
   - Two-stage Autocheck: exact FIVB overlap rules (red connector lines) +
     generous tactical zone check with 1-2 sentence actionable feedback
   - Rally animation (up to 5 exchanges, modern FIVB ball-toss switch rule) +
     5-step Step-by-Step scrubber + Quiz Mode with Score & Streak
   - Bilingual DE (Swiss German, ss) / EN synced with portfolio language switch
   ============================================================================ */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';

/* ============================================================================
   1. DESIGN TOKENS, ROLE COLORS (ASVZ) & TRANSLATIONS (DE / EN)
   ============================================================================ */

const ROLE_STYLES = {
  P: { bg: '#EF4444', dark: '#B91C1C', border: '#FCA5A5', text: '#FFFFFF', labelDe: 'Pass / Läufer', labelEn: 'Setter' },
  A: { bg: '#22C55E', dark: '#15803D', border: '#86EFAC', text: '#FFFFFF', labelDe: 'Aussen', labelEn: 'Outside' },
  M: { bg: '#3B82F6', dark: '#1D4ED8', border: '#93C5FD', text: '#FFFFFF', labelDe: 'Mitte', labelEn: 'Middle' },
  D: { bg: '#F8FAFC', dark: '#CBD5E1', border: '#94A3B8', text: '#0F172A', labelDe: 'Diagonal', labelEn: 'Opposite' },
  W: { bg: '#F8FAFC', dark: '#CBD5E1', border: '#94A3B8', text: '#0F172A', labelDe: 'Angreifer', labelEn: 'Attacker' },
  L: { bg: '#111827', dark: '#030712', border: '#E2E8F0', text: '#F8FAFC', labelDe: 'Libera', labelEn: 'Libero' },
};

const TEXT = {
  de: {
    back: 'Portfolio',
    title: 'Volley Trainer',
    subtitle: 'ASVZ System- & Rotationstrainer',
    mode2d: '2D',
    mode3d: '3D',
    labels: 'Namen',
    zones: 'Zonen',
    libera: 'Libera',
    quiz: 'Quiz',
    info: 'System-Info',
    system: 'Spielsystem',
    rotation: 'Rotation',
    scenario: 'Szenario',
    perspective: 'Sicht / Rolle',
    allPlayers: 'Alle 6 platzieren',
    onlyMyRole: 'Nur meine Rolle',
    allHighlight: 'Alle 6 (Fokus)',
    sideline: 'Seitenlinie',
    sidelineHint: 'Ziehen oder antippen -> aufs Feld setzen',
    allPlaced: 'Alle Spieler auf dem Feld',
    check: 'Prüfen',
    hint: 'Tipp',
    solution: 'Lösung',
    reset: 'Reset',
    nextQuiz: 'Nächste Aufgabe',
    score: 'Punkte',
    streak: 'Serie',
    rallyPlay: 'Rallye abspielen',
    rallyPause: 'Pause',
    rallyStop: 'Stopp',
    rallyCount: 'Ballwechsel',
    stepMode: 'Schritt-für-Schritt',
    setterDigNote: (backupLabel) => `K2: Pass verteidigt -> Ersatz-Zuspiel durch ${backupLabel}!`,
    fivbNote: 'FIVB-Regel: Wechsel erlaubt ab gegnerischem Aufwurf',
    opponentLabel: 'GEGNER',
    ownLabel: 'EIGENES FELD',
    netLabel: 'NETZ',
    camStandard: 'Standard',
    camPlayer: 'Spieler-Sicht',
    camIso: 'Isometrisch',
    camHint: 'Ziehen = Drehen · Scroll = Zoom · Klick/Drag = Spieler',
    scenarios: {
      receive: 'Annahme (K1)',
      serve: 'Eigener Service',
      attack: 'Angriff',
      defense: 'Defensive (K2)',
    },
    defLanes: {
      base: 'Basis',
      left: 'Angriff Pos 2 (Rechts)',
      mid: 'Angriff Pos 3 (Mitte)',
      right: 'Angriff Pos 4 (Links)',
    },
    steps: [
      '1. Aufstellung',
      '2. Aufwurf & Laufwege',
      '3. Zuspiel & Angriff',
      '4. Block & Defensive',
      '5. Transition K2',
    ],
    systems: {
      laeufer1: {
        name: 'Läufer 1',
        short: '6:6 mit Läufer 1',
        desc: 'Einstiegssystem ohne Spezialisierung: Immer wer auf Position 1 rotiert, ist Passeur (Rot) und läuft zum Zuspiel auf Pos. 2.5 ein. Alle 3 Netzspieler können angreifen.',
      },
      '6-2-unspez': {
        name: '6-2 unspez.',
        short: '2 Passeure diagonal',
        desc: 'Zwei gegenüberliegende Passeure (Rot): Der hintere läuft ein und spielt zu. Der vordere wechselt am Netz auf Pos. 2 - ausser der hintere Passeur steht auf Pos. 1 (dann bleibt der vordere auf Pos. 4).',
      },
      '6-2-spez': {
        name: '6-2 spezial.',
        short: 'Pass, Aussen, Mitte',
        desc: 'Alle Spieler haben feste Rollen: Pass (Rot) auf 2/1, Aussen (Grün) auf 4/6, Mitte (Blau) auf 3/5. Immer der hintere Passeur stellt zu, sodass vorne 3 Angreifer bereitstehen.',
      },
      '5-1': {
        name: '5-1 System',
        short: '1 Pass + 1 Diagonal',
        desc: 'Nur ein Zuspieler (Rot) stellt in allen 6 Rotationen zu - aus dem Rückraum (R1-R3) als Läufer und am Netz (R4-R6) direkt auf Pos. 2. Gegenüber steht die Diagonalposition (Weiss).',
      },
    },
    feedback: {
      incomplete: 'Platziere zuerst alle Spieler von der Seitenlinie auf dem Feld.',
      perfect: 'Perfekt aufgestellt! Alle Aufstellungsregeln und taktischen Zonen sitzen - starte jetzt die Rallye-Animation.',
      improvablePrefix: 'Regelkonform, aber taktisch optimierbar:',
      wrongPrefix: 'Taktisch noch nicht ideal:',
      overlapPrefix: 'Aufstellungsfehler:',
      frontBack: (back, front) => `${back} muss beim Aufwurf hinter ${front} stehen.`,
      leftRight: (left, right) => `${left} muss beim Aufwurf links von ${right} stehen.`,
      tipMove: (p, dir) => `${p} sollte ${dir} positioniert werden.`,
      dirForward: 'weiter vorne Richtung Netz',
      dirBack: 'weiter hinten im Rückraum',
      dirLeft: 'weiter links',
      dirRight: 'weiter rechts',
      dirServe: 'hinter der Grundlinie zum Service',
      dirSetterHide: 'näher beim Vorderspieler, um aus der Annahme zu bleiben',
    },
  },
  en: {
    back: 'Portfolio',
    title: 'Volley Trainer',
    subtitle: 'ASVZ System & Rotation Simulator',
    mode2d: '2D',
    mode3d: '3D',
    labels: 'Labels',
    zones: 'Zones',
    libera: 'Libero',
    quiz: 'Quiz',
    info: 'System Info',
    system: 'System',
    rotation: 'Rotation',
    scenario: 'Scenario',
    perspective: 'Perspective / Role',
    allPlayers: 'Place all 6',
    onlyMyRole: 'Only my role',
    allHighlight: 'All 6 (Focus)',
    sideline: 'Sideline',
    sidelineHint: 'Drag or tap -> place on court',
    allPlaced: 'All players on court',
    check: 'Check',
    hint: 'Hint',
    solution: 'Solution',
    reset: 'Reset',
    nextQuiz: 'Next Challenge',
    score: 'Score',
    streak: 'Streak',
    rallyPlay: 'Play Rally',
    rallyPause: 'Pause',
    rallyStop: 'Stop',
    rallyCount: 'Rally',
    stepMode: 'Step-by-Step',
    setterDigNote: (backupLabel) => `K2: Setter digs -> Backup set by ${backupLabel}!`,
    fivbNote: 'FIVB Rule: Switching allowed on opponent ball toss',
    opponentLabel: 'OPPONENT',
    ownLabel: 'OWN COURT',
    netLabel: 'NET',
    camStandard: 'Standard',
    camPlayer: 'Player View',
    camIso: 'Isometric',
    camHint: 'Drag = Orbit · Scroll = Zoom · Click/Drag = Players',
    scenarios: {
      receive: 'Serve Receive (K1)',
      serve: 'Own Serve',
      attack: 'Attack (Offense)',
      defense: 'Defense (K2)',
    },
    defLanes: {
      base: 'Base',
      left: 'Attack Pos 2 (Right)',
      mid: 'Attack Pos 3 (Middle)',
      right: 'Attack Pos 4 (Left)',
    },
    steps: [
      '1. Lineup',
      '2. Toss & Switches',
      '3. Set & Attack',
      '4. Block & Defense',
      '5. Transition K2',
    ],
    systems: {
      laeufer1: {
        name: 'Setter 1 (Läufer 1)',
        short: '6:6 with Pos 1 Setter',
        desc: 'Entry system without specialization: Whoever rotates to Pos 1 becomes the Setter (Red) and penetrates to 2.5. All 3 front-row players are available to attack.',
      },
      '6-2-unspez': {
        name: '6-2 Unspec.',
        short: '2 Opposite Setters',
        desc: 'Two opposite Setters (Red): Back-row setter penetrates to set. Front-row setter switches to Pos 2 at the net - except when back-row setter is on Pos 1 (front setter stays on Pos 4).',
      },
      '6-2-spez': {
        name: '6-2 Spec.',
        short: 'Setter, Outside, Middle',
        desc: 'Full role specialization: Setter (Red) on 2/1, Outside (Green) on 4/6, Middle (Blue) on 3/5. Back-row setter always penetrates so all 3 front-row hitters attack.',
      },
      '5-1': {
        name: '5-1 System',
        short: '1 Setter + 1 Opposite',
        desc: 'One Setter (Red) runs the offense in all 6 rotations - penetrating from the back row (R1-R3) and setting from the front row (R4-R6). Opposite (White) stands diagonally across.',
      },
    },
    feedback: {
      incomplete: 'Place all players from the sideline onto the court first.',
      perfect: 'Spot on! All overlap rules and tactical zones are nailed - launch the rally animation to see it in motion.',
      improvablePrefix: 'Legal lineup, but tactically improvable:',
      wrongPrefix: 'Tactical adjustment needed:',
      overlapPrefix: 'Overlap fault:',
      frontBack: (back, front) => `${back} must stay behind ${front} until the toss.`,
      leftRight: (left, right) => `${left} must stay to the left of ${right} until the toss.`,
      tipMove: (p, dir) => `${p} should be positioned ${dir}.`,
      dirForward: 'closer to the net',
      dirBack: 'deeper in the backcourt',
      dirLeft: 'further to the left',
      dirRight: 'further to the right',
      dirServe: 'behind the baseline to serve',
      dirSetterHide: 'tucked closer to the front player to stay out of reception',
    },
  },
};

/* ============================================================================
   2. VOLLEYBALL ROSTER, ROTATION & TACTICAL TARGET ENGINE
   ============================================================================
   Coordinate system (meters):
     x: 0 (left sideline) -> 9 (right sideline)
     y: 0 (opponent baseline) -> 9 (NET) -> 12 (own 3m line) -> 18 (own baseline)
     Own serve zone: y = 18.75
   ============================================================================ */

const SYSTEM_IDS = ['laeufer1', '6-2-unspez', '6-2-spez', '5-1'];

const BASE_ROSTERS = {
  laeufer1: [
    { id: 'S1', role: 'W', label: 'S1' },
    { id: 'S2', role: 'W', label: 'S2' },
    { id: 'S3', role: 'W', label: 'S3' },
    { id: 'S4', role: 'W', label: 'S4' },
    { id: 'S5', role: 'W', label: 'S5' },
    { id: 'S6', role: 'W', label: 'S6' },
  ],
  '6-2-unspez': [
    { id: 'P1', role: 'P', label: 'P1' },
    { id: 'A1', role: 'W', label: 'A1' },
    { id: 'A2', role: 'W', label: 'A2' },
    { id: 'P2', role: 'P', label: 'P2' },
    { id: 'A3', role: 'W', label: 'A3' },
    { id: 'A4', role: 'W', label: 'A4' },
  ],
  '6-2-spez': [
    { id: 'P1', role: 'P', label: 'P1' },
    { id: 'A1', role: 'A', label: 'A1' },
    { id: 'M1', role: 'M', label: 'M1' },
    { id: 'P2', role: 'P', label: 'P2' },
    { id: 'A2', role: 'A', label: 'A2' },
    { id: 'M2', role: 'M', label: 'M2' },
  ],
  '5-1': [
    { id: 'P', role: 'P', label: 'P' },
    { id: 'A1', role: 'A', label: 'A1' },
    { id: 'M1', role: 'M', label: 'M1' },
    { id: 'D', role: 'D', label: 'D' },
    { id: 'A2', role: 'A', label: 'A2' },
    { id: 'M2', role: 'M', label: 'M2' },
  ],
};

// Clockwise rotation order of court zones: 1 -> 6 -> 5 -> 4 -> 3 -> 2 -> 1
const ROT_CYCLE = [1, 6, 5, 4, 3, 2];

function getRotationPlayers(systemId, rotation, scenario, useLibera) {
  const base = BASE_ROSTERS[systemId];
  const rIdx = rotation - 1;
  const initialPos = [1, 2, 3, 4, 5, 6];

  return base.map((p, idx) => {
    const startZone = initialPos[idx];
    const startCycleIdx = ROT_CYCLE.indexOf(startZone);
    const pos = ROT_CYCLE[(startCycleIdx + rIdx) % 6];
    const isBackRow = pos === 1 || pos === 5 || pos === 6;

    let role = p.role;
    let label = p.label;

    if (systemId === 'laeufer1') {
      if (pos === 1) {
        role = 'P';
        label = 'P';
      } else {
        role = 'W';
        label = `A${pos}`;
      }
    }

    if (
      useLibera &&
      (systemId === '6-2-spez' || systemId === '5-1') &&
      role === 'M' &&
      isBackRow &&
      !(scenario === 'serve' && pos === 1)
    ) {
      role = 'L';
      label = 'L';
    }

    const isActiveSetter = systemId === '5-1' ? p.id === 'P' : role === 'P' && isBackRow;

    return {
      id: p.id,
      baseLabel: p.label,
      role,
      label,
      pos,
      isBackRow,
      isActiveSetter,
    };
  });
}

function getTacticalTargets(systemId, rotation, scenario, useLibera, defLane = 'base') {
  const players = getRotationPlayers(systemId, rotation, scenario, useLibera);
  const byPos = {};
  players.forEach((p) => {
    byPos[p.pos] = p;
  });

  const targets = {};
  const setPos = (pos, x, y) => {
    if (byPos[pos]) targets[byPos[pos].id] = { x, y };
  };

  const activeSetter = players.find((p) => p.isActiveSetter);
  const setterPos = activeSetter ? activeSetter.pos : 1;

  /* ---------- 1. ANNAHME (K1 - SERVE RECEIVE) ---------- */
  if (scenario === 'receive') {
    if (setterPos === 1) {
      setPos(4, 2.0, 12.6);
      setPos(3, 4.5, 10.6);
      setPos(2, 7.2, 13.0);
      setPos(5, 2.2, 15.6);
      setPos(6, 4.8, 16.0);
      setPos(1, 7.8, 15.0);
    } else if (setterPos === 6) {
      setPos(4, 1.8, 13.4);
      setPos(3, 5.2, 10.2);
      setPos(2, 7.3, 13.4);
      setPos(5, 2.8, 15.8);
      setPos(6, 5.1, 11.4);
      setPos(1, 6.5, 15.8);
    } else if (setterPos === 5) {
      setPos(4, 1.4, 10.2);
      setPos(3, 3.2, 13.6);
      setPos(2, 7.3, 13.6);
      setPos(5, 2.0, 11.4);
      setPos(6, 4.8, 15.8);
      setPos(1, 7.0, 15.8);
    } else if (setterPos === 4) {
      setPos(4, 1.4, 10.0);
      setPos(3, 4.4, 11.2);
      setPos(2, 7.4, 13.4);
      setPos(5, 2.2, 15.2);
      setPos(6, 4.8, 15.8);
      setPos(1, 7.5, 15.4);
    } else if (setterPos === 3) {
      setPos(4, 2.0, 13.4);
      setPos(3, 5.4, 10.0);
      setPos(2, 7.6, 10.8);
      setPos(5, 2.2, 15.6);
      setPos(6, 4.8, 16.0);
      setPos(1, 7.4, 15.4);
    } else if (setterPos === 2) {
      setPos(4, 2.0, 13.4);
      setPos(3, 4.5, 10.4);
      setPos(2, 6.8, 10.0);
      setPos(5, 2.2, 15.6);
      setPos(6, 4.8, 16.0);
      setPos(1, 7.4, 15.4);
    }
    return targets;
  }

  /* ---------- 2. EIGENER SERVICE (OWN SERVE) ---------- */
  if (scenario === 'serve') {
    setPos(1, 7.2, 18.75);

    if (systemId === 'laeufer1') {
      setPos(4, 2.0, 10.3);
      setPos(3, 4.5, 10.3);
      setPos(2, 7.0, 10.3);
      setPos(5, 2.2, 15.0);
      setPos(6, 4.8, 15.6);
    } else if (systemId === '6-2-unspez') {
      const pFront = players.find((p) => p.role === 'P' && !p.isBackRow);
      if (pFront && pFront.pos === 3) {
        setPos(4, 2.0, 10.3);
        setPos(3, 5.6, 10.3);
        setPos(2, 6.9, 10.3);
      } else {
        setPos(4, 2.0, 10.3);
        setPos(3, 4.5, 10.3);
        setPos(2, 7.0, 10.3);
      }
      if (setterPos === 6) {
        setPos(5, 2.2, 15.2);
        setPos(6, 6.2, 15.2);
      } else if (setterPos === 5) {
        setPos(5, 4.0, 15.0);
        setPos(6, 5.4, 15.6);
      } else {
        setPos(5, 2.2, 15.2);
        setPos(6, 4.8, 15.6);
      }
    } else {
      const frontA = players.find((p) => !p.isBackRow && p.role === 'A');
      const frontM = players.find((p) => !p.isBackRow && p.role === 'M');
      if (frontA && frontA.pos === 2) {
        setPos(4, 3.2, 10.3);
        setPos(3, 4.6, 10.3);
        setPos(2, 6.0, 10.3);
      } else if (frontM && frontM.pos === 4) {
        setPos(4, 3.0, 10.3);
        setPos(3, 4.5, 10.3);
        setPos(2, 6.8, 10.3);
      } else {
        setPos(4, 2.2, 10.3);
        setPos(3, 4.5, 10.3);
        setPos(2, 6.8, 10.3);
      }
      setPos(5, 2.6, 15.2);
      setPos(6, 5.4, 15.4);
    }
    return targets;
  }

  /* ---------- 3. ANGRIFF (OFFENSIVE / ATTACK FORMATION) ---------- */
  if (scenario === 'attack') {
    const front = players.filter((p) => !p.isBackRow);
    const back = players.filter((p) => p.isBackRow);

    if (systemId === 'laeufer1') {
      players.forEach((p) => {
        if (p.pos === 1) targets[p.id] = { x: 5.9, y: 10.0 };
        else if (p.pos === 4) targets[p.id] = { x: 1.2, y: 11.8 };
        else if (p.pos === 3) targets[p.id] = { x: 4.3, y: 11.4 };
        else if (p.pos === 2) targets[p.id] = { x: 7.8, y: 11.8 };
        else if (p.pos === 5) targets[p.id] = { x: 2.3, y: 15.2 };
        else if (p.pos === 6) targets[p.id] = { x: 5.5, y: 15.6 };
      });
    } else if (systemId === '6-2-unspez') {
      const backP = back.find((p) => p.role === 'P');
      const frontP = front.find((p) => p.role === 'P');
      const frontAttackers = front.filter((p) => p.id !== frontP?.id);
      const backAttackers = back.filter((p) => p.id !== backP?.id);

      if (backP) targets[backP.id] = { x: 5.9, y: 10.0 };
      if (frontP) {
        if (backP && backP.pos === 1) {
          targets[frontP.id] = { x: 1.2, y: 11.8 };
          if (frontAttackers[0]) targets[frontAttackers[0].id] = { x: 4.3, y: 11.4 };
          if (frontAttackers[1]) targets[frontAttackers[1].id] = { x: 7.8, y: 11.8 };
        } else {
          targets[frontP.id] = { x: 7.8, y: 11.8 };
          if (frontAttackers[0]) targets[frontAttackers[0].id] = { x: 1.2, y: 11.8 };
          if (frontAttackers[1]) targets[frontAttackers[1].id] = { x: 4.3, y: 11.4 };
        }
      }
      if (backAttackers[0]) targets[backAttackers[0].id] = { x: 2.3, y: 15.2 };
      if (backAttackers[1]) targets[backAttackers[1].id] = { x: 5.5, y: 15.6 };
    } else if (systemId === '6-2-spez') {
      front.forEach((p) => {
        if (p.role === 'A') targets[p.id] = { x: 1.2, y: 11.8 };
        else if (p.role === 'M') targets[p.id] = { x: 4.3, y: 11.3 };
        else targets[p.id] = { x: 7.8, y: 11.8 };
      });
      back.forEach((p) => {
        if (p.role === 'P') targets[p.id] = { x: 5.9, y: 10.0 };
        else if (p.role === 'M' || p.role === 'L') targets[p.id] = { x: 2.2, y: 15.2 };
        else targets[p.id] = { x: 4.8, y: 15.0 };
      });
    } else {
      players.forEach((p) => {
        if (p.role === 'P') {
          targets[p.id] = { x: 5.9, y: 10.0 };
        } else if (!p.isBackRow) {
          if (p.role === 'A') targets[p.id] = { x: 1.2, y: 11.8 };
          else if (p.role === 'M') targets[p.id] = { x: 4.3, y: 11.3 };
          else targets[p.id] = { x: 7.8, y: 11.8 };
        } else {
          if (p.role === 'M' || p.role === 'L') targets[p.id] = { x: 2.2, y: 15.2 };
          else if (p.role === 'A') targets[p.id] = { x: 4.6, y: 15.0 };
          else targets[p.id] = { x: 7.5, y: 13.4 };
        }
      });
    }
    return targets;
  }

  /* ---------- 4. DEFENSIVE (K2 - BASE & ASVZ KOMPENSATION) ---------- */
  const slotMap = {};
  const front = players.filter((p) => !p.isBackRow);
  const back = players.filter((p) => p.isBackRow);

  if (systemId === 'laeufer1') {
    players.forEach((p) => {
      slotMap[p.pos] = p;
    });
  } else if (systemId === '6-2-unspez') {
    const backP = back.find((p) => p.role === 'P');
    const frontP = front.find((p) => p.role === 'P');
    const frontOthers = front.filter((p) => p.id !== frontP?.id);
    const backOthers = back.filter((p) => p.id !== backP?.id);

    slotMap[1] = backP;
    slotMap[5] = backOthers[0];
    slotMap[6] = backOthers[1];

    if (backP && backP.pos === 1) {
      slotMap[4] = frontP;
      slotMap[3] = frontOthers[0];
      slotMap[2] = frontOthers[1];
    } else {
      slotMap[2] = frontP;
      slotMap[4] = frontOthers[0];
      slotMap[3] = frontOthers[1];
    }
  } else {
    front.forEach((p) => {
      if (p.role === 'A') slotMap[4] = p;
      else if (p.role === 'M') slotMap[3] = p;
      else slotMap[2] = p;
    });
    back.forEach((p) => {
      if (p.role === 'M' || p.role === 'L') slotMap[5] = p;
      else if (p.role === 'A') slotMap[6] = p;
      else slotMap[1] = p;
    });
  }

  const placeSlot = (slot, x, y) => {
    if (slotMap[slot]) targets[slotMap[slot].id] = { x, y };
  };

  if (defLane === 'base') {
    placeSlot(4, 1.8, 10.2);
    placeSlot(3, 4.5, 10.0);
    placeSlot(2, 7.2, 10.2);
    placeSlot(5, 2.0, 15.2);
    placeSlot(6, 4.5, 16.3);
    placeSlot(1, 7.0, 15.2);
  } else if (defLane === 'left') {
    // Opponent attacks our Pos 2 (Right): Double block (2 + 3), Kompensation
    placeSlot(2, 7.7, 9.55);
    placeSlot(3, 6.7, 9.55);
    placeSlot(4, 2.1, 12.6);
    placeSlot(1, 6.5, 12.2);
    placeSlot(6, 7.6, 16.2);
    placeSlot(5, 2.4, 15.8);
  } else if (defLane === 'mid') {
    // Opponent attacks Middle (Pos 3): Single block (3)
    placeSlot(3, 4.5, 9.55);
    placeSlot(4, 2.2, 12.2);
    placeSlot(2, 6.8, 12.2);
    placeSlot(5, 2.1, 15.4);
    placeSlot(6, 4.5, 16.5);
    placeSlot(1, 6.9, 15.4);
  } else if (defLane === 'right') {
    // Opponent attacks our Pos 4 (Left): Double block (4 + 3), Kompensation
    placeSlot(4, 1.3, 9.55);
    placeSlot(3, 2.3, 9.55);
    placeSlot(2, 6.9, 12.6);
    placeSlot(5, 2.5, 12.2);
    placeSlot(6, 1.4, 16.2);
    placeSlot(1, 6.6, 15.8);
  }

  return targets;
}

/* ============================================================================
   3. TWO-STAGE AUTOCHECK (FIVB OVERLAP + TACTICAL ZONES)
   ============================================================================ */

function evaluatePlacement({ systemId, rotation, scenario, useLibera, defLane, placed, lang, focusRoleId, onlyMyRole }) {
  const t = TEXT[lang].feedback;
  const players = getRotationPlayers(systemId, rotation, scenario, useLibera);
  const targets = getTacticalTargets(systemId, rotation, scenario, useLibera, defLane);

  const missing = players.filter((p) => !placed[p.id]);
  if (missing.length > 0) {
    return { status: 'incomplete', message: t.incomplete, overlapPairs: [] };
  }

  const byPos = {};
  players.forEach((p) => {
    byPos[p.pos] = { ...p, ...placed[p.id] };
  });

  // Stage 1: Exact FIVB Overlap Rules (in Receive & Serve)
  const overlapPairs = [];
  if (scenario === 'receive' || scenario === 'serve') {
    const tol = 0.08;
    const frontBackPairs = [
      [4, 5],
      [3, 6],
      [2, 1],
    ];
    const leftRightPairs = [
      [4, 3],
      [3, 2],
      [5, 6],
      [6, 1],
    ];

    frontBackPairs.forEach(([f, b]) => {
      if (scenario === 'serve' && b === 1) return;
      const pf = byPos[f];
      const pb = byPos[b];
      if (pf && pb && pb.y < pf.y - tol) {
        overlapPairs.push({
          a: pb.id,
          b: pf.id,
          reason: t.frontBack(`${pb.label} (Pos ${b})`, `${pf.label} (Pos ${f})`),
        });
      }
    });

    leftRightPairs.forEach(([l, r]) => {
      if (scenario === 'serve' && (l === 1 || r === 1)) return;
      const pl = byPos[l];
      const pr = byPos[r];
      if (pl && pr && pl.x > pr.x + tol) {
        overlapPairs.push({
          a: pl.id,
          b: pr.id,
          reason: t.leftRight(`${pl.label} (Pos ${l})`, `${pr.label} (Pos ${r})`),
        });
      }
    });
  }

  if (overlapPairs.length > 0) {
    return {
      status: 'error',
      message: `${t.overlapPrefix} ${overlapPairs[0].reason}`,
      overlapPairs,
    };
  }

  // Stage 2: Tactical Zone Distance Check
  const checkPlayers = onlyMyRole && focusRoleId ? players.filter((p) => p.id === focusRoleId) : players;
  let worst = null;
  let maxDist = 0;

  checkPlayers.forEach((p) => {
    const cur = placed[p.id];
    const tgt = targets[p.id];
    if (!cur || !tgt) return;
    const dx = cur.x - tgt.x;
    const dy = cur.y - tgt.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxDist) {
      maxDist = dist;
      worst = { p, dx, dy, dist };
    }
  });

  if (maxDist <= 1.35 || !worst) {
    return { status: 'perfect', message: t.perfect, overlapPairs: [] };
  }

  let dir = t.dirForward;
  if (scenario === 'serve' && worst.p.pos === 1 && placed[worst.p.id].y < 18.0) {
    dir = t.dirServe;
  } else if (scenario === 'receive' && worst.p.isActiveSetter && worst.dist > 1.35) {
    dir = t.dirSetterHide;
  } else if (Math.abs(worst.dy) >= Math.abs(worst.dx)) {
    dir = worst.dy > 0 ? t.dirForward : t.dirBack;
  } else {
    dir = worst.dx > 0 ? t.dirLeft : t.dirRight;
  }

  const tip = t.tipMove(`${worst.p.label} (Pos ${worst.p.pos})`, dir);
  if (maxDist <= 2.45) {
    return { status: 'improvable', message: `${t.improvablePrefix} ${tip}`, overlapPairs: [] };
  }
  return { status: 'error', message: `${t.wrongPrefix} ${tip}`, overlapPairs: [] };
}

/* ============================================================================
   4. RALLY ANIMATION (UP TO 5 EXCHANGES) & 5-STEP KEYFRAME INTERPOLATOR
   ============================================================================ */

const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

function lerpPosMap(a, b, t) {
  const s = smoothstep(t);
  const out = {};
  Object.keys(a).forEach((id) => {
    const pa = a[id];
    const pb = b[id] || pa;
    out[id] = { x: lerp(pa.x, pb.x, s), y: lerp(pa.y, pb.y, s) };
  });
  return out;
}

function ballArc(from, to, t, peakZ = 3.6) {
  const c = Math.max(0, Math.min(1, t));
  return {
    x: lerp(from.x, to.x, c),
    y: lerp(from.y, to.y, c),
    z: Math.sin(c * Math.PI) * peakZ + lerp(from.z || 1.2, to.z || 1.2, c),
  };
}

function computeRallyFrame(systemId, rotation, useLibera, elapsedSec) {
  const players = getRotationPlayers(systemId, rotation, 'receive', useLibera);
  const posReceive = getTacticalTargets(systemId, rotation, 'receive', useLibera, 'base');
  const posAttack = getTacticalTargets(systemId, rotation, 'attack', useLibera, 'base');
  const posDefBase = getTacticalTargets(systemId, rotation, 'defense', useLibera, 'base');
  const posDefLeft = getTacticalTargets(systemId, rotation, 'defense', useLibera, 'left');
  const posDefMid = getTacticalTargets(systemId, rotation, 'defense', useLibera, 'mid');
  const posDefRight = getTacticalTargets(systemId, rotation, 'defense', useLibera, 'right');

  const rallyDuration = 5.0;
  const maxRallies = 5;
  const clamped = Math.min(elapsedSec, rallyDuration * maxRallies - 0.001);
  const rallyNum = Math.min(maxRallies, Math.floor(clamped / rallyDuration) + 1);
  const localT = (clamped % rallyDuration) / rallyDuration;

  const setter = players.find((p) => p.isActiveSetter) || players[0];
  const setterSpot = { x: 5.9, y: 10.0, z: 2.3 };
  const hitterLeft = { x: 1.4, y: 10.1, z: 2.8 };
  const hitterRight = { x: 7.6, y: 10.1, z: 2.8 };
  const oppServe = { x: 2.2, y: -0.4, z: 1.5 };
  const oppBack = { x: 4.5, y: 2.6, z: 1.2 };
  const oppSet = { x: 3.4, y: 8.1, z: 2.3 };

  // In K1 receive, pick a real non-setter passer so the setter NEVER receives and sets to themselves!
  const k1Passer =
    players.find((p) => p.id !== setter.id && p.pos === 6) ||
    players.find((p) => p.id !== setter.id && p.pos === 5) ||
    players.find((p) => p.id !== setter.id && p.pos === 1) ||
    players[1];
  const k1PassPt = posReceive[k1Passer?.id] || { x: 4.5, y: 15.6 };
  const k1PassSpot = { x: k1PassPt.x, y: k1PassPt.y, z: 1.0 };

  let positions = posReceive;
  let trailsFrom = posReceive;
  let trailsTo = posAttack;
  let ball = { x: 2.2, y: -0.4, z: 1.5 };
  let activeDefLane = null;
  let backupSetterLabel = null;

  if (rallyNum === 1) {
    if (localT < 0.16) {
      const p = localT / 0.16;
      positions = lerpPosMap(posReceive, posAttack, p * 0.45);
      ball = { x: oppServe.x, y: oppServe.y, z: 1.5 + Math.sin(p * Math.PI) * 1.8 };
    } else if (localT < 0.40) {
      const p = (localT - 0.16) / 0.24;
      positions = lerpPosMap(posReceive, posAttack, 0.45 + p * 0.55);
      ball = ballArc(oppServe, k1PassSpot, p, 3.8);
    } else if (localT < 0.62) {
      const p = (localT - 0.40) / 0.22;
      positions = posAttack;
      ball = ballArc(k1PassSpot, setterSpot, p, 3.4);
    } else if (localT < 0.80) {
      const p = (localT - 0.62) / 0.18;
      positions = posAttack;
      ball = ballArc(setterSpot, hitterLeft, p, 2.4);
    } else {
      const p = (localT - 0.80) / 0.20;
      positions = lerpPosMap(posAttack, posDefBase, p);
      trailsFrom = posAttack;
      trailsTo = posDefBase;
      ball = ballArc(hitterLeft, oppBack, p, 1.4);
    }
  } else {
    const laneCycle = ['left', 'right', 'mid', 'left'];
    const lane = laneCycle[(rallyNum - 2) % laneCycle.length];
    const defTarget = lane === 'left' ? posDefLeft : lane === 'right' ? posDefRight : posDefMid;
    const oppHit =
      lane === 'left'
        ? { x: 7.4, y: 8.2, z: 2.7 }
        : lane === 'right'
          ? { x: 1.6, y: 8.2, z: 2.7 }
          : { x: 4.5, y: 8.2, z: 2.7 };
    const digSpot = lane === 'left' ? { x: 2.5, y: 15.6, z: 1.0 } : { x: 6.5, y: 15.6, z: 1.0 };

    // ASVZ K2 Rule Check: Did the active Setter have to dig the ball in Pos 1?
    // If YES, the Setter CANNOT touch the 2nd ball! Instead, per ASVZ PDF (p.7 & p.18),
    // the backup setter (front-right Pos 2 / P2 in 6-2 & Läufer 1, or front-middle M / Pos 3 in 5-1)
    // steps to 2.5 to play the 2nd ball while the Setter stays back in Pos 1 cover!
    const setterDefPos = defTarget[setter.id];
    const setterDugBall =
      Boolean(setterDefPos) && Math.hypot(digSpot.x - setterDefPos.x, digSpot.y - setterDefPos.y) < 1.9;

    let transAttack = posAttack;
    let ownHit = rallyNum % 2 === 0 ? hitterRight : hitterLeft;

    if (setterDugBall) {
      const frontPlayers = players.filter((p) => !p.isBackRow && p.id !== setter.id);
      const backupSetter =
        systemId === '5-1'
          ? frontPlayers.find((p) => p.role === 'M') || frontPlayers[0]
          : frontPlayers.find((p) => p.role === 'P') ||
            frontPlayers.find((p) => p.pos === 2) ||
            frontPlayers.find((p) => p.role === 'M') ||
            frontPlayers[0];

      if (backupSetter) {
        backupSetterLabel = backupSetter.label;
        transAttack = {
          ...posAttack,
          // Active setter stays back in Pos 1 after digging (never sets to themselves!)
          [setter.id]: { x: 6.8, y: 15.1 },
          // Backup setter steps cleanly into setting spot 2.5!
          [backupSetter.id]: { x: 5.9, y: 10.0 },
        };
        // Set goes to an available front-row attacker (always Pos 4 left so backup doesn't hit their own set!)
        ownHit = hitterLeft;
      }
    }

    if (localT < 0.24) {
      const p = localT / 0.24;
      positions = lerpPosMap(posDefBase, defTarget, p);
      trailsFrom = posDefBase;
      trailsTo = defTarget;
      activeDefLane = lane;
      ball = ballArc(oppBack, oppSet, p, 2.8);
    } else if (localT < 0.44) {
      const p = (localT - 0.24) / 0.20;
      positions = defTarget;
      trailsFrom = posDefBase;
      trailsTo = defTarget;
      activeDefLane = lane;
      ball = ballArc(oppHit, digSpot, p, 1.5);
    } else if (localT < 0.66) {
      const p = (localT - 0.44) / 0.22;
      positions = lerpPosMap(defTarget, transAttack, p);
      trailsFrom = defTarget;
      trailsTo = transAttack;
      ball = ballArc(digSpot, setterSpot, p, 3.6);
    } else if (localT < 0.82) {
      const p = (localT - 0.66) / 0.16;
      positions = transAttack;
      trailsFrom = defTarget;
      trailsTo = transAttack;
      ball = ballArc(setterSpot, ownHit, p, 2.2);
    } else {
      const p = (localT - 0.82) / 0.18;
      positions = lerpPosMap(transAttack, posDefBase, p);
      trailsFrom = transAttack;
      trailsTo = posDefBase;
      ball = ballArc(ownHit, oppBack, p, 1.4);
    }
  }

  return { positions, ball, rallyNum, trailsFrom, trailsTo, activeDefLane, setterId: setter?.id, backupSetterLabel };
}

function computeStepSnapshot(systemId, rotation, useLibera, stepIdx) {
  const times = [0.02, 1.2, 3.3, 6.6, 8.2];
  return computeRallyFrame(systemId, rotation, useLibera, times[stepIdx] || 0);
}

/* ============================================================================
   5. 3D CANVAS ENGINE (PURE HTML5 CANVAS, ZERO EXTERNAL DEPENDENCIES)
   ============================================================================ */

function Court3DCanvas({
  players,
  positions,
  targets,
  showHint,
  showLabels,
  showZones,
  overlapPairs,
  focusRoleId,
  selectedId,
  onSelectOrPlace,
  onDragPlayer,
  ball,
  trailsFrom,
  trailsTo,
  activeDefLane,
  lang,
  courtLocatorRef,
}) {
  const canvasRef = useRef(null);
  const [cam, setCam] = useState({ yaw: 0.0, pitch: 0.72, dist: 21.5 });
  const dragState = useRef({ mode: null, playerId: null, startX: 0, startY: 0, startYaw: 0, startPitch: 0, moved: false });

  const setPreset = (preset) => {
    if (preset === 'standard') setCam({ yaw: 0.0, pitch: 0.72, dist: 21.5 });
    else if (preset === 'player') setCam({ yaw: 0.0, pitch: 0.36, dist: 16.5 });
    else if (preset === 'iso') setCam({ yaw: 0.58, pitch: 0.68, dist: 22.5 });
  };

  const getCameraBasis = useCallback(
    (w, h) => {
      const tx = 4.5;
      const ty = 12.2;
      const tz = 0.0;

      const cx = tx + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist;
      const cy = ty + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist;
      const cz = tz + Math.sin(cam.pitch) * cam.dist;

      let fx = tx - cx;
      let fy = ty - cy;
      let fz = tz - cz;
      const fl = Math.hypot(fx, fy, fz) || 1;
      fx /= fl;
      fy /= fl;
      fz /= fl;

      let rx = fy;
      let ry = -fx;
      let rz = 0;
      const rl = Math.hypot(rx, ry, rz) || 1;
      rx /= rl;
      ry /= rl;
      rz /= rl;

      const ux = ry * fz - rz * fy;
      const uy = rz * fx - rx * fz;
      const uz = rx * fy - ry * fx;

      const focal = Math.min(w, h) * 1.15;

      const project = (x, y, z = 0) => {
        const dx = x - cx;
        const dy = y - cy;
        const dz = z - cz;
        const depth = dx * fx + dy * fy + dz * fz;
        if (depth <= 0.5) return null;
        const px = dx * rx + dy * ry + dz * rz;
        const py = dx * ux + dy * uy + dz * uz;
        return {
          sx: w * 0.5 + (px / depth) * focal,
          sy: h * 0.52 - (py / depth) * focal,
          depth,
          scale: focal / depth,
        };
      };

      const unprojectToFloor = (sx, sy) => {
        const nx = (sx - w * 0.5) / focal;
        const ny = (h * 0.52 - sy) / focal;
        const dirX = fx + nx * rx + ny * ux;
        const dirY = fy + nx * ry + ny * uy;
        const dirZ = fz + nx * rz + ny * uz;
        if (Math.abs(dirZ) < 1e-4) return null;
        const t = -cz / dirZ;
        if (t <= 0) return null;
        return { x: cx + dirX * t, y: cy + dirY * t };
      };

      return { project, unprojectToFloor };
    },
    [cam]
  );

  // Register locator for sideline drag-and-drop onto 3D court!
  useEffect(() => {
    if (!courtLocatorRef) return undefined;
    courtLocatorRef.current = (clientX, clientY) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
        return null;
      }
      const { unprojectToFloor } = getCameraBasis(rect.width, rect.height);
      const pt = unprojectToFloor(clientX - rect.left, clientY - rect.top);
      if (!pt || pt.x < -1.0 || pt.x > 10.0 || pt.y < 8.5 || pt.y > 20.0) return null;
      return {
        x: Math.max(0.3, Math.min(8.7, pt.x)),
        y: Math.max(9.3, Math.min(19.2, pt.y)),
      };
    };
    return () => {
      courtLocatorRef.current = null;
    };
  }, [courtLocatorRef, getCameraBasis]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(300, rect.width);
    const h = Math.max(320, rect.height);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { project } = getCameraBasis(w, h);

    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#090B0F');
    bgGrad.addColorStop(1, '#12161E');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const drawPoly = (pts, fill, stroke, lineWidth = 1) => {
      const proj = pts.map(([x, y, z]) => project(x, y, z || 0));
      if (proj.some((p) => !p)) return;
      ctx.beginPath();
      ctx.moveTo(proj[0].sx, proj[0].sy);
      for (let i = 1; i < proj.length; i += 1) ctx.lineTo(proj[i].sx, proj[i].sy);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
    };

    const drawLine3D = (a, b, stroke, lineWidth = 1.5, dash = []) => {
      const pa = project(a[0], a[1], a[2] || 0);
      const pb = project(b[0], b[1], b[2] || 0);
      if (!pa || !pb) return;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash(dash);
      ctx.moveTo(pa.sx, pa.sy);
      ctx.lineTo(pb.sx, pb.sy);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
      ctx.restore();
    };

    for (let gx = -4; gx <= 13; gx += 2) {
      drawLine3D([gx, -3, -0.08], [gx, 22, -0.08], 'rgba(94,234,212,0.05)', 1);
    }
    for (let gy = -2; gy <= 22; gy += 2) {
      drawLine3D([-4, gy, -0.08], [13, gy, -0.08], 'rgba(94,234,212,0.05)', 1);
    }

    drawPoly(
      [
        [-1.6, -1.6, -0.02],
        [10.6, -1.6, -0.02],
        [10.6, 19.8, -0.02],
        [-1.6, 19.8, -0.02],
      ],
      '#161A22',
      '#2A303B',
      1.5
    );

    drawPoly(
      [
        [0, 0, 0],
        [9, 0, 0],
        [9, 9, 0],
        [0, 9, 0],
      ],
      '#1C212B',
      'rgba(241,245,249,0.22)',
      1.2
    );

    drawPoly(
      [
        [0, 9, 0],
        [9, 9, 0],
        [9, 18, 0],
        [0, 18, 0],
      ],
      '#2B2620',
      'rgba(241,245,249,0.75)',
      2
    );

    drawPoly(
      [
        [0, 9, 0.005],
        [9, 9, 0.005],
        [9, 12, 0.005],
        [0, 12, 0.005],
      ],
      'rgba(94,234,212,0.05)',
      null
    );

    drawLine3D([0, 6, 0.01], [9, 6, 0.01], 'rgba(241,245,249,0.2)', 1.2);
    drawLine3D([0, 12, 0.01], [9, 12, 0.01], 'rgba(241,245,249,0.75)', 2);
    drawLine3D([0, 9, 0.01], [9, 9, 0.01], 'rgba(94,234,212,0.55)', 2);

    if (showZones) {
      const zCoords = [
        [1, 7.2, 15.8],
        [2, 7.2, 10.7],
        [3, 4.5, 10.7],
        [4, 1.8, 10.7],
        [5, 1.8, 15.8],
        [6, 4.5, 15.8],
      ];
      zCoords.forEach(([num, zx, zy]) => {
        const p = project(zx, zy, 0.02);
        if (!p) return;
        ctx.fillStyle = 'rgba(241,245,249,0.16)';
        ctx.font = `700 ${Math.max(12, Math.round(p.scale * 0.9))}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(num), p.sx, p.sy);
      });
    }

    if (activeDefLane === 'left') {
      drawPoly(
        [
          [6.6, 9.2, 0.02],
          [8.1, 9.2, 0.02],
          [5.4, 18.0, 0.02],
          [1.6, 18.0, 0.02],
        ],
        'rgba(15,23,42,0.45)',
        'rgba(94,234,212,0.15)',
        1
      );
    } else if (activeDefLane === 'right') {
      drawPoly(
        [
          [0.9, 9.2, 0.02],
          [2.4, 9.2, 0.02],
          [7.4, 18.0, 0.02],
          [3.6, 18.0, 0.02],
        ],
        'rgba(15,23,42,0.45)',
        'rgba(94,234,212,0.15)',
        1
      );
    } else if (activeDefLane === 'mid') {
      drawPoly(
        [
          [3.7, 9.2, 0.02],
          [5.3, 9.2, 0.02],
          [6.5, 18.0, 0.02],
          [2.5, 18.0, 0.02],
        ],
        'rgba(15,23,42,0.45)',
        'rgba(94,234,212,0.15)',
        1
      );
    }

    if (showHint && targets) {
      players.forEach((pl) => {
        const tgt = targets[pl.id];
        if (!tgt) return;
        const p = project(tgt.x, tgt.y, 0.03);
        if (!p) return;
        const st = ROLE_STYLES[pl.role];
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, p.scale * 0.55, p.scale * 0.34, 0, 0, Math.PI * 2);
        ctx.strokeStyle = st.bg;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
      });
    }

    if (trailsFrom && trailsTo) {
      players.forEach((pl) => {
        const a = trailsFrom[pl.id];
        const b = trailsTo[pl.id];
        if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) < 0.35) return;
        const st = ROLE_STYLES[pl.role];
        drawLine3D([a.x, a.y, 0.04], [b.x, b.y, 0.04], `${st.bg}99`, 2, [5, 5]);
      });
    }

    if (overlapPairs && overlapPairs.length > 0) {
      overlapPairs.forEach((pair) => {
        const pa = positions[pair.a];
        const pb = positions[pair.b];
        if (pa && pb) {
          drawLine3D([pa.x, pa.y, 0.08], [pb.x, pb.y, 0.08], '#EF4444', 3, [6, 4]);
        }
      });
    }

    const netH = 2.35;
    const netBot = 1.35;
    drawLine3D([-0.4, 9, 0], [-0.4, 9, netH + 0.15], '#94A3B8', 3.5);
    drawLine3D([9.4, 9, 0], [9.4, 9, netH + 0.15], '#94A3B8', 3.5);
    drawPoly(
      [
        [0, 9, netBot],
        [9, 9, netBot],
        [9, 9, netH],
        [0, 9, netH],
      ],
      'rgba(148,163,184,0.16)',
      'rgba(241,245,249,0.35)',
      1
    );
    for (let nx = 1; nx <= 8; nx += 1) {
      drawLine3D([nx, 9, netBot], [nx, 9, netH], 'rgba(241,245,249,0.14)', 1);
    }
    drawLine3D([0, 9, netH], [9, 9, netH], '#F8FAFC', 3);
    drawLine3D([0, 9, netH], [0, 9, netH + 0.7], '#EF4444', 2.2, [4, 4]);
    drawLine3D([9, 9, netH], [9, 9, netH + 0.7], '#EF4444', 2.2, [4, 4]);

    const renderItems = players
      .map((pl) => {
        const pos = positions[pl.id];
        if (!pos) return null;
        const baseP = project(pos.x, pos.y, 0);
        if (!baseP) return null;
        return { pl, pos, depth: baseP.depth };
      })
      .filter(Boolean)
      .sort((a, b) => b.depth - a.depth);

    renderItems.forEach(({ pl, pos }) => {
      const st = ROLE_STYLES[pl.role];
      const baseP = project(pos.x, pos.y, 0.02);
      const hipP = project(pos.x, pos.y, 0.85);
      const shoulderP = project(pos.x, pos.y, 1.45);
      const headP = project(pos.x, pos.y, 1.75);
      if (!baseP || !hipP || !shoulderP || !headP) return;

      const s = baseP.scale;
      const isFocused = focusRoleId === pl.id || selectedId === pl.id;

      ctx.beginPath();
      ctx.ellipse(baseP.sx, baseP.sy, s * 0.42, s * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fill();

      if (isFocused) {
        ctx.beginPath();
        ctx.ellipse(baseP.sx, baseP.sy, s * 0.58, s * 0.32, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#5EEAD4';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = Math.max(2, s * 0.12);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseP.sx - s * 0.14, baseP.sy);
      ctx.lineTo(hipP.sx - s * 0.09, hipP.sy);
      ctx.moveTo(baseP.sx + s * 0.14, baseP.sy);
      ctx.lineTo(hipP.sx + s * 0.09, hipP.sy);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(hipP.sx - s * 0.17, hipP.sy);
      ctx.lineTo(hipP.sx + s * 0.17, hipP.sy);
      ctx.lineTo(shoulderP.sx + s * 0.24, shoulderP.sy);
      ctx.lineTo(shoulderP.sx - s * 0.24, shoulderP.sy);
      ctx.closePath();
      ctx.fillStyle = st.bg;
      ctx.fill();
      ctx.strokeStyle = st.border;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const isBlocking = pos.y < 10.0;
      ctx.strokeStyle = st.border;
      ctx.lineWidth = Math.max(1.8, s * 0.09);
      ctx.beginPath();
      if (isBlocking) {
        ctx.moveTo(shoulderP.sx - s * 0.22, shoulderP.sy);
        ctx.lineTo(headP.sx - s * 0.22, headP.sy - s * 0.25);
        ctx.moveTo(shoulderP.sx + s * 0.22, shoulderP.sy);
        ctx.lineTo(headP.sx + s * 0.22, headP.sy - s * 0.25);
      } else {
        ctx.moveTo(shoulderP.sx - s * 0.22, shoulderP.sy);
        ctx.lineTo(hipP.sx - s * 0.26, hipP.sy + s * 0.05);
        ctx.moveTo(shoulderP.sx + s * 0.22, shoulderP.sy);
        ctx.lineTo(hipP.sx + s * 0.26, hipP.sy + s * 0.05);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(headP.sx, headP.sy, Math.max(4, s * 0.19), 0, Math.PI * 2);
      ctx.fillStyle = '#F1F5F9';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (showLabels) {
        const pillY = headP.sy - Math.max(14, s * 0.45);
        ctx.font = '700 11px ui-monospace, monospace';
        const tw = ctx.measureText(pl.label).width + 12;
        ctx.fillStyle = 'rgba(11,13,17,0.86)';
        ctx.strokeStyle = st.bg;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(headP.sx - tw / 2, pillY - 9, tw, 18, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pl.label, headP.sx, pillY);
      }
    });

    if (ball) {
      const sh = project(ball.x, ball.y, 0.02);
      const bp = project(ball.x, ball.y, ball.z);
      if (sh) {
        ctx.beginPath();
        ctx.ellipse(sh.sx, sh.sy, sh.scale * 0.24, sh.scale * 0.13, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fill();
      }
      if (bp) {
        const r = Math.max(5, bp.scale * 0.21);
        const grad = ctx.createRadialGradient(bp.sx - r * 0.3, bp.sy - r * 0.3, r * 0.1, bp.sx, bp.sy, r);
        grad.addColorStop(0, '#FEF08A');
        grad.addColorStop(0.65, '#FACC15');
        grad.addColorStop(1, '#1D4ED8');
        ctx.beginPath();
        ctx.arc(bp.sx, bp.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }, [
    players,
    positions,
    targets,
    showHint,
    showLabels,
    showZones,
    overlapPairs,
    focusRoleId,
    selectedId,
    ball,
    trailsFrom,
    trailsTo,
    activeDefLane,
    getCameraBasis,
  ]);

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { project } = getCameraBasis(rect.width, rect.height);

    let hitId = null;
    let bestDist = 26;
    players.forEach((pl) => {
      const pos = positions[pl.id];
      if (!pos) return;
      const midP = project(pos.x, pos.y, 1.0);
      if (!midP) return;
      const d = Math.hypot(midP.sx - sx, midP.sy - sy);
      if (d < bestDist) {
        bestDist = d;
        hitId = pl.id;
      }
    });

    if (hitId) {
      dragState.current = { mode: 'player', playerId: hitId, startX: sx, startY: sy, moved: false };
    } else {
      dragState.current = {
        mode: 'orbit',
        playerId: null,
        startX: sx,
        startY: sy,
        startYaw: cam.yaw,
        startPitch: cam.pitch,
        moved: false,
      };
    }
  };

  const handlePointerMove = (e) => {
    const st = dragState.current;
    if (!st.mode) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (Math.hypot(sx - st.startX, sy - st.startY) > 4) st.moved = true;

    if (st.mode === 'orbit') {
      const dx = sx - st.startX;
      const dy = sy - st.startY;
      setCam((c) => ({
        ...c,
        yaw: Math.max(-1.2, Math.min(1.2, st.startYaw - dx * 0.006)),
        pitch: Math.max(0.24, Math.min(1.32, st.startPitch + dy * 0.005)),
      }));
    } else if (st.mode === 'player' && st.playerId) {
      const { unprojectToFloor } = getCameraBasis(rect.width, rect.height);
      const pt = unprojectToFloor(sx, sy);
      if (pt) {
        onDragPlayer(st.playerId, Math.max(0.3, Math.min(8.7, pt.x)), Math.max(9.3, Math.min(19.2, pt.y)));
      }
    }
  };

  const handlePointerUp = (e) => {
    const st = dragState.current;
    const canvas = canvasRef.current;
    if (st.mode === 'orbit' && !st.moved && canvas) {
      const rect = canvas.getBoundingClientRect();
      const { unprojectToFloor } = getCameraBasis(rect.width, rect.height);
      const pt = unprojectToFloor(e.clientX - rect.left, e.clientY - rect.top);
      if (pt && pt.x >= -0.5 && pt.x <= 9.5 && pt.y >= 9.0 && pt.y <= 19.6) {
        onSelectOrPlace(Math.max(0.3, Math.min(8.7, pt.x)), Math.max(9.3, Math.min(19.2, pt.y)));
      }
    }
    dragState.current = { mode: null, playerId: null, startX: 0, startY: 0, moved: false };
  };

  const handleWheel = (e) => {
    e.preventDefault();
    setCam((c) => ({ ...c, dist: Math.max(13, Math.min(30, c.dist + e.deltaY * 0.015)) }));
  };

  const t = TEXT[lang];

  return (
    <div className="relative w-full h-[460px] sm:h-[540px] rounded-2xl overflow-hidden border border-[#2A303B] bg-[#0B0D11] select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
      />
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {[
          ['standard', t.camStandard],
          ['player', t.camPlayer],
          ['iso', t.camIso],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPreset(id)}
            className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#181C22]/90 border border-[#2A303B] text-[#CBD5E1] hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4] transition cursor-pointer"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="absolute top-3 right-3 flex gap-1">
        <button
          type="button"
          onClick={() => setCam((c) => ({ ...c, dist: Math.max(13, c.dist - 2) }))}
          className="w-7 h-7 rounded-lg bg-[#181C22]/90 border border-[#2A303B] text-[#CBD5E1] hover:text-[#5EEAD4] text-sm font-mono cursor-pointer"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setCam((c) => ({ ...c, dist: Math.min(30, c.dist + 2) }))}
          className="w-7 h-7 rounded-lg bg-[#181C22]/90 border border-[#2A303B] text-[#CBD5E1] hover:text-[#5EEAD4] text-sm font-mono cursor-pointer"
        >
          −
        </button>
      </div>
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#0B0D11]/80 border border-[#2A303B] text-[10px] font-mono text-[#94A3B8] whitespace-nowrap">
        {t.camHint}
      </div>
    </div>
  );
}

/* ============================================================================
   6. 2D RESPONSIVE SVG COURT
   ============================================================================ */

const SVG_VB = { x: -1.0, y: 3.2, w: 11.0, h: 16.6 };

function Court2DSVG({
  players,
  positions,
  targets,
  showHint,
  showLabels,
  showZones,
  overlapPairs,
  focusRoleId,
  selectedId,
  onSelectOrPlace,
  onDragPlayer,
  ball,
  trailsFrom,
  trailsTo,
  activeDefLane,
  scenario,
  lang,
  courtLocatorRef,
}) {
  const svgRef = useRef(null);
  const draggingId = useRef(null);
  const t = TEXT[lang];

  const clientToCourt = useCallback((clientX, clientY, requireInside = false) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (
      requireInside &&
      (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom)
    ) {
      return null;
    }
    const x = SVG_VB.x + ((clientX - rect.left) / rect.width) * SVG_VB.w;
    const y = SVG_VB.y + ((clientY - rect.top) / rect.height) * SVG_VB.h;
    return { x: Math.max(0.3, Math.min(8.7, x)), y: Math.max(9.3, Math.min(19.2, y)) };
  }, []);

  // Register locator for sideline drag-and-drop onto 2D SVG court!
  useEffect(() => {
    if (!courtLocatorRef) return undefined;
    courtLocatorRef.current = (clientX, clientY) => clientToCourt(clientX, clientY, true);
    return () => {
      courtLocatorRef.current = null;
    };
  }, [courtLocatorRef, clientToCourt]);

  const handleSvgPointerMove = (e) => {
    if (!draggingId.current) return;
    const pt = clientToCourt(e.clientX, e.clientY, false);
    if (pt) onDragPlayer(draggingId.current, pt.x, pt.y);
  };

  const handleSvgPointerUp = () => {
    draggingId.current = null;
  };

  const handleCourtClick = (e) => {
    if (draggingId.current) return;
    const pt = clientToCourt(e.clientX, e.clientY, false);
    if (pt) onSelectOrPlace(pt.x, pt.y);
  };

  return (
    <div className="relative w-full h-[460px] sm:h-[540px] rounded-2xl overflow-hidden border border-[#2A303B] bg-[#0E1117] flex items-center justify-center p-2 select-none">
      <svg
        ref={svgRef}
        viewBox={`${SVG_VB.x} ${SVG_VB.y} ${SVG_VB.w} ${SVG_VB.h}`}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerLeave={handleSvgPointerUp}
        onClick={handleCourtClick}
        className="w-full h-full max-w-[440px] touch-none"
      >
        <defs>
          <filter id="glowTeal" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="0.18" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="tokenShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0.12" stdDeviation="0.14" floodColor="#000000" floodOpacity="0.55" />
          </filter>
        </defs>

        {/* Opponent Half (Top, dimmed) */}
        <rect x="0" y="3.5" width="9" height="5.5" fill="#161A22" stroke="rgba(241,245,249,0.22)" strokeWidth="0.06" />
        <line x1="0" y1="6" x2="9" y2="6" stroke="rgba(241,245,249,0.16)" strokeWidth="0.05" />
        <text
          x="4.5"
          y="5.1"
          textAnchor="middle"
          fill="rgba(148,163,184,0.35)"
          fontSize="0.45"
          fontFamily="monospace"
          letterSpacing="0.12"
        >
          {t.opponentLabel}
        </text>

        {scenario === 'receive' && !ball && (
          <g>
            <circle cx="2.2" cy="4.2" r="0.32" fill="#334155" stroke="#94A3B8" strokeWidth="0.05" />
            <circle cx="2.6" cy="4.5" r="0.18" fill="#FACC15" />
          </g>
        )}

        {/* Own Court (Bottom, muted warm wood-slate) */}
        <rect x="0" y="9" width="9" height="9" fill="#2B2620" stroke="rgba(241,245,249,0.82)" strokeWidth="0.08" />
        <rect x="0" y="9" width="9" height="3" fill="rgba(94,234,212,0.045)" />
        <line x1="0" y1="12" x2="9" y2="12" stroke="rgba(241,245,249,0.75)" strokeWidth="0.07" />

        {scenario === 'serve' && (
          <rect
            x="0"
            y="18.1"
            width="9"
            height="1.3"
            rx="0.2"
            fill="rgba(94,234,212,0.06)"
            stroke="rgba(94,234,212,0.25)"
            strokeDasharray="0.2 0.2"
            strokeWidth="0.05"
          />
        )}

        {showZones &&
          [
            [4, 1.6, 10.7],
            [3, 4.5, 10.7],
            [2, 7.4, 10.7],
            [5, 1.6, 15.6],
            [6, 4.5, 15.6],
            [1, 7.4, 15.6],
          ].map(([num, zx, zy]) => (
            <text
              key={num}
              x={zx}
              y={zy}
              textAnchor="middle"
              dominantBaseline="central"
              fill="rgba(241,245,249,0.13)"
              fontSize="1.35"
              fontWeight="700"
              fontFamily="monospace"
            >
              {num}
            </text>
          ))}

        {activeDefLane === 'left' && (
          <polygon
            points="6.6,9.1 8.1,9.1 5.4,18 1.6,18"
            fill="rgba(11,13,17,0.42)"
            stroke="rgba(94,234,212,0.18)"
            strokeWidth="0.04"
          />
        )}
        {activeDefLane === 'right' && (
          <polygon
            points="0.9,9.1 2.4,9.1 7.4,18 3.6,18"
            fill="rgba(11,13,17,0.42)"
            stroke="rgba(94,234,212,0.18)"
            strokeWidth="0.04"
          />
        )}
        {activeDefLane === 'mid' && (
          <polygon
            points="3.7,9.1 5.3,9.1 6.5,18 2.5,18"
            fill="rgba(11,13,17,0.42)"
            stroke="rgba(94,234,212,0.18)"
            strokeWidth="0.04"
          />
        )}

        {/* Crisp Net */}
        <line x1="-0.35" y1="9" x2="9.35" y2="9" stroke="#5EEAD4" strokeWidth="0.14" strokeLinecap="round" />
        <circle cx="-0.35" cy="9" r="0.14" fill="#94A3B8" />
        <circle cx="9.35" cy="9" r="0.14" fill="#94A3B8" />

        {/* Hint target rings */}
        {showHint &&
          targets &&
          players.map((pl) => {
            const tgt = targets[pl.id];
            if (!tgt) return null;
            const st = ROLE_STYLES[pl.role];
            return (
              <g key={`hint-${pl.id}`}>
                <circle
                  cx={tgt.x}
                  cy={tgt.y}
                  r="0.62"
                  fill={`${st.bg}20`}
                  stroke={st.bg}
                  strokeWidth="0.07"
                  strokeDasharray="0.2 0.16"
                />
                {showLabels && (
                  <text
                    x={tgt.x}
                    y={tgt.y + 0.04}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={st.bg}
                    fontSize="0.34"
                    fontFamily="monospace"
                  >
                    {pl.label}
                  </text>
                )}
              </g>
            );
          })}

        {/* Movement Trails during Rally / Step Mode */}
        {trailsFrom &&
          trailsTo &&
          players.map((pl) => {
            const a = trailsFrom[pl.id];
            const b = trailsTo[pl.id];
            if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) < 0.35) return null;
            const st = ROLE_STYLES[pl.role];
            return (
              <line
                key={`trail-${pl.id}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={st.bg}
                strokeOpacity="0.55"
                strokeWidth="0.08"
                strokeDasharray="0.22 0.18"
              />
            );
          })}

        {/* Overlap Error Connectors */}
        {overlapPairs &&
          overlapPairs.map((pair, i) => {
            const pa = positions[pair.a];
            const pb = positions[pair.b];
            if (!pa || !pb) return null;
            return (
              <line
                key={`err-${i}`}
                x1={pa.x}
                y1={pa.y}
                x2={pb.x}
                y2={pb.y}
                stroke="#EF4444"
                strokeWidth="0.11"
                strokeDasharray="0.25 0.15"
              />
            );
          })}

        {/* Placed Player Tokens */}
        {players.map((pl) => {
          const pos = positions[pl.id];
          if (!pos) return null;
          const st = ROLE_STYLES[pl.role];
          const isFocused = focusRoleId === pl.id || selectedId === pl.id;

          return (
            <g
              key={pl.id}
              transform={`translate(${pos.x}, ${pos.y})`}
              onPointerDown={(e) => {
                e.stopPropagation();
                draggingId.current = pl.id;
              }}
              onClick={(e) => e.stopPropagation()}
              style={{ cursor: 'grab' }}
            >
              {isFocused && (
                <circle cx="0" cy="0" r="0.72" fill="none" stroke="#5EEAD4" strokeWidth="0.09" filter="url(#glowTeal)" />
              )}
              <circle
                cx="0"
                cy="0"
                r="0.52"
                fill={st.bg}
                stroke={st.border}
                strokeWidth="0.08"
                filter="url(#tokenShadow)"
              />
              {showLabels && (
                <text
                  x="0"
                  y="0.03"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={st.text}
                  fontSize="0.38"
                  fontWeight="700"
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                  pointerEvents="none"
                >
                  {pl.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Animated Volleyball */}
        {ball && (
          <g pointerEvents="none">
            <ellipse cx={ball.x + 0.12} cy={ball.y + 0.18} rx="0.24" ry="0.14" fill="rgba(0,0,0,0.45)" />
            <circle
              cx={ball.x}
              cy={ball.y - ball.z * 0.16}
              r={0.22 + ball.z * 0.035}
              fill="#FACC15"
              stroke="#FFFFFF"
              strokeWidth="0.05"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

/* ============================================================================
   7. MAIN VOLLEYBALL TRAINER COMPONENT
   ============================================================================ */

function buildInitialPlacement(sys, rot, scen, lib, lane, foc, only) {
  if (only && foc) {
    const tgts = getTacticalTargets(sys, rot, scen, lib, lane);
    const prePlaced = { ...tgts };
    delete prePlaced[foc];
    return { placed: prePlaced, selectedId: foc };
  }
  const pls = getRotationPlayers(sys, rot, scen, lib);
  return { placed: {}, selectedId: pls[0]?.id || null };
}

export default function VolleyballTrainer({ lang: externalLang, setLang: externalSetLang, onBack }) {
  const [internalLang, setInternalLang] = useState('de');
  const lang = externalLang || internalLang;
  const setLang = externalSetLang || setInternalLang;
  const t = TEXT[lang];

  // Core training state
  const [systemId, setSystemId] = useState('6-2-spez');
  const [rotation, setRotation] = useState(1);
  const [scenario, setScenario] = useState('receive');
  const [defLane, setDefLane] = useState('base');
  const [useLibera, setUseLibera] = useState(false);

  // View & UI toggles
  const [viewMode, setViewMode] = useState('2d');
  const [showLabels, setShowLabels] = useState(true);
  const [showZones, setShowZones] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  // Perspective ("Meine Rolle")
  const [focusRoleId, setFocusRoleId] = useState('');
  const [onlyMyRole, setOnlyMyRole] = useState(false);

  // Quiz mode
  const [quizMode, setQuizMode] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);

  // Placement & feedback
  const [placed, setPlaced] = useState({});
  const [selectedId, setSelectedId] = useState('P1');
  const [feedback, setFeedback] = useState(null);

  // Sideline Drag-and-Drop Ghost State (works seamlessly onto BOTH 2D & 3D courts!)
  const [sidelineDrag, setSidelineDrag] = useState(null); // { player, x, y, startX, startY, moved }
  const courtLocatorRef = useRef(null);

  // Rally & Step-by-Step animation
  const [animMode, setAnimMode] = useState('idle');
  const [animTime, setAnimTime] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const rafRef = useRef(null);
  const lastFrameRef = useRef(null);

  const players = useMemo(
    () => getRotationPlayers(systemId, rotation, scenario, useLibera),
    [systemId, rotation, scenario, useLibera]
  );

  const targets = useMemo(
    () => getTacticalTargets(systemId, rotation, scenario, useLibera, defLane),
    [systemId, rotation, scenario, useLibera, defLane]
  );

  // Clean event-driven reset (avoids setState inside useEffect!)
  const applyConfig = useCallback(
    (overrides = {}) => {
      const nextSys = overrides.systemId !== undefined ? overrides.systemId : systemId;
      const nextRot = overrides.rotation !== undefined ? overrides.rotation : rotation;
      const nextScen = overrides.scenario !== undefined ? overrides.scenario : scenario;
      const nextLane = overrides.defLane !== undefined ? overrides.defLane : defLane;
      const nextLib = overrides.useLibera !== undefined ? overrides.useLibera : useLibera;
      const nextFoc = overrides.focusRoleId !== undefined ? overrides.focusRoleId : focusRoleId;
      const nextOnly = overrides.onlyMyRole !== undefined ? overrides.onlyMyRole : onlyMyRole;

      setSystemId(nextSys);
      setRotation(nextRot);
      setScenario(nextScen);
      setDefLane(nextLane);
      setUseLibera(nextLib);
      setFocusRoleId(nextFoc);
      setOnlyMyRole(nextOnly);

      setAnimMode('idle');
      setAnimTime(0);
      setFeedback(null);
      setShowHint(false);

      const init = buildInitialPlacement(nextSys, nextRot, nextScen, nextLib, nextLane, nextFoc, nextOnly);
      setPlaced(init.placed);
      setSelectedId(init.selectedId);
    },
    [systemId, rotation, scenario, defLane, useLibera, focusRoleId, onlyMyRole]
  );

  // Sideline pointer drag listeners
  useEffect(() => {
    if (!sidelineDrag) return undefined;

    const onMove = (e) => {
      setSidelineDrag((prev) => {
        if (!prev) return null;
        const moved = prev.moved || Math.hypot(e.clientX - prev.startX, e.clientY - prev.startY) > 5;
        return { ...prev, x: e.clientX, y: e.clientY, moved };
      });
    };

    const onUp = (e) => {
      setSidelineDrag((prev) => {
        if (!prev) return null;
        if (prev.moved && courtLocatorRef.current) {
          const pt = courtLocatorRef.current(e.clientX, e.clientY);
          if (pt) {
            setAnimMode('idle');
            setFeedback(null);
            setPlaced((cur) => {
              const next = { ...cur, [prev.player.id]: pt };
              const remaining = players.filter((p) => !next[p.id]);
              setSelectedId(remaining[0]?.id || null);
              return next;
            });
          }
        } else {
          setSelectedId(prev.player.id);
        }
        return null;
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [sidelineDrag, players]);

  // Rally animation loop (up to 5 exchanges = 25s)
  useEffect(() => {
    if (animMode !== 'playing') {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      return undefined;
    }
    const tick = (now) => {
      if (lastFrameRef.current == null) lastFrameRef.current = now;
      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;
      setAnimTime((prev) => {
        const next = prev + dt;
        if (next >= 25.0) {
          setAnimMode('paused');
          return 24.99;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [animMode]);

  const animFrame = useMemo(() => {
    if (animMode === 'playing' || animMode === 'paused') {
      return computeRallyFrame(systemId, rotation, useLibera, animTime);
    }
    if (animMode === 'step') {
      return computeStepSnapshot(systemId, rotation, useLibera, stepIdx);
    }
    return null;
  }, [animMode, animTime, stepIdx, systemId, rotation, useLibera]);

  const activePositions = animFrame ? animFrame.positions : placed;
  const activeDefLane = animFrame ? animFrame.activeDefLane : scenario === 'defense' ? defLane : null;

  const handlePlaceAt = (x, y) => {
    if (animMode !== 'idle') return;
    const unplaced = players.filter((p) => !placed[p.id]);
    const targetId = selectedId || unplaced[0]?.id;
    if (!targetId) return;
    setPlaced((prev) => {
      const next = { ...prev, [targetId]: { x, y } };
      const remaining = players.filter((p) => !next[p.id]);
      setSelectedId(remaining[0]?.id || null);
      return next;
    });
    setFeedback(null);
  };

  const handleDragPlayer = (id, x, y) => {
    if (animMode !== 'idle') return;
    setPlaced((prev) => ({ ...prev, [id]: { x, y } }));
    setFeedback(null);
  };

  const handleCheck = () => {
    setAnimMode('idle');
    const res = evaluatePlacement({
      systemId,
      rotation,
      scenario,
      useLibera,
      defLane,
      placed,
      lang,
      focusRoleId,
      onlyMyRole,
    });
    setFeedback(res);
    if (quizMode && res.status !== 'incomplete') {
      if (res.status === 'perfect') {
        setQuizScore((s) => s + 10);
        setQuizStreak((st) => st + 1);
      } else if (res.status === 'improvable') {
        setQuizScore((s) => s + 5);
        setQuizStreak((st) => st + 1);
      } else {
        setQuizStreak(0);
      }
    }
  };

  const handleShowSolution = () => {
    setAnimMode('idle');
    setPlaced(targets);
    setSelectedId(null);
    setFeedback({ status: 'perfect', message: t.feedback.perfect, overlapPairs: [] });
  };

  const handleNextQuiz = () => {
    const nextRot = Math.floor(Math.random() * 6) + 1;
    const scens = ['receive', 'serve', 'attack', 'defense'];
    const nextScen = scens[Math.floor(Math.random() * scens.length)];
    const lanes = ['base', 'left', 'mid', 'right'];
    const nextLane = nextScen === 'defense' ? lanes[Math.floor(Math.random() * lanes.length)] : defLane;
    applyConfig({ rotation: nextRot, scenario: nextScen, defLane: nextLane });
  };

  const unplacedPlayers = players.filter((p) => !placed[p.id]);
  const baseRoster = BASE_ROSTERS[systemId];

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#F1F5F9] font-sans selection:bg-[#5EEAD4]/25">
      {/* Floating Ghost Chip while dragging from Sideline onto Court */}
      {sidelineDrag?.moved && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-11 h-11 rounded-full text-xs font-bold shadow-2xl ring-2 ring-[#5EEAD4]"
          style={{
            left: sidelineDrag.x,
            top: sidelineDrag.y,
            backgroundColor: ROLE_STYLES[sidelineDrag.player.role].bg,
            color: ROLE_STYLES[sidelineDrag.player.role].text,
            border: `2px solid ${ROLE_STYLES[sidelineDrag.player.role].border}`,
          }}
        >
          {showLabels ? sidelineDrag.player.label : ''}
        </div>
      )}

      {/* ==================== COMPACT TOP BAR ==================== */}
      <header className="sticky top-0 z-30 border-b border-[#2A303B] bg-[#0B0D11]/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => (onBack ? onBack() : (window.location.hash = ''))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181C22] border border-[#2A303B] text-xs text-[#CBD5E1] hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4] transition cursor-pointer"
            >
              <span>←</span>
              <span>{t.back}</span>
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-semibold tracking-tight text-[#F1F5F9] flex items-center gap-2">
                <span>{t.title}</span>
                <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#5EEAD4]/10 text-[#5EEAD4] border border-[#5EEAD4]/25">
                  ASVZ
                </span>
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="inline-flex rounded-lg bg-[#181C22] border border-[#2A303B] p-0.5">
              {['2d', '3d'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition cursor-pointer ${
                    viewMode === m ? 'bg-[#5EEAD4] text-[#0B0D11] font-semibold' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {m.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                showLabels
                  ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/40 text-[#5EEAD4]'
                  : 'bg-[#181C22] border-[#2A303B] text-[#94A3B8]'
              }`}
            >
              {t.labels}
            </button>

            <button
              type="button"
              onClick={() => setShowZones((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                showZones
                  ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/40 text-[#5EEAD4]'
                  : 'bg-[#181C22] border-[#2A303B] text-[#94A3B8]'
              }`}
            >
              {t.zones}
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !quizMode;
                setQuizMode(next);
                if (next) handleNextQuiz();
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                quizMode
                  ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                  : 'bg-[#181C22] border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {t.quiz}
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'de' ? 'en' : 'de')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-mono bg-[#181C22] border border-[#2A303B] text-[#5EEAD4] hover:border-[#5EEAD4]/60 transition cursor-pointer"
            >
              {lang.toUpperCase()}
            </button>
          </div>
        </div>
      </header>

      {/* ==================== MAIN TWO-COLUMN WORKSPACE ==================== */}
      <main className="max-w-6xl mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT / CENTER: COURT + ANIMATION BAR (7 cols) */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#181C22] border border-[#2A303B]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5EEAD4]" />
              {t.fivbNote}
            </span>
            {quizMode && (
              <div className="flex items-center gap-3 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300">
                <span>
                  {t.score}: <strong>{quizScore}</strong>
                </span>
                <span>
                  {t.streak}: <strong>{quizStreak}</strong>
                </span>
              </div>
            )}
          </div>

          {viewMode === '2d' ? (
            <Court2DSVG
              players={players}
              positions={activePositions}
              targets={targets}
              showHint={showHint}
              showLabels={showLabels}
              showZones={showZones}
              overlapPairs={feedback?.overlapPairs}
              focusRoleId={focusRoleId}
              selectedId={selectedId}
              onSelectOrPlace={handlePlaceAt}
              onDragPlayer={handleDragPlayer}
              ball={animFrame?.ball}
              trailsFrom={animFrame?.trailsFrom}
              trailsTo={animFrame?.trailsTo}
              activeDefLane={activeDefLane}
              scenario={scenario}
              lang={lang}
              courtLocatorRef={courtLocatorRef}
            />
          ) : (
            <Court3DCanvas
              players={players}
              positions={activePositions}
              targets={targets}
              showHint={showHint}
              showLabels={showLabels}
              showZones={showZones}
              overlapPairs={feedback?.overlapPairs}
              focusRoleId={focusRoleId}
              selectedId={selectedId}
              onSelectOrPlace={handlePlaceAt}
              onDragPlayer={handleDragPlayer}
              ball={animFrame?.ball}
              trailsFrom={animFrame?.trailsFrom}
              trailsTo={animFrame?.trailsTo}
              activeDefLane={activeDefLane}
              lang={lang}
              courtLocatorRef={courtLocatorRef}
            />
          )}

          {/* Compact Animation & Step-by-Step Bar */}
          <div className="rounded-2xl bg-[#181C22] border border-[#2A303B] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (animMode === 'playing') setAnimMode('paused');
                    else {
                      if (animTime >= 24.9) setAnimTime(0);
                      setAnimMode('playing');
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#5EEAD4] text-[#0B0D11] text-xs font-semibold hover:bg-[#5EEAD4]/90 transition cursor-pointer"
                >
                  {animMode === 'playing' ? `⏸ ${t.rallyPause}` : `▶ ${t.rallyPlay}`}
                </button>
                {animMode !== 'idle' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnimMode('idle');
                      setAnimTime(0);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-[#0B0D11] border border-[#2A303B] text-xs text-[#CBD5E1] hover:text-[#F1F5F9] cursor-pointer"
                  >
                    ■ {t.rallyStop}
                  </button>
                )}
              </div>

              {(animMode === 'playing' || animMode === 'paused') && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-[#5EEAD4]">
                    {t.rallyCount} {animFrame?.rallyNum || 1} / 5
                  </span>
                  {animFrame?.backupSetterLabel && (
                    <span className="rounded-full bg-amber-400/15 border border-amber-400/40 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      {t.setterDigNote(animFrame.backupSetterLabel)}
                    </span>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (animMode === 'step') setAnimMode('idle');
                  else {
                    setStepIdx(0);
                    setAnimMode('step');
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs border transition cursor-pointer ${
                  animMode === 'step'
                    ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/50 text-[#5EEAD4]'
                    : 'bg-[#0B0D11] border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {t.stepMode}
              </button>
            </div>

            {animMode === 'step' && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#2A303B]">
                <button
                  type="button"
                  onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                  className="px-2 py-1 rounded-lg bg-[#0B0D11] border border-[#2A303B] text-xs text-[#CBD5E1] cursor-pointer"
                >
                  ‹
                </button>
                {t.steps.map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    className={`px-2 py-1 rounded-lg text-[11px] transition cursor-pointer ${
                      stepIdx === idx
                        ? 'bg-[#5EEAD4]/20 text-[#5EEAD4] font-medium border border-[#5EEAD4]/40'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setStepIdx((s) => Math.min(4, s + 1))}
                  className="px-2 py-1 rounded-lg bg-[#0B0D11] border border-[#2A303B] text-xs text-[#CBD5E1] cursor-pointer"
                >
                  ›
                </button>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: SIDELINE BENCH + FEEDBACK + CONTROLS (5 cols) */}
        <aside className="lg:col-span-5 space-y-4">
          {/* 1. Sideline Player Bench & Action Buttons */}
          <div className="rounded-2xl bg-[#181C22] border border-[#2A303B] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#94A3B8]">{t.sideline}</span>
              <span className="text-[11px] text-[#64748B]">{t.sidelineHint}</span>
            </div>

            <div className="min-h-[56px] rounded-xl bg-[#0E1117] border border-[#2A303B] p-2.5 flex flex-wrap items-center gap-2">
              {unplacedPlayers.length === 0 ? (
                <span className="text-xs text-[#5EEAD4]/80 font-mono w-full text-center">{t.allPlaced}</span>
              ) : (
                unplacedPlayers.map((pl) => {
                  const st = ROLE_STYLES[pl.role];
                  const active = selectedId === pl.id;
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        setSidelineDrag({
                          player: pl,
                          x: e.clientX,
                          y: e.clientY,
                          startX: e.clientX,
                          startY: e.clientY,
                          moved: false,
                        });
                      }}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition touch-none select-none cursor-grab active:cursor-grabbing ${
                        active ? 'ring-2 ring-[#5EEAD4] scale-105' : 'opacity-90 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: st.bg, color: st.text, border: `1.5px solid ${st.border}` }}
                    >
                      <span>{pl.label}</span>
                      <span className="text-[10px] opacity-80 font-mono">P{pl.pos}</span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleCheck}
                className="col-span-2 py-2 rounded-xl bg-[#5EEAD4] text-[#0B0D11] text-xs font-semibold hover:bg-[#5EEAD4]/90 transition cursor-pointer"
              >
                ✓ {t.check}
              </button>
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className={`py-2 rounded-xl text-xs border transition cursor-pointer ${
                  showHint
                    ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/50 text-[#5EEAD4]'
                    : 'bg-[#0E1117] border-[#2A303B] text-[#CBD5E1] hover:border-[#5EEAD4]/40'
                }`}
              >
                {t.hint}
              </button>
              <button
                type="button"
                onClick={handleShowSolution}
                className="py-2 rounded-xl bg-[#0E1117] border border-[#2A303B] text-xs text-[#CBD5E1] hover:border-[#5EEAD4]/40 transition cursor-pointer"
              >
                {t.solution}
              </button>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => applyConfig()}
                className="text-xs text-[#94A3B8] hover:text-[#F1F5F9] transition cursor-pointer"
              >
                ↺ {t.reset}
              </button>
              {quizMode && (
                <button
                  type="button"
                  onClick={handleNextQuiz}
                  className="text-xs font-medium text-amber-300 hover:underline cursor-pointer"
                >
                  {t.nextQuiz} →
                </button>
              )}
            </div>

            {feedback && (
              <div
                className={`rounded-xl p-3 text-xs leading-relaxed border ${
                  feedback.status === 'perfect'
                    ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                    : feedback.status === 'improvable'
                      ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                      : 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                }`}
              >
                {feedback.message}
              </div>
            )}
          </div>

          {/* 2. System, Rotation, Scenario & Perspective Controls */}
          <div className="rounded-2xl bg-[#181C22] border border-[#2A303B] p-4 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#94A3B8]">{t.system}</span>
                <div className="flex items-center gap-2">
                  {(systemId === '6-2-spez' || systemId === '5-1') && (
                    <button
                      type="button"
                      onClick={() => applyConfig({ useLibera: !useLibera })}
                      className={`px-2 py-0.5 rounded-md text-[11px] border transition cursor-pointer ${
                        useLibera
                          ? 'bg-[#111827] border-[#E2E8F0] text-[#F8FAFC]'
                          : 'bg-[#0E1117] border-[#2A303B] text-[#94A3B8]'
                      }`}
                    >
                      {t.libera}: {useLibera ? 'ON' : 'OFF'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowInfo((i) => !i)}
                    className="text-[11px] text-[#5EEAD4] hover:underline cursor-pointer"
                  >
                    {showInfo ? '✕' : `ⓘ ${t.info}`}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {SYSTEM_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => applyConfig({ systemId: id, focusRoleId: '', onlyMyRole: false })}
                    className={`px-3 py-2 rounded-xl text-left border transition cursor-pointer ${
                      systemId === id
                        ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/50 text-[#5EEAD4]'
                        : 'bg-[#0E1117] border-[#2A303B] text-[#CBD5E1] hover:border-[#3B4252]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{t.systems[id].name}</div>
                    <div className="text-[10px] text-[#94A3B8]">{t.systems[id].short}</div>
                  </button>
                ))}
              </div>

              {showInfo && (
                <div className="rounded-xl bg-[#0E1117] border border-[#2A303B] p-3 text-xs text-[#CBD5E1] leading-relaxed">
                  {t.systems[systemId].desc}
                </div>
              )}
            </div>

            {/* Rotation Stepper (R1 .. R6) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#94A3B8]">{t.rotation}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => applyConfig({ rotation: rotation === 1 ? 6 : rotation - 1 })}
                    className="w-6 h-6 rounded-md bg-[#0E1117] border border-[#2A303B] text-xs text-[#CBD5E1] hover:text-[#5EEAD4] cursor-pointer"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => applyConfig({ rotation: rotation === 6 ? 1 : rotation + 1 })}
                    className="w-6 h-6 rounded-md bg-[#0E1117] border border-[#2A303B] text-xs text-[#CBD5E1] hover:text-[#5EEAD4] cursor-pointer"
                  >
                    ›
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => applyConfig({ rotation: r })}
                    className={`py-1.5 rounded-lg text-xs font-mono border transition cursor-pointer ${
                      rotation === r
                        ? 'bg-[#5EEAD4] text-[#0B0D11] border-[#5EEAD4] font-semibold'
                        : 'bg-[#0E1117] border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    R{r}
                  </button>
                ))}
              </div>
            </div>

            {/* Scenario Selector */}
            <div className="space-y-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[#94A3B8]">{t.scenario}</span>
              <div className="grid grid-cols-2 gap-1.5">
                {['receive', 'serve', 'attack', 'defense'].map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => applyConfig({ scenario: sc })}
                    className={`px-3 py-1.5 rounded-xl text-xs border transition cursor-pointer ${
                      scenario === sc
                        ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/50 text-[#5EEAD4] font-medium'
                        : 'bg-[#0E1117] border-[#2A303B] text-[#CBD5E1] hover:border-[#3B4252]'
                    }`}
                  >
                    {t.scenarios[sc]}
                  </button>
                ))}
              </div>

              {scenario === 'defense' && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {['base', 'left', 'mid', 'right'].map((ln) => (
                    <button
                      key={ln}
                      type="button"
                      onClick={() => applyConfig({ defLane: ln })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] border transition cursor-pointer ${
                        defLane === ln
                          ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/40 text-[#5EEAD4]'
                          : 'bg-[#0B0D11] border-[#2A303B] text-[#94A3B8]'
                      }`}
                    >
                      {t.defLanes[ln]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Perspective ("Meine Rolle") */}
            <div className="space-y-2 pt-2 border-t border-[#2A303B]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#94A3B8]">{t.perspective}</span>
                {focusRoleId && (
                  <button
                    type="button"
                    onClick={() => applyConfig({ onlyMyRole: !onlyMyRole })}
                    className="text-[11px] text-[#5EEAD4] hover:underline cursor-pointer"
                  >
                    {onlyMyRole ? t.onlyMyRole : t.allHighlight}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyConfig({ focusRoleId: '', onlyMyRole: false })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border transition cursor-pointer ${
                    !focusRoleId
                      ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/40 text-[#5EEAD4]'
                      : 'bg-[#0E1117] border-[#2A303B] text-[#94A3B8]'
                  }`}
                >
                  {t.allPlayers}
                </button>
                {baseRoster.map((bp) => {
                  const active = focusRoleId === bp.id;
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => applyConfig({ focusRoleId: bp.id })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition cursor-pointer ${
                        active
                          ? 'bg-[#5EEAD4] text-[#0B0D11] border-[#5EEAD4] font-semibold'
                          : 'bg-[#0E1117] border-[#2A303B] text-[#CBD5E1] hover:border-[#5EEAD4]/40'
                      }`}
                    >
                      {bp.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minimal Color Legend */}
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#2A303B] text-[11px] text-[#94A3B8]">
              {['P', 'A', 'M', 'D', 'L'].map((k) => {
                const st = ROLE_STYLES[k];
                return (
                  <span key={k} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: st.bg, border: `1px solid ${st.border}` }}
                    />
                    <span>{lang === 'de' ? st.labelDe : st.labelEn}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
