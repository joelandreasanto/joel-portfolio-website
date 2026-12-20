/* ============================================================================
   TOURIST TRAP — ANTIQUE ATLAS MAP (for the brass-meridian globe)
   Coarse continent outlines as [longitude, latitude] rings, painted onto an
   equirectangular parchment canvas with sepia ink, a graticule and old-style
   region names. Deliberately hand-drawn and approximate, like an old atlas.
   ============================================================================ */

import { makeCanvas } from '../textures.js';

const LANDS = [
  // North America
  [[-168, 66], [-162, 70], [-140, 70], [-125, 70], [-110, 73], [-95, 72], [-82, 73], [-80, 63], [-90, 58], [-82, 55], [-78, 52], [-65, 60], [-60, 55], [-55, 50], [-66, 45], [-70, 42], [-75, 38], [-76, 35], [-81, 31], [-80, 26], [-83, 29], [-90, 30], [-97, 27], [-97, 21], [-94, 18], [-88, 15], [-83, 9], [-78, 8], [-80, 7], [-86, 11], [-92, 14], [-98, 16], [-105, 20], [-110, 24], [-112, 30], [-115, 31], [-117, 33], [-121, 35], [-124, 40], [-124, 47], [-130, 54], [-138, 59], [-146, 61], [-152, 59], [-158, 57], [-165, 60]],
  // Greenland
  [[-50, 60], [-42, 60], [-20, 70], [-18, 77], [-30, 83], [-55, 82], [-70, 78], [-60, 74], [-55, 68]],
  // Iceland
  [[-24, 64], [-14, 64], [-15, 66], [-22, 66]],
  // South America
  [[-80, 9], [-75, 11], [-63, 11], [-52, 5], [-35, -5], [-35, -10], [-39, -15], [-41, -22], [-48, -26], [-53, -34], [-58, -38], [-62, -41], [-65, -45], [-68, -52], [-72, -54], [-75, -50], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -6], [-80, 1], [-78, 3]],
  // Eurasia
  [[-10, 36], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [8, 57], [5, 61], [10, 64], [15, 68], [22, 70], [30, 70], [40, 67], [45, 68], [60, 69], [70, 73], [80, 73], [95, 76], [105, 78], [115, 74], [130, 72], [140, 72], [150, 71], [160, 70], [170, 70], [180, 68], [180, 65], [170, 60], [163, 58], [162, 52], [156, 51], [143, 59], [137, 54], [140, 48], [132, 43], [129, 35], [126, 37], [122, 40], [121, 32], [118, 25], [110, 21], [108, 16], [109, 11], [105, 9], [100, 13], [100, 7], [103, 1], [98, 8], [98, 16], [94, 17], [90, 22], [86, 20], [80, 15], [78, 8], [73, 16], [72, 21], [67, 25], [62, 25], [57, 26], [56, 24], [59, 22], [55, 17], [52, 16], [45, 13], [43, 15], [39, 21], [35, 28], [34, 31], [36, 36], [30, 36], [27, 37], [26, 40], [23, 38], [22, 37], [19, 40], [18, 42], [13, 45], [16, 41], [12, 38], [10, 44], [7, 44], [3, 43], [-1, 38], [-5, 36]],
  // Great Britain and Ireland
  [[-5, 50], [1, 51], [2, 53], [-2, 56], [-3, 58], [-6, 58], [-5, 55], [-3, 54], [-5, 52]],
  [[-10, 52], [-6, 52], [-6, 55], [-8, 55], [-10, 54]],
  // Africa and Madagascar
  [[-17, 15], [-17, 21], [-13, 27], [-10, 30], [-6, 35], [10, 37], [11, 33], [20, 31], [25, 32], [32, 31], [34, 28], [38, 22], [43, 12], [51, 12], [51, 10], [48, 5], [42, -1], [40, -10], [40, -16], [35, -20], [35, -25], [32, -29], [28, -33], [20, -35], [18, -32], [15, -27], [12, -18], [13, -12], [9, -1], [9, 4], [5, 5], [-2, 5], [-8, 4], [-13, 8], [-16, 12]],
  [[44, -12], [50, -15], [48, -25], [44, -24], [43, -17]],
  // Japan, Sumatra, Borneo, New Guinea
  [[130, 31], [132, 34], [136, 34], [140, 35], [141, 38], [142, 42], [145, 44], [141, 45], [140, 41], [139, 38], [136, 37], [133, 35], [130, 33]],
  [[95, 5], [98, 4], [104, -2], [106, -6], [102, -4], [96, 2]],
  [[109, 1], [111, 2], [117, 7], [119, 5], [116, -4], [110, -3]],
  [[131, -1], [141, -3], [150, -10], [143, -9], [138, -8], [132, -4]],
  // Australia and New Zealand
  [[114, -22], [122, -18], [129, -15], [136, -12], [137, -16], [141, -12], [143, -14], [146, -19], [150, -23], [153, -28], [151, -34], [146, -39], [141, -38], [138, -35], [132, -32], [124, -34], [115, -34], [113, -26]],
  [[172, -34], [175, -37], [178, -38], [176, -41], [172, -41], [173, -44], [170, -46], [167, -46], [171, -42], [174, -39]],
  // Antarctica
  [[-180, -72], [-140, -74], [-100, -71], [-60, -64], [-58, -70], [-20, -72], [20, -69], [60, -67], [100, -66], [140, -67], [180, -72], [180, -90], [-180, -90]],
];

