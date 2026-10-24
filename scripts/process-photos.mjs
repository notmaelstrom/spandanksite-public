#!/usr/bin/env node
// Strips EXIF/GPS/XMP/IPTC metadata from gallery photos and caps the long side at 2500px.
//
//   node scripts/process-photos.mjs              process every photo in public/gallery
//   node scripts/process-photos.mjs a.jpg b.png  process only these files
//   node scripts/process-photos.mjs --check      report problems without changing anything (exit 1 if any)
//
// Run automatically by .githooks/pre-commit on staged gallery photos, and with --check before every build.

import { readdir, rename, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const GALLERY_DIR = 'public/gallery';
const MAX_SIDE = 2500;
const SUPPORTED = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const fileArgs = args.filter(arg => arg !== '--check');

async function listGallery() {
  try {
    const entries = await readdir(GALLERY_DIR, { withFileTypes: true });
    return entries
      .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
      .map(entry => path.join(GALLERY_DIR, entry.name));
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

// The GPS IFD pointer is tag 0x8825; look for it in either byte order.
function hasGps(exif) {
  return Boolean(exif) && (exif.includes(Buffer.from([0x88, 0x25])) || exif.includes(Buffer.from([0x25, 0x88])));
}

function metadataFound(meta) {
  const found = [];
  if (meta.exif) found.push(hasGps(meta.exif) ? 'EXIF with GPS location' : 'EXIF metadata');
  if (meta.xmp) found.push('XMP metadata');
  if (meta.iptc) found.push('IPTC metadata');
  return found;
}

function problemsWith(meta) {
  const problems = metadataFound(meta);
  if (Math.max(meta.width, meta.height) > MAX_SIDE) problems.push(`${meta.width}×${meta.height} (over ${MAX_SIDE}px)`);
  return problems;
}

function encode(pipeline, ext) {
  switch (ext) {
    case '.png': return pipeline.png({ compressionLevel: 9 });
    case '.webp': return pipeline.webp({ quality: 88 });
    case '.avif': return pipeline.avif({ quality: 60 });
    default: return pipeline.jpeg({ quality: 88, mozjpeg: true });
  }
}

const kb = bytes => `${Math.round(bytes / 1024)} KB`;

async function processFile(file) {
  // Hidden files like .gitkeep aren't photos.
  if (path.basename(file).startsWith('.')) return { file, status: 'ok' };

  const ext = path.extname(file).toLowerCase();
  if (!SUPPORTED.has(ext)) {
    const hint = ext === '.heic' || ext === '.heif' ? ' — export it as JPEG first (Photos: File → Export)' : '';
    return { file, error: `unsupported file type "${ext || 'none'}"${hint}` };
  }

  const meta = await sharp(file).metadata();
  const problems = problemsWith(meta);
  if (problems.length === 0) return { file, status: 'ok' };
  if (checkOnly) return { file, error: problems.join(', ') };

  const before = (await stat(file)).size;
  const tmp = `${file}.tmp${ext}`;
  try {
    // rotate() bakes in the EXIF orientation before the metadata is dropped; sharp strips all
    // other metadata by default, and withIccProfile keeps wide-gamut (e.g. iPhone P3) colors correct.
    const pipeline = sharp(file)
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .withIccProfile('srgb');
    const info = await encode(pipeline, ext).toFile(tmp);
    await rename(tmp, file);
    const removed = metadataFound(meta);
    return {
      file,
      status: `${meta.width}×${meta.height} → ${info.width}×${info.height}, ${kb(before)} → ${kb(info.size)}`
        + (removed.length > 0 ? `; removed ${removed.join(', ')}` : ''),
    };
  } catch (err) {
    await unlink(tmp).catch(() => {});
    return { file, error: err.message };
  }
}

const files = fileArgs.length > 0 ? fileArgs : await listGallery();
const results = [];
for (const file of files) results.push(await processFile(file));

for (const { file, status, error } of results) {
  if (error) console.error(`✗ ${file}: ${error}`);
  else if (status !== 'ok') console.log(`✓ ${file}: ${status}`);
}

const failures = results.filter(result => result.error);
if (failures.length > 0) {
  if (checkOnly) {
    console.error(`\n${failures.length} gallery photo(s) still have metadata or are too large. Run \`npm run photos\` and commit the result.`);
  }
  process.exit(1);
}
if (checkOnly && files.length > 0) console.log(`✓ ${files.length} gallery photo(s) are clean`);
