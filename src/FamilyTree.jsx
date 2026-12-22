import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  clearCachedSpotifyHistory,
  loadCachedSpotifyHistory,
  parseSpotifyHistoryFiles,
  saveCachedSpotifyHistory,
} from './spotify-lab/zipHistoryParser.js';

// ============================================================================
// 1. PRIVACY & ENCRYPTION CONFIGURATION
// ============================================================================
// To protect private family data in a public GitHub repo:
// 1. Unlock the Private Section -> click "Encrypt for GitHub", enter your password, and copy the block.
// 2. Replace `const ENCRYPTED_FAMILY_DATA = null;` below with the copied block and set `DEFAULT_FAMILY_DATA = []`.
const ENCRYPTED_FAMILY_DATA = {
  "version": 1,
  "alg": "AES-256-GCM",
  "kdf": "PBKDF2-SHA256",
  "iterations": 200000,
  "salt": "J+D6dVq23N0rhy4g07//sA==",
  "iv": "G+livrtyR3+pXRQb",
  "ciphertext": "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"
};
// ============================================================================
// 2. VERIFIED 5-GENERATION FAMILY DATASET (50 NODES, ZERO CROSSING LINES)
// ============================================================================
const CANVAS_W = 2900;
const CANVAS_H = 1560;
const NODE_R = 46;

const DEFAULT_FAMILY_DATA = [];

// Explicit union definitions for crisp, zero-crossing orthogonal routing
const UNIONS = [
  // Gen 5 -> Gen 4 (busY = 340)
  { id: 'u_ggp1', a: 'ggp1_f', b: 'ggp1_m', status: 'married', children: ['gp_ciro_f'], busY: 340 },
  { id: 'u_ggp2', a: 'ggp2_f', b: 'ggp2_m', status: 'married', children: ['gp_ciro_m'], busY: 340 },
  { id: 'u_ggp3', a: 'ggp3_f', b: 'ggp3_m', status: 'married', children: ['gp_angela_f'], busY: 340 },
  { id: 'u_ggp4', a: 'ggp4_f', b: 'ggp4_m', status: 'married', children: ['gp_angela_m'], busY: 340 },
  { id: 'u_ggp5', a: 'ggp5_f', b: 'ggp5_m', status: 'married', children: ['gp_roberto_f'], busY: 340 },
  { id: 'u_ggp6', a: 'ggp6_f', b: 'ggp6_m', status: 'married', children: ['gp_roberto_m'], busY: 340 },
  { id: 'u_ggp7', a: 'ggp7_f', b: 'ggp7_m', status: 'married', children: ['gp_eliane_f'], busY: 340 },
  { id: 'u_ggp8', a: 'ggp8_f', b: 'ggp8_m', status: 'married', children: ['gp_eliane_m'], busY: 340 },

  // Gen 4 -> Gen 3 (busY = 630)
  { id: 'u_santo_gg', a: 'gp_ciro_f', b: 'gp_ciro_m', status: 'married', children: ['ciro'], busY: 630 },
  { id: 'u_ferraro_gg', a: 'gp_angela_f', b: 'gp_angela_m', status: 'married', children: ['angela'], busY: 630 },
  { id: 'u_biagini_gg', a: 'gp_roberto_f', b: 'gp_roberto_m', status: 'married', children: ['renzo', 'roberto'], busY: 630 },
  { id: 'u_bodmer_gg', a: 'gp_eliane_f', b: 'gp_eliane_m', status: 'married', children: ['eliane', 'beatrix', 'esther'], busY: 630 },

  // Gen 3 -> Gen 2 (busY = 930)
  { id: 'u_ciro_angela', a: 'ciro', b: 'angela', status: 'married', children: ['salvatore', 'fabio', 'luca'], busY: 930 },
  { id: 'u_susy_roberto', a: 'susy', b: 'roberto', status: 'married', children: [], busY: null },
  { id: 'u_roberto_eliane', a: 'roberto', b: 'eliane', status: 'divorced', children: ['pascale'], busY: 930 },
  { id: 'u_eliane_walther', a: 'eliane', b: 'walther', status: 'divorced', children: ['andre', 'jasmine'], busY: 930 },
  { id: 'u_esther_beat', a: 'esther', b: 'beat', status: 'married', children: [], busY: null },

  // Gen 2 -> Gen 1 (busY = 1230)
  { id: 'u_betty_fabio', a: 'betty', b: 'fabio', status: 'married', children: ['giulia', 'elisa'], busY: 1230 },
  { id: 'u_patrizia_luca', a: 'patrizia', b: 'luca', status: 'former', children: ['noemi'], busY: 1230 },
  { id: 'u_luca_pascale', a: 'luca', b: 'pascale', status: 'divorced', children: ['jayna', 'joel'], busY: 1230 },
  { id: 'u_jasmine_bastian', a: 'jasmine', b: 'bastian', status: 'married', children: [], busY: null },

  // Gen 1 Partnerships
  { id: 'u_leon_noemi', a: 'leon', b: 'noemi', status: 'married', children: [], busY: null },
  { id: 'u_joel_shageja', a: 'joel', b: 'shageja', status: 'married', children: [], busY: null },
];

const GENERATION_BANDS = [
  { gen: 0, y: 200, dividerY: 340, label: 'Generation I · Great-Great-Grandparents (~1860–1890)' },
  { gen: 1, y: 480, dividerY: 630, label: 'Generation II · Great-Grandparents (~1890–1920)' },
  { gen: 2, y: 780, dividerY: 930, label: 'Generation III · Grandparents (~1930–1955)' },
  { gen: 3, y: 1080, dividerY: 1230, label: 'Generation IV · Parents (~1965–1980)' },
  { gen: 4, y: 1380, dividerY: null, label: 'Generation V · Current Generation (~1995–Present)' },
];

const GEN_LABELS = {
  0: 'Generation I · Great-Great-Grandparents',
  1: 'Generation II · Great-Grandparents',
  2: 'Generation III · Grandparents',
  3: 'Generation IV · Parents',
  4: 'Generation V · Current Generation',
};

// ============================================================================
// 3. REAL WEB CRYPTO API ENCRYPTION (PBKDF2-SHA256 + AES-256-GCM)
// ============================================================================
function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(password, saltBytes, iterations = 200000) {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptFamilyDataset(data, password) {
  const iterations = 200000;
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(password, salt, iterations);
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const encryptedBuf = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  return {
    version: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuf)),
  };
}

async function decryptFamilyDataset(payload, password) {
  const salt = base64ToBytes(payload.salt);
  const iv = base64ToBytes(payload.iv);
  const ciphertext = base64ToBytes(payload.ciphertext);
  const key = await deriveAesKey(password, salt, payload.iterations || 200000);
  const decryptedBuf = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );
  const jsonText = new TextDecoder().decode(decryptedBuf);
  return JSON.parse(jsonText);
}

// ============================================================================
// 4. INLINE SVG ICONS (ZERO EXTERNAL ICON DEPENDENCIES)
// ============================================================================
const Icon = {
  ArrowLeft: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </svg>
  ),
  Lock: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Unlock: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 9.9-1" />
    </svg>
  ),
  Key: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  ),
  Search: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  X: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  ),
  Crosshair: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M22 12h-4" />
      <path d="M6 12H2" />
      <path d="M12 6V2" />
      <path d="M12 22v-4" />
    </svg>
  ),
  Fit: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M8 3H5a2 2 0 0 0-2 2v3" />
      <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
      <path d="M3 16v3a2 2 0 0 0 2 2h3" />
      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
    </svg>
  ),
  Minus: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12h14" />
    </svg>
  ),
  Plus: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  ),
  Shield: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Calendar: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
    </svg>
  ),
  Users: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  MapPin: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  Briefcase: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  ),
  Check: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  ),
  Copy: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  ),
  Tree: ({ className = 'w-5 h-5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="5" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M12 7.5V12" />
      <path d="M6 15.5V12h12v3.5" />
    </svg>
  ),
  Music: ({ className = 'w-5 h-5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  ),
  ChevronRight: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  ),
  Upload: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  Clock: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  Sparkles: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z" />
    </svg>
  ),
  Sliders: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="4" y1="21" x2="4" y2="14" />
      <line x1="4" y1="10" x2="4" y2="3" />
      <line x1="12" y1="21" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12" y2="3" />
      <line x1="20" y1="21" x2="20" y2="16" />
      <line x1="20" y1="12" x2="20" y2="3" />
      <line x1="1" y1="14" x2="7" y2="14" />
      <line x1="9" y1="8" x2="15" y2="8" />
      <line x1="17" y1="16" x2="23" y2="16" />
    </svg>
  ),
};