const LABELS = [
  ['AMERICA SEPT.', -100, 45],
  ['AMERICA MERID.', -60, -15],
  ['EUROPA', 15, 52],
  ['AFRICA', 18, 5],
  ['ASIA', 90, 50],
  ['OCEANIA', 135, -26],
  ['MARE PACIFICUM', -140, 5],
  ['OCEANUS ATLANTICUS', -38, 25],
  ['MARE INDICUM', 75, -20],
];

/** Paints the parchment atlas (equirectangular, 2:1). */
export function paintAtlas(width = 1024) {
  const W = width;
  const H = width / 2;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const x = (lon) => ((lon + 180) / 360) * W;
  const y = (lat) => ((90 - lat) / 180) * H;

  // Aged parchment sea with a soft vignette.
  const sea = ctx.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#c9b07a');
  sea.addColorStop(0.5, '#dcc796');
  sea.addColorStop(1, '#c4a872');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, W, H);

  // Graticule.
  ctx.strokeStyle = 'rgba(92,64,30,0.35)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    ctx.beginPath();
    ctx.moveTo(x(lon), 0);
    ctx.lineTo(x(lon), H);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    ctx.beginPath();
    ctx.moveTo(0, y(lat));
    ctx.lineTo(W, y(lat));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(140,40,30,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, y(0));
  ctx.lineTo(W, y(0));
  ctx.stroke();

  // Lands: sepia fill, hatched coast shadow, inked outline.
  for (const ring of LANDS) {
    ctx.beginPath();
    ring.forEach(([lon, lat], i) => (i ? ctx.lineTo(x(lon), y(lat)) : ctx.moveTo(x(lon), y(lat))));
    ctx.closePath();
    ctx.fillStyle = '#b48d58';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(120,88,48,0.35)';
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#4e3418';
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(70,46,20,0.85)';
  ctx.textAlign = 'center';
  for (const [text, lon, lat] of LABELS) {
    const sea = text.startsWith('MARE') || text.startsWith('OCEANUS');
    ctx.font = `${sea ? 'italic 500' : '700'} ${sea ? 13 : 17}px Georgia, "Times New Roman", serif`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = sea ? '2px' : '4px';
    ctx.fillText(text, x(lon), y(lat));
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  // A small compass rose cartouche in the South Atlantic.
  const cx = x(-25);
  const cy = y(-38);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#4e3418';
  ctx.fillStyle = '#7a5428';
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 ? 12 : 26;
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(4, 0);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  return canvas;
}
