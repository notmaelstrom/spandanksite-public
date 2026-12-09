// Makes the sizes the site serves for its own photos, so they never go through Vercel's image
// optimizer (the Hobby plan's 5,000 transformations a month ran out in Dec 2026, and every new
// photo, width or gallery change used more). For each photo under the folders listed in
// src/content/image-sizes.json it writes public/_sized/<folder>/<name>.<width>.webp at each listed
// width (never wider than the photo itself). `sizedLoader` (src/app/components/sizedImage.ts) points
// next/image at them.
//
// Runs before `next dev` and `next build` (predev/prebuild), so the files are never committed:
// public/_sized is gitignored. Encoded files are kept in .next/cache/sized-images, keyed by the
// photo's contents and the settings, which Vercel restores between builds, so only new or changed
// photos are encoded again. Output carries no metadata.
//
// Usage: node scripts/sized-images.mjs

import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const config = JSON.parse(await readFile(path.join(root, 'src/content/image-sizes.json'), 'utf8'));
const publicDir = path.join(root, 'public');
const outDir = path.join(publicDir, '_sized');
const cacheDir = path.join(root, '.next/cache/sized-images');
const PHOTO = /\.(jpe?g|png|webp|avif)$/i;
// Part of every cache key: changing a width or quality re-encodes everything.
const settings = JSON.stringify(config.widths);

async function photosIn(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files = await Promise.all(entries.map(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return photosIn(full);
    return PHOTO.test(entry.name) ? [full] : [];
  }));
  return files.flat();
}

// public/gallery/husky.jpg at 640 -> public/_sized/gallery/husky.640.webp. Must match sizedLoader.
const outPath = (file, width) => {
  const rel = path.relative(publicDir, file).replace(/\.[^.]+$/, '');
  return path.join(outDir, `${rel}.${width}.webp`);
};

const exists = file => stat(file).then(() => true, () => false);

const photos = (await Promise.all(config.dirs.map(dir => photosIn(path.join(publicDir, dir))))).flat();

// Two photos differing only in extension (husky.jpg, husky.png) would write the same files.
const seen = new Map();
for (const file of photos) {
  const key = outPath(file, 0);
  if (seen.has(key)) throw new Error(`${path.relative(root, file)} and ${path.relative(root, seen.get(key))} would share sized files; rename one.`);
  seen.set(key, file);
}

await mkdir(cacheDir, { recursive: true });
const wanted = new Set();
const cacheUsed = new Set();
let encoded = 0;
let reused = 0;
const started = Date.now();

async function size(file) {
  const input = await readFile(file);
  const hash = createHash('sha1').update(input).update(settings).digest('hex').slice(0, 16);
  let image;
  for (const { width, quality } of config.widths) {
    const target = outPath(file, width);
    const cached = path.join(cacheDir, `${hash}.${width}.webp`);
    wanted.add(target);
    cacheUsed.add(cached);
    await mkdir(path.dirname(target), { recursive: true });
    if (!(await exists(cached))) {
      image ??= sharp(input).rotate(); // .rotate() applies the EXIF orientation before it's dropped
      await image.clone().resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(cached);
      encoded++;
    } else {
      reused++;
    }
    await copyFile(cached, target);
  }
}

// A few photos at a time: sharp already uses several threads per photo.
const queue = [...photos];
const workers = Array.from({ length: Math.max(1, Math.min(4, os.cpus().length)) }, async () => {
  for (let file = queue.shift(); file; file = queue.shift()) await size(file);
});
await Promise.all(workers);

// Drop files for photos that were removed or renamed.
async function prune(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await prune(full);
    else if (!wanted.has(full)) await rm(full);
  }
}
await prune(outDir);
// And cached encodes nothing uses any more (old versions of edited photos, old settings).
for (const name of await readdir(cacheDir)) {
  const full = path.join(cacheDir, name);
  if (!cacheUsed.has(full)) await rm(full);
}

const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(`sized-images: ${photos.length} photos, ${encoded} files encoded, ${reused} from cache (${seconds}s)`);