// ============================================================================
// 5. SEAMLESS 260×260 WILLIAM MORRIS BOTANICAL DAMASK WALLPAPER (DATA URI)
// ============================================================================
// Rendered once into a stationary CSS background-image layer so it NEVER moves,
// NEVER cuts off, and costs zero SVG repaint overhead during 60–120fps panning.
function buildWilliamMorrisTileDataUri() {
  const INK = '#0B0806';
  const LIGHT = '#C4A276';
  const MID = '#9E7D54';
  const DEEP = '#785E3E';

  const acanthus = (x, y, rot, sc, flipX, fill) => `
    <g transform="translate(${x},${y}) rotate(${rot}) scale(${flipX * sc},${sc})">
      <path d="M 0,3 C 8,1 14,-6 19,-15 C 24,-9 27,-10 31,-20 C 37,-13 42,-15 47,-24 C 54,-18 59,-19 68,-18 C 61,-9 57,-3 60,2 C 51,-1 44,2 45,9 C 37,4 31,6 29,13 C 21,6 15,9 11,14 C 6,8 3,6 0,3 Z" fill="${fill}" stroke="${INK}" stroke-width="1.25" stroke-linejoin="round"/>
      <path d="M 2,2 Q 33,-8 63,-17 M 13,-2 Q 16,-7 18,-12 M 25,-6 Q 28,-11 30,-17 M 39,-10 Q 42,-16 45,-21 M 16,0 Q 13,5 12,10 M 30,-5 Q 30,2 29,9 M 44,-9 Q 45,-2 45,6" fill="none" stroke="${INK}" stroke-width="0.72" stroke-linecap="round"/>
    </g>
  `;

  const rosette = (x, y, sc, petals, rot, fill) => {
    let p = '';
    for (let i = 0; i < petals; i += 1) {
      const a = (360 / petals) * i;
      p += `<g transform="rotate(${a})">
        <path d="M 0,-2.5 C -4.5,-5.5 -5.5,-11.5 -1.8,-14 C -0.5,-12.5 0.5,-12.5 1.8,-14 C 5.5,-11.5 4.5,-5.5 0,-2.5 Z" fill="${fill}" stroke="${INK}" stroke-width="1.05"/>
        <path d="M 0,-4 L 0,-11" stroke="${INK}" stroke-width="0.6"/>
      </g>`;
    }
    return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${sc})">
      ${p}
      <circle cx="0" cy="0" r="3.6" fill="${DEEP}" stroke="${INK}" stroke-width="1"/>
      <circle cx="0" cy="0" r="1.4" fill="${LIGHT}"/>
    </g>`;
  };

  const tulip = (x, y, rot, sc, flipX) => `
    <g transform="translate(${x},${y}) rotate(${rot}) scale(${flipX * sc},${sc})">
      <path d="M -1.5,0 C -13,-5 -17,-22 -9,-36 C -5,-27 -4,-16 -1.5,0 Z" fill="${MID}" stroke="${INK}" stroke-width="1.2"/>
      <path d="M 1.5,0 C 13,-5 17,-22 9,-36 C 5,-27 4,-16 1.5,0 Z" fill="${MID}" stroke="${INK}" stroke-width="1.2"/>
      <path d="M 0,1 C -9,-8 -10,-27 0,-43 C 10,-27 9,-8 0,1 Z" fill="${LIGHT}" stroke="${INK}" stroke-width="1.25"/>
      <path d="M 0,-3 L 0,-36 M -3,-5 C -5,-14 -5,-24 -1.5,-33 M 3,-5 C 5,-14 5,-24 1.5,-33" fill="none" stroke="${INK}" stroke-width="0.68"/>
      <path d="M -7,1.5 Q 0,-4 7,1.5 Q 0,6 -7,1.5 Z" fill="${DEEP}" stroke="${INK}" stroke-width="1.05"/>
    </g>
  `;

  const grapes = (x, y, flipX, sc) => {
    const pts = [
      [-7, 2, 3.4], [0, 1.5, 3.6], [7, 2, 3.4],
      [-8.5, 8, 3.3], [-2.5, 7.5, 3.5], [3.5, 7.5, 3.5], [8.5, 8, 3.2],
      [-6, 13.5, 3.3], [0.5, 13, 3.4], [6.5, 13.5, 3.2],
      [-3, 19, 3.1], [3, 19, 3.1],
      [0, 24, 3.0],
    ];
    const circles = pts
      .map(([bx, by, br]) => `<circle cx="${bx}" cy="${by}" r="${br}" fill="${LIGHT}" stroke="${INK}" stroke-width="1.05"/>`)
      .join('');
    return `<g transform="translate(${x},${y}) scale(${flipX * sc},${sc})">
      <path d="M 0,-12 C 2,-7 1,-2 0,2" fill="none" stroke="${INK}" stroke-width="2"/>
      <path d="M 0,-12 C 2,-7 1,-2 0,2" fill="none" stroke="${MID}" stroke-width="1"/>
      <path d="M 1,-9 C 8,-12 13,-6 9,-1 C 6,1 3,-1 5,-4" fill="none" stroke="${MID}" stroke-width="1"/>
      ${circles}
    </g>`;
  };

  const heroMedallion = (cx, cy) => {
    let outer = '';
    for (let i = 0; i < 12; i += 1) {
      const a = 30 * i;
      const len = i === 0 || i === 6 ? 42 : i % 2 === 0 ? 36 : 39;
      outer += `<g transform="rotate(${a})">
        <path d="M 0,-10 C -8,-16 -10,-${len * 0.74} 0,-${len} C 10,-${len * 0.74} 8,-16 0,-10 Z" fill="${i % 2 === 0 ? LIGHT : MID}" stroke="${INK}" stroke-width="1.15"/>
        <path d="M 0,-13 L 0,-${len - 5}" stroke="${INK}" stroke-width="0.65"/>
      </g>`;
    }
    let inner = '';
    for (let i = 0; i < 8; i += 1) {
      const a = 45 * i + 22.5;
      inner += `<g transform="rotate(${a})">
        <path d="M 0,-8 C -5,-12 -5.5,-21 0,-25 C 5.5,-21 5,-12 0,-8 Z" fill="${LIGHT}" stroke="${INK}" stroke-width="1"/>
      </g>`;
    }
    return `<g transform="translate(${cx},${cy})">
      ${acanthus(-18, 18, 152, 0.84, 1, MID)}
      ${acanthus(18, 18, -152, 0.84, -1, MID)}
      ${acanthus(-15, -18, -148, 0.76, 1, DEEP)}
      ${acanthus(15, -18, 148, 0.76, -1, DEEP)}
      ${grapes(-62, 26, 1, 0.86)}
      ${grapes(62, 26, -1, 0.86)}
      ${rosette(-50, -38, 0.64, 5, -18, LIGHT)}
      ${rosette(50, -38, 0.64, 5, 18, LIGHT)}
      ${outer}
      ${inner}
      <ellipse cx="0" cy="0" rx="14.5" ry="12.5" fill="${DEEP}" stroke="${INK}" stroke-width="1.25"/>
      <g fill="${LIGHT}">
        <circle cx="-6" cy="-3" r="1.2"/><circle cx="0" cy="-5" r="1.3"/><circle cx="6" cy="-3" r="1.2"/>
        <circle cx="-8" cy="2" r="1.2"/><circle cx="-3" cy="1" r="1.3"/><circle cx="3" cy="1" r="1.3"/><circle cx="8" cy="2" r="1.2"/>
        <circle cx="-4" cy="6" r="1.2"/><circle cx="0" cy="6.5" r="1.25"/><circle cx="4" cy="6" r="1.2"/>
      </g>
    </g>`;
  };

  const tulipCrest = (cx, cy) => `
    <g transform="translate(${cx},${cy})">
      ${acanthus(-8, 20, -156, 0.88, 1, MID)}
      ${acanthus(8, 20, 156, 0.88, -1, MID)}
      <path d="M 0,36 C -2,14 -14,0 -27,-11 M 0,36 C 2,14 14,0 27,-11 M 0,36 L 0,-42" fill="none" stroke="${INK}" stroke-width="3"/>
      <path d="M 0,36 C -2,14 -14,0 -27,-11 M 0,36 C 2,14 14,0 27,-11 M 0,36 L 0,-42" fill="none" stroke="${MID}" stroke-width="1.5"/>
      ${tulip(-27, -11, -26, 0.88, 1)}
      ${tulip(27, -11, 26, 0.88, -1)}
      ${tulip(-44, 16, -60, 0.66, 1)}
      ${tulip(44, 16, 60, 0.66, -1)}
      ${rosette(0, -45, 0.82, 6, 0, LIGHT)}
      ${rosette(0, 34, 0.72, 5, 18, LIGHT)}
    </g>
  `;

  // Seamless periodic S-scroll ogee vines across 260x260
  const vines = [
    'M 0,0 C 0,52 130,78 130,130 C 130,182 0,208 0,260',
    'M 260,0 C 260,52 130,78 130,130 C 130,182 260,208 260,260',
    'M 130,0 C 130,52 0,78 0,130 C 0,182 130,208 130,260',
    'M 130,0 C 130,52 260,78 260,130 C 260,182 130,208 130,260',
  ]
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>
         <path d="${d}" fill="none" stroke="${MID}" stroke-width="2.8" stroke-linecap="round"/>
         <path d="${d}" fill="none" stroke="${INK}" stroke-width="0.9" stroke-dasharray="2 3" opacity="0.7"/>`
    )
    .join('');

  const intersections = [
    [65, 65, 1],
    [195, 65, -1],
    [65, 195, 1],
    [195, 195, -1],
  ]
    .map(([ix, iy, fl], idx) => rosette(ix, iy, 0.65, 5, idx * 24, LIGHT))
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260">
    ${vines}
    ${intersections}
    ${tulipCrest(130, 0)}
    ${tulipCrest(130, 260)}
    ${tulipCrest(0, 130)}
    ${tulipCrest(260, 130)}
    ${heroMedallion(130, 130)}
    ${heroMedallion(0, 0)}
    ${heroMedallion(260, 0)}
    ${heroMedallion(0, 260)}
    ${heroMedallion(260, 260)}
  </svg>`;

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// ============================================================================
// 6. MAIN INTERACTIVE FAMILY TREE COMPONENT (60–120FPS RAF CAMERA ENGINE)
// ============================================================================
function FamilyTree({
  familyData = DEFAULT_FAMILY_DATA,
  onBackToHub,
  onLock,
  onOpenPrivacy,
  privacyOpen = false,
  onClosePrivacy,
}) {
  // Memoized seamless William Morris wallpaper tile
  const wallpaperDataUri = useMemo(() => buildWilliamMorrisTileDataUri(), []);

  // Interaction state
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Search bar state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapperRef = useRef(null);

  // DOM refs for zero-React-rerender 60–120fps camera transforms
  const containerRef = useRef(null);
  const worldGroupRef = useRef(null);
  const zoomLabelRef = useRef(null);

  // Camera state stored in refs (current = rendered, target = desired, vel = inertia)
  const camRef = useRef({
    cur: { x: 0, y: 0, scale: 0.48 },
    tgt: { x: 0, y: 0, scale: 0.48 },
    vel: { vx: 0, vy: 0 },
    isDragging: false,
    rafId: null,
  });

  // Pointer & touch pinch refs
  const dragRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    moved: false,
  });

  const touchPointersRef = useRef(new Map());
  const pinchRef = useRef({
    active: false,
    dist: 1,
    scale: 1,
    cx: 0,
    cy: 0,
    tx: 0,
    ty: 0,
  });

  const peopleById = useMemo(() => {
    const map = {};
    familyData.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [familyData]);

  // Apply transform directly to SVG <g> without React state overhead
  const flushTransformToDom = useCallback(() => {
    const { x, y, scale } = camRef.current.cur;
    if (worldGroupRef.current) {
      worldGroupRef.current.setAttribute(
        'transform',
        `translate(${x.toFixed(2)}, ${y.toFixed(2)}) scale(${scale.toFixed(4)})`
      );
    }
    if (zoomLabelRef.current) {
      zoomLabelRef.current.textContent = `${Math.round(scale * 100)}%`;
    }
  }, []);

  // Continuous 60–120fps requestAnimationFrame camera smoothing + inertia loop
  useEffect(() => {
    let running = true;

    const tick = () => {
      if (!running) return;
      const cam = camRef.current;

      // Apply gentle momentum/inertia after drag release
      if (!cam.isDragging && (Math.abs(cam.vel.vx) > 0.08 || Math.abs(cam.vel.vy) > 0.08)) {
        cam.tgt.x += cam.vel.vx;
        cam.tgt.y += cam.vel.vy;
        cam.vel.vx *= 0.89;
        cam.vel.vy *= 0.89;
      } else if (!cam.isDragging) {
        cam.vel.vx = 0;
        cam.vel.vy = 0;
      }

      // Exponential smoothing toward target (snappier while dragging, silky on zoom/focus)
      const ease = cam.isDragging ? 0.42 : 0.16;
      const dx = cam.tgt.x - cam.cur.x;
      const dy = cam.tgt.y - cam.cur.y;
      const ds = cam.tgt.scale - cam.cur.scale;

      if (Math.abs(dx) > 0.04 || Math.abs(dy) > 0.04 || Math.abs(ds) > 0.0001) {
        cam.cur.x += dx * ease;
        cam.cur.y += dy * ease;
        cam.cur.scale += ds * ease;
        flushTransformToDom();
      } else if (dx !== 0 || dy !== 0 || ds !== 0) {
        cam.cur.x = cam.tgt.x;
        cam.cur.y = cam.tgt.y;
        cam.cur.scale = cam.tgt.scale;
        flushTransformToDom();
      }

      cam.rafId = window.requestAnimationFrame(tick);
    };

    camRef.current.rafId = window.requestAnimationFrame(tick);
    return () => {
      running = false;
      if (camRef.current.rafId) {
        window.cancelAnimationFrame(camRef.current.rafId);
      }
    };
  }, [flushTransformToDom]);

  const resetAllDragState = useCallback(() => {
    dragRef.current.active = false;
    dragRef.current.pointerId = null;
    camRef.current.isDragging = false;
    pinchRef.current.active = false;
    touchPointersRef.current.clear();
    setIsDragging(false);
  }, []);

  // Bulletproof global safety listeners so canvas NEVER sticks to cursor
  useEffect(() => {
    const onGlobalRelease = () => {
      resetAllDragState();
    };
    const onVisibilityChange = () => {
      if (document.hidden) resetAllDragState();
    };

    window.addEventListener('pointerup', onGlobalRelease, true);
    window.addEventListener('pointercancel', onGlobalRelease, true);
    window.addEventListener('mouseup', onGlobalRelease, true);
    window.addEventListener('blur', onGlobalRelease);
    window.addEventListener('contextmenu', onGlobalRelease);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('pointerup', onGlobalRelease, true);
      window.removeEventListener('pointercancel', onGlobalRelease, true);
      window.removeEventListener('mouseup', onGlobalRelease, true);
      window.removeEventListener('blur', onGlobalRelease);
      window.removeEventListener('contextmenu', onGlobalRelease);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [resetAllDragState]);

  // Fit entire 5-generation tree comfortably into viewport
  const fitToView = useCallback((instant = false) => {
    const el = containerRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    if (!width || !height) return;

    const padX = 40;
    const padY = 76;
    const scaleX = (width - padX * 2) / CANVAS_W;
    const scaleY = (height - padY * 2) / CANVAS_H;
    const scale = Math.max(0.18, Math.min(1.05, Math.min(scaleX, scaleY)));
    const x = (width - CANVAS_W * scale) / 2;
    const y = (height - CANVAS_H * scale) / 2 + 18;

    camRef.current.vel.vx = 0;
    camRef.current.vel.vy = 0;
    camRef.current.tgt = { x, y, scale };
    if (instant) {
      camRef.current.cur = { x, y, scale };
      flushTransformToDom();
    }
  }, [flushTransformToDom]);

  useEffect(() => {
    fitToView(true);
    const onResize = () => fitToView(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [fitToView]);

  // Smoothly pan & zoom to a specific person
  const focusPerson = useCallback(
    (id, openDrawer = false) => {
      const person = peopleById[id];
      const el = containerRef.current;
      if (!person || !el) return;
      resetAllDragState();
      const { width, height } = el.getBoundingClientRect();
      const targetScale = Math.max(0.76, Math.min(1.04, width < 768 ? 0.82 : 0.94));
      const drawerOffset = (openDrawer || selectedId) && width >= 1024 ? 205 : 0;
      const x = (width - drawerOffset) / 2 - person.x * targetScale;
      const y = height / 2 - person.y * targetScale;
      camRef.current.vel.vx = 0;
      camRef.current.vel.vy = 0;
      camRef.current.tgt = { x, y, scale: targetScale };
      if (openDrawer) setSelectedId(id);
    },
    [peopleById, selectedId, resetAllDragState]
  );

  // Close search dropdown on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Escape closes modal, search dropdown, or bio drawer
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (privacyOpen && onClosePrivacy) onClosePrivacy();
        else if (searchFocused) setSearchFocused(false);
        else if (selectedId) setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [privacyOpen, onClosePrivacy, searchFocused, selectedId]);

  // Cursor-anchored continuous zoom targeting camRef.current.tgt
  const zoomAt = useCallback((factor, clientX, clientY) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    const prev = camRef.current.tgt;
    const nextScale = Math.max(0.18, Math.min(2.6, prev.scale * factor));
    const ratio = nextScale / prev.scale;
    camRef.current.vel.vx = 0;
    camRef.current.vel.vy = 0;
    camRef.current.tgt = {
      scale: nextScale,
      x: px - (px - prev.x) * ratio,
      y: py - (py - prev.y) * ratio,
    };
  }, []);

  // Calm, normalized touchpad & mouse wheel zooming
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= 300;

      const clampedDelta = Math.max(-45, Math.min(45, dy));
      const factor = Math.exp(-clampedDelta * 0.0038);
      zoomAt(factor, e.clientX, e.clientY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  // Bulletproof pointer down / move / up handlers (mouse pan + inertia + 2-finger pinch)
  const handlePointerDown = (e) => {
    if (e.target.closest('[data-ui-control="true"]')) return;

    if (e.pointerType === 'touch') {
      touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPointersRef.current.size === 2) {
        dragRef.current.active = false;
        camRef.current.isDragging = false;
        setIsDragging(false);
        const pts = Array.from(touchPointersRef.current.values());
        pinchRef.current = {
          active: true,
          dist: Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
          scale: camRef.current.tgt.scale,
          cx: (pts[0].x + pts[1].x) / 2,
          cy: (pts[0].y + pts[1].y) / 2,
          tx: camRef.current.tgt.x,
          ty: camRef.current.tgt.y,
        };
        return;
      }
    }

    // Strictly primary mouse button only
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    camRef.current.vel.vx = 0;
    camRef.current.vel.vy = 0;
    camRef.current.isDragging = true;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    // Two-finger pinch-to-zoom on touch
    if (e.pointerType === 'touch' && touchPointersRef.current.has(e.pointerId)) {
      touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchRef.current.active && touchPointersRef.current.size === 2) {
        const pts = Array.from(touchPointersRef.current.values());
        const dist = Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const px = pinchRef.current.cx - rect.left;
        const py = pinchRef.current.cy - rect.top;
        const nextScale = Math.max(
          0.18,
          Math.min(2.6, pinchRef.current.scale * (dist / pinchRef.current.dist))
        );
        const ratio = nextScale / pinchRef.current.scale;
        camRef.current.tgt = {
          scale: nextScale,
          x: px - (px - pinchRef.current.tx) * ratio,
          y: py - (py - pinchRef.current.ty) * ratio,
        };
        return;
      }
    }

    if (!dragRef.current.active) return;

    // CRITICAL GUARD: if primary mouse button is no longer held down, cancel immediately
    if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
      resetAllDragState();
      return;
    }

    if (dragRef.current.pointerId !== null && e.pointerId !== dragRef.current.pointerId) {
      return;
    }

    const totalDx = e.clientX - dragRef.current.startX;
    const totalDy = e.clientY - dragRef.current.startY;
    if (Math.hypot(totalDx, totalDy) > 6) {
      dragRef.current.moved = true;
    }

    const stepX = e.clientX - dragRef.current.lastX;
    const stepY = e.clientY - dragRef.current.lastY;
    const now = performance.now();
    const dt = Math.max(8, now - dragRef.current.lastTime);

    camRef.current.tgt.x += stepX;
    camRef.current.tgt.y += stepY;

    // Track smoothed velocity for gentle release inertia
    const normFactor = 16 / dt;
    camRef.current.vel.vx = camRef.current.vel.vx * 0.55 + Math.max(-28, Math.min(28, stepX * normFactor)) * 0.45;
    camRef.current.vel.vy = camRef.current.vel.vy * 0.55 + Math.max(-28, Math.min(28, stepY * normFactor)) * 0.45;

    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.lastTime = now;
  };

  const handlePointerUp = (e) => {
    if (e.pointerType === 'touch') {
      touchPointersRef.current.delete(e.pointerId);
      if (touchPointersRef.current.size < 2) {
        pinchRef.current.active = false;
      }
    }
    if (dragRef.current.pointerId === e.pointerId || e.pointerType === 'mouse') {
      // If pointer stopped moving before release, kill residual inertia
      if (performance.now() - dragRef.current.lastTime > 65) {
        camRef.current.vel.vx = 0;
        camRef.current.vel.vy = 0;
      }
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
      camRef.current.isDragging = false;
      setIsDragging(false);
    }
  };

  // Compute direct relatives for any person
  const getRelations = useCallback(
    (person) => {
      if (!person) return { parents: [], partners: [], siblings: [], children: [] };
      const parents = (person.parents || []).map((id) => peopleById[id]).filter(Boolean);
      const partners = (person.partners || [])
        .map((rel) => ({ person: peopleById[rel.id], status: rel.status }))
        .filter((r) => r.person);
      const children = familyData.filter((p) => (p.parents || []).includes(person.id));
      const siblings = [];
      if (person.parents && person.parents.length > 0) {
        familyData.forEach((other) => {
          if (other.id === person.id || !other.parents?.length) return;
          const shared = other.parents.filter((pid) => person.parents.includes(pid));
          if (shared.length > 0) {
            const isFull =
              shared.length === person.parents.length &&
              shared.length === other.parents.length;
            siblings.push({ person: other, type: isFull ? 'Sibling' : 'Half-Sibling' });
          }
        });
      }
      return { parents, partners, siblings, children };
    },
    [familyData, peopleById]
  );

  // Direct lineage highlight set (hovered or selected person + parents, partners, siblings, children)
  const activeId = hoveredId || selectedId;
  const directConnectedIds = useMemo(() => {
    if (!activeId) return new Set();
    const p = peopleById[activeId];
    const rels = getRelations(p);
    const set = new Set([activeId]);
    rels.parents.forEach((x) => set.add(x.id));
    rels.partners.forEach((x) => set.add(x.person.id));
    rels.siblings.forEach((x) => set.add(x.person.id));
    rels.children.forEach((x) => set.add(x.id));
    return set;
  }, [activeId, peopleById, getRelations]);

  const selectedPerson = selectedId ? peopleById[selectedId] : null;
  const selectedRelations = useMemo(
    () => getRelations(selectedPerson),
    [selectedPerson, getRelations]
  );

  // Filtered search results
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return familyData.filter((p) => !p.isPlaceholder);
    return familyData.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.maidenName && p.maidenName.toLowerCase().includes(q)) ||
        (p.birthName && p.birthName.toLowerCase().includes(q)) ||
        (p.formerName && p.formerName.toLowerCase().includes(q)) ||
        (p.lineageTag && p.lineageTag.toLowerCase().includes(q))
    );
  }, [familyData, searchQuery]);

  const formatPartnerStatus = (status) => {
    if (status === 'married') return 'Married / Partner';
    if (status === 'divorced') return 'Divorced';
    return 'Former';
  };

  return (
    <div className="h-screen w-screen overflow-hidden relative select-none flex flex-col bg-[#0C0D11] text-[#efeae4]">
      {/* ====================================================================
          STATIONARY 3-LAYER BACKGROUND (NEVER MOVES, NEVER CUTS OFF)
      ==================================================================== */}
      {/* Layer 1: Darker Warm Vintage Brown Era Gradient (cooler slate-umber top -> warm roasted brown bottom) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, #0C0D11 0%, #100F10 22%, #14110F 50%, #19130E 78%, #1F1610 100%)',
        }}
      />

      {/* Layer 2: Seamless 260x260 William Morris Engraved Botanical Damask Tile */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: wallpaperDataUri,
          backgroundRepeat: 'repeat',
          backgroundSize: '260px 260px',
          opacity: 0.095,
        }}
      />

      {/* Layer 3: Soft Dark Radial Vignette for Depth & Node Contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 35%, rgba(6, 5, 4, 0.62) 100%)',
        }}
      />

      {/* MINIMALIST DARK GLASS TOP HUD */}
      <header
        data-ui-control="true"
        className="absolute top-0 left-0 right-0 z-20 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2.5 pointer-events-none"
      >
        {/* Left: Back to Private Hub + Title */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              resetAllDragState();
              if (onBackToHub) {
                onBackToHub();
              } else {
                window.location.hash = '';
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs text-[#c8b5a2] hover:text-[#f5efe8] hover:border-[#e5cba5]/40 transition-all backdrop-blur-md cursor-pointer"
            style={{
              backgroundColor: 'rgba(18, 14, 12, 0.84)',
              borderColor: 'rgba(200, 169, 126, 0.2)',
            }}
          >
            <Icon.ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{onBackToHub ? 'Private Hub' : 'Portfolio'}</span>
          </button>

          <div
            className="px-3.5 py-1.5 rounded-xl border backdrop-blur-md flex items-baseline gap-2.5"
            style={{
              backgroundColor: 'rgba(18, 14, 12, 0.84)',
              borderColor: 'rgba(200, 169, 126, 0.2)',
            }}
          >
            <h1 className="text-sm sm:text-base font-serif tracking-wider text-[#f3ece4]">
              Family Tree
            </h1>
            <span className="hidden xl:inline text-[10px] uppercase tracking-[0.18em] text-[#b69468]">
              Santo · Biagini · Bodmer
            </span>
          </div>
        </div>

        {/* Right: Search + Navigation + Zoom + Security & Lock */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Quick Person Search Dropdown */}
          <div ref={searchWrapperRef} className="relative">
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-xl border backdrop-blur-md transition-colors"
              style={{
                backgroundColor: 'rgba(18, 14, 12, 0.86)',
                borderColor: searchFocused
                  ? 'rgba(229, 203, 165, 0.5)'
                  : 'rgba(200, 169, 126, 0.22)',
              }}
            >
              <Icon.Search className="w-3.5 h-3.5 text-[#b69468]" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search person..."
                className="w-28 sm:w-40 bg-transparent text-xs text-[#f3ece4] placeholder-[#8c7a69] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#8c7a69] hover:text-[#f3ece4] cursor-pointer"
                  aria-label="Clear search"
                >
                  <Icon.X className="w-3 h-3" />
                </button>
              )}
            </div>

            {searchFocused && (
              <div
                className="absolute right-0 mt-1.5 w-64 max-h-72 overflow-y-auto rounded-xl border shadow-2xl backdrop-blur-xl py-1 z-30"
                style={{
                  backgroundColor: 'rgba(22, 17, 14, 0.96)',
                  borderColor: 'rgba(200, 169, 126, 0.25)',
                }}
              >
                {searchResults.length === 0 ? (
                  <div className="px-3.5 py-2.5 text-xs text-[#8c7a69]">
                    No matching person found.
                  </div>
                ) : (
                  searchResults.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        setSearchFocused(false);
                        setSearchQuery('');
                        focusPerson(p.id, true);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#2a221d] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-[#f3ece4] truncate">{p.name}</div>
                        {p.isPlaceholder && p.lineageTag && (
                          <div className="text-[10px] text-[#9c8773] truncate">
                            {p.lineageTag}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-[#9c8773] shrink-0">
                        Gen {p.gen + 1}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Center on Joel & Fit All */}
          <div
            className="hidden md:flex items-center gap-1 p-1 rounded-xl border backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(18, 14, 12, 0.84)',
              borderColor: 'rgba(200, 169, 126, 0.22)',
            }}
          >
            <button
              type="button"
              onClick={() => focusPerson('joel', false)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[#e5cba5] hover:bg-[#2a221d] hover:text-[#f5efe8] transition-colors cursor-pointer"
              title="Center on Joel"
            >
              <Icon.Crosshair className="w-3.5 h-3.5" />
              <span>Center on Joel</span>
            </button>
            <button
              type="button"
              onClick={() => fitToView(false)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[#c8b5a2] hover:bg-[#2a221d] hover:text-[#f5efe8] transition-colors cursor-pointer"
              title="Fit All"
            >
              <Icon.Fit className="w-3.5 h-3.5" />
              <span>Fit All</span>
            </button>
          </div>

          {/* Zoom Controls (- / % / +) */}
          <div
            className="hidden sm:flex items-center gap-0.5 p-1 rounded-xl border backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(18, 14, 12, 0.84)',
              borderColor: 'rgba(200, 169, 126, 0.22)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                const rect = containerRef.current?.getBoundingClientRect();
                if (rect) zoomAt(0.84, rect.left + rect.width / 2, rect.top + rect.height / 2);
              }}
              className="p-1.5 rounded-lg text-[#c8b5a2] hover:bg-[#2a221d] hover:text-[#f5efe8] transition-colors cursor-pointer"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <Icon.Minus className="w-3.5 h-3.5" />
            </button>
            <span
              ref={zoomLabelRef}
              className="text-[11px] text-[#b5a392] tabular-nums w-10 text-center"
            >
              48%
            </span>
            <button
              type="button"
              onClick={() => {
                const rect = containerRef.current?.getBoundingClientRect();
                if (rect) zoomAt(1.18, rect.left + rect.width / 2, rect.top + rect.height / 2);
              }}
              className="p-1.5 rounded-lg text-[#c8b5a2] hover:bg-[#2a221d] hover:text-[#f5efe8] transition-colors cursor-pointer"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <Icon.Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Security / Encrypt */}
          {onOpenPrivacy && (
            <button
              type="button"
              onClick={() => {
                resetAllDragState();
                onOpenPrivacy();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium text-[#e5cba5] hover:text-[#f5efe8] hover:border-[#e5cba5]/45 transition-all backdrop-blur-md cursor-pointer"
              style={{
                backgroundColor: 'rgba(24, 19, 15, 0.88)',
                borderColor: 'rgba(200, 169, 126, 0.24)',
              }}
            >
              <Icon.Shield className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Encrypt</span>
            </button>
          )}

          {onLock && (
            <button
              type="button"
              onClick={() => {
                resetAllDragState();
                onLock();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium text-[#c8b5a2] hover:text-[#f5efe8] hover:border-[#e5cba5]/45 transition-all backdrop-blur-md cursor-pointer"
              style={{
                backgroundColor: 'rgba(18, 14, 12, 0.86)',
                borderColor: 'rgba(200, 169, 126, 0.2)',
              }}
              title="Lock Private Section"
            >
              <Icon.Lock className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Lock</span>
            </button>
          )}
        </div>
      </header>

      {/* TRANSPARENT INTERACTIVE VECTOR CANVAS (SITS ABOVE STATIONARY WALLPAPER) */}
      <div
        ref={containerRef}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={() => {
          if (!dragRef.current.moved && selectedId) setSelectedId(null);
        }}
        style={{ touchAction: 'none', userSelect: 'none' }}
        className={`relative z-10 flex-1 w-full h-full select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <svg
          className="w-full h-full block"
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          role="img"
          aria-label="Interactive 5-Generation Family Tree"
        >
          <defs>
            {/* Smoked-Bronze / Espresso Node Radial Fill */}
            <radialGradient id="tree-node-fill" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#2F241C" stopOpacity="0.99" />
              <stop offset="56%" stopColor="#1B1511" stopOpacity="0.99" />
              <stop offset="100%" stopColor="#110D0A" stopOpacity="1" />
            </radialGradient>

            {/* Softer Translucent Antique Placeholder Node Radial Fill */}
            <radialGradient id="tree-placeholder-fill" cx="36%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#211A15" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#110D0B" stopOpacity="0.94" />
            </radialGradient>

            {/* Delicate Top-Left Specular Crescent Reflection */}
            <linearGradient id="tree-specular" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5E6CF" stopOpacity="0.56" />
              <stop offset="55%" stopColor="#C8A97E" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#C8A97E" stopOpacity="0" />
            </linearGradient>

            {/* Subtle Resting Monogram Ambient Glow */}
            <filter id="tree-glow-rest" x="-45%" y="-45%" width="190%" height="190%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#040302" floodOpacity="0.86" result="shadow" />
              <feGaussianBlur in="SourceAlpha" stdDeviation="4.5" result="blur" />
              <feFlood floodColor="#C8A97E" floodOpacity="0.28" result="color" />
              <feComposite in="color" in2="blur" operator="in" result="glow" />
              <feMerge>
                <feMergeNode in="shadow" />
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Brighter Champagne Gold Glow on Hover / Select */}
            <filter id="tree-glow-active" x="-55%" y="-55%" width="210%" height="210%">
              <feDropShadow dx="0" dy="5" stdDeviation="7" floodColor="#030201" floodOpacity="0.9" result="shadow" />
              <feGaussianBlur in="SourceAlpha" stdDeviation="8.5" result="blur" />
              <feFlood floodColor="#E5CBA5" floodOpacity="0.56" result="color" />
              <feComposite in="color" in2="blur" operator="in" result="glow" />
              <feMerge>
                <feMergeNode in="shadow" />
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Pan / Zoom World Group (mutated directly at 60–120fps via worldGroupRef) */}
          <g ref={worldGroupRef} transform="translate(0, 0) scale(0.48)">
            {/* Subtle Left Generation Guide Bands & Antique Serif Labels */}
            {GENERATION_BANDS.map((band) => (
              <g key={band.gen}>
                <text
                  x={42}
                  y={band.y - 76}
                  fill="#b89b7a"
                  opacity={0.55}
                  fontSize="13.5"
                  fontStyle="italic"
                  fontFamily="Georgia, Cambria, 'Times New Roman', serif"
                  letterSpacing="0.05em"
                >
                  {band.label}
                </text>
                {band.dividerY && (
                  <line
                    x1={42}
                    y1={band.dividerY}
                    x2={CANVAS_W - 42}
                    y2={band.dividerY}
                    stroke="#c8a97e"
                    strokeOpacity={0.09}
                    strokeWidth={1}
                    strokeDasharray="3 9"
                  />
                )}
              </g>
            ))}

            {/* ORTHOGONAL CONNECTORS (RENDERED BEHIND NODES, ZERO CROSSINGS) */}
            {UNIONS.map((u) => {
              const pA = peopleById[u.a];
              const pB = peopleById[u.b];
              if (!pA || !pB) return null;

              const midX = (pA.x + pB.x) / 2;
              const unionY = pA.y;
              const leftX = Math.min(pA.x, pB.x) + NODE_R;
              const rightX = Math.max(pA.x, pB.x) - NODE_R;

              const isPartnerLit =
                activeId &&
                ((activeId === u.a && directConnectedIds.has(u.b)) ||
                  (activeId === u.b && directConnectedIds.has(u.a)) ||
                  u.children.includes(activeId));

              const isMarried = u.status === 'married';
              const isDivorced = u.status === 'divorced';

              const lineStroke = isPartnerLit ? '#e5cba5' : '#b69468';
              const baseOpacity = isMarried ? 0.74 : 0.54;
              const lineOpacity = activeId
                ? isPartnerLit
                  ? 0.96
                  : 0.16
                : baseOpacity;

              return (
                <g key={u.id} style={{ transition: 'opacity 180ms ease' }}>
                  {/* Dark backing casing so golden partner bar stands out crisply */}
                  <line
                    x1={leftX}
                    y1={unionY}
                    x2={rightX}
                    y2={unionY}
                    stroke="#0A0806"
                    strokeOpacity={activeId ? (isPartnerLit ? 0.85 : 0.25) : 0.78}
                    strokeWidth={isPartnerLit ? 5.2 : 4.2}
                    strokeLinecap="round"
                  />
                  {/* Horizontal partner bar */}
                  <line
                    x1={leftX}
                    y1={unionY}
                    x2={rightX}
                    y2={unionY}
                    stroke={lineStroke}
                    strokeOpacity={lineOpacity}
                    strokeWidth={isPartnerLit ? 2 : 1.45}
                    strokeDasharray={isMarried ? undefined : '5 5'}
                  />

                  {/* Midpoint marker: dot for married/partner, subtle // for divorced */}
                  {isMarried && (
                    <circle
                      cx={midX}
                      cy={unionY}
                      r={isPartnerLit ? 3.6 : 2.8}
                      fill={isPartnerLit ? '#f5e6cf' : '#c8a97e'}
                      opacity={lineOpacity}
                    />
                  )}
                  {isDivorced && (
                    <g
                      stroke={lineStroke}
                      strokeOpacity={Math.min(1, lineOpacity + 0.15)}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    >
                      <line x1={midX - 5} y1={unionY + 5} x2={midX - 1} y2={unionY - 5} />
                      <line x1={midX + 1} y1={unionY + 5} x2={midX + 5} y2={unionY - 5} />
                    </g>
                  )}

                  {/* Orthogonal Parent-to-Child branches */}
                  {u.children.length > 0 && u.busY && (() => {
                    const kids = u.children
                      .map((cid) => peopleById[cid])
                      .filter(Boolean);
                    if (kids.length === 0) return null;

                    const xs = [midX, ...kids.map((k) => k.x)];
                    const minX = Math.min(...xs);
                    const maxX = Math.max(...xs);

                    const anyChildLit =
                      activeId &&
                      (activeId === u.a ||
                        activeId === u.b ||
                        kids.some((k) => k.id === activeId));

                    const branchStroke = anyChildLit ? '#e5cba5' : '#b69468';
                    const branchOpacity = activeId
                      ? anyChildLit
                        ? 0.94
                        : 0.14
                      : 0.6;

                    return (
                      <g>
                        {/* Dark backing casing under parent-to-child orthogonal branches */}
                        <g
                          stroke="#0A0806"
                          strokeOpacity={activeId ? (anyChildLit ? 0.82 : 0.2) : 0.72}
                          strokeWidth={anyChildLit ? 4.8 : 3.8}
                          strokeLinecap="round"
                        >
                          <line x1={midX} y1={unionY} x2={midX} y2={u.busY} />
                          {minX !== maxX && (
                            <line x1={minX} y1={u.busY} x2={maxX} y2={u.busY} />
                          )}
                          {kids.map((kid) => (
                            <line
                              key={`bg-${kid.id}`}
                              x1={kid.x}
                              y1={u.busY}
                              x2={kid.x}
                              y2={kid.y - NODE_R}
                            />
                          ))}
                        </g>

                        {/* Vertical drop from union midpoint to generation bus */}
                        <line
                          x1={midX}
                          y1={unionY}
                          x2={midX}
                          y2={u.busY}
                          stroke={branchStroke}
                          strokeOpacity={branchOpacity}
                          strokeWidth={anyChildLit ? 2 : 1.4}
                        />

                        {/* Horizontal sibling bus */}
                        {minX !== maxX && (
                          <line
                            x1={minX}
                            y1={u.busY}
                            x2={maxX}
                            y2={u.busY}
                            stroke={branchStroke}
                            strokeOpacity={branchOpacity}
                            strokeWidth={anyChildLit ? 2 : 1.4}
                          />
                        )}

                        {/* Vertical drops into each child's top edge */}
                        {kids.map((kid) => {
                          const kidLit =
                            activeId &&
                            (activeId === kid.id ||
                              activeId === u.a ||
                              activeId === u.b);
                          return (
                            <line
                              key={kid.id}
                              x1={kid.x}
                              y1={u.busY}
                              x2={kid.x}
                              y2={kid.y - NODE_R}
                              stroke={kidLit ? '#e5cba5' : '#b69468'}
                              strokeOpacity={
                                activeId ? (kidLit ? 0.96 : 0.14) : 0.6
                              }
                              strokeWidth={kidLit ? 2 : 1.4}
                            />
                          );
                        })}
                      </g>
                    );
                  })()}
                </g>
              );
            })}

            {/* STRICTLY NAME-ONLY CIRCULAR MONOGRAM-GLOW NODES */}
            {familyData.map((person) => {
              const isSelected = selectedId === person.id;
              const isHovered = hoveredId === person.id;
              const isLit = isSelected || isHovered;
              const isConnected = !activeId || directConnectedIds.has(person.id);

              const baseOpacity = person.isPlaceholder ? 0.78 : 1;
              const finalOpacity = isConnected ? baseOpacity : 0.28;

              const strokeColor = isSelected
                ? '#f3dfc1'
                : isHovered
                ? '#e5cba5'
                : person.isSelf
                ? 'rgba(236, 206, 162, 0.86)'
                : person.isPlaceholder
                ? 'rgba(200, 169, 126, 0.34)'
                : 'rgba(200, 169, 126, 0.58)';

              return (
                <g
                  key={person.id}
                  transform={`translate(${person.x}, ${person.y})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!dragRef.current.moved) {
                      resetAllDragState();
                      setSelectedId(person.id);
                    }
                  }}
                  onMouseEnter={() => setHoveredId(person.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  style={{
                    cursor: 'pointer',
                    opacity: finalOpacity,
                    transition: 'opacity 180ms ease',
                  }}
                >
                  <g
                    style={{
                      transform: isLit ? 'scale(1.06)' : 'scale(1)',
                      transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {/* Dark Backing Halo */}
                    <circle
                      cx={0}
                      cy={0}
                      r={NODE_R + 5}
                      fill="rgba(10, 8, 6, 0.85)"
                      pointerEvents="none"
                    />

                    {/* Main Circular Node */}
                    <circle
                      cx={0}
                      cy={0}
                      r={NODE_R}
                      fill={
                        person.isPlaceholder
                          ? 'url(#tree-placeholder-fill)'
                          : 'url(#tree-node-fill)'
                      }
                      stroke={strokeColor}
                      strokeWidth={
                        isSelected
                          ? 2.1
                          : isHovered
                          ? 1.7
                          : person.isSelf
                          ? 1.65
                          : 1.2
                      }
                      strokeDasharray={person.isPlaceholder ? '4 4' : undefined}
                      filter={
                        isLit
                          ? 'url(#tree-glow-active)'
                          : person.isPlaceholder
                          ? undefined
                          : 'url(#tree-glow-rest)'
                      }
                    />

                    {/* Subtle Inner Metallic Rim */}
                    <circle
                      cx={0}
                      cy={0}
                      r={NODE_R - 4}
                      fill="none"
                      stroke="#c8a97e"
                      strokeOpacity={isLit ? 0.28 : person.isSelf ? 0.22 : 0.11}
                      strokeWidth={0.8}
                      pointerEvents="none"
                    />

                    {/* Delicate Top-Left Specular Crescent Reflection */}
                    <path
                      d={`M ${-NODE_R * 0.72} ${-NODE_R * 0.18} A ${NODE_R - 4} ${NODE_R - 4} 0 0 1 ${NODE_R * 0.28} ${-NODE_R * 0.86}`}
                      fill="none"
                      stroke="url(#tree-specular)"
                      strokeWidth={1.7}
                      strokeLinecap="round"
                      pointerEvents="none"
                    />

                    {/* STRICTLY NAME ONLY — 1 or 2 centered lines, zero extra info */}
                    {person.nodeLines.length === 1 ? (
                      <text
                        x={0}
                        y={5}
                        textAnchor="middle"
                        fill={person.isPlaceholder ? '#b9a794' : '#f4ede5'}
                        fontSize="13.5"
                        fontWeight="500"
                        fontStyle={person.isPlaceholder ? 'italic' : 'normal'}
                        fontFamily="Georgia, Cambria, 'Times New Roman', serif"
                        letterSpacing="0.02em"
                      >
                        {person.nodeLines[0]}
                      </text>
                    ) : (
                      <>
                        <text
                          x={0}
                          y={-4}
                          textAnchor="middle"
                          fill={person.isPlaceholder ? '#b9a794' : '#f4ede5'}
                          fontSize={
                            person.isPlaceholder
                              ? '10.2'
                              : person.nodeLines[1].length > 10
                              ? '11.6'
                              : '12.8'
                          }
                          fontWeight="500"
                          fontStyle={person.isPlaceholder ? 'italic' : 'normal'}
                          fontFamily="Georgia, Cambria, 'Times New Roman', serif"
                          letterSpacing="0.02em"
                        >
                          {person.nodeLines[0]}
                        </text>
                        <text
                          x={0}
                          y={13}
                          textAnchor="middle"
                          fill={person.isPlaceholder ? '#b9a794' : '#f4ede5'}
                          fontSize={
                            person.isPlaceholder
                              ? '10.2'
                              : person.nodeLines[1].length > 10
                              ? '11.0'
                              : '12.8'
                          }
                          fontWeight="500"
                          fontStyle={person.isPlaceholder ? 'italic' : 'normal'}
                          fontFamily="Georgia, Cambria, 'Times New Roman', serif"
                          letterSpacing="0.02em"
                        >
                          {person.nodeLines[1]}
                        </text>
                      </>
                    )}
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* UNOBTRUSIVE BOTTOM-LEFT LEGEND */}
      <div
        data-ui-control="true"
        className="absolute bottom-5 left-5 z-20 hidden sm:flex items-center gap-4 px-3.5 py-2 rounded-xl border backdrop-blur-md text-[11px] text-[#a89684]"
        style={{
          backgroundColor: 'rgba(18, 14, 12, 0.84)',
          borderColor: 'rgba(200, 169, 126, 0.18)',
        }}
      >
        <div className="flex items-center gap-2">
          <span className="inline-block w-5 h-[1.5px] bg-[#b69468]" />
          <span>Married / Partner</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block w-5 border-t border-dashed border-[#b69468]" />
          <span>Divorced / Former</span>
        </div>
      </div>

      {/* MOBILE BOTTOM-RIGHT QUICK CONTROLS */}
      <div
        data-ui-control="true"
        className="absolute bottom-5 right-5 z-20 flex md:hidden items-center gap-1 p-1.5 rounded-xl border backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(18, 14, 12, 0.86)',
          borderColor: 'rgba(200, 169, 126, 0.22)',
        }}
      >
        <button
          type="button"
          onClick={() => fitToView(false)}
          className="p-2 rounded-lg text-[#c8b5a2] hover:bg-[#2a221d] hover:text-[#f5efe8] transition-colors cursor-pointer"
          title="Fit All"
          aria-label="Fit All"
        >
          <Icon.Fit className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => focusPerson('joel', false)}
          className="p-2 rounded-lg text-[#e5cba5] hover:bg-[#2a221d] hover:text-[#f5efe8] transition-colors cursor-pointer"
          title="Center on Joel"
          aria-label="Center on Joel"
        >
          <Icon.Crosshair className="w-4 h-4" />
        </button>
      </div>

      {/* ====================================================================
          IDENTICAL CHRONOLOGICAL BIO DRAWER
      ==================================================================== */}
      {selectedPerson && (
        <aside
          data-ui-control="true"
          className="fixed inset-x-0 bottom-0 sm:inset-y-0 sm:left-auto sm:right-0 z-30 w-full sm:w-[410px] max-h-[85vh] sm:max-h-none flex flex-col border-t sm:border-t-0 sm:border-l rounded-t-2xl sm:rounded-none shadow-2xl backdrop-blur-2xl"
          style={{
            background:
              'linear-gradient(180deg, rgba(30, 23, 19, 0.96) 0%, rgba(16, 13, 11, 0.98) 100%)',
            borderColor: 'rgba(200, 169, 126, 0.24)',
          }}
        >
          {/* Header */}
          <div className="p-6 pb-5 border-b border-[#c8a97e]/15 relative">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="absolute top-5 right-5 p-2 rounded-lg text-[#a89684] hover:text-[#f5efe8] hover:bg-[#2a221d] transition-colors cursor-pointer"
              aria-label="Close biography"
            >
              <Icon.X className="w-4 h-4" />
            </button>

            <div className="flex flex-wrap items-center gap-2 mb-1.5 pr-8">
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#c8a97e]">
                {GEN_LABELS[selectedPerson.gen]}
              </span>
              {selectedPerson.lineageTag && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#282019] border border-[#c8a97e]/20 text-[#c8b5a2]">
                  {selectedPerson.lineageTag}
                </span>
              )}
              {selectedPerson.deceased && (
                <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-[#2a221d] border border-[#c8a97e]/25 text-[#c8b5a2]">
                  Deceased
                </span>
              )}
            </div>

            <h2 className="text-2xl font-serif text-[#f5efe8] tracking-wide pr-8">
              {selectedPerson.name}
            </h2>

            {(selectedPerson.maidenName ||
              selectedPerson.birthName ||
              selectedPerson.formerName) && (
              <p className="text-xs text-[#b5a392] mt-1.5 leading-relaxed">
                {selectedPerson.maidenName && `Maiden name: ${selectedPerson.maidenName}`}
                {selectedPerson.birthName && `Birth name: ${selectedPerson.birthName}`}
                {selectedPerson.formerName && `Former name: ${selectedPerson.formerName}`}
              </p>
            )}

            {selectedPerson.notes && (
              <p className="text-xs text-[#a89684] italic mt-1.5 leading-relaxed">
                {selectedPerson.notes}
              </p>
            )}

            <div className="flex items-center gap-2 mt-3.5 text-xs text-[#c8b5a2]">
              <Icon.Calendar className="w-3.5 h-3.5 text-[#c8a97e]" />
              <span>
                Born:{' '}
                <strong className="font-medium text-[#f5efe8]">
                  {selectedPerson.birthDate || 'Unknown'}
                  {selectedPerson.birthPlace ? ` · ${selectedPerson.birthPlace}` : ''}
                  {selectedPerson.deceased ? ' (Deceased)' : ''}
                </strong>
              </span>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Family Connections */}
            <section>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#a89684] mb-3">
                <Icon.Users className="w-3.5 h-3.5 text-[#c8a97e]" />
                <span>Family Connections</span>
              </div>

              <div className="space-y-3">
                {selectedRelations.parents.length > 0 && (
                  <div>
                    <div className="text-[11px] text-[#8e7a67] mb-1.5">Parents</div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRelations.parents.map((p) => (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => focusPerson(p.id, true)}
                          className="px-2.5 py-1 rounded-lg text-xs bg-[#231C17] hover:bg-[#312720] text-[#f3ece4] border border-[#c8a97e]/20 transition-colors cursor-pointer"
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRelations.partners.length > 0 && (
                  <div>
                    <div className="text-[11px] text-[#8e7a67] mb-1.5">
                      Partners / Spouses
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRelations.partners.map(({ person: p, status }) => (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => focusPerson(p.id, true)}
                          className="px-2.5 py-1 rounded-lg text-xs bg-[#231C17] hover:bg-[#312720] text-[#f3ece4] border border-[#c8a97e]/20 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <span>{p.name}</span>
                          <span className="text-[10px] text-[#9e8873]">
                            ({formatPartnerStatus(status)})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRelations.siblings.length > 0 && (
                  <div>
                    <div className="text-[11px] text-[#8e7a67] mb-1.5">
                      Siblings / Half-Siblings
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRelations.siblings.map(({ person: p, type }) => (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => focusPerson(p.id, true)}
                          className="px-2.5 py-1 rounded-lg text-xs bg-[#231C17] hover:bg-[#312720] text-[#f3ece4] border border-[#c8a97e]/20 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <span>{p.name}</span>
                          <span className="text-[10px] text-[#9e8873]">({type})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRelations.children.length > 0 && (
                  <div>
                    <div className="text-[11px] text-[#8e7a67] mb-1.5">Children</div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRelations.children.map((p) => (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => focusPerson(p.id, true)}
                          className="px-2.5 py-1 rounded-lg text-xs bg-[#231C17] hover:bg-[#312720] text-[#f3ece4] border border-[#c8a97e]/20 transition-colors cursor-pointer"
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Geographic History (Chronological) */}
            <section>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#a89684] mb-3">
                <Icon.MapPin className="w-3.5 h-3.5 text-[#c8a97e]" />
                <span>Geographic History</span>
              </div>

              {selectedPerson.geoHistory && selectedPerson.geoHistory.length > 0 ? (
                <div className="relative pl-4 border-l border-[#c8a97e]/25 space-y-4">
                  {selectedPerson.geoHistory.map((item, idx) => (
                    <div key={idx} className="relative">
                      <span className="w-2 h-2 rounded-full bg-[#e5cba5] absolute -left-[20.5px] top-1.5 ring-4 ring-[#1B1613]" />
                      <div className="text-[11px] font-medium tracking-wide text-[#c8a97e]">
                        {item.period}
                      </div>
                      <div className="text-sm text-[#f3ece4] font-medium mt-0.5">
                        {item.location}
                      </div>
                      {item.note && (
                        <div className="text-xs text-[#b5a392] mt-0.5 leading-relaxed">
                          {item.note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#7f6e5f] italic">To be added</p>
              )}
            </section>

            {/* Personal & Career History (Chronological) */}
            <section>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#a89684] mb-3">
                <Icon.Briefcase className="w-3.5 h-3.5 text-[#c8a97e]" />
                <span>Personal &amp; Career History</span>
              </div>

              {selectedPerson.personalHistory && selectedPerson.personalHistory.length > 0 ? (
                <div className="relative pl-4 border-l border-[#c8a97e]/25 space-y-4">
                  {selectedPerson.personalHistory.map((item, idx) => (
                    <div key={idx} className="relative">
                      <span className="w-2 h-2 rounded-full bg-[#e5cba5] absolute -left-[20.5px] top-1.5 ring-4 ring-[#1B1613]" />
                      <div className="text-[11px] font-medium tracking-wide text-[#c8a97e]">
                        {item.period}
                      </div>
                      <div className="text-sm text-[#f3ece4] font-medium mt-0.5">
                        {item.title}
                      </div>
                      {item.detail && (
                        <div className="text-xs text-[#b5a392] mt-0.5 leading-relaxed">
                          {item.detail}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#7f6e5f] italic">To be added</p>
              )}
            </section>

            {selectedPerson.isPlaceholder && (
              <div className="pt-4 border-t border-[#c8a97e]/15 text-[11px] text-[#8e7a67] italic">
                Placeholder profile — ready to be filled in as family research progresses.
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}

// ============================================================================
// 7. SPOTIFY LAB MODULE (DURATION-WEIGHTED ANALYTICS + PLAYLIST STAGING)
// ============================================================================
const DEMO_SPOTIFY_STREAMS = [
  // Prog Rock & Prog Metal (long tracks: 8–20 min -> high hours, fewer play counts)
  { artist: 'Tool', track: 'Lateralus', genre: 'Prog Metal', ms: 564000, plays: 52, hour: 22 },
  { artist: 'Porcupine Tree', track: 'Anesthetize', genre: 'Prog Rock', ms: 1062000, plays: 31, hour: 21 },
  { artist: 'Opeth', track: 'Ghost of Perdition', genre: 'Prog Metal', ms: 629000, plays: 44, hour: 23 },
  { artist: 'Pink Floyd', track: 'Echoes', genre: 'Prog Rock', ms: 1412000, plays: 22, hour: 20 },
  { artist: 'Dream Theater', track: 'Octavarium', genre: 'Prog Metal', ms: 1440000, plays: 19, hour: 19 },
  { artist: 'Steven Wilson', track: 'The Raven That Refused to Sing', genre: 'Prog Rock', ms: 477000, plays: 38, hour: 22 },
  { artist: 'Haken', track: 'Crystallised', genre: 'Prog Metal', ms: 1163000, plays: 21, hour: 21 },
  // Hip-Hop / Pop / Indie (short tracks: 2–3.5 min -> high play counts, lower hours)
  { artist: 'Kendrick Lamar', track: 'HUMBLE.', genre: 'Hip-Hop', ms: 177000, plays: 94, hour: 14 },
  { artist: 'Travis Scott', track: 'SICKO MODE', genre: 'Hip-Hop', ms: 312000, plays: 62, hour: 17 },
  { artist: 'Tame Impala', track: 'The Less I Know The Better', genre: 'Indie', ms: 216000, plays: 88, hour: 16 },
  { artist: 'Arctic Monkeys', track: 'Do I Wanna Know?', genre: 'Indie', ms: 272000, plays: 74, hour: 15 },
  { artist: 'The Weeknd', track: 'Blinding Lights', genre: 'Pop', ms: 200000, plays: 98, hour: 13 },
  { artist: 'Daft Punk', track: 'Instant Crush', genre: 'Electronic', ms: 337000, plays: 56, hour: 18 },
];

function SpotifyLab({ onBackToHub, onLock }) {
  const [streams, setStreams] = useState(DEMO_SPOTIFY_STREAMS);
  const [hourlyMs, setHourlyMs] = useState(null);
  const [yearlyStats, setYearlyStats] = useState([]);
  const [historyMeta, setHistoryMeta] = useState(null);
  const [isDemo, setIsDemo] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' | 'staging' | 'oauth'
  const [clientId, setClientId] = useState('');
  const [minMinutes, setMinMinutes] = useState(6);
  const [searchQuery, setSearchQuery] = useState('');
  const [stagedTracks, setStagedTracks] = useState([]);
  const dragDepthRef = useRef(0);

  // Restore locally cached Spotify history from IndexedDB on mount (100% browser-local)
  useEffect(() => {
    let active = true;
    loadCachedSpotifyHistory().then((cached) => {
      if (!active || !cached?.tracks?.length) return;
      setStreams(cached.tracks);
      setHourlyMs(Array.isArray(cached.hourlyMs) ? cached.hourlyMs : null);
      setYearlyStats(Array.isArray(cached.yearly) ? cached.yearly : []);
      setHistoryMeta(cached.meta || null);
      setIsDemo(false);
      if (cached.meta) {
        setUploadStatus(
          `Restored cached history: ${cached.meta.totalEvents.toLocaleString()} streams (${cached.meta.totalHours.toLocaleString()}h, ${cached.meta.yearRange}) from local IndexedDB.`
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Process dropped or picked Spotify `.zip` archive or `.json` files 100% locally in browser
  const ingestFiles = useCallback(async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setIsParsing(true);
    setUploadStatus('Reading Spotify archive locally in your browser...');
    try {
      const parsed = await parseSpotifyHistoryFiles(files, (msg) => setUploadStatus(msg));
      setStreams(parsed.tracks);
      setHourlyMs(parsed.hourlyMs);
      setYearlyStats(parsed.yearly);
      setHistoryMeta(parsed.meta);
      setIsDemo(false);
      await saveCachedSpotifyHistory(parsed);
      setUploadStatus(
        `Loaded ${parsed.meta.totalEvents.toLocaleString()} streams (${parsed.meta.totalHours.toLocaleString()}h across ${parsed.meta.uniqueTracks.toLocaleString()} unique tracks, ${parsed.meta.yearRange}) from ${parsed.meta.filesParsed} JSON file(s). Saved privately in IndexedDB.`
      );
    } catch (err) {
      setUploadStatus(
        err?.message ||
          'Could not read file. Drop your Spotify Extended Streaming History .zip directly or select its .json files.'
      );
    } finally {
      setIsParsing(false);
    }
  }, []);

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    await ingestFiles(files);
    e.target.value = '';
  };

  const handleClearSaved = async () => {
    await clearCachedSpotifyHistory();
    setStreams(DEMO_SPOTIFY_STREAMS);
    setHourlyMs(null);
    setYearlyStats([]);
    setHistoryMeta(null);
    setIsDemo(true);
    setUploadStatus('Cleared local IndexedDB cache and returned to Demo Dataset.');
  };

  // Whole-page drag & drop handlers (prevents browser from re-downloading dropped .zip!)
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  };
  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      await ingestFiles(e.dataTransfer.files);
    }
  };

  // Compute Time-Weighted Hours vs. Play-Count Rank Delta per Artist (Top 20!)
  const artistStats = useMemo(() => {
    const map = new Map();
    streams.forEach((s) => {
      const totalMs = s.totalMs || s.ms * s.plays;
      if (!map.has(s.artist)) {
        map.set(s.artist, { artist: s.artist, genre: s.genre, totalMs: 0, plays: 0, avgTrackMs: s.ms });
      }
      const entry = map.get(s.artist);
      entry.totalMs += totalMs;
      entry.plays += s.plays;
      entry.avgTrackMs = Math.round(entry.totalMs / entry.plays);
      entry.genre = entry.avgTrackMs >= 360000 ? 'Long-Form / Epic' : entry.genre;
    });

    const list = Array.from(map.values());
    const byPlays = [...list].sort((a, b) => b.plays - a.plays);
    const byHours = [...list].sort((a, b) => b.totalMs - a.totalMs);

    return byHours.slice(0, 20).map((item, idx) => {
      const playRank = byPlays.findIndex((x) => x.artist === item.artist) + 1;
      const hourRank = idx + 1;
      return {
        ...item,
        hours: +(item.totalMs / 3600000).toFixed(1),
        hourRank,
        playRank,
        rankDelta: playRank - hourRank, // positive = undervalued by Spotify's play-count ranking!
      };
    });
  }, [streams]);

  // Epic Index: track length distribution buckets
  const epicBuckets = useMemo(() => {
    const buckets = [
      { label: '< 3m', count: 0, hours: 0 },
      { label: '3–5m', count: 0, hours: 0 },
      { label: '5–8m', count: 0, hours: 0 },
      { label: '8–12m', count: 0, hours: 0 },
      { label: '12m+', count: 0, hours: 0 },
    ];
    streams.forEach((s) => {
      const mins = s.ms / 60000;
      const hrs = (s.totalMs || s.ms * s.plays) / 3600000;
      const idx = mins < 3 ? 0 : mins < 5 ? 1 : mins < 8 ? 2 : mins < 12 ? 3 : 4;
      buckets[idx].count += s.plays;
      buckets[idx].hours += hrs;
    });
    const maxHours = Math.max(0.1, ...buckets.map((b) => b.hours));
    return buckets.map((b) => ({
      ...b,
      hours: +b.hours.toFixed(1),
      pct: Math.round((b.hours / maxHours) * 100),
    }));
  }, [streams]);

  // 24h Listening Clock distribution (exact per-stream timestamps when loaded from history!)
  const hourlyClock = useMemo(() => {
    const hrs = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      hours: hourlyMs ? hourlyMs[h] / 3600000 : 0,
    }));
    if (!hourlyMs) {
      streams.forEach((s) => {
        const h = Math.max(0, Math.min(23, s.hour ?? 18));
        hrs[h].hours += (s.totalMs || s.ms * s.plays) / 3600000;
      });
    }
    const maxH = Math.max(0.1, ...hrs.map((x) => x.hours));
    return hrs.map((x) => ({ ...x, pct: Math.round((x.hours / maxH) * 100) }));
  }, [streams, hourlyMs]);

  // Filtered tracks for Playlist Staging Lab (searchable + top 120 slice for snappy rendering)
  const stagingCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return streams
      .filter((s) => {
        if (s.ms / 60000 < minMinutes) return false;
        if (!q) return true;
        return (
          s.track.toLowerCase().includes(q) ||
          s.artist.toLowerCase().includes(q) ||
          (s.album || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.totalMs || b.ms * b.plays) - (a.totalMs || a.ms * a.plays))
      .slice(0, 120);
  }, [streams, minMinutes, searchQuery]);

  const toggleStageTrack = (trackObj) => {
    const key = `${trackObj.artist} - ${trackObj.track}`;
    setStagedTracks((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <div
      className="relative min-h-screen w-screen bg-[#0E1218] text-slate-100 flex flex-col"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Full-Screen Drag & Drop Overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6 pointer-events-none">
          <div className="max-w-md w-full rounded-3xl border-2 border-dashed border-[#5EEAD4] bg-[#5EEAD4]/10 p-10 text-center space-y-2 shadow-2xl">
            <Icon.Upload className="w-10 h-10 text-[#5EEAD4] mx-auto" />
            <div className="text-lg font-semibold text-slate-100">
              Drop your Spotify .zip or JSON files
            </div>
            <p className="text-xs text-slate-300">
              Unzipped 100% locally in your browser — nothing is ever uploaded.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-800 bg-slate-900/70 text-xs text-slate-300 hover:text-slate-100 hover:border-[#5EEAD4]/40 transition-colors cursor-pointer"
          >
            <Icon.ArrowLeft className="w-3.5 h-3.5" />
            <span>Private Hub</span>
          </button>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-100 flex items-center gap-2">
              <Icon.Music className="w-4 h-4 text-[#5EEAD4]" />
              <span>Spotify Lab</span>
            </h1>
            <p className="text-[11px] text-slate-400">
              {isDemo
                ? 'Demo Dataset — Drag & drop your Spotify .zip anywhere on this page'
                : `Extended Streaming History Loaded (${historyMeta?.yearRange || 'Custom'} · 100% Local)`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#5EEAD4]/35 bg-[#5EEAD4]/15 text-xs font-medium text-[#5EEAD4] hover:bg-[#5EEAD4]/25 transition-colors cursor-pointer">
            <Icon.Upload className="w-3.5 h-3.5" />
            <span>{isParsing ? 'Parsing...' : 'Upload .zip / JSON'}</span>
            <input
              type="file"
              accept=".zip,.json,application/zip,application/x-zip-compressed,application/json"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          {!isDemo && (
            <button
              type="button"
              onClick={handleClearSaved}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-800 bg-slate-900/80 text-xs text-slate-400 hover:text-rose-300 hover:border-rose-400/40 cursor-pointer"
            >
              <span>Clear Cache</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLock}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-800 bg-slate-900/80 text-xs text-slate-300 hover:text-slate-100 cursor-pointer"
          >
            <Icon.Lock className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-6 space-y-6">
        {uploadStatus && (
          <div className="px-4 py-2.5 rounded-xl bg-teal-500/10 border border-teal-400/25 text-xs text-teal-200">
            {uploadStatus}
          </div>
        )}

        {/* Summary KPI Strip when real history is loaded */}
        {historyMeta && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3">
              <div className="text-[11px] text-slate-400">Total Listening</div>
              <div className="text-lg font-semibold font-mono text-[#5EEAD4]">
                {historyMeta.totalHours.toLocaleString()}h
              </div>
              <div className="text-[10px] text-slate-500">{historyMeta.yearRange}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3">
              <div className="text-[11px] text-slate-400">Completed Streams</div>
              <div className="text-lg font-semibold font-mono text-slate-100">
                {historyMeta.totalEvents.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500">
                {historyMeta.totalSkips.toLocaleString()} skips filtered
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3">
              <div className="text-[11px] text-slate-400">Unique Artists</div>
              <div className="text-lg font-semibold font-mono text-slate-100">
                {historyMeta.uniqueArtists.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500">Across all years</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3">
              <div className="text-[11px] text-slate-400">Unique Tracks</div>
              <div className="text-lg font-semibold font-mono text-slate-100">
                {historyMeta.uniqueTracks.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500">
                {historyMeta.filesParsed} JSON file(s)
              </div>
            </div>
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800/80 pb-3">
          {[
            { id: 'analytics', label: 'Time-Weighted Analytics' },
            { id: 'staging', label: 'Playlist Staging Lab' },
            { id: 'oauth', label: 'Live PKCE OAuth Setup' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#5EEAD4]/15 text-[#5EEAD4] border border-[#5EEAD4]/30'
                  : 'bg-slate-900/60 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Time-Weighted Hours vs. Play-Count Rank Delta */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">
                    Duration-Weighted Hours vs. Play-Count Rank (Top 20)
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Fixes Spotify&apos;s bias against long-form tracks (e.g., 15-min prog epics vs. 2-min pop tracks).
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {artistStats.map((a) => {
                  const maxHrs = Math.max(0.1, artistStats[0]?.hours || 1);
                  const barPct = Math.round((a.hours / maxHrs) * 100);
                  return (
                    <div key={a.artist} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-slate-500 font-mono w-6">#{a.hourRank}</span>
                          <span className="font-medium text-slate-100 truncate">{a.artist}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">
                            {a.genre}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                          <span className="text-[#5EEAD4]">{a.hours}h</span>
                          <span className="text-slate-500">{a.plays} plays</span>
                          <span
                            className={`w-12 text-right ${
                              a.rankDelta > 0
                                ? 'text-emerald-400'
                                : a.rankDelta < 0
                                ? 'text-rose-400'
                                : 'text-slate-500'
                            }`}
                            title="Rank change from Play Count to Total Hours"
                          >
                            {a.rankDelta > 0 ? `+${a.rankDelta}` : a.rankDelta === 0 ? '±0' : a.rankDelta}
                          </span>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-500 to-[#5EEAD4]"
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Yearly Trend + Epic Index + 24h Listening Clock */}
            <div className="space-y-6">
              {yearlyStats.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                  <h2 className="text-sm font-semibold text-slate-100 mb-1">Listening by Year</h2>
                  <p className="text-xs text-slate-400 mb-4">Total hours listened per calendar year.</p>
                  <div className="space-y-2">
                    {(() => {
                      const maxY = Math.max(0.1, ...yearlyStats.map((y) => y.hours));
                      return yearlyStats.map((y) => (
                        <div key={y.year} className="flex items-center gap-3 text-xs">
                          <span className="w-10 font-mono text-slate-400">{y.year}</span>
                          <div className="flex-1 h-2.5 rounded-full bg-slate-950 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-sky-400/85"
                              style={{ width: `${Math.round((y.hours / maxY) * 100)}%` }}
                            />
                          </div>
                          <span className="w-12 text-right font-mono text-slate-300">{y.hours}h</span>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Icon.Clock className="w-4 h-4 text-[#5EEAD4]" />
                  <h2 className="text-sm font-semibold text-slate-100">Epic Index (Track Length)</h2>
                </div>
                <p className="text-xs text-slate-400 mb-4">
                  Total listening hours bucketed by average track duration.
                </p>
                <div className="space-y-2.5">
                  {epicBuckets.map((b) => (
                    <div key={b.label} className="flex items-center gap-3 text-xs">
                      <span className="w-12 font-mono text-slate-400">{b.label}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-slate-950 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-400/80"
                          style={{ width: `${b.pct}%` }}
                        />
                      </div>
                      <span className="w-12 text-right font-mono text-slate-300">{b.hours}h</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <h2 className="text-sm font-semibold text-slate-100 mb-1">24h Listening Clock</h2>
                <p className="text-xs text-slate-400 mb-4">Peak listening hours across the day.</p>
                <div className="flex items-end gap-1 h-24 pt-2">
                  {hourlyClock.map((h) => (
                    <div
                      key={h.hour}
                      className="flex-1 bg-[#5EEAD4]/75 rounded-t-sm transition-all"
                      style={{ height: `${Math.max(6, h.pct)}%` }}
                      title={`${String(h.hour).padStart(2, '0')}:00 — ${h.hours.toFixed(1)}h`}
                    />
                  ))}
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-2">
                  <span>00:00</span>
                  <span>06:00</span>
                  <span>12:00</span>
                  <span>18:00</span>
                  <span>23:00</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'staging' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Icon.Sliders className="w-4 h-4 text-[#5EEAD4]" />
                  <h2 className="text-sm font-semibold text-slate-100">
                    Rule-Based Playlist Staging
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter artist or track..."
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#5EEAD4]"
                  />
                  <span>Min Length:</span>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    step="1"
                    value={minMinutes}
                    onChange={(e) => setMinMinutes(Number(e.target.value))}
                    className="accent-[#5EEAD4]"
                  />
                  <span className="font-mono text-[#5EEAD4] w-10">{minMinutes}m+</span>
                </div>
              </div>

              <div className="divide-y divide-slate-800/80 max-h-96 overflow-y-auto">
                {stagingCandidates.map((t) => {
                  const key = `${t.artist} - ${t.track}`;
                  const isStaged = stagedTracks.includes(key);
                  return (
                    <div
                      key={key}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-100 font-medium truncate">{t.track}</div>
                        <div className="text-slate-400 truncate">
                          {t.artist} · {(t.ms / 60000).toFixed(1)} min · {t.plays} plays
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleStageTrack(t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                          isStaged
                            ? 'bg-[#5EEAD4]/20 text-[#5EEAD4] border border-[#5EEAD4]/40'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {isStaged ? 'Staged' : '+ Stage'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Icon.Sparkles className="w-4 h-4 text-[#5EEAD4]" />
                  <h2 className="text-sm font-semibold text-slate-100">
                    Staged Queue ({stagedTracks.length})
                  </h2>
                </div>
                <p className="text-xs text-slate-400 mb-4">
                  Curate long-form sessions here before syncing to Spotify via PKCE OAuth.
                </p>
                {stagedTracks.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No tracks staged yet.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-slate-300 max-h-60 overflow-y-auto">
                    {stagedTracks.map((item) => (
                      <li key={item} className="truncate">
                        • {item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {stagedTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => setStagedTracks([])}
                  className="mt-4 w-full py-2 rounded-xl border border-slate-700 text-xs text-slate-300 hover:text-slate-100 cursor-pointer"
                >
                  Clear Queue
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === 'oauth' && (
          <div className="max-w-xl rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Spotify PKCE OAuth Connector (Zero Backend)
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              To pull your full ~15,000-track library directly from Spotify Web API and
              modify playlists, create an app in the Spotify Developer Dashboard with
              redirect URI <code className="text-[#5EEAD4]">https://joelsanto.ch/#private</code>{' '}
              and paste your Client ID below.
            </p>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                Spotify Client ID
              </label>
              <input
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="e.g. 8f4a2c..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#5EEAD4]"
              />
            </div>
            <button
              type="button"
              disabled={!clientId.trim()}
              onClick={() => {
                const redirectUri = `${window.location.origin}/#private`;
                const scope = 'user-library-read playlist-read-private playlist-modify-private';
                window.open(
                  `https://accounts.spotify.com/authorize?client_id=${encodeURIComponent(
                    clientId.trim()
                  )}&response_type=code&redirect_uri=${encodeURIComponent(
                    redirectUri
                  )}&scope=${encodeURIComponent(scope)}`,
                  '_blank',
                  'noopener,noreferrer'
                );
              }}
              className="px-4 py-2.5 rounded-xl bg-[#5EEAD4] text-slate-950 text-xs font-semibold hover:bg-teal-300 disabled:opacity-40 cursor-pointer"
            >
              Launch Spotify Authorization
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

// ============================================================================
// 8. SHARED ENCRYPTION & SECURITY MODAL (PBKDF2-SHA256 + AES-256-GCM)
// ============================================================================
function PrivacyModal({
  isOpen,
  onClose,
  familyData,
  previewPassword,
  onSetPreviewPassword,
  onLockNow,
}) {
  const [privacyTab, setPrivacyTab] = useState('encrypt');
  const [encPassword, setEncPassword] = useState('');
  const [encOutput, setEncOutput] = useState('');
  const [encrypting, setEncrypting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [testPass, setTestPass] = useState(previewPassword || '');

  useEffect(() => {
    if (isOpen) {
      setEncOutput('');
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleEncrypt = async (e) => {
    e.preventDefault();
    if (!encPassword.trim()) return;
    setEncrypting(true);
    try {
      const payload = await encryptFamilyDataset(familyData, encPassword.trim());
      setEncOutput(
        `const ENCRYPTED_FAMILY_DATA = ${JSON.stringify(payload, null, 2)};`
      );
      setCopied(false);
    } catch {
      setEncOutput('// Error: Web Crypto API requires HTTPS or localhost.');
    } finally {
      setEncrypting(false);
    }
  };

  const handleCopyEncrypted = () => {
    if (!encOutput) return;
    navigator.clipboard?.writeText(encOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      data-ui-control="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl text-slate-100"
        style={{
          background:
            'linear-gradient(160deg, rgba(24,30,39,0.98) 0%, rgba(15,19,26,0.99) 100%)',
          borderColor: 'rgba(94, 234, 212, 0.22)',
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Icon.Shield className="w-4 h-4 text-[#5EEAD4]" />
            <h3 className="text-base font-medium tracking-wide text-slate-100">
              Private Section Security
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <Icon.X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2 p-1 rounded-xl bg-slate-950/70 border border-slate-800 mb-5">
          <button
            type="button"
            onClick={() => setPrivacyTab('encrypt')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              privacyTab === 'encrypt'
                ? 'bg-slate-800 text-[#5EEAD4]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Encrypt for GitHub
          </button>
          <button
            type="button"
            onClick={() => setPrivacyTab('session')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              privacyTab === 'session'
                ? 'bg-slate-800 text-[#5EEAD4]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Session &amp; Lock
          </button>
        </div>

        {privacyTab === 'encrypt' ? (
          <div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Encrypts your 50-person family dataset locally using{' '}
              <strong className="text-slate-200">
                PBKDF2 (200,000 iterations) + AES-256-GCM
              </strong>
              . Paste the output into{' '}
              <code className="text-[#5EEAD4]">src/FamilyTree.jsx</code> and set{' '}
              <code className="text-[#5EEAD4]">DEFAULT_FAMILY_DATA = []</code> before
              pushing to your public GitHub repo.
            </p>

            <form onSubmit={handleEncrypt} className="flex gap-2 mb-4">
              <input
                type="password"
                value={encPassword}
                onChange={(e) => setEncPassword(e.target.value)}
                placeholder="Choose your private password..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950/80 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#5EEAD4]"
              />
              <button
                type="submit"
                disabled={encrypting || !encPassword.trim()}
                className="px-4 py-2 rounded-xl text-xs font-medium transition-opacity disabled:opacity-45 cursor-pointer bg-[#5EEAD4] text-slate-950 hover:bg-teal-300"
              >
                {encrypting ? 'Encrypting…' : 'Encrypt'}
              </button>
            </form>

            {encOutput && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Ready to paste into src/FamilyTree.jsx</span>
                  <button
                    type="button"
                    onClick={handleCopyEncrypted}
                    className="inline-flex items-center gap-1 text-[#5EEAD4] hover:text-teal-200 cursor-pointer"
                  >
                    {copied ? (
                      <Icon.Check className="w-3.5 h-3.5" />
                    ) : (
                      <Icon.Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copied ? 'Copied!' : 'Copy Encrypted Block'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[10px] text-teal-200 overflow-x-auto max-h-44 leading-relaxed">
                  {encOutput}
                </pre>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Locking immediately returns to the password screen and clears decrypted
              data from memory.
            </p>
            {!ENCRYPTED_FAMILY_DATA && (
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                  Local Preview Password
                </label>
                <input
                  type="password"
                  value={testPass}
                  onChange={(e) => setTestPass(e.target.value)}
                  placeholder='Defaults to "santo"'
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#5EEAD4]"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                if (!ENCRYPTED_FAMILY_DATA && onSetPreviewPassword) {
                  onSetPreviewPassword(testPass.trim() || 'santo');
                }
                onClose();
                onLockNow();
              }}
              className="w-full py-2.5 rounded-xl text-xs font-medium cursor-pointer flex items-center justify-center gap-2 bg-[#5EEAD4] text-slate-950 hover:bg-teal-300 transition-colors"
            >
              <Icon.Lock className="w-3.5 h-3.5" />
              <span>Lock Private Section Now</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 9. PASSWORD-PROTECTED PRIVATE SECTION & MODULAR HUB
// ============================================================================
const PRIVATE_MODULES = [
  {
    id: 'family',
    title: 'Family Tree',
    subtitle: 'Santo · Biagini · Bodmer',
    description:
      'Interactive 5-generation vector genealogy archive with chronological geographic & personal histories.',
    meta: '5 Generations · 50 Entries',
    status: 'active',
    accent: 'amber',
    icon: 'Tree',
  },
  {
    id: 'spotify',
    title: 'Spotify Lab',
    subtitle: 'Duration-Weighted Analytics & Staging',
    description:
      'Time-weighted hours vs. play-count rank delta, Epic Index track-length distribution, 24h clock, and playlist staging.',
    meta: 'Client-Side · Live Module',
    status: 'active',
    accent: 'teal',
    icon: 'Music',
  },
];

function PrivateSection() {
  const [isLocked, setIsLocked] = useState(true);
  const [activeView, setActiveView] = useState('hub'); // 'hub' | 'family' | 'spotify'
  const [familyData, setFamilyData] = useState(
    ENCRYPTED_FAMILY_DATA ? [] : DEFAULT_FAMILY_DATA
  );

  // Lock screen state
  const [previewPassword, setPreviewPassword] = useState('santo');
  const [unlockInput, setUnlockInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  // Security / Encryption modal state
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const handleBackToPortfolio = () => {
    window.location.hash = '';
  };

  const handleLock = useCallback(() => {
    setIsLocked(true);
    setActiveView('hub');
    setUnlockInput('');
    setUnlockError('');
    if (ENCRYPTED_FAMILY_DATA) {
      setFamilyData([]);
    }
  }, []);

  const handleUnlockSubmit = async (e) => {
    e.preventDefault();
    setUnlockError('');
    if (ENCRYPTED_FAMILY_DATA) {
      setUnlocking(true);
      try {
        const decrypted = await decryptFamilyDataset(
          ENCRYPTED_FAMILY_DATA,
          unlockInput
        );
        setFamilyData(decrypted);
        setIsLocked(false);
        setUnlockInput('');
      } catch {
        setUnlockError('Incorrect password. Access denied.');
      } finally {
        setUnlocking(false);
      }
    } else {
      const expected = previewPassword || 'santo';
      if (unlockInput === expected) {
        setFamilyData(DEFAULT_FAMILY_DATA);
        setIsLocked(false);
        setUnlockInput('');
      } else {
        setUnlockError(`Incorrect password. Preview password is "${expected}".`);
      }
    }
  };

  // --- VIEW 1: PASSWORD LOCK SCREEN ---
  if (isLocked) {
    return (
      <div className="min-h-screen w-screen relative overflow-hidden flex items-center justify-center p-6 select-none bg-[#11151C] text-slate-100">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 22% 18%, rgba(94, 234, 212, 0.08) 0%, transparent 48%), radial-gradient(circle at 80% 82%, rgba(200, 169, 126, 0.07) 0%, transparent 52%), linear-gradient(180deg, #0E1218 0%, #141922 100%)',
          }}
        />

        <div
          className="relative z-10 w-full max-w-md rounded-2xl p-8 border shadow-2xl backdrop-blur-xl"
          style={{
            background:
              'linear-gradient(155deg, rgba(24,30,39,0.92) 0%, rgba(15,19,26,0.97) 100%)',
            borderColor: 'rgba(94, 234, 212, 0.18)',
            boxShadow:
              '0 28px 70px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.06)',
          }}
        >
          <div className="flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={handleBackToPortfolio}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
            >
              <Icon.ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Portfolio</span>
            </button>
            <div className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-900 border border-[#5EEAD4]/25 text-[#5EEAD4]">
              <Icon.Lock className="w-4 h-4" />
            </div>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-100 mb-1">
            Private Section
          </h1>
          <div className="text-[11px] uppercase tracking-[0.18em] text-[#5EEAD4]/80 mb-3">
            joelsanto.ch · Personal Vault
          </div>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mb-6">
            Enter your password to unlock private tools, Spotify Lab, and the
            interactive Family Tree.
          </p>

          <form onSubmit={handleUnlockSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                  <Icon.Key className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  value={unlockInput}
                  onChange={(e) => {
                    setUnlockInput(e.target.value);
                    setUnlockError('');
                  }}
                  placeholder="Enter password..."
                  autoFocus
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/85 border border-slate-700/80 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#5EEAD4] transition-colors"
                />
              </div>
              {unlockError && (
                <p className="text-xs text-amber-300/90 mt-2">{unlockError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={unlocking}
              className="w-full py-2.5 rounded-xl text-sm font-medium tracking-wide transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 bg-[#5EEAD4] text-slate-950 hover:bg-teal-300"
            >
              <Icon.Unlock className="w-4 h-4" />
              <span>{unlocking ? 'Decrypting…' : 'Unlock'}</span>
            </button>
          </form>

          {!ENCRYPTED_FAMILY_DATA && (
            <div className="mt-5 pt-4 border-t border-slate-800/90 flex items-center justify-between text-[11px] text-slate-500">
              <span>Preview mode · default pw: &quot;{previewPassword}&quot;</span>
              <button
                type="button"
                onClick={() => {
                  setFamilyData(DEFAULT_FAMILY_DATA);
                  setIsLocked(false);
                  setUnlockInput('');
                  setUnlockError('');
                }}
                className="text-[#5EEAD4] hover:underline cursor-pointer"
              >
                Quick Unlock (Dev)
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- VIEW 2: FULL-SCREEN FAMILY TREE ---
  if (activeView === 'family') {
    return (
      <>
        <FamilyTree
          familyData={familyData}
          onBackToHub={() => setActiveView('hub')}
          onLock={handleLock}
          onOpenPrivacy={() => setPrivacyOpen(true)}
          privacyOpen={privacyOpen}
          onClosePrivacy={() => setPrivacyOpen(false)}
        />
        <PrivacyModal
          isOpen={privacyOpen}
          onClose={() => setPrivacyOpen(false)}
          familyData={familyData}
          previewPassword={previewPassword}
          onSetPreviewPassword={setPreviewPassword}
          onLockNow={handleLock}
        />
      </>
    );
  }

  // --- VIEW 3: SPOTIFY LAB ---
  if (activeView === 'spotify') {
    return (
      <SpotifyLab
        onBackToHub={() => setActiveView('hub')}
        onLock={handleLock}
      />
    );
  }

  // --- VIEW 4: PRIVATE HUB ---
  return (
    <div className="min-h-screen w-screen relative overflow-x-hidden bg-[#11151C] text-slate-100 flex flex-col">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 18% 12%, rgba(94, 234, 212, 0.07) 0%, transparent 45%), radial-gradient(circle at 84% 85%, rgba(200, 169, 126, 0.06) 0%, transparent 48%), linear-gradient(180deg, #0E1218 0%, #141922 100%)',
        }}
      />

      {/* Top Header */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleBackToPortfolio}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-900/70 text-xs text-slate-300 hover:text-slate-100 hover:border-[#5EEAD4]/35 transition-colors cursor-pointer"
        >
          <Icon.ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Portfolio</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#5EEAD4]/25 bg-slate-900/80 text-xs font-medium text-[#5EEAD4] hover:text-teal-200 hover:border-[#5EEAD4]/45 transition-colors cursor-pointer"
          >
            <Icon.Shield className="w-3.5 h-3.5" />
            <span>Encrypt for GitHub</span>
          </button>
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-900/80 text-xs font-medium text-slate-300 hover:text-slate-100 hover:border-slate-600 transition-colors cursor-pointer"
          >
            <Icon.Lock className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </header>

      {/* Main Hub Content */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-6 pt-4 pb-16">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#5EEAD4]/10 border border-[#5EEAD4]/20 text-[11px] uppercase tracking-[0.16em] text-[#5EEAD4] mb-3">
            <Icon.Unlock className="w-3 h-3" />
            <span>Unlocked · Private Space</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-100">
            Private Section
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-xl leading-relaxed">
            Personal archives, tools, and experiments accessible only after unlocking.
            Select a module below or expand this space with new private sections later.
          </p>
        </div>

        {/* Modular Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PRIVATE_MODULES.map((mod) => {
            const ModIcon = Icon[mod.icon] || Icon.Tree;
            const isWarm = mod.accent === 'amber';

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveView(mod.id)}
                className="group text-left rounded-2xl p-6 border transition-all flex flex-col justify-between min-h-[215px] cursor-pointer hover:-translate-y-0.5 hover:shadow-2xl"
                style={{
                  background: isWarm
                    ? 'linear-gradient(155deg, rgba(35,28,23,0.92) 0%, rgba(20,17,15,0.96) 100%)'
                    : 'linear-gradient(155deg, rgba(22,28,37,0.88) 0%, rgba(15,19,26,0.95) 100%)',
                  borderColor: isWarm
                    ? 'rgba(200,169,126,0.28)'
                    : 'rgba(94,234,212,0.24)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                        isWarm
                          ? 'bg-[#231C17] border-[#c8a97e]/30 text-[#e5cba5]'
                          : 'bg-slate-900 border-[#5EEAD4]/25 text-[#5EEAD4]'
                      }`}
                    >
                      <ModIcon className="w-5 h-5" />
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider border ${
                        isWarm
                          ? 'bg-[#282019] border-[#c8a97e]/25 text-[#e5cba5]'
                          : 'bg-[#5EEAD4]/10 border-[#5EEAD4]/25 text-[#5EEAD4]'
                      }`}
                    >
                      Open
                    </span>
                  </div>

                  <h2
                    className={`text-lg font-medium tracking-wide ${
                      isWarm ? 'font-serif text-[#f3ece4]' : 'text-slate-100'
                    }`}
                  >
                    {mod.title}
                  </h2>
                  <div
                    className={`text-[11px] uppercase tracking-[0.14em] mt-0.5 ${
                      isWarm ? 'text-[#b69468]' : 'text-[#5EEAD4]/80'
                    }`}
                  >
                    {mod.subtitle}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mt-3">
                    {mod.description}
                  </p>
                </div>

                <div className="pt-4 mt-5 border-t border-white/5 flex items-center justify-between text-[11px]">
                  <span className={isWarm ? 'text-[#a89684]' : 'text-slate-500'}>
                    {mod.meta}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-medium transition-transform group-hover:translate-x-0.5 ${
                      isWarm ? 'text-[#e5cba5]' : 'text-[#5EEAD4]'
                    }`}
                  >
                    <span>Enter</span>
                    <Icon.ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}

          {/* Extensible Future Module Slot */}
          <div className="rounded-2xl p-6 border border-dashed border-slate-800/90 bg-slate-950/30 flex flex-col items-center justify-center text-center min-h-[215px]">
            <div className="w-9 h-9 rounded-full border border-slate-800 flex items-center justify-center text-slate-500 mb-3">
              <Icon.Plus className="w-4 h-4" />
            </div>
            <div className="text-xs font-medium text-slate-400">
              Future Private Module
            </div>
            <p className="text-[11px] text-slate-500 mt-1 max-w-[200px] leading-relaxed">
              Ready to add further private tools, notes, or pages inside this vault.
            </p>
          </div>
        </div>
      </main>

      <PrivacyModal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        familyData={familyData}
        previewPassword={previewPassword}
        onSetPreviewPassword={setPreviewPassword}
        onLockNow={handleLock}
      />
    </div>
  );
}

export { PrivateSection, FamilyTree };

export default function App() {
  return <PrivateSection />;
}