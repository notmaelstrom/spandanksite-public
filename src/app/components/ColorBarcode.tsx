'use client';

import { useMemo } from 'react';
import type { Photo } from '../gallery/photos';

/*
  The whole gallery as one strip: a thin bar per photo in its signature color (photos.ts), in the
  grid's order, between two rows of sprocket holes, so it reads as a strip of film. Clicking a bar
  opens that photo (growing out of its tile if it's on screen, else out of the bar). Bars the
  current filters hide shrink and dim, so the strip shows where the filtered photos fall in the
  whole set. Each bar carries `data-ev`, so hovering one moves the light meter too.

  Decorative for keyboard and screen-reader users, who have the grid itself: the bars are out of
  the tab order and the strip is aria-hidden.

  Cheap to keep around: the 100 bars are memoized on the photos and which of them the filters show,
  and clicks are handled once on the strip (by the bar's index), so re-renders of the gallery (every
  arrow press in the lightbox, for one) don't touch them.
*/

// Lifts a color's lightness to at least MIN_L, keeping its hue and saturation. Many photos'
// dominant color is near-black (night shots, dark backgrounds), and those bars vanished into the
// dark theme's background; lifted, a night shot reads as deep navy instead.
const MIN_L = 0.2;
function visible(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (l >= MIN_L) return hex;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `hsl(${Math.round(h * 60 + 360) % 360} ${Math.round(s * 100)}% ${MIN_L * 100}%)`;
}

export default function ColorBarcode({
  photos,
  isShown,
  onOpen,
}: {
  photos: Photo[];
  isShown: (photo: Photo) => boolean;
  onOpen: (photo: Photo, bar: HTMLElement) => void;
}) {
  // Which bars are lit, as a string so it can key the memo below.
  const mask = photos.map(photo => (isShown(photo) ? '1' : '0')).join('');

  const bars = useMemo(
    () =>
      photos.map((photo, i) => {
        const shown = mask[i] === '1';
        return (
          <button
            key={photo.src}
            type="button"
            tabIndex={-1}
            disabled={!shown}
            data-index={i}
            data-ev={photo.ev}
            className={`color-barcode__bar${shown ? '' : ' is-hidden'}`}
            style={{ backgroundColor: photo.color && visible(photo.color) }}
          />
        );
      }),
    [photos, mask],
  );

  if (photos.length < 2 || !photos.some(photo => photo.color)) return null;

  return (
    <div
      className="color-barcode mx-auto mb-10 md:mb-12"
      aria-hidden="true"
      onClick={e => {
        const bar = (e.target as Element).closest<HTMLButtonElement>('.color-barcode__bar');
        if (bar && !bar.disabled) onOpen(photos[Number(bar.dataset.index)], bar);
      }}
    >
      {bars}
    </div>
  );
}
