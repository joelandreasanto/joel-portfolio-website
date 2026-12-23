/* ============================================================================
   PHOTO & VIDEO GALLERY OPTIMIZER (`npm.cmd run gallery:optimize`)
   - Reads full-resolution 20-60 MB edits from gitignored `media-originals/<category>/`
   - Outputs razor-sharp 2400px WebP lightbox images (~300 KB) + 900px WebP grid
     thumbnails (~60 KB) into `src/assets/gallery/<category>/`
   - Preserves sRGB color, auto-rotates from EXIF orientation, strips private
     EXIF/GPS metadata, and skips already-converted up-to-date images!
   ============================================================================ */

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC_ROOT = path.join(ROOT, 'media-originals');
const OUT_ROOT = path.join(ROOT, 'src', 'assets', 'gallery');

const STARTER_CATEGORIES = ['automotive', 'drone', 'landscape', 'urban', 'astro', 'life'];
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.tif', '.tiff', '.webp', '.avif']);
const VIDEO_EXTS = new Set(['.mp4', '.webm']);
const MAX_INLINE_VIDEO_MB = 25;
const FORCE = process.argv.includes('--force');

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function isFresh(srcPath, outPath) {
  try {
    const [srcStat, outStat] = await Promise.all([fs.stat(srcPath), fs.stat(outPath)]);
    return outStat.mtimeMs >= srcStat.mtimeMs;
  } catch {
    return false;
  }
}

function formatMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatKB(bytes) {
  return `${Math.round(bytes / 1024)} KB`;
}

async function run() {
  // Ensure all 6 starter category folders exist in both `media-originals/` and `src/assets/gallery/`
  for (const cat of STARTER_CATEGORIES) {
    await ensureDir(path.join(SRC_ROOT, cat));
    await ensureDir(path.join(OUT_ROOT, cat));
  }

  const entries = await fs.readdir(SRC_ROOT, { withFileTypes: true });
  const categories = entries.filter((e) => e.isDirectory()).map((e) => e.name);

  let converted = 0;
  let skipped = 0;
  let videosCopied = 0;
  let videosTooBig = 0;
  let totalInBytes = 0;
  let totalOutBytes = 0;

  for (const cat of categories) {
    const srcCatDir = path.join(SRC_ROOT, cat);
    const outCatDir = path.join(OUT_ROOT, cat.toLowerCase());
    await ensureDir(outCatDir);

    const files = await fs.readdir(srcCatDir, { withFileTypes: true });
    for (const file of files) {
      if (!file.isFile() || file.name.startsWith('.')) continue;
      const ext = path.extname(file.name).toLowerCase();
      const base = path.basename(file.name, path.extname(file.name));
      const srcPath = path.join(srcCatDir, file.name);
      const srcStat = await fs.stat(srcPath);

      if (IMAGE_EXTS.has(ext)) {
        const fullOut = path.join(outCatDir, `${base}.webp`);
        const thumbOut = path.join(outCatDir, `${base}.thumb.webp`);

        if (!FORCE && (await isFresh(srcPath, fullOut)) && (await isFresh(srcPath, thumbOut))) {
          skipped += 1;
          continue;
        }

        // Full lightbox WebP (2400px long edge, high quality for 4K/Retina displays, strips GPS/EXIF)
        await sharp(srcPath)
          .rotate()
          .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
          .toColorspace('srgb')
          .webp({ quality: 90, smartSubsample: true, effort: 5 })
          .toFile(fullOut);

        // Crisp HiDPI preview WebP (1600px long edge)
        await sharp(srcPath)
          .rotate()
          .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
          .toColorspace('srgb')
          .webp({ quality: 86, smartSubsample: true, effort: 5 })
          .toFile(thumbOut);

        const [fullStat, thumbStat] = await Promise.all([fs.stat(fullOut), fs.stat(thumbOut)]);
        totalInBytes += srcStat.size;
        totalOutBytes += fullStat.size + thumbStat.size;
        converted += 1;
        console.log(
          `✓ [${cat}] ${file.name} (${formatMB(srcStat.size)}) -> ${formatKB(fullStat.size)} full + ${formatKB(thumbStat.size)} thumb`
        );
      } else if (VIDEO_EXTS.has(ext)) {
        const mb = srcStat.size / (1024 * 1024);
        if (mb > MAX_INLINE_VIDEO_MB) {
          videosTooBig += 1;
          console.log(
            `! [${cat}] ${file.name} is ${formatMB(srcStat.size)} (>${MAX_INLINE_VIDEO_MB} MB) — host on Unlisted YouTube/Vimeo and add to src/assets/gallery/videos.json instead!`
          );
          continue;
        }
        const vidOut = path.join(outCatDir, file.name);
        if (await isFresh(srcPath, vidOut)) {
          skipped += 1;
          continue;
        }
        await fs.copyFile(srcPath, vidOut);
        videosCopied += 1;
        console.log(`✓ [${cat}] Copied video ${file.name} (${formatMB(srcStat.size)})`);
      }
    }
  }

  // Write dimension manifest for zero-crop aspect-ratio editorial layout
  const manifest = {};
  const outCats = await fs.readdir(OUT_ROOT, { withFileTypes: true });
  for (const dirent of outCats) {
    if (!dirent.isDirectory()) continue;
    const catDir = path.join(OUT_ROOT, dirent.name);
    const catFiles = await fs.readdir(catDir, { withFileTypes: true });
    for (const f of catFiles) {
      if (!f.isFile() || f.name.startsWith('.') || /\.thumb\.webp$/i.test(f.name)) continue;
      const ext = path.extname(f.name).toLowerCase();
      if (!IMAGE_EXTS.has(ext)) continue;
      try {
        const meta = await sharp(path.join(catDir, f.name)).metadata();
        if (meta.width && meta.height) {
          manifest[`${dirent.name}/${f.name}`.toLowerCase()] = { w: meta.width, h: meta.height };
        }
      } catch {
        // Ignore unreadable image
      }
    }
  }
  await fs.writeFile(path.join(OUT_ROOT, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  console.log('\nGallery optimization summary:');
  console.log(`- Converted photos: ${converted}${converted > 0 ? ` (${formatMB(totalInBytes)} -> ${formatMB(totalOutBytes)})` : ''}`);
  console.log(`- Copied clips (<= ${MAX_INLINE_VIDEO_MB} MB): ${videosCopied}`);
  console.log(`- Already up to date (skipped): ${skipped}`);
  console.log(`- Manifest entries: ${Object.keys(manifest).length}`);
  if (videosTooBig > 0) {
    console.log(`- Large videos skipped (> ${MAX_INLINE_VIDEO_MB} MB): ${videosTooBig} (link via src/assets/gallery/videos.json)`);
  }
}

run().catch((err) => {
  console.error('Gallery optimization failed:', err);
  process.exit(1);
});
