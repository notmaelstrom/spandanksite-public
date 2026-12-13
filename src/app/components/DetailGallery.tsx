'use client';

import Image from './SizedImage';
import { useState } from 'react';
import type { Photo } from '../gallery/photos';
import Lightbox from './Lightbox';

export default function DetailGallery({ photos }: { photos: Photo[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const isLandscape = photos.length > 0 && photos.every(photo => photo.width > photo.height);
  const gridClass = isLandscape
    ? photos.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2'
    : 'grid-cols-2 md:grid-cols-4';
  const aspectClass = isLandscape ? 'aspect-[4/3]' : 'aspect-[3/4]';
  const sizes = isLandscape
    ? photos.length === 3
      ? '(min-width: 640px) 33vw, 100vw'
      : '(min-width: 640px) 50vw, 100vw'
    : '(min-width: 768px) 25vw, 50vw';

  return (
    <>
      <div className={`grid ${gridClass} gap-4`}>
        {photos.map((photo, index) => (
          <figure
            key={photo.src}
            className="flex flex-col overflow-hidden rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-[var(--card-shadow)]"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View ${photo.caption ?? photo.alt}`}
              className={`group/photo relative ${aspectClass} w-full overflow-hidden bg-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes={sizes}
                placeholder="blur"
                blurDataURL={photo.blurDataURL}
                className="object-cover transition-transform duration-300 group-hover/photo:scale-105 motion-reduce:group-hover/photo:scale-100"
              />
            </button>
            {photo.caption && (
              <figcaption className="p-3 text-xs leading-relaxed text-muted">
                {photo.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      {activeIndex !== null && (
        <Lightbox
          photos={photos}
          index={activeIndex}
          onIndexChange={setActiveIndex}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </>
  );
}
