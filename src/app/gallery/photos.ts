// Build-time loader for the gallery: reads public/gallery and the optional captions in
// src/content/gallery.json. Only import this from server components.
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import exifReader from 'exif-reader';
import sharp, { type Sharp } from 'sharp';
import captions from '@/content/gallery.json';
import { cameraOf, type CameraId, type SubjectId } from '@/content/gallery-filters';

export type Photo = {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  alt: string;
  caption?: string;
  // For the gallery's filters (content/gallery-filters.ts).
  camera?: CameraId;
  year?: string;
  subjects?: SubjectId[];
  // How bright the photo is, in stops from middle grey, for the header's light meter (gallery
  // page only; other places that show photos, like detail pages, leave it out).
  ev?: number;
  // The photo's signature color (#rrggbb, see analyze), for the color barcode and the
  // lightbox's tinted backdrop (gallery page only, like `ev`).
  color?: string;
};

type CaptionEntry = {
  file: string;
  caption?: string;
  alt?: string;
  date?: string; // Date and time taken (YYYY-MM-DDTHH:MM:SS, camera clock), kept here because the photo script strips EXIF timestamps.
  subjects?: SubjectId[];
  // Overrides the camera read from EXIF: film shots carry the data of whatever digitized them
  // (peekaboo.jpg is film, photographed with an iPhone), so they're set to 'other' here.
  camera?: CameraId;
};

// The camera body from the make and model the photo script keeps in EXIF.
function cameraFromExif(exif: Buffer | undefined): CameraId | undefined {
  if (!exif) return undefined;
  try {
    const { Image } = exifReader(exif);
    const make = String(Image?.Make ?? '').trim();
    const model = String(Image?.Model ?? '').trim();
    return make || model ? cameraOf(make, model) : undefined;
  } catch {
    return undefined;
  }
}

// Both of a photo's gallery readings come from one decode of a 64px copy (they used to decode it
// twice), worked out at build time.
//
// `ev`, a rough average meter reading: the mean luminance in linear light (Rec. 709 weights) against
// 18% middle grey, in stops, rounded to thirds like a camera's scale and clamped to its ±2 range.
//
// `color`, the photo's signature color: the most vivid color that covers a fair part of the frame,
// rather than the most common one. The most common color (sharp's `dominant`, tried first) was gray
// or near-black for most photos (overcast skies, concrete, night shadows), which made the color
// barcode mostly gray; this picks the orange lights in a night shot or the blue in a hazy sky
// instead. Pixels too dark, too bright or too gray to read as a color are skipped; the rest are
// bucketed (8 levels per channel) and each bucket scores its pixels' saturation, so a big area of a
// moderate color beats a few specks of a loud one. A photo with almost no color (under 3% of its
// pixels, e.g. black and white) gets its most common color instead (16 levels per channel, as
// sharp's `dominant`), so it still reads as gray.
const toLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const hex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

type Bucket = { score: number; r: number; g: number; b: number; n: number };
const addTo = (map: Map<number, Bucket>, key: number, r: number, g: number, b: number, score: number) => {
  const bucket = map.get(key) ?? { score: 0, r: 0, g: 0, b: 0, n: 0 };
  bucket.score += score;
  bucket.r += r;
  bucket.g += g;
  bucket.b += b;
  bucket.n++;
  map.set(key, bucket);
};
const average = (bucket: Bucket) => hex(bucket.r / bucket.n, bucket.g / bucket.n, bucket.b / bucket.n);

async function analyze(image: Sharp): Promise<{ ev: number; color: string }> {
  const { data, info } = await image.clone().rotate().resize(64, 64, { fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixels = info.width * info.height;
  const vivid = new Map<number, Bucket>();
  const common = new Map<number, Bucket>();
  let luminance = 0;
  let colorful = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    luminance += 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    addTo(common, ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4), r, g, b, 1);
    const max = Math.max(r, g, b) / 255;
    const min = Math.min(r, g, b) / 255;
    const l = (max + min) / 2;
    const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
    if (l < 0.12 || l > 0.9 || s < 0.2) continue;
    colorful++;
    addTo(vivid, ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5), r, g, b, s);
  }
  const stops = Math.log2(Math.max(luminance / pixels, 1e-4) / 0.18);
  const ev = Number(Math.max(-2, Math.min(2, Math.round(stops * 3) / 3)).toFixed(2));
  const best = (map: Map<number, Bucket>) => [...map.values()].reduce((a, b) => (b.score > a.score ? b : a));
  const color = colorful < pixels * 0.03 ? average(best(common)) : average(best(vivid));
  return { ev, color };
}

const GALLERY_DIR = path.join(process.cwd(), 'public', 'gallery');
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const DEFAULT_ALT = 'Photograph by Spandan Kottakota';

async function listPhotoFiles() {
  try {
    const entries = await readdir(GALLERY_DIR, { withFileTypes: true });
    return entries
      .filter(entry => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
      .map(entry => entry.name);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw err;
  }
}

export async function getPhotos(): Promise<Photo[]> {
  const files = await listPhotoFiles();
  const entries = captions as CaptionEntry[];
  const byFile = new Map(entries.map(entry => [entry.file, entry]));

  for (const entry of entries) {
    if (!files.includes(entry.file)) {
      console.warn(`gallery.json: no photo named "${entry.file}" in public/gallery`);
    }
  }

  // Photos listed in gallery.json come first, in that order; the rest follow alphabetically.
  const listed = entries.map(entry => entry.file).filter(file => files.includes(file));
  const unlisted = files.filter(file => !byFile.has(file)).sort((a, b) => a.localeCompare(b));

  return Promise.all(
    [...listed, ...unlisted].map(async file => {
      const image = sharp(path.join(GALLERY_DIR, file));
      // autoOrient gives the displayed size even if a photo still carries an EXIF rotation.
      const metadata = await image.metadata();
      const { width, height } = metadata.autoOrient;
      const blur = await image.clone().rotate().resize(16, 16, { fit: 'inside' }).webp({ quality: 40 }).toBuffer();
      const entry = byFile.get(file);
      const { ev, color } = await analyze(image);

      return {
        src: `/gallery/${encodeURIComponent(file)}`,
        width,
        height,
        blurDataURL: `data:image/webp;base64,${blur.toString('base64')}`,
        alt: entry?.alt || entry?.caption || DEFAULT_ALT,
        caption: entry?.caption,
        camera: entry?.camera ?? cameraFromExif(metadata.exif),
        year: entry?.date?.slice(0, 4),
        subjects: entry?.subjects ?? [],
        ev,
        color,
      };
    }),
  );
}
