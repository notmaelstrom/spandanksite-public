import config from '@/content/image-sizes.json';

// next/image loader for the site's own photos: points each width the browser might pick at the
// smallest file scripts/sized-images.mjs made that is at least that wide (the largest when none is),
// so a photo is never served softer than asked. Those files are made at build time, so these photos
// never use Vercel's image optimizer and its monthly quota. Remote images (Spotify art) keep the
// default loader: they don't use this.
const WIDTHS = config.widths.map(({ width }) => width).sort((a, b) => a - b);

export function sizedLoader({ src, width }: { src: string; width: number }) {
  const size = WIDTHS.find(w => w >= width) ?? WIDTHS[WIDTHS.length - 1];
  return `/_sized${src.replace(/\.[^./]+$/, '')}.${size}.webp`;
}
