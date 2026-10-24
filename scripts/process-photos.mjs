#!/usr/bin/env node
// Strips identifying metadata from gallery photos and caps the long side at 2500px.
// Camera make/model and lens model are kept (so photos can be filtered by camera); everything
// else goes — GPS, timestamps, owner name, serial numbers, XMP, IPTC, thumbnails.
//
//   node scripts/process-photos.mjs              process every photo in public/gallery
//   node scripts/process-photos.mjs a.jpg b.png  process only these files
//   node scripts/process-photos.mjs --check      report problems without changing anything (exit 1 if any)
//
// Run automatically by .githooks/pre-commit on staged gallery photos, and with --check before every build.

import { readdir, rename, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import exifReader from 'exif-reader';
import sharp from 'sharp';

const GALLERY_DIR = 'public/gallery';
const MAX_SIDE = 2500;
const SUPPORTED = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

// EXIF tags allowed to remain, by exif-reader group. The camera tags are what we keep on purpose;
// the rest are structural tags libvips always writes and that say nothing about the photographer.
const KEPT_TAGS = {
  Image: new Set(['Make', 'Model', 'Orientation', 'XResolution', 'YResolution', 'ResolutionUnit', 'YCbCrPositioning', 'ExifTag']),
  Photo: new Set([
    'LensModel',
    'PixelXDimension', 'PixelYDimension', 'ExifVersion', 'FlashpixVersion', 'ComponentsConfiguration', 'ColorSpace',
  ]),
};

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

function readExif(buffer) {
  if (!buffer) return null;
  try {
    return exifReader(buffer);
  } catch {
    return {}; // Unreadable EXIF: treat it as all-extra so it gets stripped.
  }
}

// Camera tags to carry over, trimmed (Canon pads lens names with spaces).
function cameraTags(exif) {
  const clean = value => (typeof value === 'string' ? value.replace(/\0/g, '').trim() : '');
  const tags = { IFD0: {}, IFD2: {} };
  if (clean(exif?.Image?.Make)) tags.IFD0.Make = clean(exif.Image.Make);
  if (clean(exif?.Image?.Model)) tags.IFD0.Model = clean(exif.Image.Model);
  if (clean(exif?.Photo?.LensModel)) tags.IFD2.LensModel = clean(exif.Photo.LensModel);
  return tags;
}

function metadataFound(meta, exif) {
  const found = [];
  if (exif) {
    const gps = exif.GPSInfo ?? {};
    if (gps.GPSLatitude || gps.GPSLongitude) found.push('GPS location');
    const extra = Object.entries(exif)
      .filter(([, group]) => group && typeof group === 'object' && !Buffer.isBuffer(group))
      .flatMap(([name, group]) => Object.keys(group).filter(tag => !KEPT_TAGS[name]?.has(tag)).map(tag => `${name}.${tag}`));
    if (Object.keys(exif).length === 0) extra.push('unreadable EXIF');
    if (exif.Image?.Orientation && exif.Image.Orientation !== 1) extra.push('Image.Orientation');
    if (exif.Photo?.CameraOwnerName) found.push('owner name');
    if (exif.Photo?.BodySerialNumber || exif.Photo?.LensSerialNumber) found.push('serial numbers');
    if (extra.length > 0) found.push(`${extra.length} other EXIF tag(s)`);
  }
  if (meta.xmp) found.push('XMP metadata');
  if (meta.iptc) found.push('IPTC metadata');
  return found;
}

function problemsWith(meta, exif) {
  const problems = metadataFound(meta, exif);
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
  const exif = readExif(meta.exif);
  const problems = problemsWith(meta, exif);
  if (problems.length === 0) return { file, status: 'ok' };
  if (checkOnly) return { file, error: problems.join(', ') };

  const before = (await stat(file)).size;
  const tmp = `${file}.tmp${ext}`;
  try {
    // Decode to raw sRGB pixels first so nothing from the original file survives — withExif on the
    // original still carried over the camera's embedded EXIF thumbnail of the unedited photo.
    // rotate() bakes in the EXIF orientation before it's dropped.
    const { data, info: raw } = await sharp(file)
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Re-encode once, adding back only the camera tags; withIccProfile keeps colors correct.
    const camera = cameraTags(exif);
    let pipeline = sharp(data, { raw: { width: raw.width, height: raw.height, channels: raw.channels } })
      .withIccProfile('srgb');
    if (Object.keys(camera.IFD0).length + Object.keys(camera.IFD2).length > 0) pipeline = pipeline.withExif(camera);
    const info = await encode(pipeline, ext).toFile(tmp);
    await rename(tmp, file);
    const removed = metadataFound(meta, exif);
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
