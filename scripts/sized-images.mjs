// Makes the sizes the site serves for its own photos, so they never go through Vercel's image
// optimizer (the Hobby plan's 5,000 transformations a month ran out in Dec 2026, and every new
// photo, width or gallery change used more). For each photo under the folders listed in
// src/content/image-sizes.json it writes public/_sized/<folder>/<name>.<width>.webp at each listed
// width (never wider than the photo itself), plus any single photos listed under `files`. In the `signed` folders (the gallery) the grid only
// gets the widths up to `gridMax`, and the full-screen viewer gets its own copies at `signed.widths`,
// <name>.<width>.signed.webp, carrying the signature described below. `sizedLoader` (src/app/components/sizedImage.ts) points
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
const signature = await readFile(path.join(root, 'scripts/assets/signature.png'));
// Part of every cache key: changing a setting, the signature or this script re-encodes everything.
const settings = JSON.stringify(config)
  + createHash('sha1').update(signature).update(await readFile(new URL(import.meta.url))).digest('hex');
const exif = { IFD0: { Copyright: config.copyright, Artist: config.artist } };

// The signature for a photo of this size, as two RGBA layers: a soft dark shadow so it reads on
// bright skies, and the white text at partial opacity over it. Sized to the photo's area, so it
// looks the same on portrait and landscape photos; kept a little in from the corner.
async function signatureLayers(width, height) {
  const sigWidth = Math.round(Math.sqrt(width * height) * config.signed.size);
  const { data: alpha, info } = await sharp(signature)
    .resize({ width: sigWidth })
    .extractChannel('alpha')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const blurred = await sharp(alpha, { raw: { width: info.width, height: info.height, channels: 1 } })
    .blur(Math.max(1, sigWidth / 120))
    .extractChannel(0)
    .raw()
    .toBuffer();
  const pixels = info.width * info.height;
  const layer = (source, value, opacity) => {
    const rgba = Buffer.alloc(pixels * 4);
    for (let i = 0; i < pixels; i++) {
      rgba.fill(value, i * 4, i * 4 + 3);
      rgba[i * 4 + 3] = Math.round(source[i] * opacity);
    }
    return { input: rgba, raw: { width: info.width, height: info.height, channels: 4 } };
  };
  const margin = Math.round(Math.min(width, height) * 0.025);
  const left = width - info.width - margin;
  const top = height - info.height - margin;
  return [
    { ...layer(blurred, 0, config.signed.shadow), left, top: top + Math.round(sigWidth / 200) },
    { ...layer(alpha, 255, config.signed.opacity), left, top },
  ];
}

async function photosIn(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files = await Promise.all(entries.map(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return photosIn(full);
    return PHOTO.test(entry.name) ? [full] : [];
  }));
  return files.flat();
}

// public/gallery/husky.jpg at 640 -> public/_sized/gallery/husky.640.webp, or husky.1920.signed.webp
// for a signed copy. Must match the loaders in src/app/components/sizedImage.ts.
const outPath = (file, width, signed = false) => {
  const rel = path.relative(publicDir, file).replace(/\.[^.]+$/, '');
  return path.join(outDir, `${rel}.${width}${signed ? '.signed' : ''}.webp`);
};

const exists = file => stat(file).then(() => true, () => false);

const photos = [
  ...(await Promise.all(config.dirs.map(dir => photosIn(path.join(publicDir, dir))))).flat(),
  // Single photos outside those folders (the headshot): public/headshot.jpg -> public/_sized/headshot.<width>.webp.
  ...(config.files ?? []).map(file => path.join(publicDir, file)),
];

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
  const folder = path.relative(publicDir, file).split(path.sep)[0];
  const signs = config.signed.dirs.includes(folder);
  // What this photo needs: every width, or for a signed folder the grid's widths plus signed copies.
  const quality = width => config.widths.find(w => w.width === width)?.quality ?? 85;
  const jobs = signs
    ? [
        ...config.widths.filter(w => w.width <= config.signed.gridMax).map(({ width }) => ({ width, signed: false })),
        ...config.signed.widths.map(width => ({ width, signed: true })),
      ]
    : config.widths.map(({ width }) => ({ width, signed: false }));
  let image;
  for (const { width, signed } of jobs) {
    const target = outPath(file, width, signed);
    const cached = path.join(cacheDir, `${hash}.${width}${signed ? '.signed' : ''}.webp`);
    wanted.add(target);
    cacheUsed.add(cached);
    await mkdir(path.dirname(target), { recursive: true });
    if (!(await exists(cached))) {
      image ??= sharp(input).rotate(); // .rotate() applies the EXIF orientation before it's dropped
      const resized = image.clone().resize({ width, withoutEnlargement: true });
      if (signed) {
        const { data, info } = await resized.raw().toBuffer({ resolveWithObject: true });
        await sharp(data, { raw: info })
          .composite(await signatureLayers(info.width, info.height))
          .webp({ quality: quality(width) })
          .withExif(exif)
          .toFile(cached);
      } else {
        await resized.webp({ quality: quality(width) }).withExif(exif).toFile(cached);
      }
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
