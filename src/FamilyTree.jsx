import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';

// ============================================================================
// 1. PRIVACY & ENCRYPTION CONFIGURATION
// ============================================================================
// To protect private family data in a public GitHub repo:
// 1. Click "Privacy & Lock" -> "Encrypt for GitHub", enter your password, and copy the block.
// 2. Replace `const ENCRYPTED_FAMILY_DATA = null;` below with the copied block and set `DEFAULT_FAMILY_DATA = []`.
const ENCRYPTED_FAMILY_DATA = {
  "version": 1,
  "alg": "AES-256-GCM",
  "kdf": "PBKDF2-SHA256",
  "iterations": 200000,
  "salt": "O3DozOFPCu1kz2VTTyftOw==",
  "iv": "Gksw1dY+7Q7STOCO",
  "ciphertext": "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"
};
// ============================================================================
// 2. VERIFIED 5-GENERATION FAMILY DATASET (49 NODES, ZERO CROSSING LINES)
// ============================================================================
const CANVAS_W = 2900;
const CANVAS_H = 1560;
const NODE_R = 48;

const DEFAULT_FAMILY_DATA = [];

// Explicit union definitions for crisp, zero-crossing orthogonal routing
const UNIONS = [
  // Gen 0 -> Gen 1 (busY = 340)
  { id: 'u_ggg_santo_p', a: 'gggf_santo_p', b: 'gggm_santo_p', status: 'married', children: ['ggf_santo'], busY: 340 },
  { id: 'u_ggg_santo_m', a: 'gggf_santo_m', b: 'gggm_santo_m', status: 'married', children: ['ggm_santo'], busY: 340 },
  { id: 'u_ggg_ferraro_p', a: 'gggf_ferraro_p', b: 'gggm_ferraro_p', status: 'married', children: ['ggf_ferraro'], busY: 340 },
  { id: 'u_ggg_ferraro_m', a: 'gggf_ferraro_m', b: 'gggm_ferraro_m', status: 'married', children: ['ggm_ferraro'], busY: 340 },
  { id: 'u_ggg_biagini_p', a: 'gggf_biagini_p', b: 'gggm_biagini_p', status: 'married', children: ['ggf_biagini'], busY: 340 },
  { id: 'u_ggg_biagini_m', a: 'gggf_biagini_m', b: 'gggm_biagini_m', status: 'married', children: ['ggm_biagini'], busY: 340 },
  { id: 'u_ggg_bodmer_p', a: 'gggf_bodmer_p', b: 'gggm_bodmer_p', status: 'married', children: ['ggf_bodmer'], busY: 340 },
  { id: 'u_ggg_bodmer_m', a: 'gggf_bodmer_m', b: 'gggm_bodmer_m', status: 'married', children: ['ggm_bodmer'], busY: 340 },

  // Gen 1 -> Gen 2 (busY = 630)
  { id: 'u_santo_gg', a: 'ggf_santo', b: 'ggm_santo', status: 'married', children: ['ciro'], busY: 630 },
  { id: 'u_ferraro_gg', a: 'ggf_ferraro', b: 'ggm_ferraro', status: 'married', children: ['angela'], busY: 630 },
  { id: 'u_biagini_gg', a: 'ggf_biagini', b: 'ggm_biagini', status: 'married', children: ['renzo', 'roberto'], busY: 630 },
  { id: 'u_bodmer_gg', a: 'ggf_bodmer', b: 'ggm_bodmer', status: 'married', children: ['eliane', 'beatrix', 'esther'], busY: 630 },

  // Gen 2 -> Gen 3 (busY = 930)
  { id: 'u_ciro_angela', a: 'ciro', b: 'angela', status: 'married', children: ['salvatore', 'fabio', 'luca'], busY: 930 },
  { id: 'u_susy_roberto', a: 'susy', b: 'roberto', status: 'married', children: [], busY: null },
  { id: 'u_roberto_eliane', a: 'roberto', b: 'eliane', status: 'divorced', children: ['pascale'], busY: 930 },
  { id: 'u_eliane_walther', a: 'eliane', b: 'walther', status: 'divorced', children: ['andre', 'jasmine'], busY: 930 },
  { id: 'u_esther_beat', a: 'esther', b: 'beat', status: 'married', children: [], busY: null },

  // Gen 3 -> Gen 4 (busY = 1230)
  { id: 'u_betty_fabio', a: 'betty', b: 'fabio', status: 'married', children: ['giulia', 'elisa'], busY: 1230 },
  { id: 'u_patrizia_luca', a: 'patrizia', b: 'luca', status: 'former', children: ['noemi'], busY: 1230 },
  { id: 'u_luca_pascale', a: 'luca', b: 'pascale', status: 'divorced', children: ['joel', 'jayna'], busY: 1230 },
  { id: 'u_jasmine_bastian', a: 'jasmine', b: 'bastian', status: 'married', children: [], busY: null },

  // Gen 4
  { id: 'u_leon_noemi', a: 'leon', b: 'noemi', status: 'married', children: [], busY: null },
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
};

