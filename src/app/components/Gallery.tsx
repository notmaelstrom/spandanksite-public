'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Photo } from '../gallery/photos';
import Lightbox from './Lightbox';

type GalleryProps = {
  photos: Photo[];
};

export default function Gallery({ photos }: GalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <>
      {/* CSS columns give a masonry layout that keeps every photo's aspect ratio. */}
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
        {photos.map((photo, i) => (
          <figure key={photo.src} className="mb-4 break-inside-avoid">
            <button
              type="button"
              onClick={() => setOpenIndex(i)}
              className="block w-full rounded-lg overflow-hidden shadow-[var(--card-shadow)] hover:-translate-y-1 transition-transform"
              aria-label={`Open photo: ${photo.alt}`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                sizes="(min-width: 1024px) 288px, (min-width: 640px) 50vw, 100vw"
                placeholder="blur"
                blurDataURL={photo.blurDataURL}
                priority={i === 0}
                className="block w-full h-auto"
              />
            </button>
            {photo.caption && (
              <figcaption className="mt-2 text-sm text-muted">{photo.caption}</figcaption>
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
