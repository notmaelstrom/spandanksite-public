import config from '@/content/image-sizes.json';

// next/image loaders for the site's own photos: they point each width the browser might pick at the
// smallest file scripts/sized-images.mjs made that is at least that wide (the largest when none is),
// so a photo is never served softer than asked. Those files are made at build time, so these photos
// never use Vercel's image optimizer and its monthly quota. Remote images (Spotify art) keep the
// default loader.
type LoaderArgs = { src: string; width: number };

const WIDTHS = config.widths.map(({ width }) => width).sort((a, b) => a - b);
const SIGNED = [...config.signed.widths].sort((a, b) => a - b);
const GRID = WIDTHS.filter(w => w <= config.signed.gridMax);

const pick = (widths: number[], width: number) => widths.find(w => w >= width) ?? widths[widths.length - 1];
const base = (src: string) => `/_sized${src.replace(/\.[^./]+$/, '')}`;
// "/gallery/husky.jpg" -> true when its top folder is one the signature is added in.
const isSigned = (src: string) => config.signed.dirs.includes(src.split('/')[1]);

export const sizedLoader = ({ src, width }: LoaderArgs) => `${base(src)}.${pick(WIDTHS, width)}.webp`;

// Gallery grid tiles (and the lightbox's copy of the tile): the unsigned sizes up to `gridMax`,
// which is plenty for a tile even on a retina laptop. The gallery has no larger unsigned files.
export const thumbLoader = ({ src, width }: LoaderArgs) =>
  isSigned(src) ? `${base(src)}.${pick(GRID, width)}.webp` : sizedLoader({ src, width });

// The full-screen viewer: the signed copies ("© Spandan Kottakota" in the corner) at every size, so
// the signature shows on phones too. Folders without a signature fall back to the plain sizes.
export const fullLoader = ({ src, width }: LoaderArgs) =>
  isSigned(src) ? `${base(src)}.${pick(SIGNED, width)}.signed.webp` : sizedLoader({ src, width });
