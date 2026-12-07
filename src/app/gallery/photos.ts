// Build-time loader for the gallery: reads public/gallery and the optional captions in
// src/content/gallery.json. Only import this from server components.
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import exifReader from 'exif-reader';
import sharp from 'sharp';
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
      };
    }),
  );
}
