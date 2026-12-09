import config from '@/content/image-sizes.json';

// next/image loaders for the site's own photos: they point each width the browser might pick at the
// smallest file scripts/sized-images.mjs made that is at least that wide (the largest allowed when
// none is), so a photo is never served softer than asked. Those files are made at build time, so
// these photos never use Vercel's image optimizer and its monthly quota. Remote images (Spotify art)
// keep the default loader.
const WIDTHS = config.widths.map(({ width }) => width).sort((a, b) => a - b);

const loaderUpTo = (max: number) => ({ src, width }: { src: string; width: number }) => {
  const allowed = WIDTHS.filter(w => w <= max);
  const size = allowed.find(w => w >= width) ?? allowed[allowed.length - 1];
  return `/_sized${src.replace(/\.[^./]+$/, '')}.${size}.webp`;
};

export const sizedLoader = loaderUpTo(Infinity);

// Gallery grid tiles (and the lightbox's copy of the tile): never the signed sizes, which carry the
// "© Spandan Kottakota" corner mark meant for the full-screen viewer. A tile needs at most ~740px
// even on a retina laptop, so the largest unsigned size is plenty.
export const thumbLoader = loaderUpTo(Math.max(...WIDTHS.filter(w => w < config.signed.minWidth)));
