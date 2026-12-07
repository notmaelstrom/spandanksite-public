'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import type { Photo } from '../gallery/photos';
import Lightbox from './Lightbox';

type GalleryProps = {
  photos: Photo[];
};

// One layout per breakpoint, all rendered so there's no layout shift on hydration; CSS shows one.
// Images in hidden layouts are lazy and display: none, so the browser doesn't fetch them.
// Phones get two columns too (one column made the page ~42 screens long); a tap opens the photo
// full size in the lightbox.
const LAYOUTS = [
  { columns: 2, className: 'flex lg:hidden' },
  { columns: 3, className: 'hidden lg:flex' },
];

// Same value in every layout so the first photo's preload is shared rather than fetched per layout.
// `sizes` only picks which resolution to download; the layout sets the displayed size. On laptop and
// desktop widths (3 columns, ~368px each) it asks for twice the column width, so a 1x screen gets
// ~768px instead of ~384px and thumbnails stay sharp. Phones and tablets show two columns, so half
// the width (phones download half-size thumbnails).
const SIZES = '(min-width: 1280px) 736px, (min-width: 1024px) 66vw, 50vw';

// Above Next's default of 75: at thumbnail size AVIF's smoothing showed as softness and blocky
// edges on laptop screens. Thumbnails are small, so the extra bytes are cheap.
const QUALITY = 90;

// Masonry that keeps data order reading left to right, top to bottom: each photo goes into the
// currently shortest column. (CSS columns would fill top to bottom, putting the newest photos
// down the first column instead of across the top.)
function distribute(photos: Photo[], columns: number) {
  const cols = Array.from({ length: columns }, () => ({ height: 0, indexes: [] as number[] }));
  photos.forEach((photo, i) => {
    const shortest = cols.reduce((min, col) => (col.height < min.height ? col : min));
    shortest.indexes.push(i);
    shortest.height += photo.height / photo.width;
  });
  return cols.map(col => col.indexes);
}

// Named Tailwind groups (group/grid, group/photo) because a bare `group` class picks up the
// frosted-card styles in globals.css.
export default function Gallery({ photos }: GalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const layouts = useMemo(
    () => LAYOUTS.map(layout => ({ ...layout, cols: distribute(photos, layout.columns) })),
    [photos],
  );

  return (
    <>
      {layouts.map(({ columns, className, cols }) => (
        <div key={columns} className={`group/grid ${className} gap-2.5 sm:gap-4 md:gap-5`}>
          {cols.map((indexes, c) => (
            <div key={c} className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-4 md:gap-5">
              {indexes.map(i => {
                const photo = photos[i];
                return (
                  <figure
                    key={photo.src}
                    className="transition-opacity duration-500 group-hover/grid:opacity-60 hover:!opacity-100"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIndex(i)}
                      className="group/photo relative block w-full overflow-hidden rounded-lg sm:rounded-xl bg-pill shadow-[var(--card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg)]"
                      aria-label={`Open photo: ${photo.alt}`}
                    >
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        width={photo.width}
                        height={photo.height}
                        sizes={SIZES}
                        quality={QUALITY}
                        placeholder="blur"
                        blurDataURL={photo.blurDataURL}
                        priority={i === 0}
                        className="block w-full h-auto transition-transform duration-700 ease-out group-hover/photo:scale-[1.03]"
                      />
                      <span
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 transition-opacity duration-500 group-hover/photo:opacity-100"
                        aria-hidden="true"
                      />
                    </button>
                    {photo.caption && (
                      <figcaption className="mt-1.5 sm:mt-3 text-center text-xs sm:text-sm text-muted">{photo.caption}</figcaption>
                    )}
                  </figure>
                );
              })}
            </div>
          ))}
        </div>
      ))}

      {openIndex !== null && (
        <Lightbox
          photos={photos}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </>
  );
}
