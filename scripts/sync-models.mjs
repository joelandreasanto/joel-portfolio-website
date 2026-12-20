#!/usr/bin/env node
/* ============================================================================
   TOURIST TRAP — SYNC .GLB MODELS INTO THE MANIFEST (Patch 3)

     npm run models:sync              (Windows PowerShell: npm.cmd run models:sync)
     npm run models:sync -- --dry-run (show what would change, write nothing)

   Scans public/models/landmarks/, public/models/foliage/ and
   public/models/props/ for .glb files and rewrites public/models/manifest.json
   so every file is listed under the id it belongs to:

   • A file matches an id by its name, ignoring case, spaces, "-" and "_" and
     accents: sagrada_familia.glb, Sagrada-Familia.glb and "sagrada familia.glb"
     all match the landmark sagrada_familia; statue_of_liberty.glb matches
     statue-of-liberty. A landmark's short or full name works too
     (great_wall_of_china.glb, cristo_redentor.glb).
   • Entries you tuned by hand keep their overrides (rotationOffsetY,
     targetHeight, scale) as long as their file is still there.
   • Entries whose file has gone are dropped; files that match no id are
     reported and left out.
   • At the end it prints which ids have a sculpted model and which still
     use the procedural fallback.

   Ids: landmarks from src/tourist-trap/data/landmarks.js, foliage species
   and tile props from src/tourist-trap/world/models/modelIds.js.
   ============================================================================ */

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANDMARKS } from '../src/tourist-trap/data/landmarks.js';
import { FOLIAGE_IDS, PROP_IDS } from '../src/tourist-trap/world/models/modelIds.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MODELS = join(ROOT, 'public', 'models');
const MANIFEST = join(MODELS, 'manifest.json');
const DRY = process.argv.includes('--dry-run');
const OVERRIDES = ['rotationOffsetY', 'targetHeight', 'scale'];

/** "Sagrada_Família.glb" → "sagradafamilia" (case, separators, accents and the extension ignored). */
const norm = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.glb$/, '')
    .replace(/[^a-z0-9]/g, '');

const SECTIONS = [
  {
    key: 'landmarks',
    folder: 'landmarks',
    ids: LANDMARKS.map((l) => l.id),
    aliases: (id) => {
      const l = LANDMARKS.find((x) => x.id === id);
      return [id, l?.short, l?.name].filter(Boolean);
    },
  },
  { key: 'foliage', folder: 'foliage', ids: FOLIAGE_IDS, aliases: (id) => [id] },
  { key: 'props', folder: 'props', ids: PROP_IDS, aliases: (id) => [id] },
];

function readManifest() {
  if (!existsSync(MANIFEST)) return {};
  try {
    return JSON.parse(readFileSync(MANIFEST, 'utf8'));
  } catch (err) {
    console.error(`✖ ${relative(ROOT, MANIFEST)} is not valid JSON (${err.message}). Fix or delete it, then run again.`);
    process.exit(1);
  }
}

const fileOf = (entry) => (typeof entry === 'string' ? entry : entry?.file);

function listGlb(folder) {
  const dir = join(MODELS, folder);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.toLowerCase().endsWith('.glb'))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b));
}

const old = readManifest();
const next = {};
const report = [];
let changes = 0;

for (const section of SECTIONS) {
  const files = listGlb(section.folder);
  const present = new Set(files);
  const before = old[section.key] && typeof old[section.key] === 'object' ? old[section.key] : {};
  const out = {};
  const notes = [];

  // Name → id lookup (ids win over names when they clash).
  const byName = new Map();
  for (const id of section.ids) for (const alias of section.aliases(id).slice(1)) if (!byName.has(norm(alias))) byName.set(norm(alias), id);
  for (const id of section.ids) byName.set(norm(id), id);

  // 1. Keep hand-made entries whose file is still there (with their overrides).
  const claimed = new Set();
  for (const [id, entry] of Object.entries(before)) {
    const file = fileOf(entry);
    if (!file || !present.has(file)) {
      notes.push(`  − ${id}: ${file ? `${file} is gone` : 'no file'}, entry removed (procedural again)`);
      changes += 1;
      continue;
    }
    if (!section.ids.includes(id)) notes.push(`  ! ${id}: not a known ${section.key} id, kept as you wrote it`);
    out[id] = entry;
    claimed.add(file);
  }

  // 2. Add every other file under the id its name matches.
  for (const file of files) {
    if (claimed.has(file)) continue;
    const id = byName.get(norm(file));
    if (!id) {
      notes.push(`  ? ${section.folder}/${file}: matches no ${section.key} id, skipped (rename it to an id)`);
      continue;
    }
    if (out[id]) {
      notes.push(`  ! ${section.folder}/${file}: ${id} already uses ${fileOf(out[id])}, skipped`);
      continue;
    }
    out[id] = file;
    claimed.add(file);
    notes.push(`  + ${id} ← ${section.folder}/${file}`);
    changes += 1;
  }

  // Overrides keep their type; anything else in an entry is dropped by the loader anyway.
  for (const [id, entry] of Object.entries(out)) {
    if (typeof entry !== 'object') continue;
    const clean = { file: entry.file };
    for (const k of OVERRIDES) if (typeof entry[k] === 'number' && Number.isFinite(entry[k])) clean[k] = entry[k];
    out[id] = Object.keys(clean).length === 1 ? clean.file : clean;
  }

  next[section.key] = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
  report.push({ section, active: Object.keys(next[section.key]), notes, files: files.length });
}

// Anything else the manifest carried (future sections) is kept untouched.
for (const [key, value] of Object.entries(old)) if (!(key in next)) next[key] = value;

const text = `${JSON.stringify(next, null, 2)}\n`;
const unchanged = existsSync(MANIFEST) && readFileSync(MANIFEST, 'utf8').replace(/\r\n/g, '\n') === text;
if (!DRY && !unchanged) writeFileSync(MANIFEST, text);

console.log(`\nTourist Trap models · ${relative(ROOT, MANIFEST)}${DRY ? ' (dry run, nothing written)' : unchanged ? ' (already up to date)' : ' updated'}\n`);
for (const { section, active, notes, files } of report) {
  const fallback = section.ids.filter((id) => !active.includes(id));
  console.log(`${section.key.padEnd(9)} ${String(active.length).padStart(2)} sculpted · ${String(fallback.length).padStart(2)} procedural · ${files} .glb in public/models/${section.folder}/`);
  for (const line of notes) console.log(line);
  if (active.length) console.log(`  sculpted:   ${active.join(', ')}`);
  if (fallback.length && fallback.length <= 24) console.log(`  procedural: ${fallback.join(', ')}`);
  else if (fallback.length) console.log(`  procedural: ${fallback.slice(0, 24).join(', ')} … and ${fallback.length - 24} more`);
  console.log('');
}
if (DRY && changes) console.log(`${changes} change(s) would be written. Run without --dry-run to apply.`);
