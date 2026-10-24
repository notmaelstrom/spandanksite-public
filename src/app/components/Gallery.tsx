'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Photo } from '../gallery/photos';
import Lightbox from './Lightbox';

type GalleryProps = {
  photos: Photo[];
};

// Named Tailwind groups (group/grid, group/photo) because a bare `group` class picks up the
// frosted-card styles in globals.css.
export default function Gallery({ photos }: GalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <>
      {/* CSS columns give a masonry layout that keeps every photo's aspect ratio. */}
      <div className="group/grid columns-1 sm:columns-2 lg:columns-3 gap-4 md:gap-5">
        {photos.map((photo, i) => (
          <figure
            key={photo.src}
            className="mb-4 md:mb-5 break-inside-avoid transition-opacity duration-500 group-hover/grid:opacity-60 hover:!opacity-100"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(i)}
              className="group/photo relative block w-full overflow-hidden rounded-xl bg-pill shadow-[var(--card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg)]"
              aria-label={`Open photo: ${photo.alt}`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                sizes="(min-width: 1280px) 368px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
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
              <figcaption className="mt-3 text-center text-sm text-muted">{photo.caption}</figcaption>
            )}
          </figure>
        ))}
      </div>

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