// ============================================================================
// 5. AUTHENTIC DARKENED VICTORIAN / WILLIAM MORRIS BOTANICAL DAMASK WALLPAPER
// ============================================================================
function VintageWallpaperDefs({ idPrefix = 'ft' }) {
  // Palette tokens tuned for woodblock-engraved antique taupe/umber depth
  const INK = '#0D0A08';
  const FILL_LIGHT = '#8A765E';
  const FILL_MID = '#705E4A';
  const FILL_DEEP = '#524436';
  const FILL_BG = '#3B3127';

  // Carved 7-lobed arching William Morris acanthus frond with dark ink veining
  const renderAcanthus = (x, y, angle = 0, scale = 1, flipX = 1, fill = FILL_MID, key = '') => (
    <g key={key} transform={`translate(${x}, ${y}) rotate(${angle}) scale(${flipX * scale}, ${scale})`}>
      <path
        d="M 0,4 C 10,1 18,-7 24,-19 C 30,-11 34,-13 39,-25 C 46,-17 52,-19 59,-30 C 67,-22 74,-24 86,-23 C 77,-11 72,-4 76,3 C 64,-1 56,3 57,12 C 47,5 39,7 37,16 C 27,8 19,11 14,17 C 8,10 4,8 0,4 Z"
        fill={fill}
        stroke={INK}
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      {/* Woodblock central midrib + lateral lobe engraving veins */}
      <g fill="none" stroke={INK} strokeWidth="0.85" strokeLinecap="round" opacity="0.88">
        <path d="M 3,3 Q 42,-10 80,-21" />
        <path d="M 16,-2 Q 20,-9 23,-15" />
        <path d="M 32,-7 Q 35,-14 38,-21" />
        <path d="M 49,-13 Q 53,-20 57,-26" />
        <path d="M 20,0 Q 17,6 15,13" />
        <path d="M 38,-6 Q 38,3 37,12" />
        <path d="M 56,-12 Q 57,-2 57,8" />
        <path d="M 67,-16 Q 70,-8 73,-1" />
      </g>
    </g>
  );

  // Small 5-leaf botanical filler sprig tucked between vines and blooms
  const renderSprig = (x, y, angle = 0, scale = 1, flipX = 1, fill = FILL_DEEP, key = '') => (
    <g key={key} transform={`translate(${x}, ${y}) rotate(${angle}) scale(${flipX * scale}, ${scale})`}>
      <path d="M 0,0 Q 14,-6 32,-2" fill="none" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      <path d="M 0,0 Q 14,-6 32,-2" fill="none" stroke={fill} strokeWidth="1.05" strokeLinecap="round" />
      {[
        { lx: 10, ly: -4, r: -48, s: 0.72 },
        { lx: 19, ly: -5, r: -34, s: 0.8 },
        { lx: 12, ly: -2, r: 42, s: 0.7 },
        { lx: 21, ly: -3, r: 30, s: 0.76 },
        { lx: 31, ly: -2, r: -4, s: 0.85 },
      ].map((lf, idx) => (
        <g key={idx} transform={`translate(${lf.lx}, ${lf.ly}) rotate(${lf.r}) scale(${lf.s})`}>
          <path
            d="M 0,0 C 5,-5 12,-5 18,0 C 12,5 5,5 0,0 Z"
            fill={fill}
            stroke={INK}
            strokeWidth="1.2"
          />
          <path d="M 2,0 L 14,0" stroke={INK} strokeWidth="0.7" />
        </g>
      ))}
    </g>
  );

  // Engraved 5- or 6-petal vintage wild-rose / daisy blossom
  const renderRosette = (x, y, scale = 1, petals = 5, rot = 0, fill = FILL_LIGHT, key = '') => {
    const items = [];
    for (let i = 0; i < petals; i += 1) {
      const a = (360 / petals) * i;
      items.push(
        <g key={i} transform={`rotate(${a})`}>
          <path
            d="M 0,-3 C -5.5,-7 -6.8,-14.5 -2.2,-17.5 C -0.6,-15.8 0.6,-15.8 2.2,-17.5 C 6.8,-14.5 5.5,-7 0,-3 Z"
            fill={fill}
            stroke={INK}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path d="M 0,-5 L 0,-13.5 M -2.2,-7.5 L -3.2,-12 M 2.2,-7.5 L 3.2,-12" stroke={INK} strokeWidth="0.65" />
        </g>
      );
    }
    return (
      <g key={key} transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`}>
        {items}
        <circle cx="0" cy="0" r="4.5" fill={FILL_DEEP} stroke={INK} strokeWidth="1.2" />
        <circle cx="0" cy="0" r="1.7" fill={FILL_LIGHT} />
      </g>
    );
  };

  // Carved William Morris tulip / fritillary bud (echoing reference images 1 & 5)
  const renderTulip = (x, y, angle = 0, scale = 1, flipX = 1, key = '') => (
    <g key={key} transform={`translate(${x}, ${y}) rotate(${angle}) scale(${flipX * scale}, ${scale})`}>
      {/* Outer left & right cupping petals */}
      <path
        d="M -2,0 C -17,-6 -22,-28 -11,-46 C -6,-35 -5,-20 -2,0 Z"
        fill={FILL_MID}
        stroke={INK}
        strokeWidth="1.4"
      />
      <path
        d="M 2,0 C 17,-6 22,-28 11,-46 C 6,-35 5,-20 2,0 Z"
        fill={FILL_MID}
        stroke={INK}
        strokeWidth="1.4"
      />
      {/* Tall central spear petal */}
      <path
        d="M 0,1 C -11,-10 -12,-34 0,-54 C 12,-34 11,-10 0,1 Z"
        fill={FILL_LIGHT}
        stroke={INK}
        strokeWidth="1.45"
      />
      {/* Engraved longitudinal tulip striations */}
      <g fill="none" stroke={INK} strokeWidth="0.75" strokeLinecap="round" opacity="0.85">
        <path d="M 0,-4 L 0,-46" />
        <path d="M -3.5,-6 C -6,-18 -6,-30 -2,-42" />
        <path d="M 3.5,-6 C 6,-18 6,-30 2,-42" />
        <path d="M -9,-10 C -13,-20 -13,-31 -10,-39" />
        <path d="M 9,-10 C 13,-20 13,-31 10,-39" />
      </g>
      {/* Sepal base cup */}
      <path d="M -9,2 Q 0,-5 9,2 Q 0,8 -9,2 Z" fill={FILL_DEEP} stroke={INK} strokeWidth="1.25" />
    </g>
  );

  // Hanging engraved grape / berry cluster (echoing reference image 1)
  const renderGrapeCluster = (x, y, flipX = 1, scale = 1, key = '') => {
    const berries = [
      [-9, 3, 4.4], [0, 2, 4.7], [9, 3, 4.4],
      [-11, 10, 4.2], [-3.5, 9.5, 4.5], [4.5, 9.5, 4.5], [11, 10, 4.1],
      [-7.5, 17, 4.2], [0.5, 16.5, 4.4], [8, 17, 4.1],
      [-4, 24, 4.0], [4, 24, 3.9],
      [0, 30.5, 3.8],
    ];
    return (
      <g key={key} transform={`translate(${x}, ${y}) scale(${flipX * scale}, ${scale})`}>
        {/* Stem & curling vine tendril */}
        <path d="M 0,-16 C 2,-9 1,-3 0,2" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M 0,-16 C 2,-9 1,-3 0,2" fill="none" stroke={FILL_MID} strokeWidth="1.15" strokeLinecap="round" />
        <path d="M 1,-11 C 10,-15 16,-8 11,-2 C 8,1 4,-2 7,-5" fill="none" stroke={FILL_MID} strokeWidth="1.1" strokeLinecap="round" />
        {berries.map(([bx, by, br], idx) => (
          <g key={idx}>
            <circle cx={bx} cy={by} r={br} fill={FILL_LIGHT} stroke={INK} strokeWidth="1.25" />
            <path
              d={`M ${bx - br * 0.45},${by - br * 0.25} A ${br * 0.55} ${br * 0.55} 0 0 1 ${bx + br * 0.25},${by - br * 0.45}`}
              fill="none"
              stroke={INK}
              strokeWidth="0.6"
              opacity="0.55"
            />
          </g>
        ))}
      </g>
    );
  };

  // LATTICE A: Hero Engraved Lotus / Artichoke / Sunflower Medallion (echoing refs 1, 3, 5, 6)
  const renderHeroMedallion = (cx, cy, key) => {
    const outerPetals = [];
    const petalCount = 12;
    for (let i = 0; i < petalCount; i += 1) {
      const a = (360 / petalCount) * i;
      const isVertical = i === 0 || i === 6;
      const len = isVertical ? 54 : i === 1 || i === 5 || i === 7 || i === 11 ? 50 : 45;
      outerPetals.push(
        <g key={i} transform={`rotate(${a})`}>
          <path
            d={`M 0,-12 C -10,-20 -13,-${len * 0.74} 0,-${len} C 13,-${len * 0.74} 10,-20 0,-12 Z`}
            fill={i % 2 === 0 ? FILL_LIGHT : FILL_MID}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d={`M 0,-16 L 0,-${len - 6} M -4,-22 Q -6,-${len * 0.6} -2,-${len - 12} M 4,-22 Q 6,-${len * 0.6} 2,-${len - 12}`}
            fill="none"
            stroke={INK}
            strokeWidth="0.72"
            opacity="0.82"
          />
        </g>
      );
    }

    const innerBracts = [];
    for (let i = 0; i < 10; i += 1) {
      const a = (360 / 10) * i + 18;
      innerBracts.push(
        <g key={i} transform={`rotate(${a})`}>
          <path
            d="M 0,-10 C -6,-15 -7,-26 0,-32 C 7,-26 6,-15 0,-10 Z"
            fill={FILL_LIGHT}
            stroke={INK}
            strokeWidth="1.2"
          />
          <path d="M 0,-13 L 0,-27" stroke={INK} strokeWidth="0.65" />
        </g>
      );
    }

    return (
      <g key={key} transform={`translate(${cx}, ${cy})`}>
        {/* Flanking lower & upper carved acanthus fronds framing the medallion */}
        {renderAcanthus(-24, 24, 152, 0.92, 1, FILL_MID, 'al1')}
        {renderAcanthus(24, 24, -152, 0.92, -1, FILL_MID, 'ar1')}
        {renderAcanthus(-20, -24, -148, 0.84, 1, FILL_DEEP, 'al2')}
        {renderAcanthus(20, -24, 148, 0.84, -1, FILL_DEEP, 'ar2')}

        {/* Hanging grape clusters in the lower diagonal pockets */}
        {renderGrapeCluster(-78, 34, 1, 0.92, 'gl')}
        {renderGrapeCluster(78, 34, -1, 0.92, 'gr')}

        {/* Small tucked filler blossoms around the halo */}
        {renderRosette(-62, -48, 0.68, 5, -18, FILL_LIGHT, 'rl1')}
        {renderRosette(62, -48, 0.68, 5, 18, FILL_LIGHT, 'rr1')}
        {renderSprig(-54, 4, 165, 0.82, 1, FILL_DEEP, 'sl1')}
        {renderSprig(54, 4, -165, 0.82, -1, FILL_DEEP, 'sr1')}

        {/* Radial carved sunflower/lotus petal crown */}
        {outerPetals}
        {innerBracts}

        {/* Cross-hatched & stippled botanical artichoke seed dome */}
        <ellipse cx="0" cy="0" rx="18.5" ry="16" fill={FILL_BG} stroke={INK} strokeWidth="1.5" />
        <g fill="none" stroke={INK} strokeWidth="0.85">
          <path d="M -15,-6 Q 0,-13 15,-6 M -18,0 Q 0,-7 18,0 M -16,6 Q 0,-1 16,6 M -11,12 Q 0,6 11,12" />
          <path d="M -10,-12 Q -3,0 -10,12 M 0,-15 Q 0,0 0,15 M 10,-12 Q 3,0 10,12" />
        </g>
        <g fill={FILL_LIGHT} opacity="0.9">
          <circle cx="-8" cy="-4" r="1.35" />
          <circle cx="0" cy="-6" r="1.45" />
          <circle cx="8" cy="-4" r="1.35" />
          <circle cx="-11" cy="2" r="1.35" />
          <circle cx="-4" cy="1" r="1.45" />
          <circle cx="4" cy="1" r="1.45" />
          <circle cx="11" cy="2" r="1.35" />
          <circle cx="-6" cy="8" r="1.35" />
          <circle cx="0" cy="8.5" r="1.4" />
          <circle cx="6" cy="8" r="1.35" />
        </g>
      </g>
    );
  };

  // LATTICE B: Secondary Paired-Tulip, Bellflower & Acanthus Crown Bouquet (echoing refs 1 & 5)
  const renderTulipCrest = (cx, cy, key) => (
    <g key={key} transform={`translate(${cx}, ${cy})`}>
      {/* Symmetrical sweeping acanthus collar below the tulips */}
      {renderAcanthus(-10, 26, -158, 0.96, 1, FILL_MID, 'tl1')}
      {renderAcanthus(10, 26, 158, 0.96, -1, FILL_MID, 'tr1')}
      {renderAcanthus(-14, -18, -135, 0.78, 1, FILL_DEEP, 'tl2')}
      {renderAcanthus(14, -18, 135, 0.78, -1, FILL_DEEP, 'tr2')}

      {/* Arching tulip stalks */}
      <g fill="none" strokeLinecap="round">
        <path d="M 0,48 C -2,20 -18,0 -34,-14" stroke={INK} strokeWidth="3.8" />
        <path d="M 0,48 C -2,20 -18,0 -34,-14" stroke={FILL_MID} strokeWidth="1.9" />
        <path d="M 0,48 C 2,20 18,0 34,-14" stroke={INK} strokeWidth="3.8" />
        <path d="M 0,48 C 2,20 18,0 34,-14" stroke={FILL_MID} strokeWidth="1.9" />
        <path d="M 0,48 L 0,-56" stroke={INK} strokeWidth="3.2" />
        <path d="M 0,48 L 0,-56" stroke={FILL_MID} strokeWidth="1.5" />
      </g>

      {/* Paired outer carved tulip buds */}
      {renderTulip(-34, -14, -26, 0.98, 1, 'tul_l')}
      {renderTulip(34, -14, 26, 0.98, -1, 'tul_r')}

      {/* Secondary lower outward buds */}
      {renderTulip(-56, 22, -62, 0.74, 1, 'tul_ll')}
      {renderTulip(56, 22, 62, 0.74, -1, 'tul_rr')}

      {/* Central hanging bellflower / pomegranate bud (echoing ref 1 top-center) */}
      <g transform="translate(0, -16)">
        <path
          d="M 0,-18 C -10,-12 -11,2 -6,12 C -2,8 2,8 6,12 C 11,2 10,-12 0,-18 Z"
          fill={FILL_LIGHT}
          stroke={INK}
          strokeWidth="1.35"
        />
        <path d="M 0,-14 L 0,7 M -4,-9 Q -5,0 -3,8 M 4,-9 Q 5,0 3,8" stroke={INK} strokeWidth="0.7" />
      </g>

      {/* Crown wild-rose rosette at apex & base knot */}
      {renderRosette(0, -60, 0.92, 6, 0, FILL_LIGHT, 'crown_top')}
      {renderRosette(0, 44, 0.78, 5, 18, FILL_LIGHT, 'crown_bot')}
      {renderSprig(-68, -28, -155, 0.78, 1, FILL_DEEP, 'tsl')}
      {renderSprig(68, -28, 155, 0.78, -1, FILL_DEEP, 'tsr')}
    </g>
  );

  const latticeA = [
    [160, 190],
    [0, 0],
    [320, 0],
    [0, 380],
    [320, 380],
  ];

  const latticeB = [
    [160, 0],
    [160, 380],
    [0, 190],
    [320, 190],
  ];

  // Seamless periodic C1-continuous S-scroll ogee vine paths across 320x380
  const ogeeVines = [
    'M 0,0 C 0,76 160,114 160,190 C 160,266 0,304 0,380',
    'M 320,0 C 320,76 160,114 160,190 C 160,266 320,304 320,380',
    'M 160,0 C 160,76 0,114 0,190 C 0,266 160,304 160,380',
    'M 160,0 C 160,76 320,114 320,190 C 320,266 160,304 160,380',
  ];

  return (
    <defs>
      {/* Darker 5-Generation Vertical Antique Umber Era Gradient */}
      <linearGradient id={`${idPrefix}-era-grad`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#100D0B" />
        <stop offset="25%" stopColor="#14110E" />
        <stop offset="50%" stopColor="#181410" />
        <stop offset="75%" stopColor="#1C1713" />
        <stop offset="100%" stopColor="#201A15" />
      </linearGradient>

      {/* Subtle Antique Woven-Parchment / Linen Micro-Texture */}
      <pattern
        id={`${idPrefix}-linen`}
        width="12"
        height="12"
        patternUnits="userSpaceOnUse"
      >
        <path d="M0 3 H12 M0 9 H12" stroke="#7A6752" strokeOpacity="0.032" strokeWidth="0.55" />
        <path d="M3 0 V12 M9 0 V12" stroke="#4C4034" strokeOpacity="0.038" strokeWidth="0.55" />
      </pattern>

      {/* Authentic Dense 19th-Century William Morris Engraved Botanical Damask (320x380 Seamless Half-Drop Tile) */}
      <pattern
        id={`${idPrefix}-botanical`}
        width="320"
        height="380"
        patternUnits="userSpaceOnUse"
      >
        <g opacity="0.34">
          {/* Layer 1: Deep Background Shadow Foliage & Interlocking Scrolls (gives rich Morris depth) */}
          <g opacity="0.62">
            {[
              [80, 95, -24, 1],
              [240, 95, 24, -1],
              [80, 285, 24, 1],
              [240, 285, -24, -1],
            ].map(([fx, fy, fa, fl], idx) => (
              <g key={`bgf-${idx}`}>
                {renderAcanthus(fx, fy, fa - 18, 0.9, fl, FILL_BG, `bga-${idx}`)}
                {renderAcanthus(fx, fy, fa + 155, 0.82, -fl, FILL_BG, `bgb-${idx}`)}
              </g>
            ))}
          </g>

          {/* Layer 2: Interlocking Double-Outlined Woodblock S-Scroll Vines with Dotted Inner Vein */}
          <g fill="none" strokeLinecap="round">
            {ogeeVines.map((d, idx) => (
              <g key={`vine-${idx}`}>
                <path d={d} stroke={INK} strokeWidth="6.4" />
                <path d={d} stroke={FILL_MID} strokeWidth="3.6" />
                <path d={d} stroke={INK} strokeWidth="1.05" strokeDasharray="2.2 3.2" opacity="0.72" />
              </g>
            ))}
          </g>

          {/* Layer 3: Diagonal Intersection Filler Rosettes, Spirals & Foliage Sprigs */}
          {[
            [80, 95, 1],
            [240, 95, -1],
            [80, 285, 1],
            [240, 285, -1],
          ].map(([ix, iy, fl], idx) => (
            <g key={`inter-${idx}`}>
              <path
                d={`M ${ix},${iy} C ${ix + 24 * fl},${iy - 22} ${ix + 34 * fl},${iy - 4} ${ix + 20 * fl},${iy + 8} C ${ix + 12 * fl},${iy + 14} ${ix + 8 * fl},${iy + 4} ${ix + 14 * fl},${iy - 1}`}
                fill="none"
                stroke={FILL_MID}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              {renderRosette(ix, iy, 0.72, 5, idx * 24, FILL_LIGHT, `ir-${idx}`)}
              {renderSprig(ix - 18 * fl, iy + 18, fl > 0 ? 128 : 52, 0.78, fl, FILL_DEEP, `is-${idx}`)}
            </g>
          ))}

          {/* Layer 4: Lattice B — Secondary Paired-Tulip & Acanthus Crown Bouquets */}
          {latticeB.map(([cx, cy], idx) => renderTulipCrest(cx, cy, `lb-${idx}`))}

          {/* Layer 5: Lattice A — Hero Engraved Lotus / Sunflower / Artichoke Medallions */}
          {latticeA.map(([cx, cy], idx) => renderHeroMedallion(cx, cy, `la-${idx}`))}
        </g>
      </pattern>

      {/* Deeper Radial Vignette for Foreground Separation */}
      <radialGradient id={`${idPrefix}-vignette`} cx="50%" cy="50%" r="72%">
        <stop offset="34%" stopColor="#000000" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#050403" stopOpacity="0.76" />
      </radialGradient>

      {/* Smoked-Bronze / Espresso Node Radial Fill */}
      <radialGradient id={`${idPrefix}-node-fill`} cx="34%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#32271F" stopOpacity="0.99" />
        <stop offset="56%" stopColor="#1E1814" stopOpacity="0.99" />
        <stop offset="100%" stopColor="#130F0C" stopOpacity="1" />
      </radialGradient>

      {/* Softer Translucent Antique Placeholder Node Radial Fill */}
      <radialGradient id={`${idPrefix}-placeholder-fill`} cx="36%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#241D18" stopOpacity="0.92" />
        <stop offset="100%" stopColor="#130F0D" stopOpacity="0.94" />
      </radialGradient>

      {/* Top-Left Specular Crescent Reflection */}
      <linearGradient id={`${idPrefix}-specular`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F5E6CF" stopOpacity="0.54" />
        <stop offset="55%" stopColor="#C8A97E" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#C8A97E" stopOpacity="0" />
      </linearGradient>

      {/* Subtle Resting Monogram Ambient Glow + Dark Separation Halo */}
      <filter id={`${idPrefix}-glow-rest`} x="-45%" y="-45%" width="190%" height="190%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#050302" floodOpacity="0.82" result="shadow" />
        <feGaussianBlur in="SourceAlpha" stdDeviation="4.5" result="blur" />
        <feFlood floodColor="#C8A97E" floodOpacity="0.26" result="color" />
        <feComposite in="color" in2="blur" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="shadow" />
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* Brighter Champagne Glow on Hover / Select */}
      <filter id={`${idPrefix}-glow-active`} x="-55%" y="-55%" width="210%" height="210%">
        <feDropShadow dx="0" dy="5" stdDeviation="7" floodColor="#040302" floodOpacity="0.88" result="shadow" />
        <feGaussianBlur in="SourceAlpha" stdDeviation="8.5" result="blur" />
        <feFlood floodColor="#E5CBA5" floodOpacity="0.54" result="color" />
        <feComposite in="color" in2="blur" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="shadow" />
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

// ============================================================================
// 6. MAIN FAMILY TREE COMPONENT
// ============================================================================
function FamilyTree() {
  const [familyData, setFamilyData] = useState(
    ENCRYPTED_FAMILY_DATA ? [] : DEFAULT_FAMILY_DATA
  );
  const [isLocked, setIsLocked] = useState(Boolean(ENCRYPTED_FAMILY_DATA));
  const [previewPassword, setPreviewPassword] = useState('');

  // Lock screen state
  const [unlockInput, setUnlockInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  // Tree interaction state
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Search bar state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapperRef = useRef(null);

  // Privacy & Lock modal state
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [privacyTab, setPrivacyTab] = useState('preview'); // 'preview' | 'encrypt'
  const [encPassword, setEncPassword] = useState('');
  const [encOutput, setEncOutput] = useState('');
  const [encrypting, setEncrypting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [testPass, setTestPass] = useState('');

  // Pan & Zoom state + bulletproof refs
  const containerRef = useRef(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.45 });
  const transformRef = useRef(transform);
  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);

  const dragRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    origTx: 0,
    origTy: 0,
    moved: false,
  });

  const touchPointersRef = useRef(new Map());
  const pinchRef = useRef({
    active: false,
    dist: 0,
    scale: 1,
    cx: 0,
    cy: 0,
    tx: 0,
    ty: 0,
  });

  const resetAllDragState = useCallback(() => {
    dragRef.current.active = false;
    dragRef.current.pointerId = null;
    pinchRef.current.active = false;
    touchPointersRef.current.clear();
    setIsDragging(false);
  }, []);

  // Unconditional global safety listeners so canvas NEVER sticks to cursor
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

  // Reset drag state whenever drawer or modal opens
  useEffect(() => {
    if (selectedId || privacyOpen) {
      resetAllDragState();
    }
  }, [selectedId, privacyOpen, resetAllDragState]);

  const peopleById = useMemo(() => {
    const map = {};
    familyData.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [familyData]);

  // Fit entire 5-generation tree comfortably into viewport
  const fitToView = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    if (!width || !height) return;

    const padX = 36;
    const padY = 74;
    const scaleX = (width - padX * 2) / CANVAS_W;
    const scaleY = (height - padY * 2) / CANVAS_H;
    const scale = Math.max(0.22, Math.min(1.05, Math.min(scaleX, scaleY)));
    const x = (width - CANVAS_W * scale) / 2;
    const y = (height - CANVAS_H * scale) / 2 + 18;
    setTransform({ x, y, scale });
  }, []);

  useEffect(() => {
    if (!isLocked) {
      fitToView();
      window.addEventListener('resize', fitToView);
      return () => window.removeEventListener('resize', fitToView);
    }
  }, [isLocked, fitToView]);

  // Smoothly pan & zoom to a specific person
  const focusPerson = useCallback(
    (id, openDrawer = false) => {
      const person = peopleById[id];
      const el = containerRef.current;
      if (!person || !el) return;
      resetAllDragState();
      const { width, height } = el.getBoundingClientRect();
      const targetScale = Math.max(0.76, Math.min(1.02, width < 768 ? 0.82 : 0.92));
      const drawerOffset = (openDrawer || selectedId) && width >= 1024 ? 205 : 0;
      const x = (width - drawerOffset) / 2 - person.x * targetScale;
      const y = height / 2 - person.y * targetScale;
      setTransform({ x, y, scale: targetScale });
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
        if (privacyOpen) setPrivacyOpen(false);
        else if (searchFocused) setSearchFocused(false);
        else if (selectedId) setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [privacyOpen, searchFocused, selectedId]);

  // Cursor-anchored continuous zoom
  const zoomAt = useCallback((factor, clientX, clientY) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    setTransform((prev) => {
      const nextScale = Math.max(0.22, Math.min(2.4, prev.scale * factor));
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        x: px - (px - prev.x) * ratio,
        y: py - (py - prev.y) * ratio,
      };
    });
  }, []);

  // Calm, normalized touchpad & mouse wheel zooming
  useEffect(() => {
    const el = containerRef.current;
    if (!el || isLocked) return;
    const onWheel = (e) => {
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= 300;

      const clampedDelta = Math.max(-60, Math.min(60, dy));
      const factor = Math.exp(-clampedDelta * 0.0022);
      zoomAt(factor, e.clientX, e.clientY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt, isLocked]);

  // Bulletproof pointer down / move / up handlers (supports mouse pan + 2-finger touch pinch)
  const handlePointerDown = (e) => {
    if (e.target.closest('[data-ui-control="true"]')) return;

    if (e.pointerType === 'touch') {
      touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPointersRef.current.size === 2) {
        dragRef.current.active = false;
        setIsDragging(false);
        const pts = Array.from(touchPointersRef.current.values());
        pinchRef.current = {
          active: true,
          dist: Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
          scale: transformRef.current.scale,
          cx: (pts[0].x + pts[1].x) / 2,
          cy: (pts[0].y + pts[1].y) / 2,
          tx: transformRef.current.x,
          ty: transformRef.current.y,
        };
        return;
      }
    }

    // Mouse: strictly primary button only
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origTx: transformRef.current.x,
      origTy: transformRef.current.y,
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
          0.22,
          Math.min(2.4, pinchRef.current.scale * (dist / pinchRef.current.dist))
        );
        const ratio = nextScale / pinchRef.current.scale;
        setTransform({
          scale: nextScale,
          x: px - (px - pinchRef.current.tx) * ratio,
          y: py - (py - pinchRef.current.ty) * ratio,
        });
        return;
      }
    }

    if (!dragRef.current.active) return;

    // CRITICAL GUARD: if primary mouse button is not actively held down, cancel immediately
    if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
      setIsDragging(false);
      return;
    }

    if (dragRef.current.pointerId !== null && e.pointerId !== dragRef.current.pointerId) {
      return;
    }

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
    }

    setTransform((prev) => ({
      ...prev,
      x: dragRef.current.origTx + dx,
      y: dragRef.current.origTy + dy,
    }));
  };

  const handlePointerUp = (e) => {
    if (e.pointerType === 'touch') {
      touchPointersRef.current.delete(e.pointerId);
      if (touchPointersRef.current.size < 2) {
        pinchRef.current.active = false;
      }
    }
    if (dragRef.current.pointerId === e.pointerId || e.pointerType === 'mouse') {
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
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

  // Filtered search results (searches name, maiden/birth/former name, and lineageTag)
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

  // Unlock handler
  const handleUnlockSubmit = async (e) => {
    e.preventDefault();
    setUnlockError('');
    if (ENCRYPTED_FAMILY_DATA) {
      setUnlocking(true);
      try {
        const decrypted = await decryptFamilyDataset(ENCRYPTED_FAMILY_DATA, unlockInput);
        setFamilyData(decrypted);
        setIsLocked(false);
        setUnlockInput('');
      } catch {
        setUnlockError('Incorrect password. Decryption failed.');
      } finally {
        setUnlocking(false);
      }
    } else {
      const expected = previewPassword || 'santo';
      if (unlockInput === expected) {
        setIsLocked(false);
        setUnlockInput('');
      } else {
        setUnlockError(`Incorrect password. Expected "${expected}" for this preview.`);
      }
    }
  };

  // Encrypt handler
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

  const formatPartnerStatus = (status) => {
    if (status === 'married') return 'Married';
    if (status === 'divorced') return 'Divorced';
    return 'Former';
  };

  // ============================================================================
  // 7. VINTAGE-WALLPAPER PASSWORD LOCK GATE
  // ============================================================================
  if (isLocked) {
    return (
      <div className="min-h-screen w-screen relative overflow-hidden flex items-center justify-center p-6 select-none bg-[#171310] text-[#efeae4]">
        <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <VintageWallpaperDefs idPrefix="lock" />
          <rect width="100%" height="100%" fill="url(#lock-era-grad)" />
          <rect width="100%" height="100%" fill="url(#lock-linen)" />
          <rect width="100%" height="100%" fill="url(#lock-botanical)" />
          <rect width="100%" height="100%" fill="url(#lock-vignette)" />
        </svg>

        <div
          className="relative z-10 w-full max-w-md rounded-2xl p-8 border shadow-2xl backdrop-blur-xl"
          style={{
            background:
              'linear-gradient(155deg, rgba(35,28,23,0.92) 0%, rgba(20,16,13,0.96) 100%)',
            borderColor: 'rgba(200,169,126,0.24)',
            boxShadow:
              '0 28px 70px rgba(0,0,0,0.7), inset 0 1px 0 rgba(245,230,207,0.12)',
          }}
        >
          <div className="flex items-center justify-between mb-6">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                window.location.hash = '';
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[#a89684] hover:text-[#efeae4] transition-colors"
            >
              <Icon.ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Portfolio</span>
            </a>
            <div className="w-9 h-9 rounded-full flex items-center justify-center bg-[#231C17] border border-[#c8a97e]/30 text-[#e5cba5]">
              <Icon.Lock className="w-4 h-4" />
            </div>
          </div>

          <h1 className="text-2xl font-serif tracking-wide text-[#f3ece4] mb-1">
            Family Tree
          </h1>
          <div className="text-[11px] uppercase tracking-[0.18em] text-[#b69468] mb-3">
            Santo · Biagini · Bodmer
          </div>
          <p className="text-xs sm:text-sm text-[#a89684] leading-relaxed mb-6">
            This private genealogy archive is encrypted. Enter the family password to
            decrypt and view the tree in memory.
          </p>

          <form onSubmit={handleUnlockSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#a89684] mb-1.5">
                Family Password
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9b8269]">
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
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#14100D] border border-[#c8a97e]/30 text-sm text-[#f3ece4] placeholder-[#7a6b5d] focus:outline-none focus:border-[#e5cba5] transition-colors"
                />
              </div>
              {unlockError && (
                <p className="text-xs text-amber-300/90 mt-2">{unlockError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={unlocking}
              className="w-full py-2.5 rounded-xl text-sm font-medium tracking-wide transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, #e5cba5 0%, #b69468 100%)',
                color: '#171310',
              }}
            >
              <Icon.Unlock className="w-4 h-4" />
              <span>{unlocking ? 'Decrypting…' : 'Unlock Archive'}</span>
            </button>
          </form>

          {!ENCRYPTED_FAMILY_DATA && (
            <div className="mt-5 pt-4 border-t border-[#c8a97e]/15 flex items-center justify-between text-xs text-[#9b8269]">
              <span>Preview mode</span>
              <button
                onClick={() => {
                  setIsLocked(false);
                  setUnlockInput('');
                  setUnlockError('');
                }}
                className="text-[#e5cba5] hover:underline cursor-pointer"
              >
                Quick Unlock
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // 8. INTERACTIVE FAMILY TREE VIEW
  // ============================================================================
  return (
    <div className="h-screen w-screen overflow-hidden relative select-none flex flex-col bg-[#171310] text-[#efeae4]">
      {/* MINIMALIST DARK GLASS TOP HUD */}
      <header
        data-ui-control="true"
        className="absolute top-0 left-0 right-0 z-20 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2.5 pointer-events-none"
      >
        {/* Left: Back + Title */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              window.location.hash = '';
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs text-[#c8b5a2] hover:text-[#f5efe8] hover:border-[#e5cba5]/40 transition-all backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(23, 19, 16, 0.84)',
              borderColor: 'rgba(200, 169, 126, 0.2)',
            }}
          >
            <Icon.ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Portfolio</span>
          </a>

          <div
            className="px-3.5 py-1.5 rounded-xl border backdrop-blur-md flex items-baseline gap-2.5"
            style={{
              backgroundColor: 'rgba(23, 19, 16, 0.84)',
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

        {/* Right: Search + Navigation + Zoom + Privacy & Lock */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Quick Person Search Dropdown */}
          <div ref={searchWrapperRef} className="relative">
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-xl border backdrop-blur-md transition-colors"
              style={{
                backgroundColor: 'rgba(23, 19, 16, 0.86)',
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
                  backgroundColor: 'rgba(25, 20, 17, 0.96)',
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
              backgroundColor: 'rgba(23, 19, 16, 0.84)',
              borderColor: 'rgba(200, 169, 126, 0.22)',
            }}
          >
            <button
              onClick={() => focusPerson('joel', false)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[#e5cba5] hover:bg-[#2a221d] hover:text-[#f5efe8] transition-colors cursor-pointer"
              title="Center on Joel"
            >
              <Icon.Crosshair className="w-3.5 h-3.5" />
              <span>Center on Joel</span>
            </button>
            <button
              onClick={fitToView}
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
              backgroundColor: 'rgba(23, 19, 16, 0.84)',
              borderColor: 'rgba(200, 169, 126, 0.22)',
            }}
          >
            <button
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
            <span className="text-[11px] text-[#b5a392] tabular-nums w-10 text-center">
              {Math.round(transform.scale * 100)}%
            </span>
            <button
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

          {/* Privacy & Lock */}
          <button
            onClick={() => {
              resetAllDragState();
              setPrivacyOpen(true);
              setEncOutput('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium text-[#e5cba5] hover:text-[#f5efe8] hover:border-[#e5cba5]/45 transition-all backdrop-blur-md cursor-pointer"
            style={{
              backgroundColor: 'rgba(29, 23, 19, 0.88)',
              borderColor: 'rgba(200, 169, 126, 0.24)',
            }}
          >
            <Icon.Shield className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Privacy &amp; Lock</span>
          </button>
        </div>
      </header>

      {/* INTERACTIVE VECTOR CANVAS */}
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
        className={`flex-1 w-full h-full select-none touch-none ${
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
          <VintageWallpaperDefs idPrefix="tree" />

          {/* Era Gradient + Woven Linen + Organic Vintage Botanical Wallpaper + Vignette */}
          <rect width="100%" height="100%" fill="url(#tree-era-grad)" />
          <rect width="100%" height="100%" fill="url(#tree-linen)" />
          <rect width="100%" height="100%" fill="url(#tree-botanical)" />
          <rect width="100%" height="100%" fill="url(#tree-vignette)" />

          {/* Pan / Zoom World Group */}
          <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}>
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
              const baseOpacity = isMarried ? 0.72 : 0.52;
              const lineOpacity = activeId
                ? isPartnerLit
                  ? 0.95
                  : 0.16
                : baseOpacity;

              return (
                <g key={u.id} style={{ transition: 'opacity 200ms ease' }}>
                  {/* Subtle dark backing casing so golden partner bar stands out over vintage wallpaper */}
                  <line
                    x1={leftX}
                    y1={unionY}
                    x2={rightX}
                    y2={unionY}
                    stroke="#0A0806"
                    strokeOpacity={activeId ? (isPartnerLit ? 0.8 : 0.25) : 0.72}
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

                  {/* Midpoint marker: dot for married, subtle double-slash // for divorced */}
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
                        ? 0.92
                        : 0.14
                      : 0.58;

                    return (
                      <g>
                        {/* Dark backing casing under parent-to-child orthogonal branches */}
                        <g
                          stroke="#0A0806"
                          strokeOpacity={activeId ? (anyChildLit ? 0.78 : 0.2) : 0.68}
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
                                activeId ? (kidLit ? 0.95 : 0.14) : 0.58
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

            {/* STRICTLY NAME-ONLY CIRCULAR GLOWING NODES */}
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
                ? 'rgba(236, 206, 162, 0.84)'
                : person.isPlaceholder
                ? 'rgba(200, 169, 126, 0.34)'
                : 'rgba(200, 169, 126, 0.56)';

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
                    transition: 'opacity 200ms ease',
                  }}
                >
                  <g
                    style={{
                      transform: isLit ? 'scale(1.06)' : 'scale(1)',
                      transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {/* Main Circular Node */}
                    <circle
                      cx={0}
                      cy={0}
                      r={NODE_R + 5}
                      fill="#0B0907"
                      fillOpacity={0.55}
                      pointerEvents="none"
                    />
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
                      strokeOpacity={isLit ? 0.25 : person.isSelf ? 0.2 : 0.1}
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
                        fontSize="14"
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
                              ? '10.6'
                              : person.nodeLines[1].length > 11
                              ? '12'
                              : '13.2'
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
                              ? '10.6'
                              : person.nodeLines[1].length > 11
                              ? '11.4'
                              : '13.2'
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
        className="absolute bottom-5 left-5 z-10 hidden sm:flex items-center gap-4 px-3.5 py-2 rounded-xl border backdrop-blur-md text-[11px] text-[#a89684]"
        style={{
          backgroundColor: 'rgba(23, 19, 16, 0.84)',
          borderColor: 'rgba(200, 169, 126, 0.18)',
        }}
      >
        <div className="flex items-center gap-2">
          <span className="inline-block w-5 h-[1.5px] bg-[#b69468]" />
          <span>Married</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block w-5 border-t border-dashed border-[#b69468]" />
          <span>Divorced / Former</span>
        </div>
      </div>

      {/* MOBILE BOTTOM-RIGHT QUICK CONTROLS */}
      <div
        data-ui-control="true"
        className="absolute bottom-5 right-5 z-10 flex md:hidden items-center gap-1 p-1.5 rounded-xl border backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(23, 19, 16, 0.86)',
          borderColor: 'rgba(200, 169, 126, 0.22)',
        }}
      >
        <button
          onClick={fitToView}
          className="p-2 rounded-lg text-[#c8b5a2] hover:bg-[#2a221d] hover:text-[#f5efe8] transition-colors cursor-pointer"
          title="Fit All"
          aria-label="Fit All"
        >
          <Icon.Fit className="w-4 h-4" />
        </button>
        <button
          onClick={() => focusPerson('joel', false)}
          className="p-2 rounded-lg text-[#e5cba5] hover:bg-[#2a221d] hover:text-[#f5efe8] transition-colors cursor-pointer"
          title="Center on Joel"
          aria-label="Center on Joel"
        >
          <Icon.Crosshair className="w-4 h-4" />
        </button>
      </div>

      {/* ====================================================================
          9. IDENTICAL CHRONOLOGICAL BIO DRAWER
      ==================================================================== */}
      {selectedPerson && (
        <aside
          data-ui-control="true"
          className="fixed inset-x-0 bottom-0 sm:inset-y-0 sm:left-auto sm:right-0 z-30 w-full sm:w-[410px] max-h-[85vh] sm:max-h-none flex flex-col border-t sm:border-t-0 sm:border-l rounded-t-2xl sm:rounded-none shadow-2xl backdrop-blur-2xl"
          style={{
            background:
              'linear-gradient(180deg, rgba(35, 28, 23, 0.96) 0%, rgba(20, 16, 13, 0.98) 100%)',
            borderColor: 'rgba(200, 169, 126, 0.24)',
          }}
        >
          {/* 1. Header */}
          <div className="p-6 pb-5 border-b border-[#c8a97e]/15 relative">
            <button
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
                Born – Status:{' '}
                <strong className="font-medium text-[#f5efe8]">
                  {selectedPerson.birthDate || 'Unknown'}
                  {selectedPerson.deceased ? ' – Deceased' : ''}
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

            {/* Section 1: Geographic History (Chronological) */}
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
                <p className="text-xs text-[#7f6e5f] italic">
                  To be added
                </p>
              )}
            </section>

            {/* Section 2: Personal & Career History (Chronological) */}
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
                <p className="text-xs text-[#7f6e5f] italic">
                  To be added
                </p>
              )}
            </section>

            {selectedPerson.isPlaceholder && (
              <div className="pt-4 border-t border-[#c8a97e]/15 text-[11px] text-[#8e7a67] italic">
                Placeholder profile — fields are ready to be filled in as family research
                progresses.
              </div>
            )}
          </div>
        </aside>
      )}

      {/* ====================================================================
          10. PRIVACY & LOCK MODAL (2-TAB: PREVIEW LOCK SCREEN + ENCRYPT FOR GITHUB)
      ==================================================================== */}
      {privacyOpen && (
        <div
          data-ui-control="true"
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl"
            style={{
              background:
                'linear-gradient(160deg, rgba(35,28,23,0.98) 0%, rgba(20,16,13,0.99) 100%)',
              borderColor: 'rgba(200,169,126,0.24)',
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Icon.Shield className="w-4 h-4 text-[#e5cba5]" />
                <h3 className="text-base font-serif text-[#f5efe8]">
                  Privacy &amp; Password Protection
                </h3>
              </div>
              <button
                onClick={() => setPrivacyOpen(false)}
                className="p-1.5 rounded-lg text-[#a89684] hover:text-[#f5efe8] cursor-pointer"
                aria-label="Close modal"
              >
                <Icon.X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 p-1 rounded-xl bg-[#14100D] border border-[#c8a97e]/15 mb-5">
              <button
                onClick={() => setPrivacyTab('preview')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  privacyTab === 'preview'
                    ? 'bg-[#282019] text-[#f5efe8]'
                    : 'text-[#9e8873] hover:text-[#e5cba5]'
                }`}
              >
                Preview Lock Screen
              </button>
              <button
                onClick={() => setPrivacyTab('encrypt')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  privacyTab === 'encrypt'
                    ? 'bg-[#282019] text-[#f5efe8]'
                    : 'text-[#9e8873] hover:text-[#e5cba5]'
                }`}
              >
                Encrypt for GitHub
              </button>
            </div>

            {privacyTab === 'preview' ? (
              <div className="space-y-4">
                <p className="text-xs text-[#b5a392] leading-relaxed">
                  Test the vintage-wallpaper password gate screen that visitors will see at{' '}
                  <code className="text-[#e5cba5]">joelsanto.ch/#family</code>.
                </p>
                <input
                  type="password"
                  value={testPass}
                  onChange={(e) => setTestPass(e.target.value)}
                  placeholder='Optional test password (defaults to "santo")'
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#14100D] border border-[#c8a97e]/30 text-xs text-[#f5efe8] placeholder-[#7a6b5d] focus:outline-none focus:border-[#e5cba5]"
                />
                <button
                  onClick={() => {
                    setPreviewPassword(testPass.trim() || 'santo');
                    setPrivacyOpen(false);
                    setIsLocked(true);
                  }}
                  className="w-full py-2.5 rounded-xl text-xs font-medium cursor-pointer flex items-center justify-center gap-2"
                  style={{
                    background: 'linear-gradient(135deg, #e5cba5 0%, #b69468 100%)',
                    color: '#171310',
                  }}
                >
                  <Icon.Lock className="w-3.5 h-3.5" />
                  <span>Open Lock Screen Preview</span>
                </button>
              </div>
            ) : (
              <div>
                <p className="text-xs text-[#b5a392] leading-relaxed mb-4">
                  Encrypts your 49-person family dataset locally in your browser using{' '}
                  <strong className="text-[#f5efe8]">
                    PBKDF2 (200,000 iterations) + AES-256-GCM
                  </strong>
                  . Paste the generated block into{' '}
                  <code className="text-[#e5cba5]">FamilyTree.jsx</code> and clear{' '}
                  <code className="text-[#e5cba5]">DEFAULT_FAMILY_DATA</code> to{' '}
                  <code className="text-[#e5cba5]">[]</code> before pushing to GitHub.
                </p>

                <form onSubmit={handleEncrypt} className="flex gap-2 mb-4">
                  <input
                    type="password"
                    value={encPassword}
                    onChange={(e) => setEncPassword(e.target.value)}
                    placeholder="Choose your family password..."
                    className="flex-1 px-3.5 py-2 rounded-xl bg-[#14100D] border border-[#c8a97e]/30 text-xs text-[#f5efe8] placeholder-[#7a6b5d] focus:outline-none focus:border-[#e5cba5]"
                  />
                  <button
                    type="submit"
                    disabled={encrypting || !encPassword.trim()}
                    className="px-4 py-2 rounded-xl text-xs font-medium transition-opacity disabled:opacity-45 cursor-pointer"
                    style={{
                      background: 'linear-gradient(135deg, #e5cba5 0%, #b69468 100%)',
                      color: '#171310',
                    }}
                  >
                    {encrypting ? 'Encrypting…' : 'Encrypt'}
                  </button>
                </form>

                {encOutput && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#a89684]">
                      <span>Ready to paste into FamilyTree.jsx</span>
                      <button
                        onClick={handleCopyEncrypted}
                        className="inline-flex items-center gap-1 text-[#e5cba5] hover:text-[#f5efe8] cursor-pointer"
                      >
                        {copied ? (
                          <Icon.Check className="w-3.5 h-3.5" />
                        ) : (
                          <Icon.Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copied ? 'Copied!' : 'Copy Encrypted Block'}</span>
                      </button>
                    </div>
                    <pre className="p-3 rounded-xl bg-[#100D0B] border border-[#c8a97e]/20 text-[10px] text-[#e5cba5] overflow-x-auto max-h-44 leading-relaxed">
                      {encOutput}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export { FamilyTree };

export default function App() {
  return <FamilyTree />;
}